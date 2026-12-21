import type { PaperInput } from "@/lib/schema";

export const papersPool693: PaperInput[] = [
  {
    id: "paper-cao-myo10-breast-cancer-bjc-2014",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Elevated expression of myosin X in tumours contributes to breast cancer aggressiveness and metastasis",
    journal: "British Journal of Cancer",
    authors: "Cao R, Chen J, Zhang X, et al.",
    year: 2014,
    pmid: "24921915",
    doi: "10.1038/bjc.2014.298",
    paperType: "translational",
    studyRole: "primary-report",
    participants: 120,
    cancers: ["breast-cancer"],
    drugs: [],
    trials: [],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4119973/",
      },
    ],
    tldr: "In 120 consecutive resected breast cancer specimens without neoadjuvant therapy, MYO10 mRNA was elevated in 110 of 120 tumours (91.67%) and was associated in multivariate logistic regression with grade 3 differentiation (odds ratio 3.964, 95% CI 2.251 to 6.979) and regional lymph node metastasis (odds ratio 1.286, 95% CI 1.065 to 1.553; P = 0.009).",
    summary:
      "This translational study examined myosin X (MYO10) expression in 120 consecutive surgical breast cancer specimens collected without prior neoadjuvant therapy (plus 24 additional paired tumour and adjacent tissues analysed by western blot), alongside in vitro cell-line and mouse xenograft experiments. Only the human clinical specimen cohort findings are structured here.",
    whatItMeans:
      "Higher MYO10 expression in resected breast tumours correlated with hormone-receptor-negative disease, triple-negative subtype, poor differentiation, and nodal involvement in a single-centre surgical cohort. Because no survival outcomes or external validation were reported, MYO10 remains an exploratory tissue biomarker.",
    caveats: [
      "Single-centre retrospective surgical cohort (n = 120) with no patients with stage T4 or distant metastatic disease, no longitudinal survival outcomes, and no external validation cohort.",
      "ROC discrimination (AUC 0.703) and logistic regression models were evaluated on the same 120-patient development cohort without cross-validation or external testing.",
      "Preclinical cell-line and nude-mouse xenograft experiments in the same article are excluded from the structured human clinical results; supplementary tables (bjc2014298x3.doc, bjc2014298x4.xls) are outside the scope of this extraction.",
    ],
    findings: [
      "MYO10 mRNA expression was elevated in tumour versus adjacent nonmalignant tissue in 110 of 120 patients (91.67%), and MYO10 protein was increased by western blot in 21 of 24 additional paired patient specimens (87%).",
      "Mean fold MYO10 mRNA expression was higher in oestrogen-receptor-negative (5.608 versus 2.934), progesterone-receptor-negative (5.628 versus 2.841), triple-negative (7.354 versus 3.387), grade 3 (5.990 versus 2.883), and lymph-node-positive (4.596 versus 3.255) tumours.",
      "In multivariate backward logistic regression (n = 120), MYO10 expression was associated with grade 3 differentiation (odds ratio 3.964, 95% CI 2.251 to 6.979) and lymph node metastasis (odds ratio 1.286, 95% CI 1.065 to 1.553; P = 0.009), with an apparent ROC AUC of 0.703 for lymph node metastasis (sensitivity 0.915, specificity 0.551).",
    ],
  },
  {
    id: "paper-krishnamurthy-cnn-ai-tnbc-nac-jcocci-2023",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Predicting Response of Triple-Negative Breast Cancer to Neoadjuvant Chemotherapy Using a Deep Convolutional Neural Network–Based Artificial Intelligence Tool",
    journal: "JCO Clinical Cancer Informatics",
    authors: "Krishnamurthy S, Jain P, Tripathy D, et al.",
    year: 2023,
    pmid: "36961981",
    doi: "10.1200/CCI.22.00181",
    paperType: "observational",
    studyRole: "primary-report",
    participants: 243,
    cancers: ["breast-cancer"],
    drugs: [],
    trials: [],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10530970/",
      },
    ],
    tldr: "In 243 patients with triple-negative breast cancer treated with anthracycline and taxane neoadjuvant chemotherapy (165 training, 78 held-out testing), a deep convolutional neural network on pre-treatment H&E core biopsy slides achieved an AUC of 0.75 for pathologic complete response (one-sided P = 0.016 versus null 0.60), with PPV 73.7% and NPV 76.2% at a 0.35 cutoff.",
    summary:
      "This single-institution retrospective diagnostic study developed and internally tested an unsupervised-clustering deep convolutional neural network on digitized H&E pre-chemotherapy core biopsy whole-slide images from 243 patients with triple-negative breast cancer who received anthracycline and taxane neoadjuvant chemotherapy followed by surgery (2015 to 2020).",
    whatItMeans:
      "Morphometric features on routine pre-treatment H&E biopsy slides showed moderate discrimination for predicting pathologic complete response to neoadjuvant chemotherapy in triple-negative breast cancer, but prospective and multi-institution external validation are needed before clinical use.",
    caveats: [
      "Single-institution retrospective cohort (n = 243; held-out test set n = 78) with no external multi-centre validation, no confidence intervals reported for AUC, PPV, or NPV, and no adjustment for multiple testing.",
      "The primary AUC hypothesis test (P = 0.016) was a one-sided bootstrap test against a null AUC of 0.60.",
      "Tables 1 and 2 are not machine-readable in the PMC JATS XML; all extracted figures come verbatim from the article text and abstract.",
    ],
    findings: [
      "Pathologic complete response (including ypTis and ypN0(i+)) occurred in 60 of 165 patients in the training cohort and 31 of 78 patients in the held-out testing cohort.",
      "In the held-out testing cohort (n = 78), the AI prediction score achieved an AUC of 0.75 (one-sided P = 0.016 versus null 0.60) for standard pCR and 0.73 for stringent pCR (ypT0 and ypN0(i-) only); training 10-fold cross-validation AUC was 73%.",
      "At a normalized score cutoff of 0.35, PPV and NPV were 73.7% and 76.2% for standard pCR, and 73.7% and 71.4% for stringent pCR; stage-specific AUCs in the testing cohort were 0.88 for stage I (n = 13), 0.73 and 0.70 for stage II (n = 45), and 0.74 for stage III (n = 20).",
    ],
  },
  {
    id: "paper-guirguis-artemis-dce-mri-tnbc-npjbc-2025",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Early tumor volume reduction by breast DCE MRI predicts pathologic complete response to neoadjuvant therapy in triple negative breast cancer",
    journal: "NPJ Breast Cancer",
    authors: "Guirguis MS, Adrada BE, Yam C, et al.",
    year: 2025,
    pmid: "41266347",
    doi: "10.1038/s41523-025-00839-3",
    paperType: "nonrandomized-trial",
    studyRole: "biomarker-substudy",
    participants: 287,
    cancers: ["breast-cancer"],
    drugs: ["doxorubicin", "cyclophosphamide", "paclitaxel"],
    trials: [],
    registrations: [
      {
        id: "NCT02276443",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02276443",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12635395/",
      },
    ],
    tldr: "In 287 patients with stage I to III triple-negative breast cancer in the prospective ARTEMIS trial (NCT02276443), manually measured DCE-MRI tumour volume reduction predicted pathologic complete response with AUCs of 0.82 (discovery) and 0.81 (validation) after two cycles and 0.82 and 0.79 after four cycles of neoadjuvant chemotherapy.",
    summary:
      "This prospective imaging biomarker substudy of the ARTEMIS trial at UT MD Anderson Cancer Center evaluated serial breast DCE-MRI tumour volume reduction at baseline, after two cycles, and after four cycles of neoadjuvant doxorubicin/cyclophosphamide followed by weekly paclitaxel in 287 evaluable patients with stage I to III triple-negative breast cancer (145 discovery, 142 validation).",
    whatItMeans:
      "Simple manual tumour volume measurements on routine breast DCE-MRI after just two cycles of neoadjuvant chemotherapy identified patients likely to achieve pathologic complete response (validation PPV 83% for >80% reduction) and those likely to have residual disease (validation NPV 84% for <55% reduction), with high inter-reader reproducibility and comparable discrimination to automated functional tumour volume.",
    caveats: [
      "Of 326 patients evaluated, 39 were excluded (including 14 who achieved pCR on experimental targeted therapies, 12 with MRI artifact or diffuse disease, 10 lacking both follow-up MRIs, and 3 with inflammatory breast cancer), so results apply to evaluable standard-chemotherapy patients.",
      "Single-institution cohort from UT MD Anderson Cancer Center without external multi-centre validation; neoadjuvant chemotherapy did not include current chemo-immunotherapy regimens such as pembrolizumab.",
      "Supplementary Data 1 (41523_2025_839_MOESM1_ESM.pdf) is outside the scope of this extraction.",
    ],
    findings: [
      "Overall pathologic complete response occurred in 132 of 287 patients (46%), including 64 of 145 (44.1%) in the discovery cohort and 68 of 142 (47.9%) in the validation cohort (chi-squared P = 0.524).",
      "After two cycles of neoadjuvant therapy, tumour volume reduction predicted pCR with AUC 0.82 (95% CI 0.74 to 0.90) in discovery and 0.81 (95% CI 0.73 to 0.89) in validation (P < 0.0001); >80% reduction had PPV 82% (18 of 22) in discovery and 83% (29 of 35) in validation, while <55% reduction had NPV 91% (39 of 43) and 84% (31 of 37) for residual disease.",
      "After four cycles, AUCs were 0.82 (95% CI 0.75 to 0.90) in discovery and 0.79 (95% CI 0.71 to 0.86) in validation (P < 0.0001); in a 90-patient subset, manual tumour volume and functional tumour volume AUCs were comparable after two cycles (0.80 versus 0.79, DeLong P = 0.67) and four cycles (0.81 versus 0.82, DeLong P = 0.85).",
      "Inter-reader intraclass correlation coefficients were 0.951 (95% CI 0.939 to 0.961) at baseline, 0.987 (0.983 to 0.990) after two cycles, and 0.996 (0.995 to 0.997) after four cycles.",
    ],
  },
  {
    id: "paper-hessey-tracerx-peace-nsclc-metastasis-nature-2026",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Evolutionary characterization of lung cancer metastasis",
    journal: "Nature",
    authors: "Hessey S, Bunkum A, Huebner A, et al.",
    year: 2026,
    pmid: "42056508",
    doi: "10.1038/s41586-026-10428-4",
    paperType: "observational",
    studyRole: "primary-report",
    participants: 24,
    cancers: ["nsclc"],
    drugs: [],
    trials: ["tracerx"],
    registrations: [
      {
        id: "NCT01888601",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01888601",
      },
      {
        id: "NCT03004755",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03004755",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13190308/",
      },
    ],
    tldr: "Across 501 longitudinal primary and metastatic tumour samples from 24 patients with operable non-small-cell lung cancer in the TRACERx-PEACE autopsy cohort (median DFS 11 months, median OS 29 months), 83% (20 of 24) acquired metastasis-unique driver mutations, 62.5% (15 of 24) had polyclonal primary seeding, and 88% (21 of 24) exhibited metastasis-to-metastasis seeding.",
    summary:
      "This longitudinal evolutionary genomics study analysed whole-exome sequencing from 501 primary, pre-mortem metastatic, and research-autopsy metastatic tumour samples across 24 patients with stage I to III non-small-cell lung cancer co-enrolled in the UK TRACERx and PEACE studies, covering 70% (112 of 160) of radiologically detected pre-mortem metastases.",
    whatItMeans:
      "Metastatic non-small-cell lung cancer continues to evolve after primary resection, with most patients showing multiple primary-seeding subclones and cascading metastasis-to-metastasis spread driven in part by duration in situ and chromosomal instability. No OncoKB level 1 actionable mutations arose uniquely in metastases, underscoring that single-lesion biopsies underestimate metastatic diversity while licensed targetable drivers remained truncal.",
    caveats: [
      "Small research-autopsy cohort (24 analysed out of 49 co-enrolled in TRACERx and PEACE, 41 deaths, and 33 autopsies), inherently restricted to patients who experienced fatal progression and underwent autopsy.",
      "No OncoKB level 1 licensed actionable mutations were observed in metastasis-unique subclones in this 24-patient cohort, though power to detect rare late actionable events is limited.",
      "Supplementary Information files (MOESM1 to MOESM4) are outside the scope of this extraction.",
    ],
    findings: [
      "In the 24-patient TRACERx-PEACE lung cohort (4 stage I, 8 stage II, 12 stage III), median disease-free survival from registration was 11 months (IQR 6 to 18) and median overall survival was 29 months (IQR 16 to 46); quality-controlled WES covered 70% (112 of 160) of radiologically detected metastases across 23 imaged patients.",
      "Of 196 annotated somatic driver mutations, 49% (97 of 196) were truncal and 27% (53 of 196) were metastasis-unique; 83% of patients (20 of 24) had at least one metastasis-unique driver mutation, while KRAS mutations (21%, 5 of 24 patients) were always truncal.",
      "Seeding subclones were found in both primary tumours and metastases in 88% of patients (21 of 24), and 62.5% (15 of 24) had multiple distinct primary-to-metastasis seeding subclones; primary-seeded metastases were detected earlier on imaging than metastasis-seeded metastases (median 272 versus 745 days from surgery, P = 2.41 x 10^-5).",
      "The percentage of primary subclones seeding metastases correlated with median somatic copy-number alteration burden (Pearson R = 0.62, P = 0.0013) and rate of SCNA acquisition per mutation (Pearson R = 0.72, P = 7.5 x 10^-5).",
    ],
  },
];
