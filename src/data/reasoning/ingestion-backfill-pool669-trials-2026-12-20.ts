import batch from "../paper-results-fulltext-pool669-trials-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  cobrim: {
    slice: "melanoma-io",
    population: {
      cancer: "melanoma",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-first-line"],
      brafV600: ["mutant"],
    },
    intervention: ["cobimetinib", "vemurafenib"],
    comparator: ["vemurafenib"],
    comparatorKind: "active",
  },
  neocrtec: {
    slice: "oesophageal-treatment",
    population: {
      cancer: "esophageal",
      phase: ["neoadjuvant"],
      resectability: ["resectable"],
      oesophagealHistology: ["squamous"],
    },
    intervention: [
      "vinorelbine",
      "cisplatin",
      { kind: "radiotherapy", id: "preoperative-radiotherapy" },
      { kind: "procedure", id: "resection" },
    ],
    comparator: [{ kind: "procedure", id: "resection" }],
    comparatorKind: "active",
  },
  neocrtecSingle: {
    slice: "oesophageal-treatment",
    population: {
      cancer: "esophageal",
      phase: ["neoadjuvant"],
      resectability: ["resectable"],
      oesophagealHistology: ["squamous"],
    },
    intervention: [
      "vinorelbine",
      "cisplatin",
      { kind: "radiotherapy", id: "preoperative-radiotherapy" },
    ],
    comparator: [],
    comparatorKind: "none",
  },
  portc: {
    slice: "nsclc-resected",
    population: {
      cancer: "nsclc",
      phase: ["adjuvant-after-primary-surgery"],
      lungStage: ["IIIA"],
      adjuvantChemotherapy: ["given"],
    },
    intervention: [{ kind: "radiotherapy", id: "postoperative-radiotherapy" }],
    comparator: [],
    comparatorKind: "observation",
  },
  portcSingle: {
    slice: "nsclc-resected",
    population: {
      cancer: "nsclc",
      phase: ["adjuvant-after-primary-surgery"],
      lungStage: ["IIIA"],
      adjuvantChemotherapy: ["given"],
    },
    intervention: [{ kind: "radiotherapy", id: "postoperative-radiotherapy" }],
    comparator: [],
    comparatorKind: "none",
  },
  ly01008: {
    slice: "metastatic-nsclc",
    population: {
      cancer: "nsclc",
      clinicalStage: ["III", "IV"],
      phase: ["metastatic-first-line"],
      nsclcHistology: ["non-squamous"],
    },
    intervention: [
      { kind: "drug", id: "bevacizumab", qualifier: "ly01008-biosimilar" },
      "paclitaxel",
      "carboplatin",
    ],
    comparator: [
      { kind: "drug", id: "bevacizumab", qualifier: "reference" },
      "paclitaxel",
      "carboplatin",
    ],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "melanoma-io": {
    cohorts: [
      {
        id: "p669-cobrim-itt",
        description: "coBRIM, previously untreated unresectable stage IIIC or IV BRAF V600-mutated melanoma, randomised ITT population",
        trial: "cobrim",
        n: 495,
      },
      {
        id: "p669-cobrim-safety",
        description: "coBRIM, safety population receiving at least one dose of study treatment",
        trial: "cobrim",
        n: 493,
        containedIn: "p669-cobrim-itt",
      },
      {
        id: "p669-cobrim-cobi-arm",
        description: "coBRIM, cobimetinib plus vemurafenib arm",
        trial: "cobrim",
        n: 247,
        containedIn: "p669-cobrim-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      {
        id: "p669-neocrtec-itt",
        description: "NEOCRTEC5010, locally advanced thoracic oesophageal squamous cell carcinoma, randomised ITT population",
        trial: "neocrtec5010",
        n: 451,
      },
      {
        id: "p669-neocrtec-r0",
        description: "NEOCRTEC5010, patients who underwent R0 resection",
        trial: "neocrtec5010",
        n: 389,
        containedIn: "p669-neocrtec-itt",
      },
      {
        id: "p669-neocrtec-ncrt-safety",
        description: "NEOCRTEC5010, neoadjuvant chemoradiotherapy safety population",
        trial: "neocrtec5010",
        n: 223,
        containedIn: "p669-neocrtec-itt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "nsclc-resected": {
    cohorts: [
      {
        id: "p669-portc-mitt",
        description: "PORT-C, completely resected pIIIA-N2 NSCLC after adjuvant chemotherapy, eligible modified intent-to-treat population",
        trial: "port-c",
        n: 364,
      },
      {
        id: "p669-portc-pp",
        description: "PORT-C, protocol-adherent per-protocol population",
        trial: "port-c",
        n: 310,
        containedIn: "p669-portc-mitt",
      },
      {
        id: "p669-portc-at",
        description: "PORT-C, eligible patients who received postoperative radiotherapy (as-treated safety population)",
        trial: "port-c",
        n: 150,
        containedIn: "p669-portc-mitt",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p669-ly01008-rand",
        description: "LY01008 phase III trial, unresectable, metastatic, or recurrent non-squamous NSCLC, randomised population",
        trial: "ly01008-nsclc-phase3",
        n: 649,
      },
      {
        id: "p669-ly01008-safety",
        description: "LY01008 phase III trial, safety set",
        trial: "ly01008-nsclc-phase3",
        n: 648,
        containedIn: "p669-ly01008-rand",
      },
      {
        id: "p669-ly01008-fas",
        description: "LY01008 phase III trial, full analysis set with post-baseline response evaluation",
        trial: "ly01008-nsclc-phase3",
        n: 589,
        containedIn: "p669-ly01008-safety",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool669 = definePool({
  pool: 669,
  results: batch,
  designs,
  rules: {
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (r.analysis === "exploratory" || r.analysisSet === "per-protocol" || r.cohort === "p669-cobrim-cobi-arm") return "rate";
      if (r.kind === "relative-effect" && r.analysis === "primary") return "effect";
      if (r.id === "34160577-dfs-hr" || r.id === "34165501-os-mitt-hr" || r.id === "34165501-lrfs-mitt-hr" || r.id === "34165501-dmfs-mitt-hr") return "effect";
      return "rate";
    },
    inference: (r) => {
      if (r.cohort === "p669-neocrtec-ncrt-safety" || r.cohort === "p669-portc-at") return "single-arm";
      if (r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.cohort === "p669-neocrtec-ncrt-safety" || r.cohort === "p669-portc-at",
      note: "These toxicity rates were reported only for the treated arm without a concurrent control comparison. ",
    },
  },
  additions,
  readings: [
    // coBRIM (34158360)
    [
      "34158360-os-median",
      "cobrim",
      "overall-survival",
      "Extended follow-up analysis without a formal hypothesis test in this report; crossover from placebo plus vemurafenib to cobimetinib plus vemurafenib and post-progression therapies may confound survival.",
      "In coBRIM, for previously untreated BRAF V600-mutated unresectable stage IIIC or IV melanoma, median overall survival was 22.5 months (95% CI 20.3 to 28.8) with cobimetinib plus vemurafenib versus 17.4 months (95% CI 15.0 to 19.8) with placebo plus vemurafenib.",
    ],
    [
      "34158360-os-5yr",
      "cobrim",
      "overall-survival",
      "Descriptive 5-year landmark estimate from extended follow-up; crossover to cobimetinib plus vemurafenib and post-progression therapies may confound overall survival.",
      "In coBRIM, for previously untreated BRAF V600-mutated unresectable stage IIIC or IV melanoma, 5-year overall survival was 31% (95% CI 25 to 37) with cobimetinib plus vemurafenib versus 26% (95% CI 20 to 32) with placebo plus vemurafenib.",
    ],
    [
      "34158360-pfs-median",
      "cobrim",
      "progression-free-survival",
      "Investigator-assessed extended follow-up estimate without a formal hypothesis test in this report.",
      "In coBRIM, for previously untreated BRAF V600-mutated unresectable stage IIIC or IV melanoma, median investigator-assessed progression-free survival was 12.6 months (95% CI 9.5 to 14.8) with cobimetinib plus vemurafenib versus 7.2 months (95% CI 5.6 to 7.5) with placebo plus vemurafenib.",
    ],
    [
      "34158360-pfs-5yr",
      "cobrim",
      "progression-free-survival",
      "Descriptive 5-year landmark estimate from extended follow-up.",
      "In coBRIM, for previously untreated BRAF V600-mutated unresectable stage IIIC or IV melanoma, 5-year investigator-assessed progression-free survival was 14% (95% CI 9 to 19) with cobimetinib plus vemurafenib versus 10% (95% CI 6 to 14) with placebo plus vemurafenib.",
    ],
    [
      "34158360-orr",
      "cobrim",
      "objective-response",
      "Secondary surrogate response endpoint from extended follow-up without a formal between-arm test in this report.",
      "In coBRIM, for previously untreated BRAF V600-mutated unresectable stage IIIC or IV melanoma, confirmed objective response occurred in 172 of 247 patients (70%) with cobimetinib plus vemurafenib versus 123 of 248 patients (50%) with placebo plus vemurafenib.",
    ],
    [
      "34158360-cr",
      "cobrim",
      "complete-response",
      "Secondary surrogate response endpoint from extended follow-up without a formal between-arm test in this report.",
      "In coBRIM, for previously untreated BRAF V600-mutated unresectable stage IIIC or IV melanoma, confirmed complete response occurred in 52 of 247 patients (21%) with cobimetinib plus vemurafenib versus 32 of 248 patients (13%) with placebo plus vemurafenib.",
    ],
    [
      "34158360-safety-grade3",
      "cobrim",
      "adverse-event",
      "Safety was analysed by actual treatment received over the extended follow-up period, during which some patients crossed over from placebo plus vemurafenib to cobimetinib plus vemurafenib.",
      "In coBRIM, among patients with BRAF V600-mutated advanced melanoma in the safety population, grade 3 or higher adverse events occurred in 194 of 248 patients (78%) receiving cobimetinib plus vemurafenib versus 155 of 245 patients (63%) receiving placebo plus vemurafenib.",
    ],
    [
      "34158360-safety-discont",
      "cobrim",
      "treatment-discontinuation",
      "Safety was analysed by actual treatment received over the extended follow-up period, during which some patients crossed over from placebo plus vemurafenib to cobimetinib plus vemurafenib.",
      "In coBRIM, among patients with BRAF V600-mutated advanced melanoma in the safety population, adverse events led to discontinuation of any study drug in 67 of 248 patients (27%) receiving cobimetinib plus vemurafenib versus 30 of 245 patients (12%) receiving placebo plus vemurafenib.",
    ],

    // NEOCRTEC5010 (34160577)
    [
      "34160577-os-hr",
      "neocrtec",
      "overall-survival",
      "Open-label multicentre Chinese trial among younger patients with high performance status and squamous cell histology; generalisability to older patients or adenocarcinoma is untested.",
      "In NEOCRTEC5010, for locally advanced thoracic oesophageal squamous cell carcinoma, neoadjuvant chemoradiotherapy plus surgery reduced the hazard of death compared with surgery alone (HR 0.74, 95% CI 0.57 to 0.97; P = 0.03; 100 of 224 versus 124 of 227 deaths).",
    ],
    [
      "34160577-os-5yr",
      "neocrtec",
      "overall-survival",
      "Landmark survival rate from an open-label trial restricted to fit Chinese patients with thoracic oesophageal squamous cell carcinoma.",
      "In NEOCRTEC5010, for locally advanced thoracic oesophageal squamous cell carcinoma, 5-year overall survival was 59.9% (95% CI 52.9% to 66.1%) with neoadjuvant chemoradiotherapy plus surgery versus 49.1% (95% CI 42.3% to 55.6%) with surgery alone.",
    ],
    [
      "34160577-dfs-hr",
      "neocrtec",
      "disease-free-survival",
      "Secondary endpoint restricted to the 389 patients who underwent R0 resection and measured from surgery rather than randomisation, which is a post-randomisation subset.",
      "In NEOCRTEC5010, among 389 patients with locally advanced oesophageal squamous cell carcinoma who achieved R0 resection, the hazard ratio for relapse or death with neoadjuvant chemoradiotherapy plus surgery versus surgery alone was 0.60 (95% CI 0.45 to 0.80; P < 0.001).",
    ],
    [
      "34160577-dfs-5yr",
      "neocrtec",
      "disease-free-survival",
      "Secondary landmark rate restricted to the post-randomisation R0 resection subset (389 patients) and measured from surgery.",
      "In NEOCRTEC5010, among 389 patients with locally advanced oesophageal squamous cell carcinoma who achieved R0 resection, 5-year disease-free survival was 63.6% (95% CI 56.0% to 70.2%) with neoadjuvant chemoradiotherapy plus surgery versus 43.0% (95% CI 36.0% to 49.7%) with surgery alone.",
    ],
    [
      "34160577-lrr-r0",
      "neocrtec",
      "locoregional-recurrence",
      "Secondary recurrence proportion restricted to the post-randomisation R0 resection subset (389 patients).",
      "In NEOCRTEC5010, among patients with locally advanced oesophageal squamous cell carcinoma who achieved R0 resection, locoregional recurrence at first recurrence confirmation occurred in 25 of 182 patients (13.7%) with neoadjuvant chemoradiotherapy plus surgery versus 45 of 207 patients (21.7%) with surgery alone.",
    ],
    [
      "34160577-dr-r0",
      "neocrtec",
      "distant-metastasis",
      "Secondary recurrence proportion restricted to the post-randomisation R0 resection subset (389 patients).",
      "In NEOCRTEC5010, among patients with locally advanced oesophageal squamous cell carcinoma who achieved R0 resection, distant recurrence at first recurrence confirmation occurred in 46 of 182 patients (25.3%) with neoadjuvant chemoradiotherapy plus surgery versus 74 of 207 patients (35.7%) with surgery alone.",
    ],
    [
      "34160577-safety-heme-g34",
      "neocrtecSingle",
      "adverse-event",
      "Reported for the neoadjuvant chemoradiotherapy safety population (223 patients) during preoperative treatment.",
      "In NEOCRTEC5010, among 223 patients receiving neoadjuvant chemoradiotherapy for locally advanced oesophageal squamous cell carcinoma, grade 3 or 4 haematologic toxic effects occurred in 121 patients (54.3%).",
    ],
    [
      "34160577-safety-tr-death",
      "neocrtec",
      "adverse-event",
      "Small event count (5 treatment-associated deaths in total) without a formal between-arm hypothesis test.",
      "In NEOCRTEC5010, for locally advanced oesophageal squamous cell carcinoma, treatment-associated deaths occurred in 4 of 224 patients in the neoadjuvant chemoradiotherapy plus surgery arm versus 1 of 227 patients in the surgery-alone arm.",
    ],

    // PORT-C (34165501)
    [
      "34165501-dfs-mitt-hr",
      "portc",
      "disease-free-survival",
      "The confidence interval crosses no effect; substantial non-adherence occurred in the PORT arm and crossover occurred in the observation arm, and the trial was conducted at a single centre.",
      "In PORT-C, for completely resected pIIIA-N2 non-small-cell lung cancer after adjuvant chemotherapy, the primary unadjusted mITT hazard ratio for disease-free survival with postoperative radiotherapy versus observation was 0.84 (95% CI 0.65 to 1.09; P = 0.20; 364 eligible patients, 230 events).",
    ],
    [
      "34165501-dfs-mitt-3yr",
      "portc",
      "disease-free-survival",
      "The primary unadjusted mITT disease-free survival comparison missed statistical significance, and adherence was limited in this single-centre trial.",
      "In PORT-C, for completely resected pIIIA-N2 non-small-cell lung cancer after adjuvant chemotherapy, 3-year disease-free survival in the mITT population (364 patients) was 40.5% with postoperative radiotherapy versus 32.7% with observation.",
    ],
    [
      "34165501-dfs-mitt-strat-hr",
      "portc",
      "disease-free-survival",
      "PORT-C missed its primary unadjusted mITT disease-free survival endpoint; this stratified analysis by detected and positive lymph nodes was exploratory and added by protocol amendment without stratified randomisation.",
      "In PORT-C, for completely resected pIIIA-N2 non-small-cell lung cancer after adjuvant chemotherapy, the exploratory mITT hazard ratio for disease-free survival stratified by detected and positive lymph nodes was 0.75 (95% CI 0.58 to 0.98; P = 0.04; 364 patients).",
    ],
    [
      "34165501-os-mitt-hr",
      "portc",
      "overall-survival",
      "PORT-C missed its primary disease-free survival endpoint and the overall survival confidence interval crosses no effect (97 deaths across 364 patients).",
      "In PORT-C, for completely resected pIIIA-N2 non-small-cell lung cancer after adjuvant chemotherapy, the unadjusted mITT hazard ratio for overall survival with postoperative radiotherapy versus observation was 1.02 (95% CI 0.68 to 1.52; P = 0.93; 364 patients, 97 deaths).",
    ],
    [
      "34165501-lrfs-mitt-hr",
      "portc",
      "locoregional-recurrence-free",
      "PORT-C missed its primary unadjusted mITT disease-free survival endpoint, so this secondary locoregional recurrence-free survival result is not confirmatory.",
      "In PORT-C, for completely resected pIIIA-N2 non-small-cell lung cancer after adjuvant chemotherapy, the mITT hazard ratio for locoregional recurrence-free survival with postoperative radiotherapy versus observation was 0.71 (95% CI 0.51 to 0.97; P = 0.03; 364 patients).",
    ],
    [
      "34165501-dmfs-mitt-hr",
      "portc",
      "distant-disease-free-survival",
      "PORT-C missed its primary disease-free survival endpoint and the distant metastasis-free survival confidence interval crosses no effect.",
      "In PORT-C, for completely resected pIIIA-N2 non-small-cell lung cancer after adjuvant chemotherapy, the mITT hazard ratio for distant metastasis-free survival with postoperative radiotherapy versus observation was 0.94 (95% CI 0.72 to 1.22; P = 0.62; 364 patients).",
    ],
    [
      "34165501-dfs-pp-hr",
      "portc",
      "disease-free-survival",
      "PORT-C missed its primary unadjusted mITT disease-free survival endpoint; the per-protocol sensitivity analysis excludes non-adherent patients (310 analysed) and its confidence interval reaches 1.00.",
      "In PORT-C, for completely resected pIIIA-N2 non-small-cell lung cancer after adjuvant chemotherapy, the per-protocol hazard ratio for disease-free survival with postoperative radiotherapy versus observation was 0.75 (95% CI 0.57 to 1.00; P = 0.05; 310 patients).",
    ],
    [
      "34165501-safety-pneumonitis-g3",
      "portcSingle",
      "adverse-event",
      "Single-centre as-treated safety summary for patients who received postoperative radiotherapy, with no grade 4 or 5 radiotherapy-related adverse events observed.",
      "In PORT-C, among eligible patients with resected pIIIA-N2 non-small-cell lung cancer who received postoperative radiotherapy, 1 patient (0.7%) had grade 3 radiation pneumonitis and no patient had grade 3 radiation oesophagitis or grade 4 or 5 radiotherapy-related adverse events.",
    ],

    // LY01008 (34184418)
    [
      "34184418-orr-primary-rr",
      "ly01008",
      "objective-response",
      "Primary equivalence comparison was analysed in the 589 response-evaluable patients (full analysis set) rather than all randomised patients in Chinese centres; objective response rate is a surrogate endpoint.",
      "In the LY01008 phase III trial, for first-line unresectable, metastatic, or recurrent non-squamous non-small-cell lung cancer, the stratified IRRC-assessed objective response rate ratio for LY01008 versus Avastin with paclitaxel and carboplatin was 0.91 (90% CI 0.80 to 1.04; 589 patients), within the prespecified equivalence margin of 0.75 to 1.33.",
    ],
    [
      "34184418-orr-primary-rate",
      "ly01008",
      "objective-response",
      "Surrogate response endpoint in the 589 response-evaluable full analysis set rather than all randomised patients.",
      "In the LY01008 phase III trial, for first-line unresectable, metastatic, or recurrent non-squamous non-small-cell lung cancer, IRRC-assessed objective response occurred in 142 of 293 patients (48.5%) with LY01008 versus 157 of 296 patients (53.0%) with Avastin.",
    ],
    [
      "34184418-pfs-median",
      "ly01008",
      "progression-free-survival",
      "Secondary endpoint in the full analysis set (589 patients); both arms received LY01008 maintenance monotherapy after induction cycles.",
      "In the LY01008 phase III trial, for first-line non-squamous non-small-cell lung cancer in the full analysis set (589 patients), median progression-free survival was 7.16 months (95% CI 6.87 to 8.28) with LY01008 versus 7.10 months (95% CI 6.74 to 8.21) with Avastin (P = 0.812).",
    ],
    [
      "34184418-os-median",
      "ly01008",
      "overall-survival",
      "Secondary endpoint with immature follow-up (median 13.6 months, upper confidence limits not reached); both arms received LY01008 maintenance monotherapy after induction.",
      "In the LY01008 phase III trial, for first-line non-squamous non-small-cell lung cancer in the full analysis set (589 patients), median overall survival was 24.38 months (95% CI 23.85 to not reached) with LY01008 versus 22.97 months (95% CI 20.37 to not reached) with Avastin (P = 0.479).",
    ],
    [
      "34184418-safety-grade3",
      "ly01008",
      "adverse-event",
      "Safety was assessed at the primary cutoff in the safety set; patients continuing after induction cycles in both arms received LY01008 maintenance monotherapy.",
      "In the LY01008 phase III trial, among patients with advanced non-squamous non-small-cell lung cancer in the safety set, grade 3 or higher treatment-emergent adverse events occurred in 253 of 323 patients (78.3%) in the LY01008 group versus 268 of 325 patients (82.5%) in the Avastin group.",
    ],
    [
      "34184418-safety-discont",
      "ly01008",
      "treatment-discontinuation",
      "Safety was assessed at the primary cutoff in the safety set; patients continuing after induction cycles in both arms received LY01008 maintenance monotherapy.",
      "In the LY01008 phase III trial, among patients with advanced non-squamous non-small-cell lung cancer in the safety set, treatment-emergent adverse events led to permanent discontinuation in 45 of 323 patients (13.9%) in the LY01008 group versus 46 of 325 patients (14.2%) in the Avastin group.",
    ],
  ],
});
