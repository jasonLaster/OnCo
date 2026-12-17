import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-17";
const tacito = "paper-porcari-tacito-2026";
const pout = "paper-birtle-pout-final-2024";
const tacitoRegistry = { label: "ClinicalTrials.gov NCT04758507", url: "https://clinicaltrials.gov/study/NCT04758507" };
const poutRegistry = { label: "ClinicalTrials.gov NCT01993979", url: "https://clinicaltrials.gov/study/NCT01993979" };
const tacitoReport = { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13099650/" };
const poutReport = { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11095877/" };

export const trialsWave77Pool440: TrialInput[] = [
  {
    kind: "trial", id: "nct04758507", nct: "NCT04758507", name: "TACITO", asOf,
    phase: "2", design: "superiority", setting: "First-line treatment of metastatic renal cell carcinoma",
    sponsor: "Fondazione Policlinico Universitario Agostino Gemelli IRCCS", enrolled: 50,
    allocation: { method: "randomized", ratio: "1:1", masking: "double-blind", designType: "parallel" },
    cancers: ["rcc"], drugs: ["pembrolizumab", "axitinib"], keyPapers: [tacito],
    tldr: "Researchers tested whether a stool transplant from a donor could help pembrolizumab and axitinib control kidney cancer that had spread.",
    summary: "Both groups received the same cancer drugs. Researchers assigned 50 people to a donor stool transplant or a placebo procedure. The main analysis included the 45 people who received their first procedure.",
    result: "At 12 months, 16 of 23 people in the donor group and 9 of 22 in the placebo group were alive without progression. The difference fell short of statistical significance (P = 0.053).",
    links: [tacitoRegistry, tacitoReport],
  },
  {
    kind: "trial", id: "nct01993979", nct: "NCT01993979", name: "POUT", asOf,
    phase: "3", setting: "Adjuvant treatment of nonmetastatic upper tract urothelial cancer after nephroureterectomy",
    sponsor: "Institute of Cancer Research, United Kingdom", enrolled: 261,
    registrations: [{ registry: "ISRCTN", id: "ISRCTN98387754", url: "https://www.isrctn.com/ISRCTN98387754", relation: "primary-study" }],
    allocation: { method: "randomized", ratio: "1:1", masking: "open-label", designType: "parallel" },
    cancers: ["urothelial"], drugs: ["gemcitabine", "cisplatin", "carboplatin"], keyPapers: [pout],
    tldr: "After surgery for cancer of the renal pelvis or ureter, people who received chemotherapy lived longer without the cancer coming back.",
    summary: "After removal of the affected kidney and ureter, researchers assigned 261 people to chemotherapy or follow-up alone. Chemotherapy paired gemcitabine with cisplatin or, for people with reduced kidney function, carboplatin.",
    result: "At 5 years, 62% of the chemotherapy group and 45% of the surveillance group were alive without recurrence. The overall survival comparison was less certain.",
    links: [poutRegistry, poutReport],
  },
];

// The summaries reproduce the PubMed abstract text, including the journal introduction to the POUT update.
export const papersWave77Pool440: PaperInput[] = [
  {
    kind: "paper", id: tacito, asOf,
    name: "Fecal microbiota transplantation plus pembrolizumab and axitinib in metastatic renal cell carcinoma: the randomized phase 2 TACITO trial",
    authors: "Porcari S, Ciccarese C, Heidrich V, Rondinella D, Quaranta G, Severino A, Arduini D, Buti S, Fornarini G, Primi F, Stumbo L, Giannarelli D, Giudice GC, Damassi A, Giron Berríos JR, Punčochář M, Barbazuk TB, Piccinno G, Pinto F, Armanini F, Asnicar F, Schinzari G, Derosa L, Kroemer G, Sanguinetti M, Masucci L, Gasbarrini A, Tortora G, Cammarota G, Zitvogel L, Segata N, Iacovelli R, Ianiro G.",
    journal: "Nature Medicine", year: 2026,
    doi: "10.1038/s41591-025-04189-2", pmid: "41606119",
    summary: "Renal cell carcinoma (RCC) is a common malignancy with limited durable responses to first-line immune checkpoint inhibitor (ICI)-based therapies. Emerging evidence implicates the gut microbiome in modulating ICI efficacy. In the investigator-initiated, randomized, double-blind placebo-controlled phase 2a TACITO trial, we evaluated whether fecal microbiota transplantation (FMT) from complete ICI responders enhances clinical outcomes in treatment-naive patients with metastatic RCC (mRCC) receiving pembrolizumab + axitinib. The primary endpoint was the rate of patients free from disease progression at 12 months after randomization (12-month progression-free survival (PFS)). Secondary endpoints were median PFS and median overall survival, objective response rate (ORR), safety and microbiome changes, after randomization. Forty-five patients randomly received donor FMT (d-FMT) or placebo FMT (p-FMT). Although the primary endpoint was not met (70% versus 41% for d-FMT versus p-FMT, respectively, P = 0.053), the secondary endpoint of median PFS was significantly longer with d-FMT (24.0 months in the d-FMT arm versus 9.0 months in the p-FMT arm; hazard ratio = 0.50, P = 0.035). The ORR was 52% of patients in the d-FMT arm and 32% of patients receiving placebo. Microbiome analysis confirmed donor strain engraftment and increased α-diversity and larger microbiome shifts (β-diversity) compared with baseline composition in the d-FMT treatment group. Acquisition or loss of specific strains, but not total engraftment, was associated with the primary endpoint. Our findings support the safety and potential efficacy of selected donor FMT to enhance ICI-based treatment in mRCC, which deserves further investigations. ClinicalTrials.gov identifier: NCT04758507 .",
    paperType: "rct", studyRole: "primary-report", participants: 50,
    trials: ["nct04758507"], journals: ["nature-medicine"], cancers: ["rcc"], drugs: ["pembrolizumab", "axitinib"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT04758507", url: tacitoRegistry.url, relation: "primary-study", statedIn: "multiple" }],
    tldr: "Adding a donor stool transplant to pembrolizumab and axitinib for metastatic kidney cancer did not show a clear benefit at 12 months, the trial’s main test.",
    sampleFlow: [
      { stage: "Randomized", n: 50 },
      { stage: "Included in the safety analysis", n: 49 },
      { stage: "Received the first assigned procedure", n: 45 },
      { stage: "Included in the per-protocol analysis", n: 38 },
    ],
    analysisTiming: { dataCutoff: "2025-02-06", medianFollowUpMonths: 32, spread: { type: "iqr", lower: 22, upper: 37 } },
    findings: [
      "At 12 months, 70% in the donor group and 41% in the placebo group were alive without progression (P = 0.053).",
      "Among the 45 people who received a first procedure, median time without progression was 24 months with donor stool and 9 months with placebo. In all 50 randomized participants the difference was less certain (P = 0.18).",
      "Severe side effects attributed to the cancer drugs affected 7 of 25 people in the donor group and 4 of 24 in the placebo group.",
    ],
    whatItMeans: "The longer median time without progression in the treated group warrants further study. This trial leaves the effect on survival uncertain.",
    caveats: [
      "The abstract counts 45 recipients. The full text reports 50 people randomized. Excluding people who never received the procedure can change the balance between groups.",
      "In the analysis of all randomized participants, the placebo counts and percentages disagree for both response and freedom from progression at 12 months. The per-protocol progression total also conflicts with the arm counts.",
      "Most donor material came from one person. The analysis by risk group came after the trial and included few people.",
    ],
    links: [tacitoReport, tacitoRegistry, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/41606119/" },
      { label: "Nature Medicine", url: "https://doi.org/10.1038/s41591-025-04189-2" }],
    tags: ["europepmc-ingest"],
  },
  {
    kind: "paper", id: pout, asOf,
    name: "Improved Disease-Free Survival With Adjuvant Chemotherapy After Nephroureterectomy for Upper Tract Urothelial Cancer: Final Results of the POUT Trial",
    authors: "Birtle AJ, Jones R, Chester J, Lewis R, Biscombe K, Johnson M, Blacker A, Bryan RT, Catto JWF, Choudhury A, Das P, Jagdev S, Powles T, Wagstaff J, Cheung KC, Cafferty F, Hall E.",
    journal: "Journal of Clinical Oncology", year: 2024,
    doi: "10.1200/jco.23.01659", pmid: "38350047",
    summary: "Clinical trials frequently include multiple end points that mature at different times. The initial report, typically based on the primary end point, may be published when key planned co-primary or secondary analyses are not yet available. Clinical Trial Updates provide an opportunity to disseminate additional results from studies, published in JCO or elsewhere, for which the primary end point has already been reported.POUT was a phase III, randomized, open-label trial, including 261 patients with muscle-invasive or lymph node-positive, nonmetastatic upper tract urothelial cancer (UTUC) randomly assigned after radical nephroureterectomy to platinum-based chemotherapy (132) or surveillance (129). Primary outcome analysis demonstrated that chemotherapy improved disease-free survival (DFS). At that time, the planned secondary outcome analysis of overall survival (OS) was immature. By February 2022, 50 and 67 DFS events had occurred in the chemotherapy and surveillance groups, respectively, at a median follow-up of 65 months. The 5-year DFS was 62% versus 45%, univariable hazard ratio (HR), 0.55 (95% CI, 0.38 to 0.80, P = .001). The restricted mean survival time (RMST) was 18 months longer (95% CI, 6 to 30) in the chemotherapy arm. There were 46 and 60 deaths in the chemotherapy and control arms, respectively. The 5-year OS was 66% versus 57%, with univariable HR, 0.68 (95% CI, 0.46 to 1.00, P = .049) and RMST difference 11 months (95% CI, 1 to 21). Treatment effects were consistent across chemotherapy regimens (carboplatin or cisplatin) and disease stage. Toxicities were similar to those previously reported, and there were no clinically relevant differences in quality of life between arms. In summary, although OS was not the primary outcome measure, the updated results add further support for the use of adjuvant chemotherapy in patients with UTUC, suggesting long-term benefits.",
    paperType: "rct", studyRole: "updated-analysis", participants: 261,
    trials: ["nct01993979"], journals: ["jco"], cancers: ["urothelial"], drugs: ["gemcitabine", "cisplatin", "carboplatin"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT01993979", url: poutRegistry.url, relation: "primary-study", statedIn: "methods" }],
    tldr: "Among people who had surgery for upper tract urothelial cancer, 62% assigned chemotherapy and 45% assigned surveillance were alive without recurrence at 5 years.",
    sampleFlow: [
      { stage: "Randomized", n: 261, excluded: [{ reason: "Withdrew consent for data use", n: 1 }] },
      { stage: "Included in the survival analysis", n: 260 },
    ],
    analysisTiming: { dataCutoff: "2022-02", medianFollowUpMonths: 65, spread: { type: "iqr", lower: 60, upper: 84 } },
    findings: [
      "There were 50 recurrences or deaths with chemotherapy and 67 with surveillance. Over 9 years, the chemotherapy group lived an average of 18 months longer without recurrence.",
      "At 5 years, 66% of people assigned chemotherapy and 57% assigned surveillance were alive. The unadjusted comparison reached statistical significance, but the adjusted comparison did not.",
      "The researchers found no important difference in quality of life at 12 or 24 months among people who completed the questionnaires.",
    ],
    whatItMeans: "The longer follow-up supports the earlier finding that chemotherapy after surgery delays recurrence. The size of any overall survival benefit remains less certain.",
    caveats: [
      "The trial stopped early because of the disease-free survival benefit. This limited its ability to detect an overall survival difference.",
      "Kidney function guided the choice of platinum drug. The trial cannot establish whether cisplatin and carboplatin work equally well.",
      "For severe late side effects the text reports 40 of 240 people, while Table A3 reports 47 of 240. The authors analysed these side effects by treatment received.",
    ],
    links: [poutReport, poutRegistry, { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/38350047/" },
      { label: "Journal of Clinical Oncology", url: "https://doi.org/10.1200/JCO.23.01659" }],
    tags: ["europepmc-ingest"],
  },
];
