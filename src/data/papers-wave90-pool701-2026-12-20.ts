import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool701: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-dixon-douglas-ai-til-tnbc-2026",
    name: "Artificial intelligence-based tumour infiltrating lymphocyte quantification in patients with triple-negative breast cancer: an independent validation study",
    authors: "Dixon-Douglas JR, Drubay D, Salgado R, et al.",
    journal: "The Lancet Oncology",
    year: 2026,
    asOf,
    paperType: "observational",
    studyRole: "primary-report",
    pmid: "42636839",
    doi: "10.1016/S1470-2045(26)00339-6",
    participants: 1356,
    cancers: ["tnbc"],
    technologies: ["digital-pathology-ai"],
    terms: ["tils"],
    reading: {
      version: "accepted-manuscript",
      source: "PubMed Central",
      pmcid: "PMC13644576",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13644576/",
      accessed: asOf,
    },
    links: [
      { label: "The Lancet Oncology", url: "https://doi.org/10.1016/S1470-2045(26)00339-6" },
      paperLink("42636839"),
      { label: "Full text (NIHMS accepted manuscript)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13644576/" },
    ],
    tldr: "In an independent pooled validation of 1,356 early-stage triple-negative breast cancer patients from seven randomised adjuvant chemotherapy trials (median follow-up 7.4 years), two locked artificial intelligence computational TIL pipelines (five cTIL scores) were each independently prognostic for DDFS, IDFS, and OS after clinicopathological adjustment (DDFS HRs 0.77 to 0.82 per SD), though none added statistically significant prognostic value beyond pathologist-scored stromal TILs after Holm correction.",
    summary:
      "Dixon-Douglas and colleagues (International Immuno-Oncology Biomarker Working Group) independently evaluated two locked artificial intelligence computational tumour-infiltrating lymphocyte (cTIL) pipelines—the AI-TILs pipeline (AI_TIL, percentage_lymphocyte, ITLR) and the MuTILs model (calMeanAnyStroma, calMeanAllStroma)—without retraining or modification. Analytical validity was tested against mean pathologist-scored stromal TILs (sTIL) across 220 digitised H&E whole-slide images from three reproducibility studies (Spearman rho 0.375 to 0.473).\n\nClinical prognostic performance was evaluated in 1,356 patients with early-stage triple-negative breast cancer (of 1,759 collated; 350 excluded for missing digitised slides and 31 [2.20%] for algorithm failure) pooled from seven randomised adjuvant chemotherapy trials (BIG 2-98, E1199, E2197, FinHER, IBCSG 22-00, PACS 01, and PACS 04) with a median follow-up of 7.4 years (IQR 4.3 to 9.7; 398 DDFS events, 481 IDFS events, 361 OS events). In multivariable Cox models adjusted for age, tumour size, nodal status, chemotherapy regimen, and trial heterogeneity (Gaussian frailty), both pathologist sTIL (per one SD increase: DDFS HR 0.70, IDFS HR 0.73, OS HR 0.72; all q < 0.001) and all five cTIL scores were independently associated with improved DDFS (HRs 0.77 to 0.82, q <= 0.001), IDFS (HRs 0.80 to 0.86, q <= 0.01), and OS (HRs 0.79 to 0.87, q <= 0.02).\n\nIn joint models combining clinicopathological factors, sTIL, and each cTIL score, pathologist sTIL retained strong prognostic value beyond every cTIL score (all q < 0.001), whereas no cTIL score maintained statistically significant additive prognostic value beyond sTIL after Holm family-wise error rate correction (nominal p = 0.02 to 0.05 for percentage_lymphocyte, Holm q = 0.10 to 0.24; all other cTIL q >= 0.24). Both sTIL and cTIL improved 5-year time-dependent AUC over clinicopathological factors alone, while adding cTIL to CP plus sTIL did not further improve discrimination.",
    findings: [
      "Across 1,356 early-stage TNBC patients from seven adjuvant chemotherapy trials (median follow-up 7.4 years, IQR 4.3 to 9.7), pathologist sTIL per one SD increase was independently associated with improved DDFS (HR 0.70, 95% CI 0.61 to 0.79; q < 0.001), IDFS (HR 0.73, 95% CI 0.66 to 0.82; q < 0.001), and OS (HR 0.72, 95% CI 0.63 to 0.82; q < 0.001).",
      "All five locked cTIL scores were independently associated with improved DDFS (HRs 0.77 to 0.82 per SD, all q <= 0.001), IDFS (HRs 0.80 to 0.86 per SD, all q <= 0.01), and OS (HRs 0.79 to 0.87 per SD, all q <= 0.02) after clinicopathological adjustment; percentage_lymphocyte showed the strongest single-score cTIL associations (DDFS HR 0.77, IDFS HR 0.80, OS HR 0.79; all q < 0.001).",
      "In joint models adjusted for clinicopathological factors and pathologist sTIL, none of the five cTIL scores retained statistically significant additive prognostic value after Holm correction (percentage_lymphocyte DDFS HR 0.87, p = 0.02, q = 0.10; IDFS HR 0.89, p = 0.05, q = 0.24; OS HR 0.88, p = 0.04, q = 0.19; all other cTIL scores q >= 0.24), whereas sTIL remained strongly prognostic beyond every cTIL score (all q < 0.001).",
      "In the 220-slide analytical cohort, cTIL scores showed modest correlation with mean pathologist sTIL scores (Spearman rho 0.375 to 0.473).",
    ],
    whatItMeans:
      "Locked AI-based computational TIL tools can independently stratify recurrence and survival risk in early-stage triple-negative breast cancer without retraining, supporting their potential use where trained pathologist TIL scoring is unavailable, though they do not yet add prognostic accuracy beyond expert pathologist sTIL scoring and lack validated clinical cut-offs.",
    caveats: [
      "Retrospective complete-case analysis of 1,356 of 1,759 collated patients from seven historical adjuvant chemotherapy trials (accrual 1997 to 2012) predating neoadjuvant chemo-immunotherapy; 350 patients (19.9%) lacked digitised slides and 31 (2.20%) had algorithm failures.",
      "This study evaluated continuous TIL scores and was not designed to define clinical cut-offs; exploratory dichotomisation at the 75th centile yielded low sensitivity compared with the 30% sTIL cut-off, and neither sTIL nor cTIL significantly improved calibration (ICI) or net clinical benefit across the unselected cohort.",
      "Moderate collinearity between sTIL and cTIL may attenuate additive cTIL effects in joint models, and hybrid human-in-the-loop deployment was not tested.",
      "Read from the NIHMS author accepted manuscript in PubMed Central (PMC13644576); the Supplementary Appendix PDF (containing individual 5-year AUCs, discordant-group survival probabilities, and per-model Spearman rho values) was inaccessible via PMC (HTTP 404) and Europe PMC (HTTP 500).",
    ],
  },
];
