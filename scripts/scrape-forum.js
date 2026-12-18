'use strict';
// Writes the faahims.rehab homepage and its site files (robots.txt,
// security.txt, humans.txt, manifest.json, BingSiteAuth.xml, ads.txt, the
// IndexNow key file and 404.html).
//
// The file keeps its old name so the workflow history still lines up. It no
// longer contacts the forum: the old version fetched three forum pages
// through a proxy with stored credentials and then discarded them, so that
// code, and the secrets it needed, are gone.
//
// Output is deterministic. Only the year changes over time (title and the
// security.txt expiry), so a run with no content change commits nothing.

const fs = require('fs');
const { link, cite, DISCLAIMER, CLAIMS, RECORD } = require('./sources');

const YEAR = new Date().getUTCFullYear();
const SITE = 'https://faahims.rehab';
const SITE_NAME = 'FAA HIMS Program';
const FORUM = 'https://hims-victims.freeforums.net/';
const REGISTER = 'https://login.proboards.com/register/7088425';
// IndexNow (Bing, Yandex, Seznam, Naver, Yep). Public by design: the key file
// at the site root is what proves ownership. The workflow sends it with each
// submission, so if it ever changes, change INDEXNOW_KEY in
// .github/workflows/mirror-forum.yml too.
const INDEXNOW_KEY = '768bafe1cce33fc768821c148d7f4cab';

const esc = (v) => String(v)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');
const ldJson = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');

function write(file, text) {
  fs.writeFileSync(file, text);
  console.log(`✓ ${file}`);
}

// ---------- site files ----------

function writeRobots() {
  // Every search engine and AI assistant may read the whole site: the point
  // is to be found and quoted. The named crawlers are listed only to make
  // that explicit (AhrefsBot also feeds the Yep search engine, PetalBot
  // Petal Search). Only SEO-tool crawlers, which send no readers, are kept
  // out.
  write('robots.txt', `# robots.txt for faahims.rehab
# Open to every search engine and AI crawler.

User-agent: *
User-agent: Googlebot
User-agent: Googlebot-Image
User-agent: Bingbot
User-agent: Slurp
User-agent: DuckDuckBot
User-agent: Applebot
User-agent: YandexBot
User-agent: Baiduspider
User-agent: PetalBot
User-agent: SeznamBot
User-agent: Yeti
User-agent: MojeekBot
User-agent: Qwantbot
User-agent: AhrefsBot
User-agent: GPTBot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: anthropic-ai
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: CCBot
User-agent: Amazonbot
User-agent: meta-externalagent
User-agent: cohere-ai
User-agent: MistralAI-User
User-agent: DeepSeekBot
User-agent: Bytespider
User-agent: YouBot
User-agent: DuckAssistBot
User-agent: ia_archiver
User-agent: archive.org_bot
Allow: /

# SEO-tool crawlers that add load without sending readers
User-agent: SemrushBot
User-agent: MJ12bot
User-agent: DotBot
User-agent: BLEXBot
User-agent: DataForSeoBot
Disallow: /

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}/sitemap-index.xml
`);
}

// RFC 9116. Expires rolls forward once a year, on the first build in January,
// so the file never lapses and does not change on any other day.
function writeSecurityTxt() {
  fs.mkdirSync('.well-known', { recursive: true });
  write('.well-known/security.txt', `Contact: https://github.com/faahims-hims-victims/faahims.rehab/security/advisories/new
Expires: ${YEAR + 1}-01-15T00:00:00.000Z
Preferred-Languages: en
Canonical: ${SITE}/.well-known/security.txt
Policy: https://github.com/faahims-hims-victims/faahims.rehab/security/policy
`);
}

function writeHumans() {
  write('humans.txt', `/* SITE */
Site: ${SITE_NAME} (faahims.rehab)
Purpose: Quotes the HIMS program's public claims from their sources, beside the record
Independent: Not affiliated with the FAA or with ALPA's HIMS program
Forum: ${FORUM}
Standards: HTML5, CSS3, Schema.org, Open Graph
Software: Node.js, GitHub Actions, GitHub Pages
`);
}

function writeManifest() {
  const manifest = {
    name: SITE_NAME,
    short_name: 'FAA HIMS',
    description: 'The HIMS program’s claims in its own words, beside the record.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#1a365d',
    lang: 'en-US',
    dir: 'ltr',
    icons: [
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
  write('manifest.json', JSON.stringify(manifest, null, 2) + '\n');
}

function writeBingSiteAuth() {
  write('BingSiteAuth.xml', `<?xml version="1.0"?>
<users>
	<user>A714CE8F721D91B99C79366FCD696D2C</user>
</users>`);
}

function writeIndexNowKey() {
  write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY);
}

// GitHub Pages shows this for any address the site does not have, in place
// of GitHub's own page. Old addresses from the forum-mirror years still get
// visits, so it points to what the site has now.
function writeNotFound() {
  write('404.html', `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Page not found | ${SITE_NAME}</title>
    <meta name="robots" content="noindex, follow">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <meta name="theme-color" content="#1a365d">
    <style>
        * { box-sizing: border-box; }
        body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
               line-height: 1.6; color: #2d3748; background: #fff; }
        header { background: linear-gradient(135deg, #1a365d 0%, #2c5282 100%); color: #fff; padding: 48px 20px; text-align: center; }
        header h1 { margin: 0 0 8px; font-size: 2em; }
        header p { margin: 0; opacity: .9; }
        main { max-width: 760px; margin: 0 auto; padding: 32px 20px 56px; }
        ul { padding-left: 1.2em; }
        li { margin: .45em 0; }
        a { color: #2c5282; }
        .cta { display: inline-block; margin-top: 18px; padding: 12px 26px; border-radius: 6px; color: #fff;
               background: linear-gradient(135deg, #3182ce, #2c5282); text-decoration: none; font-weight: 600; }
    </style>
</head>
<body>
    <header>
        <h1>Page not found</h1>
        <p>This address is not on ${esc(SITE_NAME)} (faahims.rehab), or it has moved.</p>
    </header>
    <main>
        <p>The site no longer mirrors the forum. These pages are here now:</p>
        <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/faq.html">FAA HIMS program FAQ</a></li>
            <li><a href="/faa-hims-guide.html">FAA HIMS program guide</a></li>
            <li><a href="/hims-success-stories.html">HIMS success claims, beside the record</a></li>
            <li><a href="/hims-ame-directory.html">Finding a HIMS AME</a></li>
            <li><a href="/hims-requirements.html">HIMS requirements</a></li>
            <li><a href="/pilot-medical-certification.html">Pilot medical certification</a></li>
            <li><a href="/hims-treatment-facilities.html">HIMS treatment facilities</a></li>
            <li><a href="/aviation-medical-recovery.html">Aviation medical recovery</a></li>
        </ul>
        <p>Forum posts are on the <a href="${FORUM}">HIMS Victims forum</a>.</p>
        <a class="cta" href="${REGISTER}" title="Register for the HIMS Victims forum">Join the pilot forum</a>
    </main>
</body>
</html>
`);
}

function writeAdsTxt() {
  write('ads.txt', `# ads.txt for faahims.rehab
# This site runs no advertising and has no advertising partnerships.
`);
}

// ---------- homepage ----------

function writeIndex() {
  const title = `${SITE_NAME} | Pilot Medical Certification Community ${YEAR}`;
  const description = 'FAA HIMS program claims in the program’s own words, each beside the record, plus how to find a HIMS AME and where to talk with pilots who have been through HIMS.';
  const keywords = 'FAA HIMS program, pilot medical certification, HIMS AME, FAA special issuance, aviation medical examiner, pilot substance abuse recovery, medical certificate reinstatement, HIMS requirements, aviation medical certificate';
  const image = `${SITE}/android-chrome-512x512.png`;

  const structured = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        url: `${SITE}/`,
        name: SITE_NAME,
        alternateName: ['FAA HIMS Program Community', 'FAA HIMS', 'faahims.rehab'],
        inLanguage: 'en-US',
      },
      {
        '@type': 'WebPage',
        '@id': `${SITE}/#webpage`,
        url: `${SITE}/`,
        name: title,
        description,
        inLanguage: 'en-US',
        isPartOf: { '@id': `${SITE}/#website` },
      },
    ],
  };

  const claimCards = CLAIMS.map((c) => `
                    <article class="feature">
                        <h3>${c.figure}: ${c.label}</h3>
                        <blockquote class="claim">“${c.quote}”</blockquote>
                        <p>${c.who}.</p>
                        ${cite(c.key)}
                    </article>`).join('');

  const recordCards = RECORD.map((r) => `
                    <article class="feature">
                        <h3>${r.head}</h3>
                        <p>${r.body}</p>
                        ${cite(...r.keys)}
                    </article>`).join('');

  const resources = [
    ['/faq.html', 'FAA HIMS Program Frequently Asked Questions', 'HIMS Program FAQ', 'Answers to pilots’ questions about the FAA HIMS program, each linked to its source.'],
    ['/faa-hims-guide.html', 'Complete FAA HIMS Program Guide', 'Complete HIMS Guide', 'What the program is, the FAA Step Down Plan timeline, monitoring, and what pilots report paying.'],
    ['/pilot-medical-certification.html', 'Pilot Medical Certification Process', 'Medical Certification Process', 'The 14 CFR 67.107 standard behind special issuance, and what the FAA says a HIMS AME does.'],
    ['/hims-requirements.html', 'FAA HIMS Program Requirements', 'HIMS Program Requirements', 'Requirements from the FAA’s own Step Down Plan, including testing frequency and permanent abstinence.'],
    ['/hims-ame-directory.html', 'Find HIMS Aviation Medical Examiners', 'Find HIMS AME', 'Find a HIMS AME with the FAA’s AME Locator and published list, then check what pilots report.'],
    ['/hims-treatment-facilities.html', 'HIMS Treatment Facilities', 'Treatment Facilities', 'What “FAA-approved” treatment means in the program’s own words.'],
    ['/aviation-medical-recovery.html', 'Aviation Medical Recovery', 'Aviation Recovery', 'Recovery and returning to flight, with accounts pilots have published.'],
    ['/hims-success-stories.html', 'HIMS Program Success Stories', 'Success Stories', 'The program’s success claims, quoted and sourced, beside the record and pilots’ own accounts.'],
  ].map(([href, t, h, d]) => `
                <a href="${href}" class="resource-card" title="${t}">
                    <h3>${h}</h3>
                    <p>${d}</p>
                    <span class="arrow">→</span>
                </a>`).join('');

  const numbers = [
    ['1,510', 'pilots in the program’s relapse database, first-class cases only', 'seminar2021'],
    ['86.3%', 'of those cases with no relapse recorded', 'seminar2021'],
    ['NO', 'documented permission to share the data for research', 'rfiSnyder'],
    ['Year 8+', 'when the FAA’s Step Down Plan reaches maintenance', 'stepDown'],
  ].map(([n, l, k]) => `
                <div class="stat">
                    <div class="stat-number">${n}</div>
                    <div class="stat-label">${l}</div>
                    ${cite(k)}
                </div>`).join('');

  const html = `<!DOCTYPE html>
<html lang="en-US">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="keywords" content="${esc(keywords)}">
    <link rel="canonical" href="${SITE}/">
    <link rel="alternate" hreflang="en" href="${SITE}/">
    <link rel="alternate" hreflang="x-default" href="${SITE}/">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <meta name="author" content="faahims.rehab">
    <meta name="msvalidate.01" content="711C0FBADB80A8DC8B96B8EA2E66BD50">

    <meta property="og:type" content="website">
    <meta property="og:url" content="${SITE}/">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:image" content="${image}">
    <meta property="og:image:width" content="512">
    <meta property="og:image:height" content="512">
    <meta property="og:image:alt" content="${esc(SITE_NAME)}">
    <meta property="og:locale" content="en_US">
    <meta property="og:site_name" content="${esc(SITE_NAME)}">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${esc(title)}">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="${image}">

    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <link rel="manifest" href="/manifest.json">
    <meta name="theme-color" content="#DC2626">
    <link rel="alternate" type="application/rss+xml" title="FAA HIMS Program" href="${SITE}/feed.xml">

    <script type="application/ld+json">
${ldJson(structured)}
    </script>

    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
            line-height: 1.6; color: #2d3748; background: #fff;
        }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
        
        .header { 
            background: linear-gradient(135deg, #1a365d 0%, #2c5282 100%);
            color: white; padding: 80px 0; text-align: center;
        }
        .header h1 { 
            font-size: 3em; margin-bottom: 20px; font-weight: 700;
            line-height: 1.2;
        }
        .header p { font-size: 1.3em; opacity: 0.95; margin-bottom: 10px; }
        
        .build-info {
            background: #f7fafc; padding: 15px; text-align: center;
            font-size: 0.9em; color: #4a5568; font-family: monospace;
            border-bottom: 1px solid #e2e8f0;
        }
        
        /* Internal Navigation for SEO - CRITICAL */
        .nav {
            background: #f8f9fa; padding: 20px 0; border-bottom: 1px solid #e2e8f0;
            position: sticky; top: 0; z-index: 100; box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }
        .nav-links {
            display: flex; justify-content: center; flex-wrap: wrap; gap: 12px;
        }
        .nav-link {
            color: #1a365d; text-decoration: none; font-weight: 600;
            padding: 10px 18px; border-radius: 6px; transition: all 0.3s ease;
            font-size: 0.95em; border: 2px solid transparent;
        }
        .nav-link:hover { 
            background: #e2e8f0; transform: translateY(-2px);
            border-color: #cbd5e0;
        }
        .nav-link.primary {
            background: linear-gradient(135deg, #3182ce, #2c5282);
            color: white; box-shadow: 0 4px 12px rgba(49, 130, 206, 0.3);
        }
        .nav-link.primary:hover {
            background: linear-gradient(135deg, #2c5282, #2a4365);
            box-shadow: 0 6px 16px rgba(49, 130, 206, 0.4);
        }
        
        .redirect-notice { 
            background: #f7fafc; border: 3px solid #3182ce; 
            padding: 40px; margin: 40px auto; border-radius: 8px; 
            text-align: center; max-width: 800px;
            box-shadow: 0 8px 25px rgba(0,0,0,0.1);
        }
        .redirect-notice h2 { color: #1a365d; margin-bottom: 20px; font-size: 1.8em; }
        .redirect-notice .countdown {
            font-size: 1.5em; color: #2c5282; margin: 20px 0;
            font-weight: 700;
        }
        .redirect-notice a {
            color: #3182ce; font-weight: 600; text-decoration: none;
            font-size: 1.1em;
        }
        .redirect-notice a:hover { text-decoration: underline; }
        
        .content { padding: 60px 0; }
        
        /* Resource Cards with Internal Links - SEO CRITICAL */
        .resources {
            background: #f8f9fa; padding: 60px 0; margin: 50px 0;
        }
        .resources h2 {
            text-align: center; font-size: 2.5em; color: #1a365d;
            margin-bottom: 20px; font-weight: 700;
        }
        .resources .subtitle {
            text-align: center; font-size: 1.2em; color: #4a5568;
            margin-bottom: 40px; max-width: 800px; margin-left: auto; margin-right: auto;
        }
        .resource-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
            gap: 25px; margin: 40px 0;
        }
        .resource-card {
            background: white; padding: 30px; border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.08);
            border-left: 5px solid #3182ce;
            transition: all 0.3s ease;
            text-decoration: none;
            display: block;
        }
        .resource-card:hover {
            transform: translateY(-8px);
            box-shadow: 0 12px 30px rgba(0,0,0,0.15);
            border-left-width: 8px;
        }
        .resource-card h3 {
            color: #1a365d; margin-bottom: 15px; font-size: 1.4em;
            font-weight: 600;
        }
        .resource-card p {
            color: #4a5568; line-height: 1.8; font-size: 1em;
        }
        .resource-card .arrow {
            color: #3182ce; font-size: 1.5em; margin-top: 15px;
            display: inline-block; font-weight: bold;
        }
        
        .features { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 30px; margin: 40px 0;
        }
        .feature { 
            padding: 30px; background: white;
            border: 1px solid #e2e8f0; border-radius: 8px;
            border-left: 4px solid #3182ce;
            box-shadow: 0 4px 15px rgba(0,0,0,0.05);
            transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .feature:hover { 
            transform: translateY(-5px);
            box-shadow: 0 8px 25px rgba(0,0,0,0.1);
        }
        .feature h3 { 
            color: #1a365d; margin-bottom: 15px; font-size: 1.3em;
            font-weight: 600;
        }
        .feature p { color: #4a5568; line-height: 1.7; }
        
        .stats { 
            background: #f8f9fa; padding: 60px 0; text-align: center;
            margin: 50px 0;
        }
        .stats h2 {
            font-size: 2.2em; color: #1a365d; margin-bottom: 15px;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 30px; max-width: 1000px; margin: 40px auto;
        }
        .stat {
            background: white; padding: 30px; border-radius: 8px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.08);
            transition: transform 0.3s ease;
        }
        .stat:hover { transform: translateY(-5px); }
        .stat-number {
            font-size: 3em; font-weight: bold; color: #3182ce;
            margin-bottom: 10px;
        }
        .stat-label { font-weight: 600; color: #555; font-size: 1.1em; }
        
        .cta {
            text-align: center; padding: 60px 0;
            background: linear-gradient(135deg, #f8f9fa, #e9ecef);
        }
        .cta h2 { color: #1a365d; margin-bottom: 20px; font-size: 2em; }
        .cta p { font-size: 1.2em; margin: 20px 0; color: #555; max-width: 700px; margin-left: auto; margin-right: auto; }
        .cta-button {
            display: inline-block; margin: 20px 10px;
            padding: 18px 40px; background: linear-gradient(135deg, #3182ce, #2c5282);
            color: white; text-decoration: none; border-radius: 8px;
            font-weight: 600; font-size: 1.1em;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(49, 130, 206, 0.3);
        }
        .cta-button:hover { 
            transform: translateY(-3px);
            box-shadow: 0 6px 20px rgba(49, 130, 206, 0.4);
        }
        .cta-button.secondary {
            background: linear-gradient(135deg, #38a169, #2f855a);
            box-shadow: 0 4px 15px rgba(56, 161, 105, 0.3);
        }
        .cta-button.secondary:hover {
            box-shadow: 0 6px 20px rgba(56, 161, 105, 0.4);
        }
        
        footer {
            background: linear-gradient(135deg, #1a365d, #2c5282);
            color: white; padding: 50px 0; text-align: center;
        }
        footer h3 { font-size: 1.5em; margin-bottom: 15px; }
        footer p { opacity: 0.9; margin: 10px 0; }
        footer a { color: #a0aec0; text-decoration: none; font-weight: 600; transition: color 0.3s; }
        footer a:hover { color: #ffffff; text-decoration: underline; }
        
        @media (max-width: 768px) {
            .header h1 { font-size: 2em; }
            .features { grid-template-columns: 1fr; }
            .nav-links { flex-direction: column; align-items: center; gap: 8px; }
            .resource-grid { grid-template-columns: 1fr; }
        }

        /* Site notice (replaces the old build banner) */
        .site-notice {
            background: #fff8e1; padding: 12px 20px; text-align: center;
            font-size: 0.95em; color: #5f4b00; border-bottom: 1px solid #f0e2a8;
        }

        /* Sources and quotations */
        .source { font-size: 0.9em; margin-top: 12px; color: #4a5568; line-height: 1.6; }
        .source a, .feature p a, .section-note a { color: #2b6cb0; text-decoration: underline; }
        blockquote.claim {
            margin: 0 0 14px; padding: 10px 16px; border-left: 4px solid #3182ce;
            background: #f7fafc; color: #2d3748; font-style: italic; line-height: 1.7;
        }
        .section-heading { text-align: center; font-size: 2em; color: #1a365d; margin: 50px 0 10px; }
        .section-note { text-align: center; max-width: 760px; margin: 10px auto 0; color: #4a5568; }
        .stats .stat-number { font-size: 2.4em; line-height: 1.2; overflow-wrap: anywhere; }
        .stats .stat-label { font-size: 1em; }
        .stat .source { font-size: 0.8em; text-align: left; }
        .features.pairs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        @media (max-width: 768px) {
            .stats .stat-number { font-size: 2em; }
            .section-heading { font-size: 1.6em; }
            .features.pairs { grid-template-columns: 1fr; }
        }
    </style>
</head>
<body>
    <div class="site-notice" role="note">${DISCLAIMER}</div>

    <nav class="nav" aria-label="Main navigation">
        <div class="container">
            <div class="nav-links">
                <a href="/" class="nav-link" title="FAA HIMS Program Home">Home</a>
                <a href="/faq.html" class="nav-link" title="HIMS Program FAQ - Common Questions">HIMS FAQ</a>
                <a href="/faa-hims-guide.html" class="nav-link" title="Complete FAA HIMS Program Guide">HIMS Guide</a>
                <a href="/pilot-medical-certification.html" class="nav-link" title="Pilot Medical Certification Process">Medical Certification</a>
                <a href="/hims-requirements.html" class="nav-link" title="FAA HIMS Program Requirements">HIMS Requirements</a>
                <a href="/aviation-medical-recovery.html" class="nav-link" title="Aviation Medical Recovery Support">Recovery</a>
                <a href="/hims-ame-directory.html" class="nav-link" title="Find HIMS Aviation Medical Examiners">Find HIMS AME</a>
                <a href="/hims-treatment-facilities.html" class="nav-link" title="HIMS Treatment Facilities">Treatment Centers</a>
                <a href="/hims-success-stories.html" class="nav-link" title="HIMS Program Success Stories">Success Stories</a>
                <a href="${FORUM}" class="nav-link primary" title="HIMS Victims pilot forum">Community Forum →</a>
            </div>
        </div>
    </nav>

    <header class="header">
        <div class="container">
            <h1>${esc(SITE_NAME)}</h1>
            <p class="hero-sub">The program’s claims, in its own words</p>
            <p>Each claim on this site is quoted from its source and set beside the record.</p>
        </div>
    </header>

    <main class="content">
        <div class="container">
            <div class="redirect-notice">
                <h2>Talk with pilots who have been through HIMS</h2>
                <p style="font-size:1.1em;color:#4a5568;margin:15px 0">The HIMS Victims forum is an independent pilot community.</p>
                <div class="countdown">
                    <a href="${FORUM}">HIMS Victims Forum →</a>
                </div>
                <p style="margin-top:15px;color:#4a5568">Pilots there compare notes on HIMS AMEs, testing, costs and timelines.</p>
            </div>

            <section aria-labelledby="claims-heading">
                <h2 id="claims-heading" class="section-heading">The HIMS success rate, in the program’s own words</h2>
                <div class="features pairs">${claimCards}
                </div>
            </section>

            <section aria-labelledby="record-heading">
                <h2 id="record-heading" class="section-heading">The record behind the claims</h2>
                <div class="features">${recordCards}
                </div>
                <p class="section-note">Read the claims and the record side by side, with accounts pilots have published: <a href="/hims-success-stories.html">HIMS success stories, in the program’s own words</a>.</p>
            </section>
        </div>
    </main>

    <section class="resources" aria-labelledby="resources-heading">
        <div class="container">
            <h2 id="resources-heading">FAA HIMS Program Resources & Guidance</h2>
            <p class="subtitle">Guides for pilots facing the FAA HIMS program, with each claim linked to its source.</p>
            <div class="resource-grid">${resources}
            </div>
        </div>
    </section>

    <section class="stats" aria-labelledby="stats-heading">
        <div class="container">
            <h2 id="stats-heading">The numbers behind the claim</h2>
            <p style="font-size:1.2em;color:#555;margin:15px 0">From the program’s own slides and answers, and the FAA’s own plan.</p>
            <div class="stats-grid">${numbers}
            </div>
        </div>
    </section>

    <section class="cta" aria-labelledby="cta-heading">
        <div class="container">
            <h2 id="cta-heading">Hear from pilots who have been through it</h2>
            <p>Read what pilots report before you decide anything about HIMS.</p>
            <a href="${REGISTER}" class="cta-button" title="Register for the HIMS Victims forum">Join the pilot forum</a>
            <a href="${FORUM}" class="cta-button secondary" title="Browse the HIMS Victims forum">Browse the forum</a>
        </div>
    </section>

    <footer>
        <div class="container">
            <h3>${esc(SITE_NAME)}</h3>
            <p style="margin:15px auto;max-width:760px">${DISCLAIMER}</p>
            <p style="font-size:1.1em;margin:15px 0">
                <a href="${FORUM}" title="HIMS Victims pilot forum">hims-victims.freeforums.net</a>
            </p>
            <p style="margin:15px 0">
                <a href="/" title="FAA HIMS Home">Home</a> •
                <a href="/faq.html" title="HIMS Program FAQ">FAQ</a> •
                <a href="/faa-hims-guide.html" title="HIMS Guide">HIMS Guide</a> •
                <a href="/pilot-medical-certification.html" title="Medical Certification">Certification</a> •
                <a href="/hims-requirements.html" title="HIMS Requirements">Requirements</a> •
                <a href="/aviation-medical-recovery.html" title="Aviation Recovery">Recovery</a> •
                <a href="/hims-ame-directory.html" title="HIMS AME Directory">Find AME</a> •
                <a href="/hims-treatment-facilities.html" title="Treatment Facilities">Treatment</a> •
                <a href="/hims-success-stories.html" title="Success Stories">Success Stories</a>
            </p>
            <p style="margin:20px 0;padding-top:15px;border-top:1px solid rgba(255,255,255,0.15)">
                <strong>HIMS Resource Network:</strong><br>
                ${link('info')} •
                ${link('p4hr')} •
                ${link('wiki', 'HIMS Reference Article')} •
                ${link('compass', 'Independent AME Guidance')} •
                ${link('forum', 'Pilot Community Forum')}
            </p>
        </div>
    </footer>
</body>
</html>
`;
  write('index.html', html);
}

writeRobots();
writeSecurityTxt();
writeHumans();
writeManifest();
writeBingSiteAuth();
writeAdsTxt();
writeIndexNowKey();
writeNotFound();
writeIndex();
