/**
 * A compact, cached view of an open-access paper's full text, so an agent ingesting it never has to read
 * the raw JATS or write its own fetch-and-parse script.
 *
 *   npx tsx scripts/reasoning/fulltext-digest.ts --available 40998092,39293462   PMCID and corpus presence, one line each
 *   npx tsx scripts/reasoning/fulltext-digest.ts --pmid 40998092                 outline: sections, tables, figures, supplements
 *   ... --pmid 40998092 --grep "hazard ratio|HR"                                  matching sentences, with their section
 *   ... --pmid 40998092 --section "Safety"                                        one section's text
 *   ... --pmid 40998092 --table 2                                                 one table, cells joined by " | "
 *   ... --pmid 40998092 --check "0.70 (95% CI, 0.56 to 0.87)" --check "..."       would verify-fulltext-spans match this span?
 *
 * The XML is cached under ~/.cache/onco-jats, so repeat calls cost nothing and do not hit Europe PMC again.
 * Table rows print in the verifier's own cell normalisation: a " | "-joined run of cells copied from here is
 * what `verify-fulltext-spans.ts` checks a table span against. Read-only: it writes nothing in the repository.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { matchesFullTextSpan, normalizeFullTextXml, readTable, tableText } from "./verify-fulltext-spans";

const CACHE = join(homedir(), ".cache", "onco-jats");
const UA = { "User-Agent": "OnCo-fulltext-digest/1.0" };
const squash = (s: string) => s.replace(/\s+/gu, " ").trim();
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

async function getJson(url: string) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
  return res.json();
}

/** PMID → PMCID for up to 200 ids per call, from the NCBI converter. Missing means no PMC copy. */
export async function pmcids(pmids: string[]) {
  const out = new Map<string, string>();
  for (let i = 0; i < pmids.length; i += 200) {
    const ids = pmids.slice(i, i + 200).join(",");
    const body = await getJson(`https://www.ncbi.nlm.nih.gov/pmc/utils/idconv/v1.0/?tool=onco-digest&format=json&ids=${ids}`);
    for (const r of body.records ?? []) if (r.pmcid && !r.errmsg) out.set(String(r.pmid), r.pmcid);
  }
  return out;
}

/** Which corpus files already carry this PMID as a key, so two pools do not ingest one paper twice. */
export function corpusFiles(pmids: string[]) {
  const dir = resolve("src/data");
  const hits = new Map<string, string[]>(pmids.map(p => [p, []]));
  for (const file of readdirSync(dir).filter(f => /^paper-results.*\.json$|-paper-results.*\.json$/.test(f))) {
    const text = readFileSync(join(dir, file), "utf8");
    for (const p of pmids) if (text.includes(`"${p}":`)) hits.get(p)!.push(file.replace(/\.json$/, ""));
  }
  return hits;
}

async function xmlFor(pmid: string, pmcid?: string) {
  const id = pmcid ?? (await pmcids([pmid])).get(pmid);
  if (!id) throw new Error(`PMID ${pmid} has no PMC copy: no full text to digest`);
  mkdirSync(CACHE, { recursive: true });
  const path = join(CACHE, `${id}.xml`);
  if (existsSync(path)) return { pmcid: id, xml: readFileSync(path, "utf8"), cached: true };
  const urls = [
    `https://www.ebi.ac.uk/europepmc/webservices/rest/${id}/fullTextXML`,
    `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&retmode=xml&tool=onco-digest&id=${id.slice(3)}`,
  ];
  const errors: string[] = [];
  for (const url of urls) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      if (!/<body[\s>]/.test(xml)) throw new Error("no <body>: abstract-only or embargoed");
      writeFileSync(path, xml);
      return { pmcid: id, xml, cached: false };
    } catch (e) {
      errors.push(`${new URL(url).hostname}: ${e instanceof Error ? e.message : e}`);
    }
  }
  throw new Error(`${id} full text unavailable (${errors.join("; ")})`);
}

type Section = { path: string; text: string };

function digest(xml: string) {
  const dom = new JSDOM(xml, { contentType: "text/xml" });
  const doc = dom.window.document;
  const article = doc.querySelector("article");
  if (!article) throw new Error("no <article>");
  const meta = article.querySelector("front > article-meta");
  const title = squash(meta?.querySelector("title-group > article-title")?.textContent ?? "");
  const journal = squash(article.querySelector("front journal-title")?.textContent ?? "");
  const year = squash(meta?.querySelector("pub-date year")?.textContent ?? "");
  const ids = Object.fromEntries([...(meta?.querySelectorAll(":scope > article-id") ?? [])]
    .map(el => [el.getAttribute("pub-id-type") ?? "?", squash(el.textContent ?? "")]));

  const figures = [...article.querySelectorAll("fig")].map(f =>
    clip(squash(`${f.querySelector("label")?.textContent ?? ""} ${f.querySelector("caption")?.textContent ?? ""}`), 140));
  const supplements = [...article.querySelectorAll("supplementary-material")].map(s =>
    clip(squash(`${s.querySelector("label, caption > title")?.textContent ?? ""} ${s.getAttribute("xlink:href") ?? s.querySelector("media")?.getAttribute("xlink:href") ?? ""}`), 140));
  const tables = [...article.querySelectorAll("table-wrap")].map(wrap => {
    const label = squash(wrap.querySelector(":scope > label")?.textContent ?? "");
    const caption = squash(wrap.querySelector(":scope > caption")?.textContent ?? "");
    const parsed = readTable(wrap.cloneNode(true) as Element);
    return { label, caption, ...parsed };
  });

  // Sections without their tables and figures, so a grep hit in prose is prose.
  const body = article.querySelector(":scope > body");
  for (const el of body?.querySelectorAll("table-wrap, fig, supplementary-material") ?? []) el.remove();
  for (const el of body?.querySelectorAll("p, title, list-item") ?? []) { el.before(" "); el.after(" "); }
  const sections: Section[] = [];
  const walk = (node: Element, trail: string[]) => {
    const heading = squash(node.querySelector(":scope > title")?.textContent ?? "");
    const path = heading ? [...trail, heading] : trail;
    const own = [...node.children].filter(c => c.tagName !== "sec" && c.tagName !== "title")
      .map(c => squash(c.textContent ?? "")).filter(Boolean).join(" ");
    if (own) sections.push({ path: path.join(" › ") || "(body)", text: own });
    for (const child of node.querySelectorAll(":scope > sec")) walk(child, path);
  };
  if (body) walk(body, []);
  dom.window.close();
  return { title, journal, year, ids, figures, supplements, tables, sections };
}

function sentences(text: string) {
  // Split after a full stop and before a capital. Never split at a semicolon, which joins "HR, 0.71; 95% CI ...; P=0.01".
  return text.split(/(?<=\.)\s+(?=[A-Z(])/u);
}

async function main() {
  const { values } = parseArgs({ options: {
    pmid: { type: "string" }, pmcid: { type: "string" }, available: { type: "string" },
    grep: { type: "string" }, section: { type: "string" }, table: { type: "string" },
    check: { type: "string", multiple: true }, max: { type: "string" },
  } });
  const max = Number(values.max ?? 40);

  if (values.available) {
    const ids = values.available.split(/[,\s]+/).filter(Boolean);
    if (ids.some(id => !/^[1-9]\d*$/.test(id))) throw new Error("Expected --available <pmid,pmid,...>");
    const [pmc, inCorpus] = [await pmcids(ids), corpusFiles(ids)];
    for (const id of ids) console.log([id, pmc.get(id) ?? "no-pmc", inCorpus.get(id)!.join(",") || "new"].join("\t"));
    return;
  }
  if (!values.pmid || !/^[1-9]\d*$/.test(values.pmid)) throw new Error("Expected --pmid <id> or --available <ids>");
  const { pmcid, xml, cached } = await xmlFor(values.pmid, values.pmcid);
  const d = digest(xml);
  if (d.ids.pmid && d.ids.pmid !== values.pmid) throw new Error(`${pmcid} is PMID ${d.ids.pmid}, not ${values.pmid}`);

  if (values.check?.length) {
    const article = normalizeFullTextXml(xml, { pmid: values.pmid, pmcid });
    for (const span of values.check) {
      const cells = span.includes("|");
      const ok = cells
        ? d.tables.some(t => t.rows.some(row => { const want = span.split("|").map(tableText);
          return row.some((_, i) => want.every((c, j) => row[i + j] === c)); }))
        : matchesFullTextSpan(span, article);
      console.log(`${ok ? "match" : "NO MATCH"}\t${clip(span, 120)}`);
    }
    return;
  }
  if (values.table) {
    const n = values.table.toLowerCase();
    const t = d.tables.find(t => (t.number ?? "") === n) ?? d.tables[Number(n) - 1];
    if (!t) throw new Error(`No table ${values.table}; this paper has ${d.tables.length}`);
    console.log(`${t.label} ${t.caption}`);
    for (const row of t.rows) console.log(row.join(" | "));
    for (const note of t.notes) console.log(`note: ${note}`);
    return;
  }
  if (values.section) {
    const re = new RegExp(values.section, "i");
    for (const s of d.sections.filter(s => re.test(s.path))) console.log(`## ${s.path}\n${s.text}\n`);
    return;
  }
  if (values.grep) {
    const re = new RegExp(values.grep, "i");
    let n = 0;
    for (const s of d.sections) for (const line of sentences(s.text)) {
      if (re.test(line) && n++ < max) console.log(`[${clip(s.path, 50)}] ${clip(line, 400)}`);
    }
    for (const t of d.tables) for (const row of t.rows) {
      const line = row.join(" | ");
      if (re.test(line) && n++ < max) console.log(`[${t.label || "table"}] ${clip(line, 400)}`);
    }
    if (n > max) console.log(`… ${n - max} more; narrow the pattern or raise --max`);
    return;
  }

  console.log(`${values.pmid} ${pmcid}${cached ? " (cached)" : ""} · ${d.journal} ${d.year} · doi ${d.ids.doi ?? "-"}`);
  console.log(d.title);
  console.log(`\nsections (${d.sections.length}):`);
  for (const s of d.sections) console.log(`  ${clip(s.path, 80)}  ${s.text.length} chars`);
  console.log(`\ntables (${d.tables.length}):`);
  for (const t of d.tables) console.log(`  ${t.label || "?"}  ${t.rows.length}×${Math.max(0, ...t.rows.map(r => r.length))}  ${clip(t.caption, 100)}`);
  console.log(`\nfigures (${d.figures.length}):`);
  for (const f of d.figures) console.log(`  ${f}`);
  if (d.supplements.length) {
    console.log(`\nsupplements (${d.supplements.length}): figures and appendices are leads, never verified quotes`);
    for (const s of d.supplements) console.log(`  ${s}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
}
