/**
 * Derived study lineage for the agent-ablation tools. Nothing here is new data: every link is read from a record
 * that already exists.
 * - Sibling reports: papers whose own `trials` field names the same trial, in report order. Guidelines and reviews
 *   that cite the trial are left out.
 * - Supersession: explicit result-level `supersedes` links in the argument graph, rolled up by PubMed id.
 * - Cohorts: `containedIn` and `overlapsWith` on reasoning cohorts, with their inverse `contains`, the papers that
 *   report results on each, and the merged enrolment envelope (the cohort's own, or the Wave 15 and Wave 16 registry
 *   envelopes `envelopeGraph` attaches, resolved down `containedIn` by `resolveCohortEnvelope`).
 *
 * - Protocol specs: source-scoped captures once per lineage, separate from the board's merged bounds. The adapted
 *   envelopes (Wave 15, Wave 16, cohort-protocol rows, inline cohort envelopes, prior-therapy bars) are graph data and
 *   reach every graph-arm read. The hand-authored pilot and flagship specs (`origin: "authored"`) carry the same study notes as the
 *   opt-in prose, so they are served only with `protocols: true` (the eval's `--protocols` flag). Without it the graph
 *   arm's lineage is the same on every run, so its comparison with the other arms stays like for like.
 *
 * Entity-only callers ask for `graphLinks: false`. That path reads the entity graph alone and never loads the
 * argument graph, so it cannot return supersession, cohort or envelope links. Callers still pass the result through
 * `redactLineage` in corpus.ts, which drops those subtrees by path.
 */
import { cohortParents } from "../../src/lib/reasoning/argument-schema";
import { buildProtocolSpecs, type ProtocolSpec } from "../../src/lib/reasoning/protocol-spec";
import type { Paper } from "../../src/lib/schema";
import { graph } from "../../src/lib/graph";
import { paperResults } from "../../src/data/paper-results";

export const ROLE_ORDER = ["primary-report", "updated-analysis", "secondary-analysis", "biomarker-substudy", "pooled-analysis"] as const;
export const REPORT_ORDER = "Ordered by data cutoff, then median follow-up, then publication year, then study role. Reports missing a timing field retain their position from the remaining criteria.";

type StudyRole = NonNullable<Paper["studyRole"]>;
/** A guideline or review can name a trial in `trials` without reporting it. Those are not reports of the study. */
const NOT_REPORTS = new Set(["guideline", "review"]);

export type Report = {
  pmid: string; id: string; year: number; studyRole?: StudyRole; dataCutoff?: string; medianFollowUpMonths?: number;
  /** Extracted results held for this paper. */
  results: number;
  current?: true;
  /** Graph only: PubMed ids of earlier or later reports that some result of this paper replaces or is replaced by. */
  supersedes?: string[]; supersededBy?: string[];
};
export type SupersessionLink = { pmid: string; results: { result: string; earlier?: string; later?: string; sameEstimand?: boolean; continuation?: { result: string; pmid: string }[] }[] };
export type CohortRollup = {
  id: string; n?: number; trial?: string;
  containedIn?: string[]; contains?: string[]; overlapsWith?: string[];
  /** Other papers with results on this cohort. */
  reportedIn?: string[];
  envelope?: Eligibility;
};
export type Eligibility = Record<string, unknown> & {
  from?: string; chain?: string[]; reason?: string;
  protocols?: { nctId: string; notes?: Record<string, string>; unverified?: Record<string, string>; qtcFMaxMs?: unknown }[];
  sources?: string[];
};
export type StudyLineage = {
  trials: { id: string; name?: string; nct?: string; phase?: string; reports: Report[] }[];
  orderedBy?: string;
  supersedes?: SupersessionLink[];
  supersededBy?: SupersessionLink[];
  cohorts?: CohortRollup[];
  protocolSpecs?: ProtocolSummary[];
};
export type LineageOptions = {
  graphLinks: boolean;
  /** Serve the hand-authored pilot specs too. Only the eval's opt-in study-notes condition sets it. */
  protocols?: boolean;
};

const roleRank = (role?: StudyRole) => role ? ROLE_ORDER.indexOf(role) : ROLE_ORDER.length;

/** A pairwise fallback can create cycles when one report lacks timing. Establish the
 * year/role order first, then sort only the known slots for each higher-priority field. */
export function orderReports(reports: readonly Report[]) {
  const ordered = [...reports].sort((a, b) => a.year - b.year || roleRank(a.studyRole) - roleRank(b.studyRole)
    || a.pmid.localeCompare(b.pmid));
  for (const field of ["medianFollowUpMonths", "dataCutoff"] as const) {
    const known = ordered.filter(r => r[field] !== undefined).sort((a, b) => {
      const x = a[field]!, y = b[field]!;
      return x < y ? -1 : x > y ? 1 : 0;
    });
    let next = 0;
    for (const [i, r] of ordered.entries()) if (r[field] !== undefined) ordered[i] = known[next++];
  }
  return ordered;
}

let entityIndex: { byPmid: Map<string, Paper>; byTrial: Map<string, Paper[]> } | undefined;
function entities() {
  if (entityIndex) return entityIndex;
  const byPmid = new Map<string, Paper>();
  const byTrial = new Map<string, Paper[]>();
  for (const p of graph().kind("paper")) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (!pmid) continue;
    byPmid.set(pmid, p);
    if (NOT_REPORTS.has(p.paperType)) continue;
    for (const t of p.trials ?? []) byTrial.set(t, [...byTrial.get(t) ?? [], p]);
  }
  return entityIndex = { byPmid, byTrial };
}

export function paperByPmid(pmid: string) {
  return entities().byPmid.get(pmid);
}

const pmidOf = (p: Paper) => (p.pmid ?? p.pubmedIndex?.pmid)!;

function report(p: Paper, links?: GraphIndex): Report {
  const pmid = pmidOf(p);
  const timing = p.analysisTiming;
  const own = links?.supersession.get(pmid);
  return {
    pmid, id: p.id, year: p.year,
    ...(p.studyRole && { studyRole: p.studyRole }),
    ...(timing && "dataCutoff" in timing && timing.dataCutoff && { dataCutoff: timing.dataCutoff }),
    ...(timing && "medianFollowUpMonths" in timing && { medianFollowUpMonths: timing.medianFollowUpMonths }),
    results: Object.hasOwn(paperResults, pmid) ? paperResults[pmid].length : 0,
    ...(own?.supersedes.size && { supersedes: [...own.supersedes.keys()] }),
    ...(own?.supersededBy.size && { supersededBy: [...own.supersededBy.keys()] }),
  };
}

function trialsFor(trialIds: readonly string[], links?: GraphIndex, current?: string) {
  return trialIds.map(id => {
    const record = graph().get(id);
    const t = record?.kind === "trial" ? record : undefined;
    const reports = orderReports((entities().byTrial.get(id) ?? []).map(p => report(p, links)))
      .map(r => r.pmid === current ? { ...r, current: true as const } : r);
    return { id, ...(t?.name && { name: t.name }), ...(t?.nct && { nct: t.nct }), ...(t?.phase && { phase: t.phase }), reports };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Graph links: loaded only for the full-graph arm.

/** Preserve structured criteria and caveats, including absent vs false crossover. Keep the
 * source URLs, but leave quotations in the source data and opt-in prose in corpus.ts. */
export function protocolSummary(spec: ProtocolSpec) {
  const { sources, therapyRules, ...fields } = spec;
  delete fields.summary;
  return {
    ...fields,
    ...(therapyRules && { therapyRules: therapyRules.map(({ sources, ...rule }) => ({
      ...rule, ...(sources && { sources: [...new Set(sources.map(s => s.url))] }),
    })) }),
    sources: [...new Set(sources.map(s => s.url))],
  };
}
type ProtocolSummary = ReturnType<typeof protocolSummary>;

type ArgumentGraph = ReturnType<typeof import("../../src/data/reasoning").argumentGraph>;
type Pair = { result: string; other: string; sameEstimand?: boolean };
type GraphIndex = {
  g: ArgumentGraph;
  supersession: Map<string, { supersedes: Map<string, Pair[]>; supersededBy: Map<string, Pair[]> }>;
  children: Map<string, string[]>;
  overlaps: Map<string, Set<string>>;
  paperCohorts: Map<string, Set<string>>;
  cohortPapers: Map<string, Set<string>>;
  trialCohorts: Map<string, string[]>;
  protocols: (cohorts: string[], trials: StudyLineage["trials"], pmid: string | undefined, authored: boolean) => Pick<StudyLineage, "protocolSpecs">;
  eligibility: (cohortId: string) => Eligibility | undefined;
};
let graphIndex: GraphIndex | undefined;

async function links(): Promise<GraphIndex> {
  if (graphIndex) return graphIndex;
  const [{ argumentGraph }, { envelopeGraph }, { resolveCohortEnvelope, PRIOR_THERAPY_EXCLUSIONS },
    { enrolmentEnvelopesWave15 }, { enrolmentEnvelopesWave16 }, { cohortProtocols }, { protocolSpecsAuthored }] = await Promise.all([
    import("../../src/data/reasoning"), import("../../src/lib/reasoning/tumor-board"),
    import("../../src/lib/reasoning/enrolment-envelope"), import("../../src/data/reasoning/enrolment-envelopes-wave15"),
    import("../../src/data/reasoning/enrolment-envelopes-wave16"),
    import("../../src/data/reasoning/enrolment-envelopes-pool-closure-2026-12"),
    import("../../src/data/reasoning/protocol-specs-authored"),
  ]);
  const g = argumentGraph();
  const supersession: GraphIndex["supersession"] = new Map();
  const entry = (pmid: string) => {
    let e = supersession.get(pmid);
    if (!e) supersession.set(pmid, e = { supersedes: new Map(), supersededBy: new Map() });
    return e;
  };
  const push = (m: Map<string, Pair[]>, pmid: string, pair: Pair) => m.set(pmid, [...m.get(pmid) ?? [], pair]);

  for (const [id, { pmid, result }] of g.results) {
    const earlier = "supersedes" in result ? result.supersedes : undefined;
    const earlierPmid = earlier && g.results.get(earlier)?.pmid;
    if (earlier && earlierPmid && earlierPmid !== pmid) push(entry(pmid).supersedes, earlierPmid, { result: id, other: earlier });
    const later = g.supersededBy(id);
    const laterPmid = later && g.results.get(later)?.pmid;
    if (later && laterPmid && laterPmid !== pmid) push(entry(pmid).supersededBy, laterPmid, { result: id, other: later, sameEstimand: g.supersededForEstimand(id) });
  }
  // Include unnamed rows too. The argument graph indexes only results with stable citation ids.
  const cohortPapers = new Map<string, Set<string>>();
  const paperCohorts = new Map<string, Set<string>>();
  const overlaps = new Map<string, Set<string>>();
  const add = (map: Map<string, Set<string>>, key: string, value: string) =>
    map.set(key, (map.get(key) ?? new Set<string>()).add(value));
  for (const [pmid, results] of Object.entries(paperResults)) for (const r of results) {
    if ("cohort" in r && r.cohort) {
      add(cohortPapers, r.cohort, pmid);
      add(paperCohorts, pmid, r.cohort);
    }
  }
  const children = new Map<string, string[]>();
  const trialCohorts = new Map<string, string[]>();
  for (const c of g.cohorts.values()) {
    for (const p of cohortParents(c)) children.set(p, [...children.get(p) ?? [], c.id]);
    for (const other of c.overlapsWith ?? []) {
      add(overlaps, c.id, other);
      add(overlaps, other, c.id);
    }
    if (c.trial) trialCohorts.set(c.trial, [...trialCohorts.get(c.trial) ?? [], c.id]);
  }
  const { specs } = buildProtocolSpecs({
    wave15: enrolmentEnvelopesWave15, wave16: enrolmentEnvelopesWave16,
    cohortProtocols, priorTherapyExclusions: PRIOR_THERAPY_EXCLUSIONS, cohorts: g.cohorts.values(),
  });
  // Keep overlapping wave captures distinct. A registry match identifies a study, not a
  // cohort: cohort reads must never pick up another cohort's prior-therapy exclusion.
  const byCohort = new Map<string, ProtocolSummary[]>();
  const byStudy = new Map<string, ProtocolSummary[]>();
  for (const spec of [...protocolSpecsAuthored, ...specs]) {
    const row = protocolSummary(spec);
    for (const id of spec.cohortIds ?? []) byCohort.set(id, [...byCohort.get(id) ?? [], row]);
    for (const id of [spec.pmid, spec.nctId, spec.trialId]) {
      if (id) byStudy.set(id, [...byStudy.get(id) ?? [], row]);
    }
  }
  const protocols: GraphIndex["protocols"] = (cohorts, trials, pmid, authored) => {
    const rows = new Set<ProtocolSummary>(pmid ? byStudy.get(pmid) : []);
    for (const trial of trials) {
      for (const key of [trial.id, trial.nct]) if (key) for (const row of byStudy.get(key) ?? []) rows.add(row);
    }
    // As in historyFindings, inherit through single parents only. A pool does not
    // acquire a therapy bar or a schedule just because one parent has it.
    const seen = new Set<string>();
    for (let id of cohorts) {
      while (!seen.has(id)) {
        seen.add(id);
        for (const row of byCohort.get(id) ?? []) rows.add(row);
        const parents = cohortParents(g.cohorts.get(id));
        if (parents.length !== 1) break;
        id = parents[0];
      }
    }
    const served = [...rows].filter(row => authored || row.origin !== "authored");
    return served.length ? { protocolSpecs: served } : {};
  };
  const eg = envelopeGraph(g);
  const eligibility = (cohortId: string): Eligibility | undefined => {
    const resolved = resolveCohortEnvelope(eg, cohortId);
    const found = resolved.envelope ? resolved : undefined;
    const rows = (found ? found.chain : [cohortId]).flatMap(id => byCohort.get(id) ?? [])
      .filter(row => row.origin === "wave15-envelope" || row.origin === "wave16-envelope");
    if (!resolved.envelope && !rows.length && resolved.reason !== "ambiguous" && resolved.reason !== "cycle") return undefined;
    const { sources = [], ...bounds } = (found?.envelope ?? {}) as Record<string, unknown> & { sources?: { url: string }[] };
    const protocols = rows.map(({ nctId, notes, unverified, cardiac }) => ({
      nctId: nctId!, ...(notes && { notes }), ...(unverified && { unverified }),
      ...(cardiac?.qtcFMaxMs && { qtcFMaxMs: cardiac.qtcFMaxMs }),
    }));
    const urls = [...new Set([...sources.map(s => s.url), ...rows.flatMap(r => r.sources)])];
    return {
      ...bounds,
      ...(found?.inherited && { from: found.from }),
      ...(found && found.chain.length > 1 && { chain: found.chain }),
      ...(found?.pooled && { pooled: found.pooled }),
      ...(!resolved.envelope && { reason: resolved.reason }),
      ...(protocols.length && { protocols }),
      ...(urls.length && { sources: urls }),
    };
  };
  return graphIndex = { g, supersession, children, overlaps, paperCohorts, cohortPapers, trialCohorts, eligibility, protocols };
}

function supersessionLinks(g: ArgumentGraph, m: Map<string, Pair[]> | undefined, side: "earlier" | "later"): SupersessionLink[] | undefined {
  if (!m?.size) return;
  return [...m].map(([pmid, pairs]) => ({
    pmid, results: pairs.map(p => {
      // Continue from this exact estimate. Another endpoint in the same paper can have a different chain.
      const continuation = [];
      const seen = new Set([p.result, p.other]);
      let id = p.other;
      while (true) {
        const row = g.results.get(id)?.result;
        const next = side === "later" ? g.supersededBy(id) : row && "supersedes" in row ? row.supersedes : undefined;
        if (!next || seen.has(next)) break;
        const report = g.results.get(next);
        if (!report) break;
        continuation.push({ result: next, pmid: report.pmid });
        seen.add(next);
        id = next;
      }
      return { result: p.result, [side]: p.other, ...(p.sameEstimand !== undefined && { sameEstimand: p.sameEstimand }),
        ...(continuation.length && { continuation }) };
    }),
  }));
}

function cohortRollup(x: GraphIndex, id: string, exceptPmid?: string): CohortRollup | undefined {
  const c = x.g.cohorts.get(id);
  if (!c) return;
  const parents = cohortParents(c);
  const reportedIn = [...x.cohortPapers.get(id) ?? []].filter(p => p !== exceptPmid);
  const envelope = x.eligibility(id);
  return {
    id, ...(c.n !== undefined && { n: c.n }), ...(c.trial && { trial: c.trial }),
    ...(parents.length && { containedIn: parents }),
    ...(x.children.get(id)?.length && { contains: x.children.get(id) }),
    ...(x.overlaps.get(id)?.size && { overlapsWith: [...x.overlaps.get(id)!] }),
    ...(reportedIn.length && { reportedIn }),
    ...(envelope && { envelope }),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Public views

/** The lineage of one paper: its trials' reports, result-level supersession and the cohorts it reports on. */
export async function paperLineage(pmid: string, options: LineageOptions): Promise<StudyLineage | undefined> {
  const paper = paperByPmid(pmid);
  const x = options.graphLinks ? await links() : undefined;
  const trials = trialsFor(paper?.trials ?? [], x, pmid);
  const lineage: StudyLineage = { trials, ...(trials.some(t => t.reports.length > 1) && { orderedBy: REPORT_ORDER }) };
  if (x) {
    const own = x.supersession.get(pmid);
    const supersedes = supersessionLinks(x.g, own?.supersedes, "earlier");
    const supersededBy = supersessionLinks(x.g, own?.supersededBy, "later");
    const ids = [...new Set([...x.paperCohorts.get(pmid) ?? [], ...(paper?.trials ?? []).flatMap(t => x.trialCohorts.get(t) ?? [])])];
    const cohorts = ids.flatMap(id => cohortRollup(x, id, pmid) ?? []);
    // A review can cite many trials without being governed by any of their protocols.
    const citationOnly = paper && NOT_REPORTS.has(paper.paperType);
    Object.assign(lineage, x.protocols(citationOnly ? [] : ids, citationOnly ? [] : trials, pmid, !!options.protocols),
      supersedes && { supersedes }, supersededBy && { supersededBy }, cohorts.length && { cohorts });
  }
  const empty = !trials.length && !lineage.supersedes && !lineage.supersededBy && !lineage.cohorts && !lineage.protocolSpecs;
  return empty ? undefined : lineage;
}

/** The lineage of one trial: every paper that reports it, in order, and its cohorts. */
export async function trialLineage(trialId: string, options: LineageOptions): Promise<StudyLineage | undefined> {
  const x = options.graphLinks ? await links() : undefined;
  const trials = trialsFor([trialId], x);
  const cohorts = x ? (x.trialCohorts.get(trialId) ?? []).flatMap(id => cohortRollup(x, id) ?? []) : [];
  const protocols = x?.protocols(cohorts.map(c => c.id), trials, undefined, !!options.protocols);
  if (!trials[0].reports.length && !cohorts.length && !protocols?.protocolSpecs) return;
  return { trials, ...protocols, ...(trials[0].reports.length > 1 && { orderedBy: REPORT_ORDER }), ...(cohorts.length && { cohorts }) };
}

/** Graph only. A cohort's place among its relatives, the reports of its trial and its merged eligibility. */
export async function cohortLineage(cohortId: string, options: Pick<LineageOptions, "protocols"> = {}) {
  const x = await links();
  const c = x.g.cohorts.get(cohortId);
  if (!c) return;
  const ancestors: string[] = [];
  const seen = new Set([cohortId]);
  const queue = [cohortId];
  while (queue.length) {
    const cur = x.g.cohorts.get(queue.shift()!);
    for (const p of cohortParents(cur)) {
      if (seen.has(p)) continue;
      seen.add(p);
      ancestors.push(p);
      queue.push(p);
    }
  }
  const relatives = [...ancestors, ...x.children.get(cohortId) ?? [], ...x.overlaps.get(cohortId) ?? []];
  const trials = c.trial ? trialsFor([c.trial], x) : [];
  return {
    ...x.protocols([cohortId], [], undefined, !!options.protocols),
    ...(trials.length && { trials }),
    ...(trials.some(t => t.reports.length > 1) && { orderedBy: REPORT_ORDER }),
    ...(ancestors.length && { ancestors }),
    ...(x.overlaps.get(cohortId)?.size && { overlapsWith: [...x.overlaps.get(cohortId)!] }),
    ...(x.children.get(cohortId)?.length && { contains: x.children.get(cohortId) }),
    reportedIn: [...x.cohortPapers.get(cohortId) ?? []],
    relatives: [...new Set(relatives)].flatMap(id => {
      const r = x.g.cohorts.get(id);
      return r ? [{ id, ...(r.n !== undefined && { n: r.n }), ...(r.trial && { trial: r.trial }), reportedIn: [...x.cohortPapers.get(id) ?? []] }] : [];
    }),
  };
}

/** Graph only. The merged enrolment envelope of a cohort, without quotations: bounds, where they came from and the protocol notes. */
export async function cohortEligibility(cohortId: string) {
  return (await links()).eligibility(cohortId);
}
