import type {
  Answers, CardEvidenceMeta, CardStatus, CertaintyTier, DecisionTool, EvidenceClaim, ToolCard, ToolIcon, ToolInput, ToolLink,
  ToolQuote, ToolSource,
} from "@/lib/decision-tool-core";
import type { ArgumentGraph, Claim, EvidenceLine } from "./argument";
import { openEligibilityOf, optionSituations, type DecisionModel, type DecisionOption } from "./decision";
import { GRADE_TIERS, type GradeEntry, type GradeTier } from "./reasoner";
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
 */

// ---------------------------------------------------------------------------------------------------------------------
// Card evidence: GRADE, provenance, open defeaters, trials
// ---------------------------------------------------------------------------------------------------------------------

/** Each GRADE domain in the words a reader would use. */
const DOMAIN_PLAIN: Record<GradeEntry["domain"], string> = {
  design: "Kind of study",
  "risk-of-bias": "How the analysis was done",
  inconsistency: "Some evidence points the other way",
  indirectness: "Studied in different people or treatments",
  imprecision: "Imprecise or early result",
  premise: "Rests on a less certain finding",
  note: "Note",
};

const tierIndex = (t: CertaintyTier) => (t === "untested" ? GRADE_TIERS.length : GRADE_TIERS.indexOf(t));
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
  const claim = graph.claims.get(ref.claim)!;
  const grade = graph.gradeClaim(ref.claim);
  return {
    id: claim.id,
    statement: claim.statement,
    kind: claim.kind,
    tier: grade.tier,
    role: ref.role,
    downgrades: grade.ledger.filter(e => e.steps > 0).map(e => ({ domain: DOMAIN_PLAIN[e.domain], steps: e.steps, reason: e.reason })),
  };
}

/** One card's standing, from the claims it rests on and the numbers it prints or its model uses. */
function cardMeta(graph: ArgumentGraph, toolId: string, card: string, refs: ClaimRef[], compiled: boolean): CardEvidenceMeta {
  const known = refs.filter(r => graph.claims.has(r.claim));
  const claims = known.map(r => evidenceClaim(graph, r));
  const graded = (xs: EvidenceClaim[]) => xs.filter(c => c.tier !== "untested");
  const tier: CertaintyTier = compiled
    ? graded(claims.filter(c => c.role === "for")).reduce<CertaintyTier>((best, c) => (tierIndex(c.tier) < tierIndex(best) ? c.tier : best), "untested")
    : graded(claims).reduce<CertaintyTier | undefined>((worst, c) => (worst === undefined || tierIndex(c.tier) > tierIndex(worst) ? c.tier : worst), undefined) ?? "untested";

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
  for (const c of ids) for (const x of [c, ...graph.premisesOf(c)]) for (const d of graph.defeatersOn(x)) if (d.status === "open") defeaterIds.add(d.id);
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
    for (const s of claim.searches) for (const n of s.ongoingTrials ?? []) trials.add(n);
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
  };
}

/**
 * The evidence standing of every card of a tool, keyed by card id, as plain JSON. Pass the decision model for a tool
 * compiled from one (its cards are the model's options); leave it out for a hand-written tool, whose cards reach the
 * graph through its consumers. A card no consumer names gets an empty record: it is not yet traced, and says so.
 */
export function buildCardEvidenceMeta(graph: ArgumentGraph, toolId: string, cardIds: readonly string[], model?: DecisionModel): Record<string, CardEvidenceMeta> {
  const refs = cardClaims(graph, toolId, model);
  return Object.fromEntries(cardIds.map(card => [card, cardMeta(graph, toolId, card, refs.get(card) ?? [], Boolean(model))]));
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
    const set = q.options.find(o => o.value === a[q.id])?.set;
    if (set) for (const [d, v] of Object.entries(set)) (s as Record<string, unknown>)[d] = [...(v as readonly string[])];
  }
  return s;
}

export const priorDrugsFor = (questions: readonly CompiledQuestion[], a: Answers): string[] =>
  [...new Set(questions.flatMap(q => q.options.find(o => o.value === a[q.id])?.drugs ?? []))];

/**
 * Whether the drugs given before meet an option's prerequisites, read as `validatePlan` reads them: each required
 * drug given, or a drug given that carries it (an antibody-drug conjugate named for its antibody).
 */
export const priorsMet = (option: DecisionOption, prior: readonly string[]) =>
  option.requiresPrior.every(req => prior.includes(req) || prior.some(p => p.startsWith(`${req}-`)));

const TIER_WORD: Record<GradeTier, string> = { high: "high", moderate: "moderate", low: "low", "very-low": "very low", untested: "not graded" };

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
    quotes.push({ ...q.quote, grade: `${role === "for" ? "For" : "Against"}: ${TIER_WORD[graph.gradeClaim(id).tier]} certainty` });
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
  config.questions.forEach((q, qi) => {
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
  const labelOf = (d: Dimension): number => {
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
      const e = openEligibilityOf(patient, optionSituations(o), graph.cancerParents);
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
  const relation = (branch: Situation, patient: Situation, dims: readonly Dimension[]): "m" | "d" | "o" => {
    let open = false;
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
    branches: optionSituations(o).flatMap(b => {
      const cancer = cancerRelation(b.cancer, model.situation.cancer, graph.cancerParents);
      if (cancer !== "match" && cancer !== "narrower") return [];
      const fixed: number[] = [];
      for (const d of fixedDims) {
        if (!b[d]) continue;
        const r = dimensionRelation(b, model.situation, d);
        if (r === "differs") return [];
        if (r !== "match" && r !== "narrower") fixed.push(labelOf(d));
      }
      const rel = config.questions.map((q, qi) => q.options.map(ans => relation(b, situationFor(model, [q], { [q.id]: ans.value }), asked[qi])).join("")).join("");
      return [{ rel, fixed: [...new Set(fixed)] }];
    }),
  }));

  // The gap card exists only when some combination of answers reaches it.
  const combos = config.questions.reduce<Answers[]>((all, q) => all.flatMap(a => q.options.map(o => ({ ...a, [q.id]: o.value }))), [{}]);
  const reachesGap = combos.some(a => evaluate(a).ids.length === 0);
  if (reachesGap) cards.push(gapCard(model));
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
