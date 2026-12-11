import { argumentGraph, decisionModels } from "@/data/reasoning";
import { bccTreatment } from "@/data/reasoning/bcc-treatment";
import { breastSurgery } from "@/data/reasoning/breast-surgery";
import { colonAdjuvant } from "@/data/reasoning/colon-adjuvant";
import { gallbladderPolyp } from "@/data/reasoning/gallbladder-polyp";
import { her2Residual } from "@/data/reasoning/her2-residual";
import { hrPositiveCdk46 } from "@/data/reasoning/hr-positive-cdk46";
import { incidentalGallbladder } from "@/data/reasoning/incidental-gallbladder";
import { metastaticHrpos } from "@/data/reasoning/metastatic-hrpos";
import { metastaticNsclc } from "@/data/reasoning/metastatic-nsclc";
import { metastaticTnbc } from "@/data/reasoning/metastatic-tnbc";
import { nsclcResected } from "@/data/reasoning/nsclc-resected";
import { ovarianMaintenance } from "@/data/reasoning/ovarian-maintenance";
import { pancreaticFirst } from "@/data/reasoning/pancreatic-first";
import { prostateLocalised } from "@/data/reasoning/prostate-localised";
import { rectalNeoadjuvant } from "@/data/reasoning/rectal-neoadjuvant";
import { tnbcResidual } from "@/data/reasoning/tnbc-residual";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { graph as corpusGraph } from "@/lib/graph";
import { EXPORT_LICENCE } from "@/lib/csv";
import type { ArgumentGraph, Claim } from "./argument";
import type { DecisionModel } from "./decision";
import { runReasoningEval } from "./eval";
import { interventionKey } from "./intervention";
import { auditPatterns, type PatternGap } from "./patterns";
import {
  GRADE_TIERS, gradeClaim, type ClaimGrade, type ClosureGap, type CrossTrialStaleness, type GradeTier, type OptionComparison,
  type OptionPair, type ResolutionTarget, type SupersessionAudit,
} from "./reasoner";
import { describeSituation, situationBranches, type Situation } from "./situation";

/**
 * THE REASONING API: one pure builder for the static files under /api/v1/reasoning/.
 *
 * scripts/build-reasoning-api.ts writes what this returns; the /reasoning/ page renders its index and audits on the
 * server; the workbench and the WebMCP tools fetch the files. All three read the same objects, so a figure on the
 * page is the figure in the file.
 *
 *   index.json              counts, GRADE tiers by slice, the eval summary, every decision model, the 25 open questions
 *                           whose answer would move the most options, claims and model inputs
 *   decisions/<id>.json     one decision model, compared at its own situation: options with graded arguments, the
 *                           downgrade ledger of each, head-to-head and incomparable pairs, conflicts, prerequisites,
 *                           open uncertainties with their registered trials, and the model's open questions
 *   claims.json             every claim, compact: tier, downgrades, open defeaters, cited PMIDs, trials, premises
 *   audits.json             the corpus audits: cite closure, coverage gaps, trial freshness, supersession, patterns
 *
 * Nothing here estimates a benefit or recommends an option. A decision is evaluated at its own stated situation, so an
 * option whose eligibility turns on something that situation leaves open (a biomarker, a stage) is `undetermined`, not
 * ineligible; a reader's own situation decides it. Tiers are certainty of evidence (GRADE), not size of effect.
 */

export const REASONING_API_VERSION = 1;
export const REASONING_API_BASE = "/api/v1/reasoning";
export const REASONING_DISCLAIMER = "Certainty tiers grade how sure the evidence is, not how large a benefit is. Not medical advice: a decision depends on details of a person's situation that these models leave open.";
const TOP_OPEN_QUESTIONS = 25;

/** The pilot slices by folder name. src/lib/reasoning/api-export.test.ts checks this list covers every claim and decision. */
const SLICES: [string, { claims: { id: string }[]; decisions?: { id: string }[] }][] = [
  ["tnbc-residual", tnbcResidual], ["metastatic-tnbc", metastaticTnbc], ["her2-residual", her2Residual], ["nsclc-resected", nsclcResected],
  ["metastatic-nsclc", metastaticNsclc], ["hr-positive-cdk46", hrPositiveCdk46], ["metastatic-hrpos", metastaticHrpos], ["colon-adjuvant", colonAdjuvant],
  ["rectal-neoadjuvant", rectalNeoadjuvant], ["breast-surgery", breastSurgery], ["bcc-treatment", bccTreatment], ["prostate-localised", prostateLocalised],
  ["pancreatic-first", pancreaticFirst], ["gallbladder-polyp", gallbladderPolyp], ["ovarian-maintenance", ovarianMaintenance], ["incidental-gallbladder", incidentalGallbladder],
];

export type ApiTier = GradeTier;
export const API_TIERS: readonly ApiTier[] = [...GRADE_TIERS, "untested"];
export type TierCounts = Record<ApiTier, number>;

/** One step of a GRADE ledger that lowered the claim. Notes that changed nothing are left out. */
export type ApiDowngrade = { domain: string; steps: number; reason: string; status?: "open" | "residual" };

export type ApiClaim = {
  id: string;
  slice: string;
  cancer: string;
  kind: Claim["kind"];
  statement: string;
  tier: ApiTier;
  downgrades: ApiDowngrade[];
  openDefeaters: string[];
  citedPmids: string[];
  ongoingTrials: string[];
  premises: string[];
};

export type ApiArgument = {
  claim: string;
  summary: string;
  statement: string;
  tier: ApiTier;
  downgrades: ApiDowngrade[];
  openDoubts: number;
  independentCohorts: number;
};

export type ApiOption = {
  id: string;
  label: string;
  /** One line per eligibility branch (`describeSituation`); several lines are alternatives. */
  appliesTo: string[];
  intervention: string[];
  requiresPrior: string[];
  conflictsWith: string[];
  eligibility: OptionComparison["eligibility"];
  missingDimensions: string[];
  verdict: OptionComparison["verdict"];
  strongestFor: ApiTier;
  strongestAgainst: ApiTier;
  independentCohorts: number;
  argumentsFor: ApiArgument[];
  argumentsAgainst: ApiArgument[];
  uncertainties: { claim: string; statement: string; ongoingTrials: string[] }[];
  openDefeaters: { id: string; kind: string; statement: string }[];
  dominatedBy: string[];
};

/** An open defeater or a registered trial, with what an answer would move. Option ids are `<model>/<option>`. */
export type ApiOpenQuestion = {
  kind: ResolutionTarget["kind"];
  id: string;
  statement: string;
  url?: string;
  models: string[];
  cancers: string[];
  options: string[];
  claims: string[];
  inputs: string[];
  unblocksOptions: string[];
  unblocksInputs: string[];
};

export type ApiDecision = {
  version: number;
  id: string;
  title: string;
  slice: string;
  cancer: string;
  situation: Situation;
  situationText: string;
  /** What the options were compared for: the decision's own situation, never a person's. */
  evaluatedAt: "decision-situation";
  options: ApiOption[];
  ranking: string[];
  pairs: OptionPair[];
  openQuestions: ApiOpenQuestion[];
  tiers: TierCounts;
  attribution: string;
  disclaimer: string;
};

export type ApiDecisionSummary = {
  id: string; title: string; slice: string; cancer: string; options: number; headToHead: number; incomparable: number; openQuestions: number; url: string;
};

export type ApiSliceSummary = { id: string; decision?: string; cancers: string[]; claims: number; tiers: TierCounts };

export type ApiEvalSummary = { version: string; compositePct: number; assertionPct: number; checks: number; passed: number; axes: { axis: string; passed: number; total: number; pct: number }[] };

export type ApiIndex = {
  version: number;
  counts: { slices: number; claims: number; defeaters: number; openDefeaters: number; inputs: number; decisions: number; options: number; openQuestions: number };
  tiers: TierCounts;
  slices: ApiSliceSummary[];
  eval: ApiEvalSummary;
  decisions: ApiDecisionSummary[];
  openQuestions: ApiOpenQuestion[];
  /** The same ranking within each cancer a decision model is about, up to 25 each, so a cancer's questions are not cut by the corpus-wide top 25. */
  openQuestionsByCancer: Record<string, ApiOpenQuestion[]>;
  files: { index: string; claims: string; audits: string; decision: string };
  attribution: string;
  disclaimer: string;
};

export type ApiClaims = { version: number; count: number; claims: ApiClaim[]; attribution: string; disclaimer: string };

export type ApiAudits = {
  version: number;
  citeClosure: { count: number; rows: ClosureGap[] };
  coverageGaps: { claims: number; cells: number; rows: { claim: string; cancer: string; cells: Record<string, string>[] }[] };
  trialFreshness: { count: number; staleFigures: number; missingHeadPaper: number; rows: { trial: string; latest: string; status: string; detail: string }[] };
  supersession: SupersessionAudit;
  crossTrial: { count: number; rows: CrossTrialStaleness[] };
  patterns: { drugsAudited: number; absencesAudited: number; cardsAudited: number; gaps: number; byPattern: Record<PatternGap["pattern"], number>; rows: PatternGap[] };
  attribution: string;
};

export type ReasoningApi = { index: ApiIndex; claims: ApiClaims; audits: ApiAudits; decisions: ApiDecision[] };

export const trialUrl = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;
export const pubmedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
export const decisionFile = (id: string) => `${REASONING_API_BASE}/decisions/${id}.json`;

const emptyTiers = (): TierCounts => ({ high: 0, moderate: 0, low: 0, "very-low": 0, untested: 0 });
const tierRank = (t: ApiTier) => API_TIERS.indexOf(t);

function downgrades(grade: ClaimGrade): ApiDowngrade[] {
  return grade.ledger.filter(e => e.steps > 0).map(e => ({ domain: e.domain, steps: e.steps, reason: e.reason, ...(e.status ? { status: e.status } : {}) }));
}

function claimSlices(): Map<string, string> {
  const out = new Map<string, string>();
  for (const [slice, data] of SLICES) for (const c of data.claims) out.set(c.id, slice);
  return out;
}

function modelSlices(): Map<string, string> {
  const out = new Map<string, string>();
  for (const [slice, data] of SLICES) for (const d of data.decisions ?? []) out.set(d.id, slice);
  return out;
}

/** Open defeaters on a claim or on anything it rests on. */
function openDefeatersOf(g: ArgumentGraph, id: string): string[] {
  return [...new Set([id, ...g.premisesOf(id)].flatMap(c => g.defeatersOn(c).filter(d => d.status === "open").map(d => d.id)))];
}

function exportClaim(g: ArgumentGraph, c: Claim, slice: string): ApiClaim {
  const grade = gradeClaim(g, c.id);
  const pmids = c.evidence.flatMap(l => (l.result && g.results.get(l.result) ? [g.results.get(l.result)!.pmid] : []));
  return {
    id: c.id, slice, cancer: c.situation.cancer, kind: c.kind, statement: c.statement, tier: grade.tier,
    downgrades: downgrades(grade), openDefeaters: openDefeatersOf(g, c.id), citedPmids: [...new Set(pmids)],
    ongoingTrials: [...new Set(c.searches.flatMap(s => s.ongoingTrials ?? []))], premises: c.premises,
  };
}

function exportArgument(g: ArgumentGraph, a: OptionComparison["for"][number]): ApiArgument {
  const c = g.claims.get(a.claim);
  return {
    claim: a.claim, summary: a.summary, statement: c?.statement ?? "", tier: a.tier,
    downgrades: c ? downgrades(gradeClaim(g, a.claim)) : [], openDoubts: a.openDoubts, independentCohorts: a.independentCohorts,
  };
}

const sortQuestions = (a: ApiOpenQuestion, b: ApiOpenQuestion) =>
  b.unblocksOptions.length - a.unblocksOptions.length
  || b.unblocksInputs.length - a.unblocksInputs.length
  || b.options.length - a.options.length
  || b.claims.length - a.claims.length
  || b.inputs.length - a.inputs.length
  || a.id.localeCompare(b.id);

/** A model's open questions, with option ids prefixed by the model so questions from several models can be merged. */
function modelQuestions(g: ArgumentGraph, m: DecisionModel): ApiOpenQuestion[] {
  return g.whatIfResolved(m, m.situation).map(t => ({
    kind: t.kind, id: t.id, statement: t.statement, ...(t.kind === "ongoing-trial" ? { url: trialUrl(t.id) } : {}),
    models: [m.id], cancers: [m.situation.cancer],
    options: t.options.map(o => `${m.id}/${o}`), claims: t.claims, inputs: t.inputs,
    unblocksOptions: t.unblocksOptions.map(o => `${m.id}/${o}`), unblocksInputs: t.unblocksInputs,
  }));
}

/**
 * Open questions across every model, one row per defeater or trial: a question several decisions share counts every
 * option it moves, which is what makes it worth answering first. The order is the engine's (`whatIfResolved`).
 */
export function mergeOpenQuestions(rows: ApiOpenQuestion[]): ApiOpenQuestion[] {
  const merged = new Map<string, ApiOpenQuestion>();
  const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];
  for (const r of rows) {
    const key = `${r.kind}:${r.id}`;
    const m = merged.get(key);
    if (!m) { merged.set(key, { ...r }); continue; }
    merged.set(key, {
      ...m,
      // A trial's statement names the claims it would answer in each model; keep every one.
      statement: m.statement === r.statement ? m.statement : `${m.statement}; ${r.statement.replace(/^would answer /, "")}`,
      models: union(m.models, r.models), cancers: union(m.cancers, r.cancers), options: union(m.options, r.options),
      claims: union(m.claims, r.claims), inputs: union(m.inputs, r.inputs),
      unblocksOptions: union(m.unblocksOptions, r.unblocksOptions), unblocksInputs: union(m.unblocksInputs, r.unblocksInputs),
    });
  }
  return [...merged.values()].sort(sortQuestions);
}

function exportDecision(g: ArgumentGraph, m: DecisionModel, slice: string): ApiDecision {
  const cmp = g.compareOptions(m, m.situation);
  const byId = new Map(m.options.map(o => [o.id, o]));
  const tiers = emptyTiers();
  const options: ApiOption[] = cmp.options.map(o => {
    const src = byId.get(o.id)!;
    const argumentsFor = o.for.map(a => exportArgument(g, a));
    const argumentsAgainst = o.against.map(a => exportArgument(g, a));
    for (const a of [...argumentsFor, ...argumentsAgainst]) tiers[a.tier]++;
    return {
      id: o.id, label: o.label,
      appliesTo: situationBranches(src.appliesTo).map(b => describeSituation(b)),
      intervention: src.intervention.map(interventionKey), requiresPrior: src.requiresPrior, conflictsWith: src.conflictsWith,
      eligibility: o.eligibility, missingDimensions: o.missingDimensions, verdict: o.verdict,
      strongestFor: o.strongestFor, strongestAgainst: o.strongestAgainst, independentCohorts: o.independentCohorts,
      argumentsFor, argumentsAgainst, uncertainties: o.uncertainties,
      openDefeaters: o.openDefeaters.map(id => {
        const d = g.defeaters.find(x => x.id === id);
        return { id, kind: d?.kind ?? "", statement: d?.statement ?? "" };
      }),
      dominatedBy: o.dominatedBy,
    };
  });
  return {
    version: REASONING_API_VERSION, id: m.id, title: m.title, slice, cancer: m.situation.cancer, situation: m.situation,
    situationText: describeSituation(m.situation), evaluatedAt: "decision-situation",
    options, ranking: cmp.ranking, pairs: cmp.pairs, openQuestions: modelQuestions(g, m).sort(sortQuestions), tiers,
    attribution: EXPORT_LICENCE, disclaimer: REASONING_DISCLAIMER,
  };
}

/** The text a decision-tool card prints, so the pattern audit does not ask a card with no figure for a model input. */
function cardText(use: string): string | undefined {
  const [tool, card] = use.split("#");
  const c = DECISION_TOOLS.find(t => t.id === tool)?.cards.find(x => x.id === card);
  return c ? [c.title, c.meaning, ...c.quotes.map(q => q.text), ...(c.questions ?? [])].join(" ") : undefined;
}

function exportAudits(g: ArgumentGraph): ApiAudits {
  const closure = g.citeClosure();
  const coverage = [...g.claims.values()].map(c => ({ claim: c.id, cancer: c.situation.cancer, cells: g.coverageGaps(c) as Record<string, string>[] })).filter(r => r.cells.length);
  const fresh = g.auditTrialFreshness(corpusGraph()).map(r => ({ trial: r.trial, latest: r.latest, status: r.status, detail: r.detail }));
  const cross = g.auditCrossTrialFreshness();
  const pat = auditPatterns(g, { cardText });
  const byPattern = { "adjuvant-drug-evidence": 0, "absence-bridge": 0, "decision-card-integrity": 0 } as Record<PatternGap["pattern"], number>;
  for (const gap of pat.gaps) byPattern[gap.pattern]++;
  return {
    version: REASONING_API_VERSION,
    citeClosure: { count: closure.length, rows: closure },
    coverageGaps: { claims: coverage.length, cells: coverage.reduce((n, r) => n + r.cells.length, 0), rows: coverage },
    trialFreshness: { count: fresh.length, staleFigures: fresh.filter(r => r.status === "stale-figures").length, missingHeadPaper: fresh.filter(r => r.status === "missing-head-paper").length, rows: fresh },
    supersession: g.auditSupersession(),
    crossTrial: { count: cross.length, rows: cross },
    patterns: { drugsAudited: pat.drugsAudited, absencesAudited: pat.absencesAudited, cardsAudited: pat.cardsAudited, gaps: pat.gaps.length, byPattern, rows: pat.gaps },
    attribution: EXPORT_LICENCE,
  };
}

function exportEval(): ApiEvalSummary {
  const r = runReasoningEval();
  return { version: r.version, compositePct: r.compositePct, assertionPct: r.assertionPct, checks: r.checks.length, passed: r.checks.filter(c => c.passed).length, axes: r.axes };
}

let cached: ReasoningApi | undefined;

/** Every file of the reasoning API, as objects. Built once per process: the graph, the grades and the eval are fixed for a build. */
export function buildReasoningApi(): ReasoningApi {
  if (cached) return cached;
  const g = argumentGraph();
  const sliceOf = claimSlices();
  const modelSlice = modelSlices();

  const claimRows = [...g.claims.values()].map(c => exportClaim(g, c, sliceOf.get(c.id) ?? "unassigned"));
  const tiers = emptyTiers();
  for (const c of claimRows) tiers[c.tier]++;

  const decisions = decisionModels.map(m => exportDecision(g, m, modelSlice.get(m.id) ?? "unassigned"));
  const allQuestions = mergeOpenQuestions(decisions.flatMap(d => d.openQuestions));

  const slices: ApiSliceSummary[] = SLICES.map(([id, data]) => {
    const rows = claimRows.filter(c => c.slice === id);
    const t = emptyTiers();
    for (const c of rows) t[c.tier]++;
    return { id, decision: data.decisions?.[0]?.id, cancers: [...new Set(rows.map(c => c.cancer))].sort(), claims: rows.length, tiers: t };
  });

  const index: ApiIndex = {
    version: REASONING_API_VERSION,
    counts: {
      slices: SLICES.length, claims: g.claims.size, defeaters: g.defeaters.length, openDefeaters: g.defeaters.filter(d => d.status === "open").length,
      inputs: g.inputs.length, decisions: decisions.length, options: decisions.reduce((n, d) => n + d.options.length, 0), openQuestions: allQuestions.length,
    },
    tiers,
    slices,
    eval: exportEval(),
    decisions: decisions.map(d => ({
      id: d.id, title: d.title, slice: d.slice, cancer: d.cancer, options: d.options.length,
      headToHead: d.pairs.filter(p => p.relation === "head-to-head").length, incomparable: d.pairs.filter(p => p.relation === "incomparable").length,
      openQuestions: d.openQuestions.length, url: decisionFile(d.id),
    })),
    openQuestions: allQuestions.slice(0, TOP_OPEN_QUESTIONS),
    openQuestionsByCancer: Object.fromEntries([...new Set(decisions.map(d => d.cancer))].sort().map(cancer =>
      [cancer, mergeOpenQuestions(decisions.filter(d => d.cancer === cancer).flatMap(d => d.openQuestions)).slice(0, TOP_OPEN_QUESTIONS)])),
    files: { index: `${REASONING_API_BASE}/index.json`, claims: `${REASONING_API_BASE}/claims.json`, audits: `${REASONING_API_BASE}/audits.json`, decision: `${REASONING_API_BASE}/decisions/{id}.json` },
    attribution: EXPORT_LICENCE,
    disclaimer: REASONING_DISCLAIMER,
  };

  cached = {
    index,
    claims: { version: REASONING_API_VERSION, count: claimRows.length, claims: claimRows, attribution: EXPORT_LICENCE, disclaimer: REASONING_DISCLAIMER },
    audits: exportAudits(g),
    decisions,
  };
  return cached;
}

/** The files to write, by path under public/api/v1/reasoning/. */
export function reasoningApiFiles(api: ReasoningApi = buildReasoningApi()): { path: string; data: unknown }[] {
  return [
    { path: "index.json", data: api.index },
    { path: "claims.json", data: api.claims },
    { path: "audits.json", data: api.audits },
    ...api.decisions.map(d => ({ path: `decisions/${d.id}.json`, data: d })),
  ];
}

/** Tier order for sorting, most certain first. */
export const compareTiers = (a: ApiTier, b: ApiTier) => tierRank(a) - tierRank(b);
