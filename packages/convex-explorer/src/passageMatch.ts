import type { Article, ArticleTable, Fields } from "./api";
import { text } from "./format";

export type Match = {
  block: string;
  location: string;
  approximate?: boolean;
  /** The row the note attaches to: the one the recorded location names, or the first matched. */
  row?: number;
  /** Every row a flattened multi-row table quote covers, in table order. */
  rows?: number[];
  start?: number;
  end?: number;
};

// Store offsets in the original UTF-16 text, including collapsed runs of spaces.
function normalize(value: string, offsets?: number[]) {
  let result = "";
  for (const m of value.matchAll(/\s+|./gu)) {
    const part = m[0]
      .replace(/^\s+$/, " ")
      .replace(/[−–—‐‑]/g, "-")
      .replace(/[“”]/g, '"')
      .replace(/[‘’]/g, "'")
      .toLowerCase();
    result += part;
    if (offsets) for (let i = 0; i < part.length; i++) offsets.push(m.index! + i);
  }
  offsets?.push(value.length);
  return result;
}
const tokens = (s: string) => [...s.matchAll(/\d+(?:\.\d+)?|\p{L}+/gu)];
const numbers = (s: string): string[] => s.match(/\d+(?:\.\d+)?/g) ?? [];
const tableNumber = (s: string) => /\btable\s*([a-z]?\d+[a-z]?)\b/i.exec(s)?.[1]?.toLowerCase();

function fuzzy(quote: string, paragraph: string) {
  const significant = (s: string) => tokens(s).filter(m => m[0] !== "of" && m[0] !== "to");
  const words = significant(quote);
  const body = significant(paragraph);
  if (words.length < 5 || body.length < 5) return;
  // Look for a distinctive consecutive phrase. Missing punctuation or a
  // split phrase is OK, changing a quoted estimate is not.
  const digits = numbers(quote);
  const present = new Set(numbers(paragraph));
  if (digits.some(n => !present.has(n))) return;
  const width = digits.length >= 2 ? 4 : 7;
  if (words.length < width) return;
  const anchors = new Set<string>();
  const phrase = (list: RegExpMatchArray[], i: number) =>
    list
      .slice(i, i + width)
      .map(m => m[0])
      .join(" ");
  for (let i = 0; i <= words.length - width; i++) anchors.add(phrase(words, i));
  let first = -1,
    last = -1,
    covered = 0;
  for (let i = 0; i <= body.length - width; i++) {
    if (!anchors.has(phrase(body, i))) continue;
    if (first < 0) first = i;
    covered += i + width - Math.max(i, last);
    last = i + width;
  }
  if (first < 0 || covered < words.length * 0.6 || last - first > words.length * 1.6) return;
  const start = body[first]!.index!;
  const end = body[last - 1]!.index! + body[last - 1]![0].length;
  const fragment = paragraph.slice(start, end);
  if (digits.length && numbers(fragment).join() !== digits.join()) return;
  // Punctuation folding must not silently flip a sign, inequality or negation.
  const qualifiers = (s: string) =>
    (s.match(/(?<![\d.])-\s*(?=\d)|[<>≤≥]|\b(?:not|no|never|without)\b/g) ?? []).join("").replace(/\s/g, "");
  const prefix = paragraph.slice(0, start).match(/(?:^|[^\d.])([-<>≤≥]\s*)$/)?.[1] ?? "";
  if (qualifiers(quote) !== qualifiers(prefix + fragment)) return;
  return { start, end, approximate: true };
}

function cell(s: string) {
  return normalize(s).trim().replace(/\s+/g, "");
}
const compact = (s: string) => normalize(s).replace(/[\s|]+/g, "");

/**
 * A quote that flattens several rows of one table ("Any TEAE 221 (99) 219 (99)\nAny grade 3/4 TEAE 96 (43) ...")
 * matches no single row. Find each row (or a run of its cells that starts at its label) inside the quote. It counts
 * only if at least two rows are found and every digit of the quote lies inside a found row or header, so a changed
 * number never matches.
 */
function multiRow(quote: string, table: Pick<ArticleTable, "headers" | "rows">, hint: string) {
  if (quote.length < 20 || !/\d/.test(quote)) return;
  const covered = new Uint8Array(quote.length);
  const mark = (cells: string[], requireLabel: boolean) => {
    const windows: string[] = [];
    for (let i = 0; i < (requireLabel && cells[0]?.trim() ? 1 : cells.length); i++)
      for (let j = cells.length; j >= i + 2; j--) windows.push(compact(cells.slice(i, j).join("")));
    for (const w of windows.sort((a, b) => b.length - a.length)) {
      if (w.length < 6) continue;
      let found = false;
      for (let at = quote.indexOf(w); at >= 0; at = quote.indexOf(w, at + 1)) {
        const before = quote.slice(0, at),
          after = quote.slice(at + w.length);
        if ((/^\d/.test(w) && /[\d.]$/.test(before)) || (/[\d)%]$/.test(w) && /^[\d.]/.test(after))) continue;
        covered.fill(1, at, at + w.length);
        found = true;
      }
      if (found) return /\d/.test(w);
    }
    return false;
  };
  for (const header of table.headers) mark(header, false);
  const hits = table.rows.flatMap((row, index) => (mark(row, true) ? [index] : []));
  if (hits.length < 2) return;
  for (let i = 0; i < quote.length; i++) if (/\d/.test(quote[i]!) && !covered[i]) return;
  const coverage = covered.reduce((n, c) => n + c, 0) / quote.length;
  if (coverage < 0.8) return;
  // Attach the note to the row the recorded location names, if it names one.
  let focus = hits[0]!,
    longest = 0;
  for (const index of hits) {
    const name = normalize(table.rows[index]![0] ?? "").trim();
    if (name.length > 3 && name.length > longest && hint.includes(name)) {
      focus = index;
      longest = name.length;
    }
  }
  return { rows: hits, row: focus, approximate: coverage < 0.98 };
}

export function matchPassage(article: Pick<Article, "abstract" | "sections">, source: Fields): Match | null {
  const quote = normalize(text(source.text)).trim();
  if (!quote) return null;
  const hint = normalize(text(source.section) + " " + text(source.location));
  const wanted = tableNumber(hint);
  const cells = quote.includes("|") ? quote.split("|").map(cell) : null;
  const flat = compact(text(source.text));
  let best: Match | null = null;
  let score = 0;
  function consider(candidate: Match, rank: number) {
    if (rank > score) {
      best = candidate;
      score = rank;
    } else if (rank === score && (candidate.row != null || candidate.approximate)) {
      best = null; // Prefer a pinned quote to guessing between identical rows.
    }
  }
  function prose(id: string, value: string, location: string, heading: string, abstract: boolean) {
    if (cells || (abstract && wanted)) return;
    const offsets: number[] = [];
    const normalized = normalize(value, offsets);
    let i = normalized.indexOf(quote);
    // A quote that starts or ends with a number may be a substring of a different estimate.
    while (
      i >= 0 &&
      ((/^\d/.test(quote) && /[\d.−-]$/.test(normalized.slice(0, i))) ||
        (/\d$/.test(quote) && /^(?:\d|\.\d)/.test(normalized.slice(i + quote.length))))
    ) {
      i = normalized.indexOf(quote, i + 1);
    }
    const range = i >= 0 ? { start: i, end: i + quote.length, approximate: false } : fuzzy(quote, normalized);
    if (!range) return;
    const priority =
      (abstract === hint.includes("abstract") ? 4 : 0) + (heading && hint.includes(normalize(heading)) ? 2 : 0);
    consider(
      {
        block: id,
        location,
        start: offsets[range.start],
        end: offsets[range.end],
        approximate: range.approximate,
      },
      (range.approximate ? 10 : 100) + priority,
    );
  }
  for (const p of article.abstract) prose(p.id, p.text, "Abstract", p.heading ?? "", true);
  for (const s of article.sections) {
    for (const b of s.blocks) {
      if (b.type === "paragraph") {
        prose(b.id, b.text, s.heading, s.heading, false);
        continue;
      }
      const number = tableNumber(b.label ?? "");
      if (wanted && number && number !== wanted) continue;
      const header = cell(b.headers.flat().join(""));
      const overlap = text(source.tableHeader)
        .split("|")
        .map(cell)
        .filter(c => c && header.includes(c)).length;
      const tableRank = (wanted && number === wanted ? 10 : 0) + Math.min(8, overlap);
      const location = [s.heading, b.label?.replace(/\.$/, "") || "Table"].join(" · ");
      // An identical row can occur under different event groups in one table.
      // Prefer the closest preceding group named in the recorded location.
      const group = (s: string) => normalize(s).replace(/\b(?:aes|adverse events)\b/g, "events");
      const context = group(hint);
      let preceding = -1;
      b.rows.forEach((row, index) => {
        const rank = tableRank + (preceding < 0 ? 0 : 1 / (index - preceding));
        const heading = group(row[0] ?? "");
        if (heading.length > 5 && context.includes(heading)) preceding = index;
        const candidate = { block: b.id, row: index, location };
        if (!cells) {
          const value = normalize(row.join(" "));
          if (value.includes(quote)) consider(candidate, 100 + rank);
          else if (fuzzy(quote, value)) consider({ ...candidate, approximate: true }, 10 + rank);
          return;
        }
        const values = row.map(cell);
        const matches = values.some((_, i) => cells.every((c, j) => values[i + j] === c));
        if (matches) consider(candidate, 100 + rank);
        else if (
          values.length === cells.length &&
          cells.every(
            (c, j) =>
              values[j] === c ||
              values[j]!.replace(/[a-z†‡*]$/, "") === c ||
              c.replace(/[a-z†‡*]$/, "") === values[j],
          )
        )
          consider({ ...candidate, approximate: true }, 50 + rank);
      });
      const rows = multiRow(flat, b, hint);
      if (rows) consider({ block: b.id, location, ...rows }, (rows.approximate ? 45 : 90) + tableRank);
    }
  }
  return best;
}
