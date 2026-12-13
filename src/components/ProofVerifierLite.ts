"use client";

import { invalidProof, manifestBody, replayRendering, verdicts, verifyManifestSignature } from "../lib/reasoning/proof-v2-format";
import type { ProofBundleV2, ReleaseManifestV2, SourceSnapshots, TrustedPublicKey, VerificationV2 } from "../lib/reasoning/proof-v2-format";

/** Independent JSON-only implementation. Arrays retain their order, keys sort by UTF-16 code unit. */
function canonical(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonical).join(",")}]`;
  if (x === null || typeof x !== "object") return JSON.stringify(x);
  const obj = x as Record<string, unknown>;
  return `{${Object.keys(obj).sort().filter(k => obj[k] !== undefined).map(k => `${JSON.stringify(k)}:${canonical(obj[k])}`).join(",")}}`;
}

async function hash(text: string) {
  const bytes = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

async function contentRoot(b: ProofBundleV2) {
  const leaf = (kind: string, value: unknown) => hash(`leaf:${kind}:${canonical(value)}`);
  const hashes = await Promise.all([
    leaf("output", b.output),
    ...b.claims.map(x => leaf("claim", x)), ...b.results.map(x => leaf("result", x)),
    ...b.statements.map(x => leaf("statement", x)), ...b.sources.map(x => leaf("source", x)),
    leaf("schema", [b.schemaVersion, b.claims.length, b.results.length, b.statements.length, b.sources.length]),
    leaf("rendering", b.rendering), leaf("replay", b.replay),
    leaf("locators", b.sourceLocators), leaf("dependencies", b.dependencies),
  ]);
  let level = [...new Set(hashes)].sort();
  while (level.length > 1) {
    const next: (string | Promise<string>)[] = [];
    for (let i = 0; i < level.length; i += 2)
      next.push(i + 1 === level.length ? level[i] : hash("node:" + level[i] + level[i + 1]));
    level = await Promise.all(next);
  }
  return level[0];
}

/** Supply parsed public JSON and, optionally, independently obtained raw passages keyed by locator id.
 * No requests, filesystem access, server hashing code, graph or patient answers. */
export async function verifyProofBundleLite(
  b: ProofBundleV2, manifest?: ReleaseManifestV2, snapshots: SourceSnapshots = {}, publicKey?: TrustedPublicKey,
): Promise<VerificationV2> {
  try {
    b = structuredClone(b);
    manifest = structuredClone(manifest);
    const projection = replayRendering(b);
    const [root, manifestRoot, cardHash, visibleTextHash, passageHashes, verified] = await Promise.all([
      contentRoot(b), manifest && hash(canonical(manifestBody(manifest))),
      hash(canonical(b.replay.card)), projection && hash(projection.text),
      Promise.all(b.sourceLocators.map(l => {
        const text = snapshots[l.id];
        return typeof text === "string" ? hash(text) : undefined;
      })),
      verifyManifestSignature(manifest, publicKey, canonical),
    ]);
    const reproduced = !!projection && canonical({ ...projection.ordered, visibleTextHash }) === canonical(b.rendering);
    return verdicts(b, manifest, root, manifestRoot, cardHash, reproduced, passageHashes,
      publicKey === undefined ? "no-key" : verified ? "verified" : "failed");
  } catch {
    return invalidProof();
  }
}
