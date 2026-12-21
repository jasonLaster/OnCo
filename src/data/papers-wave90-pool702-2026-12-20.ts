import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool702: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-mason-cochrane-platinum-early-tnbc-2023",
    name: "Platinum-based chemotherapy for early triple-negative breast cancer",
    authors: "Mason SR, Willson ML, Egger SJ, Beith J, Dear RF, Goodwin A",
    journal: "Cochrane Database of Systematic Reviews",
    year: 2023,
    asOf,
    paperType: "meta-analysis",
    studyRole: "primary-report",
    pmid: "37681577",
    doi: "10.1002/14651858.CD014805.pub2",
    participants: 4468,
    cancers: ["tnbc"],
    drugs: ["carboplatin"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC10486188",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10486188/",
      accessed: asOf,
    },
    links: [
      { label: "Cochrane Database of Systematic Reviews", url: "https://doi.org/10.1002/14651858.CD014805.pub2" },
      paperLink("37681577"),
      { label: "Full text", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10486188/" },
    ],
    tldr: "In a Cochrane systematic review and meta-analysis of 20 randomized controlled trials (21 treatment comparisons; 4468 participants in included efficacy populations and up to 4849 in safety analyses), platinum-based chemotherapy (predominantly carboplatin) improved disease-free survival (neoadjuvant HR 0.63; adjuvant HR 0.69), overall survival (neoadjuvant HR 0.69; adjuvant HR 0.70), and neoadjuvant pathological complete response (RR 1.44), with higher rates of chemotherapy delays, dose reductions, early cessation, and grade III/IV haematological toxicity but no increase in febrile neutropenia, neuropathy, or treatment-related death.",
    summary: "Mason and colleagues conducted a Cochrane systematic review and meta-analysis of randomized controlled trials evaluating neoadjuvant or adjuvant platinum-based chemotherapy versus non-platinum chemotherapy in people with early triple-negative breast cancer (TNBC), with electronic searches through 4 April 2022. Twenty published trials (21 treatment comparisons, 4468 participants; 15 neoadjuvant trials, 1 combined neoadjuvant and adjuvant trial, and 4 adjuvant trials) were included, along with 25 ongoing studies. Seventeen trials used carboplatin, two used cisplatin, and one used lobaplatin.\n\nAll trials contributing to the primary neoadjuvant and adjuvant disease-free survival (DFS) and overall survival (OS) meta-analyses used carboplatin. In the neoadjuvant setting, platinum-based chemotherapy improved DFS (HR 0.63, 95% CI 0.53 to 0.75; P < 0.001, I2 = 30%; 7 studies, 8 comparisons, 1966 participants, 500 estimated events; high-certainty evidence), OS (HR 0.69, 95% CI 0.55 to 0.86; P = 0.001, I2 = 29%; 7 studies, 8 comparisons, 1973 participants, 307 estimated deaths; high-certainty evidence), and pathological complete response (pCR: RR 1.44, 95% CI 1.31 to 1.59; P = 0.009, I2 = 52%; 15 studies, 16 comparisons, 3083 participants; high-certainty evidence). In the adjuvant setting, platinum-based chemotherapy also improved DFS (HR 0.69, 95% CI 0.54 to 0.88; P = 0.003, I2 = 38%; 4 studies, 1256 participants, 262 estimated events; high-certainty evidence) and OS (HR 0.70, 95% CI 0.50 to 0.96; P = 0.03, I2 = 53%; 4 studies, 1256 participants, 153 estimated deaths; high-certainty evidence).\n\nPrespecified subgroup analyses showed no evidence of differences in DFS by BRCA mutation status (P = 0.76), homologous recombination deficiency status (P = 0.28), lymph node status (P = 0.85), or anthracycline-containing versus anthracycline-free platinum regimens (P = 0.27; OS subgroup P = 0.14). Across all studies, platinum chemotherapy increased chemotherapy delays (RR 2.23), dose reductions (RR 1.77 fixed-effect; RR 2.18 random-effects), early treatment cessation (RR 1.20), and grade III/IV neutropenia (RR 1.53 fixed-effect; RR 1.68 random-effects), anaemia (RR 8.20), thrombocytopenia (RR 7.59), and nausea (RR 1.89), while febrile neutropenia (RR 1.16), neuropathy (RR 1.22), and treatment-related death (RR 0.58) did not differ significantly. Grade III/IV renal impairment was rare (0.4%, 2 events in 463 participants), and none of the four studies that collected quality-of-life data reported them.",
    findings: [
      "Neoadjuvant platinum-based chemotherapy improved DFS (HR 0.63, 95% CI 0.53 to 0.75; P < 0.001; 7 studies, 8 comparisons, 1966 participants; high-certainty evidence), OS (HR 0.69, 95% CI 0.55 to 0.86; P = 0.001; 7 studies, 8 comparisons, 1973 participants; high-certainty evidence), and pCR (RR 1.44, 95% CI 1.31 to 1.59; P = 0.009; 15 studies, 16 comparisons, 3083 participants; high-certainty evidence).",
      "Adjuvant platinum-based chemotherapy improved DFS (HR 0.69, 95% CI 0.54 to 0.88; P = 0.003; 4 studies, 1256 participants; high-certainty evidence) and OS (HR 0.70, 95% CI 0.50 to 0.96; P = 0.03; 4 studies, 1256 participants; high-certainty evidence).",
      "Subgroup analyses showed no statistically significant interaction for DFS by BRCA mutation status (BRCA wild-type HR 0.65 vs BRCA mutation HR 0.72; P = 0.76), HRD status (P = 0.28), lymph node status (P = 0.85), or anthracycline-free versus anthracycline-containing platinum arms (HR 0.59 vs HR 0.69; P = 0.27).",
      "Platinum chemotherapy increased treatment delays (RR 2.23, 95% CI 1.70 to 2.94), dose reductions (RR 1.77, 95% CI 1.56 to 2.02; random-effects RR 2.18, 95% CI 1.08 to 4.41), early cessation (RR 1.20, 95% CI 1.04 to 1.38), and grade III/IV neutropenia (RR 1.53), anaemia (RR 8.20), thrombocytopenia (RR 7.59), and nausea (RR 1.89), without increasing febrile neutropenia (RR 1.16), neuropathy (RR 1.22), or treatment-related death (RR 0.58).",
    ],
    whatItMeans: "Pooled evidence from randomized trials establishes that adding carboplatin to neoadjuvant or adjuvant chemotherapy improves both disease-free survival and overall survival in early triple-negative breast cancer across tested subgroups, including both anthracycline-containing and anthracycline-free backbones, at the cost of higher haematological toxicity and dose modifications.",
    caveats: [
      "Included trials recruited 6 to 16 years before the review and generally predate modern early-TNBC regimens incorporating immunotherapy (such as pembrolizumab), post-neoadjuvant capecitabine for residual disease, and adjuvant PARP inhibitors.",
      "Several trials enrolled mixed breast cancer subtypes and reported toxicity and treatment completion for the whole study cohort rather than the TNBC subgroup alone, and no eligible trial published quality-of-life outcomes.",
      "Subgroup analyses for BRCA mutation status (222 carriers in DFS), HRD status (120 HRD-positive participants from one trial), and lymph node status were small and may be underpowered.",
      "Minor internal reporting discrepancies exist in the published Cochrane text: treatment-related death denominator is printed as 3176 in the Abstract and Comparison 3 versus 3094 in Results text, and three pCR risk ratios in Results prose (carboplatin, lymph node-negative, and confounding-treatment sensitivity) are misprinted with 'HR' instead of 'RR' (verified as Risk Ratio in Comparisons 6, 7, and 12).",
    ],
  },
];
