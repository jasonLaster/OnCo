import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const pmcid = "PMC10797728";
const pmcUrl = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
const doi = "10.1186/s13058-023-01752-y";
const pmid = "38238771";

export const papersWave90Pool709: PaperInput[] = [
  {
    id: "paper-fisher-ml-wsi-nac-response-tnbc-bcr-2024",
    kind: "paper",
    paperType: "observational",
    name: "Digital image analysis and machine learning-assisted prediction of neoadjuvant chemotherapy response in triple-negative breast cancer",
    authors: "Fisher TB, Saini G, Rekha TS, et al.",
    journal: "Breast Cancer Research",
    year: 2024,
    asOf,
    pmid,
    doi,
    studyRole: "primary-report",
    participants: 164,
    cancers: ["tnbc"],
    technologies: ["digital-pathology-ai", "histopathology-ihc"],
    reading: { version: "published", source: "PubMed Central", pmcid, url: pmcUrl, accessed: asOf },
    links: [
      { label: "Breast Cancer Research", url: `https://doi.org/${doi}` },
      { label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "Full text", url: pmcUrl },
    ],
    tldr: "In two retrospective cohorts of treatment-naive triple-negative breast cancer (Emory Hospital development cohort, n = 85; University of Galway validation cohort, n = 79), a two-step machine-learning pipeline using spatial tumour microenvironment graph features from H&E biopsy whole-slide images predicted pathological complete response with an RBF SVM accuracy of 0.835 (AUC 0.827) in leave-one-out cross-validation and 0.810 (AUC 0.832) in external validation.",
    summary:
      "Fisher and colleagues developed and externally validated a two-step supervised machine-learning pipeline on haematoxylin and eosin (H&E)-stained whole-slide images of treatment-naive core needle biopsies from patients with triple-negative breast cancer (TNBC) treated with neoadjuvant chemotherapy (NAC). After excluding slides with insufficient tissue area, staining issues, or plating artifacts, the Emory Hospital (Decatur Hospital, Georgia, USA) development cohort included 85 patients (51 with pathological complete response [pCR] and 34 with residual disease [RD]) and the independent University of Galway (Ireland) validation cohort included 79 patients (41 with pCR and 38 with RD).\n\nIn the first step, four classifiers were trained on 55 tile texture features to assign 468,043 image tiles to 16 histological classes using stratified eightfold cross-validation; radial basis function support vector machine (RBF SVM) performed best, achieving 86.72% testing accuracy in Emory and 83.59% validation accuracy in Galway. In the second step, spatial tumour microenvironment (TME) graph features were computed for paired histology classes and ranked with ReliefF. The strongest predictive pairs were tumour cells with tumour-infiltrating lymphocytes (tTILs) for pCR and microvessel density with polyploid giant cancer cells (PGCCs) for RD.\n\nAt the patient level, RBF SVM outperformed 1NN, linear SVM, and EnsembleTree RUSBoost in both cohorts. In the Emory development cohort (leave-one-out cross-validation), RBF SVM achieved accuracy 0.835 (95% CI 0.808 to 0.862; 42 of 51 pCR and 29 of 34 RD correctly classified), AUC 0.827 (95% CI 0.786 to 0.868), sensitivity 0.824 (95% CI 0.768 to 0.879), specificity 0.853 (95% CI 0.818 to 0.887), and precision 0.894 (95% CI 0.849 to 0.938). In the Galway external validation cohort, RBF SVM achieved accuracy 0.810 (95% CI 0.783 to 0.837; 33 of 41 pCR and 31 of 38 RD correctly classified), AUC 0.832 (95% CI 0.792 to 0.873), sensitivity 0.805 (95% CI 0.749 to 0.860), specificity 0.816 (95% CI 0.779 to 0.853), and precision 0.825 (95% CI 0.787 to 0.863).",
    findings: [
      "In the Emory Hospital development cohort (n = 85: 51 pCR, 34 RD), RBF SVM achieved leave-one-out cross-validation accuracy 0.835 (95% CI 0.808 to 0.862), AUC 0.827 (95% CI 0.786 to 0.868), sensitivity 0.824 (42 of 51 pCR), specificity 0.853 (29 of 34 RD), and precision 0.894.",
      "In the University of Galway independent validation cohort (n = 79: 41 pCR, 38 RD), RBF SVM achieved accuracy 0.810 (95% CI 0.783 to 0.837), AUC 0.832 (95% CI 0.792 to 0.873), sensitivity 0.805 (33 of 41 pCR), specificity 0.816 (31 of 38 RD), and precision 0.825.",
      "Comparator classifiers (1NN, linear SVM, and EnsembleTree RUSBoost) showed lower external validation accuracy (0.608 to 0.684) and AUC (0.617 to 0.691) in the Galway cohort.",
      "Among 120 paired histological classes, ReliefF ranked tumour cells with tumour-infiltrating lymphocytes (tTILs) as most strongly associated with pCR, and microvessel density with polyploid giant cancer cells (PGCCs) as most strongly associated with residual disease.",
    ],
    whatItMeans:
      "This two-institution retrospective study suggests that spatial tumour microenvironment patterns on routine pre-treatment H&E biopsies carry predictive signal for neoadjuvant chemotherapy response in triple-negative breast cancer, but small cohorts, slide-quality exclusions, and unspecified chemotherapy regimens mean prospective validation is needed before clinical use.",
    caveats: [
      "Retrospective two-institution study with modest sample sizes after slide-quality exclusions (85 development patients and 79 external validation patients); the number of screened slides excluded for tissue area, staining issues, or plating artifacts is not reported.",
      "Exact neoadjuvant chemotherapy regimens, clinical stages, and whether patients received platinum or immunotherapy are not reported; observed pCR rates (51 of 85 [60.0%] in Emory and 41 of 79 [51.9%] in Galway) are higher than the 30% to 40% historical TNBC pCR rate cited in the paper.",
      "Minor reporting inconsistencies in the published tables: Table 1 histologic grade counts for the Emory cohort sum to 87 (3 grade 1, 18 grade 2, 66 grade 3) despite n = 85, and the Table 3 footnote refers to leave-one-out cross-validation even though the Results describe Galway as an independent validation cohort evaluated with the previously trained classifiers.",
      "The pipeline requires manual expert annotations for training the tile classifier and is not validated against prospective clinical decision-making or survival outcomes.",
    ],
  },
];
