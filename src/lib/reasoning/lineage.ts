import verifiedHeaders from "./lineage-headers.json";
import { numericText, pValueOperator, resultNumbers, type PaperResult } from "@/lib/paper-result";
import type { DecisionTool } from "@/lib/decision-tool-core";
import type { RegulatoryRecord } from "@/data/reasoning/regulatory";
import { compositionParts } from "./argument-schema";
import { resultEstimateNumbers, statementNumbers, type ArgumentGraph, type Claim, type Defeater, type EvidenceLine, type ModelInput } from "./argument";
import type { DecisionModel, DecisionOption } from "./decision";
import type { CompiledCardBinding } from "./decision-compiler";
import type { GradeEntry, GradeTier } from "./reasoner";
import { describeSituation } from "./situation";
import { buildStatementRegistry, extractIssuer, hashStatement, regulatoryKey, type StatementRecord, type StatementRegistry } from "./statements";

/**
 * PROVENANCE LINEAGE: from anything OnCo shows down to the raw sources it rests on.
 *
 * Every output of the reasoning layer is a chain of typed hops, and this module walks the chain for one output at a
 * time, or for all of them at once, without adding a fact of its own:
 *
 *   output       a decision-tool card, a decision-model option, a model input, or one figure printed in a claim
 *   argument     the claim (its GRADE tier and every step that lowered it), the claims it rests on (premises, walked
 *                recursively with a cycle guard), and the defeaters raised against it with their own basis
 *   evidence     each evidence line: direction, inference, the population and endpoint bound to its result, the clock,
 *                the applicability and overlap notes, and the later data cut that replaced its result, if any
 *   extraction   the publication result (estimate, interval, p-value, population, endpoint, the verbatim span it was
 *                read from) and its cohort; or the statement record of a quote (its SHA-256 over the normalised text,
 *                issuer and kind of source, the words themselves)
 *   primary      the paper record (PMID, DOI, journal, year), the trial record (registry id), the regulatory record
 *                (NICE/FDA/EMA identifier, status, effective date), the dated registry and PubMed searches behind an
 *                absence claim with the registered trials they found
 *
 * `traceLineage` builds the tree for one target; `auditLineage` walks every claim, option, input and card and reports
 * how many reach a primary source, how many printed numbers are found word for word in a span or a quote, and every
 * broken hop; `serializeLineage` writes a tree as bounded JSON. The tree is cycle-free by construction: a claim is
 * expanded once per trace and met again as a reference, and a premise edge back onto its own path is reported as a
 * cycle rather than followed.
 *
 * Server-only: it reaches the graph. The /reasoning/ page receives compact files (lineage-export.ts).
 */

// ---------------------------------------------------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------------------------------------------------

export type LineageTarget =
  | { kind: "tool-card"; toolId: string; cardId: string }
  | { kind: "decision-option"; modelId: string; optionId: string }
  | { kind: "model-input"; inputId: string }
  | { kind: "claim"; claimId: string }
  | { kind: "figure"; claimId: string; number: string };

export const LINEAGE_LAYERS = ["output", "argument", "evidence", "extraction", "primary"] as const;
export type LineageLayer = (typeof LINEAGE_LAYERS)[number];

/** A paper as the corpus holds it: the fields a lineage needs. */
export type LineagePaperRecord = { id: string; name: string; pmid?: string; doi?: string; journal?: string; year?: number };
/** A trial as the corpus holds it. `nct` is the primary registry id: NCT, ISRCTN, ACTRN or NTR. */
export type LineageTrialRecord = { id: string; name: string; nct?: string };
/** What the lineage reads from the corpus: its paper and trial records. */
export type LineageCorpus = { papers: Iterable<LineagePaperRecord>; trials: Iterable<LineageTrialRecord> };

export type ApiGradeStep = { domain: GradeEntry["domain"]; steps: number; reason: string; status?: "open" | "residual" };

export type ResultFigures = {
  /** The result's kind and, for a relative effect, its measure: `relative-effect:hazard-ratio`. */
  metric: string;
  /** The point estimate, when the result has one. */
  value?: number;
  ci?: { lower: number; upper: number; levelPercent?: number };
  pValue?: number;
  pOperator?: (typeof pValueOperator)[keyof typeof pValueOperator];
  /** Each group's figures as the record holds them: `Pembrolizumab: 64.8%`. */
  groups: string[];
  /** Every figure the result estimates (`resultEstimateNumbers`). */
  numbers: number[];
};

type Header = (typeof verifiedHeaders)[keyof typeof verifiedHeaders];
const byResult = new Map<string, Header>(Object.entries(verifiedHeaders));

// Only the exact source row whose XML was checked can inherit its heading.
// A mutated graph or a new edition can reuse a result ID with different text.
function verifiedHeading(pmid: string, resultId: string, source: PaperResult["source"]) {
  const h = byResult.get(resultId);
  if (!h || h.pmid !== pmid || h.location !== source.location || source.section !== "full-text"
      || !source.url?.split("/").includes(h.pmcid) || source.text !== h.text) return undefined;
  return { pmcid: h.pmcid, table: h.table, row: h.row, headers: h.headers };
}

export type SourceSpan = { section: string; verifiedHeading?: ReturnType<typeof verifiedHeading>; tableHeader?: string; location?: string; url?: string; text: string };

export type LineageNodeData =
  | { kind: "tool-card"; toolId: string; cardId: string; title: string; compiled: boolean; model?: string; gapCard: boolean }
  | { kind: "decision-model"; modelId: string; title: string; situation: string }
  | { kind: "decision-option"; modelId: string; optionId: string; label: string; appliesTo: string[]; intervention: string[]; requiresPrior: string[]; conflictsWith: string[] }
  | { kind: "model-input"; inputId: string; use: string; label: string; values: number[]; basis: ModelInput["basis"]; verdict: string; derivation?: string; note?: string; open: string[]; warnings: string[] }
  | { kind: "figure"; claimId: string; number: string; inStatement: boolean; verbatim: boolean }
  | {
    kind: "claim"; claimId: string; role: ClaimRole; claimKind: Claim["kind"]; statement: string; situation: string;
    outcome?: { endpoint: string; timeOrigin?: string }; tier: GradeTier; start: GradeTier; gradeBasis: string; downgrades: ApiGradeStep[];
    premises: string[]; assumption?: string; summary?: string;
  }
  | { kind: "claim-ref"; claimId: string; role: ClaimRole; reason: "seen" | "cycle" }
  | {
    /** A typed assumption of a claim (`Claim.assumptions`): what it carries, from which premises, across what. */
    kind: "assumption"; claimId: string; assumptionId: string; assumptionKind: string; statement: string; from: string[]; bridges: string[];
    carries: string; failsTo: string; status: "contested" | "qualified" | "unchallenged"; untestedPer?: string; warrant?: string[];
  }
  | { kind: "defeater"; defeaterId: string; defeaterKind: Defeater["kind"]; status: Defeater["status"]; statement: string; target: string; resolution?: string }
  | {
    kind: "evidence-line"; claimId: string; index: number; direction: EvidenceLine["direction"]; inference: EvidenceLine["inference"];
    result?: string; population?: string; endpoint?: string; timeOrigin?: string; applicability: Record<string, string>; overlapNote?: string;
    superseded?: { by: string; latest: string; chain: string[] };
  }
  | {
    kind: "paper-result"; resultId: string; pmid: string; resultKind: string; endpoint?: string; population?: string; timeOrigin?: string;
    cohort?: string; figures: ResultFigures; sourceSpan: SourceSpan; context?: { location?: string; text: string }; contextHeader?: { location: string; text: string };
    sourceConflict?: { location: string; text: string; note: string };
  }
  | {
    kind: "statement"; statementId: string; sha256: string; hashVerified: boolean; issuer: string; sourceKind: StatementRecord["sourceKind"];
    jurisdiction: StatementRecord["jurisdiction"]; documentId: string; section?: string; label: string; url: string; checkedOn: string; text: string;
  }
  | { kind: "cohort"; cohortId: string; description: string; n?: number; parents: string[]; trial?: string; root: string[] }
  | { kind: "paper"; pmid: string; paperId?: string; title?: string; doi?: string; journal?: string; year?: number; pubmedUrl: string; doiUrl?: string }
  | { kind: "trial"; trialId: string; name?: string; registryId?: string; url?: string }
  | { kind: "regulatory"; recordId: string; authority: RegulatoryRecord["authority"]; identifier: string; status: RegulatoryRecord["status"]; effectiveDate?: string; url: string; summary: string }
  | { kind: "search"; registry: string; query: string; url: string; on: string; found: number; reading: string; ongoingTrials: string[] }
  | { kind: "registry-trial"; nctId: string; url: string }
  | { kind: "judgment"; basis: "judgment" | "unsourced" | "assumption"; note: string };

export type LineageNodeKind = LineageNodeData["kind"];

/** How a claim enters the tree: why it is under its parent. */
export type ClaimRole = "root" | "for" | "against" | "uncertainty" | "card" | "input" | "premise" | "defeater-basis" | "figure-carrier";

export const LINEAGE_ISSUE_CODES = [
  // broken: a hop that does not resolve, or a chain that does not reach a source
  "missing-tool", "missing-card", "missing-model", "missing-option", "missing-input", "missing-claim", "missing-result", "missing-paper",
  "missing-cohort", "missing-trial", "missing-statement", "hash-mismatch", "premise-cycle", "no-primary-source", "unverified-figure",
  // warning: the chain resolves, with something a reader should know
  "unsourced-value", "superseded-cut", "figure-structured-only", "figure-not-in-statement", "trial-without-registry-id", "declared-unsourced", "no-raw-identifier",
  // info: by design
  "gap-card", "judgment-input",
] as const;
export type LineageIssueCode = (typeof LINEAGE_ISSUE_CODES)[number];
export type LineageSeverity = "broken" | "warning" | "info";
const SEVERITY: Record<LineageIssueCode, LineageSeverity> = {
  "missing-tool": "broken", "missing-card": "broken", "missing-model": "broken", "missing-option": "broken", "missing-input": "broken",
  "missing-claim": "broken", "missing-result": "broken", "missing-paper": "broken", "missing-cohort": "broken", "missing-trial": "broken", "missing-statement": "broken",
  "hash-mismatch": "broken", "premise-cycle": "broken", "no-primary-source": "broken", "unverified-figure": "broken",
  "unsourced-value": "warning", "superseded-cut": "warning", "figure-structured-only": "warning", "figure-not-in-statement": "warning",
  "trial-without-registry-id": "warning", "declared-unsourced": "warning", "no-raw-identifier": "warning",
  "gap-card": "info", "judgment-input": "info",
};
export type LineageIssue = { code: LineageIssueCode; severity: LineageSeverity; at: string; detail: string };

export type LineageNode = {
  /** Unique within a trace: `<kind>:<id>` plus a counter when the same record appears twice. */
  key: string;
  layer: LineageLayer;
  depth: number;
  data: LineageNodeData;
  children: LineageNode[];
  issues: LineageIssue[];
};

export type LineageAuditSummary = {
  target: string;
  nodes: number;
  maxDepth: number;
  /** True when some node under the target is a raw primary source: a paper, trial, regulatory record, quoted statement, search or registry entry. */
  reachesPrimary: boolean;
  primaryPapers: string[];
  trials: string[];
  regulatoryDocs: string[];
  statements: string[];
  registryTrials: string[];
  /**
   * The identifiers a reader can resolve outside OnCo: PMIDs, registry ids, regulatory records, and the PubMed, PMC or
   * DOI document or guideline, label or appraisal a quoted statement was read from. A patient charity's page is a
   * source, not one of these.
   */
  rawIdentifiers: string[];
  openDefeaters: string[];
  broken: LineageIssue[];
  warnings: number;
};

export type LineageTrace = { target: LineageTarget; root: LineageNode; summary: LineageAuditSummary };

// ---------------------------------------------------------------------------------------------------------------------
// Context: the records a lineage resolves against
// ---------------------------------------------------------------------------------------------------------------------

export type LineageContext = {
  models: readonly DecisionModel[];
  tools: readonly DecisionTool[];
  papersByPmid: ReadonlyMap<string, LineagePaperRecord>;
  trialsById: ReadonlyMap<string, LineageTrialRecord>;
  regulatory: readonly RegulatoryRecord[];
  registry: StatementRegistry;
};

export type LineageContextInput = {
  models?: readonly DecisionModel[];
  tools?: readonly DecisionTool[];
  corpus?: LineageCorpus;
  regulatory?: readonly RegulatoryRecord[];
  registry?: StatementRegistry;
};

const contextCache = new WeakMap<ArgumentGraph, { input: LineageContextInput; ctx: LineageContext }>();

/** Index the corpus and the statement registry once for a graph. Pure: everything is passed in. */
export function buildLineageContext(g: ArgumentGraph, input: LineageContextInput = {}): LineageContext {
  const hit = contextCache.get(g);
  if (hit && hit.input.models === input.models && hit.input.tools === input.tools && hit.input.corpus === input.corpus
    && hit.input.regulatory === input.regulatory && hit.input.registry === input.registry) return hit.ctx;
  const papersByPmid = new Map<string, LineagePaperRecord>();
  const trialsById = new Map<string, LineageTrialRecord>();
  for (const p of input.corpus?.papers ?? []) if (p.pmid && !papersByPmid.has(p.pmid)) papersByPmid.set(p.pmid, p);
  for (const t of input.corpus?.trials ?? []) trialsById.set(t.id, t);
  const tools = input.tools ?? [];
  const ctx: LineageContext = {
    models: input.models ?? [], tools, papersByPmid, trialsById, regulatory: input.regulatory ?? [],
    registry: input.registry ?? buildStatementRegistry(g, tools),
  };
  contextCache.set(g, { input, ctx });
  return ctx;
}

// ---------------------------------------------------------------------------------------------------------------------
// Small readers
// ---------------------------------------------------------------------------------------------------------------------

export const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
export const doiUrl = (doi: string) => `https://doi.org/${doi}`;
export const nctUrl = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;

/** A registry's own page for a trial id: ClinicalTrials.gov for NCT, the ISRCTN registry, ANZCTR. Undefined for others. */
export function registryUrl(id: string): string | undefined {
  if (/^NCT\d{8}$/.test(id)) return nctUrl(id);
  if (/^ISRCTN\d+$/.test(id)) return `https://www.isrctn.com/${id}`;
  if (/^ACTRN\d+$/.test(id)) return `https://anzctr.org.au/Trial/Registration/TrialReview.aspx?ACTRN=${id.slice(5)}`;
  return undefined;
}

type Clinical = Extract<PaperResult, { endpoint: string }>;
const clinicalOf = (r: PaperResult | undefined): Clinical | undefined => (r && "endpoint" in r ? (r as Clinical) : undefined);

const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** The figures of a result in a form a reader can check against the span: estimate, interval, p-value, each group. */
export function resultFigures(r: PaperResult): ResultFigures {
  const x = r as Record<string, unknown>;
  const measure = typeof x.measure === "string" ? `:${x.measure}` : typeof x.estimand === "string" ? `:${x.estimand}` : "";
  const ciRaw = (x.confidenceInterval ?? x.credibleInterval) as { lower?: unknown; upper?: unknown; levelPercent?: unknown } | undefined;
  const lower = num(ciRaw?.lower), upper = num(ciRaw?.upper), level = num(ciRaw?.levelPercent);
  const test = "hypothesisTest" in r ? r.hypothesisTest : undefined;
  const groups: string[] = [];
  for (const gr of (Array.isArray(x.groups) ? x.groups : []) as Record<string, unknown>[]) {
    if (!gr || typeof gr !== "object") continue;
    const parts: string[] = [];
    const pct = num(gr.percent) ?? num(gr.estimatedPercent);
    if (pct !== undefined) parts.push(`${pct}%`);
    if (num(gr.numerator) !== undefined && num(gr.denominator) !== undefined) parts.push(`${gr.numerator}/${gr.denominator}`);
    else if (num(gr.numerator) !== undefined) parts.push(`n=${gr.numerator}`);
    for (const k of ["median", "mean", "proportion"] as const) if (num(gr[k]) !== undefined) parts.push(`${k} ${gr[k]}`);
    const s = gr.summary as { statistic?: string; value?: unknown } | undefined;
    if (s && num(s.value) !== undefined) parts.push(`${s.statistic ?? "value"} ${s.value}`);
    const gci = gr.confidenceInterval as { lower?: unknown; upper?: unknown } | undefined;
    if (gci && num(gci.lower) !== undefined) parts.push(`(${gci.lower} to ${gci.upper})`);
    groups.push(`${String(gr.group ?? "group")}: ${parts.join(" ") || "no figure"}`);
  }
  return {
    metric: `${r.kind}${measure}`,
    ...(num(x.estimate) !== undefined ? { value: num(x.estimate) } : num(x.value) !== undefined ? { value: num(x.value) } : {}),
    ...(lower !== undefined && upper !== undefined ? { ci: { lower, upper, ...(level !== undefined ? { levelPercent: level } : {}) } } : {}),
    ...(test?.pValue !== undefined ? { pValue: test.pValue, pOperator: pValueOperator[test.relation ?? "equal"] } : {}),
    groups,
    numbers: resultEstimateNumbers(r),
  };
}

/** Number forms that count as the same printed figure: `0.62`, `0.6`/`0.62` rounding, as `allowedNumbers` accepts them. */
const forms = (n: number) => new Set([String(n), n.toFixed(1), n.toFixed(2)]);
/** Whether a source figure `source` carries a printed figure `printed`: equal, or the printed one is it rounded. */
const carries = (source: number, printed: number) => Math.abs(source - printed) < 1e-9 || forms(source).has(String(printed));
const sameFigure = (printed: number, source: number) => carries(source, printed);
/** Numbers written in a span of text, read as `allowedNumbers` reads them (numbers in words become digits). */
const textNumbers = (text: string | undefined): number[] => (text ? statementNumbers(numericText(text)) : []);
const inText = (n: number, text: string | undefined) => textNumbers(text).some(x => sameFigure(n, x));

const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1)}…` : s);

// ---------------------------------------------------------------------------------------------------------------------
// The tracer
// ---------------------------------------------------------------------------------------------------------------------

export type TraceOptions = LineageContextInput & {
  /** A prebuilt context (from `buildLineageContext`); otherwise one is built from the other fields. */
  context?: LineageContext;
  /** Expand defeaters' basis claims (default true). The basis is part of the lineage: a defeater is only as good as its source. */
  defeaterBasis?: boolean;
};

// The FDA table is one document with independent decisions. Its affectedClaims and
// affectedToolCards are document-wide. Bind each row to the typed practice claim
// that quotes it, then require the same passage for cards and other consumers.
const withdrawalTable = "fda.gov/drugs/cancer-approvals/withdrawn-cancer-accelerated-approvals";
const withdrawalRows: Record<string, { claim: string; drug: string; cancer: string }> = {
  "fda-ibrutinib-2023-05-18": { claim: "iml-fda-ibrutinib-withdrawal-date", drug: "ibrutinib", cancer: "mantle-cell-lymphoma" },
  "fda-ibrutinib-mzl-2023-05-18": { claim: "iml-fda-ibrutinib-mzl-withdrawal", drug: "ibrutinib", cancer: "marginal-zone-lymphoma" },
  "fda-zepzelca-relapse-withdrawn-2026-09-30": { claim: "sclc-us-relapse-withdrawn", drug: "lurbinectedin", cancer: "sclc" },
  "fda-romidepsin-ptcl-withdrawn-2021-07-30": { claim: "tcl-reg-fda-romidepsin-ptcl-withdrawn", drug: "romidepsin", cancer: "peripheral-t-cell-lymphoma" },
};

const documentIndexes = new WeakMap<LineageContext["regulatory"], Map<string, RegulatoryRecord[]>>();

/** A URL alone can resolve a single document, never a row of a shared table.
 * Unknown or ambiguous rows stay unassigned until their identity is recorded. */
export function regulatoryForPassage(ctx: LineageContext, url: string, text?: string): RegulatoryRecord[] {
  let index = documentIndexes.get(ctx.regulatory);
  if (!index) {
    index = new Map();
    for (const r of ctx.regulatory) {
      const key = regulatoryKey(r.url);
      index.set(key, [...(index.get(key) ?? []), r]);
    }
    documentIndexes.set(ctx.regulatory, index);
  }
  const key = regulatoryKey(url);
  const records = index.get(key);
  if (!records) return [];
  const { issuer } = extractIssuer(url, "");
  const issued = records.filter(r => r.authority.toLowerCase() === (issuer === "dailymed" ? "fda" : issuer));
  const heads = issued.filter(r => r.status !== "superseded");
  const current = heads.length ? heads : issued;
  if (key !== withdrawalTable) return current.length === 1 ? current : [];
  if (!text) return [];
  const hash = hashStatement(text);
  const matches = current.filter(r => {
    const row = withdrawalRows[r.id];
    if (!row) return false;
    const claim = ctx.registry.claimsById.get(row.claim);
    return claim?.situation.cancer === row.cancer && claim.intervention.includes(row.drug)
      && claim.evidence.some(({ quote }) => quote && regulatoryKey(quote.url) === key && hashStatement(quote.text) === hash);
  });
  return matches.length === 1 ? matches : [];
}

const PRIMARY_KINDS = new Set<LineageNodeKind>(["paper", "trial", "regulatory", "statement", "search", "registry-trial"]);

class Tracer {
  private counter = new Map<string, number>();
  /** Claims expanded in this trace, by id: met again, they are a reference. */
  private expanded = new Set<string>();
  /** Claims on the current path, with the edge that reached them, for the cycle guard. */
  private path: { claim: string; via: ClaimRole }[] = [];

  constructor(readonly g: ArgumentGraph, readonly ctx: LineageContext, readonly opts: { defeaterBasis: boolean }) {}

  node(layer: LineageLayer, depth: number, data: LineageNodeData, id: string): LineageNode {
    const base = `${data.kind}:${id}`;
    const n = this.counter.get(base) ?? 0;
    this.counter.set(base, n + 1);
    return { key: n ? `${base}#${n}` : base, layer, depth, data, children: [], issues: [] };
  }

  issue(at: LineageNode, code: LineageIssueCode, detail: string) {
    at.issues.push({ code, severity: SEVERITY[code], at: at.key, detail });
  }

  // ------------------------------------------------------------------------------------------------- primary sources

  paper(pmid: string, depth: number): LineageNode {
    const p = this.ctx.papersByPmid.get(pmid);
    const n = this.node("primary", depth, {
      kind: "paper", pmid, ...(p ? { paperId: p.id, title: p.name } : {}), ...(p?.doi ? { doi: p.doi, doiUrl: doiUrl(p.doi) } : {}),
      ...(p?.journal ? { journal: p.journal } : {}), ...(p?.year ? { year: p.year } : {}), pubmedUrl: pubmedUrl(pmid),
    }, pmid);
    if (!/^\d+$/.test(pmid)) this.issue(n, "missing-paper", `${pmid} is not a PubMed id`);
    else if (this.ctx.papersByPmid.size && !p) this.issue(n, "missing-paper", `PMID ${pmid} has no paper record in the corpus`);
    return n;
  }

  trial(trialId: string, depth: number): LineageNode {
    const t = this.ctx.trialsById.get(trialId);
    const reg = t?.nct;
    const url = reg ? registryUrl(reg) : undefined;
    const n = this.node("primary", depth, { kind: "trial", trialId, ...(t ? { name: t.name } : {}), ...(reg ? { registryId: reg } : {}), ...(url ? { url } : {}) }, trialId);
    if (this.ctx.trialsById.size && !t) this.issue(n, "missing-trial", `cohort trial ${trialId} has no trial record in the corpus`);
    else if (t && !reg) this.issue(n, "trial-without-registry-id", `${trialId} carries no registry id (a pooled analysis or a trial that predates registration); its papers are the primary source`);
    return n;
  }

  regulatoryFor(url: string, text: string, depth: number): LineageNode[] {
    return regulatoryForPassage(this.ctx, url, text).map(r => this.node("primary", depth, {
      kind: "regulatory", recordId: r.id, authority: r.authority, identifier: r.identifier, status: r.status,
      ...(r.effectiveDate ? { effectiveDate: r.effectiveDate } : {}), url: r.url, summary: r.summary,
    }, r.id));
  }

  statement(quote: { label: string; url: string; text: string; checkedOn: string }, depth: number): LineageNode {
    const sha256 = hashStatement(quote.text);
    const rec = this.ctx.registry.records.find(r => r.sha256 === sha256);
    const n = this.node("extraction", depth, rec ? {
      kind: "statement", statementId: rec.id, sha256, hashVerified: rec.sha256 === hashStatement(rec.text) && rec.id.endsWith(sha256.slice(0, 12)),
      issuer: rec.issuer, sourceKind: rec.sourceKind, jurisdiction: rec.jurisdiction, documentId: rec.documentId, ...(rec.section ? { section: rec.section } : {}),
      label: quote.label, url: quote.url, checkedOn: quote.checkedOn, text: quote.text,
    } : {
      kind: "statement", statementId: `unregistered:${sha256.slice(0, 12)}`, sha256, hashVerified: false, issuer: "unknown", sourceKind: "other",
      jurisdiction: "unspecified", documentId: "unknown", label: quote.label, url: quote.url, checkedOn: quote.checkedOn, text: quote.text,
    }, sha256.slice(0, 12));
    if (!rec) this.issue(n, "missing-statement", `quote "${clip(quote.text, 60)}" is not in the statement registry`);
    else if (!(n.data as { hashVerified: boolean }).hashVerified) this.issue(n, "hash-mismatch", `statement ${rec.id}: stored SHA-256 does not match its text`);
    n.children.push(...this.regulatoryFor(quote.url, quote.text, depth + 1));
    return n;
  }

  search(s: Claim["searches"][number], depth: number): LineageNode {
    const n = this.node("primary", depth, {
      kind: "search", registry: s.registry, query: s.query, url: s.url, on: s.on, found: s.found, reading: s.reading, ongoingTrials: s.ongoingTrials ?? [],
    }, `${s.registry}-${s.on}`);
    for (const nct of s.ongoingTrials ?? []) n.children.push(this.node("primary", depth + 1, { kind: "registry-trial", nctId: nct, url: nctUrl(nct) }, nct));
    return n;
  }

  // ------------------------------------------------------------------------------------------- extraction and evidence

  cohort(cohortId: string, depth: number): LineageNode {
    const c = this.g.cohorts.get(cohortId);
    const parents = !c?.containedIn ? [] : Array.isArray(c.containedIn) ? c.containedIn : [c.containedIn];
    const roots = c ? this.g.rootCohorts(cohortId) : [];
    const n = this.node("extraction", depth, {
      kind: "cohort", cohortId, description: c?.description ?? "", ...(c?.n ? { n: c.n } : {}), parents, ...(c?.trial ? { trial: c.trial } : {}), root: roots,
    }, cohortId);
    if (!c) { this.issue(n, "missing-cohort", `cohort ${cohortId} is not registered`); return n; }
    // The trial of the cohort, or of the nearest cohort above it that names one: where the people were enrolled.
    const trials = [...new Set(this.g.cohortChain(cohortId).map(id => this.g.cohorts.get(id)?.trial).filter((t): t is string => Boolean(t)))];
    for (const t of trials) n.children.push(this.trial(t, depth + 1));
    return n;
  }

  result(resultId: string, depth: number): LineageNode {
    const cited = this.g.results.get(resultId);
    if (!cited) {
      const n = this.node("extraction", depth, { kind: "paper-result", resultId, pmid: "", resultKind: "missing", figures: { metric: "missing", groups: [], numbers: [] }, sourceSpan: { section: "", text: "" } }, resultId);
      this.issue(n, "missing-result", `result ${resultId} is not in the corpus`);
      return n;
    }
    const r = cited.result, c = clinicalOf(r);
    const heading = verifiedHeading(cited.pmid, resultId, r.source);
    const ctxText = "context" in r ? r.context : undefined;
    const n = this.node("extraction", depth, {
      kind: "paper-result", resultId, pmid: cited.pmid, resultKind: r.kind,
      ...(c ? { endpoint: c.endpoint, population: c.population, ...(c.timeOrigin ? { timeOrigin: c.timeOrigin } : {}), ...(c.cohort ? { cohort: c.cohort } : {}) } : {}),
      figures: resultFigures(r),
      sourceSpan: { section: r.source.section, ...(heading ? { verifiedHeading: heading } : {}), ...(r.source.tableHeader ? { tableHeader: r.source.tableHeader } : {}), ...(r.source.location ? { location: r.source.location } : {}), ...(r.source.url ? { url: r.source.url } : {}), text: r.source.text },
      ...("sourceConflict" in r && r.sourceConflict ? { sourceConflict: r.sourceConflict } : {}),
      ...("contextHeader" in r && r.contextHeader ? { contextHeader: r.contextHeader } : {}),
      ...(ctxText ? { context: { ...(ctxText.location ? { location: ctxText.location } : {}), text: ctxText.text } } : {}),
    }, resultId);
    if (c?.cohort) n.children.push(this.cohort(c.cohort, depth + 1));
    n.children.push(this.paper(cited.pmid, depth + 1));
    return n;
  }

  /** The chain of later cuts from a result: each names the one before it in `supersedes`. */
  supersessionChain(resultId: string): string[] {
    const chain: string[] = [];
    const seen = new Set([resultId]);
    let cur = this.g.supersededBy(resultId);
    while (cur && !seen.has(cur)) { chain.push(cur); seen.add(cur); cur = this.g.supersededBy(cur); }
    return chain;
  }

  line(claim: Claim, line: EvidenceLine, index: number, depth: number): LineageNode {
    const b = line.result ? this.g.bindings.get(line.result) : undefined;
    const chain = line.result ? this.supersessionChain(line.result) : [];
    const n = this.node("evidence", depth, {
      kind: "evidence-line", claimId: claim.id, index, direction: line.direction, inference: line.inference,
      ...(line.result ? { result: line.result } : {}),
      ...(b ? { population: describeSituation(b.population), endpoint: b.endpoint } : {}),
      ...(line.result ? (() => { const t = clinicalOf(this.g.results.get(line.result)?.result)?.timeOrigin; return t ? { timeOrigin: t } : {}; })() : {}),
      applicability: line.applicability, ...(line.overlapNote ? { overlapNote: line.overlapNote } : {}),
      ...(chain.length ? { superseded: { by: chain[0]!, latest: chain[chain.length - 1]!, chain } } : {}),
    }, `${claim.id}/${index}`);
    if (chain.length && line.result && this.g.supersededForEstimand(line.result)) {
      this.issue(n, "superseded-cut", `${line.result} is an earlier cut; the latest is ${chain[chain.length - 1]}`);
    }
    if (line.result) n.children.push(this.result(line.result, depth + 1));
    if (line.quote) n.children.push(this.statement(line.quote, depth + 1));
    return n;
  }

  defeater(d: Defeater, depth: number): LineageNode {
    const target = "claim" in d.target && "result" in d.target ? `${d.target.claim}/${d.target.result}`
      : "claim" in d.target && "assumption" in d.target ? `${d.target.claim}/assumption/${d.target.assumption}`
        : "claim" in d.target ? d.target.claim : d.target.result;
    const n = this.node("argument", depth, {
      kind: "defeater", defeaterId: d.id, defeaterKind: d.kind, status: d.status, statement: d.statement, target,
      ...(d.resolution ? { resolution: d.resolution.statement } : {}),
    }, d.id);
    const basis = (b: Defeater["basis"]) => {
      if ("result" in b) n.children.push(this.result(b.result, depth + 1));
      else if ("quote" in b) n.children.push(this.statement(b.quote, depth + 1));
      else if (this.opts.defeaterBasis) n.children.push(this.claim(b.claim, "defeater-basis", depth + 1));
    };
    basis(d.basis);
    if (d.resolution) basis(d.resolution.basis);
    return n;
  }

  // ---------------------------------------------------------------------------------------------------------- claims

  claim(claimId: string, role: ClaimRole, depth: number, summary?: string): LineageNode {
    const claim = this.g.claims.get(claimId);
    if (!claim) {
      const n = this.node("argument", depth, { kind: "claim-ref", claimId, role, reason: "seen" }, claimId);
      this.issue(n, "missing-claim", `claim ${claimId} does not exist`);
      return n;
    }
    const onPath = this.path.findIndex(p => p.claim === claimId);
    if (onPath >= 0) {
      const n = this.node("argument", depth, { kind: "claim-ref", claimId, role, reason: "cycle" }, claimId);
      // A cycle of premise edges is a circular argument; a loop through a defeater's basis is a reference back.
      const edges = [...this.path.slice(onPath + 1).map(p => p.via), role];
      if (edges.every(e => e === "premise")) this.issue(n, "premise-cycle", `${[...this.path.slice(onPath).map(p => p.claim), claimId].join(" -> ")}`);
      return n;
    }
    if (this.expanded.has(claimId)) return this.node("argument", depth, { kind: "claim-ref", claimId, role, reason: "seen" }, claimId);
    this.expanded.add(claimId);
    this.path.push({ claim: claimId, via: role });
    try {
      // Grading follows premises without a guard; a claim inside a premise cycle has no grade to give, and the cycle
      // itself is reported where the tracer meets it.
      const grade = this.inPremiseCycle(claimId)
        ? { tier: "untested" as const, start: "untested" as const, basis: "premise-cycle", ledger: [] as GradeEntry[] }
        : this.g.gradeClaim(claimId);
      const n = this.node("argument", depth, {
        kind: "claim", claimId, role, claimKind: claim.kind, statement: claim.statement, situation: describeSituation(claim.situation),
        ...(claim.outcome ? { outcome: { endpoint: claim.outcome.endpoint, ...(claim.outcome.timeOrigin ? { timeOrigin: claim.outcome.timeOrigin } : {}) } } : {}),
        tier: grade.tier, start: grade.start, gradeBasis: grade.basis,
        downgrades: grade.ledger.filter(e => e.steps > 0).map(e => ({ domain: e.domain, steps: e.steps, reason: e.reason, ...(e.status ? { status: e.status } : {}) })),
        premises: claim.premises,
        // A typed claim's assumptions read as one sentence here, as the legacy sentence did; each is its own node below.
        ...(claim.assumption ? { assumption: claim.assumption } : claim.assumptions?.length ? { assumption: claim.assumptions.map(a => a.statement).join(" ") } : {}),
        ...(summary ? { summary } : {}),
      }, claimId);
      claim.evidence.forEach((l, i) => n.children.push(this.line(claim, l, i, depth + 1)));
      for (const s of claim.searches) n.children.push(this.search(s, depth + 1));
      for (const p of claim.premises) n.children.push(this.claim(p, "premise", depth + 1));
      for (const a of claim.assumptions ?? []) {
        const an = this.node("argument", depth + 1, {
          kind: "assumption", claimId, assumptionId: a.id, assumptionKind: a.kind, statement: a.statement, from: a.from, bridges: a.bridges,
          carries: a.carries, failsTo: a.failsTo, status: this.g.assumptionStatus({ claim: claimId, assumption: a.id }),
          ...(a.untestedPer ? { untestedPer: a.untestedPer } : {}), ...(a.warrant ? { warrant: a.warrant } : {}),
        }, `${claimId}/assumption/${a.id}`);
        for (const p of a.from) if (!this.g.claims.has(p)) this.issue(an, "missing-claim", `assumption ${a.id} carries from ${p}, which does not exist`);
        for (const w of [...(a.warrant ?? []), ...(a.untestedPer ? [a.untestedPer] : [])]) {
          if (!this.g.claims.has(w)) this.issue(an, "missing-claim", `assumption ${a.id} names ${w}, which does not exist`);
        }
        n.children.push(an);
      }
      if (claim.assumption && !claim.evidence.length && !claim.premises.length && !claim.searches.length) {
        n.children.push(this.node("primary", depth + 1, { kind: "judgment", basis: "assumption", note: claim.assumption }, claimId));
      }
      for (const d of this.g.defeatersOn(claimId)) n.children.push(this.defeater(d, depth + 1));
      return n;
    } finally {
      this.path.pop();
    }
  }

  private cyclic = new Map<string, boolean>();
  /** Whether premise edges from this claim lead back to it. */
  inPremiseCycle(claimId: string): boolean {
    const hit = this.cyclic.get(claimId);
    if (hit !== undefined) return hit;
    const seen = new Set<string>();
    const stack = [...(this.g.claims.get(claimId)?.premises ?? [])];
    let found = false;
    while (stack.length && !found) {
      const c = stack.pop()!;
      if (c === claimId) found = true;
      else if (!seen.has(c)) { seen.add(c); stack.push(...(this.g.claims.get(c)?.premises ?? [])); }
    }
    this.cyclic.set(claimId, found);
    return found;
  }

  // ---------------------------------------------------------------------------------------------------------- outputs

  input(inputId: string, depth: number): LineageNode {
    const input = this.g.inputs.find(i => i.id === inputId);
    if (!input) {
      const n = this.node("output", depth, { kind: "model-input", inputId, use: "", label: "", values: [], basis: "unsourced", verdict: "missing", open: [], warnings: [] }, inputId);
      this.issue(n, "missing-input", `model input ${inputId} does not exist`);
      return n;
    }
    const s = this.g.inputStanding(input);
    const n = this.node("output", depth, {
      kind: "model-input", inputId, use: input.use, label: input.label, values: input.values, basis: input.basis, verdict: s.verdict,
      ...(input.derivation ? { derivation: input.derivation } : {}), ...(input.note ? { note: input.note } : {}), open: s.open, warnings: s.warnings,
    }, inputId);
    if (input.basis === "claim") {
      if (s.verdict === "missing-claim") this.issue(n, "missing-claim", `input ${inputId} names claim ${input.claim}, which does not exist`);
      if (s.verdict === "unsourced-value") this.issue(n, "unsourced-value", `values ${s.unsourcedValues.join(", ")} are not carried by ${input.claim}`);
      n.children.push(this.claim(input.claim!, "input", depth + 1));
      // A composed figure also rests on the claim of each of its operands (`compositionParts`).
      if (input.composition) {
        for (const c of compositionParts(input.composition).map(p => p.claim)) {
          if (c !== input.claim) n.children.push(this.claim(c, "input", depth + 1));
        }
      }
    } else {
      this.issue(n, input.basis === "judgment" ? "judgment-input" : "declared-unsourced", input.note ?? input.basis);
      n.children.push(this.node("primary", depth + 1, { kind: "judgment", basis: input.basis, note: input.note ?? "" }, inputId));
    }
    return n;
  }

  option(model: DecisionModel, option: DecisionOption, depth: number): LineageNode {
    const n = this.node("output", depth, {
      kind: "decision-option", modelId: model.id, optionId: option.id, label: option.label,
      appliesTo: (Array.isArray(option.appliesTo) ? option.appliesTo : [option.appliesTo]).map(b => describeSituation(b)),
      intervention: option.intervention.map(i => (typeof i === "string" ? i : `${i.kind}:${i.id}`)),
      requiresPrior: option.requiresPrior, conflictsWith: option.conflictsWith,
    }, `${model.id}/${option.id}`);
    for (const c of option.conflictsWith) if (!model.options.some(o => o.id === c)) this.issue(n, "missing-option", `conflictsWith ${c} is not an option of ${model.id}`);
    for (const a of option.argumentsFor) n.children.push(this.claim(a.claim, "for", depth + 1, a.summary));
    for (const a of option.argumentsAgainst) n.children.push(this.claim(a.claim, "against", depth + 1, a.summary));
    for (const u of option.uncertainties) n.children.push(this.claim(u, "uncertainty", depth + 1));
    return n;
  }

  toolCard(toolId: string, cardId: string, depth: number): LineageNode {
    const tool = this.ctx.tools.find(t => t.id === toolId);
    const card = tool?.cards.find(c => c.id === cardId);
    const compiled = !!tool?.compiled;
    const gapCard = compiled && tool!.compiled!.gapCard === cardId;
    // An aid compiled from several models (G4) names each card's home model on its binding; the primary otherwise.
    const home = tool?.compiled ? (tool.compiled.cards?.[cardId] as CompiledCardBinding | undefined)?.model ?? tool.compiled.model : undefined;
    const n = this.node("output", depth, {
      kind: "tool-card", toolId, cardId, title: card?.title ?? "", compiled, ...(home ? { model: home } : {}), gapCard,
    }, `${toolId}#${cardId}`);
    if (!tool) { this.issue(n, "missing-tool", `tool ${toolId} does not exist`); return n; }
    if (!card) { this.issue(n, "missing-card", `${toolId} has no card ${cardId}`); return n; }
    for (const q of card.quotes) n.children.push(this.statement({ label: q.source.label, url: q.source.url, text: q.text, checkedOn: tool.asOf }, depth + 1));
    if (tool.compiled) {
      const model = this.ctx.models.find(m => m.id === home);
      if (!model) { this.issue(n, "missing-model", `${toolId} is compiled from ${home}, which is not loaded`); return n; }
      if (gapCard) {
        this.issue(n, "gap-card", `the card that says no option of ${model.id} matches; it states the model's coverage and quotes nothing`);
        n.children.push(this.node("output", depth + 1, { kind: "decision-model", modelId: model.id, title: model.title, situation: describeSituation(model.situation) }, model.id));
        return n;
      }
      // A tool compiled with card specs says where each card comes from: the options it shows (a facet shows its whole
      // option), or none for a companion; and the claims it rests on as a card. Without specs a card is the option of its id.
      const binding = tool.compiled.cards?.[cardId] as CompiledCardBinding | undefined;
      if (tool.compiled.cards && !binding) { this.issue(n, "missing-card", `${toolId} binds no card ${cardId}`); return n; }
      const shows = binding ? ("option" in binding ? binding.options ?? [binding.option] : []) : [cardId];
      for (const id of shows) {
        const option = model.options.find(o => o.id === id);
        if (!option) { this.issue(n, "missing-option", `${model.id} has no option ${id}`); continue; }
        n.children.push(this.option(model, option, depth + 1));
      }
      for (const c of binding?.claims ?? []) n.children.push(this.claim(c, "card", depth + 1));
    } else {
      for (const u of this.g.consumers) if (u.tool === toolId && u.card === cardId) for (const c of u.claims) n.children.push(this.claim(c, "card", depth + 1));
    }
    for (const i of this.g.inputs) if (i.use === `${toolId}#${cardId}`) n.children.push(this.input(i.id, depth + 1));
    return n;
  }

  /**
   * Where a number printed in a claim comes from: the results its lines cite (the verbatim span, or only the
   * structured record), its quotes, its searches, or a premise that states it, followed down.
   */
  figure(claimId: string, raw: string, depth: number, seen = new Set<string>()): LineageNode {
    const value = Number(raw.replace(/,/g, ""));
    const claim = this.g.claims.get(claimId);
    const n = this.node("output", depth, { kind: "figure", claimId, number: raw, inStatement: false, verbatim: false }, `${claimId}/${raw}`);
    if (!claim) { this.issue(n, "missing-claim", `claim ${claimId} does not exist`); return n; }
    if (!Number.isFinite(value)) { this.issue(n, "unverified-figure", `${raw} is not a number`); return n; }
    seen.add(claimId);
    const data = n.data as Extract<LineageNodeData, { kind: "figure" }>;
    data.inStatement = statementNumbers(claim.statement).some(x => Math.abs(x - value) < 1e-9);
    if (!data.inStatement) this.issue(n, "figure-not-in-statement", `${raw} is not printed in ${claimId}'s statement`);
    const carriers: LineageNode[] = [];
    let verbatim = false, structured = false;
    claim.evidence.forEach((l, i) => {
      if (l.result) {
        const cited = this.g.results.get(l.result);
        if (!cited) return;
        const r = cited.result;
        const ctx = "context" in r ? r.context?.text : undefined;
        // As in allowedNumbers, a full-text table may print the time or denominator only in its heading.
        // Older extractions keep the verified column labels on source itself,
        // e.g. the confidence level in "HR (95% CI)" above an estimate.
        const header = ("contextHeader" in r ? r.contextHeader?.text : undefined) ?? r.source.tableHeader;
        // A claim can report both published readings. Trace only the quoted alternative,
        // never the curator's explanation or any calculation in the conflict note.
        const conflict = "sourceConflict" in r ? r.sourceConflict?.text : undefined;
        const inSpan = inText(value, r.source.text) || inText(value, ctx) || inText(value, header) || inText(value, conflict);
        // The record's own fields: its figures, the confidence level an interval is read at, and the unit a per-unit
        // estimate is per ("each four week delay"), as `allowedNumbers` reads them.
        const levels: number[] = [];
        JSON.stringify(r, (k, v) => { if (k === "levelPercent" && typeof v === "number") levels.push(v); return v; });
        const perUnit = "perUnit" in r && typeof r.perUnit === "string" ? r.perUnit : undefined;
        // Endpoint definitions can state a percentage threshold absent from the results
        // sentence. This is structured evidence only, never a verbatim match.
        const endpoint = clinicalOf(r)?.endpoint;
        const threshold = endpoint?.match(/[<>≤≥]\s*(\d+(?:\.\d+)?)%/);
        const inRecord = [...resultNumbers(r), ...levels].some(x => sameFigure(value, x)) || inText(value, perUnit)
          || (threshold && Number(threshold[1]) === value);
        const lm = "landmark" in r && r.landmark && r.landmark !== "time-not-stated" ? (r.landmark as { value: number }).value : undefined;
        // Only the printed confidence level is attested here, never a
        // different number in a heading (a time, sample size or footnote).
        const inHeading = value === 95 && levels.includes(value) &&
          verifiedHeading(cited.pmid, l.result, r.source)?.headers.some(h => /\b95\s*%/.test(h));
        if (inSpan || inRecord || (lm !== undefined && sameFigure(value, lm))) {
          verbatim ||= inSpan || !!inHeading;
          structured ||= !inSpan && !inHeading;
          carriers.push(this.line(claim, l, i, depth + 1));
        }
      } else if (l.quote && inText(value, l.quote.text)) {
        verbatim = true;
        carriers.push(this.line(claim, l, i, depth + 1));
      }
    });
    for (const s of claim.searches) {
      if (sameFigure(value, s.found) || inText(value, s.reading)) { verbatim = true; carriers.push(this.search(s, depth + 1)); }
    }
    for (const p of claim.premises) {
      const pc = this.g.claims.get(p);
      if (!pc || seen.has(p) || !statementNumbers(pc.statement).some(x => sameFigure(value, x))) continue;
      const sub = this.figure(p, raw, depth + 1, seen);
      const sd = sub.data as Extract<LineageNodeData, { kind: "figure" }>;
      // Drop the premise's own "not in statement" note: it is in the premise's statement by construction.
      sub.issues = sub.issues.filter(x => x.code !== "figure-not-in-statement");
      if (!sub.issues.some(x => x.code === "unverified-figure")) { verbatim ||= sd.verbatim; structured ||= !sd.verbatim; carriers.push(sub); }
    }
    n.children.push(...carriers);
    data.verbatim = verbatim;
    if (!carriers.length) this.issue(n, "unverified-figure", `no result, quote, search or premise of ${claimId} carries ${raw}`);
    else if (!verbatim && structured) this.issue(n, "figure-structured-only", `${raw} is in the structured result but not found word for word in its span`);
    return n;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Public entry points
// ---------------------------------------------------------------------------------------------------------------------

export const targetLabel = (t: LineageTarget): string =>
  t.kind === "tool-card" ? `card ${t.toolId}#${t.cardId}`
    : t.kind === "decision-option" ? `option ${t.modelId}/${t.optionId}`
      : t.kind === "model-input" ? `input ${t.inputId}`
        : t.kind === "claim" ? `claim ${t.claimId}` : `figure ${t.number} in ${t.claimId}`;

/** Every node of a tree, depth first, root first. */
export function walkLineage(root: LineageNode): LineageNode[] {
  const out: LineageNode[] = [];
  const stack = [root];
  while (stack.length) { const n = stack.pop()!; out.push(n); for (let i = n.children.length - 1; i >= 0; i--) stack.push(n.children[i]!); }
  return out;
}

/** The audit summary of one tree. */
export function summarizeLineage(target: LineageTarget, root: LineageNode, g?: ArgumentGraph): LineageAuditSummary {
  const nodes = walkLineage(root);
  const set = (k: LineageNodeKind, f: (d: LineageNodeData) => string) => [...new Set(nodes.filter(n => n.data.kind === k).map(n => f(n.data)))].sort();
  const issues = nodes.flatMap(n => n.issues);
  const claimIds = new Set(nodes.flatMap(n => (n.data.kind === "claim" ? [n.data.claimId] : [])));
  const openDefeaters = new Set(nodes.flatMap(n => (n.data.kind === "defeater" && n.data.status === "open" ? [n.data.defeaterId] : [])));
  // A claim met again as a reference still carries its open defeaters; count them once.
  if (g) for (const c of claimIds) for (const d of g.defeatersOn(c)) if (d.status === "open") openDefeaters.add(d.id);
  const reachesPrimary = nodes.some(n => PRIMARY_KINDS.has(n.data.kind));
  const raw = new Set<string>();
  for (const n of nodes) {
    const d = n.data;
    if (d.kind === "paper") raw.add(`pmid:${d.pmid}`);
    else if (d.kind === "trial" && d.registryId) raw.add(d.registryId);
    else if (d.kind === "registry-trial") raw.add(d.nctId);
    else if (d.kind === "regulatory") raw.add(`${d.authority}:${d.identifier}`);
    else if (d.kind === "statement" && (/^(pmid-|pmc\d|doi-)/.test(d.documentId) || ["guideline", "regulatory-label", "appraisal"].includes(d.sourceKind))) raw.add(`${d.issuer}:${d.documentId}`);
  }
  const broken = issues.filter(i => i.severity === "broken");
  return {
    target: targetLabel(target),
    nodes: nodes.length,
    maxDepth: nodes.reduce((m, n) => Math.max(m, n.depth), 0),
    reachesPrimary,
    primaryPapers: set("paper", d => (d as { pmid: string }).pmid),
    trials: set("trial", d => (d as { trialId: string }).trialId),
    regulatoryDocs: set("regulatory", d => (d as { recordId: string }).recordId),
    statements: set("statement", d => (d as { statementId: string }).statementId),
    registryTrials: set("registry-trial", d => (d as { nctId: string }).nctId),
    rawIdentifiers: [...raw].sort(),
    openDefeaters: [...openDefeaters].sort(),
    broken,
    warnings: issues.filter(i => i.severity === "warning").length,
  };
}

/**
 * The provenance tree of one output, down to its raw sources. A target that does not resolve gives a one-node tree
 * carrying a broken issue, never a throw: the auditor needs every failure as data.
 */
export function traceLineage(g: ArgumentGraph, target: LineageTarget, opts: TraceOptions = {}): LineageTrace {
  const ctx = opts.context ?? buildLineageContext(g, opts);
  const t = new Tracer(g, ctx, { defeaterBasis: opts.defeaterBasis ?? true });
  let root: LineageNode;
  switch (target.kind) {
    case "tool-card": root = t.toolCard(target.toolId, target.cardId, 0); break;
    case "model-input": root = t.input(target.inputId, 0); break;
    case "claim": root = t.claim(target.claimId, "root", 0); break;
    case "figure": root = t.figure(target.claimId, target.number, 0); break;
    case "decision-option": {
      const model = ctx.models.find(m => m.id === target.modelId);
      const option = model?.options.find(o => o.id === target.optionId);
      if (!model || !option) {
        root = t.node("output", 0, { kind: "decision-option", modelId: target.modelId, optionId: target.optionId, label: "", appliesTo: [], intervention: [], requiresPrior: [], conflictsWith: [] }, `${target.modelId}/${target.optionId}`);
        t.issue(root, model ? "missing-option" : "missing-model", model ? `${target.modelId} has no option ${target.optionId}` : `decision model ${target.modelId} is not loaded`);
      } else root = t.option(model, option, 0);
      break;
    }
  }
  // A claim, option, card or input whose whole tree holds no raw source is not traceable, whatever it says.
  const summary0 = summarizeLineage(target, root, g);
  if (target.kind === "decision-option" && summary0.reachesPrimary && !summary0.rawIdentifiers.length) {
    t.issue(root, "no-raw-identifier", `${targetLabel(target)} rests only on sources with no PMID, DOI, registry or regulatory identifier (${summary0.statements.join(", ")})`);
  }
  const gap = root.issues.some(i => i.code === "gap-card");
  // A judgment or a declared-unsourced input ends at its stated reason by design: a named gap, not a broken hop.
  const declared = root.data.kind === "model-input" && root.data.basis !== "claim";
  if (!summary0.reachesPrimary && !gap && !declared && target.kind !== "figure") {
    t.issue(root, "no-primary-source", `${targetLabel(target)} reaches no paper, trial, regulatory record, quoted statement or search`);
  }
  return { target, root, summary: summarizeLineage(target, root, g) };
}

/** Every numbered figure printed in a claim's statement, as written. */
export const claimFigures = (claim: Pick<Claim, "statement">): string[] => [...new Set(statementNumbers(claim.statement).map(String))];

// ---------------------------------------------------------------------------------------------------------------------
// The auditor
// ---------------------------------------------------------------------------------------------------------------------

export type LineageAuditCounts = { total: number; reachingPrimary: number; broken: number; pctReachingPrimary: number };

export type LineageAudit = {
  claims: LineageAuditCounts & { assumptionOnly: number };
  options: LineageAuditCounts & { models: number; withRawIdentifiers: number; pctWithRawIdentifiers: number; withoutRawIdentifier: string[] };
  /** `reachingPrimary` and its percentage count the inputs resting on a claim; judgment and unsourced inputs end at their stated reason. */
  inputs: LineageAuditCounts & { onClaims: number; judgment: number; unsourced: number; byVerdict: Record<string, number> };
  toolCards: LineageAuditCounts & { tools: number; compiledTools: number; gapCards: number };
  figures: { total: number; verbatim: number; structuredOnly: number; unverified: number; pctVerbatim: number; pctTraceable: number };
  statements: { total: number; hashVerified: number };
  primary: { papers: number; trials: number; trialsWithRegistryId: number; regulatoryDocs: number; statements: number; registryTrials: number; searches: number };
  maxDepth: number;
  /** Every broken hop, deduplicated by code and node. Empty when the lineage is whole. */
  broken: LineageIssue[];
  /** Warnings by code, each counted once per node. */
  warnings: Record<string, number>;
  /** Per-target summaries for the targets whose lineage is broken or the deepest few: the full list is too long to keep. */
  worst: LineageAuditSummary[];
  perTarget?: LineageAuditSummary[];
};

const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : 100);

/**
 * Walk every claim, every option of every decision model, every model input and every card of every tool, and report
 * the lineage's completeness and every hop that does not resolve. `keepPerTarget` keeps every summary (large).
 */
export function auditLineage(
  g: ArgumentGraph, models: readonly DecisionModel[], tools: readonly DecisionTool[], corpus: LineageCorpus,
  opts: { regulatory?: readonly RegulatoryRecord[]; registry?: StatementRegistry; keepPerTarget?: boolean; context?: LineageContext } = {},
): LineageAudit {
  // A prebuilt context already holds the corpus; `corpus` is then not read again.
  const context = opts.context ?? buildLineageContext(g, { models, tools, corpus, regulatory: opts.regulatory, registry: opts.registry });
  const all: LineageAuditSummary[] = [];
  const brokenByKey = new Map<string, LineageIssue>();
  const warningKeys = new Set<string>();
  const papers = new Set<string>(), trials = new Set<string>(), regs = new Set<string>(), statements = new Set<string>(), registryTrials = new Set<string>();
  let searches = 0;
  const statementHash = new Map<string, boolean>();
  let maxDepth = 0;

  const run = (target: LineageTarget) => {
    const tr = traceLineage(g, target, { context });
    all.push(tr.summary);
    maxDepth = Math.max(maxDepth, tr.summary.maxDepth);
    for (const n of walkLineage(tr.root)) {
      for (const i of n.issues) {
        if (i.severity === "broken") brokenByKey.set(`${i.code}|${i.at}|${i.detail}`, i);
        else if (i.severity === "warning") warningKeys.add(`${i.code}|${i.at.replace(/#\d+$/, "")}`);
      }
      const d = n.data;
      if (d.kind === "paper") papers.add(d.pmid);
      else if (d.kind === "trial") trials.add(d.trialId);
      else if (d.kind === "regulatory") regs.add(d.recordId);
      else if (d.kind === "statement") { statements.add(d.statementId); statementHash.set(d.statementId, d.hashVerified); }
      else if (d.kind === "registry-trial") registryTrials.add(d.nctId);
    }
    return tr;
  };

  // Claims
  let claimPrimary = 0, claimBroken = 0, assumptionOnly = 0;
  for (const c of g.claims.values()) {
    const tr = run({ kind: "claim", claimId: c.id });
    if (tr.summary.reachesPrimary) claimPrimary++;
    if (tr.summary.broken.length) claimBroken++;
    if (!c.evidence.length && !c.premises.length && !c.searches.length) assumptionOnly++;
    searches += c.searches.length;
  }

  // Figures printed in claims
  let figures = 0, verbatim = 0, structuredOnly = 0, unverified = 0;
  for (const c of g.claims.values()) {
    for (const f of claimFigures(c)) {
      figures++;
      const tr = run({ kind: "figure", claimId: c.id, number: f });
      const d = tr.root.data as Extract<LineageNodeData, { kind: "figure" }>;
      if (tr.root.issues.some(i => i.code === "unverified-figure")) unverified++;
      else if (d.verbatim) verbatim++;
      else structuredOnly++;
    }
  }

  // Decision options
  let options = 0, optPrimary = 0, optBroken = 0, optRaw = 0;
  const optionsWithoutRawIdentifier: string[] = [];
  for (const m of models) for (const o of m.options) {
    options++;
    const tr = run({ kind: "decision-option", modelId: m.id, optionId: o.id });
    if (tr.summary.reachesPrimary) optPrimary++;
    if (tr.summary.broken.length) optBroken++;
    if (tr.summary.rawIdentifiers.length) optRaw++;
    else optionsWithoutRawIdentifier.push(`${m.id}/${o.id}`);
  }

  // Model inputs
  let inPrimary = 0, inBroken = 0, inClaim = 0;
  const byVerdict: Record<string, number> = {};
  for (const i of g.inputs) {
    const tr = run({ kind: "model-input", inputId: i.id });
    const v = (tr.root.data as Extract<LineageNodeData, { kind: "model-input" }>).verdict;
    byVerdict[v] = (byVerdict[v] ?? 0) + 1;
    if (i.basis === "claim") { inClaim++; if (tr.summary.reachesPrimary) inPrimary++; }
    if (tr.summary.broken.length) inBroken++;
  }

  // Tool cards
  let cards = 0, cardPrimary = 0, cardBroken = 0, gapCards = 0;
  for (const t of tools) for (const card of t.cards) {
    cards++;
    const tr = run({ kind: "tool-card", toolId: t.id, cardId: card.id });
    const gap = tr.root.issues.some(i => i.code === "gap-card");
    if (gap) gapCards++;
    if (tr.summary.reachesPrimary || gap) cardPrimary++;
    if (tr.summary.broken.length) cardBroken++;
  }

  const warnings: Record<string, number> = {};
  for (const k of warningKeys) { const code = k.slice(0, k.indexOf("|")); warnings[code] = (warnings[code] ?? 0) + 1; }
  const trialsWithRegistryId = [...trials].filter(t => context.trialsById.get(t)?.nct).length;
  const worst = [...all].sort((a, b) => b.broken.length - a.broken.length || b.maxDepth - a.maxDepth).slice(0, 10);
  return {
    claims: { total: g.claims.size, reachingPrimary: claimPrimary, broken: claimBroken, pctReachingPrimary: pct(claimPrimary, g.claims.size), assumptionOnly },
    options: { total: options, models: models.length, reachingPrimary: optPrimary, broken: optBroken, pctReachingPrimary: pct(optPrimary, options), withRawIdentifiers: optRaw, pctWithRawIdentifiers: pct(optRaw, options), withoutRawIdentifier: optionsWithoutRawIdentifier },
    inputs: {
      total: g.inputs.length, onClaims: inClaim, reachingPrimary: inPrimary, broken: inBroken, pctReachingPrimary: pct(inPrimary, inClaim),
      judgment: g.inputs.filter(i => i.basis === "judgment").length, unsourced: g.inputs.filter(i => i.basis === "unsourced").length, byVerdict,
    },
    toolCards: { total: cards, tools: tools.length, compiledTools: tools.filter(t => t.compiled).length, reachingPrimary: cardPrimary, broken: cardBroken, pctReachingPrimary: pct(cardPrimary, cards), gapCards },
    figures: { total: figures, verbatim, structuredOnly, unverified, pctVerbatim: pct(verbatim, figures), pctTraceable: pct(verbatim + structuredOnly, figures) },
    statements: { total: statementHash.size, hashVerified: [...statementHash.values()].filter(Boolean).length },
    primary: { papers: papers.size, trials: trials.size, trialsWithRegistryId, regulatoryDocs: regs.size, statements: statements.size, registryTrials: registryTrials.size, searches },
    maxDepth,
    broken: [...brokenByKey.values()],
    warnings,
    worst,
    ...(opts.keepPerTarget ? { perTarget: all } : {}),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Serializer
// ---------------------------------------------------------------------------------------------------------------------

export type SerializedLineageNode = { key: string; parent?: string; layer: LineageLayer; depth: number; data: LineageNodeData; issues?: LineageIssue[] };
export type SerializedLineage = {
  version: 1;
  target: LineageTarget;
  summary: LineageAuditSummary;
  /** Breadth first, so the layers nearest the output survive a cut. */
  nodes: SerializedLineageNode[];
  /** Nodes left out to stay inside the bound. */
  omittedNodes: number;
};

export type SerializeOptions = { maxNodes?: number; maxText?: number };
export const SERIALIZE_DEFAULTS = { maxNodes: 400, maxText: 1200 } as const;

/** Cut each long string field to `maxText` characters, marked with an ellipsis, for the size bound. */
function boundStrings<T>(value: T, maxText: number): T {
  if (typeof value === "string") return clip(value, maxText) as T;
  if (Array.isArray(value)) return value.map(v => boundStrings(v, maxText)) as T;
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, boundStrings(v, maxText)])) as T;
  return value;
}

/**
 * A trace as flat JSON with bounded size: at most `maxNodes` nodes, breadth first, and no string longer than
 * `maxText`. A long verbatim span cut to the bound ends in an ellipsis; the full words are at the source URL beside
 * it, and in the corpus record the trace names.
 */
export function serializeLineage(trace: LineageTrace, opts: SerializeOptions = {}): SerializedLineage {
  const maxNodes = opts.maxNodes ?? SERIALIZE_DEFAULTS.maxNodes, maxText = opts.maxText ?? SERIALIZE_DEFAULTS.maxText;
  const nodes: SerializedLineageNode[] = [];
  const queue: { n: LineageNode; parent?: string }[] = [{ n: trace.root }];
  let total = 0;
  while (queue.length) {
    const { n, parent } = queue.shift()!;
    total++;
    if (nodes.length >= maxNodes) continue;
    nodes.push({ key: n.key, ...(parent ? { parent } : {}), layer: n.layer, depth: n.depth, data: boundStrings(n.data, maxText), ...(n.issues.length ? { issues: boundStrings(n.issues, maxText) } : {}) });
    for (const c of n.children) queue.push({ n: c, parent: n.key });
  }
  const summary = { ...trace.summary, broken: boundStrings(trace.summary.broken.slice(0, 50), maxText) };
  return { version: 1, target: trace.target, summary, nodes, omittedNodes: total - nodes.length };
}
