import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});

function fulltextArticle(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
  paperType: PaperInput["paperType"] = "observational",
): Pick<
  PaperInput,
  "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links"
> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper",
    paperType,
    year,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      paperLink(pmid),
      { label: "Full text", url },
    ],
  };
}

export const papersWave90Pool695: PaperInput[] = [
  {
    ...fulltextArticle(
      "40570257",
      "PMC12203982",
      "10.1200/PO-24-00908",
      "JCO Precision Oncology",
      2025,
      "observational",
    ),
    id: "paper-yazaki-alphamissense-ddr-jcopo-2025",
    name: "AlphaMissense for Identifying Pathogenic Missense Mutations in DNA Damage Repair Genes in Cancer",
    authors: "Yazaki S, Pei X, Powell S, et al.",
    studyRole: "primary-report",
    participants: 56965,
    cancers: ["tnbc", "breast-hr-positive", "breast-her2-positive", "ovarian", "pancreatic", "prostate"],
    targets: ["brca", "tp53"],
    tldr: "Across 56,965 MSK-IMPACT patients and a 2,076-patient TCGA/PCAWG validation cohort, AlphaMissense newly classified 17.5% of unique DNA damage repair (DDR) missense variants as pathogenic; predictions tracked homologous recombination deficiency (Sig3) in core-HR genes and improved irradiated tumour control in ATM (multivariable HR 0.58, 95% CI 0.35 to 0.95; P = 0.03), but failed to identify functional POLE mutations.",
    summary:
      "Yazaki and colleagues evaluated AlphaMissense pathogenicity predictions for missense variants in six commonly mutated DNA damage repair (DDR) genes (ATM, BRCA1, BRCA2, PALB2, RAD51C, and POLE) across 56,965 patients with advanced cancer sequenced by MSK-IMPACT (April 2015 to March 2023) and a validation cohort of 2,076 breast, ovarian, pancreatic, and prostate (BOPP) cancers from TCGA/PCAWG.\n\nOf 6,743 unique DDR missense mutations in MSK-IMPACT, AlphaMissense newly identified 1,182 (17.5%) as pathogenic alongside 148 (2.2%) known pathogenic and 4,757 (70.5%) benign variants. Among MSK-IMPACT BOPP cancers with biallelic core-HR missense mutations (n = 187; 18 newly pathogenic), mutational signature 3 (Sig3) positivity was higher in newly identified pathogenic mutations than in benign mutations (66.7% vs 35.2%, P = 0.021) and did not differ from known pathogenic mutations (66.7% vs 61.9%, P = 0.87). In TCGA/PCAWG BOPP cancers (13 newly pathogenic), Sig3 positivity was higher than in wild-type tumours (46.2% vs 19.2%, P = 0.036) but lower than in known pathogenic tumours (46.2% vs 83.1%, P = 0.004). Conversely, among 937 MSK-IMPACT patients with POLE missense mutations, newly identified pathogenic exonuclease-domain variants did not differ from benign variants in tumour mutation burden (median 12.8 vs 9.7 mut/Mb, P = 0.31) or POLE signature exposure (P = 0.56), and had substantially lower TMB than known pathogenic variants (12.8 vs 124 mut/Mb, P < 0.001). Among 2,153 patients with ATM missense mutations, newly identified pathogenic variants showed lower TP53 comutation rates than benign variants (30.5% vs 54.6%, P < 0.001), comparable to known pathogenic variants (30.5% vs 31.9%, P = 0.72), and in 168 patients receiving radiotherapy to 343 lesions, newly identified pathogenic ATM missense mutations were associated with lower irradiated tumour progression in a multivariable Fine-Gray competing-risk model (HR 0.58, 95% CI 0.35 to 0.95; P = 0.03).",
    findings: [
      "Of 6,743 unique missense mutations across six DDR genes in 56,965 MSK-IMPACT patients, 1,182 (17.5%) were newly classified as pathogenic by AlphaMissense, 148 (2.2%) were known pathogenic, and 4,757 (70.5%) were benign.",
      "In MSK-IMPACT BOPP cancers with biallelic core-HR missense mutations, Sig3 positivity was higher with newly identified pathogenic variants than benign variants (66.7% vs 35.2%, P = 0.021) and similar to known pathogenic variants (66.7% vs 61.9%, P = 0.87); in TCGA/PCAWG BOPP cancers, Sig3 positivity was higher than wild-type (46.2% vs 19.2%, P = 0.036) but lower than known pathogenic variants (46.2% vs 83.1%, P = 0.004).",
      "In 937 MSK-IMPACT patients with POLE missense mutations, newly identified pathogenic exonuclease-domain mutations did not increase TMB (12.8 vs 9.7 mut/Mb, P = 0.31) or POLE mutational signature (P = 0.56) compared with benign mutations, and remained far below known pathogenic mutations (12.8 vs 124 mut/Mb, P < 0.001).",
      "In 2,153 MSK-IMPACT patients with ATM missense mutations, newly identified pathogenic mutations had lower TP53 comutation than benign mutations (30.5% vs 54.6%, P < 0.001; vs known pathogenic 31.9%, P = 0.72), and among 168 patients irradiated across 343 lesions, were associated with improved irradiated tumour control (multivariable Fine-Gray HR 0.58, 95% CI 0.35 to 0.95; P = 0.03).",
    ],
    whatItMeans:
      "AlphaMissense can flag candidate pathogenic missense variants in core homologous recombination genes and ATM, but its accuracy is strongly gene-dependent (failing for POLE) and requires functional and clinical validation before guiding treatment.",
    caveats: [
      "Retrospective clinicogenomic cohort study; missense variants with ambiguous AlphaMissense predictions were excluded from classification.",
      "Biallelic newly identified pathogenic core-HR missense sample sizes were small (n = 18 in MSK-IMPACT and n = 13 in TCGA/PCAWG), and PARP inhibitor clinical benefit was anecdotal (3 patients).",
      "For the radiotherapy progression Fine-Gray model (168 patients, 343 lesions), exact time origin relative to radiotherapy start or completion and event counts were not printed in the main text.",
    ],
  },
  {
    ...fulltextArticle(
      "40055382",
      "PMC11889191",
      "10.1038/s41523-025-00730-1",
      "NPJ Breast Cancer",
      2025,
      "observational",
    ),
    id: "paper-zerdes-eortc10994-spatial-tme-npjbc-2025",
    name: "Machine learning-based spatial characterization of tumor-immune microenvironment in the EORTC 10994/BIG 1-00 early breast cancer trial",
    authors: "Zerdes I, Matikas A, Mezheyeuski A, et al.",
    studyRole: "secondary-analysis",
    participants: 697,
    cancers: ["tnbc", "breast-hr-positive", "breast-her2-positive"],
    targets: ["tp53", "pd1", "pdl1"],
    registrations: [
      {
        id: "NCT00017095",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT00017095",
      },
    ],
    tldr: "In a translational substudy of the phase 3 EORTC 10994/BIG 1-00 neoadjuvant early breast cancer trial (n = 587 dTILs, n = 478 multiplex immunofluorescence; median follow-up 11.4 years), higher digital easTILs (adjusted OR 1.59, P = 0.05), total CD4+ T-helper cells (adjusted OR 1.79, P = 0.026), and intra-tumoral CD8+ cytotoxic T cells (adjusted OR 1.83, P = 0.033) were associated with pathological complete response, while none were significantly associated with progression-free survival overall.",
    summary:
      "Zerdes and colleagues performed a translational biomarker substudy of pretreatment tumour microarrays from the multicenter randomized phase 3 EORTC 10994/BIG 1-00 neoadjuvant chemotherapy trial (NCT00017095; 1,856 women enrolled, 697 eligible with available tissue; 587 evaluable for CNN11 H&E digital TILs and 478 for multiplex immunofluorescence, with 468 for tumour-area analysis; median follow-up 11.4 years, IQR 10.16 to 12.41 years at the October 2018 cutoff).\n\nHigher digital easTILs were associated with pathological complete response (pCR) in both unadjusted (OR 1.73, 95% CI 1.10 to 2.69; P = 0.016) and multivariable models adjusted for tumour size, nodal status, and treatment and stratified by subtype (OR 1.59, 95% CI 1.00 to 2.54; P = 0.05), with a significant interaction between easTILs and IHC subtype (P = 0.045, association mainly in HR+/HER2- disease). On multiplex immunofluorescence, total-area CD4+ T-helper density (adjusted OR 1.79, 95% CI 1.07 to 2.97; P = 0.026) and intra-tumoral CD8+ cytotoxic T-cell density (adjusted OR 1.83, 95% CI 1.05 to 3.20; P = 0.033) were associated with higher pCR. In triple-negative breast cancer, higher immune-tumour normalized mixing score and an attraction-like entropy gradient slope (chi-squared P = 0.01) correlated with pCR. Neither easTILs nor individual multiplex immunofluorescence markers showed a significant association with progression-free survival (PFS) overall; in an exploratory analysis (n = 497), esTIL interacted with TP53 status for PFS (P = 0.028), with higher esTIL associated with worse PFS only in TP53 wild-type tumours.",
    findings: [
      "Digital easTILs (n = 587) were associated with pCR in univariate (OR 1.73, 95% CI 1.10 to 2.69; P = 0.016) and multivariable (OR 1.59, 95% CI 1.00 to 2.54; P = 0.05) analyses, with a significant easTIL-by-subtype interaction for pCR (P = 0.045, driven mainly by HR+/HER2- tumours).",
      "On multiplex immunofluorescence (n = 478; n = 468 tumour area), total-area CD4+ T-helper cells (adjusted OR 1.79, 95% CI 1.07 to 2.97; P = 0.026) and intra-tumoral CD8+ cytotoxic T cells (adjusted OR 1.83, 95% CI 1.05 to 3.20; P = 0.033) were associated with higher pCR.",
      "Neither digital TILs nor individual multiplex immunofluorescence markers were significantly associated with progression-free survival overall at a median follow-up of 11.4 years.",
      "In an exploratory analysis of patients with known TP53 status and dTILs (n = 497), an interaction between esTIL and TP53 mutational status was observed for PFS (P = 0.028), with higher esTIL associated with worse PFS only in TP53 wild-type tumours.",
    ],
    whatItMeans:
      "Automated digital TIL scoring and multiplex spatial immune profiling of pretreatment biopsies predict neoadjuvant chemotherapy pCR in early breast cancer, though overall survival/PFS translation was not demonstrated without subtype and TP53 stratification.",
    caveats: [
      "Retrospective translational substudy of a subset of EORTC 10994/BIG 1-00 participants with available tissue microarrays (587 dTIL and 478 mIF out of 1,856 randomized); no adjustment for multiple testing was performed.",
      "Trial patients received neoadjuvant taxane or non-taxane chemotherapy without neoadjuvant trastuzumab or modern immune checkpoint inhibitors.",
      "Exact PFS hazard ratios for null overall analyses and for the exploratory esTIL-by-TP53 interaction were shown only in figures and not printed in the main text.",
    ],
  },
  {
    ...fulltextArticle(
      "41491099",
      "PMC12823406",
      "10.1038/s41591-025-04060-4",
      "Nature Medicine",
      2026,
      "observational",
    ),
    id: "paper-li-hex-virtual-spatial-proteomics-nsclc-natmed-2026",
    name: "AI-enabled virtual spatial proteomics from histopathology for interpretable biomarker discovery in lung cancer",
    authors: "Li Z, Li Y, Xiang J, et al.",
    studyRole: "primary-report",
    participants: 2298,
    cancers: ["nsclc"],
    targets: ["pdl1", "pd1"],
    tldr: "Across five early-stage NSCLC cohorts (n = 2,150) and the Stanford-IO advanced NSCLC immunotherapy cohort (n = 148), fusing H&E histopathology with HEX AI-predicted virtual spatial proteomics (MICA) improved early-stage survival prognosis (validation C-index 0.68 vs 0.56 H&E-only; 0.71 vs 0.58 with clinical variables) and advanced NSCLC immunotherapy response prediction (AUC 0.82 vs 0.66 for PD-L1 and 0.59 for TMB; PFS C-index 0.72; high- vs low-risk PFS HR 3.11, median 4.4 vs 15.1 months).",
    summary:
      "Li and colleagues developed HEX, a deep-learning model trained on 819,000 matched H&E and CODEX spatial proteomics tiles from 382 tumour samples to predict 40 protein biomarkers directly from standard H&E slides, and MICA, a multimodal co-attention framework integrating H&E histology with HEX virtual spatial proteomics.\n\nFor early-stage NSCLC prognosis, MICA trained on NLST and validated externally across four independent cohorts (TCGA, PLCO, Stanford-TMA, and TA-TMA; 2,150 patients total across the five cohorts) achieved a patient-weighted validation C-index of 0.68 versus 0.56 for H&E-only (all P <= 0.016) and 0.59 for virtual CODEX-only; combining MICA with standard clinical variables (age, sex, grade, stage) raised the overall C-index to 0.71 versus 0.58 for clinical variables alone (all P <= 0.002). In the Stanford-IO cohort of 148 patients with advanced NSCLC treated with anti-PD-1 or anti-PD-L1 immune checkpoint inhibitors (with or without chemotherapy), MICA achieved an objective response AUC of 0.82 (95% CI 0.73 to 0.90), outperforming H&E-only (AUC 0.72, 95% CI 0.59 to 0.80; P < 0.001), virtual CODEX-only (AUC 0.75, 95% CI 0.62 to 0.84; P < 0.001), PD-L1 expression (AUC 0.66, 95% CI 0.54 to 0.77; P < 0.05), and TMB (AUC 0.59, 95% CI 0.37 to 0.80; P < 0.05). For progression-free survival in Stanford-IO, MICA achieved a cross-validated C-index of 0.72 (95% CI 0.65 to 0.76), remained independently prognostic in multivariable Cox regression (HR 1.67, 95% CI 1.36 to 2.05; P < 0.001), and stratified high- versus low-risk groups with HR 3.11 (95% CI 2.11 to 4.57; P < 0.001; median PFS 4.4 vs 15.1 months).",
    findings: [
      "Across four external early-stage NSCLC validation cohorts (TCGA, PLCO, Stanford-TMA, TA-TMA), MICA achieved a patient-weighted C-index of 0.68 versus 0.56 for H&E-only (all P <= 0.016) and 0.59 for virtual CODEX-only; adding MICA to standard clinical variables increased C-index from 0.58 to 0.71 (all P <= 0.002).",
      "In the Stanford-IO advanced NSCLC immunotherapy cohort (n = 148), MICA predicted objective response with AUC 0.82 (95% CI 0.73 to 0.90), outperforming H&E-only (0.72), virtual CODEX-only (0.75, both P < 0.001), PD-L1 expression (0.66, 95% CI 0.54 to 0.77; P < 0.05), and TMB (0.59, 95% CI 0.37 to 0.80; P < 0.05).",
      "In Stanford-IO (n = 148), MICA predicted progression-free survival with cross-validated C-index 0.72 (95% CI 0.65 to 0.76) versus 0.62 for H&E-only and 0.66 for virtual CODEX-only (all P < 0.001).",
      "In Stanford-IO (n = 148), MICA remained an independent predictor of PFS in multivariable Cox regression (HR 1.67, 95% CI 1.36 to 2.05; P < 0.001) and stratified high- versus low-risk patients with HR 3.11 (95% CI 2.11 to 4.57; P < 0.001; median PFS 4.4 vs 15.1 months).",
    ],
    whatItMeans:
      "Inferring virtual spatial proteomics from routine H&E slides and fusing it with histology improves both early-stage NSCLC risk stratification and advanced NSCLC immunotherapy response prediction over H&E alone, PD-L1, and TMB, pending prospective clinical validation.",
    caveats: [
      "Retrospective observational evaluation; the advanced NSCLC immunotherapy cohort (Stanford-IO, n = 148) is a single-institution cohort evaluated by five-fold cross-validation rather than independent external validation.",
      "Stanford-IO combined immune checkpoint inhibitor monotherapy and chemo-immunotherapy regimens, and exact follow-up duration and event counts for PFS were not printed in the main text.",
      "Prospective clinical utility and calibration across diverse pathology scanners and staining protocols remain to be established.",
    ],
  },
];
