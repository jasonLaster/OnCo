import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const trialLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registry(id).url });
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool689: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-zhu-tufest-cfdna-breast-2026",
    name: "Fragmentomic liquid biopsy enables early breast cancer detection, molecular subtyping and lymph node assessment",
    authors: "Zhu Y, Zheng S, Shao Y, et al.",
    journal: "Nature Communications",
    year: 2026,
    asOf,
    paperType: "observational",
    studyRole: "primary-report",
    pmid: "41792156",
    doi: "10.1038/s41467-026-70204-w",
    participants: 839,
    cancers: ["breast-hr-positive", "breast-her2-positive", "tnbc"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC12966332",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12966332/",
      accessed: asOf,
    },
    registrations: [registry("NCT06016790")],
    links: [
      { label: "Nature Communications", url: "https://doi.org/10.1038/s41467-026-70204-w" },
      paperLink("41792156"),
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12966332/" },
      trialLink("NCT06016790"),
    ],
    tldr: "In a multicenter Chinese case-control study (NCT06016790; 550 breast cancer patients and 289 benign controls), the low-pass whole-genome cfDNA fragmentomics classifier TuFEst distinguished malignant from benign breast lesions (external validation AUC 0.968), classified molecular subtypes (TuFEst-MS validation AUCs 0.893 to 0.939), and predicted axillary lymph node status (TuFEst-LN validation AUC 0.874).",
    summary: "Zhu and colleagues conducted a prospective multicenter case-control study across seven Chinese medical institutions (NCT06016790) enrolling 839 women—550 with pathologically confirmed breast cancer (503 in the primary TuFEst cohort, of whom 77.1% [n = 388] had stage 0 to IIa disease, plus 26 BI-RADS 3 imaging false-negative cases and 21 oligometastatic cases) and 289 with benign breast lesions—using 2× low-pass whole-genome sequencing of plasma cell-free DNA.\n\nAcross six machine-learning models, a stacked ensemble model (TuFEst) achieved AUCs of 0.942 (95% CI 0.918 to 0.967) in 10-fold cross-validated training (sensitivity 95%, specificity 78.3%), 0.937 (95% CI 0.903 to 0.970) in internal validation, and 0.968 (95% CI 0.941 to 0.995) in external validation (91 true positives, 4 false negatives, 8 false positives; PPV 0.919, NPV 0.930, specificity 0.869). In a single-blind cohort of 26 early-stage cancers initially graded BI-RADS 3 on ultrasound and mammography, TuFEst detected 25 of 26 (96.2% sensitivity).\n\nUsing generalised linear models on the same fragmentomic profiles, TuFEst-MS achieved validation AUCs of 0.939 for ER+/PR+HER2-, 0.925 for HER2+ (triple-positive and HER2-enriched combined), and 0.893 for TNBC, and 85.7% (18/21) accuracy in oligometastatic patients (87.5% [7/8] in primary–metastatic discordant cases). TuFEst-LN achieved AUCs of 0.900 (training, n = 250) and 0.874 (validation, n = 154; NPV 90.3%, PPV 54.9%), and in independent imaging–pathology discordant cohorts identified 60% (24/40) of imaging-negative node-positive cases and 97.6% (83/85) of imaging-positive node-negative cases.",
    findings: [
      "TuFEst (stacked ensemble model on 2× plasma cfDNA whole-genome sequencing) distinguished breast cancer from benign breast lesions with AUCs of 0.942 (95% CI 0.918 to 0.967) in training, 0.937 (95% CI 0.903 to 0.970) in internal validation, and 0.968 (95% CI 0.941 to 0.995) in external validation (91 true positives, 4 false negatives, 8 false positives; PPV 0.919, NPV 0.930, specificity 0.869).",
      "In a single-blind validation of 26 node-negative early-stage breast cancers initially classified as BI-RADS 3 on both ultrasound and mammography, TuFEst detected 25 of 26 cases (96.2% sensitivity).",
      "TuFEst-MS predicted breast cancer molecular subtypes in held-out validation with AUCs of 0.939 (95% CI 0.907 to 0.970) for ER+/PR+HER2-, 0.925 (95% CI 0.887 to 0.964) for HER2+, and 0.893 (95% CI 0.813 to 0.974) for TNBC, and achieved 85.7% (18/21) accuracy in oligometastatic patients (87.5% [7/8] in primary–metastatic discordant cases).",
      "TuFEst-LN predicted axillary lymph node metastasis with AUCs of 0.900 (95% CI 0.856 to 0.945; n = 250) in training and 0.874 (95% CI 0.816 to 0.931; n = 154; NPV 90.3%, PPV 54.9%) in validation, classifying 60% (24/40) of imaging-negative pathology-positive cases and 97.6% (83/85) of imaging-positive pathology-negative cases correctly.",
    ],
    whatItMeans: "Plasma cfDNA fragmentomics from low-pass whole-genome sequencing showed high discrimination for distinguishing radiologically detected breast cancers from benign lesions and promising accuracy for non-invasive subtyping and nodal rule-out, but prospective population-based screening studies are still needed before clinical screening adoption.",
    caveats: [
      "Case-control design enrolling women with radiologically detectable breast lesions; performance in asymptomatic population-based screening or radiologically occult breast cancer is not established.",
      "The abstract reports 95% sensitivity and 78.3% specificity, which correspond to the training dataset; external validation specificity was 0.869 and internal validation specificity was lower (reported in Supplementary Table 2).",
      "DCIS represented only 7.95% of cases, triple-positive tumours were pooled into the HER2+ group due to small numbers, and Methods prints SEM training AUC as 0.943 versus 0.942 in Results.",
      "In the imaging-positive pathology-negative lymph node cohort (Group B, n = 85), the 97.6% (83/85) true-negative rate is specificity among pathology-negative patients, though the paper also labels it NPV = 97.6%.",
      "Three authors disclosed personal fees from OmixScience Co., Ltd. and inventorship on a related patent application (CN202410538100.3).",
    ],
  },
];
