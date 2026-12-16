/**
 * npx tsx scripts/reasoning/table-grid.ts --pmid 33507256 --pmcid PMC7844597 [--table "Table 1"] [--json]
 * Offline. Paths interpret geometry, never form quotations. Look up columns[].contextHeaderRow
 * in headers by physical row. Candidate rows and footnotes match the identified XML locally.
 * The independent strict fetch is still required.
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { selectTable, squash } from "./jats-text";
import { checkedArticle, classify, tableText } from "./verify-fulltext-spans";

const number = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`;
const range = String.raw`(${number})%?\s*(?:-|to|,|;)\s*(${number})%?`;
const interval = new RegExp(String.raw`^(?:(${number})%?\s*[(\[]\s*(?:(?:\d+%\s*)?(?:CI|IQR|range)[:,]?\s*)?)?${range}\s*[)\]]?$`, "i");
const mean = new RegExp(String.raw`^(${number})\s*±\s*(${number})(?:\s*\(${range}\))?$`, "i");
const pair = new RegExp(String.raw`^(${number})(?:\s*([/:])\s*(${number}))?\s*\(\s*([<>]?)\s*(${number})\s*(%?)\s*\)$`);
const single = new RegExp(String.raw`^(p\s*)?(<=|>=|≤|≥|=|<|>)?\s*(${number})(%)?$`, "i");
const ratio = new RegExp(String.raw`^(${number})\s*([/:]|per)\s*(${number})(?:\s+(.+))?$`, "i");
const pColumn = /(?:^|\s)p(?:[\s-]*value| for trend)?(?:$|[\s*†‡])/i;

// Work only on a separate numeric view. Never merge arbitrary space-separated digits.
function numeric(text: string) {
  return text.replace(/(?<=\d)[,\u2008\u2009\u202f](?=\d{3}(?!\d))/gu, "")
    .replace(/[‐‑‒–—−]/gu, "-").replace(/[·⋅]/gu, ".").replace(/[*†‡§¶]+$/u, "").trim();
}

export function parseCell(text: string, heading = "", stub = "") {
  const s = numeric(text), context = heading + " " + stub;
  const p = pColumn.test(heading);
  if (/^(?:-*|N\/?A|N\.?S\.?|not significant|NR|NE)$/i.test(s)) return { kind: "missing" as const };
  const m = mean.exec(s);
  if (m) return { kind: "mean-sd" as const, mean: +m[1], sd: +m[2], ...(m[3] && { low: +m[3], high: +m[4] }) };
  const bounds = interval.exec(s);
  if (bounds && (bounds[1] || /\b(?:CI|IQR|range)\b/i.test(heading))) {
    const kind: "median-iqr" | "range" | "interval" = /\bIQR\b/i.test(context + " " + s) ? "median-iqr" : /\brange\b/i.test(context + " " + s) ? "range" : "interval";
    return { kind, estimate: bounds[1] ? +bounds[1] : undefined, low: +bounds[2], high: +bounds[3] };
  }
  const parts = pair.exec(s);
  if (parts) {
    if (!parts[2] && !parts[6] && /\bmean\b.*\bSD\b/i.test(context))
      return { kind: "mean-sd" as const, mean: +parts[1], sd: +parts[5] };
    if (!parts[2] && !parts[6] && /\bmedian\b.*\bIQR\b/i.test(context))
      return { kind: "median-iqr" as const, estimate: +parts[1], iqr: +parts[5] };
    if (/^\d+$/.test(parts[1]) && (parts[6] || parts[2] || /%|percent/i.test(context)))
      return { kind: "n-percent" as const, n: +parts[1], denominator: parts[3] ? +parts[3] : undefined,
        bound: parts[4] || undefined, percent: +parts[5], decimals: parts[5].split(".")[1]?.length ?? 0 };
  }
  const fraction = ratio.exec(s);
  if (fraction) return { kind: fraction[2] === "per" ? "rate" as const : "ratio" as const,
    numerator: +fraction[1], denominator: +fraction[3], unit: fraction[4] };
  const v = single.exec(s);
  if (v) {
    const kind: "p-value" | "percent" | "bound" | "ratio" | "rate" | "number" = v[1] || p ? "p-value" : v[4] ? "percent" : v[2] ? "bound"
      : /\bratio\b/i.test(heading) ? "ratio" : /\brate\b/i.test(heading) ? "rate" : "number";
    return { kind, value: +v[3], bound: v[2] || undefined };
  }
  return { kind: "text" as const };
}

function readGeometry(wrap: Element) {
  const occupied: number[] = [];
  return [...wrap.querySelectorAll("tr")].map((tr, index) => {
    const nodes = [...tr.querySelectorAll(":scope > th, :scope > td")];
    const header = tr.closest("thead") ? "thead"
      : nodes.length && nodes.every(c => c.matches("th")) ? "all-th" : undefined;
    const flags: string[] = [];
    let cursor = 0;
    const cells = nodes.map(node => {
      const span = (attr: string) => {
        const n = Number(node.getAttribute(attr) ?? 1);
        if (Number.isSafeInteger(n) && n > 0 && n <= 1000) return n;
        flags.push("invalid-" + attr);
        return 1;
      };
      const colspan = span("colspan"), rowspan = span("rowspan");
      while (occupied[cursor] > index) cursor++;
      const column = cursor + 1;
      for (let i = 0; i < colspan; i++, cursor++) {
        if (occupied[cursor] > index) flags.push("overlapping-span");
        occupied[cursor] = index + rowspan;
      }
      const text = (node.textContent ?? "").replace(/[^\S\u2008\u2009\u202f]+/gu, " ").trim();
      // An attached numeric footnote can turn 12 into 121. Strip explicit note references
      // only from the parse input, keeping both that marker and all breaks in the quotation.
      const copy = node.cloneNode(true) as Element;
      for (const el of copy.querySelectorAll("xref, sup")) {
        if (el.matches('xref[ref-type="table-fn"], xref[ref-type="fn"]') ||
          (el.matches("sup") && /^[a-z*†‡§¶]+$/i.test(el.textContent ?? ""))) el.remove();
      }
      return { column, colspan, rowspan, text, input: copy.textContent?.trim() ?? "" };
    });
    const width = occupied.reduce((n, until, i) => until > index ? i + 1 : n, 0);
    return { row: index + 1, header, cells, width, flags };
  });
}

type Geometry = ReturnType<typeof readGeometry>;
type Article = ReturnType<typeof checkedArticle>["article"];
type Cell = Omit<Geometry[number]["cells"][number], "input"> & { parsed: ReturnType<typeof parseCell> };

const ci = /\b(?:CI|confidence interval)\b/i;

function point(v: Cell["parsed"]) {
  if ("value" in v && !v.bound && v.kind !== "p-value") return v.value;
}

function count(v: Cell["parsed"]) {
  if (v.kind === "n-percent") return v.n;
  if (v.kind === "number" && !v.bound && Number.isInteger(v.value)) return v.value;
}

const rounding = (decimals: number) => 0.5 * 10 ** -decimals;

// A header N can count everyone in an arm while the percentages split each
// row between arms. Require a majority of repeated pairs in the same columns
// to agree both with 100% and with their counts, then check even the outliers.
function rowPercentages(rows: Cell[][]) {
  type Pair = { cells: Cell[]; denominator: number; matches: boolean };
  const pairs = new Map<number, Pair[]>();
  for (const row of rows) {
    const cells = row.filter(c => c.parsed.kind === "n-percent");
    if (cells.length !== 2 || cells.some(c => c.colspan !== 1 || c.rowspan !== 1)) continue;
    const [left, right] = cells;
    const a = left.parsed, b = right.parsed;
    if (right.column !== left.column + 1 || a.kind !== "n-percent" || b.kind !== "n-percent" ||
        a.bound || b.bound || a.denominator !== undefined || b.denominator !== undefined) continue;
    const denominator = a.n + b.n;
    if (!denominator) continue;
    // A pair printed to tenths may add to 99.9 or 100.1. Allow one last
    // printed digit per cell only when the pair also passes the sum check.
    const tolerance = rounding(a.decimals) + rounding(b.decimals) + 1e-9;
    const matches = Math.abs(a.percent + b.percent - 100) <= tolerance &&
      [a, b].every(v => Math.abs(v.n * 100 / denominator - v.percent) <= 10 ** -v.decimals + 1e-9);
    const group = pairs.get(left.column) ?? [];
    group.push({ cells, denominator, matches });
    pairs.set(left.column, group);
  }
  const bases = new Map<Cell, Pair>();
  for (const group of pairs.values()) {
    if (group.length < 2 || group.filter(p => p.matches).length <= group.length / 2) continue;
    for (const pair of group) for (const cell of pair.cells) bases.set(cell, pair);
  }
  return bases;
}

function checkNumbers(cells: Cell[], paths: string[][], totals: Map<number, number>, flags: string[], caption: string,
  rowBases: ReturnType<typeof rowPercentages>) {
  const byColumn = new Map(cells.filter(c => c.colspan === 1).map(c => [c.column, c.parsed]));
  const valueAt = (column: number) => {
    const v = byColumn.get(column);
    return v && point(v);
  };
  for (const cell of cells) {
    const { column, parsed: v } = cell;
    const path = paths[column - 1] ?? [], heading = path.join(" ");
    const flag = (name: string) => flags.push(`c${column}:${name}`);
    if (v.kind === "missing" && pColumn.test(heading)) flag(cell.text ? "missing-or-ns-p" : "blank-p");
    if ("low" in v && v.low !== undefined && v.high !== undefined && v.low > v.high) flag("reversed-bounds");
    // OCR can damage the heading too (e.g. "l95%Crlf"). Require an estimate and
    // both ordered bounds in one cell. Equality can be rounding, and a comma
    // alone can be a decimal separator rather than a pair of bounds.
    if (v.kind === "interval" && v.estimate !== undefined && v.low <= v.high &&
        (v.estimate < v.low || v.estimate > v.high) && /\d%?\s*-\s*[+-]?[\d.]/.test(numeric(cell.text)))
      flag("ocr-bound");
    // In probability columns look for lost decimal points or short garbled
    // tokens. Leave the printed value intact, including a letter O for zero.
    const probability = /^(?:PP|PPoS|posterior probability|predictive probability)$/i.test(path.at(-1) ?? "");
    if (/\bO\.\d+\b/.test(cell.text) || (probability && v.kind !== "missing" &&
        /^(?:[<>≤≥=]?\s*0[ -]?\d{2,}|o[a-z]{2})$/i.test(numeric(cell.text)))) flag("ocr-token");
    // Rounding can explain equality. Check only labelled CIs, never IQRs or ranges.
    if (v.kind === "interval" && v.low <= v.high && ci.test(heading + " " + cell.text)) {
      const estimate = v.estimate ?? valueAt(column - 1);
      if (estimate !== undefined && (v.low >= estimate || v.high <= estimate)) flag("ci-bound");
    }
    // A merged CI heading often has two leaves. Require contiguous physical values
    // so a missing or spanning cell cannot shift a bound onto another estimate.
    const next = paths[column]?.join(" ") ?? "";
    if (ci.test(heading + " " + next) && /\blower\b/i.test(heading) && /\bupper\b/i.test(next)) {
      const estimate = valueAt(column - 1), low = valueAt(column), high = valueAt(column + 1);
      if (estimate !== undefined && low !== undefined && low >= estimate) flag("ci-bound");
      if (estimate !== undefined && high !== undefined && high <= estimate) flags.push("c" + (column + 1) + ":ci-bound");
    }
    if (v.kind === "p-value" && (v.value < 0 || v.value > 1)) flag("invalid-p");
    if (v.kind === "p-value" && !v.value && !v.bound) flag("rounded-zero-p");
    if (v.kind === "n-percent") {
      const total = v.denominator ?? totals.get(column);
      const row = rowBases.get(cell);
      const denom = row?.denominator ?? total;
      if (v.percent < 0 || v.percent > 100) flag("invalid-percent");
      if (total !== undefined && (!total || v.n > total)) flag("invalid-denominator");
      else if (denom !== undefined && !v.bound && !row?.matches &&
          Math.abs(v.n * 100 / denom - v.percent) > rounding(v.decimals) + 1e-9)
        flag("percent-mismatch");
    }
    // Only compare like siblings under the same merged heading. A mismatch is a review
    // prompt: categories may overlap. Never repair the published values automatically.
    // A registry Total (%) can sit beside raw counts. Neither their size nor their sum is comparable.
    if (/^total\b/i.test(path.at(-1) ?? "") && !heading.includes("%")) {
      if (cell.colspan !== 1) continue;
      const siblings = cells.filter(c => {
        const other = paths[c.column - 1] ?? [];
        return c.column !== column && c.colspan === 1 && other.length === path.length &&
          other.slice(0, -1).every((part, i) => part === path[i]) &&
          !/\b(?:total|years?|age|id|code|CI|ratio)\b/i.test(other.at(-1) ?? "");
      });
      // A population rate can legitimately fall between subgroup rates.
      // For rates only, flag a total below the entire reported range.
      const rate = /\b(?:rates?\b|per\s+\d)/i.test(heading + " " + caption);
      const measure = rate ? point : count;
      const total = measure(v);
      if (total === undefined) continue;
      const values = siblings.map(c => measure(c.parsed)).filter(n => n !== undefined);
      if (rate ? values.length >= 2 && values.every(n => n > total)
        : values.some(n => n > total)) flag("total-below-subgroup");
      const counts = siblings.filter(c => c.column > 1 && c.column < column).map(c => count(c.parsed));
      if (!rate && counts.length >= 2 && counts.every(n => n !== undefined) &&
          counts.reduce((a, b) => a + b, 0) !== total) flag("check-total");
    }
  }
}

// Some publishers use one <fn> per note, others a single footer with marked
// paragraphs. Split only at real paragraph boundaries and keep every marker.
function readFootnotes(nodes: Element[]) {
  return nodes.flatMap(node => {
    const text = squash(node.textContent ?? "");
    if (!text) return [];
    const paragraphs = [...node.querySelectorAll(":scope > p")];
    const parts = node.matches("table-wrap-foot") &&
      squash(paragraphs.map(p => p.textContent).join(" ")) === text ? paragraphs : [node];
    return parts.map(part => {
      const marker = part.querySelector(":scope > label, :scope > sup:first-child")?.textContent?.trim();
      return { text: squash(part.textContent ?? ""), marker };
    });
  });
}

// The span verifier treats ordinary and inline Extended Data tables as separate numbering sequences.
const extendedTable = /^extended\s+data\s+table\s*\d+[a-z]?\b/i;

function buildTable(article: Article, index: number, layout: Geometry, footnotes: ReturnType<typeof readFootnotes>, pmcid: string) {
  const table = article.tables[index], { label, caption, notes, number } = table;
  const extended = extendedTable.test(label);
  const location = number ? (extended ? "Extended Data Table " : "Table ") + number : label;
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const paths: string[][] = [], totals = new Map<number, number>();
  const headers: { row: number; kind: string; location: string; text: string }[] = [];
  const problems: string[] = [];
  if (!layout.length) problems.push("no-xml-rows");
  const numbered = number && (extended || /^table\s*\d+[a-z]?\b/i.test(label));
  if (!numbered) problems.push("unnumbered-or-supplementary");
  if (number && article.tables.some(t => t !== table && t.number === number && extendedTable.test(t.label) === extended))
    problems.push("duplicate-number");
  const identifiable = numbered && !problems.includes("duplicate-number");
  const footnoteCandidates = [], uncheckedFootnotes = [];
  for (const { text, marker } of footnotes) {
    const span = { location: location + " footnote" + (marker ? " " + marker : ""), text };
    if (identifiable && text.length <= 4000 && classify({ section: "full-text", ...span }, article) === "matched-footnote")
      footnoteCandidates.push(span);
    else uncheckedFootnotes.push(text);
  }
  const quote = (r: Geometry[number]) => r.cells.map((c, i) => {
    const original = table.rows[r.row - 1][i];
    return tableText(c.text) === tableText(original) ? c.text : original;
  }).join(" | ");
  // A later all-th divider must not retroactively become a heading for earlier values.
  const firstBody = layout.findIndex(r => !r.header || (layout[0].header === "thead" && r.header !== "thead"));
  const head = layout.slice(0, firstBody < 0 ? layout.length : firstBody);
  const uncheckedHeaders: string[] = [];
  const width = Math.max(0, ...head.map(r => r.width));
  const columns = Array.from({ length: width }, (_, i) => ({
    column: i + 1, headerRows: [] as number[], contextHeaderRow: undefined as number | undefined,
  }));
  const priorities: number[] = [];
  for (const r of head) {
    const text = quote(r);
    if (r.flags.length || r.width !== width) problems.push(`r${r.row}:irregular-header`);
    const checked = identifiable && text.length <= 700 && !r.cells.some(c => c.text.includes("|")) &&
      classify({ section: "full-text", location, text }, article, true) === "matched-table";
    if (checked && r.header) headers.push({ row: r.row, kind: r.header, location, text });
    else uncheckedHeaders.push(text);
    for (const c of r.cells) {
      const n = /\bn\s*=\s*(\d+)\b/i.exec(numeric(c.input));
      // Generic units on a group label must not outrank the leaf categories.
      // Keep the physical heading for denominators, rate units and CI bounds.
      const unit = /\b(?:years?|months?|weeks?|days?|hours?)\b|%/i.test(c.input);
      const priority = n ? 3 : /\bper\s+\d/i.test(c.input) ? 2
        : unit && (c.colspan === 1 || ci.test(c.input)) ? 1 : 0;
      for (let i = c.column - 1; i < c.column - 1 + c.colspan; i++) {
        const path = paths[i] ??= [];
        if (c.text) path.push(c.text);
        if (n && c.colspan === 1) totals.set(i + 1, +n[1]);
        if (!checked || !c.text) continue;
        // Score this cell, not the whole row. A neighbouring arm's n does
        // not apply here. On a tie prefer the more specific (lower) heading.
        columns[i].headerRows.push(r.row);
        if (priority >= (priorities[i] ?? 0)) {
          columns[i].contextHeaderRow = r.row;
          priorities[i] = priority;
        }
      }
    }
  }
  if (!headers.length) problems.push("no-verifiable-header");
  // Preserve a plain, schema-ready default quote. For a particular result,
  // use the physical row chosen for its column, never a concatenated path.
  const best = headers.findLast(h => /\bn\s*=|\bper\s+\d/i.test(h.text)) ?? headers.at(-1);
  const contextHeader = best && { location, text: best.text };
  const divider = layout.find(r => r.row > head.length && r.header);
  const body = layout.slice(head.length).map(r => {
    const laterHeading = divider !== undefined && r.row >= divider.row;
    const stub = r.cells[0]?.column === 1 ? r.cells[0].input : "";
    const cells: Cell[] = r.cells.map(({ input, ...c }) => ({
      ...c, parsed: parseCell(input, laterHeading ? "" : paths[c.column - 1]?.join(" "), c.column === 1 ? "" : stub),
    }));
    return { r, stub, cells, laterHeading };
  });
  const rowBases = rowPercentages(body.filter(r => !r.laterHeading).map(r => r.cells));
  const candidates = [], leads = [];
  for (const { r, stub, cells, laterHeading } of body) {
    const flags = [...r.flags], text = quote(r);
    if (r.header) flags.push("later-heading");
    if (width && r.width !== width) flags.push("width-mismatch");
    if (/^total\s*\(\s*n\s*\)$/i.test(stub)) for (const c of cells) {
      if (c.parsed.kind === "number" && Number.isInteger(c.parsed.value) && !totals.has(c.column))
        totals.set(c.column, c.parsed.value);
    }
    // A body divider can switch outcomes (PFS to OS). Do not carry the first
    // block's denominators, labels or checked header into the next block.
    if (!laterHeading) checkNumbers(cells, paths, totals, flags, caption, rowBases);
    const row = { row: r.row, cells, flags };
    const source = { section: "full-text" as const, url, location, text };
    if (!laterHeading && contextHeader && text.length <= 4000 &&
        !r.cells.some(c => c.text.includes("|")) && classify(source, article) === "matched-table")
      candidates.push({ ...row, source, contextHeader });
    else leads.push({ ...row, text });
  }
  return { index: index + 1, label, caption, notes, footnoteCandidates, uncheckedFootnotes,
    paths, columns, headers, uncheckedHeaders, problems, candidates, leads };
}

export function tableGrid(xml: string, pmid: string, pmcid: string, selectors?: string[], maxRows?: number) {
  const layouts: { rows: Geometry; footnotes: ReturnType<typeof readFootnotes> }[] = [];
  const { article, sha256 } = checkedArticle(xml, { pmid, pmcid }, "cache", (wrap, notes) =>
    layouts.push({ rows: readGeometry(wrap), footnotes: readFootnotes(notes) }));
  const selected = selectors?.map(s => selectTable(article.tables, s)) ?? article.tables;
  const tables = selected.map(t => {
    const index = article.tables.indexOf(t);
    const table = buildTable(article, index, layouts[index].rows, layouts[index].footnotes, pmcid);
    // Limit only the display, after checking the entire table. Leads and verified rows share one order.
    const totalRows = table.candidates.length + table.leads.length;
    if (maxRows === undefined || totalRows <= maxRows) return table;
    const last = [...table.candidates, ...table.leads].sort((a, b) => a.row - b.row)[maxRows - 1].row;
    return { ...table, totalRows, candidates: table.candidates.filter(r => r.row <= last),
      leads: table.leads.filter(r => r.row <= last) };
  });
  return { pmid, pmcid, sha256, tables };
}

export function formatGrid(grid: ReturnType<typeof tableGrid>) {
  const lines = [`${grid.pmid} ${grid.pmcid} · cached spans · ? = unchecked`];
  for (const t of grid.tables) {
    lines.push(`${t.label} ${t.caption}`, ...t.problems.map(p => "! " + p));
    if (t.paths.some(p => p.length > 1)) lines.push("columns " + t.paths.map(p => p.join(" > ")).join(" | "));
    for (const h of t.uncheckedHeaders) lines.push("? heading " + h);
    for (const h of t.headers) {
      const targets = t.columns.filter(c => c.contextHeaderRow === h.row).map(c => "c" + c.column);
      lines.push(`contextHeader r${h.row} (${h.kind})${targets.length ? " " + targets.join(",") : ""}: ${h.text}`);
    }
    for (const r of [...t.candidates, ...t.leads].sort((a, b) => a.row - b.row)) {
      lines.push("source" in r ? r.source.text : "? " + r.text);
      const spans = r.cells.filter(c => c.colspan > 1 || c.rowspan > 1).map(c => `c${c.column}:${c.rowspan}x${c.colspan}`);
      if (spans.length || r.flags.length) lines.push(`! r${r.row} ` + [...spans, ...r.flags].join(" "));
    }
    for (const note of t.footnoteCandidates) lines.push(note.location + ": " + note.text);
    for (const note of t.uncheckedFootnotes) lines.push("? footnote " + note);
    if ("totalRows" in t) lines.push(`(showing ${t.candidates.length + t.leads.length} of ${t.totalRows} rows)`);
  }
  return lines.join("\n");
}

export function printGrid(pmid?: string, pmcid?: string, selectors?: string[], json = false) {
  if (!pmid || !/^[1-9]\d*$/.test(pmid) || !pmcid || !/^PMC[1-9]\d*$/.test(pmcid))
    throw Error("Expected --pmid <id> --pmcid PMC<id>");
  const xml = readFileSync(join(homedir(), ".cache", "onco-jats", pmcid + ".xml"), "utf8");
  const grid = tableGrid(xml, pmid, pmcid, selectors);
  console.log(json ? JSON.stringify(grid) : formatGrid(grid));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { pmid: { type: "string" }, pmcid: { type: "string" },
    table: { type: "string", multiple: true }, json: { type: "boolean" } } });
  printGrid(values.pmid, values.pmcid, values.table, values.json);
}
