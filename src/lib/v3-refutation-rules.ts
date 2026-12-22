import { canonicalJson } from "./paper-result-v2-migrate";
import { comparedArms, type PaperResultV3 as Result, type PaperResultsV3 as Doc } from "./paper-result-v3";

type Facts = NonNullable<Result["derived"]>;
type Group = Doc["groups"][string];
export type GateFill = {
  pmid: string; target: "result" | "group"; id: string; fields: string[]; rule: string;
};

// An analysis id alone collapses strata, time points and even separate tests. Require the
// identical normalized finding and citation, with no disagreement among its copies.
function identity(r: Result) {
  return canonicalJson({ ...r, id: undefined, analysisRole: undefined, derived: undefined });
}

function formation(d: Doc, r: Result, arms: string[]): Facts["formed"] {
  const a = d.analyses[r.analysis!];
  const assigned = r.basis === "assigned-treatment" || r.basis === "assigned-strategy";
  if (r.externalComparator ||
      (r.comparisonContext?.comparatorKind && r.comparisonContext.comparatorKind !== "concurrent-randomized")) return;
  if (r.reportedSubgroup?.formedAt === "after-randomization")
    return { at: "after-randomization", rule: "late-stratum" };
  // Use only the row's own clock. A trial elsewhere in the paper is insufficient.
  if (a.selection !== "randomized" && !(a.selection === "unknown" && assigned && r.timing?.origin === "randomization")) return;
  // An analysis may also have a sidecar reading. Use only the row or reviewed inventory.
  const set = d.inventory?.analyses.includes(r.analysis!) ? a.analysisSet : r.analysisSet;
  const perProtocol = a.analysisMethod === "per-protocol" || set === "per-protocol" || set === "as-treated";
  if (perProtocol && (set === "intention-to-treat" || a.analysisMethod === "itt")) return;
  if (perProtocol) return { at: "after-randomization", rule: "selected-set" };
  if (r.endpoint && d.endpoints[r.endpoint].code === "dor") {
    if (assigned && r.timing?.origin !== "randomization" && /^(duration of response|dor)$/i.test(d.endpoints[r.endpoint].label))
      return { at: "after-randomization", rule: "response-duration" };
    return;
  }
  // A landmark rate alone does not select survivors. Require the restriction itself
  // to name the randomized course (responders to prior therapy can enter a trial).
  const late = /^(?:(?:non-?)?responders to (?:the )?(?:randomi[sz]ed|assigned) treatment|(?:patients )?(?:alive|on treatment|progression-free) at (?:the )?\d+[- ](?:day|week|month|year)s?(?: landmark)? (?:after|from) randomi[sz]ation)$/i;
  if ((!r.reportedSubgroup?.formedAt && late.test(r.reportedSubgroup?.definition ?? "")) ||
      (arms.length && arms.every(k => late.test(d.groups[k].label))))
    return { at: "after-randomization", rule: "late-group" };
  // This describes membership in the comparison, not just the nominal arm.
  if (arms.length >= 2 && !r.strata && !r.family && set === "intention-to-treat" &&
      (!a.analysisMethod || a.analysisMethod === "itt") &&
      assigned && !/responders?|landmark|per.protocol|on.treatment|post.randomi/i.test([r.population && d.populations[r.population].label, ...arms.map(k => d.groups[k].label)].join(" ")))
    return { at: "at-randomization", rule: "randomized-arms" };
}

function sizes(r: Result) {
  switch (r.kind) {
    case "estimate": return r.estimates ?? [];
    case "contrast": return r.sizes ?? [];
    case "table": return [...r.groups ?? [], ...r.rows?.filter(row => row.group) ?? []];
    case "claim": case "test": return r.groups ?? [];
    default: return [];
  }
}

function locatedSizes(d: Doc, r: Result, arms: string[]) {
  const row = d.inventory?.rows.find(x => x.result === r.id);
  const entries = sizes(r);
  const out: NonNullable<Facts["groupN"]> = [];
  for (const group of arms) {
    const ns = entries.filter(e => e.group === group && e.n !== undefined);
    const printed = ns[0]?.n;
    const inv = row?.kind === "estimate" && row.denominatorRegion &&
      row.denominators?.find(x => x.arm === d.groups[group].label);
    if (ns.length > 1 || (inv && printed !== undefined && inv.n !== printed)) continue;
    if (inv && row.kind === "estimate") {
      out.push({ group, n: inv.n, locator: "denominatorRegion", region: row.denominatorRegion, rule: "inventory-size" });
    } else if (printed !== undefined) {
      // A unique containing anchor, never the design total or an n from another row.
      const token = new RegExp("(?<![\\w.,·])" + printed + "(?![\\w%]|[.,·]\\d)");
      const hits = (["source", "context"] as const).filter(k => token.test(r[k]?.text ?? ""));
      if (hits.length === 1) out.push({ group, n: printed, locator: hits[0], rule: "printed-size" });
    }
  }
  return out;
}

export function hasCounts(r: Result) {
  return r.events !== undefined || (r.kind === "estimate" && r.estimates?.some(e => e.count !== undefined)) ||
    (r.kind === "table" && r.rows?.some(x => x.count !== undefined || x.cells?.some(c => c.count !== undefined))) ||
    (r.kind === "agreement" && (r.counts || r.measures?.some(m => m.count !== undefined)));
}

function countUnit(r: Result): Facts["countUnit"] {
  if (!hasCounts(r)) return;
  // event-count can mean patients with an event (PMID 18784101).
  const event = r.statistic === "incidence-rate";
  if (event || (r.events !== undefined && r.kind === "contrast")) return { unit: "events", rule: "event-field" };
  // No implicit patient default for an adverse-event table or a count of responses.
  if (r.unit && r.events === undefined && ["proportion", "percentage", "categorical"].includes(r.statistic))
    return { unit: r.unit, rule: "explicit-unit" };
}

export function pTests(r: Result) {
  const paths: string[] = [];
  const pairs: NonNullable<Facts["pComparison"]> = [];
  if (r.test?.p) {
    paths.push("test.p");
    if (r.kind === "contrast" && !r.perUnit && r.group && r.reference && r.reference !== "not-stated" && r.group !== r.reference)
      pairs.push({ path: "test.p", groups: [r.group, r.reference], rule: "contrast" });
    if (r.kind === "test" && r.statistic === "comparison" && r.groups?.length === 2)
      pairs.push({ path: "test.p", groups: [r.groups[0].group, r.groups[1].group], rule: "comparison" });
  }
  if (r.kind === "estimate") r.estimates?.forEach((e, i) => {
    if (!e.test?.p) return;
    const path = `estimates.${i}.test.p`;
    paths.push(path);
    if (e.group && r.reference && r.reference !== e.group)
      pairs.push({ path, groups: [e.group, r.reference], rule: "estimate-reference" });
  });
  if (r.kind === "table") r.rows?.forEach((row, i) => {
    for (const k of ["p", "adjustedP"] as const) if (row[k]) paths.push(`rows.${i}.${k}`);
  });
  if (r.kind === "agreement" && r.development?.calibration) paths.push("development.calibration.p");
  // A P for trend or interaction compares no two named groups. The result's id, endpoint or test name says so.
  const omnibus = /trend|interaction/i.test([r.id, r.endpoint, r.test?.name].join(" "));
  return { paths, pairs: omnibus ? [] : pairs };
}

// A same-as review is symmetric. Require one unambiguous linked source in the
// entire component, and never promote a name match or an unresolved decision.
function linkGroups(d: Doc, emit: (f: GateFill) => void) {
  const edges = new Map<string, Set<string>>();
  for (const [id, g] of Object.entries(d.groups)) if (g.sameAs) {
    for (const [x, y] of [[id, g.sameAs], [g.sameAs, id]]) {
      if (!edges.has(x)) edges.set(x, new Set());
      edges.get(x)!.add(y);
    }
  }
  const seen = new Set<string>();
  for (const id of edges.keys()) {
    if (seen.has(id)) continue;
    const component = new Set([id]);
    for (const k of component) {
      seen.add(k);
      for (const neighbor of edges.get(k)!) component.add(neighbor);
    }
    const keys = [...component];
    const sources = keys.filter(k => d.groups[k].arm || d.groups[k].drugIds);
    if (sources.length !== 1 || keys.some(k => {
      const g = d.groups[k], decision = d.decisions?.groups?.[g.label]?.decision;
      return g.characteristic || g.biomarker || (decision && !["arm", "same-as"].includes(decision));
    })) continue;
    const from = sources[0], source: Group = d.groups[from];
    for (const k of keys) if (k !== from) {
      const g = d.groups[k], fields = [];
      if (source.arm) { g.arm = { ...source.arm, by: "review" }; fields.push("arm"); }
      if (source.drugIds) { g.drugIds = [...source.drugIds]; fields.push("drugIds"); }
      g.linkedFrom = from;
      emit({ pmid: d.pmid, target: "group", id: k, fields, rule: "reviewed-same-as" });
    }
  }
}

export function applyRefutationRules(d: Doc, emit: (f: GateFill) => void = () => {}) {
  linkGroups(d, emit);
  const named = new Map<string, string[]>();
  const roles = new Map<string, Result[]>();
  const missing = new Set(d.results.filter(r => !r.analysisRole).map(r => r.analysis));
  for (const r of d.results) {
    if (r.population) {
      const name = d.populations[r.population].label;
      const ids = named.get(name) ?? [];
      if (!ids.includes(r.population)) named.set(name, [...ids, r.population]);
    }
    if (missing.has(r.analysis) && r.analysisRole && !r.derived?.roleFrom && !r.conflict) {
      const k = identity(r);
      roles.set(k, [...roles.get(k) ?? [], r]);
    }
  }
  for (const r of d.results) {
    if (r.derived || r.conflict) continue;
    const facts: Facts = {};
    const report = (field: string, rule: string) => emit({ pmid: d.pmid, target: "result", id: r.id, fields: [field], rule });
    if (!d.inventory?.analyses.includes(r.analysis!)) {
      if (!r.analysisRole && roles.size) {
        const copies = roles.get(identity(r));
        if (copies?.length && new Set(copies.map(x => x.analysisRole)).size === 1) {
          r.analysisRole = copies[0].analysisRole;
          facts.roleFrom = copies[0].id;
          report("analysisRole", "identical-finding");
        }
      }
      const s = r.reportedSubgroup;
      if (s && !s.parent && s.basis === "measured-characteristic" && r.population && r.strata?.length === 1) {
        const label = d.populations[r.population].label, suffix = ", " + s.definition;
        const ids = label.endsWith(suffix) && named.get(label.slice(0, -suffix.length));
        if (ids && ids.length === 1 && !/^(?:blood|tissue|plasma|serum)$|^(and|or|plus|versus|vs\.?)\s/i.test(s.definition)) {
          s.parent = { kind: "population", id: ids[0] };
          facts.parentFrom = r.population;
          report("reportedSubgroup.parent", "population-plus-stratum");
        }
      }
    }
    const arms = comparedArms(r);
    const formed = formation(d, r, arms);
    if (formed && arms.length) { facts.formed = formed; report("derived.formed", formed.rule); }
    const ns = locatedSizes(d, r, arms);
    if (ns.length) facts.groupN = ns;
    const unit = countUnit(r);
    if (unit) { facts.countUnit = unit; report("derived.countUnit", unit.rule); }
    const { pairs } = pTests(r);
    if (pairs.length) facts.pComparison = pairs;
    ns.forEach((n, i) => report("derived.groupN." + i, n.rule));
    pairs.forEach((p, i) => report("derived.pComparison." + i, p.rule));
    if (Object.keys(facts).length) r.derived = facts;
  }
}
