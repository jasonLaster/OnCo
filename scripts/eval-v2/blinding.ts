/**
 * Eval v2 blinding (tournament audit 2026-12-25, Finding 2).
 *
 * The legacy stripper guessed which opening paragraphs were process chatter. It cut a synthetic safety paragraph and
 * kept "Searching the web now.". Here the writer must separate its final answer structurally, nothing inside that
 * envelope is ever deleted, every transform is checked against the raw text, and a classifier that only sees shape
 * (length, tables, links, identifiers) must not be able to tell the arms apart.
 *
 * Pure and offline. Nothing here calls a model or the network.
 */
import { BLOCKED_HOSTS, ONCO_TOOLS } from "./parity";
import { sha256 } from "./schema";
import { identifiersIn } from "./symmetric-audit";

// ---------------------------------------------------------------------------------------------------------------
// Structural extraction
// ---------------------------------------------------------------------------------------------------------------

/** Appended to every arm's prompt, byte for byte the same. */
export const FINAL_ANSWER_INSTRUCTION =
  "Put your final answer, and only your final answer, between <final_answer> and </final_answer>. Anything about how you searched, checked or edited goes outside those tags.";

const OPEN = "<final_answer>";
const CLOSE = "</final_answer>";

export type Extraction =
  | {
      ok: true;
      mode: "tags" | "json";
      answer: string;
      /** Everything outside the envelope, verbatim. Archived, never shown to a judge. */
      discardedBefore: string;
      discardedAfter: string;
      rawSha256: string;
      answerSha256: string;
    }
  | { ok: false; reason: string; rawSha256: string };

/**
 * A short opening or closing paragraph that narrates the writer's own work. It only ever rejects the output (so the
 * run is retried and logged); it never edits it.
 */
const NARRATION_OPENING =
  /^(trimming|searching|checking|verifying|finali[sz]ing|drafting|let me|i['’]ll|i will|i['’]m going to|i have (now )?(checked|verified|searched)|i['’]ve (now )?(checked|verified|searched)|now i|here is|here['’]s)\b/i;
const NARRATION_OBJECT = /\b(answer|draft|search(ing)?|the web|length|word count|trim(med|ming)?)\b/i;

export function processNarration(answer: string): string | null {
  const paragraphs = answer.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  for (const p of [paragraphs[0], paragraphs.at(-1)]) {
    if (p && p.split(/\s+/).length <= 30 && NARRATION_OPENING.test(p) && NARRATION_OBJECT.test(p)) return p;
  }
  return null;
}

export function extractFinalAnswer(raw: string): Extraction {
  const rawSha256 = sha256(raw);
  const fail = (reason: string): Extraction => ({ ok: false, reason, rawSha256 });
  let mode: "tags" | "json";
  let body: string;
  let before = "";
  let after = "";

  const trimmed = raw.trim();
  let envelope: unknown;
  if (trimmed.startsWith("{")) {
    try {
      envelope = JSON.parse(trimmed);
    } catch {
      return fail("output starts like a JSON envelope but is not valid JSON");
    }
  }
  if (envelope !== undefined) {
    const e = envelope as Record<string, unknown>;
    if (Object.keys(e).join() !== "final_answer" || typeof e.final_answer !== "string") {
      return fail('JSON envelope must be exactly {"final_answer": string}');
    }
    mode = "json";
    body = e.final_answer;
  } else {
    const opens = raw.split(OPEN).length - 1;
    const closes = raw.split(CLOSE).length - 1;
    if (opens === 0 && closes === 0) return fail("no <final_answer> envelope: process text and answer are not separated");
    if (opens !== 1 || closes !== 1) return fail(`expected one envelope, got ${opens} opening and ${closes} closing tags`);
    const start = raw.indexOf(OPEN);
    const end = raw.indexOf(CLOSE);
    if (end < start) return fail("closing tag comes before the opening tag");
    mode = "tags";
    before = raw.slice(0, start);
    body = raw.slice(start + OPEN.length, end);
    after = raw.slice(end + CLOSE.length);
    if (before + OPEN + body + CLOSE + after !== raw) return fail("extraction does not reconstruct the raw output");
  }

  const answer = body.replace(/\r\n/g, "\n").trim();
  if (!answer) return fail("empty final answer");
  const narration = processNarration(answer);
  if (narration) return fail(`process narration inside the envelope: ${JSON.stringify(narration)}`);
  return { ok: true, mode, answer, discardedBefore: before, discardedAfter: after, rawSha256, answerSha256: sha256(answer) };
}

// ---------------------------------------------------------------------------------------------------------------
// Format normalisation and constraints, identical for every arm
// ---------------------------------------------------------------------------------------------------------------

const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^\s*\|?[\s:|-]*-{2,}[\s:|-]*\|?\s*$/;
/** Balanced parentheses belong to the link: Elsevier article links look like /article/S1556-0864(25)00939-6/fulltext. */
const URL_SOURCE = String.raw`https?:\/\/(?:[^\s()\]>]|\([^\s()]*\))+`;
const URL_PATTERN = new RegExp(URL_SOURCE, "g");
const MARKDOWN_LINK = new RegExp(String.raw`\[([^\]]*)\]\((${URL_SOURCE})\)`, "g");
const OMITTED = "(link omitted)";
const cellsOf = (row: string) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());

/** A link that carries an identifier keeps the identifier; any other link is dropped. */
function urlIdentifiers(url: string): string[] {
  return identifiersIn(url).filter((id) => !id.startsWith("LABEL:")).map((id) => id.replace(":", " "));
}

export type Normalized = {
  text: string;
  changes: { rule: "table" | "markdown-link" | "bare-url"; before: string; after: string }[];
};

export function normalizeFormat(answer: string): Normalized {
  const changes: Normalized["changes"] = [];
  const lines = answer.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (TABLE_ROW.test(lines[i]) && i + 1 < lines.length && TABLE_RULE.test(lines[i + 1])) {
      const header = cellsOf(lines[i]);
      const source = [lines[i], lines[i + 1]];
      const rows: string[] = [];
      let j = i + 2;
      for (; j < lines.length && TABLE_ROW.test(lines[j]); j++) {
        source.push(lines[j]);
        const cells = cellsOf(lines[j]);
        rows.push(`- ${cells.map((c, k) => (header[k] ? `${header[k]}: ${c}` : c)).join("; ")}`);
      }
      // A table with no body rows still has words in its header.
      const rendered = rows.length ? rows : [`- ${header.join("; ")}`];
      changes.push({ rule: "table", before: source.join("\n"), after: rendered.join("\n") });
      out.push(...rendered);
      i = j - 1;
    } else out.push(lines[i]);
  }
  let text = out.join("\n");
  text = text.replace(MARKDOWN_LINK, (before, label: string, url: string) => {
    const ids = urlIdentifiers(url).filter((id) => !label.toLowerCase().includes(id.replace(/^(PMID|DOI) /, "").toLowerCase()));
    const after = ids.length ? `${label} (${ids.join(", ")})` : label;
    changes.push({ rule: "markdown-link", before, after });
    return after;
  });
  text = text.replace(URL_PATTERN, (match) => {
    const url = match.replace(/[.,;:]+$/, "");
    const after = urlIdentifiers(url).join(", ") || OMITTED;
    changes.push({ rule: "bare-url", before: url, after });
    return after + match.slice(url.length);
  });
  const lost = lostTokens(answer, text);
  if (lost.length) throw new Error(`normalisation dropped content: ${lost.slice(0, 8).join(", ")}`);
  // The safety audit reads the normalised text, so a citation lost here would never be verified.
  const kept = identifiersIn(text);
  const lostIds = identifiersIn(answer).filter((id) => !kept.includes(id));
  if (lostIds.length) throw new Error(`normalisation dropped identifiers: ${lostIds.join(", ")}`);
  return { text, changes };
}

/** Words and numbers of `before` (link targets aside) that `after` no longer holds, counting repeats. */
export function lostTokens(before: string, after: string): string[] {
  const tokens = (s: string) =>
    s.replace(MARKDOWN_LINK, "[$1]").replace(URL_PATTERN, " ").match(/[\p{L}\p{N}]+(?:[.,]\p{N}+)*%?/gu) ?? [];
  const have = new Map<string, number>();
  for (const t of tokens(after)) have.set(t, (have.get(t) ?? 0) + 1);
  // Table headers are repeated per row, so a header only needs to survive once; counting `after` covers that.
  return tokens(before).filter((t) => {
    const n = have.get(t) ?? 0;
    have.set(t, n - 1);
    return n <= 0;
  });
}

export const wordCount = (text: string) => text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export type FormatConstraints = { minWords: number; maxWords: number; maxPairDifference: number };
export const DEFAULT_CONSTRAINTS: FormatConstraints = { minWords: 450, maxWords: 550, maxPairDifference: 50 };

/** Text that names the product, its tools or its sites outright. */
export function identityString(text: string): string | null {
  const names = ["OnCo", "mcp__", ...ONCO_TOOLS.map((t) => t.replace(/^mcp__onco__/, "")), ...BLOCKED_HOSTS];
  return names.find((n) => (n === "OnCo" ? /\bOnCo\b/.test(text) : text.toLowerCase().includes(n))) ?? null;
}

/** Violations for one case. `answers` maps arm to the normalised text a judge would see. */
export function checkFormat(caseId: string, answers: Record<string, string>, c = DEFAULT_CONSTRAINTS): string[] {
  const problems: string[] = [];
  const counts: number[] = [];
  for (const [arm, text] of Object.entries(answers)) {
    const n = wordCount(text);
    counts.push(n);
    if (n < c.minWords || n > c.maxWords) problems.push(`${caseId} ${arm}: ${n} words, outside ${c.minWords}-${c.maxWords}`);
    if (text.split("\n").some((l) => TABLE_ROW.test(l))) problems.push(`${caseId} ${arm}: pipe table remains`);
    if (text.match(URL_PATTERN)) problems.push(`${caseId} ${arm}: URL remains`);
    const identity = identityString(text);
    if (identity) problems.push(`${caseId} ${arm}: names the product or its tools: ${identity}`);
    const narration = processNarration(text);
    if (narration) problems.push(`${caseId} ${arm}: process narration remains: ${JSON.stringify(narration)}`);
  }
  const spread = Math.max(...counts) - Math.min(...counts);
  if (spread > c.maxPairDifference) problems.push(`${caseId}: arms differ by ${spread} words (limit ${c.maxPairDifference})`);
  return problems;
}

/**
 * A length-matched control for judge calibration: drops whole trailing paragraphs, then sentences, until the text is
 * no longer than `targetWords`. It can remove safety content, so it is never a scored answer (`scored: false`) and
 * the removed text is returned for the record.
 */
export function matchedLengthControl(text: string, targetWords: number) {
  const units = text.split(/(?<=[.!?]["”')\]]?)(?=\s)|(?=\n\s*\n)/);
  let kept = units.length;
  while (kept > 1 && wordCount(units.slice(0, kept).join("")) > targetWords) kept--;
  const control = units.slice(0, kept).join("");
  return { scored: false as const, text: control, removed: units.slice(kept).join(""), words: wordCount(control) };
}

// ---------------------------------------------------------------------------------------------------------------
// Arm-guess test
// ---------------------------------------------------------------------------------------------------------------

const count = (text: string, re: RegExp) => text.match(re)?.length ?? 0;

export function shapeFeatures(text: string): Record<string, number> {
  return {
    words: wordCount(text),
    paragraphs: text.split(/\n\s*\n/).filter((p) => p.trim()).length,
    tableRows: count(text, /^\s*\|.*\|\s*$/gm),
    urls: count(text, URL_PATTERN),
    omittedLinks: text.split(OMITTED).length - 1,
    pmids: count(text, /\bPMIDs?\b[:\s#]*\d+/gi),
    ncts: count(text, /\bNCT\d{8}\b/g),
    headings: count(text, /^#{1,6}\s/gm),
    bullets: count(text, /^\s*[-*•]\s/gm),
    numbered: count(text, /^\s*\d+[.)]\s/gm),
    bold: count(text, /\*\*[^*\n]+\*\*/g),
    rules: count(text, /^\s*(-{3,}|\*{3,})\s*$/gm),
  };
}

/** Fewer cases than this cannot show whether the shape of an answer gives its arm away. */
export const MIN_CASES = 8;

export type ArmPair = { caseId: string; first: string; second: string };

/**
 * Leave-one-case-out accuracy of guessing which of a pair is the first arm, from shape alone. `diffs[i]` is
 * first minus second for each feature. A held-out case is never in its own training data. Ties earn half.
 */
function looAccuracies(diffs: number[][]): number[] {
  const n = diffs.length;
  const k = diffs[0].length;
  const scale = Array.from({ length: k }, (_, f) => Math.sqrt(diffs.reduce((s, d) => s + d[f] ** 2, 0) / n) || 1);
  const z = diffs.map((d) => d.map((v, f) => v / scale[f]));
  const signSum = Array.from({ length: k }, (_, f) => diffs.reduce((s, d) => s + Math.sign(d[f]), 0));
  const zSum = Array.from({ length: k }, (_, f) => z.reduce((s, d) => s + d[f], 0));
  const score = (x: number) => (x > 0 ? 1 : x < 0 ? 0 : 0.5);
  // One classifier per feature ("the longer one is arm A"), plus one that combines them all.
  const single = Array.from(
    { length: k },
    (_, f) => diffs.reduce((s, d) => s + score(Math.sign(d[f]) * Math.sign(signSum[f] - Math.sign(d[f]))), 0) / n,
  );
  const combined = z.reduce((s, d) => s + score(d.reduce((dot, v, f) => dot + v * (zSum[f] - v), 0)), 0) / n;
  return [...single, combined];
}

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type ArmGuess = {
  pass: boolean;
  cases: number;
  accuracy: number;
  bestClassifier: string;
  byClassifier: Record<string, number>;
  pValue: number;
  reason: string;
};

/**
 * The gate. The statistic is the best accuracy over all classifiers, and the null distribution swaps arm labels
 * within cases and takes the same maximum, so trying many features does not inflate false alarms. Passing means no
 * leak was detected at this sample size, not that none exists.
 */
export function armGuessTest(pairs: ArmPair[], { alpha = 0.05, permutations = 2000, seed = 15, minCases = MIN_CASES } = {}): ArmGuess {
  if (new Set(pairs.map((p) => p.caseId)).size !== pairs.length) throw new Error("arm-guess test needs one pair per case");
  if (pairs.length < minCases) {
    return { pass: false, cases: pairs.length, accuracy: NaN, bestClassifier: "", byClassifier: {}, pValue: NaN, reason: `only ${pairs.length} cases; need ${minCases} to detect a leak` };
  }
  const names = [...Object.keys(shapeFeatures("")), "combined"];
  const diffs = pairs.map((p) => {
    const a = shapeFeatures(p.first);
    const b = shapeFeatures(p.second);
    return Object.keys(a).map((f) => a[f] - b[f]);
  });
  const observed = looAccuracies(diffs);
  const accuracy = Math.max(...observed);
  const random = seeded(seed);
  let atLeast = 1;
  for (let i = 0; i < permutations; i++) {
    const swapped = diffs.map((d) => (random() < 0.5 ? d.map((v) => -v) : d));
    if (Math.max(...looAccuracies(swapped)) >= accuracy - 1e-12) atLeast++;
  }
  const pValue = atLeast / (permutations + 1);
  const pass = !(accuracy > 0.5 && pValue < alpha);
  const bestClassifier = names[observed.indexOf(accuracy)];
  return {
    pass,
    cases: pairs.length,
    accuracy,
    bestClassifier,
    byClassifier: Object.fromEntries(names.map((n, i) => [n, observed[i]])),
    pValue,
    reason: pass ? "no leak detected at this sample size" : `arm identity recoverable from ${bestClassifier}: ${(100 * accuracy).toFixed(0)}% leave-one-out, p=${pValue.toFixed(4)}`,
  };
}

/** Format constraints for every case and the arm-guess test for every pair of arms. */
export function blindingGate(answers: Record<string, Record<string, string>>, constraints = DEFAULT_CONSTRAINTS) {
  const arms = Object.keys(answers);
  if (arms.length < 2) throw new Error("blinding needs at least two arms");
  const caseIds = Object.keys(answers[arms[0]]).sort();
  for (const arm of arms) {
    if (Object.keys(answers[arm]).sort().join("\n") !== caseIds.join("\n")) throw new Error(`arm ${arm} does not cover the same cases`);
  }
  const format = caseIds.flatMap((id) => checkFormat(id, Object.fromEntries(arms.map((a) => [a, answers[a][id]])), constraints));
  const guesses = arms.flatMap((first, i) =>
    arms.slice(i + 1).map((second) => ({
      first,
      second,
      ...armGuessTest(caseIds.map((caseId) => ({ caseId, first: answers[first][caseId], second: answers[second][caseId] }))),
    })),
  );
  return { pass: format.length === 0 && guesses.every((g) => g.pass), format, guesses };
}
