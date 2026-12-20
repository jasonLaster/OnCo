import type { PaperInput } from "@/lib/schema";

const asOf = "2026-12-20";
type P = Omit<PaperInput, "kind" | "asOf"> & { asOf?: string };
const p = (x: P): PaperInput => ({ kind: "paper", asOf, ...x });
const doi = (label: string, d: string) => ({ label, url: `https://doi.org/${d}` });
const pubmed = (id: string) => ({ label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${id}/` });
const pmc = (id: string) => ({ label: `PMC ${id}`, url: `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` });
const ct = (nct: string) => ({ label: `ClinicalTrials.gov ${nct}`, url: `https://clinicaltrials.gov/study/${nct}` });

export const papersPool624: PaperInput[] = [
  p({
    id: "paper-keynote-063-pembrolizumab-paclitaxel-gastric-cancer-2022",
    name: "Pembrolizumab versus paclitaxel for previously treated advanced gastric or gastroesophageal junction cancer (KEYNOTE-063): A randomized, open-label, phase 3 trial in Asian patients",
    aka: ["KEYNOTE-063", "NCT03019588 primary report"],
    tldr: "KEYNOTE-063 compared second-line pembrolizumab with paclitaxel in 94 Asian patients with PD-L1-positive (CPS 1 or higher) advanced gastric or gastro-oesophageal junction cancer after enrolment was halted early because KEYNOTE-061 was negative. Median overall survival was 8 months in both arms (hazard ratio 0.99, 95% CI 0.63 to 1.54), median progression-free survival was 2 versus 4 months (hazard ratio 1.62, 95% CI 1.04 to 2.52), and grade 3 to 5 treatment-related adverse events were less frequent with pembrolizumab (11% versus 64%).",
    summary: "KEYNOTE-063 (NCT03019588) was a randomised, open-label, phase 3 trial at 36 centres in China, Malaysia, South Korea and Taiwan comparing pembrolizumab (200 mg every 3 weeks) against weekly paclitaxel (80 mg/m2) as second-line therapy for Asian adults with locally advanced unresectable or metastatic PD-L1-positive (CPS 1 or higher) gastric or gastro-oesophageal junction adenocarcinoma. Intended enrolment was 360 patients, but screening and enrolment were stopped on 12 March 2018 after 94 patients (47 per arm) were randomised, following negative overall survival results from the global KEYNOTE-061 trial.\n\nAt a median follow-up of 24 months (range 19 to 31), 83 patients had died (41 of 47 on pembrolizumab and 42 of 47 on paclitaxel). Median overall survival was 8 months (95% CI 4 to 10) with pembrolizumab and 8 months (95% CI 5 to 11) with paclitaxel (hazard ratio 0.99, 95% CI 0.63 to 1.54). Median progression-free survival was 2 months (95% CI 1 to 3) with pembrolizumab versus 4 months (95% CI 3 to 6) with paclitaxel (hazard ratio 1.62, 95% CI 1.04 to 2.52). Blinded independent central review confirmed objective responses in 6 of 47 patients (13%) on pembrolizumab and 9 of 47 (19%) on paclitaxel.\n\nIn the as-treated safety cohort (47 pembrolizumab, 44 paclitaxel), any-grade treatment-related adverse events occurred in 28 (60%) versus 42 (96%) patients, grade 3 to 5 events in 5 (11%) versus 28 (64%), treatment-related discontinuations in 1 (2%) versus 6 (14%), and treatment-related deaths in 0 versus 2 (5%, both pneumonia).",
    journal: "Cancer",
    year: 2022,
    doi: "10.1002/cncr.34019",
    pmid: "34878659",
    authors: "Chung HC, Kang YK, Chen Z, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 94,
    findings: [
      "Median overall survival was 8 months (95% CI 4 to 10) with pembrolizumab versus 8 months (95% CI 5 to 11) with paclitaxel (hazard ratio 0.99, 95% CI 0.63 to 1.54; 83 deaths among 94 patients).",
      "Median progression-free survival was 2 months (95% CI 1 to 3) with pembrolizumab versus 4 months (95% CI 3 to 6) with paclitaxel (hazard ratio 1.62, 95% CI 1.04 to 2.52).",
      "Confirmed objective response rate was 6 of 47 (13%) with pembrolizumab versus 9 of 47 (19%) with paclitaxel.",
      "Grade 3 to 5 treatment-related adverse events occurred in 5 of 47 patients (11%) on pembrolizumab versus 28 of 44 (64%) on paclitaxel; treatment-related discontinuations were 1 of 47 (2%) versus 6 of 44 (14%)."
    ],
    whatItMeans: "Because KEYNOTE-063 stopped early at 94 of 360 planned patients, it is underpowered for definitive efficacy conclusions, but its survival and toxicity patterns align with KEYNOTE-061: single-agent pembrolizumab did not improve survival over paclitaxel in second-line PD-L1-positive gastric cancer while causing fewer severe toxicities.",
    caveats: [
      "Enrolment was halted early at 94 of 360 planned patients after KEYNOTE-061 was negative, leaving the efficacy comparison underpowered.",
      "Open-label design with paclitaxel monotherapy as comparator rather than paclitaxel plus ramucirumab; microsatellite instability status was not tested.",
      "The abstract prints enrolment start as February 16, 2017, whereas the Results text prints February 6, 2017."
    ],
    links: [
      doi("Cancer 2022", "10.1002/cncr.34019"),
      pubmed("34878659"),
      pmc("PMC9299889"),
      ct("NCT03019588")
    ],
    cancers: ["gastric"],
    drugs: ["pembrolizumab", "paclitaxel"],
    journals: ["cancer-wiley"]
  }),
  p({
    id: "paper-euronet-phl-c1-hodgkin-lymphoma-lancet-oncol-2022",
    name: "Response-adapted omission of radiotherapy and comparison of consolidation chemotherapy in children and adolescents with intermediate-stage and advanced-stage classical Hodgkin lymphoma (EuroNet-PHL-C1): a titration study with an open-label, embedded, multinational, non-inferiority, randomised controlled trial",
    aka: ["EuroNet-PHL-C1", "NCT00433459 primary report"],
    tldr: "In EuroNet-PHL-C1, children and adolescents with intermediate-stage or advanced-stage classical Hodgkin lymphoma who had an adequate early PET and morphological response after two cycles of OEPA omitted radiotherapy and achieved a 5-year event-free survival of 90.1% (95% CI 87.5 to 92.7). In the embedded randomised comparison of consolidation chemotherapy (892 per-protocol patients), COPDAC had a 5-year event-free survival difference of -3.7 percentage points versus COPP (95% CI -8.0 to 0.6; non-inferiority margin -8 percentage points) while markedly reducing azoospermia (0% versus 83%) and elevated FSH.",
    summary: "EuroNet-PHL-C1 (NCT00433459; EudraCT 2006-000995-33) enrolled 2,102 children and adolescents younger than 18 years across 186 hospitals in 16 European countries; 1,365 had intermediate-stage (treatment group 2, n=455) or advanced-stage (treatment group 3, n=910) classical Hodgkin lymphoma and were analysed here (1,287 per protocol). All received two cycles of OEPA induction, followed by two (group 2) or four (group 3) cycles of COPP or COPDAC consolidation. Radiotherapy was omitted in patients with an adequate early response (514 of 1,287, 40%) and given to those with an inadequate response (773 of 1,287, 60%).\n\nAt a median follow-up of 66.5 months (IQR 62.7 to 71.7), 5-year event-free survival in adequate-response patients treated without radiotherapy was 90.1% (95% CI 87.5 to 92.7), consistent with the 90% target; in inadequate-response patients scheduled for radiotherapy it was 87.1% (95% CI 84.7 to 89.5). In the embedded randomised non-inferiority trial (937 randomised; 892 per protocol: 444 COPP, 448 COPDAC), 5-year event-free survival was 89.9% (95% CI 87.1 to 92.8) with COPP versus 86.1% (95% CI 82.9 to 89.4) with COPDAC, a difference of -3.7 percentage points (95% CI -8.0 to 0.6; ITT difference -3.1 percentage points, 95% CI -7.5 to 1.3; non-inferiority margin -8 percentage points).\n\nCOPDAC caused substantially less gonadotoxicity and haematological toxicity than COPP: post-treatment azoospermia occurred in 0 of 22 (0%) after COPDAC versus 19 of 23 (83%) after COPP (p<0.0001), elevated male FSH in 9 of 103 (9%) versus 69 of 105 (66%) (p<0.0001), and grade 3 to 4 neutropenia in 174 of 819 (21%) during COPDAC versus 223 of 528 (42%) during COPP and 1,160 of 1,365 (85%) during OEPA. One patient died of sepsis after the first cycle of OEPA.",
    journal: "The Lancet Oncology",
    year: 2022,
    doi: "10.1016/s1470-2045(21)00470-8",
    pmid: "34895479",
    authors: "Mauz-Körholz C, Landman-Parker J, Balwierz W, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    changedPractice: true,
    participants: 1365,
    findings: [
      "Five-year event-free survival in adequate-response patients who omitted radiotherapy (n=514 per protocol) was 90.1% (95% CI 87.5 to 92.7) at a median follow-up of 66.5 months.",
      "In the embedded randomised comparison (n=892 per protocol), 5-year event-free survival was 86.1% with COPDAC (n=448) versus 89.9% with COPP (n=444), a difference of -3.7 percentage points (95% CI -8.0 to 0.6; prespecified non-inferiority margin -8 percentage points).",
      "In an unplanned subgroup analysis of adequate-response patients without radiotherapy, 5-year event-free survival was 82.9% with COPDAC versus 91.9% with COPP (difference -9.1 percentage points, 95% CI -16.1 to -2.0).",
      "Post-treatment azoospermia occurred in 0 of 22 patients (0%) after COPDAC versus 19 of 23 (83%) after COPP (p<0.0001); elevated male FSH occurred in 9 of 103 (9%) versus 69 of 105 (66%) (p<0.0001)."
    ],
    whatItMeans: "Response-adapted radiotherapy omission after OEPA spared 40% of children and adolescents with intermediate-stage or advanced-stage classical Hodgkin lymphoma from radiation while maintaining 5-year event-free survival near 90%. Replacing procarbazine (COPP) with dacarbazine (COPDAC) sharply lowered male and female gonadotoxicity and severe cytopenias, though the lower confidence bound of the 5-year event-free survival difference sat at the -8.0 percentage-point non-inferiority boundary and an unplanned subgroup suggested lower event-free survival with COPDAC when radiotherapy was omitted.",
    caveats: [
      "Randomisation between COPP and COPDAC stopped early at 937 patients because interim fertility data favoured COPDAC, after which 270 patients were assigned directly to COPDAC; 158 patients also declined randomisation.",
      "The lower 95% confidence bound for the per-protocol COPDAC minus COPP 5-year event-free survival difference (-8.0 percentage points) touched the prespecified -8% non-inferiority margin.",
      "5-year overall survival curves appear in supplementary figures without printed point estimates in the text.",
      "The published correction (PMID 35114129, DOI 10.1016/S1470-2045(22)00029-8) clarifies that doctors omitted radiotherapy when patients responded adequately after two cycles of OEPA induction chemotherapy, before consolidation."
    ],
    links: [
      doi("Lancet Oncol 2022", "10.1016/S1470-2045(21)00470-8"),
      doi("Erratum (Lancet Oncol 2022)", "10.1016/S1470-2045(22)00029-8"),
      pubmed("34895479"),
      pmc("PMC8716340"),
      ct("NCT00433459")
    ],
    cancers: ["hodgkin-lymphoma"],
    drugs: ["vincristine", "etoposide", "prednisone", "doxorubicin", "cyclophosphamide", "procarbazine", "dacarbazine"],
    journals: ["lancet-oncology"]
  }),
  p({
    id: "paper-reality-apatinib-rair-dtc-jama-oncol-2022",
    name: "Apatinib vs Placebo in Patients With Locally Advanced or Metastatic, Radioactive Iodine-Refractory Differentiated Thyroid Cancer: The REALITY Randomized Clinical Trial",
    aka: ["REALITY", "NCT03048877 primary report"],
    tldr: "In the phase 3 REALITY trial of 92 Chinese patients with progressive radioactive iodine-refractory differentiated thyroid cancer, apatinib prolonged investigator-assessed progression-free survival over placebo at the prespecified interim analysis (median 22.2 versus 4.5 months; hazard ratio 0.26, 95% CI 0.14 to 0.47; p<0.001) and showed a confirmed objective response rate of 54.3% versus 2.2%, with grade 3 or higher treatment-related adverse events in 73.9% on apatinib.",
    summary: "REALITY (NCT03048877) was a randomised, double-blind, placebo-controlled, phase 3 trial at 21 sites in China enrolling 92 patients with progressive locally advanced or metastatic radioactive iodine-refractory differentiated thyroid cancer, assigned 1:1 to oral apatinib 500 mg daily (n=46) or placebo (n=46), with crossover to apatinib permitted after progression on placebo. The primary endpoint was investigator-assessed progression-free survival.\n\nAt the prespecified interim analysis (51 of 83 planned events; adjusted two-sided alpha 0.0085; median follow-up 18.1 months, IQR 12.7 to 22.2), median progression-free survival was 22.2 months (95% CI 10.91 to not reached) with apatinib versus 4.5 months (95% CI 1.94 to 9.17) with placebo (hazard ratio 0.26, 95% CI 0.14 to 0.47; log-rank p<0.001). Confirmed objective response rate was 25 of 46 (54.3%, 95% CI 39.0 to 69.1) with apatinib versus 1 of 46 (2.2%, 95% CI 0.1 to 11.5) with placebo (p<0.001). Median overall survival was not reached (95% CI 26.25 to not reached) with apatinib versus 29.9 months (95% CI 18.96 to not reached) with placebo (hazard ratio 0.42, 95% CI 0.18 to 0.97; p=0.04), despite 35 placebo patients crossing over to apatinib.\n\nGrade 3 or higher treatment-related adverse events occurred in 34 of 46 patients (73.9%) on apatinib, most commonly hypertension (16 [34.8%]), hand-foot syndrome (8 [17.4%]), proteinuria (7 [15.2%]) and diarrhoea (7 [15.2%]). Dose reductions due to treatment-related adverse events occurred in 17 of 46 (37.0%) on apatinib versus 0 on placebo; adverse events led to discontinuation in 3 of 46 (6.5%) in each arm, with no treatment-related deaths.",
    journal: "JAMA Oncology",
    year: 2022,
    doi: "10.1001/jamaoncol.2021.6268",
    pmid: "34913959",
    authors: "Lin Y, Qin S, Li Z, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 92,
    findings: [
      "At the prespecified interim analysis (51 progression-free survival events, median follow-up 18.1 months), median investigator-assessed progression-free survival was 22.2 months with apatinib versus 4.5 months with placebo (hazard ratio 0.26, 95% CI 0.14 to 0.47; log-rank p<0.001).",
      "Median overall survival was not reached with apatinib versus 29.9 months with placebo (hazard ratio 0.42, 95% CI 0.18 to 0.97; p=0.04) with 35 of 46 placebo patients crossing over after progression.",
      "Confirmed objective response rate was 25 of 46 (54.3%) with apatinib versus 1 of 46 (2.2%) with placebo (p<0.001); median duration of response in apatinib responders was 22.4 months.",
      "Grade 3 or higher treatment-related adverse events occurred in 34 of 46 patients (73.9%) on apatinib, led by hypertension (34.8%), hand-foot syndrome (17.4%), proteinuria (15.2%) and diarrhoea (15.2%); 3 of 46 (6.5%) in each arm discontinued for adverse events."
    ],
    whatItMeans: "REALITY showed substantial progression-free survival and response activity for apatinib over placebo in Chinese patients with progressive radioactive iodine-refractory differentiated thyroid cancer, with a toxicity profile typical of VEGFR-2 inhibition. Because the trial stopped at an interim analysis, used placebo rather than an active multikinase inhibitor, and enrolled only patients in China, comparative effectiveness against lenvatinib or sorafenib remains untested.",
    caveats: [
      "Prespecified interim analysis (51 of 83 planned events) in 92 patients enrolled exclusively across 21 centres in China.",
      "Placebo-controlled rather than compared with active VEGFR inhibitors (sorafenib or lenvatinib), and primary progression-free survival was investigator-assessed rather than centrally reviewed.",
      "The abstract prints mean baseline age as 55.7 (SD 10.6) years, whereas the Results text prints 57.7 (SD 10.6) years."
    ],
    links: [
      doi("JAMA Oncol 2022", "10.1001/jamaoncol.2021.6268"),
      pubmed("34913959"),
      pmc("PMC8678901"),
      ct("NCT03048877")
    ],
    cancers: ["thyroid"],
    journals: ["jama-oncology"]
  }),
  p({
    id: "paper-neoaltto-mirna-trastuzumab-her2-breast-cancer-med-2022",
    name: "What if the future of HER2-positive breast cancer patients was written in miRNAs? An exploratory analysis from NeoALTTO study",
    aka: ["NeoALTTO miRNA exploratory substudy", "NCT00553358 miRNA analysis"],
    tldr: "In an exploratory analysis of baseline tumour biopsies from 92 patients in the single-agent trastuzumab neoadjuvant arm of NeoALTTO, a two-miRNA signature (hsa-miR-153-3p and hsa-miR-219a-5p) was associated with event-free survival (C-statistic 0.730) and a separate two-miRNA signature (hsa-miR-31-3p and hsa-miR-382-3p) was associated with pathological complete response (AUC 0.73).",
    summary: "This exploratory translational substudy of the phase 3 NeoALTTO trial (NCT00553358) profiled baseline frozen tumour microRNAs in 92 patients with early-stage HER2-positive breast cancer treated in the single-agent trastuzumab plus paclitaxel neoadjuvant arm, split into training (n=45) and testing (n=47) sets.\n\nFor event-free survival across the overall cohort (n=92), a multivariate two-miRNA signature comprising hsa-miR-153-3p (hazard ratio 1.83, 95% CI 1.34 to 2.50) and hsa-miR-219a-5p (hazard ratio 0.629, 95% CI 0.51 to 0.79) achieved a C-statistic of 0.730 (95% CI 0.63 to 0.83) and remained associated with event-free survival after adjusting for pathological complete response in a 30-week landmark analysis (n=77, 25 events). Two additional microRNAs (miR-215-5p and miR-30c-2-3p) showed statistically significant first-order interaction terms with pathological complete response for event-free survival (p.interaction 0.017 and 0.038).\n\nFor pathological complete response (n=92), a two-miRNA signature of hsa-miR-31-3p (odds ratio 0.70, 95% CI 0.53 to 0.92) and hsa-miR-382-3p (odds ratio 1.39, 95% CI 1.01 to 1.91) achieved an AUC of 0.73 (95% CI 0.60 to 0.87). Adding PAM50 or TRAR classifiers in the 64-patient overlap subset did not significantly increase predictive performance.",
    journal: "Cancer Medicine",
    year: 2022,
    doi: "10.1002/cam4.4449",
    pmid: "34921525",
    authors: "Pizzamiglio S, Cosentino G, Ciniselli CM, et al.",
    paperType: "translational",
    studyRole: "biomarker-substudy",
    participants: 92,
    findings: [
      "In the overall trastuzumab-arm cohort (n=92), baseline hsa-miR-153-3p (hazard ratio 1.83, 95% CI 1.34 to 2.50) and hsa-miR-219a-5p (hazard ratio 0.629, 95% CI 0.51 to 0.79) formed a two-miRNA prognostic signature for event-free survival (C-statistic 0.730, 95% CI 0.63 to 0.83).",
      "In a 30-week landmark analysis adjusted for pathological complete response (n=77, 25 events), both hsa-miR-153-3p (hazard ratio 1.938, 95% CI 1.387 to 2.763) and hsa-miR-219a-5p (hazard ratio 0.618, 95% CI 0.499 to 0.785) remained associated with event-free survival.",
      "For pathological complete response (n=92), baseline hsa-miR-31-3p (odds ratio 0.70, 95% CI 0.53 to 0.92) and hsa-miR-382-3p (odds ratio 1.39, 95% CI 1.01 to 1.91) yielded an AUC of 0.73 (95% CI 0.60 to 0.87).",
      "Baseline miR-215-5p (p.interaction=0.017) and miR-30c-2-3p (p.interaction=0.038) showed exploratory interactions with pathological complete response for event-free survival."
    ],
    whatItMeans: "This exploratory analysis suggests baseline tumour microRNAs may carry prognostic and predictive signal in HER2-positive early breast cancer treated with single-agent trastuzumab, but the findings are hypothesis-generating only and require external validation and testing against dual HER2 blockade.",
    caveats: [
      "Exploratory post-hoc biomarker analysis restricted to 92 patients from a single arm (trastuzumab monotherapy plus paclitaxel) of NeoALTTO, with no external validation cohort and no multiplicity adjustment across screened microRNAs.",
      "The abstract prints hsa-miR-153-3p HR as 1.831 (versus 1.83 in Results) and hsa-miR-219a-5p 95% CI as 0.50 to 0.78 (versus 0.51 to 0.79 in Results).",
      "Table 1 prints 13 pCR-Yes and 34 pCR-No in the n=45 training set (sum 47, likely a typographical error for 32)."
    ],
    links: [
      doi("Cancer Med 2022", "10.1002/cam4.4449"),
      pubmed("34921525"),
      pmc("PMC8729061"),
      ct("NCT00553358")
    ],
    cancers: ["breast-cancer"],
    drugs: ["trastuzumab", "paclitaxel"],
    journals: ["cancer-medicine"]
  })
];
