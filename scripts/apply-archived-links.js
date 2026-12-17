#!/usr/bin/env node
'use strict';
// Sends broken outside links to their archived copies.
//
// Reads scripts/archived-links.json, which the weekly link check
// (.github/workflows/link-archive.yml) writes, and rewrites each matching
// href in the generated pages to the Wayback Machine copy. Run it after
// fix-tokens.js and before generate-sitemap.js, so a page's date moves when
// one of its links changes. The other scripts rebuild every page from scratch
// on each run, so a link goes back to the original as soon as its entry
// leaves the file.

const fs = require('fs');
const path = require('path');

const STATE_FILE = path.join('scripts', 'archived-links.json');
const TITLE = 'Archived copy. The original page did not load when the links were last checked.';
// Only a Wayback Machine address is accepted as a replacement.
const ARCHIVE_RE = /^https:\/\/web\.archive\.org\/web\/\d{4,14}(?:[a-z]{2}_)?\/https?:\/\/[^\s"'<>`]+$/;

let links = {};
try {
  links = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')).links || {};
} catch (e) {
  if (e.code !== 'ENOENT') {
    console.error(`::error::${STATE_FILE} is not valid JSON (${e.message}). Fix the file; the pages were left unchanged.`);
    process.exit(1);
  }
}

const swaps = new Map();
for (const [url, entry] of Object.entries(links)) {
  if (!entry || typeof entry.archive !== 'string') continue;
  if (!ARCHIVE_RE.test(entry.archive)) {
    console.error(`::warning::Skipped ${url}: "${entry.archive}" is not a Wayback Machine address.`);
    continue;
  }
  swaps.set(url, entry.archive);
}

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const ENTITIES = { amp: '&', quot: '"', '#39': "'" };
const decode = (s) => s.replace(/&(amp|quot|#39);/g, (m, e) => ENTITIES[e]);  // one pass, so "&amp;quot;" stays "&quot;"

let total = 0;
for (const file of fs.readdirSync('.').filter((f) => f.endsWith('.html')).sort()) {
  const html = fs.readFileSync(file, 'utf8');
  let count = 0;
  const out = html.replace(/<a\b[^>]*>/gi, (tag) => {
    const m = tag.match(/\bhref\s*=\s*"([^"]*)"/i);
    if (!m) return tag;
    const href = decode(m[1]);
    const hash = href.indexOf('#');
    const base = hash >= 0 ? href.slice(0, hash) : href;
    const archive = swaps.get(base);
    if (!archive) return tag;
    count++;
    let next = tag.replace(m[0], `href="${escapeAttr(archive + (hash >= 0 ? href.slice(hash) : ''))}"`);
    if (!/\btitle\s*=/i.test(next)) next = next.replace(/^<a\b/i, `<a title="${TITLE}"`);
    return next;
  });
  if (count) {
    fs.writeFileSync(file, out);
    console.log(`${file}: ${count} link(s) sent to an archived copy`);
    total += count;
  }
}
console.log(swaps.size
  ? `${total} link(s) across the site sent to ${swaps.size} archived cop${swaps.size === 1 ? 'y' : 'ies'}.`
  : 'No archived links to apply.');
