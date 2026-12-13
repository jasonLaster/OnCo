import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool186-pre2020-2026-12.json";
import { arms as hodgkin } from "./hodgkin-lymphoma/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC5819601 bb27ad178ca61555c15710b4f765a023165be7c0372f0d4538a9e4cf41365ce4
// NCT01712490 specifies randomisation as the progression clock.
// The ECHELON-1 manuscript predates the journal correction. Retain the corrected
// primary and interim ratios and follow-up already on file. The investigator
// landmark rates agree across versions. No new row replaces a later analysis.

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  population: Situation;
  slice: string;
};

const echelon: Design = { ...hodgkin.echelon, slice: "hodgkin-lymphoma" };

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const additions: Record<string, SliceAddition> = {
  "hodgkin-lymphoma": addition([]),
};

const pending = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p186-") && "endpointType" in r ? [[r.id, r] as const] : []));

function cite(result: string, design: Design, endpoint: Endpoint, statement: string, limit: string) {
  const row = pending.get(result);
  if (!row) throw new Error("Missing or repeated Pool 186 result " + result);
  pending.delete(result);
  const { slice, population, comparatorKind, ...contrast } = design;
  const extra = additions[slice];
  const id = result + "-claim";
  const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
  const rate = row.kind === "reported-percentage" || row.kind === "observed-proportion" || row.kind === "landmark-rate";
  const subgroup = row.subgroup || row.kind === "interaction-test" || row.kind === "effect-modification-claim";
  const applicability: Record<string, string> = {};
  if (row.subgroup) applicability.subgroup = limit;
  if (row.analysis === "exploratory") applicability.analysis = limit;
  if (row.maturity?.final === false) applicability.immature = limit;
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast, kind: safety ? "safety" : rate ? "rate" : "effect",
    outcome: { endpoint, timeOrigin: row.timeOrigin },
    evidence: [{
      result, direction: "supports", applicability,
      inference: rate ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

cite("p186-echelon-events", echelon, "event-free-survival",
  "Independent review counted 117 modified progression-free survival events among 664 patients assigned brentuximab plus AVD and 146 among 670 assigned ABVD.",
  "The endpoint included further treatment after an incomplete response. These counts ignore differences in follow-up time.");
cite("p186-echelon-investigator", echelon, "event-free-survival",
  "At 2 years, investigators estimated modified progression-free survival of 81.0% with brentuximab plus AVD and 74.4% with ABVD.",
  "Investigators knew which treatment patients received. The primary analysis used independent review of these same patients.");
cite("p186-echelon-additional", echelon, "treatment-received",
  "After frontline treatment, 36 of 664 patients assigned brentuximab plus AVD and 54 of 670 assigned ABVD received high-dose chemotherapy plus transplantation.",
  "Later treatment depended on response and clinical decisions. These counts cannot establish whether transplantation improved survival.");
cite("p186-echelon-stage", echelon, "event-free-survival",
  "The authors suggested that patients with stage IV disease might benefit more from brentuximab plus AVD.",
  "This observation came from several subgroup comparisons. The passage gives no interaction test showing that stage changed the effect.");
cite("p186-echelon-infection", echelon, "adverse-event",
  "Grade 3 or higher infections occurred in 116 of 662 patients on brentuximab plus AVD and 66 of 659 on ABVD.",
  "The safety analysis included treated patients. The recommendation for preventive growth factor support changed during enrolment.");
cite("p186-echelon-neuropathy", echelon, "adverse-event",
  "Grade 3 or higher peripheral neuropathy affected 70 of 662 patients on brentuximab plus AVD and 11 of 659 on ABVD.",
  "These counts describe severity among treated patients. They do not show how long symptoms persisted.");
cite("p186-echelon-lung", echelon, "adverse-event",
  "Grade 3 or higher pulmonary toxicity occurred in 5 of 662 patients on brentuximab plus AVD and 21 of 659 on ABVD.",
  "The authors counted events related to interstitial lung disease. The comparison changes both bleomycin and brentuximab exposure.");

if (pending.size) throw new Error("Uncited Pool 186 results " + [...pending.keys()].join(", "));

export function appendPool186(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
