import type {
  AnswerMatch, Answers, CardBinding, CardEvidenceMeta, CardStatus, CertaintyTier, CompiledToolInfo, DecisionTool, EligibilityProgram, EvidenceClaim, ToolAction,
  ToolCard, ToolIcon, ToolInput, ToolLink, ToolQuote, ToolSource, ToolTone,
} from "@/lib/decision-tool-core";
import type { ArgumentGraph, Claim, EvidenceLine } from "./argument";
import { openEligibilityOf, optionSituations, type DecisionModel, type DecisionOption, type MissingDimension } from "./decision";
import { awaitsBreastProcedure, careSettingConflict } from "./eligibility";
import { excludesSubtype } from "./subtype-exclusions";
import { assayResolvedPatient } from "./patient-safety";
import { projectClaim } from "./projection";
import { optionPairs } from "./reasoner";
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
 *
 * Compiler G4 lets one aid read several decision models, as a classic aid does when it answers by site (colon or
 * rectum) from two slices:
 *
 *  - G4, the union. `CompileConfig.models` names further models; the registry key stays the primary one. Their options
 *    are pooled (an option id may not repeat, and every model must be about the aid's cancer or its family), each
 *    option keeps its home model, and an option card is judged against its home model's situation, on the server
 *    and in the browser's program alike. A card shows options of one model only.
 *  - G4a, `when` on an option card: the card is read only for these answers. Outside them it is left out on the
 *    server and every branch reads `d` in the browser, so a card written for stage 3 never shows for stage 2 because
 *    a branch happens not to name the stage.
 *  - G4b, `gap: true` on a companion: a card that states a guideline's silence for these answers stands in for the
 *    coverage card. A config with one must cover every combination of answers with an option card or such a
 *    companion, or the compile fails; it never prints the coverage card.
 *  - G4c, `appliesWhileOpen.dimensions`: an option card whose own words leave a dimension open (the stage 3 card asks
 *    for the T and N categories and mismatch repair before anything is chosen) shows as applying while that unasked
 *    dimension is open.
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

/**
 * Where a compiled card comes from, as the compiler records it: the `CardBinding` the view and the lineage read, plus
 * what a card spec adds. `claims`: the claims the card rests on as a card, as a hand-written card's graph consumers
 * name them, so a compiled card that replaces a hand-written one keeps its evidence standing (tier, papers, figures,
 * caveats) and its lineage. `options`: every option a card shows, when it shows more than one (`option` is the first).
 */
export type CompiledCardBinding = CardBinding & {
  claims?: readonly string[];
  options?: readonly string[];
  /** The decision model the card's options belong to, in an aid compiled from several (`CompileConfig.models`). */
  model?: string;
};

/** The ids of every model an aid was compiled from: its primary model, then those `CompileConfig.models` adds. */
export const compiledModelIds = (c: Pick<CompiledToolInfo, "model">): string[] => {
  const models = (c as { models?: readonly string[] }).models;
  return models?.length ? [...models] : [c.model];
};

/** The model a compiled card's options come from: the binding's own, or the aid's primary model. */
export const bindingModel = (c: Pick<CompiledToolInfo, "model" | "cards">, card: string): string =>
  (c.cards?.[card] as CompiledCardBinding | undefined)?.model ?? c.model;

/** One model, or several, as a list: an aid compiled from several decision models reads them all. */
const modelList = (m?: DecisionModel | readonly DecisionModel[]): readonly DecisionModel[] => (!m ? [] : "options" in m ? [m as DecisionModel] : m);

/** The options a binding shows: none for a companion or the gap card. */
export const bindingOptions = (b: CardBinding): readonly string[] => ("option" in b ? (b as CompiledCardBinding).options ?? [b.option] : []);

/** How every card of a tool links to claims: the graph's consumers for a hand-written tool, the options for a compiled one. */
function cardClaims(graph: ArgumentGraph, toolId: string, models: readonly DecisionModel[], bindings?: Readonly<Record<string, CompiledCardBinding>>): Map<string, ClaimRef[]> {
  const out = new Map<string, ClaimRef[]>();
  const add = (card: string, ref: ClaimRef) => {
    const list = out.get(card) ?? [];
    if (!list.some(r => r.claim === ref.claim && r.role === ref.role)) list.push(ref);
    out.set(card, list);
  };
  if (models.length) {
    for (const o of models.flatMap(m => m.options)) {
      out.set(o.id, []);
      o.argumentsFor.forEach(a => add(o.id, { claim: a.claim, role: "for" }));
      o.argumentsAgainst.forEach(a => add(o.id, { claim: a.claim, role: "against" }));
      o.uncertainties.forEach(c => add(o.id, { claim: c, role: "open-question" }));
    }
    if (!bindings) return out;
    // A tool compiled with card specs: a card that names its own claims rests on those, as a hand-written card rests on
    // its consumers; otherwise a card bound to options, or to a facet of one, rests on those options' claims.
    const byCard = new Map<string, ClaimRef[]>();
    for (const [card, b] of Object.entries(bindings)) {
      if (b.claims) byCard.set(card, b.claims.map(claim => ({ claim, role: "card" as const })));
      else if ("option" in b) {
        const refs: ClaimRef[] = [];
        for (const o of bindingOptions(b)) for (const r of out.get(o) ?? []) if (!refs.some(x => x.claim === r.claim && x.role === r.role)) refs.push(r);
        byCard.set(card, refs);
      }
    }
    return byCard;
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

/**
 * One card's standing, from the claims it rests on and the numbers it prints or its model uses. A compiled option is
 * graded by its strongest argument for; a card that rests on claims as a card (a hand-written card, or a compiled card
 * that names its own claims) by its weakest graded claim, with the figures named for `tool#card`.
 */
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
 * graph through its consumers. A card no consumer names gets an empty record: it is not yet traced, and says so. A tool
 * compiled with card specs passes `compiled.cards`, so a facet of an option reads that option's claims, and a card that
 * names its own claims (`CardSpec.claims`) reads those, graded as a hand-written card is.
 */
export function buildCardEvidenceMeta(graph: ArgumentGraph, toolId: string, cardIds: readonly string[], model?: DecisionModel | readonly DecisionModel[], bindings?: Readonly<Record<string, CompiledCardBinding>>): Record<string, CardEvidenceMeta> {
  // An aid compiled from several models passes them all, primary first; each card links to its options' home model.
  const models = modelList(model);
  const refs = cardClaims(graph, toolId, models, bindings);
  const asCard = (card: string) => Boolean(bindings?.[card]?.claims);
  const home = (card: string) => (models.length ? bindings?.[card]?.model ?? models[0].id : undefined);
  return Object.fromEntries(cardIds.map(card => [card, cardMeta(graph, toolId, card, refs.get(card) ?? [], models.length > 0 && !asCard(card), home(card))]));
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
  /** A high-risk feature: no low-intensity card may show unqualified beside it (eval-v4-tool-safety.ts). */
  riskFeature?: true;
};

export type CompiledQuestion = {
  id: string; label: string; hint?: string; icon: ToolIcon; options: CompiledAnswer[];
  /** The answer that means "not known": it may never introduce a discharge headline (eval-v4-tool-safety.ts). */
  unknownValue?: string;
};

/**
 * A question the reader is never asked, whose answer is read from answers to real ones: the guideline's "one or more
 * risk factors" from age, PSC, ethnicity and shape. It owns the dimensions its answers set, as a question does, and an
 * option that turns on them depends on it by its label. `derive` sees only the answers named in `from`.
 */
export type DerivedQuestion = {
  id: string;
  label: string;
  from: readonly string[];
  answers: readonly { value: string; set: Partial<Record<Dimension, readonly string[]>> }[];
  derive: (a: Answers) => string;
};

/** A verbatim line of the argument graph: a claim's evidence line, quoted as the graph holds it. */
export type QuoteRef = {
  claim: string;
  /** Index of the evidence line to quote (default 0): a guideline quote, or a cited result's source text. */
  line?: number;
  /** Index of the evidence line whose quoted text is the grade the authors attached, printed without its brackets. */
  grade?: number;
  /**
   * Quote only this part of the line: a run of its words, character for character as the graph holds them (the same
   * dashes, hyphens and spaces), starting and ending on a word boundary. The compile fails on an excerpt the line does
   * not contain, so an excerpt can shorten a quote and never alter one.
   */
  excerpt?: string;
  /**
   * A locator printed where a grade goes ("NG131 box 2", "ProtecT patient-reported outcomes"): where in the source the
   * words sit, not how strong they are. Not with `grade`.
   */
  caption?: string;
  /**
   * Further lines printed in the same quote block, after this one, each joined by `joinWith`: two sentences of one
   * source a card quotes as one passage. Each must resolve to this line's source (the same URL) and carries no grade,
   * caption or join of its own; the block takes this line's source, grade or caption.
   */
  join?: QuoteRef[];
  /**
   * What joins the lines: a space where the passage reads on, an ellipsis where words between them are left out, a
   * comma where the lines are the items of one bulleted list printed as a sentence.
   */
  joinWith?: " " | " … " | ", ";
};

/** What a card says about the action it implies, for the safety audit (eval-v4-tool-safety.ts). */
export type CardSafety = {
  tone?: ToolTone;
  action?: ToolAction;
  intensity?: ToolCard["intensity"];
  subject?: string;
  qualifies?: string[];
  supportingClaim?: string;
};

type CardWords = {
  id: string; title?: string; meaning?: string; questions?: string[]; links?: ToolLink[]; quotes?: QuoteRef[]; safety?: CardSafety;
  /**
   * The claims the card rests on, read for its evidence standing and its lineage as a hand-written card's graph
   * consumers are (`CompiledCardBinding.claims`). A compiled card that replaces a hand-written one names the same
   * claims, so the reader sees the same tier, papers and caveats. Absent: an option card rests on its options'
   * arguments, a companion on nothing.
   */
  claims?: string[];
  /**
   * Derived questions this option card shows as applying while they are open, and why. The reader is never asked a
   * derived question, so "may apply, depending on" it names something the reader cannot answer; a card whose own
   * words state what it leaves open (a polyp measured unchanged may or may not be past two years of follow-up) shows
   * as applying instead. Any other open answer still makes it depend.
   */
  appliesWhileOpen?: {
    derived?: string[];
    /**
     * Unasked dimensions the card's words leave open (G4c): the stage 3 card that asks for the T and N categories and
     * the mismatch repair result before anything is chosen applies while both are open. A dimension a question asks
     * may not be named: its "not known" answer still makes the card depend on it.
     */
    dimensions?: Dimension[];
    reason: string;
  };
};

/**
 * One card of a tool compiled with card specs, in reading order. An option card shows a decision-model option, or a
 * facet of it (`branches`: indices into its `appliesTo`), so one option written for three situations can be three
 * cards; its quotes default to the option's and its words to the option's label and summaries. A card may instead
 * show several options (`options`), as a hand-written card naming two regimens does: it shows when any of them
 * applies or may apply, the options must share their prerequisites, and it carries its own title and meaning. A
 * companion card is shown whenever the answers match `companion`, as applying, and leads the cards when they match
 * `lead`; either may name a derived question's answers (a screen read from three answers) as well as a real
 * question's. It must carry its own title, meaning and at least one quote from the graph.
 *
 * An option card may be read only for some answers (`when`, G4a), and a companion that states a guideline's silence
 * for its answers stands in for the coverage card (`gap`, G4b).
 */
export type CardSpec = CardWords & (
  | { option: string; branches?: number[]; when?: AnswerMatch }
  | { options: string[]; when?: AnswerMatch }
  | { companion: AnswerMatch; lead?: AnswerMatch; gap?: true }
);

/** The options a card spec shows, in its order: none for a companion. */
const specOptions = (spec: CardSpec): string[] => ("options" in spec ? spec.options : "option" in spec ? [spec.option] : []);

/** A dimension the aid neither asks nor leaves open: it assumes these values for every reader, and says why. */
export type UnstatedDimension = { dimension: Dimension; values: readonly string[]; reason: string };

/** Branches of an option no card shows, and why: a compile with card specs fails on a branch it neither shows nor names. */
export type UncardedBranches = { option: string; branches: number[]; reason: string };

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
  /** The tool's id, when it is not the model's: a compiled tool meant to replace a hand-written one takes its id. */
  toolId?: string;
  /**
   * Further decision models the aid reads (G4), by id: a classic aid that answers by site from a colon and a rectal
   * model. The registry key stays the primary model. Every option keeps its home model and is judged against it.
   */
  models?: string[];
  /** `shadow`: compiled and checked, never served (CompiledToolInfo.shadow). Default `served`. */
  status?: "served" | "shadow";
  /** Questions answered from other answers (DerivedQuestion). */
  derived?: DerivedQuestion[];
  /** Dimensions the aid assumes rather than asks (UnstatedDimension). */
  unstated?: UnstatedDimension[];
  /**
   * The cards, in reading order (CardSpec). Absent: one card per option in the model's order, the options that apply
   * before those that may. Present: the cards keep this order, each with its status (`EligibilityProgram.inOrder`).
   */
  cards?: CardSpec[];
  /** With `cards`: option branches no card shows, each with its reason. */
  uncarded?: UncardedBranches[];
  /**
   * With `cards`: the order the page lists every card in (its printed statements), when it is not the reading order of
   * `cards`. A compiled aid that replaces a hand-written one lists its cards as that aid did; which cards show, and in
   * what order, is still the reading order.
   */
  listOrder?: string[];
  /**
   * How the aid names a source the graph quotes, by the graph's URL: a guideline read in its Europe PMC full text and
   * cited by its DOI, as the hand-written aid it replaces cites it. Only the label and link change; the words are the
   * graph's.
   */
  citeAs?: Readonly<Record<string, ToolSource>>;
  /** Further sources the aid lists after its guideline, whether or not a card quotes them (the full text it was read in). */
  sources?: ToolSource[];
};

/**
 * The questions of a compiled aid as the page asks them, carrying each question's "not known" answer and each
 * answer's high-risk mark, which the safety audit reads (eval-v4-tool-safety.ts). The compiler and the registry's
 * lazy wrapper (src/lib/compiled-decision-tools.ts) both build inputs here, so the two cannot drift.
 */
export const toolInputs = (questions: readonly CompiledQuestion[]): ToolInput[] => questions.map(q => ({
  id: q.id, label: q.label, hint: q.hint, icon: q.icon, ...(q.unknownValue !== undefined ? { unknownValue: q.unknownValue } : {}),
  options: q.options.map(o => ({ value: o.value, label: o.label, hint: o.hint, ...(o.riskFeature ? { riskFeature: true } : {}) })),
}));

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
  return optionPairs(graph, model, model.situation).filter(p => p.relation === "incomparable" && alternatives(p.a, p.b)).map(p => [p.a, p.b]);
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

/** A letter or digit in any script: an excerpt may not start or end beside one, or it would cut a word. */
const WORD_CHAR = /[\p{L}\p{N}]/u;

/**
 * The part of a line an excerpt names, checked: it must occur in the line exactly as written and start and end on a
 * word boundary. An excerpt that is the whole line is refused too, so a config never carries one it does not need.
 */
export function excerptOf(text: string, excerpt: string, where: string): string {
  if (!excerpt.trim() || excerpt !== excerpt.trim()) throw new Error(`${where} excerpts an empty string, or one with spaces at its ends`);
  if (excerpt === text) throw new Error(`${where} excerpts the whole line; quote the line`);
  const at = text.indexOf(excerpt);
  if (at < 0) throw new Error(`${where} excerpts words the line does not hold as written: "${excerpt.slice(0, 80)}"`);
  const before = text[at - 1], after = text[at + excerpt.length];
  if ((before !== undefined && WORD_CHAR.test(before) && WORD_CHAR.test(excerpt[0])) || (after !== undefined && WORD_CHAR.test(after) && WORD_CHAR.test(excerpt[excerpt.length - 1]))) {
    throw new Error(`${where} excerpt cuts a word: "${excerpt.slice(0, 80)}"`);
  }
  return excerpt;
}

/** One graph line as written: the guideline's words, or a cited result's source text, with the source it names. */
function graphLine(graph: ArgumentGraph, ref: QuoteRef, where: string): { claim: Claim; quote: ToolQuote } {
  const claim = graph.claims.get(ref.claim);
  if (!claim) throw new Error(`${where} quotes unknown claim ${ref.claim}`);
  const line = claim.evidence[ref.line ?? 0];
  if (!line) throw new Error(`${where} quotes line ${ref.line ?? 0} of ${ref.claim}, which has ${claim.evidence.length}`);
  let quote: ToolQuote;
  if (line.quote) quote = { text: line.quote.text, source: { label: line.quote.label, url: line.quote.url } };
  else {
    const cited = line.result ? graph.results.get(line.result) : undefined;
    if (!cited) throw new Error(`${where} quotes line ${ref.line ?? 0} of ${ref.claim}, which has no quote and no result`);
    const at = cited.result.source.location ? `, ${cited.result.source.location}` : cited.result.source.section === "abstract" ? ", abstract" : ", full text";
    const url = cited.result.source.url && /^https:\/\//.test(cited.result.source.url) ? cited.result.source.url : pubmed(cited.pmid);
    quote = { text: cited.result.source.text, source: { label: `PubMed ${cited.pmid}${at}`, url } };
  }
  if (ref.excerpt !== undefined) quote.text = excerptOf(quote.text, ref.excerpt, `${where} (${ref.claim} line ${ref.line ?? 0})`);
  return { claim, quote };
}

/**
 * One card quote from the graph: a line, or part of one (`excerpt`), and any lines of the same source joined after
 * it (`join`), with the grade the authors attached (`grade`) or a locator (`caption`). Every word is the graph's.
 */
function quoteFrom(graph: ArgumentGraph, ref: QuoteRef, where: string): ToolQuote {
  const { claim, quote } = graphLine(graph, ref, where);
  if (ref.join) {
    if (!ref.join.length) throw new Error(`${where} joins no line to ${ref.claim}`);
    const parts = [quote.text];
    for (const j of ref.join) {
      if (j.grade !== undefined || j.caption !== undefined || j.join || j.joinWith) throw new Error(`${where} joins a line of ${j.claim} that carries its own grade, caption or join`);
      const next = graphLine(graph, j, where).quote;
      if (next.source.url !== quote.source.url) throw new Error(`${where} joins a line of ${j.claim} from ${next.source.url} to one from ${quote.source.url}`);
      parts.push(next.text);
    }
    quote.text = parts.join(ref.joinWith ?? " ");
  } else if (ref.joinWith) throw new Error(`${where} names a join for ${ref.claim} with no line to join`);
  if (ref.grade !== undefined && ref.caption !== undefined) throw new Error(`${where} gives ${ref.claim} both a grade and a caption`);
  if (ref.grade !== undefined) {
    const grade = claim.evidence[ref.grade]?.quote?.text;
    if (!grade) throw new Error(`${where} takes its grade from line ${ref.grade} of ${ref.claim}, which quotes nothing`);
    quote.grade = grade.trim().replace(/^\(([\s\S]*)\)$/, "$1").trim();
  }
  if (ref.caption !== undefined) {
    if (!ref.caption.trim() || ref.caption !== ref.caption.trim() || ref.caption.length > 80) throw new Error(`${where} captions ${ref.claim} with "${ref.caption}": a caption is a short locator`);
    quote.grade = ref.caption;
  }
  return quote;
}

/**
 * A card from its spec: the option's card with the spec's words and quotes, or a companion's own. A card showing
 * several options defaults to their quotes in order, and must carry its own title and meaning, as a companion does.
 */
function specCard(graph: ArgumentGraph, model: DecisionModel, spec: CardSpec, optionById: ReadonlyMap<string, DecisionOption>): ToolCard {
  const where = `${model.id}: card ${spec.id}`;
  const options = specOptions(spec).map(id => optionById.get(id)!);
  const own = options.map(o => optionCard(graph, o));
  const base = own.length === 1 ? own[0] : undefined;
  if (!base && (!spec.title || !spec.meaning)) throw new Error(`${where} ${own.length ? "shows several options" : "is a companion"} and needs its own title and meaning`);
  const pooled: ToolQuote[] = [];
  for (const q of own.flatMap(c => c.quotes)) if (!pooled.some(x => x.text === q.text && x.source.url === q.source.url)) pooled.push(q);
  const quotes = spec.quotes ? spec.quotes.map(r => quoteFrom(graph, r, where)) : pooled;
  if (!own.length && !quotes.length) throw new Error(`${where} is a companion and quotes nothing`);
  for (const c of spec.claims ?? []) if (!graph.claims.has(c)) throw new Error(`${where} rests on unknown claim ${c}`);
  const { tone, action, intensity, subject, qualifies, supportingClaim } = spec.safety ?? {};
  if (supportingClaim && !graph.claims.has(supportingClaim)) throw new Error(`${where} names unknown supporting claim ${supportingClaim}`);
  return {
    id: spec.id,
    title: spec.title ?? base!.title,
    tone: tone ?? base?.tone ?? (own.some(c => c.tone === "discuss") ? "discuss" : own.length ? "info" : "discuss"),
    quotes,
    meaning: spec.meaning ?? base!.meaning,
    ...(spec.questions ? { questions: spec.questions } : {}),
    ...(spec.links ? { links: spec.links } : {}),
    ...(action ? { action } : {}),
    ...(intensity ? { intensity } : {}),
    ...(subject ? { subject } : {}),
    ...(qualifies ? { qualifies } : {}),
    ...(supportingClaim ? { supportingClaim } : {}),
  };
}

/** One card's place in the rule: the option (or facet) it shows, or the answers that show a companion. */
type Entry = {
  id: string;
  /** The model the card's options belong to, whose situation they are judged against; the primary for a companion. */
  home: DecisionModel;
  /** G4a: the answers the option card is read for; outside them it is left out. */
  when?: AnswerMatch;
  /** G4b: a companion that states a guideline's silence, standing in for the coverage card. */
  gap?: true;
  /** G4c: unasked dimensions the card shows as applying while they are open (`CardSpec.appliesWhileOpen.dimensions`). */
  openDims: Dimension[];
  /** The option whose prerequisites the card reads: its only option, or the first of several that share them. */
  option?: DecisionOption;
  /** Every option the card shows. */
  optionIds: string[];
  branches: Situation[];
  facet?: number[];
  companion?: AnswerMatch;
  lead?: AnswerMatch;
  /** Indices into the derived questions this card shows as applying while they are open (`CardSpec.appliesWhileOpen`). */
  openDerived: number[];
  claims?: string[];
};

const matchesAnswers = (m: AnswerMatch, a: Answers) => Object.entries(m).every(([q, values]) => values.includes(a[q]));

const SHOWN: CardStatus = { eligibility: "applies", dependsOn: [] };

/**
 * Compile a decision model into an interactive decision aid.
 *
 * Questions come from the config, and must between them cover every dimension the model distinguishes on, or name it
 * in `unasked` with the reason it is left to the team, or assume it in `unstated` with the reason: compiling fails
 * otherwise, so a new branch in the model cannot silently go unasked. Every answer value must be a value of its
 * dimension, and no two questions (real or derived) may set the same dimension (that is what lets the browser evaluate
 * eligibility one question at a time, `EligibilityProgram`).
 *
 * `decide` returns, in the model's order, the options that apply and then those whose eligibility turns on something
 * not yet known; an option is left out when the reader's situation contradicts every branch of it, or when it requires
 * a treatment the answers say was not given. When nothing is left it returns the gap card. `compiled.status` says
 * which of the two each returned option is and what would decide it. With card specs (`config.cards`) it returns the
 * cards in the specs' order instead, each option card judged on its own branches, companions where their answers match.
 */
export function compileDecisionModelToTool(graph: ArgumentGraph, model: DecisionModel, config: CompileConfig, available: readonly DecisionModel[] = []): DecisionTool {
  // G4: the primary model and those the config adds, each found in `available` and about the aid's cancer or family.
  const models = compiledModels(graph, model, config, available);
  const multi = models.length > 1;
  const optionById = new Map<string, DecisionOption>();
  const homeOf = new Map<string, DecisionModel>();
  for (const m of models) for (const o of m.options) {
    if (optionById.has(o.id)) throw new Error(`${model.id}: option ${o.id} is in ${homeOf.get(o.id)!.id} and ${m.id}`);
    optionById.set(o.id, o);
    homeOf.set(o.id, m);
  }
  const allOptions = [...optionById.values()];
  // Each model scan already visits every dimension. Take the union once
  // and retain schema order when combining multiple models.
  const distinguished = new Set(models.flatMap(distinguishingDimensions));
  const distinguishing = DIMENSION_NAMES.filter(d => distinguished.has(d));
  const derivedQs = config.derived ?? [];
  const nQ = config.questions.length;
  const owner = new Map<Dimension, number>();
  let cancerOwner: number | undefined;
  const claimDimensions = (qi: number, what: string, sets: readonly Partial<Record<Dimension, readonly string[]>>[]) => {
    for (const set of sets) for (const [d, values] of Object.entries(set) as [Dimension, readonly string[]][]) {
      if (!DIMENSION_NAMES.includes(d)) throw new Error(`${model.id}: ${what} sets unknown dimension ${d}`);
      const bad = values.filter(v => !(DIMENSIONS[d] as readonly string[]).includes(v));
      if (bad.length) throw new Error(`${model.id}: ${what} sets ${d} to ${bad.join(", ")}`);
      if (owner.has(d) && owner.get(d) !== qi) throw new Error(`${model.id}: ${d} is set by two questions`);
      owner.set(d, qi);
    }
  };
  config.questions.forEach((q, qi) => {
    if (q.options.length < 2) throw new Error(`${model.id}: question ${q.id} has fewer than two answers`);
    if (new Set(q.options.map(o => o.value)).size !== q.options.length) throw new Error(`${model.id}: question ${q.id} repeats an answer`);
    if (q.unknownValue !== undefined && !q.options.some(o => o.value === q.unknownValue)) throw new Error(`${model.id}: question ${q.id} names ${q.unknownValue} as not known, which is not one of its answers`);
    for (const o of q.options) {
      if (o.cancer === undefined) continue;
      const r = cancerRelation(o.cancer, model.situation.cancer, graph.cancerParents);
      if (r !== "match" && r !== "broader") throw new Error(`${model.id}: question ${q.id} sets cancer ${o.cancer}, which is not ${model.situation.cancer} or a cancer within it`);
      if (cancerOwner !== undefined && cancerOwner !== qi) throw new Error(`${model.id}: the cancer is set by two questions`);
      cancerOwner = qi;
    }
    claimDimensions(qi, `question ${q.id}`, q.options.map(o => o.set ?? {}));
  });

  // Derived questions: each reads real questions and owns the dimensions its answers set. The browser reads their
  // answers from `table`, built here by asking `derive` for every combination of the answers it reads.
  const questionIndex = new Map(config.questions.map((q, i) => [q.id, i]));
  const derivedProgram = derivedQs.map((d, j) => {
    if (questionIndex.has(d.id) || derivedQs.findIndex(x => x.id === d.id) !== j) throw new Error(`${model.id}: derived question ${d.id} repeats a question id`);
    if (d.answers.length < 2) throw new Error(`${model.id}: derived question ${d.id} has fewer than two answers`);
    if (new Set(d.answers.map(x => x.value)).size !== d.answers.length) throw new Error(`${model.id}: derived question ${d.id} repeats an answer`);
    if (!d.from.length) throw new Error(`${model.id}: derived question ${d.id} reads no question`);
    const from = d.from.map(id => {
      const i = questionIndex.get(id);
      if (i === undefined) throw new Error(`${model.id}: derived question ${d.id} reads unknown question ${id}`);
      return i;
    });
    claimDimensions(nQ + j, `derived question ${d.id}`, d.answers.map(x => x.set));
    let combos: Answers[] = [{}];
    for (const qi of from) combos = combos.flatMap(a => config.questions[qi].options.map(o => ({ ...a, [config.questions[qi].id]: o.value })));
    const table = combos.map(a => {
      const v = d.derive(a);
      const k = d.answers.findIndex(x => x.value === v);
      if (k < 0) throw new Error(`${model.id}: derived question ${d.id} derives ${v} for ${JSON.stringify(a)}, which is not one of its answers`);
      return k;
    });
    return { from, size: d.answers.length, table };
  });

  // Dimensions assumed rather than asked: the reader's situation starts from the model's with these fixed.
  const unstated = config.unstated ?? [];
  for (const u of unstated) {
    if (!DIMENSION_NAMES.includes(u.dimension)) throw new Error(`${model.id}: assumes unknown dimension ${u.dimension}`);
    const bad = u.values.filter(v => !(DIMENSIONS[u.dimension] as readonly string[]).includes(v));
    if (bad.length || !u.values.length) throw new Error(`${model.id}: assumes ${u.dimension} is ${u.values.join(", ") || "nothing"}`);
    if (owner.has(u.dimension)) throw new Error(`${model.id}: ${u.dimension} is both asked and assumed`);
  }
  // Each model with the assumed dimensions fixed: an option is judged against its home model's situation (G4).
  const baseModels = new Map(models.map((m): [string, DecisionModel] => {
    if (!unstated.length) return [m.id, m];
    const situation: Situation = { ...m.situation };
    for (const u of unstated) (situation as Record<string, unknown>)[u.dimension] = [...u.values];
    return [m.id, { ...m, situation }];
  }));
  const baseModelOf = (m: DecisionModel) => baseModels.get(m.id)!;

  const unaskedIndex = new Map(config.unasked.map((u, i) => [u.dimension, i]));
  const assumed = new Set(unstated.map(u => u.dimension));
  const missing = distinguishing.filter(d => !owner.has(d) && !unaskedIndex.has(d) && !assumed.has(d));
  if (missing.length) throw new Error(`${model.id}: the options turn on ${missing.join(", ")}, which no question asks and none is named as unasked`);
  // With card specs only the options a card shows are judged, so an option of a further model that no card shows (G4)
  // asks for no treatment history.
  const carded = config.cards ? new Set(config.cards.flatMap(specOptions)) : undefined;
  if (allOptions.some(o => o.requiresPrior.length && (!carded || carded.has(o.id))) && !config.questions.some(q => q.options.some(o => o.drugs?.length))) throw new Error(`${model.id}: options require prior treatment and no question asks for it`);

  // What an option may depend on: each question by its label, each derived question by its label, then each unasked
  // criterion; a dimension none of them asks nor names (one the model fixes for every option) is reported by name.
  const nD = derivedQs.length;
  const labels = [...config.questions.map(q => q.label), ...derivedQs.map(d => d.label), ...config.unasked.map(u => u.label)];
  const labelOf = (d: MissingDimension): number => {
    if (d === "cancer") {
      if (cancerOwner !== undefined) return cancerOwner;
      if (!labels.includes(d)) labels.push(d);
      return labels.indexOf(d);
    }
    if (owner.has(d)) return owner.get(d)!;
    if (unaskedIndex.has(d)) return nQ + nD + unaskedIndex.get(d)!;
    if (!labels.includes(d)) labels.push(d);
    return labels.indexOf(d);
  };

  // Every question, real then derived, as the situation reads it; and a complete set of answers with the derived ones.
  const vqs: CompiledQuestion[] = [...config.questions, ...derivedQs.map(d => ({ id: d.id, label: d.label, icon: "question" as ToolIcon, options: d.answers.map(x => ({ value: x.value, label: x.value, set: x.set })) }))];
  const withDerived = (a: Answers): Answers => {
    if (!nD) return a;
    const out = { ...a };
    for (const d of derivedQs) out[d.id] = d.derive(Object.fromEntries(d.from.map(id => [id, a[id]])));
    return out;
  };

  // The cards and the rule behind each, in order.
  const specs = config.cards;
  let entries: Entry[];
  let cards: ToolCard[];
  if (!specs) {
    if (multi) throw new Error(`${model.id}: an aid compiled from several models needs card specs`);
    entries = model.options.map(o => ({ id: o.id, home: model, option: o, optionIds: [o.id], branches: optionSituations(o), openDerived: [], openDims: [] }));
    cards = model.options.map(o => optionCard(graph, o));
  } else {
    if (new Set(specs.map(c => c.id)).size !== specs.length || specs.some(c => c.id === GAP_CARD_ID)) throw new Error(`${model.id}: card ids repeat or take the gap card's`);
    // A companion may match a derived question's answers as well as a real question's: the reader is never asked it,
    // and the server reads it from the answers it is derived from, as the browser's program does.
    const checkMatch = (m: AnswerMatch, where: string) => {
      for (const [qid, values] of Object.entries(m)) {
        const q = vqs.find(x => x.id === qid);
        if (!q) throw new Error(`${model.id}: ${where} matches unknown question ${qid}`);
        const bad = values.filter(v => !q.options.some(o => o.value === v));
        if (bad.length || !values.length) throw new Error(`${model.id}: ${where} matches ${qid} on ${bad.join(", ") || "nothing"}`);
      }
    };
    const covered = new Map<string, Set<number>>(allOptions.map(o => [o.id, new Set<number>()]));
    for (const u of config.uncarded ?? []) {
      if (!covered.has(u.option)) throw new Error(`${model.id}: uncarded branches name unknown option ${u.option}`);
      u.branches.forEach(i => covered.get(u.option)!.add(i));
    }
    entries = specs.map((spec): Entry => {
      const claims = spec.claims ? { claims: [...spec.claims] } : {};
      if ("companion" in spec) {
        checkMatch(spec.companion, `card ${spec.id}`);
        if (spec.lead) checkMatch(spec.lead, `card ${spec.id} lead`);
        if (spec.appliesWhileOpen) throw new Error(`${model.id}: companion card ${spec.id} always applies and cannot name open questions`);
        return { id: spec.id, home: model, optionIds: [], branches: [], companion: spec.companion, ...(spec.lead ? { lead: spec.lead } : {}), ...(spec.gap ? { gap: true as const } : {}), openDerived: [], openDims: [], ...claims };
      }
      if ((spec as { gap?: unknown }).gap !== undefined) throw new Error(`${model.id}: card ${spec.id} shows options and cannot stand in for the coverage card`);
      if (spec.when) checkMatch(spec.when, `card ${spec.id} when`);
      const openDerived = (spec.appliesWhileOpen?.derived ?? []).map(id => {
        const j = derivedQs.findIndex(d => d.id === id);
        if (j < 0) throw new Error(`${model.id}: card ${spec.id} applies while ${id} is open, which is not a derived question`);
        return j;
      });
      const openDims = [...(spec.appliesWhileOpen?.dimensions ?? [])];
      for (const d of openDims) {
        if (!DIMENSION_NAMES.includes(d)) throw new Error(`${model.id}: card ${spec.id} applies while unknown dimension ${d} is open`);
        if (owner.has(d)) throw new Error(`${model.id}: card ${spec.id} applies while ${d} is open, but a question asks it`);
      }
      if (spec.appliesWhileOpen && ((!openDerived.length && !openDims.length) || spec.appliesWhileOpen.reason.trim().length < 20)) throw new Error(`${model.id}: card ${spec.id} names no derived question or dimension, or no reason to show as applying while it is open`);
      const ids = specOptions(spec);
      if (!ids.length || new Set(ids).size !== ids.length) throw new Error(`${model.id}: card ${spec.id} shows no option, or one twice`);
      const options = ids.map(id => {
        const o = optionById.get(id);
        if (!o) throw new Error(`${model.id}: card ${spec.id} shows unknown option ${id}`);
        return o;
      });
      // G4: a card's options share one home model, whose situation they are all judged against.
      const home = homeOf.get(options[0].id)!;
      if (options.some(o => homeOf.get(o.id) !== home)) throw new Error(`${model.id}: card ${spec.id} shows options of more than one model`);
      if (options.some(o => o.requiresPrior.join("|") !== options[0].requiresPrior.join("|"))) throw new Error(`${model.id}: card ${spec.id} shows options with different prerequisites`);
      const rule = { home, ...(spec.when ? { when: spec.when } : {}), openDerived, openDims };
      if ("options" in spec) {
        options.forEach(o => optionSituations(o).forEach((_, i) => covered.get(o.id)!.add(i)));
        return { id: spec.id, option: options[0], optionIds: ids, branches: options.flatMap(o => optionSituations(o)), ...rule, ...claims };
      }
      const option = options[0];
      const all = optionSituations(option);
      const facet = spec.branches;
      if (facet && (!facet.length || new Set(facet).size !== facet.length || facet.some(i => !Number.isInteger(i) || i < 0 || i >= all.length))) throw new Error(`${model.id}: card ${spec.id} names branches ${facet.join(", ")} of ${option.id}, which has ${all.length}`);
      const idx = facet ?? all.map((_, i) => i);
      idx.forEach(i => covered.get(option.id)!.add(i));
      return { id: spec.id, option, optionIds: ids, branches: idx.map(i => all[i]), ...(facet ? { facet: [...facet] } : {}), ...rule, ...claims };
    });
    for (const o of allOptions) {
      const n = optionSituations(o).length;
      const gap = [...Array(n).keys()].filter(i => !covered.get(o.id)!.has(i));
      if (gap.length) throw new Error(`${model.id}: no card shows branch ${gap.join(", ")} of option ${o.id}, and none is declared uncarded`);
    }
    cards = specs.map(spec => specCard(graph, model, spec, optionById));
    const ids = new Set(cards.map(c => c.id));
    for (const c of cards) for (const q of c.qualifies ?? []) if (!ids.has(q) || q === c.id) throw new Error(`${model.id}: card ${c.id} qualifies ${q}, which is not another card`);
  }
  const inOrder = Boolean(specs);

  const hasGapCompanion = entries.some(e => e.gap);
  const evaluate = (a: Answers) => {
    const full = withDerived(a);
    // The reader in each model's terms: an option is judged against its home model's situation (G4).
    const patients = new Map(models.map(m => [m.id, situationFor(baseModelOf(m), vqs, full)]));
    const prior = priorDrugsFor(config.questions, a);
    const unknownPriors = config.questions.map((q, qi) => (q.options.find(o => o.value === a[q.id])?.priorUnknown ? qi : -1)).filter(qi => qi >= 0);
    type Shown = { id: string; at: number };
    const applies: Shown[] = [];
    const undetermined: Shown[] = [];
    const leads: Shown[] = [];
    const trailing: Shown[] = [];
    const status: Record<string, CardStatus> = {};
    let gapStated = false;
    for (const [at, entry] of entries.entries()) {
      if (entry.companion) {
        if (!matchesAnswers(entry.companion, full)) continue;
        (entry.lead && matchesAnswers(entry.lead, full) ? leads : trailing).push({ id: entry.id, at });
        status[entry.id] = SHOWN;
        if (entry.gap) gapStated = true;
        continue;
      }
      // G4a: an option card read only for some answers is left out for the others.
      if (entry.when && !matchesAnswers(entry.when, full)) continue;
      const o = entry.option!;
      const patient = patients.get(entry.home.id)!;
      // As evaluateDecision reads it: an assay that gave no result (MGMT indeterminate) decides no option written on a
      // definite value of it, which the answer then leaves open.
      const branches = entry.branches;
      const e = openEligibilityOf(assayResolvedPatient(patient, undefined, branches).patient, branches, graph.cancerParents);
      if (e.eligibility === "ineligible") continue;
      const depends = new Set(e.missingDimensions.map(labelOf));
      // A derived question the card's words state as open is not something the reader could answer: it shows as applying.
      for (const j of entry.openDerived) depends.delete(nQ + j);
      // An unasked dimension the card's words leave open is not something the reader could answer either (G4c).
      for (const d of entry.openDims) depends.delete(labelOf(d));
      let eligibility = e.eligibility === "undetermined" && !depends.size ? "applies" : e.eligibility;
      if (!priorsMet(o, prior)) {
        // Each missing prerequisite must be one a history question answered "not known" could still supply.
        const lacking = o.requiresPrior.filter(req => !priorsMet({ ...o, requiresPrior: [req] }, prior));
        const could = lacking.map(req => unknownPriors.find(qi => config.questions[qi].options.some(x => x.drugs?.some(d => d === req || d.startsWith(`${req}-`)))));
        if (could.some(qi => qi === undefined)) continue;
        eligibility = "undetermined";
        could.forEach(qi => depends.add(qi!));
      }
      (eligibility === "applies" ? applies : undetermined).push({ id: entry.id, at });
      status[entry.id] = { eligibility, dependsOn: eligibility === "applies" ? [] : [...depends].sort((x, y) => x - y).map(i => labels[i]) };
    }
    const anyOption = applies.length + undetermined.length > 0;
    const body = [...applies, ...undetermined, ...trailing];
    if (inOrder) body.sort((x, y) => x.at - y.at);
    const ids = (xs: Shown[]) => xs.map(x => x.id);
    // Covered: an option shows, or a companion states the guideline's silence for these answers (G4b).
    return { ids: anyOption ? [...ids(leads), ...ids(body)] : [...ids(leads), ...ids(trailing)], leads: ids(leads), trailing: ids(trailing), anyOption, covered: anyOption || gapStated, status };
  };

  // The browser's copy of the same rule: each branch's relation to each answer of each question, real and derived.
  const asked = vqs.map(q => [...new Set(q.options.flatMap(o => Object.keys(o.set ?? {}) as Dimension[]))]);
  const relation = (branch: Situation, patient: Situation, dims: readonly Dimension[], cancer: boolean): "m" | "d" | "o" => {
    let open = false;
    if (cancer) {
      const c = cancerRelation(branch.cancer, patient.cancer, graph.cancerParents);
      // A navigation parent can include diagnoses outside its treatment population, such as skin lymphomas.
      if (c === "differs" || (c === "narrower" && excludesSubtype(branch, patient.cancer, graph.cancerParents))) return "d";
      if (c === "broader") open = true;
    }
    for (const d of dims) {
      if (!branch[d]) continue;
      const r = dimensionRelation(branch, patient, d);
      if (r === "differs") return "d";
      if (r !== "match" && r !== "narrower") open = true;
    }
    // An answer that states spread, or an operation done, contradicts a branch that does not write the point in care.
    if (careSettingConflict(branch, patient, graph.cancerParents)) return "d";
    if (awaitsBreastProcedure(branch, patient)) open = true;
    return open ? "o" : "m";
  };
  const fixedDims = DIMENSION_NAMES.filter(d => !owner.has(d));
  const branchRels = (entry: Entry) => entry.branches.flatMap(b => {
    const { branches, openDerived, openDims, when } = entry;
    // Read against the home model's situation (G4).
    const homeModel = baseModelOf(entry.home);
    const base = homeModel.situation;
    // When a question narrows the cancer, each of its answers carries the branch's cancer relation instead.
    const cancer = cancerRelation(b.cancer, base.cancer, graph.cancerParents);
    if (cancerOwner === undefined && cancer === "differs") return [];
    const fixed: number[] = cancerOwner === undefined && cancer === "broader" ? [labelOf("cancer")] : [];
    for (const d of fixedDims) {
      if (!b[d]) continue;
      const r = dimensionRelation(b, base, d);
      if (r === "differs") return [];
      // An unasked dimension the card applies while open (G4c) is not one it depends on.
      if (r !== "match" && r !== "narrower" && !openDims.includes(d)) fixed.push(labelOf(d));
    }
    const answered = (q: CompiledQuestion, value: string) => assayResolvedPatient(situationFor(homeModel, [q], { [q.id]: value }), undefined, branches).patient;
    // A derived question the card applies while open (`appliesWhileOpen`) reads as a match where it would leave it open;
    // an answer outside the card's `when` (G4a) contradicts every branch.
    const rel = vqs.map((q, qi) => q.options.map(ans => {
      if (when?.[q.id] && !when[q.id].includes(ans.value)) return "d";
      const r = relation(b, answered(q, ans.value), asked[qi], qi === cancerOwner);
      return r === "o" && openDerived.includes(qi - nQ) ? "m" : r;
    }).join("")).join("");
    return [{ rel, fixed: [...new Set(fixed)] }];
  });
  // A companion's pattern: `m` for each answer it matches (every answer of a question it does not name), `d` otherwise,
  // over the real questions and then the derived ones, whose answers the program reads from its tables.
  const matchRel = (m: AnswerMatch) => vqs.map(q => q.options.map(o => (!m[q.id] || m[q.id].includes(o.value) ? "m" : "d")).join("")).join("");
  // The page lists the cards in `listOrder` when the config gives one; the program keeps the reading order, each
  // option naming its card by its place in that list.
  if (config.listOrder) {
    const order = config.listOrder;
    if (!specs || order.length !== cards.length || new Set(order).size !== order.length || order.some(id => !cards.some(c => c.id === id))) throw new Error(`${model.id}: listOrder must name every card once`);
    cards = order.map(id => cards.find(c => c.id === id)!);
  }
  const place = new Map(cards.map((c, i) => [c.id, i]));
  const programOptions: ProgramOption[] = entries.map((entry) => ({ entry, card: place.get(entry.id)! })).map(({ entry, card }) => entry.companion
    ? { card, requiresPrior: [], branches: [{ rel: matchRel(entry.companion), fixed: [] }], companion: true as const, ...(entry.lead ? { lead: [{ rel: matchRel(entry.lead) }] } : {}) }
    : { card, requiresPrior: [...entry.option!.requiresPrior], branches: branchRels(entry) });

  // Every card must be reachable, and the gap card exists only when some combination of answers reaches it.
  const search = programSearch(config.questions, derivedProgram, programOptions, cards.map(c => c.id), evaluate);
  const witnesses: Record<string, Answers> = {};
  for (const entry of entries) {
    const w = search.show(place.get(entry.id)!);
    if (!w) throw new Error(`${model.id}: no combination of answers shows ${entry.companion ? "companion card" : "option"} ${entry.id}; a question rules it out everywhere`);
    witnesses[entry.id] = w;
  }
  const space = config.questions.reduce((n, q) => n * q.options.length, 1);
  // The pruned program search is sound over the exact program relations and checks any witness with `evaluate`,
  // avoiding exhaustive enumeration of thousands of already-covered answer combinations at compile time.
  const gapWitness: Answers | undefined = search.gap();
  // G4b: an aid whose companions state the guideline's silence covers every answer, or it does not compile.
  if (hasGapCompanion && gapWitness) throw new Error(`${model.id}: ${JSON.stringify(gapWitness)} shows no option card and no companion that states the gap`);
  const reachesGap = gapWitness !== undefined;
  if (reachesGap) { cards.push(gapCard(model)); witnesses[GAP_CARD_ID] = gapWitness!; }
  const cache = new Map<string, { ids: string[]; status: Record<string, CardStatus> }>();
  const decideOnce = (a: Answers) => {
    const key = config.questions.map(q => a[q.id] ?? "").join("|");
    let hit = cache.get(key);
    if (!hit) {
      const e = evaluate(a);
      // Companions never stand in for the gap card: it shows between those that lead and those that trail.
      hit = !e.anyOption && reachesGap ? { ids: [...e.leads, GAP_CARD_ID, ...e.trailing], status: { ...e.status, [GAP_CARD_ID]: SHOWN } } : { ids: e.ids, status: e.status };
      cache.set(key, hit);
    }
    return hit;
  };

  const inputs = toolInputs(config.questions);
  // A graph source the aid names by its publication: the words stay the graph's, the label and link are the aid's.
  const citeAs = config.citeAs ?? {};
  for (const [url, s] of Object.entries(citeAs)) if (!/^https:\/\//.test(s.url) || !s.label.trim()) throw new Error(`${model.id}: cites ${url} as ${s.label} at ${s.url}`);
  if (Object.keys(citeAs).length) cards = cards.map(c => ({ ...c, quotes: c.quotes.map(q => (citeAs[q.source.url] ? { ...q, source: { ...citeAs[q.source.url] } } : q)) }));
  const sources = new Map<string, ToolSource>([[config.guideline.url, config.guideline]]);
  for (const s of config.sources ?? []) if (!sources.has(s.url)) sources.set(s.url, s);
  for (const c of cards) for (const q of c.quotes) if (!sources.has(q.source.url)) sources.set(q.source.url, q.source);

  // Alternatives no claim compares, as cards: every card of one option against every card of the other.
  const cardsOf = (option: string) => entries.filter(e => e.optionIds.includes(option)).map(e => e.id);
  // Pairs within each model: options of two models are never alternatives the graph compares.
  // A card that shows two incomparable options is not paired with itself, and a pair of cards is listed once.
  const pairKeys = new Set<string>();
  const incomparable = models.flatMap(m => incomparablePairs(graph, m)).flatMap(([x, y]) => cardsOf(x).flatMap(cx => cardsOf(y).map(cy => [cx, cy] as [string, string])))
    .filter(([cx, cy]) => cx !== cy && !pairKeys.has([cx, cy].sort().join("\n")) && Boolean(pairKeys.add([cx, cy].sort().join("\n"))));
  const bindingOf = (e: Entry): CompiledCardBinding => {
    const claims = e.claims ? { claims: e.claims } : {};
    if (e.companion) return { companion: e.companion, ...(e.lead ? { lead: e.lead } : {}), ...claims };
    return { option: e.optionIds[0], ...(e.optionIds.length > 1 ? { options: e.optionIds } : {}), ...(e.facet ? { branches: e.facet } : {}), ...claims, ...(multi ? { model: e.home.id } : {}) };
  };
  const bindings: Record<string, CompiledCardBinding> | undefined = specs
    ? Object.fromEntries([
      ...entries.map((e): [string, CompiledCardBinding] => [e.id, bindingOf(e)]),
      ...(reachesGap ? [[GAP_CARD_ID, { gap: true }] as [string, CompiledCardBinding]] : []),
    ])
    : undefined;

  const compiled: CompiledToolInfo & { models?: string[] } = {
    model: model.id,
    ...(multi ? { models: models.map(m => m.id) } : {}),
    status: a => decideOnce(a).status,
    unasked: config.unasked.map(u => ({ dimension: u.dimension, label: u.label, reason: u.reason })),
    incomparable,
    space,
    witnesses,
    program: {
      labels,
      answers: config.questions.map(q => q.options.map(o => ({ drugs: [...(o.drugs ?? [])], priorUnknown: Boolean(o.priorUnknown) }))),
      options: programOptions,
      ...(reachesGap ? { gapCard: cards.length - 1 } : {}),
      ...(nD ? { derived: derivedProgram } : {}),
      ...(inOrder ? { inOrder: true as const } : {}),
    },
    ...(reachesGap ? { gapCard: GAP_CARD_ID } : {}),
    ...(bindings ? { cards: bindings } : {}),
    ...(config.status === "shadow" ? { shadow: true as const } : {}),
  };
  return {
    id: config.toolId ?? model.id,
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
    // A copy: a caller that reorders the list (the Eval v4 mutations do) must not reorder the cached answer.
    decide: a => [...decideOnce(a).ids],
    questions: config.toolQuestions,
    notes: config.notes,
    links: config.links,
    asOf: config.asOf,
    compiled,
  };
}

/**
 * The models an aid is compiled from (G4): the primary, then each id `config.models` names, found in `available`.
 * Each must be about the primary model's cancer, a cancer within it or one it sits within, or, with the primary, a
 * cancer within the aid's own (colon and rectal models under colorectal cancer).
 */
function compiledModels(graph: ArgumentGraph, model: DecisionModel, config: CompileConfig, available: readonly DecisionModel[]): DecisionModel[] {
  const ids = config.models ?? [];
  if (new Set([model.id, ...ids]).size !== ids.length + 1) throw new Error(`${model.id}: names a model twice`);
  const within = (cancer: string, family: string) => {
    const seen = new Set<string>();
    for (let c: string | undefined = cancer; c && !seen.has(c); c = graph.cancerParents.get(c)) { if (c === family) return true; seen.add(c); }
    return false;
  };
  return [model, ...ids.map(id => {
    const m = available.find(x => x.id === id);
    if (!m) throw new Error(`${model.id}: reads model ${id}, which was not passed to the compiler`);
    const a = m.situation.cancer, b = model.situation.cancer;
    const related = cancerRelation(a, b, graph.cancerParents) !== "differs" || cancerRelation(b, a, graph.cancerParents) !== "differs" || (within(a, config.cancerId) && within(b, config.cancerId));
    if (!related) throw new Error(`${model.id}: reads ${id}, which is about ${a}, outside ${b} and ${config.cancerId}`);
    return m;
  })];
}

// ---------------------------------------------------------------------------------------------------------------------
// Reachability by search, for answer spaces too large to enumerate
// ---------------------------------------------------------------------------------------------------------------------

type ProgramOption = EligibilityProgram["options"][number];
type DerivedProgram = NonNullable<EligibilityProgram["derived"]>[number];

/**
 * A depth-first search over the questions, in order, that prunes on the program's contradictions and accepts a
 * complete set of answers only when the server's own rule (`evaluate`) agrees. The program is exact per question
 * (no two questions set the same dimension), so a branch an answer contradicts is dead whatever else is answered.
 * A derived question's answer is known once every question it reads is answered; until then a branch is dead on it
 * only when every one of its answers contradicts the branch.
 *
 *  - `show(card)` finds answers that show a card: it keeps a branch of it alive (no answer so far contradicts it, and
 *    every question still to come has an answer that does not), tries first the answers that place the reader inside
 *    it or supply a drug it requires, and accepts when `evaluate` returns the card.
 *  - `gap()` finds answers that show no option: every branch of every option must still be contradicted by an answer
 *    given or one still to come; it tries first the answers that contradict most, and accepts when `evaluate`
 *    returns no option. An option that requires an earlier treatment may be left out by the history, so it never
 *    prunes; a companion card is not an option and is ignored.
 *
 * Both stop after `SEARCH_BUDGET` steps and throw rather than guess: an aid whose reachability cannot be settled asks
 * too many questions at once.
 */
function programSearch(questions: readonly CompiledQuestion[], derived: readonly DerivedProgram[], options: readonly ProgramOption[], optionIds: readonly string[], evaluate: (a: Answers) => { ids: string[]; covered: boolean }) {
  const nQ = questions.length;
  const counts = [...questions.map(q => q.options.length), ...derived.map(d => d.size)];
  const offsets = counts.map((_, i) => counts.slice(0, i).reduce((n, c) => n + c, 0));
  const relAt = (b: { rel: string }, q: number, k: number) => b.rel[offsets[q] + k];
  const anyNot = (b: { rel: string }, q: number, ch: string) => { for (let k = 0; k < counts[q]; k++) if (relAt(b, q, k) !== ch) return true; return false; };
  const anyIs = (b: { rel: string }, q: number, ch: string) => { for (let k = 0; k < counts[q]; k++) if (relAt(b, q, k) === ch) return true; return false; };
  const derivedAt = (j: number, picked: readonly number[], depth: number): number | undefined => {
    const d = derived[j];
    if (d.from.some(q => q >= depth)) return undefined;
    return d.table[d.from.reduce((n, q) => n * counts[q] + picked[q], 0)];
  };
  const supplies = (q: number, k: number, req: string) => (questions[q].options[k].drugs ?? []).some(d => d === req || d.startsWith(`${req}-`));
  const toAnswers = (picked: readonly number[]): Answers => Object.fromEntries(questions.map((q, i) => [q.id, q.options[picked[i]].value]));
  let steps = 0;
  const step = () => { if (++steps > SEARCH_BUDGET) throw new Error(`the reachability search passed ${SEARCH_BUDGET} steps; ask fewer questions or fold some together`); };

  function dfs(alive: (picked: number[], depth: number) => boolean, order: (picked: number[], q: number) => number[], accept: (a: Answers) => boolean): Answers | undefined {
    const picked: number[] = [];
    const go = (q: number): Answers | undefined => {
      step();
      if (!alive(picked, q)) return undefined;
      if (q === nQ) { const a = toAnswers(picked); return accept(a) ? a : undefined; }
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
    for (let q = 0; q < nQ; q++) {
      if (q < depth ? relAt(b, q, picked[q]) === "d" : !anyNot(b, q, "d")) return false;
    }
    for (let j = 0; j < derived.length; j++) {
      const k = derivedAt(j, picked, depth);
      if (k !== undefined ? relAt(b, nQ + j, k) === "d" : !anyNot(b, nQ + j, "d")) return false;
    }
    return true;
  };
  const priorPossible = (o: ProgramOption, picked: readonly number[], depth: number) => o.requiresPrior.every(req => {
    for (let q = 0; q < nQ; q++) {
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
    const contradicted = (b: { rel: string }, picked: readonly number[], depth: number) => {
      for (let q = 0; q < nQ; q++) if (q < depth ? relAt(b, q, picked[q]) === "d" : anyIs(b, q, "d")) return true;
      for (let j = 0; j < derived.length; j++) {
        const k = derivedAt(j, picked, depth);
        if (k !== undefined ? relAt(b, nQ + j, k) === "d" : anyIs(b, nQ + j, "d")) return true;
      }
      return false;
    };
    const killable = (picked: readonly number[], depth: number) => options.every(o => o.companion || o.requiresPrior.length > 0 || o.branches.every(b => contradicted(b, picked, depth)));
    return dfs(
      killable,
      (picked, q) => {
        const live = options.filter(o => !o.companion).flatMap(o => o.branches.filter(b => { for (let x = 0; x < q; x++) if (relAt(b, x, picked[x]) === "d") return false; return true; }));
        const kills = (k: number) => live.filter(b => relAt(b, q, k) === "d").length;
        return [...Array(counts[q]).keys()].sort((x, y) => kills(y) - kills(x) || x - y);
      },
      a => !evaluate(a).covered,
    );
  }

  return { show, gap };
}
