/** What a source conflict is about, so a reader can tell a rounding slip from a different estimate. */
export type ConflictKind = "Estimate" | "P value" | "Definition" | "Analysis set" | "Rounding";

const kinds: Record<string, ConflictKind> = {
  estimate: "Estimate",
  "p-value": "P value",
  pvalue: "P value",
  p: "P value",
  definition: "Definition",
  "analysis-set": "Analysis set",
  population: "Analysis set",
  denominator: "Analysis set",
  rounding: "Rounding",
};

const numbers = (s: string) => (s.replace(/[−–—]/g, "-").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

/** Two printed numbers that agree once the more precise one is rounded to the other's decimals. */
function rounds(a: string, b: string) {
  const decimals = (s: string) => s.split(".")[1]?.length ?? 0;
  const [coarse, fine] = decimals(a) <= decimals(b) ? [a, b] : [b, a];
  if (decimals(coarse) === decimals(fine)) return false;
  const factor = 10 ** decimals(coarse);
  return Math.abs(Math.round(Number(fine) * factor) / factor - Number(coarse)) < 1e-9;
}

/**
 * The stored kind when the corpus records one; otherwise a light reading of the two quotes and the note. The
 * fallback only ever names the type of disagreement; it never decides which side is right.
 */
export function classifyConflict(kept: string, conflicting: string, note = "", stored?: string | null): ConflictKind {
  const known = stored ? kinds[stored.toLowerCase().replace(/[\s_]+/g, "-")] : undefined;
  if (known) return known;
  const context = (note + " " + conflicting + " " + kept).toLowerCase();
  if (/\brandomi[sz]ed\b|\bintention[- ]to[- ]treat\b|\bitt\b|\bper[- ]protocol\b|\bevaluable\b|\bsafety (?:population|set)\b|\btreated (?:population|patients)\b|\bstarted treatment\b|\banaly[sz]ed\b|\bdenominator\b|\benrolled\b/.test(note.toLowerCase()))
    return "Analysis set";
  if (/\bdefin|\bcriteri|\bcounted\b|\bclassif|\bincluded\b|\bexcluded\b/.test(note.toLowerCase())) return "Definition";
  const a = kept.replace(/[−–—]/g, "-").match(/\d+(?:\.\d+)?/g) ?? [];
  const b = conflicting.replace(/[−–—]/g, "-").match(/\d+(?:\.\d+)?/g) ?? [];
  const onlyA = a.filter(x => !b.some(y => Number(y) === Number(x)));
  const onlyB = b.filter(y => !a.some(x => Number(x) === Number(y)));
  if (onlyA.length && onlyA.length === onlyB.length && onlyA.every((x, i) => rounds(x, onlyB[i]!))) return "Rounding";
  const pNear = (s: string, n: string) =>
    new RegExp("\\bp\\s*(?:value)?\\s*[=<>≤≥]\\s*" + n.replace(".", "\\.") + "\\b", "i").test(s.replace(/[−–—]/g, "-"));
  if ((onlyA.length && onlyA.every(n => pNear(kept, n))) || (onlyB.length && onlyB.every(n => pNear(conflicting, n))))
    return "P value";
  if (/\bp[- ]?value|\bp\s*[=<>]/.test(note.toLowerCase())) return "P value";
  if (/\bround/.test(context)) return "Rounding";
  if (numbers(kept).length || numbers(conflicting).length) return "Estimate";
  return "Definition";
}

export type DiffToken = { text: string; changed: boolean };

const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[−–—‐‑]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

/**
 * A word-level diff of two quotes: the tokens each side does not share with the other are marked changed. Numbers
 * are whole tokens, so "35.7" against "35.8" marks the number, not one digit. Whitespace is kept as unchanged text.
 */
export function diffTokens(a: string, b: string, limit = 800): { a: DiffToken[]; b: DiffToken[] } | null {
  const split = (s: string) => s.match(/\s+|\d+(?:[.,]\d+)*%?|[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) ?? [];
  const ta = split(a),
    tb = split(b);
  const wa = ta.filter(t => !/^\s+$/.test(t)),
    wb = tb.filter(t => !/^\s+$/.test(t));
  if (!wa.length || !wb.length || wa.length > limit || wb.length > limit) return null;
  const fa = wa.map(fold),
    fb = wb.map(fold);
  // Longest common subsequence over word tokens.
  const n = fa.length,
    m = fb.length;
  const table = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      table[i]![j] = fa[i] === fb[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
  const keepA = new Array<boolean>(n).fill(false),
    keepB = new Array<boolean>(m).fill(false);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (fa[i] === fb[j]) {
      keepA[i++] = true;
      keepB[j++] = true;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) i++;
    else j++;
  }
  const mark = (tokens: string[], keep: boolean[]) => {
    let w = 0;
    const out: DiffToken[] = [];
    for (const t of tokens) {
      const changed = /^\s+$/.test(t) ? false : !keep[w++];
      const last = out[out.length - 1];
      // Merge runs so a changed phrase is one highlight, including the spaces inside it.
      if (last && (last.changed === changed || (/^\s+$/.test(t) && last.changed))) last.text += t;
      else out.push({ text: t, changed });
    }
    // A trailing space inside a changed run belongs outside it.
    return out.flatMap(token => {
      const m = token.changed ? /^(.*?)(\s+)$/s.exec(token.text) : null;
      return m ? [{ text: m[1]!, changed: true }, { text: m[2]!, changed: false }] : [token];
    });
  };
  return { a: mark(ta, keepA), b: mark(tb, keepB) };
}
