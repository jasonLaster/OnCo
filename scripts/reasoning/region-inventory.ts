import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { z } from "zod";
import { detachTableNote, prepareTableCells, squash } from "./jats-text";

const parser = "jats-1";
export const digestOf = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const clean = (e: Element | null) => squash(e?.textContent ?? "");
const href = (e: Element) => e.getAttribute("xlink:href") ?? e.getAttribute("href");

// JATS may have no whitespace between caption blocks. Keep inline markup intact.
export function spaceFigureCaptions(article: Element) {
  for (const block of article.querySelectorAll("fig > caption > p + p, fig > caption > title + p")) block.before(" ");
}

type Region = {
  id: string; kind: "section" | "row" | "figure" | "supplement"; path: string[]; text: string;
  assets?: string[]; table?: string; row?: number; header?: boolean; notes?: string[];
  cells?: { column: number; text: string; headers: string[]; colspan: number; rowspan: number }[];
};

function extract(xml: string) {
  const dom = new JSDOM(xml, { contentType: "text/xml" });
  const article = dom.window.document.querySelector("article");
  if (!article) throw Error("Missing JATS article");
  // Match the grid and span verifier before reading cell, row or header text.
  for (const br of article.querySelectorAll("break")) br.replaceWith(" ");
  spaceFigureCaptions(article);
  prepareTableCells(article);
  const regions: Region[] = [];
  const pathOf = (element: Element) => {
    const path: string[] = [];
    for (let e = element.parentElement; e; e = e.parentElement)
      if (e.matches("sec,abstract")) path.unshift(clean(e.querySelector(":scope > title")) || e.tagName);
    return path;
  };
  let table = 0, paragraph = 0, figure = 0, supplement = 0;
  for (const e of article.querySelectorAll("abstract p, body p, table-wrap, fig, supplementary-material")) {
    const path = pathOf(e);
    if (e.matches("p")) {
      if (e.closest("fig,table-wrap,supplementary-material")) continue;
      regions.push({ id: "p" + ++paragraph, kind: "section", path, text: clean(e) });
    } else if (e.matches("table-wrap")) {
      const id = "t" + ++table;
      path.push(clean(e.querySelector("label")), clean(e.querySelector("caption")));
      const notes = Array.from(e.querySelectorAll("table-wrap-foot"), clean);
      for (const fn of e.querySelectorAll("td fn, th fn")) {
        notes.push(clean(fn));
        detachTableNote(fn);
      }
      const occupied: number[] = [], headers: string[][] = [];
      const rows = e.querySelectorAll("tr");
      if (!rows.length) regions.push({ id, kind: "figure", path, text: path.join(" "), assets: Array.from(e.querySelectorAll("graphic"), href).filter(Boolean) as string[] });
      rows.forEach((tr, index) => {
        const row = index + 1;
        const header = !!tr.closest("thead") || [...tr.children].every(c => c.matches("th"));
        let col = 0;
        const cells = [...tr.children].map(c => {
          while (occupied[col] >= row) col++;
          const column = col + 1, text = clean(c);
          const colspan = Math.min(1000, Math.max(1, Number(c.getAttribute("colspan")) || 1));
          const rowspan = Math.max(1, Number(c.getAttribute("rowspan")) || 1);
          const context = new Set<string>();
          for (let i = 0; i < colspan; i++, col++) {
            occupied[col] = row + rowspan - 1;
            (headers[col] ??= []).forEach(h => context.add(h));
            if (header && text) headers[col].push(text);
          }
          return { column, text, headers: [...context], colspan, rowspan };
        });
        regions.push({ id: id + ".r" + row, kind: "row", table: id, row, header, cells, notes, path, text: cells.map(c => c.text).join(" | ") });
      });
    } else {
      const fig = e.matches("fig");
      const assets = [...e.querySelectorAll("graphic,media,inline-graphic"), e].map(href).filter(Boolean) as string[];
      regions.push({ id: fig ? "f" + ++figure : "s" + ++supplement, kind: fig ? "figure" : "supplement",
        path, text: clean(e), assets: [...new Set(assets)] });
    }
  }
  const citations = [...new Set(Array.from(article.querySelectorAll('ref pub-id[pub-id-type="pmid"]'), clean).filter(s => /^\d+$/.test(s)))];
  dom.window.close();
  return { parser, sha256: digestOf(xml), method: "jats", state: "pending", regions, citations };
}

// Only cache parsed candidates. No review status or new evidence crosses document versions.
export function inventory(xml: string, cache?: string, region?: string) {
  // Invalidate flattened quotes without changing the pinned region coordinates.
  const file = cache && join(cache, parser + "-spacing5-" + digestOf(xml) + ".json");
  let out: ReturnType<typeof extract>;
  if (file && existsSync(file)) out = JSON.parse(readFileSync(file, "utf8"));
  else {
    out = extract(xml);
    if (file && cache) {
      mkdirSync(cache, { recursive: true });
      const tmp = file + "." + process.pid + ".tmp";
      writeFileSync(tmp, JSON.stringify(out));
      renameSync(tmp, file);
    }
  }
  if (!region) return out;
  const regions = out.regions.filter(r => r.id === region || r.table === region);
  if (!regions.length) throw Error("No such region " + region);
  return { ...out, regions };
}

const transcript = z.strictObject({
  reader: z.string().trim().min(1), sha256: z.string().regex(/^[a-f0-9]{64}$/),
  page: z.number().int().positive(), panel: z.string().min(1),
  crop: z.tuple([z.number().nonnegative(), z.number().nonnegative(), z.number().positive(), z.number().positive()]),
  rows: z.array(z.array(z.string().trim().min(1)).min(2)).min(1),
});

// Independent transcription can resolve discrepancies, but cannot substitute for the strict text verifier.
export function compareFigure(a: unknown, b: unknown) {
  const { reader, rows, ...source } = transcript.parse(a);
  const other = transcript.parse(b);
  const { reader: second, rows: secondRows, ...secondSource } = other;
  if (reader === second || JSON.stringify(source) !== JSON.stringify(secondSource)) throw Error("Need distinct readers of the same crop");
  const agree = JSON.stringify(rows) === JSON.stringify(secondRows);
  return { ...source, readers: [reader, second], state: agree ? "lead" : "conflicting", rows: agree ? rows : [], verified: false };
}
