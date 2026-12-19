import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";
function sources(pmid: string, pmcid: string, doi: string, nct: string, relation: "primary-study" | "parent-trial" = "parent-trial") {
  const url = "https://pmc.ncbi.nlm.nih.gov/articles/" + pmcid + "/";
  const registry = "https://clinicaltrials.gov/study/" + nct;
  return {
    asOf, pmid, doi, year: 2024,
    reading: { version: "published" as const, source: "PubMed Central", pmcid, url, accessed: asOf },
    registrations: [{ registry: "ClinicalTrials.gov", id: nct, url: registry, relation }],
    links: [
      { label: "Full report and supplements", url },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/" },
      { label: "Journal article", url: "https://doi.org/" + doi },
      { label: "ClinicalTrials.gov " + nct, url: registry },
    ],
  };
}

const keynote913Sources = sources("39377880", "PMC11511690", "10.1007/s40257-024-00885-w", "NCT03783078", "primary-study");

export const trialsPool553: TrialInput[] = [
  {
    kind: "trial", asOf, id: "keynote-913", name: "KEYNOTE-913", aka: ["MK-3475-913"],
    nct: "NCT03783078", phase: "3", status: "completed", enrolled: 55, yearReported: 2024, sponsor: "Merck Sharp & Dohme LLC",
    setting: "First-line recurrent locally advanced or metastatic Merkel cell carcinoma not amenable to local therapy: single-arm pembrolizumab 200 mg every three weeks for up to 35 cycles",
    tldr: "In the single-arm phase 3 KEYNOTE-913 study, first-line pembrolizumab shrank tumours in 27 of 55 people with advanced Merkel cell carcinoma, with a median follow-up of 50.3 months and no control group.",
    summary: "KEYNOTE-913 was a multicentre, open-label, single-arm phase 3 study conducted at 22 sites across eight countries in 55 treated adults with previously untreated recurrent locally advanced or metastatic Merkel cell carcinoma not amenable to local therapy. Although eligibility included patients aged 12 years or older, no paediatric patients were enrolled (median age 74 years, range 38 to 91). All participants received intravenous pembrolizumab 200 mg every three weeks for up to 35 cycles (about two years), and the primary endpoint was objective response rate by blinded independent central review under modified RECIST v1.1. No power analyses or statistical comparisons were performed, and there was no comparator arm.",
    result: "Objective response rate 49% (27 of 55; 95% CI 35% to 63%), including 22% complete response; median progression-free survival 9.3 months and median overall survival 24.3 months at a median follow-up of 50.3 months.",
    outcomes: [
      { endpoint: "Objective response rate (RECIST v1.1 by BICR)", primary: true, unit: "%", medianFollowUpMonths: 50.3, arms: [{ name: "Pembrolizumab 200 mg every 3 weeks", n: 55, value: 49 }], ci: [35, 63], source: "https://doi.org/10.1007/s40257-024-00885-w" },
      { endpoint: "Median progression-free survival (RECIST v1.1 by BICR)", unit: "months", medianFollowUpMonths: 50.3, arms: [{ name: "Pembrolizumab 200 mg every 3 weeks", n: 55, value: 9.3 }], ci: [3, 26], source: "https://doi.org/10.1007/s40257-024-00885-w" },
      { endpoint: "Median overall survival", unit: "months", medianFollowUpMonths: 50.3, arms: [{ name: "Pembrolizumab 200 mg every 3 weeks", n: 55, value: 24.3 }], source: "https://doi.org/10.1007/s40257-024-00885-w" },
    ],
    replication: "Single-arm KEYNOTE-017 (first-line pembrolizumab) and JAVELIN Merkel 200 part B (first-line avelumab) reported comparable response rates without randomised control arms.",
    cancers: ["merkel-cell-carcinoma"], drugs: ["pembrolizumab"], targets: ["pd1"], technologies: ["checkpoint-inhibitor"], companies: ["merck"],
    keyPapers: ["paper-keynote-913-pembrolizumab-mcc-mortier-2024"],
    links: keynote913Sources.links,
  },
];

export const papersPool553: PaperInput[] = [
  {
    ...sources("39325020", "PMC11426160", "10.1002/cam4.70236", "NCT03257267", "parent-trial"),
    kind: "paper", id: "paper-empower-cervical-1-japan-hasegawa-2024",
    name: "EMPOWER-Cervical 1 Japanese subgroup analysis of cemiplimab versus single-agent chemotherapy in recurrent or metastatic cervical cancer",
    authors: "Hasegawa K, Takahashi S, Ushijima K, et al.", journal: "Cancer Medicine", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["empower-cervical-1"], cancers: ["cervical", "recurrent-metastatic-cervical-cancer"], drugs: ["cemiplimab"], participants: 56,
    analysisTiming: {
      dataCutoff: "2021-01-04",
      medianFollowUpMonths: 13.6,
      spread: { type: "range", lower: 6.0, upper: 25.3 },
      population: "Japanese subgroup",
    },
    sampleFlow: [
      { stage: "Randomised in global EMPOWER-Cervical 1 (ITT)", n: 608 },
      { stage: "Japanese subgroup randomised (ITT) and safety set", n: 56 },
      { stage: "Japanese cemiplimab pharmacokinetics set", n: 28 },
      { stage: "Japanese cemiplimab antidrug antibody set", n: 25 },
    ],
    tldr: "In a post hoc analysis of 56 Japanese patients from EMPOWER-Cervical 1, all efficacy comparisons between cemiplimab and chemotherapy had wide confidence intervals crossing no effect, while grade 3 to 5 treatment-related adverse events were less frequent with cemiplimab.",
    summary: "This post hoc regional subgroup analysis evaluated 56 patients enrolled at 13 sites in Japan out of 608 randomised in the open-label phase 3 EMPOWER-Cervical 1 trial of cemiplimab 350 mg every three weeks (29 in Japan) versus investigator's choice single-agent chemotherapy (27 in Japan: 19 gemcitabine, 8 irinotecan) after first-line platinum chemotherapy. At the January 2021 data cut-off, median follow-up from randomisation was 13.6 months (range 6.0 to 25.3) in Japan versus 18.2 months (range 6.0 to 38.2) overall, and no statistical hypothesis tests were performed for the Japanese subgroup.",
    findings: [
      "In the Japanese subgroup, overall survival median was 8.4 months with cemiplimab versus 9.4 months with chemotherapy (stratified hazard ratio 0.86, 95% CI 0.43 to 1.68), progression-free survival median was 4.0 versus 3.7 months (hazard ratio 0.90, 95% CI 0.50 to 1.61), and objective response was 5 of 29 (17.2%) versus 2 of 27 (7.4%; odds ratio 2.471, 95% CI 0.436 to 13.990); every efficacy confidence interval crossed no effect.",
      "In the Japanese safety population (29 versus 27), grade 3 to 5 treatment-related adverse events occurred in 2 (6.9%) with cemiplimab versus 15 (55.6%) with chemotherapy, and treatment-related adverse events leading to discontinuation occurred in 1 (3.4%) versus 3 (11.1%), with no fatal treatment-emergent adverse events in Japan.",
    ],
    whatItMeans: "The Japanese subgroup is too small and imprecise to establish a survival or response benefit on its own, though the toxicity and pharmacokinetic profiles were broadly consistent with the global trial.",
    caveats: [
      "This post hoc regional subgroup included 56 patients with no formal statistical tests, shorter median follow-up than the overall trial (13.6 versus 18.2 months), and wide confidence intervals crossing no effect for overall survival, progression-free survival, and objective response.",
      "PubMed indexes this article under NCT03635567 (KEYNOTE-826), which the paper only cites as background in the Introduction; the trial registration stated in the paper's Ethics Statement is NCT03257267 (EMPOWER-Cervical 1). Overall-population figures restated in this paper come from the January 2021 cut-off rather than the later 47.3-month final overall survival analysis.",
    ],
  },
  {
    ...sources("39360943", "PMC11572312", "10.1080/14796694.2024.2404762", "NCT01774721", "parent-trial"),
    kind: "paper", id: "paper-archer-1050-skin-ae-pu-2024",
    name: "ARCHER 1050 post hoc analysis of efficacy by grade 2 or higher skin adverse events on first-line dacomitinib in EGFR-positive NSCLC",
    authors: "Pu X, Li J, Zhang B, et al.", journal: "Future Oncology", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["nct01774721"], cancers: ["nsclc", "egfr-mutant-nsclc"], drugs: ["dacomitinib"], participants: 227,
    analysisTiming: { dataCutoff: "2019-05-13" },
    sampleFlow: [
      { stage: "Randomised in ARCHER 1050 (dacomitinib vs gefitinib)", n: 452 },
      { stage: "Dacomitinib arm (ITT and safety population)", n: 227 },
      { stage: "Grade 2 or higher skin-related AE at May 2019 OS cut-off (vs without)", n: 164 },
      { stage: "Grade 2 or higher skin-related AE at July 2016 PFS and ORR cut-off (vs without)", n: 162 },
    ],
    tldr: "In a post hoc, non-randomised analysis within the dacomitinib arm of ARCHER 1050, patients who developed grade 2 or higher skin adverse events had longer overall survival and unadjusted progression-free survival. In 3-month and 6-month landmark analyses the overall survival association remained but the progression-free survival difference was no longer clear, which points to immortal-time bias.",
    summary: "This post hoc exploratory analysis examined all 227 patients assigned first-line dacomitinib 45 mg daily in the open-label phase 3 ARCHER 1050 trial for newly diagnosed stage IIIB or IV or recurrent EGFR-positive non-small-cell lung cancer (excluding the gefitinib arm). Patients were grouped post-baseline by whether they experienced an all-cause grade 2 or higher skin-related adverse event (164 of 227, 72.2% at the 13 May 2019 overall survival cut-off; 162 of 227 at the 29 July 2016 progression-free survival and response cut-off), using unstratified Cox models without adjustment for multiplicity.",
    findings: [
      "Overall, patients with versus without grade 2 or higher skin-related adverse events had an unadjusted progression-free survival hazard ratio of 0.639 (95% CI 0.439 to 0.928; median 16.0 versus 9.2 months), but landmark analyses showed intervals crossing no effect at 3 months (hazard ratio 0.855, 95% CI 0.596 to 1.228; median 13.6 versus 11.7 months) and 6 months (hazard ratio 0.908, 95% CI 0.571 to 1.446; median 12.5 versus 12.0 months).",
      "For overall survival, the overall hazard ratio was 0.548 (95% CI 0.381 to 0.789; median 37.7 versus 21.6 months), with 3-month landmark hazard ratio 0.625 (95% CI 0.441 to 0.885; median 37.1 versus 25.7 months) and 6-month landmark hazard ratio 0.649 (95% CI 0.446 to 0.945; median 33.6 versus 22.8 months); objective response was 80.2% versus 61.5%.",
    ],
    whatItMeans: "These associations within one treatment arm cannot show a causal treatment effect of dacomitinib or of skin toxicity; the null landmark progression-free survival results indicate that longer time on treatment gave patients more opportunity to develop skin events.",
    caveats: [
      "This post hoc comparison grouped patients by a post-baseline adverse event without randomisation, stratification, multivariable adjustment, or multiplicity control, and is vulnerable to immortal-time (survival) bias as shown by the null 3-month and 6-month landmark progression-free survival analyses.",
      "Different data cut-offs were used for progression-free survival and response (29 July 2016: 162 versus 65) and for overall survival (13 May 2019: 164 versus 63), exact landmark group counts appear only inside Figure 2 images, and patients with skin events had more favourable baseline features in Table 1 (more female, ECOG performance status 0, stage IIIB, and never-smokers; Results section 3.1 reverses the text direction of those proportions, and the Discussion misstates the Asian share as a third versus 74.9% in Table 1).",
      "In Table 3 cumulative exposure rows, every printed 95% confidence interval under the median rows matches the confidence interval of the mean rather than bracketing the median, and the Cycle 6 median prints as 6054 mg in section 3.3 text versus 6045 mg in Table 3.",
    ],
  },
  {
    ...keynote913Sources,
    kind: "paper", id: "paper-keynote-913-pembrolizumab-mcc-mortier-2024",
    name: "KEYNOTE-913 single-arm phase 3 study of first-line pembrolizumab in recurrent locally advanced or metastatic Merkel cell carcinoma",
    authors: "Mortier L, Villabona L, Lawrence B, et al.", journal: "American Journal of Clinical Dermatology", paperType: "nonrandomized-trial", studyRole: "primary-report",
    trials: ["keynote-913"], cancers: ["merkel-cell-carcinoma"], drugs: ["pembrolizumab"], participants: 55,
    analysisTiming: {
      dataCutoff: "2024-02-15",
      medianFollowUpMonths: 50.3,
      spread: { type: "range", lower: 38.7, upper: 59.4 },
    },
    sampleFlow: [
      { stage: "Screened", n: 71 },
      { stage: "Enrolled and treated (efficacy and safety population)", n: 55 },
      { stage: "With at least one postbaseline target lesion assessment", n: 49 },
      { stage: "Confirmed objective responders (BICR)", n: 27 },
    ],
    tldr: "In the single-arm phase 3 KEYNOTE-913 study of 55 adults with previously untreated advanced Merkel cell carcinoma, first-line pembrolizumab achieved an objective response rate of 49% with durable responses, while grade 3 to 5 treatment-related adverse events occurred in 24% including one treatment-related death.",
    summary: "KEYNOTE-913 was an open-label, single-arm, multicentre phase 3 study at 22 sites in eight countries evaluating intravenous pembrolizumab 200 mg every three weeks (up to 35 cycles) as first-line systemic therapy in 55 adults with recurrent locally advanced (18%) or metastatic stage IV (82%) Merkel cell carcinoma not amenable to local therapy. At the 15 February 2024 data cut-off, median time from first dose was 50.3 months (range 38.7 to 59.4).",
    findings: [
      "The primary endpoint of confirmed objective response rate by blinded independent central review was 49% (27 of 55; 95% CI 35% to 63%), comprising 12 (22%) complete responses and 15 (27%) partial responses; median duration of response was 39.8 months with an estimated 69% of responses ongoing at 24 months.",
      "Median progression-free survival was 9.3 months (95% CI 3 to 26; 24-month rate 39%) and median overall survival was 24.3 months (95% CI 12.4 to not reached; 24-month rate 51%). Treatment-related adverse events occurred in 38 of 55 (69%), grade 3 to 5 in 13 (24%), discontinuation for treatment-related adverse events in 11 (20%), and one fatal treatment-related event (2%, grade 5 Guillain-Barré syndrome).",
    ],
    whatItMeans: "These long-term single-arm rates support first-line pembrolizumab activity in advanced Merkel cell carcinoma, but without a control arm the trial cannot quantify how much pembrolizumab changes survival compared with alternative care.",
    caveats: [
      "KEYNOTE-913 had an open-label, single-arm design with 55 treated patients and no comparator arm, power calculation, or statistical hypothesis testing.",
      "Merkel cell polyomavirus status and PD-L1 expression were not collected, no paediatric patients were enrolled despite eligibility from age 12 years, survival clock-start definitions were not explicitly stated in Methods, and subgroup objective response estimates appear only inside Figure 2.",
    ],
  },
  {
    ...sources("39382718", "PMC11588814", "10.1007/s10147-024-02632-x", "NCT02358031", "parent-trial"),
    kind: "paper", id: "paper-keynote-048-japan-5yr-oridate-2024",
    name: "KEYNOTE-048 five-year follow-up of first-line pembrolizumab with or without chemotherapy versus EXTREME in the Japanese population with recurrent or metastatic HNSCC",
    authors: "Oridate N, Takahashi S, Tanaka K, et al.", journal: "International Journal of Clinical Oncology", paperType: "rct", studyRole: "secondary-analysis",
    trials: ["keynote-048"], cancers: ["head-and-neck", "recurrent-metastatic-hnscc"], drugs: ["pembrolizumab", "cetuximab", "cisplatin", "carboplatin", "fluorouracil"], participants: 67,
    analysisTiming: {
      dataCutoff: "2022-02-21",
      medianFollowUpMonths: 71.0,
      spread: { type: "range", lower: 61.2, upper: 81.5 },
      population: "Japanese population",
    },
    sampleFlow: [
      { stage: "Randomised in global KEYNOTE-048", n: 882 },
      { stage: "Japanese population allocated and treated (pembro 23, pembro-chemo 25, EXTREME 19)", n: 67 },
      { stage: "Japanese EXTREME patients in the pembro-chemo comparison", n: 16 },
    ],
    tldr: "At five-year follow-up of the 67 Japanese patients in KEYNOTE-048, every overall survival and progression-free survival hazard ratio confidence interval crossed no effect for both pembrolizumab monotherapy and pembrolizumab plus chemotherapy against EXTREME, with substantial subsequent anti-PD-(L)1 use in the EXTREME arm.",
    summary: "This exploratory five-year regional analysis examined 67 patients enrolled in Japan out of 882 randomised 1:1:1 in the open-label phase 3 KEYNOTE-048 trial of first-line pembrolizumab monotherapy (23), pembrolizumab plus platinum and 5-fluorouracil (25), or EXTREME (cetuximab plus platinum and 5-fluorouracil; 19 overall, 16 of them in the comparison with pembrolizumab-chemotherapy) for recurrent or metastatic head and neck squamous cell carcinoma. At the 21 February 2022 data cut-off, median follow-up from randomisation was 71.0 months (range 61.2 to 81.5), and no formal statistical hypothesis testing was performed.",
    findings: [
      "For pembrolizumab monotherapy versus EXTREME, overall survival hazard ratios were 0.38 (95% CI 0.13 to 1.05; five-year survival 35.7% versus 12.5%) in PD-L1 CPS 20 or more (14 versus 8), 0.70 (95% CI 0.34 to 1.45; 23.8% versus 12.5%) in CPS 1 or more (21 versus 16), and 0.54 (95% CI 0.27 to 1.07; 30.4% versus 10.5%) in the total Japanese population (23 versus 19); all confidence intervals crossed no effect.",
      "For pembrolizumab plus chemotherapy versus the 16-patient EXTREME comparison group, overall survival hazard ratios were 0.79 (95% CI 0.27 to 2.33; five-year survival 20.0% versus 14.3%) in CPS 20 or more (10 versus 7), 1.18 (95% CI 0.56 to 2.48; 10.5% versus 14.3%) in CPS 1 or more (19 versus 14), and 1.11 (95% CI 0.57 to 2.16; 8.0% versus 12.5%) in total (25 versus 16); all confidence intervals crossed no effect. Grade 3 to 5 treatment-related adverse events occurred in 21.7% (5 of 23), 76.0% (19 of 25), and 89.5% (17 of 19), with one fatal treatment-related event (4.0%) in pembrolizumab plus chemotherapy.",
    ],
    whatItMeans: "The Japanese subgroup is too small to establish differences between regimens on its own and was affected by baseline imbalances and frequent subsequent anti-PD-(L)1 crossover in the EXTREME arm (9 of 19, 47.4%).",
    caveats: [
      "This regional subgroup included 67 patients across three arms with no formal hypothesis testing, small CPS subgroup sizes (7 to 25 per arm), and wide confidence intervals crossing no effect on all 12 overall survival and progression-free survival hazard ratios.",
      "Baseline imbalances (including ECOG performance status) and high subsequent anti-PD-(L)1 therapy in the EXTREME arm (9 of 19, 47.4% versus 0 of 25 in pembrolizumab-chemotherapy) may have influenced overall survival. The monotherapy was compared with all 19 EXTREME patients and the combination with 16, a difference the paper does not explain. The Results text contains a print typo appending 'months' to the dimensionless CPS 1 or more progression-free survival hazard ratio confidence interval.",
    ],
  },
];
