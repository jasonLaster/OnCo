import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-17";
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });

const ascorbateId = "paper-bodeker-pharmacological-ascorbate-gemcitabine-nab-paclitaxel-redox-biology-2024";
const fedeleId = "paper-fedele-chemotherapy-dose-intensity-pcr-pembrolizumab-tnbc-cancers-2025";

/**
 * Two open-access papers read in full from PubMed Central JATS XML for pool 442 (wave 2026-12-w78). Identifiers
 * were resolved through NCBI PubMed (esummary) and Crossref before use, summaries reproduce the indexed abstracts,
 * and every extracted figure sits in src/data/paper-results-fulltext-pool442-w78-2026-12.json.
 */
export const papersWave78Pool442: PaperInput[] = [
  p({
    id: ascorbateId,
    name: "Randomized trial of pharmacological ascorbate with gemcitabine and nab-paclitaxel for metastatic pancreatic cancer",
    aka: [
      "Bodeker pharmacological ascorbate pancreatic cancer trial",
      "Iowa high-dose intravenous vitamin C with gemcitabine and nab-paclitaxel",
    ],
    tldr: "In a small randomised trial of adults with stage IV pancreatic cancer (34 treated), adding high-dose intravenous vitamin C (pharmacological ascorbate) to gemcitabine and nab-paclitaxel was linked to a median overall survival of 16 months versus 8.3 months (hazard ratio 0.46, 90% confidence interval 0.23 to 0.92). The trial stopped at an interim analysis, used one-sided testing and enrolled few people, so it needs confirmation in a larger trial.",
    summary: "BACKGROUND: Patients with metastatic pancreatic ductal adenocarcinoma (PDAC) have poor 5-year survival. Pharmacological ascorbate (P-AscH-, high dose, intravenous, vitamin C) has shown promise as an adjunct to chemotherapy. We hypothesized adding P-AscH- to gemcitabine and nab-paclitaxel would increase survival in patients with metastatic PDAC.\n\nMETHODS: Patients diagnosed with stage IV pancreatic cancer randomized 1:1 to gemcitabine and nab-paclitaxel only (SOC, control) or to SOC with concomitant P-AscH−, 75 g three times weekly (ASC, investigational). The primary outcome was overall survival with secondary objectives of determining progression-free survival and adverse event incidence. Quality of life and patient reported outcomes for common oncologic symptoms were captured as an exploratory objective. Thirty-six participants were randomized; of this 34 received their assigned study treatment. All analyses were based on data frozen on December 11, 2023.\n\nRESULTS: Intravenous P-AscH- increased serum ascorbate levels from micromolar to millimolar levels. P-AscH- added to the gemcitabine + nab-paclitaxel (ASC) increased overall survival to 16 months compared to 8.3 months with gemcitabine + nab-paclitaxel (SOC) (HR = 0.46; 90 % CI 0.23, 0.92; p = 0.030). Median progression free survival was 6.2 (ASC) vs. 3.9 months (SOC) (HR = 0.43; 90 % CI 0.20, 0.92; p = 0.029). Adding P-AscH- did not negatively impact quality of life or increase the frequency or severity of adverse events.\n\nCONCLUSIONS: P-AscH− infusions of 75 g three times weekly in patients with metastatic pancreatic cancer prolongs overall and progression free survival without detriment to quality of life or added toxicity (ClinicalTrials.gov number NCT02905578).",
    journal: "Redox Biology",
    year: 2024,
    doi: "10.1016/j.redox.2024.103375",
    pmid: "39369582",
    authors: "Bodeker KL, Smith BJ, Berg DJ, Chandrasekharan C, Sharif S, Fei N, Vollstedt S, Brown H, Chandler M, Lorack A, McMichael S, Wulfekuhle J, Wagner BA, Buettner GR, Allen BG, Caster JM, Dion B, Kamgar M, Buatti JM, Cullen JJ.",
    paperType: "rct",
    studyRole: "primary-report",
    changedPractice: false,
    participants: 36,
    cohorts: [
      {
        name: "Randomised participants who received at least one dose of assigned treatment (analysis cohort)",
        role: "study-cohort",
        from: "NCT02905578, University of Iowa and Medical College of Wisconsin",
        n: 34,
        setting: "First-line gemcitabine and nab-paclitaxel with or without pharmacological ascorbate for stage IV pancreatic ductal adenocarcinoma",
        period: "November 2018 to September 2023 (accrual)",
        subgroups: [
          { label: "Gemcitabine and nab-paclitaxel alone (SOC)", n: 16 },
          { label: "With pharmacological ascorbate (ASC)", n: 18 },
        ],
      },
    ],
    sampleFlow: [
      {
        stage: "Randomised across two academic sites",
        n: 36,
        excluded: [{ reason: "Did not receive their assigned study treatment" }],
      },
      { stage: "Analysis cohort receiving at least one dose of assigned treatment", n: 34 },
    ],
    findings: [
      "Median overall survival, the primary endpoint, was 16 months with pharmacological ascorbate plus gemcitabine and nab-paclitaxel and 8.3 months with gemcitabine and nab-paclitaxel alone (hazard ratio 0.46, 90% CI 0.23 to 0.92; one-sided p = 0.030).",
      "Median progression-free survival was 6.2 months versus 3.9 months (hazard ratio 0.43, 90% CI 0.20 to 0.92; p = 0.029). Objective response was 38% with ascorbate and 23% without, with no test printed.",
      "Adjusting for age moved the overall survival hazard ratio to 0.53 with a 90% confidence interval of 0.24 to 1.14, which includes no effect, whereas adjusting for gemcitabine relative dose intensity gave 0.27 (0.12 to 0.59).",
      "Five participants on chemotherapy alone and none on ascorbate stopped treatment early because of adverse events. Grade 4 infection occurred in 2 of 18 on ascorbate and 0 of 16 on chemotherapy alone.",
    ],
    whatItMeans: "This small unblinded trial suggests that adding intravenous high-dose vitamin C to standard chemotherapy might lengthen survival in metastatic pancreatic cancer, but it stopped early at an interim analysis, tested one-sided at a lenient threshold and enrolled only 34 treated people. It cannot show that the survival difference is real or safe. A larger confirmatory trial is needed before anyone should treat this as established.",
    caveats: [
      "Very small (34 treated), unblinded, investigator-initiated trial at two sites that stopped at an interim analysis after conditional power of 97% against a futility threshold of 25%; stopping early can overstate an effect.",
      "The design used one-sided log-rank testing assessed at the 0.2 level, and the reported confidence intervals are 90% intervals that correspond to one-sided testing at the 0.05 level; they are not the usual two-sided 95% intervals.",
      "The abstract states that adverse event frequency and severity did not increase, whereas Table 2 prints grade 4 infection in 2 of 18 participants on ascorbate and none among 16 on chemotherapy alone; the trial is too small to exclude more severe infection.",
      "Arms were unbalanced at baseline for ECOG 0 (8 of 16 versus 5 of 18). Median gemcitabine relative dose intensity over cycles 1 and 2 was 87.7% versus 95.7%; it is measured after randomisation, so a hazard ratio adjusted for it conditions on something the treatment may itself have changed. Also, the age-adjusted overall survival hazard ratio had a 90% interval of 0.24 to 1.14. Quality-of-life symptom results were exploratory and unadjusted for multiple testing.",
      "The upper bounds of several median survival confidence intervals are printed as not available, and the number of deaths at the analysis is not stated.",
    ],
    cancers: ["pancreatic"],
    drugs: ["gemcitabine"],
    technologies: ["high-dose-vitamin-c"],
    links: [
      doi("Redox Biology 2024", "10.1016/j.redox.2024.103375"),
      pubmed("39369582"),
      pmc("PMC11491967"),
      { label: "ClinicalTrials.gov (NCT02905578)", url: "https://clinicaltrials.gov/study/NCT02905578" },
    ],
    tags: ["europepmc-ingest", "randomized", "vitamin-c"],
    related: ["high-dose-vitamin-c"],
  }),
  p({
    id: fedeleId,
    name: "Chemotherapy dose intensity and pathological complete response with pembrolizumab in early triple-negative breast cancer",
    aka: [
      "Fedele KEYNOTE-522 regimen real-world dose intensity cohort",
      "Italian multicentre pembrolizumab neoadjuvant TNBC relative dose intensity analysis",
    ],
    tldr: "In 169 patients with stage II or III triple-negative breast cancer treated at 11 Italian centres with the KEYNOTE-522 regimen (chemotherapy plus pembrolizumab), 65.7% had no invasive cancer left at surgery (a pathological complete response). Patients who kept at least 85% of planned chemotherapy dose intensity did better (79.3% versus 51.2%), but after adjustment for other factors dose intensity did not independently predict response, so the link may partly reflect who tolerates treatment.",
    summary: "Background: Pembrolizumab combined with neoadjuvant chemotherapy significantly improves pCR in early TNBC, but the effect of treatment intensity and baseline clinical factors has been insufficiently explored in real-world settings. Methods: We retrospectively included 169 consecutive patients with stage II–III TNBC treated across 11 Italian oncology centers (January 2022–January 2025) with the KEYNOTE-522 regimen. Clinical, pathological, and treatment data were collected, including relative dose intensity (RDI), dose modifications, and toxicities. The primary endpoint was pCR (ypT0/is ypN0). Results: The overall pCR rate was 65.7%, which is consistent with clinical trial data. Dose reductions occurred in 40% of patients and chemotherapy was discontinued in 18%. Patients maintaining RDI ≥85% achieved higher pCR (79.3% vs. 51.2%, p < 0.001). Similarly, patients without dose reductions (72.5% vs. 55.2%, p = 0.031) and those completing all cycles (73.1% vs. 41.0%, p < 0.001) had superior outcomes. Dose modifications occurred mainly during the taxane/carboplatin phase and were predominantly due to hematological toxicities (anemia 44%, neutropenia 30%, and thrombocytopenia 15%), neuropathy (18%), and gastrointestinal events (36%). Higher TILs correlated with increased pCR (70.6% vs. 60.7%, p = 0.049), while BRCA mutations showed a favorable trend. ECOG, BMI, pregnancy history, and comorbidities were not significantly associated with pCR. Conclusions: In this multicenter real-world cohort, maintaining chemotherapy dose intensity (RDI ≥ 85%) and completing all planned cycles were strongly associated with higher pCR rates, reinforcing the clinical importance of minimizing dose reductions and discontinuations during pembrolizumab-based neoadjuvant therapy for TNBC.",
    journal: "Cancers",
    year: 2025,
    doi: "10.3390/cancers17213554",
    pmid: "41228347",
    authors: "Fedele P, Stucci SL, Landriscina M, Morritti M, Giuliani F, Moraca L, Cairo G, Ardito R, Giampaglia M, Bilancia D, Melaccio A, Terenzio A, Gnoni A, Licchetta A, Fumai F, Lanotte L, Rizzo A, Gadaleta-Caldarola G.",
    paperType: "real-world",
    studyRole: "primary-report",
    changedPractice: false,
    participants: 169,
    cohorts: [
      {
        name: "Consecutive stage II or III triple-negative breast cancer treated with the KEYNOTE-522 regimen at 11 Italian oncology centres",
        role: "study-cohort",
        n: 169,
        setting: "Neoadjuvant paclitaxel and carboplatin followed by an anthracycline and cyclophosphamide, with pembrolizumab",
        period: "January 2022 to January 2025",
        dataType: "Retrospective review of electronic medical records",
      },
    ],
    findings: [
      "The overall pathological complete response rate was 65.7% (111 of 169), consistent with the rate the authors cite from clinical trials.",
      "Patients with relative dose intensity of at least 85% achieved a pathological complete response in 69 of 87 (79.3%) versus 42 of 82 (51.2%) with lower intensity (p < 0.001); those with no dose reduction achieved it in 74 of 102 (72.5%) versus 37 of 67 (55.2%) (p = 0.031), and those who completed chemotherapy in 95 of 130 (73.1%) versus 16 of 39 (41.0%) (p < 0.001).",
      "In the adjusted model treatment intensity did not independently predict response (odds ratio 1.18, 95% CI 0.67 to 2.05, p = 0.562), and no other covariate did either.",
      "High tumour-infiltrating lymphocytes were linked to a pathological complete response in 60 of 85 (70.6%) versus 51 of 84 (60.7%), printed as p = 0.049.",
    ],
    whatItMeans: "In real-world practice, patients whose chemotherapy was reduced or stopped had lower pathological complete response rates, but these groups form during treatment and the adjusted analysis did not show dose intensity as an independent predictor. Patients who struggle with treatment may differ in ways that also affect response, so the data support protecting dose delivery through supportive care rather than proving that dose reductions cause worse outcomes.",
    caveats: [
      "Retrospective, uncontrolled cohort with no comparator treatment; dose reductions, discontinuation and relative dose intensity are formed during treatment, so they may reflect toxicity, fitness or early disease behaviour rather than cause the difference in response.",
      "Printed numbers disagree in places: the abstract and Results give 18% discontinuing chemotherapy but Table 3 lists 39 of 169; the Results text gives different ECOG and body mass index percentages and p-values from Table 3; the pregnancy history and comorbidity rows each print pathological complete response rates below the cohort-wide 65.7% in both groups; and Table 4 labels the intensity variable no dose reduction while its caption names relative dose intensity of at least 85%.",
      "The printed p = 0.049 for tumour-infiltrating lymphocytes does not reproduce from the Table 3 counts (about 0.18 by chi-square and 0.20 by Fisher's exact test), and the BRCA p-value also does not reproduce exactly; no multiplicity adjustment was made and only 18 patients had a BRCA mutation.",
      "Survival outcomes were not reported, so the study shows no effect of dose intensity on recurrence or overall survival. PD-L1 expression was not analysed because it was inconsistently recorded.",
    ],
    cancers: ["tnbc"],
    drugs: ["pembrolizumab", "carboplatin", "paclitaxel", "doxorubicin", "cyclophosphamide"],
    journals: ["cancers-mdpi"],
    links: [
      doi("Cancers 2025", "10.3390/cancers17213554"),
      pubmed("41228347"),
      pmc("PMC12607806"),
    ],
    tags: ["europepmc-ingest", "real-world", "dose-intensity"],
    related: ["paper-seager-tnbc-chemoimmunotherapy-immune-factors-jpm-2024"],
  }),
];
