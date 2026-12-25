/**
 * Ask OnCo: grounded, cited answers assembled from record text and reviewed rows.
 *
 * There is no language model. The pipeline is: retrieve records (lexical and concept search, fused),
 * split their text into sentences, score each sentence against the question, and return the best few,
 * each carrying a citation. Quantitative answers may also format structured values from the same record.
 *
 * Pure and browser-safe. The retrieval step lives in the client component (it needs the search
 * indexes); this module turns retrieved records into an answer.
 */
import { approvalSentences } from "./approval-standing";
import type { Kind } from "./kinds";
import type { PaperResult } from "./paper-result";
import {
  asksForPaperResult, attributionConflict, expandRegistries, paperFigures, populationLabel, resultConflicts, resultWords,
  type PaperResultRegistries, type ResultRegistry,
} from "./ask-paper-results";
import { asksForSafety, safetyFigures } from "./ask-safety";
import { normaliseName } from "./search-rank";
import { regionFromQuestion } from "./ask-index";
import { fuseRanks, GENERIC_WORDS, tokenize } from "./semantic";
import { isScopedEvidenceField, scopedEvidencePassages, type ScopedFields } from "./scoped-evidence-text";

export type Passage = { text: string; field: string };
/**
 * A disagreement the source itself prints: a reported result whose publication gives a second, different reading
 * (paper-result.ts `sourceConflict`), or a caveat on the record that restates one. `figures` are the figures the
 * caveat is about; it travels with any answer sentence from the same record that states one of them, or, for a
 * record-wide caveat (`scope: "record"`), with any sentence from the record that states a figure at all.
 */
export type Conflict = { text: string; field: string; figures: string[]; scope: "figure" | "record" };
/**
 * A paper's reviewed result row as Ask reads it: the figures its quote from the publication states, the kind of result
 * (paper-result.ts), and the words of what it measures (measureWords of its endpoint), so Ask can tell a sentence that
 * states the paper's own figure for a measure from one that rounds it or happens to share a number.
 */
export type VerifiedResult = { kind: string; figures: string[]; measures: string[] };
export type AskRecord = {
  id: string; kind: Kind; name: string; route: string; tldr: string; passages: Passage[]; conflicts?: Conflict[]; results?: VerifiedResult[]; rows?: readonly PaperResult[];
  /** The version 3 registry view of each row: decided endpoint ids, linked arms, subgroup levels, attribution. */
  registry?: (row: PaperResult) => ResultRegistry | undefined;
};
export type Cited = { text: string; cite: number; field: string; score: number };
export type Source = { id: string; kind: Kind; name: string; route: string };
export type Answer = { sentences: Cited[]; sources: Source[]; confidence: "high" | "medium" | "low"; note?: string };

/** The subset of an entity record the composer reads. Accepts the JSON from /api/v1/entities/<id>.json. */
export type EntityLike = ScopedFields & {
  id: string; kind: Kind; name: string; tldr: string; summary: string; route?: string; simple?: string; notes?: string[];
  stateOfArt?: string[]; openProblems?: string[]; standardOfCare?: Array<{ setting: string; approach: string }>;
  principle?: string; strengths?: string[]; limitations?: string[]; biology?: string; whereFound?: string[]; mechanism?: string;
  result?: string; replication?: string; rationale?: string; evidence?: string; hypothesis?: string; test?: string;
  findings?: string[]; whatItMeans?: string; caveats?: string[]; causes?: string[]; currentEfforts?: string[]; successLooksLike?: string;
  analogy?: string; interventions?: string[]; holds?: string; /** A person's role line, or a target's roles in cancer. */ role?: string | readonly string[];
  outcomes?: Array<{ endpoint: string; unit?: string; arms: Array<{ name: string; value?: number; n?: number }>; hr?: number; p?: string }>;
  approvals?: Array<{ region: string; year: number; indication: string; /** Limits, conditions, and that the use was withdrawn or refused. */ note?: string }>;
  regulatoryEvents?: Array<{ date: string; type: string; region: string; note: string; indication?: string }>;
  dosing?: { route: string; schedule: string };
  /** A paper's reviewed result rows (src/data/paper-results.ts); Ask reads their kind, endpoint, quoted source and any recorded conflict. */
  reportedResults?: ReadonlyArray<PaperResult | { kind?: string; endpoint?: string; source?: { text: string }; sourceConflict?: { text: string; location: string; note: string } }>;
  /** The version 3 registry views of `reportedResults`, one per row in order (src/lib/ask-result-registries.ts). */
  resultRegistries?: PaperResultRegistries;
};

/**
 * Where a server-side caller with the corpus supplies registry views for an entity that does not carry them. The
 * browser never sets it: its entity records carry `resultRegistries`, written by scripts/build-api.ts. Kept as an
 * injected function so this browser-safe module never imports the corpus (src/lib/client-bundle.test.ts).
 */
let registrySource: ((e: EntityLike) => PaperResultRegistries | undefined) | undefined;
export function setResultRegistrySource(source: typeof registrySource) {
  registrySource = source;
}

/** The registry view of each row, matched by the row object itself. A view of a different row count is not used. */
export function rowRegistry(e: EntityLike): AskRecord["registry"] {
  const results = e.reportedResults;
  if (!results?.length) return;
  const paper = e.resultRegistries ?? registrySource?.(e);
  if (!paper || paper.rows.length !== results.length) return;
  const views = expandRegistries(paper);
  const byRow = new Map<unknown, ResultRegistry>(results.map((r, i) => [r, views[i]] as const));
  return row => byRow.get(row);
}

/** Split prose into sentences; keeps abbreviations like "vs." and decimals intact well enough for display. */
export function sentences(text: string): string[] {
  return text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=["(A-Z0-9])/).map((s) => s.trim()).filter((s) => s.length >= 25);
}

/** An arm size belongs to this endpoint, never to a different outcome or to the trial as a whole. */
export function trialOutcome(name: string, o: NonNullable<EntityLike["outcomes"]>[number], includeSizes = false) {
  const unit = o.unit === "%" ? "%" : o.unit ? ` ${o.unit}` : "";
  const arms = o.arms.filter(a => a.value !== undefined).map(a =>
    `${a.name} ${a.value}${unit}${includeSizes && a.n !== undefined ? ` (n = ${a.n})` : ""}`).join(" versus ");
  if (arms) return `${name}, ${o.endpoint}: ${arms}${o.hr !== undefined ? `, hazard ratio ${o.hr}` : ""}${o.p ? `, p ${o.p}` : ""}.`;
}

/** Turn an entity record into passages, each labelled with the field it came from. */
export function recordFromEntity(e: EntityLike, route: string): AskRecord {
  const p: Passage[] = [];
  const add = (field: string, text?: string | null) => { if (text) for (const s of sentences(text)) p.push({ text: s, field }); };
  const addAll = (field: string, list?: string[]) => list?.forEach((t) => add(field, t));
  add("TL;DR", e.tldr);
  add("summary", e.summary);
  add("result", e.result);
  addAll("state of the art", e.stateOfArt);
  e.standardOfCare?.forEach((s) => add("standard of care", `${s.setting}: ${s.approach}`));
  for (const o of e.outcomes ?? []) add("outcome", trialOutcome(e.name, o));
  // Whole, like the scoped passages below: splitting on sentences could detach "withdrawn" from the use it is about.
  for (const text of approvalSentences(e.name, e, { max: Infinity })) p.push({ text, field: "approvals" });
  add("mechanism", e.mechanism);
  add("principle", e.principle);
  add("biology", e.biology);
  addAll("where found", e.whereFound);
  add("what it means", e.whatItMeans);
  addAll("findings", e.findings);
  addAll("caveats", e.caveats);
  add("hypothesis", e.hypothesis);
  add("rationale", e.rationale);
  add("evidence", e.evidence);
  add("proposed test", e.test);
  addAll("strengths", e.strengths);
  addAll("limitations", e.limitations);
  addAll("open problems", e.openProblems);
  addAll("causes", e.causes);
  addAll("current efforts", e.currentEfforts);
  add("success looks like", e.successLooksLike);
  add("analogy", e.analogy);
  addAll("interventions", e.interventions);
  add("replication", e.replication);
  if (e.dosing) add("dosing", `${e.name} dosing: ${e.dosing.route}; ${e.dosing.schedule}.`);
  addAll("notes", e.notes);
  add("plain language", e.simple);
  // These statements retain the whole scoped observation. Sentence splitting could detach a threshold,
  // hypothesis or local recruitment claim from the subject, model, facility or date that qualifies it.
  p.push(...scopedEvidencePassages(e));
  const conflicts = sourceConflicts(e, p);
  // Older records may carry just an endpoint and a quote, usable only for prose verification.
  const rows = e.reportedResults?.filter((r): r is PaperResult => "population" in r);
  const results: VerifiedResult[] = (e.reportedResults ?? []).map((r) => ({ kind: r.kind ?? "", figures: figuresOf(r.source?.text ?? ""),
    measures: measureWords("endpoint" in r ? r.endpoint ?? "" : "") })).filter((r) => r.figures.length && r.measures.length);
  const registry = rows?.length ? rowRegistry(e) : undefined;
  return { id: e.id, kind: e.kind, name: e.name, route, tldr: e.tldr, passages: p, ...(rows?.length ? { rows } : {}), ...(registry ? { registry } : {}),
    ...(conflicts.length ? { conflicts } : {}), ...(results.length ? { results } : {}) };
}

/**
 * The figures a text states, as numbers with grouping commas and trailing zeros dropped: "1,365,248 (14.23%)" gives
 * 1365248 and 14.23, "USD 990.40" gives 990.4. Whole numbers under ten and years (1900 to 2099) are not counted:
 * they are counts of arms, grades and dates more often than results.
 */
export function figuresOf(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?!\d|,\d{3})/g)) {
    const whole = m[1].replace(/,/g, ""), n = Number(whole + (m[2] ?? ""));
    if (!Number.isFinite(n)) continue;
    if (!m[2] && (n < 10 || (n >= 1900 && n <= 2099 && whole.length === 4))) continue;
    out.add(String(n));
  }
  return [...out];
}

/**
 * The figures in a text that could only be a result: a decimal, a percentage, or a whole number of 100 or more.
 * "Aged 16", "five regions" and "grade 3" are thresholds and counts that a result row may share by chance.
 */
export function distinctiveFigures(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?!\d|,\d{3})(\s?%)?/g)) {
    const whole = m[1].replace(/,/g, ""), n = Number(whole + (m[2] ?? ""));
    if (!Number.isFinite(n) || (!m[2] && whole.length === 4 && n >= 1900 && n <= 2099)) continue;
    if (m[2] || m[3] || n >= 100) out.add(String(n));
  }
  return [...out];
}

/**
 * The words that name what a result measures, cut to six letters so "incident" and "incidence", "diagnosed" and
 * "diagnoses" meet. Read from the row's endpoint only: its definition adds method words ("person-years", "recorded")
 * that any sentence about the cohort shares.
 */
export function measureWords(text: string): string[] {
  return [...new Set(tokenize(text).filter((t) => t.length > 3 && !GENERIC.has(t) && !/^\d/.test(t)).map((t) => t.slice(0, 6)))];
}

/** Fields that state what a paper found, as against its caveats and limitations. */
const FINDING_FIELDS = new Set(["TL;DR", "summary", "result", "outcome", "findings", "what it means", "plain language"]);

/**
 * The disagreements a paper's own result rows record, as caveats Ask can carry beside a figure. A row's conflict note
 * is about the figures it names that the row's quoted reading also holds; a caveat already on the record that names
 * a figure from any conflict restates the disagreement for the paper as a whole. Notes repeated across rows are kept once.
 */
function sourceConflicts(e: EntityLike, passages: Passage[]): Conflict[] {
  const rows = (e.reportedResults ?? []).flatMap(r => "sourceConflict" in r && r.sourceConflict?.note ? [{ structured: "population" in r, source: r.source, sourceConflict: r.sourceConflict }] : []);
  if (!rows.length) return [];
  const out: Conflict[] = [], seen = new Set<string>(), conflictFigures = new Set<string>();
  for (const r of rows) {
    const c = r.sourceConflict!;
    for (const f of [...figuresOf(c.note), ...figuresOf(c.text)]) conflictFigures.add(f);
    // Full rows are handled after composition with endpoint and grade checks.
    // Only legacy quote-only records need this sentence-level fallback.
    if (r.structured) continue;
    const kept = new Set(figuresOf(r.source?.text ?? ""));
    const text = sentences(c.note)[0];
    const figures = figuresOf(text ?? "").filter((f) => kept.has(f));
    if (!text || !figures.length || seen.has(text)) continue;
    seen.add(text);
    out.push({ text, field: "source conflict", figures, scope: "figure" });
  }
  for (const p of passages) {
    if (p.field !== "caveats" || seen.has(p.text)) continue;
    const figures = figuresOf(p.text).filter((f) => conflictFigures.has(f));
    // Two shared figures, not one: a lone "12" or "95" can be anything.
    if (figures.length >= 2) { seen.add(p.text); out.push({ text: p.text, field: p.field, figures, scope: "record" }); }
  }
  return out;
}

/** Generic words that should not count as evidence that a sentence answers the question (semantic.ts GENERIC_WORDS). */
const GENERIC = GENERIC_WORDS;

export type ComposeOptions = { maxSentences?: number; perRecord?: number; deferResults?: boolean };

/**
 * Pick the sentences that best answer the question. Scoring per sentence:
 *   coverage  share of the question's informative tokens present (weighted by rarity across candidates)
 *   field     TL;DR +0.12, outcome or result +0.08 (they carry the numbers), plain language +0.04
 *   rank      +0.10 for the top retrieved record falling to 0 for the last
 *   figure    +0.10 when the question asks for a quantity (asksForFigure) and the sentence states one (figuresOf)
 * Records are assumed to be in retrieval order. Near-duplicate sentences are dropped.
 *
 * Two rules then keep a figure whole, each adding at most one sentence per record. When the question asks for a
 * quantity, a paper in the answer adds its best sentence stating a figure its reviewed results verify (verifiedFigures):
 * the TL;DR often rounds ("about 990 US dollars") what a finding gives exactly (990.40), and rounding a figure away
 * from its source turns it into a verdict (docs/TONE.md). And a disagreement the source prints about a figure the
 * answer states travels with it (conflictsFor), so the reader is not handed one reading of a paper that gives two.
 */
export function composeAnswer(question: string, records: AskRecord[], opts: ComposeOptions = {}): Answer {
  const maxSentences = opts.maxSentences ?? 6, perRecord = opts.perRecord ?? 2;
  const qTokens = [...new Set(tokenize(question))].filter((t) => !GENERIC.has(t));
  const sources: Source[] = records.map((r) => ({ id: r.id, kind: r.kind, name: r.name, route: r.route }));
  if (!records.length) return { sentences: [], sources, confidence: "low", note: "OnCo has no record close to this question." };

  type Cand = { r: number; i: number; text: string; field: string; toks: Set<string>; score: number; figures: string[] };
  const cands: Cand[] = [];
  const quantity = asksForFigure(question);
  records.forEach((r, ri) => r.passages.forEach((p, pi) => cands.push({ r: ri, i: pi, text: p.text, field: p.field, toks: new Set(tokenize(p.text)), score: 0, figures: quantity ? figuresOf(p.text) : [] })));
  // Rarity of each question token across candidate sentences: a token in every sentence carries little.
  const df = new Map<string, number>();
  for (const t of qTokens) df.set(t, cands.filter((c) => c.toks.has(t)).length);
  const weight = (t: string) => 1 / (1 + Math.log(1 + (df.get(t) ?? 0)));
  const total = qTokens.reduce((s, t) => s + weight(t), 0) || 1;
  // Record names matter: a sentence from the record the question names is on topic even without shared words.
  const nameHit = records.map((r) => { const nt = new Set(tokenize(r.name)); return qTokens.some((t) => nt.has(t) && t.length > 2); });

  for (const c of cands) {
    const covered = qTokens.filter((t) => c.toks.has(t)).reduce((s, t) => s + weight(t), 0) / total;
    const field = c.field === "TL;DR" ? 0.12 : c.field === "outcome" || c.field === "result" ? 0.08 : c.field === "plain language" ? 0.04 : 0;
    const rank = 0.1 * (1 - c.r / Math.max(1, records.length));
    const named = nameHit[c.r] && c.field === "TL;DR" ? 0.15 : 0;
    const figure = c.figures.length ? FIGURE_BONUS : 0;
    c.score = covered + field + rank + named + figure;
  }
  cands.sort((a, b) => b.score - a.score || a.r - b.r || a.i - b.i);

  const chosen: Cand[] = [];
  const perRec = new Map<number, number>();
  const similar = (a: Set<string>, b: Set<string>) => { let inter = 0; for (const t of a) if (b.has(t)) inter++; return inter / Math.max(1, Math.min(a.size, b.size)); };
  for (const c of cands) {
    if (chosen.length >= maxSentences) break;
    if (c.score < 0.25) break;
    if ((perRec.get(c.r) ?? 0) >= perRecord) continue;
    // Similar wording can describe different therapies, thresholds or models. Keep distinct scoped
    // observations intact; only exact repeats of those passages are duplicates.
    if (chosen.some((x) => isScopedEvidenceField(c.field) ? x.text === c.text : similar(x.toks, c.toks) > 0.7)) continue;
    chosen.push(c);
    perRec.set(c.r, (perRec.get(c.r) ?? 0) + 1);
  }
  if (!chosen.length && !opts.deferResults) {
    const answer: Answer = { sentences: [], sources: [], confidence: "medium" };
    supplementResults(question, answer, records);
    if (answer.sentences.length) return answer;
  }
  // Fall back to the top record's TL;DR so the reader always gets an orientation sentence.
  if (!chosen.length) { const t = cands.find((c) => c.r === 0 && c.field === "TL;DR"); if (t) chosen.push(t); }
  if (quantity) chosen.push(...verifiedFigures(question, records, cands, chosen));
  chosen.push(...conflictsFor(records, chosen));

  // Present in record order, then original order, with citation numbers in order of first appearance.
  chosen.sort((a, b) => a.r - b.r || a.i - b.i);
  const cite = new Map<number, number>();
  const used: Source[] = [];
  const out: Cited[] = chosen.map((c) => {
    let n = cite.get(c.r);
    if (n === undefined) { n = used.length + 1; cite.set(c.r, n); used.push(sources[c.r]); }
    return { text: c.text, cite: n, field: c.field, score: Math.round(c.score * 100) / 100 };
  });
  const best = chosen[0] ? Math.max(...chosen.map((c) => c.score)) : 0;
  const confidence: Answer["confidence"] = best >= 0.55 && used.length >= 2 ? "high" : best >= 0.35 ? "medium" : "low";
  const note = confidence === "low" ? "No record answers this directly. The sentences below are the closest OnCo has; check the linked pages." : undefined;
  const answer = { sentences: out, sources: used, confidence, note };
  if (!opts.deferResults) supplementResults(question, answer, records);
  return answer;
}

type ResultSource = Source & { rows?: readonly PaperResult[]; reports?: string[]; registry?: AskRecord["registry"] };

/** Run after prose limits and template filters. A paper can be among the records read
 * without contributing a single snippet. Never use another paper's prose as evidence
 * that the figures or disclosures for this one are already present. */
export function supplementResults(question: string, answer: Answer, records: ResultSource[], allowFigures = true) {
  const lines = (id: string) => answer.sentences.filter(s => answer.sources[s.cite - 1].id === id);
  const add = (record: Source, text: string, field: string) => {
    let index = answer.sources.findIndex(s => s.id === record.id);
    if (index < 0) {
      const { id, kind, name, route } = record;
      index = answer.sources.push({ id, kind, name, route }) - 1;
    }
    answer.sentences.push({ cite: index + 1, field, text, score: 0.5 });
  };
  const selected = new Map<string, string[]>();
  const papers = records.filter(r => r.kind === "paper" && r.rows?.length);
  if (allowFigures && (asksForFigure(question) || asksForPaperResult(question) || asksForSafety(question))) {
    const asked = new Set(resultWords(question));
    const reports = papers.flatMap(record => {
      const rows = paperFigures(question, record.rows!, record.registry);
      // A question about treatment-related events takes no any-cause or unrelated count, and the reverse.
      const events = safetyFigures(question, record.rows!).filter(item => !attributionConflict(question, item.endpoint, record.registry?.(item.row))).map(item => ({
        ...item, hits: resultWords(item.endpoint).filter(t => asked.has(t)),
        context: resultWords(item.row.population).filter(t => asked.has(t)),
      }));
      const matches = [...events, ...rows].sort((a, b) => b.score - a.score);
      if (!matches.length) return [];
      const title = resultWords(record.name).filter(t => asked.has(t)).length;
      const cited = lines(record.id).length > 0;
      const first = matches[0];
      if (!title && !cited && !first.context.length && first.hits.length < (papers.length === 1 ? 1 : 2)) return [];
      return [{ record, rows: matches, score: first.score + title * 3 + Number(cited) * 2 }];
    }).sort((a, b) => b.score - a.score);
    // A second cited paper can answer a distinct measure. Do not repeat a
    // lower-ranked estimate of the same thing from a different cohort.
    const covered = new Set<string>();
    for (const best of reports) {
      if (selected.size && (!lines(best.record.id).length || !best.rows[0].hits.some(w => !covered.has(w)))) continue;
      for (const item of best.rows) for (const hit of item.hits) covered.add(hit);
      selected.set(best.record.id, best.rows.flatMap(({ row }) =>
        "sourceConflict" in row && row.sourceConflict ? [row.sourceConflict.note] : []));
      let previous = "";
      for (const { row, text } of best.rows) {
        const endpoint = "endpoint" in row ? resultWords(row.endpoint) : [];
        if (lines(best.record.id).some(s => s.field !== "source conflict" && alreadyReported(text, s.text) &&
            (!endpoint.length || endpoint.some(w => resultWords(s.text).includes(w))))) continue;
        const population = populationLabel(row);
        add(best.record, (population === previous ? "" : population + ". ") + text, "reported result");
        previous = population;
      }
      if (selected.size === 2) break;
    }
  }

  // A trial card can carry a finding from a linked paper. Attribute the disclosure
  // to the publication, even when only the trial supplied the original sentence.
  for (const record of records) {
    if (record.kind !== "paper" && record.kind !== "trial") continue;
    const spoken = lines(record.id).filter(s => s.field !== "source conflict").map(s => s.text).join(" ");
    if (!spoken) continue;
    const linked = record.kind === "trial" ? papers.filter(p => record.reports?.includes(p.id)) :
      records.filter(t => t.kind === "trial" && t.rows?.length && t.reports?.includes(record.id));
    for (const source of [record, ...linked]) {
      const direct = selected.get(source.id) ?? [];
      const targeted = lines(record.id).some(s => s.field === "reported result") ||
        asksForSafety(question) || asksForFigure(question) || asksForPaperResult(question);
      const disclosures = new Set([...direct, ...resultConflicts(source.rows ?? [], spoken,
        source === record || (record.kind === "trial" && linked.length === 1), targeted, question, source.registry)]);
      for (const disclosure of disclosures) {
        const existing = lines(source.id);
        if (existing.some(s => s.text.includes(disclosure))) continue;
        // Prose may already give both readings even when it phrases the note differently.
        const figures = distinctiveFigures(disclosure);
        if (figures.length >= 2 && existing.some(s => /\b(?:abstract|table|disagree\w*|conflict\w*)\b/i.test(s.text)
          && figures.every(f => distinctiveFigures(s.text).includes(f)))) continue;
        add(source, disclosure, "source conflict");
      }
    }
  }
}

// Include small counts and integer percentages here. figuresOf deliberately omits
// small numbers when ranking snippets, which could hide a missing numerator.
function alreadyReported(text: string, prose: string) {
  const values = (s: string) => [...s.replace(/(?<=\d),(?=\d{3}\b)/g, "").matchAll(/\d+(?:\.\d+)?\s*%?/g)]
    .map(m => m[0].trim().replace(/\s/g, ""));
  const said = new Set(values(prose));
  const figures = values(text);
  return figures.length > 0 && figures.every(f => said.has(f));
}

/** Score added to a sentence that states a figure, when the question asks for one. */
const FIGURE_BONUS = 0.1;

/**
 * Whether a question asks for a quantity: how many, how much, how often, how common or how far; a rate, a count, a
 * share, a cost or a risk; or a comparison that only a figure settles (more common, fewer, sooner, rising, the most).
 */
export function asksForFigure(question: string): boolean {
  return /\bhow\s+(?:many|much|often|common|frequent|rare|far|long|likely|high|low|big|large)\b/i.test(question)
    || /\b(?:rates?|incidence|prevalence|proportion|percentage|share|number|numbers|costs?|expenditure|odds|risk)\b/i.test(question)
    || /\b(?:more|less|fewer|most|least|commonest|higher|lower|sooner|faster|rise|rising|fall|falling|increase|increasing|decrease|decreasing|grow|growing|drop|dropping)\b/i.test(question);
}

/**
 * The result kinds (paper-result.ts) a question's form asks for: whether people die sooner or live longer is a
 * comparison of survival or mortality; how often something happens, or how common it is, is a rate or a proportion.
 * Other questions prefer no kind.
 */
const EFFECT_KINDS = ["relative-effect", "risk-difference", "median-time-to-event", "landmark-rate", "restricted-mean-time", "comparison-test", "relative-change", "score-difference", "stated-comparison"];
const RATE_KINDS = ["incidence-rate", "observed-proportion", "reported-percentage", "landmark-rate", "standardised-ratio", "model-estimated-proportion", "event-count"];
export function resultKindsAsked(question: string): string[] {
  if (asksForSafety(question)) return ["observed-proportion", "reported-percentage", "event-count", "adverse-event-table"];
  if (/\b(?:die|dies|died|dying|death|deaths|mortality|surviv\w*|sooner|live longer|hazard)\b/i.test(question)) return EFFECT_KINDS;
  if (/\bhow\s+(?:often|common|frequent|rare|likely)\b|\b(?:incidence|rates?|prevalence|risk)\b/i.test(question)) return RATE_KINDS;
  return [];
}

/**
 * On a question that asks for a quantity, each paper already in the answer gives a figure its reviewed results
 * verify and the answer does not yet state: its best sentence that does is added, placed with that record. The TL;DR
 * may round ("about 990 US dollars") what a finding states exactly (990.40), or orient the reader without the number
 * the question asked for. A figure counts as verified only when a result row quotes it and that row measures something
 * the sentence names (a word of its endpoint), so a sentence does not borrow a number that a different measure
 * happens to share. Sentences whose verified figures are of the kind the question asks for (resultKindsAsked) come
 * first, then by score.
 */
function verifiedFigures<C extends { r: number; i: number; text: string; field: string; toks: Set<string>; score: number; figures: string[] }>(question: string, records: AskRecord[], cands: C[], chosen: C[]): C[] {
  const out: C[] = [];
  const said = new Set(chosen.flatMap((c) => c.figures));
  const asked = new Set(resultKindsAsked(question));
  for (const r of new Set(chosen.map((c) => c.r))) {
    const results = records[r].results;
    if (!results?.length) continue;
    const ranked = cands.filter((c) => c.r === r && FINDING_FIELDS.has(c.field) && !chosen.includes(c)).map((c) => {
      const words = new Set(measureWords(c.text));
      const rows = results.filter((x) => x.measures.some((t) => words.has(t)));
      const fresh = distinctiveFigures(c.text).filter((f) => !said.has(f));
      const verified = rows.filter((x) => x.figures.some((f) => fresh.includes(f)));
      return { c, verified: verified.length > 0, kindMatch: verified.some((x) => asked.has(x.kind)) };
    }).filter((x) => x.verified).sort((a, b) => Number(b.kindMatch) - Number(a.kindMatch) || b.c.score - a.c.score || a.c.i - b.c.i);
    const best = ranked[0]?.c;
    if (best) { out.push(best); for (const f of best.figures) said.add(f); }
  }
  return out;
}

/**
 * The recorded disagreements that travel with the chosen sentences: for each record, the conflict about a figure its
 * chosen sentences state (the one naming most of them), else a record-wide one when they state any figure at all. A
 * conflict whose other reading the answer already gives ("71.7 per 100,000 (the abstract's conclusion gives 71.1)") is
 * already said. At most one per record, placed after that record's sentences.
 */
function conflictsFor<C extends { r: number; i: number; text: string; field: string; score: number; figures: string[] }>(records: AskRecord[], chosen: C[]): C[] {
  const out: C[] = [];
  const byRecord = new Map<number, C[]>();
  for (const c of chosen) byRecord.set(c.r, [...(byRecord.get(c.r) ?? []), c]);
  for (const [r, cs] of byRecord) {
    const conflicts = records[r].conflicts;
    if (!conflicts?.length) continue;
    const said = new Set(cs.flatMap((c) => figuresOf(c.text)));
    if (!said.size) continue;
    const texts = new Set(cs.map((c) => c.text));
    const alreadySaid = (k: Conflict) => { const other = figuresOf(k.text).filter((f) => !k.figures.includes(f)); return other.length > 0 && other.every((f) => said.has(f)); };
    const open = conflicts.filter((k) => !texts.has(k.text) && !alreadySaid(k));
    const about = open.filter((k) => k.scope === "figure").map((k) => ({ k, n: k.figures.filter((f) => said.has(f)).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0]?.k
      ?? open.find((k) => k.scope === "record");
    if (about) out.push({ ...cs[0], i: records[r].passages.length + 1, text: about.text, field: about.field, figures: [] });
  }
  return out;
}

/**
 * What retrieval needs to know about a record beyond its text: its kind, its name and aliases (brand names included),
 * to tell whether a question names it; and for a product, its status, its dated approvals as "<date> <region>"
 * (ask-index.ts approvalDates) and, when it is a test, a device or an imaging agent rather than a medicine, its class
 * (product-class.ts), to tell whether a medicine is approved at all and whether a product was approved when and
 * where a question asks.
 */
export type NamedLookup = (id: string) => { kind: string; names: string[]; status?: string; approved?: string[]; cls?: string; target?: string } | undefined;

/** A NamedLookup over search documents (`aka`, one alias a line, brand included) or Ask index entries (`aliases`). */
export function namedLookup(entries: Iterable<{ id: string; kind: string; name: string; aka?: string; aliases?: string[]; status?: string; approved?: string[]; cls?: string; target?: string }>): NamedLookup {
  const m = new Map<string, { kind: string; names: string[]; status?: string; approved?: string[]; cls?: string; target?: string }>();
  for (const e of entries) m.set(e.id, { kind: e.kind, names: [e.name, ...(e.aliases ?? []), ...(e.aka ? e.aka.split("\n") : [])], status: e.status, approved: e.approved, cls: e.cls, target: e.target });
  return (id) => m.get(id);
}

/** How far down the word-search list a named medicine is looked for. */
const NAMED_DEPTH = 12;
/** Shorter names are too often ordinary words or initials ("SG", "ADC") to count as the reader naming a medicine. */
const NAMED_MIN = 4;

/**
 * Medicines in the word search's top 12 that the question names word for word, by name or alias (which carries the
 * brand): "before starting an ADC such as Enhertu" names trastuzumab deruxtecan. Only medicines: a reader who types a
 * brand means that product, whereas the name of a class or a concept ("inhibitor", "CAR-T") is also an ordinary word
 * in a question and pinning it pushed better records out (measured on the Ask benchmark, 11 November 2026).
 */
export function namedDrugs(question: string, lexical: Array<{ id: string }>, lookup: NamedLookup): string[] {
  const q = ` ${normaliseName(question)} `;
  return lexical.slice(0, NAMED_DEPTH).map((h) => h.id).filter((id) => {
    const r = lookup(id);
    return r?.kind === "drug" && r.names.some((n) => { const x = normaliseName(n); return x.length >= NAMED_MIN && q.includes(` ${x} `); });
  });
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** A month, optional, and a four-digit year: "July 2026", "Sept. 2026", "2026". The month counts only when the year follows it, so the verb in "may be approved in 2026" is not May. */
const PERIOD = /\b(?:(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)\.?,?\s+)?((?:19|20)\d{2})\b/gi;
/** The question asks about something being approved. Whole words: "approved", "approvals", "authorised", "licensed"; not "disapproved" or "approvable". */
const APPROVAL_SENSE = /\b(?:approv(?:e|es|ed|al|als)|authori[sz](?:e|es|ed|ation|ations)|licen[cs]ed)\b/i;
/** The question asks about the opposite, or about another regulatory outcome that happens to mention approval ("which approvals were withdrawn in 2026"). */
const OTHER_OUTCOME = /\b(?:not|never|withdr(?:aw|aws|awn|ew|awal|awals)|reject(?:s|ed|ion|ions)?|refus(?:e|es|ed|al|als)|revok(?:e|es|ed)|den(?:y|ies|ied)|(?:is|are|was|were|has|have|had|did|does|do|wo|ca)n['’]t|cannot)\b/i;
/** The period must be what the approval happened in ("in July 2026", "during 2025"), not a name that carries a year ("FDORA 2022") or one end of a span ("since 2020"). */
const IN_PERIOD = /\b(?:in|during)\s+(?:the\s+)?(?:(?:month|year)\s+(?:of\s+)?)?$/i;

/**
 * The period and place a question asks approvals for: "Which drugs were approved in the US in July 2026?" gives
 * { period: "2026-07", region: "US" }; "approved in 2025" gives { period: "2025" } and any region. Undefined unless
 * the question has an approval word, exactly one period introduced by "in" or "during", and no word for another
 * outcome. The period is a prefix of an ISO date, which is how approvalDates writes them.
 */
export function approvalPeriod(question: string): { period: string; region?: string } | undefined {
  if (!APPROVAL_SENSE.test(question) || OTHER_OUTCOME.test(question)) return undefined;
  const found = [...question.matchAll(PERIOD)];
  if (new Set(found.map((m) => m[2])).size !== 1) return undefined;
  const m = found.find((x) => IN_PERIOD.test(question.slice(0, x.index)));
  if (!m) return undefined;
  const month = m[1] ? MONTHS.findIndex((name) => name.startsWith(m[1].toLowerCase().slice(0, 3))) + 1 : 0;
  return { period: month ? `${m[2]}-${String(month).padStart(2, "0")}` : m[2], region: regionFromQuestion(question) };
}

/**
 * Of the records the two searches found, the products whose own dated approvals (NamedLookup `approved`) fall in the
 * period and region the question asks about, in the order given. This checks the record's typed data rather than its
 * words: a medicine approved in the US whose European application was withdrawn in July 2026 carries every word of
 * "approved in the US in July 2026" and was not approved then. A record dated only to the year cannot confirm a
 * month, so it does not match a question that names one. It adds no record the searches did not find.
 */
export function approvedThen(question: string, found: string[], lookup: NamedLookup): string[] {
  const asked = approvalPeriod(question);
  if (!asked) return [];
  return found.filter((id) => lookup(id)?.approved?.some((a) => {
    const cut = a.indexOf(" ");
    return a.slice(0, cut).startsWith(asked.period) && (!asked.region || a.slice(cut + 1) === asked.region);
  }));
}

/** The question asks about something that is approved: the participle, whole word, so not "unapproved", "approval" or "approvable". */
const APPROVED_SENSE = /\b(?:approved|authori[sz]ed|licen[cs]ed)\b/i;
/** The approval the question speaks of has not happened: "not yet approved", "awaiting", "expected to be approved", "could be approved". */
const NOT_YET = /\b(?:yet|awaiting|pending|will|may|might|could|would|expected|likely|soon|unapproved)\b/i;

/**
 * For a question about something approved ("What is the first approved TIL therapy?"), the same list with the
 * medicines that are approved somewhere moved ahead of the medicines that are approved nowhere. Only the places
 * medicines already hold are reordered: a trial, a term, a person or a test stays exactly where it was, and the
 * medicines keep their order within each group. Approved is read from the record, not its words: status approved, or
 * a dated approval (NamedLookup `approved`). An experimental product whose summary says it "could become the first
 * approved" of its kind shares the question's words and is not the answer. Tests, devices and imaging agents are left
 * alone: a regulator clearing a test is a different judgement, and a cleared test for another purpose is no nearer the
 * question than an uncleared one on its subject. Any other question gets the list back unchanged.
 */
export function approvedFirst(question: string, found: string[], lookup: NamedLookup): string[] {
  if (!APPROVED_SENSE.test(question) || OTHER_OUTCOME.test(question) || NOT_YET.test(question)) return found;
  const isMedicine = (id: string) => { const r = lookup(id); return r?.kind === "drug" && !r.cls; };
  const isApproved = (id: string) => { const r = lookup(id); return r?.status === "approved" || !!r?.approved?.length; };
  const medicines = found.filter(isMedicine);
  const order = [...medicines.filter(isApproved), ...medicines.filter((id) => !isApproved(id))];
  let next = 0;
  return found.map((id) => (isMedicine(id) ? order[next++] : id));
}

/**
 * The kinds, besides medicines, whose own name in a question is taken as the reader naming that record. Technologies
 * only: with terms added, "Chemotherapy", "Immunotherapy" and "Clinical trial" were pinned as ordinary words in
 * questions about something else (measured 18 November 2026; no score moved, but each took a place in the six).
 */
export const NAMED_CONCEPT_KINDS: readonly string[] = ["technology"];
/** A one-word name shorter than this is too often an ordinary word in a question ("inhibitor", "therapy", "trial", "cancer"). */
export const NAMED_CONCEPT_MIN = 10;

/**
 * Whether a record's own name is specific enough to pin: one word of at least NAMED_CONCEPT_MIN letters. A name of
 * several words is not pinned: "Name three next-generation ADC concepts beyond bispecific antibodies" names
 * "Bispecific antibodies" as the thing the reader does not want, and pinning it cost that question its rubric point
 * (measured 18 November 2026).
 */
export function specificConceptName(name: string): boolean {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.length === 1 && name.replace(/[^\p{L}]/gu, "").length >= NAMED_CONCEPT_MIN;
}

/**
 * Technologies in the word search's top 12 whose own name the question contains word for word: "What is
 * brachytherapy and where is it essential?" names the brachytherapy record. Narrower than namedDrugs on purpose,
 * because pinning every kind by any name was measured and rejected on 11 November 2026: only the record's own name
 * counts, never an alias, and the name must pass specificConceptName, so "inhibitor" and "CAR-T" are not pinned.
 */
export function namedConcepts(question: string, lexical: Array<{ id: string }>, lookup: NamedLookup): string[] {
  const q = ` ${normaliseName(question)} `;
  return lexical.slice(0, NAMED_DEPTH).map((h) => h.id).filter((id) => {
    const r = lookup(id);
    if (!r || !NAMED_CONCEPT_KINDS.includes(r.kind) || !r.names[0] || !specificConceptName(r.names[0])) return false;
    return q.includes(` ${normaliseName(r.names[0])} `);
  });
}

/** A record name that is an abbreviation written in capitals, alone or followed by its expansion in brackets: "MRI", "CT (computed tomography)". */
const ABBREVIATION_NAME = /^([A-Z][A-Z0-9]+)(?:\s+\([^()]+\))?$/;

/** The abbreviation a record is named by, or undefined: "CT" for "CT (computed tomography)", nothing for "CAR-T", "PET/CT", "FDG PET" or "Brachytherapy". */
export function abbreviationOf(name: string): string | undefined {
  return name.trim().match(ABBREVIATION_NAME)?.[1];
}

/**
 * Technologies in the word search's top 12 that are named by an abbreviation ("CT", "PET", "MRI") which the question
 * writes the same way, in capitals and as a word of its own: "What is the difference between a CT scan and a PET
 * scan?" names the CT record and the PET record. specificConceptName leaves these out because they are short, and a
 * short lower-case word is too often an ordinary one; an abbreviation typed in capitals is not an ordinary word, so
 * the capitals are the test here, on both sides, and the match is case-sensitive.
 *
 * Two things the reader did not name are left alone. An abbreviation joined to another by a hyphen or a slash
 * ("PET/CT", "PET-adapted", "CT-guided") names the joined thing. And where the question's words spell the longer name
 * of another record among the same twelve ("FAPI PET", "TROP2 PET"), the reader named that record, so the
 * abbreviation counts only if it also stands somewhere outside that name. Only the record's own name counts, never
 * an alias, as in namedConcepts. Measured 30 November 2026 over the 100 benchmark questions, both natural sets and
 * the 716 patient questions: two questions change, the same wording in two sets, and both regain the CT record.
 */
export function namedAbbreviations(question: string, lexical: Array<{ id: string }>, lookup: NamedLookup): string[] {
  // A question typed all in capitals says nothing by its capitals.
  if (!/\p{Ll}/u.test(question)) return [];
  const top = lexical.slice(0, NAMED_DEPTH).map((h) => h.id);
  const q = ` ${normaliseName(question)} `;
  return top.filter((id) => {
    const r = lookup(id);
    if (!r || !NAMED_CONCEPT_KINDS.includes(r.kind) || !r.names[0]) return false;
    const abbr = abbreviationOf(r.names[0]);
    if (!abbr || !new RegExp(`(?<![\\p{L}\\p{N}/-])${abbr}(?![\\p{L}\\p{N}/-])`, "u").test(question)) return false;
    const word = ` ${normaliseName(abbr)} `;
    // The question with the longer names of the other candidates taken out; what is left must still hold the abbreviation.
    let rest = q;
    for (const other of top) {
      if (other === id) continue;
      for (const n of lookup(other)?.names ?? []) {
        const x = ` ${normaliseName(n)} `;
        if (x.length > word.length && x.includes(word) && rest.includes(x)) rest = rest.split(x).join("  ");
      }
    }
    return rest.includes(word);
  });
}

/**
 * The one typed target of the one medicine a question names, when the concept search already ranks it in its top 12;
 * otherwise nothing. Inferred, not named, so it follows the records the reader named. Reads the target from the lookup
 * (search-index.ts carries it on the medicine's document), so nothing here needs the graph.
 */
export function namedTarget(drugs: string[], semantic: Array<{ id: string }>, lookup: NamedLookup): string[] {
  if (drugs.length !== 1) return [];
  const target = lookup(drugs[0])?.target;
  return target && semantic.slice(0, NAMED_DEPTH).some((h) => h.id === target) ? [target] : [];
}

/**
 * Merge lexical and concept-search hits into one ordered id list (reciprocal rank fusion), capped at `k`. With
 * `named`, a medicine the question names (namedDrugs) comes first, so a reader who asks about Enhertu gets Enhertu's
 * page even when near-ties in the two lists would have left it seventh; then a technology the question names by its
 * own one-word name (namedConcepts). What the reader names always comes before what a rule infers. When the question
 * names no medicine and asks about something approved, the products among the hits are checked against their typed
 * approval data rather than their words: approved medicines take the medicines' places ahead of unapproved ones
 * (approvedFirst), and when the question asks what was approved in a period ("in the US in July 2026"), the products
 * approved then and there come ahead of the rest of the hits (approvedThen), after any named technology. A technology
 * named by its abbreviation in capitals (namedAbbreviations) counts as a named technology and follows the one-word names.
 * When the question names exactly one medicine, its record types exactly one target, and the concept search already
 * holds that target in its twelve, the target follows what the reader named (namedTarget): "What happened to
 * tazemetostat in 2026?" keeps EZH2, which the fused list had left seventh.
 */
export function retrieveIds(lexical: Array<{ id: string }>, semantic: Array<{ id: string }>, k = 6, named?: { question: string; lookup: NamedLookup }): string[] {
  const fused = fuseRanks([lexical, semantic]).map((h) => h.id);
  if (!named) return fused.slice(0, k);
  const drugs = namedDrugs(named.question, lexical, named.lookup);
  const concepts = [...new Set([...namedConcepts(named.question, lexical, named.lookup), ...namedAbbreviations(named.question, lexical, named.lookup)])];
  if (drugs.length) return [...new Set([...drugs, ...concepts, ...namedTarget(drugs, semantic, named.lookup), ...fused])].slice(0, k);
  // Fusion can bury a paper ranked first or second by word search beneath
  // generic records present in both lists. Reserve the last place only for
  // a long title phrase and an independent topic match in a quantity question.
  const checked = approvedFirst(named.question, fused, named.lookup);
  if (k >= 6 && !concepts.length && !APPROVAL_SENSE.test(named.question) && asksForFigure(named.question)) {
    const query = normaliseName(named.question).split(" ");
    for (const { id } of lexical.slice(0, 2)) {
      const index = checked.indexOf(id);
      const record = named.lookup(id);
      if (index < k || record?.kind !== "paper" || !record.names[0]) continue;
      const title = " " + normaliseName(record.names[0]) + " ";
      const terms = new Set(title.split(" "));
      if (query.some((_, i) => {
        const phrase = query.slice(i, i + 4);
        return phrase.length === 4 && title.includes(" " + phrase.join(" ") + " ") &&
          phrase.filter(w => w.length > 3).length >= 3 &&
          query.some(w => !phrase.includes(w) && w.length > 3 && !GENERIC.has(w) && terms.has(w));
      })) {
        checked.splice(index, 1);
        checked.splice(k - 1, 0, id);
        break;
      }
    }
  }
  return [...new Set([...concepts, ...approvedThen(named.question, checked, named.lookup), ...checked])].slice(0, k);
}

/** Plain-text rendering with numbered citations, for the copy button, tests and the MCP tool. */
export function answerText(a: Answer): string {
  const body = a.sentences.map((s) => `${s.text} [${s.cite}]`).join(" ");
  const refs = a.sources.map((s, i) => `[${i + 1}] ${s.name} (https://onco.cc${s.route})`).join("\n");
  return `${body}\n\nSources\n${refs}`;
}
