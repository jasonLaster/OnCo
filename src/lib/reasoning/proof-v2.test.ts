import { beforeAll, describe, expect, it } from "vitest";
import { verifyProofBundleLite } from "@/lib/reasoning/proof-verifier-lite";
import { argumentData, argumentGraph } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { ArgumentGraph } from "./argument";
import { diffReleaseImpacts, impactOfClaimChange, impactOfRegulatoryChange, impactOfResultChange, traceRegulatoryWithdrawal } from "./impact";
import { traceLineage, walkLineage } from "./lineage";
import { manifestBody, replayRendering } from "./proof-v2-format";
import { canonicalJson, sha256Hex } from "./proof";
import {
  buildProofBundleV2ForToolCard, buildReleaseManifestV2, contentRootV2, proofContextV2, signReleaseManifestV2, verifyProofBundleV2,
  type ProofBundleV2, type ReleaseManifestV2, type SourceSnapshots, type TrustedPublicKey,
} from "./proof-v2";

const g = argumentGraph();
const toolId = "nsclc-stage3-decision";
const cardId = "siii-pacific";
const tool = DECISION_TOOLS.find(t => t.id === toolId)!;
const receipt = buildProofBundleV2ForToolCard(g, toolId, cardId);
let keys: CryptoKeyPair, publicKey: JsonWebKey, manifest: ReleaseManifestV2;
const sign = (m: ReleaseManifestV2) => signReleaseManifestV2(m, keys.privateKey, "release-test");
beforeAll(async () => {
  keys = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
  publicKey = await crypto.subtle.exportKey("jwk", keys.publicKey);
  manifest = await sign(buildReleaseManifestV2(g, [receipt]));
});
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Every assertion on a verdict exercises both the server and the public JSON verifier. */
async function check(b: ProofBundleV2, m?: ReleaseManifestV2, sources?: SourceSnapshots, key: TrustedPublicKey | null = m ? publicKey : null) {
  const server = await verifyProofBundleV2(b, m, sources, key ?? undefined);
  expect(await verifyProofBundleLite(copy(b), m && copy(m), sources, key ?? undefined)).toEqual(server);
  return server;
}

function editClaim(id: string) {
  const claims = argumentData.claims.map(c => c.id === id ? { ...c, statement: c.statement + " [test edit]" } : c);
  return new ArgumentGraph({ ...argumentData, claims }, g.results, { cancerParents: g.cancerParents });
}

describe("ProofBundle v2 ordered public replay", () => {
  it("replays every served tool card and agrees with Web Crypto across the whole release", async () => {
    const bundles = DECISION_TOOLS.flatMap(t => t.cards.map(c => buildProofBundleV2ForToolCard(g, t.id, c.id)));
    const release = await sign(buildReleaseManifestV2(g, bundles));
    for (const b of bundles) {
      const result = await check(b, release);
      expect(result, b.output.id).toMatchObject({ bundleIntegrity: "valid", renderingReproduced: "reproduced" });
    }
    const locators = bundles.flatMap(b => b.sourceLocators);
    const slots = bundles.flatMap(b => b.rendering.slotBindings);
    const undated = locators.filter(l => !l.checkedOn);
    console.info("v2 receipts reproduced", bundles.length, "locators", locators.length,
      "undated", undated.length, "unique undated", new Set(undated.map(l => l.id)).size,
      "bound slots", slots.filter(s => s.resultId).length);
    const label = "fda-keytruda-label-2026-10-16";
    const forward = bundles.filter(b => Object.hasOwn(b.dependencies, `regulatory:${label}`)).map(b => b.output.id);
    expect(traceRegulatoryWithdrawal(label, g, DECISION_TOOLS).cardIds).toEqual(expect.arrayContaining(forward));
    for (const b of bundles) for (const s of b.rendering.slotBindings)
      if (s.resultId) expect(b.results.some(r => r.id === s.resultId)).toBe(true);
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

  it("accepts DER SPKI and JWK only from the auditor and distinguishes unverified releases", async () => {
    const spki = await crypto.subtle.exportKey("spki", keys.publicKey);
    expect((await check(receipt, manifest, {}, spki)).bundleIntegrity).toBe("valid");
    expect(await check(receipt, manifest, {}, null)).toMatchObject({ bundleIntegrity: "unverified-manifest", sourceCurrent: "unknown" });
    expect(await check(receipt)).toMatchObject({ bundleIntegrity: "unverified-manifest", sourceCurrent: "unknown" });
    const wrong = await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"]);
    const impostor = await signReleaseManifestV2(manifest, wrong.privateKey, manifest.signature!.keyId);
    for (const m of [impostor, { ...manifest, signature: undefined },
      { ...manifest, signature: { ...manifest.signature!, keyId: "substituted" } },
      { ...manifest, signature: { ...manifest.signature!, value: "bad signature" } }])
      expect(await check(receipt, m)).toMatchObject({ bundleIntegrity: "invalid", sourceCurrent: "unknown" });
    expect((await check(receipt, undefined, {}, publicKey)).bundleIntegrity).toBe("invalid");
  });

  it("rejects a changed quote digit, meaning and omitted doubt even after rebuilding every public digest", async () => {
    const b = buildProofBundleV2ForToolCard(g, toolId, "siii-alk");
    const original = await sign(buildReleaseManifestV2(g, [b]));
    const quote = b.replay.card.quotes.find(q => /\d/.test(q.text))!;
    quote.text = quote.text.replace(/\d/, d => d === "9" ? "8" : "9");
    b.replay.card.meaning = "Substituted meaning";
    const doubt = b.replay.caveats.find(c => c.status === "open")!;
    b.replay.caveats = b.replay.caveats.filter(c => c.id !== doubt.id);
    b.output.textSha256 = sha256Hex(canonicalJson(b.replay.card));
    const replay = replayRendering(b)!;
    b.rendering = { ...replay.ordered, visibleTextHash: sha256Hex(replay.text) };
    b.contentRoot = contentRootV2(b);
    expect(() => buildReleaseManifestV2(g, [b])).toThrow(/graph reconstruction/);
    // A forger can still assemble a self-consistent public manifest without the release builder.
    const forged = { ...original, signature: undefined, contentRoots: { [b.output.id]: b.contentRoot } };
    forged.manifestRoot = sha256Hex(canonicalJson(manifestBody(forged)));
    expect(await check(b, forged, {}, null)).toMatchObject({ bundleIntegrity: "unverified-manifest", renderingReproduced: "reproduced" });
    for (const signature of [undefined, original.signature])
      expect(await check(b, { ...forged, signature })).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "reproduced", sourceCurrent: "unknown" });
  });

  it("rejects a rehashed claim with an open defeater removed before signing, and signs a fresh reconstruction", async () => {
    const build = () => buildProofBundleV2ForToolCard(g, toolId, "siii-alk");
    const altered = build();
    const claim = altered.claims.find(c => c.openDefeaters.length)!;
    expect(claim.openDefeaters.pop()).toBeTruthy();
    altered.contentRoot = contentRootV2(altered);
    expect(() => buildReleaseManifestV2(g, [receipt, altered])).toThrow(/graph reconstruction/);

    const honest = build();
    expect(honest.contentRoot).not.toBe(altered.contentRoot);
    const release = await sign(buildReleaseManifestV2(g, [honest]));
    expect(await check(honest, release)).toMatchObject({ bundleIntegrity: "valid", renderingReproduced: "reproduced" });
    expect((await check(altered, release)).bundleIntegrity).toBe("invalid");
  });

  it("binds compiler, projection, safety and source versions even after a fresh self-digest", async () => {
    for (const field of ["compilerVersion", "projectionVersion", "safetyRulePackSha256", "sourceInventorySha256"] as const) {
      const m = copy(manifest);
      expect(m[field]).toBeTruthy();
      m[field] = "a".repeat(64);
      m.manifestRoot = sha256Hex(canonicalJson(manifestBody(m)));
      expect((await check(receipt, m)).bundleIntegrity).toBe("invalid");
    }
  });

  it("binds a quote's actual result cells and keeps record check dates distinct from span matches", async () => {
    const b = copy(receipt);
    const slot = b.rendering.slotBindings.find(s => s.value === "19.8%")!;
    expect(slot).toMatchObject({ resultId: "siii-pacific-symptomatic", resultField: "groups.0.percent",
      group: "Durvalumab", unit: "%", timePoint: "During study treatment and safety follow-up" });
    expect(b.sourceLocators.find(l => l.id === "result:siii-pacific-symptomatic:source"))
      .toMatchObject({ checkedOn: "2026-12-11", checkScope: "paper" });
    expect(b.rendering.slotBindings.filter(s => s.field.endsWith(".source")).every(s => !s.resultId)).toBe(true);
    slot.group = "Placebo";
    expect(await check(b, manifest)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "mismatch" });
  });

  it("never borrows a paper or trial date for an unchecked edited span", () => {
    const id = "siii-pacific-symptomatic";
    const results = new Map(g.results);
    const edited = copy(results.get(id)!);
    edited.result.source.text += " [edited]";
    results.set(id, edited);
    const changed = new ArgumentGraph(argumentData, results, { cancerParents: g.cancerParents });
    const b = buildProofBundleV2ForToolCard(changed, toolId, cardId);
    expect(b.sourceLocators.find(l => l.id === `result:${id}:source`)?.checkedOn).toBeNull();
  });

  it("detects a swapped denominator, even after someone recomputes the Merkle root", async () => {
    const b = copy(receipt);
    const slots = b.rendering.slotBindings;
    const a = slots.find(s => s.value === "475")!, z = slots.find(s => s.value === "234")!;
    [a.value, z.value] = [z.value, a.value];
    expect(await check(b)).toMatchObject({ bundleIntegrity: "invalid", renderingReproduced: "mismatch" });
    b.contentRoot = contentRootV2(b);
    expect(await check(b)).toMatchObject({ bundleIntegrity: "unverified-manifest", renderingReproduced: "mismatch" });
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
    expect(() => buildReleaseManifestV2(g, [b])).toThrow(/graph reconstruction/);
    expect((await check(b, manifest)).bundleIntegrity).toBe("invalid");
  });

  it("rejects a stale receipt under a newer graph while preserving its root across an unrelated cancer edit", async () => {
    const other = argumentData.claims.find(c => c.situation.cancer === "breast-cancer");
    const edited = editClaim(other!.id);
    const next = buildProofBundleV2ForToolCard(edited, toolId, cardId);
    expect(next.graphSha256).not.toBe(receipt.graphSha256);
    expect(next.contentRoot).toBe(receipt.contentRoot);
    const newer = await sign(buildReleaseManifestV2(edited, [next]));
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
        .toMatchObject({ bundleIntegrity: "valid", sourceMatched: "mismatch", sourceCurrent: "current-with-passage-mismatch" });
    }
  });

  it("recognises a new cut without mistaking an earlier historical dependency for a current citation", async () => {
    const results = new Map(g.results);
    const old = results.get("siii-low-os")!;
    if (old.result.kind !== "relative-effect") throw new Error("Expected a relative effect");
    results.set("test-cut", { ...old, result: { ...old.result, id: "test-cut", supersedes: "siii-low-os" } });
    const newer = new ArgumentGraph(argumentData, results, { cancerParents: g.cancerParents });
    const release = await sign(buildReleaseManifestV2(newer, []));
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
    expect(impact.resultIds).toEqual(expect.arrayContaining(["siii-low-os", "siii-low-os-intermediate"]));
    expect(impact.bindingIds).toEqual(impact.resultIds);
    expect(impact.claimIds).toContain("siii-low-os");
    expect(impact.defeaterIds).toContain("siii-low-limit");
    expect(impact.optionIds).toContain(`${toolId}/${cardId}`);
    expect(impact.cardIds).toEqual(["lung-early-stage#chemoradiotherapy-then-durvalumab", `${toolId}#siii-low`, receipt.output.id]);
    expect(impact.contentRoots[receipt.output.id]).toBe(receipt.contentRoot);
    const byResult = impactOfResultChange(g, DECISION_TOOLS, "siii-low-os-intermediate");
    expect(byResult.resultIds).toEqual(["siii-low-os", "siii-low-os-intermediate"]);
    expect(byResult.bindingIds).toEqual(byResult.resultIds);
    expect(byResult.cardIds).toEqual(impact.cardIds);
    expect(byResult.contentRoots).toEqual(impact.contentRoots);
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

  it("simulates KEYTRUDA withdrawal through all declared and transitively affected cards and routes", () => {
    const id = "fda-keytruda-label-2026-10-16";
    const record = REGULATORY_RECORDS.find(r => r.id === id)!;
    const impact = traceRegulatoryWithdrawal(id, g, DECISION_TOOLS);
    expect(impact.claimIds).toEqual(expect.arrayContaining(record.affectedClaims));
    expect(impact.cardIds).toEqual(expect.arrayContaining(record.affectedToolCards));
    expect(impact.optionIds).toContain("gyn-endometrial-decision/gyn-gy018-p");
    expect(impact.cardIds).toContain("gyn-endometrial-decision#gyn-gy018-p");
    expect(impact.claimIds).toContain("kn522-fatal-sepsis-with-mi");
    expect(impact.cardIds.length).toBeGreaterThan(record.affectedToolCards.length);
    expect(Object.keys(impact.contentRoots)).toEqual(impact.cardIds);
    expect(impact.routes).toEqual(expect.arrayContaining(["/drugs/pembrolizumab/", "/cancers/hodgkin-lymphoma/",
      ...impact.cardIds.map(card => `/tools/${card.split("#")[0]}/`)]));
    expect(impact.routes).toEqual([...new Set(impact.routes)].sort());
    expect(impact.regulatoryIds).not.toContain("ema-keytruda-epar");
    expect(record.status).toBe("active-label");
    expect(() => traceRegulatoryWithdrawal("missing", g, DECISION_TOOLS)).toThrow(/Unknown regulatory/);
    console.info("KEYTRUDA simulated withdrawal", impact.claimIds.length, "claims", impact.optionIds.length,
      "options", impact.cardIds.length, "cards", impact.routes.length, "routes");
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
