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

export const papersWave90Pool729: PaperInput[] = [
  {
    ...fulltextArticle(
      "34597583",
      "PMC8526411",
      "10.1016/j.cell.2021.09.014",
      "Cell",
      2021,
      "observational",
    ),
    id: "paper-luca-ecotyper-carcinoma-ecosystems-cell-2021",
    name: "Atlas of clinically distinct cell states and ecosystems across human solid tumors",
    authors: "Luca BA, Steen CB, Matusiak M, et al.",
    studyRole: "primary-report",
    participants: 15008,
    cancers: [
      "nsclc",
      "lung-squamous-cell-carcinoma",
      "colorectal",
      "ovarian",
      "gastric",
      "urothelial",
      "melanoma",
    ],
    tldr: "Luca and colleagues introduced EcoTyper to digitally purify 12 cell lineages across 16 human carcinomas (5,946 TCGA discovery tumours and 9,062 PRECOG validation tumours), identifying 69 transcriptionally defined cell states (39 of 69 associated with overall survival; 34 of 69 [49%] in multivariable models; TCGA-PRECOG survival concordance Pearson r = 0.73, P = 1.2e-12) and 10 carcinoma ecotypes (8 of 10 prognostic in univariable models; 5 of 10 in multivariable models), with proinflammatory CE9 versus CE10 relative levels predicting progression to invasive lung squamous cell carcinoma in 33 premalignant lesions (AUC = 0.82).",
    summary:
      "Luca and colleagues developed EcoTyper, a machine-learning framework integrating digital purification (CIBERSORTx) and non-negative matrix factorization to identify transcriptionally defined cell states and co-occurring multicellular communities from bulk, single-cell, and spatially resolved tumour expression data. Applied to 12 major cell lineages across a TCGA discovery cohort of 16 human carcinomas (5,946 tumours and 529 adjacent normal samples), EcoTyper defined 69 validated cell states and 10 conserved carcinoma ecotypes (CE1 to CE10), evaluated for overall survival across 15,008 tumours (5,946 TCGA discovery plus 9,062 PRECOG microarray validation).\n\nIn the TCGA discovery cohort, 39 of 69 cell states were significantly associated with overall survival in univariable Cox models and 34 (49%) remained significant in multivariable models adjusted for stage, age, and sex. State-level overall survival weighted z-scores were concordant between TCGA and the independent PRECOG cohort of 9,062 epithelial tumours (Pearson r = 0.73, P = 1.2e-12). Among the 10 carcinoma ecotypes, 8 were significantly prognostic in univariable models and 5 remained significant after multivariable adjustment for stage, age, and sex, with CE1 to CE3 linked to worse survival and proinflammatory CE9 and CE10 linked to longer overall survival. Across 571 patients with advanced metastatic urothelial carcinoma (anti-PD-L1) or metastatic melanoma (anti-PD-1 or anti-CTLA-4), pretreatment CE9 abundance ranked highest among 112 candidate biomarkers for predicting overall survival and immune checkpoint blockade response. In 33 subjects with precancerous lung squamous cell carcinoma lesions (Teixeira et al., 2019), higher relative CE10 levels were associated with spontaneous regression whereas higher relative CE9 levels predicted progression to invasive cancer (AUC = 0.82).",
    findings: [
      "Across 16 human carcinomas in the TCGA discovery cohort (5,946 tumours), 39 of 69 EcoTyper cell states were significantly associated with overall survival in univariable analyses and 34 of 69 (49%) remained significant in multivariable analyses incorporating stage, age, and sex.",
      "Cell-state overall survival associations were concordant between TCGA (5,946 tumours) and the independent PRECOG microarray validation cohort (9,062 epithelial tumours), with Pearson r = 0.73 (P = 1.2e-12).",
      "Of 10 carcinoma ecotypes identified across 5,946 discovery tumours, 8 were significantly prognostic for overall survival in univariable models and 5 remained significant after multivariable adjustment for stage, age, and sex.",
      "In 33 subjects with precancerous lesions of lung squamous cell carcinoma, relative CE9 versus CE10 levels distinguished progression to invasive cancer from spontaneous regression with an AUC of 0.82.",
    ],
    whatItMeans:
      "Bulk tumour transcriptomes can be deconvolved into reproducible cell states and multicellular communities that stratify overall survival across solid tumours and distinguish progressing from regressing premalignant lung squamous lesions, though individual hazard ratios and immunotherapy response effect sizes require prospective clinical validation.",
    caveats: [
      "Retrospective deconvolution study of public bulk RNA-seq and microarray cohorts (TCGA, PRECOG, IMvigor210, melanoma ICI cohorts, and GSE94611) without prospective clinical validation.",
      "Exact per-state and per-ecotype hazard ratios, confidence intervals, and immunotherapy response statistics for the 571-patient immune checkpoint blockade analysis are presented in figures and supplementary Excel tables (Tables S5 and S6) rather than main-text prose.",
      "The authors note that EcoTyper requires cell type-specific reference profiles, cannot resolve cell states below the limit of detection or with near-perfect covariance, and excludes several non-epithelial or outgroup TCGA tumour types from discovery.",
    ],
  },
];
