#!/usr/bin/env node
'use strict';
// Weekly link check for faahims.rehab, run by .github/workflows/link-archive.yml.
//
// Reads the outside links on the site's pages (the .html files at the
// repository root), in the repository's own .md files and, when the workflow
// has cloned it into _wiki/, in the repository wiki. Then:
//
//   1. Checks each link. A link counts as broken when it answers 404 or 410,
//      when its domain now shows a parking or for-sale page, or when it has
//      not answered for a week. Answers such as 401, 403 and 429 usually mean
//      a site turns away automated checks; those are listed and left alone.
//   2. Asks the Internet Archive's Wayback Machine to save a copy of each
//      working link that has no snapshot from the last 30 days.
//   3. For a broken link on the site, finds the last good Wayback copy from
//      before it broke and records it in scripts/archived-links.json. The
//      daily build (scripts/apply-archived-links.js) then links to that copy,
//      and goes back to the original as soon as the original works again. An
//      entry marked "pinned": true is a hand-picked copy; this script leaves
//      it alone.
//   4. Lists broken wiki and .md links in the run's Summary, each with an
//      archived copy where one exists. The workflow cannot edit the wiki, so
//      those are fixed by hand.
//
// Exits 1, which makes GitHub send its failed-run notice, when something needs
// a person: a broken site link with no archived copy, a broken wiki or .md
// link, or a link to a faahims.rehab page that does not exist.
//
// Usage: node scripts/link-archive.js [--no-save]
// Environment: ARCHIVE=no is the same as --no-save. LAST_COMMIT_EPOCH (set by
// the workflow) lets the script keep the repository active, see keepAlive().

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const STATE_FILE = path.join('scripts', 'archived-links.json');
const WIKI_DIR = '_wiki';
const SITE = 'https://faahims.rehab';
const OWN_HOSTS = new Set(['faahims.rehab', 'www.faahims.rehab']);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const TIMEOUT = Number(process.env.LINK_CHECK_TIMEOUT || 40);
// Both Wayback endpoints can point at a local stand-in for testing.
const WAYBACK = (process.env.WAYBACK_BASE || 'https://web.archive.org').replace(/\/+$/, '');
const AVAILABLE = process.env.WAYBACK_AVAILABLE || 'https://archive.org/wayback/available';
const ARCHIVE_PREFIX = 'https://web.archive.org/web/';

const SAVE = !process.argv.includes('--no-save') && !/^n/i.test(process.env.ARCHIVE || 'yes');
const MAX_SAVES = Number(process.env.MAX_SAVES || 60);  // per run; the rest wait a week
const RECENT_DAYS = 30;
const WATCH_DAYS = 6;  // a link that has not answered for this long counts as broken
// Not sent to the Wayback Machine: Wikipedia keeps its own history, archive
// links are snapshots already, and X turns the archive away.
const NO_SAVE = ['wikipedia.org', 'archive.org', 'archive.ph', 'archive.today',
  'creativecommons.org', 'x.com', 'twitter.com'];

// A domain that lapsed usually shows a parking or for-sale page with status
// 200, so a status check alone never sees it.
const PARKING_HOSTS = ['afternic.com', 'sedo.com', 'sedoparking.com', 'dan.com', 'hugedomains.com',
  'bodis.com', 'parkingcrew.net', 'above.com', 'buydomains.com', 'domainmarket.com',
  'undeveloped.com', 'uniregistry.com', 'squadhelp.com'];
const PARKING_MARKERS = [
  /img1\.wsimg\.com\/parking-lander/i,  // GoDaddy's parked-domain page
  /sedoparking\.com/i,
  /parkingcrew\.net/i,
  /\bbodis\.com/i,
  /this domain (?:name )?(?:is|may be) for sale/i,
  /buy this domain/i,
  /this domain (?:name )?has expired/i,
];

const CURL_ERRORS = {
  6: 'domain does not resolve',
  7: 'connection refused',
  28: 'timed out',
  35: 'TLS handshake failed',
  47: 'too many redirects',
  52: 'empty reply',
  56: 'connection reset',
  60: 'certificate not valid',
};

const ABOUT = 'Written by the weekly link check (.github/workflows/link-archive.yml). '
  + 'Each entry under "links" sends a broken outside link on faahims.rehab to its last good '
  + 'Wayback Machine copy. The daily build applies it, and goes back to the original link once '
  + 'the original works again. Add "pinned": true to an entry to keep a hand-picked copy. '
  + '"check": true marks a copy picked for a parked domain; open it once to confirm it shows the '
  + 'old site. "watch" lists links that did not answer; after a week they move to "links".';

// LINK_CHECK_NOW and LINK_CHECK_PACE exist for local tests (a fixed clock, shorter pauses).
const NOW = process.env.LINK_CHECK_NOW ? new Date(process.env.LINK_CHECK_NOW) : new Date();
const PACE = Number(process.env.LINK_CHECK_PACE || 1);
const TODAY = NOW.toISOString().slice(0, 10);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * PACE));
const stamp = (d) => d.toISOString().replace(/[-:T]/g, '').slice(0, 14);  // YYYYMMDDhhmmss
const dayStart = (iso) => new Date(`${iso}T00:00:00Z`);
const dayEnd = (iso) => new Date(`${iso}T23:59:59Z`);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const daysSince = (iso) => Math.floor((dayStart(TODAY) - dayStart(iso)) / 86400000);

function hostOf(url) {
  try { return new URL(url).hostname.toLowerCase(); } catch { return ''; }
}
function hostIn(host, list) {
  return list.some((d) => host === d || host.endsWith(`.${d}`));
}

// ---------------------------------------------------------------- reading links

function decodeEntities(s) {
  const map = { amp: '&', quot: '"', '#39': "'", '#x27': "'", lt: '<', gt: '>' };
  return s.replace(/&(amp|quot|#39|#x27|lt|gt);/g, (m, e) => map[e]);
}

function withoutFragment(url) {
  const i = url.indexOf('#');
  return i >= 0 ? url.slice(0, i) : url;
}

function htmlLinks(html) {
  const out = [];
  const re = /<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m;
  while ((m = re.exec(html)) !== null) out.push(decodeEntities(m[1] !== undefined ? m[1] : m[2]).trim());
  return out;
}

// URLs in Markdown: inline links, <autolinks> and bare URLs. A parenthesis
// inside a URL is kept when it is balanced, so the ")" that closes
// [text](url) does not end up in the URL.
function markdownLinks(md) {
  const out = [];
  const re = /https?:\/\//gi;
  let m;
  while ((m = re.exec(md)) !== null) {
    let end = m.index;
    let depth = 0;
    for (; end < md.length; end++) {
      const c = md[end];
      if (/[\s<>"'`\]]/.test(c)) break;
      if (c === '(') depth++;
      else if (c === ')') {
        if (depth === 0) break;
        depth--;
      }
    }
    out.push(md.slice(m.index, end).replace(/[.,;:!?*_~]+$/, ''));
    re.lastIndex = Math.max(end, m.index + 1);
  }
  return out;
}

// Links from one wiki page to another: [text](Page-Name) or [text](Page-Name#part).
function wikiPageLinks(md) {
  const out = [];
  const re = /\]\(\s*([^()\s#:]+)(?:#[^)\s]*)?\s*\)/g;
  let m;
  while ((m = re.exec(md)) !== null) out.push(m[1]);
  return out;
}

// GitHub keeps a hyphen in a wiki page title as U+2010 in the page's file name
// and address. A link written with a plain hyphen looks for a different page,
// and GitHub sends the reader to the wiki's Home page instead.
function checkWikiTarget(target, files) {
  let name = target;
  try { name = decodeURIComponent(target); } catch { /* keep as written */ }
  if (files.has(`${name}.md`) || files.has(name)) return null;
  const alt = name.replace(/-/g, '‐');
  if (files.has(`${alt}.md`)) return alt;
  return '';
}

// A link to faahims.rehab itself is checked against the files in the repository.
function ownPageMissing(url) {
  let p;
  try { p = decodeURIComponent(new URL(url).pathname); } catch { return false; }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join('.', path.normalize(p).replace(/^([/\\])+/, ''));
  if (file.startsWith('..')) return true;
  return !fs.existsSync(file) && !fs.existsSync(`${file}.html`);
}

function collect(state) {
  // Pages already link to an archived copy for some links; check the original.
  const original = new Map();
  for (const [url, e] of Object.entries(state.links)) if (e && e.archive) original.set(e.archive, url);

  const links = new Map();  // url -> { where: Set, pages: Set }
  const ownMissing = [];    // [where, page, url]
  const add = (raw, where, page) => {
    if (!/^https?:\/\//i.test(raw)) return;
    let url = withoutFragment(raw);
    const host = hostOf(url);
    if (!host) return;
    if (OWN_HOSTS.has(host)) {
      if (ownPageMissing(url)) ownMissing.push([where, page, url]);
      return;
    }
    if (original.has(url)) url = original.get(url);
    if (!links.has(url)) links.set(url, { where: new Set(), pages: new Set() });
    links.get(url).where.add(where);
    links.get(url).pages.add(page);
  };

  const rootFiles = fs.readdirSync('.').sort();
  for (const f of rootFiles.filter((n) => n.endsWith('.html'))) {
    for (const u of htmlLinks(fs.readFileSync(f, 'utf8'))) add(u, 'site', f);
  }
  for (const f of rootFiles.filter((n) => n.endsWith('.md'))) {
    for (const u of markdownLinks(fs.readFileSync(f, 'utf8'))) add(u, 'docs', f);
  }

  const wikiInternal = [];  // { page, target, fix }
  let wikiPages = 0;
  if (fs.existsSync(WIKI_DIR)) {
    const files = new Set(fs.readdirSync(WIKI_DIR));
    for (const f of [...files].filter((n) => n.endsWith('.md')).sort()) {
      const page = f.replace(/\.md$/, '');
      const md = fs.readFileSync(path.join(WIKI_DIR, f), 'utf8');
      wikiPages++;
      for (const u of markdownLinks(md)) add(u, 'wiki', page);
      const seen = new Set();
      for (const t of wikiPageLinks(md)) {
        if (seen.has(t)) continue;
        seen.add(t);
        const fix = checkWikiTarget(t, files);
        if (fix !== null) wikiInternal.push({ page, target: t, fix });
      }
    }
  }
  return { links, ownMissing, wikiInternal, wikiPages };
}

// ---------------------------------------------------------------- checking links

function curl(args, timeoutSec) {
  return new Promise((resolve) => {
    execFile('curl', args, { timeout: (timeoutSec + 15) * 1000, maxBuffer: 8 * 1024 * 1024 },
      (err, stdout) => {
        let exit = 0;
        if (err) exit = typeof err.code === 'number' ? err.code : 28;
        resolve({ exit, stdout: String(stdout || '') });
      });
  });
}

const BODY_FILE = path.join(os.tmpdir(), `link-check-${process.pid}.tmp`);

async function probe(url, useRange) {
  try { fs.unlinkSync(BODY_FILE); } catch { /* not there */ }
  const args = ['-sS', '-L', '--max-redirs', '10', '--max-time', String(TIMEOUT),
    '--max-filesize', '60000000', '-A', UA,
    '-H', 'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    '-H', 'Accept-Language: en-US,en;q=0.9',
    '-o', BODY_FILE, '-w', '%{http_code}\t%{content_type}\t%{url_effective}'];
  if (useRange) args.push('-r', '0-65535');
  args.push(url);
  const r = await curl(args, TIMEOUT);
  const [status, ctype, finalUrl] = r.stdout.split('\t');
  let head = '';
  if (/html/i.test(ctype || '')) {
    try { head = fs.readFileSync(BODY_FILE).subarray(0, 65536).toString('latin1'); } catch { /* no body */ }
  }
  try { fs.unlinkSync(BODY_FILE); } catch { /* not there */ }
  return { exit: r.exit, status: /^\d{3}$/.test(status || '') ? status : '000', finalUrl: finalUrl || url, head };
}

function isParked(url, p) {
  const from = hostOf(url);
  const to = hostOf(p.finalUrl);
  if (to && to !== from && hostIn(to, PARKING_HOSTS)) return true;
  if (/godaddy\.com\/(?:forsale|domainsearch)/i.test(p.finalUrl) && !hostIn(from, ['godaddy.com'])) return true;
  return PARKING_MARKERS.some((re) => re.test(p.head));
}

function classify(url, p) {
  const code = Number(p.status);
  if (code >= 200 && code < 300) {
    return isParked(url, p)
      ? { kind: 'parked', reason: 'parking or for-sale page' }
      : { kind: 'ok', reason: p.status };
  }
  if (code === 404 || code === 410) return { kind: 'dead', reason: p.status };
  if (code === 0) return { kind: 'unreachable', reason: CURL_ERRORS[p.exit] || `no answer (curl exit ${p.exit})` };
  if (code >= 500) return { kind: 'unreachable', reason: p.status };
  if (code < 400) return { kind: 'unreachable', reason: `${p.status} without a usable redirect` };
  return { kind: 'blocked', reason: p.status };  // 401, 403, 405, 429, 451, 999 and the like
}

async function checkUrl(url) {
  let p = await probe(url, true);
  let c = classify(url, p);
  if (c.kind === 'dead' || p.status === '416') {
    // Confirm without the Range header, which a few servers mishandle.
    await sleep(3000);
    p = await probe(url, false);
    c = classify(url, p);
  } else if (c.kind === 'unreachable' || p.status === '429') {
    await sleep(5000);
    p = await probe(url, true);
    c = classify(url, p);
  }
  return { ...c, status: p.status, finalUrl: p.finalUrl };
}

// ---------------------------------------------------------------- Wayback Machine

async function getJson(url, timeoutSec) {
  const r = await curl(['-sS', '--max-time', String(timeoutSec), '-A', UA, url], timeoutSec);
  if (r.exit !== 0) return null;
  try { return JSON.parse(r.stdout); } catch { return null; }
}

// Last capture with status 200 taken at or before `before`. The CDX index is
// asked first; the availability API answers when CDX does not.
async function lastGoodCopy(url, before) {
  const to = stamp(before);
  const cdx = await getJson(`${WAYBACK}/cdx/search/cdx?url=${encodeURIComponent(url)}`
    + `&output=json&fl=timestamp,statuscode&filter=statuscode:200&to=${to}&limit=-1&fastLatest=true`, 60);
  if (Array.isArray(cdx)) {
    const rows = cdx.slice(1).filter((row) => Array.isArray(row) && /^\d{14}$/.test(row[0]) && row[0] <= to);
    return rows.length ? `${ARCHIVE_PREFIX}${rows[rows.length - 1][0]}/${url}` : null;
  }
  const av = await getJson(`${AVAILABLE}?url=${encodeURIComponent(url)}&timestamp=${to}`, 60);
  const c = av && av.archived_snapshots && av.archived_snapshots.closest;
  if (c && String(c.status) === '200' && /^\d{14}$/.test(c.timestamp || '') && c.timestamp <= to) {
    return `${ARCHIVE_PREFIX}${c.timestamp}/${url}`;
  }
  return null;
}

async function hasRecentCopy(url) {
  const av = await getJson(`${AVAILABLE}?url=${encodeURIComponent(url)}`, 45);
  const c = av && av.archived_snapshots && av.archived_snapshots.closest;
  if (!c || !/^\d{14}$/.test(c.timestamp || '') || !/^[23]/.test(String(c.status))) return false;
  return c.timestamp >= stamp(addDays(NOW, -RECENT_DAYS));
}

async function save(url) {
  const r = await curl(['-sS', '-o', '/dev/null', '-w', '%{http_code}', '--max-time', '120',
    '-A', UA, `${WAYBACK}/save/${url}`], 120);
  return /^\d{3}$/.test(r.stdout.trim()) ? r.stdout.trim() : '000';
}

// ---------------------------------------------------------------- state file

function loadState() {
  let s = {};
  try {
    s = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') throw new Error(`${STATE_FILE} could not be read: ${e.message}`);
  }
  return { links: s.links || {}, watch: s.watch || {}, keepalive: s.keepalive || '' };
}

function serialize(state) {
  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const out = { about: ABOUT, links: sorted(state.links), watch: sorted(state.watch) };
  if (state.keepalive) out.keepalive = state.keepalive;
  return `${JSON.stringify(out, null, 2)}\n`;
}

// GitHub turns off scheduled workflows in a public repository after 60 days
// with no activity. The site build commits only when content changes, so a
// quiet stretch could switch both workflows off. When the last commit is more
// than 45 days old, this sets a date that gives the workflow something to commit.
function keepAlive(state) {
  const last = Number(process.env.LAST_COMMIT_EPOCH || 0);
  if (last && NOW.getTime() / 1000 - last > 45 * 86400) state.keepalive = TODAY;
}

async function updateSiteState(state, siteUrls, results) {
  const present = new Set(siteUrls);
  const out = { swapped: [], unresolved: [], restored: [], watching: [] };
  for (const u of Object.keys(state.links)) if (!present.has(u) && !state.links[u].pinned) delete state.links[u];
  for (const u of Object.keys(state.watch)) if (!present.has(u)) delete state.watch[u];

  for (const url of siteUrls) {
    const r = results.get(url);
    const entry = state.links[url];
    if (entry && entry.pinned) continue;
    if (r.kind === 'ok') {
      delete state.watch[url];
      if (entry) {
        delete state.links[url];
        out.restored.push(url);
      }
      continue;
    }
    if (r.kind === 'blocked') {
      delete state.watch[url];  // it answered; an existing swap stays until the link loads
      continue;
    }
    if (entry) continue;  // still broken, the archived copy stays
    let since = TODAY;
    if (r.kind === 'unreachable') {
      const w = state.watch[url];
      if (!w) {
        state.watch[url] = { reason: r.reason, since: TODAY };
        out.watching.push(url);
        continue;
      }
      w.reason = r.reason;
      if (daysSince(w.since) < WATCH_DAYS) {
        out.watching.push(url);
        continue;
      }
      since = w.since;
    }
    delete state.watch[url];
    // For a parked domain, look before the most recent weeks: the parking page
    // itself is often captured with status 200.
    const before = r.kind === 'parked' ? addDays(dayStart(since), -37) : dayEnd(since);
    const copy = await lastGoodCopy(url, before);
    await sleep(1000);
    if (copy) {
      state.links[url] = r.kind === 'parked'
        ? { archive: copy, reason: r.reason, since, check: true }
        : { archive: copy, reason: r.reason, since };
      out.swapped.push(url);
    } else {
      out.unresolved.push(url);
    }
  }
  return out;
}

// ---------------------------------------------------------------- report

// Table cells: escape backslashes and pipes, and keep each row on one line.
const cell = (s) => String(s).replace(/[\\|]/g, (c) => `\\${c}`).replace(/[\r\n]+/g, ' ');

function table(lines, title, head, rows) {
  if (!rows.length) return;
  lines.push(`### ${title}`, '', `| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`);
  for (const row of rows) lines.push(`| ${row.map(cell).join(' | ')} |`);
  lines.push('');
}

// ---------------------------------------------------------------- main

async function main() {
  const state = loadState();
  const { links, ownMissing, wikiInternal, wikiPages } = collect(state);
  const urls = [...links.keys()].sort();
  const counts = { site: 0, docs: 0, wiki: 0 };
  for (const u of urls) for (const w of links.get(u).where) counts[w]++;

  const results = new Map();
  for (const [i, url] of urls.entries()) {
    const r = await checkUrl(url);
    results.set(url, r);
    console.log(`${i + 1}/${urls.length} ${r.kind.padEnd(11)} ${r.status} ${url}`);
    await sleep(500);
  }

  const siteUrls = urls.filter((u) => links.get(u).where.has('site'));
  const site = await updateSiteState(state, siteUrls, results);

  // Broken wiki and .md links, each with an archived copy where one exists.
  const reported = [];
  for (const url of urls) {
    const r = results.get(url);
    const where = links.get(url).where;
    if (!['dead', 'parked'].includes(r.kind) || (!where.has('wiki') && !where.has('docs'))) continue;
    const known = state.links[url] && state.links[url].archive;
    const before = r.kind === 'parked' ? addDays(NOW, -37) : NOW;
    const copy = known || await lastGoodCopy(url, before);
    reported.push([[...links.get(url).pages].filter((p) => !p.endsWith('.html')).join(', '), url,
      r.kind === 'parked' ? 'parking page' : r.reason, copy || 'none found']);
  }

  // Snapshots: site links first, then the repository files, then the wiki.
  const snap = { saved: 0, confirmed: 0, recent: 0, refused: [], skipped: 0 };
  const savedUrls = [];
  if (SAVE) {
    const rank = (u) => (links.get(u).where.has('site') ? 0 : links.get(u).where.has('docs') ? 1 : 2);
    const queue = urls.filter((u) => ['ok', 'blocked'].includes(results.get(u).kind) && !hostIn(hostOf(u), NO_SAVE))
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    let sent = 0;
    let refusedInARow = 0;
    for (const url of queue) {
      if (sent >= MAX_SAVES || refusedInARow >= 3) {
        snap.skipped++;
        continue;
      }
      if (await hasRecentCopy(url)) {
        snap.recent++;
        await sleep(1000);
        continue;
      }
      const code = await save(url);
      sent++;
      if (/^[23]/.test(code)) {
        snap.saved++;
        savedUrls.push(url);
        refusedInARow = 0;
      } else {
        snap.refused.push([code, url]);
        if (code === '429') {
          refusedInARow++;
          await sleep(60000);
        }
      }
      console.log(`save ${code} ${url}`);
      await sleep(6000);
    }
    // A request can be accepted and still fail later, so look for the new copies.
    // The archive's index can take a few hours to list one.
    const runStart = stamp(NOW);
    for (const url of savedUrls) {
      const av = await getJson(`${AVAILABLE}?url=${encodeURIComponent(url)}`, 45);
      const c = av && av.archived_snapshots && av.archived_snapshots.closest;
      if (c && /^\d{14}$/.test(c.timestamp || '') && c.timestamp >= runStart) snap.confirmed++;
      await sleep(1000);
    }
  }

  keepAlive(state);
  const before = fs.existsSync(STATE_FILE) ? fs.readFileSync(STATE_FILE, 'utf8') : '';
  const after = serialize(state);
  if (after !== before) {
    fs.writeFileSync(`${STATE_FILE}.tmp`, after);
    fs.renameSync(`${STATE_FILE}.tmp`, STATE_FILE);
  }

  // ------------------------------------------------------------ the Summary
  const byKind = (k) => urls.filter((u) => results.get(u).kind === k);
  const pagesOf = (u) => [...links.get(u).pages].join(', ');
  const lines = ['## Link check for faahims.rehab', '',
    `- Outside links checked: **${urls.length}** (site ${counts.site}, wiki ${counts.wiki} across ${wikiPages} pages, repository files ${counts.docs})`,
    `- Loading normally: **${byKind('ok').length}**`,
    `- Broken (404 or 410, or a parked domain): **${byKind('dead').length + byKind('parked').length}**`,
    `- Turned away the automated check (403, 429 and similar): **${byKind('blocked').length}**`,
    `- Did not answer this time: **${byKind('unreachable').length}**`,
    `- Site links served from an archived copy: **${Object.keys(state.links).length}**`];
  if (SAVE) {
    lines.push(`- Snapshots: **${snap.saved}** requested and accepted, ${snap.confirmed} of them already listed in the archive `
      + `(the rest can take a few hours), ${snap.recent} skipped (copy under ${RECENT_DAYS} days old), `
      + `${snap.refused.length} not accepted, ${snap.skipped} left for next week`);
  } else {
    lines.push('- Snapshots: not requested on this run');
  }
  lines.push('');

  table(lines, 'Site links now sent to an archived copy', ['Link', 'Problem', 'Since', 'Archived copy'],
    site.swapped.map((u) => [u, state.links[u].reason, state.links[u].since, state.links[u].archive]));
  const checkFirst = Object.entries(state.links).filter(([, e]) => e.check && !e.pinned);
  table(lines, 'Archived copies to open once (parked domain: confirm the copy shows the old site, then set "pinned": true)',
    ['Link', 'Archived copy'], checkFirst.map(([u, e]) => [u, e.archive]));
  table(lines, 'Site links back on the original (it works again)', ['Link'], site.restored.map((u) => [u]));
  table(lines, 'Site links broken with no archived copy: fix these in scripts/', ['Link', 'Problem', 'Page'],
    site.unresolved.map((u) => [u, results.get(u).reason, pagesOf(u)]));
  table(lines, 'Wiki and repository-file links to fix: replace each link with its archived copy, or remove it',
    ['Page', 'Link', 'Problem', 'Archived copy'], reported);
  table(lines, 'Wiki links between pages that land on Home instead', ['Page', 'Link written as', 'Should be'],
    wikiInternal.map((w) => [w.page, `(${w.target})`, w.fix ? `(${w.fix})` : 'no such page']));
  table(lines, 'Links to faahims.rehab pages that do not exist', ['Where', 'Page', 'Link'],
    ownMissing.map(([w, p, u]) => [w, p, u]));
  table(lines, 'Did not answer: checked again next week, archived copy after a week', ['Link', 'Problem', 'Where'],
    byKind('unreachable').map((u) => [u, results.get(u).reason, pagesOf(u)]));
  table(lines, 'Turned away the automated check: open in a browser if unsure', ['Code', 'Link'],
    byKind('blocked').map((u) => [results.get(u).status, u]));
  table(lines, 'Snapshot requests not accepted: tried again next week', ['Code', 'Link'], snap.refused);

  const report = `${lines.join('\n')}\n`;
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
  console.log(`\n${report}`);
  if (after !== before) console.log(`${STATE_FILE} changed.`);

  const needsPerson = site.unresolved.length + reported.length + wikiInternal.length + ownMissing.length;
  if (needsPerson) {
    console.log(`::error::${needsPerson} link(s) need fixing by hand. See the run's Summary.`);
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(2);
  });
}

module.exports = { htmlLinks, markdownLinks, wikiPageLinks, checkWikiTarget, classify, isParked, serialize };
