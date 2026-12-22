/** node_modules/.bin/tsx scripts/v3-backfill/render.ts --work DIR
 * A smaller reading of each DIR/xml paper: paragraphs [p1] and table rows [T1.r1], cells in printed order. Text is kept
 * character for character, so a quote taken from it passes the same gate as one taken from the XML. No model. */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { JSDOM } from "jsdom";
import { norm, parseArticle } from "./checks";
import { arg } from "./shared";

export const RENDER_VERSION = 1;

export function renderArticle(xml: string) {
  const { window } = new JSDOM(xml.replace(/<!DOCTYPE[^>]*>/, ""), { contentType: "application/xml" });
  const doc = window.document, lines = [`render ${RENDER_VERSION}`];
  let p = 0;
  const title = doc.querySelector("article-meta article-title");
  if (title) lines.push("# " + norm(title.textContent ?? ""));
  for (const el of doc.querySelectorAll("article-meta abstract title, article-meta abstract p, body title, body p, back title, back p, floats-group p, table-wrap-foot")) {
    const table = el.closest("table-wrap");
    if (el.closest("ref-list") || (table && el.localName !== "table-wrap-foot") || el.parentElement?.closest("p")) continue;
    const text = norm(el.textContent ?? "");
    if (!text) continue;
    if (el.localName === "title") lines.push("## " + text);
    else lines.push(`[p${++p}]${table ? ` (under ${norm(table.querySelector("label")?.textContent ?? "table")})` : ""} ${text}`);
  }
  const captions = [...doc.querySelectorAll("table-wrap")].map(w => norm(w.querySelector("caption")?.textContent ?? ""));
  window.close();
  parseArticle(xml).tables.forEach((t, i) => {
    lines.push("", `== T${i + 1} ${t.label}. ${captions[i] ?? ""}`);
    t.head.forEach((h, column) => h.length && lines.push(`[T${i + 1}.c${column}] ${h.join(" / ")}`));
    t.rows.forEach((row, r) => lines.push(`[T${i + 1}.r${r + 1}]${row[0]?.indented ? " (indented)" : ""} ${row.map(c => c.text).join(" | ")}`));
  });
  return lines.join("\n") + "\n";
}

if (process.argv[1]?.endsWith("render.ts")) {
  const work = resolve(arg("work"));
  if (work.startsWith(process.cwd())) throw Error("--work must be outside the repository");
  mkdirSync(join(work, "text"), { recursive: true });
  let from = 0, to = 0;
  for (const f of readdirSync(join(work, "xml")).filter(f => /^PMC\d+\.xml$/.test(f))) {
    const xml = readFileSync(join(work, "xml", f), "utf8"), text = renderArticle(xml);
    writeFileSync(join(work, "text", `${f.slice(0, -4)}.r${RENDER_VERSION}.txt`), text);
    from += xml.length;
    to += text.length;
  }
  console.log({ xmlChars: from, textChars: to, share: Math.round(100 * to / from) / 100 });
}
