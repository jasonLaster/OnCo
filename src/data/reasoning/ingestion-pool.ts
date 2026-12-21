import type { z } from "zod";
import type { PaperResult } from "@/lib/paper-result";
import type { ClaimInput, CohortSchema, DefeaterSchema, Endpoint, EvidenceLine, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";

export type SliceAddition = {
  cohorts: z.input<typeof CohortSchema>[];
  bindings: ResultBindingInput[];
  claims: ClaimInput[];
  defeaters: z.input<typeof DefeaterSchema>[];
};

/**
 * The shared wiring of a full-text ingestion pool (docs/INGESTION-WORKFLOW.md, stage 4).
 *
 * A pool module holds data: the cohorts each slice gains, the contrasts its trials make, the limitations of what they
 * report and one reading per result row. `definePool` turns each reading into a result binding, a claim and the
 * defeater that names the reading's limitation, the same three records every pool has written since pool 49. The
 * per-row judgements (claim kind, inference, which notes apply) are the pool's `rules`, so that a pool which reads
 * its rows differently says so in its own module rather than by copying and editing the loop.
 *
 * Nothing is built until `append` is first called, with the merged paper results: a pool module imports no other
 * module that reads them, so `paper-results.ts` can import the registry that lists it (`ingestion-pools.ts`).
 */

/** The contrast a reading makes, and the slice whose claims it joins. */
export type PoolDesign = Pick<ResultBindingInput, "comparatorKind" | "regimen"> & {
  intervention?: readonly InterventionItem[];
  comparator?: readonly InterventionItem[];
  slice: string;
  population: Situation;
};

/** A row of the merged paper results that a reading can cite: a kind of result with an endpoint type, and an id. */
export type PoolRow = (PaperResult extends infer T ? T extends unknown ? "endpointType" extends keyof T ? T : never : never : never) & { id: string };

/**
 * One reading: the result (after `prefix`), its design (a key of `designs`, or a design written in place), the
 * endpoint family it binds to, its limitation (a key of `limits`, or the text itself when the pool has no `limits`)
 * and the patient-facing statement of the claim. A pool whose rules can `describe` a row may leave the statement out.
 */
export type PoolReading<D extends string, L extends string> =
  readonly [result: string, design: D | PoolDesign, endpoint: Endpoint, limit: L, statement?: string];

/** What a rule sees besides the row. */
export type PoolContext = { result: string; limit: string; design: PoolDesign; endpoint: Endpoint };

export type PoolRules = {
  /** The notes on the evidence line, keyed by the way the row departs from the claim. Key order is kept. */
  applicability(r: PoolRow, c: PoolContext): Record<string, string>;
  kind(r: PoolRow, c: PoolContext): ClaimInput["kind"];
  inference(r: PoolRow, c: PoolContext): EvidenceLine["inference"];
  /**
   * Rows with no concurrent control. Their defeater is `<claim>-no-control`, open, and its statement is `note`
   * followed by the limitation; every other row's is `<claim>-limit`, residual, and states the limitation alone.
   */
  uncontrolled?: { when(r: PoolRow, c: PoolContext): boolean; note: string };
  /** The claim's time origin. By default the row's own, which may be undefined. */
  timeOrigin?(r: PoolRow, c: PoolContext): NonNullable<ClaimInput["outcome"]>["timeOrigin"];
  /** The statement for a reading that gives none, written from the row; undefined fails the build. */
  describe?(r: PoolRow, c: PoolContext): string | undefined;
};

const spansOne = (r: PoolRow) =>
  r.kind === "relative-effect" && !!r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1;

/**
 * A row that describes part of a trial or a second look at it: a subgroup, an exploratory or post-hoc analysis, or a
 * per-protocol set. Its claim is a `rate`, which states what was seen, and not an `effect`. A randomised contrast
 * keeps its randomised inference. The audits of Waves 90h and 90i apply this to the trial pools.
 */
export const descriptiveAnalysis = (r: PoolRow): boolean =>
  ("subgroup" in r && !!r.subgroup) || ("analysis" in r && (r.analysis === "exploratory" || r.analysis === "post-hoc"))
  || ("analysisSet" in r && r.analysisSet === "per-protocol");

/**
 * The rules most pools use: a note for an unplanned subgroup, an exploratory or post-hoc analysis, an interim or
 * immature result and a hazard ratio whose interval spans 1; a safety claim for safety rows and an effect claim
 * otherwise; a randomised comparison, or subgroup comparison, for every row but safety rows, which are described.
 */
export const DEFAULT_RULES: PoolRules = {
  applicability(r, { limit }) {
    const notes: Record<string, string> = {};
    if (r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
    if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
    if (r.analysis === "interim" || r.maturity?.final === false) notes.immature = limit;
    if (spansOne(r)) notes.imprecise = limit;
    return notes;
  },
  kind: r => r.endpointType === "safety" ? "safety" : "effect",
  inference: r => r.endpointType === "safety" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
};

export { spansOne as intervalSpansOne };

/** Per-slice additions keyed by the slice name used in the designs. */
export type SliceAdditions = Record<string, { [K in keyof SliceAddition]: Readonly<SliceAddition[K]> }>;

type PublishedResults = Readonly<Record<string, readonly PaperResult[]>>;
type SliceTarget = { [K in keyof SliceAddition]: readonly unknown[] };

/** A pool as the registry holds it: its full-text results and the call that wires it into a slice. */
export type IngestionPool = {
  readonly results: Record<string, unknown[]>;
  append(name: string, slice: SliceTarget, paperResults: PublishedResults): void;
};

export type PoolSpec<D extends string, L extends string> = {
  /** The pool number, for error messages. */
  pool: number;
  /**
   * The pool's full-text results, by PMID. A reading may cite any row of these papers in the merged results. When the
   * pool is listed in `ingestion-pools.ts`, `paper-results.ts` merges these from there.
   */
  results: Record<string, readonly unknown[]>;
  /** Prepended to every reading's result. */
  prefix?: string;
  /** The cohorts each slice gains, and any records written by hand; the readings are appended to these. */
  additions: SliceAdditions;
  designs?: Record<D, PoolDesign>;
  limits?: Record<L, string>;
  readings: readonly PoolReading<D, L>[];
  rules?: Partial<PoolRules>;
  /** Fail unless every row of these papers whose id starts `p<pool>-` has a reading. */
  complete?: boolean;
};

function build<D extends string, L extends string>(spec: PoolSpec<D, L>, paperResults: PublishedResults) {
  // Work on private arrays so a readonly preset can seed more than one pool.
  const additions: Record<string, SliceAddition> = Object.fromEntries(
    Object.entries(spec.additions).map(([name, a]) => [name, {
      cohorts: [...a.cohorts], bindings: [...a.bindings], claims: [...a.claims], defeaters: [...a.defeaters],
    }]),
  );
  const rules = { ...DEFAULT_RULES, ...spec.rules };
  const rows = new Map<string, PoolRow>();
  for (const pmid of Object.keys(spec.results)) {
    for (const r of paperResults[pmid] ?? []) if ("id" in r && r.id && "endpointType" in r) rows.set(r.id, r as PoolRow);
  }
  const read = new Set<string>();
  for (const [key, route, endpoint, limitation, reading] of spec.readings) {
    const result = (spec.prefix ?? "") + key;
    const r = rows.get(result);
    if (!r) throw new Error(`Missing Pool ${spec.pool} result ${result}`);
    if (read.has(result)) throw new Error(`Pool ${spec.pool} reads ${result} twice`);
    read.add(result);
    const design = typeof route === "string" ? spec.designs?.[route as D] : route;
    if (!design) throw new Error(`Pool ${spec.pool} has no design ${String(route)}`);
    const limit = spec.limits ? spec.limits[limitation] : limitation;
    if (!limit) throw new Error(`Pool ${spec.pool} has no limitation ${limitation}`);
    const c: PoolContext = { result, limit, design, endpoint };
    const { slice, population, comparatorKind, intervention, comparator, ...rest } = design;
    // Binding and claim inputs own mutable arrays. Never pass through a preset's const tuples.
    const contrast = {
      ...rest,
      ...(intervention && { intervention: [...intervention] }),
      ...(comparator && { comparator: [...comparator] }),
    };
    const extra = additions[slice];
    if (!extra) throw new Error(`Pool ${spec.pool} has no additions for ${slice}`);
    const id = result + "-claim";
    const statement = reading ?? rules.describe?.(r, c);
    if (!statement) throw new Error(`Missing Pool ${spec.pool} reading ${result}`);
    const uncontrolled = rules.uncontrolled?.when(r, c) ?? false;
    extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
    const kind = rules.kind(r, c);
    const applicability = rules.applicability(r, c);
    // An interval that spans no effect is a doubt about an effect claim only. On a rate, prognosis or safety claim the
    // note would answer nothing, and the row's defeater already states the same limit.
    if (kind !== "effect") delete applicability.imprecise;
    extra.claims.push({
      id, statement, situation: population, ...contrast, outcome: { endpoint, timeOrigin: rules.timeOrigin ? rules.timeOrigin(r, c) : r.timeOrigin },
      kind,
      evidence: [{ result, direction: "supports", applicability, inference: rules.inference(r, c) }],
    });
    extra.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: uncontrolled ? "open" : "residual",
      // A note written without a trailing space would otherwise run into the limit: "…improves outcomes.The analysis…".
      statement: uncontrolled ? `${rules.uncontrolled!.note.trimEnd()} ${limit}` : limit,
    });
  }
  if (spec.complete) {
    const unread = [...rows.keys()].filter(id => id.startsWith(`p${spec.pool}-`) && !read.has(id));
    if (unread.length) throw new Error(`Uncited Pool ${spec.pool} results ${unread.join(", ")}`);
  }
  return additions;
}

/** Appends a slice's additions to it, keeping the slice's own records first. */
export function appendAdditions(additions: SliceAdditions, name: string, slice: SliceTarget) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

/** A pool from its data: see the comment at the top of this file. */
export function definePool<D extends string, L extends string = string>(spec: PoolSpec<D, L>): IngestionPool {
  let additions: SliceAdditions | undefined;
  return {
    results: Object.fromEntries(Object.entries(spec.results).map(([pmid, rows]) => [pmid, [...rows]])),
    append(name, slice, paperResults) {
      additions ??= build(spec, paperResults);
      appendAdditions(additions, name, slice);
    },
  };
}
