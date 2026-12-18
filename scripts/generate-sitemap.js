'use strict';
// Writes sitemap.xml, sitemap-index.xml, the RSS feed (feed.xml and its copy
// rss.xml) and llms.txt. Run it last, after fix-tokens.js, so it sees the
// final pages.
//
// Each page's date is the day its content last changed. The build hashes every
// page and compares the hash with sitemap-state.json, so a date moves only
// when the page really changes. Search engines use lastmod only when it is
// accurate, and an unchanged site produces no commit.

const fs = require('fs');
const crypto = require('crypto');

const SITE = 'https://faahims.rehab';
const STATE_FILE = 'sitemap-state.json';

const PAGES = [
  { file: 'index.html', loc: `${SITE}/`, changefreq: 'weekly', priority: '1.0' },
  { file: 'faa-hims-guide.html', loc: `${SITE}/faa-hims-guide.html`, changefreq: 'monthly', priority: '0.9' },
  { file: 'pilot-medical-certification.html', loc: `${SITE}/pilot-medical-certification.html`, changefreq: 'monthly', priority: '0.9' },
  { file: 'faq.html', loc: `${SITE}/faq.html`, changefreq: 'monthly', priority: '0.9' },
  { file: 'hims-requirements.html', loc: `${SITE}/hims-requirements.html`, changefreq: 'monthly', priority: '0.8' },
  { file: 'hims-ame-directory.html', loc: `${SITE}/hims-ame-directory.html`, changefreq: 'monthly', priority: '0.8' },
  { file: 'hims-treatment-facilities.html', loc: `${SITE}/hims-treatment-facilities.html`, changefreq: 'monthly', priority: '0.8' },
  { file: 'hims-success-stories.html', loc: `${SITE}/hims-success-stories.html`, changefreq: 'monthly', priority: '0.8' },
  { file: 'aviation-medical-recovery.html', loc: `${SITE}/aviation-medical-recovery.html`, changefreq: 'monthly', priority: '0.8' },
];

const today = new Date().toISOString().slice(0, 10);

let state = {};
try {
  state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
} catch (e) {
  console.log(`No usable ${STATE_FILE}; every page is dated ${today}.`);
}

// The <title> and meta description are already HTML-escaped by the page
// generators, which also makes them safe inside XML.
const grab = (html, re, file) => {
  const m = html.match(re);
  if (!m) throw new Error(`generate-sitemap: ${file} has no ${re}`);
  return m[1];
};

const next = {};
const entries = PAGES.map((page) => {
  if (!fs.existsSync(page.file)) throw new Error(`generate-sitemap: ${page.file} is missing`);
  const html = fs.readFileSync(page.file, 'utf8');
  const hash = crypto.createHash('sha256').update(html).digest('hex');
  const prev = state[page.file];
  const lastmod = prev && prev.hash === hash && prev.lastmod ? prev.lastmod : today;
  next[page.file] = { hash, lastmod };
  return {
    ...page,
    lastmod,
    title: grab(html, /<title>([^<]*)<\/title>/, page.file),
    description: grab(html, /<meta name="description" content="([^"]*)">/, page.file),
  };
});

fs.writeFileSync(STATE_FILE, JSON.stringify(next, null, 2) + '\n');

// llms.txt (llmstxt.org): a plain index of the site for AI assistants, built
// from the same titles and descriptions as the sitemap.
const plain = (v) => String(v)
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&amp;/g, '&');
fs.writeFileSync('llms.txt', `# FAA HIMS Program (faahims.rehab)

> The FAA HIMS program's public success claims, quoted from their sources and set beside the record, with real accounts pilots have published, a guide to finding a HIMS AME, and where to talk with pilots who have been through HIMS. Independent: not affiliated with the FAA or with ALPA's HIMS program.

## Pages

${entries.map((e) => `- [${plain(e.title)}](${e.loc}): ${plain(e.description)}`).join('\n')}

## Related

- [FAA HIMS Wiki](https://faahims.wiki/): Sourced reference article on the HIMS program, with a searchable archive of the primary documents
- [HIMS Victims forum](https://hims-victims.freeforums.net/): Independent forum where pilots compare notes on HIMS AMEs, testing, costs and timelines
- [Pilots for HIMS Reform](https://pilotsforhimsreform.org/): Pilot advocacy organization working to reform the HIMS program
`);

const newest = entries.map((e) => e.lastmod).sort().pop();
const rfc822 = (day) => new Date(`${day}T00:00:00Z`).toUTCString();

fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${e.lastmod}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`).join('\n')}
</urlset>
`);

fs.writeFileSync('sitemap-index.xml', `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${SITE}/sitemap.xml</loc>
    <lastmod>${newest}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${SITE}/feed.xml</loc>
    <lastmod>${newest}</lastmod>
  </sitemap>
</sitemapindex>
`);

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>FAA HIMS Program</title>
    <link>${SITE}/</link>
    <description>The HIMS program’s claims in its own words, each beside the record.</description>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml" />
    <language>en-us</language>
    <lastBuildDate>${rfc822(newest)}</lastBuildDate>
${entries.map((e) => `    <item>
      <title>${e.title}</title>
      <link>${e.loc}</link>
      <guid isPermaLink="true">${e.loc}</guid>
      <pubDate>${rfc822(e.lastmod)}</pubDate>
      <description>${e.description}</description>
    </item>`).join('\n')}
  </channel>
</rss>
`;
fs.writeFileSync('feed.xml', feed);
fs.writeFileSync('rss.xml', feed);

console.log(`✓ sitemap.xml, sitemap-index.xml, feed.xml, rss.xml (${entries.length} pages, newest ${newest})`);
