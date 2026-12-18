import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const trialLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registry(id).url });
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });
function article(pmid: string, pmcid: string, doi: string, journal: string, registrations: string[]): Pick<PaperInput, "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links" | "registrations"> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper", paperType: "rct", year: 2026, asOf, pmid, doi, journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [{ label: journal, url: `https://doi.org/${doi}` }, paperLink(pmid), { label: "Full text", url }, ...registrations.map(trialLink)],
    registrations: registrations.map(registry),
  };
}

const aml = ["clofarabine", "daunorubicin", "cytarabine"];
const s1 = ["tegafur-gimeracil-oteracil"];
const allocation = { method: "randomized", ratio: "1:1", masking: "open-label" } as const;

export const trialsWave90Pool489: TrialInput[] = [
  {
    kind: "trial", id: "e2906", name: "E2906", nct: "NCT02085408", asOf,
    phase: "3", status: "negative", design: "non-inferiority", enrolled: 727,
    sponsor: "ECOG-ACRIN Cancer Research Group", allocation,
    setting: "Fit adults aged 60 or older with newly diagnosed acute myeloid leukaemia",
    tldr: "Older adults fit for intensive treatment lived longer with daunorubicin and cytarabine than with clofarabine in this trial.",
    summary: "E2906 asked whether survival with clofarabine alone was close enough to survival with intensive chemotherapy. Patients who entered remission could continue with clofarabine or receive high-dose cytarabine according to their original assignment. The monitoring committee saw a survival advantage with standard treatment and stopped recruitment early.",
    result: "Median overall survival was 10.4 months with clofarabine and 12.4 months with standard treatment in the primary weighted analysis.",
    arms: [
      { name: "Clofarabine", role: "experimental", n: 364 },
      { name: "Daunorubicin and cytarabine", role: "active-comparator", n: 363 },
    ],
    cancers: ["aml"], drugs: aml, keyPapers: ["paper-foran-e2906-2026"],
    links: [trialLink("NCT02085408"), paperLink("41890705")],
  },
  {
    kind: "trial", id: "zjch-e-e", name: "ZJCH-E-E", nct: "NCT02813967", asOf,
    phase: "3", status: "positive", enrolled: 298, sponsor: "Zhejiang Cancer Hospital",
    allocation: { ...allocation, sites: 23, stratifiedBy: ["Age", "Tumour length"] },
    setting: "Radiotherapy with or without oral S-1 for oesophageal cancer in people aged 70 to 85 in China",
    tldr: "Older people with oesophageal cancer lived longer on average when they took S-1 during radiotherapy in this study.",
    summary: "The trial compared two courses of radiotherapy, each given in 30 sessions. The group taking S-1 received a total radiation dose of 54 Gy. The group receiving radiotherapy alone received 60 Gy. Patients could carry out everyday activities independently, and almost all had squamous cell cancer.",
    result: "In an unplanned long-term analysis, estimated five-year survival was 33.5% with combined treatment and 24.4% with radiotherapy alone.",
    arms: [
      { name: "S-1 with radiotherapy", role: "experimental", n: 149 },
      { name: "Radiotherapy alone", role: "active-comparator", n: 149 },
    ],
    cancers: ["esophageal"], drugs: s1, keyPapers: ["paper-ji-s1-oesophageal-2026"],
    links: [trialLink("NCT02813967"), paperLink("41893843")],
  },
];

export const papersWave90Pool489: PaperInput[] = [
  {
    ...article("41890705", "PMC13014643", "10.1016/j.bneo.2026.100194", "Blood Neoplasia", ["NCT02085408"]),
    id: "paper-foran-e2906-2026", name: "E2906: clofarabine or intensive chemotherapy for older adults with acute myeloid leukaemia",
    authors: "Foran JM, Sun Z, Luger SM, et al.", studyRole: "primary-report", participants: 727,
    trials: ["e2906"], cancers: ["aml"], drugs: aml,
    analysisTiming: { medianFollowUpMonths: 58.6, population: "Surviving patients" },
    tldr: "The two treatments led to similar remission rates, but people assigned to intensive chemotherapy lived longer.",
    summary: "Foran and colleagues compared clofarabine with daunorubicin and cytarabine in fit older adults with newly diagnosed acute myeloid leukaemia. The primary analysis included everyone randomised and used weighting to account for a later maintenance study. A separate analysis adjusting for other risk factors found no clear difference in survival.",
    findings: [
      "Median survival was 10.4 months with clofarabine and 12.4 months with intensive chemotherapy.",
      "Among 161 people tested in remission, estimated five-year survival from remission was 48.8% when no residual disease was detected and 12.2% when it was detected.",
    ],
    whatItMeans: "Similar early responses did not guarantee similar long-term survival. Detectable leukaemia in remission also helped identify people at higher risk.",
    caveats: [
      "Recruitment stopped early. Ten people receiving clofarabine switched to standard treatment.",
      "Remission samples were optional. The abstract gives P = .003 for survival by residual disease, while the Results give P = .002 for overall survival and P = .003 for disease-free survival.",
    ],
  },
  {
    ...article("41893843", "PMC13032157", "10.1001/jamanetworkopen.2026.3541", "JAMA Network Open", ["NCT02813967"]),
    id: "paper-ji-s1-oesophageal-2026", name: "Long-term survival after S-1 and radiotherapy for older people with oesophageal cancer",
    authors: "Ji Y, Fang M, Zhu W, et al.", studyRole: "secondary-analysis", participants: 298,
    trials: ["zjch-e-e"], cancers: ["esophageal"], drugs: s1,
    analysisTiming: { medianFollowUpMonths: 87, dataCutoff: "2025-02-01" },
    tldr: "The survival advantage seen with S-1 and radiotherapy persisted during longer follow-up.",
    summary: "Ji and colleagues followed people aged 70 to 85 with oesophageal cancer after random assignment to radiotherapy alone or a lower radiation dose with S-1. Fewer people in the combined treatment group had a recurrence confined to the original area. The study found no clear difference in distant spread alone.",
    findings: ["Median survival was 24.7 months with combined treatment and 15.1 months with radiotherapy alone.", "At eight years, estimated survival was 26.2% and 16.1%, respectively."],
    whatItMeans: "The trial compared two complete regimens. The difference in radiation dose makes it difficult to isolate the contribution of S-1.",
    caveats: ["The original protocol did not specify this long-term analysis. Almost all participants had squamous cell cancer, and all had good performance status."],
  },
  {
    ...article("41894648", "PMC13166072", "10.1200/JCO-24-02829", "Journal of Clinical Oncology", ["NCT02677896", "NCT02003924"]),
    id: "paper-armstrong-psa-arches-prosper-2026", name: "Progression on scans without a PSA rise in ARCHES and PROSPER",
    authors: "Armstrong AJ, Azad AA, Iguchi T, et al.", studyRole: "secondary-analysis", participants: 2551,
    trials: ["arches", "prosper"], cancers: ["prostate", "prostate-mhspc", "prostate-nmcrpc"], drugs: ["enzalutamide"],
    tldr: "In two prostate cancer trials, scans sometimes showed that cancer had progressed even when the blood marker PSA had not risen.",
    summary: "Armstrong and colleagues compared enzalutamide with placebo alongside androgen deprivation. ARCHES studied metastatic hormone-sensitive prostate cancer. PROSPER studied non-metastatic castration-resistant disease. The authors checked for any rise in prostate-specific antigen (PSA) and separately for a rise meeting formal progression criteria.",
    findings: [
      "In ARCHES, 20 of 574 taking enzalutamide and 14 of 576 taking placebo had progression on scans without a PSA rise.",
      "In PROSPER, this happened in 41 of 933 taking enzalutamide and 8 of 468 taking placebo.",
    ],
    whatItMeans: "A stable PSA could miss changes visible on scans. The trials did not compare different scanning schedules.",
    caveats: ["This analysis was post hoc. Comparisons restricted to people whose scans showed progression no longer preserve randomisation. Some survival estimates changed when the researchers used an earlier scan to group patients."],
  },
];
