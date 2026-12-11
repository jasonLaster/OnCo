/**
 * Builds the optional reasoning index Ask OnCo reads (src/lib/ask-reasoning.ts): the argument graph distilled to GRADE tiers,
 * downgrade ledgers, open defeaters, latest data cuts, ongoing registry trials and head-to-head or incomparable verdicts for
 * every pair of options in every decision model. Writes public/api/v1/ask-reasoning.json. Deterministic, offline. Run after
 * scripts/build-api.ts, which clears public/api/v1, in the same place as scripts/build-ask.ts. Until it is run and the file
 * is served, /ask/ answers exactly as it did before: the browser treats a missing file as no reasoning.
 *
 *   npx tsx scripts/build-ask-reasoning.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { argumentGraph, decisionModels } from "../src/data/reasoning";
import { graph } from "../src/lib/graph";
import { buildReasoningAskIndex, type ReasoningCorpus } from "../src/lib/reasoning/ask-reasoning-build";

const out = join(process.cwd(), "public", "api", "v1");
mkdirSync(out, { recursive: true });

const index = buildReasoningAskIndex(argumentGraph(), decisionModels, graph() as unknown as ReasoningCorpus);
const json = JSON.stringify({ ...index, built: new Date().toISOString() });
writeFileSync(join(out, "ask-reasoning.json"), json);

console.log(`ask-reasoning: ${index.claims.length} claims, ${index.comparisons.length} comparisons, ${index.supersessions.length} latest cuts, ${index.terms.length} terms, ${(json.length / 1024).toFixed(0)} KB`);
