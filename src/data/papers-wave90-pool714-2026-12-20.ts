import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool714: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-li-msight-virtual-mif-breast-2025",
    name: "Virtual multiplex immunofluorescence identifies lymphocyte subsets predictive of response to neoadjuvant therapy",
    authors: "Li A, Torcasso M, Woodard A, Hieromnimon H, Trujillo J, Nguyen L, Matossian M, Dolezal J, Abraham R, Clark MR, Khramtsova G, Zha Y, Giger ML, Pearson AT, Howard FM",
    journal: "Therapeutic Advances in Medical Oncology",
    year: 2025,
    asOf,
    paperType: "observational",
    studyRole: "primary-report",
    pmid: "41142474",
    doi: "10.1177/17588359251379411",
    participants: 235,
    cancers: ["breast-cancer", "tnbc"],
    technologies: ["digital-pathology-ai", "multiplex-immunofluorescence"],
    terms: ["tils", "pcr"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC12547128",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12547128/",
      accessed: asOf,
    },
    links: [
      { label: "Therapeutic Advances in Medical Oncology", url: "https://doi.org/10.1177/17588359251379411" },
      paperLink("41142474"),
      { label: "Full text (PMC12547128)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12547128/" },
    ],
    tldr: "In a retrospective University of Chicago cohort of 218 breast cancer patients treated with neoadjuvant chemotherapy (81 with pCR), virtual multiplex immunofluorescence generated from routine H&E biopsies by the mSIGHT model identified predicted CD8+ T-cell density (adjusted OR 1.89, 95% CI 1.23 to 2.80, p = 0.002; Supplemental Table 7 prints 1.27 to 2.80) and CD20+ B-cell to CD8+ T-cell spatial proximity (adjusted OR 2.76, 95% CI 1.09 to 6.98, p = 0.032) as independently associated with pathologic complete response beyond clinicopathologic features and pathologist TIL annotations.",
    summary:
      "Li and colleagues developed and validated mSIGHT (multiplex Synthetic Immunofluorescence Generated through H&E Translation), a conditional GAN incorporating a registration network trained on paired H&E and six-channel multiplex immunofluorescence (mIF: DAPI, pan-CK, CD3, CD4, CD8, CD20) whole-slide images from 17 triple-negative breast cancer core-needle biopsies (15 patients, 418 tiles for training; 2 patients, 160 tiles held out for internal validation; 2 of 19 consented biopsies were excluded for alignment failure).\n\nOn the 160 held-out validation tiles, mSIGHT achieved lower pixel-level error and structural distance than CycleGAN and Pix2Pix, and identified top-tertile high-density tiles with AUROCs of 0.78 (95% CI 0.70 to 0.86) for tumour cells, 0.77 (0.69 to 0.85) for CD4+ T cells, 0.65 (0.54 to 0.75) for CD20+ B cells, and 0.61 (0.51 to 0.71) for CD8+ T cells, with Spearman correlations of 0.52, 0.49, 0.28, and 0.20, respectively.\n\nApplied externally to 753 pre-treatment H&E core-needle biopsy slides from 218 breast cancer patients across all receptor subtypes treated with neoadjuvant chemotherapy at the University of Chicago (2006 to 2021; 81 [37%] achieved pCR, 137 had residual disease; only 2 received immunotherapy), higher patient-level predicted CD8+ T-cell density was independently associated with pCR after adjustment for other predicted immune cell densities, age, grade, tumour size, pathologist TIL annotations, and receptor status (aOR 1.89, 95% CI 1.23 to 2.80, p = 0.002 in main text; 1.27 to 2.80 in Supplemental Table 7). Neither predicted CD4+ T-cell density (aOR 0.82, p = 0.32) nor predicted CD20+ B-cell density (aOR 0.84, p = 0.441) was significantly associated with pCR. Among directional 20-micron spatial proximity metrics, CD20+ B-cell to CD8+ T-cell proximity (aOR 2.76, p = 0.032), tumour to CD8+ T-cell proximity (aOR 1.84, p = 0.012), CD4+ T-cell to CD8+ T-cell proximity (aOR 1.56, p = 0.047), and CD8+ T-cell to tumour proximity (aOR 1.26, p = 0.026) were positively associated with pCR, whereas CD4+ T-cell to CD20+ B-cell proximity (aOR 0.58, p = 0.097) and CD8+ T-cell to CD20+ B-cell proximity (aOR 0.97, p = 0.932) were not statistically significant. Observed pCR rates rose from 23.8% in the lowest decile of predicted CD8+ T-cell density to 63.6% in the top 5%.",
    findings: [
      "In 218 breast cancer patients treated with neoadjuvant chemotherapy (81 pCR, 37%), patient-level mSIGHT-predicted CD8+ T-cell density was independently associated with pCR (adjusted OR 1.89, 95% CI 1.23 to 2.80, p = 0.002; Supplemental Table 7 prints 1.27 to 2.80) after adjusting for age, grade, tumour size, receptor status, pathologist TILs (aOR 1.25 per 10%, p = 0.001), and other immune cell densities.",
      "Predicted CD4+ T-cell density (aOR 0.82, 95% CI 0.56 to 1.21, p = 0.32) and predicted CD20+ B-cell density (aOR 0.84, 95% CI 0.54 to 1.31, p = 0.441) were not statistically significantly associated with pCR in the multivariable cell density model.",
      "Predicted spatial proximity of CD20+ B cells to CD8+ T cells within 20 microns was the strongest individual spatial predictor of pCR (aOR 2.76, 95% CI 1.09 to 6.98, p = 0.032), alongside tumour-to-CD8+ T-cell (aOR 1.84, p = 0.012), CD4+ T-cell-to-CD8+ T-cell (aOR 1.56, p = 0.047), and CD8+ T-cell-to-tumour (aOR 1.26, p = 0.026) proximity; pCR rates ranged from 23.8% in the lowest decile of predicted CD8+ T-cell density to 63.6% in the top 5%.",
      "On 160 held-out validation tiles from two TNBC biopsies, mSIGHT predicted top-tertile high-density tiles with AUROC 0.78 for tumour cells, 0.77 for CD4+ T cells, 0.65 for CD20+ B cells, and 0.61 for CD8+ T cells (Spearman rho 0.52, 0.49, 0.28, and 0.20, respectively).",
    ],
    whatItMeans:
      "Virtual multiplex immunofluorescence generated from routine pre-treatment H&E breast biopsy slides can extract predicted CD8+ T-cell density and lymphocyte spatial proximity features associated with neoadjuvant chemotherapy pCR beyond standard pathologist TIL scoring, though the model was trained on only 15 TNBC cases, showed modest tile-level CD8+ T-cell correlation (rho 0.20), and requires prospective multi-centre validation including modern chemo-immunotherapy cohorts.",
    caveats: [
      "Single-institution retrospective study (University of Chicago, 2006 to 2021) predating routine neoadjuvant chemo-immunotherapy (only 2 of 218 patients received immunotherapy), and the neoadjuvant validation cohort lacked paired real mIF or IHC staining to verify generated immune cell predictions directly.",
      "Training and internal validation used a small cohort of 17 TNBC biopsies (15 training, 2 held-out validation; 2 of 19 consented cases excluded for alignment failure), and internal validation accuracy for CD8+ T-cell density was modest (AUROC 0.61, Spearman rho 0.20) and non-significant for CD20+ B:CD8+ T proximity (AUROC 0.54, rho 0.12, p = 0.149).",
      "Minor reporting discrepancies exist across the article and supplement: the main text and abstract report adjusted OR 1.89 (95% CI 1.23 to 2.80) for CD8+ T-cell density whereas Supplemental Table 7 prints 1.27 to 2.80; the Discussion mentions over 300 neoadjuvant patients whereas Methods, Results, and Supplemental Table 1 state 218 cases; and Supplemental Table 1 prints 137 (61%) for residual disease in 218 patients (137 of 218 is 62.8%).",
      "The Discussion describes predicted CD4+:CD20+ cell proximity as associated with resistance, whereas Supplemental Table 7 reports a non-significant adjusted OR of 0.58 (95% CI 0.31 to 1.10, p = 0.097); no survival or clinical progression outcomes were analysed.",
    ],
  },
];
