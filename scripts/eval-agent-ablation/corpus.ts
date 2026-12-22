import type { GraphSession } from "./session-graph";
import { protocolSpecsAuthored } from "../../src/data/reasoning/protocol-specs-authored";
import { protocolSpecsFlagship } from "../../src/data/reasoning/protocol-specs-flagship";
import { methodsFromSpecs } from "../../src/lib/reasoning/protocol-spec";
import { graph } from "../../src/lib/graph";
import { paperResults } from "../../src/data/paper-results";
import { paperResultsV2 } from "../../src/data/paper-results-v2";
import { registryRefs, type PaperResultV2, type PaperResultsV2 } from "../../src/lib/paper-result-v2";
import type { Arm } from "./mcp-server";
import type { StudyLineage } from "./study-lineage";

// Only the legacy judgment prose is shared across arms, and only on opt-in reads. The authored structured specs follow
// the same switch: study-lineage.ts serves them to the graph arm only when `protocols` is set. The notes are the pilot's
// and the flagship backfill's study records, keyed by PubMed id, else registry id. A flagship label spec (XTANDI,
// KEYTRUDA) names no study, so it has no key to be read under here: the graph arm reaches it through its decision gates
// (argument-tools.ts), and no entity record names a drug-label spec.
const methods = methodsFromSpecs(protocolSpecsAuthored.filter(s => s.pmid || s.nctId));
// A trial entity carries `nct`, not the PMID its spec is keyed by, so a flagship trial's note is also read under its
// registry id. Only the flagship specs are aliased: the pilot's reads and their pinned hash (ablation.test.ts) stay as
// recorded, and a flagship record has no earlier run to stay comparable with. The asymmetry is known: a pilot trial whose
// spec has a PMID (olympia, say) still returns no note under its NCT. Closing it changes the pilot's protocol condition,
// so decide it together with a new pilot baseline, not here.
const flagshipTrialNotes = new Map(protocolSpecsFlagship.flatMap(s => s.summary && s.pmid && s.nctId ? [[s.nctId, s.summary] as const] : []));

type Hit = { id?: string; kind?: string; name?: string; pmid?: string; nct?: string; tldr?: string; year?: number };
export type PaperView = "map" | "full" | "index" | "subgroups" | "conflicts";
export type Args = {
  query?: string; cancer?: string; drug?: string; kind?: string; limit?: number;
  id?: string; pmid?: string; modelId?: string; resultIdOrPmid?: string;
  view?: PaperView; fieldQuery?: string;
  patientSituation?: unknown; atoms?: Record<string, string | number>;
  priorDrugs?: string[]; selectedOptionIds?: string[];
  onlyConflicts?: boolean; canonicalEndpoint?: string; subgroupOnly?: boolean; safetyOnly?: boolean; resultIds?: string[];
};

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export function rank<T>(items: T[], args: Args, describe: (item: T) => string) {
  const query = normalize(args.query ?? "");
  const terms = [...new Set(query.split(" ").filter(Boolean))];
  return items.map(item => {
    const text = " " + normalize(describe(item)) + " ";
    const score = (text.includes(" " + query + " ") ? 10 : 0) +
      terms.filter(term => text.includes(" " + term + " ")).length +
      (query && text.startsWith(" " + query + " ") ? 5 : 0);
    return { item, score };
  }).filter(x => x.score || !query).sort((a, b) => b.score - a.score)
    .slice(0, args.limit ?? 8).map(x => x.item);
}

// Redaction is by path: only the subtrees the argument graph adds are removed. A field elsewhere is the entities arm's
// data even when its name sounds like a graph word: `Trial.eligibility`, `Paper.studyDesign.eligibility` (with its
// prior-treatment criteria), `Paper.cohorts`, `Paper.biomarkerDefinitions[].cohort`, `Paper.unshownClaims[].claim`,
// `Protocol.grades[].claim` and an effect-modification result's `claim` verdict (`differs` or `consistent`).

/**
 * Graph-only fields of one result row: a version 1 row (an entity's `reportedResults[]`) or a version 2 result. The
 * source conflict (`sourceConflict` in version 1, `conflict` in version 2) and the index flags made from it, result
 * supersession, the claims citing the row, and `cohort`, a reasoning cohort id (paper-result.ts).
 */
const RESULT_GRAPH_FIELDS = ["sourceConflict", "conflict", "hasConflict", "conflictNote", "supersedes", "supersededBy", "citingClaims", "cohort"];
/** A subgroup's parent. In version 2 it can still hold a reasoning cohort id rather than a group key. */
const SUBGROUP_GRAPH_FIELDS = ["containedIn"];
/** Study lineage: result supersession, reasoning cohorts with their envelopes, and protocol specs. */
const LINEAGE_GRAPH_FIELDS = ["supersedes", "supersededBy", "cohorts", "protocolSpecs"];
const REPORT_GRAPH_FIELDS = ["supersedes", "supersededBy"];
/** The paper header's list of conflicting results. */
const HEADER_GRAPH_FIELDS = ["conflicts"];

const omit = (o: object, keys: readonly string[]): Record<string, unknown> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

/** One result row without its graph links. The subgroup keeps everything but its parent. */
export function redactResult(row: object): Record<string, unknown> {
  const out = omit(row, RESULT_GRAPH_FIELDS);
  if (out.subgroup && typeof out.subgroup === "object" && !Array.isArray(out.subgroup)) out.subgroup = omit(out.subgroup, SUBGROUP_GRAPH_FIELDS);
  return out;
}

/** A study lineage with its trials and their reports, without supersession, cohorts or protocol specs. */
export function redactLineage(lineage: StudyLineage) {
  return {
    ...omit(lineage, LINEAGE_GRAPH_FIELDS),
    trials: lineage.trials.map(t => ({ ...t, reports: t.reports.map(r => omit(r, REPORT_GRAPH_FIELDS)) })),
  } as Omit<StudyLineage, "supersedes" | "supersededBy" | "cohorts" | "protocolSpecs">;
}

/**
 * An entity record as the entities arm sees it: its own fields, with each reported result's graph links removed. Typed
 * as parsed JSON, as the key-name `redact` it replaced was: a tool reply is serialised for the model either way.
 */
export function redactEntity(record: object | null): ReturnType<typeof JSON.parse> {
  if (!record || !("reportedResults" in record) || !Array.isArray(record.reportedResults)) return record;
  return { ...record, reportedResults: record.reportedResults.map(redactResult) };
}

/** A get_paper_results reply before blocks are shared: header, subgroup families, result rows and registries. */
function redactReply<R extends { header: Record<string, unknown> & { studyLineage?: StudyLineage }; results: object[] }>(reply: R): R {
  const { studyLineage, ...header } = reply.header;
  return {
    ...reply,
    header: { ...omit(header, HEADER_GRAPH_FIELDS), ...(studyLineage && { studyLineage: redactLineage(studyLineage) }) },
    results: reply.results.map(redactResult),
  };
}

function summary({ id, kind, name, pmid, nct, tldr, year }: Hit) {
  return { id, kind, name, pmid, nct, year, tldr };
}

function rows(pmid: string) {
  return Object.hasOwn(paperResults, pmid) ? paperResults[pmid] : [];
}

/** The version 2 document of one paper: registries named once, results that refer to them by key. */
export function paperDoc(pmid: string): PaperResultsV2 | undefined {
  return Object.hasOwn(paperResults, pmid) && paperResults[pmid].length ? paperResultsV2()[pmid] : undefined;
}

// Navigation fields only. Keep the endpoint, analysis set, subgroup, timing, maturity and units with the value.
// Open the full row to verify a source passage. Reads version 2 results and the version 1 results the argument
// graph cites (`get_claim` view=map), so both sets of names are listed.
const INDEX_FIELDS = new Set([
  // shared
  "id", "kind", "statistic", "endpoint", "population", "measure", "unit", "basis", "subgroup", "analysis", "analysisSet",
  "analysisMethod", "validation", "n", "events", "followUp", "maturity", "cohort", "supersedes", "supersededBy", "citingClaims", "reference", "group",
  "groups", "estimate", "estimates", "difference", "between", "perUnit", "sizes", "statedDirection", "statedSignificance",
  "hazards", "effectTime", "adverseEventGrade", "attribution", "leadingTo", "gradingSystem", "estimand", "estimator",
  "competingRisks", "interaction", "claim", "support", "value", "measures", "counts", "variables", "coefficient", "sign",
  "model", "indexTest", "threshold", "columns", "rows", "test", "timing", "marker", "biomarkerRole", "assay", "perPersonYears", "posterior",
  // version 1
  "measureUnit", "timepoint", "assessment", "timeOrigin", "landmark", "referenceGroup", "hypothesisTest",
  "confidenceInterval", "endpointType", "groupBasis", "nAnalysed", "nEvents", "biomarker", "compartment", "reader",
]);
const ADJUSTMENT_FIELDS = ["status", "balancing", "method"] as const;
const CONFLICT_NOTE = 240;

export function resultIndex(result: object) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(result)) if (INDEX_FIELDS.has(key)) out[key] = value;
  if ("adjustment" in result && result.adjustment && typeof result.adjustment === "object") {
    const a = result.adjustment as Record<string, unknown>;
    const compact = Object.fromEntries(ADJUSTMENT_FIELDS.filter(k => a[k] !== undefined).map(k => [k, a[k]]));
    if (Object.keys(compact).length) out.adjustment = compact;
  }
  const conflict = "conflict" in result ? result.conflict : "sourceConflict" in result ? result.sourceConflict : undefined;
  if (conflict && typeof conflict === "object") {
    const note = "note" in conflict && typeof conflict.note === "string" ? conflict.note : undefined;
    out.hasConflict = true;
    if (note) out.conflictNote = note.length > CONFLICT_NOTE ? note.slice(0, CONFLICT_NOTE - 1) + "…" : note;
  }
  return out;
}

const AE_ENDPOINTS = new Set(["dlt", "adverse-events", "adverse-event-term", "ae-discontinuation", "ae-dose-interruption", "ae-dose-reduction"]);
function isSafety(doc: PaperResultsV2, r: PaperResultV2) {
  const endpoint = r.endpoint ? doc.endpoints[r.endpoint] : undefined;
  return r.analysisSet === "safety" || endpoint?.type === "safety" || AE_ENDPOINTS.has(endpoint?.canonical ?? "") ||
    ("adverseEventGrade" in r && !!r.adverseEventGrade) || ("attribution" in r && !!r.attribution) ||
    (r.kind === "table" && (r.statistic === "adverse-events" || r.statistic === "dose-levels"));
}
const isSubgroup = (r: PaperResultV2) => !!r.subgroup || ("interaction" in r && !!r.interaction);

/** The results a call asked for, in the paper's order. Every filter narrows; none reorders. */
export function selectResults(doc: PaperResultsV2, args: Args, graphArm: boolean) {
  const ids = args.resultIds ? new Set(args.resultIds) : undefined;
  return doc.results.filter(r =>
    (!ids || ids.has(r.id)) &&
    (!args.canonicalEndpoint || (r.endpoint !== undefined && doc.endpoints[r.endpoint]?.canonical === args.canonicalEndpoint)) &&
    (!args.subgroupOnly || isSubgroup(r)) && (args.view !== "subgroups" || isSubgroup(r)) &&
    (!args.safetyOnly || isSafety(doc, r)) &&
    // Conflict filters exist only in the graph arm's schema; checked again here so no other arm can use one.
    (!(args.onlyConflicts || args.view === "conflicts") || (graphArm && !!r.conflict)));
}

/** Registry entries the selected results use, with the groups and biomarkers those entries point to. */
function registries(doc: PaperResultsV2, results: readonly PaperResultV2[], compact: boolean, graphArm: boolean) {
  const used = { groups: new Set<string>(), endpoints: new Set<string>(), populations: new Set<string>(), biomarkers: new Set<string>() };
  for (const r of results) for (const [path, name, key] of registryRefs(r)) {
    // Other arms do not see `containedIn`, so the parent it names is not listed for them either.
    if (graphArm || path.at(-1) !== "containedIn") used[name].add(key);
  }
  for (const key of used.groups) {
    const g = doc.groups[key];
    if (g?.sameAs) used.groups.add(g.sameAs);
  }
  for (const key of used.groups) if (doc.groups[key]?.biomarker) used.biomarkers.add(doc.groups[key].biomarker!);
  const pick = <T,>(reg: Record<string, T>, keys: Set<string>, slim?: (v: T) => unknown) =>
    Object.fromEntries([...keys].filter(k => Object.hasOwn(reg, k)).map(k => [k, slim ? slim(reg[k]) : reg[k]]));
  return {
    groups: pick(doc.groups, used.groups),
    endpoints: pick(doc.endpoints, used.endpoints, compact ? ({ label, canonical, modifiers, grade, scope }) =>
      ({ label, ...(canonical && { canonical }), ...(modifiers && { modifiers }), ...(grade && { grade }), ...(scope && { scope }) }) : undefined),
    populations: pick(doc.populations, used.populations, compact ? ({ label }) => ({ label }) : undefined),
    ...(used.biomarkers.size > 0 && { biomarkers: pick(doc.biomarkers, used.biomarkers) }),
    ...(!compact && graphArm && doc.review && { review: doc.review }),
  };
}

// Repeated passages and blocks are written once. A table row block quoted for twelve results, or one covariate set
// shared by every model in a table, otherwise fills most of a long paper's reply. Values are moved, never changed:
// an object or a passage's text that occurs more than once becomes "@sN", and `shared.sN` holds it.
const CONTEXT_KEYS = ["adjustment", "timing", "followUp", "maturity"];
// Repeated subgroup definitions and group lists can occupy several KB in a large index.
export const SHARED_INDEX = new Set([...CONTEXT_KEYS, "subgroup", "groups", "test"]);
export const SHARED_FULL = new Set([...CONTEXT_KEYS, "source", "context", "contextHeader", "anchor", "text"]);
const SHARED_MIN = 40;
export function share<T>(results: T[], sharedKeys: ReadonlySet<string> = SHARED_FULL): { shared?: Record<string, unknown>; results: T[] } {
  const shareable = (k: string, x: unknown) => sharedKeys.has(k) && (k === "text" ? typeof x === "string" : !!x && typeof x === "object");
  const counts = new Map<string, number>();
  const visit = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(visit);
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) {
      if (shareable(k, x)) {
        const json = JSON.stringify(x);
        if (json.length >= SHARED_MIN) counts.set(json, (counts.get(json) ?? 0) + 1);
      }
      visit(x);
    }
  };
  visit(results);
  const keys = new Map<string, string>();
  const shared: Record<string, unknown> = {};
  // Assign a key only when actually referenced. A shared source already contains its text.
  if (![...counts.values()].some(n => n > 1)) return { results };
  const replace = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(replace);
    if (!v || typeof v !== "object") return v;
    return Object.fromEntries(Object.entries(v).map(([k, x]) => {
      if (shareable(k, x)) {
        const json = JSON.stringify(x);
        if ((counts.get(json) ?? 0) > 1) {
          const key = keys.get(json) ?? "s" + (keys.size + 1);
          keys.set(json, key);
          shared[key] = x;
          return [k, "@" + key];
        }
      }
      return [k, replace(x)];
    }));
  };
  return { shared, results: results.map(r => replace(r) as T) };
}

/**
 * When every result's source anchor was read at one URL and section, say so once in the header instead of on every
 * anchor. Only `source` anchors are touched: a context or conflict anchor without a URL stays as it is, so nothing
 * can appear to come from a document it was not read in.
 */
function hoistSource(results: Record<string, unknown>[]) {
  const sources = results.map(r => r.source as Record<string, unknown> | undefined);
  const common: Record<string, unknown> = {};
  for (const field of ["url", "section"]) {
    const values = new Set(sources.map(s => s?.[field]));
    const [value] = values;
    if (values.size === 1 && typeof value === "string") common[field] = value;
  }
  if (!Object.keys(common).length || sources.some(s => !s || typeof s !== "object")) return { results };
  return {
    sourceAnchor: common,
    results: results.map(r => ({ ...r, source: Object.fromEntries(Object.entries(r.source as object).filter(([k]) => !(k in common))) })),
  };
}

/**
 * Group a paper's subgroup results into families: the same kind of characteristic and, in the graph arm only, the same
 * parent (`containedIn`, which other arms do not see and so must not be told about by the grouping either).
 */
function subgroupFamilies(doc: PaperResultsV2, results: readonly PaperResultV2[], graphArm: boolean) {
  const families = new Map<string, { basis?: string; characteristic?: string; containedIn?: string; levels: Set<string>; results: string[]; interactionTests: string[] }>();
  for (const r of results) {
    const group = r.subgroup?.group;
    const reg = group ? doc.groups[group] : undefined;
    const basis = r.subgroup?.basis ?? ("interaction" in r ? r.interaction?.modifierBasis : undefined);
    const characteristic = reg?.characteristic;
    const containedIn = graphArm ? r.subgroup?.containedIn : undefined;
    const modifier = "interaction" in r ? r.interaction?.modifier : undefined;
    const key = JSON.stringify([containedIn, basis, characteristic, modifier && !group ? modifier : undefined]);
    let f = families.get(key);
    if (!f) families.set(key, f = { ...(basis && { basis }), ...(characteristic && { characteristic }), ...(containedIn && { containedIn }), levels: new Set(), results: [], interactionTests: [] });
    if (group) f.levels.add(group);
    ("interaction" in r && r.interaction ? f.interactionTests : f.results).push(r.id);
    for (const s of ("interaction" in r && r.interaction?.strata) || []) f.levels.add(s);
  }
  return [...families.values()].map(({ levels, results, interactionTests, ...f }) => ({
    ...f, levels: [...levels], ...(results.length > 0 && { results }), ...(interactionTests.length > 0 && { interactionTests }),
  }));
}

/**
 * A value most returned results share is given once, in `paper.defaults`, and left off the results that have it. Only
 * fields every returned result states are hoisted, so a result without one of them always means the default, never
 * that the field was missing.
 */
const DEFAULT_FIELDS = ["kind", "statistic", "population", "cohort", "basis", "analysis", "analysisSet", "unit"];
export function hoistDefaults(results: Record<string, unknown>[]) {
  const defaults: Record<string, string> = {};
  for (const field of DEFAULT_FIELDS) {
    if (results.length < 2 || !results.every(r => typeof r[field] === "string")) continue;
    const counts = new Map<string, number>();
    for (const r of results) counts.set(r[field] as string, (counts.get(r[field] as string) ?? 0) + 1);
    const [value, n] = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (n >= 2 && n * 2 >= results.length) defaults[field] = value;
  }
  if (!Object.keys(defaults).length) return { results };
  return { defaults, results: results.map(r => Object.fromEntries(Object.entries(r).filter(([k, v]) => defaults[k] !== v))) };
}

/** With no view asked for, a paper whose full reply would exceed this many bytes gets the index instead, and is told so. */
export const DEFAULT_FULL_LIMIT = 60_000;
export const DEFAULT_INDEX_NOTE = `The full view of these results is over ${DEFAULT_FULL_LIMIT} bytes, so this default reply is the index. ` +
  "Ask for view=full with resultIds or a filter to read their source passages.";
export const LINEAGE_ON_RESULT_IDS = "Study lineage is left out of a resultIds read. Call without resultIds, or get_entity, to read it.";

/**
 * Why a filtered read returned less than the paper holds. `unmatchedResultIds` are asked-for ids this paper does not
 * have. With a canonicalEndpoint filter, or a filtered read that matched nothing: `availableCanonicalEndpoints` are the
 * canonical endpoints this paper's results do carry, and `unreviewedCanonicalCount` counts results whose endpoint has
 * no canonical id because nobody has reviewed it yet (`idFrom` unset), which a canonicalEndpoint filter can never match.
 */
export function filterDiagnostics(doc: PaperResultsV2, args: Args, returned: number) {
  const out: { unmatchedResultIds?: string[]; availableCanonicalEndpoints?: string[]; unreviewedCanonicalCount?: number } = {};
  if (args.resultIds) {
    const known = new Set(doc.results.map(r => r.id));
    const unmatched = args.resultIds.filter(id => !known.has(id));
    if (unmatched.length) out.unmatchedResultIds = unmatched;
  }
  const filtered = !!(args.resultIds || args.canonicalEndpoint || args.subgroupOnly || args.safetyOnly || args.onlyConflicts ||
    args.view === "subgroups" || args.view === "conflicts");
  if (args.canonicalEndpoint || (filtered && returned === 0)) {
    const endpoints = doc.results.flatMap(r => r.endpoint !== undefined && doc.endpoints[r.endpoint] ? [doc.endpoints[r.endpoint]] : []);
    out.availableCanonicalEndpoints = [...new Set(endpoints.flatMap(e => e.canonical ? [e.canonical] : []))].sort();
    out.unreviewedCanonicalCount = endpoints.filter(e => !e.canonical && !e.idFrom).length;
  }
  return out;
}

async function paperResultsReply(arm: Arm, args: Args, protocol: string | undefined, protocols: boolean) {
  const pmid = args.pmid ?? "";
  const doc = paperDoc(pmid);
  const graphArm = arm === "full-graph";
  const { paperLineage, paperByPmid } = await import("./study-lineage");
  const lineage = await paperLineage(pmid, { graphLinks: graphArm, protocols });
  if (!doc) {
    // Guidelines and other sources can have a protocol without any extracted estimates.
    if (!lineage?.protocolSpecs) return protocol ? { protocol } : [];
    return { ...(protocol && { protocol }), paper: { pmid, resultCount: 0, returned: 0, studyLineage: lineage }, results: [] };
  }
  const selected = selectResults(doc, args, graphArm);
  const tools = graphArm ? await import("./argument-tools") : undefined;
  const links = selected.map(r => {
    if (!tools) return {};
    const update = tools.resultUpdate(r);
    const claims = tools.citingClaims(r);
    return { ...(update && { supersededBy: update }), ...(claims && { citingClaims: claims }) };
  });
  const paper = paperByPmid(pmid);
  const timing = paper?.analysisTiming;
  const analysisTiming = timing && {
    ...("dataCutoff" in timing && { dataCutoff: timing.dataCutoff }),
    ...("medianFollowUpMonths" in timing && { medianFollowUpMonths: timing.medianFollowUpMonths }),
    ...("population" in timing && { population: timing.population }),
  };
  const conflicts = graphArm ? doc.results.filter(r => r.conflict).map(r => r.id) : [];
  // A resultIds read is a narrow lookup: the lineage, often the longest part of the header, is not repeated on it.
  const studyLineage = args.resultIds ? undefined : lineage;
  const diagnostics = filterDiagnostics(doc, args, selected.length);

  // `graph` says whether this projection keeps the graph arm's links. The entities arm always gets the redacted one;
  // the graph arm's default view is also chosen from the redacted one, so both arms get the same view of one paper.
  const render = (view: Exclude<PaperView, "map">, note: string | undefined, graph: boolean) => {
    const compact = view === "index" || view === "subgroups";
    const projected: Record<string, unknown>[] = selected.map((r, i) => ({ ...(compact ? resultIndex(r) : r), ...links[i] }));
    const header = {
      pmid, ...(paper && { id: paper.id, name: paper.name, year: paper.year }),
      ...(paper?.studyRole && { studyRole: paper.studyRole }),
      ...(analysisTiming && Object.keys(analysisTiming).length > 0 && { analysisTiming }),
      view, ...(note && { note }), resultCount: doc.results.length, returned: selected.length, ...diagnostics,
      ...(conflicts.length > 0 && { conflicts }),
      ...(studyLineage ? { studyLineage } : lineage && { lineageNote: LINEAGE_ON_RESULT_IDS }),
    };
    const families = view === "subgroups" ? subgroupFamilies(doc, selected, graph) : undefined;
    // Redact before sharing blocks, choosing defaults or calculating response size.
    const registry = registries(doc, selected, compact, graph);
    const reply = { header, families, results: projected, registry };
    const { header: head, families: grouped, results, registry: registryParts } = graph ? reply : redactReply(reply);
    const { sourceAnchor, results: anchored } = compact ? { sourceAnchor: undefined, results } : hoistSource(results);
    const { defaults, results: plain } = hoistDefaults(anchored);
    const out = share(plain, compact ? SHARED_INDEX : SHARED_FULL);
    // The header comes first, then the shared blocks and passages, then the results, then the registries. A reply
    // read in 12,000-character pages thus defines every "@sN" before (or on the page where) a result refers to it,
    // and the first page still starts with the paper. Registry keys are readable on their own; their labels follow.
    return {
      ...(protocol && { protocol }),
      paper: { ...(head as object), ...(defaults && { defaults }), ...(sourceAnchor && { sourceAnchor }) },
      ...(grouped !== undefined && { subgroupFamilies: grouped }),
      ...(out.shared && { shared: out.shared }),
      results: out.results, ...registryParts,
    };
  };
  if (args.view && args.view !== "map") return render(args.view, undefined, graphArm);
  const redacted = render("full", undefined, false);
  if (Buffer.byteLength(JSON.stringify(redacted)) <= DEFAULT_FULL_LIMIT) return graphArm ? render("full", undefined, true) : redacted;
  return render("index", DEFAULT_INDEX_NOTE, graphArm);
}

export function searchPapers(args: Args) {
  const papers = graph().kind("paper").filter(p => p.pmid);
  // Search only the same public fields the reader can see. Never rank by hidden annotations.
  return rank(papers, args, p => [p.pmid, p.name, p.authors, p.tldr].join(" "));
}

/**
 * Identifiers the model itself asked for in one call: the PMID it passed to get_paper_results, read_paper or
 * get_supersession, and the paper or trial entity it opened with get_entity (that record's own PMID or NCT).
 * A claim, cohort or decision page names other studies as sources and pointers. Opening one is not a request for
 * those studies, so they are not listed here.
 */
export function identifiersRequested(tool: string, args: Args) {
  const out = new Set<string>();
  const digits = (v?: string) => v && /^\d+$/.test(v) ? v : undefined;
  if (tool === "get_paper_results" || tool === "read_paper") out.add(digits(args.pmid) ?? "");
  if (tool === "get_supersession") out.add(digits(args.resultIdOrPmid) ?? "");
  if (tool === "get_entity") {
    const record = graph().byId.get(args.id ?? "");
    if (record?.kind === "paper") out.add(record.pmid ?? record.pubmedIndex?.pmid ?? "");
    if (record?.kind === "trial") out.add(record.nct ?? "");
  }
  out.delete("");
  return [...out];
}

export async function lookup(arm: Arm, name: string, args: Args, protocols = false, session?: GraphSession) {
  const g = graph();
  const note = (id: string) => protocols ? methods.get(id) ?? flagshipTrialNotes.get(id) : undefined;
  const pmid = args.pmid ?? "";
  if (arm === "paper-rag") {
    if (name === "search_papers") {
      return searchPapers(args).map(p => [p.pmid, p.name, p.tldr].join("\n")).join("\n\n");
    }
    const papers = g.kind("paper").filter(p => p.pmid);
    if (name !== "read_paper") throw new Error("Tool unavailable");
    const p = papers.find(p => p.pmid === pmid);
    const excerpts = rows(pmid).flatMap(r => [
      "source" in r && r.source?.text, "context" in r && r.context?.text,
    ]).filter(Boolean);
    return [...new Set([p?.name, p && note(pmid), p?.tldr, ...excerpts].filter(Boolean))].join("\n\n");
  }
  if (arm === "bare") throw new Error("Tool unavailable");
  switch (name) {
    case "search_entities": {
      const hits = rank(g.entities.filter(e => !args.kind || e.kind === args.kind), args,
        e => [e.name, e.id, e.aka.join(" "), e.tldr, "pmid" in e ? e.pmid : "", "nct" in e ? e.nct : ""].join(" "))
        .map(summary);
      if (arm !== "full-graph" || !hits.some(h => h.pmid)) return hits;
      const { resultUpdate } = await import("./argument-tools");
      return hits.map(hit => {
        if (!hit.pmid) return hit;
        const newer = rows(hit.pmid).map(resultUpdate).flatMap(r => r && r.pmid !== hit.pmid ? [r.pmid] : []);
        return newer.length ? { ...hit, laterReportsForSomeResults: [...new Set(newer)] } : hit;
      });
    }
    case "get_entity": {
      const record = g.byId.get(args.id!);
      const entity = arm === "full-graph" ? record ?? null : redactEntity(record ?? null);
      const protocol = note(entity?.pmid ?? entity?.nct);
      let studyLineage;
      if (record && (record.kind === "paper" || record.kind === "trial")) {
        const { paperLineage, trialLineage } = await import("./study-lineage");
        const options = { graphLinks: arm === "full-graph", protocols };
        const recordPmid = record.kind === "paper" ? record.pmid ?? record.pubmedIndex?.pmid : undefined;
        const lineage = record.kind === "trial" ? await trialLineage(record.id, options)
          : recordPmid ? await paperLineage(recordPmid, options) : undefined;
        if (lineage) studyLineage = options.graphLinks ? lineage : redactLineage(lineage);
      }
      const withLineage = studyLineage ? { ...entity, studyLineage } : entity;
      return protocol ? { protocol, ...withLineage } : withLineage;
    }
    case "get_paper_results":
      return paperResultsReply(arm, args, /^\d+$/.test(pmid) ? note(pmid) : undefined, protocols);
    default:
      if (arm !== "full-graph") throw new Error("Tool unavailable");
      return (await import("./argument-tools")).reason(name, args, session, protocols);
  }
}
