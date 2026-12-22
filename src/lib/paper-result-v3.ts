/** A publication owns its analysis, level and result ids. Only reasoning cohort ids cross papers. */
import { z } from "zod";
import {
  BASELINE_CHARACTERISTICS, CANONICAL_ENDPOINT_TABLE, DIRECTIONS_OF_BENEFIT, ENDPOINT_FAMILIES, EXPANDED_GROUP_CHARACTERISTICS, canonicalEndpoint,
} from "./canonical-endpoints";
import { ANALYSIS_UNITS, analysisSet, GROUP_BASES, PaperResultSchema, TIME_ORIGINS } from "./paper-result";
import {
  AdjustmentSchema, AnchorSchema, BiomarkerSchema, EndpointSchema, FollowUpSchema, GROUP_CHARACTERISTICS,
  GroupSchema, PaperResultV2Schema, PaperReviewSchema, PopulationSchema, registryKey as key, registryRefs,
  ReviewSchema, type PaperResultV2,
} from "./paper-result-v2";
import {
  AnalysisSchema, BaselineMeasurementSchema, baselineErrors, PublicationSchema, SubgroupFamilySchema,
} from "./reasoning/cohort-depth";

const label = z.string().min(1);
const distinct = (xs: string[]) => new Set(xs).size === xs.length;
const keys = z.array(key).refine(distinct, "Repeated key");
const regions = z.array(label).min(1).refine(distinct);
const registry = <T extends z.ZodType>(entry: T) => z.record(key, entry);
const characteristic = z.enum([...EXPANDED_GROUP_CHARACTERISTICS, "unknown"]);

// Keep canonical/idFrom as the v2 decision. `code` says what the endpoint is and `codeFrom` says who said so:
// a reviewer ("review"), version 2's label reading ("label") or a version 3 label rule ("rule"). A rule never
// overrides a reviewer: for an endpoint reviewed as "none" its match is only `suggestedCode`, for a reviewer to
// confirm, and it carries no taxonomy. A Table 1 characteristic (`baseline`) is not an outcome and has no code.
const code = z.enum(CANONICAL_ENDPOINT_TABLE.map(e => e.code));
export const EndpointV3Schema = EndpointSchema.safeExtend({
  code: code.optional(),
  codeFrom: z.enum(["review", "label", "rule"]).optional(),
  suggestedCode: code.optional(),
  baseline: z.enum(BASELINE_CHARACTERISTICS).optional(),
  slug: z.enum(CANONICAL_ENDPOINT_TABLE.map(e => e.slug)).optional(),
  family: z.enum(ENDPOINT_FAMILIES).optional(),
  directionOfBenefit: z.enum(DIRECTIONS_OF_BENEFIT).optional(),
  isSurrogateFor: z.array(label).optional(),
}).superRefine((e, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  const row = e.code && canonicalEndpoint(e.code);
  const consistent = (!e.canonical || e.canonical === e.code) && e.slug === row?.slug && e.family === row?.family &&
    e.directionOfBenefit === row?.directionOfBenefit && JSON.stringify(e.isSurrogateFor) === JSON.stringify(row?.isSurrogateFor);
  if (!consistent) fail("Inconsistent endpoint taxonomy");
  if (!e.code !== !e.codeFrom) fail("A code says where it came from");
  // A review or a version 2 label reading is the canonical id itself. A rule fills only what neither decided.
  if (e.code && e.codeFrom !== "rule" && (e.idFrom !== e.codeFrom || e.canonical !== e.code)) fail("Code provenance differs from the version 2 decision");
  if (e.codeFrom === "rule" && (e.idFrom || e.canonical)) fail("A label rule cannot override a decided endpoint");
  // Whether its label was reviewed as "none" is checked against the paper's decisions below.
  if (e.suggestedCode && (e.code || e.canonical)) fail("A suggestion is only for an endpoint without a code");
  if (e.baseline && (e.code || e.suggestedCode)) fail("A baseline characteristic is not an outcome");
});

const timing = z.strictObject({
  at: SubgroupFamilySchema.shape.timing.shape.at.or(z.literal("on-treatment")),
  formedAt: z.enum(["before-randomization", "after-randomization", "unknown"]),
  basis: z.enum(["stated", "inferred", "unknown"]),
  evidence: z.union([label, AnchorSchema]).optional(),
});
const common = PaperResultV2Schema.options[0].shape;

export const AnalysisV3Schema = z.strictObject({
  cohort: label.optional(), population: key.optional(), endpoint: key.optional(),
  arms: keys, // Empty if the source names no groups, e.g. an interaction stated only in prose.
  selection: z.enum(["randomized", "matched", "weighted", "unmatched", "single-arm", "other", "unknown"]),
  scale: label.optional(), model: label.optional(), analysisSet: analysisSet.optional(),
  analysisMethod: common.analysisMethod, timeOrigin: z.enum(TIME_ORIGINS).optional(),
  followUp: FollowUpSchema.optional(), maturity: common.maturity, dataCut: label.optional(),
  window: label.optional(), assessor: label.optional(),
  adjustment: z.union([AdjustmentSchema, AnalysisSchema.shape.adjustment.unwrap()]).optional(),
  denominatorReason: label.optional(),
});
export const SubgroupFamilyV3Schema = z.strictObject({
  analysis: key.optional(), modifier: label, characteristic, basis: z.enum(GROUP_BASES).optional(),
  // Only needed where a label rule refines the original group classification.
  v2Characteristic: z.enum(GROUP_CHARACTERISTICS).optional(),
  biomarker: key.optional(), assay: label.optional(), timing,
  prespecified: z.boolean().nullable(), stratificationFactor: z.boolean().nullable(),
  // An isolated label or an interaction without named strata cannot establish a partition.
  structure: SubgroupFamilySchema.shape.structure.nullable(), unclassified: SubgroupFamilySchema.shape.unclassified,
  multiplicity: label.optional(),
  levels: z.array(z.strictObject({
    key, definition: label, threshold: label.optional(), sourceLabel: label.optional(),
    cohort: label.optional(), parentLevel: key.optional(), parentCohort: label.optional(), parentPopulation: key.optional(),
    /** The paper's group this level is, kept for a link a level cannot hold: a designed arm, a same-as, drugs. */
    group: key.optional(),
  })),
});
// A backfilled Table 1 row knows the arm's size and the printed count, not how many were measured or missing.
export const BaselineV3Schema = BaselineMeasurementSchema.omit({ regions: true }).extend({
  measured: BaselineMeasurementSchema.shape.measured.optional(), missing: BaselineMeasurementSchema.shape.missing.optional(),
  arm: key.optional(), cohort: label.optional(), population: key.optional(), characteristic: characteristic.optional(),
  timing: timing.optional(), source: z.union([AnchorSchema, z.strictObject({ regions })]),
  conflict: z.union([label, z.strictObject({ anchor: AnchorSchema, note: label })]).optional(),
}).superRefine((b, ctx) => {
  if (!distinct(b.levels.map(l => l.id))) ctx.addIssue({ code: "custom", message: "Duplicate baseline level" });
  else if (!b.conflict) {
    // Arithmetic depends only on the counts, partition and printed precision.
    const measured = b.measured ?? b.eligible;
    const errors = baselineErrors({ ...b, measured, missing: b.missing ?? b.eligible - measured, conflict: undefined, arm: b.arm ?? "", cohort: b.cohort ?? "",
      regions: [], timing: { at: "unknown", basis: "unknown", evidence: "" } });
    if (errors.length) ctx.addIssue({ code: "custom", message: errors.join(", ") });
  }
});
export const PaperGapSchema = z.strictObject({
  kind: z.enum(["unreported", "inaccessible", "figure-only", "supplement-only", "no-interaction-test"]),
  analysis: key.optional(), endpoint: key.optional(), family: key.optional(), strata: keys.optional(), inspected: regions, note: label,
});

const parent = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("cohort"), id: label }),
  z.strictObject({ kind: z.literal("population"), id: key }),
  z.strictObject({ kind: z.literal("unresolved"), label }),
]);
// Derived facts point back into the same row unless a source id is given. A group size
// is scoped to this result, never the design arm. P paths distinguish several tests.
const derived = z.strictObject({
  roleFrom: key.optional(),
  parentFrom: key.optional(),
  formed: z.strictObject({
    at: z.enum(["at-randomization", "after-randomization"]),
    rule: z.enum(["randomized-arms", "selected-set", "response-duration", "late-stratum", "late-group"]),
  }).optional(),
  groupN: z.array(z.strictObject({
    group: key, n: z.number().int().nonnegative(), locator: z.enum(["source", "context", "denominatorRegion"]),
    region: label.optional(), rule: z.enum(["printed-size", "inventory-size"]),
  })).min(1).optional(),
  countUnit: z.strictObject({
    unit: z.enum([...ANALYSIS_UNITS, "events"]), rule: z.enum(["event-field", "explicit-unit"]),
  }).optional(),
  pComparison: z.array(z.strictObject({
    path: label, groups: z.tuple([key, key]), rule: z.enum(["contrast", "comparison", "estimate-reference"]),
  })).min(1).optional(),
});
const links = z.object({
  derived: derived.optional(),
  analysis: key.optional(), analysisRole: common.analysis,
  strata: z.array(key).min(1).refine(distinct).optional(), jointSource: AnchorSchema.optional(),
  family: key.optional(), levels: keys.optional(), appliesTo: keys.optional(),
  // Original wording may differ from the curated level, or describe multiple factors together.
  reportedSubgroup: PaperResultSchema.options[0].shape.subgroup.unwrap().omit({ containedIn: true })
    .extend({ parent: parent.optional() }).optional(),
  reportedLevels: z.array(label).min(2).optional(),
});
type Links = z.infer<typeof links>;
type Linked<T> = T extends PaperResultV2 ? Omit<T, "analysis" | "subgroup"> & Links : never;
export type PaperResultV3 = Linked<PaperResultV2>;

/** Split off the new links, then run all six strict v2 statistic schemas and their refinements. */
export const PaperResultV3Schema = links.catchall(z.unknown()).transform((input, ctx): PaperResultV3 => {
  const { derived, analysis, analysisRole, strata, jointSource, family, levels, appliesTo, reportedSubgroup, reportedLevels, ...body } = input;
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  if ("subgroup" in body) fail("Use strata");
  const interaction = body.statistic === "interaction" || body.statistic === "effect-modification";
  if (interaction) {
    if (!family || !levels || !appliesTo) fail("An interaction needs family, levels and appliesTo");
    if (body.interaction && typeof body.interaction === "object") {
      if ("strata" in body.interaction) fail("Use levels for the interaction");
      // The v2 claim refinement requires categorical strata. In v3 these are level keys.
      if (levels?.length) body.interaction = { ...body.interaction, strata: levels };
    }
  } else if (family || levels || appliesTo || reportedLevels || body.interaction) fail("Unexpected interaction links");
  if (reportedSubgroup && !strata) fail("Subgroup missing strata");
  if (((strata?.length ?? 0) > 1) !== !!jointSource) fail("Only a joint estimate needs a joint source");
  const parsed = PaperResultV2Schema.safeParse(body);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
    return z.NEVER;
  }
  const row = parsed.data;
  if ("interaction" in row && row.interaction) delete row.interaction.strata;
  return { ...row, ...(derived && { derived }), analysis, analysisRole, strata, jointSource, family, levels, appliesTo, reportedSubgroup, reportedLevels };
});

/** Preserve the printed orientation. Group sizes can repeat the two contrast arms. */
export function comparedArms(r: PaperResultV2 | PaperResultV3) {
  const arms: (string | undefined)[] = [];
  switch (r.kind) {
    case "estimate": arms.push(...(r.estimates ?? []).map(e => e.group), r.reference); break;
    case "contrast": arms.push(r.group, r.reference === "not-stated" ? undefined : r.reference, ...(r.sizes ?? []).map(s => s.group)); break;
    case "test": case "claim": arms.push(...(r.groups ?? []).map(g => g.group)); break;
    case "table": arms.push(...(r.groups ?? []).map(g => g.group), ...(r.rows ?? []).flatMap(row => [row.group, ...(row.cells ?? []).map(c => c.group)])); break;
  }
  return [...new Set(arms.filter((k): k is string => k !== undefined))];
}

/** Registry references in the statistic itself, excluding v2's overloaded subgroup and strata. */
export function statisticRefs(r: PaperResultV2 | PaperResultV3) {
  return registryRefs(r as PaperResultV2)
    .filter(([path]) => path[0] !== "subgroup" && path[0] !== "strata" && path[0] !== "reportedSubgroup" && path[0] !== "interaction");
}

const publication = z.strictObject({
  pmid: PublicationSchema.shape.pmid,
  groups: registry(GroupSchema.extend({ linkedFrom: key.optional() })), analyses: registry(AnalysisV3Schema), subgroupFamilies: registry(SubgroupFamilyV3Schema),
  baselines: registry(BaselineV3Schema), endpoints: registry(EndpointV3Schema), populations: registry(PopulationSchema),
  biomarkers: registry(BiomarkerSchema), gaps: z.array(PaperGapSchema), results: z.array(PaperResultV3Schema).min(1),
  review: z.array(ReviewSchema).optional(), decisions: PaperReviewSchema.optional(),
  // Source inventory row ids are not result ids. Even pending rows can be cited by another inventory row.
  inventory: PublicationSchema.pick({ scope: true, inspected: true, paperCohorts: true, rows: true })
    .extend({ analyses: keys, families: keys, baselines: keys }).optional(),
});
export type PaperResultsV3 = z.infer<typeof publication>;

export const PaperResultsV3Schema = publication.superRefine((d, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  const check = (registry: Record<string, unknown>, id?: string) => {
    if (id !== undefined && !Object.hasOwn(registry, id)) fail("Unresolved reference " + id);
  };
  if (d.decisions && d.decisions.pmid !== d.pmid) fail("Wrong review PMID");
  const results = new Map(d.results.map(r => [r.id, r]));
  if (results.size !== d.results.length) fail("Duplicate result id");
  const used = new Set<string>();
  for (const [id, g] of Object.entries(d.groups)) {
    check(d.biomarkers, g.biomarker);
    check(d.groups, g.sameAs);
    check(d.groups, g.linkedFrom);
    if (g.sameAs === id) fail("Self-referencing group " + id);
    if (g.sameAs) used.add(g.sameAs);
  }
  for (const [id, e] of Object.entries(d.endpoints)) {
    // A label rule never stands in for a reviewer's decision on the same label, whichever endpoint holds it.
    const decision = d.decisions?.endpoints?.[e.label]?.decision;
    if (e.codeFrom === "rule" && decision) fail("A label rule overrides a review " + id);
    if (e.suggestedCode && decision !== "none" && e.idFrom !== "review") fail("A suggestion needs a review of none " + id);
  }
  for (const q of d.review ?? []) for (const k of q.keys ?? []) {
    if (Object.hasOwn(d.groups, k)) used.add(k);
    else check(d.endpoints, k);
  }
  for (const a of Object.values(d.analyses)) {
    check(d.populations, a.population);
    check(d.endpoints, a.endpoint);
    for (const arm of a.arms) { check(d.groups, arm); used.add(arm); }
  }
  for (const b of Object.values(d.baselines)) {
    check(d.populations, b.population);
    check(d.groups, b.arm);
    if (b.arm) used.add(b.arm);
    if ("regions" in b.source && b.source.regions.some(r => !d.inventory?.inspected.includes(r))) fail("Uninspected baseline");
  }
  const levels = new Map<string, string>();
  for (const [id, f] of Object.entries(d.subgroupFamilies)) {
    check(d.analyses, f.analysis);
    check(d.biomarkers, f.biomarker);
    if (f.structure !== null && (f.structure === "continuous") !== !f.levels.length) fail("Invalid level set " + id);
    const parents = new Map(f.levels.map(l => [l.key, l.parentLevel]));
    for (const l of f.levels) {
      if (levels.has(l.key)) fail("Duplicate level " + l.key);
      levels.set(l.key, id);
      check(d.populations, l.parentPopulation);
      check(d.groups, l.group);
      if (l.group) used.add(l.group);
      const seen = new Set([l.key]);
      for (let p = l.parentLevel; p; p = parents.get(p)) {
        if (!parents.has(p) || seen.has(p)) { fail("Invalid parent level " + p); break; }
        seen.add(p);
      }
    }
  }
  const gaps = new Set<string>();
  for (const gap of d.gaps) {
    check(d.analyses, gap.analysis);
    check(d.endpoints, gap.endpoint);
    check(d.subgroupFamilies, gap.family);
    const note = gap.note;
    // A gap names what is missing, inside one analysis, from regions someone inspected.
    if (!gap.analysis && !gap.endpoint && !gap.family) fail("Gap names nothing " + note);
    if (gap.kind === "no-interaction-test" && !gap.family) fail("A missing interaction test names its family " + note);
    if (gap.inspected.some(r => !d.inventory?.inspected.includes(r))) fail("Uninspected gap region " + note);
    const a = gap.analysis ? d.analyses[gap.analysis] : undefined;
    if (a && gap.endpoint && a.endpoint && a.endpoint !== gap.endpoint) fail("Gap endpoint differs from its analysis " + note);
    const f = gap.family ? d.subgroupFamilies[gap.family] : undefined;
    if (f && gap.analysis && f.analysis && f.analysis !== gap.analysis) fail("Gap family from another analysis " + note);
    const owners = new Set<string>();
    for (const k of gap.strata ?? []) {
      const id = levels.get(k);
      if (!id) { fail("Unknown gap stratum " + k); continue; }
      const owner = d.subgroupFamilies[id];
      if (owners.has(id) || (gap.analysis && owner.analysis && owner.analysis !== gap.analysis)) fail("Invalid gap stratum " + k);
      owners.add(id);
    }
    const key = JSON.stringify([gap.kind, gap.analysis, gap.endpoint, gap.family, gap.strata]);
    if (gaps.has(key)) fail("Duplicate gap " + note);
    gaps.add(key);
  }
  const analysed = new Set([...d.inventory?.analyses ?? [], ...d.gaps.flatMap(g => g.analysis ? [g.analysis] : [])]);
  for (const r of d.results) {
    // Every result sits in exactly one analysis of this publication.
    if (!r.analysis) fail("Result without analysis " + r.id);
    else analysed.add(r.analysis);
    if (r.strata?.length && d.gaps.some(g => g.analysis === r.analysis && g.strata && same([...g.strata].sort(), [...r.strata!].sort())))
      fail("A gap contradicts result " + r.id);
    for (const [, name, k] of statisticRefs(r)) {
      check(d[name], k);
      if (name === "groups") used.add(k);
    }
    if (r.derived) {
      const arms = comparedArms(r);
      const { groupN = [], pComparison = [], roleFrom, parentFrom } = r.derived;
      if (!distinct(groupN.map(n => n.group)) || !distinct(pComparison.map(p => p.path))) fail("Duplicate derived fact");
      for (const n of groupN) {
        if (!arms.includes(n.group) || (n.locator === "context" && !r.context) ||
            (n.locator === "denominatorRegion") !== !!n.region) fail("Invalid size locator");
      }
      for (const p of pComparison) if (!distinct(p.groups) || p.groups.some(k => !arms.includes(k))) fail("Invalid P comparison");
      if (roleFrom) {
        const donor = results.get(roleFrom);
        if (!donor || donor === r || donor.analysis !== r.analysis || !donor.analysisRole ||
            donor.analysisRole !== r.analysisRole || donor.derived?.roleFrom) fail("Invalid role source");
      }
      if (parentFrom && (parentFrom !== r.population || r.reportedSubgroup?.parent?.kind !== "population")) fail("Invalid parent source");
    }
    const parent = r.reportedSubgroup?.parent;
    if (parent?.kind === "population") check(d.populations, parent.id);
    check(d.analyses, r.analysis);
    const a = r.analysis && d.analyses[r.analysis];
    if (a) {
      const arms = comparedArms(r);
      if (arms.length && !same(arms, a.arms)) fail("Arm orientation " + r.id);
      if (r.kind === "contrast" && a.scale && a.scale !== r.statistic) fail("Contrast scale " + r.id);
      if (r.adjustment?.balancing && r.adjustment.balancing !== a.selection) fail("Selection " + r.id);
      // A reviewed analysis may name only a label shared by several separately defined endpoints.
      const endpoint = a.endpoint ? d.endpoints[a.endpoint] : undefined;
      if ((a.endpoint && r.endpoint !== a.endpoint && (!r.endpoint || endpoint?.definition || endpoint?.type ||
            endpoint?.label !== d.endpoints[r.endpoint]?.label)) ||
          (r.analysisSet && r.analysisSet !== a.analysisSet) || (r.timing?.origin && r.timing.origin !== a.timeOrigin) ||
          (r.analysisMethod && r.analysisMethod !== a.analysisMethod)) fail("Incompatible analysis " + r.id);
    }
    const families = new Set<string>();
    for (const k of r.strata ?? []) {
      const id = levels.get(k);
      if (!id || families.has(id)) { fail("Invalid stratum " + k); continue; }
      families.add(id);
      const f = d.subgroupFamilies[id];
      if (f.analysis && f.analysis !== r.analysis) fail("Wrong analysis for " + k);
      const sourceLabel = f.levels.find(l => l.key === k)?.sourceLabel;
      if (r.jointSource && (!sourceLabel || !r.jointSource.text.includes(sourceLabel))) fail("Missing joint source label " + k);
      const formed = r.reportedSubgroup?.formedAt;
      if ((formed && f.timing.formedAt !== "unknown" && formed !== f.timing.formedAt) ||
          (formed === "before-randomization" && ["on-treatment","post-treatment","follow-up"].includes(f.timing.at)) ||
          (formed === "after-randomization" && ["baseline-clinical","randomization","pre-treatment"].includes(f.timing.at))) fail("Incompatible timing " + k);
    }
    if (!r.family) continue;
    const f = d.subgroupFamilies[r.family];
    if (!f || (f.analysis && f.analysis !== r.analysis) || !("interaction" in r) || f.modifier !== r.interaction?.modifier ||
        r.levels?.some(k => levels.get(k) !== r.family) || (f.structure && f.structure !== "continuous" && (r.levels?.length ?? 0) < 2))
      fail("Incompatible interaction " + r.id);
    for (const id of r.appliesTo ?? []) {
      const t = results.get(id);
      if (!t || t.family || t.kind === "claim" || !r.analysis || r.analysis !== t.analysis || t.strata?.length !== 1 || !r.levels?.includes(t.strata[0]))
        fail("Wrong interaction target " + id);
    }
  }
  for (const id of Object.keys(d.groups)) if (!used.has(id)) fail("Unused group " + id);
  for (const id of Object.keys(d.analyses)) if (!analysed.has(id)) fail("Unused analysis " + id);
  if (d.inventory) checkInventory(d, d.inventory, results, levels, fail);
});

const same = (a: string[], b: string[]) => a.length === b.length && a.every((k, i) => k === b[i]);

function checkInventory(d: PaperResultsV3, inv: NonNullable<PaperResultsV3["inventory"]>,
  results: Map<string, PaperResultV3>, levels: Map<string, string>, fail: (message: string) => void) {
  const rows = new Map(inv.rows.map(r => [r.id, r]));
  if (rows.size !== inv.rows.length || !distinct(inv.rows.flatMap(r => r.result ? [r.result] : []))) fail("Duplicate inventory row or result");
  if (inv.analyses.some(k => !d.analyses[k]) || inv.families.some(k => !d.subgroupFamilies[k]) || inv.baselines.some(k => !d.baselines[k]))
    fail("Unknown inventory entry");
  for (const row of inv.rows) {
    const a = d.analyses[row.analysis];
    const r = row.result ? results.get(row.result) : undefined;
    if (!a || !inv.analyses.includes(row.analysis) || (row.status === "verified") !== !!row.result ||
        (row.result && (!r || r.analysis !== row.analysis || row.regions.some(k => !inv.inspected.includes(k)))) ||
        (row.status === "unreported" && (!row.inspected || row.inspected.some(k => !inv.inspected.includes(k))))) {
      fail("Invalid inventory row " + row.id); continue;
    }
    if (row.kind === "estimate") {
      const ids = row.levels.map(k => levels.get(k));
      if (ids.some(k => !k || d.subgroupFamilies[k].analysis !== row.analysis) || new Set(ids).size !== ids.length ||
          (r && (r.family || !same(row.levels, r.strata ?? [])))) fail("Invalid inventory strata " + row.id);
      if (row.levels.length > 1 && (!row.jointRegion || !row.regions.includes(row.jointRegion))) fail("Missing joint region");
      if ((row.denominatorRegion && !row.regions.includes(row.denominatorRegion)) ||
          (row.denominators && (!row.denominatorRegion || !a.denominatorReason ||
            !same(row.denominators.map(x => x.arm), a.arms.map(k => d.groups[k]?.label))))) fail("Denominator context");
    } else {
      const targets = row.appliesTo.map(id => rows.get(id));
      const arms = a.arms.map(k => d.groups[k]?.label).join(" versus ");
      if (!distinct(row.appliesTo) || !distinct(row.levels) || row.model !== a.model || row.scale !== a.scale || row.contrast !== arms || a.arms.length < 2 ||
          d.subgroupFamilies[row.family]?.analysis !== row.analysis || row.levels.some(k => levels.get(k) !== row.family) ||
          targets.some(t => t?.kind !== "estimate" || t.analysis !== row.analysis || t.levels.length !== 1 || !row.levels.includes(t.levels[0])) ||
          (r && (r.statistic !== "interaction" || r.interaction?.contrast.toLowerCase() !== arms.toLowerCase() ||
            r.family !== row.family || !same(row.levels, r.levels ?? []) || !same(targets.flatMap(t => t?.result ? [t.result] : []), r.appliesTo ?? []))))
        fail("Invalid inventory interaction " + row.id);
    }
  }
}
