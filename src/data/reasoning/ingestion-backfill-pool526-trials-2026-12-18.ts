import batch from "../paper-results-fulltext-pool526-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const liver = {
  slice: "hcc-treatment", population: { cancer: "hcc", hccSetting: ["unresectable-first-line"] },
  intervention: ["atezolizumab", "bevacizumab"], comparator: [], comparatorKind: "none",
} as const;
// PORTEC-3, Procedures. Both groups could receive the same boost.
const pelvic = {
  kind: "radiotherapy", id: "pelvic-radiotherapy",
  qualifier: "48.6 Gy in 1.8 Gy fractions with a brachytherapy boost for cervical stromal involvement",
} as const;
const rectalRT = { kind: "radiotherapy", id: "long-course-pelvic-radiotherapy" } as const;
const definitive = { kind: "radiotherapy", id: "definitive-radiotherapy" } as const;
const rectal = {
  slice: "rectal-neoadjuvant", population: { cancer: "colorectal", phase: ["neoadjuvant"], primarySite: ["rectum"] },
  intervention: [rectalRT, "capecitabine", "irinotecan"], comparator: [rectalRT, "capecitabine", "oxaliplatin"],
  comparatorKind: "active", regimen: "capecitabine-irinotecan-radiation-then-xeliri-vs-capecitabine-radiation-then-xelox",
} as const;
const uterus = {
  slice: "gynae-endometrial-cervical",
  population: { cancer: "endometrial", phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["I", "II", "III"] },
  intervention: [pelvic, "cisplatin", "carboplatin", "paclitaxel"], comparator: [pelvic], comparatorKind: "active",
  regimen: "concurrent-cisplatin-then-carboplatin-paclitaxel",
} as const;
// CinClare assigned a different concurrent irinotecan dose in each genotype.
function genotypeDose(qualifier: string) {
  return { ...rectal, intervention: [rectalRT, "capecitabine", { kind: "drug", id: "irinotecan", qualifier }] } as const;
}
const designs = {
  homozygous: genotypeDose("80 mg/m² weekly with radiation"),
  heterozygous: genotypeDose("65 mg/m² weekly with radiation"),
  liver,
  pausea: { ...liver, comparator: liver.intervention, comparatorKind: "active", regimen: "atezolizumab-interruption-vs-no-interruption" },
  pauseb: { ...liver, comparator: liver.intervention, comparatorKind: "active", regimen: "bevacizumab-interruption-vs-no-interruption" },
  rectal,
  response: {
    slice: rectal.slice, population: rectal.population, intervention: [rectalRT, "capecitabine"],
    comparator: [rectalRT, "capecitabine"], comparatorKind: "active", regimen: "pathological-complete-response-vs-residual-disease-across-arms",
  },
  neck: {
    slice: "hnscc-treatment", population: { cancer: "head-and-neck", hnsccPathway: ["definitive-radiotherapy"], hnsccCisplatinFitness: ["eligible"] },
    intervention: ["xevinapant", "cisplatin", definitive], comparator: ["cisplatin", definitive], comparatorKind: "active",
  },
  uterus,
  stage: { ...uterus, population: { ...uterus.population, clinicalStage: ["III"] } },
  mmrd: { ...uterus, population: { ...uterus.population, cancer: "endometrial-mmr-deficient", mismatchRepair: ["deficient"] } },
  pole: { ...uterus, population: { ...uterus.population, cancer: "endometrial-pole-ultramutated" } },
  p53: { ...uterus, population: { ...uterus.population, cancer: "endometrial-p53-abnormal" } },
  nsmp: { ...uterus, population: { ...uterus.population, cancer: "endometrial-nsmp" } },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  selected: "The post hoc analysis excluded patients with fatal adverse events. These figures describe the selected group.",
  pause: "Interruptions were not randomly assigned. The model accounted for treatment duration and permanent discontinuation, but reasons for missed doses were unavailable. These associations cannot establish the safety of a planned break.",
  subpause: "This post hoc comparison groups people by outcomes or treatment duration known only after treatment began. The researchers tested several subgroups without adjusting for multiple comparisons.",
  pcr: "The update repeats the earlier primary result. The regimens differed during and after radiation. A complete response alone cannot show whether people live longer.",
  follow: "The trial was open label and the preoperative regimens differed after radiation too. The log-rank test compares survival curves. The restricted mean test compares average time through the specified horizon.",
  dmfs: "The investigators added this endpoint after designing the trial. It includes deaths without a distant metastasis.",
  geno: "The genotype analysis was exploratory. The dose varied with genotype and separate comparisons within each group cannot establish a difference in treatment effect between groups.",
  response: "Response was assessed after treatment. Differences between responders and other patients could reflect tumour biology and selection for surgery.",
  interim: "The trial stopped for futility at a planned interim analysis. The one-sided primary test asked whether xevinapant improved event-free survival.",
  hierarchy: "The interim result for event-free survival prevented formal testing of overall survival under the planned testing sequence.",
  consistency: "The report describes consistency across subgroups without a verified test of interaction.",
  disposition: "This comparison uses the original assignments. Stopping study treatment differs from discontinuing any component in the safety analysis.",
  safety: "This interim safety analysis groups treated patients by the drug received. Serious events were collected until the end of the study and other events until the end of treatment.",
  long: "The trial was powered for the earlier analysis. Deaths after the specified follow-up window were censored in this update.",
  planned: "This planned subgroup overlaps the full trial population. A comparison within it cannot establish that benefit differs across subgroups.",
  molecular: "The post hoc analysis included only tumours with available test results. Small groups limited precision and prevented formal testing of differences in treatment effect across molecular classes.",
  competing: "Other deaths competed with recurrence. Analyses of the first recurrence also treated recurrences elsewhere as competing events.",
  repeat: "The appendix repeats the earlier safety assessment among patients with follow-up data. It does not measure new toxicity at the later analysis.",
};

const additions = {
  "hcc-treatment": {
    cohorts: [
      { id: "p526-hcc", trial: "imbrave150", description: "IMbrave150 participants with unresectable hepatocellular carcinoma who received atezolizumab and bevacizumab, excluding fatal adverse events", n: 251 },
      { id: "p526-event-early-os", trial: "imbrave150", description: "Time to event under twelve months in the overall survival analysis.", n: 251, containedIn: "p526-hcc" },
      { id: "p526-event-early-pfs", trial: "imbrave150", description: "Time to event under twelve months in the progression-free survival analysis.", n: 251, containedIn: "p526-hcc" },
      { id: "p526-event-late-os", trial: "imbrave150", description: "Time to event of at least twelve months in the overall survival analysis.", containedIn: "p526-hcc" },
      { id: "p526-event-late-pfs", trial: "imbrave150", description: "Time to event of at least twelve months in the progression-free survival analysis.", n: 85, containedIn: "p526-hcc" },
      { id: "p526-duration-early-os", trial: "imbrave150", description: "Treatment duration under twelve months in the overall survival analysis.", n: 149, containedIn: "p526-hcc" },
      { id: "p526-duration-early-pfs", trial: "imbrave150", description: "Treatment duration under twelve months in the progression-free survival analysis.", n: 149, containedIn: "p526-hcc" },
      { id: "p526-duration-late-os", trial: "imbrave150", description: "Treatment duration of at least twelve months in the overall survival analysis.", n: 102, containedIn: "p526-hcc" },
      { id: "p526-duration-late-pfs", trial: "imbrave150", description: "Treatment duration of at least twelve months in the progression-free survival analysis.", n: 102, containedIn: "p526-hcc" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "rectal-neoadjuvant": {
    cohorts: [
      { id: "p526-cinclare", trial: "cinclare", description: "Locally advanced rectal adenocarcinoma in the modified intention-to-treat analysis of CinClare", n: 356 },
      { id: "p526-cinclare-wild", trial: "cinclare", description: "UGT1A1 *1/*1 genotype", n: 266, containedIn: "p526-cinclare" },
      { id: "p526-cinclare-heterozygous", trial: "cinclare", description: "UGT1A1 *1/*28 genotype", n: 90, containedIn: "p526-cinclare" },
      { id: "p526-cinclare-surgery", trial: "cinclare", description: "Patients undergoing surgery with postoperative response assessment.", n: 311, containedIn: "p526-cinclare" },
      { id: "p526-cinclare-cr", trial: "cinclare", description: "Pathological complete response after surgery.", containedIn: "p526-cinclare-surgery" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "hnscc-treatment": {
    cohorts: [
      { id: "p526-trilynx", trial: "trilynx", description: "TrilynX participants with unresected locally advanced squamous cell cancer of the oropharynx (p16-negative), hypopharynx or larynx", n: 730 },
      { id: "p526-trilynx-safety", trial: "trilynx", description: "Treated patients grouped by drug received. Two assigned placebo received xevinapant.", n: 720, containedIn: "p526-trilynx" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "gynae-endometrial-cervical": {
    cohorts: [
      { id: "p526-molecular", trial: "portec-3", description: "Tumours with molecular classification in the ten-year analysis.", n: 411, containedIn: "ft25-portec-eligible" },
      { id: "p526-serous", trial: "portec-3", description: "Serous cancers of stages I to III.", n: 105, containedIn: "ft25-portec-eligible" },
      { id: "p526-portec-p53", trial: "portec-3", description: "Abnormal p53 at the ten-year analysis.", n: 99, containedIn: "p526-molecular" },
      { id: "p526-portec-pole", trial: "portec-3", description: "POLE mutation at the ten-year analysis.", n: 51, containedIn: "p526-molecular" },
      { id: "p526-portec-mmrd", trial: "portec-3", description: "Mismatch repair deficiency at the ten-year analysis.", n: 139, containedIn: "p526-molecular" },
      { id: "p526-portec-nsmp", trial: "portec-3", description: "No specific molecular profile at the ten-year analysis.", n: 122, containedIn: "p526-molecular" },
      { id: "p526-erpositive", trial: "portec-3", description: "Oestrogen receptor-positive tumours without a specific molecular profile.", containedIn: "p526-portec-nsmp" },
      { id: "p526-portec-harms", trial: "portec-3", description: "Participants assessed for toxicity at five years.", containedIn: "ft25-portec-eligible" },
    ],
    // Keep the original claim and limitation ids when the ten-year estimate replaces the first cut.
    bindings: [{
      result: "40921169-all-os-hr", population: uterus.population, endpoint: "overall-survival",
      intervention: [...uterus.intervention], comparator: [...uterus.comparator], comparatorKind: "active", regimen: uterus.regimen,
    }],
    claims: [{
      id: "ft25-portec-os-claim", kind: "effect", situation: uterus.population,
      intervention: [...uterus.intervention], comparator: [...uterus.comparator], regimen: uterus.regimen,
      outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
      statement: "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. At the ten-year update, the adjusted hazard ratio for death with chemotherapy plus pelvic radiotherapy after surgery versus radiotherapy alone was 0.73 (95% CI 0.54 to 0.97).",
      evidence: [{ result: "40921169-all-os-hr", direction: "supports", inference: "randomized-comparison", applicability: {} }],
    }],
    defeaters: [{
      id: "ft25-portec-os-limit", target: { claim: "ft25-portec-os-claim" }, basis: { result: "40921169-all-os-hr" },
      kind: "undercutting", status: "residual",
      statement: "Fewer patients died than planned. The investigators censored events beyond the follow-up window for this analysis.",
    }],
  },
} satisfies SliceAdditions;

const readings = [
  ["40891895-os-median", "liver", "overall-survival", "selected", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, median overall survival among 251 patients was 23.6 months (95% CI 19.2 to 26.2)."],
  ["40891895-pfs-median", "liver", "progression-free-survival", "selected", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, median progression-free survival among 251 patients was 8.34 months (95% CI 6.74 to 9.66)."],
  ["40891895-atez-os-any", "pausea", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 1.57 (95% CI 0.9 to 2.73) comparing any temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-atez-os-early", "pausea", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 1.35 (95% CI 0.73 to 2.47) comparing early interruption of atezolizumab with no interruption of that drug."],
  ["40891895-atez-os-late", "pausea", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 1.89 (95% CI 0.72 to 4.96) comparing late interruption of atezolizumab with no interruption of that drug."],
  ["40891895-atez-os-short", "pausea", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 2.09 (95% CI 1.07 to 4.07) comparing interruption for up to two cycles of atezolizumab with no interruption of that drug."],
  ["40891895-atez-os-long", "pausea", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 1.26 (95% CI 0.55 to 2.9) comparing interruption for more than two cycles of atezolizumab with no interruption of that drug."],
  ["40891895-beva-os-any", "pauseb", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 0.5 (95% CI 0.16 to 1.53) comparing any temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-beva-os-early", "pauseb", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 0.28 (95% CI 0.07 to 1.21) comparing early interruption of bevacizumab with no interruption of that drug."],
  ["40891895-beva-os-late", "pauseb", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 1.67 (95% CI 0.63 to 4.37) comparing late interruption of bevacizumab with no interruption of that drug."],
  ["40891895-beva-os-short", "pauseb", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 1.62 (95% CI 0.56 to 4.72) comparing interruption for up to two cycles of bevacizumab with no interruption of that drug."],
  ["40891895-beva-os-long", "pauseb", "overall-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival was 3.6 (95% CI 0.1 to 5.38) comparing interruption for more than two cycles of bevacizumab with no interruption of that drug."],
  ["40891895-atez-pfs-any", "pausea", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.56 (95% CI 0.34 to 0.92) comparing any temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-atez-pfs-early", "pausea", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.56 (95% CI 0.27 to 1.15) comparing early interruption of atezolizumab with no interruption of that drug."],
  ["40891895-atez-pfs-late", "pausea", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.57 (95% CI 0.29 to 1.09) comparing late interruption of atezolizumab with no interruption of that drug."],
  ["40891895-atez-pfs-short", "pausea", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.59 (95% CI 0.28 to 1.26) comparing interruption for up to two cycles of atezolizumab with no interruption of that drug."],
  ["40891895-atez-pfs-long", "pausea", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.55 (95% CI 0.29 to 1.04) comparing interruption for more than two cycles of atezolizumab with no interruption of that drug."],
  ["40891895-beva-pfs-any", "pauseb", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.61 (95% CI 0.39 to 0.94) comparing any temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-beva-pfs-early", "pauseb", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.61 (95% CI 0.37 to 1.02) comparing early interruption of bevacizumab with no interruption of that drug."],
  ["40891895-beva-pfs-late", "pauseb", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival was 0.6 (95% CI 0.29 to 1.27) comparing late interruption of bevacizumab with no interruption of that drug."],
  ["40891895-beva-pfs-short", "pauseb", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival in 251 patients was 0.46 (P = 0.138) comparing interruption for up to two cycles of bevacizumab with no interruption of that drug."],
  ["40891895-beva-pfs-long", "pauseb", "progression-free-survival", "pause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival in 251 patients was 0.67 (P = 0.096) comparing interruption for more than two cycles of bevacizumab with no interruption of that drug."],
  ["40891895-event-early-os-atez", "pausea", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for time to event under twelve months was 1.23 (95% CI 0.63 to 2.39) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-event-early-os-beva", "pauseb", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for time to event under twelve months was 0.31 (95% CI 0.08 to 1.28) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-event-early-pfs-atez", "pausea", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for time to event under twelve months was 0.5 (95% CI 0.27 to 0.93) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-event-early-pfs-beva", "pauseb", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for time to event under twelve months was 0.54 (95% CI 0.32 to 0.91) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-event-late-os-atez", "pausea", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for time to event of at least twelve months was 1.72 (95% CI 0.74 to 3.99) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-event-late-os-beva", "pauseb", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for time to event of at least twelve months was 0.67 (95% CI 0.16 to 2.86) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-event-late-pfs-atez", "pausea", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for time to event of at least twelve months was 0.63 (95% CI 0.32 to 1.23) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-event-late-pfs-beva", "pauseb", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for time to event of at least twelve months was 0.83 (95% CI 0.4 to 1.73) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-duration-early-os-atez", "pausea", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for treatment duration under twelve months was 0.57 (95% CI 0.19 to 1.76) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-duration-early-os-beva", "pauseb", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for treatment duration under twelve months was 0.8 (95% CI 0.46 to 1.41) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-duration-early-pfs-atez", "pausea", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for treatment duration under twelve months was 0.52 (95% CI 0.28 to 0.98) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-duration-early-pfs-beva", "pauseb", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for treatment duration under twelve months was 0.52 (95% CI 0.28 to 0.95) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-duration-late-os-atez", "pausea", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for treatment duration of at least twelve months was 2.32 (95% CI 0.71 to 7.62) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-duration-late-os-beva", "pauseb", "overall-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for overall survival for treatment duration of at least twelve months was 0.64 (95% CI 0.18 to 2.29) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40891895-duration-late-pfs-atez", "pausea", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for treatment duration of at least twelve months was 0.89 (95% CI 0.37 to 2.15) comparing temporary interruption of atezolizumab with no interruption of that drug."],
  ["40891895-duration-late-pfs-beva", "pauseb", "progression-free-survival", "subpause", "In the IMbrave150 analysis of first-line atezolizumab and bevacizumab for unresectable liver cancer, the hazard ratio for progression-free survival for treatment duration of at least twelve months was 0.63 (95% CI 0.3 to 1.35) comparing temporary interruption of bevacizumab with no interruption of that drug."],
  ["40899645-pcr", "rectal", "pathologic-complete-response", "pcr", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, 53 of 178 versus 27 of 178 had a pathological complete response."],
  ["40899645-pcr-rr", "rectal", "pathologic-complete-response", "pcr", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the risk ratio for pathological complete response was 1.96 (95% CI 1.30 to 2.97)."],
  ["40899645-all-lc-hr", "rectal", "local-treatment-success", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the hazard ratio for pelvic failure was 0.666 (95% CI 0.253 to 1.749)."],
  ["40899645-all-lc-5y", "rectal", "local-treatment-success", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, five-year local control was 95.6% versus 93.9% in groups of 178 each."],
  ["40899645-all-lc-rmst", "rectal", "local-treatment-success", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the test of restricted mean time for local control over five years gave P = 0.175."],
  ["40899645-all-dmfs-hr", "rectal", "distant-disease-free-survival", "dmfs", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the hazard ratio for distant metastasis-free survival was 0.708 (95% CI 0.437 to 1.149)."],
  ["40899645-all-dmfs-5y", "rectal", "distant-disease-free-survival", "dmfs", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, five-year distant metastasis-free survival was 83.9% versus 77.9% in groups of 178 each."],
  ["40899645-all-dmfs-rmst", "rectal", "distant-disease-free-survival", "dmfs", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the test of restricted mean time for distant metastasis-free survival over five years gave P = 0.073."],
  ["40899645-all-dfs-hr", "rectal", "disease-free-survival", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the hazard ratio for disease-free survival was 0.71 (95% CI 0.472 to 1.067)."],
  ["40899645-all-dfs-5y", "rectal", "disease-free-survival", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, five-year disease-free survival was 77.7% versus 70.6% in groups of 178 each."],
  ["40899645-all-dfs-rmst", "rectal", "disease-free-survival", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the test of restricted mean time for disease-free survival over five years gave P = 0.021."],
  ["40899645-all-os-hr", "rectal", "overall-survival", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the hazard ratio for overall survival was 0.726 (95% CI 0.46 to 1.146)."],
  ["40899645-all-os-5y", "rectal", "overall-survival", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, five-year overall survival was 82.9% versus 76.1% in groups of 178 each."],
  ["40899645-all-os-rmst", "rectal", "overall-survival", "follow", "CinClare enrolled 360 people with locally advanced rectal cancer and analysed 356. With versus without irinotecan in preoperative chemoradiotherapy, the test of restricted mean time for overall survival over five years gave P = 0.050."],
  ["40899645-wild-ae", "homozygous", "adverse-event", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, grade 3 or 4 adverse events occurred in 49 of 133 versus 9 of 133."],
  ["40899645-wild-lc-hr", "homozygous", "local-treatment-success", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for pelvic failure was 0.358 (95% CI 0.095 to 1.35)."],
  ["40899645-wild-lc-5y", "homozygous", "local-treatment-success", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year local control was 97.4% versus 93.6% in groups of 133 each."],
  ["40899645-wild-dmfs-hr", "homozygous", "distant-disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for distant metastasis-free survival was 0.525 (95% CI 0.294 to 0.94)."],
  ["40899645-wild-dmfs-5y", "homozygous", "distant-disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year distant metastasis-free survival was 87.1% versus 75.4% in groups of 133 each."],
  ["40899645-wild-dfs-hr", "homozygous", "disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for disease-free survival was 0.57 (95% CI 0.351 to 0.925)."],
  ["40899645-wild-dfs-5y", "homozygous", "disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year disease-free survival was 81.1% versus 68.3% in groups of 133 each."],
  ["40899645-wild-os-hr", "homozygous", "overall-survival", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for overall survival was 0.566 (95% CI 0.327 to 0.98)."],
  ["40899645-wild-os-5y", "homozygous", "overall-survival", "geno", "In the CinClare UGT1A1 *1/*1 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year overall survival was 87.0% versus 74.5% in groups of 133 each."],
  ["40899645-heterozygous-ae", "heterozygous", "adverse-event", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, grade 3 or 4 adverse events occurred in 19 of 45 versus 2 of 45."],
  ["40899645-heterozygous-lc-hr", "heterozygous", "local-treatment-success", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for pelvic failure was 1.993 (95% CI 0.365 to 10.884)."],
  ["40899645-heterozygous-lc-5y", "heterozygous", "local-treatment-success", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year local control was 90.5% versus 95.1% in groups of 45 each."],
  ["40899645-heterozygous-dmfs-hr", "heterozygous", "distant-disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for distant metastasis-free survival was 1.575 (95% CI 0.61 to 4.065)."],
  ["40899645-heterozygous-dmfs-5y", "heterozygous", "distant-disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year distant metastasis-free survival was 74.9% versus 85.6% in groups of 45 each."],
  ["40899645-heterozygous-dfs-hr", "heterozygous", "disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for disease-free survival was 1.287 (95% CI 0.584 to 2.836)."],
  ["40899645-heterozygous-dfs-5y", "heterozygous", "disease-free-survival", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year disease-free survival was 67.7% versus 77.2% in groups of 45 each."],
  ["40899645-heterozygous-os-hr", "heterozygous", "overall-survival", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, the hazard ratio for overall survival was 1.361 (95% CI 0.573 to 3.233)."],
  ["40899645-heterozygous-os-5y", "heterozygous", "overall-survival", "geno", "In the CinClare UGT1A1 *1/*28 subgroup with locally advanced rectal cancer, comparing preoperative chemoradiotherapy with and without irinotecan, five-year overall survival was 70.9% versus 80.2% in groups of 45 each."],
  ["40899645-response-0", "response", "disease-free-survival", "response", "Among 311 CinClare patients who had surgery for locally advanced rectal cancer after chemoradiotherapy, five-year disease-free survival was 89.6% with a pathological complete response versus 72.5% without one."],
  ["40899645-response-test-0", "response", "disease-free-survival", "response", "Among 311 CinClare patients who had surgery for locally advanced rectal cancer after chemoradiotherapy, the comparison of disease-free survival curves by pathological complete response gave P = 0.003."],
  ["40899645-responders-0", "rectal", "disease-free-survival", "response", "In CinClare patients with a pathological complete response after chemoradiotherapy for locally advanced rectal cancer, five-year disease-free survival was 90.2% among 53 assigned irinotecan versus 88.6% among 27 controls."],
  ["40899645-response-1", "response", "overall-survival", "response", "Among 311 CinClare patients who had surgery for locally advanced rectal cancer after chemoradiotherapy, five-year overall survival was 94.4% with a pathological complete response versus 78.6% without one."],
  ["40899645-response-test-1", "response", "overall-survival", "response", "Among 311 CinClare patients who had surgery for locally advanced rectal cancer after chemoradiotherapy, the comparison of overall survival curves by pathological complete response gave P = 0.004."],
  ["40899645-responders-1", "rectal", "overall-survival", "response", "In CinClare patients with a pathological complete response after chemoradiotherapy for locally advanced rectal cancer, five-year overall survival was 93.9% among 53 assigned irinotecan versus 95.2% among 27 controls."],
  ["40902136-efs-hr", "neck", "event-free-survival", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, the interim hazard ratio for independently reviewed event-free survival was 1.33 (95% CI 1.05 to 1.67)."],
  ["40902136-efs-median", "neck", "event-free-survival", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, median independently reviewed event-free survival was 19.4 months versus 33.1 months among 730 randomised patients."],
  ["40902136-investigator-hr", "neck", "event-free-survival", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, the interim hazard ratio for investigator-assessed event-free survival was 1.35 (95% CI 1.07 to 1.7)."],
  ["40902136-investigator-median", "neck", "event-free-survival", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, median investigator-assessed event-free survival was 17.6 months versus a median that was not reached among 730 randomised patients."],
  ["40902136-pfs-hr", "neck", "progression-free-survival", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, the interim hazard ratio for progression-free survival was 1.24 (95% CI 0.97 to 1.57)."],
  ["40902136-pfs-median", "neck", "progression-free-survival", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, median progression-free survival was 26.8 months versus 33.1 months among 730 randomised patients."],
  ["40902136-os-hr", "neck", "overall-survival", "hierarchy", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, the interim hazard ratio for overall survival was 1.39 (95% CI 1.04 to 1.86)."],
  ["40902136-os-median", "neck", "overall-survival", "hierarchy", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, median overall survival was not reached in either group among 730 randomised patients."],
  ["40902136-efs-consistency", "neck", "event-free-survival", "consistency", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, the authors described consistent event-free survival results across prespecified subgroups."],
  ["40902136-orr", "neck", "objective-response", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, overall response at twelve months was reported in 73.6% of 364 versus 77.9% of 366."],
  ["40902136-cr", "neck", "complete-response", "interim", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, complete response at twelve months was reported in 194 of 364 versus 222 of 366."],
  ["40902136-stop", "neck", "treatment-discontinuation", "disposition", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, study treatment discontinuation was reported in 117 of 364 versus 62 of 366."],
  ["40902136-stop-ae", "neck", "treatment-discontinuation", "disposition", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, study treatment discontinuation due to adverse events was reported in 65 of 364 versus 29 of 366."],
  ["40902136-safety-2", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, any treatment-emergent adverse event was reported in 362 of 364 versus 351 of 356 treated patients."],
  ["40902136-safety-3", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, a grade 3 or worse adverse event was reported in 320 of 364 versus 286 of 356 treated patients."],
  ["40902136-safety-4", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, a grade 4 or worse adverse event was reported in 117 of 364 versus 71 of 356 treated patients."],
  ["40902136-safety-5", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, a serious adverse event was reported in 194 of 364 versus 129 of 356 treated patients."],
  ["40902136-safety-6", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, dose reduction due to adverse events was reported in 87 of 364 versus 62 of 356 treated patients."],
  ["40902136-safety-7", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, reduction of xevinapant or placebo due to adverse events was reported in 34 of 364 versus 17 of 356 treated patients."],
  ["40902136-safety-8", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, chemotherapy reduction due to adverse events was reported in 65 of 364 versus 52 of 356 treated patients."],
  ["40902136-safety-9", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, radiotherapy reduction due to adverse events was reported in 0 of 364 versus 0 of 356 treated patients."],
  ["40902136-safety-10", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, treatment interruption due to adverse events was reported in 260 of 364 versus 208 of 356 treated patients."],
  ["40902136-safety-11", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, interruption of xevinapant or placebo due to adverse events was reported in 206 of 364 versus 147 of 356 treated patients."],
  ["40902136-safety-12", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, chemotherapy interruption due to adverse events was reported in 153 of 364 versus 121 of 356 treated patients."],
  ["40902136-safety-13", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, radiotherapy interruption due to adverse events was reported in 84 of 364 versus 68 of 356 treated patients."],
  ["40902136-safety-14", "neck", "treatment-discontinuation", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, permanent discontinuation of any treatment component due to adverse events was reported in 139 of 364 versus 87 of 356 treated patients."],
  ["40902136-safety-15", "neck", "treatment-discontinuation", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, discontinuation of xevinapant or placebo due to adverse events was reported in 71 of 364 versus 30 of 356 treated patients."],
  ["40902136-safety-16", "neck", "treatment-discontinuation", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, chemotherapy discontinuation due to adverse events was reported in 106 of 364 versus 76 of 356 treated patients."],
  ["40902136-safety-17", "neck", "treatment-discontinuation", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, radiotherapy discontinuation due to adverse events was reported in 19 of 364 versus 9 of 356 treated patients."],
  ["40902136-safety-18", "neck", "adverse-event", "safety", "In TrilynX for unresected locally advanced head and neck cancer, with xevinapant versus placebo added to chemoradiotherapy, a fatal treatment-emergent adverse event was reported in 22 of 364 versus 13 of 356 treated patients."],
  ["40921169-all-os-10y", "uterus", "overall-survival", "long", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, ten-year overall survival was 74.4% (95% CI 69.8 to 79.4) versus 67.3% (95% CI 62.3 to 72.7)."],
  ["40921169-all-rfs-hr", "uterus", "recurrence-free-survival", "long", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, the adjusted hazard ratio for recurrence-free survival was 0.74 (95% CI 0.56 to 0.98)."],
  ["40921169-all-rfs-10y", "uterus", "recurrence-free-survival", "long", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, ten-year recurrence-free survival was 72.8% (95% CI 67.2 to 77.6) versus 67.4% (95% CI 61.7 to 72.4)."],
  ["40921169-iii-os-hr", "stage", "overall-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (stage III), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for overall survival was 0.66 (95% CI 0.45 to 0.97)."],
  ["40921169-iii-os-10y", "stage", "overall-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (stage III), with chemotherapy plus pelvic radiation versus radiation alone, ten-year overall survival was 69.5% (95% CI 62.4 to 77.4) versus 56.1% (95% CI 48.3 to 65.3)."],
  ["40921169-iii-rfs-hr", "stage", "recurrence-free-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (stage III), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for recurrence-free survival was 0.65 (95% CI 0.45 to 0.93)."],
  ["40921169-iii-rfs-10y", "stage", "recurrence-free-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (stage III), with chemotherapy plus pelvic radiation versus radiation alone, ten-year recurrence-free survival was 67% (95% CI 58.3 to 74.2) versus 55.5% (95% CI 46.5 to 63.5)."],
  ["40921169-serous-os-hr", "uterus", "overall-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (serous histology), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for overall survival was 0.55 (95% CI 0.31 to 0.98)."],
  ["40921169-serous-os-10y", "uterus", "overall-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (serous histology), with chemotherapy plus pelvic radiation versus radiation alone, ten-year overall survival was 57.1% (95% CI 45 to 72.5) versus 41.8% (95% CI 30.3 to 57.8)."],
  ["40921169-serous-rfs-hr", "uterus", "recurrence-free-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (serous histology), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for recurrence-free survival was 0.47 (95% CI 0.26 to 0.86)."],
  ["40921169-serous-rfs-10y", "uterus", "recurrence-free-survival", "planned", "In PORTEC-3 for high-risk endometrial cancer after surgery (serous histology), with chemotherapy plus pelvic radiation versus radiation alone, ten-year recurrence-free survival was 56.4% (95% CI 41.9 to 68.5) versus 46% (95% CI 32.5 to 58.6)."],
  ["40921169-p53-os-hr", "p53", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (abnormal p53), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for overall survival was 0.52 (95% CI 0.3 to 0.91)."],
  ["40921169-p53-os-10y", "p53", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (abnormal p53), with chemotherapy plus pelvic radiation versus radiation alone, ten-year overall survival was 52.7% (95% CI 40.8 to 68.1) versus 36.6% (95% CI 25 to 53.7)."],
  ["40921169-p53-rfs-hr", "p53", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (abnormal p53), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for recurrence-free survival was 0.42 (95% CI 0.24 to 0.74)."],
  ["40921169-p53-rfs-10y", "p53", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (abnormal p53), with chemotherapy plus pelvic radiation versus radiation alone, ten-year recurrence-free survival was 52.6% (95% CI 38.3 to 65) versus 37% (95% CI 23.7 to 50.2)."],
  ["40921169-pole-os-test", "pole", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (POLE mutation), with chemotherapy plus pelvic radiation versus radiation alone, the log-rank test for overall survival gave P = 0.4 in 51 women."],
  ["40921169-pole-os-10y", "pole", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (POLE mutation), with chemotherapy plus pelvic radiation versus radiation alone, ten-year overall survival was 100% (95% CI 100 to 100) versus 96.4% (95% CI 89.8 to 100)."],
  ["40921169-pole-rfs-test", "pole", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (POLE mutation), with chemotherapy plus pelvic radiation versus radiation alone, the log-rank test for recurrence-free survival gave P = 0.4 in 51 women."],
  ["40921169-pole-rfs-10y", "pole", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (POLE mutation), with chemotherapy plus pelvic radiation versus radiation alone, ten-year recurrence-free survival was 100% (95% CI 100 to 100) versus 96.4% (95% CI 77.2 to 99.5)."],
  ["40921169-mmrd-os-hr", "mmrd", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (mismatch repair deficiency), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for overall survival was 1.34 (95% CI 0.71 to 2.55)."],
  ["40921169-mmrd-os-10y", "mmrd", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (mismatch repair deficiency), with chemotherapy plus pelvic radiation versus radiation alone, ten-year overall survival was 68.7% (95% CI 58.1 to 81.2) versus 74.4% (95% CI 64.4 to 86)."],
  ["40921169-mmrd-rfs-hr", "mmrd", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (mismatch repair deficiency), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for recurrence-free survival was 1.13 (95% CI 0.59 to 2.15)."],
  ["40921169-mmrd-rfs-10y", "mmrd", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (mismatch repair deficiency), with chemotherapy plus pelvic radiation versus radiation alone, ten-year recurrence-free survival was 72.9% (95% CI 59.1 to 82.7) versus 76.4% (95% CI 63.4 to 85.3)."],
  ["40921169-nsmp-os-hr", "nsmp", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (no specific molecular profile), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for overall survival was 0.6 (95% CI 0.27 to 1.32)."],
  ["40921169-nsmp-os-10y", "nsmp", "overall-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (no specific molecular profile), with chemotherapy plus pelvic radiation versus radiation alone, ten-year overall survival was 81.2% (95% CI 72.1 to 91.4) versus 74.1% (95% CI 63.2 to 86.8)."],
  ["40921169-nsmp-rfs-hr", "nsmp", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (no specific molecular profile), with chemotherapy plus pelvic radiation versus radiation alone, the adjusted hazard ratio for recurrence-free survival was 0.61 (95% CI 0.33 to 1.15)."],
  ["40921169-nsmp-rfs-10y", "nsmp", "recurrence-free-survival", "molecular", "In PORTEC-3 for high-risk endometrial cancer after surgery (no specific molecular profile), with chemotherapy plus pelvic radiation versus radiation alone, ten-year recurrence-free survival was 72.8% (95% CI 59 to 82.6) versus 61.7% (95% CI 47 to 73.4)."],
  ["40921169-classified-0", "uterus", "overall-survival", "molecular", "Among 411 PORTEC-3 patients with molecularly classified high-risk endometrial cancer, the adjusted hazard ratio for overall survival with chemotherapy plus pelvic radiation after surgery versus radiation alone was 0.72 (95% CI 0.5 to 1.04)."],
  ["40921169-classified-1", "uterus", "recurrence-free-survival", "molecular", "Among 411 PORTEC-3 patients with molecularly classified high-risk endometrial cancer, the adjusted hazard ratio for recurrence-free survival with chemotherapy plus pelvic radiation after surgery versus radiation alone was 0.64 (95% CI 0.45 to 0.91)."],
  ["40921169-erpos-0", "nsmp", "overall-survival", "molecular", "Among women with oestrogen receptor-positive high-risk endometrial cancer without a specific molecular profile in PORTEC-3, with chemotherapy plus pelvic radiation after surgery versus radiation alone, ten-year overall survival was 81.8% in 58 women versus 82.3% in 46 women."],
  ["40921169-erpos-test-0", "nsmp", "overall-survival", "molecular", "Among women with oestrogen receptor-positive high-risk endometrial cancer without a specific molecular profile in PORTEC-3, with chemotherapy plus pelvic radiation after surgery versus radiation alone, the log-rank test for overall survival gave P = 1."],
  ["40921169-erpos-1", "nsmp", "recurrence-free-survival", "molecular", "Among women with oestrogen receptor-positive high-risk endometrial cancer without a specific molecular profile in PORTEC-3, with chemotherapy plus pelvic radiation after surgery versus radiation alone, ten-year recurrence-free survival was 75.6% in 58 women versus 67.3% in 46 women."],
  ["40921169-erpos-test-1", "nsmp", "recurrence-free-survival", "molecular", "Among women with oestrogen receptor-positive high-risk endometrial cancer without a specific molecular profile in PORTEC-3, with chemotherapy plus pelvic radiation after surgery versus radiation alone, the log-rank test for recurrence-free survival gave P = 0.4."],
  ["40921169-site-0", "uterus", "local-recurrence", "competing", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, the hazard ratio for vaginal recurrence as first recurrence was 2 (95% CI 0.18 to 22.02)."],
  ["40921169-site-1", "uterus", "locoregional-recurrence", "competing", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, the hazard ratio for pelvic recurrence as first recurrence was 0.6 (95% CI 0.14 to 2.5)."],
  ["40921169-site-2", "uterus", "distant-metastasis", "competing", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, the hazard ratio for distant recurrence as first recurrence was 0.8 (95% CI 0.6 to 1.07)."],
  ["40921169-site-3", "uterus", "local-recurrence", "competing", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, the hazard ratio for vaginal recurrence at any time was 1.12 (95% CI 0.43 to 2.9)."],
  ["40921169-site-4", "uterus", "locoregional-recurrence", "competing", "PORTEC-3 randomised 686 women with high-risk endometrial cancer and analysed 660. With chemotherapy added to pelvic radiation after surgery versus radiation alone, the hazard ratio for pelvic recurrence at any time was 0.61 (95% CI 0.36 to 1.02)."],
  ["40921169-five-year-toxicity", "uterus", "adverse-event", "repeat", "In PORTEC-3 for high-risk endometrial cancer, 17 of 201 women given chemoradiotherapy after surgery versus 10 of 187 given radiation alone reported grade 3 or 4 adverse events at 60 months."],
] as const;

export const pool526 = definePool({
  pool: 526, results: batch, additions, designs, limits, readings,
  rules: {
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      // Serous histology crosses molecular classes and has no dedicated situation here.
      // Describe the estimates in that stratum without generalising to all high-risk disease.
      if (r.subgroup?.definition === "serous histology") return "rate";
      if (c.design.slice === "hcc-treatment" || r.groupBasis === "observed-outcome" ||
          r.subgroup?.formedAt === "after-randomization" || r.kind === "effect-modification-claim" ||
          r.kind === "landmark-rate" || r.kind === "median-time-to-event" || r.kind === "reported-percentage" ||
          r.kind === "observed-proportion") return "rate";
      return DEFAULT_RULES.kind(r, c);
    },
    inference(r, c) {
      if (c.design === designs.liver) return "single-arm";
      if (c.design.slice === "hcc-treatment") return "observational-comparison";
      if (r.groupBasis === "observed-outcome") return "prognostic-association";
      if (r.subgroup?.formedAt === "after-randomization" || r.kind === "effect-modification-claim") return "rate-description";
      return DEFAULT_RULES.inference(r, c);
    },
    uncontrolled: {
      when: (_, c) => c.design === designs.liver,
      note: "Only people who received the combination were included.",
    },
  },
});
