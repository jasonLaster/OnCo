import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { advanced, arms as metastatic } from "./metastatic-nsclc/bindings";
import { ALK } from "./metastatic-nsclc/situations";

const additions: Record<string, SliceAddition> = {
  "metastatic-nsclc": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [{
      id: "p153-crown-no-brain-mets-cohort", trial: "crown", containedIn: "crown-itt",
      description: "CROWN participants without brain metastases at baseline.",
    }],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };

function comparison(slice: string, design: Design) {
  const extra = additions[slice];
  const { population, intervention, comparator } = design;
  return (result: string, endpoint: Endpoint, statement: string, limit: string, doubt?: "analysis" | "immature" | "subgroup") => {
    const id = result + "-claim";
    const safety = endpoint === "adverse-event";
    extra.bindings.push({ result, endpoint, ...design });
    extra.claims.push({
      id, statement, situation: population, intervention, comparator, outcome: { endpoint },
      kind: safety ? "safety" : "effect",
      evidence: [{
        result, direction: "supports", inference: safety ? "observational-comparison" : doubt === "subgroup" ? "randomized-subgroup" : "randomized-comparison",
        applicability: doubt === "subgroup" ? { subgroup: limit, analysis: limit } : doubt ? { [doubt]: limit } : {},
      }],
    });
    extra.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

// CROWN stopped central review after the three-year analysis. The later
// investigator assessment and the original primary test have different readers.
const crown = comparison("metastatic-nsclc", { population: advanced(ALK), ...metastatic.crown, comparatorKind: "active" });
crown("p153-crown-bicr", "progression-free-survival",
  "At the planned interim analysis, blinded central review found a hazard ratio for progression or death of 0.28 with lorlatinib versus crizotinib.",
  "The follow-up paper quotes the original interim result. The investigators assessed later scans themselves, so the original P value applies only to the central review.", "immature");

const crownNoBrainMets = comparison("metastatic-nsclc", {
  population: { ...advanced(ALK), cnsMetastasisStatus: ["none"] }, ...metastatic.crown, comparatorKind: "active",
});
crownNoBrainMets("p153-crown-no-brain-mets", "progression-free-survival",
  "Among patients without brain metastases at baseline, investigators reported a hazard ratio for progression or death of 0.24 with lorlatinib versus crizotinib.",
  "The investigators examined this subgroup after the fact. They did not test whether the treatment effect differed according to the presence of brain metastases.", "subgroup");

export function appendPool153(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
