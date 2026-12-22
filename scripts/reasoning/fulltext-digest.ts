/** Read-only views of public articles. The JATS cache lives under ~/.cache/onco-jats. */
import { existsSync, mkdirSync, readdirSync, renameSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { markPowers, selectTable, squash } from "./jats-text";
import { resultQuotes } from "./result-locator";
import { inventory, digestOf, spaceFigureCaptions } from "./region-inventory";
import { JSDOM } from "jsdom";
import { checkedArticle, classify, type Span, fetchArticle, findInSupplement, matchesFullTextSpan, normalize } from "./verify-fulltext-spans";
import { headings, IMAGE_ONLY_CHARS, pdftotext, MissingToolError, OCR_HEADER, ocrPages, pagesOf, POPPLER, requireTool, squeeze,
  readZip, supplementFiles, textChars, type SupplementFile } from "./supplements";

const CACHE = join(homedir(), ".cache", "onco-jats");
const UA = { "User-Agent": "OnCo-fulltext-digest/1.0" };
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

async function getJson(url: string, ms = 20000, tries = 2) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(ms) });
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
      return await res.json();
    } catch (error) { if (i >= tries) throw error; }
  }
}

/** PMID → PMCID for up to 200 ids per call, from the NCBI converter. Missing means no PMC copy. */
export async function pmcids(pmids: string[]) {
  const out = new Map<string, string>();
  for (let i = 0; i < pmids.length; i += 200) {
    const ids = pmids.slice(i, i + 200).join(",");
    const body = await getJson(`https://www.ncbi.nlm.nih.gov/pmc/utils/idconv/v1.0/?tool=onco-digest&format=json&ids=${ids}`);
    if (!Array.isArray(body.records) || body.status !== "ok") throw new Error("NCBI ID mapping failed. Retry this batch.");
    const batch = new Set(ids.split(","));
    for (const r of body.records) if (batch.has(String(r.pmid)) && /^PMC[1-9]\d*$/.test(r.pmcid) && !r.errmsg)
      out.set(String(r.pmid), r.pmcid);
  }
  return out;
}

type Publication = {
  pmid?: string; doi?: string; source: string; hasSuppl?: string;
  fullTextUrlList?: { fullTextUrl?: { url: string; availabilityCode: string; documentStyle: string; site: string }[] };
};

/** A repository link is a retrieval lead, even when a provider labels it open. Never auto-fetch third party links. */
export function sourceLeads(pmid: string, records: Publication[]) {
  const paper = records.find(r => r.source === "MED" && String(r.pmid) === pmid);
  const links = new Map<string, { site: string; format: string; access: string; url: string }>();
  for (const link of paper?.fullTextUrlList?.fullTextUrl ?? []) {
    if (!["OA", "F"].includes(link.availabilityCode) || !["pdf", "html"].includes(link.documentStyle)) continue;
    if (!URL.canParse(link.url)) continue;
    const uri = new URL(link.url);
    if (uri.protocol !== "https:" || uri.username || uri.password) continue;
    links.set(uri.href, { site: link.site, format: link.documentStyle, access: link.availabilityCode, url: uri.href });
  }
  return { pmid, resolved: !!paper, doi: paper?.doi, supplementsListed: paper?.hasSuppl === undefined ? null : paper.hasSuppl === "Y", leads: [...links.values()] };
}

type Work = { ids?: { pmid?: string; doi?: string };
  locations?: { is_oa?: boolean; pdf_url?: string; landing_page_url?: string }[] };

export function openAlexLeads(pmid: string, works: Work[]) {
  const paper = works.find(w => w.ids?.pmid === "https://pubmed.ncbi.nlm.nih.gov/" + pmid);
  const fullTextUrl = [];
  for (const location of paper?.locations ?? []) {
    if (!location.is_oa) continue;
    const link = { site: "OpenAlex", availabilityCode: "OA" };
    if (location.pdf_url) fullTextUrl.push({ ...link, documentStyle: "pdf", url: location.pdf_url });
    if (location.landing_page_url) fullTextUrl.push({ ...link, documentStyle: "html", url: location.landing_page_url });
  }
  return sourceLeads(pmid, paper ? [{ pmid, source: "MED", doi: paper.ids?.doi?.replace(/^https:\/\/doi\.org\//i, ""),
    fullTextUrlList: { fullTextUrl } }] : []);
}

async function discover(ids: string[]) {
  if (!ids.length || ids.some(id => !/^[1-9]\d*$/.test(id))) throw new Error("Expected numeric PMIDs");
  const out = [];
  for (let i = 0; i < ids.length; i += 20) {
    const batch = ids.slice(i, i + 20);
    const query = encodeURIComponent(`(${batch.map(id => "EXT_ID:" + id).join(" OR ")}) AND SRC:MED`);
    try {
      const data = await getJson(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${query}&format=json&resultType=core&pageSize=20`, 8000, 1);
      if (!Array.isArray(data.resultList?.result)) throw new Error("Europe PMC lookup failed");
      for (const id of batch) out.push(sourceLeads(id, data.resultList.result));
    } catch (error) {
      console.error("Europe PMC unavailable, checking OpenAlex:", error instanceof Error ? error.message : "lookup failed");
      const records = await getJson(`https://api.openalex.org/works?filter=pmid:${batch.join("%7C")}&select=ids,locations&per_page=20`);
      if (!Array.isArray(records.results)) throw new Error("OpenAlex lookup failed");
      for (const id of batch) out.push(openAlexLeads(id, records.results));
    }
  }
  return out;
}

export function hasCoverDoi(page: string, doi: string) {
  const lower = page.toLowerCase(), key = doi.toLowerCase();
  if (!key.startsWith("10.") || !key.includes("/")) return false;
  const start = lower.indexOf(key);
  return start >= 0 && !/[a-z0-9]/.test(lower[start - 1] ?? "") &&
    !/^[a-z0-9_/:;-]|^\.[a-z0-9]/.test(lower.slice(start + key.length));
}

async function screenPdf(pmid: string, file: string, pattern: string, max: number) {
  const [{ doi }] = await discover([pmid]);
  if (!doi) throw new Error("No DOI resolved for this PMID");
  const pages = pdftotext(resolve(file), "layout");
  if (!hasCoverDoi(pages[0] ?? "", doi)) throw new Error("Expected DOI missing from the first PDF page");
  console.log(`PDF leads only · PMID ${pmid} · ${doi} · ${pages.length} pages. Quotes still require independent verification.`);
  const re = new RegExp(pattern, "i");
  let emitted = 0;
  for (const [i, page] of pages.entries()) {
    if (textChars(page) < IMAGE_ONLY_CHARS) continue;
    for (const line of squeeze(page).split("\n")) {
      if (re.test(line)) console.log(`[p${i + 1}] ${clip(line, 360)}`);
      else continue;
      if (++emitted >= max) return;
    }
  }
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

export async function xmlFor(pmid: string, pmcid?: string, cloudFirst = false, cache = CACHE, request = fetch) {
  const id = pmcid ?? (await pmcids([pmid])).get(pmid);
  if (!id || !/^PMC[1-9]\d*$/.test(id)) throw new Error(`PMID ${pmid} has no valid PMCID`);
  const expected = { pmid, pmcid: id };
  const path = join(cache, `${id}.xml`);
  if (existsSync(path)) {
    try {
      const result = checkedArticle(readFileSync(path, "utf8"), expected, "cache");
      return { ...result, pmcid: id, cached: true };
    } catch { /* A stale or incomplete cache entry must pass the same checks as a download. */ }
  }
  const result = await fetchArticle(expected, request, cloudFirst);
  if (!result.article) throw new Error(`${id} full text unavailable (${result.error})`);
  mkdirSync(cache, { recursive: true });
  const tmp = path + "." + process.pid + ".tmp";
  writeFileSync(tmp, result.xml);
  renameSync(tmp, path);
  return { ...result, pmcid: id, cached: false };
}

type Section = { path: string; text: string };

function digest(xml: string, tables: ReturnType<typeof checkedArticle>["article"]["tables"]) {
  const dom = new JSDOM(xml, { contentType: "text/xml" });
  const doc = dom.window.document;
  const article = doc.querySelector("article");
  if (!article) throw new Error("no <article>");
  markPowers(article);
  const meta = article.querySelector("front > article-meta");
  const title = squash(meta?.querySelector("title-group > article-title")?.textContent ?? "");
  const journal = squash(article.querySelector("front journal-title")?.textContent ?? "");
  const year = squash(meta?.querySelector("pub-date year")?.textContent ?? "");
  const ids = Object.fromEntries([...(meta?.querySelectorAll(":scope > article-id") ?? [])]
    .map(el => [el.getAttribute("pub-id-type") ?? "?", squash(el.textContent ?? "")]));

  // A teaser or graphical abstract can accompany the main abstract. Keep inline text intact.
  const abstracts = [...(meta?.querySelectorAll(":scope > abstract") ?? [])];
  const primary = abstracts.find(a => !a.hasAttribute("abstract-type")) ??
    abstracts.find(a => !a.matches('[abstract-type="teaser"], [abstract-type="graphical"]'));
  for (const block of primary?.querySelectorAll("title, p, list-item, break") ?? []) {
    block.before("\n");
    block.after("\n");
  }
  const abstract = primary?.textContent?.split("\n").map(line => line.trim()).filter(Boolean).join("\n");

  spaceFigureCaptions(article);
  const figures = [...article.querySelectorAll("fig")].map(f =>
    squash(`${f.querySelector(":scope > label")?.textContent ?? ""} ${f.querySelector(":scope > caption")?.textContent ?? ""}`));
  const supplements = [...article.querySelectorAll("supplementary-material")].map(s =>
    clip(squash(`${s.querySelector("label, caption > title")?.textContent ?? ""} ${s.getAttribute("xlink:href") ?? s.querySelector("media")?.getAttribute("xlink:href") ?? ""}`), 140));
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
  return { title, journal, year, ids, abstract, figures, supplements, tables, sections };
}

// Workbook sheets can contain individual records. Expose only structural counts.
// The ZIP entry order need not match tab order. Never emit parser errors containing source text.
export function workbookInventory(data: Buffer) {
  const base = { method: "xlsx", sha256: digestOf(data), pages: [] };
  try {
    const parts = readZip(data, 4 * 1024 * 1024);
    const sheets = parts.filter(p => /^xl\/worksheets\/sheet\d+\.xml$/i.test(p.name));
    if (!sheets.length || !parts.some(p => p.name === "xl/workbook.xml")) throw Error();
    const worksheets = sheets.map(part => {
      const xml = part.data.toString("utf8");
      if (/<!DOCTYPE/i.test(xml)) throw Error();
      const dom = new JSDOM(xml, { contentType: "text/xml" });
      try {
        const root = dom.window.document.documentElement;
        const grid = root.getElementsByTagNameNS("*", "sheetData")[0];
        if (root.localName !== "worksheet" || !grid) throw Error();
        const columns = new Set<string>();
        for (const cell of grid.getElementsByTagNameNS("*", "c")) {
          const column = /^([A-Z]+)\d+$/.exec(cell.getAttribute("r") ?? "")?.[1];
          if (column) columns.add(column);
        }
        return { part: part.name, rows: grid.getElementsByTagNameNS("*", "row").length,
          referencedColumns: columns.size, formulas: grid.getElementsByTagNameNS("*", "f").length };
      } finally { dom.window.close(); }
    });
    return { ...base, state: "structure-only", worksheets };
  } catch {
    return { ...base, state: "unreadable" };
  }
}

async function supplementMode(pmid: string, pmcid: string | undefined, values: {
  inventory?: boolean; grep?: string; page?: string; check?: string[]; ocr?: string; wide?: boolean; max: number;
  "force-supplement"?: boolean;
}) {
  const id = pmcid ?? (await pmcids([pmid])).get(pmid);
  if (!id) throw new Error(`PMID ${pmid} has no PMC copy: no open-access supplement`);
  let supp;
  try {
    const { article, xml } = await xmlFor(pmid, id, true);
    // The verifier's manifest includes only links. A label-only listing still warrants a lookup.
    const listed = article.supplements.length ||
      (xml.includes("<supplementary-material") && digest(xml, article.tables).supplements.length);
    if (!values["force-supplement"] && !listed) {
      const message = "no supplements listed in JATS XML";
      if (values.inventory) {
        console.error(message);
        console.log("[]");
      } else console.log(message);
      return;
    }
    supp = await supplementFiles(id, { archive: article.archive, inventory: values.inventory });
  } catch (e) {
    if (e instanceof MissingToolError) throw e;
    throw new Error(`${pmid} ${id}: no supplement read. ${e instanceof Error ? e.message : e}`);
  }
  if (supp.files.some(f => f.type === "pdf")) requireTool("pdftotext", ["-v"], POPPLER);
  const find = (spec: string) => {
    const at = spec.lastIndexOf(":");
    const [name, page] = at > 0 ? [spec.slice(0, at), spec.slice(at + 1)] : [spec, ""];
    const hits = supp.files.filter(f => f.name === name || f.name.split("/").pop() === name);
    if (hits.length !== 1) throw new Error(`${hits.length ? "Ambiguous" : "No"} file "${name}"; files: ${supp.files.map(f => f.name).join(", ")}`);
    return { file: hits[0], page };
  };
  const pages = (f: SupplementFile) => pagesOf(f, "layout");

  if (values.inventory) {
    const files = supp.files.map(f => /\.xlsx$/i.test(f.name)
      ? { name: f.name, ...workbookInventory(readFileSync(f.path)) } : ({
      name: f.name, sha256: digestOf(readFileSync(f.path)), method: f.type, state: "pending",
      pages: pages(f).map((text, i) => ({ page: i + 1, chars: textChars(text), headings: headings(text) })),
    }));
    const missing = (supp.missingWorkbooks ?? []).map(name => ({ name, method: "xlsx", state: "unavailable", pages: [] }));
    console.log(JSON.stringify([...files, ...missing]));
    return;
  }
  if (values.ocr) {
    const { file, page } = find(values.ocr);
    if (!page) throw new Error("Expected --ocr <file>:<pages>, e.g. supplement.pdf:9 or supplement.pdf:9-11");
    const ocr = ocrPages(supp, file, page);
    console.log(OCR_HEADER(file.name, page));
    console.log(`(marker output: ${ocr.path}${ocr.seconds > 1 ? `, ${ocr.seconds.toFixed(1)} s` : ", cached"})\n`);
    // Marker pads tables with empty cells; a run of them becomes one, which roughly halves the tokens.
    console.log(squeeze(ocr.markdown.replace(/-{4,}/g, "---").replace(/\|(?:[ \t:-]*\|){2,}/g, "| |")));
    return;
  }
  if (values.check?.length) {
    for (const span of values.check) {
      const hit = findInSupplement(span, supp);
      console.log(hit ? `match\t${hit.file} p${hit.page} (${hit.mode})\t${clip(span, 100)}` : `NO MATCH\t${clip(span, 120)}`);
    }
    return;
  }
  if (values.page) {
    const { file, page } = find(values.page);
    const n = Number(page);
    const all = pages(file);
    if (!Number.isInteger(n) || n < 1 || n > all.length) throw new Error(`${file.name} has ${all.length} page(s); asked for "${page}"`);
    console.log(`${file.name} PDF page ${n} of ${all.length}${textChars(all[n - 1]) < IMAGE_ONLY_CHARS ? " (image-only: no text layer to quote; --ocr gives leads)" : ""}\n`);
    console.log(values.wide ? all[n - 1].replace(/[ \t]+$/gm, "") : squeeze(all[n - 1]));
    return;
  }
  if (values.grep) {
    const re = new RegExp(values.grep, "i");
    let n = 0;
    for (const file of supp.files) for (const [i, page] of pages(file).entries()) for (const line of page.split("\n")) {
      if (re.test(normalize(line)) && n++ < values.max) console.log(`[${file.name} p${i + 1}] ${clip(line.replace(/ {3,}/g, "  ").trim(), 300)}`);
    }
    if (n > values.max) console.log(`… ${n - values.max} more; narrow the pattern or raise --max`);
    if (!n) console.log("no match in any supplement text layer");
    return;
  }

  console.log(`${pmid} ${id} supplement${supp.cached ? " (cached)" : ""}: ${supp.files.length} file(s) in ${supp.dir}/files`);
  console.log("Pages are PDF page indexes. Only a text layer verifies a quote; image-only pages are leads (--ocr).");
  const other = supp.files.filter(f => f.type === "other");
  if (other.length) console.log(`\nnot read (no text layer here): ${other.map(f => f.name).join(", ")}`);
  for (const file of supp.files.filter(f => f.type !== "other")) {
    const all = pages(file);
    const blank = all.map((p, i) => (textChars(p) < IMAGE_ONLY_CHARS ? i + 1 : 0)).filter(Boolean);
    console.log(`\n${file.name}  ${file.type}, ${file.type === "pdf" ? `${all.length} page(s)` : "one text, no pages (use :1)"}${blank.length ? `; image-only pages: ${blank.join(", ")}` : ""}`);
    for (const [i, page] of all.entries()) {
      const caps = headings(page);
      if (caps.length) console.log(`  p${i + 1}: ${caps.slice(0, 6).join(" · ")}${caps.length > 6 ? ` · (+${caps.length - 6})` : ""}`);
    }
  }
}

function sentences(text: string) {
  // Split after a full stop and before a capital. Never split at a semicolon, which joins "HR, 0.71; 95% CI ...; P=0.01".
  return text.split(/(?<=\.)\s+(?=[A-Z(])/u);
}

/** Use the batch verifier's parsed cells and matching rules even before a location is assigned. */
export function checkSpan(text: string, article: ReturnType<typeof checkedArticle>["article"]) {
  return classify({ section: "full-text", text }, article).startsWith("matched-");
}

type SupportingQuote = { location?: string; text: string };
type BatchSpan = Span & { context?: SupportingQuote; sourceConflict?: SupportingQuote & { note?: string } };

const orderHint = "List locations separated by semicolons in fragment order. Keep prose in document order and table fragments last.";
const tableScope = /^(?:extended data )?table\s*\d/i;
const otherScope = /^(?:(?:extended data )?(?:fig(?:ure)?s?\b|table)|abstract\b|supplement|appendix)/i;

// Semicolons separate locators. Commas usually introduce a row or subsection,
// but a new table or prose heading can also follow a comma or conjunction.
function supportingLocations(location: string) {
  return location.split(/\s*;\s*/).flatMap(part => {
    if (!/\btable\s*\d/i.test(part)) return [part];
    return part.split(/(?:,\s*|\s+(?:and|\+|&)\s+)(?=(?:table\s*\d|methods\b|results\b|discussion\b))/i);
  }).map(s => s.trim()).filter(Boolean);
}

/** Check the final location and cell ordering before starting the independent remote audit. */
export function checkBatch(batch: Record<string, BatchSpan[]>, cache = CACHE) {
  const problems: string[] = [];
  let matched = 0, appendices = 0;
  const pmcOf = (source: Span["source"]) => /\bPMC\d+\b/i.exec(source.url ?? "")?.[0].toUpperCase();
  for (const [pmid, rows] of Object.entries(batch)) {
    const docs = new Map<string, ReturnType<typeof checkedArticle> & { outline?: ReturnType<typeof digest> }>();
    // Abstract rows may cite PubMed alone. Borrow only an unambiguous PMCID for this PMID.
    const ids = new Set(rows.map(r => pmcOf(r.source)).filter(Boolean));
    const soleId = ids.size === 1 ? [...ids][0] : undefined;
    for (const [index, row] of rows.entries()) {
      const { source } = row;
      const id = row.id ?? `${pmid}[${index}]`;
      const pmcid = pmcOf(source) ?? (source.section === "abstract" ? soleId : undefined);
      if (!pmcid) { problems.push(`${id}: missing PMCID`); continue; }
      let doc = docs.get(pmcid);
      if (!doc) {
        const path = join(cache, pmcid + ".xml");
        if (!existsSync(path)) throw new Error(`Read --pmid ${pmid} --pmcid ${pmcid} first to cache its XML`);
        doc = checkedArticle(readFileSync(path, "utf8"), { pmid, pmcid }, "cache");
        docs.set(pmcid, doc);
      }
      const outline = () => doc.outline ??= digest(doc.xml, doc.article.tables);
      const check = (text: string, location: string | undefined, header: boolean, abstract: boolean, mixed = false) => {
        if (abstract) {
          // Use the same main abstract as --abstract. A body or teaser match is insufficient.
          const body = normalize(outline().abstract ?? "");
          if (!body) return "missing JATS abstract";
          return matchesFullTextSpan(text, body) ? "matched-abstract" : "mismatch";
        }
        const status = classify({ ...source, text, location }, doc.article, header);
        // classify can match any table for a narrative locator. In a mixed quote
        // that would let a wrong table number pass via the prose alternative.
        if (mixed && location && !otherScope.test(location)) {
          if (status !== "matched-body") return "mismatch";
          // Prefer a real section title. Narrative locators need not use the publisher's headings.
          const heading = normalize(location.split(",")[0]);
          const sections = outline().sections.filter(s => s.path.split(" › ").some(h => normalize(h) === heading));
          if (sections.length && !sections.some(s => matchesFullTextSpan(text, normalize(s.text)))) return "mismatch";
        }
        return status;
      };
      const record = (key: string, status: string, location?: string) => {
        if (status === "in-supplementary-appendix") appendices++;
        else if (status.startsWith("matched-")) matched++;
        else problems.push(`${key}: ${status} at ${location || "unspecified location"}. ${orderHint}`);
      };
      for (const quote of resultQuotes(id, source, row.contextHeader)) {
        const abstract = quote.header ? /^\s*abstract\b/i.test(quote.location ?? "") : source.section === "abstract";
        record(quote.id, check(quote.text, quote.location, quote.header, abstract), abstract ? "abstract" : quote.location);
      }
      // Only supporting quotes may mark omissions. Keep the source and header contiguous.
      for (const field of ["context", "sourceConflict"] as const) {
        const quote = row[field];
        if (!quote) continue;
        const fragments = quote.text.split(/…|\.{3}/u).map(s => s.trim()).filter(Boolean);
        if (!fragments.length) problems.push(`${id}#${field}: empty quote`);
        const locations = supportingLocations(quote.location ?? "");
        const tables = locations.filter(l => tableScope.test(l));
        const mixed = tables.length > 0 && locations.some(l => !otherScope.test(l));
        // A single named table can supply several fragments even when the counts
        // happen to agree. Keep explicit pairs positional across distinct tables.
        const paired = locations.length === fragments.length && (!mixed || tables.length > 1);
        let first = 0;
        for (const [i, text] of fragments.entries()) {
          const scopes = paired ? [locations[i]] : mixed ? locations.slice(first) : [quote.location];
          const statuses = scopes.map(location => check(text, location, false, /^\s*abstract\b/i.test(location ?? ""), mixed));
          const hit = statuses.findIndex(status => status.startsWith("matched-"));
          if (hit >= 0 && !paired) first += hit;
          const suffix = fragments.length > 1 ? `[${i}]` : "";
          const status = hit >= 0 ? statuses[hit] : scopes.length > 1 ? "mismatch" : statuses[0];
          record(`${id}#${field}${suffix}`, status, scopes.join(" or "));
        }
      }
    }
  }
  return { matched, appendices, problems };
}

// Some JATS labels include a separator before the caption, e.g. "Table 1 |".
// Match on a clean label while keeping the original table and its source text.
function digestTable<T extends { label: string }>(tables: T[], selector: string): T {
  const clean = (label: string) => label.replace(/[\s|:.]+$/, "");
  const choices = tables.map(table => ({ label: clean(table.label), table }));
  return selectTable(choices, clean(selector)).table;
}

const help = `Usage: npx tsx scripts/reasoning/fulltext-digest.ts --pmid ID [--pmcid PMC…] [selection]
  --available ID,ID     PMCID and corpus files for each PMID
  --sources ID,ID       Public copies and PDF leads
  --check-batch FILE    Check sources, headers, context and conflict quotes against cached XML

With --pmid (default: outline)
  --abstract                 Print the main JATS abstract, including section headings
  --figures                  Print all figure labels and full captions. Cached XML can use --pmcid alone.
  --grep REGEX [--max N]     Search sentences and rows (default limit 40)
  --section REGEX | --table LABEL    Repeat in order. Use "Table 2" for a label or 2 for document order.
  --inventory | --region ID  Source inventory or one region (e.g. t1.r3), with JATS breaks spaced as in --grid
  --check TEXT               Test a span without its location (repeatable)
  --pmcid PMC… --grid [--table LABEL] [--json]    Cached headers, rows, footnotes and review flags
  --max-rows N               Limit each --table or --grid to N rows. Cached tables can use --pmcid alone.
  --pdf FILE --grep REGEX    Screen a public PDF (leads only)

With --pmid and --supplement (default: list files and pages)
  --force-supplement         Try the download even if JATS lists no supplements
  --inventory | --grep REGEX [--max N] | --check TEXT
  --page FILE:N [--wide]     Text layer, one-based PDF page index
  --ocr FILE:N[-M]           Image leads only, never verified quotes
  -h, --help                 Show this help`;

async function main() {
  const { values, tokens } = parseArgs({ tokens: true, options: {
    help: { type: "boolean", short: "h" },
    grid: { type: "boolean" }, "max-rows": { type: "string" }, json: { type: "boolean" },
    abstract: { type: "boolean" }, figures: { type: "boolean" }, inventory: { type: "boolean" }, region: { type: "string" },
    "check-batch": { type: "string" }, sources: { type: "string" }, pdf: { type: "string" },
    pmid: { type: "string" }, pmcid: { type: "string" }, available: { type: "string" },
    grep: { type: "string" }, section: { type: "string", multiple: true }, table: { type: "string", multiple: true },
    check: { type: "string", multiple: true }, max: { type: "string" },
    supplement: { type: "boolean" }, "force-supplement": { type: "boolean" },
    page: { type: "string" }, ocr: { type: "string" }, wide: { type: "boolean" },
  } });
  if (values.help) return console.log(help);
  const max = Number(values.max ?? 40);
  const maxRows = values["max-rows"] === undefined ? undefined : Number(values["max-rows"]);
  if (maxRows !== undefined && (!Number.isSafeInteger(maxRows) || maxRows < 1 || !(values.table || values.grid)))
    throw Error("Expected a positive --max-rows with --table or --grid");

  if (!Number.isSafeInteger(max) || max < 1) throw new Error("Expected a positive --max");
  if (values["check-batch"]) {
    const { matched, appendices, problems } = checkBatch(JSON.parse(readFileSync(values["check-batch"], "utf8")));
    console.log(`Local XML: ${matched} matched, ${appendices} need separate supplement verification, ${problems.length} problems`);
    for (const problem of problems.slice(0, 10)) console.error(problem);
    if (problems.length) process.exitCode = 1;
    return;
  }
  if (values.sources) {
    const ids = [...new Set(values.sources.split(/[,\s]+/).filter(Boolean))];
    console.log(JSON.stringify(await discover(ids), null, 2));
    return;
  }
  if (values.available) {
    const ids = values.available.split(/[,\s]+/).filter(Boolean);
    if (ids.some(id => !/^[1-9]\d*$/.test(id))) throw new Error("Expected --available <pmid,pmid,...>");
    const [pmc, inCorpus] = [await pmcids(ids), corpusFiles(ids)];
    for (const id of ids) console.log([id, pmc.get(id) ?? "no-pmc", inCorpus.get(id)!.join(",") || "new"].join("\t"));
    return;
  }
  // Cached tables and figures can be selected by PMCID alone. Require both identifiers in that XML
  // before letting the usual checkedArticle path validate the document.
  if (!values.pmid && values.pmcid && /^PMC[1-9]\d*$/.test(values.pmcid) && (values.grid || values.table || values.figures)) {
    const dom = new JSDOM(readFileSync(join(CACHE, values.pmcid + ".xml"), "utf8"), { contentType: "text/xml" });
    const meta = dom.window.document.querySelector("article > front > article-meta");
    const id = (type: string) => meta?.querySelector(`:scope > article-id[pub-id-type="${type}"]`)?.textContent?.trim();
    const pmc = id("pmcid") ?? id("pmc");
    values.pmid = id("pmid");
    dom.window.close();
    if (pmc?.replace(/^PMC/i, "") !== values.pmcid.slice(3)) throw Error("unconfirmed article identity");
  }
  if (!values.pmid || !/^[1-9]\d*$/.test(values.pmid)) throw new Error("Expected --pmid <id> or --available <ids>");
  if (values["force-supplement"] && !values.supplement) throw Error("--force-supplement requires --supplement");
  if ((values.abstract || values.figures) && (values.grid || values.inventory || values.region || values.grep || values.check || values.pdf || values.supplement))
    throw Error("--abstract and --figures can be combined with each other, --section and --table only");
  if (values.grid) {
    if (values.section || values.inventory || values.region || values.grep || values.check || values.pdf || values.supplement)
      throw Error("--grid accepts table selections only");
    const { tableGrid, formatGrid } = await import("./table-grid");
    const selectors = values.table;
    const byLabel = selectors?.some(s => !/^[1-9]\d*$/.test(s.trim()));
    if (!values.pmcid || !/^PMC[1-9]\d*$/.test(values.pmcid)) throw Error("Expected --pmid <id> --pmcid PMC<id>");
    const xml = readFileSync(join(CACHE, values.pmcid + ".xml"), "utf8");
    const grid = tableGrid(xml, values.pmid, values.pmcid, byLabel ? undefined : selectors, maxRows);
    if (byLabel && selectors) grid.tables = selectors.map(selector => digestTable(grid.tables, selector));
    return console.log(values.json ? JSON.stringify(grid) : formatGrid(grid));
  }
  if (values.json) throw Error("Use --json with --grid");
  if (values.pdf) {
    if (!values.grep || values.check || values.supplement || values.ocr) throw new Error("--pdf requires --grep and produces only leads");
    return screenPdf(values.pmid, values.pdf, values.grep, max);
  }
  if (values.supplement) return supplementMode(values.pmid, values.pmcid, { ...values, max });
  if (values.page || values.ocr) throw new Error("--page and --ocr read a supplement: add --supplement");
  const { pmcid, xml, cached, article } = await xmlFor(values.pmid, values.pmcid);
  if (values.inventory || values.region) {
    const source = inventory(xml, join(CACHE, "inventory"), values.region);
    // Keep verification guidance out of cached regions and their verbatim text.
    const regions = source.regions.map(region => {
      if (region.kind === "figure")
        return { ...region, warning: "Verbatim <fig><caption> text can be matched-figure-caption. Plot-only values remain in-figure." };
      if (region.kind === "supplement")
        return { ...region, warning: "Strict verification with --no-supplement excludes supplementary-material captions. Verify the appendix separately." };
      return region;
    });
    const citationsWithoutResults = values.region ? undefined :
      [...corpusFiles(source.citations)].filter(([, files]) => !files.length).map(([id]) => id);
    console.log(JSON.stringify({ pmid: values.pmid, pmcid, ...source, regions, citationsWithoutResults }));
    return;
  }
  const d = digest(xml, article.tables);
  if (d.ids.pmid && d.ids.pmid !== values.pmid) throw new Error(`${pmcid} is PMID ${d.ids.pmid}, not ${values.pmid}`);

  if (values.check?.length) {
    for (const span of values.check) {
      const ok = checkSpan(span, article);
      console.log(`${ok ? "match" : "NO MATCH"}\t${clip(span, 120)}`);
    }
    return;
  }
  if (values.abstract || values.figures || values.table || values.section) {
    // The two value arrays lose the order of interleaved selections.
    let first = true;
    for (const token of tokens) {
      if (token.kind !== "option" || (token.name !== "abstract" && token.name !== "figures" && token.name !== "table" && token.name !== "section")) continue;
      if (!first) console.log("\n---\n");
      first = false;
      if (token.name === "abstract") {
        if (!d.abstract) throw Error(`${pmcid}: no abstract in JATS XML`);
        console.log(d.abstract);
      } else if (token.name === "figures") {
        if (!d.figures.length) console.log(`${pmcid}: no figures in JATS XML`);
        for (const [i, figure] of d.figures.entries()) console.log(`[f${i + 1}] ${figure}`);
      } else if (token.name === "section") {
        const re = new RegExp(token.value, "i");
        for (const s of d.sections.filter(s => re.test(s.path))) console.log(`## ${s.path}\n${s.text}\n`);
      } else {
        const t = digestTable(d.tables, token.value);
        console.log(`${t.label} ${t.caption}`);
        for (const row of t.rows.slice(0, maxRows)) console.log(row.join(" | "));
        for (const note of t.notes) console.log(`note: ${note}`);
        if (maxRows !== undefined && t.rows.length > maxRows) console.log(`(showing ${maxRows} of ${t.rows.length} rows)`);
      }
    }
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
      if ((re.test(line) || re.test(normalize(line))) && n++ < max) console.log(`[${t.label || "table"}] ${clip(line, 400)}`);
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
  for (const f of d.figures) console.log(`  ${clip(f, 140)}`);
  if (d.supplements.length) {
    console.log(`\nsupplements (${d.supplements.length}): verify appendix text separately`);
    for (const s of d.supplements) console.log(`  ${s}`);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
}
