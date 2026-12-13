import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool168-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { FIRST_LINE } from "./rcc-treatment/situations";

// SHA-256 of the NCBI PMC efetch JATS before parsing.
// PMC7887017  e0228747b7fb108ef6da33309e80f56c3df816670085ddd42bb39b31257e6e13
// PMC4400870  860dba3e2eac209cbbc2bf16ebdb050b02ab62e25281eed91eca16eb58ccd06a
// PMC10305087 5766ceb24907cfd11f7f56743d661cbcdfdbcbe39d1c4282b40c550c9af0cc24
// PMC11200328 2e908547f7a36cd337dd6837420326a96118ca120c06eb35a5c6bc31aa015630

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};

const renal: Design = {
  slice: "rcc-treatment", population: FIRST_LINE, intervention: ["nivolumab", "cabozantinib"],
  comparator: ["sunitinib"], comparatorKind: "active",
};

const renalLimit = "Only patients who started treatment contributed safety data. The trial was open label and time on treatment differed between groups.";

const readings: Record<string, [Design, Endpoint, statement: string, limitation: string]> = {
  "p168-renal-os": [renal, "overall-survival",
    "Estimated overall survival at 24 months was 70% with nivolumab plus cabozantinib and 60% with sunitinib.",
    "These estimates describe a fixed time after randomisation. Longer follow-up of the same patients is available."],
  "p168-renal-pfs": [renal, "progression-free-survival",
    "At 24 months, an estimated 39.5% on nivolumab plus cabozantinib and 20.9% on sunitinib were alive without progression.",
    "This endpoint includes both progression and death. It cannot show how long patients lived after progression."],
  "p168-renal-imdc": [renal, "progression-free-survival",
    "Across IMDC risk groups, the authors reported that progression-free survival generally favoured nivolumab plus cabozantinib over sunitinib.",
    "The authors describe the direction of benefit. This comparison cannot establish equal benefit across risk groups."],
  "p168-renal-response": [renal, "objective-response",
    "Independent review confirmed a response in 180 of 323 patients on nivolumab plus cabozantinib and 93 of 328 on sunitinib.",
    "The response count leaves open how long responses lasted and whether a particular patient lived longer."],
  "p168-renal-severe": [renal, "adverse-event",
    "Grade 3 or 4 treatment-related adverse events occurred in 208 of 320 patients on nivolumab plus cabozantinib and 172 of 320 on sunitinib.", renalLimit],
  "p168-renal-stop": [renal, "treatment-discontinuation",
    "Treatment-related adverse events led 87 of 320 patients on nivolumab plus cabozantinib and 33 of 320 on sunitinib to stop a trial drug.",
    "Stopping either drug counted in the combination group. Some patients continued the other drug."],
};

const additions: Record<string, SliceAddition> = {
  "rcc-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p168-renal-treated", containedIn: "cm9er-itt", description: "CheckMate 9ER participants who received at least one dose of study treatment." },
  ] },
};

for (const rows of Object.values(batch)) {
  for (const row of rows) {
    const result = row.id;
    const [{ slice, population, comparatorKind, ...contrast }, endpoint, statement, limitation] = readings[result];
    const extra = additions[slice];
    const id = result + "-claim";
    const prognosis = row.groupBasis === "observed-outcome";
    const safety = row.endpointType === "safety";
    const rate = row.kind === "observed-proportion" || row.kind === "reported-percentage";
    const timeOrigin = "timeOrigin" in row && (row.timeOrigin === "diagnosis" || row.timeOrigin === "randomization")
      ? row.timeOrigin : undefined;
    const applicability: Record<string, string> = {};
    if ("subgroup" in row) applicability.subgroup = limitation;
    if ("analysis" in row) {
      if (row.analysis === "interim") applicability.immature = limitation;
      if (row.analysis === "exploratory" || row.analysis === "post-hoc") applicability.analysis = limitation;
    }
    extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
    extra.claims.push({
      id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin },
      kind: prognosis ? "prognosis" : safety ? "safety" : rate ? "rate" : "effect",
      evidence: [{
        result, direction: "supports", applicability,
        inference: prognosis ? "prognostic-association" : rate ? "rate-description" : "randomized-comparison",
      }],
    });
    extra.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limitation,
    });
  }
}

export function appendPool168(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
