/**
 * Aho-Corasick matcher for entity names in prose. Builds one automaton over every name and alias
 * (lower-cased) and scans a paragraph once, instead of running thousands of regular expressions.
 *
 * Match rules: case-insensitive unless an entry is marked `exact`. Then the text must either match the pattern's case or
 * be written wholly in capitals, so the acronym "HAS" is not found in "has" or "Has", nor the trial PLATINUM in
 * "platinum", while "CCRCC" still finds "ccRCC". Where two patterns share their letters ("PRCC", the gene, and "pRCC",
 * papillary renal cell carcinoma), the one the text spells exactly wins, and the words link to one thing only: if
 * that thing is already linked earlier in the paragraph, the other does not take the words instead. A hit must sit on word boundaries (no letter, digit or hyphen on either
 * side, so "HER2" does not fire inside "HER2-low", and "PD-1" does not fire inside "PD-L1"); when hits
 * overlap the leftmost one wins, and among hits starting at the same place the longest wins, so
 * "HER2-low" beats "HER2". Pure and browser-safe.
 */

export type MatchEntry<T> = { pattern: string; ref: T; /** Match only where the text shows the pattern's capitals. */ exact?: boolean };
export type Match<T> = { start: number; end: number; ref: T; pattern: string; /** An exact pattern the text spells in its own case. */ cased?: boolean };

const LOWER = /\p{Ll}/u;

type Node = { next: Map<string, number>; fail: number; out: number[] };

export type Matcher<T> = { nodes: Node[]; entries: MatchEntry<T>[] };

export function buildMatcher<T>(entries: MatchEntry<T>[]): Matcher<T> {
  const nodes: Node[] = [{ next: new Map(), fail: 0, out: [] }];
  entries.forEach((e, ei) => {
    let cur = 0;
    for (const ch of e.pattern.toLowerCase()) {
      let nx = nodes[cur].next.get(ch);
      if (nx === undefined) { nx = nodes.length; nodes.push({ next: new Map(), fail: 0, out: [] }); nodes[cur].next.set(ch, nx); }
      cur = nx;
    }
    nodes[cur].out.push(ei);
  });
  // Breadth-first failure links.
  const queue: number[] = [];
  for (const nx of nodes[0].next.values()) { nodes[nx].fail = 0; queue.push(nx); }
  for (let qi = 0; qi < queue.length; qi++) {
    const u = queue[qi];
    for (const [ch, v] of nodes[u].next) {
      let f = nodes[u].fail;
      while (f && !nodes[f].next.has(ch)) f = nodes[f].fail;
      const t = nodes[f].next.get(ch);
      nodes[v].fail = t !== undefined && t !== v ? t : 0;
      nodes[v].out.push(...nodes[nodes[v].fail].out);
      queue.push(v);
    }
  }
  return { nodes, entries };
}

const ASCII_WORD = new Uint8Array(128);
for (let c = 48; c <= 57; c++) ASCII_WORD[c] = 1; // 0-9
for (let c = 65; c <= 90; c++) ASCII_WORD[c] = 1; // A-Z
for (let c = 97; c <= 122; c++) ASCII_WORD[c] = 1; // a-z
ASCII_WORD[45] = 1; // '-'
const UNICODE_WORD = /[\p{L}\p{N}-]/u;
const isWordChar = (c: string | undefined) => {
  if (!c) return false;
  const code = c.charCodeAt(0);
  return code < 128 ? ASCII_WORD[code] === 1 : UNICODE_WORD.test(c);
};

/** Every boundary-respecting occurrence, before overlap resolution. */
export function scan<T>(m: Matcher<T>, text: string): Match<T>[] {
  const lower = text.toLowerCase();
  // toLowerCase can change string length for a few scripts; fall back to per-character lowering then.
  const src = lower.length === text.length ? lower : Array.from(text, (c) => { const l = c.toLowerCase(); return l.length === 1 ? l : c; }).join("");
  const hits: Match<T>[] = [];
  const nodes = m.nodes;
  const entries = m.entries;
  let state = 0;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    let nx = nodes[state].next.get(ch);
    while (nx === undefined && state) {
      state = nodes[state].fail;
      nx = nodes[state].next.get(ch);
    }
    state = nx ?? 0;
    const out = nodes[state].out;
    for (let oi = 0; oi < out.length; oi++) {
      const e = entries[out[oi]];
      const start = i - e.pattern.length + 1, end = i + 1;
      if (isWordChar(src[start - 1]) || isWordChar(src[end])) continue;
      if (e.exact) {
        const written = text.slice(start, end);
        if (written === e.pattern) { hits.push({ start, end, ref: e.ref, pattern: e.pattern, cased: true }); continue; }
        if (LOWER.test(written)) continue;
      }
      hits.push({ start, end, ref: e.ref, pattern: e.pattern });
    }
  }
  return hits;
}

/**
 * Non-overlapping matches, leftmost-longest, at most one per distinct key (first occurrence), skipping
 * refs for which `skip` returns true, capped at `max`.
 */
export function findMatches<T>(m: Matcher<T>, text: string, opts: { key: (ref: T) => string; skip?: (ref: T) => boolean; max?: number } ): Match<T>[] {
  const all = scan(m, text).filter((h) => !opts.skip?.(h.ref)).sort((a, b) => a.start - b.start || b.end - a.end || Number(!!b.cased) - Number(!!a.cased));
  const out: Match<T>[] = [];
  const seen = new Set<string>();
  let pos = 0, prev: Match<T> | undefined;
  for (const h of all) {
    // Only the best of several patterns on the same words is considered.
    const same = prev && prev.start === h.start && prev.end === h.end;
    prev = h;
    if (same || h.start < pos) continue;
    const k = opts.key(h.ref);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(h);
    pos = h.end;
    if (opts.max && out.length >= opts.max) break;
  }
  return out;
}
