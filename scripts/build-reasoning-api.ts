/**
 * Writes the reasoning API under public/api/v1/reasoning/ (gitignored, like the rest of public/api/v1/): the argument
 * graph's claims with their GRADE tiers, every decision model compared option by option, the open questions ranked by
 * what an answer would move, and the corpus audits. The objects come from src/lib/reasoning/api-export.ts, which the
 * /reasoning/ page renders from too. Run after scripts/build-api.ts, which clears public/api/v1/.
 *
 *   npx tsx scripts/build-reasoning-api.ts
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { buildReasoningApi, reasoningApiFiles } from "../src/lib/reasoning/api-export";

const out = join(process.cwd(), "public", "api", "v1", "reasoning");
rmSync(out, { recursive: true, force: true });

const api = buildReasoningApi();
const sizes: Record<string, number> = {};
for (const f of reasoningApiFiles(api)) {
  const path = join(out, f.path);
  mkdirSync(dirname(path), { recursive: true });
  const text = JSON.stringify(f.data);
  writeFileSync(path, text);
  sizes[f.path] = Buffer.byteLength(text);
}

const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
const decisionBytes = Object.entries(sizes).filter(([p]) => p.startsWith("decisions/")).map(([, n]) => n);
console.log(
  `reasoning api: ${api.index.counts.claims} claims, ${api.index.counts.decisions} decisions, ${api.index.openQuestions.length} top open questions; ` +
  `index ${kb(sizes["index.json"])}, claims ${kb(sizes["claims.json"])}, audits ${kb(sizes["audits.json"])}, timeline ${kb(sizes["timeline.json"])} ` +
  `(${api.timeline.supersessions.length} chains of data cuts, ${api.timeline.regulatory.events.length} regulatory events), ` +
  `decisions ${decisionBytes.length} files, largest ${kb(Math.max(...decisionBytes))}`,
);
