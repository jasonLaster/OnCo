/**
 * Writes the proof bundles of the reasoning layer as static files: one bundle per claim, decision option, claim-backed
 * model input and tool card, named by its Merkle root, and a manifest of every root with one corpus root over them.
 * The engine is src/lib/reasoning/proof.ts. Every bundle is verified against the graph before it is written; the run
 * fails, and writes nothing, if one does not verify.
 *
 *   npx tsx scripts/build-proof-api.ts                    writes public/api/v1/reasoning/proofs/ (gitignored)
 *   npx tsx scripts/build-proof-api.ts --out <dir>        writes <dir>/manifest.json and <dir>/proofs/<root>.json
 *   npx tsx scripts/build-proof-api.ts --out <dir> --check   also reads the files back and verifies them from disk,
 *                                                         and, when <dir>/../index.json exists (the reasoning API),
 *                                                         holds its proof.graphSha256 and proof.claimsMerkleRoot equal
 *                                                         to the manifest's
 *
 * Run it after scripts/build-reasoning-api.ts, which clears public/api/v1/reasoning/.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { argumentGraph } from "../src/data/reasoning";
import { corpusLineageContext } from "../src/lib/reasoning/lineage-export";
import { buildAllProofBundles, buildProofManifest, crossCheckManifest, merkleRoot, proofLeaves, verifyProofBundle, type ProofBundle, type ProofManifest } from "../src/lib/reasoning/proof";

const args = process.argv.slice(2);
const arg = (flag: string) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
const out = resolve(arg("--out") ?? join("public", "api", "v1", "reasoning", "proofs"));
const check = args.includes("--check");

const t0 = Date.now();
const g = argumentGraph();
const ctx = corpusLineageContext(g);
const bundles = buildAllProofBundles(g, ctx);
const all = [...bundles.claims, ...bundles.options, ...bundles.inputs, ...bundles.toolCards];

const failed: string[] = [];
for (const b of all) {
  const v = verifyProofBundle(b, g, ctx);
  if (!v.valid) failed.push(`${b.output.surface} ${b.output.id}: ${v.errors.slice(0, 3).join(" | ")}`);
}
if (failed.length) {
  console.error(`proof api: ${failed.length} of ${all.length} bundles do not verify; nothing written`);
  for (const f of failed.slice(0, 40)) console.error(`  ${f}`);
  process.exit(1);
}

const manifest = buildProofManifest(g, ctx, bundles);
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "proofs"), { recursive: true });
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest));
let bytes = 0;
for (const b of all) {
  const text = JSON.stringify(b);
  bytes += Buffer.byteLength(text);
  writeFileSync(join(out, "proofs", `${b.merkleRoot}.json`), text);
}

if (check) {
  // Read back what was written: the manifest names every file, each file is the bundle its name says, and it verifies.
  const m = JSON.parse(readFileSync(join(out, "manifest.json"), "utf8")) as ProofManifest;
  const roots = new Set(Object.values(m.index).flatMap(x => Object.values(x)));
  const files = readdirSync(join(out, "proofs"));
  const errors: string[] = [];
  if (files.length !== roots.size) errors.push(`${files.length} files for ${roots.size} roots`);
  for (const root of roots) {
    const b = JSON.parse(readFileSync(join(out, "proofs", `${root}.json`), "utf8")) as ProofBundle;
    if (b.merkleRoot !== root || merkleRoot(proofLeaves(b)) !== root) errors.push(`${root}.json does not fold to its name`);
    const v = verifyProofBundle(b, g, ctx);
    if (!v.valid) errors.push(`${root}.json: ${v.errors[0]}`);
  }
  if (m.merkleRoot !== manifest.merkleRoot || m.graphSha256 !== manifest.graphSha256 || m.claimsMerkleRoot !== manifest.claimsMerkleRoot) errors.push("manifest read back differs");
  // The reasoning API's index.json, one folder up, prints the same graph hash and claims root on /reasoning/
  // (ProvenanceHeader): the two must agree, or a reader checking one against the other is told the wrong thing.
  const indexPath = join(out, "..", "index.json");
  const index = existsSync(indexPath) ? (JSON.parse(readFileSync(indexPath, "utf8")) as { proof?: { graphSha256?: string; claimsMerkleRoot?: string } }) : undefined;
  errors.push(...crossCheckManifest(m, index));
  if (errors.length) { console.error(`proof api check: ${errors.length} errors`); for (const e of errors.slice(0, 40)) console.error(`  ${e}`); process.exit(1); }
  console.log(`proof api check: ${roots.size} files read back, each folds to its name and verifies`);
  console.log(index ? `proof api check: index.json graphSha256 and claimsMerkleRoot match the manifest (${indexPath})` : `proof api check: no index.json at ${indexPath}; cross-check skipped`);
}

const c = manifest.counts;
console.log(
  `proof api: ${c.total} bundles verified and written to ${out} (${c.claims} claims, ${c.options} options, ${c.inputs} claim-backed inputs, ` +
  `${c.toolCards} tool cards; ${c.judgmentInputs} judgment or unsourced inputs carry no proof); ${(bytes / 1024 / 1024).toFixed(1)} MB in ${((Date.now() - t0) / 1000).toFixed(1)}s`,
);
console.log(`graphSha256 ${manifest.graphSha256}`);
console.log(`merkleRoot  ${manifest.merkleRoot}`);
console.log(`claimsMerkleRoot ${manifest.claimsMerkleRoot}`);
