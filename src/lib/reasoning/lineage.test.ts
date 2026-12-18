import { testMeasurement } from "../../../scripts/evals/test-report";
import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { ArgumentGraph, type ArgumentData } from "./argument";
import {
  auditLineage, claimFigures, regulatoryForPassage, serializeLineage, traceLineage, walkLineage, SERIALIZE_DEFAULTS, type LineageNode, type LineageNodeData, type LineageTarget,
} from "./lineage";
import { corpusLineageContext, decisionLineageBundle, lineageCorpus, sliceLineageBundle } from "./lineage-export";
import { hashStatement } from "./statements";
import { impactOfRegulatoryChange } from "./impact";
import { buildProofBundleV2ForToolCard } from "./proof-v2";
import { evaluateEnrolmentEnvelope } from "./enrolment-envelope";
import { compareOptionsForBoard } from "./tumor-board";
import type { Situation } from "./situation";

/**
 * Lineage: every output of the reasoning layer resolves, hop by typed hop, to a raw source, and the audit says so for
 * all of them at once. A failure here is a card, option, input or claim a reader cannot follow back to a paper, a
 * registered trial, a regulatory document or a dated search.
 */
const g = argumentGraph();
const context = corpusLineageContext(g);
const trace = (t: LineageTarget) => traceLineage(g, t, { context });
const kinds = (n: LineageNode) => new Set(walkLineage(n).map(x => x.data.kind));
type D<K extends LineageNodeData["kind"]> = Extract<LineageNodeData, { kind: K }>;
const nodesOf = <K extends LineageNodeData["kind"]>(n: LineageNode, k: K) => walkLineage(n).filter(x => x.data.kind === k).map(x => x.data as D<K>);

describe("lineage: one target of each kind, in every slice", () => {
  it("traces a claim of every slice down through evidence and extraction to a primary source", () => {
    for (const [slice, data] of namedSlices) {
      const claims = data.claims as readonly { id: string; evidence?: readonly { result?: string; quote?: unknown }[] }[];
      const resultClaim = claims.find(c => c.evidence?.some(l => l.result));
      const claim = resultClaim ?? claims.find(c => c.evidence?.some(l => l.quote));
      expect(claim, `${slice} has a claim citing a result or quote`).toBeDefined();
      const t = trace({ kind: "claim", claimId: claim!.id });
      const k = kinds(t.root);
      expect(t.summary.broken, `${slice}/${claim!.id}`).toEqual([]);
      expect(t.summary.reachesPrimary, `${slice}/${claim!.id}`).toBe(true);
      if (resultClaim) {
        for (const need of ["claim", "evidence-line", "paper-result", "paper"] as const) expect(k.has(need), `${slice}/${claim!.id} reaches ${need}`).toBe(true);
        expect(t.summary.primaryPapers.length).toBeGreaterThan(0);
        const layers = new Set(walkLineage(t.root).map(n => n.layer));
        for (const layer of ["argument", "evidence", "extraction", "primary"] as const) expect(layers.has(layer)).toBe(true);
      } else {
        for (const need of ["claim", "evidence-line", "statement"] as const) expect(k.has(need), `${slice}/${claim!.id} reaches ${need}`).toBe(true);
      }
    }
  });

  it("traces every option of every decision model (all slices that hold one) to a primary source", () => {
    expect(decisionModels.length).toBeGreaterThanOrEqual(25);
    for (const m of decisionModels) for (const o of m.options) {
      const t = trace({ kind: "decision-option", modelId: m.id, optionId: o.id });
      expect(t.root.data.kind).toBe("decision-option");
      expect(t.summary.reachesPrimary, `${m.id}/${o.id}`).toBe(true);
      expect(t.summary.broken, `${m.id}/${o.id}`).toEqual([]);
      const roles = nodesOf(t.root, "claim").filter(c => c.role !== "premise" && c.role !== "defeater-basis").map(c => c.claimId);
      for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) expect(roles.includes(a.claim) || nodesOf(t.root, "claim-ref").some(r => r.claimId === a.claim)).toBe(true);
    }
  });

  it("traces every card of every tool, the hand-written and the compiled", () => {
    expect(DECISION_TOOLS.length).toBeGreaterThanOrEqual(40);
    expect(DECISION_TOOLS.filter(t => t.compiled).length).toBeGreaterThanOrEqual(31);
    for (const tool of DECISION_TOOLS) for (const card of tool.cards) {
      const t = trace({ kind: "tool-card", toolId: tool.id, cardId: card.id });
      expect(t.summary.broken, `${tool.id}#${card.id}`).toEqual([]);
      const gap = t.root.issues.some(i => i.code === "gap-card");
      if (!gap) expect(t.summary.reachesPrimary, `${tool.id}#${card.id}`).toBe(true);
      // Every quote on a card is a statement node whose hash is the hash of the words on the card.
      const statements = nodesOf(t.root, "statement").filter(s => card.quotes.some(q => hashStatement(q.text) === s.sha256));
      expect(new Set(statements.map(s => s.sha256)).size, `${tool.id}#${card.id} quotes`).toBe(new Set(card.quotes.map(q => hashStatement(q.text))).size);
      // A companion card (src/lib/reasoning/decision-compiler.ts, CardSpec) is not an option: it reaches its source through its quotes and claims.
      const companion = Boolean(tool.compiled?.cards?.[card.id] && "companion" in tool.compiled.cards[card.id]);
      if (tool.compiled && !gap && !companion) expect(kinds(t.root).has("decision-option")).toBe(true);
    }
  });

  it("traces every model input: a claim-backed one to a source, a judgment to its stated reason", () => {
    expect(g.inputs.length).toBeGreaterThanOrEqual(607);
    for (const input of g.inputs) {
      const t = trace({ kind: "model-input", inputId: input.id });
      expect(t.summary.broken, input.id).toEqual([]);
      if (input.basis === "claim") expect(t.summary.reachesPrimary, input.id).toBe(true);
      else expect(nodesOf(t.root, "judgment")[0]?.note, input.id).toBe(input.note);
    }
  });

  it("reports a target that does not resolve as a broken hop, never a throw", () => {
    expect(trace({ kind: "claim", claimId: "no-such-claim" }).summary.broken.map(i => i.code)).toContain("missing-claim");
    expect(trace({ kind: "decision-option", modelId: "no-such-model", optionId: "x" }).summary.broken.map(i => i.code)).toContain("missing-model");
    expect(trace({ kind: "tool-card", toolId: DECISION_TOOLS[0]!.id, cardId: "no-such-card" }).summary.broken.map(i => i.code)).toContain("missing-card");
    expect(trace({ kind: "model-input", inputId: "no-such-input" }).summary.broken.map(i => i.code)).toContain("missing-input");
  });
});

describe("lineage: source scope", () => {
  it("inherits HERCULES performance status from the parent cohort and flags extrapolation at ECOG 2", () => {
    const patient: Situation = { cancer: "penile", penileHistology: ["squamous"], penileSetting: ["metastatic"], penilePrior: ["none"], performanceStatus: ["2"] };
    expect(evaluateEnrolmentEnvelope(g, "pscc-hercules-efficacy", { performanceStatus: ["2"] }))
      .toMatchObject({ from: "pscc-hercules", inherited: true, fit: "outside" });
    expect(evaluateEnrolmentEnvelope(g, "pscc-hercules-efficacy", { performanceStatus: ["0-1"] }).fit).toBe("inside");
    const model = decisionModels.find(m => m.id === "penile-cancer-decision")!;
    const row = compareOptionsForBoard(g, model, patient).options.find(o => o.id === "pscc-hercules")!;
    expect(row.caveats).toContainEqual(expect.objectContaining({ kind: "enrolment-outside", dimension: "performanceStatus" }));
  });

  it("does not infer a withdrawal from a table URL, a different issuer or an unrelated row in a partial inventory", () => {
    const row = context.regulatory.find(r => r.id === "fda-ibrutinib-2023-05-18")!;
    const quote = g.claims.get("iml-fda-ibrutinib-withdrawal-date")!.evidence[0].quote!;
    const other = g.claims.get("sclc-us-relapse-withdrawn")!.evidence[0].quote!;
    const partial = { ...context, regulatory: [row] };
    expect(regulatoryForPassage(partial, row.url)).toEqual([]);
    expect(regulatoryForPassage(partial, row.url, other.text)).toEqual([]);
    expect(regulatoryForPassage(partial, row.url, quote.text)).toEqual([row]);
    expect(regulatoryForPassage({ ...context, regulatory: [{ ...row, authority: "EMA" }] }, row.url, quote.text)).toEqual([]);
  });

  it("isolates FDA withdrawal rows in both directions and keeps unrelated card roots stable after an MCL edit", () => {
    const mcl = "fda-ibrutinib-2023-05-18", mclClaim = "iml-fda-ibrutinib-withdrawal-date";
    const rows = [
      ["sclc-us-relapse-withdrawn", "fda-zepzelca-relapse-withdrawn-2026-09-30", "sclc-treatment-decision", "sclc-lurbinectedin-relapse-evidence"],
      ["tcl-reg-fda-romidepsin-ptcl-withdrawn", "fda-romidepsin-ptcl-withdrawn-2021-07-30", "t-cell-lymphoma-decision", "tcl-romidepsin"],
    ];
    const edited = { ...context, regulatory: context.regulatory.map(r => r.id === mcl ? { ...r, summary: r.summary + " [test edit]" } : r) };
    const regulatory = (claimId: string, ctx = context) =>
      nodesOf(traceLineage(g, { kind: "claim", claimId }, { context: ctx }).root, "regulatory");
    expect(regulatory(mclClaim).map(r => r.recordId)).toEqual([mcl]);
    expect(regulatory(mclClaim, edited)[0].summary).toBe(regulatory(mclClaim)[0].summary + " [test edit]");
    const impact = impactOfRegulatoryChange(g, DECISION_TOOLS, mcl);
    expect(impact.claimIds).toEqual([mclClaim]);
    for (const [claim, record, tool, card] of rows) {
      expect(regulatory(claim).map(r => r.recordId)).toEqual([record]);
      expect(regulatory(claim, edited)).toEqual(regulatory(claim));
      expect(impact.cardIds).not.toContain(tool + "#" + card);
      const before = buildProofBundleV2ForToolCard(g, tool, card, context);
      expect(before.dependencies).toHaveProperty("regulatory:" + record);
      expect(before.dependencies).not.toHaveProperty("regulatory:" + mcl);
      const after = buildProofBundleV2ForToolCard(g, tool, card, edited);
      expect(after.dependencies).toEqual(before.dependencies);
      expect(after.contentRoot).toBe(before.contentRoot);
    }
  });
});

describe("lineage: figures", () => {
  /** A claim that prints a hazard ratio and cites the result holding it. */
  const hrClaim = [...g.claims.values()].find(c => /hazard ratio (0\.\d+)/.test(c.statement) && c.evidence.some(l => l.result))!;
  const hr = /hazard ratio (0\.\d+)/.exec(hrClaim.statement)![1]!;

  it("traces a printed hazard ratio to the verbatim span and the PMID it was read from", () => {
    const t = trace({ kind: "figure", claimId: hrClaim.id, number: hr });
    const fig = t.root.data as D<"figure">;
    expect(fig.inStatement).toBe(true);
    expect(fig.verbatim).toBe(true);
    expect(t.summary.broken).toEqual([]);
    const results = nodesOf(t.root, "paper-result");
    expect(results.length).toBeGreaterThan(0);
    expect(results.some(r => r.sourceSpan.text.includes(hr))).toBe(true);
    const pmids = nodesOf(t.root, "paper").map(p => p.pmid);
    expect(pmids).toContain(results[0]!.pmid);
    expect(pmids.every(p => /^\d+$/.test(p))).toBe(true);
  });

  it("traces a printed percentage to a span", () => {
    const claim = [...g.claims.values()].find(c => /\b(\d+(?:\.\d+)?)%/.test(c.statement) && c.evidence.some(l => l.result))!;
    const pctFig = /\b(\d+(?:\.\d+)?)%/.exec(claim.statement)![1]!;
    const t = trace({ kind: "figure", claimId: claim.id, number: pctFig });
    expect(t.summary.broken).toEqual([]);
    expect(walkLineage(t.root).some(n => n.data.kind === "evidence-line" || n.data.kind === "figure" && n !== t.root || n.data.kind === "search")).toBe(true);
  });

  it("traces an arm size to the table heading quoted beside the result", () => {
    // POUT's event counts: the cited span prints 50 and 67 events, and the arm sizes are in the quoted Table 1 heading.
    const claim = g.claims.get("p440-pout-dfs-events-claim")!;
    const r = g.results.get(claim.evidence.find(l => l.result)!.result!)!.result;
    const header = "contextHeader" in r ? r.contextHeader?.text : undefined;
    expect(header).toContain("n = 131");
    expect(r.source.text).not.toContain("131");
    for (const n of ["131", "129"]) {
      const t = trace({ kind: "figure", claimId: claim.id, number: n });
      expect(t.summary.broken, n).toEqual([]);
      expect((t.root.data as D<"figure">).verbatim, n).toBe(true);
    }
    // A number the heading does not quote is still refused.
    expect(trace({ kind: "figure", claimId: claim.id, number: "133" }).summary.broken.map(i => i.code)).toContain("unverified-figure");
  });

  it("flags a number no source carries", () => {
    const t = trace({ kind: "figure", claimId: hrClaim.id, number: "987654.321" });
    expect(t.summary.broken.map(i => i.code)).toContain("unverified-figure");
    expect(t.root.issues.map(i => i.code)).toContain("figure-not-in-statement");
  });

  it("reads every printed figure of every claim", () => {
    const n = [...g.claims.values()].reduce((s, c) => s + claimFigures(c).length, 0);
    expect(n).toBeGreaterThan(1000);
  });
});

describe("lineage: the premise DAG is cycle-free, and a cycle is caught", () => {
  it("expands no claim twice in one trace and finds no premise cycle in the corpus", () => {
    for (const c of g.claims.values()) {
      const t = trace({ kind: "claim", claimId: c.id });
      const expanded = nodesOf(t.root, "claim").map(x => x.claimId);
      expect(new Set(expanded).size, c.id).toBe(expanded.length);
      expect(walkLineage(t.root).flatMap(n => n.issues).filter(i => i.code === "premise-cycle"), c.id).toEqual([]);
    }
  });

  it("stops on an injected premise cycle and reports it as broken", () => {
    const [a, b] = [...g.claims.values()].filter(c => c.evidence.length > 0).slice(0, 2);
    const d: ArgumentData = { claims: [...g.claims.values()], defeaters: [...g.defeaters], bindings: [...g.bindings.values()], cohorts: [...g.cohorts.values()], consumers: [...g.consumers], inputs: [...g.inputs] };
    d.claims = d.claims.map(c => (c.id === a!.id ? { ...c, premises: [...c.premises, b!.id] } : c.id === b!.id ? { ...c, premises: [...c.premises, a!.id] } : c));
    const cyclic = new ArgumentGraph(d, g.results, { cancerParents: g.cancerParents });
    const t = traceLineage(cyclic, { kind: "claim", claimId: a!.id }, { models: decisionModels, tools: [], corpus: lineageCorpus() });
    const cycles = t.summary.broken.filter(i => i.code === "premise-cycle");
    expect(cycles.length).toBe(1);
    expect(cycles[0]!.detail).toContain(`${a!.id} -> ${b!.id} -> ${a!.id}`);
    // Bounded: the cycle is cut, not followed.
    expect(t.summary.nodes).toBeLessThan(5000);
  });
});

describe("lineage: the audit", () => {
  const record = testMeasurement("trace-lineage");
  const audit = auditLineage(g, decisionModels, DECISION_TOOLS, lineageCorpus(), { context });
  record(audit);

  it("walks every claim, option, input and card", () => {
    expect(audit.claims.total).toBe(g.claims.size);
    expect(audit.claims.total).toBeGreaterThanOrEqual(787);
    expect(audit.options.models).toBe(decisionModels.length);
    expect(audit.options.total).toBe(decisionModels.reduce((n, m) => n + m.options.length, 0));
    expect(audit.inputs.total).toBe(g.inputs.length);
    expect(audit.toolCards.tools).toBe(DECISION_TOOLS.length);
    expect(audit.toolCards.total).toBe(DECISION_TOOLS.reduce((n, t) => n + t.cards.length, 0));
  });

  it("finds 0 broken hops", () => {
    expect(audit.broken, audit.broken.slice(0, 20).map(b => `${b.code} ${b.at}: ${b.detail}`).join("\n")).toEqual([]);
  });

  it("reaches a raw source from every claim, option, claim-backed input and card", () => {
    expect(audit.claims.pctReachingPrimary).toBe(100);
    expect(audit.options.pctReachingPrimary).toBe(100);
    expect(audit.inputs.reachingPrimary).toBe(audit.inputs.onClaims);
    expect(audit.toolCards.reachingPrimary).toBe(audit.toolCards.total);
  });

  it("finds every printed figure in a span, quote or search, or in the structured record it was read into", () => {
    expect(audit.figures.unverified).toBe(0);
    expect(audit.figures.pctVerbatim).toBeGreaterThanOrEqual(99);
  });

  it("verifies the SHA-256 of every quoted statement", () => {
    expect(audit.statements.total).toBeGreaterThan(0);
    expect(audit.statements.hashVerified).toBe(audit.statements.total);
  });

  it("names the options whose only sources carry no PMID, DOI, registry or regulatory identifier", () => {
    expect(audit.options.withRawIdentifiers + audit.options.withoutRawIdentifier.length).toBe(audit.options.total);
    for (const id of audit.options.withoutRawIdentifier) {
      const [modelId, optionId] = id.split("/") as [string, string];
      expect(trace({ kind: "decision-option", modelId, optionId }).root.issues.map(i => i.code)).toContain("no-raw-identifier");
    }
  });
});

describe("lineage: serialisation and the /reasoning/ files", () => {
  it("serialises any trace inside its bound", () => {
    const bound = SERIALIZE_DEFAULTS.maxNodes * (SERIALIZE_DEFAULTS.maxText * 3 + 2048);
    for (const c of [...g.claims.values()].slice(0, 200)) {
      const s = serializeLineage(trace({ kind: "claim", claimId: c.id }));
      expect(s.nodes.length).toBeLessThanOrEqual(SERIALIZE_DEFAULTS.maxNodes);
      expect(JSON.stringify(s).length).toBeLessThan(bound);
      expect(s.nodes[0]!.key).toBe(`claim:${c.id}`);
      for (const n of s.nodes.slice(1)) expect(s.nodes.some(p => p.key === n.parent)).toBe(true);
    }
    const tiny = serializeLineage(trace({ kind: "decision-option", modelId: decisionModels[0]!.id, optionId: decisionModels[0]!.options[0]!.id }), { maxNodes: 5, maxText: 40 });
    expect(tiny.nodes.length).toBe(5);
    expect(tiny.omittedNodes).toBeGreaterThan(0);
    expect(JSON.stringify(tiny.nodes.map(n => n.data)).match(/"[^"]{42,}"/g) ?? []).toEqual([]);
  });

  it("writes a decision file whose options, claims, results and papers all resolve", () => {
    const m = decisionModels.find(x => x.id === "hr-positive-cdk46-adjuvant-decision") ?? decisionModels[0]!;
    const b = decisionLineageBundle(m.id, g, context);
    expect(b.options.map(o => o.id)).toEqual(m.options.map(o => o.id));
    expect(b.broken).toEqual([]);
    for (const o of b.options) for (const c of o.claims) expect(b.claims[c.claim], c.claim).toBeDefined();
    for (const c of Object.values(b.claims)) {
      for (const p of c.premises) expect(b.claims[p], `${c.id} premise ${p}`).toBeDefined();
      for (const l of c.lines) {
        if (l.result) { expect(b.results[l.result]).toBeDefined(); expect(b.papers[b.results[l.result]!.pmid]).toBeDefined(); }
        if (l.statement) expect(b.statements[l.statement]).toBeDefined();
      }
    }
  });

  it("writes a slice file holding every claim of the slice and every claim they rest on", () => {
    const [slice, data] = namedSlices[0]!;
    const b = sliceLineageBundle(slice, g, context);
    expect(b.roots).toEqual((data.claims as readonly { id: string }[]).map(c => c.id));
    for (const id of b.roots) expect(b.claims[id]).toBeDefined();
    for (const c of Object.values(b.claims)) for (const p of c.premises) expect(b.claims[p]).toBeDefined();
    // Verbatim spans are kept whole: the file holds the corpus's words, not a summary of them.
    for (const r of Object.values(b.results)) expect(r.span.text).toBe(g.results.get(r.id)!.result.source.text);
  });
});
