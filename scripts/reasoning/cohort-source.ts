/** Check pinned source coordinates or compare two independent reads of the same figure. */
import { readFileSync } from "node:fs";
import { paperResults } from "../../src/data/paper-results";
import { siteEnrolmentEnvelopes } from "../../src/lib/convex-site";
import type { Publication } from "../../src/lib/reasoning/cohort-depth";
import { compareFigure, digestOf, inventory } from "./region-inventory";
import { xmlFor } from "./fulltext-digest";

const rxSource = { parser: "jats-1", sha256: "f8175b2c20cf6d574d5b3bc711d2e6401f6737c6acd601f74ba1de372e312cc8" };

async function run() {
  const [mode, file, first, second] = process.argv.slice(2);
  if (mode === "figure") {
    const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
    const review = compareFigure(read(first), read(second));
    if (review.sha256 !== digestOf(readFileSync(file))) throw Error("Figure document mismatch");
    console.log(JSON.stringify(review));
    if (review.state === "conflicting") process.exitCode = 1;
    return;
  }
  if (mode !== "34914339") throw Error("Expected 34914339 or figure <document> <first.json> <second.json>");
  const pilotPublications = siteEnrolmentEnvelopes()
    .filter(e => e.wave === "cohort-pilot")
    .map(e => e.payload as Publication);
  const p = pilotPublications.find(p => p.pmid === mode)!;
  const source = inventory((await xmlFor(mode, "PMC9096864")).xml);
  if (source.parser !== rxSource.parser || source.sha256 !== rxSource.sha256) throw Error("Review changed source before using region ids");
  const regions = new Map(source.regions.map(r => [r.id, r]));
  for (const id of p.inspected) if (!regions.has(id)) throw Error("Missing source " + id);
  for (const b of p.baselines) {
    const column = b.arm === "Endocrine therapy alone" ? 1 : 2;
    const cell = (row: string) => regions.get(row)?.cells?.[column]?.text;
    if (!cell("t1.r1")?.includes("N = " + b.eligible)) throw Error("Arm denominator " + b.arm);
    b.levels.forEach((l, i) => {
      const source = cell("t1.r" + (11 + i));
      if (source !== l.n + " (" + l.percent + ")") throw Error("Baseline " + b.arm + " " + l.id);
    });
  }
  for (const r of p.rows) {
    if (r.result) {
      const result = (paperResults[mode] ?? []).find(x => "id" in x && x.id === r.result);
      if (!result || !r.regions.some(id => regions.get(id)?.text.includes(result.source.text))) throw Error("Span " + r.id);
    }
    if (r.kind === "estimate" && r.denominators) {
      const source = regions.get(r.denominatorRegion!)!.text;
      for (const { arm, n } of r.denominators) {
        const label = arm === "Endocrine therapy alone" ? "endocrine-only" : "chemoendocrine";
        if (!source.includes("of " + n + " participants assigned to the " + label + " group")) throw Error("Denominator " + r.id);
      }
    }
  }
  console.log(JSON.stringify({ pmid: mode, ...rxSource, regions: p.inspected.length, baselines: p.baselines.length, matched: p.rows.filter(r => r.result).length }));
}
run().catch(error => { console.error(error); process.exitCode = 1; });
