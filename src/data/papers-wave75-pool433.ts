import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-16";
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });

/**
 * Two open-access papers read in full from PubMed Central JATS XML for pool 433 (wave 2026-12-w75). Identifiers were
 * resolved through NCBI PubMed (esummary and efetch) and Crossref before use, and every figure sits in
 * src/data/paper-results-fulltext-pool433-w75-2026-12.json with the sentence or table row it came from.
 */
export const papersWave75Pool433: PaperInput[] = [
  p({
    id: "paper-powles-s0800-pre-post-treatment-exomes-clin-cancer-res-2020",
    name: "Analysis of Pre- and Posttreatment Tissues from the SWOG S0800 Trial Reveals an Effect of Neoadjuvant Chemotherapy on the Breast Cancer Genome",
    aka: ["SWOG S0800 whole-exome biomarker study", "S0800 pre- and post-treatment exomes"],
    tldr: "In 29 breast tumours from women in the SWOG S0800 trial, tumours with more of a DNA-repair mutation pattern called signature 3 were more likely to disappear completely with chemotherapy given before surgery. In nine tumours that survived treatment, mutations in two cell-division pathways had become more common. The study is small and mixed hormone-receptor-positive and -negative cancers, so it is not specific to triple-negative disease.",
    summary: "This is a biomarker study of SWOG S0800 (NCT00856492), a randomized phase 2 trial of neoadjuvant nab-paclitaxel and dose-dense doxorubicin-cyclophosphamide, with or without bevacizumab, in stage II to III breast cancer. Of 215 patients accrued, 29 pre-treatment biopsies (22 with residual disease and 7 with pathologic complete response) and 9 matched post-treatment samples with residual cancer had enough tumour cells for whole-exome sequencing. No matched normal tissue was collected, so pathologic complete response cases served as the reference for variant calling.\n\nThe pre-treatment cohort contained both hormone receptor-positive (20 of 29) and hormone receptor-negative (9 of 29) tumours; the paper does not report HER2 status or a triple-negative subgroup.\n\nSignature 3, which is linked to BRCA-mediated homologous recombination deficiency, carried a median weight of 24 percent in tumours with a complete response and 0 percent in tumours with residual disease (Bonferroni-adjusted P = 0.007). No individual gene or pathway differed after correction for multiple testing. In the nine paired residual-disease samples, high-functional-impact mutations in the E2F Targets and G2M Checkpoint pathways were enriched after treatment, and those in the Myogenesis pathway were depleted (unadjusted permutation P-values 0.027, 0.048 and 0.021).",
    journal: "Clinical Cancer Research", year: 2020, doi: "10.1158/1078-0432.CCR-19-2405", pmid: "31919134",
    authors: "Powles RL, Wali VB, Li X, et al.", paperType: "translational", studyRole: "biomarker-substudy", participants: 29,
    findings: [
      "In 29 pre-treatment biopsies from SWOG S0800, the median weight of mutational signature 3 was 24 percent (range 0 to 38) with a pathologic complete response and 0 percent (range 0 to 19) with residual disease; Bonferroni-adjusted P = 0.007.",
      "Total mutation counts did not differ significantly between the groups: median 225 with a complete response against 354 with residual disease (P = 0.079).",
      "In nine paired samples with residual cancer, E2F Targets (median percentile delta 80, permutation P = 0.027) and G2M Checkpoint (80, P = 0.048) pathway mutations were enriched after chemotherapy and Myogenesis mutations were depleted (15, P = 0.021).",
    ],
    whatItMeans: "The finding fits the idea that tumours with a BRCA-like DNA-repair defect respond better to anthracycline and taxane chemotherapy, but seven complete responses cannot settle it. It does not change treatment today, and it cannot be read as a result for triple-negative breast cancer because the cohort mixed receptor subtypes and the paper reports none by subtype.",
    caveats: [
      "Only 29 of 215 accrued patients were sequenced, including 7 with a complete response, and only 9 pairs had enough post-treatment tumour for comparison; the authors state that the small sample limits power.",
      "No matched normal tissue was available, so variants were called against the cohort of complete-response cases, which the authors note keeps specificity but loses sensitivity.",
      "The pathway enrichment P-values come from permutation tests across the pathways listed in Table 2 and the paper states no correction for multiple pathways; only the signature analysis was Bonferroni-corrected.",
    ],
    links: [doi("Clin Cancer Res 2020", "10.1158/1078-0432.CCR-19-2405"), pubmed("31919134"), pmc("PMC7717064")],
    tags: ["europepmc-ingest", "biomarker", "neoadjuvant", "mutational-signature"],
    cancers: ["breast-cancer"],
    registrations: [{ registry: "ClinicalTrials.gov", id: "NCT00856492", url: "https://clinicaltrials.gov/study/NCT00856492", relation: "parent-trial" }],
  }),
  p({
    id: "paper-toss-relapse-predictors-tnbc-without-pcr-front-oncol-2022",
    name: "Predictive factors for relapse in triple-negative breast cancer patients without pathological complete response after neoadjuvant chemotherapy",
    aka: ["Modena TNBC non-pCR relapse cohort", "Toss relapse predictors in residual TNBC"],
    tldr: "In a single-hospital review of 142 women with triple-negative breast cancer treated with chemotherapy before surgery, women with no cancer left at surgery did better than women with residual cancer. Among the 79 women with residual cancer, having more than one tumour focus and a high residual cancer burden score (class III) were each linked to a higher risk of relapse. Germline gene variants and HER2-low status were not.",
    summary: "Retrospective single-centre cohort from the University Hospital of Modena of 142 women with early or locally advanced triple-negative breast cancer (T1 to T4, N0 or N+) who received neoadjuvant chemotherapy between January 2008 and May 2020. Most had anthracycline and taxane-based chemotherapy; a minority had platinum-based regimens. Median follow-up was 55 months (range 7 to 155). Pathological complete response occurred in 62 patients (43.9 percent).\n\nFive-year event-free survival was 90 percent with a complete response and 70 percent without (p=0.008), and five-year overall survival was 95 and 69 percent (p=0.003). Among patients without a complete response, 23 of 79 relapsed. In a multivariable Cox model of event-free survival in these patients, multifocal disease (HR 3.77, 95% CI 1.45 to 9.61) and residual cancer burden III against II (HR 3.04, 95% CI 1.09 to 9.9) remained independent predictors; germline genetic mutation and HER2-low status were not associated with relapse in univariate analysis.",
    journal: "Frontiers in Oncology", year: 2022, doi: "10.3389/fonc.2022.1016295", pmid: "36531080",
    authors: "Toss A, Venturelli M, Civallero M, et al.", paperType: "observational", studyRole: "primary-report", participants: 142,
    analysisTiming: { medianFollowUpMonths: 55 },
    findings: [
      "Pathological complete response was reached by 62 patients (43.9 percent); 5-year event-free survival was 90 percent with it and 70 percent without (p=0.008); 5-year overall survival was 95 and 69 percent (p=0.003).",
      "Among 79 patients without a complete response, 23 (29.1 percent) relapsed, 12 locoregionally and 11 with distant disease.",
      "In multivariable analysis of event-free survival in patients without a complete response, multifocal disease had a hazard ratio of 3.77 (95% CI 1.45 to 9.61; p=0.005) and residual cancer burden III against II 3.04 (95% CI 1.09 to 9.9; p=0.04).",
    ],
    whatItMeans: "For women whose triple-negative cancer is not fully cleared before surgery, multifocal disease and a high residual cancer burden score may mark a group at higher risk of relapse and a candidate for more intensive follow-up or treatment. Because this is a small retrospective series at one hospital with few relapses, it generates a hypothesis and does not show that any treatment change improves outcomes.",
    caveats: [
      "Retrospective single-centre review with 23 relapses among the 79 women analysed, so the models support few predictors and the intervals are wide.",
      "The paper prints 9.7 percent for 7 of 62 relapses among women with a complete response, which does not match those counts, and several rows of its univariate table are inconsistent with each other; the figures used here are the ones the text and the multivariable rows agree on.",
      "Treatment was heterogeneous and few women received immunotherapy, capecitabine or olaparib after surgery, so the cohort predates current post-neoadjuvant care.",
    ],
    links: [doi("Front Oncol 2022", "10.3389/fonc.2022.1016295"), pubmed("36531080"), pmc("PMC9753128")],
    tags: ["europepmc-ingest", "residual-disease", "prognostic"],
    cancers: ["tnbc"],
  }),
];
