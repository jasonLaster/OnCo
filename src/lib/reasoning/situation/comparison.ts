import { DIMENSIONS, DIMENSION_META, DIMENSION_NAMES, type Dimension } from "./dimensions";
import { cancerAncestors } from "./hierarchy";
import { situationBranches, situationDimensions, type Situation, type SituationOrUnion } from "./schema";

/** Whether a dimension may describe people with this cancer: the cancer or one of its ancestors is in its scope. */
export function dimensionInScope(d: Dimension, cancer: string, cancerParents?: ReadonlyMap<string, string>): boolean {
  const scope = DIMENSION_META[d].cancers;
  if (scope === "all") return true;
  return scope.includes(cancer) || cancerAncestors(cancer, cancerParents).some(a => scope.includes(a));
}

export type ScopeViolation = { dimension: Dimension; cancer: string };

/**
 * The dimensions a situation restricts outside their declared cancers: polyp size in prostate cancer, receptor status
 * in colon cancer. Each branch of a union is checked against its own cancer. Empty when the situation is in scope.
 */
export function validateSituationScope(s: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): ScopeViolation[] {
  return situationBranches(s).flatMap(b => situationDimensions(b).filter(d => b[d] !== undefined && !dimensionInScope(d, b.cancer, cancerParents)).map(d => ({ dimension: d, cancer: b.cancer })));
}

/** How many of the given situations restrict each dimension; a dimension none restricts is dead. */
export function dimensionLiveness(situations: Iterable<SituationOrUnion>): { live: Dimension[]; dead: Dimension[]; uses: Record<Dimension, number> } {
  const uses = Object.fromEntries(DIMENSION_NAMES.map(d => [d, 0])) as Record<Dimension, number>;
  for (const s of situations) for (const b of situationBranches(s)) for (const d of situationDimensions(b)) if (b[d] !== undefined) uses[d]++;
  return { live: DIMENSION_NAMES.filter(d => uses[d] > 0), dead: DIMENSION_NAMES.filter(d => uses[d] === 0), uses };
}

/**
 * A DECLARED IMPLICATION between two dimensions, within some cancers: everyone whose `if` dimension takes one of
 * `if.values` takes one of `then.values` on the `then` dimension. Its contrapositive holds too, and is applied:
 * someone outside `then.values` is outside `if.values`. Only definitions go here, never an association, however
 * strong: an implication rewrites who a situation holds.
 *
 * Considered and not declared:
 * - A BRCA-mutated tumour as HRD-positive. PAOLA-1 and PRIMA define HRD by MyChoice, which counts a tumour BRCA mutation
 *   as positive, but the corpus records that PAOLA-1's BRCA group was found by other testing and does not nest exactly
 *   inside its MyChoice group (cohort `paola-brca`, citing the paper's Table 1, footnote a). `tumourBrca` here does
 *   not name the test, so the implication would be false for some of the people it describes.
 * - A metastatic `phase` as stage IV. `clinicalStage` is the stage before any treatment; someone treated for metastatic
 *   recurrence after stage II disease is in a metastatic phase and stage II.
 */
export type Implication = {
  id: string;
  cancers: readonly string[];
  if: { dimension: Dimension; values: readonly string[] };
  then: { dimension: Dimension; values: readonly string[] };
  basis: string;
};

export const DIMENSION_IMPLICATIONS: readonly Implication[] = [
  {
    id: "pancreas-metastatic-scan-is-stage-iv", cancers: ["pancreatic"],
    if: { dimension: "resectability", values: ["metastatic"] }, then: { dimension: "clinicalStage", values: ["IV"] },
    basis: "AJCC 8th edition, exocrine pancreas: stage IV is any T, any N, M1, and distant metastasis on the staging scan is M1.",
  },
  {
    id: "pancreas-stage-iv-is-metastatic-scan", cancers: ["pancreatic"],
    if: { dimension: "clinicalStage", values: ["IV"] }, then: { dimension: "resectability", values: ["metastatic"] },
    basis: "AJCC 8th edition, exocrine pancreas: only M1 disease is stage IV; T4 disease without distant metastasis is stage III, the locally advanced class.",
  },
  {
    id: "gtn-stage-iv-is-high-risk", cancers: ["gestational-trophoblastic"],
    if: { dimension: "clinicalStage", values: ["IV"] },
    then: { dimension: "gtnSetting", values: ["high", "induction", "pstt-local", "pstt-spread", "other"] },
    basis: "In conventional gestational trophoblastic neoplasia, FIGO stage IV is high risk even with a score below 7. Check the stage and risk group together (FIGO 2025 update, PMC12411817).",
  },
];

/** Each declared implication with its contrapositive, so that a restriction on either side narrows the other. */
const IMPLICATION_STEPS: { cancers: readonly string[]; from: Dimension; within: readonly string[]; to: Dimension; values: readonly string[] }[] =
  DIMENSION_IMPLICATIONS.flatMap(r => [
    { cancers: r.cancers, from: r.if.dimension, within: r.if.values, to: r.then.dimension, values: r.then.values },
    {
      cancers: r.cancers, from: r.then.dimension, within: DIMENSIONS[r.then.dimension].filter(v => !r.then.values.includes(v)),
      to: r.if.dimension, values: DIMENSIONS[r.if.dimension].filter(v => !r.if.values.includes(v)),
    },
  ]);

const exhaustiveDimensions = DIMENSION_NAMES.filter(d => DIMENSION_META[d].exhaustive);
const normalized = new WeakMap<Situation, { parents?: ReadonlyMap<string, string>; out: Situation }>();

/**
 * A situation with every declared implication applied until nothing changes, and every exhaustive dimension restricted
 * to all its values left open. The people are the same; only the writing is. A dimension an implication would empty
 * is left as written: the situation contradicts a definition, which `validateSituationScope`'s callers report, and
 * emptying it would silently make it hold nobody.
 */
export function normalizeSituation(s: Situation, cancerParents?: ReadonlyMap<string, string>): Situation {
  const hit = normalized.get(s);
  if (hit && hit.parents === cancerParents) return hit.out;
  const out: Record<string, unknown> = { ...s };
  const cancers = [s.cancer, ...cancerAncestors(s.cancer, cancerParents)];
  for (let changed = true; changed;) {
    changed = false;
    for (const step of IMPLICATION_STEPS) {
      if (!step.cancers.some(c => cancers.includes(c))) continue;
      const from = out[step.from] as readonly string[] | undefined;
      if (!from || !from.every(v => step.within.includes(v))) continue;
      const cur = out[step.to] as readonly string[] | undefined;
      const next = (cur ?? DIMENSIONS[step.to]).filter(v => step.values.includes(v));
      if (!next.length || (cur && next.length === cur.length)) continue;
      out[step.to] = next;
      changed = true;
    }
  }
  for (const d of exhaustiveDimensions) {
    const v = out[d] as readonly string[] | undefined;
    if (v && DIMENSIONS[d].every(x => v.includes(x))) delete out[d];
  }
  const result = out as Situation;
  normalized.set(s, { parents: cancerParents, out: result });
  return result;
}

/**
 * How one dimension of a result's population stands against the claim's situation:
 * - match: the result counted only people the claim speaks for, on this dimension.
 * - broader: the result also counted people outside the claim (a whole-trial estimate used for a subgroup).
 * - narrower: the result counted only some of the values the claim speaks for (a stage II-IIIA subgroup cited for a
 *   claim about IB-IIIA). Nobody outside the claim was counted, but part of the claim's people were not measured.
 * - partial: the result's population overlaps the claim's on this dimension but includes other values as well as
 *   excluding some, so neither contains the other.
 * - differs: no overlap; the result was measured in other people (no immunotherapy where the claim requires it).
 * - unrestricted-claim: the claim does not restrict this dimension and the result does. No gap for the claim.
 */
export type GapKind = "match" | "broader" | "narrower" | "partial" | "differs";
export type DimensionGap = { dimension: Dimension | "cancer"; kind: Exclude<GapKind, "match">; claim: readonly string[] | "any"; result: readonly string[] | "any" };

const valuesOf = (s: Situation, d: Dimension): readonly string[] | undefined => s[d] as readonly string[] | undefined;

/**
 * How a result's cancer stands against a claim's: the same, a strict ancestor (broader: a colorectal trial cited for a
 * colon claim), a strict descendant (narrower: a colon cohort cited for a colorectal claim), or unrelated (differs).
 */
export function cancerRelation(claim: string, result: string, cancerParents?: ReadonlyMap<string, string>): GapKind {
  if (claim === result) return "match";
  if (cancerAncestors(claim, cancerParents).includes(result)) return "broader";
  if (cancerAncestors(result, cancerParents).includes(claim)) return "narrower";
  return "differs";
}

/**
 * The people a dimension admits. A restriction admits its values. Open admits every value and, unless the dimension
 * is exhaustive, also the people nobody classified on it: open is then the top of the order, strictly above a
 * restriction that lists every value. A claim about "CPG 1 to 5" speaks for people whose group was assigned; a
 * population that never recorded the group is broader than that claim, not equal to it. An exhaustive dimension has
 * no unclassified people (everyone has an age), so open and every value are the same people.
 */
const UNCLASSIFIED = "\u0000unclassified";
const openValues = Object.fromEntries(DIMENSION_NAMES.map(d => [
  d, new Set<string>(DIMENSION_META[d].exhaustive ? DIMENSIONS[d] : [...DIMENSIONS[d], UNCLASSIFIED]),
])) as unknown as Record<Dimension, ReadonlySet<string>>;
const admitted = (s: Situation, d: Dimension): ReadonlySet<string> => {
  const values = valuesOf(s, d);
  return values ? new Set(values) : openValues[d];
};

/** How the set `other` stands against `reference`: exactly one of the five kinds. */
function relateSets(reference: ReadonlySet<string>, other: ReadonlySet<string>): GapKind {
  let inside = 0;
  for (const v of other) if (reference.has(v)) inside++;
  if (inside === 0) return "differs";
  if (inside === other.size) return other.size === reference.size ? "match" : "narrower";
  return inside === reference.size ? "broader" : "partial";
}

function cancerGap(claim: Situation, branches: Situation[], cancerParents?: ReadonlyMap<string, string>): DimensionGap | undefined {
  const cancers = [...new Set(branches.map(b => b.cancer))];
  const kinds = cancers.map(c => cancerRelation(claim.cancer, c, cancerParents));
  if (kinds.every(k => k === "match")) return undefined;
  const has = (k: GapKind) => kinds.includes(k);
  // A union reaching both inside and outside the claim's cancer overlaps it without containing it.
  const kind: DimensionGap["kind"] = has("broader") ? "broader"
    : has("differs") ? (has("match") || has("narrower") ? "partial" : "differs")
      : "narrower";
  return { dimension: "cancer", kind, claim: [claim.cancer], result: cancers };
}

/**
 * The gaps between the people a claim speaks for and the people a result counted. Empty when the result is direct.
 *
 * A result population may be a union of situations (disjunctive eligibility); it is compared dimension by dimension
 * through its projection, the union of its branches' values, which is exact for one dimension at a time. Cancers are
 * compared through `cancerParents` (the corpus `parent` links) when given: a colorectal trial cited for a colon claim is
 * broader, not different. Both sides are read normalized (`normalizeSituation`): a result in metastatic-on-scan
 * pancreatic cancer is a result in stage IV, and every value of an exhaustive dimension is the open dimension. A gap is
 * reported only on a dimension the claim itself writes down.
 *
 * A `narrower` gap is not a way the result counted people the claim does not speak for; it marks a part of the claim's
 * people the result did not measure. Whether that matters depends on the claim's other lines: `ArgumentGraph.lineGaps`
 * reports it only when no other supporting line covers the rest.
 */
export function situationGaps(claim: Situation, result: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): DimensionGap[] {
  const branches = situationBranches(result).map(b => normalizeSituation(wellFormed(b), cancerParents));
  const written = wellFormed(claim);
  const norm = normalizeSituation(written, cancerParents);
  const gaps: DimensionGap[] = [];
  const cg = cancerGap(claim, branches, cancerParents);
  if (cg) gaps.push(cg);
  for (const d of situationDimensions(written)) {
    const c = valuesOf(written, d);
    if (!c) continue;
    const r = new Set<string>();
    for (const b of branches) admitted(b, d).forEach(v => r.add(v));
    const kind = relateSets(admitted(norm, d), r);
    if (kind === "match") continue;
    const open = branches.some(b => !valuesOf(b, d));
    gaps.push({ dimension: d, kind, claim: valuesOf(norm, d) ?? c, result: open ? "any" : [...r] });
  }
  return disjointUnionGaps(norm, branches, gaps, cancerParents);
}

/**
 * A situation whose dimension values are all arrays of strings, which is what the schema says they are. A value read from
 * untyped data (a JSON file, a form) may be one string, a number or an object: a lone string is read as the one value
 * it names, anything else as the dimension left unstated. The same object comes back when nothing is malformed, so that
 * `normalizeSituation`'s cache still hits.
 */
function wellFormed(s: Situation): Situation {
  let out: Record<string, unknown> | undefined;
  for (const d of situationDimensions(s)) {
    const v = (s as Record<string, unknown>)[d];
    if (v === undefined || (Array.isArray(v) && v.every(x => typeof x === "string"))) continue;
    out ??= { ...s };
    if (Array.isArray(v)) { const strings = v.filter(x => typeof x === "string"); if (strings.length) out[d] = strings; else delete out[d]; }
    else if (typeof v === "string") out[d] = [v];
    else delete out[d];
  }
  return (out ?? s) as Situation;
}

/**
 * A union of populations is read one dimension at a time through its projection, which is exact only while some branch
 * overlaps the claim. A claim for stage II with nodes negative, against a population of stage II with nodes positive
 * OR stage III with nodes negative, projects onto stage II-III and nodes positive-or-negative: each dimension is only
 * broader, yet no one in either branch is a person the claim speaks for. When no branch overlaps the claim, every
 * dimension on which some branch lies wholly outside it is reported as `differs`.
 */
function disjointUnionGaps(claim: Situation, branches: Situation[], gaps: DimensionGap[], cancerParents?: ReadonlyMap<string, string>): DimensionGap[] {
  if (branches.length < 2) return gaps;
  const outside = (b: Situation): (Dimension | "cancer")[] => [
    ...(cancerRelation(claim.cancer, b.cancer, cancerParents) === "differs" ? ["cancer" as const] : []),
    ...situationDimensions(claim, b).filter(d => (valuesOf(claim, d) || valuesOf(b, d)) && relateSets(admitted(claim, d), admitted(b, d)) === "differs"),
  ];
  const per = branches.map(outside);
  if (per.some(x => x.length === 0)) return gaps;
  const dims = new Set(per.flat());
  const out = gaps.map(g => (dims.has(g.dimension) && g.kind !== "differs" ? { ...g, kind: "differs" as const } : g));
  if (!out.some(g => g.kind === "differs")) {
    const d = [...dims][0]!;
    out.push({ dimension: d, kind: "differs", claim: d === "cancer" ? [claim.cancer] : valuesOf(claim, d) ?? "any", result: d === "cancer" ? [...new Set(branches.map(b => b.cancer))] : [...new Set(branches.flatMap(b => [...admitted(b, d)]))] });
  }
  return out;
}

/** True when every person in `inner` is also in `outer`: every gap is only `narrower`, inner being a subset. */
export function within(inner: SituationOrUnion, outer: SituationOrUnion, cancerParents?: ReadonlyMap<string, string>): boolean {
  // Every branch of inner must lie inside some branch of outer. Sound, not complete: a branch of inner split across
  // two branches of outer is reported as not within. An outer branch is read with its implications written out, so
  // that a restriction it only implies still binds.
  return situationBranches(inner).every(i => situationBranches(outer).some(o =>
    situationGaps(normalizeSituation(o, cancerParents), i, cancerParents).every(g => g.kind === "narrower")));
}

/**
 * How `other` stands against `reference` on one dimension, as a set relation: exactly one of match, broader, narrower,
 * partial or differs. It is the relation `situationGaps(reference, other)` reports, extended to dimensions the
 * reference leaves open, and it is dual: `dimensionRelation(a, b, d)` is broader exactly when `dimensionRelation(b, a,
 * d)` is narrower. `within(inner, outer)` holds exactly when every dimension of inner is match or narrower against outer.
 * Both situations are read normalized (`normalizeSituation`).
 */
export function dimensionRelation(reference: Situation, other: Situation, d: Dimension, cancerParents?: ReadonlyMap<string, string>): GapKind {
  return relateSets(admitted(normalizeSituation(reference, cancerParents), d), admitted(normalizeSituation(other, cancerParents), d));
}

/** One cell of a claim's situation: a single value on each dimension a coverage check splits it by. */
export type CoverageCell = Partial<Record<Dimension, string>>;

/** Above this many cells the check falls back to one dimension at a time, which is what the marginal check already does. */
const MAX_COVERAGE_CELLS = 50_000;

/**
 * The cells of a claim's situation that no supporting population measured.
 *
 * `ArgumentGraph.narrowerCovered` asks one dimension at a time whether the supporting lines together measured every
 * value the claim speaks for. That misses an empty cell: lines measuring stage IB with PD-L1 below 1% and stage II-IIIA
 * with PD-L1 of 50% or more cover every stage and both PD-L1 bands, yet nobody with stage IB and PD-L1 of 50% or more
 * was measured. This checks the Cartesian product of the claim's values over the dimensions on which some line
 * measured only part of them (narrower or partial); a cell is covered when one population admits all of its values.
 * A population that differs from the claim on a dimension covers none of its cells there: that is indirectness, which
 * the line's own gap reports. Populations in an unrelated cancer cover nothing.
 */
export function jointCoverageGaps(claim: Situation, supporting: readonly SituationOrUnion[], cancerParents?: ReadonlyMap<string, string>): CoverageCell[] {
  const branches = supporting.flatMap(situationBranches).filter(b => cancerRelation(claim.cancer, b.cancer, cancerParents) !== "differs");
  if (!branches.length) return [];
  const dims = situationDimensions(claim).filter(d => {
    const c = valuesOf(claim, d);
    return c !== undefined && branches.some(b => {
      const v = valuesOf(b, d);
      if (!v) return false;
      const inside = c.filter(x => v.includes(x)).length;
      return inside > 0 && inside < c.length;
    });
  });
  if (!dims.length) return [];
  const covers = (b: Situation, cell: CoverageCell) => (Object.keys(cell) as Dimension[]).every(d => {
    const v = valuesOf(b, d);
    return !v || v.includes(cell[d]!);
  });
  const size = dims.reduce((n, d) => n * valuesOf(claim, d)!.length, 1);
  const grid: CoverageCell[] = size <= MAX_COVERAGE_CELLS
    ? dims.reduce<CoverageCell[]>((cells, d) => cells.flatMap(cell => valuesOf(claim, d)!.map(v => ({ ...cell, [d]: v }))), [{}])
    : dims.flatMap(d => valuesOf(claim, d)!.map(v => ({ [d]: v }) as CoverageCell));
  return grid.filter(cell => !branches.some(b => covers(b, cell)));
}

/** One line per restricted dimension, for reports. A union prints its branches joined by OR. */
export function describeSituation(s: SituationOrUnion): string {
  return situationBranches(s).map(b => {
    const parts = [b.cancer, ...situationDimensions(b).flatMap(d => (valuesOf(b, d) ? [`${d}=${valuesOf(b, d)!.join("|")}`] : []))];
    return parts.join("; ");
  }).join("  OR  ");
}
