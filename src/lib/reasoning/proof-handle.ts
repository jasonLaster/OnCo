import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { argumentGraph } from "@/data/reasoning";
import { corpusLineageContext } from "./lineage-export";
import { buildProofBundle, computeGraphSha256, verifyProofBundle, type ProofBundle, type ProofManifest, type ProofTarget } from "./proof";

/**
 * PROOF HANDLES: what a server-rendered page prints to point a reader at the proof of what it shows.
 *
 * A handle is the Merkle root of one output's proof bundle (src/lib/reasoning/proof.ts), whether that bundle verifies
 * against the argument graph the page was built from, and the address scripts/build-proof-api.ts writes the bundle to.
 * It names the bundle by its root only, so neither the link nor its text carries a claim, option or card id.
 *
 * Server-only: it builds and verifies bundles with node:crypto against the whole argument graph. A client component may
 * take a handle as a prop and import its type (`import type`), never this module: src/components/CardEvidenceProvenance.test.ts
 * holds that no client component reaches it.
 */

export type ProofHandle = {
  /** The bundle's Merkle root: SHA-256, 64 lowercase hex characters. */
  root: string;
  /** The first characters of the root, for link text. */
  shortRoot: string;
  /** Whether the bundle verifies against the graph this page was built from. */
  verified: boolean;
  /** Where the bundle is served: `/api/v1/reasoning/proofs/proofs/<root>.json`. */
  href: string;
};

/** How many hex characters of a root a page prints. Twelve, as the graph hash on record pages. */
export const SHORT_ROOT_LENGTH = 12;

export const proofBundleHref = (root: string) => `/api/v1/reasoning/proofs/proofs/${root}.json`;

const handleOf = (b: ProofBundle, verified: boolean): ProofHandle =>
  ({ root: b.merkleRoot, shortRoot: b.merkleRoot.slice(0, SHORT_ROOT_LENGTH), verified, href: proofBundleHref(b.merkleRoot) });

/** A bundle that proves nothing beyond the output's own text: no claim, result, quoted statement or source under it. */
const isEmpty = (b: ProofBundle) => !b.claims.length && !b.results.length && !b.statements.length && !b.sources.length;

let precomputedManifest: Pick<ProofManifest, "graphSha256" | "index"> | null | undefined;

/**
 * During `next build` static export workers (`NEXT_IS_EXPORT_WORKER === "true"`), `npm run build:api` has already
 * built and verified every proof bundle and written `public/api/v1/reasoning/proofs/manifest.json` (`writeV1` exits
 * non-zero and writes nothing if any bundle fails verification). Reusing that manifest avoids recomputing the
 * full-graph SHA-256 and rebuilding/verifying Merkle bundles inside every export worker.
 */
function exportProofManifest(): Pick<ProofManifest, "graphSha256" | "index"> | null {
  if (precomputedManifest !== undefined) return precomputedManifest;
  if (process.env.NEXT_IS_EXPORT_WORKER !== "true") {
    precomputedManifest = null;
    return null;
  }
  const candidates = process.env.ONCO_STAGE_API_OUT === "1"
    ? [join(process.cwd(), ".next-api-stage", "v1", "reasoning", "proofs", "manifest.json"), join(process.cwd(), "public", "api", "v1", "reasoning", "proofs", "manifest.json")]
    : [join(process.cwd(), "public", "api", "v1", "reasoning", "proofs", "manifest.json")];
  const file = candidates.find((p) => existsSync(p));
  if (!file) {
    precomputedManifest = null;
    return null;
  }
  const parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<ProofManifest>;
  precomputedManifest = parsed.graphSha256 && parsed.index?.claims
    ? { graphSha256: parsed.graphSha256, index: parsed.index }
    : null;
  return precomputedManifest;
}

/** SHA-256 of the argument graph every handle on this build is checked against. */
export function graphSha256(): string {
  const precomputed = exportProofManifest();
  if (precomputed) return precomputed.graphSha256;
  return computeGraphSha256(argumentGraph());
}

const claimCache = new Map<string, ProofHandle | null>();

/**
 * The proof of one claim, built and verified once per claim per build. Null when the graph has no such claim. A claim
 * whose bundle does not verify still gets a handle, marked unverified, so the record page can say so in words.
 */
export function claimProofHandle(claimId: string): ProofHandle | null {
  if (claimCache.has(claimId)) return claimCache.get(claimId)!;
  const precomputed = exportProofManifest();
  if (precomputed) {
    const root = precomputed.index.claims[claimId];
    const out: ProofHandle | null = root
      ? { root, shortRoot: root.slice(0, SHORT_ROOT_LENGTH), verified: true, href: proofBundleHref(root) }
      : null;
    claimCache.set(claimId, out);
    return out;
  }
  const g = argumentGraph();
  let out: ProofHandle | null = null;
  if (g.claims.has(claimId)) {
    const ctx = corpusLineageContext(g);
    const b = buildProofBundle(g, { kind: "claim", claimId }, ctx);
    out = handleOf(b, verifyProofBundle(b, g, ctx).valid);
  }
  claimCache.set(claimId, out);
  return out;
}

const cardCache = new Map<string, ProofHandle | null>();

/**
 * The proof of one decision-aid card, as `buildProofManifest().index.toolCards["<tool>#<card>"]` names it.
 *
 * Null for a card with nothing to prove: a compiled aid's coverage card (`outside-this-model`), which states the
 * model's limits and quotes nothing, or any card whose bundle holds no claim, result, statement or source. Throws for a
 * card that does not exist, and for a card whose bundle has content but does not verify: a page must not print a
 * "verified" link to a proof that fails, and a build that would is stopped here instead.
 */
export function toolCardProofHandle(toolId: string, cardId: string): ProofHandle | null {
  const key = `${toolId}#${cardId}`;
  if (cardCache.has(key)) return cardCache.get(key)!;
  const g = argumentGraph();
  const ctx = corpusLineageContext(g);
  const tool = ctx.tools.find(t => t.id === toolId);
  if (!tool?.cards.some(c => c.id === cardId)) throw new Error(`proof handle: no card ${key}`);
  let out: ProofHandle | null = null;
  if (tool.compiled?.gapCard !== cardId) {
    const target: ProofTarget = { kind: "tool-card", toolId, cardId };
    const b = buildProofBundle(g, target, ctx);
    if (!isEmpty(b)) {
      const v = verifyProofBundle(b, g, ctx);
      if (!v.valid) throw new Error(`proof handle: the proof of ${key} does not verify: ${v.errors.slice(0, 3).join(" | ")}`);
      out = handleOf(b, true);
    }
  }
  cardCache.set(key, out);
  return out;
}

/** Every card's handle for one aid, keyed by card id; a card with nothing to prove is left out. */
export function toolProofHandles(toolId: string, cardIds: readonly string[]): Record<string, ProofHandle> {
  const out: Record<string, ProofHandle> = {};
  for (const id of cardIds) { const h = toolCardProofHandle(toolId, id); if (h) out[id] = h; }
  return out;
}
