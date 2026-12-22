/**
 * npx tsx scripts/reasoning/verify-fulltext-spans.ts [--pmid 34380663,35864254] [--limit 25] [--json] [--no-supplement] [--strict] [--cloud-first]
 * --abstract-only --pmid <ids> [--pins PMID:provider:sha256,...] checks exact abstract source, context and conflict spans.
 * Repeat --pmid to add IDs. Apply the limit after filtering in corpus order.
 * --trace saves a local receipt, including failed checks, under ~/.onco-modal/span-traces. One check per non-abstract result plus one per contextHeader.
 * A table match checks cell order, not the interpretation of merged headings.
 * Only XML captions verify figure quotes. An appendix or supplement location is a lead too, unless its
 * text is found in the text layer of the paper's open-access supplement (pdftotext for PDFs, the document XML for
 * DOCX; never OCR): then it is `matched-supplement`, counted as matched, with the file and PDF page that hold it.
 * tableAudit reports caption agreement separately. A wrong table never changes quotation status or --strict.
 * Supplement checks need poppler's pdftotext; without it the run stops and names the missing tool. --no-supplement
 * skips the supplement step (the Modal image has no pdftotext), leaving every appendix span a lead.
 */
import { checkAbstractRow, fetchAbstract, parsePins, type AbstractRow } from "./abstract-source";
import { recordEval, runKey } from "../evals/capture";
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { convexEdition } from "../../src/lib/convex-edition";
import { loadPoolBundles, poolOverlayPaths } from "../../src/lib/pool-bundle";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { detachTableNote, flatSourceQuote, flattenPowers, markPowers, prepareTableCells, squash } from "./jats-text";
import { resultLocator, resultQuotes } from "./result-locator";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM } from "jsdom";
import { IMAGE_ONLY_CHARS, MissingToolError, pagesOf, supplementFiles, textChars,
  type PdfText, type SupplementOptions, type Supplements, type TextMode } from "./supplements";

export type Span = AbstractRow & { id: string; source: { url?: string } };
type DocumentId = { pmid: string; pmcid: string };
type Status = "matched-body" | "matched-table" | "matched-footnote" | "matched-figure-caption" | "matched-supplement" | "mismatch"
  | "in-supplementary-appendix" | "in-figure" | "xml-unavailable";
type RequestXml = (url: string, init: RequestInit) => Promise<Response>;
const punctuation = (s: string) => s.replace(/[‐‑‒–—−]/gu, "-").replace(/(\d)[·⋅](?=\d)/g, "$1.");
export const normalize = (s: string) => punctuation(s.replace(/\s+/gu, " ").trim());
// JATS may wrap an interval after its comma (e.g. 0.56,<break/>1.93).
// Keep the comma and every digit. Never collapse spaces inside digit groups.
const joinBounds = (s: string) => s.replace(/(\d+\.\d+), +(?=[+-]?\d+\.\d+)/g, "$1,");
export const tableText = (s: string) => joinBounds(normalize(s));
const content = (el: Element | null) => normalize(el?.textContent ?? "");

// The JATS manifest can contain several files. Keep all candidates rather than
// attributing an appendix to the first link (which might be the protocol).
function manifest(article: Element) {
  const files = new Map<string, { href: string; label?: string }>();
  for (const item of article.querySelectorAll("supplementary-material")) {
    const label = content(item.querySelector("label, caption > title")) || undefined;
    for (const link of [item, ...item.querySelectorAll("media, ext-link, graphic")]) {
      const href = link.getAttribute("xlink:href") || link.getAttribute("href");
      if (href && !files.get(href)?.label) files.set(href, { label, href });
    }
  }
  return [...files.values()];
}

export function readTable(wrap: Element, legacy = prepareTableCells(wrap)) {
  // The digest prints these strings verbatim. Fold thin spaces and punctuation only for comparison.
  const quote = (el: Element | null) => squash(el?.textContent ?? "");
  const label = quote(wrap.querySelector(":scope > label"));
  const caption = quote(wrap.querySelector(":scope > caption"));
  const number = /\bTable\s*(\d+[a-z]?)\b/i.exec(label)?.[1]?.toLowerCase();
  const notes = [...wrap.querySelectorAll("fn")].map(quote);
  for (const fn of wrap.querySelectorAll("fn")) detachTableNote(fn);
  for (const foot of wrap.querySelectorAll("table-wrap-foot")) {
    if (quote(foot)) notes.push(quote(foot));
    foot.remove();
  }
  // JATS allows tr directly in table as well as within thead/tbody/tfoot.
  const headers: string[][] = [], legacyRows: string[][] = [], legacyHeaders: string[][] = [];
  const rows = [...wrap.querySelectorAll("tr")].map(row => {
    const cells = [...row.querySelectorAll(":scope > th, :scope > td")];
    const values = cells.map(cell => joinBounds(quote(cell)));
    const header = row.closest("thead") || cells.every(cell => cell.matches("th"));
    if (header) headers.push(values);
    // Match either rendering of this physical row, never arbitrary joins of adjacent digits.
    if (cells.some(cell => legacy.has(cell))) {
      const old = cells.map((cell, i) => legacy.has(cell) ? joinBounds(squash(legacy.get(cell)!)) : values[i]);
      legacyRows.push(old);
      if (header) legacyHeaders.push(old);
    }
    return values;
  });
  return { label, caption, number, notes, rows, headers, legacyRows, legacyHeaders, text: normalize(rows.flat().map(tableText).join(" ")) };
}

type InspectTable = (wrap: Element, footnotes: Element[]) => void;

/** Parse once per article. Separate structures before searching so that a
 * row, footnote, figure caption or supplement title cannot count as prose. */
function parseArticle(xml: string, expected?: DocumentId, inspectTable?: InspectTable) {
  const dom = new JSDOM(xml, { contentType: "text/xml" });
  try {
    const doc = dom.window.document;
    const article = doc.querySelector("article");
    if (!article || !article.querySelector(":scope > body")) throw new Error("no article body");
    if (expected) {
      const ids = article.querySelectorAll(":scope > front > article-meta > article-id");
      const pmid = [...ids].find(id => id.getAttribute("pub-id-type") === "pmid")?.textContent?.trim();
      const pmc = [...ids].find(id => ["pmc", "pmcid"].includes(id.getAttribute("pub-id-type") ?? ""))?.textContent?.trim();
      if (pmid !== expected.pmid || (pmc && pmc.replace(/^PMC/i, "") !== expected.pmcid.slice(3))) {
        throw new Error("unconfirmed article identity");
      }
    }
    // Review evidence can quote the published abstract, which may differ from the indexed abstract.
    const abstracts = [...article.querySelectorAll(":scope > front > article-meta > abstract")].map(el => {
      for (const block of el.querySelectorAll("title, p, sec, break")) {
        block.before(" ");
        block.after(" ");
      }
      const flat = el.textContent ?? "";
      const copy = el.cloneNode(true) as Element;
      markPowers(copy);
      return [...new Set([flat, copy.textContent ?? ""])];
    }).flat();
    for (const el of article.querySelectorAll("abstract, trans-abstract, ref-list, sub-article, response")) el.remove();
    const supplements = manifest(article);
    const version = content(article.querySelector(':scope > front > article-meta > article-id[pub-id-type="pmcid-ver"]'));
    const archive = version ? { version, hrefs: supplements.map(s => s.href) } : undefined;
    article.querySelector("front")?.remove();
    for (const el of article.querySelectorAll("p, sec, title, label, caption, td, th, tr, break, list-item, fn, fig, table-wrap, disp-quote")) {
      el.before(" ");
      el.after(" ");
    }
    if (!content(article.querySelector("body"))) throw new Error("empty article body");
    // Preserve punctuation and printed digits before table preparation inserts exponent markers.
    const verbatim = article.textContent ?? "";
    const legacy = prepareTableCells(article);
    const text = content(article);
    for (const el of article.querySelectorAll("supplementary-material")) el.replaceWith("\0");
    // A panel can have its own label even when it lacks a text caption.
    const figureKeys = new Set([...article.querySelectorAll("fig > label")].map(el => figureKey(content(el))));
    const figureCaptions = [...article.querySelectorAll("fig > caption")].map(caption => {
      const label = content(caption.parentElement!.querySelector(":scope > label"));
      // Keep title and paragraphs together, but never search plot descriptions or nested figures.
      const copy = caption.cloneNode(true) as Element;
      for (const el of copy.querySelectorAll("graphic, alt-text, long-desc, fig, table-wrap")) el.replaceWith("\0");
      return { label, key: figureKey(label), text: content(copy) };
    });
    for (const el of article.querySelectorAll("fig")) el.replaceWith("\0");
    const tables = [...article.querySelectorAll("table-wrap")].map(wrap => {
      // Retain the detached nodes for the grid only. The verifier still matches the
      // original whole notes, even when a footer contains several marked paragraphs.
      const footnotes = inspectTable ? [...wrap.querySelectorAll("fn, table-wrap-foot")] : [];
      const table = readTable(wrap, legacy);
      // Allow the grid to inspect geometry after the same exclusions, spacing and footnote removal.
      inspectTable?.(wrap, footnotes);
      return table;
    });
    for (const wrap of article.querySelectorAll("table-wrap")) wrap.replaceWith("\0");
    const notes = [...article.querySelectorAll("fn")].map(content);
    for (const fn of article.querySelectorAll("fn")) fn.replaceWith("\0");
    return { text, verbatim, abstracts, body: content(article.querySelector("body")), figureKeys, figureCaptions, tables, notes, supplements, archive };
  } finally {
    dom.window.close();
  }
}

export function normalizeFullTextXml(xml: string, expected?: DocumentId): string {
  return parseArticle(xml, expected).text;
}

/** Never join ellipsis fragments, reorder numbers, change signs or fold case.
 * A partial digit sequence at either end must not turn 120 into 12. */
export function matchesFullTextSpan(text: string, normalizedArticle: string): boolean {
  const span = normalize(text);
  // A quote taken before powers of ten were marked still reads 109 for 10^9.
  return matchesLiteralSpan(span, normalizedArticle) || matchesLiteralSpan(span, flattenPowers(normalizedArticle));
}

/** Compare already-normalised strings without substituting any characters. */
export function matchesLiteralSpan(span: string, normalizedArticle: string): boolean {
  return !literalOffsets(span, normalizedArticle).next().done;
}

function* literalOffsets(span: string, normalizedArticle: string) {
  if (!span) return;
  for (let i = normalizedArticle.indexOf(span); i >= 0; i = normalizedArticle.indexOf(span, i + 1)) {
    const before = normalizedArticle.slice(0, i);
    const after = normalizedArticle.slice(i + span.length);
    if (/^[\p{L}\d]/u.test(span) && /[\p{L}\d]$/u.test(before)) continue;
    if (/[\p{L}\d]$/u.test(span) && /^[\p{L}\d]/u.test(after)) continue;
    if (/^\d/.test(span) && /(?:[+.·⋅‐‑‒–—−-]|\d,)$/.test(before)) continue;
    if (/^[.·⋅]\d/.test(span) && /[+\d‐‑‒–—−-]$/.test(before)) continue;
    if (/\d$/.test(span) && /^[.,·⋅]\d/.test(after)) continue;
    yield i;
  }
}

function containsCells(rows: string[][], cells: string[]) {
  if (!cells.some(Boolean)) return false;
  if (rows.some(row => row.some((_, i) =>
    i + cells.length <= row.length && cells.every((cell, j) => tableText(row[i + j]) === cell)))) return true;
  // A literal pipe inside a JATS cell looks like a delimiter in the digest.
  // Compare the joined text, still starting and ending on whole cells in one row.
  const quote = cells.join("|");
  return rows.some(row => {
    if (!row.some(cell => cell.includes("|"))) return false;
    const values = row.map(cell => tableText(cell).replace(/\s*\|\s*/g, "|"));
    return values.some((value, i) => {
      let joined = value;
      while (joined.length < quote.length && ++i < values.length) joined += "|" + values[i];
      return joined === quote;
    });
  });
}

const extendedTable = /^\s*extended\s+data\s+table\s*(\d+[a-z]?)\b/i;
// Figure 1, Figure S1 and Extended Data Fig. 1 can all occur in the same article.
function figureKey(label: string) {
  const match = /\b(?:(extended\s+data|supplementary|supplemental)\s+)?fig(?:ure)?s?\.?\s*(s?)(\d+[a-z]?)\b/i.exec(label);
  if (!match || /\bappendix\b/i.test(label)) return;
  const number = match[3].toLowerCase();
  if (match[2] || match[1]?.toLowerCase().startsWith("supplement")) return "s" + number;
  if (/\b(?:supplementary|supplemental)\b/i.test(label)) return;
  return (match[1] ? "extended-" : "") + number;
}

const appendixWords = /\b(?:appendix|appendices|supplements?|supplementa(?:ry|l)|additional files?|extended data|online[- ](?:only|resources?|data)|web[- ]?(?:appendix|tables?|figures?)|e(?:tables?|figures?|figs?|appendix)(?:\d+[a-z]?)?|(?:tables?|figures?|figs?\.?)\s+(?:S|[SE]\d+[a-z]?))\b/i;

export function classify(source: Span["source"], article: ReturnType<typeof parseArticle>, header = false): Status {
  const status = classifyAsWritten(source, article, header);
  // Some sources print a power flat even in their XML (no superscript markup): read the quote that way once.
  const flat = flatSourceQuote(source.text);
  if (status !== "mismatch" || flat === source.text) return status;
  return classifyAsWritten({ ...source, text: flat }, article, header);
}

function classifyAsWritten(source: Span["source"], article: ReturnType<typeof parseArticle>, header: boolean): Status {
  const { location = "", text } = source;
  // Inline Extended Data tables have their own numbering. Neither an ordinary
  // Table 3 nor an unlabelled table can verify a quote from Extended Data Table 3.
  const extended = extendedTable.exec(location.replace(/^\s*results\s*[,;:]/i, ""))?.[1]?.toLowerCase();
  const number = extended ?? /^\s*table\s*(\d+[a-z]?)\b/i.exec(location)?.[1]?.toLowerCase();
  const tables = article.tables.filter(t => {
    if (!number) return true;
    if (extended) return t.number === number && extendedTable.test(t.label);
    return (!t.number || t.number === number) && !extendedTable.test(t.label);
  });
  if (header) {
    // Neither a matching body row nor an unnumbered table can establish column headings.
    const cells = text.split("|").map(tableText);
    return number && tables.some(t => t.number === number &&
      (containsCells(t.headers, cells) || containsCells(t.legacyHeaders, cells))) ? "matched-table" : "mismatch";
  }
  const figure = /\b(?:figures?|figs?)\b/i;
  const primary = location.split(/[,;:]/, 1)[0];
  const table = !!extended || /^\s*table\b/i.test(location);
  const key = figureKey(location);
  // A primary figure locator cannot be satisfied by a coincidental value in prose or a table.
  // Preserve prose matches for narrative locators like "Results, Outcomes, see Figure 2".
  const captionMatches = () => {
    // A panel may share the base figure caption. Never override an exact
    // label or cross between figure series.
    const target = key && !article.figureKeys.has(key) ? key.replace(/[a-z]$/, "") : key;
    return article.figureCaptions.some(c => (!target || c.key === target) && matchesFullTextSpan(text, c.text));
  };
  // Some publishers put S-numbered figures directly in the article. Only
  // their named captions can verify these spans without opening the appendix.
  const figureStatus = (): Status => {
    if (key && captionMatches()) return "matched-figure-caption";
    return key?.startsWith("s") ? "in-supplementary-appendix" : "in-figure";
  };
  if (!table && key?.startsWith("s") && figure.test(primary)) return figureStatus();
  if (!extended && appendixWords.test(primary) && !key?.startsWith("extended-")) return "in-supplementary-appendix";
  if (!table && (/^\s*(?:extended\s+data\s+)?fig(?:ure)?s?\b/i.test(primary) || (key && /\bcaption\b/i.test(location))))
    return figureStatus();
  const footnote = /\b(?:footnotes?|fn)\b/i.test(location);
  if (!table && !footnote && !text.includes("|") && matchesFullTextSpan(text, article.body)) return "matched-body";
  if (!table && key) return figureStatus();
  const matchesNote = (note: string) => matchesFullTextSpan(footnote ? text.replaceAll("|", " ") : text, normalize(note));
  if (tables.some(t => t.notes.some(matchesNote)) || (!table && article.notes.some(matchesNote))) return "matched-footnote";
  if (footnote) return extended ? "in-supplementary-appendix" : "mismatch";
  if (text.includes("|")) {
    const cells = text.split("|").map(tableText);
    if (tables.some(t => containsCells(t.rows, cells) || containsCells(t.legacyRows, cells))) return "matched-table";
  } else {
    const span = tableText(text);
    if (tables.some(t => matchesFullTextSpan(span, t.text))) return "matched-table";
  }
  if (extended || appendixWords.test(location)) return "in-supplementary-appendix";
  if (!table && !figure.test(location) && captionMatches()) return "matched-figure-caption";
  return figure.test(location) ? "in-figure" : "mismatch";
}

const supplementSpan = (text: string) => normalize(text.includes("|") ? text.split("|").map(normalize).join(" ") : text);

type Placement = { table: string; long?: boolean; reason?: never } | { table?: never; long?: never; reason: string };
type TableHit = { file: string; page: number } & ({ table: string; reason?: never } | { table?: never; reason: string });
type TableAudit = { status: "right-table" | "wrong-table" | "unresolved"; cited?: string; found: TableHit[]; reason?: string };

// A label's number: 4, 4a, S4, E1, A3, S2.1. Preserve prefixes and panel letters: Table 1, Table S1
// and eTable 1 can coexist. A filename like Table1.docx is not a second citation.
const labelNumber = String.raw`[a-z]?\d+(?:\.\d+)*[a-z]?`;
const tableLabel = new RegExp(String.raw`\b(e?table)(?:\s*(${labelNumber})|\s+([a-z])(?![\s.-]*\d))\b(?!\.(?:\d|docx?\b|pdf\b|xlsx?\b))`, "i");
function tableName(match: RegExpMatchArray) {
  return (match[1].toLowerCase() === "etable" ? "eTable " : "Table ") + (match[2] ?? match[3]).toUpperCase();
}
/** "Table S4" has series S and number 4; "Table 4" has no series. eTable is its own namespace. */
const labelParts = (name: string) => /^Table ([A-Z]?)(\d.*)$/.exec(name)?.slice(1) as [string, string] | undefined;

const mentionsTable = /(?<![a-z])(?:e|supp(?:l|lementary|lemental)?)?[-_]?tables?(?![a-z](?!\d))|\btab\./i;
const severalTables = new RegExp(String.raw`\be?tables?\s*${labelNumber}\s*(?:[-–—&]|and\b|to\b)\s*${labelNumber}\b|\be?tables\s+${labelNumber}`, "i");
const supplementWord = String.raw`(?:(?:supplementa(?:ry|l)|supplements?|appendix|appendices|additional files?|online|web[- ]?appendix)\b|suppl?\.|suppl\b)`;
const wordingBefore = new RegExp(String.raw`\b${supplementWord}`, "i");
const wordingBeside = new RegExp(String.raw`\b${supplementWord}\W*$`, "i");
// After the label, "supplemental oxygen" or "supplements" can describe the row, so require a named document.
const wordingAfter = /\b(?:supplementary (?:appendix|material|information|data)|(?:data|online) supplement|appendix)\b/i;

type Citation = { name: string; worded: boolean };

/** The one table a location cites, or why it cannot be read. Undefined when it names no table at all. */
function citedTable(location: string): Citation | { reason: string } | undefined {
  const labels = [...location.matchAll(new RegExp(tableLabel, "gi"))];
  if (!labels.length && !mentionsTable.test(location)) return;
  if (/\be?table\s*[a-z]\d+-\d+\b/i.test(location)) return { reason: "hyphenated table label, which could be a range" };
  if (severalTables.test(location)) return { reason: "several tables cited" };
  if (!labels.length) return { reason: "no readable table number in location" };
  // One label may be written twice, as in a file name. Words beside a plain number make it the S label too.
  const names = new Map<string, string[]>();
  for (const label of labels) {
    const name = tableName(label);
    const [series, number] = labelParts(name) ?? [];
    const family = series === "S" || (series === "" && wordingBeside.test(location.slice(0, label.index))) ? "supplement " + number : name;
    names.set(family, [...names.get(family) ?? [], name]);
  }
  if (names.size > 1) return { reason: "several different table labels cited" };
  const [group] = names.values();
  const first = labels[0];
  // Extended Data tables number separately from the S series.
  const worded = !/\bextended\s+data\b/i.test(location) && (wordingBefore.test(location.slice(0, first.index)) ||
    wordingAfter.test(location.slice(first.index + first[0].length)));
  return { name: group.find(name => labelParts(name)?.[0] === "S") ?? group[0], worded };
}

/** Assign only aligned rows after a heading on this page. Don't carry a caption across
 * prose, another heading, or a page break. Default-mode PDF text loses column layout.
 * `breaks` marks every change of caption; `printed` lists every caption, whether or not rows can be placed under it. */
function captionRows(page: string, pageNumber: number) {
  // Joining nonempty, normalized lines with one space yields exactly normalize(page).
  const rows: { start: number; end: number; placement: Placement }[] = [];
  const breaks: number[] = [];
  const printed: { table: string; long: boolean }[] = [];
  let placement: Placement = { reason: "no preceding table caption on page" };
  let gap = 0, offset = 0, lines = 0;
  let contents = false, unlabelledRows = false, previousHeading = false, labelled = false;
  let blanks = 0;
  for (const raw of page.split("\n")) {
    const line = normalize(raw);
    if (!line) { blanks++; continue; }
    const start = offset;
    offset += line.length + 1;
    const place = (next: Placement) => { placement = next; breaks.push(start); };
    // In particular, a caption below a DOCX table can precede many empty
    // paragraphs and the next table. Never attach it to that next block.
    if (blanks > 2 && placement.table) place({ reason: "gap after caption" });
    blanks = 0;
    // An author-manuscript running head ("Name et al.    9") is not a row of an unlabelled table.
    const head = /\bet al\.?(?:\t| {2,})\s*(\d+)\s*$/i.exec(raw);
    if (++lines <= 4 && !labelled && !rows.length && head && Number(head[1]) === pageNumber) continue;
    const label = tableLabel.exec(line);
    if (/^(?:(?:table of )?contents|list of (?:supplementary )?tables)\b/i.test(line)) contents = true;
    if (label || /^(?:(?:supplementary|supplemental) )?e?fig(?:ure)?\.?\s*[se]?\d/i.test(line)) {
      gap = 0;
      labelled = true;
      // A label immediately after uncaptioned data can be a bottom caption.
      // Consecutive labels can be a list of tables rather than a data heading.
      const ambiguous = unlabelledRows || previousHeading;
      const prefix = label && /^((?:(?:supplementary|supplemental|suppl?\.|appendix|online) )?)$/i.exec(line.slice(0, label.index));
      previousHeading = !!prefix;
      unlabelledRows = false;
      // Read only heading syntax. Caption wording can contradict the endpoint.
      const title = label ? line.slice(label.index + label[0].length) : "";
      const prose = /^ (?:shows?|summari[sz]es?|presents?|lists?|describes?|reports?|provides?|illustrates?|compares?)\b/i.test(title);
      const listed = contents || /\.{2,}|…|(?:\t| {3,})\d+\s*$/.test(raw);
      // A contents entry names a table without being its caption; a bottom caption still counts.
      if (prefix && !listed && !prose && /^(?:$|[.:|(-]| [(:-]| [A-Z])/.test(title)) printed.push({ table: tableName(label!), long: !!prefix[1] });
      if (!label || !prefix) place({ reason: "figure or in-text reference" });
      else if (listed) place({ reason: "possible contents entry" });
      else if (ambiguous) place({ reason: "possible bottom caption or list" });
      else if (/\bcont(?:inued|['’]?d)?\b/i.test(title)) place({ reason: "continued table" });
      else if (prose || !/^(?:$|[.:|-]| [:-]| [A-Z])/.test(title)) place({ reason: "unclear heading or in-text reference" });
      else place({ table: tableName(label), long: !!prefix[1] });
      continue;
    }
    previousHeading = false;
    if (/^(?:continued|cont['’]?d)\b/i.test(line)) {
      place({ reason: "continued table" });
    } else if (/\S(?:\t|[ \t]{2,})\S/.test(raw)) {
      rows.push({ start, end: offset - 1, placement });
      unlabelledRows = !placement.table;
      gap = 0;
    } else {
      unlabelledRows = false;
      if (/[.!?]$/.test(line)) contents = false;
      gap++;
      if (placement.table && (gap > 2 || (/[.!?]$/.test(line) && gap > 1))) place({ reason: "gap after caption" });
    }
  }
  return { rows, breaks, printed };
}

/** Does a row under this caption satisfy the citation? "Supplementary Table 4" and "Table S4" are one
 * table unless the supplement also prints a plain "Table 4"; then neither reading is safe. */
function judgeCaption(cite: Citation, hit: { table: string; long: boolean }, plain: Set<string>, series: Set<string>):
  { right: boolean; equivalent?: boolean; doubt?: string } {
  const [wanted, number] = labelParts(cite.name) ?? [];
  const [found, at] = labelParts(hit.table) ?? [];
  if (number === undefined || at !== number) return { right: hit.table === cite.name };
  if (wanted === "" && cite.worded) {
    if (found !== "" && found !== "S") return { right: false, doubt: `caption prints ${hit.table}, location cites ${cite.name}` };
    if (plain.has(number) && series.has(number)) return { right: false, doubt: `supplement prints both Table ${number} and Table S${number}` };
    return { right: true, equivalent: found === "S" };
  }
  if (wanted === "S" && found === "" && hit.long) {
    if (plain.has(number)) return { right: false, doubt: `supplement prints both Table ${number} and Supplementary Table ${number}` };
    return { right: true, equivalent: true };
  }
  return { right: hit.table === cite.name };
}

/** Audit every occurrence independently of the first-match quotation receipt.
 * Unreadable files or unplaced matches prevent a wrong-table warning. */
export function supplementTableAudit(location: string, text: string, supp?: Supplements, pdfText?: PdfText): TableAudit | undefined {
  const cite = citedTable(location);
  if (!cite) return;
  if ("reason" in cite) return { status: "unresolved", found: [], reason: "unchecked — " + cite.reason };
  const cited = cite.name;
  if (!supp) return { status: "unresolved", cited, found: [], reason: "unchecked — no supplement to read" };
  const span = supplementSpan(text);
  const found: TableHit[] = [];
  const captions: { table: string; long: boolean }[] = [];
  // Numbers printed as a plain "Table 4" and as "Table S4", anywhere in the supplement.
  const plain = new Set<string>(), series = new Set<string>();
  let incomplete = false;
  for (const file of supp.files) {
    try {
      const layout = pagesOf(file, "layout", pdfText);
      const second = file.type === "pdf" ? pagesOf(file, "default", pdfText) : [];
      for (let i = 0; i < Math.max(layout.length, second.length); i++) {
        const page = layout[i] ?? "";
        const { rows, breaks, printed } = captionRows(page, i + 1);
        for (const { table, long } of printed) {
          const [letter, number] = labelParts(table) ?? [];
          if (letter === "S") series.add(number!);
          else if (letter === "" && !long) plain.add(number!);
        }
        const hits = [...literalOffsets(span, normalize(page))];
        const other = second[i] ? [...literalOffsets(span, normalize(second[i]))].length : 0;
        if (!hits.length && !other) continue;
        const imageOnly = textChars(page) < IMAGE_ONLY_CHARS;
        const placements = new Map<string, Placement>();
        for (const start of hits) {
          // A wrapped quotation may run past its first row, but never across a change of caption.
          const row = imageOnly ? undefined : rows.find(r => start >= r.start && start < r.end);
          const placement: Placement = row && !breaks.some(at => at > row.start && at < start + span.length)
            ? row.placement : { reason: imageOnly ? "sparse or image-only page" : "no single aligned row" };
          placements.set(placement.table ? `${placement.table}\0${placement.long}` : placement.reason!, placement);
        }
        // Both modes describe the same physical page. An extra occurrence in
        // reading order cannot be placed using layout coordinates.
        if (other > hits.length) placements.set("default", { reason: "default PDF text only" });
        for (const { table, long, reason } of placements.values()) {
          if (table) captions.push({ table, long: !!long });
          const hit: TableHit = { file: file.name, page: i + 1, ...table ? { table } : { reason: reason! } };
          if (!found.some(seen => seen.file === hit.file && seen.page === hit.page && seen.table === hit.table && seen.reason === hit.reason))
            found.push(hit);
        }
      }
    } catch {
      // Looking past the verified match must not turn a successful strict run into a failure.
      incomplete = true;
    }
  }
  const verdicts = captions.map(caption => judgeCaption(cite, caption, plain, series));
  // An unread file could print the plain label that would make an equivalence unsafe.
  if (verdicts.some(v => v.right && (!v.equivalent || !incomplete))) return { status: "right-table", cited, found };
  const reason = verdicts.find(v => v.doubt)?.doubt ?? (incomplete ? "incomplete file scan"
    : !found.length ? "no text match" : found.find(hit => hit.reason)?.reason);
  if (reason) return { status: "unresolved", cited, found, reason: "unchecked — " + reason };
  return { status: "wrong-table", cited, found };
}

export type SupplementMatch = { file: string; page: number; mode: TextMode };

/** Where a span sits in a supplement's text layer, under the verifier's own normalisation and boundary rules.
 * Cells written "a | b" match as consecutive cells on one line or wrapped row. Image-only pages verify nothing. */
export function findInSupplement(text: string, supp: Supplements, pdfText?: PdfText): SupplementMatch | undefined {
  const span = supplementSpan(text);
  for (const mode of ["layout", "default"] as const) {
    for (const file of supp.files) {
      const pages = pagesOf(file, mode, pdfText);
      for (let i = 0; i < pages.length; i++) {
        if (textChars(pages[i]) < IMAGE_ONLY_CHARS) continue;
        if (matchesLiteralSpan(span, normalize(pages[i])) || matchesLiteralSpan(flatSourceQuote(span), normalize(pages[i]))) return { file: file.name, page: i + 1, mode };
      }
    }
  }
  return undefined;
}

function appendBatch(papers: Map<string, Span[]>, batch: Record<string, Span[]>, source: string, section: "abstract" | "full-text") {
  for (const [pmid, results] of Object.entries(batch)) {
    const spans = results.flatMap((r, i) => r.source?.section === section
      ? [{ ...r, id: resultLocator(r.id, source, pmid, i) }] : []);
    if (spans.length) papers.set(pmid, [...papers.get(pmid) ?? [], ...spans]);
  }
}

/** Upgrading an abstract row in its owning file must put it through the same checks as new pool rows. */
export function loadPapers(dir = resolve("src/data"), section: "abstract" | "full-text" = "full-text") {
  const papers = new Map<string, Span[]>();
  const files = existsSync(dir) ? readdirSync(dir).filter(f => /paper-results.*\.json$/.test(f)).sort() : [];
  for (const file of files) {
    const batch: Record<string, Span[]> = JSON.parse(readFileSync(resolve(dir, file), "utf8"));
    appendBatch(papers, batch, file, section);
  }
  if (resolve(dir) === resolve("src/data")) {
    const overlay = poolOverlayPaths();
    const hasLock = existsSync(resolve("convex-edition.lock.json"));
    let edition: ReturnType<typeof convexEdition>;
    if (hasLock) {
      try {
        edition = convexEdition();
      } catch (error) {
        if (!overlay.length && !files.length) throw error;
      }
    }
    if (edition) {
      appendBatch(papers, edition.paperResults as unknown as Record<string, Span[]>, "convex-edition", section);
    } else if (overlay.length) {
      for (const bundle of loadPoolBundles(overlay)) {
        if (bundle.paperResults) {
          appendBatch(papers, bundle.paperResults as unknown as Record<string, Span[]>, basename(bundle.file), section);
        }
      }
    }
  }
  if (!papers.size) throw new Error(`No ${section} result batches found`);
  return [...papers].sort(([a], [b]) => Number(a) - Number(b));
}

/** Only accept an identified, nonempty article. The verifier always refetches, independently of the digest cache. */
export function checkedArticle(xml: string, id: DocumentId, provider: string, inspectTable?: InspectTable) {
  const article = parseArticle(xml, id, inspectTable);
  return { article, provider, xml, sha256: createHash("sha256").update(xml).digest("hex") };
}

type ArticleFetch = (ReturnType<typeof checkedArticle> & { url: string; error?: never })
  | { error: string; article?: never; provider?: never; sha256?: never; url?: never };

export async function fetchArticle(id: DocumentId, request: RequestXml = fetch, cloudFirst = false): Promise<ArticleFetch> {
  if (!/^PMC[1-9]\d*$/.test(id.pmcid) || !/^[1-9]\d*$/.test(id.pmid)) throw new Error("Invalid PMID or PMCID");
  const errors: string[] = [];
  const cloud = "https://pmc-oa-opendata.s3.amazonaws.com/";
  const read = async (url: string) => {
    const res = await request(url, { headers: { "User-Agent": "OnCo-fulltext-span-audit/1.0" }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.text();
  };
  const urls = [
    "https://www.ebi.ac.uk/europepmc/webservices/rest/" + id.pmcid + "/fullTextXML",
    "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&retmode=xml&tool=onco-spans&id=" + id.pmcid.slice(3),
  ];
  for (const url of cloudFirst ? [cloud, ...urls] : [...urls, cloud]) {
    try {
      let source = url;
      if (url === cloud) {
        // Discover the latest version instead of assuming .1 or silently reverting to an older cut.
        const listing = await read(cloud + "?list-type=2&prefix=" + id.pmcid + ".&delimiter=/");
        const versions = [...listing.matchAll(/<Prefix>(PMC[0-9]+)\.([0-9]+)\/<\/Prefix>/g)]
          .filter(m => m[1] === id.pmcid).map(m => Number(m[2]));
        if (!versions.length) throw new Error("no version listed");
        const key = id.pmcid + "." + Math.max(...versions);
        source = cloud + key + "/" + key + ".xml";
      }
      return { ...checkedArticle(await read(source), id, new URL(url).hostname), url: source };
    } catch (error) {
      errors.push(new URL(url).hostname + " " + (error instanceof Error ? error.message : "fetch error").slice(0, 100));
    }
  }
  return { error: errors.join(", ") };
}

type SupplementLookup = { supp: Supplements; error?: undefined } | { supp?: undefined; error: string };

async function lookupSupplement(pmcid: string, options: SupplementOptions): Promise<SupplementLookup> {
  try {
    return { supp: await supplementFiles(pmcid, options) };
  } catch (error) {
    if (error instanceof MissingToolError) throw error;
    return { error: "supplement: " + (error instanceof Error ? error.message : "fetch error").slice(0, 160) };
  }
}

/** `supplements: false` skips the supplement step; otherwise the ZIP is fetched with `request` and cached. */
export async function verifyPaper(pmid: string, spans: Span[], request: RequestXml = fetch,
  supplements: (SupplementOptions & { pdfText?: PdfText }) | false = {}, cloudFirst = false) {
  const documents = new Map<string, Awaited<ReturnType<typeof fetchArticle>>>();
  const lookups = new Map<string, SupplementLookup>();
  const checks = [];
  for (const row of spans) for (const { id, location, text, header } of resultQuotes(row.id, row.source, row.contextHeader)) {
    const source = { ...row.source, location, text };
    if (source.section === "abstract") continue;
    const pmcid = /\bPMC\d+\b/i.exec(source.url ?? "")?.[0].toUpperCase();
    if (pmcid && !documents.has(pmcid)) documents.set(pmcid, await fetchArticle({ pmid, pmcid }, request, cloudFirst));
    const doc = pmcid ? documents.get(pmcid) : undefined;
    let status: Status = doc?.article ? classify(source, doc.article, header) : "xml-unavailable";
    let supplement: SupplementMatch | undefined;
    let tableAudit: TableAudit | undefined;
    let reason = pmcid ? doc?.error : "no PMCID in source URL";
    if (status === "in-supplementary-appendix" && pmcid && supplements) {
      if (!lookups.has(pmcid)) lookups.set(pmcid, await lookupSupplement(pmcid, { request, ...supplements, archive: doc?.article?.archive }));
      const lookup = lookups.get(pmcid)!;
      supplement = lookup.supp && findInSupplement(source.text, lookup.supp, supplements.pdfText);
      if (!header && source.location) tableAudit = supplementTableAudit(source.location, source.text, lookup.supp, supplements.pdfText);
      if (supplement) status = "matched-supplement";
      else reason = lookup.error ?? "supplement: not in any text layer of " + lookup.supp!.files.length + " file(s)";
    }
    // A supplement table row that never reached a supplement still says why it is unchecked.
    if (status === "xml-unavailable" && supplements && !header && appendixWords.test(source.location ?? ""))
      tableAudit = supplementTableAudit(source.location!, source.text);
    checks.push({ pmid, pmcid, result: id, quoteHash: createHash("sha256").update(source.text).digest("hex"),
      location: source.location, status, provider: doc?.provider, sha256: doc?.sha256, sourceUrl: doc?.url,
      supplements: status === "in-supplementary-appendix" ? doc?.article?.supplements : undefined,
      supplement, tableAudit, reason });
  }
  return checks;
}

export async function verifyAbstract(pmid: string, spans: Span[], request: RequestXml = fetch, pin?: Parameters<typeof fetchAbstract>[2]) {
  const doc = await fetchAbstract(pmid, request, pin);
  return spans.flatMap(row => checkAbstractRow(pmid, row.id, row, doc));
}

export function selectPapers(all: [string, Span[]][], args: string[]) {
  const { values } = parseArgs({ args, options: {
    "abstract-only": { type: "boolean" }, pins: { type: "string" }, trace: { type: "boolean" }, pmid: { type: "string", multiple: true }, limit: { type: "string" }, json: { type: "boolean" },
    "no-supplement": { type: "boolean" }, strict: { type: "boolean" }, "cloud-first": { type: "boolean" },
  } });
  if (values.limit !== undefined && (!/^\d+$/.test(values.limit) || !Number.isSafeInteger(Number(values.limit)))) {
    throw new Error("Expected --limit <non-negative paper count>");
  }
  const ids = values.pmid?.flatMap(value => value.split(",").map(id => id.trim()));
  if (ids?.some(id => !/^[1-9]\d*$/.test(id))) throw new Error("Expected --pmid <id1,id2,...>");
  const requested = ids && new Set(ids);
  const abstractOnly = values["abstract-only"];
  if (abstractOnly && !requested) throw Error("--abstract-only requires --pmid");
  if (values.pins !== undefined && !abstractOnly) throw Error("--pins requires --abstract-only");
  const pins = values.pins === undefined ? undefined : parsePins(values.pins);
  if (pins && ids?.some(id => !pins.has(id))) throw Error("Missing abstract pin for requested PMID");
  const selected = requested ? all.filter(([id]) => requested.has(id)) : all;
  const papers = selected.slice(0, values.limit === undefined ? selected.length : Number(values.limit));
  const strict = abstractOnly || values.strict;
  if (strict && (!papers.length || (requested && requested.size !== papers.length)))
    throw new Error(`Strict verification requires ${abstractOnly ? "abstract" : "full-text"} results for every requested PMID`);
  return { papers, trace: values.trace, json: values.json, strict, cloudFirst: values["cloud-first"],
    abstractOnly, pins, noSupplement: abstractOnly || values["no-supplement"] };
}

async function main() {
  const args = process.argv.slice(2);
  const all = loadPapers(undefined, args.includes("--abstract-only") ? "abstract" : "full-text");
  const { papers, trace, json, noSupplement, strict, cloudFirst, abstractOnly, pins } = selectPapers(all, args);
  // Allow slow responses to overlap, spacing request starts across both providers.
  let ready = Promise.resolve();
  const request: RequestXml = async (url, init) => {
    const turn = ready;
    ready = turn.then(() => delay(400));
    await turn;
    return fetch(url, init);
  };
  const checks = [];
  for (let i = 0; i < papers.length; i += 3) {
    const batch = await Promise.all(papers.slice(i, i + 3).map(([pmid, spans]) => abstractOnly
      ? verifyAbstract(pmid, spans, request, pins?.get(pmid))
      : verifyPaper(pmid, spans, request, noSupplement ? false : {}, cloudFirst)));
    for (const results of batch) {
      checks.push(...results);
      if (!json) for (const c of results) {
        if ("tableAudit" in c && c.tableAudit) {
          const { status, cited, found, reason } = c.tableAudit;
          const hits = found.map(h => `${h.file} p${h.page} ${h.table ?? "unresolved"}`);
          console.log([status, c.pmid, c.result, cited ?? "unread label", hits.join(", ") || c.location, reason].filter(Boolean).join("\t"));
        }
        if (!("supplement" in c)) {
          if (c.status === "mismatch") console.log([c.status, c.pmid, c.result, c.location].join("\t"));
        } else if (!c.status.startsWith("matched-")) console.log([c.status, c.pmid, c.pmcid, c.result, c.location, c.reason, c.supplements?.map(s => s.href).join(", ")].join("\t"));
        else if (c.supplement) console.log([c.status, c.pmid, c.pmcid, c.result, c.location, `${c.supplement.file} p${c.supplement.page} (${c.supplement.mode})`].join("\t"));
      }
    }
  }
  const totals = { papers: papers.length, availablePapers: all.length, spans: checks.length, matched: 0,
    "matched-abstract": 0, "matched-body": 0, "matched-table": 0, "matched-footnote": 0, "matched-figure-caption": 0, "matched-supplement": 0, "in-figure": 0,
    "in-supplementary-appendix": 0, mismatch: 0, "xml-unavailable": 0 };
  for (const c of checks) {
    totals[c.status]++;
    if (c.status.startsWith("matched-")) totals.matched++;
  }
  if (trace) {
    const dir = resolve(homedir(), ".onco-modal", "span-traces");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const payload = JSON.stringify({ runKey, strict: !!strict, supplements: !noSupplement, cloudFirst: !!cloudFirst, totals, checks });
    const hash = createHash("sha256").update(JSON.stringify(checks)).digest("hex");
    writeFileSync(resolve(dir, Date.now() + "-" + hash + ".json"), payload + "\n", { mode: 0o600, flag: "wx" });
    console.error("Span receipt", hash);
  }
  recordEval({ strict: !!strict, supplements: !noSupplement, cloudFirst: !!cloudFirst, totals, checks });
  if (json) console.log(JSON.stringify({ strict: !!strict, supplements: !noSupplement, totals, checks }, null, 2));
  else console.log(JSON.stringify(totals));
  if (strict && (!totals.spans || totals.matched !== totals.spans)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void main().catch(error => {
    console.error(error instanceof MissingToolError ? `${error.message}. Install it, or pass --no-supplement to leave appendix spans as leads.` : error);
    process.exitCode = 1;
  });
}
