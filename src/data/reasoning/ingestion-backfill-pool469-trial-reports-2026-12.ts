import results from "../paper-results-abstract-pool469-trial-reports-2026-12-18.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// All estimates come from pinned abstracts. Keep OPEN at paper level (no histology,
// setup-shift or mask-experience endpoint), as well as response timing, disease
// control, partial response, very good partial response or better and duration of
// MRD negativity. FORTE reports sHR without a definition. PFS2 uses the PFS family
// with the second progression explicit, as in the MONARCH 2 readings.
//
// The following time origins use the registered outcome definitions. The abstracts
// supply the estimates and quotations. No follow-up duration implies an origin.
// ARANOTE rPFS, https://clinicaltrials.gov/study/NCT04736199#outcome-measures
// LITESPARK-011 PFS and OS, https://clinicaltrials.gov/study/NCT04586231#outcome-measures
// PSMAddition rPFS, https://clinicaltrials.gov/study/NCT04720157#outcome-measures
// SERENA-6 PFS, https://clinicaltrials.gov/study/NCT04964934#outcome-measures
// Trastuzumab botidotin PFS and OS, https://clinicaltrials.gov/study/NCT06968585#outcome-measures
// All five count from randomisation. DESTINY-Lung05 PFS and OS count from
// enrolment, https://clinicaltrials.gov/study/NCT05246514#outcome-measures
const harmoni = "In HARMONi, after advanced EGFR-mutated non-squamous non-small cell lung cancer progressed on a third-generation EGFR inhibitor, patients received ivonescimab or placebo with pemetrexed and carboplatin";
const lite = "In LITESPARK-011, patients with advanced clear cell kidney cancer that progressed after checkpoint immunotherapy received belzutifan plus lenvatinib or cabozantinib";
const psma = "In PSMAddition, men with PSMA-positive metastatic hormone-sensitive prostate cancer received androgen deprivation and an androgen receptor pathway inhibitor with or without lutetium PSMA therapy";
const serena = "In SERENA-6, patients with advanced ER-positive, HER2-negative breast cancer and an emerging ESR1 mutation before progression switched to camizestrant or continued an aromatase inhibitor, keeping the same CDK4/6 inhibitor";
const forte = "In FORTE, transplant-eligible patients with newly diagnosed myeloma";
const krd = "carfilzomib, lenalidomide and dexamethasone";
const transplant = `${forte} received ${krd} followed by a stem cell transplant or twelve cycles of the same medicines without transplant`;
const induction = `${forte} received carfilzomib and dexamethasone with lenalidomide or cyclophosphamide, followed by a stem cell transplant`;
const maintenance = `${forte} who entered the second randomisation received maintenance lenalidomide with or without carfilzomib`;
const zhang = "In Zhang’s trial in China, patients with advanced HER2-positive breast cancer previously treated with trastuzumab and a taxane received trastuzumab botidotin or trastuzumab emtansine";
const aranote = "In ARANOTE, men with metastatic hormone-sensitive prostate cancer received darolutamide or placebo with androgen deprivation";
const lung = "In DESTINY-Lung05, patients in China received trastuzumab deruxtecan for previously treated HER2-mutant metastatic non-small cell lung cancer";
const ocean = "In OCEAN II, patients in China received encorafenib and binimetinib for BRAF V600E-mutated metastatic non-small cell lung cancer";
const shao = "In Shao’s study, women with previously untreated advanced triple-negative breast cancer received ivonescimab with paclitaxel or nab-paclitaxel";
const pooled = "In Baljevic’s pooled studies of etentamig in heavily pretreated relapsed or refractory myeloma";

const adt = { kind: "strategy", id: "androgen-deprivation" } as const;
const ara = {
  slice: "metastatic-prostate", population: { cancer: "prostate", prostateDiseaseState: ["mhspc"] },
  intervention: ["darolutamide", adt], comparator: [adt], comparatorKind: "placebo",
} as const satisfies PoolDesign;
const hr = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["metastatic-first-line"], performanceStatus: ["0-1"] } as const;
const myeloma = { cancer: "multiple-myeloma", myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["eligible"] } as const;
const asct = { kind: "procedure", id: "autologous-stem-cell-transplant" } as const;
const krdAsct = {
  slice: "myeloma-treatment", population: myeloma, comparatorKind: "active",
  intervention: ["carfilzomib", "lenalidomide", "dexamethasone", asct],
} as const satisfies PoolDesign;
const etentamig = {
  slice: "myeloma-treatment", population: { cancer: "multiple-myeloma", myelomaSetting: ["relapsed-refractory"],
    myelomaExposure: ["triple-class"], priorMyelomaLines: ["three", "four", "five-or-more"] },
  comparatorKind: "none", regimen: "Etentamig across the dose escalation and expansion study and arm A of the subsequent study",
} as const satisfies PoolDesign;

export const pool469 = definePool({
  pool: 469, results, prefix: "p469-",
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        { id: "p469-harmoni", trial: "nct06396065", n: 438, description: "HARMONi randomised patients with stage IIIB, IIIC or IV EGFR-mutated non-squamous disease after a third-generation EGFR inhibitor." },
        { id: "p469-harmoni-pfs", containedIn: "p469-harmoni", n: 345, overlapsWith: ["p469-harmoni-safety"], description: "Progression analysis in 172 ivonescimab and 173 placebo patients. The abstract does not explain the smaller set." },
        { id: "p469-harmoni-safety", containedIn: "p469-harmoni", description: "Received at least one dose. The blood count results report 218 patients per arm." },
        { id: "p469-destiny-lung05", trial: "nct05246514", n: 72, description: "Patients treated in China after progression on or after previous therapy, with an activating HER2 exon 19 or 20 mutation." },
        { id: "p469-ocean2", trial: "nct05195632", n: 63, description: "OCEAN II enrolment across the safety lead-in and pivotal parts. Prior systemic therapy was allowed except BRAF or MEK inhibitors." },
      ], bindings: [], claims: [], defeaters: [],
    },
    "rcc-treatment": {
      cohorts: [
        { id: "p469-litespark011", trial: "nct04586231", n: 747, description: "Randomised after progression on anti-PD-1 or anti-PD-L1 treatment, with or without prior VEGFR inhibition." },
        { id: "p469-litespark011-safety", containedIn: "p469-litespark011", description: "Treated patients, 370 on the combination and 371 on cabozantinib." },
      ], bindings: [], claims: [], defeaters: [],
    },
    "metastatic-prostate": {
      // ARANOTE is the same randomised population as the primary report.
      cohorts: [
        { id: "p469-psmaddition", trial: "psmaddition", n: 1144, description: "Untreated or minimally treated men with at least one PSMA-positive metastatic lesion on centrally read PET." },
        { id: "p469-psmaddition-safety", containedIn: "p469-psmaddition", description: "Received at least one dose, 564 in the lutetium arm and 565 in the control arm." },
      ], bindings: [], claims: [], defeaters: [],
    },
    "metastatic-hrpos": {
      cohorts: [
        { id: "p469-serena6-surveillance", trial: "serena-6", n: 3256, description: "Tested at least once during first-line aromatase inhibitor and CDK4/6 inhibitor treatment for locally advanced or metastatic disease." },
        { id: "p469-serena6", containedIn: "p469-serena6-surveillance", n: 315, description: "Randomised with an ESR1 mutation in circulating tumour DNA and no radiological progression." },
        { id: "p469-serena6-safety", containedIn: "p469-serena6", description: "Safety report by arm. The abstract does not specify the safety denominators." },
      ], bindings: [], claims: [], defeaters: [],
    },
    "myeloma-treatment": {
      cohorts: [
        { id: "p469-forte-all", trial: "forte-myeloma", description: "FORTE participants aged 65 or younger. The report does not identify the analysis set for second cancers." },
        { id: "p469-forte-r1", containedIn: "p469-forte-all", description: "First randomisation among three initial treatment strategies." },
        { id: "p469-forte-r2", containedIn: "p469-forte-r1", description: "Eligible patients randomised again for maintenance." },
        { id: "p469-etentamig-pooled", n: 146, description: "Etentamig recipients across two early studies after at least three lines of treatment and exposure to three drug classes." },
        { id: "p469-etentamig-1b-arm-a", containedIn: "p469-etentamig-pooled", n: 23, description: "Arm A of the phase 1b study with modified dexamethasone premedication and one step-up dose." },
      ], bindings: [], claims: [], defeaters: [],
    },
    "metastatic-her2": {
      cohorts: [
        { id: "p469-tb-t-dm1", trial: "nct06968585", n: 365, description: "Randomised in China after trastuzumab and taxane therapy for HER2-positive unresectable or metastatic breast cancer." },
        { id: "p469-tb-t-dm1-safety", containedIn: "p469-tb-t-dm1", description: "Treatment-emergent adverse events. The abstract omits safety denominators." },
      ], bindings: [], claims: [], defeaters: [],
    },
    "metastatic-tnbc": {
      cohorts: [
        { id: "p469-ivo-tnbc", trial: "nct05227664", n: 36, description: "Women with unresectable locally advanced or metastatic triple-negative breast cancer and no prior systemic treatment." },
        { id: "p469-ivo-tnbc-efficacy", containedIn: "p469-ivo-tnbc", n: 35, description: "Patients evaluable for response." },
      ], bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    harmoni: { slice: "metastatic-nsclc", population: { cancer: "nsclc", clinicalStage: ["III", "IV"], nsclcHistology: ["non-squamous"], performanceStatus: ["0-1"] },
      intervention: ["ivonescimab", "pemetrexed", "carboplatin"], comparator: ["pemetrexed", "carboplatin"], comparatorKind: "placebo",
      regimen: "Ivonescimab or placebo with chemotherapy after progression on a third-generation EGFR inhibitor in EGFR-mutated disease" },
    lite: { slice: "rcc-treatment", population: { cancer: "rcc", rccHistology: ["clear-cell"], clinicalStage: ["IV"] },
      intervention: ["belzutifan", "lenvatinib"], comparator: ["cabozantinib"], comparatorKind: "active",
      regimen: "Belzutifan plus lenvatinib versus cabozantinib after progression on anti-PD-1 or anti-PD-L1 therapy" },
    psma: { slice: "metastatic-prostate", population: { cancer: "prostate", prostateDiseaseState: ["mhspc"], psmaPet: ["positive"] },
      intervention: ["pluvicto", adt], comparator: [adt], comparatorKind: "active",
      regimen: "Lutetium-177 PSMA-617 or no lutetium added to androgen deprivation plus an androgen receptor pathway inhibitor in both arms" },
    serena: { slice: "metastatic-hrpos", population: { ...hr, esr1Mutation: ["mutated"] },
      intervention: ["camizestrant"], comparator: [{ kind: "strategy", id: "aromatase-inhibitor" }], comparatorKind: "active",
      regimen: "Switch to camizestrant or continue the aromatase inhibitor before radiological progression, with the same CDK4/6 inhibitor in both arms" },
    screening: { slice: "metastatic-hrpos", population: hr, comparatorKind: "none",
      regimen: "Serial Guardant360 CDx testing for ESR1 mutations during first-line aromatase inhibitor and CDK4/6 inhibitor therapy" },
    threeArms: { ...krdAsct, comparator: [{ kind: "strategy", id: "krd12-or-kcd-asct" }],
      regimen: "Three separate arms of FORTE, KRd with transplant, twelve cycles of KRd and KCd with transplant" },
    krd12: { ...krdAsct, comparator: ["carfilzomib", "lenalidomide", "dexamethasone"],
      regimen: "KRd with transplant versus twelve cycles of KRd without transplant" },
    kcd: { ...krdAsct, comparator: ["carfilzomib", "cyclophosphamide", "dexamethasone", asct] },
    maintenance: { slice: "myeloma-treatment", population: myeloma,
      intervention: ["carfilzomib", "lenalidomide"], comparator: ["lenalidomide"], comparatorKind: "active",
      regimen: "Maintenance lenalidomide until progression with or without two years of carfilzomib" },
    allForte: { slice: "myeloma-treatment", population: myeloma, comparatorKind: "none", regimen: "FORTE, second primary cancers without an arm breakdown" },
    zhang: { slice: "metastatic-her2", population: { cancer: "breast-cancer", receptorStatus: ["her2-positive"], priorTaxane: ["given"] },
      intervention: ["a166"], comparator: ["trastuzumab-emtansine"], comparatorKind: "active" },
    highVolume: { ...ara, population: { ...ara.population, metastaticVolume: ["high"] } },
    lowVolume: { ...ara, population: { ...ara.population, metastaticVolume: ["low"] } },
    highRisk: { ...ara, population: { ...ara.population, latitudeRisk: ["high"] } },
    lowRisk: { ...ara, population: { ...ara.population, latitudeRisk: ["low"] } },
    lung: { slice: "metastatic-nsclc", population: { cancer: "nsclc", clinicalStage: ["IV"], driverAlteration: ["her2-mutant"], phase: ["metastatic-later-line"] },
      intervention: ["trastuzumab-deruxtecan"], comparatorKind: "none" },
    ocean: { slice: "metastatic-nsclc", population: { cancer: "nsclc", clinicalStage: ["IV"], driverAlteration: ["braf-v600e"] },
      intervention: ["encorafenib", "binimetinib"], comparatorKind: "none" },
    shao: { slice: "metastatic-tnbc", population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["metastatic-first-line"] },
      intervention: ["ivonescimab", { kind: "strategy", id: "paclitaxel-or-nab-paclitaxel" }], comparatorKind: "none" },
    etentamig,
    stepUp: { ...etentamig, regimen: "Etentamig with modified dexamethasone premedication and one step-up dose" },
  },
  rules: {
    kind: (r, c) => c.design.comparatorKind === "none" || r.subgroup ? "rate"
      : r.endpointType === "safety" ? "safety" : r.kind === "relative-effect" ? "effect" : "rate",
    inference: (r, c) => r.subgroup ? "randomized-subgroup"
      : c.endpoint === "ctdna-detection" || c.endpoint === "second-primary" ? "rate-description"
      : c.design.comparatorKind === "none" ? "single-arm"
      : r.endpointType === "safety" ? "rate-description" : "randomized-comparison",
    uncontrolled: { when: (_, c) => c.design.comparatorKind === "none", note: "There was no control group for this estimate." },
  },
  limits: {
    harmoniPfs: "The abstract reports progression-free survival for fewer patients than overall survival without explaining the difference. The published correction was unavailable for review.",
    harmoniOs: "The survival interval crosses no effect. The published correction was unavailable for review.",
    harmoniSafety: "The analysis covers patients who received treatment. The abstract omits the observation window and the published correction was unavailable for review.",
    lite: "This was the second interim analysis with one-sided testing. The trial allowed different previous treatments. Follow-up continues.",
    liteOs: "At the second interim analysis the survival interval crosses no effect. The one-sided test did not establish a survival difference.",
    liteSafety: "The safety analysis includes treated patients. The trial was open label and the abstract does not give the observation window.",
    psma: "This second interim analysis concerns progression on scans or death. Neither arm had reached the median. Crossover was allowed after confirmed progression.",
    psmaSafety: "The trial was open label and safety was assessed only in treated patients. The abstract does not give the observation window.",
    serena: "The updated analysis was descriptive. Patients switched before progression on scans and the reported test was nominal.",
    second: "This secondary outcome includes progression after the next therapy or death. It does not establish an overall survival difference.",
    serenaSafety: "The abstract does not give safety denominators. It lists neutropenia and decreased neutrophil count separately and does not say how often they overlapped.",
    screening: "Testing preceded randomisation. A positive test alone did not establish eligibility for the switch. This proportion cannot measure whether switching helped.",
    forte: "The abstract gives neither arm sizes nor confidence intervals. It specifies when follow-up started but does not define the survival time origins.",
    pfs2: "The abstract labels this outcome PFS2 without defining the event or time origin. It gives no arm sizes or confidence intervals.",
    maintenance: "Only eligible patients entered the second randomisation. The difference varied over time and the authors reported no overall survival difference.",
    mrd: "The abstract does not state when residual disease was assessed or whether these subgroups were planned. It gives no subgroup sizes, confidence intervals or interaction test.",
    cancers: "The abstract does not identify the analysis population, observation period or rates by treatment arm.",
    zhang: "The trial was open label with blinded central review of progression. An earlier analysis met the superiority boundary. The final p value was nominal.",
    response: "The abstract gives no separate response denominators. Response alone cannot establish a difference in survival.",
    immature: "Overall survival was immature. Neither median had been reached and the interval crosses no effect.",
    zhangSafety: "The abstract omits the safety denominators. Events starting during treatment need not have been caused by it.",
    ara: "These analyses were post hoc. Risk and volume describe overlapping groups. No interaction test is reported, so the estimates cannot establish a difference between subgroups.",
    lung: "The study was open label and enrolled patients in China with an activating HER2 mutation after prior treatment. The registry defines survival from enrolment. The abstract does not specify the starting point.",
    lungSafety: "The study included a small treated group in China. The abstract does not give the safety observation window.",
    ocean: "The study included untreated and previously treated patients. The abstract does not give the analysis denominator or the start of follow-up for the medians.",
    adHoc: "This later ad hoc analysis updates the same study. Its denominator is unclear and it cannot independently confirm the main result.",
    oceanSafety: "The study included a safety lead-in and a pivotal part. The abstract gives no breakdown of these events by study part.",
    shao: "Response was assessed by investigators in evaluable patients. The abstract does not explain the missing assessment or report an overall survival comparison.",
    shaoSafety: "The study was small. Patients received one of two taxanes and the abstract does not separate the safety results by taxane.",
    pooled: "The investigators pooled different schedules across two early studies. They did not compare the schedules or give confidence intervals.",
    stepUp: "This small cohort used modified premedication and a step-up dose. Its results cannot isolate the contribution of either change.",
  },
  readings: [
    ["harmoni-pfs-hr", "harmoni", "progression-free-survival", "harmoniPfs",
      `${harmoni}. Among 345 patients, the hazard ratio for progression or death with ivonescimab versus placebo was 0.52 (95% confidence interval 0.41 to 0.66).`],
    ["harmoni-pfs-medians", "harmoni", "progression-free-survival", "harmoniPfs",
      `${harmoni}. On blinded review, median progression-free survival was 6.8 months with ivonescimab (95% confidence interval 5.7 to 7.1) and 4.4 with placebo (4.1 to 5.5).`],
    ["harmoni-os-hr", "harmoni", "overall-survival", "harmoniOs",
      `${harmoni}. Among 438 patients, the hazard ratio for death with ivonescimab versus placebo was 0.79 (95% confidence interval 0.62 to 1.01). The interval crosses no effect.`],
    ["harmoni-os-medians", "harmoni", "overall-survival", "harmoniOs",
      `${harmoni}. In 438 patients, median overall survival was 16.8 months with ivonescimab and 14.0 with placebo. The trial did not establish a survival difference.`],
    ["harmoni-neutrophil-g34", "harmoni", "adverse-event", "harmoniSafety",
      `${harmoni}. Treatment-related grade 3 or 4 falls in neutrophil count affected 42 of 218 with ivonescimab and 36 of 218 with placebo.`],
    ["harmoni-wbc-g34", "harmoni", "adverse-event", "harmoniSafety",
      `${harmoni}. Treatment-related grade 3 or 4 falls in white blood cell count affected 28 of 218 with ivonescimab and 24 of 218 with placebo.`],
    ["harmoni-platelet-g34", "harmoni", "adverse-event", "harmoniSafety",
      `${harmoni}. Treatment-related grade 3 or 4 falls in platelet count affected 27 of 218 with ivonescimab and 14 of 218 with placebo.`],
    ["harmoni-anaemia-g34", "harmoni", "adverse-event", "harmoniSafety",
      `${harmoni}. Treatment-related grade 3 or 4 anaemia affected 22 of 218 with ivonescimab and 27 of 218 with placebo.`],
    ["harmoni-serious-trae", "harmoni", "adverse-event", "harmoniSafety",
      `${harmoni}. Serious treatment-related adverse events affected 61 patients (28%) with ivonescimab and 33 (15%) with placebo.`],
    ["harmoni-deaths", "harmoni", "adverse-event", "harmoniSafety",
      `${harmoni}. The investigators attributed 4 deaths in the ivonescimab group and 5 in the placebo group to treatment-related adverse events.`],

    ["ls011-pfs-hr", "lite", "progression-free-survival", "lite",
      `${lite}. At the second interim analysis, the hazard ratio for progression or death with the combination versus cabozantinib was 0.70 (95% confidence interval 0.59 to 0.84).`],
    ["ls011-pfs-medians", "lite", "progression-free-survival", "lite",
      `${lite}. At the second interim analysis, median progression-free survival was 14.8 months with the combination (95% confidence interval 11.2 to 16.6) and 10.7 with cabozantinib (9.2 to 11.1).`],
    ["ls011-os-hr", "lite", "overall-survival", "liteOs",
      `${lite}. At the second interim analysis, the hazard ratio for death with the combination versus cabozantinib was 0.85 (95% confidence interval 0.68 to 1.05). The interval crosses no effect.`],
    ["ls011-os-medians", "lite", "overall-survival", "liteOs",
      `${lite}. At the second interim analysis, median overall survival was 34.9 months with the combination and 27.6 with cabozantinib. The trial had not established a survival difference.`],
    ["ls011-teae-g3", "lite", "adverse-event", "liteSafety",
      `${lite}. Grade 3 or worse events emerging during treatment affected 311 of 370 on the combination and 307 of 371 on cabozantinib.`],
    ["ls011-hypertension-g3", "lite", "adverse-event", "liteSafety",
      `${lite}. Grade 3 or worse high blood pressure affected 114 of 370 on the combination and 107 of 371 on cabozantinib.`],
    ["ls011-deaths", "lite", "adverse-event", "liteSafety",
      `${lite}. The investigators attributed 2 deaths on the combination and 1 on cabozantinib to treatment-related adverse events.`],

    ["psmaddition-rpfs-hr", "psma", "radiographic-progression-free-survival", "psma",
      `${psma}. At the second interim analysis, the hazard ratio for progression on scans or death with added lutetium versus control was 0.72 (95% confidence interval 0.58 to 0.90).`],
    ["psmaddition-rpfs-medians", "psma", "radiographic-progression-free-survival", "psma",
      `${psma}. At the second interim analysis, neither group had reached median radiographic progression-free survival.`],
    ["psmaddition-rpfs-events", "psma", "radiographic-progression-free-survival", "psma",
      `${psma}. At the second interim analysis, 139 of 572 with lutetium and 172 of 572 without it had progression on scans or had died.`],
    ["psmaddition-ae-g3", "psma", "adverse-event", "psmaSafety",
      `${psma}. Grade 3 or worse adverse events affected 286 of 564 with lutetium and 243 of 565 without it.`],
    ["psmaddition-sae", "psma", "adverse-event", "psmaSafety",
      `${psma}. Serious adverse events affected 180 of 564 with lutetium and 162 of 565 without it.`],
    ["psmaddition-dry-mouth", "psma", "adverse-event", "psmaSafety",
      `${psma}. Dry mouth affected 258 men (46%) with lutetium and 21 (4%) without it. All cases were grade 1 or 2.`],

    ["serena6-pfs-hr", "serena", "progression-free-survival", "serena",
      `${serena}. The descriptive update gave a hazard ratio for progression or death of 0.45 for switching versus continuing (95% confidence interval 0.34 to 0.59).`],
    ["serena6-pfs-medians", "serena", "progression-free-survival", "serena",
      `${serena}. Updated median progression-free survival was 16.8 months after switching (95% confidence interval 14.7 to 19.4) and 9.2 with continued treatment (7.2 to 9.7).`],
    ["serena6-pfs2-hr", "serena", "progression-free-survival", "second",
      `${serena}. The hazard ratio for progression after the next therapy or death was 0.63 for switching versus continuing (95% confidence interval 0.46 to 0.86).`],
    ["serena6-pfs2-medians", "serena", "progression-free-survival", "second",
      `${serena}. Median time from randomisation to progression after the next therapy or death was 25.7 months after switching (95% confidence interval 20.4 to 30.3) and 19.1 with continued treatment (16.8 to 21.0).`],
    ["serena6-neutropenia-g34", "serena", "adverse-event", "serenaSafety",
      `${serena}. Grade 3 or 4 neutropenia affected 42 patients (27%) after switching and 27 (17%) with continued treatment.`],
    ["serena6-neutrophil-decreased-g34", "serena", "adverse-event", "serenaSafety",
      `${serena}. The investigators recorded a grade 3 or 4 decrease in neutrophil count in 35 patients (23%) after switching and 30 (19%) with continued treatment.`],
    ["serena6-sae", "serena", "adverse-event", "serenaSafety",
      `${serena}. Serious adverse events affected 24 patients (15%) after switching and 29 (19%) with continued treatment.`],
    ["serena6-esr1-surveillance", "screening", "ctdna-detection", "screening",
      `During SERENA-6 screening for advanced ER-positive, HER2-negative breast cancer on first-line aromatase inhibitor and CDK4/6 inhibitor therapy, 548 of 3256 patients tested positive for an ESR1 mutation in circulating tumour DNA by screening closure.`],

    ["forte-pfs-medians", "threeArms", "progression-free-survival", "forte",
      `In FORTE, transplant-eligible patients with newly diagnosed myeloma entered three groups. Median progression-free survival was 98 months with ${krd} followed by transplant, 70 with twelve cycles without transplant and 67 with carfilzomib, cyclophosphamide and dexamethasone followed by transplant.`],
    ["forte-pfs-krd-vs-krd12", "krd12", "progression-free-survival", "forte",
      `${transplant}. The hazard ratio for progression or death with transplant versus twelve cycles was 0.71 (p=0.027).`],
    ["forte-pfs-krd-vs-kcd", "kcd", "progression-free-survival", "forte",
      `${induction}. The hazard ratio for progression or death with lenalidomide versus cyclophosphamide was 0.66 (p=0.006).`],
    ["forte-pfs2-krd-vs-krd12", "krd12", "progression-free-survival", "pfs2",
      `${transplant}. For second progression-free survival, the hazard ratio with transplant versus twelve cycles was 0.65 (p=0.02).`],
    ["forte-pfs2-krd-vs-kcd", "kcd", "progression-free-survival", "pfs2",
      `${induction}. For second progression-free survival, the hazard ratio with lenalidomide versus cyclophosphamide was 0.68 (p=0.04).`],
    ["forte-os-krd-vs-kcd", "kcd", "overall-survival", "forte",
      `${induction}. The hazard ratio for death with lenalidomide versus cyclophosphamide was 0.65 (p=0.04).`],
    ["forte-os-8y", "kcd", "overall-survival", "forte",
      `${induction}. At eight years, overall survival was 76% with lenalidomide and 68% with cyclophosphamide.`],
    ["forte-maint-pfs-kr-vs-r", "maintenance", "progression-free-survival", "maintenance",
      `${maintenance}. The hazard ratio for progression or death with added carfilzomib versus lenalidomide alone was 0.67 (p=0.02).`],
    ["forte-maint-pfs-mrd-negative", "maintenance", "progression-free-survival", "mrd",
      `${maintenance}. In the subgroup without measurable residual disease, the reported hazard ratio for progression or death with added carfilzomib versus lenalidomide alone was 0.60 (p=0.031).`],
    ["forte-maint-pfs-mrd-positive", "maintenance", "progression-free-survival", "mrd",
      `${maintenance}. In the subgroup with measurable residual disease, the reported hazard ratio for progression or death with added carfilzomib versus lenalidomide alone was 0.46 (p=0.05). The authors described the difference mainly during carfilzomib treatment.`],
    ["forte-second-primary", "allForte", "second-primary", "cancers",
      `In FORTE, a study of carfilzomib-based treatment for transplant-eligible patients with newly diagnosed myeloma, the reported cumulative incidence of second primary cancers was 6%.`],

    ["tb-pfs-hr", "zhang", "progression-free-survival", "zhang",
      `${zhang}. At the final analysis of progression-free survival, the hazard ratio for progression or death with botidotin versus emtansine was 0.39 (95% confidence interval 0.30 to 0.51).`],
    ["tb-pfs-medians", "zhang", "progression-free-survival", "zhang",
      `${zhang}. On blinded central review, median progression-free survival was 11.1 months with botidotin and 4.4 with emtansine.`],
    ["tb-orr", "zhang", "objective-response", "response",
      `${zhang}. Objective response was 76.9% with botidotin (95% confidence interval 70.1 to 82.8%) and 53.0% with emtansine (45.5 to 60.4%).`],
    ["tb-os-hr", "zhang", "overall-survival", "immature",
      `${zhang}. With survival data still immature, the hazard ratio for death with botidotin versus emtansine was 0.62 (95% confidence interval 0.38 to 1.03). The interval crosses no effect.`],
    ["tb-teae-g3", "zhang", "adverse-event", "zhangSafety",
      `${zhang}. Grade 3 or worse events emerging during treatment affected 127 patients (69.8%) with botidotin and 116 (63.7%) with emtansine.`],

    ["aranote-rpfs-high-volume", "highVolume", "radiographic-progression-free-survival", "ara",
      `${aranote}. In the post hoc subgroup of 472 men with high-volume disease by CHAARTED criteria, the hazard ratio for progression on scans or death with darolutamide versus placebo was 0.60 (95% confidence interval 0.44 to 0.80).`],
    ["aranote-rpfs-low-volume", "lowVolume", "radiographic-progression-free-survival", "ara",
      `${aranote}. In the post hoc subgroup of 197 men with low-volume disease by CHAARTED criteria, the hazard ratio for progression on scans or death with darolutamide versus placebo was 0.30 (95% confidence interval 0.15 to 0.60).`],
    ["aranote-rpfs-high-risk", "highRisk", "radiographic-progression-free-survival", "ara",
      `${aranote}. In the post hoc subgroup of 400 men with high-risk disease by LATITUDE criteria, the hazard ratio for progression on scans or death with darolutamide versus placebo was 0.61 (95% confidence interval 0.44 to 0.86).`],
    ["aranote-rpfs-low-risk", "lowRisk", "radiographic-progression-free-survival", "ara",
      `${aranote}. In the post hoc subgroup of 269 men with low-risk disease by LATITUDE criteria, the hazard ratio for progression on scans or death with darolutamide versus placebo was 0.40 (95% confidence interval 0.25 to 0.62).`],

    ["dl05-orr", "lung", "objective-response", "lung",
      `${lung}. Independent review confirmed an objective response in 56.9% of 72 patients (95% confidence interval 44.7 to 68.6%).`],
    ["dl05-pfs", "lung", "progression-free-survival", "lung",
      `${lung}. Median progression-free survival by independent review was 9.9 months (95% confidence interval 7.1 to 16.5).`],
    ["dl05-os", "lung", "overall-survival", "lung",
      `${lung}. Median overall survival was 21.0 months. The 95% confidence interval started at 17.5 months and the upper limit could not be calculated.`],
    ["dl05-drae-g3", "lung", "adverse-event", "lungSafety",
      `${lung}. Drug-related adverse events of grade 3 or higher affected 40 of 72 patients (55.6%).`],
    ["dl05-ild", "lung", "adverse-event", "lungSafety",
      `${lung}. Reviewers attributed interstitial lung disease or pneumonitis to treatment in 9 of 72 patients (12.5%).`],

    ["ocean2-corr-main", "ocean", "objective-response", "ocean",
      `${ocean}. In the main analysis, independent central review confirmed an objective response in 59% (95% confidence interval 45 to 72%).`],
    ["ocean2-corr-adhoc", "ocean", "objective-response", "adHoc",
      `${ocean}. In a later ad hoc analysis, independent central review confirmed an objective response in 61% (95% confidence interval 47 to 74%).`],
    ["ocean2-pfs", "ocean", "progression-free-survival", "ocean",
      `${ocean}. Median progression-free survival was 13.8 months. The 95% confidence interval started at 7.5 months and the upper limit could not be estimated.`],
    ["ocean2-os", "ocean", "overall-survival", "ocean",
      `${ocean}. Median overall survival was 27.9 months (95% confidence interval 14.7 to 30.0).`],
    ["ocean2-teae-g3", "ocean", "adverse-event", "oceanSafety",
      `${ocean}. Grade 3 or worse adverse events emerging during treatment affected 55.6% of participants.`],
    ["ocean2-discontinuation", "ocean", "treatment-discontinuation", "oceanSafety",
      `${ocean}. Adverse events led 9 of 63 patients (14.3%) to stop at least one drug.`],

    ["ivo-tnbc-orr", "shao", "objective-response", "shao",
      `${shao}. Investigators reported an objective response in 80.0% of 35 evaluable patients (95% confidence interval 63.1 to 91.6%).`],
    ["ivo-tnbc-cr", "shao", "complete-response", "shao",
      `${shao}. Of 35 evaluable patients, 2 (5.7%) had a complete response.`],
    ["ivo-tnbc-trae", "shao", "adverse-event", "shaoSafety",
      `${shao}. All 36 patients (100%) experienced a treatment-related adverse event.`],
    ["ivo-tnbc-trae-g3", "shao", "adverse-event", "shaoSafety",
      `${shao}. Grade 3 or worse treatment-related adverse events affected 21 of 36 patients (58.3%).`],
    ["ivo-tnbc-irae", "shao", "adverse-event", "shaoSafety",
      `${shao}. Immune-related adverse events affected 15 of 36 patients (41.7%).`],
    ["ivo-tnbc-irae-g3", "shao", "adverse-event", "shaoSafety",
      `${shao}. Grade 3 or worse immune-related adverse events affected 4 of 36 patients (11.1%).`],

    ["etentamig-orr", "etentamig", "objective-response", "pooled",
      `${pooled}, 66% of 146 patients had an objective response.`],
    ["etentamig-pfs", "etentamig", "progression-free-survival", "pooled",
      `${pooled}, median progression-free survival had not been reached after a median follow-up of 13 months.`],
    ["etentamig-neutropenia-g34", "etentamig", "adverse-event", "pooled",
      `${pooled}, grade 3 or 4 neutropenia affected 38% of 146 patients.`],
    ["etentamig-infection-g34", "etentamig", "adverse-event", "pooled",
      `${pooled}, grade 3 or 4 infection affected 23% of 146 patients.`],
    ["etentamig-crs", "stepUp", "adverse-event", "stepUp",
      `In arm A of Baljevic’s phase 1b study of etentamig in relapsed or refractory myeloma, 30% of 23 patients experienced cytokine release syndrome with modified dexamethasone premedication and one step-up dose.`],
  ],
});
