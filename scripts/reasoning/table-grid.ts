/**
 * npx tsx scripts/reasoning/table-grid.ts --pmid 33507256 --pmcid PMC7844597 [--table "Table 1"] [--json]
 * Offline. Paths interpret geometry, never form quotations. Only rows in candidates have BOTH
 * quotes matched against the identified XML. The independent strict fetch is still required.
 */
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { selectTable } from "./jats-text";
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
    const header = !!tr.closest("thead") || (nodes.length > 0 && nodes.every(c => c.matches("th")));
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

function checkNumbers(cells: Cell[], paths: string[][], totals: Map<number, number>, flags: string[]) {
  for (const cell of cells) {
    const { column, parsed: v } = cell;
    const path = paths[column - 1] ?? [], heading = path.join(" ");
    const flag = (name: string) => flags.push(`c${column}:${name}`);
    if (v.kind === "missing" && pColumn.test(heading)) flag(cell.text ? "missing-or-ns-p" : "blank-p");
    if ("low" in v && v.low !== undefined && v.high !== undefined && v.low > v.high) flag("reversed-bounds");
    if (v.kind === "p-value" && (v.value < 0 || v.value > 1)) flag("invalid-p");
    if (v.kind === "p-value" && !v.value && !v.bound) flag("rounded-zero-p");
    if (v.kind === "n-percent") {
      const denom = v.denominator ?? totals.get(column);
      if (v.percent < 0 || v.percent > 100) flag("invalid-percent");
      if (denom !== undefined) {
        if (!denom || v.n > denom) flag("invalid-denominator");
        else if (!v.bound && Math.abs(v.n * 100 / denom - v.percent) > 0.5 * 10 ** -v.decimals + 1e-9)
          flag("percent-mismatch");
      }
    }
    // Only compare like siblings under the same merged heading. A mismatch is a review
    // prompt: categories may overlap. Never repair the published values automatically.
    if (/^total\b/i.test(path.at(-1) ?? "")) {
      const siblings = cells.filter(c => c.column > 1 && c.column < column &&
        paths[c.column - 1]?.slice(0, -1).join("|") === path.slice(0, -1).join("|"));
      const count = (x: Cell["parsed"]) => x.kind === "n-percent" ? x.n :
        x.kind === "number" && Number.isInteger(x.value) ? x.value : undefined;
      const counts = siblings.map(c => count(c.parsed));
      if (counts.length >= 2 && counts.every(n => n !== undefined) && count(v) !== undefined &&
          counts.reduce((a, b) => a + b, 0) !== count(v)) flag("check-total");
    }
  }
}

function buildTable(article: Article, index: number, layout: Geometry, pmcid: string) {
  const table = article.tables[index], { label, caption, notes, number } = table;
  const location = number ? "Table " + number : label;
  const url = `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`;
  const paths: string[][] = [], totals = new Map<number, number>();
  const headers: { location: string; text: string }[] = [];
  const problems: string[] = [];
  if (!layout.length) problems.push("no-xml-rows");
  const numbered = number && /^table\s*\d+[a-z]?\b/i.test(label);
  if (!numbered) problems.push("unnumbered-or-supplementary");
  if (number && article.tables.filter(t => t.number === number).length > 1) problems.push("duplicate-number");
  const quote = (r: Geometry[number]) => r.cells.map((c, i) => {
    const original = table.rows[r.row - 1][i];
    return tableText(c.text) === tableText(original) ? c.text : original;
  }).join(" | ");
  // A later all-th divider must not retroactively become a heading for earlier values.
  const firstBody = layout.findIndex(r => !r.header);
  const head = layout.slice(0, firstBody < 0 ? layout.length : firstBody);
  const uncheckedHeaders: string[] = [];
  const width = Math.max(0, ...head.map(r => r.width));
  for (const r of head) {
    for (const c of r.cells) {
      for (let i = c.column - 1; i < c.column - 1 + c.colspan; i++) {
        const path = paths[i] ??= [];
        if (c.text) path.push(c.text);
        const n = /\bn\s*=\s*(\d+)\b/i.exec(numeric(c.input));
        if (n && c.colspan === 1) totals.set(i + 1, +n[1]);
      }
    }
    const text = quote(r);
    if (r.flags.length || r.width !== width) problems.push(`r${r.row}:irregular-header`);
    if (numbered && text.length <= 700 && !r.cells.some(c => c.text.includes("|")) &&
        classify({ section: "full-text", location, text }, article, true) === "matched-table")
      headers.push({ location, text });
    else uncheckedHeaders.push(text);
  }
  if (!headers.length) problems.push("no-verifiable-header");
  // A contextHeader is a single physical row. Prefer the one carrying sample sizes,
  // otherwise the leaf headings. Keep all other checked choices available separately.
  const contextHeader = headers.findLast(h => /\bn\s*=/i.test(h.text)) ?? headers.at(-1);
  const candidates = [], leads = [];
  for (const r of layout.slice(head.length)) {
    const flags = [...r.flags], text = quote(r);
    if (r.header) flags.push("later-heading");
    if (width && r.width !== width) flags.push("width-mismatch");
    const stub = r.cells[0]?.column === 1 ? r.cells[0].input : "";
    const cells: Cell[] = r.cells.map(({ input, ...c }) => ({
      ...c, parsed: parseCell(input, paths[c.column - 1]?.join(" "), c.column === 1 ? "" : stub),
    }));
    if (/^total\s*\(\s*n\s*\)$/i.test(stub)) for (const c of cells) {
      if (c.parsed.kind === "number" && Number.isInteger(c.parsed.value) && !totals.has(c.column))
        totals.set(c.column, c.parsed.value);
    }
    checkNumbers(cells, paths, totals, flags);
    const row = { row: r.row, cells, flags };
    const source = { section: "full-text" as const, url, location, text };
    if (!r.header && contextHeader && !problems.includes("duplicate-number") && text.length <= 4000 &&
        !r.cells.some(c => c.text.includes("|")) && classify(source, article) === "matched-table")
      candidates.push({ ...row, source, contextHeader });
    else leads.push({ ...row, text });
  }
  return { index: index + 1, label, caption, notes, paths, headers, uncheckedHeaders, problems, candidates, leads };
}

export function tableGrid(xml: string, pmid: string, pmcid: string, selectors?: string[]) {
  const layouts: Geometry[] = [];
  const { article, sha256 } = checkedArticle(xml, { pmid, pmcid }, "cache", wrap => layouts.push(readGeometry(wrap)));
  const selected = selectors?.map(s => selectTable(article.tables, s)) ?? article.tables;
  const tables = selected.map(t => {
    const index = article.tables.indexOf(t);
    return buildTable(article, index, layouts[index], pmcid);
  });
  return { pmid, pmcid, sha256, tables };
}

export function formatGrid(grid: ReturnType<typeof tableGrid>) {
  const lines = [`${grid.pmid} ${grid.pmcid} · cached spans · ? = unchecked`];
  for (const t of grid.tables) {
    lines.push(`${t.label} ${t.caption}`, ...t.problems.map(p => "! " + p));
    if (t.paths.some(p => p.length > 1)) lines.push("columns " + t.paths.map(p => p.join(" > ")).join(" | "));
    for (const h of t.uncheckedHeaders) lines.push("? heading " + h);
    for (const h of t.headers) lines.push((h === t.candidates[0]?.contextHeader ? "header " : "alt ") + h.text);
    for (const r of [...t.candidates, ...t.leads].sort((a, b) => a.row - b.row)) {
      lines.push("source" in r ? r.source.text : "? " + r.text);
      const spans = r.cells.filter(c => c.colspan > 1 || c.rowspan > 1).map(c => `c${c.column}:${c.rowspan}x${c.colspan}`);
      if (spans.length || r.flags.length) lines.push(`! r${r.row} ` + [...spans, ...r.flags].join(" "));
    }
    for (const note of t.notes) lines.push("note " + note);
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
