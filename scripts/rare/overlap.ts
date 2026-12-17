/**
 * Marks queued diseases that OnCo already covers as a cancer, so the batch does not write a second, machine-written
 * page beside a curated one (ring 2 reaches CLL, Hodgkin lymphoma, GIST and prolactinoma). Orphanet's names differ from
 * ours in spelling and qualifiers ("B-cell chronic lymphocytic leukemia", "Essential thrombocythemia"), so both are
 * normalised, and a name of two words or more found whole inside the other counts. It errs towards skipping: a skipped
 * disease costs nothing and already has a page.
 *
 *   npx tsx scripts/rare/overlap.ts     marks route "cancer-page" in scripts/rare/queue.json and lists what it marked
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ALL_INPUTS } from "../../src/data";

export const norm = (s: string) => s.toLowerCase().replace(/\([^)]*\)/g, " ")
  .replace(/leukemi/g, "leukaemi").replace(/tumor/g, "tumour").replace(/hemi/g, "haemi").replace(/\bhem/g, "haem")
  .replace(/thrombocythemi/g, "thrombocythaemi").replace(/edema/g, "oedema").replace(/\bclassic\b/g, "classical")
  .replace(/[^a-z0-9]+/g, " ").trim();

// At most two words of qualifier ("B-cell", "classical", "adult"): "squamous cell carcinoma" must not swallow
// "squamous cell carcinoma of the colon", nor a lymphoma alias every rare lymphoma. "Non" is never a qualifier, or
// "small cell lung cancer" would be "non-small cell lung cancer".
const words = (s: string) => s.split(" ").length;
const has = (big: string, small: string) => words(small) >= 2 && words(big) - words(small) <= 2
  && ` ${big} `.includes(` ${small} `) && !` ${big} `.includes(` non ${small} `);

const cancers = ALL_INPUTS.filter((e) => e.kind === "cancer").map((e) => ({ id: e.id, names: [e.name, ...(e.aka ?? [])].map(norm) }));
const file = join(process.cwd(), "scripts/rare/queue.json");
const q = JSON.parse(readFileSync(file, "utf8")) as { diseases: Array<{ orpha: string; name: string; route: string; reason: string }> };
let n = 0;
for (const d of q.diseases.filter((d) => d.route === "batch")) {
  const mine = norm(d.name);
  const hit = cancers.find((c) => c.names.some((x) => x === mine || has(mine, x) || has(x, mine)));
  if (!hit) continue;
  d.route = "cancer-page";
  d.reason = `OnCo already has a cancer page: ${hit.id}.`;
  console.log(`${d.name} -> ${hit.id}`);
  n++;
}
writeFileSync(file, `${JSON.stringify(q, null, 1)}\n`);
console.log(`${n} marked`);
