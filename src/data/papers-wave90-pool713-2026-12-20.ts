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

export const papersWave90Pool713: PaperInput[] = [
  {
    ...fulltextArticle(
      "40897689",
      "PMC12405520",
      "10.1038/s41392-025-02374-w",
      "Signal Transduction and Targeted Therapy",
      2025,
      "observational",
    ),
    id: "paper-yuan-progpath-pancancer-prognosis-sttt-2025",
    name: "Pancancer outcome prediction via a unified weakly supervised deep learning model",
    authors: "Yuan W, Chen Y, Zhu B, et al.",
    studyRole: "primary-report",
    participants: 11111,
    cancers: ["gastric", "pancreatic", "tnbc", "breast-hr-positive", "breast-her2-positive"],
    tldr: "PROGPATH, a unified multimodal deep learning model integrating routine H&E whole-slide histopathology with age, sex, and tumour stage, was trained on 7,999 slides from 6,670 TCGA patients across 15 cancer types and externally validated on 17 cohorts (7,374 slides from 4,441 patients across 12 cancer types), achieving mean concordance indices of 0.731 in TCGA held-out tests, 0.727 in PLCO, 0.664 in CPTAC, and 0.677 in independent clinical cohorts.",
    summary:
      "Yuan and colleagues developed PROGPATH, a unified pancancer survival prediction model combining foundation-model histopathology features (Virchow2) aggregated via attention multiple instance learning with routinely collected clinical variables (age, sex, and tumour stage) through a cross-attention transformer and cancer-aware routing module. The model was trained using 5-fold cross-validation on 7,999 H&E whole-slide images from 6,670 TCGA patients spanning 15 cancer types and externally validated across 17 independent cohorts from 8 consortia and institutions (PLCO, CPTAC, YYH, CCF, SR, UHC, VU, and YU) totaling 7,374 slides from 4,441 patients across 12 cancer types.\n\nIn TCGA held-out test sets, PROGPATH reached a mean C-index of 0.731 (vs 0.694 for histopathology-only PROGPATH-H and 0.683 for clinical-only PROGPATH-C) and mean time-dependent AUC of 0.737 (vs 0.706 and 0.674), outperforming multimodal baselines MCAT (C-index 0.683), MOTCAT (0.689), and SurvPath (0.678). On external validation, PROGPATH achieved mean C-indices of 0.727 in PLCO cohorts (disease-specific survival), 0.664 in CPTAC cohorts (overall survival), and 0.677 in independent clinical cohorts. In early-stage (stages I to II) subgroups, PROGPATH achieved C-indices of 0.728 in TCGA, 0.643 in PLCO, 0.661 in CPTAC, and 0.654 in independent clinical cohorts, and stratified high- versus low-risk survival across treatment and biomarker-defined subgroups.",
    findings: [
      "In TCGA held-out test sets across 15 cancer types (6,670 patients, 7,999 WSIs), PROGPATH achieved a mean C-index of 0.731 and mean time-dependent AUC of 0.737, exceeding unimodal histopathology-only (C-index 0.694, AUC 0.706) and clinical-only (C-index 0.683, AUC 0.674) baselines.",
      "Across 17 independent external validation cohorts (4,441 patients, 7,374 WSIs), PROGPATH achieved mean C-indices of 0.727 in PLCO cohorts (DSS), 0.664 in CPTAC cohorts (OS), and 0.677 in independent clinical cohorts.",
      "In early-stage (stages I to II) cancers, PROGPATH achieved a C-index of 0.728 in TCGA held-out tests and 0.643, 0.661, and 0.654 in PLCO, CPTAC, and independent clinical external cohorts, respectively.",
      "Across pharmacotherapy and radiotherapy subgroups, PROGPATH achieved significant high- versus low-risk log-rank separation (P < 0.05) in 15 and 12 subgroups, respectively, and in 12 of 18 biomarker-positive cohorts (66.7%).",
    ],
    whatItMeans:
      "Combining routine H&E slide morphology with basic clinical staging in a unified pancancer deep learning model improves prognostic discrimination over histology or staging alone across external cohorts, though the authors emphasize that PROGPATH is currently prognostic rather than predictive of specific treatment benefit and requires prospective validation.",
    caveats: [
      "Retrospective validation using basic demographic and staging variables only; the authors explicitly note that PROGPATH is prognostic rather than predictive of specific therapeutic decisions and does not account for emerging therapies such as immunotherapy or targeted agents.",
      "External validation cohorts mix survival endpoints (disease-specific survival in PLCO and SR, overall survival in CPTAC, CCF, VU, YU, and YYH-STAD, and disease-free interval in YYH-BRCA), and UHC small cell lung cancer slides were inferred using the lung adenocarcinoma cancer-type token because SCLC was absent from training.",
      "Main text reports aggregate mean C-indices and AUCs across cohort groups without confidence intervals; per-cohort metrics and patient counts reside in supplementary files.",
    ],
  },
  {
    ...fulltextArticle(
      "40624052",
      "PMC12234899",
      "10.1038/s41467-025-61349-1",
      "Nature Communications",
      2025,
      "observational",
    ),
    id: "paper-li-automated-cell-annotation-spatial-biomarker-natcommun-2025",
    name: "Automated cell annotation and classification on histopathology for spatial biomarker discovery",
    authors: "Li Z, Mirjahanmardi SH, Sali R, et al.",
    studyRole: "primary-report",
    participants: 3605,
    cancers: ["gastric", "esophageal"],
    tldr: "Using co-registered multiplexed immunofluorescence and H&E staining to train an automated single-cell classifier (1,127,252 annotated cells) without manual labels, Li and colleagues evaluated 3,605 patients across 12 cohorts and showed that a spatial H&E biomarker predicted anti-PD-(L)1 objective response in advanced gastro-oesophageal cancer (discovery AUROC 0.832; external validation AUROC 0.817 vs PD-L1 CPS 0.650) and progression-free survival (discovery HR 3.16; validation HR 2.32).",
    summary:
      "Li and colleagues developed an automated single-cell annotation pipeline by co-registering multiplexed immunofluorescence (pan-CK, CD3, CD20, CD66b, CD68) with H&E staining on the same FFPE gastric cancer tissue sections to generate 1,127,252 labeled cells across four cell types (tumour cells, lymphocytes, neutrophils, and macrophages), and trained a self-supervised plus domain-adapted deep learning classifier (86% to 89% accuracy) applicable to routine H&E whole-slide images.\n\nAcross 10 cohorts totaling 3,297 patients spanning 8 cancer types (two gastric TMA cohorts and eight TCGA cohorts), the fraction of neutrophils among the 50 nearest neighbours of a lymphocyte was associated with worse overall survival (HR range 1.91 to 5.75; all P < 0.003; in the SMU 2nd gastric TMA of 112 resected patients, HR 2.69, P = 0.003 vs DINO+ViT comparator HR 1.84, P = 0.06). In two independent cohorts of advanced gastro-oesophageal cancer treated with anti-PD-(L)1 immune checkpoint inhibitors (Stanford discovery, n = 98; Southern Medical University external validation, n = 189), a four-feature spatial biomarker predicted objective response with AUROC 0.832 (95% CI 0.724 to 0.940) in discovery and 0.817 (95% CI 0.752 to 0.881) in validation, outperforming PD-L1 CPS (AUROC 0.650, 95% CI 0.578 to 0.722) and manual annotation (AUROC 0.692). Higher spatial biomarker risk scores were associated with worse progression-free survival in both discovery (HR 3.16, 95% CI 1.83 to 5.46; P < 0.001) and external validation (HR 2.32, 95% CI 1.54 to 3.49; P < 0.001), whereas manual annotation did not significantly stratify validation PFS (HR 1.45, 95% CI 0.98 to 2.15; P = 0.06).",
    findings: [
      "In advanced gastro-oesophageal cancer treated with anti-PD-(L)1 ICIs, the H&E spatial biomarker predicted objective response with AUROC 0.832 (95% CI 0.724 to 0.940) in the Stanford discovery cohort (n = 98) and AUROC 0.817 (95% CI 0.752 to 0.881) in the SMU external validation cohort (n = 189), compared with PD-L1 CPS (AUROC 0.650, 95% CI 0.578 to 0.722) and manual annotation (AUROC 0.692).",
      "For progression-free survival on anti-PD-(L)1 ICIs, the spatial biomarker stratified high- versus low-risk patients in the Stanford discovery cohort (HR 3.16, 95% CI 1.83 to 5.46; P < 0.001) and SMU external validation cohort (HR 2.32, 95% CI 1.54 to 3.49; P < 0.001), while manual annotation yielded HR 1.45 (95% CI 0.98 to 2.15; P = 0.06).",
      "Across 10 cohorts (3,297 patients across 8 cancer types), a higher fraction of neutrophils among the 50 nearest neighbours of a lymphocyte was associated with worse overall survival (HR range 1.91 to 5.75; all P < 0.003), including HR 2.69 (P = 0.003) in the SMU 2nd gastric TMA cohort (n = 112).",
    ],
    whatItMeans:
      "Automated mIF-guided single-cell classification on routine pre-treatment H&E slides identifies tumour-immune spatial patterns linked to overall survival and anti-PD-(L)1 response in advanced gastro-oesophageal cancer, outperforming PD-L1 CPS in retrospective validation, though prospective clinical validation is needed.",
    caveats: [
      "Retrospective multi-cohort study without prospective biomarker-guided randomisation; immunotherapy cohorts include mixed monotherapy and chemo-immunotherapy regimens across treatment lines.",
      "Single-cell classification is restricted to four broad cell lineages (tumour cells, lymphocytes, neutrophils, and macrophages) defined by a five-marker mIF panel.",
      "Overall survival hazard ratios for individual cohorts beyond the 2nd gastric TMA and multivariable adjusted hazard ratios for the immunotherapy cohorts are presented in figures and supplementary tables rather than main-text prose.",
    ],
  },
  {
    ...fulltextArticle(
      "39592577",
      "PMC11599601",
      "10.1038/s41467-024-54145-w",
      "Nature Communications",
      2024,
      "observational",
    ),
    id: "paper-wang-spatial-transcriptomics-tnbc-natcommun-2024",
    name: "Spatial transcriptomics reveals substantial heterogeneity in triple-negative breast cancer with potential clinical implications",
    authors: "Wang X, Venet D, Lifrange F, et al.",
    studyRole: "primary-report",
    participants: 92,
    cancers: ["tnbc"],
    drugs: ["pembrolizumab", "carboplatin"],
    tldr: "Spatial transcriptomics profiling of 92 early-stage triple-negative breast cancer patients (with external validation in METABRIC, SCAN-B, I-SPY2, and 14 metastatic immunotherapy cohorts) derived a 30-gene tertiary lymphoid structure (TLS) signature associated with neoadjuvant pathological complete response in I-SPY2 (all breast cancers OR 2.6; TNBC all arms OR 2.0; TNBC pembrolizumab arm OR 6.9) and nine spatial archetypes in which archetype SA8 was associated with worse survival across 1,101 merged TNBC patients (multivariable iBCFS HR 1.8).",
    summary:
      "Wang and colleagues performed spatial transcriptomics (281 subarrays, 270,310 spots) alongside matched bulk RNA sequencing and pathologist histomorphological annotation on fresh-frozen primary surgical specimens from 92 early-stage triple-negative breast cancer (TNBC) patients treated at the Institut Jules Bordet (2000 to 2016; 87.9% received adjuvant chemotherapy and 96.7% adjuvant radiotherapy; distant relapse occurred in 13 of 92 patients [14.1%] and death in 21 of 92 [22.8%]). External clinical validation used METABRIC (335 TNBCs), SCAN-B (672 TNBCs), I-SPY2 (987 breast cancers including 363 TNBCs), and 14 metastatic non-breast immune checkpoint blockade cohorts (1,073 patients).\n\nDeconvolution of tertiary lymphoid structures (TLS) yielded a 30-gene TLS spatial transcriptomics signature associated with higher pathological complete response (pCR) odds in I-SPY2 overall (OR 2.6, 95% CI 2 to 3.4; P = 2.3e-12, FDR = 1.0e-10), across I-SPY2 TNBC arms (OR 2.0, 95% CI 1.3 to 3.1; P = 0.0016, FDR = 0.023), in the I-SPY2 TNBC pembrolizumab arm (OR 6.9, 95% CI 1.1 to 42; P = 0.031, FDR = 0.088), and in the TNBC veliparib plus carboplatin arm (OR 5.2, 95% CI 1.1 to 25; P = 0.045, FDR = 0.10), but not significantly in the TNBC control arm (OR 1.6, 95% CI 0.49 to 5; P = 0.41). Stepwise clustering defined 14 megaclusters and 9 spatial archetypes (SAs); in merged bulk RNA-seq TNBC cohorts (ST, METABRIC, and SCAN-B; N = 1,101), SA8 was associated with worse survival in univariable (DRFS HR 1.8, 95% CI 1.3 to 2.6, P = 0.0015; OS HR 1.7, 95% CI 1.2 to 2.4, P = 0.0023) and multivariable models adjusted for age, tumour size, and nodal status (iBCFS HR 1.8, 95% CI 1.2 to 2.5, P = 0.0043, FDR = 0.039; DRFS HR 1.6, 95% CI 1.1 to 2.3, P = 0.012, FDR = 0.11; OS HR 1.5, 95% CI 1.1 to 2.2, P = 0.022, FDR = 0.19).",
    findings: [
      "In the Institut Jules Bordet early-stage TNBC spatial transcriptomics cohort (N = 92), distant relapse occurred in 13 patients (14.1%), locoregional relapse in 11 (12.0%), and death in 21 (22.8%).",
      "In I-SPY2, the 30-gene TLS spatial transcriptomics signature was associated with higher neoadjuvant pCR odds across all breast cancers (OR 2.6, 95% CI 2 to 3.4; P = 2.3e-12, FDR = 1.0e-10) and TNBC overall (OR 2.0, 95% CI 1.3 to 3.1; P = 0.0016, FDR = 0.023), with OR 6.9 (95% CI 1.1 to 42; P = 0.031, FDR = 0.088) in the TNBC pembrolizumab arm and OR 1.6 (95% CI 0.49 to 5; P = 0.41) in the TNBC control arm.",
      "Across the merged ST, METABRIC, and SCAN-B TNBC cohorts (N = 1,101), spatial archetype SA8 was associated with worse univariable DRFS (HR 1.8, 95% CI 1.3 to 2.6; P = 0.0015, FDR = 0.013) and OS (HR 1.7, 95% CI 1.2 to 2.4; P = 0.0023, FDR = 0.021), and worse multivariable iBCFS (HR 1.8, 95% CI 1.2 to 2.5; P = 0.0043, FDR = 0.039), DRFS (HR 1.6, 95% CI 1.1 to 2.3; P = 0.012, FDR = 0.11), and OS (HR 1.5, 95% CI 1.1 to 2.2; P = 0.022, FDR = 0.19).",
    ],
    whatItMeans:
      "Spatial transcriptomics identifies tertiary lymphoid structure gene programs and tumour microenvironment archetypes linked to neoadjuvant immunotherapy response and long-term survival in triple-negative breast cancer, though clinical utility requires prospective clinical trial validation and scalable assays.",
    caveats: [
      "Discovery spatial transcriptomics used 100-micrometre spot arrays (up to 200 cells per spot) on a retrospective single-centre cohort (N = 92) treated before routine neoadjuvant immunotherapy; external validation projected spatial archetypes onto bulk RNA-seq datasets.",
      "Quantitative survival hazard ratios and I-SPY2 pCR odds ratios are reported in figures and supplementary PDF pages (Supplementary Figures 7 and 33; Supplementary Table 1) rather than main-text prose; SA4 forest-plot text in Supplementary Figure 33 had overlapping PDF text-layer lines and was therefore not extracted as a verified quote.",
      "Within individual I-SPY2 TNBC treatment arms, sample sizes are small with wide confidence intervals (for example, TNBC pembrolizumab arm OR 6.9, 95% CI 1.1 to 42; FDR = 0.088).",
    ],
  },
];
