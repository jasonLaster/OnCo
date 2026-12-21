import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});

function observationalArticle(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  year: number,
): Pick<
  PaperInput,
  "kind" | "paperType" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links"
> {
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  return {
    kind: "paper",
    paperType: "observational",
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

export const papersWave90Pool686: PaperInput[] = [
  {
    ...observationalArticle(
      "30914433",
      "PMC6635013",
      "10.1158/1078-0432.CCR-18-0468",
      "Clinical Cancer Research",
      2019,
    ),
    id: "paper-kraya-brca-hrd-immunogenicity-ccr-2019",
    name: "Genomic Signatures Predict the Immunogenicity of BRCA-Deficient Breast Cancer",
    authors: "Kraya AA, Maxwell KN, Wubbenhorst B, et al.",
    studyRole: "primary-report",
    participants: 894,
    cancers: ["tnbc", "breast-hr-positive", "breast-her2-positive"],
    targets: ["brca", "pdl1"],
    tldr: "Across 859 TCGA breast cancers and 35 Penn Medicine germline BRCA1/2 breast cancers, higher homologous recombination deficiency (HRD) scores and complete BRCA1/2 loss (allele-specific LOH or clonal somatic mutation) were paradoxically associated with lower immune infiltration and PD-L1 expression despite higher neoantigen load; triple-negative HRD-low or LOH-negative tumours showed the highest immunogenicity.",
    summary:
      "Kraya and colleagues evaluated genomic determinants of tumour immunogenicity in 859 breast cancers from The Cancer Genome Atlas (TCGA; 89 with germline or somatic BRCA1/2 alterations and 770 without) and an independent Penn Medicine cohort of 35 germline BRCA1/2-mutated breast cancers (23 BRCA1, 12 BRCA2) analysed by whole-exome sequencing and immunohistochemistry.\n\nAlthough BRCA1/2-altered breast cancers had higher mutational burden (P = 0.006), neoantigen load (P = 0.014), and cytolytic index (P = 0.0016) than HR wild-type tumours overall, dichotomizing BRCA1/2-mutant tumours at the median HRD score (50.65) revealed that HRD-high tumours had lower cytolytic index (P = 0.043), lower immune ESTIMATE score (P = 0.002), and lower type II interferon metagene enrichment (P = 0.002) despite higher neoantigen load (P = 0.02). Similarly, complete loss of wild-type BRCA1/2 via germline allele-specific LOH in TCGA BRCA2 tumours (n = 10 vs 7; cytolytic index P = 0.011) or clonal versus subclonal somatic BRCA1/2 mutations (n = 33 vs 14; cytolytic index P = 0.0033, immune ESTIMATE P = 4.98e-05) was associated with lower immune scores. In Penn Medicine immunohistochemistry, HRD-high and LOH-positive tumours had lower CD8+ T cells (total P = 0.037 and P = 0.015), lower CD45+ infiltrates (LOH total P = 0.037), and lower macrophage plus tumour PD-L1 expression (LOH P = 0.012). Jointly stratifying by receptor subtype and HRD or LOH showed the highest immune infiltration in triple-negative HRD-low or LOH-negative tumours versus hormone receptor-positive HRD-high or LOH-positive tumours.",
    findings: [
      "In TCGA BRCA1/2-altered breast cancers dichotomized by median HRD score (50.65), HRD-high tumours had higher aneuploidy (mean ploidy 3.6 vs 3.1, P = 0.047) and predicted neoantigen load (P = 0.02) but lower cytolytic index (P = 0.043), immune ESTIMATE score (P = 0.002), and type II IFN metagene enrichment (P = 0.002).",
      "In an adjusted Cox proportional hazards model of TCGA breast cancers (adjusted for stage, mutational burden, node positivity, and ER status), HRD-low breast cancers were associated with a lower death hazard ratio (P = 0.03; hazard ratio and confidence interval not printed in text).",
      "Complete BRCA1/2 loss was linked to reduced immunogenicity: TCGA germline BRCA2 tumours with allele-specific LOH (n = 10) had lower cytolytic index (P = 0.011) than LOH-negative tumours (n = 7), and clonal somatic BRCA1/2 tumours (n = 33) had lower cytolytic index (P = 0.0033) and immune ESTIMATE scores (P = 4.98e-05) than subclonal tumours (n = 14).",
      "In the Penn Medicine germline BRCA1/2 IHC cohort (n = 35), HRD-high tumours had lower total CD8+ T cells (P = 0.037), and LOH-positive tumours had lower total CD8+ T cells (P = 0.015), total CD45+ cells (P = 0.037), and macrophage plus tumour PD-L1 expression (P = 0.012); TNBC LOH-negative tumours (n = 4) had higher total CD8+ T cells (P = 0.0011) and Perforin 1-positive cells (P = 0.014) than Rec+ LOH-positive tumours (n = 8).",
    ],
    whatItMeans:
      "Higher genomic scar scores (HRD) and biallelic BRCA1/2 loss do not automatically translate into an inflamed tumour microenvironment; hormone receptor subtype and HRD/LOH status jointly stratify immune infiltration in BRCA1/2-associated breast cancer.",
    caveats: [
      "Retrospective observational genomic and immunohistochemistry biomarker study without prospective immune checkpoint inhibitor treatment outcomes.",
      "Subgroup sample sizes for stratified germline LOH and clonality analyses are small (for example, n = 2 to n = 14 per stratum in TCGA and Penn Medicine subsets).",
      "The TCGA Cox overall survival analysis reports only P = 0.03 in text (Supplementary Fig. S2E) without a printed hazard ratio, confidence interval, event count, or follow-up time origin.",
    ],
  },
  {
    ...observationalArticle(
      "31022191",
      "PMC6483182",
      "10.1371/journal.pone.0215381",
      "PLoS ONE",
      2019,
    ),
    id: "paper-wen-brca1-brca2-immunophenotype-plosone-2019",
    name: "Association of BRCA1- and BRCA2-deficiency with mutation burden, expression of PD-L1/PD-1, immune infiltrates, and T cell-inflamed signature in breast cancer",
    authors: "Wen WX, Leong CO",
    studyRole: "primary-report",
    participants: 1418,
    cancers: ["tnbc", "breast-hr-positive", "breast-her2-positive"],
    targets: ["brca", "pdl1", "pd1"],
    tldr: "Across Wellcome Sanger Institute (WSI) and TCGA breast cancer cohorts, both BRCA1- and BRCA2-deficient tumours had elevated mutational signature 3 and mutation burden, but only BRCA1-deficient tumours showed higher PD-L1, PD-1, immune infiltrates, and T cell-inflamed signature scores—an association attenuated after adjusting for PAM50 subtype and partly linked to PTEN mutation.",
    summary:
      "Wen and Leong analysed genomic (WSI n = 560; TCGA n = 858) and transcriptomic (WSI n = 266; TCGA n = 927) breast cancer cohorts to compare genomic instability and tumour immune phenotypes across BRCA1-deficient, BRCA2-deficient, and BRCA-proficient breast cancers.\n\nBoth BRCA1- and BRCA2-deficient tumours showed elevated homologous recombination deficiency mutational signature 3 (WSI medians 0.60 and 0.41 vs 0; TCGA medians 0.31 and 0.33 vs 0; all P <= 1.9e-16), higher overall mutation burden (2.0- to 2.6-fold higher medians, all P <= 6.0e-6), and higher predicted neoantigen load in TCGA (2.0- to 2.5-fold higher). However, only BRCA1-deficient—and not BRCA2-deficient—breast cancers exhibited higher PD-L1 (WSI log2 FC 1.2, P = 5.6e-6; TCGA log2 FC 0.68, P = 0.014; BRCA2 P = 0.97 and 0.67), higher PD-1 (WSI log2 FC 2.2, P = 0.013; TCGA log2 FC 1.4, P = 7.2e-3; BRCA2 P = 0.54 and 0.96), and higher univariate T cell-inflamed signature scores (WSI β = 0.91, P = 1.9e-7; TCGA β = 0.72, P = 8.0e-3; BRCA2 P = 0.072 and 0.95). In multivariable models adjusting for age, grade, and PAM50 subtype (S3 Table), the BRCA1 association was attenuated and no longer statistically significant (WSI β = 0.32, P = 0.096; TCGA β = 0.08, P = 0.77). In TCGA, PTEN mutation was enriched in BRCA1-deficient tumours (29% vs 7.9% in BRCA-proficient, P = 2.8e-3; BRCA2-deficient 5.9%, P > 0.99), and higher T cell-inflamed signature scores were significant in BRCA1-deficient tumours with PTEN mutation (P = 9.3e-3) but not without PTEN mutation (P = 0.07).",
    findings: [
      "Both BRCA1- and BRCA2-deficient breast cancers had significantly higher mutational signature 3 proportions and 2.0- to 2.6-fold higher median mutation burdens than BRCA-proficient tumours in both WSI (n = 560) and TCGA (n = 858), plus 2.3- and 2.5-fold higher Rooney et al. predicted neoantigens in TCGA.",
      "Only BRCA1-deficient breast cancers showed significantly higher PD-L1 (WSI log2 FC 1.2, P = 5.6e-6; TCGA log2 FC 0.68, P = 0.014) and PD-1 expression (WSI log2 FC 2.2, P = 0.013; TCGA log2 FC 1.4, P = 7.2e-3); BRCA2-deficient tumours did not differ from BRCA-proficient tumours (PD-L1 P = 0.97 and 0.67; PD-1 P = 0.54 and 0.96).",
      "In univariate linear regression (Table 1), BRCA1-deficiency was associated with higher 18-gene T cell-inflamed signature scores in WSI (β = 0.91, SE 0.17, P = 1.9e-7) and TCGA (β = 0.72, SE 0.27, P = 8.0e-3), whereas BRCA2-deficiency was not (WSI β = 0.40, P = 0.072; TCGA β = 0.02, P = 0.95); adjustment for age, grade, and PAM50 subtype attenuated BRCA1-deficiency to non-significance (S3 Table: WSI P = 0.096; TCGA P = 0.77).",
      "In TCGA, PTEN mutation was enriched in BRCA1-deficient (29%, P = 2.8e-3 vs BRCA-proficient 7.9%) but not BRCA2-deficient (5.9%, P > 0.99) tumours; BRCA1-deficient tumours with PTEN mutation had higher T cell-inflamed scores than BRCA-proficient tumours (P = 9.3e-3), whereas BRCA1-deficient tumours without PTEN mutation did not reach significance (P = 0.07).",
    ],
    whatItMeans:
      "Genomic instability and higher neoantigen load alone do not guarantee an inflamed tumour microenvironment in BRCA-deficient breast cancer: immune infiltration is enriched in BRCA1-deficient (largely basal-like/TNBC and PTEN-mutant) tumours rather than BRCA2-deficient tumours.",
    caveats: [
      "Retrospective observational bioinformatic analysis of public WSI and TCGA breast cancer datasets without immunotherapy treatment or clinical survival outcomes.",
      "The univariate association between BRCA1-deficiency and the T cell-inflamed signature score is confounded by clinicopathological features and intrinsic subtype, attenuating to non-significance after adjustment for age, grade, and PAM50 subtypes (S3 Table).",
      "Baseline cohort characteristics differed substantially between WSI and TCGA (WSI patients were younger with higher proportions of high-grade, ER/PR-negative, triple-negative, and germline BRCA1/2-deficient tumours).",
    ],
  },
];
