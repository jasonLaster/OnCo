/**
 * Expand a compact spec into a results batch, so a worker never types a quote or repeats a value.
 *
 *   npx tsx scripts/reasoning/build-results.ts <spec.json> --out <results.json>
 *   npx tsx scripts/reasoning/build-results.ts <spec.json> --show <row id | pmid[n]> [--show ...]
 *
 * The spec is JSON (a repeated key is an error, so one value cannot silently replace another):
 *
 *   { "papers": [ {
 *       "pmid": "123", "pmcid": "PMC456",
 *       "arms":   { "E": "Everolimus", "P": "Placebo" },      // then every group name must be one of these
 *       "quotes": { "rfs": QUOTE, ... },                      // each quote once; rows say "@rfs"
 *       "blocks": { "pap": { "cohort": ..., ... }, ... },     // named values a row or set takes with "use"
 *       "all":    { ... },                                    // values every row of this paper has
 *       "rows":   [ ROW, { "with": { "use": "pap" }, "rows": [ROW, ...] }, ... ]
 *   } ] }
 *
 * QUOTE is copied from a source view, never typed. Anchors (from, to, has) are inclusive, must each occur exactly
 * once, and match the text exactly except that any one space matches any other (thin and non-breaking spaces).
 *   { "r": "p30", "from": "After a median", "to": "(Figure, A).", "at": "Results" }   region of --inventory
 *   { "r": "t3.r5", "has": "Proteinuria", "at": "Table 3" }                          a whole region
 *   { "r": "t2.r1", "note": 1, "from": "Among patients", "to": "25." }                a footnote of that row's table
 *   { "grid": "t2.r14", "has": "FN change", "at": "Table 2" }    a table row as --grid prints it (keeps thin spaces)
 *   { "supp": "a.docx", "page": 1, "line": "Poor | 91", "cells": "all" }   one appendix table line, cells joined " | "
 *        "cells": "nonempty" drops empty cells. A line that repeats needs "after" and/or "before": each matches one line
 *        of the page, and the line must be unique between them.
 *   { "supp": "a.pdf", "page": 3, "from": "...", "to": "..." }             appendix page text as --page prints it
 *   { "join": " … ", "of": [QUOTE, QUOTE], "at": "..." }          context and sourceConflict only; " " joins the end
 *                                                                 of one paragraph to the start of the next
 *   { "literal": "...", "unmatched": "why the article text does not contain it" }    last resort, listed in the summary
 * "at" is the printed location, "section" defaults to full-text, "url" to the PMC article.
 *
 * A row is any result fields. source, context, contextHeader take "@name", a QUOTE, or { "q": "@name", "at": ... };
 * sourceConflict takes { "q": "@name", "note": "..." }. groups, groupSizes and events[].counts may be written
 * { "E": { "n": 57, "percent": 62 }, "P": { ... } }: the arm is stated by the key, never by position.
 * Later layers replace a whole value from earlier ones: all, then each enclosing set's "with", then the row. Within a
 * layer its own keys replace its "use" blocks, and two blocks that disagree are an error. null removes a value.
 *
 * Nothing is filled in that the spec does not state, apart from source.section and source.url from the quote.
 * Nothing is written unless every row expands and check-results.ts passes. --show prints a row in full with the layer
 * each value came from.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { z } from "zod";
import { checkBatch, xmlFor } from "./fulltext-digest";
import { inventory } from "./region-inventory";
import { pagesOf, squeeze, supplementFiles } from "./supplements";
import { tableGrid } from "./table-grid";

const word = z.string().min(1);
const anchors = { from: word.optional(), to: word.optional(), has: word.optional() };
const place = { at: word.optional(), section: z.enum(["full-text", "abstract"]).optional(), url: z.url().optional() };
type Place = { at?: string; section?: "full-text" | "abstract"; url?: string };
type Anchors = { from?: string; to?: string; has?: string };
type SuppQuote = Place & Anchors & { supp: string; page: number; line?: string; cells?: "all" | "nonempty"; after?: string; before?: string };
export type QuoteDef = Place & (
  | (Anchors & { r: string; note?: number })
  | (Anchors & { grid: string })
  | SuppQuote
  | { literal: string; unmatched?: string }
  | { join: string; of: QuoteDef[] });
const quoteDef: z.ZodType<QuoteDef> = z.lazy(() => z.union([
  z.strictObject({ r: word, note: z.number().int().positive().optional(), ...anchors, ...place }),
  z.strictObject({ grid: word, ...anchors, ...place }),
  z.strictObject({ supp: word, page: z.number().int().positive(), line: word.optional(),
    cells: z.enum(["all", "nonempty"]).optional(), after: word.optional(), before: word.optional(), ...anchors, ...place }),
  z.strictObject({ literal: word, unmatched: word.optional(), ...place }),
  z.strictObject({ join: z.string().min(1), of: z.array(quoteDef).min(2), ...place }),
]));

type Fields = Record<string, unknown>;
type Node = Fields;
const layer = z.record(z.string(), z.unknown());
const Spec = z.strictObject({
  papers: z.array(z.strictObject({
    pmid: z.string().regex(/^[1-9]\d*$/), pmcid: z.string().regex(/^PMC[1-9]\d*$/),
    arms: z.record(word, word).optional(),
    quotes: z.record(z.string().regex(/^[A-Za-z0-9_.-]+$/), quoteDef).optional(),
    blocks: z.record(word, layer).optional(),
    all: layer.optional(),
    rows: z.array(layer).min(1),
  })).min(1),
});
export type Spec = z.infer<typeof Spec>;
type Paper = Spec["papers"][number];

/** JSON.parse keeps the last of two equal keys without a word. Two entries for one arm must not pass. */
export function parseSpec(text: string): unknown {
  let value: unknown;
  try { value = JSON.parse(text); }
  catch (error) {
    const at = /position (\d+)/.exec(String(error))?.[1];
    const where = at ? ` (line ${text.slice(0, Number(at)).split("\n").length})` : "";
    throw Error("Spec is not valid JSON" + where + ": " + (error as Error).message);
  }
  const open: (Set<string> | null)[] = [];
  const token = /"(?:[^"\\]|\\.)*"(\s*:)?|[{}[\]]/g;
  for (let m; (m = token.exec(text));) {
    if (m[0] === "{") open.push(new Set());
    else if (m[0] === "[") open.push(null);
    else if (m[0] === "}" || m[0] === "]") open.pop();
    else if (m[1]) {
      const key = JSON.parse(m[0].slice(0, -m[1].length)) as string, seen = open.at(-1)!;
      if (seen.has(key)) throw Error(`Spec repeats the key "${key}" (line ${text.slice(0, m.index).split("\n").length})`);
      seen.add(key);
    }
  }
  return value;
}

// Every occurrence, overlapping ones included. Any one space in the anchor matches any one space in the text.
function find(text: string, anchor: string) {
  const pattern = [...anchor].map(c => /\s/.test(c) ? "\\s" : c.replace(/[.*+?^${}()|[\]\\]/, "\\$&")).join("");
  return [...text.matchAll(new RegExp(`(?=(${pattern}))`, "g"))].map(m => ({ start: m.index, end: m.index + m[1].length }));
}

function once(text: string, anchor: string, name: string, where: string) {
  const hits = find(text, anchor);
  if (hits.length !== 1) throw Error(`${name} anchor ${JSON.stringify(anchor)} ` +
    (hits.length ? `matches ${hits.length} times` : "is absent") + ` in ${where}`);
  return hits[0];
}

export function cut(text: string, a: Anchors, where: string) {
  if (!a.from && !a.to && !a.has) throw Error(`${where}: state from, to or has, so a wrong region cannot pass`);
  const start = a.from ? once(text, a.from, "from", where).start : 0;
  const end = a.to ? once(text, a.to, "to", where).end : text.length;
  if (end <= start) throw Error(`"to" ends before "from" starts in ${where}`);
  if (a.has) {
    const hit = once(text, a.has, "has", where);
    if (hit.start < start || hit.end > end) throw Error(`"has" falls outside the quoted part of ${where}`);
  }
  return text.slice(start, end);
}

type Region = ReturnType<typeof inventory>["regions"][number];
type Got = { text: string; kind: "region" | "grid" | "supplement" | "literal"; elided?: boolean; unmatched?: string; place: Place };

/** The source views of one paper, each read only when a quote asks for it. */
async function sources(paper: Paper, cache: string) {
  const { xml, article } = await xmlFor(paper.pmid, paper.pmcid, false, cache);
  const inv = inventory(xml, join(cache, "inventory"));
  const regions = new Map(inv.regions.map(r => [r.id, r]));
  let grid: ReturnType<typeof tableGrid> | undefined;
  const readGrid = () => grid ??= tableGrid(xml, paper.pmid, paper.pmcid);
  let supp: ReturnType<typeof supplementFiles> | undefined;
  const readSupp = () => supp ??= supplementFiles(paper.pmcid, { archive: article.archive, cacheDir: join(cache, "supp") });

  const region = (id: string): Region => {
    const r = regions.get(id);
    if (!r) throw Error(`no region "${id}" in ${paper.pmcid}`);
    return r;
  };
  function gridRow(id: string) {
    const m = /^t(\d+)\.r(\d+)$/.exec(id);
    if (!m) throw Error(`grid wants a table row such as t2.r3, not "${id}"`);
    const table = readGrid().tables[Number(m[1]) - 1], row = Number(m[2]);
    const text = table && (table.headers.find(h => h.row === row)?.text
      ?? table.candidates.find(r => r.row === row)?.source.text ?? table.leads.find(r => r.row === row)?.text);
    if (text === undefined) throw Error(`--grid prints no row "${id}" in ${paper.pmcid}; quote the region instead`);
    const bare = (s: string) => s.replace(/\s+/g, "");
    if (bare(text) !== bare(region(id).text)) throw Error(`grid row ${id} and inventory row ${id} differ; quote the region instead`);
    return text;
  }
  async function pages(name: string) {
    const all = (await readSupp()).files;
    const hits = all.filter(f => f.name === name || basename(f.name) === name);
    if (hits.length !== 1) throw Error(`${hits.length ? "more than one" : "no"} supplement file "${name}"; files: ${all.map(f => f.name).join(", ")}`);
    return pagesOf(hits[0], "layout");
  }
  async function supplement(q: SuppQuote) {
    const all = await pages(q.supp);
    const page = all[q.page - 1];
    const where = `${q.supp} page ${q.page}`;
    if (page === undefined) throw Error(`${q.supp} has ${all.length} page(s), not ${q.page}`);
    if (!q.line) {
      if (q.cells || q.after || q.before) throw Error(`${where}: "cells", "after" and "before" go with "line"`);
      return cut(squeeze(page), q, where);
    }
    if (q.from || q.to || q.has) throw Error(`${where}: "line" takes no from, to or has`);
    const lines = page.split("\n").map(line => {
      const cells = line.split("\t").map(c => c.trim());
      return (q.cells === "nonempty" ? cells.filter(Boolean) : cells).join(" | ").trim();
    });
    const bound = (anchor: string, name: string) => {
      const at = lines.flatMap((l, i) => find(l, anchor).map(() => i));
      if (at.length !== 1) throw Error(`${name} anchor ${JSON.stringify(anchor)} ` +
        (at.length ? `matches ${at.length} times` : "is absent") + ` in ${where}`);
      return at[0];
    };
    const first = q.after ? bound(q.after, "after") + 1 : 0, end = q.before ? bound(q.before, "before") : lines.length;
    const hits = lines.slice(first, Math.max(first, end)).flatMap(l => find(l, q.line!).map(() => l));
    if (hits.length !== 1) throw Error(`line anchor ${JSON.stringify(q.line)} ` +
      (hits.length ? `matches ${hits.length} times` : "is absent") + ` in ${where}${q.after || q.before ? " between its after and before" : ""}`);
    return hits[0];
  }
  async function literalFound(text: string, withSupp: boolean) {
    if (inv.regions.some(r => r.text.includes(text) || r.notes?.some(n => n.includes(text)))) return true;
    if (!withSupp) return false;
    return (await readSupp()).files.some(f => pagesOf(f, "layout").some(p => p.includes(text) || squeeze(p).includes(text)));
  }

  async function quote(q: QuoteDef): Promise<Got> {
    const at: Place = { at: q.at, section: q.section, url: q.url };
    if ("r" in q) {
      if (!q.note) return { text: cut(region(q.r).text, q, "region " + q.r), kind: "region", place: at };
      const note = region(q.r).notes?.[q.note - 1];
      if (note === undefined) throw Error(`region ${q.r} has no footnote ${q.note}`);
      return { text: cut(note, q, `footnote ${q.note} of region ${q.r}`), kind: "region", place: at };
    }
    if ("grid" in q) return { text: cut(gridRow(q.grid), q, "grid row " + q.grid), kind: "grid", place: at };
    if ("supp" in q) return { text: await supplement(q), kind: "supplement", place: at };
    if ("literal" in q) {
      const withSupp = (paper.quotes && JSON.stringify(paper.quotes).includes('"supp"')) || /suppl/i.test(q.at ?? "");
      if (await literalFound(q.literal, !!withSupp)) return { text: q.literal, kind: "literal", place: at };
      if (!q.unmatched) throw Error(`literal ${JSON.stringify(q.literal.slice(0, 80))} is not in the article text. ` +
        "Copy it with r, grid or supp, or state why in \"unmatched\"");
      return { text: q.literal, kind: "literal", unmatched: q.unmatched, place: at };
    }
    const elided = q.join.trim() === "…";
    if (!elided && q.join !== " ") throw Error(`join must be " … " (an omission) or " " (adjacent paragraphs), not ${JSON.stringify(q.join)}`);
    if (!elided) q.of.forEach((part, i) => {
      const next = q.of[i + 1];
      if (!("r" in part) || !/^p\d+$/.test(part.r) || (next && (part.to || !("r" in next) || next.from || next.r !== "p" + (Number(part.r.slice(1)) + 1))))
        throw Error("a \" \" join runs from the end of one paragraph to the start of the next: consecutive p regions, no inner from or to");
    });
    const parts: Got[] = [];
    for (const part of q.of) parts.push(await quote(part));
    return { text: parts.map(p => p.text).join(q.join), kind: parts[0].kind, elided: elided || parts.some(p => p.elided),
      unmatched: parts.find(p => p.unmatched)?.unmatched, place: at };
  }
  return { quote, xml };
}

const QUOTED = ["source", "context", "contextHeader", "sourceConflict"] as const;
// Reading order of the committed batches. Object key order carries no meaning.
const ORDER = ["id", "cohort", "kind", "measure", "endpoint", "endpointDefinition", "endpointType", "population", "analysisUnit",
  "groupBasis", "analysis", "analysisSet", "timeOrigin"];
const LAST = ["contextHeader", "context", "source", "sourceConflict"];

const isObject = (x: unknown): x is Fields => !!x && typeof x === "object" && !Array.isArray(x);

type Expanded = { row: Fields; origin: Record<string, string>; label: string };

/** Applies the layers. Records where each value came from, for --show. */
function expandRows(paper: Paper, errors: string[]) {
  const out: Expanded[] = [];
  const used = new Set<string>();
  function apply(into: Expanded, node: Node, name: string) {
    const { use, ...own } = node;
    const fromBlocks: Fields = {}, by: Record<string, string> = {};
    for (const block of use === undefined ? [] : [use].flat()) {
      const values = typeof block === "string" ? paper.blocks?.[block] : undefined;
      if (!values) { errors.push(`${into.label}: no block ${JSON.stringify(block)}`); continue; }
      used.add(block as string);
      for (const [k, v] of Object.entries(values)) {
        if (["use", "rows", "with"].includes(k)) { errors.push(`block ${block}: a block cannot hold "${k}"`); continue; }
        if (k in fromBlocks && !isDeepStrictEqual(fromBlocks[k], v)) errors.push(`${into.label}: blocks ${by[k]} and ${block} both set ${k}`);
        fromBlocks[k] = v; by[k] = block as string;
      }
    }
    for (const [k, v] of Object.entries({ ...fromBlocks, ...own })) {
      into.row[k] = v;
      into.origin[k] = k in own ? name : "block " + by[k];
    }
  }
  let sets = 0;
  function walk(nodes: unknown[], outer: [Node, string][]) {
    for (const node of nodes) {
      if (!isObject(node)) { errors.push(`PMID ${paper.pmid}: a row is not an object`); continue; }
      if ("rows" in node || "with" in node) {
        const extra = Object.keys(node).filter(k => k !== "rows" && k !== "with");
        if (!Array.isArray(node.rows) || extra.length || (node.with !== undefined && !isObject(node.with)))
          errors.push(`PMID ${paper.pmid}: a set is { "with": {...}, "rows": [...] }${extra.length ? "; unexpected " + extra.join(", ") : ""}`);
        else walk(node.rows, [...outer, [(node.with ?? {}) as Node, "set " + ++sets]]);
        continue;
      }
      const index = out.length;
      const entry: Expanded = { row: {}, origin: {}, label: typeof node.id === "string" ? node.id : `${paper.pmid}[${index}]` };
      if (paper.all) apply(entry, paper.all, "all");
      for (const [values, name] of outer) apply(entry, values, name);
      apply(entry, node, "row");
      if (typeof entry.row.id === "string") entry.label = entry.row.id;
      for (const [k, v] of Object.entries(entry.row)) if (v === null) delete entry.row[k];
      out.push(entry);
    }
  }
  walk(paper.rows, []);
  return { rows: out, unusedBlocks: Object.keys(paper.blocks ?? {}).filter(b => !used.has(b)) };
}

export type Built = { batch: Record<string, Fields[]>; rows: (Expanded & { pmid: string })[]; errors: string[]; notes: string[];
  papers: { pmid: string; rows: number; quotes: Record<Got["kind"], number> }[] };

export async function build(input: unknown, options: { cache?: string } = {}): Promise<Built> {
  const spec = Spec.parse(input);
  const cache = options.cache ?? join(homedir(), ".cache", "onco-jats");
  const out: Built = { batch: {}, rows: [], errors: [], notes: [], papers: [] };
  for (const paper of spec.papers) {
    if (out.batch[paper.pmid]) throw Error(`PMID ${paper.pmid} appears twice in the spec`);
    const read = await sources(paper, cache);
    const { rows, unusedBlocks } = expandRows(paper, out.errors);
    const counts = { region: 0, grid: 0, supplement: 0, literal: 0 };
    const cached = new Map<string, Promise<Got>>(), failed = new Map<string, string[]>(), used = new Set<string>();
    const unmatched = new Map<string, string[]>();

    // A named quote is copied once. Its failure is reported once, with the rows that asked for it.
    function copy(value: unknown): Promise<{ got: Got; over: Fields; key: string }> {
      const over: Fields = isObject(value) && "q" in value ? value : {};
      const ref = isObject(value) && "q" in value ? value.q : value;
      let key: string, def: QuoteDef;
      if (typeof ref === "string") {
        if (!ref.startsWith("@")) return Promise.reject(Error(`text is copied, not typed: use "@name" or a quote, or { "literal": ... }`));
        key = ref;
        const named = paper.quotes?.[ref.slice(1)];
        if (!named) return Promise.reject(Error(`no quote "${ref}"`));
        used.add(ref.slice(1));
        def = named;
      } else {
        const parsed = quoteDef.safeParse(Object.fromEntries(Object.entries(isObject(ref) ? ref : {}).filter(([k]) => k !== "note")));
        if (!parsed.success) return Promise.reject(Error(`not a quote: ${JSON.stringify(value).slice(0, 120)}`));
        def = parsed.data;
        key = JSON.stringify(def);
      }
      let pending = cached.get(key);
      if (!pending) {
        pending = read.quote(def).then(got => { counts[got.kind]++; return got; });
        cached.set(key, pending);
      }
      const note = isObject(value) && !("q" in value) ? value.note : over.note;
      return pending.then(got => ({ got, over: { at: over.at, note, extra: Object.keys(over).filter(k => !["q", "at", "note"].includes(k)) }, key }));
    }

    const batch: Fields[] = [];
    for (const entry of rows) {
      const { row, label } = entry;
      for (const field of QUOTED) {
        if (row[field] === undefined) continue;
        try {
          const { got, over, key } = await copy(row[field]);
          if ((over.extra as string[]).length) throw Error("unexpected " + (over.extra as string[]).join(", "));
          if (got.elided && (field === "source" || field === "contextHeader")) throw Error("this quote must be contiguous: no \" … \" join");
          if (field === "sourceConflict" ? !over.note : over.note !== undefined)
            throw Error(field === "sourceConflict" ? "needs a \"note\"" : "only sourceConflict takes a note");
          const location = (over.at as string | undefined) ?? got.place.at;
          const section = got.place.section ?? "full-text";
          row[field] = {
            ...(field === "source" ? { section, url: got.place.url ?? `https://pmc.ncbi.nlm.nih.gov/articles/${paper.pmcid}/` } : {}),
            ...(location ? { location } : {}), text: got.text, ...(over.note ? { note: over.note } : {}),
          };
          if (got.unmatched) {
            const what = `${key.startsWith("@") ? key : field} (${got.unmatched})`;
            unmatched.set(what, [...unmatched.get(what) ?? [], label]);
          }
        } catch (error) {
          const message = `${field}: ${(error as Error).message}`;
          failed.set(message, [...failed.get(message) ?? [], label]);
        }
      }
      if (row.source === undefined) out.errors.push(`${label}: no source`);
      try { arms(paper, row); }
      catch (error) { out.errors.push(`${label}: ${(error as Error).message}`); }
      const rank = (k: string) => ORDER.includes(k) ? ORDER.indexOf(k) : LAST.includes(k) ? 1000 + LAST.indexOf(k) : 500;
      entry.row = Object.fromEntries(Object.entries(row).sort(([a], [b]) => rank(a) - rank(b)));
      batch.push(entry.row);
      out.rows.push({ ...entry, pmid: paper.pmid });
    }
    const list = (ids: string[]) => ids.slice(0, 3).join(", ") + (ids.length > 3 ? ` and ${ids.length - 3} more` : "");
    for (const [message, ids] of failed) out.errors.push(`${list(ids)}: ${message}`);
    for (const [what, ids] of unmatched) out.notes.push(`PMID ${paper.pmid}: literal NOT in the article text, ${what}: ${list(ids)}`);
    const unusedQuotes = Object.keys(paper.quotes ?? {}).filter(q => !used.has(q));
    if (unusedQuotes.length) out.notes.push(`PMID ${paper.pmid}: unused quotes ${unusedQuotes.join(", ")}`);
    if (unusedBlocks.length) out.notes.push(`PMID ${paper.pmid}: unused blocks ${unusedBlocks.join(", ")}`);
    out.batch[paper.pmid] = batch;
    out.papers.push({ pmid: paper.pmid, rows: batch.length, quotes: counts });
  }
  return out;
}

/** Turns arm-keyed objects into the arrays the schema holds, and resolves arm aliases, in place. */
function arms(paper: Paper, row: Fields) {
  const names = paper.arms;
  const full = new Set(Object.values(names ?? {}));
  if (names && full.size !== Object.keys(names).length) throw Error("two arm aliases name the same group");
  const name = (key: unknown) => {
    if (typeof key !== "string") throw Error("a group name is not text");
    if (!names) return key;
    if (Object.hasOwn(names, key)) return names[key];
    if (full.has(key)) return key;
    throw Error(`"${key}" is not one of this paper's arms (${Object.keys(names).join(", ")})`);
  };
  const list = (value: unknown, field: string) => {
    const seen = new Set<string>();
    if (isObject(value)) return Object.entries(value).map(([key, v]) => {
      // JavaScript moves number-like keys to the front, which would reorder the arms.
      if (/^\d+$/.test(key)) throw Error(`${field}: "${key}" cannot key a group; write the array form`);
      if (!isObject(v) || "group" in v) throw Error(`${field}.${key} must be an object without "group"`);
      const group = name(key);
      if (seen.has(group)) throw Error(`${field}: "${group}" is listed twice`);
      seen.add(group);
      return { group, ...v };
    });
    if (!Array.isArray(value)) return value;
    return value.map(v => typeof v === "string" ? name(v) : isObject(v) && "group" in v ? { ...v, group: name(v.group) } : v);
  };
  for (const field of ["groups", "groupSizes"]) if (row[field] !== undefined) row[field] = list(row[field], field);
  for (const field of ["group", "referenceGroup"]) if (row[field] !== undefined) row[field] = name(row[field]);
  // A new array: an inherited events list is shared between rows and must not be rewritten.
  if (Array.isArray(row.events)) row.events = row.events.map(e => isObject(e) && e.counts !== undefined ? { ...e, counts: list(e.counts, "events.counts") } : e);
}

/** The checks a hand-written batch would get. Returns their output and whether check-results.ts passed. */
function check(text: string, out: string) {
  const dir = mkdtempSync(join(tmpdir(), "onco-build-"));
  const file = join(dir, basename(out));
  try {
    writeFileSync(file, text);
    const script = fileURLToPath(new URL("./check-results.ts", import.meta.url));
    const run = spawnSync(process.execPath, ["--import", "tsx", script, file], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const lines = (run.stdout + run.stderr).split("\n").filter(Boolean).map(l => l.replaceAll(file, basename(out)).slice(0, 300));
    return { ok: run.status === 0, lines };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const clipped = (lines: string[], max: number) => lines.length > max ? [...lines.slice(0, max), `… ${lines.length - max} more`] : lines;

export async function run(args: string[], print: (line: string) => void = console.log, options: { cache?: string } = {}): Promise<number> {
  const { values, positionals } = parseArgs({ args, allowPositionals: true,
    options: { out: { type: "string" }, show: { type: "string", multiple: true } } });
  if (positionals.length !== 1 || (!values.out && !values.show)) throw Error("Usage: build-results.ts <spec.json> (--out <results.json> | --show <id>)");
  const specText = readFileSync(positionals[0], "utf8");
  const built = await build(parseSpec(specText), options);
  const report = () => clipped(built.errors, 20).forEach(e => print("ERROR " + e));
  if (values.show) {
    for (const id of values.show) {
      const at = /^(\d+)\[(\d+)\]$/.exec(id);
      const hit = at ? built.rows.filter(r => r.pmid === at[1])[Number(at[2])] : built.rows.find(r => r.label === id);
      if (!hit) { print(`no row "${id}"`); return 1; }
      print(JSON.stringify(hit.row, null, 1));
      const by = new Map<string, string[]>();
      for (const k of Object.keys(hit.row)) by.set(hit.origin[k], [...by.get(hit.origin[k]) ?? [], k]);
      for (const [layerName, keys] of by) print(`from ${layerName}: ${keys.join(", ")}`);
    }
    if (!values.out) { report(); return built.errors.length ? 1 : 0; }
  }
  if (built.errors.length) {
    report();
    print(`NOT WRITTEN: ${built.errors.length} error(s)`);
    return 1;
  }
  const out = resolve(values.out!);
  const text = JSON.stringify(built.batch, null, 2) + "\n";
  const checked = check(text, out);
  built.notes.forEach(note => print(note));
  clipped(checked.lines, 12).forEach(l => print("check-results: " + l));
  if (!checked.ok) { print("NOT WRITTEN: check-results.ts failed"); return 1; }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, text);
  for (const p of built.papers) print(`  ${p.pmid}: ${p.rows} rows; quotes copied: ` +
    (Object.entries(p.quotes).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(", ") || "none"));
  print(`wrote ${out}: ${built.rows.length} rows, ${text.length} characters from a ${specText.length}-character spec (${Math.round(100 * specText.length / text.length)}%)`);
  try {
    const local = checkBatch(built.batch as Parameters<typeof checkBatch>[0], options.cache);
    print(`local XML check: ${local.matched} matched, ${local.appendices} need supplement verification, ${local.problems.length} problems`);
    clipped(local.problems, 5).forEach(p => print("  " + p.slice(0, 250)));
  } catch (error) { print("local XML check did not run: " + (error as Error).message); }
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2)).then(code => { process.exitCode = code; }).catch(error => {
    console.error(error instanceof z.ZodError ? "Spec: " + error.issues.slice(0, 10).map(i => `${i.path.join(".")}: ${i.message}`).join("; ")
      : error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
