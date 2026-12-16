import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { PaperResult } from "@/lib/paper-result";
import {
  ArgumentGraph, ClaimSchema, CohortSchema, ConsumerSchema, DefeaterSchema, EnrolmentEnvelopeSchema, ModelInputSchema, ResultBindingSchema,
  type ArgumentData, type CitedResult,
} from "@/lib/reasoning/argument";
import { DecisionModelSchema, type DecisionModel } from "@/lib/reasoning/decision";
import { canonical } from "../../packages/convex-mirror/convex/lib/canonical.js";
import { COLLECTIONS } from "../../packages/convex-mirror/convex/lib/collections.js";
import { fingerprint } from "../../packages/convex-mirror/fingerprint.mjs";

/** The schema of each collection of a slice, under the name the slice gives the collection. */
export const MEMBER_SCHEMAS = {
  claims: ClaimSchema, defeaters: DefeaterSchema, bindings: ResultBindingSchema, cohorts: CohortSchema, consumers: ConsumerSchema,
  inputs: ModelInputSchema, decisions: DecisionModelSchema,
} satisfies Record<keyof typeof COLLECTIONS, z.ZodType>;
export type Collection = keyof typeof MEMBER_SCHEMAS;
export const isCollection = (name: string): name is Collection => Object.hasOwn(MEMBER_SCHEMAS, name);

/** The argument graph as an edition carries it: what `evidence.py materialise-graph` writes. */
export type RawSlice = Record<string, unknown[]>;
export type RawGraph = {
  cohortProtocols: { trial: string; cohorts: string[]; envelope: unknown }[];
  slices: [name: string, slice: RawSlice][];
};

export function readGraph(file: string): RawGraph {
  const bytes = readFileSync(file);
  return JSON.parse((file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString("utf8"));
}

/** What JSON carries of a value: no key that holds undefined, and nothing but plain objects and arrays. */
export const viaJson = <T>(value: T): T => JSON.parse(JSON.stringify(value));
/** The same with every object's keys sorted, which is how a body is stored and so how an edition returns it. */
export const asStored = <T>(value: T): T => JSON.parse(canonical(viaJson(value)));

/** `citableResults` of src/data/reasoning/index.ts, over any corpus of results. */
export function citable(paperResults: Record<string, PaperResult[]>): Map<string, CitedResult> {
  const out = new Map<string, CitedResult>();
  for (const [pmid, results] of Object.entries(paperResults)) {
    for (const result of results) {
      const rid = "id" in result ? result.id : undefined;
      if (!rid) continue;
      if (out.has(rid)) throw new Error(`Result id ${rid} is used by ${out.get(rid)!.pmid} and ${pmid}`);
      out.set(rid, { pmid, result });
    }
  }
  return out;
}

/**
 * The end of src/data/reasoning/index.ts, from `const slices` on, applied to slices that came from an edition:
 * each collection is concatenated across slices in registry order and parsed by its schema, and the cohort
 * protocols are attached afterwards, exactly as the assembler does. Nothing here reads src/data/reasoning.
 */
export function assemble(raw: RawGraph): { argumentData: Required<ArgumentData>; decisionModels: DecisionModel[] } {
  const slices = raw.slices.map(([, slice]) => slice);
  const all = <C extends Collection>(name: C) => z.array(MEMBER_SCHEMAS[name]).parse(slices.flatMap(s => s[name] ?? []));
  const cohorts = all("cohorts");
  const byId = new Map(cohorts.map(c => [c.id, c]));
  for (const row of raw.cohortProtocols) for (const id of row.cohorts) {
    const cohort = byId.get(id);
    if (!cohort || cohort.trial !== row.trial || cohort.envelope) {
      throw new Error(`Missing, mismatched or already covered cohort: ${row.trial}/${id}`);
    }
    cohort.envelope = EnrolmentEnvelopeSchema.parse(row.envelope);
  }
  return {
    argumentData: {
      claims: all("claims"), defeaters: all("defeaters"), bindings: all("bindings"), cohorts, consumers: all("consumers"), inputs: all("inputs"),
    },
    decisionModels: all("decisions"),
  };
}

/**
 * The raw slices with every member as its schema returns it: the form in which their key order can be compared.
 * A slice keeps the order of its own collections, which an edition records. `form` is applied to each member first.
 */
export const parsedSlices = (slices: RawGraph["slices"], form: <T>(value: T) => T = value => value) => slices.map(([name, slice]) =>
  [name, Object.fromEntries(Object.entries(slice).map(([key, members]) => {
    if (!isCollection(key)) throw new Error(`Slice ${name} has an unknown collection ${key}`);
    return [key, z.array(MEMBER_SCHEMAS[key]).parse(form(members))];
  }))] as const);

export const LINES = [
  "argumentData", "decisionModels", "citableResults", "paperResults", "argumentGraph", "namedSlices (insertion order)",
  "namedSlices (sorted keys)", "built (all but the insertion-order slices)",
] as const;
export type Fingerprints = Record<(typeof LINES)[number], string>;

/**
 * The eight lines scripts/reasoning/ingestion-identity.ts prints, for any source of the same six things. The graph
 * is built here, from the data and results given, with the cancer hierarchy of the entity corpus: entities are not
 * in an edition, so both sides of a comparison take it from git.
 */
export function fingerprints(source: {
  argumentData: ArgumentData; decisionModels: DecisionModel[]; paperResults: Record<string, PaperResult[]>;
  slices: unknown; sortedSlices: unknown; cancerParents: ReadonlyMap<string, string>; graph?: ArgumentGraph;
}): Fingerprints {
  const results = citable(source.paperResults);
  const lines: [string, string][] = [
    ["argumentData", fingerprint(source.argumentData)],
    ["decisionModels", fingerprint(source.decisionModels)],
    ["citableResults", fingerprint(results)],
    ["paperResults", fingerprint(source.paperResults)],
    ["argumentGraph", fingerprint(source.graph ?? new ArgumentGraph(source.argumentData, results, { cancerParents: source.cancerParents }))],
    ["namedSlices (insertion order)", fingerprint(source.slices)],
    ["namedSlices (sorted keys)", fingerprint(source.sortedSlices, true)],
  ];
  const built = createHash("sha256").update(lines.filter(([k]) => k !== "namedSlices (insertion order)").map(([k, v]) => k + " " + v).join("\n")).digest("hex");
  return Object.fromEntries([...lines, ["built (all but the insertion-order slices)", built]]) as Fingerprints;
}
