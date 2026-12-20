import { PaperSchema, TrialSchema } from "@/lib/schema";

const asOf = "2026-12-20";
const reports = [
  {
    id: "kcsg-co09-07-duration", trial: "kcsg-co09-07", nct: "NCT01092481",
    name: "Oxaliplatin duration after colon cancer surgery in KCSG CO09-07",
    authors: "Kim ST, Kim SY, Lee J, et al.", journal: "Journal of Clinical Oncology",
    pmid: "35772045", pmcid: "PMC9671755", doi: "10.1200/JCO.21.02962",
    cancers: ["colorectal"], drugs: ["oxaliplatin", "capecitabine", "fluorouracil"],
    arms: ["Oxaliplatin for 6 months", "Oxaliplatin for 3 months"], sizes: [895, 893],
    setting: "After surgery for high-risk stage II or stage III colon cancer",
    tldr: "People who took oxaliplatin for less time reported less nerve damage. Both groups continued the other chemotherapy for six months.",
    summary: "The shorter course met the trial’s overall limit for an acceptable loss in disease-free survival. The investigators counted time from surgery. They could not establish this result separately for either stage III risk group or for high-risk stage II disease.",
    whatItMeans: "The study shortened only the oxaliplatin part of treatment. It did not test stopping all chemotherapy early.",
    caveats: ["The Results and abstract give different confidence intervals for the capecitabine subgroup. The Results label the overall hazard ratio with the longer course first, so use the arm-specific rates to compare direction.", "The severe neuropathy comparison is reported as a test in the prose. The table image was not used for counts."],
    analysisTiming: { medianFollowUpMonths: 78.7 },
  },
  {
    id: "rationale-302-quality-of-life", trial: "rationale-302", nct: "NCT03430843",
    name: "Quality of life during second-line treatment in RATIONALE 302",
    authors: "Van Cutsem E, Kato K, Ajani J, et al.", journal: "ESMO Open",
    pmid: "35785595", pmcid: "PMC9434166", doi: "10.1016/j.esmoop.2022.100517",
    cancers: ["esophageal"], drugs: ["tislelizumab", "paclitaxel", "docetaxel", "irinotecan"],
    arms: ["Tislelizumab", "Investigator-chosen chemotherapy"], sizes: [256, 256],
    tldr: "People taking tislelizumab reported steadier overall quality of life than those taking chemotherapy.",
    summary: "The trial included people with advanced oesophageal squamous cell cancer that had progressed after previous treatment. Researchers compared changes in questionnaire scores and the time until symptoms worsened and stayed worse at the next visit.",
    whatItMeans: "The average change in overall health scores favoured tislelizumab. The time until confirmed worsening of overall health was less certain.",
    caveats: ["Patients knew their treatment. The score models required follow-up questionnaires and assumed missing scores were missing at random."],
    analysisTiming: { dataCutoff: "2020-12-01" },
  },
  {
    id: "wang-cisplatin-metastatic-tnbc", trial: "ap-gp-tnbc", nct: "NCT02546934",
    name: "Choosing a partner for cisplatin in metastatic triple-negative breast cancer",
    authors: "Wang B, Sun T, Zhao Y, et al.", journal: "Nature Communications",
    pmid: "35821019", pmcid: "PMC9276725", doi: "10.1038/s41467-022-31704-7",
    cancers: ["tnbc"], drugs: ["nab-paclitaxel", "cisplatin", "gemcitabine"],
    arms: ["Nab-paclitaxel plus cisplatin", "Gemcitabine plus cisplatin"], sizes: [127, 127],
    setting: "First-line treatment for metastatic triple-negative breast cancer",
    tldr: "With cisplatin, people who took nab-paclitaxel lived longer without the cancer getting worse than those who took gemcitabine.",
    summary: "Investigators assessed progression in an open-label trial. Severe nerve damage was more common with nab-paclitaxel and severe low platelet counts were more common with gemcitabine.",
    whatItMeans: "The two combinations had different side effects. The study compared chemotherapy combinations without immunotherapy.",
    caveats: ["One person assigned to gemcitabine withdrew before treatment and was excluded from the analysis. The trial reserved its statistical error allowance for progression-free survival.", "The printed percentage of deaths with nab-paclitaxel does not match the count. The low potassium row has inconsistent grade totals and is omitted."],
    analysisTiming: { dataCutoff: "2021-02-23", arms: [{name: "AP", medianFollowUpMonths: 23.2}, {name: "GP", medianFollowUpMonths: 19.3}] },
  },
  {
    id: "zuma-7-patient-reported-outcomes", trial: "zuma-7", nct: "NCT03391466",
    name: "Recovery and quality of life after second-line treatment in ZUMA-7",
    authors: "Elsawy M, Chavez JC, Avivi I, et al.", journal: "Blood",
    pmid: "35839452", pmcid: "PMC10653042", doi: "10.1182/blood.2022015478",
    cancers: ["dlbcl"], drugs: ["axicabtagene-ciloleucel"],
    arms: ["Axicabtagene ciloleucel", "Standard care"], sizes: [180, 179],
    tldr: "People with large B-cell lymphoma who completed follow-up surveys reported better physical function and overall health with CAR T-cell therapy at day 100.",
    summary: "ZUMA-7 compared axicabtagene ciloleucel with salvage chemotherapy followed by transplant in responders. Both groups reported worse health early in treatment. The main questionnaire comparison measured change from baseline at day 100.",
    whatItMeans: "The results describe recovery among people able to complete a follow-up survey.",
    caveats: ["Early progression could stop questionnaires. More people in the standard care group missed the follow-up needed for this analysis."],
  },
];

export const papersPool643 = reports.map(({trial, nct, pmcid, arms, sizes, setting, ...paper}) =>
  PaperSchema.parse({
    ...paper, kind: "paper", asOf, paperType: "rct", year: 2022, trials: [trial],
    studyRole: setting ? "primary-report" : "secondary-analysis",
    participants: sizes[0] + sizes[1],
    studyDesign: { arms: arms.map((name, i) => ({name, n: sizes[i], role: i === (trial === "kcsg-co09-07" ? 1 : 0) ? "experimental" : "active-comparator"})) },
    registrations: [{registry: "ClinicalTrials.gov", id: nct, url: `https://clinicaltrials.gov/study/${nct}`}],
    reading: {version: "published", source: "PubMed Central", pmcid, accessed: asOf},
    links: [
      {label: "Full text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`},
      {label: "Journal article", url: `https://doi.org/${paper.doi}`},
      {label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${paper.pmid}/`},
    ],
  }));

export const trialsPool643 = reports.flatMap(({trial, nct, setting, sizes}, i) => {
  if (!setting) return [];
  const {id, tldr, summary, cancers, drugs, links, studyDesign} = papersPool643[i];
  return [TrialSchema.parse({
    kind: "trial", id: trial, name: i === 0 ? "KCSG CO09-07" : "AP versus GP in metastatic triple-negative breast cancer",
    nct, asOf, setting, phase: "3", design: i === 0 ? "non-inferiority" : "superiority",
    yearReported: 2022, enrolled: sizes[0] + sizes[1], enrolledBasis: "randomised",
    arms: studyDesign?.arms, keyPapers: [id], tldr, summary, cancers, drugs,
    links: [...links, {label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}`}],
  })];
});
