import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool144-gu-mel-hnscc-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MCRPC } from "./metastatic-prostate/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC3471149 d259ab9054d5dd3ed3d0dd755d5d3b0f8e3fa4b26789eb8bb5b3697a269ea5ed
// PMC3683570 1ec0348cbdaf7e81be3288ccfb3d7c5f4062e27a2f232de2e8bd40694bafa9f1
// PMC3682658 d67a1c827798399b0f7bf147627a5fea15ccfef970c53f6e6bdc3038826f31a0
// PMC5228595 00eb6285a9de79a3f839c74eb095537d62eef7bcda531d57e65921883f1d8691

export function supplementPool144(byPmid: Record<string, unknown[]>) {
  for (const [pmid, rows] of Object.entries(batch)) {
    if (byPmid[pmid]) throw new Error("Pool 144 expected an unread paper for PMID " + pmid);
    byPmid[pmid] = rows;
  }
}

const extra: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p144-toparp", n: 50, description: "TOPARP-A (NCT01682772) participants who received olaparib after chemotherapy." },
    { id: "p144-toparp-evaluable", containedIn: "p144-toparp", n: 49, description: "Patients evaluable for the composite response after one loss to follow-up." },
    { id: "p144-toparp-measurable", containedIn: "p144-toparp-evaluable", n: 32, description: "Evaluable patients with measurable disease at baseline." },
    { id: "p144-toparp-positive", containedIn: "p144-toparp-evaluable", n: 16, description: "Patients classified as positive for DNA repair defects." },
    { id: "p144-toparp-negative", containedIn: "p144-toparp-evaluable", n: 33, description: "Patients classified as negative for DNA repair defects." },
  ],
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & { population: Situation };
const afterDocetaxel: Situation = { ...MCRPC, priorTaxane: ["given"] };
const designs: Record<keyof typeof batch, Design> = {
  "26510020": { population: afterDocetaxel, intervention: ["olaparib"], comparatorKind: "none" },
};

const marker = "The subgroups were small. Differences in prognosis could explain some of the response pattern. A treatment interaction cannot be estimated here.";
const toxicity = "The investigators assessed attribution. The small safety cohort gives limited precision for the frequency of this harm.";

// Keep the composite separate from radiologic response and the PSA component.
const composite = "TOPARP-A composite of RECIST response, PSA decline or circulating tumour cell conversion";
type Reading = [endpoint: Endpoint, statement: string, limit: string, assay?: string];
const readings: Record<string, Reading> = {
  "p144-toparp-composite": ["objective-response", "With olaparib, 16 of 49 evaluable patients met the composite response definition.",
    "A PSA decline or a change in circulating tumour cells could qualify without tumour shrinkage on imaging.", composite],
  "p144-toparp-psa": ["psa-response", "With olaparib, 11 of 49 evaluable patients had a PSA decline of at least 50%.",
    "The PSA response overlaps the other components and cannot establish longer survival."],
  "p144-toparp-partial": ["objective-response", "With olaparib, 6 of 32 patients with measurable disease had a confirmed partial response on imaging.",
    "This denominator excludes patients without measurable disease. The composite response also counted changes in blood markers.", "RECIST radiologic partial response"],
  "p144-toparp-positive": ["objective-response", "Among patients who tested positive for DNA repair defects, 14 of 16 met the composite response definition with olaparib.", marker, composite],
  "p144-toparp-negative": ["objective-response", "Among patients who tested negative for DNA repair defects, 2 of 33 met the composite response definition with olaparib.", marker, composite],
  "p144-toparp-os": ["overall-survival", "Median overall survival from study entry was 10.1 months in the olaparib cohort.",
    "This selected, previously treated cohort cannot show how survival would have differed with another treatment."],
  "p144-toparp-anemia": ["adverse-event", "Investigators reported grade 3 or 4 drug-related anaemia in 10 of 50 patients taking olaparib.", toxicity],
  "p144-toparp-fatigue": ["adverse-event", "Investigators reported grade 3 or 4 drug-related fatigue in 6 of 50 patients taking olaparib.", toxicity],
  "p144-toparp-stop": ["treatment-discontinuation", "Adverse events led 3 of 50 patients to stop olaparib permanently.",
    "Patients could also stop for progression. The count cannot estimate risk over a fixed duration of treatment."],
};

type Row = {
  id: string; endpointType: string; subgroup?: unknown; analysis?: string; timeOrigin?: string;
  maturity?: { final?: boolean; eventsObserved: number };
  confidenceInterval?: { lower: number; upper: number };
};

for (const pmid of Object.keys(batch) as (keyof typeof batch)[]) {
  const { population, comparatorKind, ...arms } = designs[pmid];
  const single = comparatorKind === "none";
  const rows: Row[] = batch[pmid];
  for (const row of rows) {
    const result = row.id;
    if (!readings[result]) throw new Error("Missing Pool 144 reading for " + result);
    const [endpoint, statement, limit, assay] = readings[result];
    const id = result + "-claim";
    const subgroup = !!row.subgroup;
    const clock = row.timeOrigin;
    const timeOrigin = clock === "registration" || clock === "randomization" ? clock : undefined;
    const applicability: Record<string, string> = {};
    if (subgroup) applicability.subgroup = limit;
    if (row.analysis === "post-hoc") applicability.analysis = limit;
    if (row.maturity?.final === false) applicability.immature = limit;
    if (row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) applicability.imprecise = limit;
    extra.bindings.push({ result, population, endpoint, comparatorKind, ...arms, assay });
    extra.claims.push({
      id, statement, situation: population, outcome: { endpoint, timeOrigin }, ...arms, assay,
      kind: row.endpointType === "safety" ? "safety" : single ? "rate" : "effect",
      evidence: [{
        result, direction: "supports", applicability,
        inference: single ? "single-arm" : subgroup ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    extra.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "There was no control group. " + limit : limit,
    });
  }
}

export function appendPool144(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  if (name !== "metastatic-prostate") return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
