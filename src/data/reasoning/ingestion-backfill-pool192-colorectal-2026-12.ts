import batch from "../paper-results-fulltext-pool192-colorectal-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { STAGE_II, STAGE_II_HIGH_RISK, STAGE_II_LOW_RISK, STAGE_II_III } from "./colon-adjuvant/situations";

// SHA-256 of the cached PMC JATS before parsing.
// PMC11624096 c3789db9e1b15a2b7f9fa4725f584414904d4f3ccf519897b68e88cbdcddeb6b
// PMC3873721  44d16700fa346caae520665bfe8af9805c22f4e7fb4e84a955eaf7f2a66b4f17

const pooled: PoolDesign = {
  slice: "colon-adjuvant", population: STAGE_II_III,
  intervention: ["oxaliplatin", "fluorouracil"], comparator: ["fluorouracil"], comparatorKind: "active",
};
const high = { ...pooled, population: STAGE_II_HIGH_RISK };
const low = { ...pooled, population: STAGE_II_LOW_RISK };
const prognosis: PoolDesign = {
  slice: "colon-adjuvant", population: STAGE_II, intervention: [], comparator: [], comparatorKind: "none",
};
const prognosisLimit = "The model adjusted for other patient and tumour features. This association cannot tell us who benefits from adding oxaliplatin.";

// The graph has no Lynch screening endpoint and cannot distinguish T3 from T4 within stage II.
// Keep these estimates on the papers. The risk groups below combine several features.
const readings: PoolReading<never, string>[] = [
  ["pooled-os", pooled, "overall-survival",
    "The combined estimate includes people with stage III cancer. It cannot establish a survival benefit in stage II alone.",
    "Across stages II and III together, people assigned to oxaliplatin with fluorouracil lived longer than those assigned to fluorouracil alone. The hazard ratio for death was 0.87."],
  ["stage-interaction", pooled, "overall-survival",
    "The authors used a less stringent threshold for this interaction than for the individual treatment comparisons.",
    "The test of whether the survival effect of adding oxaliplatin differed between stages II and III gave a P value of 0.073. This met the study’s threshold for an interaction."],
  ["low-os", low, "overall-survival",
    "The trials did not establish the effect in this subgroup. The interval includes both benefit and harm.",
    "In low-risk stage II colon cancer, the hazard ratio for death with added oxaliplatin was 1.17, with a confidence interval from 0.88 to 1.62."],
  ["high-dfs", high, "disease-free-survival",
    "The interval includes no difference. The pooled report did not specify when the clock started for disease-free survival.",
    "In high-risk stage II colon cancer, the hazard ratio for disease-free survival with added oxaliplatin was 0.75, with a confidence interval from 0.57 to 1.01."],
  ["high-ttr", high, "time-to-recurrence",
    "The interval includes no difference. The authors counted relapse or death from colorectal cancer and excluded deaths from other causes.",
    "In high-risk stage II colon cancer, the hazard ratio for time to relapse with added oxaliplatin was 0.75, with a confidence interval from 0.55 to 1.03."],
  ["prognosis-sex", prognosis, "overall-survival", prognosisLimit,
    "Among people with stage II colon cancer in the pooled trials, men had a higher rate of death than women. The adjusted hazard ratio was 1.30."],
  ["prognosis-age", prognosis, "overall-survival", prognosisLimit,
    "Among people with stage II colon cancer in the pooled trials, the adjusted hazard ratio for death was 1.88 for those aged 70 or older compared with younger participants."],
  ["prognosis-side", prognosis, "overall-survival", prognosisLimit,
    "In the pooled stage II analysis, the adjusted hazard ratio for death was 1.31 for a left-sided colon tumour compared with a right-sided tumour."],
  ["prognosis-perforation", prognosis, "overall-survival", prognosisLimit,
    "In the pooled stage II analysis, the adjusted hazard ratio for death was 1.84 for people with a hole or blockage in the bowel compared with those who had neither."],
];

const additions: Record<string, SliceAddition> = {
  "colon-adjuvant": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p192-low", containedIn: "accent-mosaic-c07-stage2", description: "Stage II without a T4 tumour or perforation and with at least ten lymph nodes examined." },
    { id: "p192-t3", containedIn: "accent-mosaic-c07-stage2", n: 1375, description: "Stage II with a T3 tumour in the pooled trials." },
    { id: "p192-t4", containedIn: "accent-mosaic-c07-stage2", n: 220, description: "Stage II with a T4 tumour in the pooled trials." },
    { id: "p192-lynch-pooled", n: 10206, description: "Informative unrelated participants with colorectal cancer across the four Lynch syndrome cohorts." },
    { id: "p192-lynch-all", containedIn: "p192-lynch-pooled", n: 3671, description: "Population-based cohorts used to compare Lynch syndrome screening strategies." },
    { id: "p192-lynch-carriers", containedIn: "p192-lynch-pooled", n: 312, description: "Identified germline mismatch repair gene mutation carriers in the full series." },
  ] },
};

export const pool192 = definePool({
  pool: 192, results: batch, prefix: "p192-", additions, readings,
  rules: {
    kind: r => r.groupBasis === "measured-characteristic" ? "prognosis" : "effect",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association"
      : r.subgroup || r.kind === "interaction-test" ? "randomized-subgroup" : "randomized-comparison",
    timeOrigin: r => r.timeOrigin === "randomization" ? r.timeOrigin : undefined,
  },
});
