'use strict';
// Builds the eight content pages of faahims.rehab.
//
// The pages keep the look and keyword titles of an official program site.
// Their content is the HIMS program in its own words: every program claim is
// quoted from its source and set beside the record (see scripts/sources.js).
//
// Output is deterministic. Nothing here depends on the clock except the title
// year, so a build with no content change produces byte-identical pages and
// the workflow has nothing to commit.

const fs = require('fs');
const { link, cite, DISCLAIMER, CLAIMS, RECORD, STORIES } = require('./sources');

const YEAR = new Date().getUTCFullYear();
const SITE = 'https://faahims.rehab';
const SITE_NAME = 'FAA HIMS Program';

const esc = (v) => String(v)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

// JSON for a <script type="application/ld+json"> block.
const ldJson = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');

const p = (html) => `<p>${html}</p>`;
const card = (heading, body) => `
            <div class="feature">
                <h3>${heading}</h3>
                ${body}
            </div>`;
const claimCard = (c) => card(`${c.figure}: ${c.label}`,
  `<blockquote class="claim">“${c.quote}”</blockquote>${p(c.who + '.')}${cite(c.key)}`);
const recordCard = (r) => card(r.head, p(r.body) + cite(...r.keys));
const storyCard = (s) => card(s.head, p(s.body) + `<p class="source">Read it: ${link(s.key)}</p>`);
const successPage = '<a href="/hims-success-stories.html">HIMS success stories, in the program’s own words</a>';

function createSEOLandingPage(filename, title, description, keywords, content, focusKeywords) {
  // ${YEAR} written in single-quoted call-site strings is substituted here.
  const substYear = (v) => (typeof v === 'string' ? v.replace(/\$\{\s*YEAR\s*\}/g, YEAR) : v);
  title = substYear(title);
  description = substYear(description);
  keywords = substYear(keywords);
  content = substYear(content);
  const pageUrl = `${SITE}/${filename}`;
  const image = `${SITE}/android-chrome-512x512.png`;
  const heading = title.split('|')[0].trim();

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
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: 'en-US',
        isPartOf: { '@id': `${SITE}/#website` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: heading, item: pageUrl },
        ],
      },
    ],
  };

  const stats = CLAIMS.map((c) => `
                <div class="stat">
                    <div class="stat-number">${c.figure}</div>
                    <div class="stat-label">${c.label}</div>
                    ${cite(c.key)}
                </div>`).join('');

  const html = `<!DOCTYPE html>
<html lang="en-US">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <meta name="keywords" content="${esc(keywords)}">
    <link rel="canonical" href="${pageUrl}">
    <link rel="alternate" hreflang="en" href="${pageUrl}">
    <link rel="alternate" hreflang="x-default" href="${pageUrl}">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <meta name="author" content="faahims.rehab">

    <meta property="og:type" content="website">
    <meta property="og:url" content="${pageUrl}">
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
    <meta name="theme-color" content="#1a365d">

    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <link rel="manifest" href="/manifest.json">
    <link rel="alternate" type="application/rss+xml" title="FAA HIMS Program" href="${SITE}/feed.xml">

    <script type="application/ld+json">
${ldJson(structured)}
    </script>

    <style>
        /* Critical CSS - Above the Fold Optimization */
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
            line-height: 1.7; color: #2d3748; background: #fff;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }
        .container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
        
        /* Build Info Banner */
        .build-info-banner {
            background: #f7fafc; padding: 12px 20px; text-align: center;
            font-size: 0.9em; color: #4a5568;
            font-family: 'Courier New', monospace; border-bottom: 1px solid #e2e8f0;
        }
        
        /* Navigation - Internal Linking for SEO */
        .nav {
            background: #f8f9fa; padding: 20px 0; border-bottom: 1px solid #e2e8f0;
            position: sticky; top: 0; z-index: 100;
        }
        .nav-links {
            display: flex; justify-content: center; flex-wrap: wrap; gap: 15px;
        }
        .nav-link {
            color: #1a365d; text-decoration: none; font-weight: 600;
            padding: 8px 16px; border-radius: 4px; transition: all 0.3s ease;
            font-size: 0.95em;
        }
        .nav-link:hover { background: #e2e8f0; transform: translateY(-2px); }
        .nav-link.active { background: #e6f7ff; color: #3182ce; }
        
        /* Hero Section */
        .hero { 
            background: linear-gradient(135deg, #1a365d 0%, #2c5282 100%);
            color: white; padding: 80px 0; text-align: center;
        }
        .hero h1 { 
            font-size: 3.2em; margin-bottom: 20px; font-weight: 700;
            line-height: 1.2; text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .hero p { font-size: 1.4em; margin-bottom: 15px; opacity: 0.95; }
        .hero .subtitle { font-size: 1.1em; opacity: 0.85; font-weight: 400; }
        
        /* Redirect Notice */
        .redirect-notice { 
            background: #f7fafc; border: 3px solid #3182ce; 
            padding: 35px; margin: 35px 0; border-radius: 8px; 
            text-align: center; font-weight: 600;
            box-shadow: 0 8px 25px rgba(0,0,0,0.1);
        }
        
        /* Content Section */
        .content-section { padding: 60px 0; }
        .content-section h2 {
            font-size: 2.2em; color: #1a365d; margin-bottom: 30px;
            text-align: center; font-weight: 700;
        }
        
        /* Features Grid */
        .features { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
            gap: 30px; margin: 40px 0;
        }
        .feature { 
            background: white; padding: 35px; border-radius: 8px;
            box-shadow: 0 8px 25px rgba(0,0,0,0.08);
            border-left: 5px solid #3182ce;
            transition: all 0.3s ease;
        }
        .feature:hover { 
            transform: translateY(-8px);
            box-shadow: 0 12px 35px rgba(0,0,0,0.12);
        }
        .feature h3 { 
            color: #1a365d; margin-bottom: 18px; font-size: 1.4em;
            font-weight: 600;
        }
        .feature p {
            color: #4a5568; line-height: 1.8; font-size: 1.05em;
        }
        
        /* Info Boxes */
        .info-box {
            padding: 30px; margin: 40px 0; border-radius: 8px;
            border-left: 5px solid;
        }
        .info-box.blue {
            background: #e6f7ff; border-color: #1890ff;
        }
        .info-box.blue h2, .info-box.blue h3 {
            color: #0050b3;
        }
        .info-box.blue p {
            color: #0050b3;
        }
        .info-box.green {
            background: #d4edda; border-color: #28a745;
        }
        .info-box.green h2, .info-box.green h3 {
            color: #155724;
        }
        .info-box.green p {
            color: #155724;
        }
        .info-box.yellow {
            background: #fff3cd; border-color: #ffc107;
        }
        .info-box.yellow h2, .info-box.yellow h3 {
            color: #856404;
        }
        .info-box.yellow p {
            color: #856404;
        }
        
        /* CTA Buttons */
        .cta-primary { 
            background: linear-gradient(135deg, #3182ce, #2c5282); 
            color: white; padding: 22px 45px; 
            text-decoration: none; border-radius: 8px; 
            font-weight: 700; font-size: 1.3em;
            display: inline-block; margin: 20px 15px;
            transition: all 0.3s ease;
            box-shadow: 0 6px 20px rgba(49, 130, 206, 0.3);
        }
        .cta-primary:hover { 
            background: linear-gradient(135deg, #2c5282, #2a4365);
            transform: translateY(-4px);
            box-shadow: 0 8px 28px rgba(49, 130, 206, 0.4);
        }
        
        .cta-secondary {
            background: linear-gradient(135deg, #38a169, #2f855a); 
            color: white; padding: 18px 35px; 
            text-decoration: none; border-radius: 8px; 
            font-weight: 600; font-size: 1.1em;
            display: inline-block; margin: 15px 10px;
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(56, 161, 105, 0.3);
        }
        .cta-secondary:hover {
            background: linear-gradient(135deg, #2f855a, #276749);
            transform: translateY(-3px);
            box-shadow: 0 6px 20px rgba(56, 161, 105, 0.4);
        }
        
        /* Stats Showcase */
        .stats-showcase { 
            background: #f8f9fa; padding: 60px 0; text-align: center;
            margin: 50px 0;
        }
        .stats { 
            display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 30px; margin: 40px 0;
        }
        .stat { 
            background: white; padding: 35px; border-radius: 8px; 
            box-shadow: 0 6px 20px rgba(0,0,0,0.08);
            transition: transform 0.3s ease;
        }
        .stat:hover { transform: translateY(-5px); }
        .stat-number { 
            font-size: 3.5em; font-weight: bold; color: #3182ce; 
            margin-bottom: 10px;
        }
        .stat-label { font-weight: 600; color: #555; font-size: 1.1em; }
        
        /* Footer */
        footer {
            background: linear-gradient(135deg, #1a365d, #2c5282);
            color: white; padding: 60px 0; text-align: center;
        }
        footer h3 { font-size: 1.8em; margin-bottom: 20px; }
        footer p { opacity: 0.9; margin: 12px 0; line-height: 1.8; }
        footer a { 
            color: #a0aec0; text-decoration: none; font-weight: 600;
            transition: color 0.3s;
        }
        footer a:hover { color: #ffffff; text-decoration: underline; }
        
        /* Responsive Design */
        @media (max-width: 768px) {
            .hero h1 { font-size: 2.2em; }
            .hero p { font-size: 1.2em; }
            .features { grid-template-columns: 1fr; }
            .nav-links { flex-direction: column; align-items: center; }
            .stat-number { font-size: 2.8em; }
        }
        
        /* Accessibility */
        .sr-only {
            position: absolute; width: 1px; height: 1px;
            padding: 0; margin: -1px; overflow: hidden;
            clip: rect(0,0,0,0); border: 0;
        }
        
        /* Print Styles */
        @media print {
            .nav, .redirect-notice, footer { display: none; }
        }

        /* Site notice (replaces the old build banner) */
        .site-notice {
            background: #fff8e1; padding: 12px 20px; text-align: center;
            font-size: 0.95em; color: #5f4b00; border-bottom: 1px solid #f0e2a8;
        }

        /* Sources and quotations */
        .source { font-size: 0.9em; margin-top: 12px; color: #4a5568; line-height: 1.6; }
        .source a, .feature p a, .info-box p a { color: #2b6cb0; text-decoration: underline; }
        blockquote.claim {
            margin: 0 0 14px; padding: 10px 16px; border-left: 4px solid #3182ce;
            background: #f7fafc; color: #2d3748; font-style: italic; line-height: 1.7;
        }
        .section-heading { font-size: 1.8em; color: #1a365d; margin: 50px 0 10px; text-align: center; }
        .stats .stat-number { font-size: 2.4em; line-height: 1.2; overflow-wrap: anywhere; }
        .stats .stat-label { font-size: 1em; }
        .stats .source { font-size: 0.8em; text-align: left; }
        .stats-note { max-width: 760px; margin: 10px auto 0; font-size: 1.05em; color: #4a5568; }
        .stats-note a { color: #2b6cb0; }
        .hero .redirect-notice { color: #1a365d; }
        .hero .redirect-notice p { font-size: 1.1em; }
        @media (max-width: 768px) {
            .stats .stat-number { font-size: 2em; }
            .section-heading { font-size: 1.5em; }
            .content-section h2, .info-box h2 { font-size: 1.6em; }
        }
    </style>
</head>
<body>
    <div class="site-notice" role="note">${DISCLAIMER}</div>

    <nav class="nav" aria-label="Main navigation">
        <div class="container">
            <div class="nav-links">
                <a href="/" class="nav-link" title="FAA HIMS Program Home">Home</a>
                <a href="/faq.html" class="nav-link" title="HIMS Program FAQ">FAQ</a>
                <a href="/faa-hims-guide.html" class="nav-link" title="Complete HIMS Guide">HIMS Guide</a>
                <a href="/pilot-medical-certification.html" class="nav-link" title="Pilot Medical Certification">Certification</a>
                <a href="/hims-requirements.html" class="nav-link" title="HIMS Requirements">Requirements</a>
                <a href="/aviation-medical-recovery.html" class="nav-link" title="Aviation Recovery">Recovery</a>
                <a href="/hims-ame-directory.html" class="nav-link" title="HIMS AME Directory">Find AME</a>
                <a href="/hims-treatment-facilities.html" class="nav-link" title="Treatment Facilities">Treatment</a>
                <a href="/hims-success-stories.html" class="nav-link" title="Success Stories">Success Stories</a>
                <a href="https://hims-victims.freeforums.net/" class="nav-link active" title="HIMS Victims pilot forum">Forum →</a>
            </div>
        </div>
    </nav>

    <section class="hero" aria-label="Page title">
        <div class="container">
            <h1>${esc(heading)}</h1>
            <p>The HIMS program in its own words, with the record behind each claim.</p>

            <div class="redirect-notice">
                <strong>Talk with pilots who have been through HIMS</strong><br>
                <div style="font-size:1.3em;color:#2c5282;margin:15px 0;font-weight:700">
                    <a href="https://login.proboards.com/register/7088425" title="Register for the HIMS Victims forum" style="color:#3182ce;font-weight:bold;text-decoration:none;font-size:1.1em">Join the HIMS Victims pilot forum →</a>
                </div>
                <p style="margin-top:15px;color:#4a5568">An independent forum where pilots compare notes on HIMS AMEs, testing, costs and timelines.</p>
            </div>
        </div>
    </section>

    <main class="content-section">
        <div class="container">
            ${content}
        </div>
    </main>

    <section class="stats-showcase" aria-labelledby="stats-heading">
        <div class="container">
            <h2 id="stats-heading">The HIMS success rate, in the program’s own words</h2>
            <div class="stats">${stats}
            </div>
            <p class="stats-note">The National Academies could not substantiate these figures. See the record behind each one: ${successPage}.</p>
        </div>
    </section>

    <section style="text-align:center;padding:60px 0;background:linear-gradient(135deg,#f8f9fa,#e9ecef)" aria-labelledby="cta-heading">
        <div class="container">
            <h2 id="cta-heading" style="margin-bottom:25px;color:#1a365d;font-size:2.2em">Hear from pilots who have been through it</h2>
            <p style="font-size:1.3em;margin-bottom:35px;color:#555;max-width:700px;margin-left:auto;margin-right:auto">Read what pilots report before you decide anything about HIMS.</p>
            <a href="https://login.proboards.com/register/7088425" class="cta-primary" title="Register for the HIMS Victims forum">Join the pilot forum</a>
            <a href="https://hims-victims.freeforums.net/" class="cta-secondary" title="Browse the HIMS Victims forum">Browse the forum</a>
        </div>
    </section>

    <footer>
        <div class="container">
            <h3>${esc(SITE_NAME)}</h3>
            <p style="font-size:1.05em;margin:20px auto;max-width:760px">${DISCLAIMER}</p>
            <p style="font-size:1.2em;margin:20px 0">
                <a href="https://hims-victims.freeforums.net/" title="HIMS Victims pilot forum">hims-victims.freeforums.net</a>
            </p>
            <p style="margin:20px 0">
                <a href="/" title="FAA HIMS Home">Home</a> •
                <a href="/faq.html" title="HIMS FAQ">FAQ</a> •
                <a href="/faa-hims-guide.html" title="HIMS Guide">Guide</a> •
                <a href="/pilot-medical-certification.html" title="Certification">Certification</a> •
                <a href="/hims-requirements.html" title="Requirements">Requirements</a> •
                <a href="/aviation-medical-recovery.html" title="Recovery">Recovery</a> •
                <a href="/hims-ame-directory.html" title="AME Directory">Find AME</a> •
                <a href="/hims-treatment-facilities.html" title="Treatment">Treatment</a> •
                <a href="/hims-success-stories.html" title="Success">Success Stories</a>
            </p>
            <p style="margin:20px 0;padding-top:15px;border-top:1px solid rgba(255,255,255,0.15)">
                <strong>HIMS Resource Network:</strong><br>
                <a href="https://himsprogram.info/" title="FAA HIMS Program Information">HIMS Program Information</a> •
                <a href="https://pilotsforhimsreform.org/" title="Pilots for HIMS Reform">FAA HIMS Reform Advocacy</a> •
                <a href="https://faahims.wiki/" title="FAAHIMS.wiki">HIMS Reference Article</a> •
                <a href="https://www.aeromedicalcompass.org/" title="Aeromedical Compass AME Directory">Independent AME Guidance</a> •
                <a href="https://hims-victims.freeforums.net/" title="HIMS Victims pilot forum">Pilot Community Forum</a>
            </p>
        </div>
    </footer>
</body>
</html>
`;

  fs.writeFileSync(filename, html);
  console.log(`✓ ${filename}`);
}

// ==========================================
// CONTENT PAGES
// ==========================================

// FAA HIMS GUIDE
createSEOLandingPage(
  'faa-hims-guide.html',
  'Complete FAA HIMS Program Guide ${YEAR} | Requirements, Timeline & Success Strategies',
  'Guide to the FAA HIMS program: what it is, the FAA Step Down Plan timeline, monitoring and testing, what pilots report paying, and the success-rate claims set beside the record.',
  'FAA HIMS program guide, HIMS requirements ${YEAR}, pilot medical certification process, HIMS program timeline, aviation medical certification',
  `
    <h2>Complete FAA HIMS Program Guide for Pilots</h2>
    <div class="features">${[
    card('What the HIMS program is',
      p('HIMS (Human Intervention Motivation Study) is the monitoring program used when pilots return to flying after a substance dependence or abuse finding. The FAA’s own FAQ puts it plainly: “The HIMS program is an industry program.” It runs through participating airlines and pilot unions, and pilots at airlines without one “can still be monitored by a HIMS-trained AME.”') + cite('faaFaq')),
    card('How long it takes: the FAA Step Down Plan',
      p('The FAA’s Step Down Plan counts four phases from the first special issuance: Initial (year 1), Early (years 2 to 4), Advanced (years 5 to 7) and Maintenance (year 8 and on). The plan says “Progression is NOT guaranteed” and that “Permanent abstinence from mind and mood altering substances is required for the duration of the flying career.”') +
      p('If a pilot relapses or an authorization is withdrawn “at ANY TIME,” the FAA restarts the time-in-phase clock from the new special issuance.') + cite('stepDown', 'faaFaq')),
    card('What monitoring involves',
      p('In the first two phases the plan lists 14 random tests a year (or Soberlink), monthly peer pilot and chief pilot or management assessments, twice weekly support group meetings and a HIMS AME visit every 3 months.') +
      p('Phase three lists 4 PEth tests a year with weekly meetings. HIMS AME visits move to every 6 months.') + cite('stepDown')),
    card('What pilots report paying',
      p('Pilots who have published their accounts describe large out-of-pocket bills and long periods without pay. One veteran pilot’s family reports spending over $30,000, and an airline pilot who self-admitted describes nearly two years out of work.') +
      `<p class="source">Accounts: ${link('storyVeteran')}; ${link('storyBrave')}</p>`),
    card('Where the success figure comes from',
      p('Program sources put the HIMS success rate between 85% and nearly 90%. The program’s own 2021 slides report relapse figures from a database of first-class cases only, which depends on AMEs filing a datasheet. The National Academies could not substantiate the claims.') +
      `<p class="source">The quotes and the record: ${successPage}</p>`),
    card('Independent help',
      p(`Pilots who have been through HIMS compare notes on the ${link('forum')}. ${link('p4hr')} publishes pilot accounts and tracks reform efforts.`)),
  ].join('')}
    </div>
  `,
  ['FAA HIMS program', 'HIMS requirements', 'pilot medical certification', 'HIMS program timeline', 'aviation medical evaluation']
);

// PILOT MEDICAL CERTIFICATION
createSEOLandingPage(
  'pilot-medical-certification.html',
  'Pilot Medical Certification & FAA HIMS Program | Special Issuance Guide ${YEAR}',
  'Pilot medical certification and the FAA HIMS program: the 14 CFR 67.107 standard, special issuance, what a HIMS AME does, and how to check an AME with the FAA.',
  'pilot medical certification, FAA medical certificate, aviation medical examination, FAA special issuance, HIMS medical certification',
  `
    <h2>Pilot Medical Certification & FAA HIMS Program</h2>
    <div class="features">${[
    card('Aviation Medical Certification Process',
      p('The FAA issues medical certificates in three classes, from first class for airline transport pilots to third class for private pilots. For pilots in HIMS, certification also involves evaluations by a HIMS AME and ongoing monitoring.')),
    card('The regulation behind it',
      p('Under 14 CFR 67.107, substance dependence is disqualifying “except where there is established clinical evidence, satisfactory to the Federal Air Surgeon, of recovery, including sustained total abstinence from the substance(s) for not less than the preceding 2 years.”') + cite('cfr67107')),
    card('FAA Special Issuance Medical Certificate',
      p('A special issuance lets a pilot who falls short of a standard requirement fly once fitness is shown through additional documentation and monitoring. HIMS pilots fly under a special issuance with conditions set in the FAA’s authorization letter, and monitoring steps down under the FAA’s Step Down Plan, which states “Progression is NOT guaranteed.”') + cite('stepDown')),
    card('What a HIMS AME does',
      p('In the FAA’s words, a HIMS AME “guides pilots/ATCS through FAA requirements, reviews outside evaluations (psychiatric, neuropsychological, treatment records), and submits comprehensive medical documents and recommendation to the FAA.” The HIMS AME also “conducts mandated periodic face-to-face evaluations.”') + cite('faaEvaluators')),
    card('Medical Certificate Reinstatement Path',
      p('Return to flying comes through a special issuance after treatment, followed by years of monitoring. Under the Step Down Plan the maintenance phase begins in year 8, and abstinence is required for the rest of the flying career.') + cite('stepDown')),
    card('Selecting a HIMS AME',
      p(`Check that the doctor appears as a HIMS AME in the ${link('ameLocator')} (filter the AME Type/Designation dropdown for “HIMS AME”) or on the FAA’s published list. Then read what pilots report about specific evaluators on ${link('compass')}.`) + cite('faaEvaluators', 'himsAmeList')),
    card('Documentation Standards for Certification',
      p('Essential documentation for medical certification: Complete medical records from all healthcare providers, comprehensive substance abuse treatment documentation, all drug and alcohol testing results with chain of custody, regular HIMS AME evaluation reports, support group attendance logs and participation records, psychological evaluation results, employer communications and return-to-work documentation, aftercare plan and continuing care documentation, and all correspondence with FAA Aerospace Medical Certification Division. Keep your own copy of everything.')),
    card('Career Considerations During HIMS',
      p('Navigating career implications: Understanding employer medical leave and return-to-work policies, maintaining required certifications and currency during time away from flying, careful financial planning for program duration and costs, building strong support system within aviation community, staying current with aviation industry developments, preparing for return to flight operations with proper documentation, understanding employment rights and protections, and leveraging pilot assistance programs for support throughout process.')),
  ].join('')}
    </div>
  `,
  ['pilot medical certification', 'FAA medical certificate', 'aviation medical exam', 'HIMS AME', 'FAA special issuance', 'medical certificate reinstatement']
);

// HIMS REQUIREMENTS
createSEOLandingPage(
  'hims-requirements.html',
  'FAA HIMS Program Requirements ${YEAR} | Complete Compliance Guide for Pilots',
  'FAA HIMS program requirements from the FAA’s own Step Down Plan: phases, testing frequency, monitoring, treatment and permanent abstinence for the flying career.',
  'HIMS program requirements, FAA HIMS compliance, aviation medical standards, HIMS monitoring requirements, pilot testing protocols',
  `
    <h2>Complete FAA HIMS Program Requirements Guide</h2>
    <div class="features">${[
    card('Core HIMS Program Requirements',
      p('The FAA’s Step Down Plan states the core requirement in one line: “Permanent abstinence from mind and mood altering substances is required for the duration of the flying career.” Treatment must be accepted by the HIMS AME and the FAA, and monitoring continues in phases for years after the first special issuance.') + cite('stepDown')),
    card('Drug and Alcohol Testing Protocols',
      p('The plan lists 14 random tests a year (or Soberlink) in the first two phases and 4 PEth tests a year in the third. It calls these minimums: “The testing frequencies listed are minimums and may be increased at the discretion of the HIMS AME.”') + cite('stepDown') +
      p('Testing includes alcohol biomarkers such as EtG and PEth. Ann Marie Kelly’s account describes two positive PEth results she says were wrong, with no appeal and no retest.') + `<p class="source">Account: ${link('storyAnnMarie')}</p>`),
    card('Treatment: what HIMS looks for in a facility',
      p('In written answers to the National Academies, HIMS said airlines have agreements with “a limited number of treatment center[s]” to waive medical necessity criteria so pilots can be admitted “for a 28+ day treatment program.” It described “about a dozen facilities across the US that airlines use to treat pilots.”') + cite('rfiSnyder')),
    card('Who monitors you',
      p('In the first two phases the Step Down Plan lists monthly assessments by a peer pilot and by the chief pilot or management, alongside the HIMS AME. A HIMS psychiatrist or addiction specialist sees the pilot at the end of year 1.') + cite('stepDown')),
    card('HIMS Compliance Standards',
      p('Maintaining compliance: attendance at all scheduled appointments and evaluations, immediate response to testing notifications, complete honesty in all communications, detailed written records of all program activities, timely submission of required documentation to the HIMS AME, and adherence to all special issuance conditions.')),
    card('Documentation Requirements',
      p('Essential documentation standards: Comprehensive treatment records from all providers with FAA-required elements, complete chain of custody for all drug and alcohol testing, detailed attendance records from support groups and aftercare, copies of all HIMS AME evaluation reports and recommendations, correspondence with FAA Aerospace Medical Certification Division, employment records and return-to-work documentation, continuing care plan with specific recovery activities, and an organized filing system for easy access when the FAA or HIMS AME asks.')),
    card('HIMS Program Milestones',
      p('The FAA’s milestones are the Step Down phases: Initial (year 1 from the first special issuance), Early (years 2 to 4), Advanced (years 5 to 7) and Maintenance (year 8 and on). A relapse or a withdrawn authorization restarts the time-in-phase clock.') + cite('stepDown', 'faaFaq')),
    card('Common Compliance Challenges',
      p(`Addressing typical challenges: Managing testing notification response during irregular schedules or travel, maintaining documentation while focusing on recovery, balancing program costs with financial pressures, navigating employer requirements and return-to-work procedures, maintaining motivation during a program that lasts years, and dealing with uncertainty about career future. Pilots on the ${link('forum')} compare how they handle these.`)),
  ].join('')}
    </div>
  `,
  ['HIMS program requirements', 'FAA HIMS compliance', 'aviation medical monitoring', 'pilot testing protocols', 'HIMS documentation standards']
);

// AVIATION MEDICAL RECOVERY
createSEOLandingPage(
  'aviation-medical-recovery.html',
  'Aviation Medical Recovery & Pilot Rehabilitation | FAA HIMS Support ${YEAR}',
  'Aviation medical recovery and pilot rehabilitation through the FAA HIMS program, with links to accounts pilots have published about recovery and returning to flight.',
  'aviation medical recovery, pilot rehabilitation, substance abuse recovery pilots, aviation career recovery, pilot substance abuse treatment',
  `
    <h2>Aviation Medical Recovery & Rehabilitation</h2>
    <div class="features">${[
    card('The Recovery Journey for Pilots',
      p('Aviation medical recovery is a comprehensive transformation encompassing: Honest acknowledgment of substance use issues and their impact, engagement in quality treatment with aviation-specialized professionals, development of sustainable recovery strategies and coping mechanisms, rebuilding trust with family, colleagues, and aviation community, gradual return to flight operations with proper support, and long-term recovery maintenance.')),
    card('Psychological Support in Recovery',
      p('Mental health support essentials: Working with aviation-specialized psychologists and therapists, evidence-based therapies including cognitive-behavioral therapy (CBT), addressing underlying mental health concerns (depression, anxiety, PTSD), stress management and resilience building techniques, development of healthy coping strategies for aviation stressors, processing career concerns and identity issues, and family therapy and relationship counseling.')),
    card('Peer Support Networks',
      p(`Critical role of peer support: Aviation-specific support groups with fellow pilots in recovery, sharing experiences with others facing similar challenges, understanding unique aviation industry stressors and triggers, building accountability partnerships with recovery peers, and celebrating milestones together. Pilots who have been through HIMS also talk on the ${link('forum')}.`)),
    card('Career Transition and Restoration',
      p('Navigating career implications: Understanding employment policies regarding medical leave and substance abuse, exploring alternative aviation roles during HIMS if needed, maintaining required certifications and staying current, financial planning and management during program participation, communicating appropriately with employers and union representatives, preparing for return to flight operations, and understanding employment rights and protections.')),
    card('Family and Relationship Rebuilding',
      p('Repairing important relationships: Family education about addiction and recovery process, rebuilding trust through consistent actions and transparency, involving family in treatment and recovery when appropriate, addressing relationship issues through counseling, developing healthy communication patterns, balancing recovery priorities with family responsibilities, and addressing financial concerns together.')),
    card('What pilots report about recovery in HIMS',
      p('An anonymous airline pilot credits HIMS with the tools that led to sobriety, and also describes nearly two years out of work. Ann Marie Kelly went back to flying after treatment, then faced positive PEth results she disputes.') +
      `<p class="source">Accounts: ${link('storyBrave')}; ${link('storyAnnMarie')}; more at ${link('storiesPage')}</p>`),
  ].join('')}
    </div>
  `,
  ['aviation medical recovery', 'pilot rehabilitation', 'HIMS recovery support', 'aviation career recovery', 'pilot substance abuse recovery']
);

// FAQ PAGE: one list feeds both the visible answers and the FAQPage data,
// so the two cannot drift apart.
const FAQ = [
  {
    q: 'What is the FAA HIMS program?',
    a: 'HIMS (Human Intervention Motivation Study) is the monitoring program used when pilots return to flying after a substance dependence or abuse finding. The FAA describes it plainly: “The HIMS program is an industry program.” It runs through participating airlines and pilot unions, and the FAA follows each pilot through a HIMS AME.',
    keys: ['faaFaq'],
  },
  {
    q: 'How long does the HIMS program take?',
    a: 'The FAA’s Step Down Plan counts four phases from the first special issuance: year 1, years 2 to 4, years 5 to 7, and maintenance from year 8. The plan states that “Progression is NOT guaranteed” and that permanent abstinence “is required for the duration of the flying career.” A relapse or a withdrawn authorization restarts the phase clock.',
    keys: ['stepDown', 'faaFaq'],
  },
  {
    q: 'Does every airline have a HIMS program?',
    a: 'No. The FAA says “The HIMS program is not used by all airlines.” Pilots who fly for other airlines, or recreationally, “can still be monitored by a HIMS-trained AME” for their medical certificate.',
    keys: ['faaFaq'],
  },
  {
    q: 'What does the HIMS program cost?',
    a: 'Pilots who have published their accounts describe large out-of-pocket bills and long periods without pay. One veteran pilot’s family reports spending over $30,000, and an airline pilot who self-admitted describes nearly two years out of work.',
    keys: ['storyVeteran', 'storyBrave'],
  },
  {
    q: 'What is a HIMS AME?',
    a: 'The FAA defines a HIMS AME as “a specialized subset of AMEs who have completed advanced FAA training in how to evaluate and monitor pilots and Air Traffic Control Specialists (ATCS) with a history of substance use disorders.”',
    keys: ['faaEvaluators'],
  },
  {
    q: 'How do I find a HIMS AME?',
    a: 'Use the FAA AME Locator and filter the AME Type/Designation dropdown for “HIMS AME.” The FAA also publishes its list of HIMS AMEs as a PDF. Before choosing, read what pilots report about specific evaluators.',
    keys: ['ameLocator', 'himsAmeList', 'compass'],
  },
  {
    q: 'Can I fly while in the HIMS program?',
    a: 'Under 14 CFR 67.107, a history of substance dependence is disqualifying unless the Federal Air Surgeon is satisfied of recovery, including at least two years of sustained total abstinence. Pilots in HIMS return to flying under a special issuance authorization and are monitored under the FAA’s Step Down Plan.',
    keys: ['cfr67107', 'stepDown'],
  },
  {
    q: 'What treatment does HIMS require?',
    a: 'In written answers to the National Academies, HIMS said airlines have agreements with “a limited number of treatment center[s]” to waive medical necessity criteria so pilots can be admitted “for a 28+ day treatment program.” It described “about a dozen facilities across the US that airlines use to treat pilots.”',
    keys: ['rfiSnyder'],
  },
  {
    q: 'How often am I tested?',
    a: 'The Step Down Plan lists 14 random tests a year (or Soberlink) in the first two phases and 4 PEth tests a year in the third. It calls these minimums that the HIMS AME may increase.',
    keys: ['stepDown'],
  },
  {
    q: 'Will my employer know?',
    a: 'In an airline HIMS program, yes. The Step Down Plan schedules monthly chief pilot or management assessments in the first two phases, and HIMS told the National Academies that facilities are chosen partly for “willingness to interact with union HIMS representatives during treatment.”',
    keys: ['stepDown', 'rfiSnyder'],
  },
  {
    q: 'What is the HIMS program success rate?',
    a: 'Program sources have claimed 85% (the HIMS website), 85 to 90 percent (ALPA, 2004), “nearly 90 percent” (ALPA to Congress, 2009) and “~85% relapse free” (an FAA committee slide, 2024). The National Academies wrote that HIMS and the FAA “make claims about the success of the program that could not be substantiated by the committee.” The program’s own 2021 slides report relapse figures from a database of first-class cases only, which depends on AMEs filing a datasheet.',
    keys: ['programDevelopment', 'alp2004', 'alpa2009', 'faaArc2024', 'nasSummary', 'seminar2021'],
  },
  {
    q: 'Can I self-report to HIMS?',
    a: 'Yes. One airline pilot who did says, “I heard of the success rate being high,” and credits the program with tools for sobriety. The same account describes nearly two years out of work. Read accounts like this before deciding, and consider talking to an aviation attorney first.',
    keys: ['storyBrave'],
  },
  {
    q: 'Where can I talk with pilots who have been through HIMS?',
    a: 'The HIMS Victims forum is an independent pilot forum. Pilots for HIMS Reform publishes pilot stories and runs a confidential survey.',
    keys: ['forum', 'storiesPage', 'voices'],
  },
];

const faqStructured = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

createSEOLandingPage(
  'faq.html',
  'FAA HIMS Program FAQ ${YEAR} | Frequently Asked Questions for Pilots',
  'Answers to pilots’ questions about the FAA HIMS program, each linked to its source: timeline, costs, HIMS AMEs, testing, treatment and the success-rate claims.',
  'FAA HIMS FAQ, HIMS questions, pilot medical certification FAQ, aviation medical questions, HIMS program answers',
  `
    <div style="max-width:900px;margin:0 auto">
        <div class="info-box blue">
            <h2>FAA HIMS Program: Frequently Asked Questions</h2>
            <p style="font-size:1.1em;line-height:1.8">Each answer links to its source. Updated for ${YEAR}.</p>
        </div>
        <div class="features">${FAQ.map((f) => card(esc(f.q), p(esc(f.a)) + cite(...f.keys))).join('')}
        </div>
        <div class="info-box yellow">
            <h3>More questions about the FAA HIMS program?</h3>
            <p style="line-height:1.8;font-size:1.1em">Ask pilots who have been through it on the ${link('forum')}.</p>
        </div>
    </div>
    <script type="application/ld+json">
${ldJson(faqStructured)}
    </script>
  `,
  ['FAA HIMS FAQ', 'HIMS program questions', 'pilot medical certification FAQ', 'aviation medical questions', 'HIMS program answers']
);

// HIMS AME DIRECTORY
createSEOLandingPage(
  'hims-ame-directory.html',
  'HIMS AME Directory ${YEAR} | Find FAA HIMS Aviation Medical Examiners Near You',
  'Find a HIMS AME with the FAA’s own tools: the AME Locator’s HIMS AME filter and the FAA’s published HIMS AME list, plus what pilots report about evaluators.',
  'HIMS AME, HIMS aviation medical examiner, find HIMS AME, HIMS AME near me, FAA HIMS doctor, HIMS physician directory',
  `
    <div style="max-width:900px;margin:0 auto">
        <div class="info-box blue">
            <h2>Find a HIMS AME with the FAA’s own tools</h2>
            <p style="font-size:1.1em;line-height:1.8">The FAA publishes two ways to find a HIMS AME near you, and both are free. Updated for ${YEAR}.</p>
        </div>
        <div class="features">${[
    card('Search the FAA AME Locator',
      p(`Open the ${link('ameLocator')} and filter the AME Type/Designation dropdown for “HIMS AME.” The FAA gives this instruction in its own guide to aeromedical evaluators.`) + cite('faaEvaluators')),
    card('Download the FAA’s HIMS AME list',
      p('The FAA publishes its list of HIMS AMEs as a 41-page PDF, last updated November 20, 2026.') + cite('himsAmeList')),
    card('What the FAA says a HIMS AME is',
      p('“A specialized subset of AMEs who have completed advanced FAA training in how to evaluate and monitor pilots and Air Traffic Control Specialists (ATCS) with a history of substance use disorders.”') + cite('faaEvaluators')),
    card('What the FAA says a HIMS AME does',
      p('A HIMS AME “guides pilots/ATCS through FAA requirements, reviews outside evaluations (psychiatric, neuropsychological, treatment records), and submits comprehensive medical documents and recommendation to the FAA.” The HIMS AME also “conducts mandated periodic face-to-face evaluations.”') + cite('faaEvaluators')),
    card('Who decides your step down',
      p('The FAA says a HIMS AME cannot move a pilot from Initial Phase-1 to Early Phase-2: “That determination must be made by the FAA Office of Aerospace Medicine.” Later steps can be made by the HIMS AME unless the authorization letter says otherwise.') + cite('faaFaq')),
    card('Ask your Regional Flight Surgeon',
      p('The FAA’s evaluator guide also points pilots to their FAA Regional Flight Surgeon office for local recommendations.') + cite('faaEvaluators')),
    card('What pilots report about AMEs',
      p(`Before you choose, read what pilots report about specific evaluators on ${link('compass')}, or ask on the ${link('forum')}. Harley Lowe’s account describes conflicting instructions from two AMEs.`) +
      `<p class="source">Account: ${link('storyHarley')}</p>`),
  ].join('')}
        </div>
        <div class="info-box yellow">
            <h3>Share your experience with an AME</h3>
            <p style="line-height:1.8;font-size:1.1em">Pilots for HIMS Reform collects accounts of evaluator practices through ${link('shareExperience')}.</p>
        </div>
    </div>
  `,
  ['HIMS AME', 'HIMS aviation medical examiner', 'find HIMS AME', 'HIMS AME near me', 'HIMS doctor', 'HIMS physician', 'FAA HIMS examiner']
);

// HIMS TREATMENT FACILITIES
createSEOLandingPage(
  'hims-treatment-facilities.html',
  '“FAA-Approved” HIMS Treatment Facilities ${YEAR} | Substance Abuse Treatment for Pilots',
  'What “FAA-approved” HIMS treatment means in the program’s own words: about a dozen facilities airlines use, chosen partly for willingness to waive medical necessity criteria.',
  'HIMS treatment facilities, FAA approved treatment, pilot substance abuse treatment, aviation rehab centers, HIMS treatment programs',
  `
    <div style="max-width:900px;margin:0 auto">
        <div class="info-box blue">
            <h2>“FAA-approved” HIMS treatment, in the program’s own words</h2>
            <p style="font-size:1.1em;line-height:1.8">This is how HIMS itself described choosing treatment facilities, in written answers to the National Academies.</p>
        </div>
        <div class="features">${[
    card('About a dozen facilities',
      p('“There are about a dozen facilities across the US that airlines use to treat pilots. Most other facilities are not willing to interact intimately with the HIMS Team during and after treatment.”') + cite('rfiSnyder')),
    card('Chosen partly for waiving medical necessity criteria',
      p('Asked how facilities are selected, HIMS listed a “track record for successful treatment of pilots, willingness to waive medical necessity criteria, ability to admit pilot within 24 hours of contact, willingness to interact with union HIMS representatives during treatment.”') + cite('rfiSnyder')),
    card('A 28+ day stay, by agreement',
      p('HIMS also wrote: “Airlines have agreements with a limited number of treatment center to have a waiver of medical necessity criteria and ASAM treatment criteria to have pilots admitted for a 28+ day treatment program.”') + cite('rfiSnyder')),
    card('What the National Academies found',
      p('The committee identified areas where treatment arranged by HIMS was not consistent with current evidence-based approaches, including the “use of evidence-based criteria in the selection of treatment programs.”') + cite('nasHighlights')),
    card('Treatment types you will hear about',
      p('Residential treatment means living at the facility, often for 28 days or more. Intensive outpatient programs (IOP) and partial hospitalization programs (PHP) let you live at home while attending treatment several days a week.')),
    card('What pilots report',
      p('A veteran medevac pilot describes being required to complete intensive outpatient treatment even though his evaluations found no cause for concern. Ann Marie Kelly went back to flying after treatment, then faced positive PEth results she disputes.') +
      `<p class="source">Accounts: ${link('storyVeteran')}; ${link('storyAnnMarie')}</p>`),
  ].join('')}
        </div>
        <div class="info-box yellow">
            <h3>Ask before you choose a facility</h3>
            <p style="line-height:1.8;font-size:1.1em">Pilots who have been through HIMS treatment compare facilities on the ${link('forum')}.</p>
        </div>
    </div>
  `,
  ['HIMS treatment facilities', 'FAA approved treatment', 'pilot rehab', 'aviation substance abuse treatment', 'HIMS treatment centers', 'pilot treatment programs']
);

// HIMS SUCCESS STORIES
createSEOLandingPage(
  'hims-success-stories.html',
  'HIMS Program Success Stories ${YEAR} | Pilots Who Returned to Flying After Recovery',
  'HIMS program success stories in the program’s own words: the 85% to 90% claims, quoted and sourced, beside the record and the accounts pilots have published.',
  'HIMS success stories, pilot recovery stories, HIMS program success, return to flying after HIMS, pilot rehabilitation success',
  `
    <div style="max-width:900px;margin:0 auto">
        <div class="info-box green">
            <h2>HIMS Program Success Stories, as the program tells them</h2>
            <p style="font-size:1.1em;line-height:1.8">These are the program’s own success claims, quoted from their sources. After them come the record and the accounts pilots have published.</p>
        </div>

        <h2 class="section-heading">The program’s success story</h2>
        <div class="features">${CLAIMS.map(claimCard).join('')}
        </div>

        <h2 class="section-heading">The record behind the story</h2>
        <div class="features">${RECORD.map(recordCard).join('')}
        </div>

        <h2 class="section-heading">Stories pilots have published</h2>
        <div class="features">${STORIES.map(storyCard).join('')}
        </div>

        <div class="info-box blue">
            <h3>More accounts</h3>
            <p style="line-height:1.8;font-size:1.1em">Read more at ${link('storiesPage')}, and see the ${link('wikiCases')}.</p>
        </div>

        <div class="info-box yellow">
            <h3>Share your HIMS story</h3>
            <p style="line-height:1.8;font-size:1.1em">Pilots for HIMS Reform runs ${link('voices')}. You can also post your account on the ${link('forum')}.</p>
        </div>
    </div>
  `,
  ['HIMS success stories', 'pilot recovery success', 'HIMS program completion', 'return to flying', 'pilot rehabilitation success', 'HIMS graduate stories']
);

console.log(`Content pages written for ${YEAR}.`);
