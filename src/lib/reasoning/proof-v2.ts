import { decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import ledger from "@/data/recheck/source-snapshots.json";
import { clientTool, DECISION_TOOLS, enumerateAnswers, type DecisionTool } from "@/lib/decision-tools";
import { graph } from "@/lib/graph";
import type { ArgumentGraph, CitedResult } from "./argument";
import { buildLineageContext, pubmedUrl, traceLineage, walkLineage, type LineageContext } from "./lineage";
import { hashStatement } from "./statements";
import { lineageCorpus } from "./lineage-export";
import { buildProofBundle, canonicalJson, computeGraphSha256, merkleRoot, proofLeaves, sha256Hex } from "./proof";
import {
  invalidProof, projectRendering, replayRendering, verdicts,
  type ProofBundleV2, type ReleaseManifestV2, type Replay, type SourceLocator, type SourceSnapshots, type VerificationV2,
} from "./proof-v2-format";

export type { ProofBundleV2, ReleaseManifestV2, Rendering, Replay, SourceLocator, SourceSnapshots, VerificationV2 } from "./proof-v2-format";

const digest = (x: unknown) => sha256Hex(canonicalJson(x));
let corpus: ReturnType<typeof lineageCorpus> | undefined;

/** Rebuild the statement registry for edited graphs, retaining the public model and trial indices. */
export function proofContextV2(g: ArgumentGraph, tools: readonly DecisionTool[] = DECISION_TOOLS): LineageContext {
  return buildLineageContext(g, { tools, models: decisionModels, regulatory: REGULATORY_RECORDS, corpus: corpus ??= lineageCorpus() });
}

/** Keep v1's unordered evidence leaves. Commit each ordered array as a whole before the Merkle sort.
 * Counts prevent duplicate evidence leaves disappearing in v1's set fold. Neither release hash is a leaf. */
export function contentRootV2(b: Omit<ProofBundleV2, "contentRoot">) {
  const leaf = (kind: string, x: unknown) => sha256Hex(`leaf:${kind}:${canonicalJson(x)}`);
  return merkleRoot([
    ...proofLeaves(b),
    leaf("schema", [b.schemaVersion, b.claims.length, b.results.length, b.statements.length, b.sources.length]),
    leaf("rendering", b.rendering), leaf("replay", b.replay),
    leaf("locators", b.sourceLocators), leaf("dependencies", b.dependencies),
  ]);
}

function addResultLocators(out: SourceLocator[], ctx: LineageContext, g: ArgumentGraph, id: string) {
  const { pmid, result } = g.results.get(id)!;
  const paper = ctx.papersByPmid.get(pmid);
  const record = paper && graph().get(paper.id);
  const source = result.source;
  const common = {
    pmid, doi: paper?.doi, pmcid: record?.kind === "paper" ? record.pubmedIndex?.pmcid : undefined,
    url: source.url ?? pubmedUrl(pmid), section: source.section,
  };
  const add = (field: string, span: { text: string; location?: string }) => {
    const check = ledger.papers.find(p => p.pmid === pmid && p.spanChecks.some(c =>
      c.resultId === id && c.field === field && c.found && c.spanSha256 === hashStatement(span.text)));
    out.push({ ...common, id: `result:${id}:${field}`, location: span.location, rawSha256: sha256Hex(span.text), checkedOn: check?.checkedOn ?? null });
  };
  add("source", source);
  if ("context" in result && result.context) add("context", result.context);
}

/** Only compiler-generated witnesses (or the first matching finite table row) can enter a receipt. */
export function buildProofBundleV2ForToolCard(g: ArgumentGraph, toolId: string, cardId: string, ctx = proofContextV2(g)): ProofBundleV2 {
  const target = { kind: "tool-card" as const, toolId, cardId };
  const { output, claims, results, statements, sources, builtFrom } = buildProofBundle(g, target, ctx);
  const tool = ctx.tools.find(t => t.id === toolId)!;
  const card = tool.cards.find(c => c.id === cardId)!;
  const witness = tool.compiled ? tool.compiled.witnesses[cardId] : enumerateAnswers(tool).find(a => tool.decide(a).includes(cardId));
  if (!witness || !tool.decide(witness).includes(cardId)) throw new Error(`No public witness for ${output.id}`);
  const trace = traceLineage(g, target, { context: ctx });
  if (trace.summary.broken.length) throw new Error(`Broken lineage for ${output.id}: ${trace.summary.broken[0].detail}`);
  const dependencies: Record<string, string> = {};
  const caveats = new Map<string, Replay["caveats"][number]>();
  const sourceLocators: SourceLocator[] = [];
  const seen = new Set<string>();
  for (const { data: d } of walkLineage(trace.root)) {
    if (d.kind === "claim") {
      const claim = g.claims.get(d.claimId)!;
      dependencies[`claim:${claim.id}`] = digest([claim, g.gradeClaim(claim.id)]);
      for (const doubt of g.doubts(claim)) {
        const id = `doubt:${doubt.key}`;
        caveats.set(id, { id, text: doubt.statement, status: doubt.status });
      }
      for (const def of g.defeatersOn(claim.id)) {
        dependencies[`defeater:${def.id}`] = digest(def);
        if (def.status !== "resolved") caveats.set(def.id, { id: def.id, status: def.status, text: def.statement });
      }
    } else if (d.kind === "statement") {
      // A single normalised statement can appear at multiple URLs or with different raw whitespace.
      const rawSha256 = sha256Hex(d.text);
      const id = `statement:${d.statementId}:${digest([d.url, rawSha256, d.checkedOn])}`;
      if (!seen.has(id)) sourceLocators.push({ id, url: d.url, checkedOn: d.checkedOn, section: d.section, rawSha256 });
      seen.add(id);
      dependencies[`statement:${d.statementId}`] = d.sha256;
    } else if (d.kind === "regulatory") {
      dependencies[`regulatory:${d.recordId}`] = digest(ctx.regulatory.find(r => r.id === d.recordId));
    } else if (d.kind === "decision-option") {
      dependencies[`option:${d.modelId}/${d.optionId}`] = digest(ctx.models.find(m => m.id === d.modelId)?.options.find(o => o.id === d.optionId));
    } else if (d.kind === "model-input") {
      dependencies[`input:${d.inputId}`] = digest(d);
    }
  }
  for (const r of results) {
    addResultLocators(sourceLocators, ctx, g, r.id);
    // Earlier data cuts are audit dependencies, not current sources. A correction to one travels forward.
    let id: string | undefined = r.id;
    const chain = new Set<string>();
    while (id && !chain.has(id)) {
      chain.add(id);
      const cited: CitedResult | undefined = g.results.get(id);
      if (!cited) throw new Error(`Missing result ${id} in ${output.id}`);
      const row = cited.result;
      const cohort = "cohort" in row && row.cohort ? g.cohorts.get(row.cohort) : undefined;
      dependencies[`${id === r.id ? "result" : "history"}:${id}`] = digest([cited, g.bindings.get(id), cohort]);
      id = "supersedes" in row ? row.supersedes : undefined;
    }
  }
  tool.notes.forEach((text, i) => caveats.set(`note:${i}`, { id: `note:${i}`, status: "note", text }));
  const replay: Replay = {
    toolId, card, witness, caveats: [...caveats.values()],
    branchPredicates: { inputs: tool.inputs, logic: clientTool(tool).logic, cardIds: tool.cards.map(c => c.id) },
  };
  const status = tool.compiled?.status(witness)[cardId] ?? { eligibility: "applies", dependsOn: [] };
  const { text, ordered } = projectRendering(replay, tool.decide(witness), status);
  const body = {
    schemaVersion: "onco.proof.v2" as const, graphSha256: builtFrom.graphSha256,
    output, claims, results, statements, sources, dependencies, sourceLocators, replay,
    rendering: { ...ordered, visibleTextHash: sha256Hex(text) },
  };
  // A caller editing its JSON receipt must never mutate the compiler's cached program or witness.
  return JSON.parse(JSON.stringify({ ...body, contentRoot: contentRootV2(body) }));
}

export function buildReleaseManifestV2(g: ArgumentGraph, bundles: readonly ProofBundleV2[], ctx = proofContextV2(g)): ReleaseManifestV2 {
  const graphSha256 = computeGraphSha256(g);
  const contentRoots: Record<string, string> = {};
  for (const b of bundles) {
    if (Object.hasOwn(contentRoots, b.output.id) || b.graphSha256 !== graphSha256 || contentRootV2(b) !== b.contentRoot)
      throw new Error(`Duplicate, stale or corrupt receipt for ${b.output.id}`);
    contentRoots[b.output.id] = b.contentRoot;
  }
  const superseded = new Set<string>();
  for (const id of g.results.keys()) if (g.supersededForEstimand(id)) superseded.add(`result:${id}`);
  for (const r of ctx.regulatory) {
    if (r.supersedes) superseded.add(`regulatory:${r.supersedes}`);
    if (r.status === "superseded" || r.status === "withdrawn") superseded.add(`regulatory:${r.id}`);
  }
  for (const s of ctx.registry.records) if (s.supersedes) superseded.add(`statement:${s.supersedes}`);
  const body = { schemaVersion: "onco.release.v2" as const, graphSha256, contentRoots, superseded: [...superseded].sort() };
  return { ...body, manifestRoot: digest(body) };
}

/** A manifest has to be obtained from a trusted channel. Its self-digest is not a signature. */
export function verifyProofBundleV2(b: ProofBundleV2, manifest?: ReleaseManifestV2, snapshots: SourceSnapshots = {}): VerificationV2 {
  try {
    const projection = replayRendering(b);
    const reproduced = !!projection && canonicalJson({ ...projection.ordered, visibleTextHash: sha256Hex(projection.text) }) === canonicalJson(b.rendering);
    const manifestRoot = manifest && digest({ ...manifest, manifestRoot: undefined });
    const hashes = b.sourceLocators.map(l => typeof snapshots[l.id] === "string" ? sha256Hex(snapshots[l.id] as string) : undefined);
    return verdicts(b, manifest, contentRootV2(b), manifestRoot, digest(b.replay.card), reproduced, hashes);
  } catch {
    return invalidProof();
  }
}
