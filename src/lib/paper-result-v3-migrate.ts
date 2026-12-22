/** Pure, per-paper migration. No file system, corpus imports or graph construction here. */
import { createHash } from "node:crypto";
import { canonicalEndpoint, classifyGroupCharacteristic, routeEndpointLabel } from "./canonical-endpoints";
import type { PaperResult } from "./paper-result";
import type { PaperResultsV2, PaperResultV2 } from "./paper-result-v2";
import { canonicalJson, migratePaper, parseEndpoint, sameName, slug, type PaperContext } from "./paper-result-v2-migrate";
import { comparedArms, PaperResultsV3Schema, statisticRefs, type PaperResultsV3, type PaperResultV3 } from "./paper-result-v3";
import { PublicationSchema, type Publication } from "./reasoning/cohort-depth";
import { applyBackfill, type Sidecar } from "./v3-backfill";
import { applyRefutationRules, type GateFill } from "./v3-refutation-rules";
import { applyBackfillRules, type RuleFill } from "./v3-backfill-rules";

export type { PaperContext };
/** Reasoning cohort ids: a set, or the argument graph's cohort map. */
export type CohortIds = { has(id: string): boolean };
type Analysis = PaperResultsV3["analyses"][string];
type Family = PaperResultsV3["subgroupFamilies"][string];
type Level = Family["levels"][number];
type Row = Publication["rows"][number];
const hash = (value: unknown) => createHash("sha256").update(canonicalJson(value)).digest("hex").slice(0, 16);

function put<T>(registry: Record<string, T>, id: string, value: T) {
  if (Object.hasOwn(registry, id) && canonicalJson(registry[id]) !== canonicalJson(value)) throw Error("Conflicting key " + id);
  registry[id] = value;
  return id;
}

function analysisFor(r: PaperResultV2): Analysis {
  return {
    cohort: r.cohort, population: r.population, endpoint: r.endpoint, arms: comparedArms(r),
    selection: r.adjustment?.balancing ?? (r.comparisonContext?.comparatorKind === "concurrent-randomized" ? "randomized" : "unknown"),
    analysisSet: r.analysisSet, analysisMethod: r.analysisMethod, timeOrigin: r.timing?.origin,
    followUp: r.followUp, maturity: r.maturity, adjustment: r.adjustment, assessor: r.marker?.reader,
    scale: r.statistic,
  };
}

type Endpoint = PaperResultsV3["endpoints"][string];
type CanonicalRow = NonNullable<ReturnType<typeof canonicalEndpoint>>;

function setCode(endpoint: Endpoint, match: CanonicalRow, codeFrom: NonNullable<Endpoint["codeFrom"]>) {
  const { code, slug, family, directionOfBenefit, isSurrogateFor } = match;
  Object.assign(endpoint, { code, codeFrom, slug, family, directionOfBenefit });
  if (isSurrogateFor) endpoint.isSurrogateFor = [...isSurrogateFor];
}

/**
 * Enrich after inventory binding so shared analysis labels use the same vocabulary. A reviewer's or version 2's
 * canonical id is the code. A label rule fills only an endpoint nobody decided: for one reviewed as "none" its
 * match stays a suggestion, and "unsure" stays open. A Table 1 characteristic is routed to `baseline`, never coded.
 */
function enrichEndpoints(d: PaperResultsV3) {
  for (const endpoint of Object.values(d.endpoints)) {
    const decision = d.decisions?.endpoints?.[endpoint.label]?.decision;
    if (endpoint.canonical) {
      const match = canonicalEndpoint(endpoint.canonical);
      if (match) setCode(endpoint, match, endpoint.idFrom!);
      continue;
    }
    // Only an undecided endpoint or one reviewed as "none" is read by the label rules.
    const none = decision === "none" || endpoint.idFrom === "review";
    if (decision && decision !== "none") continue;
    const route = routeEndpointLabel(endpoint.label);
    if (route.route === "baseline") {
      endpoint.baseline = route.characteristic;
      continue;
    }
    const parsed = parseEndpoint(endpoint.label);
    if (parsed.mixed) continue;
    // A review of "none" rules out the old vocabulary, even for an exact label.
    const exact = canonicalEndpoint(endpoint.label);
    let match = !none || exact?.origin === "argument" || exact?.origin === "v3" ? exact : undefined;
    if (!match && !none && parsed.canonical) match = canonicalEndpoint(parsed.canonical);
    if (!match && route.route === "canonical") match = canonicalEndpoint(route.code);
    if (!match) continue;
    if (none) endpoint.suggestedCode = match.code;
    else setCode(endpoint, match, "rule");
  }
}

/** Specific reviews and the paper's marker vocabulary precede label rules. */
function classifier(doc: PaperResultsV3, context: PaperContext, v2: PaperResultsV2) {
  const markers = new Map<string, string>();
  for (const b of context.biomarkerDefinitions ?? []) markers.set(sameName(b.name), b.name);
  for (const b of Object.values(doc.biomarkers)) markers.set(sameName(b.name), b.name);
  const byLabel = new Map(Object.values(v2.groups).map(g => [g.label, g]));
  return (label: string, basis?: Family["basis"]): Pick<Family, "characteristic" | "v2Characteristic" | "biomarker"> => {
    const g = byLabel.get(label);
    if (g?.biomarker || (g?.characteristic && g.characteristic !== "other")) {
      return { characteristic: g.characteristic ?? "biomarker", biomarker: g.biomarker };
    }
    if (context.review?.groups?.[label]?.decision === "unsure") return { characteristic: "unknown" };
    const original = g?.characteristic;
    const text = sameName(label);
    const hit = [...markers.keys()].filter(m => m && (m === text || (text.startsWith(m) && /^[\s+\-:/(≥≤<>=]/.test(text.slice(m.length)))))
      .sort((a, b) => b.length - a.length)[0];
    if (hit) {
      const name = markers.get(hit)!;
      const existing = Object.keys(doc.biomarkers).find(k => sameName(doc.biomarkers[k].name) === hit);
      const id = existing ?? put(doc.biomarkers, Object.hasOwn(doc.biomarkers, slug(name)) ? slug(name) + "-" + hash(name) : slug(name), { name });
      return { characteristic: "biomarker", biomarker: id, v2Characteristic: original };
    }
    const reading = classifyGroupCharacteristic(label);
    // A compound label alone cannot select one of several matching characteristics.
    const inferred = basis === "received-treatment" ? "treatment-received" : basis === "observed-outcome" ? "outcome" :
      reading.matched.length === 1 ? reading.characteristic : undefined;
    return inferred ? { characteristic: inferred, v2Characteristic: original } : { characteristic: original ?? "unknown" };
  };
}

function addInventory(d: PaperResultsV3, p: Publication, classify: ReturnType<typeof classifier>) {
  const { pmid, analyses, families, baselines, ...inventory } = p;
  if (pmid !== d.pmid) throw Error("Wrong publication PMID");
  const armKey = (label: string) => Object.keys(d.groups).find(k => d.groups[k].label === label) ??
    put(d.groups, "arm-" + hash(label), { label });
  const linked = new Map(p.rows.flatMap(r => r.result ? [[r.result, r] as const] : []));
  const rows = new Map(p.rows.map(r => [r.id, r]));
  d.inventory = { ...inventory,
    analyses: analyses.map(({ id, arms, endpoint, origin, cut, ...a }) => {
      const matches = Object.keys(d.endpoints).filter(k => d.endpoints[k].label === endpoint);
      const endpointKey = matches.length === 1 ? matches[0] : put(d.endpoints, "endpoint-" + hash(endpoint), { label: endpoint });
      return put(d.analyses, id, { ...a, arms: arms.map(armKey), endpoint: endpointKey, timeOrigin: origin, dataCut: cut });
    }),
    families: families.map(({ id, levels, timing, ...f }) => put(d.subgroupFamilies, id, {
      ...f, ...classify(f.modifier), timing: { ...timing, formedAt: "unknown" }, stratificationFactor: null,
      levels: levels.map(({ id: key, ...level }) => ({ key, ...level })),
    })),
    baselines: baselines.map(({ regions, arm, timing, ...b }, i) => put(d.baselines, "baseline-" + (i + 1), {
      ...b, arm: armKey(arm), timing: { ...timing, formedAt: "unknown" }, source: { regions },
    })),
  };
  return { linked, rows };
}

function bindRow(r: PaperResultV3, row: Row, rows: Map<string, Row>) {
  r.analysis = row.analysis;
  if (row.kind === "estimate") {
    r.strata = row.levels;
    if (row.levels.length > 1) r.jointSource = r.source;
  } else {
    r.family = row.family;
    r.levels = row.levels;
    r.appliesTo = row.appliesTo.flatMap(id => {
      const target = rows.get(id);
      if (!target) throw Error("Missing target row " + id);
      return target.result ? [target.result] : [];
    });
  }
}

/** A synthetic family is scoped to this exact analysis. No joining by words, thresholds or trial. */
function addFamily(d: PaperResultsV3, r: PaperResultV3, classify: ReturnType<typeof classifier>,
  interaction: boolean, groupKeys: readonly (string | undefined)[] = []) {
  const s = interaction ? undefined : r.reportedSubgroup;
  const test = interaction && "interaction" in r ? r.interaction : undefined;
  const modifier = s?.definition ?? test!.modifier;
  const basis = s?.basis ?? test?.modifierBasis;
  const labels = s ? [s.definition] : r.reportedLevels ?? [];
  const id = "family-" + hash([r.analysis, modifier, basis, labels, s]);
  const levels: Level[] = labels.map((definition, i) => {
    // A level that is itself a group the registry keeps (a designed arm, say) points at it.
    const group = groupKeys[i];
    return group && Object.hasOwn(d.groups, group) ? { key: id + "-" + (i + 1), definition, group } : { key: id + "-" + (i + 1), definition };
  });
  if (s) {
    levels[0].cohort = r.cohort;
    if (s.parent?.kind === "cohort") levels[0].parentCohort = s.parent.id;
    if (s.parent?.kind === "population") levels[0].parentPopulation = s.parent.id;
  }
  put(d.subgroupFamilies, id, {
    analysis: r.analysis, modifier, basis, ...classify(modifier, basis), levels,
    timing: { at: "unknown", formedAt: s?.formedAt ?? "unknown", basis: "unknown" },
    prespecified: s?.prespecified ?? null, stratificationFactor: null, structure: null, unclassified: null,
  });
  if (s) r.strata = levels.map(l => l.key);
  else {
    r.family = id;
    r.levels = levels.map(l => l.key);
    r.appliesTo = [];
  }
}

/** A kebab-case string alone is insufficient evidence of an existing cohort. */
function resolveParent(d: PaperResultsV3, label: string, known: CohortIds): NonNullable<PaperResultV3["reportedSubgroup"]>["parent"] {
  if (known.has(label)) return { kind: "cohort", id: label };
  const existing = Object.keys(d.populations).find(k => d.populations[k].label === label);
  if (!existing && /^[a-z0-9]+(-[a-z0-9]+)+$/.test(label)) return { kind: "unresolved", label };
  return { kind: "population", id: existing ?? put(d.populations, "parent-" + hash(label), { label }) };
}

export function migratePaperV3(pmid: string, results: readonly PaperResult[], context: PaperContext = {},
  overlay?: Publication, cohortIds?: CohortIds, ids?: readonly string[],
  onFill?: (fill: RuleFill) => void, backfill?: Sidecar, onGateFill?: (fill: GateFill) => void): PaperResultsV3 {
  const v2 = migratePaper([...results], context, ids && [...ids]);
  // Statistics name the groups they compare. A subgroup or interaction level becomes a family level, so its group
  // stays only if it carries a link a level cannot hold (a designed arm, a same-as decision, drugs), or a review
  // question or a kept group's same-as names it. Nothing else in the registry is dropped.
  const used = new Set(v2.results.flatMap(r => statisticRefs(r).flatMap(([, name, k]) => name === "groups" ? [k] : [])));
  const linked = (k: string) => !!(v2.groups[k]?.arm || v2.groups[k]?.sameAs || v2.groups[k]?.drugIds);
  const kept = new Set(used);
  for (const r of v2.results) {
    for (const k of [r.subgroup?.group, ...("interaction" in r ? r.interaction?.strata ?? [] : [])]) if (k && linked(k)) kept.add(k);
  }
  for (const q of v2.review ?? []) for (const k of q.keys ?? []) if (Object.hasOwn(v2.groups, k)) kept.add(k);
  for (const k of kept) for (let to = v2.groups[k].sameAs; to && !kept.has(to); to = v2.groups[to]?.sameAs) kept.add(to);
  const groups = Object.fromEntries(Object.entries(v2.groups).filter(([k]) => kept.has(k)));
  const d: PaperResultsV3 = {
    pmid, groups, endpoints: v2.endpoints, populations: v2.populations, biomarkers: v2.biomarkers,
    analyses: {}, subgroupFamilies: {}, baselines: {}, gaps: [], results: [], decisions: context.review, review: v2.review,
  };
  const classify = classifier(d, context, v2);
  const inventory = overlay && addInventory(d, PublicationSchema.parse(overlay), classify);
  enrichEndpoints(d);
  const known = cohortIds ?? new Set(v2.results.flatMap(r => r.cohort ? [r.cohort] : []));
  for (const [i, old] of v2.results.entries()) {
    const { analysis: analysisRole, subgroup, ...body } = old;
    const raw = results[i];
    const r: PaperResultV3 = { ...body, analysisRole };
    if ("subgroup" in raw && raw.subgroup) {
      const { containedIn, ...reported } = raw.subgroup;
      r.reportedSubgroup = { ...reported, parent: containedIn ? resolveParent(d, containedIn, known) : undefined };
    }
    if (subgroup && !r.reportedSubgroup) throw Error("Missing source subgroup");
    if ("interaction" in r && r.interaction) {
      const { strata, ...interaction } = r.interaction;
      r.reportedLevels = strata?.map(k => v2.groups[k].label);
      r.interaction = interaction;
    }
    const row = inventory?.linked.get(r.id);
    if (row && inventory) {
      bindRow(r, row, inventory.rows);
      // A reviewed single level keeps the link its source subgroup carried.
      const group = subgroup?.group;
      const level = r.strata?.length === 1 ? Object.values(d.subgroupFamilies).flatMap(f => f.levels).find(l => l.key === r.strata![0]) : undefined;
      if (group && level && !level.group && Object.hasOwn(d.groups, group) && linked(group)) level.group = group;
    }
    else {
      const a = analysisFor(old);
      r.analysis = put(d.analyses, "analysis-" + hash(a), a);
      if (r.reportedSubgroup) addFamily(d, r, classify, false, [subgroup?.group]);
      if ("interaction" in r && r.interaction) addFamily(d, r, classify, true, "interaction" in old ? old.interaction?.strata : undefined);
    }
    d.results.push(r);
  }
  for (const row of d.inventory?.rows ?? []) {
    if (row.status !== "unreported" && row.status !== "inaccessible") continue;
    d.gaps.push({ kind: row.status, analysis: row.analysis, inspected: row.inspected ?? overlay!.inspected,
      family: row.kind === "test" ? row.family : undefined, strata: row.kind === "estimate" ? row.levels : undefined,
      note: row.note ?? row.id });
  }
  const fills = applyBackfillRules(d);
  const parsed = backfill?.pmid === pmid ? parseFilled(d, backfill) : PaperResultsV3Schema.parse(d);
  applyRefutationRules(parsed, onGateFill);
  if (onFill) fills.forEach(onFill);
  return parsed;
}

/** The document with the sidecar's values. One that would break a cross-field rule is left out, not thrown. */
function parseFilled(d: PaperResultsV3, { entries }: Sidecar) {
  const fill = (chosen: Sidecar["entries"]) => {
    const copy = structuredClone(d);
    applyBackfill(copy, chosen);
    return PaperResultsV3Schema.safeParse(copy);
  };
  const all = fill(entries);
  if (all.success) return all.data;
  let parsed = PaperResultsV3Schema.parse(structuredClone(d));
  const kept: Sidecar["entries"] = [];
  for (const e of entries) {
    const next = fill([...kept, e]);
    if (!next.success) continue;
    kept.push(e);
    parsed = next.data;
  }
  return parsed;
}

/** Rebuild an inventory from the native registries, resolving labels and restoring source order. */
export function publicationFromV3(d: PaperResultsV3): Publication | undefined {
  if (!d.inventory) return;
  const { analyses, families, baselines, ...inventory } = d.inventory;
  return PublicationSchema.parse({ ...inventory, pmid: d.pmid,
    analyses: analyses.map(id => {
      const a = d.analyses[id];
      return { id, cohort: a.cohort, arms: a.arms.map(k => d.groups[k].label), endpoint: d.endpoints[a.endpoint!].label,
        origin: a.timeOrigin, cut: a.dataCut, scale: a.scale, selection: a.selection, model: a.model, adjustment: a.adjustment,
        analysisSet: a.analysisSet, window: a.window, assessor: a.assessor, denominatorReason: a.denominatorReason };
    }),
    families: families.map(id => {
      const f = d.subgroupFamilies[id];
      return { id, analysis: f.analysis, modifier: f.modifier, structure: f.structure, prespecified: f.prespecified,
        multiplicity: f.multiplicity, unclassified: f.unclassified, timing: sourceTiming(f.timing),
        levels: f.levels.map(l => ({ id: l.key, definition: l.definition, threshold: l.threshold, sourceLabel: l.sourceLabel, cohort: l.cohort })) };
    }),
    baselines: baselines.map(id => {
      const { arm, timing, source, ...b } = d.baselines[id];
      if (!("regions" in source)) throw Error("Missing inventory regions");
      return { ...b, arm: d.groups[arm!].label, timing: sourceTiming(timing!), regions: source.regions };
    }),
  });
}

function sourceTiming({ at, basis, evidence }: Family["timing"]) {
  return { at, basis, evidence };
}
