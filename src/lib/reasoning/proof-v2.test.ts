import { describe, expect, it } from "vitest";
import { verifyProofBundleLite } from "@/components/ProofVerifierLite";
import { argumentData, argumentGraph } from "@/data/reasoning";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { ArgumentGraph } from "./argument";
import { diffReleaseImpacts, impactOfClaimChange, impactOfRegulatoryChange, impactOfResultChange } from "./impact";
import { traceLineage, walkLineage } from "./lineage";
import { sha256Hex } from "./proof";
import {
  buildProofBundleV2ForToolCard, buildReleaseManifestV2, contentRootV2, proofContextV2, verifyProofBundleV2,
  type ProofBundleV2, type ReleaseManifestV2, type SourceSnapshots,
} from "./proof-v2";

const g = argumentGraph();
const toolId = "nsclc-stage3-decision";
const cardId = "siii-pacific";
const tool = DECISION_TOOLS.find(t => t.id === toolId)!;
const receipt = buildProofBundleV2ForToolCard(g, toolId, cardId);
const manifest = buildReleaseManifestV2(g, [receipt]);
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Every assertion on a verdict exercises both the server and the public JSON verifier. */
async function check(b: ProofBundleV2, m?: ReleaseManifestV2, sources?: SourceSnapshots) {
  const server = verifyProofBundleV2(b, m, sources);
  expect(await verifyProofBundleLite(copy(b), m && copy(m), sources)).toEqual(server);
  return server;
}

function editClaim(id: string) {
  const claims = argumentData.claims.map(c => c.id === id ? { ...c, statement: c.statement + " [test edit]" } : c);
  return new ArgumentGraph({ ...argumentData, claims }, g.results, { cancerParents: g.cancerParents });
}

describe("ProofBundle v2 ordered public replay", () => {
  it("replays every served tool card and agrees with Web Crypto across the whole release", async () => {
    const bundles = DECISION_TOOLS.flatMap(t => t.cards.map(c => buildProofBundleV2ForToolCard(g, t.id, c.id)));
    const release = buildReleaseManifestV2(g, bundles);
    for (const b of bundles) {
      const result = await check(b, release);
      expect(result, b.output.id).toMatchObject({ bundleIntegrity: "valid", renderingReproduced: "reproduced" });
    }
    console.info("v2 receipts reproduced", bundles.length);
  }, Number(process.env.SLOW_TEST_MS ?? 300_000));

  it("checks integrity and reproduces the witness without pretending to have any external passages", async () => {
    expect(await check(receipt, manifest)).toEqual({
      bundleIntegrity: "valid", renderingReproduced: "reproduced", sourceMatched: "source-unavailable", sourceCurrent: "current",
    });
    expect((await check(receipt)).sourceCurrent).toBe("unknown");
    expect(receipt.sourceLocators).toContainEqual(expect.objectContaining({
      pmid: "38455595", pmcid: "PMC10918565", doi: expect.any(String), section: "full-text", location: "Results",
    }));
    expect(receipt.sourceLocators.some(l => l.url.includes("nice.org.uk") && l.checkedOn)).toBe(true);
  });

  it("detects a swapped denominator, even after someone recomputes the Merkle root", async () => {
    const b = copy(receipt);
    const slots = b.rendering.slotBindings;
    const a = slots.find(s => s.value === "475")!, z = slots.find(s => s.value === "234")!;
    [a.value, z.value] = [z.value, a.value];
    expect(await check(b)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "mismatch" });
    b.contentRoot = contentRootV2(b);
    expect(await check(b)).toMatchObject({ bundleIntegrity: "valid", renderingReproduced: "mismatch" });
    expect((await check(b, manifest)).bundleIntegrity).toBe("invalid");
  });

  it("detects omitted residual and open objections separately from missing v1 leaves", async () => {
    for (const [id, status] of [[cardId, "residual"], ["siii-alk", "open"]]) {
      const b = buildProofBundleV2ForToolCard(g, toolId, id);
      const objection = b.replay.caveats.find(c => c.status === status)!;
      b.replay.caveats = b.replay.caveats.filter(c => c.id !== objection.id);
      expect(await check(b)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "mismatch" });
    }
    const b = copy(receipt);
    b.results.pop();
    expect((await check(b)).bundleIntegrity).toBe("invalid");
  });

  it("detects reordered cards and caveats, altered text and locale", async () => {
    expect(receipt.rendering.cardIds.length).toBeGreaterThan(1);
    expect(receipt.rendering.caveatIds.length).toBeGreaterThan(1);
    for (const key of ["cardIds", "caveatIds"] as const) {
      const b = copy(receipt);
      b.rendering[key].reverse();
      expect(contentRootV2(b)).not.toBe(receipt.contentRoot);
      expect(await check(b)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "mismatch" });
    }
    const b = copy(receipt);
    b.replay.card.meaning += "!";
    expect(await check(b)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "mismatch" });
    const translated = copy(receipt);
    Object.assign(translated.rendering, { locale: "fr" });
    expect((await check(translated)).bundleIntegrity).toBe("invalid");
  });

  it("commits unexercised branch predicates even when the witness still produces exactly the same answer", async () => {
    const b = copy(receipt);
    const { logic, inputs } = b.replay.branchPredicates;
    if (logic.kind !== "program") throw new Error("Expected a compiled rule");
    const unused = inputs[0].options.findIndex(o => o.value !== b.replay.witness[inputs[0].id]);
    expect(unused).toBeGreaterThanOrEqual(0);
    const branch = logic.options[0].branches[0];
    branch.rel = branch.rel.slice(0, unused) + (branch.rel[unused] === "d" ? "m" : "d") + branch.rel.slice(unused + 1);
    expect(await check(b)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "reproduced" });
    b.contentRoot = contentRootV2(b);
    expect(b.contentRoot).not.toBe(receipt.contentRoot);
    const newer = buildReleaseManifestV2(g, [b]);
    expect((await check(receipt, newer)).bundleIntegrity).toBe("invalid");
    expect((await check(b, newer)).bundleIntegrity).toBe("valid");
  });

  it("rejects a stale receipt under a newer graph while preserving its root across an unrelated cancer edit", async () => {
    const other = argumentData.claims.find(c => c.situation.cancer === "breast-cancer");
    const edited = editClaim(other!.id);
    const next = buildProofBundleV2ForToolCard(edited, toolId, cardId);
    expect(next.graphSha256).not.toBe(receipt.graphSha256);
    expect(next.contentRoot).toBe(receipt.contentRoot);
    const newer = buildReleaseManifestV2(edited, [next]);
    expect(newer.manifestRoot).not.toBe(manifest.manifestRoot);
    expect((await check(receipt, newer)).bundleIntegrity).toBe("invalid");
    expect((await check(next, newer)).bundleIntegrity).toBe("valid");
    expect((await check(next, { ...newer, manifestRoot: manifest.manifestRoot })).bundleIntegrity).toBe("invalid");
    expect(diffReleaseImpacts(manifest, newer, []).matches).toBe(true);
  });

  it("distinguishes missing, restricted, changed and matching raw spans and clauses", async () => {
    // Simulate auditor snapshots with fixture bytes. These tests do not check a live publication.
    const trace = traceLineage(g, { kind: "tool-card", toolId, cardId }, { context: proofContextV2(g) });
    const spans = new Map<string, string>();
    for (const { data } of walkLineage(trace.root)) {
      const texts = data.kind === "statement" ? [data.text] : data.kind === "paper-result" ? [data.sourceSpan.text, data.context?.text] : [];
      for (const text of texts) if (text) spans.set(sha256Hex(text), text);
    }
    const snapshots = Object.fromEntries(receipt.sourceLocators.map(l => [l.id, spans.get(l.rawSha256)!]));
    expect((await check(receipt, manifest, snapshots)).sourceMatched).toBe("matched");
    for (const kind of ["statement:", "result:"]) {
      const id = receipt.sourceLocators.find(l => l.id.startsWith(kind))!.id;
      expect((await check(receipt, manifest, { ...snapshots, [id]: { restricted: true } })).sourceMatched).toBe("source-unavailable");
      expect(await check(receipt, manifest, { ...snapshots, [id]: snapshots[id] + " " }))
        .toMatchObject({ bundleIntegrity: "valid", sourceMatched: "mismatch" });
    }
  });

  it("recognises a new cut without mistaking an earlier historical dependency for a current citation", async () => {
    const results = new Map(g.results);
    const old = results.get("siii-low-os")!;
    if (old.result.kind !== "relative-effect") throw new Error("Expected a relative effect");
    results.set("test-cut", { ...old, result: { ...old.result, id: "test-cut", supersedes: "siii-low-os" } });
    const newer = new ArgumentGraph(argumentData, results, { cancerParents: g.cancerParents });
    const release = buildReleaseManifestV2(newer, []);
    expect(await check(receipt, release)).toMatchObject({ bundleIntegrity: "invalid", sourceCurrent: "superseded" });
  });

  it("fails closed for malformed JSON and preserves v1 set semantics without accepting duplicates", async () => {
    expect(await check({} as ProofBundleV2)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "not-checked" });
    const b = copy(receipt);
    b.claims.reverse();
    expect((await check(b, manifest)).bundleIntegrity).toBe("valid");
    b.claims.push(b.claims[0]);
    expect((await check(b)).bundleIntegrity).toBe("invalid");
  });
});

describe("reverse dependencies and release deltas", () => {
  it("traces PACIFIC through a superseding result, its binding, objection, options and the exact affected receipts", () => {
    const impact = impactOfResultChange(g, DECISION_TOOLS, "32209338");
    console.info("PACIFIC impact", JSON.stringify(impact));
    expect(impact.resultIds).toEqual(["siii-low-os", "siii-low-os-intermediate"]);
    expect(impact.bindingIds).toEqual(impact.resultIds);
    expect(impact.claimIds).toContain("siii-low-os");
    expect(impact.defeaterIds).toContain("siii-low-limit");
    expect(impact.optionIds).toContain(`${toolId}/${cardId}`);
    expect(impact.cardIds).toEqual(["lung-early-stage#chemoradiotherapy-then-durvalumab", `${toolId}#siii-low`, receipt.output.id]);
    expect(impact.contentRoots[receipt.output.id]).toBe(receipt.contentRoot);
    expect(impactOfResultChange(g, DECISION_TOOLS, "siii-low-os-intermediate")).toEqual(impact);
    const corrected = new Map(g.results);
    const previous = copy(corrected.get("siii-low-os-intermediate")!);
    previous.result.source.text += " ";
    corrected.set("siii-low-os-intermediate", previous);
    const revised = new ArgumentGraph(argumentData, corrected, { cancerParents: g.cancerParents });
    for (const id of impact.cardIds) {
      const [aid, card] = id.split("#");
      expect(buildProofBundleV2ForToolCard(revised, aid, card).contentRoot).not.toBe(impact.contentRoots[id]);
    }
    const edited = editClaim("siii-low-os");
    const scoped = impactOfClaimChange(g, [tool], "siii-low-os");
    const release = (graph: ArgumentGraph) => buildReleaseManifestV2(graph, tool.cards.map(c => buildProofBundleV2ForToolCard(graph, toolId, c.id)));
    const before = release(g), after = release(edited);
    expect(diffReleaseImpacts(before, after, scoped.cardIds)).toMatchObject({ matches: true, changed: scoped.cardIds });
    expect(diffReleaseImpacts(before, after, ["absent"])).toMatchObject({
      matches: false, missedPredicted: ["absent"], unexpectedChanged: scoped.cardIds,
    });
    expect(diffReleaseImpacts(manifest, buildReleaseManifestV2(g, []), [receipt.output.id]).changes)
      .toEqual([{ id: receipt.output.id, before: receipt.contentRoot, after: null }]);
  });

  it("walks transitive premises and defeater bases even when a premise does not appear in a model", () => {
    const original = g.claims.get("siii-low-os")!;
    const extra = ["first", "second", "basis"].map(id => ({ ...original, id, premises: id === "second" ? ["first"] : [] }));
    const claims = [...argumentData.claims.map(c => c === original ? { ...c, premises: ["second"] } : c), ...extra];
    const defeaters = [...argumentData.defeaters, {
      id: "test-objection", target: { claim: original.id }, kind: "undercutting" as const, status: "open" as const,
      basis: { claim: "basis" }, statement: "Test objection",
    }];
    const edited = new ArgumentGraph({ ...argumentData, claims, defeaters }, g.results, { cancerParents: g.cancerParents });
    const dependency = impactOfClaimChange(edited, [tool], "first");
    expect(dependency.claimIds).toEqual(expect.arrayContaining(["first", "second", original.id]));
    expect(dependency.cardIds).toContain(receipt.output.id);
    expect(impactOfClaimChange(edited, [tool], "basis").cardIds).toContain(receipt.output.id);
  });

  it("keeps TA798 limited to its recorded access claim and follows the NG122 revision to PACIFIC", () => {
    const access = impactOfRegulatoryChange(g, DECISION_TOOLS, "nice-ta798");
    expect(access.regulatoryIds).toEqual(["nice-ta798-2022-06-22"]);
    expect(access.claimIds).toContain("nsclc3-nice-ta798-access");
    expect(access.cardIds).toEqual([]);
    const guidance = impactOfRegulatoryChange(g, [tool], "nice-ng122-2019-03");
    expect(guidance.regulatoryIds).toContain("nice-ng122-2024-03");
    expect(guidance.claimIds).toContain("nsclc-ng122-durvalumab-after-chemoradiotherapy");
    expect(guidance.cardIds).toContain(receipt.output.id);
  });
});
