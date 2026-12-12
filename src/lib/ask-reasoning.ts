/**
 * Ask OnCo's structured reasoning layer: what the argument graph (src/lib/reasoning) says about the drugs, trials and
 * cancers a question names, shown beside the rule-built answer and never in place of it.
 *
 * The graph itself never reaches the browser. `src/lib/reasoning/ask-reasoning-build.ts` distils it, on the server or
 * at build time, into a `ReasoningAskIndex`: claims with their computed GRADE tier, the downgrades that reached it,
 * open defeaters, the latest data cut and ongoing registry trials; every pair of options in every decision model with
 * the verdict on whether any claim compares them head to head; and the lookup terms for matching a question. This file
 * holds the types and the matcher only, so it is pure and browser-safe, imports nothing at run time, and costs nothing
 * for a page that never loads an index.
 *
 * The matcher is built to say nothing rather than say something doubtful. It fires only on a named trial, on two named
 * drugs, or on one named drug that the claim itself gives, together with a named cancer and a word that says what is
 * being asked of the evidence (an endpoint, a setting, a population, a further word the claim shares); a question about
 * definitions, approvals, cost, people, companies or journals is never matched. A claim restricted to one phase of
 * treatment is not shown for a question about another: a metastatic claim never answers a question about early disease,
 * pregnancy or fertility, a residual-disease claim never answers one about pathologic complete response or the
 * neoadjuvant backbone, and a pair of options from two phases is not a choice between them unless the question asks
 * about a sequence. Names are matched on whole tokens
 * (`imid` can never match inside `pyrimidine`), longest name first, so `trastuzumab emtansine` is one drug and not
 * `trastuzumab` followed by a stray word.
 */

export type ReasoningTier = "high" | "moderate" | "low" | "very-low" | "untested";
export type ReasoningKind = "effect" | "absence" | "safety" | "rate" | "prognosis" | "translation";

/** One step of a claim's GRADE ledger that lowered it or is still open. */
export type ReasoningDowngrade = { domain: string; steps: number; reason: string; status?: "open" | "residual" };
export type ReasoningDefeater = { id: string; statement: string };

export type ReasoningClaim = {
  id: string;
  /** Corpus cancer id the claim speaks for (`breast-cancer`, `nsclc`). */
  cancer: string;
  /** Receptor groups the claim is restricted to, when it is. */
  receptor?: string[];
  /** Phases of treatment the claim is restricted to (adjuvant, metastatic first line), when it is. */
  phase?: string[];
  /** Corpus drug ids the claim names: its interventions and comparators, and the drugs its statement mentions. */
  drugs: string[];
  /** The drugs the claim itself gives or compares, when that is fewer than `drugs` (the rest are only mentioned in its statement). */
  core?: string[];
  /** Evidence lines the claim rests on: a tie-break between claims of one trial. */
  lines: number;
  /** Corpus trial ids whose results the claim cites. */
  trials: string[];
  kind: ReasoningKind;
  statement: string;
  tier: ReasoningTier;
  /** The ledger entries that lowered the tier, or are open; a claim with none has nothing to show. */
  downgrades: ReasoningDowngrade[];
  /** Stated defeaters still open on the claim or on a claim it rests on. */
  openDefeaters: ReasoningDefeater[];
  /** Doubts the program found itself that nobody has answered or accepted. */
  openDoubts: number;
  /** Independent cohorts behind the supporting lines. */
  cohorts: number;
  /** The newest cut of the results the claim cites that replaced earlier cuts (see `supersessions`), and the paper of every newest cut. */
  heads: string[];
  headPmids: string[];
  /** Absence claims that name a drug this claim gives, from the options that cite it: questions the evidence leaves open. */
  openQuestions: string[];
  /** Ongoing ClinicalTrials.gov ids from the claim's own searches and from its open questions. */
  ongoingTrials: string[];
  /** For an absence claim: where it looked, when, and how many records came back. */
  searches?: Array<{ registry: string; on: string; found: number }>;
  endpoints: string[];
  /** Set only when the claim cites a result that a later cut has replaced. */
  supersededNote?: string;
};

export type ReasoningComparison = {
  /** The decision model; its title is `names[modelId]`. */
  modelId: string;
  cancer: string;
  receptor?: string[];
  phase?: string[];
  /** The drugs each side gives, as corpus ids, and the option labels the model uses. */
  drugsA: string[];
  drugsB: string[];
  labelA: string;
  labelB: string;
  /** head-to-head: an effect claim compares one side's interventions with the other's. incomparable: none does. */
  relation: "head-to-head" | "incomparable";
  headToHeadClaims: string[];
  /** The model declares the two sides exclusive, or one requires the other to come first. */
  conflicts: boolean;
  /** Claims recording that no trial has tested the two together or one after the other. */
  untestedWarning?: { claims: string[] };
  /** Set when the two options apply in different phases of treatment (adjuvant against first-line): a sequence, not a choice. */
  crossPhase?: true;
  /** Claims that measured harms of the two given together. */
  safetyClaims?: string[];
};

export type ReasoningSupersession = {
  trialId: string;
  headResultId: string;
  headPmid: string;
  headYear?: number;
  earlierCount: number;
  headline: string;
};

/** One headline result of a trial at its latest data cut (src/lib/reasoning/trial-outcomes.ts). */
export type ReasoningOutcomeCut = {
  endpoint: string;
  /** The figure as the result holds it: "HR 0.52 (95% CI 0.39 to 0.71)". */
  figure: string;
  pmid: string;
  year?: number;
  doi?: string;
  /** The earlier cuts this one replaced, nearest first, as "HR 0.49 (95.03% CI 0.34 to 0.7), 2023". */
  replaces?: string[];
};
export type ReasoningTrialOutcome = {
  cuts: ReasoningOutcomeCut[];
  /** Figures the trial record's own summary still prints from a replaced cut, with the index in `cuts` of the cut that replaced it. */
  stale?: Array<{ figure: number; year?: number; head: number }>;
};

/**
 * A lookup term: normalised phrase, what it names, the id, and for a trial name written as one lower-case word, how
 * strongly to trust it (1: a coined name such as olympia; 2: an ordinary English word such as idea) and its spelling.
 */
export type ReasoningTerm = [phrase: string, kind: "drug" | "trial" | "cancer" | "class", id: string, weak?: 1 | 2, spelling?: string];

/** The id of every cancer the graph does not model: a term for it says "some other cancer" and nothing more. */
export const OTHER_CANCER = "~";

export type ReasoningAskIndex = {
  version: 1;
  built?: string;
  terms: ReasoningTerm[];
  /** Display names for every drug, trial and cancer id the index mentions, and the title of every decision model. */
  names: Record<string, string>;
  /** Drug classes (technologies) and the drug ids in each. */
  classes: Record<string, string[]>;
  claims: ReasoningClaim[];
  comparisons: ReasoningComparison[];
  supersessions: ReasoningSupersession[];
  /** Trials whose headline result a later data cut replaced, by corpus trial id. Absent from an index built before it existed. */
  outcomes?: Record<string, ReasoningTrialOutcome>;
};

/** What the question matched, and what the graph says about it. */
export type ReasoningCard = {
  /** latest-cut: Ask named a trial the claims do not reach, and the card shows only its headline result at the latest cut. */
  basis: "comparison" | "standing" | "absence" | "latest-cut";
  matched: { drugs: string[]; trials: string[]; cancers: string[] };
  /** Display names for every id in the card. */
  names: Record<string, string>;
  claims: ReasoningClaim[];
  /** Absence claims the shown claims leave open, and what the registries held when they were written. */
  questions: ReasoningClaim[];
  comparison?: ReasoningComparison;
  /**
   * When no claim compares the two sides, the strongest claim about each side on its own, in the comparison's setting:
   * evidence for each option from separate trials, shown as such and never as a comparison.
   */
  optionClaims?: ReasoningClaim[];
  /** The same drugs compared in other decision models (another setting). */
  otherComparisons?: ReasoningComparison[];
  openDefeaters: ReasoningDefeater[];
  ongoingTrials: string[];
  supersessionNote?: string;
  /**
   * The headline result at its latest cut of each trial the card is about whose result a later cut replaced, and, when
   * OnCo's own summary of the trial still prints an earlier cut's figure, the sentence that says so.
   */
  outcomes?: Array<ReasoningTrialOutcome & { trialId: string; updatedNote?: string }>;
};

export const REASONING_INDEX_URL = "/api/v1/ask-reasoning.json";

/** Questions of these kinds are about a record, not about evidence; the reasoning card stays out of them. */
const SKIP_INTENTS = new Set(["define", "approval", "regional-approvals", "mechanism", "who", "investors", "companies", "roadmap", "journals", "cost"]);

/** The most claims, and the most other settings, one card shows. */
export const CARD_CLAIMS = 3;
const CARD_SETTINGS = 2;

/* ------------------------------------------------------------------ text */

/**
 * Lower case, `+` after a word read as "positive" (`HER2+`), everything that is not a letter or digit as a space.
 * Both the question and every lookup term pass through here, so a hyphen, a slash or a capital never decides a match.
 */
export function normalise(text: string): string {
  return text.toLowerCase().replace(/(\w)\+/g, "$1 positive ").replace(/[^a-z0-9]+/g, " ").trim();
}
export const tokensOf = (text: string): string[] => { const n = normalise(text); return n ? n.split(" ") : []; };

const STOP = new Set(("a an and are as at be by can do does for from has have how i in is it its of on or that the there this to was what when where which who why will with without would " +
  "about after any before between compared compare comparison effect evidence found give given if into more most no not other over than then they trial trials study studies versus vs whether you your " +
  "cancer cancers patient patients people treatment treated treating therapy therapies drug drugs result results data outcome outcomes").split(" "));

const singular = (t: string) => (t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t);

type PreparedTerm = { tokens: string[]; kind: ReasoningTerm[1]; id: string; weak: 0 | 1 | 2; spelling?: string };
type Prepared = {
  terms: Array<PreparedTerm>;
  vocab: Map<string, ReasoningTerm[1]>;
  claimTokens: Map<string, Set<string>>;
  byId: Map<string, ReasoningClaim>;
  superByHead: Map<string, ReasoningSupersession>;
};
const prepared = new WeakMap<ReasoningAskIndex, Prepared>();

function prepare(index: ReasoningAskIndex): Prepared {
  let p = prepared.get(index);
  if (p) return p;
  const terms = preparedTerms(index.terms);
  const vocab = new Map<string, ReasoningTerm[1]>();
  for (const t of terms) vocab.set(`${t.kind}:${t.id}`, t.kind);
  const claimTokens = new Map<string, Set<string>>();
  for (const c of index.claims) claimTokens.set(c.id, new Set(tokensOf(`${c.statement} ${c.id}`).filter((t) => !STOP.has(t)).map(singular)));
  p = { terms, vocab, claimTokens, byId: new Map(index.claims.map((c) => [c.id, c])), superByHead: new Map(index.supersessions.map((s) => [s.headResultId, s])) };
  prepared.set(index, p);
  return p;
}

export type TermHit = { kind: ReasoningTerm[1]; id: string; at: number; len: number; weak: 0 | 1 | 2; spelling?: string };

/**
 * Every term found in a token list, longest first, each token used once: a longer name hides the shorter names inside
 * it. The last token of a term may carry a plural `s` in the text (`ADCs`).
 */
export function scanTerms(tokens: readonly string[], terms: ReadonlyArray<PreparedTerm>, used: boolean[] = new Array(tokens.length).fill(false)): TermHit[] {
  const hits: TermHit[] = [];
  for (const t of terms) {
    const n = t.tokens.length;
    for (let i = 0; i + n <= tokens.length; i++) {
      let ok = true;
      for (let j = 0; j < n && ok; j++) {
        if (used[i + j]) { ok = false; break; }
        const q = tokens[i + j], w = t.tokens[j];
        if (q !== w && !(j === n - 1 && q === `${w}s`)) ok = false;
      }
      if (!ok) continue;
      for (let j = 0; j < n; j++) used[i + j] = true;
      hits.push({ kind: t.kind, id: t.id, at: i, len: n, weak: t.weak, spelling: t.spelling });
    }
  }
  return hits;
}

/** Terms prepared for `scanTerms` from the raw index rows (the builder uses this on claim statements). */
export function preparedTerms(rows: readonly ReasoningTerm[]): PreparedTerm[] {
  return rows.map(([phrase, kind, id, weak, spelling]): PreparedTerm => ({ tokens: phrase.split(" "), kind, id, weak: weak ?? 0, spelling }))
    .sort((a, b) => b.tokens.length - a.tokens.length || b.tokens.join(" ").length - a.tokens.join(" ").length);
}

/* ------------------------------------------------------------------ cues */

/** Receptor groups a question can name. Only those stated outright: "HER2 breast cancer" names none. */
const RECEPTOR_PHRASES: Array<[string, string]> = [
  ["tnbc", "triple-negative"], ["triple negative", "triple-negative"], ["her2 positive", "her2-positive"],
  ["hr positive", "hr-positive-her2-negative"], ["hormone receptor positive", "hr-positive-her2-negative"], ["hormone positive", "hr-positive-her2-negative"], ["er positive", "hr-positive-her2-negative"],
];
/** Phrases that place a question in a phase of treatment. A claim restricted to another phase is not about the question. */
const FIRST_LINE = ["first line", "1l", "frontline", "front line"];
const LATER_LINE = ["second line", "later line", "third line", "2l", "previously treated", "pretreated", "after progression"];
const METASTATIC = ["metastatic", "advanced", "stage iv"];
const ADJUVANT = ["adjuvant", "resected", "after surgery", "residual disease"];
/** Early, curable disease, and life after it: a claim restricted to metastatic disease does not speak to these. */
const EARLY = ["early", "early stage", "curative", "curable", "operable", "resectable", "localised", "localized", "survivor", "survivors", "survivorship"];
const EARLY_LIFE = /\b(?:pregnan\w*|fertility|fertile|conceiv\w*|breastfeed\w*|contracept\w*)\b/;
const NEOADJUVANT = ["neoadjuvant", "preoperative", "pre operative", "before surgery"];
const PCR = ["pcr", "pathologic complete response", "pathological complete response"];
const RESIDUAL = ["residual", "no pcr", "without pcr", "non pcr", "not achieve", "did not achieve"];
/** The neoadjuvant chemotherapy backbone: a question about it is not about what follows residual disease. */
const BACKBONE = ["carboplatin", "anthracycline", "doxorubicin", "epirubicin"];
/** Words that place a question about an evidence base on a population, rather than only naming a drug and a cancer. */
const POPULATION_CUE = /\b(?:older|elderly|aged|younger|young|frail|fit|unfit|ineligible|eligible)\b/;
const SAFETY_CUE = /\b(?:safe|safely|safety|side effects?|toxicit\w*|harms?|adverse)\b/;
const HARM_WORDS = new Set(["safe", "safely", "safety", "side", "effect", "toxicity", "toxicitie", "harm", "adverse", "event", "watch", "risk"]);
/** What a question must say before a pair of options from two phases of treatment is read as the sequence it is. */
const EXPLICIT_SEQUENCE = /\b(?:after|sequenc\w*|then|followed by|relaps\w*)\b/;
const ENDPOINT_PHRASES: Array<[string, string[]]> = [
  ["overall survival", ["overall-survival"]], ["os", ["overall-survival"]],
  ["progression free survival", ["progression-free-survival"]], ["pfs", ["progression-free-survival"]],
  ["invasive disease free survival", ["invasive-disease-free-survival"]], ["idfs", ["invasive-disease-free-survival"]],
  ["disease free survival", ["disease-free-survival", "invasive-disease-free-survival"]], ["dfs", ["disease-free-survival", "invasive-disease-free-survival"]],
  ["event free survival", ["event-free-survival"]], ["efs", ["event-free-survival"]],
  ["recurrence free survival", ["recurrence-free-survival"]], ["pathologic complete response", ["pathologic-complete-response"]], ["pcr", ["pathologic-complete-response"]],
  ["adverse events", ["adverse-event"]], ["side effects", ["adverse-event"]], ["toxicity", ["adverse-event"]], ["safety", ["adverse-event"]],
];
const ABSENCE_CUE = /\b(?:is there|are there|any trials?|any stud(?:y|ies)|any evidence|any rcts?|has any|have any|trial of|trials of|been tested|been studied|ever been|head to head|untested|no trial|no evidence|exist)\b/;
/** What a question about two named drugs must say to be read as a question about evidence, unless Ask already read it as one. */
const EVIDENCE_CUE = /\b(?:vs|versus|compar\w*|head to head|better|best|beat|beats|outperform\w*|superior|inferior|trials?|evidence|surviv\w*|benefit\w*|effective\w*|efficacy|work|works|sequenc\w*|order|combin\w*|together|after|then|instead|switch\w*|follow\w*|plus|alongside)\b/;
const EVIDENCE_INTENTS = new Set(["compare", "results", "trials", "evidence"]);
const SEQUENCE_CUE = /\b(?:after|following|then|before|sequenc\w*|order|switch\w*|next|combined?|combination|together|plus|alongside)\b/;

const endpointHintsIn = (tokens: readonly string[]) => ENDPOINT_PHRASES.some(([phrase]) => phraseAt(tokens, phrase).length > 0);
const phraseAt = (tokens: readonly string[], phrase: string): number[] => {
  const p = phrase.split(" "); const out: number[] = [];
  for (let i = 0; i + p.length <= tokens.length; i++) if (p.every((w, j) => tokens[i + j] === w)) out.push(i);
  return out;
};

/* ------------------------------------------------------------------ the matcher */

const unique = <T,>(xs: readonly T[]): T[] => [...new Set(xs)];

/** Whether the two sides of a comparison give the drugs the question named, one side each, and nothing is named twice. */
function splitsDrugs(c: ReasoningComparison, drugs: readonly string[]): boolean {
  const a = drugs.filter((d) => c.drugsA.includes(d)), b = drugs.filter((d) => c.drugsB.includes(d));
  return a.length > 0 && b.length > 0 && !a.some((d) => b.includes(d)) && a.length + b.length === drugs.length;
}

/**
 * What the argument graph says about a question, or undefined when the question does not name something it models.
 *
 * `namedIds` are the records the question itself named (Ask's own name resolution); a drug among them is trusted as a
 * drug mention. Trials come only from this index's own names, because Ask resolves a word like "TNBC" to a trial record
 * and a card must not follow it there. `opts.intent` is Ask's reading of the question; a question about what something
 * is, whether it is approved, what it costs or who makes it gets no card.
 */
export function matchReasoningForQuestion(question: string, namedIds: readonly string[], index: ReasoningAskIndex, opts: { intent?: string } = {}): ReasoningCard | undefined {
  if (opts.intent && SKIP_INTENTS.has(opts.intent)) return undefined;
  if (!index.claims.length) return undefined;
  const p = prepare(index);
  const text = normalise(question);
  const tokens = text ? text.split(" ") : [];
  if (!tokens.length) return undefined;

  const used = new Array<boolean>(tokens.length).fill(false);
  const hits = scanTerms(tokens, p.terms, used);
  const drugs = new Set(hits.filter((h) => h.kind === "drug").map((h) => h.id));
  for (const id of namedIds) if (p.vocab.get(`drug:${id}`) === "drug") drugs.add(id);
  const cancers = new Set(hits.filter((h) => h.kind === "cancer").map((h) => h.id));
  const classes = new Set(hits.filter((h) => h.kind === "class").map((h) => h.id));

  // A trial named by one lower-case word counts only when it is written as the trial is (OlympiA, KATHERINE), when a drug
  // or cancer of its own claims stands in the question too, or, for a coined name and not an ordinary word, when the
  // question says what it is asking of a trial (an endpoint, "survival", "results"). Ask's own resolution is not enough:
  // it reads "idea" as the IDEA collaboration.
  const clinicalCue = /\b(?:trials?|stud(?:y|ies)|surviv\w*|hazard|benefit\w*|results?|efficacy|outcomes?|toxicity|safety)\b/.test(text);
  const trialHits = hits.filter((h) => h.kind === "trial");
  const trials = new Set<string>();
  for (const h of trialHits) {
    if (!h.weak) { trials.add(h.id); continue; }
    const verbatim = !!h.spelling && /[A-Z]/.test(h.spelling.slice(1)) && new RegExp(`(^|[^A-Za-z0-9])${h.spelling.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^A-Za-z0-9])`).test(question);
    const own = index.claims.filter((c) => c.trials.includes(h.id));
    const corroborated = own.some((c) => c.drugs.some((d) => drugs.has(d)) || cancers.has(c.cancer));
    if (verbatim || corroborated || (h.weak === 1 && (clinicalCue || endpointHintsIn(tokens)))) trials.add(h.id);
  }
  const otherCancer = hits.some((h) => h.kind === "cancer" && h.id === OTHER_CANCER);
  cancers.delete(OTHER_CANCER);

  const receptors = new Set<string>();
  for (const [phrase, value] of RECEPTOR_PHRASES) if (phraseAt(tokens, phrase).length) receptors.add(value);
  const endpointHints = new Set<string>();
  for (const [phrase, ids] of ENDPOINT_PHRASES) if (phraseAt(tokens, phrase).length) ids.forEach((e) => endpointHints.add(e));
  const wantAbsence = ABSENCE_CUE.test(text);
  const sequence = SEQUENCE_CUE.test(text);

  const D = [...drugs], T = [...trials], C = [...cancers];
  if (!D.length && !T.length && !(classes.size && C.length)) return undefined;
  // A question about two drugs is read as one about evidence only when it says so, or Ask read it that way.
  if (!T.length && D.length >= 2 && !EVIDENCE_CUE.test(text) && !EVIDENCE_INTENTS.has(opts.intent ?? "")) return undefined;
  // A cancer the graph does not model, with no cancer it does: the drugs are being asked about somewhere else (melanoma).
  if (!T.length && otherCancer && !C.length) return undefined;

  const asks = (list: string[]) => list.some((p) => phraseAt(tokens, p).length > 0);
  const [first, later, metastatic, adjuvant] = [asks(FIRST_LINE), asks(LATER_LINE), asks(METASTATIC), asks(ADJUVANT)];
  const early = asks(EARLY) || EARLY_LIFE.test(text);
  const residual = asks(RESIDUAL);
  const pcr = asks(PCR);
  // "After neoadjuvant pembrolizumab" places a question after surgery; "neoadjuvant carboplatin" places it before.
  const neoadjuvant = NEOADJUVANT.some((p) => phraseAt(tokens, p).some((i) => !/^(?:after|following|post)$/.test(tokens[i - 1] ?? "")));
  const backbone = asks(BACKBONE) || drugs.has("carboplatin") || drugs.has("doxorubicin") || drugs.has("epirubicin");
  const postNeoadjuvantOnly = (phase?: readonly string[]) => !!phase && phase.length > 0 && phase.every((v) => v === "post-neoadjuvant");
  const phaseOk = (phase?: readonly string[]) => {
    if (!phase) return true;
    if (first && !later && !phase.some((v) => /first-line/.test(v))) return false;
    if (later && !first && !phase.some((v) => /later-line/.test(v))) return false;
    if (metastatic && !adjuvant && !phase.some((v) => /metastatic|advanced/.test(v))) return false;
    if (adjuvant && !metastatic && !phase.some((v) => /adjuvant/.test(v) && v !== "neoadjuvant")) return false;
    // Early disease, pregnancy or fertility: a claim that holds only in metastatic disease is about other people.
    if ((early || adjuvant || neoadjuvant || pcr) && !metastatic && phase.every((v) => /metastatic|advanced/.test(v))) return false;
    // Before surgery: a claim that holds only after it is about another decision.
    if (neoadjuvant && !residual && !adjuvant && !phase.includes("neoadjuvant")) return false;
    return true;
  };
  // Pathologic complete response, or the neoadjuvant backbone, is not the residual-disease question that follows it.
  const strataOk = (c: ReasoningClaim) => {
    if (residual) return true;
    const aboutPcr = /complete response|\bpcr\b/i.test(c.statement);
    if (pcr && !aboutPcr && (postNeoadjuvantOnly(c.phase) || /\bresidual\b/i.test(c.statement))) return false;
    if (!adjuvant && backbone && postNeoadjuvantOnly(c.phase)) return false;
    return true;
  };
  const receptorOk = (r?: readonly string[]) => !r || !receptors.size || r.some((x) => receptors.has(x));
  const cancerOk = (c: string) => !C.length || cancers.has(c);

  // Words the question adds beyond the names it used: what separates the adjuvant claim from the first-line one.
  const content = new Set(tokens.filter((t, i) => !used[i] && !STOP.has(t) && t.length > 2).map(singular).map((t) => (t === "elderly" ? "older" : t)));
  const overlap = (c: ReasoningClaim) => { const ct = p.claimTokens.get(c.id)!; let n = 0; for (const t of content) if (ct.has(t)) n++; return Math.min(n, 3); };
  // A shared word that is not itself a word for harms: "radiotherapy" in "is olaparib safe with radiotherapy", not "side effects".
  const specificOverlap = (c: ReasoningClaim) => { const ct = p.claimTokens.get(c.id)!; let n = 0; for (const t of content) if (!HARM_WORDS.has(t) && ct.has(t)) n++; return n; };
  const endpointMatch = (c: ReasoningClaim) => endpointHints.size > 0 && c.endpoints.some((e) => endpointHints.has(e));

  /* comparisons: two or more named drugs, one on each side of a pair of options */
  const rtCue = /\b(?:radiotherapy|radiation|irradiation|pmrt|boost|fractions?)\b/;
  const asksRt = rtCue.test(text);
  let comparisons: ReasoningComparison[] = [];
  if (D.length >= 2) {
    const bestPerModel = new Map<string, { c: ReasoningComparison; extra: number }>();
    for (const c of index.comparisons) {
      if (!cancerOk(c.cancer) || !receptorOk(c.receptor) || !phaseOk(c.phase) || !splitsDrugs(c, D)) continue;
      // Adjuvant nivolumab against first-line pembrolizumab with axitinib is a sequence, not a choice, unless asked as one.
      if (c.crossPhase && !EXPLICIT_SEQUENCE.test(text)) continue;
      const extra = c.drugsA.length + c.drugsB.length - D.length;
      const held = bestPerModel.get(c.modelId);
      const rank = (x: ReasoningComparison) => (x.relation === "head-to-head" ? 0 : 2) + (x.crossPhase ? 1 : 0);
      if (!held || rank(c) < rank(held.c) || (rank(c) === rank(held.c) && extra < held.extra)) bestPerModel.set(c.modelId, { c, extra });
    }
    const compScore = (x: { c: ReasoningComparison; extra: number }) => {
      const c = x.c;
      const meta = normalise(`${index.names[c.modelId] ?? ""} ${c.labelA} ${c.labelB}`);
      const isRtModel = rtCue.test(meta);
      const hasEvidence = c.headToHeadClaims.length > 0 || !!c.untestedWarning?.claims.length || !!c.safetyClaims?.length;
      let s = (c.relation === "head-to-head" ? 10 : 0) + (hasEvidence ? 3 : 0) + (c.receptor && receptors.size ? 2 : 0) - x.extra;
      if (isRtModel !== asksRt) s += isRtModel ? -4 : 0;
      else if (isRtModel && asksRt) s += 3;
      const metaTokens = new Set(meta.split(" ").filter((t) => !STOP.has(t)).map(singular));
      let ov = 0;
      for (const t of content) if (metaTokens.has(t)) ov++;
      return s + Math.min(ov, 3) * 0.5;
    };
    comparisons = [...bestPerModel.values()].sort((a, b) => compScore(b) - compScore(a) || a.extra - b.extra || a.c.modelId.localeCompare(b.c.modelId)).map((x) => x.c);
  }

  /* claims */
  const directClaims = new Set(comparisons.slice(0, 1 + CARD_SETTINGS).flatMap((c) => c.headToHeadClaims));
  type Scored = { c: ReasoningClaim; score: number };
  const scored: Scored[] = [];
  // What a question naming one drug and a cancer says it wants of the evidence, beyond the two names.
  const settingCue = first || later || metastatic || adjuvant || early || neoadjuvant || pcr || residual;
  const intentCue = clinicalCue || endpointHints.size > 0 || SAFETY_CUE.test(text) || POPULATION_CUE.test(text) || settingCue;
  const safetyAsked = SAFETY_CUE.test(text);
  for (const c of index.claims) {
    if (!cancerOk(c.cancer) || !receptorOk(c.receptor) || !phaseOk(c.phase) || !strataOk(c)) continue;
    const drugHits = D.filter((d) => c.drugs.includes(d)).length;
    const trialHit = T.some((t) => c.trials.includes(t));
    const allDrugs = D.length >= 2 && drugHits === D.length;
    const ov = overlap(c) + (endpointMatch(c) ? 1 : 0);
    let qualifies = false;
    if (trialHit) qualifies = true;
    else if (allDrugs) qualifies = true;
    else if (classes.size && C.length && (wantAbsence || sequence) && c.kind === "absence") qualifies = [...classes].some((k) => (index.classes[k] ?? []).filter((d) => c.drugs.includes(d)).length >= 2);
    else if (D.length === 1 && drugHits === 1 && (c.core ?? c.drugs).includes(D[0])) {
      // One drug the claim itself gives, in a named cancer: two further words the claim shares, or one together with a
      // word saying what is asked (an endpoint, survival, safety, a population), or a setting the claim is restricted to.
      // With no cancer named, only a question about safety reaches a claim about harms that shares its words
      // ("olaparib safe with radiotherapy").
      if (C.length) qualifies = ov >= 2 || (intentCue && (ov >= 1 || endpointMatch(c))) || (settingCue && !!c.phase?.length);
      else qualifies = safetyAsked && c.kind === "safety" && specificOverlap(c) >= 1;
    }
    if (!qualifies) continue;
    let score = (trialHit ? 6 : 0) + drugHits * 2 + (C.length ? 1.5 : 0) + ov + (c.receptor && receptors.size ? 1 : 0);
    // A claim about more drugs than the question named is about something else too.
    if (allDrugs) score -= 0.5 * Math.min(2, c.drugs.length - drugHits);
    // The claim that is the head-to-head comparison the pair resolved to.
    if (directClaims.has(c.id)) score += 4;
    // Giving or comparing the named drugs itself, not merely mentioning them; and, between claims of one trial, the one with more lines.
    const core = c.core ?? c.drugs;
    if (D.length >= 2 && D.every((d) => core.includes(d))) score += 1.5;
    score += Math.min(c.lines, 10) / 20;
    // A claim that names every drug asked about answers "has anyone compared or combined these": an absence of a trial or
    // a measure of the harms of giving them together is the direct answer, so it ranks above a claim about one of them.
    const combining = wantAbsence || sequence;
    if (c.kind === "absence") score += allDrugs ? (combining ? 3.5 : 2.5) : combining ? 2 : -0.5;
    else if (c.kind === "safety") score += allDrugs ? (combining ? 1 : 2) : 0;
    else if (c.kind === "effect") score += wantAbsence ? 0 : 0.5;
    if (endpointHints.size && c.endpoints.length && !endpointMatch(c)) score -= 2;
    scored.push({ c, score });
  }
  scored.sort((a, b) => b.score - a.score || a.c.id.localeCompare(b.c.id));
  // A question that names an endpoint gets the claims about it when there are any.
  const withEndpoint = scored.filter((s) => endpointMatch(s.c));
  const pool = endpointHints.size && withEndpoint.length ? withEndpoint : scored;
  const top = pool.length ? pool[0].score : 0;
  const claims = pool.filter((s) => s.score >= top - 3).slice(0, CARD_CLAIMS).map((s) => s.c);

  // A comparison no claim speaks to directly (or only an absence claim states no RCT exists) still shows what each side
  // rests on, from its own trials, in the comparison's setting. A comparison with nothing at all to show is dropped.
  let optionClaims: ReasoningClaim[] = [];
  if (comparisons.length && (!claims.length || claims.every((c) => c.kind === "absence"))) {
    const c0 = comparisons[0];
    const sameSetting = (c: ReasoningClaim) => c.cancer === c0.cancer && receptorOk(c.receptor) && phaseOk(c.phase) && strataOk(c)
      && (!c.phase || !c0.phase || c.phase.some((v) => c0.phase!.includes(v)));
    const bestFor = (mine: string[], theirs: string[]) => index.claims
      .filter((c) => sameSetting(c) && c.kind !== "absence" && mine.every((d) => (c.core ?? c.drugs).includes(d)) && !theirs.some((d) => c.drugs.includes(d)))
      .map((c) => ({ c, score: overlap(c) + (endpointMatch(c) ? 1 : 0) + (c.kind === "effect" ? 1 : 0) + (c.endpoints.includes("overall-survival") ? 0.5 : 0) + Math.min(c.lines, 10) / 20 - (c.drugs.length - mine.length) * 0.25 }))
      .sort((a, b) => b.score - a.score || a.c.id.localeCompare(b.c.id))[0]?.c;
    optionClaims = [bestFor(c0.drugsA, c0.drugsB), bestFor(c0.drugsB, c0.drugsA)].filter((c): c is ReasoningClaim => !!c);
    const verdict = c0.untestedWarning?.claims.length || c0.safetyClaims?.length || c0.headToHeadClaims.length;
    if (!optionClaims.length && !verdict) comparisons = [];
  }

  if (!claims.length && !comparisons.length) return undefined;

  const shown = unique([...D, ...claims.flatMap((c) => c.drugs.filter((d) => D.includes(d)))]);
  // The latest data cut of each trial the card is about whose headline result a later cut replaced.
  const outcomeTrials = unique([...T, ...claims.flatMap((c) => c.trials), ...optionClaims.flatMap((c) => c.trials)]).filter((t) => index.outcomes?.[t]).slice(0, CARD_SETTINGS + 1);
  const outcomes = outcomeTrials.map((trialId) => outcomeFor(index, trialId)!);

  const ids = unique([...shown, ...T, ...C, ...outcomeTrials, ...[...claims, ...optionClaims].flatMap((c) => [...c.drugs, ...c.trials, c.cancer]), ...comparisons.flatMap((c) => [...c.drugsA, ...c.drugsB, c.cancer])]);
  const names: Record<string, string> = {};
  for (const id of ids) if (index.names[id]) names[id] = index.names[id];

  const notes = unique(claims.flatMap((c) => [
    ...c.heads.slice(0, 2).map((h) => p.superByHead.get(h)).filter((x): x is ReasoningSupersession => !!x).map((x) => latestCut(x, index.names[x.trialId])),
    // A claim's note may hold several sentences; two claims citing the same earlier report say it once.
    ...(c.supersededNote ? c.supersededNote.split(/(?<=\.)\s+(?=Cites the )/) : []),
  ]));
  const basis: ReasoningCard["basis"] = comparisons.length ? "comparison" : claims.length && claims.every((c) => c.kind === "absence") ? "absence" : "standing";
  return {
    basis,
    matched: { drugs: shown, trials: T, cancers: C },
    names,
    claims,
    questions: claims.flatMap((c) => c.openQuestions).filter((id, i, a) => a.indexOf(id) === i && !claims.some((c) => c.id === id))
      .map((id) => p.byId.get(id)).filter((c): c is ReasoningClaim => !!c && phaseOk(c.phase) && strataOk(c) && receptorOk(c.receptor)).slice(0, 2),
    ...(comparisons.length ? { comparison: comparisons[0] } : {}),
    ...(optionClaims.length && comparisons.length ? { optionClaims } : {}),
    ...(comparisons.length > 1 ? { otherComparisons: comparisons.slice(1, 1 + CARD_SETTINGS) } : {}),
    openDefeaters: uniqueBy(claims.flatMap((c) => c.openDefeaters), (d) => d.id),
    ongoingTrials: unique([...claims.flatMap((c) => c.ongoingTrials), ...comparisons.slice(0, 1 + CARD_SETTINGS).flatMap((c) => c.untestedWarning?.claims ?? []).flatMap((id) => p.byId.get(id)?.ongoingTrials ?? [])]),
    ...(notes.length ? { supersessionNote: notes.join(" ") } : {}),
    ...(outcomes.length ? { outcomes } : {}),
  };
}

function outcomeFor(index: ReasoningAskIndex, trialId: string): NonNullable<ReasoningCard["outcomes"]>[number] | undefined {
  const o = index.outcomes?.[trialId];
  if (!o) return undefined;
  const note = updatedCutNote(o, index.names[trialId]);
  return { trialId, ...o, ...(note ? { updatedNote: note } : {}) };
}

/**
 * The card with the latest data cut of every trial Ask's answer is about added to it: `trialIds` are the trial records
 * the question named, as Ask resolved them. Ask's answer for a trial quotes the trial record's own summary, which can
 * trail a later cut (KATHERINE's 0.50, replaced by 0.54); the head cut is shown beside it, and the sentence saying the
 * summary is behind, whether or not the claims matched. A question Ask reads as a definition, an approval or a cost
 * gets nothing added, as it gets no card.
 */
export function withTrialOutcomes(card: ReasoningCard | undefined, trialIds: readonly string[], index: ReasoningAskIndex, opts: { intent?: string } = {}): ReasoningCard | undefined {
  if (opts.intent && SKIP_INTENTS.has(opts.intent)) return card;
  const have = new Set(card?.outcomes?.map((o) => o.trialId) ?? []);
  const add = unique(trialIds).filter((t) => !have.has(t)).map((t) => outcomeFor(index, t)).filter((o): o is NonNullable<typeof o> => !!o);
  if (!add.length) return card;
  const outcomes = [...(card?.outcomes ?? []), ...add].slice(0, CARD_SETTINGS + 1);
  const names = { ...(card?.names ?? {}) };
  for (const o of add) if (index.names[o.trialId]) names[o.trialId] = index.names[o.trialId];
  if (card) return { ...card, names, outcomes };
  return {
    basis: "latest-cut", matched: { drugs: [], trials: add.map((o) => o.trialId), cancers: [] }, names,
    claims: [], questions: [], openDefeaters: [], ongoingTrials: [], outcomes,
  };
}

/**
 * The sentence that says OnCo's own summary of a trial quotes a cut a later one replaced: the stale figure and its year,
 * and the latest figure with its year. Undefined when the summary prints nothing stale.
 */
export function updatedCutNote(o: ReasoningTrialOutcome, trialName?: string): string | undefined {
  if (!o.stale?.length) return undefined;
  const heads = unique(o.stale.map((x) => x.head));
  const parts = heads.map((h) => {
    const head = o.cuts[h];
    const old = o.stale!.filter((x) => x.head === h).map((x) => `${x.figure}${x.year ? ` (${x.year} report)` : ""}`);
    const latest = head ? `${head.endpoint.toLowerCase()} ${head.figure}${head.year ? ` in ${head.year}` : ""}` : "a later figure";
    return `${old.join(" and ")}, where the latest cut gives ${latest}`;
  });
  return `Updated data cut: OnCo's summary of ${trialName ?? "this trial"} still quotes ${parts.join("; and ")}.`;
}

/** The sentence that says which cut of a result is shown: the newest, with the paper and year, and how many earlier ones it replaces. */
export function latestCut(s: ReasoningSupersession, trialName?: string): string {
  const when = s.headYear ? `${s.headYear}, PMID ${s.headPmid}` : `PMID ${s.headPmid}`;
  return `Latest cut${trialName ? ` of ${trialName}` : ""} (${when}): ${s.headline}. ${s.earlierCount} earlier cut${s.earlierCount > 1 ? "s" : ""} of this estimate ${s.earlierCount > 1 ? "are" : "is"} replaced and not shown.`;
}

function uniqueBy<T>(xs: readonly T[], key: (x: T) => string): T[] {
  const seen = new Set<string>(); const out: T[] = [];
  for (const x of xs) { const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return out;
}

/* ------------------------------------------------------------------ browser loader */

let cache: Promise<ReasoningAskIndex | null> | null = null;

/**
 * Browser loader for the optional index. Null means absent or unavailable, and Ask answers exactly as it did before.
 * A missing build (404) is remembered; a failed load may be retried.
 */
export function loadReasoningAskIndex(): Promise<ReasoningAskIndex | null> {
  if (!cache) {
    cache = Promise.resolve().then(() => fetch(REASONING_INDEX_URL)).then(async (r) => {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Ask reasoning index HTTP ${r.status}`);
      const body = (await r.json()) as ReasoningAskIndex;
      return body?.version === 1 ? body : null;
    }).catch(() => { cache = null; return null; });
  }
  return cache;
}
