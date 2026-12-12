import type {
  Answers, CardEvidenceMeta, CardStatus, CertaintyTier, DecisionTool, EvidenceClaim, ToolCard, ToolIcon, ToolInput, ToolLink,
  ToolQuote, ToolSource,
} from "@/lib/decision-tool-core";
import type { ArgumentGraph, Claim, EvidenceLine } from "./argument";
import { openEligibilityOf, optionSituations, type DecisionModel, type DecisionOption, type MissingDimension } from "./decision";
import { assayResolvedPatient } from "./patient-safety";
import { projectClaim } from "./projection";
import { compareOptions } from "./reasoner";
import { TIER_LABEL, domainLabel, tierRank } from "./reasoning-labels";
import { DIMENSIONS, DIMENSION_NAMES, cancerRelation, dimensionRelation, type Dimension, type Situation } from "./situation";

/**
 * THE DECISION COMPILER: from the argument graph to the decision aids at /tools/.
 *
 * Two jobs, both pure functions of an `ArgumentGraph`:
 *
 *  1. `buildCardEvidenceMeta` reads, for every card of a tool, the claims the card rests on and reports their standing
 *     in a compact, serialisable form: the GRADE tier of each claim with the steps that lowered it, how the numbers
 *     under the card are carried (`inputStanding`), the stated doubts nobody has answered, the papers cited and the
 *     registered trials still running. A hand-written tool's cards reach their claims through the graph's consumers
 *     (`tool#card`); a compiled tool's cards are the options of a decision model and reach them through its arguments.
 *
 *  2. `compileDecisionModelToTool` turns a `DecisionModel` into a whole interactive `DecisionTool`. The questions are
 *     the patient dimensions on which the model's options differ (`distinguishingDimensions`), worded by a config; each
 *     card is one option, quoting the verbatim source text of the results its arguments cite; and `decide` is three-
 *     valued eligibility (`openEligibilityOf`: the rule `evaluateDecision` applies, naming every open test) plus the option's prerequisites, as
 *     `validatePlan` reads them. Nothing in a compiled card is written for it: its title is the option's label, its
 *     plain line joins the argument summaries the slice's author wrote, and its quotes are the publications' own words.
 *
 * The compiled tool is a server object: it holds functions and reaches the graph. The interactive view receives
 * `clientTool` (src/lib/decision-tools.ts) and the evidence meta as JSON props, so the browser never loads the graph.
 *
 * Compiler v2 adds three things a model with many dimensions needs:
 *
 *  - Reachability without enumeration. A model distinguishing on ten dimensions can have millions of combinations of
 *    answers. Every card is shown reachable by a witness, one complete set of answers found by a guided search over
 *    the browser's program and checked against `decide`; a card with none fails the compile. Whether the gap card is
 *    reachable is settled by enumeration up to `EXHAUSTIVE_LIMIT` combinations and by a pruned search above it.
 *  - The pairs of alternatives no claim compares head to head (`compareOptions`), so the view can say when two
 *    options shown together come from separate trials and are not a ranking.
 *  - An answer may narrow the cancer (muscle-invasive bladder cancer within urothelial cancer), for a model whose
 *    options are written for a subtype of the cancer it is about.
 */

// ---------------------------------------------------------------------------------------------------------------------
// Card evidence: GRADE, provenance, open defeaters, trials
// ---------------------------------------------------------------------------------------------------------------------

// The tier, its ledger, the open defeaters a claim inherits from its premises and the trials still running are read
// from the claim projection kernel (projection.ts), and printed in the words of reasoning-labels.ts, so an aid's card
// says what /reasoning/, the reasoning API and a record page say about the same claim.

const pubmed = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
const registry = (nct: string) => `https://clinicaltrials.gov/study/${nct}`;
const DOI = /(?:doi\.org\/|doi:\s*)(10\.\d{4,9}\/[^\s"<>]+)/i;

type ClaimRef = { claim: string; role: EvidenceClaim["role"] };

/** How every card of a tool links to claims: the graph's consumers for a hand-written tool, the options for a compiled one. */
function cardClaims(graph: ArgumentGraph, toolId: string, model?: DecisionModel): Map<string, ClaimRef[]> {
  const out = new Map<string, ClaimRef[]>();
  const add = (card: string, ref: ClaimRef) => {
    const list = out.get(card) ?? [];
    if (!list.some(r => r.claim === ref.claim && r.role === ref.role)) list.push(ref);
    out.set(card, list);
  };
  if (model) {
    for (const o of model.options) {
      out.set(o.id, []);
      o.argumentsFor.forEach(a => add(o.id, { claim: a.claim, role: "for" }));
      o.argumentsAgainst.forEach(a => add(o.id, { claim: a.claim, role: "against" }));
      o.uncertainties.forEach(c => add(o.id, { claim: c, role: "open-question" }));
    }
    return out;
  }
  for (const u of graph.consumers) if (u.tool === toolId) u.claims.forEach(c => add(u.card, { claim: c, role: "card" }));
  return out;
}

function evidenceClaim(graph: ArgumentGraph, ref: ClaimRef): EvidenceClaim {
  const p = projectClaim(graph, ref.claim);
  return {
    id: p.id,
    statement: p.statement,
    kind: p.kind,
    tier: p.tier,
    role: ref.role,
    downgrades: p.downgrades.map(e => ({ domain: domainLabel(e.domain, true), steps: e.steps, reason: e.reason })),
  };
}

/** One card's standing, from the claims it rests on and the numbers it prints or its model uses. */
function cardMeta(graph: ArgumentGraph, toolId: string, card: string, refs: ClaimRef[], compiled: boolean, modelId?: string): CardEvidenceMeta {
  const known = refs.filter(r => graph.claims.has(r.claim));
  const claims = known.map(r => evidenceClaim(graph, r));
  const graded = (xs: EvidenceClaim[]) => xs.filter(c => c.tier !== "untested");
  const tier: CertaintyTier = compiled
    ? graded(claims.filter(c => c.role === "for")).reduce<CertaintyTier>((best, c) => (tierRank(c.tier) < tierRank(best) ? c.tier : best), "untested")
    : graded(claims).reduce<CertaintyTier | undefined>((worst, c) => (worst === undefined || tierRank(c.tier) > tierRank(worst) ? c.tier : worst), undefined) ?? "untested";

  const ids = new Set(known.map(r => r.claim));
  // A hand-written card names its figures as `tool#card`; a compiled option's figures are the model inputs its claims carry.
  const inputs = graph.inputs.filter(i => (compiled ? i.claim !== undefined && ids.has(i.claim) : i.use === `${toolId}#${card}`));
  const counts = { traceable: 0, contested: 0, unsourced: 0, judgment: 0 };
  const defeaterIds = new Set<string>();
  for (const i of inputs) {
    const s = graph.inputStanding(i);
    if (s.verdict === "traceable") counts.traceable++;
    else if (s.verdict === "contested") counts.contested++;
    else if (s.verdict === "judgment") counts.judgment++;
    else counts.unsourced++;
    for (const o of s.open) { const m = /defeater ([a-z0-9-]+)$/.exec(o); if (m) defeaterIds.add(m[1]); }
  }
  // The open defeaters on the card's claims and everything they rest on, as evaluateDecision collects them.
  for (const c of ids) for (const d of projectClaim(graph, c).openDefeatersWithPremises) defeaterIds.add(d);
  const defeaters = graph.defeaters.filter(d => defeaterIds.has(d.id) && d.status === "open").map(d => ({ id: d.id, kind: d.kind, statement: d.statement }));

  const papers = new Map<string, { pmid: string; doi?: string; url: string }>();
  const trials = new Set<string>();
  for (const c of ids) {
    const claim = graph.claims.get(c)!;
    for (const l of claim.evidence) {
      const cited = l.result ? graph.results.get(l.result) : undefined;
      if (!cited || papers.has(cited.pmid)) continue;
      const doi = DOI.exec(cited.result.source.url ?? "")?.[1];
      papers.set(cited.pmid, { pmid: cited.pmid, ...(doi ? { doi } : {}), url: pubmed(cited.pmid) });
    }
    for (const n of projectClaim(graph, c).ongoingTrials) trials.add(n);
  }
  return {
    card,
    tier,
    tierRule: compiled ? "strongest-argument-for" : "weakest-claim",
    claims,
    inputs: counts,
    defeaters,
    papers: [...papers.values()].sort((a, b) => a.pmid.localeCompare(b.pmid)),
    trials: [...trials].sort().map(nctId => ({ nctId, url: registry(nctId) })),
    ...(modelId && known.length ? { lineage: lineageHref(modelId) } : {}),
  };
}

/** The argument graph explorer, opened on one decision model: every option, claim, downgrade and source span behind it. */
export const lineageHref = (modelId: string) => `/reasoning/?decision=${encodeURIComponent(modelId)}`;

/**
 * The evidence standing of every card of a tool, keyed by card id, as plain JSON. Pass the decision model for a tool
 * compiled from one (its cards are the model's options); leave it out for a hand-written tool, whose cards reach the
 * graph through its consumers. A card no consumer names gets an empty record: it is not yet traced, and says so.
 */
export function buildCardEvidenceMeta(graph: ArgumentGraph, toolId: string, cardIds: readonly string[], model?: DecisionModel): Record<string, CardEvidenceMeta> {
  const refs = cardClaims(graph, toolId, model);
  return Object.fromEntries(cardIds.map(card => [card, cardMeta(graph, toolId, card, refs.get(card) ?? [], Boolean(model), model?.id)]));
}

// ---------------------------------------------------------------------------------------------------------------------
// Compiling a decision model into a tool
// ---------------------------------------------------------------------------------------------------------------------

/** One answer to a compiled question: the situation it places the reader in, and the drugs it says were already given. */
export type CompiledAnswer = {
  value: string;
  label: string;
  hint?: string;
  /** Dimensions this answer fixes. An answer that sets nothing ("Not known") leaves the model's own situation in place. */
  set?: Partial<Record<Dimension, readonly string[]>>;
  /**
   * The cancer this answer places the reader in, when it is narrower than the model's: muscle-invasive bladder cancer
   * within a model about urothelial cancer. Only one question may set it, and only to the model's cancer or one below.
   */
  cancer?: string;
  /** Drugs this answer says were given before, for options that require a prior treatment. */
  drugs?: readonly string[];
  /**
   * The reader does not know what was given before: an option whose missing prerequisite another answer to this
   * question could supply is shown as depending on it, rather than left out.
   */
  priorUnknown?: true;
};

export type CompiledQuestion = { id: string; label: string; hint?: string; icon: ToolIcon; options: CompiledAnswer[] };

export type CompileConfig = {
  cancerId: string;
  entityIds: string[];
  title: string;
  short: string;
  lede: string;
  icon: ToolIcon;
  /** The source shown as what the aid implements: the decision model's own file. */
  guideline: ToolSource;
  questions: CompiledQuestion[];
  /** Distinguishing dimensions the aid does not ask, each with the words to show when an option turns on it. */
  unasked: { dimension: Dimension; label: string; reason: string }[];
  /** Questions worth asking whatever the answers. */
  toolQuestions: string[];
  notes: string[];
  links: ToolLink[];
  asOf: string;
};

/**
 * The dimensions on which a model's options differ from the situation the model is about: those an option's
 * eligibility can turn on. A dimension every option leaves as the model has it cannot change which option applies.
 */
export function distinguishingDimensions(model: DecisionModel): Dimension[] {
  const same = (a?: readonly string[], b?: readonly string[]) => (a === undefined) === (b === undefined) && (!a || (a.length === b!.length && a.every(v => b!.includes(v))));
  return DIMENSION_NAMES.filter(d => model.options.some(o => optionSituations(o).some(b => b[d] !== undefined && !same(b[d], model.situation[d]))));
}

/** The reader's situation for a complete set of answers: the model's situation, with each answer's dimensions fixed. */
export function situationFor(model: DecisionModel, questions: readonly CompiledQuestion[], a: Answers): Situation {
  const s: Situation = { ...model.situation };
  for (const q of questions) {
    const answer = q.options.find(o => o.value === a[q.id]);
    if (answer?.cancer) s.cancer = answer.cancer;
    if (answer?.set) for (const [d, v] of Object.entries(answer.set)) (s as Record<string, unknown>)[d] = [...(v as readonly string[])];
  }
  return s;
}

/**
 * Above this many combinations of answers the compiler does not enumerate them to learn whether the gap card is
 * reachable; it searches, pruning on the program's contradictions, within `SEARCH_BUDGET` steps.
 */
export const EXHAUSTIVE_LIMIT = 20_000;
export const SEARCH_BUDGET = 2_000_000;

/**
 * The pairs of options a model holds as alternatives that no claim compares head to head. Read at the model's own
 * situation, the broadest reader it covers: an answer only narrows the reader, and a narrower reader can only lose a
 * head-to-head claim, never gain one, so a pair listed here is not compared for any set of answers. Alternatives are
 * the options a model says conflict; in a model that declares no conflicts, every pair.
 */
export function incomparablePairs(graph: ArgumentGraph, model: DecisionModel): [string, string][] {
  const byId = new Map(model.options.map(o => [o.id, o]));
  const declares = model.options.some(o => o.conflictsWith.length);
  const alternatives = (a: string, b: string) => !declares || byId.get(a)!.conflictsWith.includes(b) || byId.get(b)!.conflictsWith.includes(a);
  return compareOptions(graph, model, model.situation).pairs.filter(p => p.relation === "incomparable" && alternatives(p.a, p.b)).map(p => [p.a, p.b]);
}

export const priorDrugsFor = (questions: readonly CompiledQuestion[], a: Answers): string[] =>
  [...new Set(questions.flatMap(q => q.options.find(o => o.value === a[q.id])?.drugs ?? []))];

/**
 * Whether the drugs given before meet an option's prerequisites, read as `validatePlan` reads them: each required
 * drug given, or a drug given that carries it (an antibody-drug conjugate named for its antibody).
 */
export const priorsMet = (option: DecisionOption, prior: readonly string[]) =>
  option.requiresPrior.every(req => prior.includes(req) || prior.some(p => p.startsWith(`${req}-`)));

/** A tier inside a sentence ("For: very low certainty"): the shared label, lower-cased. */
const tierWord = (t: CertaintyTier) => TIER_LABEL[t].toLowerCase();

/**
 * The one quotable line of a claim: a quoted guideline, or a result's verbatim source text short enough to quote
 * whole. Supporting lines first; among them a sentence of prose before a row read from a table or a figure, which is
 * exact but unreadable out of its table.
 */
function quotableLine(graph: ArgumentGraph, claim: Claim): { line: EvidenceLine; quote: ToolQuote } | undefined {
  const rank = (l: EvidenceLine) => {
    const r = l.result ? graph.results.get(l.result)?.result : undefined;
    const tabular = r ? /table|figure/i.test(r.source.location ?? "") || r.source.text.includes("|") || r.source.text.includes("\n") : false;
    return (l.direction === "supports" ? 0 : 2) + (tabular ? 1 : 0);
  };
  const lines = claim.evidence.map((l, i) => ({ l, i })).sort((a, b) => rank(a.l) - rank(b.l) || a.i - b.i).map(x => x.l);
  for (const line of lines) {
    if (line.quote) return { line, quote: { text: line.quote.text, source: { label: line.quote.label, url: line.quote.url } } };
    const cited = line.result ? graph.results.get(line.result) : undefined;
    if (!cited || cited.result.source.text.length > 700) continue;
    const where = cited.result.source.location ? `, ${cited.result.source.location}` : cited.result.source.section === "abstract" ? ", abstract" : ", full text";
    const url = cited.result.source.url && /^https:\/\//.test(cited.result.source.url) ? cited.result.source.url : pubmed(cited.pmid);
    return { line, quote: { text: cited.result.source.text, source: { label: `PubMed ${cited.pmid}${where}`, url } } };
  }
  return undefined;
}

const readable = (drug: string) => drug.replace(/-/g, " ");

/** One option as a card: its label, its arguments in the author's words, and the papers' own words as quotes. */
function optionCard(graph: ArgumentGraph, option: DecisionOption): ToolCard {
  const quotes: ToolQuote[] = [];
  const seen = new Set<string>();
  const roles: [string, "for" | "against"][] = [...option.argumentsFor.map(a => [a.claim, "for"] as [string, "for"]), ...option.argumentsAgainst.map(a => [a.claim, "against"] as [string, "against"])];
  for (const [id, role] of roles) {
    const claim = graph.claims.get(id);
    if (!claim) continue;
    const q = quotableLine(graph, claim);
    const key = q ? q.line.result ?? q.quote.text : undefined;
    if (!q || seen.has(key!)) continue;
    seen.add(key!);
    quotes.push({ ...q.quote, grade: `${role === "for" ? "For" : "Against"}: ${tierWord(projectClaim(graph, id).tier)} certainty` });
  }
  const forText = option.argumentsFor.map(a => a.summary).join(" ");
  const againstText = option.argumentsAgainst.map(a => a.summary).join(" ");
  const parts = [
    forText || "No result in the graph supports this option for these answers.",
    againstText ? `Against it: ${againstText}` : "",
    option.requiresPrior.length ? `It follows earlier ${option.requiresPrior.map(readable).join(" and ")}.` : "",
    option.conflictsWith.length ? "It is an alternative to the other options at this step, not given with them." : "",
  ];
  return {
    id: option.id,
    title: option.label,
    tone: option.argumentsFor.length ? "discuss" : "info",
    quotes,
    meaning: parts.filter(Boolean).join(" "),
  };
}

/** The card shown when no option in the model applies or may apply. It states the model's coverage and nothing clinical. */
export const GAP_CARD_ID = "outside-this-model";

function gapCard(model: DecisionModel): ToolCard {
  return {
    id: GAP_CARD_ID,
    title: "No option in this decision model matches these answers",
    tone: "refer",
    quotes: [],
    meaning: `The model "${model.title}" holds no option for this combination: the trials it draws on did not study it, or an answer rules out every option it holds. That is a gap in the model, not a statement that no treatment exists. Your team can say what applies.`,
  };
}

/**
 * Compile a decision model into an interactive decision aid.
 *
 * Questions come from the config, and must between them cover every dimension the model distinguishes on, or name it
 * in `unasked` with the reason it is left to the team: compiling fails otherwise, so a new branch in the model cannot
 * silently go unasked. Every answer value must be a value of its dimension, and no two questions may set the same
 * dimension (that is what lets the browser evaluate eligibility one question at a time, `EligibilityProgram`).
 *
 * `decide` returns, in the model's order, the options that apply and then those whose eligibility turns on something
 * not yet known; an option is left out when the reader's situation contradicts every branch of it, or when it requires
 * a treatment the answers say was not given. When nothing is left it returns the gap card. `compiled.status` says
 * which of the two each returned option is and what would decide it.
 */
export function compileDecisionModelToTool(graph: ArgumentGraph, model: DecisionModel, config: CompileConfig): DecisionTool {
  const distinguishing = distinguishingDimensions(model);
  const owner = new Map<Dimension, number>();
  let cancerOwner: number | undefined;
  config.questions.forEach((q, qi) => {
    if (q.options.length < 2) throw new Error(`${model.id}: question ${q.id} has fewer than two answers`);
    if (new Set(q.options.map(o => o.value)).size !== q.options.length) throw new Error(`${model.id}: question ${q.id} repeats an answer`);
    for (const o of q.options) {
      if (o.cancer === undefined) continue;
      const r = cancerRelation(o.cancer, model.situation.cancer, graph.cancerParents);
      if (r !== "match" && r !== "broader") throw new Error(`${model.id}: question ${q.id} sets cancer ${o.cancer}, which is not ${model.situation.cancer} or a cancer within it`);
      if (cancerOwner !== undefined && cancerOwner !== qi) throw new Error(`${model.id}: the cancer is set by two questions`);
      cancerOwner = qi;
    }
    for (const o of q.options) for (const [d, values] of Object.entries(o.set ?? {}) as [Dimension, readonly string[]][]) {
      if (!DIMENSION_NAMES.includes(d)) throw new Error(`${model.id}: question ${q.id} sets unknown dimension ${d}`);
      const bad = values.filter(v => !(DIMENSIONS[d] as readonly string[]).includes(v));
      if (bad.length) throw new Error(`${model.id}: question ${q.id} sets ${d} to ${bad.join(", ")}`);
      if (owner.has(d) && owner.get(d) !== qi) throw new Error(`${model.id}: ${d} is set by two questions`);
      owner.set(d, qi);
    }
  });
  const unaskedIndex = new Map(config.unasked.map((u, i) => [u.dimension, i]));
  const missing = distinguishing.filter(d => !owner.has(d) && !unaskedIndex.has(d));
  if (missing.length) throw new Error(`${model.id}: the options turn on ${missing.join(", ")}, which no question asks and none is named as unasked`);
  if (model.options.some(o => o.requiresPrior.length) && !config.questions.some(q => q.options.some(o => o.drugs?.length))) throw new Error(`${model.id}: options require prior treatment and no question asks for it`);

  // What an option may depend on: each question by its label, then each unasked criterion; a dimension neither asks
  // nor names (one the model fixes for every option) is reported by name.
  const labels = [...config.questions.map(q => q.label), ...config.unasked.map(u => u.label)];
  const labelOf = (d: MissingDimension): number => {
    if (d === "cancer") {
      if (cancerOwner !== undefined) return cancerOwner;
      if (!labels.includes(d)) labels.push(d);
      return labels.indexOf(d);
    }
    if (owner.has(d)) return owner.get(d)!;
    if (unaskedIndex.has(d)) return config.questions.length + unaskedIndex.get(d)!;
    if (!labels.includes(d)) labels.push(d);
    return labels.indexOf(d);
  };

  const cards = model.options.map(o => optionCard(graph, o));
  const evaluate = (a: Answers) => {
    const patient = situationFor(model, config.questions, a);
    const prior = priorDrugsFor(config.questions, a);
    const unknownPriors = config.questions.map((q, qi) => (q.options.find(o => o.value === a[q.id])?.priorUnknown ? qi : -1)).filter(qi => qi >= 0);
    const applies: string[] = [];
    const undetermined: string[] = [];
    const status: Record<string, CardStatus> = {};
    for (const o of model.options) {
      // As evaluateDecision reads it: an assay that gave no result (MGMT indeterminate) decides no option written on a
      // definite value of it, which the answer then leaves open.
      const branches = optionSituations(o);
      const e = openEligibilityOf(assayResolvedPatient(patient, undefined, branches).patient, branches, graph.cancerParents);
      if (e.eligibility === "ineligible") continue;
      const depends = new Set(e.missingDimensions.map(labelOf));
      let eligibility = e.eligibility;
      if (!priorsMet(o, prior)) {
        // Each missing prerequisite must be one a history question answered "not known" could still supply.
        const lacking = o.requiresPrior.filter(req => !priorsMet({ ...o, requiresPrior: [req] }, prior));
        const could = lacking.map(req => unknownPriors.find(qi => config.questions[qi].options.some(x => x.drugs?.some(d => d === req || d.startsWith(`${req}-`)))));
        if (could.some(qi => qi === undefined)) continue;
        eligibility = "undetermined";
        could.forEach(qi => depends.add(qi!));
      }
      (eligibility === "applies" ? applies : undetermined).push(o.id);
      status[o.id] = { eligibility, dependsOn: eligibility === "applies" ? [] : [...depends].sort((x, y) => x - y).map(i => labels[i]) };
    }
    return { ids: [...applies, ...undetermined], status };
  };

  // The browser's copy of the same rule: each branch's relation to each answer of each question.
  const asked = config.questions.map(q => [...new Set(q.options.flatMap(o => Object.keys(o.set ?? {}) as Dimension[]))]);
  const relation = (branch: Situation, patient: Situation, dims: readonly Dimension[], cancer: boolean): "m" | "d" | "o" => {
    let open = false;
    if (cancer) {
      const c = cancerRelation(branch.cancer, patient.cancer, graph.cancerParents);
      if (c === "differs") return "d";
      if (c === "broader") open = true;
    }
    for (const d of dims) {
      if (!branch[d]) continue;
      const r = dimensionRelation(branch, patient, d);
      if (r === "differs") return "d";
      if (r !== "match" && r !== "narrower") open = true;
    }
    return open ? "o" : "m";
  };
  const fixedDims = DIMENSION_NAMES.filter(d => !owner.has(d));
  const programOptions = model.options.map((o, card) => ({
    card,
    requiresPrior: [...o.requiresPrior],
    branches: optionSituations(o).flatMap((b, _i, all) => {
      // When a question narrows the cancer, each of its answers carries the branch's cancer relation instead.
      const cancer = cancerRelation(b.cancer, model.situation.cancer, graph.cancerParents);
      if (cancerOwner === undefined && cancer === "differs") return [];
      const fixed: number[] = cancerOwner === undefined && cancer === "broader" ? [labelOf("cancer")] : [];
      for (const d of fixedDims) {
        if (!b[d]) continue;
        const r = dimensionRelation(b, model.situation, d);
        if (r === "differs") return [];
        if (r !== "match" && r !== "narrower") fixed.push(labelOf(d));
      }
      const answered = (q: (typeof config.questions)[number], value: string) => assayResolvedPatient(situationFor(model, [q], { [q.id]: value }), undefined, all).patient;
      const rel = config.questions.map((q, qi) => q.options.map(ans => relation(b, answered(q, ans.value), asked[qi], qi === cancerOwner)).join("")).join("");
      return [{ rel, fixed: [...new Set(fixed)] }];
    }),
  }));

  // Every option card must be reachable, and the gap card exists only when some combination of answers reaches it.
  const search = programSearch(config.questions, programOptions, model.options.map(o => o.id), evaluate);
  const witnesses: Record<string, Answers> = {};
  for (const [card, o] of model.options.entries()) {
    const w = search.show(card);
    if (!w) throw new Error(`${model.id}: no combination of answers shows option ${o.id}; a question rules it out everywhere`);
    witnesses[o.id] = w;
  }
  const space = config.questions.reduce((n, q) => n * q.options.length, 1);
  let gapWitness: Answers | undefined;
  if (space <= EXHAUSTIVE_LIMIT) {
    for (let i = 0; i < space && !gapWitness; i++) {
      const a: Answers = {};
      let k = i;
      for (let q = config.questions.length - 1; q >= 0; q--) { const n = config.questions[q].options.length; a[config.questions[q].id] = config.questions[q].options[k % n].value; k = Math.floor(k / n); }
      if (evaluate(a).ids.length === 0) gapWitness = a;
    }
  } else gapWitness = search.gap();
  const reachesGap = gapWitness !== undefined;
  if (reachesGap) { cards.push(gapCard(model)); witnesses[GAP_CARD_ID] = gapWitness!; }
  const cache = new Map<string, ReturnType<typeof evaluate>>();
  const decideOnce = (a: Answers) => {
    const key = config.questions.map(q => a[q.id] ?? "").join("|");
    let hit = cache.get(key);
    if (!hit) {
      hit = evaluate(a);
      if (!hit.ids.length && reachesGap) hit = { ids: [GAP_CARD_ID], status: { [GAP_CARD_ID]: { eligibility: "applies", dependsOn: [] } } };
      cache.set(key, hit);
    }
    return hit;
  };

  const inputs: ToolInput[] = config.questions.map(q => ({ id: q.id, label: q.label, hint: q.hint, icon: q.icon, options: q.options.map(o => ({ value: o.value, label: o.label, hint: o.hint })) }));
  const sources = new Map<string, ToolSource>([[config.guideline.url, config.guideline]]);
  for (const c of cards) for (const q of c.quotes) if (!sources.has(q.source.url)) sources.set(q.source.url, q.source);

  return {
    id: model.id,
    cancerId: config.cancerId,
    entityIds: config.entityIds,
    title: config.title,
    short: config.short,
    lede: config.lede,
    icon: config.icon,
    guideline: config.guideline,
    sources: [...sources.values()],
    inputs,
    cards,
    decide: a => decideOnce(a).ids,
    questions: config.toolQuestions,
    notes: config.notes,
    links: config.links,
    asOf: config.asOf,
    compiled: {
      model: model.id,
      status: a => decideOnce(a).status,
      unasked: config.unasked.map(u => ({ dimension: u.dimension, label: u.label, reason: u.reason })),
      incomparable: incomparablePairs(graph, model),
      space,
      witnesses,
      program: {
        labels,
        answers: config.questions.map(q => q.options.map(o => ({ drugs: [...(o.drugs ?? [])], priorUnknown: Boolean(o.priorUnknown) }))),
        options: programOptions,
        ...(reachesGap ? { gapCard: cards.length - 1 } : {}),
      },
      ...(reachesGap ? { gapCard: GAP_CARD_ID } : {}),
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Reachability by search, for answer spaces too large to enumerate
// ---------------------------------------------------------------------------------------------------------------------

type ProgramOption = { card: number; requiresPrior: string[]; branches: { rel: string; fixed: number[] }[] };

/**
 * A depth-first search over the questions, in order, that prunes on the program's contradictions and accepts a
 * complete set of answers only when the server's own rule (`evaluate`) agrees. The program is exact per question
 * (no two questions set the same dimension), so a branch an answer contradicts is dead whatever else is answered.
 *
 *  - `show(card)` finds answers that show an option: it keeps a branch of the option alive (no answer so far
 *    contradicts it, and every question still to come has an answer that does not), tries first the answers that
 *    place the reader inside it or supply a drug it requires, and accepts when `evaluate` returns the option.
 *  - `gap()` finds answers that show no option: every branch of every option must still be contradicted by an answer
 *    given or one still to come; it tries first the answers that contradict most, and accepts when `evaluate`
 *    returns nothing. An option that requires an earlier treatment may be left out by the history, so it never prunes.
 *
 * Both stop after `SEARCH_BUDGET` steps and throw rather than guess: an aid whose reachability cannot be settled asks
 * too many questions at once.
 */
function programSearch(questions: readonly CompiledQuestion[], options: readonly ProgramOption[], optionIds: readonly string[], evaluate: (a: Answers) => { ids: string[] }) {
  const counts = questions.map(q => q.options.length);
  const offsets = counts.map((_, i) => counts.slice(0, i).reduce((n, c) => n + c, 0));
  const relAt = (b: { rel: string }, q: number, k: number) => b.rel[offsets[q] + k];
  const anyNot = (b: { rel: string }, q: number, ch: string) => { for (let k = 0; k < counts[q]; k++) if (relAt(b, q, k) !== ch) return true; return false; };
  const anyIs = (b: { rel: string }, q: number, ch: string) => { for (let k = 0; k < counts[q]; k++) if (relAt(b, q, k) === ch) return true; return false; };
  const supplies = (q: number, k: number, req: string) => (questions[q].options[k].drugs ?? []).some(d => d === req || d.startsWith(`${req}-`));
  const toAnswers = (picked: readonly number[]): Answers => Object.fromEntries(questions.map((q, i) => [q.id, q.options[picked[i]].value]));
  let steps = 0;
  const step = () => { if (++steps > SEARCH_BUDGET) throw new Error(`the reachability search passed ${SEARCH_BUDGET} steps; ask fewer questions or fold some together`); };

  function dfs(alive: (picked: number[], depth: number) => boolean, order: (picked: number[], q: number) => number[], accept: (a: Answers) => boolean): Answers | undefined {
    const picked: number[] = [];
    const go = (q: number): Answers | undefined => {
      step();
      if (!alive(picked, q)) return undefined;
      if (q === questions.length) { const a = toAnswers(picked); return accept(a) ? a : undefined; }
      for (const k of order(picked, q)) {
        picked[q] = k;
        const hit = go(q + 1);
        if (hit) return hit;
      }
      picked.length = q;
      return undefined;
    };
    return go(0);
  }

  const branchAlive = (b: { rel: string }, picked: readonly number[], depth: number) => {
    for (let q = 0; q < questions.length; q++) {
      if (q < depth ? relAt(b, q, picked[q]) === "d" : !anyNot(b, q, "d")) return false;
    }
    return true;
  };
  const priorPossible = (o: ProgramOption, picked: readonly number[], depth: number) => o.requiresPrior.every(req => {
    for (let q = 0; q < questions.length; q++) {
      const can = questions[q].options.some((_, k) => supplies(q, k, req));
      if (!can) continue;
      if (q >= depth) return true;
      if (supplies(q, picked[q], req) || questions[q].options[picked[q]].priorUnknown) return true;
    }
    return false;
  });

  function show(card: number): Answers | undefined {
    const o = options.find(x => x.card === card)!;
    return dfs(
      (picked, depth) => o.branches.some(b => branchAlive(b, picked, depth)) && priorPossible(o, picked, depth),
      (picked, q) => {
        const live = o.branches.filter(b => branchAlive(b, picked, q));
        const score = (k: number) => (live.every(b => relAt(b, q, k) === "d") ? 10 : 0) - (live.some(b => relAt(b, q, k) === "m") ? 2 : 0) - (o.requiresPrior.some(req => supplies(q, k, req)) ? 3 : 0);
        return [...Array(counts[q]).keys()].filter(k => score(k) < 10).sort((x, y) => score(x) - score(y) || x - y);
      },
      a => evaluate(a).ids.includes(optionIds[card]),
    );
  }

  function gap(): Answers | undefined {
    const killable = (picked: readonly number[], depth: number) => options.every(o => o.requiresPrior.length > 0 || o.branches.every(b => {
      for (let q = 0; q < questions.length; q++) if (q < depth ? relAt(b, q, picked[q]) === "d" : anyIs(b, q, "d")) return true;
      return false;
    }));
    return dfs(
      killable,
      (picked, q) => {
        const live = options.flatMap(o => o.branches.filter(b => { for (let x = 0; x < q; x++) if (relAt(b, x, picked[x]) === "d") return false; return true; }));
        const kills = (k: number) => live.filter(b => relAt(b, q, k) === "d").length;
        return [...Array(counts[q]).keys()].sort((x, y) => kills(y) - kills(x) || x - y);
      },
      a => evaluate(a).ids.length === 0,
    );
  }

  return { show, gap };
}
