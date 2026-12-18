import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./client";
import { checkResearchBook, validateResearch, researchDigest } from "../../../src/lib/reasoning/research-admission";
import { sourceOf, type ResearchRow } from "../../../src/lib/reasoning/research-schema";

// Extract only validated fields. The offline review never receives captured response bodies,
// database credentials, Convex client code or a network connection to the deployment.
export async function report(editorial: ResearchRow[], sandbox: ResearchRow[]) {
  const project = (rows: ResearchRow[]) => validateResearch(rows).map((node, i) => ({ node, knownAt: rows[i].knownAt }));
  const snapshot = { editorial: project(editorial), sandbox: project(sandbox), generated: new Date().toISOString() };
  for (const [name, rows] of [["editorial", snapshot.editorial], ["sandbox", snapshot.sandbox]] as const) {
    for (const { node } of rows) {
      checkResearchBook(node, name);
      const source = sourceOf(node);
      if (source && await researchDigest(source.span) !== source.spanSha256) throw Error("Span digest mismatch");
    }
  }
  const built = await Bun.build({
    entrypoints: [join(REPO_ROOT, "scripts/research-board.tsx")], minify: true, target: "browser",
    format: "iife", define: { "process.env.NODE_ENV": '"production"' },
  });
  if (!built.success) throw Error(built.logs.join("\n"));
  const js = await built.outputs[0].text();
  const css = readFileSync(join(REPO_ROOT, "scripts/research-board.css"), "utf8");
  const data = JSON.stringify(snapshot).replaceAll("<", "\\u003c");
  const nonce = crypto.randomUUID();
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">',
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'; form-action \'none\'; style-src \'unsafe-inline\'; script-src \'nonce-' + nonce + '\'">',
    '<title>Bets and hypotheses · OnCo research</title><style>', css, '</style></head>',
    '<body><div id="root"></div><script type="application/json" id="snapshot">', data, '</script>',
    '<script nonce="' + nonce + '">', js.replace(/<\/script/gi, "<\\/script"), '</script></body></html>',
  ].join("");
}
