import type { PaperInput } from "@/lib/schema";

export const papersPool664: PaperInput[] = [
  {
    id: "paper-imagyn050-atezolizumab-ovarian",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Atezolizumab, Bevacizumab, and Chemotherapy for Newly Diagnosed Stage III or IV Ovarian Cancer: Placebo-Controlled Randomized Phase III Trial (IMagyn050/GOG 3015/ENGOT-OV39)",
    journal: "Journal of Clinical Oncology",
    authors: "Moore KN, Bookman M, Sehouli J, et al.",
    year: 2021,
    pmid: "33891472",
    doi: "10.1200/JCO.21.00306",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 1301,
    cancers: ["ovarian"],
    drugs: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    trials: [],
    registrations: [
      {
        id: "NCT03038100",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03038100",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8189598/",
      },
      {
        label: "Erratum (author affiliation correction, PMID 34265225)",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8478396/",
      },
    ],
    tldr: "In IMagyn050, adding atezolizumab to paclitaxel, carboplatin, and bevacizumab did not significantly improve progression-free survival in newly diagnosed stage III or IV ovarian cancer in either the intention-to-treat or PD-L1-positive populations.",
    summary:
      "IMagyn050/GOG 3015/ENGOT-OV39 randomly assigned 1,301 patients with newly diagnosed FIGO stage III or IV epithelial ovarian, fallopian tube, or primary peritoneal cancer to atezolizumab or placebo alongside paclitaxel, carboplatin, and bevacizumab. Neither co-primary progression-free survival endpoint met its prespecified two-sided significance level of 0.002, and interim overall survival data were immature.",
    whatItMeans:
      "Adding atezolizumab to first-line chemotherapy and bevacizumab did not show a statistically significant progression-free survival benefit in newly diagnosed advanced ovarian cancer, while grade 3 or 4 adverse events and treatment discontinuations were numerically higher with atezolizumab.",
    caveats: [
      "Both co-primary progression-free survival endpoints missed their prespecified two-sided alpha of 0.002; overall survival results were immature at 17% deaths in the intention-to-treat population.",
      "Subgroup estimates (FIGO stage, high-grade serous histology, PD-L1 IC >= 5%, and PD-L1 TC >= 1%) were exploratory or post hoc without multiplicity adjustment.",
      "For the subgroup with PD-L1 staining on at least 5% of immune cells, Methods calls the analysis post hoc and Results calls it prespecified. The finding remains exploratory.",
      "Tables 1 to 3 and Appendix Table A1 are not machine-readable in the PMC JATS XML; extracted figures come from the verbatim RESULTS text and abstract, so subgroup sizes shown only in Figures 3 and 4 are not structured.",
      "An erratum (PMID 34265225, DOI 10.1200/JCO.21.01441) corrected only the third author's affiliation; no efficacy or safety results were changed.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 19.9,
    },
    findings: [
      "Intention-to-treat progression-free survival had a median of 19.5 versus 18.4 months (hazard ratio 0.92, 95% CI 0.79 to 1.07; stratified log-rank P = 0.28).",
      "PD-L1-positive (IC >= 1%) progression-free survival had a median of 20.8 versus 18.5 months (hazard ratio 0.80, 95% CI 0.65 to 0.99; stratified log-rank P = 0.038, which did not cross the prespecified two-sided alpha of 0.002).",
      "Interim two-year overall survival was 81% versus 79% in the intention-to-treat population (219 deaths, 17%). Grade 3 or 4 adverse events occurred in 79% versus 73% of safety-evaluable patients, and adverse events led to discontinuation of any treatment in 26% versus 22%.",
    ],
  },
  {
    id: "paper-javelin-renal-101-sarcomatoid-rcc",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Efficacy and correlative analyses of avelumab plus axitinib versus sunitinib in sarcomatoid renal cell carcinoma: post hoc analysis of a randomized clinical trial",
    journal: "ESMO Open",
    authors: "Choueiri TK, Larkin J, Pal S, et al.",
    year: 2021,
    pmid: "33901870",
    doi: "10.1016/j.esmoop.2021.100101",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 108,
    cancers: ["rcc"],
    drugs: ["avelumab", "axitinib", "sunitinib"],
    trials: ["javelin-renal-101"],
    registrations: [
      {
        id: "NCT02684006",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT02684006",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8099757/",
      },
      {
        label: "Erratum (punctuation and Figure 3C correction, PMID 34474809)",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8411062/",
      },
    ],
    tldr: "In a post hoc subgroup analysis of 108 patients with sarcomatoid renal cell carcinoma from JAVELIN Renal 101, avelumab plus axitinib had a progression-free survival hazard ratio of 0.57 (95% CI 0.325 to 1.003) and a confirmed objective response rate of 46.8% versus 21.3% with sunitinib.",
    summary:
      "This post hoc analysis evaluated 108 patients with sarcomatoid components or features noted on pathology reports (47 assigned to avelumab plus axitinib, 61 to sunitinib) from the 886-patient phase 3 JAVELIN Renal 101 trial at the first interim analysis data cut-off (minimum 6 months follow-up).",
    whatItMeans:
      "Among patients with sarcomatoid renal cell carcinoma in JAVELIN Renal 101, response rates were higher with avelumab plus axitinib than sunitinib, while the progression-free survival confidence interval slightly crossed 1 and overall survival remained immature in this small post hoc subgroup.",
    caveats: [
      "This is a post hoc subgroup analysis of 108 of 886 randomised patients identified from local pathology reports without central pathology slide review and without multiplicity adjustment.",
      "The progression-free survival 95% confidence interval (0.325 to 1.003) spans 1, and overall survival was immature with 11 deaths in the combination arm and 20 in the sunitinib arm at a minimum follow-up of 6 months.",
      "An erratum (PMID 34474809, DOI 10.1016/j.esmoop.2021.100177) applied minor punctuation corrections and replaced Figure 3C; no clinical efficacy results changed.",
      "This extraction covers the main article. Supplementary material (mmc1.docx) is outside its scope.",
    ],
    findings: [
      "Blinded independent central review progression-free survival had a stratified hazard ratio of 0.57 (95% CI 0.325 to 1.003), with median 7.0 versus 4.0 months.",
      "Confirmed objective response rate by blinded independent central review was 46.8% versus 21.3% (odds ratio 3.249, 95% CI 1.300 to 8.236), including 2 of 47 (4.3%) versus 0 of 61 complete responses.",
      "Immature overall survival had a stratified hazard ratio of 0.78 (95% CI 0.356 to 1.722) and 12-month overall survival of 83.0% versus 67.0%. Treatment discontinuation due to adverse events occurred in 8 of 47 (17.0%) for avelumab, 6 of 47 (12.8%) for axitinib, and 3 of 61 (4.9%) for sunitinib.",
    ],
  },
  {
    id: "paper-stella-mb02-bevacizumab-nsclc",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Efficacy, Safety and Immunogenicity of MB02 (Bevacizumab Biosimilar) versus Reference Bevacizumab in Advanced Non-Small Cell Lung Cancer: A Randomized, Double-Blind, Phase III Study (STELLA)",
    journal: "BioDrugs",
    authors: "Trukhin D, Poddubskaya E, Andric Z, et al.",
    year: 2021,
    pmid: "33914256",
    doi: "10.1007/s40259-021-00483-w",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 627,
    cancers: ["nsclc"],
    drugs: ["bevacizumab", "paclitaxel", "carboplatin"],
    trials: [],
    registrations: [
      {
        id: "NCT03296163",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT03296163",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8295170/",
      },
    ],
    tldr: "In the phase 3 STELLA trial in first-line advanced non-squamous NSCLC, the bevacizumab biosimilar MB02 met predefined equivalence margins against EU-reference bevacizumab for Week 18 objective response rate, with similar safety and immunogenicity.",
    summary:
      "STELLA randomly assigned 627 patients with stage IIIB or IV non-squamous non-small-cell lung cancer 1:1 to MB02 or EU-reference bevacizumab (both with carboplatin and paclitaxel for up to 6 cycles followed by monotherapy through Week 52). Both the Week 18 objective response rate risk ratio and risk difference fell within predefined regulatory equivalence margins.",
    whatItMeans:
      "MB02 demonstrated clinical efficacy equivalence to reference EU-bevacizumab on the primary Week 18 response endpoint with comparable rates of grade 3 or 4, serious, fatal, and discontinuation-causing adverse events.",
    caveats: [
      "STELLA was designed and powered for Week 18 objective response rate equivalence rather than long-term progression-free or overall survival.",
      "Follow-up ended at Week 52, at which point median overall survival was not reached in either arm; secondary survival hazard ratios crossed 1.",
      "Missing Week 18 evaluations were imputed as non-responders in the primary intention-to-treat analysis (36.2% early discontinuation in MB02 vs 31.1% in EU-bevacizumab).",
    ],
    findings: [
      "Week 18 objective response rate by independent radiological review was 127 of 315 (40.3%) with MB02 versus 139 of 312 (44.6%) with EU-bevacizumab: risk ratio 0.910 (90% CI 0.780 to 1.060; 95% CI 0.758 to 1.092, within equivalence margin 0.73 to 1.36) and risk difference -4.02 percentage points (95% CI -11.76 to 3.71, within equivalence margin -12% to 12%).",
      "Secondary investigator-assessed progression-free survival had a median of 36.00 versus 37.29 weeks (hazard ratio 1.187, 95% CI 0.98 to 1.44), and overall survival had a hazard ratio of 1.108 (95% CI 0.83 to 1.49).",
      "In the safety population (311 vs 310), grade 3 or 4 TEAEs occurred in 131 (42.1%) versus 125 (40.3%; P = 0.65), serious TEAEs in 58 (18.6%) versus 54 (17.4%; P = 0.69), fatal TEAEs in 23 (7.4%) versus 24 (7.7%; P = 0.87), and TEAEs leading to discontinuation in 72 (23.2%) versus 63 (20.3%; P = 0.39).",
    ],
  },
  {
    id: "paper-shi-bendamustine-chinese-relapsed-inhl",
    kind: "paper",
    asOf: "2026-12-20",
    name: "Bendamustine treatment of Chinese patients with relapsed indolent non-Hodgkin lymphoma: a multicenter, open-label, single-arm, phase 3 study",
    journal: "Chinese Medical Journal",
    authors: "Shi YK, Hong XN, Yang JL, et al.",
    year: 2021,
    pmid: "33967195",
    doi: "10.1097/CM9.0000000000001463",
    paperType: "nonrandomized-trial",
    studyRole: "primary-report",
    participants: 102,
    cancers: ["non-hodgkin-lymphoma"],
    drugs: ["bendamustine"],
    trials: [],
    registrations: [
      {
        id: "NCT01596621",
        registry: "ClinicalTrials.gov",
        url: "https://clinicaltrials.gov/study/NCT01596621",
      },
    ],
    links: [
      {
        label: "Full article in PubMed Central",
        url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8183773/",
      },
    ],
    tldr: "In a single-arm phase 3 registration study of 102 Chinese adults with relapsed indolent B-cell NHL after prior chemotherapy and rituximab, bendamustine achieved an IRC-assessed overall response rate of 73% and median progression-free survival of 18.6 months, with grade 3 or 4 neutropenia in 76% of patients.",
    summary:
      "This prospective, multicenter, open-label, single-arm phase 3 trial (NCT01596621) evaluated bendamustine 120 mg/m2 on days 1 and 2 of 21-day cycles (6 to 8 planned cycles) in 102 Chinese patients with relapsed indolent B-cell NHL (59% follicular lymphoma, 24% small lymphocytic lymphoma, 17% marginal zone lymphoma, 1% follicle center lymphoma). Median follow-up was 29.5 months.",
    whatItMeans:
      "Single-agent bendamustine showed high response rates and durable progression-free survival in rituximab-pretreated Chinese patients with relapsed indolent B-cell NHL, though myelosuppression was frequent and the single-arm design provides no direct comparison with alternative salvage regimens.",
    caveats: [
      "Open-label, single-arm phase 3 design with no concurrent control group; the primary endpoint tested against a historical null response rate of 50%.",
      "The enrolled cohort pooled multiple indolent B-cell NHL subtypes (follicular, small lymphocytic, marginal zone, and follicle center lymphoma); subtype and baseline subgroup analyses were exploratory and small.",
      "Five patients (5%) died during the study (four considered treatment-related), and 25 patients (25%) withdrew study drug due to adverse events.",
      "This extraction covers the main article. Supplemental Digital Content (cm9-134-1299-s001.doc) is outside its scope.",
    ],
    analysisTiming: {
      medianFollowUpMonths: 29.5,
    },
    findings: [
      "Independent review committee overall response rate was 74 of 102 (73%, 95% CI 63% to 81%; P < 0.0001 vs 50% null), including 19 (19%) complete responses; investigator-assessed overall response rate was 80 of 102 (78%, 95% CI 69% to 86%).",
      "With a median follow-up of 29.5 months, median progression-free survival was 18.6 months (95% CI 12.3 to not reached) by IRC and 15.3 months (95% CI 11.3 to 19.4) by investigator; median IRC duration of response was 16.2 months (95% CI 9.3 to not reached).",
      "Grade 3 or 4 neutropenia occurred in 76% of patients, serious adverse events in 29 of 102 (28%), adverse events leading to study drug withdrawal in 25 of 102 (25%), and deaths during the study in 5 of 102 (5%).",
    ],
  },
];
