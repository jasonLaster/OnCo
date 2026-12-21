import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool710: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-shamai-he-pdl1-breast-2022",
    name: "Deep learning-based image analysis predicts PD-L1 status from H&E-stained histopathology images in breast cancer",
    authors: "Shamai G, Livne A, Polónia A, Sabo E, Cretu A, Bar-Sela G, Kimmel R",
    journal: "Nature Communications",
    year: 2022,
    asOf,
    paperType: "translational",
    studyRole: "primary-report",
    pmid: "36347854",
    doi: "10.1038/s41467-022-34275-9",
    participants: 5596,
    cancers: ["breast-her2-positive", "breast-hr-positive", "tnbc"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC9643479",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9643479/",
      accessed: asOf,
    },
    links: [
      { label: "Nature Communications", url: "https://doi.org/10.1038/s41467-022-34275-9" },
      paperLink("36347854"),
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9643479/" },
    ],
    tldr: "In a retrospective diagnostic study of breast cancer tissue microarrays from 3376 evaluable patients in the BCCA cohort (2516 training, 860 held-out test) and 275 evaluable patients from the external MA31 HER2-positive metastatic breast cancer trial, a convolutional neural network predicted Ventana SP142 PD-L1 status from H&E-stained images alone with an AUC of 0.915 on the BCCA test set, 0.854 on uncalibrated MA31, and 0.886 after transfer-learning calibration (0.919 after excluding 10 pathologist-discordant cases), achieving negative predictive values of 0.983 to 1.000.",
    summary: "Shamai and colleagues developed and validated a convolutional neural network to predict PD-L1 (Ventana SP142, positive defined as at least 1% tumor-infiltrating immune cells) and PD-1 (Ventana NAT105, positive defined as combined positive score at least 1%) immunohistochemistry status directly from routine hematoxylin and eosin (H&E) stained breast cancer tissue microarray (TMA) images. Two cohorts totaling 5596 patients were assembled: 4944 women with newly diagnosed invasive breast cancer in the British Columbia Cancer Agency (BCCA) cohort (specimens processed between 1986 and 1992) and 652 patients with ERBB2-positive metastatic breast cancer from the Canadian Cancer Trials Group MA31 trial (2008 to 2011). After excluding samples without usable TMAs, tissue, tumor, staining, or focus, 3376 BCCA patients (557 PD-L1 positive, 16.5%), 3495 BCCA patients for PD-1 (107 positive, 3.1%), and 275 MA31 patients (23 PD-L1 positive, 8.4%) were analysed.\n\nFor PD-L1 prediction, five-fold cross-validation on 2516 BCCA training patients yielded an AUC of 0.911 (95% CI 0.891 to 0.925), and evaluation on the 860-patient held-out BCCA test set yielded an AUC of 0.915 (95% CI 0.883 to 0.937; NPV 0.983, sensitivity 0.943, specificity 0.646, accuracy 0.900). On the external MA31 cohort, the uncalibrated model achieved an AUC of 0.854 (95% CI 0.771 to 0.908; NPV 0.993, sensitivity 0.957, specificity 0.563), which increased to 0.886 (95% CI 0.805 to 0.934; NPV 0.989, sensitivity 0.913, specificity 0.747; n = 268) after fine-tuning the last network layer on excluded MA31 cases. Combining the AI score with 19 molecular biomarkers in multivariate logistic regression on BCCA-test modestly increased AUC to 0.928 (95% CI 0.897 to 0.946; one-sided P = 0.006).\n\nIndependent re-annotation of all 275 MA31 cases by a second blinded expert pathologist showed Cohen's kappa of 0.772 (82.6% agreement on first-pathologist positives, 19 of 23; 97.6% on negatives, 246 of 252). Removing the 10 pathologist-discordant MA31 cases increased calibrated MA31 AUC to 0.919 (95% CI 0.864 to 0.952; n = 258) with NPV and sensitivity both 1.000. For PD-1 on BCCA, AUC was 0.848 in cross-validation (n = 2618) and 0.825 on the held-out test set (n = 877), rising to 0.875 (n = 875) after removing 2 discordant low-prediction-score cases.",
    findings: [
      "PD-L1 prediction from H&E-stained TMAs achieved AUC 0.911 (95% CI 0.891 to 0.925) in BCCA 5-fold cross-validation (n = 2516) and AUC 0.915 (95% CI 0.883 to 0.937; NPV 0.983, sensitivity 0.943, specificity 0.646) in the held-out BCCA test set (n = 860).",
      "On the independent external MA31 ERBB2-positive metastatic breast cancer cohort, uncalibrated PD-L1 prediction achieved AUC 0.854 (95% CI 0.771 to 0.908; n = 275; NPV 0.993, sensitivity 0.957) and transfer-learning calibration achieved AUC 0.886 (95% CI 0.805 to 0.934; n = 268; NPV 0.989, sensitivity 0.913, specificity 0.747).",
      "Two expert pathologists annotating MA31 PD-L1 independently had Cohen's kappa 0.772 (19 of 23 positives and 246 of 252 negatives concordant); after excluding discordant cases, calibrated MA31 AUC was 0.919 (n = 258; NPV 1.000, sensitivity 1.000) and BCCA-test AUC was 0.928 (n = 856).",
      "On BCCA, PD-1 prediction from H&E achieved AUC 0.848 (95% CI 0.807 to 0.883; n = 2618) in cross-validation and AUC 0.825 (95% CI 0.697 to 0.890; n = 877) in the held-out test set.",
    ],
    whatItMeans: "Routine H&E histopathology images contain morphological features strongly associated with PD-L1 and PD-1 status in breast cancer, suggesting deep-learning screening could flag likely PD-L1-negative tumors or discordant immunohistochemistry reads, though prospective validation on clinical whole-slide images is required before clinical adoption.",
    caveats: [
      "All training and validation used 0.6-mm tissue microarray cores rather than clinical whole-slide images, and BCCA specimens were archived from 1986 to 1992.",
      "High exclusion rates occurred during quality filtering: 31.7% of BCCA patients (1568 of 4944) and 57.8% of MA31 patients (377 of 652) were excluded from PD-L1 analysis due to missing TMAs, absent tissue or tumor, deficient staining, or out-of-focus images.",
      "On BCCA-test-con (n = 856), only 4 cases in the low-prediction-score positive group were re-reviewed and removed, which the authors note may bias the resulting AUC (0.928) upward.",
      "Published Table 2 contains two typographical discrepancies: for PD-1 BCCA-test, Table 2 lists sensitivity as 0.913 whereas the Results prose states 0.931 (27 of 29); for PD-1 BCCA-CV (n = 2618), Table 2 prints 1074 (41.0%) in both the Low-PS and High-PS columns.",
    ],
  },
];
