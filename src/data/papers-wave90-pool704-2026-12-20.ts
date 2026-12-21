import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const registry = (id: string) => ({ registry: "ClinicalTrials.gov", id, url: `https://clinicaltrials.gov/study/${id}` });
const trialLink = (id: string) => ({ label: `ClinicalTrials.gov ${id}`, url: registry(id).url });
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool704: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-shahamatdar-germline-immune-infiltration-tcga-2020",
    name: "Germline Features Associated with Immune Infiltration in Solid Tumors",
    authors: "Shahamatdar S, He MX, Reyna MA, et al.",
    journal: "Cell Reports",
    year: 2020,
    asOf,
    paperType: "observational",
    studyRole: "primary-report",
    pmid: "32130895",
    doi: "10.1016/j.celrep.2020.02.039",
    participants: 5788,
    related: ["tils", "germline-vs-somatic"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC7082123",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7082123/",
      accessed: asOf,
    },
    links: [
      { label: "Cell Reports", url: "https://doi.org/10.1016/j.celrep.2020.02.039" },
      paperLink("32130895"),
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7082123/" },
    ],
    tldr: "Across 5,788 European-ancestry patients in 30 TCGA solid tumour cohorts, germline association testing across 7,070,031 variants identified rs3366 in the 3' UTR of SIK1 associated with follicular helper T-cell infiltration, 23 Bonferroni-significant candidate genes, DNA-repair and transcription-elongation subnetworks linked to leukocyte fraction, and a positive association between rheumatoid arthritis polygenic risk score and infiltrating CD8+ T cells.",
    summary: "Shahamatdar and colleagues analysed 7,070,031 imputed autosomal germline variants across 5,788 European-ancestry participants from 30 solid tumour cohorts in The Cancer Genome Atlas (TCGA) to test associations with 17 rank-normalised tumour immune microenvironment phenotypes derived from CIBERSORT, immune gene-expression signatures, methylation-based leukocyte fraction, and cytolytic activity.\n\nAt genome-wide significance (p < 5e-8), two single-nucleotide polymorphisms were identified: rs3366 in the 3' untranslated region of SIK1 associated with bulk-tumour follicular helper T (TFH) cell infiltration (effect size 0.155, p = 2.99e-9), and rs4819959 associated with the Th17 cell signature (effect size -0.168, p = 2.52e-16), which is a known IL17RA eQTL across 31 GTEx tissues and likely reflects the three-gene Th17 phenotype definition. Gene-level testing with PEGASUS (Bonferroni threshold p < 2.8e-6 across 17,563 autosomal genes) identified 24 candidate gene-phenotype relationships comprising 23 unique genes across 16 phenotypes, plus 54 suggestive genes (p < 2.9e-5).\n\nNetwork propagation on ReactomeFI 2016 identified significant subnetworks associated with leukocyte fraction (p < 1e-3), including a subnetwork containing ATR, HSPA2, SYCP2, FANCM, RAD51, PRIM1, and TOPBP1 (DNA repair) and a subnetwork involving transcription elongation and nucleotide excision repair. Across five autoimmune polygenic risk scores (PRSs), rheumatoid arthritis PRS was Bonferroni-significantly associated (p < 0.0029) with CD8+ T cells (effect size 0.0088), lymphocytes (effect size 0.0091), and macrophages (effect size -0.0073); after subtracting CD8+ T cells from the composite lymphocyte phenotype, the lymphocyte association was no longer Bonferroni-significant (p = 0.0092).",
    findings: [
      "In pan-cancer GWAS across 5,788 European-ancestry TCGA solid tumour samples (30 cohorts; 7,070,031 variants), rs3366 in the 3' UTR of SIK1 was associated with bulk-tumour follicular helper T-cell infiltration (effect size 0.155, p = 2.99e-9).",
      "rs4819959 was associated with the Th17 cell signature (effect size -0.168, p = 2.52e-16), but is a known IL17RA eQTL in 31 GTEx tissues and likely a byproduct of the three-gene Th17 phenotype definition.",
      "Gene-level PEGASUS testing identified 24 candidate gene-phenotype associations (23 unique genes across 16 phenotypes at p < 2.8e-6) and 54 suggestive genes (p < 2.9e-5); network propagation identified DNA repair and transcription elongation subnetworks associated with leukocyte fraction (p < 1e-3).",
      "Rheumatoid arthritis polygenic risk score was Bonferroni-significantly associated (p < 0.0029) with CD8+ T-cell infiltration (effect size 0.0088), lymphocytes (effect size 0.0091), and macrophages (effect size -0.0073); removing CD8+ T cells from the lymphocyte composite eliminated Bonferroni significance (p = 0.0092).",
    ],
    whatItMeans: "Inherited germline variation and autoimmune polygenic risk show measurable associations with tumour immune infiltration across solid tumours in TCGA, though individual effect sizes are small and clinical treatment-response relevance was not directly tested.",
    caveats: [
      "Retrospective observational germline-to-immune-phenotype association study in TCGA without clinical survival or immunotherapy treatment-response endpoints.",
      "Analyses were restricted to 5,788 TCGA participants of European genetic ancestry; transferability to other ancestries is not established.",
      "The rs4819959 association with the Th17 signature is likely a technical byproduct of rs4819959 being an eQTL for IL17RA, one of the three genes defining the signature.",
      "In the PubMed Central XML text layer, several multiplication signs in scientific notation (for example, p = 2.99 × 10^-9 and p < 5 × 10^-8) are encoded as the digit 3 ('2.99 3 10−9'); raw PMC text is preserved verbatim in source quotes.",
    ],
  },
  {
    kind: "paper",
    id: "paper-park-nac-dynamic-immune-breast-2020",
    name: "Chemotherapy induces dynamic immune responses in breast cancers that impact treatment outcome",
    authors: "Park YH, Lal S, Lee JE, et al.",
    journal: "Nature Communications",
    year: 2020,
    asOf,
    paperType: "observational",
    studyRole: "primary-report",
    pmid: "33268821",
    doi: "10.1038/s41467-020-19933-0",
    participants: 146,
    cancers: ["breast-cancer", "breast-hr-positive", "breast-her2-positive", "tnbc"],
    related: ["tils"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC7710739",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7710739/",
      accessed: asOf,
    },
    registrations: [registry("NCT02591966")],
    links: [
      { label: "Nature Communications", url: "https://doi.org/10.1038/s41467-020-19933-0" },
      paperLink("33268821"),
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7710739/" },
      trialLink("NCT02591966"),
    ],
    tldr: "In a prospective longitudinal cohort of 146 breast cancer patients treated with neoadjuvant chemotherapy (NCT02591966; 55/146 [38%] achieving pCR), one cycle of chemotherapy induced a surge in tumour-infiltrating lymphocytes (TILs) and immune-stimulatory T-cell fractions before residual tumours became immune-suppressed at surgery; on-treatment TIL density and intraepithelial TIL expansion in triple-negative breast cancer were associated with pCR.",
    summary: "Park and colleagues prospectively recruited 210 patients with invasive breast carcinoma at Samsung Medical Center (NCT02591966) treated with standard neoadjuvant chemotherapy (four cycles of doxorubicin plus cyclophosphamide followed by four cycles of docetaxel, with trastuzumab added for HER2-positive disease) and profiled 281 serial tumour biopsies from 146 patients (110 longitudinal pairs) collected pre-treatment (T1), three weeks after the first cycle (T2), and at surgery for residual disease (T3).\n\nAcross the 146 analysed patients, 55 (38%) achieved pathologic complete response (pCR) and 91 (62%) had residual disease (RD). RNA sequencing covered 227 samples from 136 patients (22% [30/136] ER+/HER2-, 20% [27/136] ER+/HER2+, 20% [27/136] HER2+/ER-, and 38% [52/136] triple-negative), including 112 baseline T1 cases (42 [37.5%] pCR, 70 [62.5%] RD) and 68 paired T1–T2 cases (21 pCR, 47 RD).\n\nDigital H&E image analysis showed TIL density rose from T1 to T2 in most tumours and fell below baseline at surgery. Among pCR cases, TIL density increased from T1 to T2 in 12 of 15 (80%) triple-negative and 14 of 21 (printed as 64%) non-triple-negative tumours; among RD cases, TILs increased in 15 of 18 (printed as 85%) triple-negative tumours but decreased in 27 of 44 (printed as 62%) non-triple-negative tumours. Relative fractions of CD4+ memory T cells (p = 3.18e-06) and CD8+ T cells (p = 0.0072) rose after cycle 1. Unsupervised clustering defined cold, warm, and hot immune states associated with subtype (p = 1.7e-03), timepoint (p = 9.4e-06), and response (p = 8.5e-04); 20 of 26 (77%) warm tumours turned hot at T2, and 10 of 11 (91%) hot tumours at T2 switched to warm or cold at T3. None of 10 patients whose tumours remained immune cold at T1 and T2 achieved pCR, versus 11 of 24 (45.8%) whose tumours shifted to a more immune-stimulated state (p = 0.097). In triple-negative breast cancer, NAC response was associated with T1 TILs (p = 0.0071), T2 TILs (p = 0.024), delta TIL density (p = 0.038), and intraepithelial TIL expansion from T1 to T2 (p = 4.06e-05).",
    findings: [
      "Of 146 patients with invasive breast carcinoma profiled across 281 serial biopsies during neoadjuvant AC-T or AC-TH chemotherapy (NCT02591966), 55 (38%) achieved pathologic complete response (pCR) and 91 (62%) had residual disease.",
      "After one cycle of neoadjuvant chemotherapy (T2), relative fractions of CD4+ memory T cells (p = 3.18e-06) and CD8+ T cells (p = 0.0072) increased, and 20 of 26 (77%) baseline immune-warm tumours converted to immune-hot, whereas 10 of 11 (91%) immune-hot tumours at T2 switched to warm or cold in residual disease at surgery (T3).",
      "None of 10 patients (0/10) whose tumours remained immune cold at both T1 and T2 achieved pCR, compared with 11 of 24 (45.8%) whose tumours transitioned to a more immune-stimulated state on-treatment (p = 0.097).",
      "In triple-negative breast cancer, pathologic response to neoadjuvant chemotherapy was associated with baseline T1 TILs (p = 0.0071), on-treatment T2 TILs (p = 0.024), T1-to-T2 delta TIL density (p = 0.038), and intraepithelial TIL expansion into tumour nests (p = 4.06e-05).",
      "Cytolytic activity (CYT) scores were positively correlated between paired T1 and T2 biopsies overall (rho = 0.59, p = 2.8e-07), in HER2-positive tumours (rho = 0.69, p = 0.012), and in triple-negative tumours (rho = 0.52, p = 0.012).",
    ],
    whatItMeans: "A single cycle of neoadjuvant chemotherapy can transiently boost intratumoral T-cell infiltration in breast cancer—especially in triple-negative disease—before residual tumours become immune-suppressed at surgery, suggesting early on-treatment biopsies capture dynamic immune predictors of pathologic response.",
    caveats: [
      "Single-institution observational biomarker study (Samsung Medical Center, NCT02591966) without an immunotherapy arm or randomised comparison; long-term survival outcomes (EFS/OS) are not reported.",
      "Of 210 recruited patients, 146 were analysed with histopathology/WTS (136 with RNA-Seq, 68 with paired T1–T2 RNA-Seq), and surgery (T3) biopsies were restricted to patients with residual disease.",
      "Several printed TIL-change percentages in Results differ slightly from their accompanying fractions (14/21 printed as 64% [exact 66.7%], 15/18 printed as 85% [exact 83.3%], and 27/44 printed as 62% [exact 61.4%]).",
      "Authors affiliated with Pfizer Inc. participated in the study and declared Pfizer employment/stockholdings.",
    ],
  },
];
