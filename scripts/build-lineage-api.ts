/**
 * Writes the lineage files under public/api/v1/reasoning/lineage/ (gitignored, like the rest of public/api/v1/): for
 * each decision model and each slice, every claim, result, quoted statement and paper a reader can open from the
 * provenance drawer on /reasoning/, traced by src/lib/reasoning/lineage.ts, and the completeness audit in index.json.
 * Run after scripts/build-reasoning-api.ts, which clears public/api/v1/reasoning/.
 *
 *   npx tsx scripts/build-lineage-api.ts
 */
import { recordEval } from "./evals/capture";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { lineageApiFiles, type ApiLineageIndex } from "../src/lib/reasoning/lineage-export";

const out = join(process.cwd(), "public", "api", "v1", "reasoning", "lineage");
rmSync(out, { recursive: true, force: true });

const files = lineageApiFiles();
const sizes: Record<string, number> = {};
for (const f of files) {
  const path = join(out, f.path);
  mkdirSync(dirname(path), { recursive: true });
  const text = JSON.stringify(f.data);
  writeFileSync(path, text);
  sizes[f.path] = Buffer.byteLength(text);
}

const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
const { audit } = files[0]!.data as ApiLineageIndex;
const bundles = Object.entries(sizes).filter(([p]) => p !== "index.json");
const [largest, largestBytes] = bundles.reduce((m, x) => (x[1] > m[1] ? x : m));
console.log(
  `lineage api: ${bundles.length} files, ${kb(bundles.reduce((n, [, b]) => n + b, 0))} in all, largest ${largest} ${kb(largestBytes)}; ` +
  `${audit.claims.reachingPrimary}/${audit.claims.total} claims reach a raw source, ${audit.broken.length} broken hops`,
);
recordEval(audit);
if (audit.broken.length) process.exitCode = 1;
