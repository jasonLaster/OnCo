import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { argumentData, argumentGraph, citableResults, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { ArgumentGraph, type ArgumentData, type CitedResult } from "./argument";
import { buildLineageContext } from "./lineage";
import { corpusLineageContext, lineageCorpus } from "./lineage-export";
import {
  buildAllProofBundles, buildProofManifest, canonicalJson, claimProofRoots, computeGraphSha256, crossCheckManifest, merkleRoot, proofLeaves, proofOutputId,
  proofTargetOf, sha256Hex, verifyProofBundle, type ProofBundle,
} from "./proof";
import { hashStatement } from "./statements";
import { checkLedger, findSpan, LEDGER_PATH, parsePubmedXml, pilotPmids, type Ledger } from "../../../scripts/reasoning/verify-spans";

/**
 * Proof bundles: every claim, decision option, claim-backed model input and tool card carries a Merkle-rooted receipt
 * of what it rests on, and the receipt checks against the graph's raw text. A failure here is an output whose proof
 * does not verify, or a tampered proof that does.
 */
const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 300_000);
const g = argumentGraph();
const ctx = corpusLineageContext(g);
const corpus = lineageCorpus();
const all = buildAllProofBundles(g, ctx);
const every = [...all.claims, ...all.options, ...all.inputs, ...all.toolCards];

/** Flip one hex character of a hash at `i`. */
const flip = (h: string, i = 0) => `${h.slice(0, i)}${h[i] === "0" ? "1" : "0"}${h.slice(i + 1)}`;
const clone = (b: ProofBundle): ProofBundle => JSON.parse(JSON.stringify(b));
const codes = (errors: string[]) => [...new Set(errors.map(e => e.slice(0, e.indexOf(":"))))].sort();
/** Re-fold the root after a tamper, so only the graph can catch it. */
const reseal = (b: ProofBundle): ProofBundle => ({ ...b, merkleRoot: merkleRoot(proofLeaves(b)) });

/** A graph rebuilt from edited data, with its own context: the statement registry is rebuilt from the edited quotes. */
function edited(edit: (d: ArgumentData, results: Map<string, CitedResult>) => void) {
  const d: ArgumentData = JSON.parse(JSON.stringify({ claims: [...g.claims.values()], defeaters: g.defeaters, bindings: [...g.bindings.values()], cohorts: [...g.cohorts.values()], consumers: g.consumers, inputs: g.inputs }));
  const results = new Map(g.results);
  edit(d, results);
  const eg = new ArgumentGraph(d, results, { cancerParents: g.cancerParents });
  return { eg, ectx: buildLineageContext(eg, { models: decisionModels, tools: DECISION_TOOLS, corpus, regulatory: REGULATORY_RECORDS }) };
}

describe("proof: hashing primitives", () => {
  it("hashes with SHA-256", () => {
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("writes canonical JSON: sorted keys, no undefined, Maps and Sets in order, round-trips through JSON.parse", () => {
    expect(canonicalJson({ b: 1, a: [2, { d: undefined, c: "x" }] })).toBe('{"a":[2,{"c":"x"}],"b":1}');
    expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 }));
    expect(canonicalJson(new Map([["z", 1], ["a", 2]]))).toBe('{"a":2,"z":1}');
    expect(canonicalJson(new Set(["b", "a"]))).toBe('["a","b"]');
    expect(canonicalJson([undefined, null, 0.1, "é\n"])).toBe('[null,null,0.1,"é\\n"]');
    const claim = g.claims.values().next().value!;
    expect(JSON.parse(canonicalJson(claim))).toEqual(JSON.parse(JSON.stringify(claim)));
  });

  it("folds a Merkle root that ignores leaf order and changes with any leaf", () => {
    const leaves = ["a", "b", "c", "d", "e"].map(sha256Hex);
    const root = merkleRoot(leaves);
    expect(merkleRoot([...leaves].reverse())).toBe(root);
    expect(merkleRoot([...leaves, leaves[0]!])).toBe(root);
    for (let i = 0; i < leaves.length; i++) expect(merkleRoot(leaves.map((l, j) => (j === i ? flip(l, 5) : l)))).not.toBe(root);
    expect(merkleRoot([leaves[0]!])).toBe(leaves[0]);
    expect(merkleRoot([])).toBe(sha256Hex("empty"));
  });
});

describe("proof: the graph's content hash", () => {
  it("is deterministic, ignores listing order, and moves with any edit", () => {
    const sha = computeGraphSha256(g);
    expect(sha).toMatch(/^[0-9a-f]{64}$/);
    expect(computeGraphSha256(g)).toBe(sha);
    // A fresh graph from the same data, its records listed in reverse, hashes the same.
    const fresh = new ArgumentGraph(
      { ...argumentData, claims: [...argumentData.claims].reverse(), defeaters: [...argumentData.defeaters].reverse(), inputs: [...argumentData.inputs].reverse() },
      new Map([...citableResults()].reverse()), { cancerParents: g.cancerParents },
    );
    expect(computeGraphSha256(fresh)).toBe(sha);
    const { eg } = edited(d => { d.claims[0] = { ...d.claims[0]!, statement: `${d.claims[0]!.statement} ` }; });
    expect(computeGraphSha256(eg)).not.toBe(sha);
  }, SLOW_MS);
});

describe("proof: every output of the corpus carries a verified proof", () => {
  it("builds a bundle for every claim, option, claim-backed input and tool card", () => {
    expect(all.claims.length).toBe(g.claims.size);
    expect(all.claims.length).toBeGreaterThanOrEqual(1485);
    expect(all.options.length).toBe(decisionModels.reduce((n, m) => n + m.options.length, 0));
    expect(all.options.length).toBeGreaterThanOrEqual(370);
    expect(all.inputs.length).toBe(g.inputs.filter(i => i.basis === "claim").length);
    expect(all.inputs.length).toBeGreaterThanOrEqual(788);
    expect(all.toolCards.length).toBe(DECISION_TOOLS.reduce((n, t) => n + t.cards.length, 0));
    expect(all.toolCards.length).toBeGreaterThanOrEqual(400);
    // Each root names one output: no two outputs share a proof file.
    expect(new Set(every.map(b => b.merkleRoot)).size).toBe(every.length);
  });

  it("verifies every bundle against the graph", () => {
    const failed: string[] = [];
    for (const b of every) {
      const v = verifyProofBundle(b, g, ctx);
      if (!v.valid) failed.push(`${b.output.surface} ${b.output.id}: ${v.errors.slice(0, 3).join(" | ")}`);
    }
    expect(failed.slice(0, 20)).toEqual([]);
    expect(failed.length).toBe(0);
  }, SLOW_MS);

  it("reaches a hashed source from every output except a coverage card", () => {
    for (const b of all.claims) expect(b.claims.some(c => c.id === b.output.id), b.output.id).toBe(true);
    for (const b of every) {
      const gap = b.output.surface === "tool-card" && DECISION_TOOLS.some(t => t.compiled && `${t.id}#${t.compiled.gapCard}` === b.output.id);
      if (!gap) expect(b.results.length + b.statements.length + b.sources.length, `${b.output.surface} ${b.output.id}`).toBeGreaterThan(0);
    }
    // Every statement a bundle carries is a stored copy whose text still hashes to its identity.
    expect(every.flatMap(b => b.statements).filter(s => !s.storedCopyIntact)).toEqual([]);
  });

  it("is deterministic: rebuilding gives the same roots and the same manifest", () => {
    const again = buildAllProofBundles(g, ctx);
    expect(again.claims.map(b => b.merkleRoot)).toEqual(all.claims.map(b => b.merkleRoot));
    expect(again.options.map(b => b.merkleRoot)).toEqual(all.options.map(b => b.merkleRoot));
    expect(canonicalJson(again.toolCards)).toBe(canonicalJson(all.toolCards));
    const m1 = buildProofManifest(g, ctx, all), m2 = buildProofManifest(g, ctx, again);
    expect(m2.merkleRoot).toBe(m1.merkleRoot);
    expect(m2.graphSha256).toBe(m1.graphSha256);
    expect(m1.counts.total).toBe(every.length);
    expect(m1.counts.distinctRoots).toBe(every.length);
    expect(Object.keys(m1.index.claims).length).toBe(all.claims.length);
    expect(Object.keys(m1.index.toolCards).length).toBe(all.toolCards.length);
    for (const b of all.options) expect(m1.index.options[b.output.id]).toBe(b.merkleRoot);
    // The claim roots claims.json carries are these bundles' roots.
    const cr = claimProofRoots(g, ctx);
    for (const b of all.claims) expect(cr.roots.get(b.output.id)).toBe(b.merkleRoot);
  }, SLOW_MS);

  it("round-trips an output id to its target", () => {
    for (const b of every) {
      const t = proofTargetOf(b.output);
      expect(t.kind).toBe(b.output.surface);
      expect(proofOutputId(t)).toBe(b.output.id);
    }
  });
});

describe("proof: the manifest and the reasoning API's index name the same claims root", () => {
  const m = buildProofManifest(g, ctx, all);
  const proof = { graphSha256: computeGraphSha256(g), claimsMerkleRoot: claimProofRoots(g, ctx).merkleRoot };

  it("writes claimsMerkleRoot beside merkleRoot, equal to the root index.json carries", () => {
    expect(m.claimsMerkleRoot).toMatch(/^[0-9a-f]{64}$/);
    expect(m.claimsMerkleRoot).toBe(proof.claimsMerkleRoot);
    expect(m.claimsMerkleRoot).not.toBe(m.merkleRoot);
    expect(crossCheckManifest(m, { proof })).toEqual([]);
    expect(crossCheckManifest(m)).toEqual([]);
  }, SLOW_MS);

  it("names each drift: a graph hash, a claims root, a claim root under it, or an index with no proof block", () => {
    expect(crossCheckManifest(m, { proof: { ...proof, graphSha256: flip(proof.graphSha256, 5) } })).toEqual([expect.stringMatching(/^index\.json graphSha256 .* differs from manifest/)]);
    expect(crossCheckManifest(m, { proof: { ...proof, claimsMerkleRoot: flip(proof.claimsMerkleRoot, 5) } })).toEqual([expect.stringMatching(/^index\.json claimsMerkleRoot .* differs from manifest/)]);
    const [first] = Object.keys(m.index.claims);
    const moved = { ...m, index: { ...m.index, claims: { ...m.index.claims, [first!]: flip(m.index.claims[first!]!) } } };
    expect(crossCheckManifest(moved, { proof })).toEqual([expect.stringMatching(/is not the root of its own claim index/)]);
    expect(crossCheckManifest(m, {})).toEqual(["index.json has no proof block"]);
  }, SLOW_MS);
});

/** A statement a claim's evidence line quotes, so that editing the claims edits it. */
const claimQuoted = (b: ProofBundle) => b.statements.find(s => ctx.registry.links.get(s.id)?.citedByClaims.length);
// The smallest bundle with a claim carrying an open defeater, a result span and a statement a claim quotes.
const rich = every
  .filter(b => b.claims.some(c => c.openDefeaters.length) && b.results.length && claimQuoted(b))
  .sort((a, b) => proofLeaves(a).length - proofLeaves(b).length)[0]!;

describe("proof: tampering is caught, with a named error", () => {
  const withDefeater = rich.claims.findIndex(c => c.openDefeaters.length);

  it("finds a bundle to tamper with", () => {
    expect(rich).toBeDefined();
    expect(verifyProofBundle(rich, g, ctx)).toEqual({ valid: true, errors: [] });
  });

  it("fails on any single character of a claim statement hash, a span hash or a statement hash", () => {
    for (const i of [0, 17, 40, 63]) {
      const a = clone(rich); a.claims[0]!.statementSha256 = flip(a.claims[0]!.statementSha256, i);
      expect(codes(verifyProofBundle(a, g, ctx).errors)).toEqual(expect.arrayContaining(["merkle-root-mismatch", "claim-statement-mismatch"]));
      const b = clone(rich); b.results[0]!.spanSha256 = flip(b.results[0]!.spanSha256, i);
      expect(codes(verifyProofBundle(b, g, ctx).errors)).toEqual(expect.arrayContaining(["merkle-root-mismatch", "result-span-mismatch"]));
      const c = clone(rich); c.statements[0]!.sha256 = flip(c.statements[0]!.sha256, i);
      expect(codes(verifyProofBundle(c, g, ctx).errors)).toEqual(expect.arrayContaining(["merkle-root-mismatch", "statement-hash-mismatch"]));
    }
  }, SLOW_MS);

  it("fails on an open defeater renamed, dropped or invented", () => {
    const renamed = clone(rich); const ds = renamed.claims[withDefeater]!.openDefeaters; ds[0] = `${ds[0]}x`;
    expect(codes(verifyProofBundle(renamed, g, ctx).errors)).toEqual(expect.arrayContaining(["merkle-root-mismatch", "dangling-defeater", "claim-open-defeaters-mismatch"]));
    const dropped = clone(rich); dropped.claims[withDefeater]!.openDefeaters = [];
    expect(codes(verifyProofBundle(reseal(dropped), g, ctx).errors)).toEqual(expect.arrayContaining(["claim-open-defeaters-mismatch", "rebuild-mismatch"]));
  }, SLOW_MS);

  it("fails on a tier raised, a PMID moved, a leaf removed, or the root itself, even with the root re-folded", () => {
    const tier = clone(rich); tier.claims[0]!.tier = tier.claims[0]!.tier === "high" ? "low" : "high";
    expect(codes(verifyProofBundle(reseal(tier), g, ctx).errors)).toEqual(expect.arrayContaining(["claim-tier-mismatch", "rebuild-mismatch"]));
    const pmid = clone(rich); pmid.results[0]!.pmid = "1";
    expect(codes(verifyProofBundle(reseal(pmid), g, ctx).errors)).toContain("result-pmid-mismatch");
    const removed = clone(rich); removed.results = removed.results.slice(1);
    expect(codes(verifyProofBundle(reseal(removed), g, ctx).errors)).toEqual(["rebuild-mismatch"]);
    const root = clone(rich); root.merkleRoot = flip(root.merkleRoot, 9);
    expect(codes(verifyProofBundle(root, g, ctx).errors)).toEqual(["merkle-root-mismatch"]);
    const graph = clone(rich); graph.builtFrom.graphSha256 = flip(graph.builtFrom.graphSha256);
    expect(codes(verifyProofBundle(graph, g, ctx).errors)).toEqual(["graph-mismatch"]);
    const output = clone(rich); output.output.textSha256 = flip(output.output.textSha256, 30);
    expect(codes(verifyProofBundle(reseal(output), g, ctx).errors)).toEqual(expect.arrayContaining(["output-text-mismatch"]));
  }, SLOW_MS);
});

describe("proof: a change to the graph's raw text breaks the proofs that rest on it", () => {

  it("fails when one character of a claim statement changes", () => {
    const claimId = rich.claims[0]!.id;
    const statement = g.claims.get(claimId)!.statement;
    for (const i of [0, Math.floor(statement.length / 2), statement.length - 1]) {
      const ch = statement[i] === "x" ? "y" : "x";
      const { eg, ectx } = edited(d => { const c = d.claims.find(x => x.id === claimId)!; c.statement = `${statement.slice(0, i)}${ch}${statement.slice(i + 1)}`; });
      const errs = codes(verifyProofBundle(rich, eg, ectx).errors);
      expect(errs).toEqual(expect.arrayContaining(["graph-mismatch", "claim-statement-mismatch", "rebuild-mismatch"]));
    }
  }, SLOW_MS);

  it("fails when one character of a result's verbatim span changes", () => {
    const rid = rich.results[0]!.id;
    const cited = g.results.get(rid)!;
    const text = cited.result.source.text;
    const i = Math.floor(text.length / 2);
    const { eg, ectx } = edited((_, results) => {
      results.set(rid, { ...cited, result: { ...cited.result, source: { ...cited.result.source, text: `${text.slice(0, i)}${text[i] === "x" ? "y" : "x"}${text.slice(i + 1)}` } } as CitedResult["result"] });
    });
    expect(codes(verifyProofBundle(rich, eg, ectx).errors)).toEqual(expect.arrayContaining(["graph-mismatch", "result-span-mismatch", "rebuild-mismatch"]));
  }, SLOW_MS);

  it("fails when one character of a quoted statement changes", () => {
    const sha = claimQuoted(rich)!.sha256;
    const swap = (q: { text: string }) => { if (hashStatement(q.text) === sha) q.text = `${q.text.slice(0, -1)}${q.text.endsWith("x") ? "y" : "x"}`; };
    const { eg, ectx } = edited(d => {
      for (const c of d.claims) for (const l of c.evidence) if (l.quote) swap(l.quote);
      for (const df of d.defeaters) { if ("quote" in df.basis) swap(df.basis.quote); if (df.resolution && "quote" in df.resolution.basis) swap(df.resolution.basis.quote); }
    });
    // The claim now quotes other words: a new statement is in its lineage. (A tool card quoting the old words keeps the
    // old record in the registry, so the old one need not dangle.)
    expect(codes(verifyProofBundle(rich, eg, ectx).errors)).toEqual(expect.arrayContaining(["graph-mismatch", "rebuild-mismatch"]));
  }, SLOW_MS);

  it("treats whitespace and Unicode composition as the same span, and one changed digit as a different one", () => {
    // The identity of a verbatim span is its NFC text with whitespace collapsed (normalizeStatement): a copy re-flowed
    // or recomposed by another system is the same span; a single digit is not.
    expect(hashStatement("Café: 5 mg/kg, n = 12")).toBe(hashStatement("\tCafe\u0301:  5 mg/kg,\nn =   12 "));
    expect(hashStatement("Café: 5 mg/kg, n = 12")).not.toBe(hashStatement("Café: 6 mg/kg, n = 12"));
    const withDigit = every
      .filter(b => b.results.some(r => /\d/.test(g.results.get(r.id)!.result.source.text) && / /.test(g.results.get(r.id)!.result.source.text)))
      .sort((a, b) => proofLeaves(a).length - proofLeaves(b).length)[0]!;
    expect(withDigit).toBeDefined();
    const r = withDigit.results.find(x => /\d/.test(g.results.get(x.id)!.result.source.text) && / /.test(g.results.get(x.id)!.result.source.text))!;
    const cited = g.results.get(r.id)!;
    const text = cited.result.source.text;
    const respan = (t: string) => edited((_, results) => { results.set(r.id, { ...cited, result: { ...cited.result, source: { ...cited.result.source, text: t } } as CitedResult["result"] }); });

    const reflowed = `\n ${text.normalize("NFD").replace(/ /g, "  ").replace(/, /, ",\n\t")}\t `;
    expect(reflowed).not.toBe(text);
    expect(hashStatement(reflowed)).toBe(r.spanSha256);
    const same = respan(reflowed);
    // Only the graph hash moves: it is of the stored text as stored, so the edit is visible, but no proof breaks.
    expect(codes(verifyProofBundle(withDigit, same.eg, same.ectx).errors)).toEqual(["graph-mismatch"]);

    const i = text.search(/\d/);
    const tampered = `${text.slice(0, i)}${(Number(text[i]) + 1) % 10}${text.slice(i + 1)}`;
    expect(hashStatement(tampered)).not.toBe(r.spanSha256);
    const other = respan(tampered);
    expect(codes(verifyProofBundle(withDigit, other.eg, other.ectx).errors)).toEqual(expect.arrayContaining(["graph-mismatch", "result-span-mismatch", "rebuild-mismatch"]));
  }, SLOW_MS);

  it("fails when an open defeater is withdrawn", () => {
    const c = rich.claims.find(x => x.openDefeaters.length)!;
    const did = c.openDefeaters[0]!;
    const { eg, ectx } = edited(d => { d.defeaters = d.defeaters.filter(x => x.id !== did); });
    expect(codes(verifyProofBundle(rich, eg, ectx).errors)).toEqual(expect.arrayContaining(["graph-mismatch", "dangling-defeater", "claim-open-defeaters-mismatch"]));
  }, SLOW_MS);
});

describe("source-span ledger (scripts/reasoning/verify-spans.ts)", () => {
  const ledger = JSON.parse(readFileSync(LEDGER_PATH, "utf8")) as Ledger;

  it("finds a span exactly, across whitespace, across typography, or piece by piece; never across a changed word", () => {
    const abstract = "Median OS was 21\u00B79 months (95% CI 18\u00B72\u201325\u00B76) versus 15.0 months.  The hazard ratio was 0.67.";
    expect(findSpan("versus 15.0 months.", abstract)).toBe("exact");
    expect(findSpan("versus 15.0\nmonths. The hazard", abstract)).toBe("whitespace");
    expect(findSpan("Median OS was 21.9 months (95% CI 18.2-25.6)", abstract)).toBe("typography");
    expect(findSpan("Median OS was 21.9 months \u2026 The hazard ratio was 0.67.", abstract)).toBe("fragments");
    expect(findSpan("Median OS was 21.9 weeks", abstract)).toBeUndefined();
    expect(findSpan("The hazard ratio was 0.76.", abstract)).toBeUndefined();
    expect(findSpan("the hazard ratio was 0.67.", abstract)).toBeUndefined();
  });

  it("reads an abstract from PubMed XML without its labels, markup or translations", () => {
    const xml = `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID Version="1">123</PMID><Article><Abstract>
      <AbstractText Label="BACKGROUND">A &amp; B <i>in vivo</i>.</AbstractText><AbstractText Label="RESULTS">HR 0&#183;5.</AbstractText>
      </Abstract></Article><OtherAbstract Type="Publisher"><AbstractText>Traduction.</AbstractText></OtherAbstract></MedlineCitation></PubmedArticle></PubmedArticleSet>`;
    expect(parsePubmedXml(xml).get("123")).toBe("A & B in vivo. HR 0\u00B75.");
  });

  it("chooses the pilot set a slice at a time, deterministically", () => {
    const a = pilotPmids(g, 40);
    expect(a).toEqual(pilotPmids(g, 40));
    expect(a.length).toBe(40);
    expect(new Set(a).size).toBe(40);
  });

  it("holds a live baseline of 40 or more papers, hashes only, every span hash still the corpus's", () => {
    const r = checkLedger(g, ledger);
    expect(r.errors).toEqual([]);
    expect(r.papers).toBeGreaterThanOrEqual(40);
    expect(r.spans).toBeGreaterThan(r.papers);
    // A verbatim span the record places in the abstract and the abstract does not hold is a correction to make.
    expect(r.missing).toEqual([]);
    expect(r.abstractFound).toBe(r.abstractSpans);
  });

  it("rejects a ledger that stores text, has a stale span hash, or is out of order", () => {
    const copy = (): Ledger => JSON.parse(JSON.stringify(ledger));
    const stale = copy(); stale.papers[0]!.spanChecks[0]!.spanSha256 = sha256Hex("edited");
    expect(checkLedger(g, stale).errors.join("\n")).toMatch(/has changed since it was checked/);
    const text = copy(); (text.papers[0] as unknown as Record<string, unknown>).abstract = "x".repeat(500);
    expect(checkLedger(g, text).errors.length).toBeGreaterThan(0);
    const order = copy(); order.papers.reverse();
    expect(checkLedger(g, order).errors).toContain("papers are not sorted by PMID");
    const ghost = copy(); ghost.papers[0]!.spanChecks[0]!.resultId = "no-such-result";
    expect(checkLedger(g, ghost).errors.join("\n")).toMatch(/is not a span of this paper/);
  });
});
