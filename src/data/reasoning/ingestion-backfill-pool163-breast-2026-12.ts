import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool163-breast-2026-12.json";
import { goserelin } from "./breast-survivorship/bindings";
import { COHORT_2_READER, NODE_POSITIVE } from "./hr-positive-cdk46/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, intervalSpansOne, type PoolRow } from "./ingestion-pool";
import { STAGE_II_III_TNBC } from "./tnbc-residual/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. NCT00021255 also confirms
// the overall survival clock. BCIRG-006 does not print HR intervals in prose.
// PMC3268553  NCT00021255 fd25cf5646a9a924996e12f0bc173842a7b82e5517c3c9a97a20c4d58b214b9c
// PMC4405231  NCT00068601 9eeb328b18ad3deab64c4adc8ba627f6ffc4f94ce464e800382568e94f39f558
// PMC7887017  NCT02413320 e0228747b7fb108ef6da33309e80f56c3df816670085ddd42bb39b31257e6e13
// PMC11200328 NCT03155997 2e908547f7a36cd337dd6837420326a96118ca120c06eb35a5c6bc31aa015630

const additions: Record<string, SliceAddition> = {
  "breast-survivorship": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p163-poems-randomised", envelope: {"ecogMax": 2, "ageMin": 18, "ageMax": 49, "cns": "excluded", "sources": [{"label": "ClinicalTrials.gov NCT00068601, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT00068601", "text": "18 to 49", "checkedOn": "2026-12-17"}, {"label": "ClinicalTrials.gov NCT00068601, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT00068601", "text": "Zubrod 0-2", "checkedOn": "2026-12-17"}, {"label": "ClinicalTrials.gov NCT00068601, inclusion criteria", "url": "https://clinicaltrials.gov/study/NCT00068601", "text": "Stage I-IIIA", "checkedOn": "2026-12-17"}]}, n: 257, overlapsWith: ["bsurv-poems"], description: "POEMS/S0230 (NCT00068601), all randomised participants including those excluded from the evaluable analysis." },
    ],
  },
  "tnbc-residual": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p168-neo-residual", containedIn: "wave11i-neostop-itt", description: "NeoSTOP participants with residual cancer burden class I, II or III at surgery." },
      { id: "p163-neo-til", n: 90, containedIn: "wave11i-neostop-itt", description: "NeoSTOP patients with definitive surgery and sufficient tissue to assess stromal lymphocytes." },
    ],
  },
  "hr-positive-cdk46": { claims: [], bindings: [], defeaters: [], cohorts: [] },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const neo: Situation = { ...STAGE_II_III_TNBC, clinicalStage: ["I", "II", "III"] };
const me: Design = {
  slice: "hr-positive-cdk46", population: NODE_POSITIVE, intervention: ["abemaciclib"], comparator: [], comparatorKind: "observation",
  regimen: "Adjuvant endocrine therapy with or without two years of abemaciclib",
};
const designs = {
  po: {
    slice: "breast-survivorship", population: goserelin.situation, intervention: goserelin.intervention, comparator: goserelin.comparator,
    comparatorKind: "active", regimen: "Cyclophosphamide-containing chemotherapy with or without goserelin",
  },
  neo: {
    slice: "tnbc-residual", population: neo, intervention: ["carboplatin", "docetaxel"],
    comparator: ["carboplatin", "paclitaxel", "doxorubicin", "cyclophosphamide"], comparatorKind: "active",
    regimen: "Carboplatin and docetaxel versus carboplatin and paclitaxel followed by doxorubicin and cyclophosphamide",
  },
  til: {
    slice: "tnbc-residual", population: neo, intervention: [{ kind: "observation", id: "stromal-til-at-least-20-percent" }],
    comparator: [{ kind: "observation", id: "stromal-til-below-20-percent" }], comparatorKind: "observation",
    regimen: "Stromal lymphocytes at or above versus below the study threshold across both NeoSTOP arms",
  },
  response: {
    slice: "tnbc-residual", population: neo, intervention: [{ kind: "observation", id: "pathologic-complete-response" }],
    comparator: [{ kind: "observation", id: "residual-invasive-disease" }], comparatorKind: "observation",
    regimen: "Pathologic complete response versus residual disease across both NeoSTOP arms",
  },
  me,
  cohort: { ...me, population: COHORT_2_READER },
} satisfies Record<string, Design>;

const limits = {
  ac: "This interim report gives no confidence limits for the hazard ratio. Both comparisons use the same control group. The study lacked power to establish equivalence between the trastuzumab regimens.",
  tch: "Both the chemotherapy and trastuzumab exposure changed. This interim report gives no confidence limits for the hazard ratio and cannot isolate the contribution of trastuzumab.",
  nodes: "The authors report separate tests within nodal groups without confidence limits. These tests cannot show whether benefit differs by nodal status.",
  top: "The authors describe the subgroup curves without an interaction test here. This comparison cannot establish that patients with coamplification can safely omit trastuzumab.",
  cardiac: "The chemotherapy backbones differed. This comparison cannot assign heart failure to trastuzumab alone or capture every later cardiac event.",
  failure: "Many evaluable women lacked complete data. Missing hormone tests and deaths could affect the comparison. Ovarian function does not guarantee future pregnancy.",
  pregnancy: "This initial analysis includes women regardless of whether they tried to conceive. Later follow-up covers the same women. Pregnancy does not guarantee a live birth.",
  survival: "Survival was exploratory. This early analysis includes ineligible participants. Its population differs from the later follow-up of evaluable women and it cannot establish a survival benefit.",
  hormones: "The trial routinely collected hormonal and serious events during chemotherapy. Other toxic effects could have gone unrecorded.",
  pcr: "The trial estimated response rates and lacked power to establish equivalence. Local pathology review and the exclusion of an untreated participant limit interpretation.",
  residual: "This combined measure includes minimal residual disease. It answers a broader question than complete response and does not establish similar survival.",
  til: "Investigators pooled the arms and assessed only available tissue. The comparison cannot identify which regimen works better at a given lymphocyte level.",
  response: "Response was known only after treatment, while survival time started at diagnosis. This exploratory association cannot establish a survival advantage for either regimen.",
  neoSafety: "This small open-label trial excluded one untreated participant. Its treatment-period comparison cannot rule out rare or delayed harms.",
  update: "This estimate comes from an interim survival report after the primary analysis. Later reports follow the same participants. An invasive disease event can include a new primary cancer.",
  distant: "The investigators report a nominal test without further alpha allocation. This endpoint includes distant recurrence or death and cannot establish longer overall survival.",
  cohort: "The smaller cohort enrolled later and had few events. The wide interval allows benefit and harm. The cohort interaction test did not establish a different effect.",
  interaction: "Investigators tested the interaction after the fact. The smaller cohort had few events, so the test cannot establish equal effects.",
  meSafety: "The analysis included only treated patients and covered treatment and the next 30 days. The groups knew their assignments and longer-term harms may differ.",
};

const dfs = "disease-free-survival";
const os = "overall-survival";
const idfs = "invasive-disease-free-survival";
const drfs = "distant-disease-free-survival";
const ae = "adverse-event";
const pcr = "pathologic-complete-response";

// Table 2 in NeoSTOP prints the interval and P in cells spanning both rows.
// Arm A is the reference. The odds ratio on the second row compares B with A.
// For monarchE retain the existing ITT hazard ratio lineage and add the
// three-year landmark and distant relapse results from this same data cut.
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["neo-efs", "response", "event-free-survival", "response", "Across both NeoSTOP arms, estimated three-year event-free survival was 100% with a pathologic complete response and 81% without one."],
  ["me-drfs-4y", "me", drfs, "distant", "In monarchE, four-year distant relapse-free survival was 88.4% with abemaciclib plus endocrine therapy and 82.5% with endocrine therapy alone."],
  ["me-serious", "me", ae, "meSafety", "In monarchE, 433 of 2791 patients on abemaciclib plus endocrine therapy and 256 of 2800 on endocrine therapy alone had serious adverse events during treatment or within 30 days of stopping."],
  ["me-deaths", "me", os, "update", "At the interim monarchE analysis, 157 of 2808 patients on abemaciclib plus endocrine therapy and 173 of 2829 on endocrine therapy alone had died. Survival data were immature."],
  ["po-failure", "po", "premature-ovarian-insufficiency", "failure", "Among women with complete assessments, the odds ratio for ovarian failure at two years was 0.30 with goserelin plus chemotherapy versus chemotherapy alone."],
  ["po-pregnancy", "po", "pregnancy-rate", "pregnancy", "In the initial POEMS report, the odds ratio for pregnancy with goserelin plus chemotherapy versus chemotherapy alone was 2.45."],
  ["po-dfs", "po", dfs, "survival", "Among all 257 randomised women, the hazard ratio for recurrence or death with goserelin plus chemotherapy versus chemotherapy alone was 0.64."],
  ["po-os", "po", os, "survival", "Among all 257 randomised women, the hazard ratio for death with goserelin plus chemotherapy versus chemotherapy alone was 0.45."],
  ["po-severe", "po", ae, "hormones", "Grade 3 or higher toxic effects occurred in 7% with goserelin plus chemotherapy and 5% with chemotherapy alone."],
  ["neo-pcr", "neo", pcr, "pcr", "In NeoSTOP, the odds ratio for pathologic complete response with carboplatin and docetaxel versus the anthracycline-containing regimen was 0.99."],
  ["neo-rcb", "neo", "major-pathologic-response", "residual", "In NeoSTOP, 67% in each arm had a complete or near-complete pathologic response."],
  ["neo-til", "til", pcr, "til", "Pooling both arms, pathologic complete response occurred in 67% with stromal lymphocytes at or above 20% and 49% below that threshold."],
  ["neo-os", "response", os, "response", "Across both NeoSTOP arms, estimated three-year overall survival was 100% with a pathologic complete response and 86% with residual disease."],
  ["neo-severe", "neo", ae, "neoSafety", "Grade 3 or 4 adverse events occurred in 21% with carboplatin and docetaxel and 73% with the anthracycline-containing regimen."],
  ["me-idfs", "me", idfs, "update", "At the monarchE interim analysis, three-year invasive disease-free survival was 89.2% with abemaciclib plus endocrine therapy and 84.4% with endocrine therapy alone."],
  ["me-drfs", "me", drfs, "distant", "At the monarchE interim analysis, the hazard ratio for distant recurrence or death with abemaciclib added to endocrine therapy was 0.659."],
  ["me-cohort", "cohort", idfs, "cohort", "In the smaller monarchE cohort selected for high Ki-67, the hazard ratio for an invasive disease-free survival event with added abemaciclib was 0.773."],
  ["me-idfs-interaction", "me", idfs, "interaction", "The post hoc interaction test did not show that the effect of abemaciclib on invasive disease-free survival differed by enrolment cohort (P = 0.55)."],
  ["me-drfs-interaction", "me", drfs, "interaction", "The post hoc interaction test did not show that the effect of abemaciclib on distant relapse-free survival differed by enrolment cohort (P = 0.66)."],
  ["me-severe", "me", ae, "meSafety", "Grade 3 or worse adverse events occurred in 1393 of 2791 participants with abemaciclib plus endocrine therapy and 472 of 2800 with endocrine therapy alone."],
];

const associated = (r: PoolRow) => r.groupBasis === "observed-outcome" || r.groupBasis === "measured-characteristic";

export const pool163 = definePool({
  pool: 163, results: batch, prefix: "p163-", additions, designs, limits, readings,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if (r.subgroup?.formedAt === "after-randomization" && r.groupBasis === "assigned-treatment") notes["post-randomization"] = limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      if (r.maturity?.final === false) notes.immature = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: r => associated(r) ? "prognosis" : r.endpointType === "safety" ? "safety"
      : r.kind === "effect-modification-claim" ? "translation" : "effect",
    inference: r => associated(r) ? "prognostic-association" : r.endpointType === "safety" ? "rate-description"
      : r.subgroup || r.kind === "interaction-test" || r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison",
  },
});
