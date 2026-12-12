/**
 * The part of a decision aid that is safe to send to the browser: the types, the tone of a card, a few pure helpers,
 * and the compact form the server hands the interactive view.
 *
 * `src/lib/decision-tools.ts` is the registry and is server-only, because sixteen of its tools are compiled from the
 * argument graph (`src/lib/reasoning/decision-compiler.ts`), and the graph reaches the corpus and every publication
 * result. A "use client" file imports this module, never the registry: `src/lib/client-bundle.test.ts` fails the
 * build if a client component reaches the corpus. The server page calls `clientTool` and `buildCardEvidenceMeta`, and
 * passes their plain JSON as props.
 */

export type ToolSource = { label: string; url: string };

/** A verbatim statement, with where it was read and (for guidelines) the grade the authors attached to it. */
export type ToolQuote = { text: string; source: ToolSource; grade?: string };

export type ToolOption = { riskFeature?: boolean; value: string; label: string; hint?: string };

export type ToolIcon = "ruler" | "trend" | "shape" | "age" | "liver" | "globe" | "pain" | "layers" | "margin" | "vessel" | "bag" | "scalpel" | "watch" | "stop" | "talk" | "refer" | "info" | "scan" | "clock" | "flag" | "compass" | "polyp" | "question";

export type ToolInput = { unknownValue?: string; id: string; label: string; hint?: string; icon: ToolIcon; options: ToolOption[] };

/** The colour and glyph of a card: what kind of statement it is. */
export type ToolTone = "surgery" | "watch" | "stop" | "discuss" | "refer" | "info";

export type ToolLink = { label: string; href: string };

/** Clinical intent is separate from the visual tone. Compiled cards use model eligibility instead. */
export type ToolAction = "discharge" | "omit-treatment" | "operate" | "surveil" | "systemic" | "radiotherapy" | "refer" | "discuss" | "context" | "topical" | "supportive";

export type ToolCard = {
  action?: ToolAction;
  /** Additional graph claim quoted on this card outside the original consumer map. */
  supportingClaim?: string;
  /** Defaults to the decision itself. A separate subject, e.g. lymph nodes, can need a different action. */
  subject?: string;
  intensity?: "low" | "intensive";
  /** Card ids whose use this discussion explicitly qualifies. */
  qualifies?: string[];
  id: string;
  title: string;
  tone: ToolTone;
  /** The statements this card implements, word for word. At least one. */
  quotes: ToolQuote[];
  /** One plain line: what the statement means for the reader. */
  meaning: string;
  /** Questions this card adds to the list for the surgeon. */
  questions?: string[];
  /** Pages on OnCo that explain the words in the card. */
  links?: ToolLink[];
};

export type Answers = Record<string, string>;

/**
 * Whether a card shown for a set of answers applies outright, or may apply once something still unknown is known.
 * Hand-written tools only ever return cards that apply; a tool compiled from a decision model also returns the options
 * whose eligibility turns on an answer of "not known" or on a criterion the team assesses (`evaluateDecision`).
 */
export type CardStatus = { eligibility: "applies" | "undetermined"; /** What would decide it, in the reader's words. */ dependsOn: string[] };

/**
 * A compiled tool's eligibility rule, factorised so the browser can run it without the graph. For each option, each
 * of its branches (`appliesTo`) holds one character per answer of every question, in order: `m` the answer places the
 * reader inside the branch, `d` it contradicts the branch, `o` it leaves the branch's dimension open (the option then
 * depends on that question). `fixed` lists what the branch turns on that no question asks (indices into `labels`).
 * This is `eligibilityOf` evaluated one question at a time, which is exact because no two questions set the same
 * dimension; src/lib/reasoning/decision-compiler.test.ts checks it against the server's `decide` on every answer.
 */
export type EligibilityProgram = {
  /** What an option may depend on: every question's label, then each unasked criterion. */
  labels: string[];
  /** Per question, per answer: the drugs it says were given, and whether it leaves the history unknown. */
  answers: { drugs: string[]; priorUnknown: boolean }[][];
  options: { card: number; requiresPrior: string[]; branches: { rel: string; fixed: number[] }[] }[];
  /** The card shown when no option applies or may apply, if any combination of answers reaches it. */
  gapCard?: number;
};

/** What a compiled tool carries besides the fields every tool has. */
export type CompiledToolInfo = {
  /** The DecisionModel id in src/data/reasoning it was compiled from. */
  model: string;
  /** For a complete set of answers, the status of every card `decide` returns. */
  status: (a: Answers) => Record<string, CardStatus>;
  /** Patient dimensions the model distinguishes on that the aid does not ask, and why. */
  unasked: { dimension: string; label: string; reason: string }[];
  program: EligibilityProgram;
  /** The card that says no option in the model matches; it states the model's coverage and quotes nothing. */
  gapCard?: string;
  /**
   * Pairs of options (card ids) the model holds as alternatives that no claim in the graph compares head to head
   * (`compareOptions` reports them `incomparable`). The view names a pair when both cards apply to the reader's
   * answers, so two results from separate trials are not read as a ranking.
   */
  incomparable: [string, string][];
  /** How many complete sets of answers the aid has: the product of its questions' answer counts. */
  space: number;
  /**
   * For every card, one complete set of answers that shows it, found by the compiler's guided search and checked
   * against `decide`. This is how a card is known to be reachable when the answers are too many to enumerate.
   */
  witnesses: Record<string, Answers>;
};

export type DecisionTool = {
  id: string;
  cancerId: string;
  /** Records whose pages show a pill to this tool: the cancer, its subtypes, the terms it decides about. */
  entityIds: string[];
  title: string;
  /** For pills and the tools index. */
  short: string;
  lede: string;
  icon: ToolIcon;
  /** The guideline or consensus the tool implements. */
  guideline: ToolSource;
  /** Every source quoted anywhere in the tool, for the sources line. */
  sources: ToolSource[];
  inputs: ToolInput[];
  cards: ToolCard[];
  /** Card ids to show for a complete set of answers; the first is the headline. Pure. */
  decide: (a: Answers) => string[];
  /** Questions worth asking whatever the answers. */
  questions: string[];
  /** Caveats shown under every result. */
  notes: string[];
  links: ToolLink[];
  asOf: string;
  /** Set on a tool compiled from an argument-graph decision model; absent on a hand-written one. */
  compiled?: CompiledToolInfo;
};

export const toolRoute = (id: string) => `/tools/${id}/`;

export function toolCard(tool: Pick<DecisionTool, "cards">, id: string): ToolCard | undefined {
  return tool.cards.find((c) => c.id === id);
}

export function isComplete(tool: Pick<DecisionTool, "inputs">, a: Answers): boolean {
  return tool.inputs.every((i) => i.options.some((o) => o.value === a[i.id]));
}

/** How many complete sets of answers a tool has. */
export const answerSpace = (tool: Pick<DecisionTool, "inputs">): number => tool.inputs.reduce((n, i) => n * i.options.length, 1);

/**
 * Above this many complete sets of answers, `enumerateAnswers` refuses rather than build the list: an aid compiled
 * from a model with many dimensions can reach millions. Walk such an aid with `answerAt` and its witnesses instead.
 */
export const ENUMERATION_LIMIT = 100_000;

/** Every complete set of answers, for tests and for the printed algorithm. */
export function enumerateAnswers(tool: Pick<DecisionTool, "inputs">): Answers[] {
  const space = answerSpace(tool);
  if (space > ENUMERATION_LIMIT) throw new Error(`${space} combinations of answers is more than ${ENUMERATION_LIMIT} to enumerate; sample them with answerAt`);
  let out: Answers[] = [{}];
  for (const i of tool.inputs) out = out.flatMap((a) => i.options.map((o) => ({ ...a, [i.id]: o.value })));
  return out;
}

/**
 * The position of a complete set of answers in `enumerateAnswers` order: the inputs read as the digits of a
 * mixed-radix number, the first input most significant. Undefined when the answers are incomplete.
 */
export function answerIndex(tool: Pick<DecisionTool, "inputs">, a: Answers): number | undefined {
  let index = 0;
  for (const i of tool.inputs) {
    const k = i.options.findIndex((o) => o.value === a[i.id]);
    if (k < 0) return undefined;
    index = index * i.options.length + k;
  }
  return index;
}

/** The complete set of answers at a position in `enumerateAnswers` order, the inverse of `answerIndex`. */
export function answerAt(tool: Pick<DecisionTool, "inputs">, index: number): Answers {
  const a: Answers = {};
  for (let q = tool.inputs.length - 1; q >= 0; q--) {
    const n = tool.inputs[q].options.length;
    a[tool.inputs[q].id] = tool.inputs[q].options[index % n].value;
    index = Math.floor(index / n);
  }
  return a;
}

/** Every https URL a tool cites, deduplicated. */
export function toolUrls(tool: Pick<DecisionTool, "guideline" | "sources" | "cards">): string[] {
  const urls = new Set<string>();
  urls.add(tool.guideline.url);
  for (const s of tool.sources) urls.add(s.url);
  for (const c of tool.cards) for (const q of c.quotes) urls.add(q.source.url);
  return [...urls];
}

/**
 * A tool as the browser receives it: everything but `decide`. A hand-written tool's `decide` is replaced by its result
 * for every complete set of answers: `rows` holds each distinct result once, as card indices, and
 * `table[answerIndex(answers)]` is the row for those answers. A compiled tool carries its eligibility program instead.
 */
export type ClientTool = Omit<DecisionTool, "decide" | "compiled"> & {
  compiled?: { model: string; unasked: CompiledToolInfo["unasked"]; gapCard?: string; incomparable: CompiledToolInfo["incomparable"] };
  logic: { kind: "table"; rows: number[][]; table: number[] } | ({ kind: "program" } & EligibilityProgram);
};

export type DecidedCard = { card: ToolCard; status: CardStatus };

const APPLIES: CardStatus = { eligibility: "applies", dependsOn: [] };

/** Whether the drugs given meet a prerequisite list: each drug given, or a drug given that carries it (`validatePlan`). */
export const priorMet = (req: string, prior: readonly string[]) => prior.includes(req) || prior.some((p) => p.startsWith(`${req}-`));

/** Run a compiled tool's eligibility program for a complete set of answers: card index and status, in order. */
export function runProgram(program: EligibilityProgram, inputs: ToolInput[], a: Answers): { card: number; status: CardStatus }[] {
  const picked = inputs.map((q) => q.options.findIndex((o) => o.value === a[q.id]));
  if (picked.some((k) => k < 0)) return [];
  const offsets = inputs.map((_, i) => inputs.slice(0, i).reduce((n, q) => n + q.options.length, 0));
  const prior = [...new Set(picked.flatMap((k, q) => program.answers[q][k].drugs))];
  const unknownPrior = picked.map((k, q) => (program.answers[q][k].priorUnknown ? q : -1)).filter((q) => q >= 0);
  const applies: { card: number; status: CardStatus }[] = [];
  const maybe: { card: number; status: CardStatus }[] = [];
  for (const o of program.options) {
    let state: "ineligible" | "undetermined" | "applies" = "ineligible";
    const missing = new Set<number>();
    for (const b of o.branches) {
      let contradicted = false;
      const open: number[] = [];
      for (let q = 0; q < inputs.length; q++) {
        const r = b.rel[offsets[q] + picked[q]];
        if (r === "d") { contradicted = true; break; }
        if (r === "o") open.push(q);
      }
      if (contradicted) continue;
      open.push(...b.fixed);
      if (!open.length) { state = "applies"; break; }
      state = "undetermined";
      open.forEach((x) => missing.add(x));
    }
    if (state === "ineligible") continue;
    if (state === "applies") missing.clear();
    const lacking = o.requiresPrior.filter((req) => !priorMet(req, prior));
    if (lacking.length) {
      const could = lacking.map((req) => unknownPrior.find((q) => program.answers[q].some((x) => x.drugs.some((d) => d === req || d.startsWith(`${req}-`)))));
      if (could.some((q) => q === undefined)) continue;
      state = "undetermined";
      could.forEach((q) => missing.add(q!));
    }
    const dependsOn = [...missing].sort((x, y) => x - y).map((i) => program.labels[i]);
    (state === "applies" ? applies : maybe).push({ card: o.card, status: state === "applies" ? APPLIES : { eligibility: "undetermined", dependsOn } });
  }
  const out = [...applies, ...maybe];
  return out.length || program.gapCard === undefined ? out : [{ card: program.gapCard, status: APPLIES }];
}

/** The cards for a complete set of answers, from the table or the program the server sent. */
export function decideClient(tool: ClientTool, a: Answers): DecidedCard[] {
  if (tool.logic.kind === "program") return runProgram(tool.logic, tool.inputs, a).flatMap(({ card, status }) => (tool.cards[card] ? [{ card: tool.cards[card], status }] : []));
  const i = answerIndex(tool, a);
  if (i === undefined) return [];
  return (tool.logic.rows[tool.logic.table[i]] ?? []).flatMap((c) => (tool.cards[c] ? [{ card: tool.cards[c], status: APPLIES }] : []));
}

// ---------------------------------------------------------------------------------------------------------------------
// Evidence standing of a card, computed on the server from the argument graph (buildCardEvidenceMeta).
// ---------------------------------------------------------------------------------------------------------------------

export type CertaintyTier = "high" | "moderate" | "low" | "very-low" | "untested";

export type EvidenceClaim = {
  id: string;
  statement: string;
  kind: string;
  tier: CertaintyTier;
  /** What this claim does for the card: the card rests on it, it argues for or against the option, or it names an open question. */
  role: "card" | "for" | "against" | "open-question";
  /** Each step that lowered the claim's certainty, in plain words, then the ledger's own reason. */
  downgrades: { domain: string; steps: number; reason: string }[];
};

export type CardEvidenceMeta = {
  card: string;
  /**
   * The certainty shown on the card. A hand-written card is no more certain than the weakest graded claim it rests
   * on; a compiled option shows its strongest argument for, as `compareOptions` does. `untested` when nothing it rests
   * on is graded: a quoted guideline, a search, or no traced claim at all.
   */
  tier: CertaintyTier;
  tierRule: "weakest-claim" | "strongest-argument-for";
  claims: EvidenceClaim[];
  /** The numbers the card prints or the model behind it uses, by how well each is carried (`ArgumentGraph.inputStanding`). */
  inputs: { traceable: number; contested: number; unsourced: number; judgment: number };
  /** Stated doubts on the claims or figures under this card that nobody has answered yet. */
  defeaters: { id: string; kind: string; statement: string }[];
  papers: { pmid: string; doi?: string; url: string }[];
  /** Registered trials still running that could answer an open question under this card. */
  trials: { nctId: string; url: string }[];
  /**
   * Where to follow this card's lineage (card, claim, verbatim source span, PubMed) in the argument graph explorer:
   * the decision model the card comes from. Absent when the card is not traced to a model.
   */
  lineage?: string;
};

/**
 * The pairs of cards shown as applying that no claim compares head to head, in the order the cards are shown. Only a
 * compiled tool carries the pairs; a hand-written tool returns none.
 */
export function incomparableShown(tool: Pick<ClientTool, "compiled">, decided: readonly DecidedCard[]): [ToolCard, ToolCard][] {
  const pairs = tool.compiled?.incomparable ?? [];
  if (!pairs.length) return [];
  const applying = decided.filter((d) => d.status.eligibility === "applies").map((d) => d.card);
  const at = new Map(applying.map((c, i) => [c.id, i]));
  return pairs
    .filter(([a, b]) => at.has(a) && at.has(b))
    .map(([a, b]) => (at.get(a)! < at.get(b)! ? [applying[at.get(a)!], applying[at.get(b)!]] : [applying[at.get(b)!], applying[at.get(a)!]]) as [ToolCard, ToolCard])
    .sort((x, y) => at.get(x[0].id)! - at.get(y[0].id)! || at.get(x[1].id)! - at.get(y[1].id)!);
}

export const TIER_LABEL: Record<CertaintyTier, string> = { high: "High", moderate: "Moderate", low: "Low", "very-low": "Very low", untested: "Not graded" };

export const TIER_CLASS: Record<CertaintyTier, string> = {
  high: "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-900",
  moderate: "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-900/40 dark:text-sky-100 dark:border-sky-900",
  low: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-900",
  "very-low": "bg-rose-100 text-rose-900 border-rose-200 dark:bg-rose-900/40 dark:text-rose-100 dark:border-rose-900",
  untested: "bg-foreground/5 text-muted border-border",
};

export const TONE_LABEL: Record<ToolTone, string> = {
  surgery: "Operation recommended",
  watch: "Follow-up scans",
  stop: "No follow-up needed",
  discuss: "For discussion",
  refer: "Specialist referral",
  info: "Context",
};

export const TONE_ICON: Record<ToolTone, ToolIcon> = { surgery: "scalpel", watch: "watch", stop: "stop", discuss: "talk", refer: "refer", info: "info" };

/** Light-theme card and pill classes for each tone (accent pink for the operative decisions). */
export const TONE_CLASS: Record<ToolTone, { card: string; pill: string }> = {
  surgery: { card: "border-accent/40 bg-accent-soft/40", pill: "bg-accent-soft text-accent border-accent/40" },
  watch: { card: "border-amber-200 bg-amber-50/60 dark:border-amber-900 dark:bg-amber-950/20", pill: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-900" },
  stop: { card: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900 dark:bg-emerald-950/20", pill: "bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-900" },
  discuss: { card: "border-sky-200 bg-sky-50/60 dark:border-sky-900 dark:bg-sky-950/20", pill: "bg-sky-100 text-sky-900 border-sky-200 dark:bg-sky-900/40 dark:text-sky-100 dark:border-sky-900" },
  refer: { card: "border-violet-200 bg-violet-50/60 dark:border-violet-900 dark:bg-violet-950/20", pill: "bg-violet-100 text-violet-900 border-violet-200 dark:bg-violet-900/40 dark:text-violet-100 dark:border-violet-900" },
  info: { card: "border-border bg-card", pill: "bg-foreground/5 text-muted border-border" },
};
