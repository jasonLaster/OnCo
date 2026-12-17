import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-17";
const p = (x: Omit<PaperInput, "kind" | "asOf">): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });

const longTerm = "paper-park-brca-tnbc-long-term-outcomes-npj-precis-oncol-2024";
const pembrolizumabBrca = "paper-fedele-brca-pembrolizumab-neoadjuvant-tnbc-j-clin-med-2025";

/**
 * Two open-access papers read in full from PubMed Central JATS XML for pool 439 (wave 2026-12-w77). Identifiers were
 * resolved through NCBI PubMed (efetch and esummary) and Crossref before use. The summaries reproduce the indexed
 * PubMed abstracts verbatim; every figure sits in src/data/paper-results-fulltext-pool439-w77-2026-12.json with the
 * sentence or table row it came from.
 */
export const papersWave77Pool439: PaperInput[] = [
  p({
    id: longTerm,
    name: "Long-term oncologic outcomes of unselected triple-negative breast cancer patients according to BRCA1/2 mutations",
    aka: ["Park BRCA1/2 long-term TNBC cohort", "Unselected Korean TNBC BRCA1/2 cohort"],
    tldr: "In 953 Korean women with triple-negative breast cancer who had surgery between 2008 and 2016, the 122 who carried a BRCA1 or BRCA2 variant developed cancer in the other breast far more often: 25.5% against 5.2% at 150 months. Survival did not differ significantly between carriers and non-carriers.",
    summary: "Triple-negative breast cancer (TNBC) patients are more likely to have BRCA1/2 mutations, with a prevalence rate of about 10-20%. Although several studies have analyzed the oncologic outcomes between BRCA1/2 carriers and non-carriers, the impact on breast cancer patients is still unclear. A retrospective review was performed to determine the long-term outcomes of TNBC patients, focusing on the impact of BRCA1/2 mutations. A total of 953 TNBC patients who underwent primary breast cancer surgery from June 2008 to January 2016 were included. We examined long-term outcomes, including contralateral breast cancer (CBC) incidence, recurrence patterns, and survival rates over a median follow-up of 80.9 months (range 3-152 months). 122 patients (12.8%) had BRCA1/2 mutations. BRCA1/2 mutation carriers were significantly younger at diagnosis and more likely to have a family history of breast/ovarian cancer. CBC incidence at 60, 120, and 150 months was significantly higher in BRCA1/2 mutation carriers compared to non-carriers (P = 0.0250, 0.0063, and 0.0184, respectively). However, there were no significant differences in disease-free survival, overall survival, breast cancer-specific survival, or distant-metastasis-free survival between the two groups. BRCA1/2 mutation status was a significant risk factor for CBC (HR = 6.242, P < 0.0001). Interestingly, among 29 patients with CBC recurrence, 24 patients (82.8%) had recurring TNBC subtype and among the CBC recurrence patients, 19 patients (65.5%) resumed chemotherapy. In the TNBC subtype, appropriate genetic testing and counseling are pivotal for surgical decisions like risk-reducing mastectomy (RRM). Furthermore, long-term surveillance is warranted, especially in BRCA1/2 carriers who did not receive RRM.",
    journal: "npj Precision Oncology", year: 2024, doi: "10.1038/s41698-024-00559-0", pmid: "38689097",
    authors: "Park WK, Chung SY, Jung YJ, Ha C, Kim JW, Nam SJ, Kim SW, Yu J, Chae BJ, Lee JE, Kim SW, Ryu JM.",
    paperType: "observational", studyRole: "primary-report", participants: 953,
    analysisTiming: { medianFollowUpMonths: 80.9, spread: { type: "range", lower: 3, upper: 152 }, population: "All 953 women in the cohort" },
    cohorts: [{
      name: "Unselected Korean triple-negative breast cancer cohort with BRCA1/2 testing", role: "study-cohort", n: 953,
      period: "Surgery June 2008 to January 2016", setting: "Primary breast cancer surgery at one institution",
      subgroups: [{ label: "BRCA1/2 mutation carriers", n: 122 }, { label: "BRCA1/2 non-carriers", n: 831 }],
    }],
    findings: [
      "Of 953 women, 122 (12.8%) carried a BRCA1/2 variant: 91 BRCA1, 32 BRCA2 and one with both. Carriers were younger (mean age 45.5 against 50.1), more often had a family history of breast or ovarian cancer (40.2% against 9.4%) and more often had high nuclear grade (86.0% against 73.4%).",
      "Estimated contralateral breast cancer incidence in carriers against non-carriers was 6.7% against 1.1% at 60 months, 18.7% against 2.7% at 120 months and 25.5% against 5.2% at 150 months (log-rank P = 0.0250, 0.0063 and 0.0184). The hazard ratio for contralateral breast cancer was 6.580 (95% CI 3.169 to 13.664) unadjusted and 6.242 (95% CI 2.985 to 13.055) adjusted for age and stage.",
      "Disease-free, overall, breast cancer-specific and distant metastasis-free survival did not differ significantly between carriers and non-carriers at 60, 120 or 150 months. Among 29 women with a contralateral recurrence, 24 (82.8%) had triple-negative disease again and 19 (65.5%) resumed chemotherapy.",
    ],
    whatItMeans: "For a woman with triple-negative breast cancer who carries a BRCA1 or BRCA2 variant, the risk of a new cancer in the other breast stays high for more than ten years, which is why the authors argue for testing before surgery and for discussing risk-reducing surgery of the other breast. The study describes risk in one hospital's patients. It did not compare operations, so it cannot show that removing the other breast improves survival.",
    caveats: [
      "Retrospective, non-randomised single-institution cohort, so unmeasured differences between carriers and non-carriers may explain part of the gap. Only women with stored tissue were tested, which the authors say could introduce selection bias, and treatment guidelines changed over the study years.",
      "Sanger and next-generation sequencing may miss large deletions, duplications and copy-number variants, so some carriers may be classed as non-carriers.",
      "Table 3 and Table 4 percentages use the patients listed in each table as denominators (22 carriers and 156 non-carriers with an early recurrence; 9 and 17 with a late recurrence), not the 122 and 831 in the cohort, and the paper does not say how those lists were formed.",
      "The paper does not state how many patients entered the Cox models in the supplement. Survival estimates carry no confidence intervals, and the abstract and Results report contralateral breast cancer incidence while Table 2 prints contralateral breast cancer-free survival.",
    ],
    links: [doi("npj Precis Oncol 2024", "10.1038/s41698-024-00559-0"), pubmed("38689097"), pmc("PMC11061194")],
    tags: ["europepmc-ingest", "brca", "prognostic", "contralateral-breast-cancer", "risk-reducing-mastectomy"],
    cancers: ["tnbc"], related: [pembrolizumabBrca, "brca-germline"],
  }),
  p({
    id: pembrolizumabBrca,
    name: "BRCA1 and 2 Mutations and Efficacy of Pembrolizumab-Based Neoadjuvant Chemotherapy in Triple-Negative Breast Cancer: A Real-World Multicenter Analysis",
    aka: ["Fedele BRCA and pembrolizumab neoadjuvant TNBC study", "Italian real-world KEYNOTE-522 regimen BRCA cohort"],
    tldr: "In 184 Italian women with stage II to III triple-negative breast cancer given the KEYNOTE-522 regimen, complete response at surgery was 78.4% in 37 women with a BRCA1 or BRCA2 variant and 61.1% in wild-type women. The difference did not reach statistical significance and the paper reports no survival results.",
    summary: "Background: Pembrolizumab has reshaped the neoadjuvant treatment landscape for triple-negative breast cancer (TNBC). However, the influence of BRCA1/2 mutational status on the efficacy of chemo-immunotherapy remains unclear, particularly in real-world settings. Since BRCA-mutated tumors exhibit homologous recombination deficiency (HRD) and high genomic instability, they may be more immunogenic and responsive to immune checkpoint inhibitors. This multicenter study investigated the association between BRCA1/2 mutations and pathologic complete response (pCR) in TNBC patients treated with pembrolizumab-based neoadjuvant chemotherapy (NACT). Methods: We retrospectively analyzed 184 patients with stage II-III TNBC treated between 2021 and 2024 across eleven Italian oncology centers. All received pembrolizumab combined with platinum- and taxane-based NACT followed by anthracyclines, according to the KEYNOTE-522 regimen. Germline BRCA1/2 status was determined by next-generation sequencing. The primary endpoint was pCR, defined as ypT0/is ypN0. Fisher's exact test and logistic regression models were used to assess associations between clinical-pathological variables and pCR. Results: Among 184 patients, 25 (13.6%) harbored BRCA1 mutations, 12 (6.5%) BRCA2 mutations, and 147 (79.9%) were wild-type. pCR was achieved in 80.0% of BRCA1-mutated, 75.0% of BRCA2-mutated, and 61.1% of wild-type tumors. When pooled, BRCA1/2-mutated cases showed a higher likelihood of achieving pCR (78.4% vs. 61.1%; odds ratio [OR] = 2.17; 95% CI 1.01-4.97; p = 0.056). High tumor-infiltrating lymphocytes (≥30%) were also associated with increased pCR rates. The frequency of BRCA mutations (20.1%) was consistent with that reported in major TNBC series. No comparative analysis of toxicity or survival outcomes was performed due to the retrospective design and limited follow-up. Conclusions: In this multicenter real-world cohort, TNBC patients carrying BRCA1/2 mutations exhibited a trend toward higher pCR rates with pembrolizumab-based NACT compared with wild-type tumors. These findings suggest enhanced chemosensitivity and immune responsiveness in BRCA-deficient disease, warranting further validation in larger prospective studies with survival endpoints.",
    journal: "Journal of Clinical Medicine", year: 2025, doi: "10.3390/jcm14248854", pmid: "41464754",
    authors: "Fedele P, Rizzo A, Landriscina M, Stucci SL, Morritti M, Giuliani F, Moraca L, Cairo G, Ardito R, Giampaglia M, Bilancia D, Melaccio A, Terenzio A, Gnoni A, Licchetta A, Fumai F, Lanotte L, Gadaleta-Caldarola G.",
    paperType: "real-world", studyRole: "primary-report", participants: 184,
    cohorts: [{
      name: "Italian multicentre KEYNOTE-522 regimen cohort with germline BRCA1/2 testing", role: "study-cohort", n: 184,
      period: "January 2021 to April 2024", setting: "Neoadjuvant pembrolizumab with chemotherapy at eleven centres",
      subgroups: [{ label: "BRCA1-mutated", n: 25 }, { label: "BRCA2-mutated", n: 12 }, { label: "BRCA wild-type (Tables 1 and 2)", n: 147 }],
    }],
    findings: [
      "Of 184 women, 37 (20.1%) carried a germline BRCA1 (25) or BRCA2 (12) pathogenic variant and 147 (79.9%) were wild-type. Overall pathologic complete response was 63.6% (117 of 184).",
      "Pathologic complete response occurred in 20 of 25 BRCA1-mutated (80.0%), 9 of 12 BRCA2-mutated (75.0%) and 88 of 144 wild-type patients (61.1%). Combined BRCA1/2-mutated patients had 78.4% (29 of 37) against 61.1%, Fisher exact P = 0.056.",
      "In logistic regression the odds ratio for complete response with a BRCA mutation was 2.26 (95% CI 1.00 to 5.12; P = 0.049) unadjusted and 2.17 (95% CI 1.01 to 4.97; P = 0.048) in the multivariate model. High tumour-infiltrating lymphocytes (30% or more) had an unadjusted odds ratio of 1.98 (95% CI 1.05 to 3.75) and 1.75 (95% CI 0.91 to 3.41) after adjustment.",
    ],
    whatItMeans: "In this real-world group, women with a BRCA1 or BRCA2 variant were more likely to have no cancer left at surgery after pembrolizumab with chemotherapy, but the study was small, had no comparison group treated differently, and the gap hovered around the usual threshold for chance. It cannot show that BRCA status should change treatment, and complete response at surgery is not the same as living longer.",
    caveats: [
      "Retrospective cohort with 37 carriers and no group treated without pembrolizumab, so it cannot separate the effect of BRCA status on chemotherapy sensitivity from its effect on immune response. The paper reports no toxicity or survival comparison.",
      "The wild-type group is 147 patients in Tables 1 and 2 and the abstract but 144 in Table 3 and the Results (25 + 12 + 144 is 181, not 184). The 88 responders are 61.1% of 144 but 59.9% of 147.",
      "The abstract gives p = 0.056 beside the odds ratio of 2.17, but 0.056 is the Fisher test of the proportions and Table 4 gives p = 0.048 for that odds ratio. The Results call the model a Cox model; the Methods and Table 4 use logistic regression. A crude odds ratio from Table 3 counts is 2.31, not the printed 2.26.",
      "The Methods say variables with p below 0.10 entered the multivariate model, but clinical stage (univariate p = 0.12) appears in it, and the footnote to Table 4 says variables with p of 0.10 or more were excluded.",
    ],
    links: [doi("J Clin Med 2025", "10.3390/jcm14248854"), pubmed("41464754"), pmc("PMC12733564")],
    tags: ["europepmc-ingest", "brca", "real-world", "neoadjuvant", "pembrolizumab", "pathologic-complete-response"],
    cancers: ["tnbc"], related: [longTerm, "brca-germline"],
  }),
];
