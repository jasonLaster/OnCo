import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { JSDOM } from "jsdom";
import ToolPage from "@/app/tools/[id]/page";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { CLASSIC_DECISION_TOOLS, DECISION_TOOLS, HAND_WRITTEN_DECISION_TOOLS, clientTool } from "@/lib/decision-tools";
import { compiledModelIds } from "@/lib/reasoning/decision-compiler";
import { corpusLineageContext } from "@/lib/reasoning/lineage-export";
import { buildProofBundle, buildProofManifest, type ProofManifest } from "@/lib/reasoning/proof";
import { proofBundleHref, SHORT_ROOT_LENGTH, toolCardProofHandle, toolProofHandles } from "@/lib/reasoning/proof-handle";
import { CardEvidenceProvenance } from "./CardEvidenceProvenance";

/**
 * Proof-carrying decision-aid cards (/tools/<id>/#statements). Each printed card links the proof bundle of exactly
 * that card, by the Merkle root the manifest gives it; the link verifies or it is not printed; a compiled aid's coverage
 * card, which quotes nothing, has no proof to link; and neither the link text nor its address carries an internal id.
 *
 * Named .test.ts rather than .test.tsx: vitest.config.ts includes only *.test.ts, so a .tsx test would never run.
 */

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 300_000);
const router: AppRouterInstance = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), bfcacheId: "static" };
const render = (el: ReactElement) => renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, el));

const HREF = /^\/api\/v1\/reasoning\/proofs\/proofs\/[0-9a-f]{64}\.json$/;
const TEXT = new RegExp(`^Verified proof trace [0-9a-f]{${SHORT_ROOT_LENGTH}}$`);

const g = argumentGraph();
const ctx = corpusLineageContext(g);
const gapTool = DECISION_TOOLS.find(t => t.compiled?.gapCard)!;
const REPLACED = ["tnbc-after-chemotherapy", "lung-early-stage"];
const compiledTool = DECISION_TOOLS.find(t => t.compiled && t.id !== gapTool.id && !REPLACED.includes(t.id) && !HAND_WRITTEN_DECISION_TOOLS.some(h => h.id === t.id))!;
// No classic aid is served any more (Wave 22A compiled the last two). The two compiled last, each from a model built for
// it and lung from three (G4), in the hand-written aids' places; then one with a coverage card and one model-native aid.
const TOOLS = [...REPLACED.map(id => DECISION_TOOLS.find(t => t.id === id)!), gapTool, compiledTool];

type Rendered = { toolId: string; doc: Document; html: string };
let manifest: ProofManifest;
const pages: Rendered[] = [];

/** Every id a leak could show: tool, card, option, model, and each claim, result and statement under the card's proof. */
function internalIds(toolId: string): string[] {
  const tool = DECISION_TOOLS.find(t => t.id === toolId)!;
  const ids = new Set<string>([tool.id, ...tool.cards.map(c => c.id)]);
  // Every model the aid reads: one, or several for an aid compiled from several (G4).
  if (tool.compiled) for (const id of compiledModelIds(tool.compiled)) { ids.add(id); for (const o of decisionModels.find(m => m.id === id)!.options) ids.add(o.id); }
  for (const c of tool.cards) {
    const b = buildProofBundle(g, { kind: "tool-card", toolId, cardId: c.id }, ctx);
    for (const x of [...b.claims, ...b.results, ...b.statements]) ids.add(x.id);
  }
  // A short id ("t1b", "pcr") is an English fragment as often as an id; the ones that identify a record are longer.
  return [...ids].filter(id => id.length >= 6);
}

beforeAll(async () => {
  manifest = buildProofManifest(g, ctx);
  for (const t of TOOLS) {
    const html = render(await ToolPage({ params: Promise.resolve({ id: t.id }) }));
    pages.push({ toolId: t.id, html, doc: new JSDOM(html).window.document });
  }
}, SLOW_MS);

const statements = (p: Rendered) => p.doc.querySelector("#statements")!;
const cardItem = (p: Rendered, cardId: string) => p.doc.getElementById(`card-${cardId}`);

describe("proof-carrying decision-aid cards", () => {
  it("covers the replaced classic aids, now compiled, and compiled aids with and without a coverage card", () => {
    expect(CLASSIC_DECISION_TOOLS).toHaveLength(0);
    expect(TOOLS.map(t => !!t.compiled)).toEqual([true, true, true, true]);
    expect(TOOLS.map(t => t.id)).toEqual([...REPLACED, gapTool.id, compiledTool.id]);
    expect(new Set(TOOLS.map(t => t.id)).size).toBe(4);
    expect(compiledModelIds(TOOLS[1].compiled!)).toEqual(["nsclc-early-local-decision", "nsclc-resected-adjuvant-decision", "nsclc-stage3-decision"]);
    expect(gapTool.cards.some(c => c.id === gapTool.compiled!.gapCard)).toBe(true);
  });

  it("links each card to the proof the manifest names for it, and the link verifies", () => {
    for (const p of pages) {
      const tool = DECISION_TOOLS.find(t => t.id === p.toolId)!;
      let linked = 0;
      for (const c of tool.cards) {
        const handle = toolCardProofHandle(tool.id, c.id);
        const links = [...(cardItem(p, c.id)?.querySelectorAll("a[data-proof-link]") ?? [])];
        if (!handle) { expect(links, `${tool.id}#${c.id}`).toEqual([]); continue; }
        const root = manifest.index.toolCards[`${tool.id}#${c.id}`];
        expect(root, `${tool.id}#${c.id} in the manifest`).toMatch(/^[0-9a-f]{64}$/);
        expect(handle).toEqual({ root, shortRoot: root!.slice(0, SHORT_ROOT_LENGTH), verified: true, href: proofBundleHref(root!) });
        expect(links, `${tool.id}#${c.id}`).toHaveLength(1);
        expect(links[0]!.getAttribute("href")).toBe(`/api/v1/reasoning/proofs/proofs/${root}.json`);
        expect(links[0]!.textContent!.replace(/\s+/g, " ").trim()).toBe(`Verified proof trace ${root!.slice(0, SHORT_ROOT_LENGTH)}`);
        linked++;
      }
      // Only a card that proves nothing goes without a link: here, at most the coverage card.
      expect(linked, p.toolId).toBeGreaterThanOrEqual(tool.cards.length - (tool.compiled?.gapCard ? 1 : 0));
      expect(statements(p).querySelectorAll("a[data-proof-link]")).toHaveLength(linked);
    }
  });

  it("prints no proof link on the coverage card of a compiled aid", () => {
    const gap = gapTool.compiled!.gapCard!;
    expect(toolCardProofHandle(gapTool.id, gap)).toBeNull();
    expect(toolProofHandles(gapTool.id, gapTool.cards.map(c => c.id))[gap]).toBeUndefined();
    const p = pages.find(x => x.toolId === gapTool.id)!;
    const item = cardItem(p, gap);
    expect(item, "the coverage card is printed").not.toBeNull();
    expect(item!.querySelector("a[data-proof-link]")).toBeNull();
    expect(item!.textContent).not.toMatch(/proof trace/i);
  });

  it("shows only a prefix of the root in text, the root alone in the address, and no internal id in either", () => {
    for (const p of pages) {
      const ids = internalIds(p.toolId);
      for (const a of statements(p).querySelectorAll("a[data-proof-link]")) {
        const href = a.getAttribute("href")!, text = a.textContent!.replace(/\s+/g, " ").trim(), title = a.getAttribute("title") ?? "";
        expect(href).toMatch(HREF);
        expect(text).toMatch(TEXT);
        // The paragraph the link sits in, not only the link.
        const around = a.parentElement!.textContent!;
        for (const id of ids) for (const s of [href, text, title, around]) expect(s.includes(id), `${p.toolId}: "${id}" in "${s}"`).toBe(false);
      }
    }
  });

  it("keeps the proof on the server: the interactive view gets no handle and no client file reaches the hashing", () => {
    for (const p of pages) {
      const tool = DECISION_TOOLS.find(t => t.id === p.toolId)!;
      const roots = Object.values(toolProofHandles(tool.id, tool.cards.map(c => c.id))).map(h => h.root);
      // What crosses to the browser for the interactive part carries no root.
      const props = JSON.stringify(clientTool(tool));
      for (const r of roots) expect(props.includes(r), `${tool.id}: root in client props`).toBe(false);
      // The interactive view's own cards (no proof passed) print no proof link.
      const interactive = [...p.doc.querySelectorAll("a[data-proof-link]")].filter(a => !statements(p).contains(a));
      expect(interactive, p.toolId).toEqual([]);
    }
    // The card component imports the handle's type only; no "use client" file reaches proof-handle.ts or proof.ts.
    const src = readFileSync("src/components/CardEvidenceProvenance.tsx", "utf8");
    expect(src).toMatch(/^import type \{ ProofHandle \} from "@\/lib\/reasoning\/proof-handle";$/m);
    const bad = clientFiles().flatMap(c => [...reach(c)].filter(f => /src\/lib\/reasoning\/proof(-handle)?\.ts$/.test(f)).map(f => `${c} reaches ${f}`));
    expect(bad, bad.join("\n")).toEqual([]);
  });

  it("renders no link for a handle that did not verify, and the helper refuses to make one", () => {
    const html = render(createElement(CardEvidenceProvenance, { proof: { root: "0".repeat(64), shortRoot: "0".repeat(12), verified: false, href: proofBundleHref("0".repeat(64)) } }));
    expect(html).not.toContain("data-proof-link");
    expect(() => toolCardProofHandle(TOOLS[0]!.id, "no-such-card")).toThrow(/no card/);
  });
}, SLOW_MS);

// ---------------------------------------------------------------------------------------------------------------------
// The static import graph of client components, as src/lib/client-bundle.test.ts walks it: `import type` and dynamic
// import() are not followed, because neither ships the module.

const IMPORT = /^\s*(?:import|export)\s+(?!type\b)(?:[^;]*?\bfrom\s+)?["']([^"']+)["']/gm;
const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const resolveSpec = (spec: string, from: string): string | null => {
  const base = spec.startsWith("@/") ? join("src", spec.slice(2)) : spec.startsWith(".") ? normalize(join(dirname(from), spec)) : null;
  if (!base) return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
};
const depsCache = new Map<string, string[]>();
const deps = (f: string): string[] => {
  let d = depsCache.get(f);
  if (!d) { d = f.endsWith(".json") ? [] : [...readFileSync(f, "utf8").matchAll(IMPORT)].map(m => resolveSpec(m[1]!, f)).filter((x): x is string => !!x); depsCache.set(f, d); }
  return d;
};
function reach(start: string): Set<string> {
  const seen = new Set<string>(); const stack = [start];
  while (stack.length) { const f = stack.pop()!; if (seen.has(f)) continue; seen.add(f); stack.push(...deps(f)); }
  return seen;
}
const clientFiles = () => walk("src").filter(f => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && /^\s*["']use client["']/.test(readFileSync(f, "utf8").slice(0, 200)));
