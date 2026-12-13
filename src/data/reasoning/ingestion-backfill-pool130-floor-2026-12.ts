import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool130-floor-2026-12.json";
import { arms as glioma, rtTmz } from "./idh-mutant-glioma/bindings";
import { grade3 } from "./idh-mutant-glioma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC5806535 b65c12dfee95e5faae0ee6486d4c91f48a2f0c0bbfc6cbb921702fc41b652487
// (IRIS 28273028, ECHELON-2 30522922 and CHEMOVA 38580393 are owned by Pools 125 and 126.)

type Prior = { id?: string; kind: string; endpoint?: string; timeOrigin?: string; source: { text: string } };

export function supplementPool130(byPmid: Record<string, unknown[]>) {
  for (const [pmid, records] of Object.entries(batch)) {
    const rows = byPmid[pmid] as Prior[];
    for (const record of records) {
      if (record.id.startsWith("p130-")) {
        rows.push(record);
        continue;
      }
      const matches = rows.filter(r => r.kind === record.kind && r.endpoint === record.endpoint && r.id === record.id);
      if (matches.length !== 1) throw new Error("Pool 130 could not identify original result " + record.id);
      rows[rows.indexOf(matches[0])] = { ...matches[0], ...record };
    }
  }
  // The original five-year percentages are in the abstract. The full-text
  // Methods definition quoted with the adjusted HR applies to both estimates.
  const landmark = (byPmid["28801186"] as Prior[]).find(r => r.id === "idhg-catnon-interim-adj-5y");
  if (!landmark) throw new Error("Missing CATNON interim survival landmark");
  landmark.timeOrigin = "randomization";
}

const additions: Record<string, SliceAddition> = {
  "idh-mutant-glioma": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p130-cat-tmz", trial: "catnon", containedIn: "idhg-catnon-interim", n: 549, description: "CATNON interim toxicity report across groups allocated temozolomide during radiotherapy, after it or both." },
      { id: "p130-cat-finished", trial: "catnon", containedIn: "p130-cat-tmz", n: 262, description: "Patients who had completed or stopped adjuvant temozolomide by the first CATNON analysis." },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const cat = { slice: "idh-mutant-glioma", population: grade3("idh-mutant-astrocytoma") };
const designs = {
  adj: { ...cat, ...glioma.catnonAdjuvant },
  anyTmz: { ...cat, intervention: rtTmz, comparatorKind: "none", regimen: "Concurrent or adjuvant temozolomide or both" },
  cycles: { ...cat, intervention: rtTmz, comparatorKind: "none", regimen: "Adjuvant temozolomide" },
} satisfies Record<string, Design>;

const early = "This first interim analysis included both IDH-mutant and wild-type tumours. It compared adjuvant treatment across both concurrent treatment assignments. Follow-up was incomplete.";
const counts = "These are crude counts at the first interim analysis. They do not account for censoring. The study included both IDH-mutant and wild-type tumours.";
const toxicity = "The report gives a range across schedules. It cannot isolate the contribution of adjuvant treatment or predict toxicity for a particular molecular subtype.";

type Line = NonNullable<ClaimInput["evidence"]>[number];
const readings: [string, keyof typeof designs, Endpoint, Line["inference"], string, string][] = [
  ["cat-deaths", "adj", "overall-survival", "rate-description", "At the interim analysis, 92 of 373 people assigned adjuvant temozolomide and 129 of 372 assigned no adjuvant temozolomide had died.", counts],
  ["cat-progression", "adj", "clinical-progression", "rate-description", "Disease progressed in 144 of 373 people assigned adjuvant temozolomide and 200 of 372 assigned no adjuvant temozolomide.", counts],
  ["cat-pfs", "adj", "progression-free-survival", "randomized-comparison", "At the first interim analysis, the unadjusted hazard ratio for progression or death was 0.62 with adjuvant temozolomide versus none.", early],
  ["cat-pfs-median", "adj", "progression-free-survival", "randomized-comparison", "At the first interim analysis, median progression-free survival was 42.8 months with adjuvant temozolomide and 19 months without it.", early],
  ["cat-tox", "anyTmz", "adverse-event", "single-arm", "Across temozolomide schedules, 8% to 12% of patients had grade 3 or 4 toxicity.", toxicity],
  ["cat-platelets", "anyTmz", "adverse-event", "single-arm", "Across temozolomide schedules, 7% to 9% of patients had grade 3 or 4 thrombocytopenia.", toxicity],
  ["cat-delay", "cycles", "treatment-received", "single-arm", "Among 262 people who had completed or stopped adjuvant temozolomide, 167 had a cycle delayed.", "The analysis excluded people still taking treatment. Some delays were unrelated to treatment."],
];

const results = new Map(Object.values(batch).flat().map(r => [r.id, r] as const));
for (const [key, route, endpoint, inference, statement, limit] of readings) {
  const result = "p130-" + key;
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 130 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  const single = inference === "single-arm";
  const applicability: Record<string, string> = {};
  const subgroup = "subgroup" in r && r.subgroup && typeof r.subgroup === "object"
    ? (r.subgroup as { prespecified?: boolean })
    : undefined;
  if (subgroup && !subgroup.prespecified) applicability.subgroup = limit;
  if ("analysis" in r && r.analysis === "interim") applicability.immature = limit;
  const evidence: Line[] = [{ result, direction: "supports", inference, applicability }];
  const id = result + "-claim";
  extra.bindings.push({ result, endpoint, population, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast, outcome: { endpoint },
    kind: r.endpointType === "safety" ? "safety" : inference.startsWith("randomized") ? "effect" : "rate",
    evidence,
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis has no control group. " + limit : limit,
  });
}

export function appendPool130(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
