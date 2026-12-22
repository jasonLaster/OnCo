// @vitest-environment jsdom
import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { act, createElement as h, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { argumentGraph } from "@/data/reasoning";
import { traceLineage, walkLineage } from "@/lib/reasoning/lineage";
import { manifestBody, replayRendering } from "@/lib/reasoning/proof-v2-format";
import { canonicalJson, sha256Hex } from "@/lib/reasoning/proof";
import { buildProofBundleV2ForToolCard, buildReleaseManifestV2, contentRootV2, proofContextV2, signReleaseManifestV2, type ReleaseManifestV2 } from "@/lib/reasoning/proof-v2";
import { ProofVerificationDrawer } from "./ProofVerificationDrawer";

const g = argumentGraph();
const toolId = "nsclc-stage3-decision";
const cardId = "siii-pacific";
const context = proofContextV2(g);
const receipt = buildProofBundleV2ForToolCard(g, toolId, cardId, context);
let manifest: ReleaseManifestV2, publicKey: string;
beforeAll(async () => {
  vi.stubGlobal("crypto", webcrypto);
  const keys = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
  publicKey = Buffer.from(await crypto.subtle.exportKey("spki", keys.publicKey)).toString("base64");
  manifest = await signReleaseManifestV2(buildReleaseManifestV2(g, [receipt], context), keys.privateKey, "drawer");
});

// Test fixtures from recorded passages, never a claim of having fetched a live source.
const trace = traceLineage(g, { kind: "tool-card", toolId, cardId }, { context });
const spans = new Map<string, string>();
for (const { data } of walkLineage(trace.root)) {
  const texts = data.kind === "statement" ? [data.text] :
    data.kind === "paper-result" ? [data.sourceSpan.text, data.context?.text] : [];
  for (const text of texts) if (text) spans.set(sha256Hex(text), text);
}
const snapshots = Object.fromEntries(receipt.sourceLocators.map(l => [l.id, spans.get(l.rawSha256)!]));

type Props = ComponentProps<typeof ProofVerificationDrawer>;
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("crypto", webcrypto);
  vi.stubGlobal("fetch", vi.fn());
  root = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function open(props: Props) {
  await act(async () => root.render(h(ProofVerificationDrawer, { publicKey, ...props })));
  const button = document.querySelector("button")!;
  expect(button.getAttribute("aria-expanded")).toBe("false");
  expect(document.querySelector("dl")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
  await act(async () => button.click());
  expect(button.getAttribute("aria-expanded")).toBe("true");
  // Web Crypto completes off the main thread. Flush React after each turn until the actual UI settles.
  const deadline = Date.now() + 5000;
  while (!document.querySelector("dl") && Date.now() < deadline) {
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
  }
  const rows = [...document.querySelectorAll("dt")];
  expect(rows.map(row => row.textContent)).toEqual([
    "Bundle integrity", "Rendering reproduced", "Source matched", "Source still current",
  ]);
  return rows.map(row => row.nextElementSibling!.textContent!);
}

describe("independent card verification", () => {
  it("replays a public card and independently checks each supplied passage and the release", async () => {
    const [integrity, rendering, source, current] = await open({ bundle: receipt, manifest, snapshots });
    expect(integrity).toMatch(/^Valid/);
    expect(rendering).toMatch(/^Reproduced/);
    expect(source).toContain("match the recorded hashes at every locator");
    expect(current).toBe("Current in this release.");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not trust a downloaded manifest without an independently pinned key", async () => {
    const [integrity, rendering, , current] = await open({ bundle: receipt, manifest, publicKey: undefined });
    expect(integrity).toMatch(/^Unverified manifest/);
    expect(rendering).toMatch(/^Reproduced/);
    expect(current).toMatch(/^Unknown/);
  });

  it("rejects a signature made with another key, even with the same key id", async () => {
    const wrong = await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"]);
    const other = await signReleaseManifestV2(manifest, wrong.privateKey, "drawer");
    const [integrity, rendering, , current] = await open({ bundle: receipt, manifest: other });
    expect(integrity).toMatch(/^Invalid/);
    expect(rendering).toMatch(/^Reproduced/);
    expect(current).not.toMatch(/^Current/);
  });

  it("rejects a forged receipt and matching self-digested manifest after a successful replay", async () => {
    const bundle = buildProofBundleV2ForToolCard(g, toolId, "siii-alk", context);
    const quote = bundle.replay.card.quotes.find(q => /\d/.test(q.text))!;
    quote.text = quote.text.replace(/\d/, d => d === "0" ? "1" : "0");
    bundle.replay.card.meaning = "Replacement";
    expect(bundle.replay.caveats.some(c => c.status === "open")).toBe(true);
    bundle.replay.caveats = bundle.replay.caveats.filter(c => c.status !== "open");
    bundle.output.textSha256 = sha256Hex(canonicalJson(bundle.replay.card));
    const projection = replayRendering(bundle)!;
    bundle.rendering = { ...projection.ordered, visibleTextHash: sha256Hex(projection.text) };
    bundle.contentRoot = contentRootV2(bundle);
    // The release builder now refuses this fixture before the drawer can inspect it.
    // Exercise both boundaries, retaining the original signature on the altered download.
    expect(() => buildReleaseManifestV2(g, [bundle], context)).toThrow(/differs from graph reconstruction/);
    const altered = { ...manifest, contentRoots: { [bundle.output.id]: bundle.contentRoot } };
    altered.manifestRoot = sha256Hex(canonicalJson(manifestBody(altered)));
    const [integrity, rendering, , current] = await open({ bundle, manifest: altered });
    expect(integrity).toMatch(/^Invalid/);
    expect(rendering).toMatch(/^Reproduced/);
    expect(current).not.toMatch(/^Current/);
  });

  it.each(["swapped slots", "dropped caveat", "corrupt visible hash"])("flags %s in both verdicts", async fault => {
    const bundle = structuredClone(receipt);
    if (fault === "swapped slots") {
      const slots = bundle.rendering.slotBindings;
      [slots[0], slots[1]] = [slots[1], slots[0]];
    } else if (fault === "dropped caveat") bundle.replay.caveats.pop();
    else bundle.rendering.visibleTextHash = "0".repeat(64);
    const [integrity, rendering] = await open({ bundle, manifest });
    expect(integrity).toMatch(/^Invalid/);
    expect(rendering).toMatch(/^Mismatch/);
  });

  it("flags a stale manifest digest even when the card itself replays", async () => {
    const [integrity, rendering, , current] = await open({
      bundle: receipt, manifest: { ...manifest, manifestRoot: "0".repeat(64) },
    });
    expect(integrity).toMatch(/^Invalid/);
    expect(rendering).toMatch(/^Reproduced/);
    expect(current).toContain("Stale");
  });

  it("rejects a receipt absent from an otherwise valid release", async () => {
    const [integrity, rendering, , current] = await open({
      bundle: receipt, manifest: buildReleaseManifestV2(g, [], context),
    });
    expect(integrity).toMatch(/^Invalid/);
    expect(rendering).toMatch(/^Reproduced/);
    expect(current).toContain("Stale");
  });

  it("distinguishes a restricted passage from evidence of a mismatch", async () => {
    const id = receipt.sourceLocators[0].id;
    const [, , source] = await open({ bundle: receipt, manifest, snapshots: { ...snapshots, [id]: { restricted: true } } });
    expect(source).toBe("Source unavailable for live check");
  });

  it("reports a changed passage independently of the receipt hashes", async () => {
    const id = receipt.sourceLocators[0].id;
    const [integrity, , source] = await open({ bundle: receipt, manifest, snapshots: { ...snapshots, [id]: snapshots[id] + " " } });
    expect(integrity).toMatch(/^Valid/);
    expect(source).toContain("differs");
  });

  it("loads both public files only on click and never infers source access from the receipt", async () => {
    const proofUrl = `/api/v1/reasoning/proofs-v2/cards/${receipt.contentRoot}.json`;
    vi.stubGlobal("fetch", vi.fn(async (url: string) => Response.json(url === proofUrl ? receipt : manifest)));
    const [integrity, , source, current] = await open({ proofUrl });
    expect(vi.mocked(fetch).mock.calls.map(([url]) => url)).toEqual([proofUrl, "/api/v1/reasoning/proofs-v2/manifest.json"]);
    expect(integrity).toMatch(/^Valid/);
    expect(source).toBe("Source unavailable for live check");
    expect(current).toBe("Current in this release.");
    await act(async () => document.querySelector("button")!.click());
    expect(document.querySelector("dl")).toBeNull();
  });

  it("rejects a valid receipt served under another content address", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json(receipt)));
    const [integrity, , , current] = await open({ proofUrl: `/cards/${"0".repeat(64)}.json`, manifest });
    expect(integrity).toMatch(/^Invalid/);
    expect(current).toMatch(/^Unknown/);
  });

  it("does not claim release freshness when the manifest cannot be loaded", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
    const [integrity, rendering, , current] = await open({ bundle: receipt });
    expect(integrity).toContain("Release unavailable");
    expect(rendering).toMatch(/^Reproduced/);
    expect(current).toMatch(/^Unknown/);
  });

  it("keeps even dynamic imports limited to the portable verifier, format and React", () => {
    const code = readFileSync("src/components/ProofVerificationDrawer.tsx", "utf8");
    expect(code).toMatch(/^"use client"/);
    const imports = [...code.matchAll(/(?:from\s+|import\s*\(?\s*|require\s*\(\s*)["']([^"']+)["']/g)].map(m => m[1]);
    expect(imports.sort()).toEqual(["react", "./ProofVerifierLite", "../lib/reasoning/proof-v2-format"].sort());
    expect(code).not.toMatch(/argumentGraph|node:crypto|@\/data\//);
  });
});
