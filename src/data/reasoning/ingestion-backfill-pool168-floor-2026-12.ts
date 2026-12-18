import batch from "../paper-results-fulltext-pool168-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading, type PoolRow } from "./ingestion-pool";
import { FIRST_LINE } from "./rcc-treatment/situations";

// SHA-256 of the NCBI PMC efetch JATS before parsing.
// PMC7887017  e0228747b7fb108ef6da33309e80f56c3df816670085ddd42bb39b31257e6e13
// PMC4400870  860dba3e2eac209cbbc2bf16ebdb050b02ab62e25281eed91eca16eb58ccd06a
// PMC10305087 5766ceb24907cfd11f7f56743d661cbcdfdbcbe39d1c4282b40c550c9af0cc24
// PMC11200328 2e908547f7a36cd337dd6837420326a96118ca120c06eb35a5c6bc31aa015630

const renal: PoolDesign = {
  slice: "rcc-treatment", population: FIRST_LINE, intervention: ["nivolumab", "cabozantinib"],
  comparator: ["sunitinib"], comparatorKind: "active",
};

const renalLimit = "Only patients who started treatment contributed safety data. The trial was open label and time on treatment differed between groups.";

const readings: PoolReading<never, string>[] = [
  ["p168-9er-os-median", renal, "overall-survival",
    "Later reports follow the same patients. The upper confidence limits for these medians could not be estimated.",
    "In CheckMate 9ER for untreated advanced kidney cancer, median overall survival was 37.7 months with nivolumab plus cabozantinib and 34.3 months with sunitinib among 651 participants."],
  ["p168-9er-os-risk", renal, "overall-survival",
    "The authors did not report an interaction test in this statement.",
    "In CheckMate 9ER for untreated advanced kidney cancer, the authors reported that overall survival generally favoured nivolumab plus cabozantinib over sunitinib across IMDC risk groups."],
  ["p168-9er-pfs-hr", renal, "progression-free-survival",
    "This extended analysis follows the original randomised groups. It measures progression or death together.",
    "In CheckMate 9ER for untreated advanced kidney cancer, the hazard ratio for progression or death was 0.56 (95% CI 0.46 to 0.68) with nivolumab plus cabozantinib versus sunitinib."],
  ["p168-9er-pfs-median", renal, "progression-free-survival",
    "The medians describe the same participants as the hazard ratio and do not predict an individual treatment duration.",
    "In CheckMate 9ER for untreated advanced kidney cancer, median progression-free survival was 16.6 months with nivolumab plus cabozantinib and 8.3 months with sunitinib among 651 participants."],
  ["p168-renal-os", renal, "overall-survival",
    "These estimates describe a fixed time after randomisation. Longer follow-up of the same patients is available.",
    "Estimated overall survival at 24 months was 70% with nivolumab plus cabozantinib and 60% with sunitinib."],
  ["p168-renal-pfs", renal, "progression-free-survival",
    "This endpoint includes both progression and death. It cannot show how long patients lived after progression.",
    "At 24 months, an estimated 39.5% on nivolumab plus cabozantinib and 20.9% on sunitinib were alive without progression."],
  ["p168-renal-imdc", renal, "progression-free-survival",
    "The authors describe the direction of benefit. This comparison cannot establish equal benefit across risk groups.",
    "Across IMDC risk groups, the authors reported that progression-free survival generally favoured nivolumab plus cabozantinib over sunitinib."],
  ["p168-renal-response", renal, "objective-response",
    "The response count leaves open how long responses lasted and whether a particular patient lived longer.",
    "Independent review confirmed a response in 180 of 323 patients on nivolumab plus cabozantinib and 93 of 328 on sunitinib."],
  ["p168-renal-severe", renal, "adverse-event",
    renalLimit,
    "Grade 3 or 4 treatment-related adverse events occurred in 208 of 320 patients on nivolumab plus cabozantinib and 172 of 320 on sunitinib."],
  ["p168-renal-stop", renal, "treatment-discontinuation",
    "Stopping either drug counted in the combination group. Some patients continued the other drug.",
    "Treatment-related adverse events led 87 of 320 patients on nivolumab plus cabozantinib and 33 of 320 on sunitinib to stop a trial drug."],
];

const additions: Record<string, SliceAddition> = {
  "rcc-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p168-renal-treated", containedIn: "cm9er-itt", description: "CheckMate 9ER participants who received at least one dose of study treatment." },
  ] },
};

const rate = (r: PoolRow) => r.kind === "observed-proportion" || r.kind === "reported-percentage";
const prognosis = (r: PoolRow) => r.groupBasis === "observed-outcome";

export const pool168 = definePool({
  pool: 168, results: batch, additions, readings, complete: true,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if ("subgroup" in r) notes.subgroup = limit;
      if ("analysis" in r) {
        if (r.analysis === "interim") notes.immature = limit;
        if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      }
      return notes;
    },
    kind: r => prognosis(r) ? "prognosis" : r.endpointType === "safety" ? "safety" : rate(r) ? "rate" : "effect",
    inference: r => prognosis(r) ? "prognostic-association" : rate(r) ? "rate-description" : "randomized-comparison",
    timeOrigin: r => r.timeOrigin === "diagnosis" || r.timeOrigin === "randomization" ? r.timeOrigin : undefined,
  },
});
