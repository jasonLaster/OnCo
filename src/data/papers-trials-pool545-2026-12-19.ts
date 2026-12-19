import type { PaperInput, TrialInput } from "@/lib/schema";

const asOf = "2026-12-19";

const ctLink = (nct: string, label?: string) => ({
  label: label ?? `ClinicalTrials.gov ${nct}`,
  url: `https://clinicaltrials.gov/study/${nct}`,
});
const pmLink = (pmid: string) => ({
  label: `PubMed ${pmid}`,
  url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
});
const pmcUrl = (pmcid: string) => `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;

function article(
  pmid: string,
  pmcid: string,
  doi: string,
  journal: string,
  ncts: string[],
): Pick<PaperInput, "kind" | "year" | "asOf" | "pmid" | "doi" | "journal" | "reading" | "links"> {
  const url = pmcUrl(pmcid);
  return {
    kind: "paper",
    year: 2024,
    asOf,
    pmid,
    doi,
    journal,
    reading: { version: "published", source: "PubMed Central", pmcid, url, accessed: asOf },
    links: [
      { label: journal, url: `https://doi.org/${doi}` },
      pmLink(pmid),
      { label: "Full text (PMC)", url },
      ...ncts.map((nct) => ctLink(nct)),
    ],
  };
}

export const trialsPool545: TrialInput[] = [
  {
    kind: "trial",
    id: "leap-017",
    name: "LEAP-017",
    nct: "NCT04776148",
    asOf,
    phase: "3",
    status: "negative",
    yearReported: 2024,
    enrolled: 480,
    enrolledBasis: "randomised",
    enrolledNote: "ClinicalTrials.gov lists 563 participants (actual, including the China extension cohort); the published JCO 2024 global final analysis randomly assigned 480 patients.",
    sponsor: "Merck Sharp & Dohme LLC",
    allocation: {
      method: "randomized",
      ratio: "1:1",
      masking: "open-label",
      stratifiedBy: ["Presence or absence of liver metastases"],
    },
    setting: "Adults with previously treated unresectable mismatch repair-proficient or not microsatellite instability-high metastatic colorectal cancer",
    tldr: "A phase 3 trial testing lenvatinib plus pembrolizumab against investigator-choice regorafenib or trifluridine/tipiracil in previously treated pMMR metastatic colorectal cancer; it did not meet its overall survival primary endpoint.",
    summary: "LEAP-017 randomly assigned 480 adults with previously treated unresectable pMMR or not MSI-H metastatic colorectal cancer 1:1 to oral lenvatinib 20 mg daily plus intravenous pembrolizumab 400 mg every 6 weeks (n = 241) or investigator's choice of regorafenib or trifluridine/tipiracil (n = 239). At the final analysis (median follow-up 18.6 months, 366 deaths), overall survival did not cross the prespecified superiority boundary, so key secondary progression-free survival and objective response endpoints were not formally tested.",
    result: "Median overall survival was 9.8 months with lenvatinib plus pembrolizumab versus 9.3 months with standard of care (HR 0.83, 95% CI 0.68 to 1.02; one-sided P = 0.0379 vs prespecified threshold P = 0.0214); grade 3 or higher treatment-related adverse events occurred in 58.4% versus 42.1%, with two treatment-related deaths in the combination arm.",
    arms: [
      { name: "Lenvatinib 20 mg orally once daily plus pembrolizumab 400 mg intravenously every 6 weeks", role: "experimental", n: 241 },
      { name: "Investigator's choice of regorafenib or trifluridine/tipiracil", role: "active-comparator", n: 239 },
    ],
    cancers: ["colorectal"],
    drugs: ["lenvatinib", "pembrolizumab", "regorafenib", "trifluridine-tipiracil"],
    keyPapers: ["paper-kawazoe-leap017-jco-2024"],
    links: [ctLink("NCT04776148"), pmLink("38833658")],
  },
  {
    kind: "trial",
    id: "paloma-3",
    name: "PALOMA-3 (palbociclib plus fulvestrant in HR-positive, HER2-negative metastatic breast cancer)",
    nct: "NCT01942135",
    asOf,
    phase: "3",
    status: "mixed",
    yearReported: 2015,
    enrolled: 521,
    sponsor: "Pfizer",
    allocation: {
      method: "randomized",
      ratio: "2:1",
      masking: "double-blind",
    },
    setting: "Women with HR-positive, HER2-negative metastatic breast cancer whose disease progressed or relapsed during previous endocrine therapy",
    tldr: "The phase 3 trial that established palbociclib plus fulvestrant after endocrine therapy progression in HR-positive, HER2-negative metastatic breast cancer, improving progression-free survival without statistically significant overall survival gain in the full population.",
    summary: "PALOMA-3 randomly assigned 521 women with HR-positive, HER2-negative metastatic breast cancer after prior endocrine therapy 2:1 to palbociclib plus fulvestrant or placebo plus fulvestrant. In the 2024 secondary analysis of 520 HER2-evaluable patients stratified by HER2 immunohistochemistry status, adding palbociclib improved investigator-assessed progression-free survival in both HER2-low-positive (n = 367) and HER2-0 (n = 153) subgroups in univariable analyses, while overall survival differences did not reach statistical significance in either subgroup.",
    result: "In the 2024 HER2-stratified secondary analysis (n = 520), investigator-assessed PFS HRs were 0.39 (95% CI 0.28 to 0.54) in HER2-low-positive and 0.54 (95% CI 0.30 to 0.95) in HER2-0 disease; overall survival HRs at 44.8 months median follow-up were 0.79 (95% CI 0.60 to 1.04) and 0.79 (95% CI 0.51 to 1.22), respectively.",
    arms: [
      { name: "Palbociclib 125 mg daily (3 weeks on, 1 week off) plus fulvestrant 500 mg", role: "experimental" },
      { name: "Placebo plus fulvestrant 500 mg", role: "placebo-comparator" },
    ],
    cancers: ["breast-hr-positive"],
    drugs: ["palbociclib", "fulvestrant"],
    targets: ["cdk4-6"],
    technologies: ["cdk46-inhibitor"],
    keyPapers: ["paper-li-paloma2-paloma3-her2low-ebiomedicine-2024"],
    links: [ctLink("NCT01942135"), pmLink("38861871")],
  },
];

export const papersPool545: PaperInput[] = [
  {
    ...article("38833658", "PMC11328923", "10.1200/JCO.23.02736", "Journal of Clinical Oncology", ["NCT04776148"]),
    id: "paper-kawazoe-leap017-jco-2024",
    name: "LEAP-017 final analysis: lenvatinib plus pembrolizumab versus standard of care in previously treated pMMR metastatic colorectal cancer",
    authors: "Kawazoe A, Xu RH, Garcia-Alfonso P, Passhak M, et al.",
    paperType: "rct",
    studyRole: "primary-report",
    participants: 480,
    trials: ["leap-017"],
    cancers: ["colorectal"],
    drugs: ["lenvatinib", "pembrolizumab", "regorafenib", "trifluridine-tipiracil"],
    registrations: [{ id: "NCT04776148", relation: "primary-study", statedIn: "abstract" }],
    analysisTiming: {
      dataCutoff: "2023-02-20",
      medianFollowUpMonths: 18.6,
      population: "Intention-to-treat population (n = 480; 366 deaths)",
    },
    tldr: "In the phase 3 LEAP-017 trial for previously treated pMMR or not MSI-H metastatic colorectal cancer, lenvatinib plus pembrolizumab did not meet its prespecified overall survival boundary over regorafenib or trifluridine/tipiracil, despite numerically higher progression-free survival and response rate.",
    summary: "Kawazoe and colleagues report the final analysis of LEAP-017, an international open-label phase 3 trial that randomly assigned 480 adults with previously treated unresectable pMMR or not MSI-H metastatic colorectal cancer 1:1 to lenvatinib plus pembrolizumab (n = 241) or investigator's choice of regorafenib or trifluridine/tipiracil (n = 239), stratified by liver metastases. At a median follow-up of 18.6 months (data cutoff February 20, 2023; 366 deaths), overall survival did not reach statistical significance.",
    findings: [
      "Median overall survival was 9.8 months (95% CI 8.4 to 11.6; 174 deaths in 241 patients) with lenvatinib plus pembrolizumab versus 9.3 months (95% CI 8.2 to 10.9; 192 deaths in 239 patients) with standard of care (stratified HR 0.83, 95% CI 0.68 to 1.02; one-sided P = 0.0379 vs prespecified superiority boundary P = 0.0214); 12-month and 18-month survival rates were 42.7% vs 40.3% and 28.4% vs 19.8%.",
      "Because overall survival did not meet statistical significance, secondary endpoints were not formally tested: BICR-assessed median progression-free survival was 3.8 versus 3.3 months (HR 0.69, 95% CI 0.56 to 0.85; 12-month PFS 12.8% vs 4.4%; 18-month PFS 7.9% vs 1.5%), BICR objective response rate was 10.4% (25/241) versus 1.7% (4/239; difference 8.7 percentage points, 95% CI 4.7 to 13.5), and median duration of response was 11.1 versus 7.6 months.",
      "In descriptive prespecified subgroup analyses of overall survival, hazard ratios were 0.66 (95% CI 0.45 to 0.96) in patients from Asia and 0.65 (95% CI 0.42 to 0.99) in patients without liver metastases.",
      "In the as-treated safety population (n = 238 vs n = 235), grade 3 or higher any-cause adverse events occurred in 183 (77%) versus 138 (59%), grade 3 to 4 treatment-related adverse events in 138 (58%) versus 99 (42%) (abstract reports grade 3 or higher treatment-related events as 58.4% vs 42.1%), treatment-related discontinuations of any drug in 30 (13%) versus 5 (2%), and treatment-related deaths in 2 (1%; cerebral haemorrhage and pneumonitis) versus 0; exposure-adjusted grade 3 or higher rates were 26.63 versus 31.56 events per 100 person-months.",
    ],
    whatItMeans: "Lenvatinib plus pembrolizumab is not established as superior to regorafenib or trifluridine/tipiracil for unselected patients with previously treated pMMR metastatic colorectal cancer, and adds substantial hypertension, proteinuria and immune-mediated toxicity.",
    caveats: [
      "LEAP-017 was open-label and failed its primary overall survival endpoint; progression-free survival, objective response rate and subgroup estimates (including Asia and no liver metastases) were not formally tested under the multiplicity hierarchy.",
      "Patients in the standard-of-care arm received more subsequent anticancer therapy (59% vs 46%) and lived longer than the 7-month historical protocol assumption; median treatment exposure was twice as long in the experimental arm (4.2 vs 2.1 months).",
      "Prespecified subgroup sample sizes for Asia (77 vs 77) and without liver metastases (73 vs 71) appear in baseline Table 1 rather than alongside the Figure 2 forest-plot hazard ratios in the main Results prose; health-related quality of life was deferred to future publications.",
    ],
  },
  {
    ...article("38833992", "PMC12124154", "10.1016/j.ygyno.2024.03.009", "Gynecologic Oncology", ["NCT02655016"]),
    id: "paper-valabrega-prima-age-gynecol-oncol-2024",
    name: "PRIMA post hoc age subgroup analysis: efficacy, safety and quality of life of first-line maintenance niraparib in patients aged 65 years and older",
    authors: "Valabrega G, Pothuri B, Oaknin A, Graybill WS, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 733,
    trials: ["prima"],
    cancers: ["ovarian"],
    drugs: ["niraparib"],
    registrations: [{ id: "NCT02655016", relation: "primary-study", statedIn: "abstract" }],
    analysisTiming: {
      dataCutoff: "2019-05-17",
      medianFollowUpMonths: 13.8,
      population: "PRIMA intention-to-treat population by baseline age (<65 years n = 444; >=65 years n = 289)",
    },
    tldr: "In a post hoc analysis of the phase 3 PRIMA trial, progression-free survival favoured niraparib first-line maintenance over placebo in patients under 65 and in those aged 65 and older. Older patients stopped treatment for adverse events more often, and severe low platelet counts were less common with an individualised starting dose.",
    summary: "Valabrega and colleagues report a post hoc age-stratified analysis of the primary May 17, 2019 data cut of PRIMA (NCT02655016), comparing first-line maintenance niraparib versus placebo across baseline age subgroups (<65 years: n = 444 [297 vs 147]; >=65 years: n = 289 [190 vs 99]; plus supplemental <75 vs >=75 years [n = 652 vs n = 76]) for blinded independent central review progression-free survival, safety by age and starting dose, and patient-reported quality of life.",
    findings: [
      "Blinded centrally reviewed median progression-free survival favoured niraparib over placebo similarly in patients aged under 65 years (13.9 vs 8.2 months; HR 0.61, 95% CI 0.47 to 0.81) and 65 years or older (13.7 vs 8.1 months; HR 0.53, 95% CI 0.39 to 0.74), with hazard ratios of 0.50 (95% CI 0.34 to 0.74) and 0.25 (95% CI 0.14 to 0.46) in HR-deficient disease and 0.73 (95% CI 0.45 to 1.17) and 0.51 (95% CI 0.32 to 0.84) in HR-proficient disease.",
      "In the safety population (Table 2), grade 3 or higher treatment-emergent adverse events were similar across age groups (under 65: 203/294 [69.0%] vs 28/145 [19.3%]; 65 or older: 138/190 [72.6%] vs 18/99 [18.2%]), whereas treatment discontinuations due to adverse events in the niraparib arm were higher in older patients (35/190 [18.4%] vs 23/294 [7.8%]; 10 of 35 discontinuations in patients 65 or older were for grade 1 or 2 events); in supplemental Table S4, discontinuations were 10/54 (18.5%) in patients 75 or older versus 48/430 (11.2%) under 75.",
      "Individualised starting dosing (based on baseline weight and platelet count) was associated with less grade 3 or higher thrombocytopenia in niraparib-treated patients than the fixed 300 mg starting dose both under 65 years (18.0% vs 42.8%) and at 65 years or older (26.1% vs 57.0%), and with less grade 3 or higher anaemia (29.0% vs 35.6% under 65; 13.0% vs 35.5% at 65 or older).",
      "Overall health-related quality of life (EORTC QLQ-C30 GHS/QoL, FOSI, EQ-5D-5L, QLQ-OV28) was comparable across age subgroups through cycle 18, though gastrointestinal symptom scores—particularly constipation—were worse with niraparib, especially in patients 65 years or older.",
    ],
    whatItMeans: "The estimates favoured niraparib in both age groups, though the trial was not designed to compare them. Older patients stopped treatment for adverse events more often, including low-grade events. Severe thrombocytopenia was less common with individualised starting dosing, but patients were not randomised between dosing schedules.",
    caveats: [
      "This is a retrospective post hoc subgroup analysis of the primary May 2019 PRIMA data cut (overall survival is not evaluated here) and was not powered or multiplicity-adjusted to compare outcomes across age strata.",
      "Older patients were underrepresented compared with real-world ovarian cancer incidence (39.4% aged 65 or older and 10.4% aged 75 or older), had fewer BRCA1-mutated and more HR-proficient tumours, and geriatric frailty assessments were not collected.",
      "Exact numerators and denominators for individual haematologic grade 3 or higher adverse events by starting dose (fixed vs individualised) are displayed in Figure 3 rather than printed as raw counts in the text.",
    ],
  },
  {
    ...article("38815152", "PMC11449114", "10.1093/oncolo/oyae087", "The Oncologist", ["NCT03189719"]),
    id: "paper-mansoor-keynote590-hrqol-oncologist-2024",
    name: "KEYNOTE-590 prespecified health-related quality-of-life analysis: pembrolizumab plus chemotherapy versus chemotherapy in advanced oesophageal cancer",
    authors: "Mansoor W, Joo S, Norquist JM, Kato K, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 730,
    trials: ["keynote-590"],
    cancers: ["esophageal"],
    drugs: ["pembrolizumab", "cisplatin", "fluorouracil"],
    registrations: [{ id: "NCT03189719", relation: "primary-study", statedIn: "abstract" }],
    analysisTiming: {
      dataCutoff: "2020-07-02",
    },
    tldr: "In the prespecified health-related quality-of-life analysis of KEYNOTE-590 (n = 730), adding pembrolizumab to first-line chemotherapy made no clear difference to global quality of life or physical functioning at week 18. Dysphagia and pain scores were slightly better, but this was not formally tested.",
    summary: "Mansoor and colleagues report prespecified secondary and exploratory health-related quality-of-life outcomes from the double-blind phase 3 KEYNOTE-590 trial (data cutoff July 2, 2020) among 730 treated patients with advanced or metastatic oesophageal or Siewert type 1 gastro-oesophageal junction cancer who completed at least one assessment on the EORTC QLQ-C30, EORTC QLQ-OES18 and EQ-5D-5L VAS instruments.",
    findings: [
      "At week 18 in the total HRQoL population (n = 730; compliance 90% or higher, completion 56% or higher), least-squares mean change from baseline did not differ between pembrolizumab plus chemotherapy and placebo plus chemotherapy for EORTC QLQ-C30 global health status/QoL (LSM difference -0.10 points, 95% CI -3.40 to 3.20; nominal P = 0.9530), physical functioning (0.85, 95% CI -2.56 to 4.27; P = 0.6244), QLQ-OES18 reflux (-0.93, 95% CI -4.36 to 2.49; P = 0.5932), or exploratory EQ-5D-5L VAS (1.20, 95% CI -1.61 to 4.01; P = 0.4016).",
      "At week 18, EORTC QLQ-OES18 dysphagia (LSM difference -5.54 points, 95% CI -10.93 to -0.16; nominal P = 0.0436) and pain (-2.94 points, 95% CI -5.86 to -0.02; nominal P = 0.0487) favoured pembrolizumab plus chemotherapy.",
      "Median time to confirmed deterioration (10-point or greater decline) was not reached in either arm across all five evaluated scales; hazard ratios were similar for QLQ-C30 GHS/QoL (HR 0.87, 95% CI 0.67 to 1.13; events 106/356 [29.8%] vs 116/355 [32.7%]), physical functioning (HR 0.89, 95% CI 0.69 to 1.15), dysphagia (HR 1.14, 95% CI 0.89 to 1.47) and reflux (HR 0.92, 95% CI 0.69 to 1.24), while pain deterioration favoured pembrolizumab plus chemotherapy (HR 0.69, 95% CI 0.51 to 0.95; nominal P = 0.0212).",
      "Prespecified subgroup results for QLQ-C30 GHS/QoL week-18 change and time to confirmed deterioration were similarly neutral in ESCC (n = 535; LSM difference -0.06, TTD HR 0.89), PD-L1 CPS 10 or higher (n = 376; LSM difference -1.77, TTD HR 1.04), and ESCC with PD-L1 CPS 10 or higher (n = 281; LSM difference -1.95, TTD HR 1.06).",
    ],
    whatItMeans: "Adding pembrolizumab to first-line cisplatin and fluorouracil in advanced oesophageal cancer did not change overall quality of life measurably. Swallowing difficulty and pain were slightly lower, but these differences were not formally tested.",
    caveats: [
      "HRQoL endpoints were prespecified secondary or exploratory outcomes without formal hypothesis testing or multiplicity control; all P values are two-sided nominal.",
      "Questionnaire completion declined from 97% or higher at baseline to 56% or higher at week 18, and the constrained longitudinal model assumes data are missing at random.",
      "The paper does not print median follow-up duration or an explicit clock origin (randomisation vs first dose) for time-to-confirmed-deterioration analyses.",
    ],
  },
  {
    ...article("38861871", "PMC11215206", "10.1016/j.ebiom.2024.105186", "eBioMedicine", ["NCT01740427", "NCT01942135"]),
    id: "paper-li-paloma2-paloma3-her2low-ebiomedicine-2024",
    name: "PALOMA-2 and PALOMA-3 secondary analysis: palbociclib plus endocrine therapy in HR-positive, HER2-0 versus HER2-low-positive metastatic breast cancer",
    authors: "Li H, Wu Y, Zou H, Koner S, et al.",
    paperType: "rct",
    studyRole: "secondary-analysis",
    participants: 1186,
    trials: ["paloma-2", "paloma-3"],
    cancers: ["breast-hr-positive"],
    drugs: ["palbociclib", "letrozole", "fulvestrant"],
    registrations: [
      { id: "NCT01740427", relation: "primary-study", statedIn: "abstract" },
      { id: "NCT01942135", relation: "primary-study", statedIn: "abstract" },
    ],
    analysisTiming: {
      dataCutoff: "2018-04-13",
    },
    tldr: "In a post hoc secondary analysis of PALOMA-2 and PALOMA-3 stratified by local HER2 status, palbociclib improved progression-free survival in HER2-low-positive tumours in both trials, while HER2-0 subgroups were smaller, showed no significant first-line PFS difference in PALOMA-2, and had non-significant interaction tests across both trials.",
    summary: "Li and colleagues conducted a post hoc secondary analysis of patient-level data from PALOMA-2 (first-line palbociclib plus letrozole vs placebo plus letrozole; n = 666: 153 HER2-0, 513 HER2-low-positive) and PALOMA-3 (post-endocrine therapy palbociclib plus fulvestrant vs placebo plus fulvestrant; n = 520 with HER2 IHC/ISH: 153 HER2-0, 367 HER2-low-positive), reporting each trial separately for investigator-assessed PFS, BICR PFS, confirmed ORR, clinical benefit rate, PALOMA-3 OS, multivariable sensitivity models and additive interaction (RERI).",
    findings: [
      "In PALOMA-2 (median follow-up 23.0 months; cutoff February 26, 2016), investigator-assessed PFS favoured palbociclib plus letrozole in HER2-low-positive disease (n = 513; median 24.8 vs 13.8 months; HR 0.52, 95% CI 0.41 to 0.66; P < 0.0001; BICR HR 0.57, 95% CI 0.43 to 0.76), whereas in the smaller HER2-0 subgroup (n = 153; 104 vs 49) the difference was not statistically significant (median not reached vs 22.2 months; HR 0.79, 95% CI 0.48 to 1.30; P = 0.34; BICR HR 1.10, 95% CI 0.62 to 1.97). The additive interaction test between treatment and HER2 status was not statistically significant (RERI -0.68, 95% CI -1.43 to 0.08; P = 0.078).",
      "In PALOMA-3 (PFS cutoff December 5, 2014), univariable investigator-assessed PFS favoured palbociclib plus fulvestrant in both HER2-low-positive (n = 367; median 8.0 vs 3.5 months; HR 0.39, 95% CI 0.28 to 0.54; P < 0.0001; BICR audit subset HR 0.20, 95% CI 0.11 to 0.37) and HER2-0 disease (n = 153; median not reached vs 5.4 months; HR 0.54, 95% CI 0.30 to 0.95; P = 0.034). However, in HER2-0 disease neither multivariable Cox sensitivity models (Model 1 HR 0.56, 95% CI 0.31 to 1.00, P = 0.051; Model 2 HR 0.59, 95% CI 0.33 to 1.04, P = 0.070) nor the 40% BICR audit subset (HR 0.45, 95% CI 0.18 to 1.13; P = 0.081) reached statistical significance; additive interaction was not significant (RERI 0.86, 95% CI -0.23 to 1.95; P = 0.12).",
      "In PALOMA-3 overall survival (cutoff April 13, 2018; median follow-up 44.8 months), neither HER2-0 (median 36.5 vs 34.6 months; HR 0.79, 95% CI 0.51 to 1.22; P = 0.29; 3-year OS 52% vs 44%) nor HER2-low-positive (median 34.8 vs 27.4 months; HR 0.79, 95% CI 0.60 to 1.04; P = 0.093; 3-year OS 49% vs 40%) showed a statistically significant OS difference, and interaction was null (RERI -0.04, 95% CI -0.66 to 0.58; P = 0.90).",
      "Confirmed objective response rates did not differ significantly in any subgroup (PALOMA-2 HER2-0: 36.5% vs 30.6%, P = 0.47; PALOMA-2 HER2-low: 43.8% vs 35.8%, P = 0.082; PALOMA-3 HER2-0: 8.4% vs 8.7%, P = 1.00; PALOMA-3 HER2-low: 11.3% vs 5.5%, P = 0.066), while clinical benefit rates were significantly higher in HER2-low-positive subgroups in both trials (84.7% vs 69.4% and 38.5% vs 18.0%; both P < 0.0001).",
    ],
    whatItMeans: "This post hoc Vivli reanalysis raises a hypothesis that HER2-low expression may modulate first-line palbociclib benefit, but small HER2-0 sample sizes, heavy censoring, local non-centralised HER2 scoring and non-significant interaction tests mean it does not establish differential efficacy or justify withholding CDK4/6 inhibitors in HER2-0 disease.",
    caveats: [
      "Post hoc exploratory reanalysis without multiplicity adjustment or formal power in the HER2-0 subgroups (153 patients in each trial, with 49 and 46 placebo patients); additive interaction tests (RERI) were non-significant for PALOMA-2 PFS (P = 0.078), PALOMA-3 PFS (P = 0.12) and PALOMA-3 OS (P = 0.90).",
      "HER2 status was assessed locally using older assays rather than central pathology under current HER2-low guidelines; PALOMA-2 overall survival was omitted because this Vivli dataset used the immature February 2016 primary cutoff rather than final PALOMA-2 OS.",
      "Censoring for PFS was high in HER2-0 (PALOMA-2: 58.7% vs 51.0%; PALOMA-3: 74.8% vs 54.3%), PALOMA-3 BICR audited only ~40% of patients (211 patients, 58 events), and Supplement Table S5 misprints the PALOMA-3 PFS comparator arm as 'Placebo + Letrozole' instead of 'Placebo + Fulvestrant'.",
    ],
  },
];
