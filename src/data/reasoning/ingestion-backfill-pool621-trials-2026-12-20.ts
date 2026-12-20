import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool621-trials-2026-12-20.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Caravaggio (34382385) reports supportive-care anticoagulation outcomes (major bleeding and recurrent VTE)
// across mixed cancer types with no matching treatment slice or VTE endpoint; its 10 results stay unbound at paper level.
// MabCute 3-arm non-randomised induction PFSreg (34134469-pfs-reg-chemo) also stays unbound at paper level.

const nhlSlice = "indolent-mantle-lymphoma";
const myelomaSlice = "myeloma-treatment";
const gastricSlice = "gastric-gej-treatment";

const nhlPop = { cancer: "non-hodgkin-lymphoma" } as const satisfies Situation;
const myelomaPop = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["newly-diagnosed"],
  myelomaTransplant: ["ineligible"],
} as const satisfies Situation;
const gastricAllPop = {
  cancer: "gastric",
  phase: ["metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
  performanceStatus: ["0-1"],
} as const satisfies Situation;
const gastricCps1Pop = {
  ...gastricAllPop,
  gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
} as const satisfies Situation;
const gastricCps5Pop = {
  ...gastricAllPop,
  gastricCps: ["5-to-9", "10-or-more"],
} as const satisfies Situation;
const gastricCps10Pop = {
  ...gastricAllPop,
  gastricCps: ["10-or-more"],
} as const satisfies Situation;

const designs = {
  mabcuteMaint2: {
    slice: nhlSlice,
    population: nhlPop,
    intervention: [{ kind: "drug", id: "rituximab", qualifier: "subcutaneous extended maintenance" }],
    comparator: [],
    comparatorKind: "observation",
    regimen: "Extended subcutaneous rituximab maintenance versus observation after induction and initial maintenance",
  },
  mabcuteInduction: {
    slice: nhlSlice,
    population: nhlPop,
    intervention: [{ kind: "drug", id: "rituximab", qualifier: "plus chemotherapy induction" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Single-group rituximab plus chemotherapy induction phase",
  },
  mabcuteMaint1: {
    slice: nhlSlice,
    population: nhlPop,
    intervention: [{ kind: "drug", id: "rituximab", qualifier: "subcutaneous initial maintenance" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Single-group initial subcutaneous rituximab maintenance phase",
  },
  maiaMrd: {
    slice: myelomaSlice,
    population: myelomaPop,
    intervention: ["daratumumab", "lenalidomide", "dexamethasone"],
    comparator: ["lenalidomide", "dexamethasone"],
    comparatorKind: "active",
    regimen: "Daratumumab plus lenalidomide and dexamethasone versus lenalidomide and dexamethasone",
  },
  alcyoneMrd: {
    slice: myelomaSlice,
    population: myelomaPop,
    intervention: ["daratumumab", "bortezomib", "melphalan", "prednisone"],
    comparator: ["bortezomib", "melphalan", "prednisone"],
    comparatorKind: "active",
    regimen: "Daratumumab plus bortezomib, melphalan, and prednisone versus bortezomib, melphalan, and prednisone",
  },
  maiaPrognostic: {
    slice: myelomaSlice,
    population: myelomaPop,
    intervention: [{ kind: "observation", id: "mrd-negative" }],
    comparator: [{ kind: "observation", id: "mrd-positive" }],
    comparatorKind: "observation",
    regimen: "Post-randomisation comparison by minimal residual disease status in MAIA",
  },
  alcyonePrognostic: {
    slice: myelomaSlice,
    population: myelomaPop,
    intervention: [{ kind: "observation", id: "mrd-negative" }],
    comparator: [{ kind: "observation", id: "mrd-positive" }],
    comparatorKind: "observation",
    regimen: "Post-randomisation comparison by minimal residual disease status in ALCYONE",
  },
  pooledMrdNegDara: {
    slice: myelomaSlice,
    population: myelomaPop,
    intervention: ["daratumumab"],
    comparator: [{ kind: "strategy", id: "standard-of-care-without-daratumumab" }],
    comparatorKind: "active",
    regimen: "Pooled MAIA and ALCYONE MRD-negative subgroup: daratumumab-containing regimens versus control",
  },
  kn061Cps1: {
    slice: gastricSlice,
    population: gastricCps1Pop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Second-line pembrolizumab monotherapy versus paclitaxel in PD-L1 CPS 1 or higher",
  },
  kn061Cps5: {
    slice: gastricSlice,
    population: gastricCps5Pop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Second-line pembrolizumab monotherapy versus paclitaxel in PD-L1 CPS 5 or higher",
  },
  kn061Cps10: {
    slice: gastricSlice,
    population: gastricCps10Pop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Second-line pembrolizumab monotherapy versus paclitaxel in PD-L1 CPS 10 or higher",
  },
  kn061Safety: {
    slice: gastricSlice,
    population: gastricAllPop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
    regimen: "Second-line pembrolizumab monotherapy versus paclitaxel in overall as-treated population",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  mabcutePrimary:
    "MabCute was open-label and underpowered for its primary progression-free survival endpoint because too few events occurred by study end, and the confidence interval crosses no effect.",
  mabcuteOs:
    "MabCute was open-label, overall survival data were immature with median survival not reached in either arm, and the primary endpoint was unaddressed due to insufficient events.",
  mabcuteSafetyMaint2:
    "MabCute was open-label, and an initial protocol wording difference led to uneven adverse event collection between arms in Maintenance II until a retrospective amendment for higher-grade events was introduced.",
  mabcuteDiscontMaint2:
    "MabCute was open-label, and this reports all-cause discontinuation during Maintenance II rather than toxicity-specific discontinuation alone.",
  mabcuteSinglePhase:
    "The Induction and Maintenance I phases of MabCute were non-randomised single-group phases before Maintenance II randomisation.",
  mrdSecondary:
    "Minimal residual disease testing was performed only in patients achieving complete response or better, with missing or indeterminate samples counted as positive.",
  mrdSustainedPostHoc:
    "Sustained minimal residual disease durability was a post hoc analysis, testing occurred only in patients achieving complete response or better, and few control-arm patients achieved sustained negativity.",
  mrdPostRandSubgroup:
    "This post hoc analysis restricts to a subgroup formed after randomisation based on response, breaking randomised balance.",
  mrdPrognostic:
    "This post hoc analysis groups patients by minimal residual disease status observed after randomisation rather than by randomised treatment assignment, so it is an observational prognostic association.",
  kn061Update:
    "KEYNOTE-061 was open-label and missed its primary overall survival endpoint at the primary analysis, so this extended follow-up update is descriptive without formal alpha control.",
  kn061Subgroup:
    "KEYNOTE-061 missed its primary overall survival endpoint at the primary analysis, and this subgroup analysis is exploratory or post hoc without formal alpha control.",
  kn061Safety:
    "KEYNOTE-061 was open-label, more patients randomised to paclitaxel did not receive study treatment, and the trial missed its primary overall survival endpoint.",
} as const;

const additions = {
  [nhlSlice]: {
    cohorts: [
      { id: "p621-mabcute-induction", description: "MabCute Induction ITT population with relapsed or refractory indolent non-Hodgkin lymphoma", n: 692 },
      { id: "p621-mabcute-maint1", description: "MabCute Maintenance I treated population", n: 494, containedIn: "p621-mabcute-induction" },
      { id: "p621-mabcute-maint2-itt", description: "MabCute Maintenance II randomized ITT population", n: 276, containedIn: "p621-mabcute-maint1" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  [myelomaSlice]: {
    cohorts: [
      { id: "p621-maia-itt", description: "MAIA ITT population with transplant-ineligible newly diagnosed multiple myeloma", n: 737 },
      { id: "p621-maia-cr", description: "MAIA patients achieving complete response or better", n: 282, containedIn: "p621-maia-itt" },
      { id: "p621-alcyone-itt", description: "ALCYONE ITT population with transplant-ineligible newly diagnosed multiple myeloma", n: 706 },
      { id: "p621-alcyone-cr", description: "ALCYONE patients achieving complete response or better", n: 250, containedIn: "p621-alcyone-itt" },
      { id: "p621-maia-alcyone-mrd-neg", description: "Pooled MAIA and ALCYONE patients achieving MRD negativity", n: 259 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  [gastricSlice]: {
    cohorts: [
      { id: "p621-kn061-safety", description: "KEYNOTE-061 overall as-treated safety population", n: 570 },
      { id: "p621-kn061-cps1", description: "KEYNOTE-061 PD-L1 CPS 1 or higher ITT population", n: 395 },
      { id: "p621-kn061-cps5", description: "KEYNOTE-061 PD-L1 CPS 5 or higher post hoc subgroup", n: 186, containedIn: "p621-kn061-cps1" },
      { id: "p621-kn061-cps10", description: "KEYNOTE-061 PD-L1 CPS 10 or higher post hoc subgroup", n: 108, containedIn: "p621-kn061-cps5" },
      { id: "p621-kn061-cps1-ecog0", description: "KEYNOTE-061 PD-L1 CPS 1 or higher ECOG performance status 0 subgroup", n: 180, containedIn: "p621-kn061-cps1" },
      { id: "p621-kn061-cps1-ecog1", description: "KEYNOTE-061 PD-L1 CPS 1 or higher ECOG performance status 1 subgroup", n: 214, containedIn: "p621-kn061-cps1" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const singleGroupIds = new Set([
  "34134469-induction-orr",
  "34134469-induction-g3-ae",
  "34134469-induction-ae-discont",
  "34134469-maint1-g3-ae",
  "34134469-maint1-ae-discont",
]);

const prognosticIds = new Set([
  "34269818-maia-pfs-mrd",
  "34269818-alcyone-pfs-mrd",
]);

const postRandSubgroupIds = new Set([
  "34269818-maia-mrd-cr",
  "34269818-alcyone-mrd-cr",
  "34269818-pooled-pfs-mrd-neg-dara",
]);

export const pool621 = definePool({
  pool: 621,
  results: batch,
  additions,
  designs,
  limits,
  readings: [
    // 34134469 — MabCute
    [
      "34134469-pfs-rand-hr",
      "mabcuteMaint2",
      "progression-free-survival",
      "mabcutePrimary",
      "In MabCute, for relapsed or refractory indolent non-Hodgkin lymphoma during Maintenance II (276 randomised patients; 46 events), the investigator-assessed progression-free survival hazard ratio for extended subcutaneous rituximab versus observation was 0.76 (95% confidence interval 0.37 to 1.53; stratified log-rank P = 0.410), which crosses no effect.",
    ],
    [
      "34134469-os-rand-events",
      "mabcuteMaint2",
      "overall-survival",
      "mabcuteOs",
      "In MabCute, for relapsed or refractory indolent non-Hodgkin lymphoma during Maintenance II (276 randomised patients; median follow-up 28.1 months), 18 deaths occurred (10 in the extended rituximab arm and 8 in the observation arm), and median overall survival was not reached in either arm.",
    ],
    [
      "34134469-maint2-sae",
      "mabcuteMaint2",
      "adverse-event",
      "mabcuteSafetyMaint2",
      "In MabCute, during Maintenance II for relapsed or refractory indolent non-Hodgkin lymphoma (138 patients per arm), serious adverse events occurred in 22.5% with extended subcutaneous rituximab versus 23.2% with observation.",
    ],
    [
      "34134469-maint2-g3-neutropenia",
      "mabcuteMaint2",
      "adverse-event",
      "mabcuteSafetyMaint2",
      "In MabCute, during Maintenance II for relapsed or refractory indolent non-Hodgkin lymphoma (138 patients per arm), grade 3 or higher neutropenia was reported in 8.7% with extended subcutaneous rituximab versus 5.8% with observation.",
    ],
    [
      "34134469-maint2-g3-pneumonia",
      "mabcuteMaint2",
      "adverse-event",
      "mabcuteSafetyMaint2",
      "In MabCute, during Maintenance II for relapsed or refractory indolent non-Hodgkin lymphoma (138 patients per arm), grade 3 or higher pneumonia was reported in 5.1% with extended subcutaneous rituximab versus 2.9% with observation.",
    ],
    [
      "34134469-maint2-discont",
      "mabcuteMaint2",
      "treatment-discontinuation",
      "mabcuteDiscontMaint2",
      "In MabCute, during Maintenance II for relapsed or refractory indolent non-Hodgkin lymphoma, all-cause study discontinuation occurred in 23 of 138 patients (16.7%) randomised to extended rituximab and 27 of 138 patients (19.6%) randomised to observation.",
    ],
    [
      "34134469-induction-orr",
      "mabcuteInduction",
      "objective-response",
      "mabcuteSinglePhase",
      "In MabCute, among 692 patients with relapsed or refractory indolent non-Hodgkin lymphoma receiving rituximab plus chemotherapy induction, the overall response rate at the end of induction was 84.7% (95% confidence interval 81.1% to 87.3%).",
    ],
    [
      "34134469-induction-g3-ae",
      "mabcuteInduction",
      "adverse-event",
      "mabcuteSinglePhase",
      "In MabCute, during rituximab plus chemotherapy induction for relapsed or refractory indolent non-Hodgkin lymphoma, 344 of 692 patients (49.7%) had at least one grade 3 or higher treatment-emergent adverse event.",
    ],
    [
      "34134469-induction-ae-discont",
      "mabcuteInduction",
      "treatment-discontinuation",
      "mabcuteSinglePhase",
      "In MabCute, during rituximab plus chemotherapy induction for relapsed or refractory indolent non-Hodgkin lymphoma, 66 of 692 patients (9.5%) discontinued rituximab due to a treatment-emergent adverse event.",
    ],
    [
      "34134469-maint1-g3-ae",
      "mabcuteMaint1",
      "adverse-event",
      "mabcuteSinglePhase",
      "In MabCute, during initial subcutaneous rituximab maintenance for relapsed or refractory indolent non-Hodgkin lymphoma, 163 of 494 patients (33.0%) had at least one grade 3 or higher treatment-emergent adverse event.",
    ],
    [
      "34134469-maint1-ae-discont",
      "mabcuteMaint1",
      "treatment-discontinuation",
      "mabcuteSinglePhase",
      "In MabCute, during initial subcutaneous rituximab maintenance for relapsed or refractory indolent non-Hodgkin lymphoma, 28 of 494 patients (5.7%) discontinued rituximab due to a treatment-emergent adverse event.",
    ],

    // 34269818 — MAIA & ALCYONE MRD durability
    [
      "34269818-maia-mrd-itt",
      "maiaMrd",
      "mrd-negativity",
      "mrdSecondary",
      "In MAIA, in transplant-ineligible newly diagnosed multiple myeloma (median follow-up 36.4 months), minimal residual disease negativity occurred in 106 of 368 patients (28.8%) with D-Rd versus 34 of 369 patients (9.2%) with Rd (P < 0.0001).",
    ],
    [
      "34269818-maia-mrd-6m-itt",
      "maiaMrd",
      "mrd-negativity",
      "mrdSustainedPostHoc",
      "In MAIA, in transplant-ineligible newly diagnosed multiple myeloma (median follow-up 36.4 months), sustained minimal residual disease negativity lasting at least 6 months occurred in 55 of 368 patients (14.9%) with D-Rd versus 16 of 369 patients (4.3%) with Rd (P < 0.0001).",
    ],
    [
      "34269818-maia-mrd-12m-itt",
      "maiaMrd",
      "mrd-negativity",
      "mrdSustainedPostHoc",
      "In MAIA, in transplant-ineligible newly diagnosed multiple myeloma (median follow-up 36.4 months), sustained minimal residual disease negativity lasting at least 12 months occurred in 40 of 368 patients (10.9%) with D-Rd versus 9 of 369 patients (2.4%) with Rd (P < 0.0001).",
    ],
    [
      "34269818-alcyone-mrd-itt",
      "alcyoneMrd",
      "mrd-negativity",
      "mrdSecondary",
      "In ALCYONE, in transplant-ineligible newly diagnosed multiple myeloma (median follow-up 40.1 months), minimal residual disease negativity occurred in 94 of 350 patients (26.9%) with D-VMP versus 25 of 356 patients (7.0%) with VMP (P < 0.0001).",
    ],
    [
      "34269818-alcyone-mrd-6m-itt",
      "alcyoneMrd",
      "mrd-negativity",
      "mrdSustainedPostHoc",
      "In ALCYONE, in transplant-ineligible newly diagnosed multiple myeloma (median follow-up 40.1 months), sustained minimal residual disease negativity lasting at least 6 months occurred in 55 of 350 patients (15.7%) with D-VMP versus 16 of 356 patients (4.5%) with VMP (P < 0.0001).",
    ],
    [
      "34269818-alcyone-mrd-12m-itt",
      "alcyoneMrd",
      "mrd-negativity",
      "mrdSustainedPostHoc",
      "In ALCYONE, in transplant-ineligible newly diagnosed multiple myeloma (median follow-up 40.1 months), sustained minimal residual disease negativity lasting at least 12 months occurred in 49 of 350 patients (14.0%) with D-VMP versus 10 of 356 patients (2.8%) with VMP (P < 0.0001).",
    ],
    [
      "34269818-maia-mrd-cr",
      "maiaMrd",
      "mrd-negativity",
      "mrdPostRandSubgroup",
      "In MAIA, among transplant-ineligible newly diagnosed multiple myeloma patients achieving complete response or better, minimal residual disease negativity occurred in 106 of 182 patients (58.2%) with D-Rd versus 34 of 100 patients (34.0%) with Rd (P = 0.0001).",
    ],
    [
      "34269818-alcyone-mrd-cr",
      "alcyoneMrd",
      "mrd-negativity",
      "mrdPostRandSubgroup",
      "In ALCYONE, among transplant-ineligible newly diagnosed multiple myeloma patients achieving complete response or better, minimal residual disease negativity occurred in 94 of 160 patients (58.8%) with D-VMP versus 25 of 90 patients (27.8%) with VMP (P < 0.0001).",
    ],
    [
      "34269818-maia-pfs-mrd",
      "maiaPrognostic",
      "progression-free-survival",
      "mrdPrognostic",
      "In MAIA (737 ITT patients with transplant-ineligible newly diagnosed multiple myeloma), the progression-free survival hazard ratio for minimal residual disease negative versus positive patients was 0.15 (95% confidence interval 0.09 to 0.26; P < 0.0001).",
    ],
    [
      "34269818-alcyone-pfs-mrd",
      "alcyonePrognostic",
      "progression-free-survival",
      "mrdPrognostic",
      "In ALCYONE (706 ITT patients with transplant-ineligible newly diagnosed multiple myeloma), the progression-free survival hazard ratio for minimal residual disease negative versus positive patients was 0.21 (95% confidence interval 0.15 to 0.30; P < 0.0001).",
    ],
    [
      "34269818-pooled-pfs-mrd-neg-dara",
      "pooledMrdNegDara",
      "progression-free-survival",
      "mrdPostRandSubgroup",
      "In pooled MAIA and ALCYONE patients achieving minimal residual disease negativity (259 patients), the progression-free survival hazard ratio for daratumumab-containing regimens versus standard of care was 0.51 (95% confidence interval 0.28 to 0.92; P < 0.0253).",
    ],

    // 34468869 — KEYNOTE-061 2-year update
    [
      "34468869-cps1-os-hr",
      "kn061Cps1",
      "overall-survival",
      "kn061Update",
      "In KEYNOTE-061, for previously treated advanced gastric or gastro-oesophageal junction cancer with PD-L1 CPS 1 or higher (395 patients; 366 deaths), the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.81 (95% confidence interval 0.66 to 1.00).",
    ],
    [
      "34468869-cps1-os-median",
      "kn061Cps1",
      "overall-survival",
      "kn061Update",
      "In KEYNOTE-061, for previously treated advanced gastric or gastro-oesophageal junction cancer with PD-L1 CPS 1 or higher, median overall survival was 9.1 months (95% confidence interval 6.2 to 10.7; 196 patients) with pembrolizumab versus 8.3 months (95% confidence interval 7.6 to 9.0; 199 patients) with paclitaxel.",
    ],
    [
      "34468869-cps1-os-24m",
      "kn061Cps1",
      "overall-survival",
      "kn061Update",
      "In KEYNOTE-061, for previously treated advanced gastric or gastro-oesophageal junction cancer with PD-L1 CPS 1 or higher (395 patients), 24-month overall survival rates were 19.9% with pembrolizumab (196 patients) versus 8.5% with paclitaxel (199 patients).",
    ],
    [
      "34468869-cps1-pfs-hr",
      "kn061Cps1",
      "progression-free-survival",
      "kn061Update",
      "In KEYNOTE-061, for previously treated advanced gastric or gastro-oesophageal junction cancer with PD-L1 CPS 1 or higher (395 patients; 377 events), the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 1.25 (95% confidence interval 1.02 to 1.54).",
    ],
    [
      "34468869-cps1-pfs-median",
      "kn061Cps1",
      "progression-free-survival",
      "kn061Update",
      "In KEYNOTE-061, for previously treated advanced gastric or gastro-oesophageal junction cancer with PD-L1 CPS 1 or higher, median progression-free survival was 1.5 months (95% confidence interval 1.4 to 2.0; 196 patients) with pembrolizumab versus 4.1 months (95% confidence interval 3.2 to 4.3; 199 patients) with paclitaxel.",
    ],
    [
      "34468869-cps1-orr",
      "kn061Cps1",
      "objective-response",
      "kn061Subgroup",
      "In KEYNOTE-061, for previously treated advanced gastric or gastro-oesophageal junction cancer with PD-L1 CPS 1 or higher, confirmed objective responses occurred in 32 of 196 patients (16.3%) with pembrolizumab versus 27 of 199 patients (13.6%) with paclitaxel.",
    ],
    [
      "34468869-cps5-os-hr",
      "kn061Cps5",
      "overall-survival",
      "kn061Subgroup",
      "In KEYNOTE-061, in the post hoc PD-L1 CPS 5 or higher subgroup of previously treated advanced gastric or gastro-oesophageal junction cancer (186 patients; 170 deaths), the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.72 (95% confidence interval 0.53 to 0.99).",
    ],
    [
      "34468869-cps5-pfs-hr",
      "kn061Cps5",
      "progression-free-survival",
      "kn061Subgroup",
      "In KEYNOTE-061, in the post hoc PD-L1 CPS 5 or higher subgroup of previously treated advanced gastric or gastro-oesophageal junction cancer (186 patients; 174 events), the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 0.98 (95% confidence interval 0.71 to 1.34), which crosses no effect.",
    ],
    [
      "34468869-cps5-orr",
      "kn061Cps5",
      "objective-response",
      "kn061Subgroup",
      "In KEYNOTE-061, in the post hoc PD-L1 CPS 5 or higher subgroup of previously treated advanced gastric or gastro-oesophageal junction cancer, confirmed objective responses occurred in 19 of 95 patients (20.0%) with pembrolizumab versus 13 of 91 patients (14.3%) with paclitaxel.",
    ],
    [
      "34468869-cps10-os-hr",
      "kn061Cps10",
      "overall-survival",
      "kn061Subgroup",
      "In KEYNOTE-061, in the post hoc PD-L1 CPS 10 or higher subgroup of previously treated advanced gastric or gastro-oesophageal junction cancer (108 patients; 95 deaths), the overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.69 (95% confidence interval 0.46 to 1.05), which crosses no effect.",
    ],
    [
      "34468869-cps10-pfs-hr",
      "kn061Cps10",
      "progression-free-survival",
      "kn061Subgroup",
      "In KEYNOTE-061, in the post hoc PD-L1 CPS 10 or higher subgroup of previously treated advanced gastric or gastro-oesophageal junction cancer (108 patients; 97 events), the progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 0.79 (95% confidence interval 0.51 to 1.21), which crosses no effect.",
    ],
    [
      "34468869-cps10-orr",
      "kn061Cps10",
      "objective-response",
      "kn061Subgroup",
      "In KEYNOTE-061, in the post hoc PD-L1 CPS 10 or higher subgroup of previously treated advanced gastric or gastro-oesophageal junction cancer, confirmed objective responses occurred in 13 of 53 patients (24.5%) with pembrolizumab versus 5 of 55 patients (9.1%) with paclitaxel.",
    ],
    [
      "34468869-cps1-ecog0-os-median",
      "kn061Cps1",
      "overall-survival",
      "kn061Subgroup",
      "In KEYNOTE-061, among previously treated advanced gastric or gastro-oesophageal junction cancer patients with PD-L1 CPS 1 or higher and ECOG performance status 0, median overall survival was 12.3 months (95% confidence interval 9.7 to 15.9; 88 patients) with pembrolizumab versus 9.3 months (95% confidence interval 8.3 to 10.5; 92 patients) with paclitaxel.",
    ],
    [
      "34468869-cps1-ecog1-os-median",
      "kn061Cps1",
      "overall-survival",
      "kn061Subgroup",
      "In KEYNOTE-061, among previously treated advanced gastric or gastro-oesophageal junction cancer patients with PD-L1 CPS 1 or higher and ECOG performance status 1, median overall survival was 5.4 months (95% confidence interval 3.7 to 7.7; 108 patients) with pembrolizumab versus 7.5 months (95% confidence interval 5.3 to 8.4; 106 patients) with paclitaxel.",
    ],
    [
      "34468869-safety-trae-any",
      "kn061Safety",
      "adverse-event",
      "kn061Safety",
      "In KEYNOTE-061, across all treated patients with previously treated advanced gastric or gastro-oesophageal junction cancer, any treatment-related adverse event occurred in 157 of 294 patients (53.4%) receiving pembrolizumab versus 233 of 276 patients (84.4%) receiving paclitaxel.",
    ],
    [
      "34468869-safety-trae-g35",
      "kn061Safety",
      "adverse-event",
      "kn061Safety",
      "In KEYNOTE-061, across all treated patients with previously treated advanced gastric or gastro-oesophageal junction cancer, grade 3 to 5 treatment-related adverse events occurred in 44 of 294 patients (15.0%) receiving pembrolizumab versus 97 of 276 patients (35.1%) receiving paclitaxel.",
    ],
    [
      "34468869-safety-imae-any",
      "kn061Safety",
      "adverse-event",
      "kn061Safety",
      "In KEYNOTE-061, across all treated patients with previously treated advanced gastric or gastro-oesophageal junction cancer, immune-mediated adverse events and infusion reactions occurred in 55 of 294 patients (18.7%) receiving pembrolizumab versus 21 of 276 patients (7.6%) receiving paclitaxel.",
    ],
    [
      "34468869-safety-imae-g35",
      "kn061Safety",
      "adverse-event",
      "kn061Safety",
      "In KEYNOTE-061, across all treated patients with previously treated advanced gastric or gastro-oesophageal junction cancer, grade 3 to 5 immune-mediated adverse events and infusion reactions occurred in 11 of 294 patients (3.7%) receiving pembrolizumab versus 5 of 276 patients (1.8%) receiving paclitaxel.",
    ],
  ],
  rules: {
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (
        singleGroupIds.has(r.id) ||
        prognosticIds.has(r.id) ||
        postRandSubgroupIds.has(r.id) ||
        r.subgroup ||
        r.analysis === "exploratory" ||
        r.analysis === "post-hoc" ||
        r.id === "34134469-maint2-discont"
      ) {
        return "rate";
      }
      return DEFAULT_RULES.kind(r, c);
    },
    inference(r, c) {
      if (singleGroupIds.has(r.id)) return "single-arm";
      if (prognosticIds.has(r.id)) return "prognostic-association";
      if (postRandSubgroupIds.has(r.id)) return "observational-comparison";
      return DEFAULT_RULES.inference(r, c);
    },
    uncontrolled: {
      when: (r) => singleGroupIds.has(r.id) || prognosticIds.has(r.id) || postRandSubgroupIds.has(r.id),
      note: "This comparison does not preserve randomised control across groups.",
    },
  },
});
