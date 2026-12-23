/**
 * Writes the reasoning API under public/api/v1/reasoning/ (gitignored, like the rest of public/api/v1/): the argument
 * graph's claims with their GRADE tiers, every decision model compared option by option, the open questions ranked by
 * what an answer would move, and the corpus audits. The objects come from src/lib/reasoning/api-export.ts, which the
 * /reasoning/ page renders from too. Run after scripts/build-api.ts, which clears public/api/v1/.
 *
 * Clearing the folder also clears the proof bundles under proofs/, so this script then runs scripts/build-proof-api.ts,
 * which verifies every bundle against the graph and writes proofs/manifest.json; the build fails if one does not verify.
 * The /reasoning/ page and the entity pages link to those files, so they are never left out of a build.
 *
 *   npx tsx scripts/build-reasoning-api.ts               the reasoning API, then the proof API
 *   npx tsx scripts/build-reasoning-api.ts --no-proofs   the reasoning API alone, for a quick local rebuild
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { buildReasoningApi, reasoningApiFiles } from "../src/lib/reasoning/api-export";
import { crossCheckManifest, type ProofManifest } from "../src/lib/reasoning/proof";

const out = join(process.cwd(), "public", "api", "v1", "reasoning");
if (!process.argv.includes("--no-clean")) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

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

if (!process.argv.includes("--no-proofs")) {
  // Its own process through tsx, so the proof script runs exactly as it does on its own.
  const tsx = createRequire(__filename).resolve("tsx/cli");
  const proofs = spawnSync(process.execPath, [tsx, join(__dirname, "build-proof-api.ts")], { stdio: "inherit", env: process.env });
  if (proofs.status !== 0) {
    console.error(`reasoning api: the proof API failed (exit ${proofs.status ?? proofs.signal}); public/api/v1/reasoning/proofs/ is not complete`);
    process.exit(proofs.status || 1);
  }
  // The index this script wrote and the manifest the proof script wrote must name the same graph and claims root:
  // /reasoning/ prints the first, a verifier downloads the second.
  const manifest = JSON.parse(readFileSync(join(out, "proofs", "manifest.json"), "utf8")) as ProofManifest;
  const drift = crossCheckManifest(manifest, api.index);
  if (drift.length) {
    console.error(`reasoning api: index.json and proofs/manifest.json disagree:\n  ${drift.join("\n  ")}`);
    process.exit(1);
  }
  console.log(`reasoning api: index.json and proofs/manifest.json agree on graphSha256 and claimsMerkleRoot ${manifest.claimsMerkleRoot}`);
}
