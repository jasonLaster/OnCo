import { z } from "zod";
import { analysisSet, comparisonContext, TIME_ORIGINS } from "../paper-result";
import type { ArgumentGraph } from "./argument";

const label = z.string().trim().min(1);
const count = z.number().int().nonnegative();
const ids = z.array(label).min(1).refine(xs => new Set(xs).size === xs.length, "Repeated reference");
const timing = z.strictObject({
  at: z.enum(["baseline-clinical", "randomization", "pre-treatment", "surgery", "post-treatment", "follow-up", "unknown"]),
  basis: z.enum(["stated", "inferred", "unknown"]), evidence: label,
});
export const AnalysisSchema = z.strictObject({
  id: label, cohort: label, endpoint: label, arms: ids, scale: label, model: label,
  selection: z.enum(["matched", "unmatched", "randomized", "other"]), analysisSet: analysisSet.optional(),
  adjustment: comparisonContext.shape.adjustment, origin: z.enum(TIME_ORIGINS).optional(),
  window: label.optional(), assessor: label.optional(), cut: label.optional(), denominatorReason: label.optional(),
});
export const BaselineMeasurementSchema = z.strictObject({
  cohort: label, arm: label, variable: label, unit: label, assay: label.optional(), timing,
  eligible: count, measured: count, missing: count, regions: ids,
  levels: z.array(z.strictObject({ id: label, n: count, percent: z.number().min(0).max(100).optional(), decimals: count.max(6).optional() })),
  partition: z.enum(["exclusive-complete", "partial", "overlapping", "nested"]),
  conflict: label.optional(),
});
export const SubgroupFamilySchema = z.strictObject({
  id: label, analysis: label, modifier: label, timing, prespecified: z.boolean().nullable(),
  structure: z.enum(["exclusive", "nested", "overlapping", "continuous"]), multiplicity: label.optional(),
  levels: z.array(z.strictObject({ id: label, definition: label, cohort: label.optional(), threshold: label.optional(), sourceLabel: label.optional() })),
  unclassified: count.nullable(),
});
const item = z.strictObject({
  id: label, analysis: label, regions: ids, result: label.optional(),
  status: z.enum(["verified", "pending", "conflicting", "inaccessible", "unreported", "inapplicable"]),
  inspected: ids.optional(), note: label.optional(),
});
const estimate = item.extend({
  kind: z.literal("estimate"), levels: ids, jointRegion: label.optional(), denominatorRegion: label.optional(),
  denominators: z.array(z.strictObject({ arm: label, n: count })).min(1).optional(),
});
const test = item.extend({
  kind: z.literal("test"), family: label, levels: z.array(label), appliesTo: z.array(label),
  model: label, scale: label, contrast: label,
});
export const PublicationSchema = z.strictObject({
  paperCohorts: z.array(z.strictObject({ id: label, description: label })).optional(),
  pmid: z.string().regex(/^[1-9]\d+$/), scope: label, inspected: ids,
  analyses: z.array(AnalysisSchema), families: z.array(SubgroupFamilySchema),
  baselines: z.array(BaselineMeasurementSchema), rows: z.array(z.discriminatedUnion("kind", [estimate, test])),
});
export type Publication = z.infer<typeof PublicationSchema>;
type Estimate = z.infer<typeof estimate>;

function index<T extends { id: string }>(items: T[]) {
  const map = new Map(items.map(item => [item.id, item]));
  if (map.size !== items.length) throw Error("Duplicate registry id");
  return (id: string) => {
    const found = map.get(id);
    if (!found) throw Error("Unresolved reference " + id);
    return found;
  };
}

export function baselineErrors(b: Publication["baselines"][number]) {
  const errors: string[] = [];
  index(b.levels);
  if (b.measured + b.missing !== b.eligible) errors.push("measured + missing");
  if (b.partition === "exclusive-complete" && b.levels.reduce((n, l) => n + l.n, 0) !== b.measured) errors.push("partition");
  for (const l of b.levels) {
    if (l.n > b.measured) errors.push("level exceeds measured");
    if (l.percent != null && (!b.measured || Math.abs(100 * l.n / b.measured - l.percent) > 0.5 * 10 ** -(l.decimals ?? 0) + 1e-9)) errors.push("percentage");
  }
  return errors;
}

/** A reverse index keeps old serialized results readable. An empty array means migrated with no linked test. */
export function compileDepth(graph: ArgumentGraph, publications: Publication[]) {
  const links = new Map<string, string[]>(), seen = new Set<string>();
  const cohort = (id: string) => {
    const c = graph.cohorts.get(id);
    if (!c) throw Error("Unknown cohort " + id);
    for (const parent of [c.containedIn ?? []].flat()) {
      const n = graph.cohorts.get(parent)?.n;
      if (n != null && c.n != null && c.n > n) throw Error("Child exceeds parent " + id);
    }
    return c;
  };
  const pmids = new Set<string>();
  for (const input of publications) {
    const p = PublicationSchema.parse(input);
    if (pmids.has(p.pmid)) throw Error("Repeated publication " + p.pmid);
    pmids.add(p.pmid);
    const local = new Set(p.paperCohorts?.map(c => c.id));
    if (local.size !== (p.paperCohorts?.length ?? 0) || [...local].some(id => graph.cohorts.has(id))) throw Error("Duplicate paper cohort");
    const resolveCohort = (id: string) => local.has(id) ? { id, n: undefined } : cohort(id);
    const analysis = index(p.analyses), family = index(p.families), row = index(p.rows);
    const level = index(p.families.flatMap(f => f.levels.map(l => ({ ...l, family: f }))));
    for (const a of p.analyses) resolveCohort(a.cohort);
    for (const b of p.baselines) {
      const n = resolveCohort(b.cohort).n;
      if (!b.conflict && (baselineErrors(b).length || (n != null && b.eligible > n))) throw Error("Baseline counts " + b.variable);
      if (b.regions.some(r => !p.inspected.includes(r))) throw Error("Unreviewed baseline");
    }
    for (const f of p.families) {
      const a = analysis(f.analysis);
      if ((f.structure === "continuous") !== !f.levels.length) throw Error("Invalid level set " + f.id);
      for (const l of f.levels) if (l.cohort && !graph.cohortChain(resolveCohort(l.cohort).id).includes(a.cohort)) throw Error("Wrong level cohort " + l.id);
    }
    for (const r of p.rows) {
      const a = analysis(r.analysis);
      const fail = (why: string): never => { throw Error(p.pmid + " " + r.id + " " + why); };
      if (r.status === "unreported" && (!r.inspected || r.inspected.some(id => !p.inspected.includes(id)))) fail("absence requires inspected scope");
      if (r.status === "verified" && r.regions.some(id => !p.inspected.includes(id))) fail("unreviewed region");
      if ((r.status === "verified") !== !!r.result) fail("only verified rows may reference results");
      const cited = r.result && graph.results.get(r.result);
      const result = cited && cited.result;
      if (r.result) {
        if (!cited || cited.pmid !== p.pmid || !result || !("endpoint" in result) || result.endpoint !== a.endpoint ||
            !result.cohort || !graph.cohortChain(resolveCohort(result.cohort).id).includes(a.cohort) ||
            (result.timeOrigin && result.timeOrigin !== a.origin) || (result.analysisSet && result.analysisSet !== a.analysisSet) ||
            (result.comparisonContext?.adjustment?.status === "matched" && a.selection !== "matched") ||
            (result.kind === "interaction-test") !== (r.kind === "test") || seen.has(r.result)) fail("incompatible result");
        seen.add(r.result);
      }
      if (r.kind === "estimate") {
        if (r.levels.length > 1 && result && "endpoint" in result && !result.subgroup) fail("joint subgroup required");
        const ls = r.levels.map(level);
        if (ls.some(l => l.family.analysis !== r.analysis) || new Set(ls.map(l => l.family.id)).size !== ls.length) fail("incompatible levels");
        if (ls.length > 1 && (!r.jointRegion || !r.regions.includes(r.jointRegion))) fail("joint source required");
        if (ls.length > 1 && result && "endpoint" in result && ls.some(l => !l.sourceLabel || !result.source.text.includes(l.sourceLabel)))
          fail("joint estimate lacks source labels");
        if (r.denominatorRegion && !r.regions.includes(r.denominatorRegion)) fail("missing denominator region");
        if (r.denominators) {
          if (!r.denominatorRegion || !a.denominatorReason || r.denominators.length !== a.arms.length ||
              r.denominators.some((d,i) => d.arm !== a.arms[i])) fail("denominator context");
          const n = result && "endpoint" in result && result.cohort ? resolveCohort(result.cohort).n : undefined;
          if (n != null && r.denominators.reduce((total, d) => total + d.n, 0) !== n) fail("denominator sum");
        }
        if (result && "endpoint" in result) {
          if (ls.some(l => l.cohort && !graph.cohortChain(result.cohort!).includes(l.cohort))) fail("wrong stratum");
          if (result.kind === "relative-effect" && (result.group !== a.arms[0] || result.referenceGroup !== a.arms[1] || result.measure !== a.scale)) fail("contrast or scale");
          if ("groups" in result && result.groups && ["observed-proportion", "median-time-to-event", "reported-percentage", "comparison-test"].includes(result.kind)) {
            const groups = result.groups.map(g => typeof g === "string" ? g : "group" in g ? g.group : null);
            if (JSON.stringify(groups) !== JSON.stringify(a.arms)) fail("arm order");
          }
          if (result.subgroup?.formedAt === "before-randomization" && ls.some(l => ["post-treatment", "follow-up"].includes(l.family.timing.at))) fail("assessment timing");
          if (result.subgroup?.formedAt === "after-randomization" && ls.some(l => ["baseline-clinical","randomization","pre-treatment"].includes(l.family.timing.at))) fail("assessment timing");
        }
        if (r.result) links.set(r.result, []);
      } else {
        const f = family(r.family);
        if (a.arms.length < 2 || f.analysis !== a.id || a.model !== r.model || a.scale !== r.scale || r.contrast !== a.arms.join(" versus ") ||
            r.levels.some(l => level(l).family.id !== f.id) || new Set(r.levels).size !== r.levels.length ||
            (f.structure !== "continuous" && r.levels.length < 2)) fail("incompatible interaction");
        if (result && result.kind === "interaction-test" && (result.cohort !== a.cohort || result.contrast.toLowerCase() !== r.contrast.toLowerCase() || result.modifier !== f.modifier)) fail("wrong interaction population or modifier");
        for (const id of r.appliesTo) {
          const target = row(id);
          if (target.kind !== "estimate" || target.analysis !== r.analysis || target.levels.length !== 1 || !r.levels.includes(target.levels[0])) fail("wrong interaction target");
        }
      }
    }
    for (const r of p.rows) if (r.kind === "test" && r.result && !graph.supersededBy(r.result)) {
      for (const id of r.appliesTo) {
        const result = row(id).result;
        if (result) links.get(result)!.push(r.result);
      }
    }
  }
  return links;
}

export function lookupLevels(p: Publication, analysis: string, wanted: string[]) {
  const requested = ids.parse(wanted);
  const candidates = p.rows.filter((r): r is Estimate => r.analysis === analysis && r.kind === "estimate" && r.status === "verified");
  const direct = candidates.filter(r => (requested.length === 1 || (r.jointRegion && r.regions.includes(r.jointRegion))) && r.levels.length === requested.length && requested.every(l => r.levels.includes(l)));
  const marginal = candidates.filter(r => r.levels.length === 1 && requested.includes(r.levels[0]));
  const unknown = requested.filter(id => !p.families.some(f => f.analysis === analysis && f.levels.some(l => l.id === id)));
  return { unknown, state: direct.length ? "direct" : marginal.length ? "marginal-only" : "unknown", direct, marginal: direct.length ? [] : marginal,
    gaps: p.rows.filter(r => r.analysis === analysis && r.status !== "verified") };
}

export function coverage(p: Publication) {
  const eligible = p.rows.filter(r => ["verified", "pending", "conflicting"].includes(r.status));
  const ratio = (rows: typeof eligible, hit: (r: typeof eligible[number]) => boolean) => ({
    found: rows.filter(hit).length, eligible: rows.length, recall: rows.length ? rows.filter(hit).length / rows.length : null,
  });
  const verified = (r: typeof eligible[number]) => r.status === "verified";
  const estimates = eligible.filter(r => r.kind === "estimate");
  return { pmid: p.pmid, scope: p.scope, rows: ratio(eligible, verified), estimates: ratio(estimates, verified),
    tests: ratio(eligible.filter(r => r.kind === "test"), verified),
    denominators: ratio(estimates, r => verified(r) && r.kind === "estimate" && !!r.denominatorRegion),
    inaccessible: [...new Set(p.rows.filter(r => r.status === "inaccessible").flatMap(r => r.regions))],
    conflicts: p.rows.filter(r => r.status === "conflicting").length + p.baselines.filter(b => b.conflict).length };
}
