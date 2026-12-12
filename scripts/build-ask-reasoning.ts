/**
 * Builds the optional reasoning index Ask OnCo reads (src/lib/ask-reasoning.ts): the argument graph distilled to GRADE tiers,
 * downgrade ledgers, open defeaters, latest data cuts, ongoing registry trials and head-to-head or incomparable verdicts for
 * every pair of options in every decision model, with the procedures, schedules and biomarkers its claims are about.
 *
 * Writes public/api/v1/ask-reasoning.json (the whole index, unchanged for every client that fetches it) and the same index
 * cut by cancer: public/api/v1/ask-reasoning/manifest.json (lookup terms, drug classes and the map to the shards) and one
 * public/api/v1/ask-reasoning/<cancer>.json per cancer, so a question loads the manifest and the one or two shards it can
 * be answered from, not every slice. Deterministic, offline. Run after scripts/build-api.ts, which clears public/api/v1,
 * in the same place as scripts/build-ask.ts. Until it is run and the files are served, /ask/ answers exactly as it did
 * before: the browser treats a missing file as no reasoning.
 *
 *   npx tsx scripts/build-ask-reasoning.ts
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { argumentGraph, decisionModels } from "../src/data/reasoning";
import { graph } from "../src/lib/graph";
import { buildReasoningAskIndex, splitReasoningIndex, type ReasoningCorpus } from "../src/lib/reasoning/ask-reasoning-build";

const out = join(process.cwd(), "public", "api", "v1");
mkdirSync(out, { recursive: true });

const index = { ...buildReasoningAskIndex(argumentGraph(), decisionModels, graph() as unknown as ReasoningCorpus), built: new Date().toISOString() };
const json = JSON.stringify(index);
writeFileSync(join(out, "ask-reasoning.json"), json);

const dir = join(out, "ask-reasoning");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const { manifest, shards } = splitReasoningIndex(index);
const sizes: Array<[string, number]> = [];
for (const [cancer, shard] of Object.entries(shards)) {
  const body = JSON.stringify(shard);
  manifest.shards[cancer].bytes = Buffer.byteLength(body);
  sizes.push([cancer, manifest.shards[cancer].bytes!]);
  writeFileSync(join(dir, manifest.shards[cancer].file), body);
}
const manifestJson = JSON.stringify(manifest);
writeFileSync(join(dir, "manifest.json"), manifestJson);

const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
console.log(`ask-reasoning: ${index.claims.length} claims, ${index.comparisons.length} comparisons, ${index.supersessions.length} latest cuts, ${index.terms.length} terms, ${kb(Buffer.byteLength(json))}`);
console.log(`ask-reasoning shards: manifest ${kb(Buffer.byteLength(manifestJson))}; ${sizes.length} cancers: ${sizes.sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${kb(n)}`).join(", ")}`);
