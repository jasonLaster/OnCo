import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { EXPORT_LICENCE } from "@/lib/csv";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph as corpusGraph } from "@/lib/graph";
import type { ArgumentGraph } from "./argument";
import {
  auditLineage, buildLineageContext, traceLineage, type ApiGradeStep, type LineageAudit, type LineageContext, type LineageCorpus, type LineageNode,
  type LineageNodeData, type LineageTarget, type ResultFigures, type SourceSpan,
} from "./lineage";

/**
 * THE LINEAGE FILES under /api/v1/reasoning/lineage/, for the provenance drawer on /reasoning/.
 *
 * The drawer must not load the graph (src/lib/client-bundle.test.ts), so each file holds, normalised, every hop a
 * reader can open from one place on the page: the options of one decision model, or the claims of one slice, with
 * everything under them traced by `traceLineage` (src/lib/reasoning/lineage.ts) down to the papers, trials,
 * regulatory records and dated searches. A claim, result, statement or paper appears once per file and is referred to
 * by id. Nothing is computed here that the tracer does not compute: the files are the trees, flattened.
 *
 *   index.json                  the completeness audit (auditLineage) and the list of files
 *   decisions/<modelId>.json    a decision model's options and the closure of claims under them
 *   slices/<slice>.json         a slice's claims and the closure of claims under them (premises may cross slices)
 */

export const LINEAGE_API_VERSION = 1;
export const LINEAGE_API_BASE = "/api/v1/reasoning/lineage";

/** The corpus papers and trials, in the shape the lineage reads. */
export function lineageCorpus(): LineageCorpus {
  const corpus = corpusGraph();
  return {
    papers: corpus.kind("paper").map(p => ({ id: p.id, name: p.name, pmid: p.pmid ?? p.pubmedIndex?.pmid, doi: p.doi, journal: p.journal, year: p.year })),
    trials: corpus.kind("trial").map(t => ({ id: t.id, name: t.name, nct: t.nct })),
  };
}

let ctxCache: LineageContext | undefined;
/** The lineage context over the whole corpus: every decision model and tool, the paper and trial records, the regulatory chain. */
export function corpusLineageContext(g: ArgumentGraph = argumentGraph()): LineageContext {
  return (ctxCache ??= buildLineageContext(g, { models: decisionModels, tools: DECISION_TOOLS, corpus: lineageCorpus(), regulatory: REGULATORY_RECORDS }));
}

// ---------------------------------------------------------------------------------------------------------------------
// File shapes (types only reach the browser)
// ---------------------------------------------------------------------------------------------------------------------

export type ApiLineagePaper = { pmid: string; title?: string; doi?: string; journal?: string; year?: number; pubmedUrl: string; doiUrl?: string };
export type ApiLineageTrial = { id: string; name?: string; registryId?: string; url?: string };
export type ApiLineageRegulatory = { id: string; authority: string; identifier: string; status: string; effectiveDate?: string; url: string };
export type ApiLineageStatement = {
  id: string; sha256: string; hashVerified: boolean; issuer: string; sourceKind: string; label: string; url: string; checkedOn: string; text: string;
  regulatory: ApiLineageRegulatory[];
};
export type ApiLineageResult = {
  id: string; pmid: string; endpoint?: string; population?: string; timeOrigin?: string; figures: ResultFigures; span: SourceSpan;
  contextHeader?: { location: string; text: string };
  sourceConflict?: { location: string; text: string; note: string };
  cohort?: { id: string; description: string; n?: number; trials: ApiLineageTrial[] };
};
export type ApiLineageLine = {
  direction: "supports" | "disputes"; inference: string; population?: string; endpoint?: string; timeOrigin?: string;
  applicability: Record<string, string>; overlapNote?: string; superseded?: { latest: string; chain: string[] };
  /** Result id (in `results`) or statement id (in `statements`). */
  result?: string; statement?: string;
};
export type ApiLineageSearch = { registry: string; query: string; url: string; on: string; found: number; reading: string; ongoingTrials: string[] };
export type ApiLineageDefeater = {
  id: string; kind: string; status: "open" | "resolved" | "residual"; statement: string; resolution?: string;
  /** What the defeater rests on: result ids, statement ids, claim ids, in its basis then its resolution. */
  basis: { results: string[]; statements: string[]; claims: string[] };
};
export type ApiLineageClaim = {
  id: string; statement: string; kind: string; situation: string; tier: string; downgrades: ApiGradeStep[]; premises: string[]; assumption?: string;
  lines: ApiLineageLine[]; searches: ApiLineageSearch[]; defeaters: ApiLineageDefeater[];
};
export type ApiLineageOption = {
  id: string; label: string; appliesTo: string[]; requiresPrior: string[]; conflictsWith: string[];
  claims: { claim: string; role: "for" | "against" | "uncertainty"; summary?: string }[];
};
export type ApiLineageBundle = {
  version: number;
  scope: { kind: "decision" | "slice"; id: string; title?: string };
  /** Options of the decision, in model order (decision bundles only). */
  options: ApiLineageOption[];
  /** The claims a reader can open directly: the slice's own claims, or every claim an option names. */
  roots: string[];
  claims: Record<string, ApiLineageClaim>;
  results: Record<string, ApiLineageResult>;
  statements: Record<string, ApiLineageStatement>;
  papers: Record<string, ApiLineagePaper>;
  /** Broken hops met while tracing this file's roots. Empty when its lineage is whole. */
  broken: { code: string; at: string; detail: string }[];
  attribution: string;
};
export type ApiLineageIndex = {
  version: number;
  audit: Omit<LineageAudit, "worst" | "perTarget">;
  files: { decisions: string[]; slices: string[]; decision: string; slice: string };
  attribution: string;
};

// ---------------------------------------------------------------------------------------------------------------------
// Flatten trees into a bundle
// ---------------------------------------------------------------------------------------------------------------------

type Data<K extends LineageNodeData["kind"]> = Extract<LineageNodeData, { kind: K }>;
const dataOf = <K extends LineageNodeData["kind"]>(n: LineageNode, k: K): Data<K> | undefined => (n.data.kind === k ? (n.data as Data<K>) : undefined);

class Collector {
  claims: Record<string, ApiLineageClaim> = {};
  results: Record<string, ApiLineageResult> = {};
  statements: Record<string, ApiLineageStatement> = {};
  papers: Record<string, ApiLineagePaper> = {};
  broken = new Map<string, { code: string; at: string; detail: string }>();

  issues(n: LineageNode) {
    for (const i of n.issues) if (i.severity === "broken") this.broken.set(`${i.code}|${i.at}`, { code: i.code, at: i.at, detail: i.detail });
    n.children.forEach(c => this.issues(c));
  }

  paper(n: LineageNode) {
    const d = dataOf(n, "paper")!;
    this.papers[d.pmid] ??= {
      pmid: d.pmid, ...(d.title ? { title: d.title } : {}), ...(d.doi ? { doi: d.doi, ...(d.doiUrl ? { doiUrl: d.doiUrl } : {}) } : {}),
      ...(d.journal ? { journal: d.journal } : {}), ...(d.year ? { year: d.year } : {}), pubmedUrl: d.pubmedUrl,
    };
  }

  statement(n: LineageNode): string {
    const d = dataOf(n, "statement")!;
    this.statements[d.statementId] ??= {
      id: d.statementId, sha256: d.sha256, hashVerified: d.hashVerified, issuer: d.issuer, sourceKind: d.sourceKind, label: d.label, url: d.url,
      checkedOn: d.checkedOn, text: d.text,
      regulatory: n.children.flatMap(c => {
        const r = dataOf(c, "regulatory");
        return r ? [{ id: r.recordId, authority: r.authority, identifier: r.identifier, status: r.status, ...(r.effectiveDate ? { effectiveDate: r.effectiveDate } : {}), url: r.url }] : [];
      }),
    };
    return d.statementId;
  }

  result(n: LineageNode): string {
    const d = dataOf(n, "paper-result")!;
    if (!this.results[d.resultId]) {
      const cohortNode = n.children.find(c => c.data.kind === "cohort");
      const coh = cohortNode && dataOf(cohortNode, "cohort");
      this.results[d.resultId] = {
        id: d.resultId, pmid: d.pmid, ...(d.endpoint ? { endpoint: d.endpoint } : {}), ...(d.population ? { population: d.population } : {}),
        ...(d.timeOrigin ? { timeOrigin: d.timeOrigin } : {}), figures: d.figures, span: d.sourceSpan,
        ...(d.contextHeader ? { contextHeader: d.contextHeader } : {}),
        ...(d.sourceConflict ? { sourceConflict: d.sourceConflict } : {}),
        ...(coh ? {
          cohort: {
            id: coh.cohortId, description: coh.description, ...(coh.n ? { n: coh.n } : {}),
            trials: cohortNode!.children.flatMap(c => { const t = dataOf(c, "trial"); return t ? [{ id: t.trialId, ...(t.name ? { name: t.name } : {}), ...(t.registryId ? { registryId: t.registryId } : {}), ...(t.url ? { url: t.url } : {}) }] : []; }),
          },
        } : {}),
      };
    }
    for (const c of n.children) if (c.data.kind === "paper") this.paper(c);
    return d.resultId;
  }

  defeater(n: LineageNode): ApiLineageDefeater {
    const d = dataOf(n, "defeater")!;
    const basis = { results: [] as string[], statements: [] as string[], claims: [] as string[] };
    for (const c of n.children) {
      if (c.data.kind === "paper-result") basis.results.push(this.result(c));
      else if (c.data.kind === "statement") basis.statements.push(this.statement(c));
      else if (c.data.kind === "claim" || c.data.kind === "claim-ref") { basis.claims.push(c.data.claimId); if (c.data.kind === "claim") this.claim(c); }
    }
    return { id: d.defeaterId, kind: d.defeaterKind, status: d.status, statement: d.statement, ...(d.resolution ? { resolution: d.resolution } : {}), basis };
  }

  claim(n: LineageNode) {
    const d = dataOf(n, "claim");
    if (!d) return;
    const lines: ApiLineageLine[] = [], searches: ApiLineageSearch[] = [], defeaters: ApiLineageDefeater[] = [];
    for (const c of n.children) {
      const l = dataOf(c, "evidence-line");
      if (l) {
        const res = c.children.find(x => x.data.kind === "paper-result"), st = c.children.find(x => x.data.kind === "statement");
        lines.push({
          direction: l.direction, inference: l.inference, ...(l.population ? { population: l.population } : {}), ...(l.endpoint ? { endpoint: l.endpoint } : {}),
          ...(l.timeOrigin ? { timeOrigin: l.timeOrigin } : {}), applicability: l.applicability, ...(l.overlapNote ? { overlapNote: l.overlapNote } : {}),
          ...(l.superseded ? { superseded: { latest: l.superseded.latest, chain: l.superseded.chain } } : {}),
          ...(res ? { result: this.result(res) } : {}), ...(st ? { statement: this.statement(st) } : {}),
        });
        continue;
      }
      const s = dataOf(c, "search");
      if (s) { searches.push({ registry: s.registry, query: s.query, url: s.url, on: s.on, found: s.found, reading: s.reading, ongoingTrials: s.ongoingTrials }); continue; }
      if (c.data.kind === "defeater") { defeaters.push(this.defeater(c)); continue; }
      if (c.data.kind === "claim") this.claim(c);
    }
    this.claims[d.claimId] ??= {
      id: d.claimId, statement: d.statement, kind: d.claimKind, situation: d.situation, tier: d.tier, downgrades: d.downgrades, premises: d.premises,
      ...(d.assumption ? { assumption: d.assumption } : {}), lines, searches, defeaters,
    };
  }

  /** Walk a tree, collecting every claim it expands wherever it sits (under an option, a card, an input or a defeater). */
  tree(root: LineageNode) {
    this.issues(root);
    const visit = (n: LineageNode) => {
      if (n.data.kind === "claim") { this.claim(n); return; }
      n.children.forEach(visit);
    };
    visit(root);
  }

  bundle(scope: ApiLineageBundle["scope"], roots: string[], options: ApiLineageOption[] = []): ApiLineageBundle {
    return {
      version: LINEAGE_API_VERSION, scope, options, roots, claims: this.claims, results: this.results, statements: this.statements, papers: this.papers,
      broken: [...this.broken.values()], attribution: EXPORT_LICENCE,
    };
  }
}

const trace = (g: ArgumentGraph, ctx: LineageContext, target: LineageTarget) => traceLineage(g, target, { context: ctx }).root;

/** The lineage bundle of one decision model: every option, and every claim under them, traced to its sources. */
export function decisionLineageBundle(modelId: string, g: ArgumentGraph = argumentGraph(), ctx: LineageContext = corpusLineageContext(g)): ApiLineageBundle {
  const model = ctx.models.find(m => m.id === modelId);
  if (!model) throw new Error(`No decision model ${modelId}`);
  const col = new Collector();
  const options: ApiLineageOption[] = [];
  for (const o of model.options) {
    const root = trace(g, ctx, { kind: "decision-option", modelId, optionId: o.id });
    col.tree(root);
    const claims = [
      ...o.argumentsFor.map(a => ({ claim: a.claim, role: "for" as const, summary: a.summary })),
      ...o.argumentsAgainst.map(a => ({ claim: a.claim, role: "against" as const, summary: a.summary })),
      ...o.uncertainties.map(c => ({ claim: c, role: "uncertainty" as const })),
    ];
    // A claim this option's trace met only as a reference was expanded under an earlier option; it is in the file already.
    for (const c of claims) if (!col.claims[c.claim]) col.tree(trace(g, ctx, { kind: "claim", claimId: c.claim }));
    const d = dataOf(root, "decision-option");
    options.push({ id: o.id, label: o.label, appliesTo: d?.appliesTo ?? [], requiresPrior: o.requiresPrior, conflictsWith: o.conflictsWith, claims });
  }
  ensureClosure(col, g, ctx);
  const roots = [...new Set(options.flatMap(o => o.claims.map(c => c.claim)))];
  return col.bundle({ kind: "decision", id: modelId, title: model.title }, roots, options);
}

/** Every claim a bundle names (premises, defeater bases) is in the bundle, so the drawer can open it. */
function ensureClosure(col: Collector, g: ArgumentGraph, ctx: LineageContext) {
  for (let grew = true; grew;) {
    grew = false;
    const named = new Set<string>();
    for (const c of Object.values(col.claims)) {
      c.premises.forEach(p => named.add(p));
      c.defeaters.forEach(d => d.basis.claims.forEach(x => named.add(x)));
    }
    for (const id of named) if (!col.claims[id] && g.claims.has(id)) { col.tree(trace(g, ctx, { kind: "claim", claimId: id })); grew = true; }
  }
}

/** The lineage bundle of one slice: its claims and every claim they rest on, traced to their sources. */
export function sliceLineageBundle(slice: string, g: ArgumentGraph = argumentGraph(), ctx: LineageContext = corpusLineageContext(g)): ApiLineageBundle {
  const entry = namedSlices.find(([id]) => id === slice);
  if (!entry) throw new Error(`No slice ${slice}`);
  const roots = (entry[1].claims as readonly { id: string }[]).map(c => c.id);
  const col = new Collector();
  for (const id of roots) if (!col.claims[id]) col.tree(trace(g, ctx, { kind: "claim", claimId: id }));
  ensureClosure(col, g, ctx);
  return col.bundle({ kind: "slice", id: slice }, roots);
}

export const lineageDecisionFile = (id: string) => `decisions/${id}.json`;
export const lineageSliceFile = (slice: string) => `slices/${slice}.json`;

/** Every lineage file, by path under public/api/v1/reasoning/lineage/. */
export function lineageApiFiles(g: ArgumentGraph = argumentGraph()): { path: string; data: unknown }[] {
  const ctx = corpusLineageContext(g);
  const decisions = ctx.models.map(m => ({ path: lineageDecisionFile(m.id), data: decisionLineageBundle(m.id, g, ctx) }));
  const slices = namedSlices.map(([slice]) => ({ path: lineageSliceFile(slice), data: sliceLineageBundle(slice, g, ctx) }));
  const { worst: _w, perTarget: _p, ...audit } = auditLineage(g, ctx.models, ctx.tools, { papers: [], trials: [] }, { context: ctx });
  void _w; void _p;
  const index: ApiLineageIndex = {
    version: LINEAGE_API_VERSION,
    audit,
    files: {
      decisions: ctx.models.map(m => m.id), slices: namedSlices.map(([s]) => s),
      decision: `${LINEAGE_API_BASE}/decisions/{id}.json`, slice: `${LINEAGE_API_BASE}/slices/{slice}.json`,
    },
    attribution: EXPORT_LICENCE,
  };
  return [{ path: "index.json", data: index }, ...decisions, ...slices];
}
