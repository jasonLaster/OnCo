import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
const paperLink = (pmid: string) => ({ label: `PubMed ${pmid}`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` });

export const papersWave90Pool725: PaperInput[] = [
  {
    kind: "paper",
    id: "paper-rieger-ergo-ketogenic-glioblastoma-2014",
    name: "ERGO: A pilot study of ketogenic diet in recurrent glioblastoma",
    authors: "Rieger J, Bähr O, Maurer GD, Hattingen E, Franz K, Brucker D, Walenta S, Kämmerer U, Coy JF, Weller M, Steinbach JP",
    journal: "International Journal of Oncology",
    year: 2014,
    asOf,
    paperType: "nonrandomized-trial",
    studyRole: "primary-report",
    pmid: "24728273",
    doi: "10.3892/ijo.2014.2382",
    participants: 20,
    cancers: ["glioblastoma"],
    drugs: ["bevacizumab-glioma"],
    technologies: ["ketogenic-diet-glioblastoma", "metabolic-therapy"],
    terms: ["pfs", "warburg-effect"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC4063533",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4063533/",
      accessed: asOf,
    },
    links: [
      { label: "International Journal of Oncology", url: "https://doi.org/10.3892/ijo.2014.2382" },
      paperLink("24728273"),
      { label: "Full text (PMC4063533)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4063533/" },
      { label: "ClinicalTrials.gov (NCT00575146)", url: "https://clinicaltrials.gov/study/NCT00575146" },
    ],
    tldr: "In the single-arm ERGO pilot trial (NCT00575146) of 20 adults with recurrent glioblastoma, an unrestricted ketogenic diet (up to 60 g/day carbohydrates) was feasible and caused no diet-related serious adverse events, with 3 of 20 (15%) discontinuing for poor tolerability and 12 of 13 evaluable patients (92%) reaching urine ketosis, but single-agent clinical activity was minimal (median PFS 5 weeks, 6-month PFS 0%, median OS 32 weeks).",
    summary:
      "ERGO (NCT00575146) was an open-label, prospective, single-arm pilot study at Frankfurt and Tübingen University Hospitals evaluating an unrestricted low-carbohydrate ketogenic diet (capped at 60 g/day carbohydrates, supplemented with fermented yoghurt drinks and plant oils) in 20 adults with recurrent glioblastoma after prior radiotherapy (100%) and temozolomide. The primary endpoint was feasibility, defined as the proportion of patients discontinuing the diet due to intolerability.\n\nThree of 20 patients (15%) stopped the diet after 2 to 3 weeks without progression because carbohydrate restriction negatively affected quality of life, while 17 remained on the diet until tumour progression. No serious adverse events possibly attributable to the diet (such as hypoglycaemia) occurred; grade 3 leukocytopenia was present in 2 patients at baseline and 1 at follow-up, with no other grade 3 toxicity observed. Among 13 patients with regular urine ketone testing, 12 (92%) achieved ketosis at least once. Mean paired weight decreased by 1.86 kg (about 2.2%, p < 0.05 in 14 paired patients), whereas paired blood glucose and HbA1c did not change significantly.\n\nSingle-agent antitumour activity was minimal: median PFS on the ketogenic diet alone was 5 weeks (range 3 to 13 weeks), 6-month PFS was 0%, and median OS from diet start was 32 weeks (range 6 to 86+ weeks). Three patients had stable disease at 6 weeks (lasting 11, 12, and 13 weeks) and 1 had a minor response. In an exploratory subgroup of 13 patients with urine ketone monitoring, median PFS was 6 weeks with stable ketosis (n = 8) versus 3 weeks without stable ketosis (n = 5; log-rank p = 0.069). Seven patients who progressed continued the diet with salvage bevacizumab (alone in 4, with irinotecan in 3), with 6 of 7 objective responses (1 complete, 5 partial; 86% in abstract, 85% in Results), median PFS 20.1 weeks (range 12 to 124 weeks), and 6-month PFS 43%, compared with 17 of 26 responses (65%, Fisher's exact p = 0.4) and median PFS 16.1 weeks (log-rank p = 0.38) in a non-randomised institutional cohort of 28 patients treated with bevacizumab without the diet.",
    findings: [
      "Primary feasibility endpoint: 3 of 20 patients (15%) discontinued the ketogenic diet for poor tolerability after 2 to 3 weeks; 17 stayed on the diet until progression.",
      "Safety and ketosis: no serious adverse events possibly attributable to the diet occurred, and no new grade 3 toxicities developed beyond pre-existing leukocytopenia (2 at baseline, 1 at follow-up); 12 of 13 evaluable patients (92%) achieved urine ketosis at least once.",
      "Single-agent efficacy: median PFS on the ketogenic diet alone was 5 weeks (range 3 to 13 weeks), 6-month PFS was 0%, and median OS from diet start was 32 weeks (range 6 to 86+ weeks).",
      "Exploratory salvage bevacizumab plus continued diet (n = 7) produced 6 objective responses (1 complete, 5 partial) and median PFS 20.1 weeks (6-month PFS 43%), which did not differ statistically from a non-randomised institutional bevacizumab cohort without the diet (17 of 26 responses, p = 0.4; median PFS 16.1 weeks in 28 patients, log-rank p = 0.38).",
    ],
    whatItMeans:
      "An unrestricted ketogenic diet was feasible and safe for most patients with recurrent glioblastoma in this small pilot study, but it did not demonstrate meaningful single-agent antitumour activity. The exploratory bevacizumab combination signal came from only 7 self-selected patients compared against a non-randomised institutional cohort and requires randomised testing.",
    caveats: [
      "Single-arm pilot study of 20 patients with no concurrent control arm for the ketogenic diet alone; the salvage bevacizumab comparison (n = 7 versus n = 28 institutional patients) was non-randomised, exploratory, and included mixed regimens (bevacizumab alone in 4, plus irinotecan in 3).",
      "Published erratum (Int J Oncol 2014 Dec;45(6):2605): on page 1848 of the original article, the sentence 'Thirteen of these received no salvage treatment' was corrected to 'Nine of these stopped the diet' (accounting for the 17 patients who progressed on the diet: 9 stopped and 8 continued with salvage therapy).",
      "Minor internal reporting discrepancies remain in the published text: the abstract reports 6 of 7 (86%) objective responses on salvage bevacizumab plus diet whereas Results prints 85% (6 of 7 is 85.7%), and the abstract reports 1 minor response and 2 stable disease at 6 weeks whereas Results reports 3 stable disease and 1 minor response.",
      "No calorie restriction was applied and steroid use was common (11 patients during the diet), which may have blunted blood glucose reduction; preclinical mouse xenograft experiments in the same article are excluded from clinical efficacy claims.",
    ],
  },
  {
    kind: "paper",
    id: "paper-narang-neoepitope-landscape-breast-2019",
    name: "The neoepitope landscape of breast cancer: implications for immunotherapy",
    authors: "Narang P, Chen M, Sharma AA, Anderson KS, Wilson MA",
    journal: "BMC Cancer",
    year: 2019,
    asOf,
    paperType: "observational",
    studyRole: "primary-report",
    pmid: "30832597",
    doi: "10.1186/s12885-019-5402-1",
    participants: 870,
    cancers: ["breast-cancer", "tnbc"],
    terms: ["tmb"],
    reading: {
      version: "published",
      source: "PubMed Central",
      pmcid: "PMC6399957",
      url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6399957/",
      accessed: asOf,
    },
    links: [
      { label: "BMC Cancer", url: "https://doi.org/10.1186/s12885-019-5402-1" },
      paperLink("30832597"),
      { label: "Full text (PMC6399957)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6399957/" },
    ],
    tldr: "Across 870 TCGA invasive breast cancer samples analysed with EpitopeHunter, nonsynonymous mutational burden and predicted HLA class I neoepitope load were highest in TNBC and strongly correlated (R squared 0.86, p < 0.001); 93.5% (762 of 815) of patients with RNA-seq data had at least one expressed predicted neoepitope (FPKM >= 2), while survival analyses showed no DFS association across subtypes and improved OS with low versus high TMB only in HER2-positive disease (0 of 33 versus 5 of 37 deaths, log-rank p = 0.008).",
    summary:
      "Narang and colleagues developed EpitopeHunter, a bioinformatics pipeline for predicting patient-specific HLA class I-binding neoepitopes (binding affinity <= 500 nM) from somatic nonsynonymous mutations and filtering them by RNA-seq transcript abundance, and applied it to 870 primary invasive breast cancer samples from The Cancer Genome Atlas (TCGA; 72.4% ER/PR-positive HER2-negative, 16.2% HER2-positive, 11.4% TNBC; predominantly stage I to II).\n\nMedian nonsynonymous tumour mutational burden was highest in TNBC (63 mutations, range 2 to 765), intermediate in HER2-positive breast cancer (39, range 1 to 1206), and lowest in ER/PR-positive HER2-negative tumours (32, range 1 to 2860). Predicted neoepitope load correlated strongly with mutational burden overall (R squared = 0.86, p < 0.001) and within each subtype. Although roughly half of predicted neoepitopes had RNA expression below 2 FPKM and about 65% were below 5 FPKM, 93.5% (762 of 815) of patients with RNA-seq data had at least one expressed predicted neoepitope at FPKM >= 2 (TNBC 90 of 94 [96%], HER2-positive 131 of 138 [95%], ER/PR-positive HER2-negative 541 of 583 [93%]), and 87% (709 of 815) had at least one at FPKM >= 5.\n\nIn quartile-based survival comparisons (top versus bottom quartile), total mutational burden was not significantly associated with disease-free survival in any subtype. Low mutational burden was associated with longer overall survival in the HER2-positive subtype (log-rank p = 0.008), with 0 deaths among 33 patients in the low-TMB quartile versus 5 deaths among 37 patients in the high-TMB quartile. Neither neoepitope load nor the neoepitope-to-TMB ratio was significantly associated with disease-free or overall survival in any breast cancer subtype.",
    findings: [
      "Across 870 TCGA breast cancer samples, median nonsynonymous mutational burden was 63 (range 2 to 765) in TNBC, 39 (range 1 to 1206) in HER2-positive, and 32 (range 1 to 2860) in ER/PR-positive HER2-negative tumours, and predicted neoepitope load correlated strongly with TMB (R squared = 0.86, p < 0.001).",
      "Among 815 TCGA breast cancer patients with RNA-seq data, 762 (93.5%) had at least one expressed predicted neoepitope at FPKM >= 2 (TNBC 90 of 94, HER2-positive 131 of 138, ER/PR-positive HER2-negative 541 of 583) and 709 (87%) at FPKM >= 5.",
      "In quartile survival analyses, low versus high TMB was associated with improved overall survival in HER2-positive breast cancer (0 deaths in 33 low-TMB patients versus 5 deaths in 37 high-TMB patients, log-rank p = 0.008), with no significant DFS difference in any subtype.",
      "Neither predicted neoepitope load nor the neoepitope-to-TMB ratio was significantly associated with disease-free survival or overall survival across breast cancer subtypes.",
    ],
    whatItMeans:
      "Most primary breast cancers across all three receptor subtypes harbour at least one transcribed predicted HLA class I neoepitope, supporting the feasibility of neoepitope-targeted vaccine development, although computational HLA-binding predictions alone did not predict survival in TCGA and the HER2-positive TMB survival signal rested on only 5 deaths.",
    caveats: [
      "Retrospective computational analysis of TCGA primary breast cancer samples (predominantly early-stage I to II, untreated with immune checkpoint blockade); neoepitopes were predicted in silico without experimental T-cell immunogenicity or mass-spectrometry validation.",
      "The sole statistically significant survival finding (overall survival by TMB quartile in HER2-positive breast cancer, p = 0.008) was based on only 5 deaths total (0 of 33 low-TMB versus 5 of 37 high-TMB), unadjusted for clinical covariates or multiple testing across subtypes and endpoints.",
      "Survival time origin, follow-up duration, and hazard ratios with confidence intervals were not reported in the main article text; null survival comparisons were presented only in supplementary figures.",
    ],
  },
];
