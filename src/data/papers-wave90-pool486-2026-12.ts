import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const axinet = "paper-garcia-carbonero-axinet-2026";
const stellar = "paper-xu-stellar-chemotherapy-duration-2026";
const swog = "paper-shadman-swog-s0016-15-year-2026";
const octreotide = { agent: "Octreotide LAR", drugId: "octreotide-lanreotide", dose: "30 mg", schedule: "Every 28 days" };
const axinetDesign = {
  allocation: { method: "randomized", ratio: "1:1", masking: "double-blind", stratifiedBy: ["Primary tumour site", "Ki-67 index", "Time from diagnosis"] },
  arms: [
    { name: "Axitinib plus octreotide LAR", role: "experimental", n: 126, regimen: [{ agent: "Axitinib", drugId: "axitinib", dose: "5 mg", schedule: "Twice daily" }, octreotide] },
    { name: "Placebo plus octreotide LAR", role: "placebo-comparator", n: 130, regimen: [{ agent: "Placebo" }, octreotide] },
  ],
} satisfies NonNullable<PaperInput["studyDesign"]>;
const swogDesign = {
  allocation: { method: "randomized" },
  arms: [
    { name: "R-CHOP", role: "active-comparator", description: "Rituximab with CHOP chemotherapy" },
    { name: "CHOP-RIT", role: "experimental", description: "CHOP chemotherapy followed by iodine-131 tositumomab" },
  ],
} satisfies NonNullable<PaperInput["studyDesign"]>;

function publication(pmid: string, pmcid: string, doi: string, nct: string) {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const registry = `https://clinicaltrials.gov/study/${nct}`;
  return {
    pmid, doi, year: 2026, asOf,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry }],
    links: [
      { label: "Published article", url: `https://doi.org/${doi}` },
      { label: "Full text on PubMed Central", url },
      { label: `ClinicalTrials.gov ${nct}`, url: registry },
    ],
  };
}
const ax = publication("41719493", "PMC13001903", "10.1200/JCO-25-01808", "NCT01744249");
const st = publication("41742206", "PMC13041475", "10.1186/s12916-026-04731-0", "NCT02533271");
const fl = publication("41746629", "PMC12947078", "10.1001/jamaoncol.2026.0042", "NCT00006721");

export const trialsWave90Pool486: TrialInput[] = [
  {
    kind: "trial", id: "axinet", name: "AXINET", aka: ["GETNE 1107"], nct: "NCT01744249", phase: "2/3", asOf,
    ...axinetDesign, enrolled: 256, yearReported: 2026, status: "negative",
    setting: "Progressive, unresectable or metastatic grade 1 or 2 neuroendocrine tumours outside the pancreas",
    tldr: "Adding axitinib to long-acting octreotide did not clearly delay cancer growth in the main analysis.",
    summary: "Investigators compared axitinib with placebo while everyone received long-acting octreotide. The investigators found no clear difference in progression-free survival. A separate central review of scans favoured axitinib. Severe high blood pressure and diarrhoea were more common with axitinib.",
    result: "The primary comparison of investigator-assessed progression-free survival did not meet its goal.",
    outcomes: [{ endpoint: "Median progression-free survival by investigator review", primary: true, unit: "months", arms: [{ name: "Axitinib plus octreotide", n: 126, value: 17.2 }, { name: "Placebo plus octreotide", n: 130, value: 13.1 }], hr: 0.86, ci: [0.65, 1.15], p: "0.324", source: ax.reading.url }],
    cancers: ["neuroendocrine"], drugs: ["axitinib", "octreotide-lanreotide"], keyPapers: [axinet], links: ax.links,
  },
  {
    kind: "trial", id: "swog-s0016", name: "SWOG S0016", nct: "NCT00006721", phase: "3", asOf,
    ...swogDesign, enrolled: 554, enrolledBasis: "randomised", yearReported: 2026, status: "mixed",
    enrolledNote: "The registry lists 571 participants. The long-term report describes 554 randomised patients and includes 531 eligible patients in the analysis.",
    setting: "Previously untreated follicular lymphoma requiring treatment, with advanced or bulky stage II disease",
    tldr: "More patients who had a radioactive antibody after chemotherapy were alive without the cancer worsening at long follow-up. Overall survival was similar.",
    summary: "The trial compared rituximab with CHOP chemotherapy against CHOP followed by radioactive tositumomab. Neither group received maintenance therapy. At 15 years, progression-free survival favoured the radioactive antibody group. The study found no clear difference in overall survival.",
    result: "At 15 years, progression-free survival was 34% with rituximab plus CHOP and 47% with CHOP followed by radioimmunotherapy.",
    outcomes: [
      { endpoint: "Progression-free survival at 15 years", unit: "percent", arms: [{ name: "R-CHOP", n: 267, value: 34 }, { name: "CHOP-RIT", n: 264, value: 47 }], source: fl.reading.url },
      { endpoint: "Overall survival at 15 years", unit: "percent", arms: [{ name: "R-CHOP", n: 267, value: 73 }, { name: "CHOP-RIT", n: 264, value: 67 }], source: fl.reading.url },
    ],
    cancers: ["follicular-lymphoma"], drugs: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"], keyPapers: [swog], links: fl.links,
  },
];

export const papersWave90Pool486: PaperInput[] = [
  {
    kind: "paper", id: axinet, ...ax, name: "Axitinib with long-acting octreotide for advanced extrapancreatic neuroendocrine tumours in AXINET",
    journal: "Journal of Clinical Oncology", authors: "Garcia-Carbonero R, Benavent M, Jimenez-Fonseca P, et al.",
    paperType: "rct", studyRole: "primary-report", trials: ["axinet"], cancers: ["neuroendocrine"], drugs: ["axitinib", "octreotide-lanreotide"],
    participants: 256, studyDesign: axinetDesign,
    analysisTiming: { arms: [{ name: "Axitinib plus octreotide LAR", medianFollowUpMonths: 27.9 }, { name: "Placebo plus octreotide LAR", medianFollowUpMonths: 19.1 }] },
    sampleFlow: [{ stage: "Randomised", n: 256 }, { stage: "Received study treatment", n: 255, excluded: [{ reason: "Withdrew before the first dose", n: 1 }] }],
    tldr: "The doctors treating patients found no clear delay in cancer growth with axitinib. A later independent scan review found a delay.",
    summary: "AXINET randomly assigned 256 adults with advanced neuroendocrine tumours outside the pancreas to axitinib or placebo alongside long-acting octreotide. The investigators assessed progression-free survival for the primary analysis. Blinded reviewers later assessed scans independently.",
    findings: ["Median progression-free survival was 17.2 versus 13.1 months by investigator review and 16.6 versus 9.9 months by central review.", "Severe treatment-related high blood pressure affected 24% versus 9.2%."],
    whatItMeans: "The two reviews differed. The trial did not establish that adding axitinib helps people live longer.",
    caveats: ["Central review was retrospective. Scans were unavailable for 13 patients. The report counted all randomised patients for progression-free survival and those with available scans for central response.", "Overall survival was immature at the July 2020 cutoff. The subgroup table gives no fitted sample sizes. Some response tests do not reproduce from the printed counts."],
  },
  {
    kind: "paper", id: stellar, ...st, name: "Total chemotherapy duration and survival after preoperative radiotherapy for rectal cancer in STELLAR",
    journal: "BMC Medicine", authors: "Xu T, Ma H, Zhang W, et al.", paperType: "observational", studyRole: "secondary-analysis",
    trials: ["stellar-rectal"], cancers: ["colorectal", "rectal-cancer"], drugs: ["capecitabine", "oxaliplatin"],
    participants: 539, analysisTiming: { medianFollowUpMonths: 68.1 },
    tldr: "Patients who completed longer courses of chemotherapy often lived longer. The study cannot tell how much of that difference came from treatment.",
    summary: "This post hoc analysis grouped 539 people with locally advanced rectal cancer by the total chemotherapy they received before and after surgery. The trial randomly assigned radiation schedules, while chemotherapy duration depended on treatment received. Patients accumulated time in each chemotherapy duration group as they received treatment.",
    findings: ["Estimated five-year overall survival was 82.1% with at least 18 weeks of chemotherapy and 60.4% without chemotherapy.", "After long-course chemoradiotherapy, the survival association was no longer clear when the analysis included only patients who had surgery."],
    whatItMeans: "The results cannot establish a minimum effective course. Health and ability to continue treatment could influence survival and treatment duration.",
    caveats: ["Duration was a post hoc comparison. Patients who received the longest courses tended to be younger and fitter.", "The methods describe surgery for everyone, but Table 1 reports surgery for 423 of 539 patients. The analysis uses the reported surgical subsets.", "The authors could not reliably estimate five-year local or regional recurrence after long-course chemoradiotherapy."],
  },
  {
    kind: "paper", id: swog, ...fl, name: "Fifteen-year follow-up of CHOP and anti-CD20 treatment for follicular lymphoma in SWOG S0016",
    journal: "JAMA Oncology", authors: "Shadman M, LeBlanc M, Rimsza L, et al.", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["swog-s0016"], cancers: ["follicular-lymphoma"], drugs: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    participants: 531, studyDesign: swogDesign,
    sampleFlow: [{ stage: "Randomised", n: 554 }, { stage: "Eligible for analysis", n: 531, excluded: [{ reason: "Did not meet protocol eligibility criteria", n: 23 }] }],
    tldr: "Many people were still alive without their lymphoma worsening after fifteen years. The study cannot tell which individuals are cured.",
    summary: "Researchers followed 531 eligible patients with previously untreated follicular lymphoma for a median of 15.5 years. They compared rituximab plus CHOP chemotherapy with CHOP followed by radioimmunotherapy. They also modelled how often lymphoma might stop affecting life expectancy.",
    findings: ["At 15 years, progression-free survival was 34% with rituximab and 47% with radioimmunotherapy. Overall survival was 73% and 67%, respectively.", "The model estimated a cure fraction of 42% across both groups, with a 95% confidence interval of 33% to 52%."],
    whatItMeans: "The difference in time without progression did not translate into a clear difference in overall survival.",
    caveats: ["This was a secondary analysis. Late relapses could have gone undetected as assessments became less frequent.", "The text and Table 2 disagree about cure estimates by prognostic score and beta-2 microglobulin. The reported counts of living patients also differ across sections. The survival estimates here come from the long-term efficacy section. The exact test for second myeloid cancers does not reproduce from the counts."],
  },
];
