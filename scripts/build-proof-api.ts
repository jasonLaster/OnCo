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
 *   npx tsx scripts/build-proof-api.ts --v2              writes proofs-v2/manifest.json and cards/<contentRoot>.json
 *   npx tsx scripts/build-proof-api.ts --v2 --check      checks an existing v2 release in place, building only on a
 *                                                         clean output directory. Omit --check to refresh a release.
 *
 *   For v2, pin NEXT_PUBLIC_ONCO_PROOF_SPKI (base64 DER) separately in the
 *   verifier build. Signing requires ONCO_PROOF_PRIVATE_PKCS8 (base64 DER,
 *   server only). A keyless --check can compare an unsigned local projection
 *   with a fresh build. It cannot authenticate a release.
 *
 * Run it after scripts/build-reasoning-api.ts, which clears public/api/v1/reasoning/.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { verifyProofBundleLite } from "../src/lib/reasoning/proof-verifier-lite";
import type { ArgumentGraph } from "../src/lib/reasoning/argument";
import {
  buildProofBundleV2ForToolCard, buildReleaseManifestV2, proofContextV2, signReleaseManifestV2, verifyProofBundleV2,
  type ProofBundleV2, type ReleaseManifestV2, type TrustedPublicKey,
} from "../src/lib/reasoning/proof-v2";
import { argumentGraph } from "../src/data/reasoning";
import { corpusLineageContext } from "../src/lib/reasoning/lineage-export";
import { buildAllProofBundles, buildProofManifest, canonicalJson, claimProofRoots, crossCheckManifest, merkleRoot, proofLeaves, sha256Hex, verifyProofBundle, type ProofBundle, type ProofBundles, type ProofManifest } from "../src/lib/reasoning/proof";

export function writeV1(
  out: string,
  check: boolean,
  prebuilt?: { g: ArgumentGraph; ctx: ReturnType<typeof corpusLineageContext>; bundles: ProofBundles },
): ProofManifest {
  const t0 = Date.now();
  const g = prebuilt?.g ?? argumentGraph();
  const ctx = prebuilt?.ctx ?? corpusLineageContext(g);
  const bundles = prebuilt?.bundles ?? buildAllProofBundles(g, ctx);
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
  return manifest;
}

export type ProofApiV2 = {
  manifest: ReleaseManifestV2 & {
    formatVersion: "2";
    claimsMerkleRoot: string;
    v2CardCount: number;
    cards: { cardId: string; contentRoot: string; file: string }[];
  };
  bundles: ProofBundleV2[];
};

/** Only the public witnesses produced by the compiler enter this projection. */
export function buildProofApiV2(g: ArgumentGraph, ctx = proofContextV2(g)): ProofApiV2 {
  const bundles = ctx.tools.flatMap(tool =>
    tool.cards.map(card => buildProofBundleV2ForToolCard(g, tool.id, card.id, ctx)));
  bundles.sort((a, b) => a.output.id < b.output.id ? -1 : a.output.id > b.output.id ? 1 : 0);
  const release = buildReleaseManifestV2(g, bundles, ctx);
  const cards = bundles.map(({ output, contentRoot }) => ({
    cardId: output.id, contentRoot, file: `cards/${contentRoot}.json`,
  }));
  // Finish the API projection before computing the self-digest or signing.
  const body = {
    ...release, manifestRoot: undefined, formatVersion: "2" as const,
    claimsMerkleRoot: claimProofRoots(g, ctx).merkleRoot, v2CardCount: cards.length, cards,
  };
  return { manifest: { ...body, manifestRoot: sha256Hex(canonicalJson(body)) }, bundles };
}

/** Compare the entire projection to a fresh build, including fields outside the Merkle leaves. */
export async function verifyProofApiV2(expected: ProofApiV2, actual: ProofApiV2, publicKey?: TrustedPublicKey): Promise<string[]> {
  const errors: string[] = [];
  const { manifest, bundles } = actual;
  // A read-only auditor has the pinned public key but no signing key. Compare the
  // unsigned projections and independently authenticate the envelope below.
  const unsigned = (m: ProofApiV2["manifest"]) => canonicalJson({ ...m, signature: undefined });
  if (unsigned(manifest) !== unsigned(expected.manifest)) errors.push("manifest differs from the current release");
  if (!publicKey && (manifest.signature || expected.manifest.signature)) errors.push("signed release requires a trusted key");
  if (bundles.length !== expected.bundles.length) errors.push("receipt count differs from the current release");
  for (const [i, bundle] of bundles.entries()) {
    const id = expected.manifest.cards[i]?.cardId ?? `unexpected receipt ${i}`;
    const server = await verifyProofBundleV2(bundle, manifest, {}, publicKey);
    const browser = await verifyProofBundleLite(bundle, manifest, {}, publicKey);
    if (canonicalJson(server) !== canonicalJson(browser)) errors.push(`${id}: verifiers disagree`);
    if (server.bundleIntegrity !== (publicKey ? "valid" : "unverified-manifest") || server.renderingReproduced !== "reproduced")
      errors.push(`${id}: integrity ${server.bundleIntegrity}, rendering ${server.renderingReproduced}`);
    if (canonicalJson(bundle) !== canonicalJson(expected.bundles[i])) errors.push(`${id}: receipt differs from the current release`);
  }
  return errors;
}

async function writeV2(out: string, check: boolean) {
  const expected = buildProofApiV2(argumentGraph());
  const publicKey = process.env.NEXT_PUBLIC_ONCO_PROOF_SPKI;
  const privateKey = process.env.ONCO_PROOF_PRIVATE_PKCS8;
  const writing = !check || !existsSync(out) || !readdirSync(out).length;
  if (writing && privateKey && publicKey) {
    const key = await crypto.subtle.importKey("pkcs8", Buffer.from(privateKey, "base64"), "Ed25519", false, ["sign"]);
    expected.manifest = await signReleaseManifestV2(expected.manifest, key, sha256Hex(publicKey));
  } else if (writing && (!check || privateKey || publicKey)) {
    throw new Error("Signing requires ONCO_PROOF_PRIVATE_PKCS8 and NEXT_PUBLIC_ONCO_PROOF_SPKI");
  }
  if (!publicKey) console.warn("proof api v2: unverified-manifest (no trusted public key). Local consistency check only.");
  const { manifest, bundles } = expected;
  const cardsDir = join(out, "cards");
  const manifestPath = join(out, "manifest.json");
  if (writing) {
    for (const b of bundles) {
      const v = await verifyProofBundleV2(b, manifest, {}, publicKey);
      if (v.bundleIntegrity !== (publicKey ? "valid" : "unverified-manifest") || v.renderingReproduced !== "reproduced")
        throw new Error(`${b.output.id} failed verification before write`);
    }
    rmSync(cardsDir, { recursive: true, force: true });
    mkdirSync(cardsDir, { recursive: true });
    manifest.cards.forEach(({ file }, i) => writeFileSync(join(out, file), canonicalJson(bundles[i])));
    writeFileSync(manifestPath, canonicalJson(manifest));
    console.log(`proof api v2: ${bundles.length} receipts written to ${out}`);
  }
  if (!check) return;

  // Read only trusted, freshly derived paths. A substituted manifest must never direct filesystem access.
  const files = readdirSync(cardsDir).sort();
  const names = manifest.cards.map(c => `${c.contentRoot}.json`).sort();
  if (canonicalJson(files) !== canonicalJson(names)) throw new Error("v2 card filenames differ from the current release");
  const read = (path: string) => {
    const text = readFileSync(path, "utf8");
    const value = JSON.parse(text);
    if (canonicalJson(value) !== text) throw new Error(`Noncanonical JSON in ${path}`);
    return value;
  };
  const errors = await verifyProofApiV2(expected, {
    manifest: read(manifestPath), bundles: manifest.cards.map(c => read(join(out, c.file))),
  }, publicKey);
  const index = join(out, "..", "index.json");
  const v1 = join(out, "..", "proofs", "manifest.json");
  for (const path of [index, v1]) {
    if (!existsSync(path)) continue;
    const json = JSON.parse(readFileSync(path, "utf8"));
    const proof = path === index ? json.proof : json;
    if (proof?.graphSha256 !== manifest.graphSha256 || proof?.claimsMerkleRoot !== manifest.claimsMerkleRoot)
      errors.push(`${path} disagrees with v2 graphSha256 or claimsMerkleRoot`);
  }
  if (errors.length) throw new Error(errors.slice(0, 40).join("\n"));
  console.log(`proof api v2 check: ${bundles.length} receipts read back, ${publicKey ? "signature verified" : "unverified-manifest"}, rendering reproduced by server and Web Crypto`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const v2 = args.includes("--v2");
  const outIndex = args.indexOf("--out");
  const out = resolve((outIndex >= 0 ? args[outIndex + 1] : undefined) ??
    join("public", "api", "v1", "reasoning", v2 ? "proofs-v2" : "proofs"));
  if (v2) {
    void writeV2(out, args.includes("--check")).catch(error => {
      console.error("proof api v2:", error);
      process.exitCode = 1;
    });
  } else writeV1(out, args.includes("--check"));
}
