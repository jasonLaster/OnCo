import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-18";
const registry = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });
const fullText = (pmc: string) => ({ label: "Full text", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmc}/` });
const paper = (nct: string, pmc: string, p: Omit<PaperInput, "kind" | "asOf" | "paperType">): PaperInput => ({
  ...p, kind: "paper", asOf, paperType: "rct",
  registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry(nct).url }],
  links: [fullText(pmc), { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/` },
    { label: p.journal, url: `https://doi.org/${p.doi}` }, registry(nct)],
});

export const trialsPool532: TrialInput[] = [
  {
    kind: "trial", id: "hipect4", name: "HIPECT4", asOf, phase: "3", nct: "NCT02614534",
    cancers: ["colorectal"], drugs: ["mitomycin"], keyPapers: ["paper-hipect4-final"],
    setting: "Resectable clinical T4 colorectal cancer without distant spread",
    enrolled: 184, enrolledBasis: "randomised",
    enrolledNote: "The registry estimated 200 people. The final report counts 184 randomised after exclusions.",
    tldr: "The trial tested whether washing the abdomen with heated chemotherapy during surgery could prevent cancer returning on the lining of the abdomen.",
    summary: "Both groups had surgery with chemotherapy planned afterwards. One group also received heated mitomycin C in the abdomen during surgery. The researchers assessed peritoneal recurrence over three years.",
    result: "The added treatment reduced peritoneal recurrence. The trial found no clear difference in overall or disease-free survival.",
    links: [registry("NCT02614534"), fullText("PMC13023033")],
  },
  {
    kind: "trial", id: "ikema", name: "IKEMA", asOf, phase: "3", nct: "NCT03275285",
    cancers: ["multiple-myeloma"], drugs: ["isatuximab", "carfilzomib", "dexamethasone"],
    keyPapers: ["paper-ikema-updated-bcj-2023", "paper-ikema-relapse-timing"], enrolled: 302,
    setting: "Relapsed or refractory multiple myeloma after one to three prior lines of treatment",
    tldr: "The trial tested whether adding isatuximab to two other medicines could keep myeloma under control for longer.",
    summary: "People received carfilzomib and dexamethasone with or without isatuximab. An independent committee assessed progression without knowing the assigned treatment.",
    result: "In the overall trial, people given isatuximab lived longer without their myeloma getting worse.",
    links: [registry("NCT03275285"), fullText("PMC10828790")],
  },
  {
    kind: "trial", id: "javelin-renal-101", name: "JAVELIN Renal 101", asOf, phase: "3", nct: "NCT02684006",
    cancers: ["rcc"], drugs: ["avelumab", "axitinib", "sunitinib"], enrolled: 886,
    keyPapers: ["paper-javelin-renal-101-prior-nephrectomy"],
    setting: "First treatment for advanced renal cell carcinoma",
    tldr: "This trial compared avelumab plus axitinib with sunitinib as the first drug treatment for advanced kidney cancer.",
    summary: "Researchers randomly assigned the drug treatments. They later examined whether people whose cancer had already spread at diagnosis had different outcomes depending on whether they had undergone kidney surgery.",
    links: [registry("NCT02684006"), fullText("PMC11338067")],
  },
];

export const papersPool532 = [
  paper("NCT02614534", "PMC13023033", {
    id: "paper-hipect4-final", name: "Efficacy and safety of intraoperative hyperthermic intraperitoneal chemotherapy for locally advanced colorectal cancer (HIPECT4): final analysis of randomized clinical trial",
    journal: "BJS Open", year: 2026, authors: "Arjona-Sánchez A, Gutiérrez-Calvo A, et al.",
    doi: "10.1093/bjsopen/zrag002", pmid: "41891861", studyRole: "updated-analysis",
    trials: ["hipect4"], cancers: ["colorectal"], drugs: ["mitomycin"], participants: 184,
    analysisTiming: { medianFollowUpMonths: 36, method: "reverse-kaplan-meier" },
    tldr: "Heated chemotherapy during surgery reduced the chance of cancer coming back on the lining of the abdomen.",
    summary: "The final HIPECT4 analysis compared surgery with or without heated mitomycin C in the abdomen. Both groups were to receive chemotherapy after surgery. The main outcome was freedom from peritoneal recurrence at three years.",
    findings: ["The hazard ratio for peritoneal recurrence was 0.19 (95% confidence interval 0.04 to 0.86)."],
    whatItMeans: "Better control in the abdomen did not translate into a clear difference in overall or disease-free survival over three years.",
    caveats: ["Scans sometimes overstated how far the cancer had grown. Counts for pathological stage and postoperative chemotherapy differ between the main table and appendix. The earlier report covered toxicity."],
  }),
  paper("NCT03275285", "PMC10828790", {
    id: "paper-ikema-relapse-timing", name: "Isatuximab plus carfilzomib and dexamethasone in patients with early versus late relapsed multiple myeloma: IKEMA subgroup analysis",
    journal: "Haematologica", year: 2024, authors: "Facon T, Moreau P, et al.",
    doi: "10.3324/haematol.2023.283073", pmid: "37584290", studyRole: "secondary-analysis",
    trials: ["ikema"], cancers: ["multiple-myeloma"], drugs: ["isatuximab", "carfilzomib", "dexamethasone"],
    analysisTiming: { dataCutoff: "2022-01-14", medianFollowUpMonths: 44 },
    sampleFlow: [{ stage: "Randomised", n: 302, excluded: [{ reason: "Missing or incomplete dates in the isatuximab group", n: 14 }, { reason: "Missing or incomplete dates in the control group", n: 5 }] }],
    cohorts: [{ name: "Early relapse", role: "reanalysis", n: 107 }, { name: "Late relapse", role: "reanalysis", n: 176 }],
    tldr: "Researchers looked at how soon myeloma had returned before people joined IKEMA and how long the next treatment kept it under control.",
    summary: "At the final analysis of progression-free survival, researchers compared adding isatuximab to carfilzomib and dexamethasone in two groups. The definition of early relapse depended on prior treatment and transplant history.",
    findings: ["Median progression-free survival with and without isatuximab was 24.7 and 17.2 months after early relapse and 42.7 and 21.9 months after late relapse."],
    whatItMeans: "Both estimates favoured adding isatuximab. The early relapse estimate was also compatible with no benefit.",
    caveats: ["The researchers chose these small subgroups after the trial began. Longer treatment exposure could explain some of the excess severe adverse events with isatuximab after late relapse.", "The report gives no explicit starting point for progression-free survival. Some results appear only in figures."],
  }),
  paper("NCT03142334", "PMC10836324", {
    id: "paper-keynote-564-patient-reported-outcomes", name: "Patient-Reported Outcomes in KEYNOTE-564: Adjuvant Pembrolizumab Versus Placebo for Renal Cell Carcinoma",
    journal: "The Oncologist", year: 2024, authors: "Choueiri TK, Tomczak P, et al.",
    doi: "10.1093/oncolo/oyad231", pmid: "37589219", studyRole: "secondary-analysis",
    trials: ["keynote-564"], cancers: ["rcc"], drugs: ["pembrolizumab"], analysisTiming: { dataCutoff: "2021-06-14" },
    tldr: "A year after starting pembrolizumab or placebo after kidney surgery, people reported similar average changes in quality of life.",
    summary: "The team studied people who received treatment and filled in at least one questionnaire. They compared changes in overall quality of life, physical function and kidney cancer symptoms from baseline to week 52.",
    findings: ["The average change in global health and quality of life was 2.5 points lower with pembrolizumab than with placebo (95% confidence interval −5.2 to 0.1)."],
    whatItMeans: "The researchers judged the average differences too small to be clinically meaningful. Individual experiences varied.",
    caveats: ["Many people did not complete the questionnaires at one year. The study had no formal power calculation or adjustment for multiple comparisons for these outcomes."],
  }),
  paper("NCT02684006", "PMC11338067", {
    id: "paper-javelin-renal-101-prior-nephrectomy", name: "Impact of Prior Cytoreductive Nephrectomy on Efficacy in Patients with Synchronous Metastatic Renal Cell Carcinoma Treated with Avelumab plus Axitinib or Sunitinib: Post Hoc Analysis from the JAVELIN Renal 101 Phase 3 Trial",
    journal: "European Urology", year: 2024, authors: "Grimm MO, Oya M, et al.",
    doi: "10.1016/j.eururo.2023.09.016", pmid: "37852850", studyRole: "secondary-analysis",
    trials: ["javelin-renal-101"], cancers: ["rcc"], drugs: ["avelumab", "axitinib", "sunitinib"], participants: 412,
    analysisTiming: { dataCutoff: "2020-04-28" },
    tldr: "Researchers asked whether people whose kidney cancer had spread by diagnosis did better if they had already had the affected kidney removed.",
    summary: "Using the third interim analysis, researchers compared people with and without prior surgery separately in the avelumab plus axitinib and sunitinib groups. They adjusted for baseline differences including age, health and cancer risk.",
    findings: ["Among people taking avelumab plus axitinib, the adjusted hazard ratio for death with versus without prior surgery was 0.59 (95% confidence interval 0.38 to 0.93)."],
    whatItMeans: "The study cannot establish that surgery helped. It found no clear evidence that the relative effects of the drug treatments differed according to prior surgery.",
    caveats: ["The trial randomised drug treatment only. People who had surgery tended to be healthier, and the models did not account for tumour burden.", "This post hoc report gives minimum follow-up but no explicit survival time origin."],
  }),
];
