'use strict';
// Citations for faahims.rehab.
//
// The site quotes the HIMS program's own public claims and sets the record
// beside each one. Every quotation and every record item on every page comes
// from this file, so a source is checked or corrected in one place.
//
// Rules for anything added here:
//   - Quote only what the linked document says, word for word.
//   - Link the document itself (a PDF or the page), not a search result.
//   - Prefer the copy in the National Academies public access file or on
//     faa.gov; faahims.wiki hosts copies of the public access file documents.

const SRC = {
  programDevelopment: {
    label: 'HIMS program website, “Program Development”',
    url: 'https://himsprogram.com/program-development/',
  },
  alp2004: {
    label: 'ALPA, Air Line Pilot magazine, April 2004, p. 17',
    url: 'https://faahims.wiki/docs/paf/alpa-air-line-pilot-hims-april-2004.pdf',
  },
  alpa2009: {
    label: 'ALPA written submission to the House Appropriations Subcommittee, April 16, 2009',
    url: 'https://faahims.wiki/docs/paf/alpa-house-appropriations-testimony-2009.pdf',
  },
  faaArc2024: {
    label: 'FAA Mental Health Aviation Rulemaking Committee Final Report, April 2024, Appendix E (PDF page 107)',
    url: 'https://www.faa.gov/sites/faa.gov/files/Mental_Health_ARC_Final_Report_RELEASED.pdf#page=107',
  },
  nasSummary: {
    label: 'National Academies, Substance Misuse Programs in Commercial Aviation: Safety First (2023), Summary Assessment',
    url: 'https://www.nationalacademies.org/read/27025/chapter/8',
  },
  nasRelease: {
    label: 'National Academies news release, June 27, 2023',
    url: 'https://www.nationalacademies.org/news/faa-should-improve-substance-misuse-programs-and-data-collection-for-pilot-and-flight-attendant-health-and-safety-says-new-report',
  },
  nasHighlights: {
    label: 'National Academies report highlights, 2023 (PDF)',
    url: 'https://nap.nationalacademies.org/resource/27025/HLs_Substance_Misuse_Programs_in_Commercial_Aviation.pdf',
  },
  nasReport: {
    label: 'the full National Academies report (free download)',
    url: 'https://nap.nationalacademies.org/catalog/27025/substance-misuse-programs-in-commercial-aviation-safety-first',
  },
  seminar2021: {
    label: '2021 HIMS Advanced Topics Seminar slides, National Academies public access file (PDF)',
    url: 'https://faahims.wiki/docs/paf/hims-2021-advanced-topics-seminar-slides.pdf',
  },
  rfiSnyder: {
    label: 'HIMS written answers to the National Academies from Dr. Quay Snyder, 2022, public access file (PDF)',
    url: 'https://faahims.wiki/docs/paf/hims-rfi-response-snyder.pdf',
  },
  stepDown: {
    label: 'FAA, HIMS Step Down Plan, updated 09/29/2021 (PDF)',
    url: 'https://www.faa.gov/ame_guide/media/HIMSAMEStepDownPlan.pdf',
  },
  faaFaq: {
    label: 'FAA, Drug and Alcohol Monitoring/HIMS FAQs, updated 11/18/2026 (PDF)',
    url: 'https://www.faa.gov/ame_guide/media/DA_Monitoring_Programs_and_HIMS_FAQs.pdf',
  },
  faaEvaluators: {
    label: 'FAA, “Who Do I Need to See? Navigating FAA Mental Health Evaluators,” updated 11/18/2026 (PDF)',
    url: 'https://www.faa.gov/ame_guide/media/Navigating_FAA_Mental_Health_Evaluators.pdf',
  },
  ameLocator: {
    label: 'FAA AME Locator',
    url: 'https://www.faa.gov/pilots/amelocator',
  },
  himsAmeList: {
    label: 'FAA list of HIMS AMEs, updated 11-20-2026 (PDF)',
    url: 'https://www.faa.gov/pilots/medical_certification/media/hims-ames.pdf',
  },
  cfr67107: {
    label: '14 CFR 67.107, mental standards',
    url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-D/part-67/subpart-B/section-67.107',
  },
  storiesPage: {
    label: 'Pilot Stories at Pilots for HIMS Reform',
    url: 'https://pilotsforhimsreform.org/?page=stories.html',
  },
  storyBrave: {
    label: '“To Ask for Help Is Brave”',
    url: 'https://pilotsforhimsreform.org/to-ask-for-help-is-brave.html',
  },
  storyAnnMarie: {
    label: 'Ann Marie’s story',
    url: 'https://pilotsforhimsreform.org/?page=ann-marie-story.html',
  },
  storyHarley: {
    label: 'Harley Lowe’s story, “Where Is the Finish Line?”',
    url: 'https://pilotsforhimsreform.org/harley-lowe-story.html',
  },
  storyVeteran: {
    label: 'A Veteran Pilot’s Ordeal',
    url: 'https://pilotsforhimsreform.org/?page=veteran-pilot-story.html',
  },
  shareExperience: {
    label: 'Share Your Experience (Aeromedical Compass)',
    url: 'https://pilotsforhimsreform.org/share-your-experience.html',
  },
  voices: {
    label: 'HIMS Voices 2.0, a confidential pilot survey',
    url: 'https://pilotsforhimsreform.org/hims-voices-project.html',
  },
  forum: {
    label: 'HIMS Victims forum',
    url: 'https://hims-victims.freeforums.net/',
  },
  forumRegister: {
    label: 'register for the forum',
    url: 'https://login.proboards.com/register/7088425',
  },
  compass: {
    label: 'Aeromedical Compass',
    url: 'https://www.aeromedicalcompass.org/',
  },
  wiki: {
    label: 'FAAHIMS.wiki',
    url: 'https://faahims.wiki/',
  },
  wikiCases: {
    label: 'court and agency cases brought by pilots (FAAHIMS.wiki)',
    url: 'https://faahims.wiki/#legal_cases',
  },
  p4hr: {
    label: 'Pilots for HIMS Reform',
    url: 'https://pilotsforhimsreform.org/',
  },
  info: {
    label: 'HIMS Program Information',
    url: 'https://himsprogram.info/',
  },
};

function src(key) {
  const s = SRC[key];
  if (!s) throw new Error(`sources.js: unknown source "${key}"`);
  return s;
}

// <a href="...">label</a>, or with replacement text.
function link(key, text) {
  const s = src(key);
  return `<a href="${s.url}">${text || s.label}</a>`;
}

// A source line under a quotation or a record item.
function cite(...keys) {
  return `<p class="source">Source: ${keys.map((k) => link(k)).join('; ')}</p>`;
}

// Shown at the top of every page.
const DISCLAIMER = 'Independent site, not affiliated with the FAA or with ALPA’s HIMS program. Program claims are quoted from their sources and set beside the record.';

// The program's own success claims, oldest first.
const CLAIMS = [
  {
    figure: '85%',
    label: '“long-term abstinence rate” for the first 800 pilots',
    quote: 'The 800 recovering alcoholic pilots had achieved an 85% long-term abstinence rate.',
    who: 'HIMS program website, on the original federally funded project',
    key: 'programDevelopment',
  },
  {
    figure: '85 to 90%',
    label: 'sober “at the two-year mark,” ALPA, 2004',
    quote: 'From the beginning, our 24-month rate has been 10 to 15 percent, meaning 85 to 90 percent will have remained sober at the two-year mark.',
    who: 'Dr. Don Hudson, ALPA Aeromedical Advisor, quoted in Air Line Pilot',
    key: 'alp2004',
  },
  {
    figure: 'nearly 90%',
    label: '“long-term success rate,” ALPA to Congress, 2009',
    quote: 'By any measure, the HIMS program has been a resounding success and is an example of FAA, airline, and union cooperation. The long-term success rate is nearly 90 percent.',
    who: 'ALPA, written submission to the House Appropriations Subcommittee',
    key: 'alpa2009',
  },
  {
    figure: '~85%',
    label: '“relapse free,” FAA committee slide, 2024, no source given',
    quote: 'HIMS Program • Success story … • ~85% relapse free',
    who: 'Slide in the FAA Mental Health Aviation Rulemaking Committee Final Report',
    key: 'faaArc2024',
  },
];

// The record behind the claims.
const RECORD = [
  {
    head: 'The National Academies could not substantiate the claims',
    body: 'In the review Congress required, the committee wrote: “HIMS and the FAA make claims about the success of the program that could not be substantiated by the committee.”',
    keys: ['nasSummary'],
  },
  {
    head: 'The outcome data was never shared',
    body: 'The National Academies reported that its repeated requests for de-identified program outcome data were denied by HIMS administrators.',
    keys: ['nasRelease'],
  },
  {
    head: 'Asked for permission to share the data, HIMS answered “NO”',
    body: 'The committee asked whether there was documented permission to share the database for research, even de-identified. The written answer was “NO.” The data “is not shared other than several slides shown at the HIMS seminars.”',
    keys: ['rfiSnyder'],
  },
  {
    head: 'What the program’s own database shows',
    body: 'The program’s 2021 seminar slides describe its relapse database as “First Class cases only”: 1,510 pilots from April 2011 to 2 August 2021. The same slide says the database is “DEPENDENT on AME Datasheet completion.” Its “Relapse Rates” chart shows 86.3% of those cases with no relapse recorded, close to the “~85% relapse free” on the FAA’s 2024 slide.',
    keys: ['seminar2021'],
  },
  {
    head: 'The committee on the program’s public statements',
    body: 'The National Academies wrote: “ALPA, the administrator of HIMS, acknowledges that the database is limited in its ability to produce advanced insights, which seems inconsistent with many public statements on the HIMS website that include findings from data on HIMS.”',
    keys: ['nasSummary'],
  },
];

// Accounts pilots have published, with links to the full story.
const STORIES = [
  {
    head: '“I heard of the success rate being high”',
    body: 'An anonymous airline pilot self-admitted to HIMS after hearing it, and credits the program with the tools that led to sobriety. The account also describes nearly two years out of work and the cost to the pilot’s family.',
    key: 'storyBrave',
  },
  {
    head: 'Ann Marie: two positive PEth results she says were wrong',
    body: 'Ann Marie Kelly entered HIMS in 2014 and went back to flying after treatment. She says two positive PEth results, years apart, were wrong, and that she had no appeal and no retest.',
    key: 'storyAnnMarie',
  },
  {
    head: 'Harley Lowe: “Where is the finish line?”',
    body: 'Seeking a private pilot certificate, Harley Lowe describes about two years of FAA letters asking for more records before a denial, then conflicting instructions from two AMEs.',
    key: 'storyHarley',
  },
  {
    head: 'A veteran pilot: over $30,000 out of pocket',
    body: 'After self-reporting VA disability benefits, a veteran medevac pilot was sent through the full HIMS protocol. His family reports spending over $30,000 out of pocket, and he says he has been grounded for 18 months.',
    key: 'storyVeteran',
  },
];

module.exports = { SRC, src, link, cite, DISCLAIMER, CLAIMS, RECORD, STORIES };
