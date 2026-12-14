/**
 * Open-access supplements from Europe PMC, cached and read as text without OCR.
 *
 * One request per PMCID fetches `rest/<PMCID>/supplementaryFiles`, a ZIP of every supplementary file. It is cached
 * under ~/.cache/onco-jats/supp/<PMCID>/ and unpacked into its own `files/` directory. The contents are untrusted:
 * this module never executes them, rejects any entry path that would leave that directory, and only ever hands a
 * file to `pdftotext` (as an argument, no shell) or reads a DOCX's own XML.
 *
 * Text comes from the file's own text layer: poppler's `pdftotext` for PDFs, in `-layout` and default mode, and the
 * document XML for DOCX. That is what may verify a quote. `ocrPages` runs marker for image-only pages, and its output
 * is a lead for a person to compare with the image, never input to a check.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { crc32, inflateRawSync } from "node:zlib";

export const SUPPLEMENT_CACHE = join(homedir(), ".cache", "onco-jats", "supp");
const UA = { "User-Agent": "OnCo-supplements/1.0" };

export type Request = (url: string, init: RequestInit) => Promise<Response>;
export type TextMode = "layout" | "default";
/** Pages of a PDF as `pdftotext` prints them; injectable so tests need neither poppler nor a real PDF. */
export type PdfText = (path: string, mode: TextMode) => string[];
export type SupplementOptions = { cacheDir?: string; request?: Request; pdfText?: PdfText; inventory?: boolean;
  archive?: { version: string; hrefs: string[] } };
export type SupplementFile = { name: string; path: string; type: "pdf" | "docx" | "other" };
export type Supplements = { pmcid: string; dir: string; files: SupplementFile[]; cached: boolean; missingWorkbooks?: string[] };

/** A tool the supplement reader needs is not installed. Callers must not swallow this as "no supplement". */
export class MissingToolError extends Error {}

const installed = new Map<string, boolean>();
export function requireTool(tool: string, args: string[], hint: string) {
  if (!installed.has(tool)) {
    const run = spawnSync(tool, args, { stdio: "ignore" });
    installed.set(tool, !(run.error && (run.error as NodeJS.ErrnoException).code === "ENOENT"));
  }
  if (!installed.get(tool)) throw new MissingToolError(`${tool} is not installed (${hint})`);
}

export const POPPLER = "poppler: brew install poppler, or apt-get install poppler-utils; supplement text needs it";

export const pdftotext: PdfText = (path, mode) => {
  requireTool("pdftotext", ["-v"], POPPLER);
  const out = execFileSync("pdftotext", [...(mode === "layout" ? ["-layout"] : []), "-enc", "UTF-8", path, "-"],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  // pdftotext ends every page with a form feed, so the last piece is empty.
  const pages = out.split("\f");
  if (pages.length > 1 && !pages.at(-1)!.trim()) pages.pop();
  return pages;
};

// ---------------------------------------------------------------------------------------------------------------
// ZIP
// ---------------------------------------------------------------------------------------------------------------

export type ZipEntry = { name: string; data: Buffer };

/** A small ZIP reader (stored and deflated entries) so no unzip tool or dependency is needed. It reads the
 * central directory, checks each entry's CRC and refuses encryption, ZIP64 and paths that leave the archive. */
export function readZip(buf: Buffer, remaining = Infinity): ZipEntry[] {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("not a ZIP archive");
  const count = buf.readUInt16LE(eocd + 10);
  let at = buf.readUInt32LE(eocd + 16);
  if (count === 0xffff || at === 0xffffffff) throw new Error("ZIP64 archives are not supported");
  const entries: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error("corrupt ZIP central directory");
    const flags = buf.readUInt16LE(at + 8), method = buf.readUInt16LE(at + 10), crc = buf.readUInt32LE(at + 16);
    const size = buf.readUInt32LE(at + 20), length = buf.readUInt32LE(at + 24);
    const nameLength = buf.readUInt16LE(at + 28), extra = buf.readUInt16LE(at + 30), comment = buf.readUInt16LE(at + 32);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.toString(flags & 0x800 ? "utf8" : "latin1", at + 46, at + 46 + nameLength);
    at += 46 + nameLength + extra + comment;
    if (name.endsWith("/")) continue;
    if (flags & 1) throw new Error(`encrypted ZIP entry ${name}`);
    if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error(`corrupt ZIP entry ${name}`);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    if (length > remaining || (method === 0 && size > remaining)) throw new Error("ZIP exceeds inventory budget");
    const data = method === 0 ? Buffer.from(raw) : method === 8 ? inflateRawSync(raw,
      Number.isFinite(remaining) ? { maxOutputLength: Math.max(1, length) } : {}) : null;
    if (!data) throw new Error(`ZIP entry ${name} uses unsupported compression ${method}`);
    if (data.length !== length || crc32(data) !== crc) throw new Error(`ZIP entry ${name} failed its CRC check`);
    remaining -= length;
    entries.push({ name, data });
  }
  return entries;
}

/** The entry's path inside `root`, or undefined if it is absolute, climbs out, or is macOS resource-fork noise. */
export function safeEntryPath(root: string, name: string) {
  const clean = name.replaceAll("\\", "/");
  if (!clean || clean.startsWith("/") || /^[a-z]:/i.test(clean) || clean.includes("\0")) return undefined;
  if (clean.split("/").some(part => part === "..") || /(^|\/)__MACOSX\//.test(clean)) return undefined;
  const target = resolve(root, clean);
  return target.startsWith(resolve(root) + sep) ? target : undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Fetch and cache
// ---------------------------------------------------------------------------------------------------------------

/** Europe PMC answers a paper without open-access supplements with an error bean, not a ZIP. Say what it said. */
export function describeNonZip(body: Buffer, status: number) {
  const text = body.subarray(0, 4000).toString("utf8");
  const message = /<errMsg>([^<]*)<\/errMsg>/i.exec(text)?.[1] ?? /"errMsg"\s*:\s*"([^"]*)"/i.exec(text)?.[1];
  if (message && /not\s+open\s+access/i.test(message)) {
    return `not open access: Europe PMC sent its error bean ("${message.trim()}"), not a ZIP, so there is no supplement to read`;
  }
  if (message) return `Europe PMC sent an error bean ("${message.trim()}"), not a ZIP`;
  if (/errorBean/.test(text)) return "Europe PMC sent an error bean with no message, not a ZIP (no such article, or no files)";
  return `Europe PMC returned HTTP ${status} with ${body.length} bytes that are not a ZIP`;
}

function typeOf(name: string): SupplementFile["type"] {
  const ext = extname(name).toLowerCase();
  return ext === ".pdf" ? "pdf" : ext === ".docx" ? "docx" : "other";
}

function listFiles(dir: string, root = dir): SupplementFile[] {
  return readdirSync(dir).sort().flatMap(entry => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return listFiles(path, root);
    const name = relative(root, path).split(sep).join("/");
    return [{ name, path, type: typeOf(name) }];
  });
}

/** Only accept simple file names listed in the identified JATS. Never follow an article-supplied URL. */
async function archiveFiles(pmcid: string, options: SupplementOptions): Promise<Supplements | undefined> {
  const archive = options.archive;
  if (!archive || !/^PMC[1-9]\d*\.[1-9]\d*$/.test(archive.version) || archive.version.split(".")[0] !== pmcid) return;
  const names = [...new Set(archive.hrefs.filter(href => /^[a-z0-9][a-z0-9._-]*\.(pdf|docx|xlsx|zip)$/i.test(href)
    && (options.inventory || !/\.xlsx$/i.test(href))))];
  if (!names.length) return;
  const dir = join(options.cacheDir ?? SUPPLEMENT_CACHE, archive.version);
  const files: SupplementFile[] = [];
  let cached = true;
  const getFile = async (name: string) => {
    const path = join(dir, "files", name);
    if (!existsSync(path)) {
      const url = "https://pmc-oa-opendata.s3.amazonaws.com/" + archive.version + "/" + name;
      const res = await (options.request ?? fetch)(url, { redirect: "error", headers: UA, signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error(`PMC archive returned HTTP ${res.status} for ${name}`);
      const body = Buffer.from(await res.arrayBuffer());
      const magic = typeOf(name) === "pdf" ? "%PDF-" : "PK\u0003\u0004";
      if (body.subarray(0, magic.length).toString("latin1") !== magic) throw new Error("Invalid document " + name);
      mkdirSync(dirname(path), { recursive: true });
      const tmp = path + "." + process.pid + ".partial";
      writeFileSync(tmp, body);
      renameSync(tmp, path);
      cached = false;
    }
    files.push({ name, path, type: typeOf(name) });
  };
  const missingWorkbooks: string[] = [];
  for (const name of names) {
    // An unavailable workbook must not suppress a readable appendix.
    try { await getFile(name); }
    catch (error) {
      if (!/\.xlsx$/i.test(name)) throw error;
      missingWorkbooks.push(name);
    }
  }
  return { pmcid, dir, files, cached, missingWorkbooks };
}

async function fetchSupplements(pmcid: string, options: SupplementOptions): Promise<Supplements> {
  if (!/^PMC\d+$/.test(pmcid)) throw new Error(`Expected a PMCID, got ${pmcid}`);
  if (!options.archive) return zipFiles(pmcid, options);
  try {
    const files = await archiveFiles(pmcid, options);
    if (files) return files;
  } catch (error) {
    try { return await zipFiles(pmcid, options); }
    catch (zipError) { throw new Error(`${error}. ZIP fallback: ${zipError}`); }
  }
  return zipFiles(pmcid, options);
}

/** A publisher may package appendices inside a ZIP, itself sometimes inside the Europe PMC bundle.
 * Inspect one publisher layer only. Use content-addressed cache paths outside files/ so a later
 * directory scan never mistakes extracted copies for additional independent source documents. */
export async function supplementFiles(pmcid: string, options: SupplementOptions = {}): Promise<Supplements> {
  const supp = await fetchSupplements(pmcid, options);
  const root = join(supp.dir, "documents");
  const files = supp.files.flatMap(file => {
    if (!/\.zip$/i.test(file.name)) return [file];
    const limit = 32 * 1024 * 1024;
    if (statSync(file.path).size > limit) return [file];
    let entries: ZipEntry[];
    try { entries = readZip(readFileSync(file.path), limit); }
    catch { return [file]; } // Keep unreadable archives visible alongside readable siblings.
    const documents: SupplementFile[] = [];
    const seen = new Set<string>();
    for (const { name, data } of entries) {
      const target = safeEntryPath(root, name);
      if (!target) continue;
      const type = typeOf(name);
      if (type === "other" && !(options.inventory && /\.xlsx$/i.test(name))) continue;
      if (seen.has(target)) return [file]; // Ambiguous member identity.
      seen.add(target);
      const magic = type === "pdf" ? "%PDF-" : "PK\u0003\u0004";
      if (data.subarray(0, magic.length).toString("latin1") !== magic) continue;
      const path = join(root, createHash("sha256").update(data).digest("hex") + extname(name).toLowerCase());
      if (!existsSync(path)) {
        mkdirSync(root, { recursive: true });
        const tmp = path + "." + process.pid + ".partial";
        writeFileSync(tmp, data, { mode: 0o600 });
        renameSync(tmp, path);
      }
      documents.push({ name: file.name + "/" + relative(root, target).split(sep).join("/"), path, type });
    }
    return documents.length ? documents : [file];
  });
  return { ...supp, files };
}

async function zipFiles(pmcid: string, options: SupplementOptions): Promise<Supplements> {
  const dir = join(options.cacheDir ?? SUPPLEMENT_CACHE, pmcid);
  const filesDir = join(dir, "files");
  const done = join(dir, "files.complete");
  if (existsSync(done)) return { pmcid, dir, files: listFiles(filesDir), cached: true };

  const zipPath = join(dir, "supplementaryFiles.zip");
  let zip: Buffer;
  let cached = true;
  if (existsSync(zipPath)) zip = readFileSync(zipPath);
  else {
    cached = false;
    const url = `https://www.ebi.ac.uk/europepmc/webservices/rest/${pmcid}/supplementaryFiles`;
    // The endpoint builds the ZIP on request; it took 51 to 64 s for the benchmark papers.
    const res = await (options.request ?? fetch)(url, { headers: UA, signal: AbortSignal.timeout(240_000) });
    const body = Buffer.from(await res.arrayBuffer());
    if (!res.ok || body.subarray(0, 4).toString("latin1") !== "PK\u0003\u0004") throw new Error(describeNonZip(body, res.status));
    zip = body;
  }
  const entries = readZip(zip);
  const tmp = `${filesDir}.partial`;
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  let refused = 0;
  for (const entry of entries) {
    const target = safeEntryPath(tmp, entry.name);
    if (!target) { refused++; continue; }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, entry.data, { mode: 0o644 });
  }
  if (!cached) writeFileSync(zipPath, zip);
  rmSync(filesDir, { recursive: true, force: true });
  renameSync(tmp, filesDir);
  writeFileSync(done, `${entries.length - refused} files${refused ? `, ${refused} unsafe paths refused` : ""}\n`);
  return { pmcid, dir, files: listFiles(filesDir), cached };
}

// ---------------------------------------------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------------------------------------------

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'" };
const decode = (s: string) => s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
  e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITIES[e.toLowerCase()]);

/** A DOCX's text from its own document XML: runs in order, a tab between table cells, a line per paragraph and row.
 * A merged cell is written once, as the XML holds it, unlike python-docx, which repeats it under every column. */
export function docxText(docx: Buffer) {
  const doc = readZip(docx).find(e => e.name === "word/document.xml");
  if (!doc) throw new Error("DOCX has no word/document.xml");
  const xml = doc.data.toString("utf8");
  let out = "", cells = 0;
  // Inside a table cell a paragraph or line break is a space, so each row stays on one line.
  for (const m of xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:(tab|br|cr)\b[^>]*\/>|<(\/?)w:(p|tc|tr)(?=[\s>])[^>]*>/g)) {
    if (m[1] !== undefined) out += decode(m[1]);
    else if (m[2] === "tab") out += "\t";
    else if (m[2]) out += cells ? " " : "\n";
    else if (m[4] === "tc") { cells += m[3] ? -1 : 1; if (m[3]) out = out.replace(/ +$/, "") + "\t"; }
    else if (m[3]) out += m[4] === "p" && cells ? " " : "\n";
  }
  return out.replace(/[ \t]+\n/g, "\n");
}

const memo = new Map<string, string[]>();
/** The file's pages in one text mode. DOCX has no pages: it is one page, the same in both modes. */
export function pagesOf(file: SupplementFile, mode: TextMode, pdfText: PdfText = pdftotext): string[] {
  const key = `${file.path}\0${mode}\0${pdfText === pdftotext ? "" : "injected"}`;
  if (!memo.has(key)) {
    memo.set(key, file.type === "pdf" ? pdfText(file.path, mode)
      : file.type === "docx" ? [docxText(readFileSync(file.path))] : []);
  }
  return memo.get(key)!;
}

/** Fewer non-space characters than this and a page is treated as image-only: its text layer verifies nothing. */
export const IMAGE_ONLY_CHARS = 100;
export const textChars = (page: string) => page.replace(/\s/g, "").length;

/** Caption lines at the start of a line: eTable 3, eFigure 2, Table S4, Figure S2, Supplementary Table 1. */
export function headings(page: string) {
  const re = /^\s*((?:supplementa(?:ry|l)\s+|online\s+)?(?:e(?:table|figure|fig\.?)|table|figure|fig\.?)\s*[SE]?\d+[a-z]?\b.*)$/i;
  return page.split("\n").map(line => re.exec(line)?.[1]).filter((l): l is string => !!l)
    .map(l => l.replace(/\s{2,}/g, " ").trim()).map(l => (l.length > 100 ? l.slice(0, 99) + "…" : l));
}

/** Layout text with padding squeezed to two spaces (cell boundaries kept) and trailing space trimmed. */
export const squeeze = (page: string) => page.split("\n").map(l => l.replace(/ {3,}/g, "  ").trimEnd()).join("\n")
  .replace(/\n{3,}/g, "\n\n").trim();

// ---------------------------------------------------------------------------------------------------------------
// OCR: leads only
// ---------------------------------------------------------------------------------------------------------------

export const MARKER = "marker-pdf==2.2.1";
export const OCR_HEADER = (file: string, pages: string) =>
  `LEADS FROM OCR (${MARKER}, ${file}, PDF pages ${pages}). These values were read from pixels and cannot be ` +
  "verified against a text layer. A person must compare each one with the page image before it is used. Never pass " +
  "them to --check or to verify-fulltext-spans.ts.";

/** "9", "9-11" or "3,5,9-10" (PDF pages from 1) as marker's 0-based page range. */
export function markerRange(pages: string) {
  const parts = pages.split(",").map(p => p.trim());
  const out = parts.map(part => {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m || Number(m[1]) < 1 || (m[2] && Number(m[2]) < Number(m[1]))) throw new Error(`Bad page range "${pages}"`);
    return m[2] ? `${Number(m[1]) - 1}-${Number(m[2]) - 1}` : String(Number(m[1]) - 1);
  });
  return out.join(",");
}

/** Run marker on some pages of a supplement PDF and return its markdown. Output is cached beside the files. */
export function ocrPages(supp: Supplements, file: SupplementFile, pages: string) {
  if (file.type !== "pdf") throw new Error(`--ocr reads PDFs; ${file.name} is ${file.type}`);
  requireTool("uv", ["--version"], "uv runs marker in a throwaway environment: https://docs.astral.sh/uv/");
  const range = markerRange(pages);
  const out = join(supp.dir, "ocr", `${file.name.replace(/[^\w.-]+/g, "_")}-p${pages.replace(/[^\d-]+/g, "_")}`);
  const stem = file.name.split("/").pop()!.replace(/\.pdf$/i, "");
  const md = join(out, stem, `${stem}.md`);
  const started = Date.now();
  if (!existsSync(md)) {
    mkdirSync(out, { recursive: true });
    // Run from the output directory, never from the supplement files, and pass the PDF as an argument.
    const run = spawnSync("uv", ["run", "--no-project", "--python", "3.12", "--with", MARKER, "marker_single", file.path,
      "--page_range", range, "--output_format", "markdown", "--output_dir", out],
      { cwd: out, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
    if (run.status !== 0 || !existsSync(md)) throw new Error(`marker failed (${run.status}): ${(run.stderr || "").trim().split("\n").slice(-5).join(" / ")}`);
  }
  return { markdown: readFileSync(md, "utf8"), path: md, seconds: (Date.now() - started) / 1000 };
}
