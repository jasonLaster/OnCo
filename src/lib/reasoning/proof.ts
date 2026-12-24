import { createHash } from "node:crypto";
import type { ArgumentGraph } from "./argument";
import { traceLineage, walkLineage, type LineageContext, type LineageNode, type LineageNodeData } from "./lineage";
import type { GradeTier } from "./reasoner";
import { hashStatement } from "./statements";

/**
 * PROOF BUNDLES: a machine-checkable receipt for every claim, decision option, claim-backed model input and tool card.
 *
 * The lineage tracer (lineage.ts) walks an output down to its raw sources. A proof bundle is that walk reduced to what
 * a third party needs to check it without trusting OnCo: the SHA-256 of the output as shown, of every claim statement
 * under it (with its GRADE tier and its open defeaters), of every verbatim span a result was read from, of every
 * quoted statement, and the identifier and URL of every primary source. Each of those is a leaf; the leaves, sorted,
 * are folded into a Merkle root, and the root names the bundle.
 *
 *   buildProofBundle     one output's bundle, from traceLineage + the graph's own text
 *   verifyProofBundle    recompute every leaf and the root from the bundle, re-read every hash from the graph's raw
 *                        text, and rebuild the bundle: any difference is a named error
 *   buildProofManifest   every bundle's root by output, and one corpus root over all of them
 *   computeGraphSha256   the content hash of the whole argument graph the bundles were built from
 *
 * The root covers the bundle's content, not `builtFrom`: an edit elsewhere in the graph changes the graph hash but not
 * the root of an output it does not touch, so a root is a stable name for what one output rests on. A verifier checks
 * `builtFrom.graphSha256` against the graph it holds separately.
 *
 * What a bundle does not prove: that a stored span is what the source prints today. The statement and span hashes
 * are of OnCo's stored copies. scripts/reasoning/verify-spans.ts reads the live abstracts and keeps a hash-only ledger
 * of which spans were found there (src/data/recheck/source-snapshots.json).
 *
 * Server-only: it uses node:crypto and reaches the graph.
 */

// ---------------------------------------------------------------------------------------------------------------------
// Hashing
// ---------------------------------------------------------------------------------------------------------------------

/** SHA-256 of a string's UTF-8 bytes, as lowercase hex. */
export const sha256Hex = (s: string): string => createHash("sha256").update(s, "utf8").digest("hex");

/**
 * Deterministic JSON: object keys sorted by code unit, `undefined` and function members left out (as JSON.stringify
 * does), Maps written as objects of their entries in key order, Sets as sorted arrays of their canonical members.
 * Everything else is JSON.stringify's own output, so numbers and strings print exactly as they do there.
 */
const PLAIN_KEY = /^[A-Za-z0-9_$-]+$/;
const keyQuoteCache = new Map<string, string>();
const quoteKey = (k: string): string => {
  let hit = keyQuoteCache.get(k);
  if (hit !== undefined) return hit;
  hit = (PLAIN_KEY.test(k) ? `"${k}":` : `${JSON.stringify(k)}:`);
  if (keyQuoteCache.size < 4096) keyQuoteCache.set(k, hit);
  return hit;
};

export function canonicalJson(value: unknown): string {
  if (value === null) return "null";
  const t = typeof value;
  if (t === "string") return JSON.stringify(value);
  if (t === "boolean") return value ? "true" : "false";
  if (t === "number") return Number.isFinite(value as number) ? String(value) : "null";
  if (t === "bigint") return JSON.stringify((value as bigint).toString());
  if (value === undefined || t === "function" || t === "symbol") return "null";
  // Arrays and plain objects are built by concatenation: a graph hash serialises every record it holds.
  if (Array.isArray(value)) {
    const len = value.length;
    if (len === 0) return "[]";
    let out = "[";
    for (let i = 0; i < len; i++) {
      if (i) out += ",";
      if (i in value) out += canonicalJson(value[i]);
    }
    return out + "]";
  }
  if (value instanceof Map) {
    const keys = [...value.keys()].map(String).sort(cmp);
    const byKey = new Map([...value.entries()].map(([k, v]) => [String(k), v]));
    return `{${keys.filter(k => keep(byKey.get(k))).map(k => `${quoteKey(k)}${canonicalJson(byKey.get(k))}`).join(",")}}`;
  }
  if (value instanceof Set) return `[${[...value].map(canonicalJson).sort(cmp).join(",")}]`;
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj);
  const len = keys.length;
  if (len === 0) return "{}";
  if (len > 1) {
    let sorted = true;
    for (let i = 1; i < len; i++) {
      if (keys[i - 1] > keys[i]) { sorted = false; break; }
    }
    if (!sorted) {
      if (len <= 12) {
        for (let i = 1; i < len; i++) {
          const cur = keys[i];
          let j = i - 1;
          while (j >= 0 && keys[j] > cur) { keys[j + 1] = keys[j]; j--; }
          keys[j + 1] = cur;
        }
      } else {
        keys.sort();
      }
    }
  }
  let out = "{";
  let first = true;
  for (let i = 0; i < len; i++) {
    const k = keys[i];
    const v = obj[k];
    if (v !== undefined && typeof v !== "function" && typeof v !== "symbol") {
      if (first) first = false;
      else out += ",";
      out += quoteKey(k) + canonicalJson(v);
    }
  }
  return out + "}";
}
const keep = (v: unknown) => v !== undefined && typeof v !== "function" && typeof v !== "symbol";
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const HEX64 = /^[0-9a-f]{64}$/;

/**
 * A Merkle root over leaf hashes. The leaves are sorted and deduplicated, so the root does not depend on the order a
 * trace met them; an internal node is SHA-256 of `node:` + left + right, and an odd node at the end of a level is
 * carried up unchanged. The root of no leaves is SHA-256 of `empty`.
 */
export function merkleRoot(leaves: readonly string[]): string {
  let level = [...new Set(leaves)].sort(cmp);
  if (!level.length) return sha256Hex("empty");
  while (level.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < level.length; i += 2) next.push(i + 1 < level.length ? sha256Hex(`node:${level[i]}${level[i + 1]}`) : level[i]!);
    level = next;
  }
  return level[0]!;
}

// ---------------------------------------------------------------------------------------------------------------------
// The graph's content hash
// ---------------------------------------------------------------------------------------------------------------------

const byId = <T extends { id: string }>(xs: Iterable<T>) => [...xs].sort((a, b) => cmp(a.id, b.id));
const byCanonical = (xs: Iterable<unknown>) => [...xs].map(canonicalJson).sort(cmp);
const graphHashCache = new WeakMap<ArgumentGraph, { sha: string; sections: Record<string, string> }>();

/**
 * The SHA-256 of everything the argument graph holds: claims, defeaters, result bindings, cohorts, tool consumers,
 * model inputs, every cited result with its PMID and verbatim span, and the cancer parent map. Each section is hashed
 * over its members in a fixed order (by id, or by canonical JSON where a member has none), and the graph hash is the
 * hash of the section hashes, so listing order in the slice files does not move it and any edit to any record does.
 */
export function graphSectionHashes(g: ArgumentGraph): Record<string, string> {
  return graphHash(g).sections;
}
export function computeGraphSha256(g: ArgumentGraph): string {
  return graphHash(g).sha;
}
function hashJsonArray(items: readonly string[]): string {
  const hash = createHash("sha256");
  let buf = "[";
  for (let i = 0; i < items.length; i++) {
    if (i) buf += ",";
    buf += items[i];
    if (buf.length >= 65536) {
      hash.update(buf, "utf8");
      buf = "";
    }
  }
  hash.update(buf + "]", "utf8");
  return hash.digest("hex");
}

function hashMappedArray<T>(items: readonly T[], serialize: (item: T) => string): string {
  const hash = createHash("sha256");
  let buf = "[";
  for (let i = 0; i < items.length; i++) {
    if (i) buf += ",";
    buf += serialize(items[i]);
    if (buf.length >= 65536) {
      hash.update(buf, "utf8");
      buf = "";
    }
  }
  hash.update(buf + "]", "utf8");
  return hash.digest("hex");
}

function graphHash(g: ArgumentGraph) {
  const hit = graphHashCache.get(g);
  if (hit) return hit;
  const sections: Record<string, string> = {
    claims: hashMappedArray(byId(g.claims.values()), canonicalJson),
    defeaters: hashMappedArray(byId(g.defeaters), canonicalJson),
    bindings: hashMappedArray([...g.bindings.values()].sort((a, b) => cmp(a.result, b.result)), canonicalJson),
    cohorts: hashMappedArray(byId(g.cohorts.values()), canonicalJson),
    consumers: hashJsonArray(byCanonical(g.consumers)),
    inputs: hashMappedArray(byId(g.inputs), canonicalJson),
    results: hashMappedArray([...g.results.entries()].sort(([a], [b]) => cmp(a, b)), ([id, r]) => `{"id":${JSON.stringify(id)},"pmid":${JSON.stringify(r.pmid)},"result":${canonicalJson(r.result)}}`),
    cancerParents: hashMappedArray([...g.cancerParents.entries()].sort(([a], [b]) => cmp(a, b)), canonicalJson),
  };
  const out = { sha: sha256Hex(canonicalJson({ version: 1, sections })), sections };
  graphHashCache.set(g, out);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Bundles
// ---------------------------------------------------------------------------------------------------------------------

export type ProofSurface = "claim" | "decision-option" | "model-input" | "tool-card";

export type ProofTarget =
  | { kind: "claim"; claimId: string }
  | { kind: "decision-option"; modelId: string; optionId: string }
  | { kind: "model-input"; inputId: string }
  | { kind: "tool-card"; toolId: string; cardId: string };

export type ProofClaim = { id: string; statementSha256: string; tier: GradeTier; openDefeaters: string[] };
/** `spanSha256` is the hash of the normalised verbatim span (`hashStatement`); `contextSha256` of its second span, when it has one. */
export type ProofResult = { id: string; pmid: string; spanSha256: string; contextSha256?: string; supersedes?: string };
export type ProofStatement = { id: string; sha256: string; documentUrl: string; storedCopyIntact: boolean };
export type ProofSource = { kind: "pubmed" | "doi" | "nct" | "regulatory" | "search"; id: string; url: string };

export type ProofBundle = {
  version: 1;
  /** `textSha256`: a claim's normalised statement, or the canonical JSON of the option, input or card record as stored. */
  output: { surface: ProofSurface; id: string; textSha256: string };
  claims: ProofClaim[];
  results: ProofResult[];
  statements: ProofStatement[];
  sources: ProofSource[];
  merkleRoot: string;
  builtFrom: { graphSha256: string };
};

/** The output id a bundle carries: `claimId`, `modelId/optionId`, `inputId`, `toolId#cardId`. */
export function proofOutputId(t: ProofTarget): string {
  switch (t.kind) {
    case "claim": return t.claimId;
    case "decision-option": return `${t.modelId}/${t.optionId}`;
    case "model-input": return t.inputId;
    case "tool-card": return `${t.toolId}#${t.cardId}`;
  }
}

/** The target an output id names. Model ids hold no `/` and tool ids no `#`: the first one splits. */
export function proofTargetOf(output: { surface: ProofSurface; id: string }): ProofTarget {
  const split = (sep: string): [string, string] => { const i = output.id.indexOf(sep); return i < 0 ? [output.id, ""] : [output.id.slice(0, i), output.id.slice(i + 1)]; };
  switch (output.surface) {
    case "claim": return { kind: "claim", claimId: output.id };
    case "model-input": return { kind: "model-input", inputId: output.id };
    case "decision-option": { const [modelId, optionId] = split("/"); return { kind: "decision-option", modelId, optionId }; }
    case "tool-card": { const [toolId, cardId] = split("#"); return { kind: "tool-card", toolId, cardId }; }
  }
}

/** The output record as stored, or undefined when the target does not resolve. */
function outputRecord(g: ArgumentGraph, t: ProofTarget, ctx: LineageContext): unknown {
  switch (t.kind) {
    case "claim": return g.claims.get(t.claimId);
    case "model-input": return g.inputs.find(i => i.id === t.inputId);
    case "decision-option": return ctx.models.find(m => m.id === t.modelId)?.options.find(o => o.id === t.optionId);
    case "tool-card": return ctx.tools.find(x => x.id === t.toolId)?.cards.find(c => c.id === t.cardId);
  }
}

/** The SHA-256 of the output as shown, or undefined when the target does not resolve. */
export function outputTextSha256(g: ArgumentGraph, t: ProofTarget, ctx: LineageContext): string | undefined {
  const rec = outputRecord(g, t, ctx);
  if (rec === undefined) return undefined;
  return t.kind === "claim" ? hashStatement((rec as { statement: string }).statement) : sha256Hex(canonicalJson(rec));
}

/** The leaves of a bundle, one per output, claim, result, statement and source, each hashed with its kind. */
export function proofLeaves(b: Pick<ProofBundle, "output" | "claims" | "results" | "statements" | "sources">): string[] {
  const leaf = (kind: string, v: unknown) => sha256Hex(`leaf:${kind}:${canonicalJson(v)}`);
  return [
    leaf("output", b.output),
    ...b.claims.map(c => leaf("claim", c)),
    ...b.results.map(r => leaf("result", r)),
    ...b.statements.map(s => leaf("statement", s)),
    ...b.sources.map(s => leaf("source", s)),
  ];
}

type D<K extends LineageNodeData["kind"]> = Extract<LineageNodeData, { kind: K }>;
const isKind = <K extends LineageNodeData["kind"]>(n: LineageNode, k: K): n is LineageNode & { data: D<K> } => n.data.kind === k;

const uniqueSorted = <T>(xs: T[], key: (x: T) => string): T[] => {
  const m = new Map<string, T>();
  for (const x of xs) if (!m.has(key(x))) m.set(key(x), x);
  return [...m.entries()].sort(([a], [b]) => cmp(a, b)).map(([, x]) => x);
};

/** A claim's open defeaters, its own (not its premises': each premise is its own leaf), sorted. */
const openDefeatersOf = (g: ArgumentGraph, claimId: string) => g.defeatersOn(claimId).filter(d => d.status === "open").map(d => d.id).sort(cmp);

/**
 * The proof bundle of one output. Throws when the output does not exist: there is nothing to prove. A lineage with a
 * broken hop still gives a bundle (of what resolves); `verifyProofBundle` reports the broken hop.
 */
export function buildProofBundle(g: ArgumentGraph, target: ProofTarget, ctx: LineageContext): ProofBundle {
  const textSha256 = outputTextSha256(g, target, ctx);
  if (!textSha256) throw new Error(`proof: ${target.kind} ${proofOutputId(target)} does not exist`);
  const trace = traceLineage(g, target, { context: ctx });
  return buildProofBundleFromTrace(g, target, trace, textSha256);
}

function buildProofBundleFromTrace(
  g: ArgumentGraph,
  target: ProofTarget,
  trace: ReturnType<typeof traceLineage>,
  textSha256: string,
): ProofBundle {
  const nodes = walkLineage(trace.root);

  const claims = uniqueSorted(nodes.filter(n => isKind(n, "claim")).map(n => {
    const d = n.data as D<"claim">;
    const c = g.claims.get(d.claimId)!;
    return { id: d.claimId, statementSha256: hashStatement(c.statement), tier: d.tier, openDefeaters: openDefeatersOf(g, d.claimId) };
  }), c => c.id);

  const results = uniqueSorted(nodes.filter(n => isKind(n, "paper-result") && g.results.has((n.data as D<"paper-result">).resultId)).map(n => {
    const id = (n.data as D<"paper-result">).resultId;
    const cited = g.results.get(id)!;
    return resultLeaf(id, cited.pmid, cited.result);
  }), r => r.id);

  const statements = uniqueSorted(nodes.filter(n => isKind(n, "statement")).map(n => {
    const d = n.data as D<"statement">;
    return { id: d.statementId, sha256: d.sha256, documentUrl: d.url, storedCopyIntact: d.hashVerified };
  }), s => `${s.id}\u0000${s.documentUrl}`);

  const sources: ProofSource[] = [];
  for (const n of nodes) {
    const d = n.data;
    if (d.kind === "paper") {
      sources.push({ kind: "pubmed", id: d.pmid, url: d.pubmedUrl });
      if (d.doi && d.doiUrl) sources.push({ kind: "doi", id: d.doi, url: d.doiUrl });
    } else if (d.kind === "trial" && d.registryId && d.url) sources.push({ kind: "nct", id: d.registryId, url: d.url });
    else if (d.kind === "registry-trial") sources.push({ kind: "nct", id: d.nctId, url: d.url });
    else if (d.kind === "regulatory") sources.push({ kind: "regulatory", id: d.recordId, url: d.url });
    else if (d.kind === "search") sources.push({ kind: "search", id: `${d.registry}:${d.on}:${sha256Hex(d.query).slice(0, 12)}`, url: d.url });
  }

  const body = {
    output: { surface: target.kind, id: proofOutputId(target), textSha256 },
    claims,
    results,
    statements,
    sources: uniqueSorted(sources, s => `${s.kind}\u0000${s.id}\u0000${s.url}`),
  };
  return { version: 1, ...body, merkleRoot: merkleRoot(proofLeaves(body)), builtFrom: { graphSha256: computeGraphSha256(g) } };
}

function resultLeaf(id: string, pmid: string, r: { source: { text: string }; context?: { text: string } } & object): ProofResult {
  const supersedes = "supersedes" in r && typeof r.supersedes === "string" ? r.supersedes : undefined;
  return {
    id, pmid, spanSha256: hashStatement(r.source.text),
    ...(r.context?.text ? { contextSha256: hashStatement(r.context.text) } : {}),
    ...(supersedes ? { supersedes } : {}),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Verification
// ---------------------------------------------------------------------------------------------------------------------

export const PROOF_ERROR_CODES = [
  "malformed", "merkle-root-mismatch", "graph-mismatch", "missing-output", "output-text-mismatch",
  "dangling-claim", "claim-statement-mismatch", "claim-tier-mismatch", "claim-open-defeaters-mismatch", "dangling-defeater",
  "dangling-result", "result-pmid-mismatch", "result-span-mismatch", "result-context-mismatch", "result-supersedes-mismatch",
  "dangling-statement", "statement-hash-mismatch", "statement-copy-not-intact", "dangling-source", "broken-lineage", "rebuild-mismatch",
] as const;
export type ProofErrorCode = (typeof PROOF_ERROR_CODES)[number];

export type ProofVerification = { valid: boolean; errors: string[] };

/**
 * Check a bundle against the graph it claims to be built from. Every error is `<code>: <detail>`, one per fault:
 *
 *   1. the bundle's own arithmetic: every hash is 64 hex, and the leaves fold to `merkleRoot`
 *   2. each leaf against the graph's raw text: a claim's statement re-hashed, its tier re-graded, its open defeaters
 *      re-read; a result's span and context re-hashed from the corpus record; a statement's hash looked up in the
 *      registry and its stored copy re-hashed; each source resolved to a paper, trial, regulatory record or search
 *   3. a rebuild from the graph: the same output must give the same claims, results, statements and sources, so a
 *      leaf removed from the bundle, or one the graph has gained, is caught as well as one altered
 */
export function verifyProofBundle(bundle: ProofBundle, g: ArgumentGraph, ctx: LineageContext): ProofVerification {
  const errors: string[] = [];
  const err = (code: ProofErrorCode, detail: string) => errors.push(`${code}: ${detail}`);

  // 1. Arithmetic
  if (bundle.version !== 1) err("malformed", `version ${String(bundle.version)}`);
  const hashes: [string, string][] = [
    ["merkleRoot", bundle.merkleRoot], ["builtFrom.graphSha256", bundle.builtFrom?.graphSha256], ["output.textSha256", bundle.output?.textSha256],
    ...bundle.claims.map(c => [`claim ${c.id}`, c.statementSha256] as [string, string]),
    ...bundle.results.flatMap(r => [[`result ${r.id}`, r.spanSha256], ...(r.contextSha256 !== undefined ? [[`result ${r.id} context`, r.contextSha256]] : [])] as [string, string][]),
    ...bundle.statements.map(s => [`statement ${s.id}`, s.sha256] as [string, string]),
  ];
  for (const [at, h] of hashes) if (typeof h !== "string" || !HEX64.test(h)) err("malformed", `${at} is not a SHA-256 (${String(h)})`);
  const recomputed = merkleRoot(proofLeaves(bundle));
  if (recomputed !== bundle.merkleRoot) err("merkle-root-mismatch", `leaves fold to ${recomputed}, bundle says ${bundle.merkleRoot}`);
  const graphSha = computeGraphSha256(g);
  if (bundle.builtFrom?.graphSha256 !== graphSha) err("graph-mismatch", `built from ${bundle.builtFrom?.graphSha256}, graph is ${graphSha}`);

  // 2. Leaves against the graph's raw text
  const target = proofTargetOf(bundle.output);
  const text = outputTextSha256(g, target, ctx);
  if (!text) err("missing-output", `${bundle.output.surface} ${bundle.output.id} does not exist`);
  else if (text !== bundle.output.textSha256) err("output-text-mismatch", `${bundle.output.id}: shown text hashes to ${text}, bundle says ${bundle.output.textSha256}`);

  for (const c of bundle.claims) {
    const claim = g.claims.get(c.id);
    if (!claim) { err("dangling-claim", `${c.id} is not a claim of the graph`); continue; }
    const sha = hashStatement(claim.statement);
    if (sha !== c.statementSha256) err("claim-statement-mismatch", `${c.id}: statement hashes to ${sha}, bundle says ${c.statementSha256}`);
    const all = new Map(g.defeatersOn(c.id).map(d => [d.id, d]));
    for (const d of c.openDefeaters) if (!all.has(d)) err("dangling-defeater", `${c.id}: ${d} is not a defeater on the claim`);
    const open = openDefeatersOf(g, c.id);
    if (canonicalJson(open) !== canonicalJson(c.openDefeaters)) err("claim-open-defeaters-mismatch", `${c.id}: open defeaters are [${open.join(", ")}], bundle says [${c.openDefeaters.join(", ")}]`);
  }

  for (const r of bundle.results) {
    const cited = g.results.get(r.id);
    if (!cited) { err("dangling-result", `${r.id} is not a cited result of the corpus`); continue; }
    const want = resultLeaf(r.id, cited.pmid, cited.result);
    if (want.pmid !== r.pmid) err("result-pmid-mismatch", `${r.id}: read from PMID ${want.pmid}, bundle says ${r.pmid}`);
    if (want.spanSha256 !== r.spanSha256) err("result-span-mismatch", `${r.id}: verbatim span hashes to ${want.spanSha256}, bundle says ${r.spanSha256}`);
    if (want.contextSha256 !== r.contextSha256) err("result-context-mismatch", `${r.id}: context span hashes to ${want.contextSha256 ?? "none"}, bundle says ${r.contextSha256 ?? "none"}`);
    if (want.supersedes !== r.supersedes) err("result-supersedes-mismatch", `${r.id}: supersedes ${want.supersedes ?? "nothing"}, bundle says ${r.supersedes ?? "nothing"}`);
  }

  for (const s of bundle.statements) {
    const rec = ctx.registry.byId.get(s.id);
    if (!rec) { err("dangling-statement", `${s.id} is not in the statement registry`); continue; }
    if (rec.sha256 !== s.sha256) err("statement-hash-mismatch", `${s.id}: registry holds ${rec.sha256}, bundle says ${s.sha256}`);
    const intact = hashStatement(rec.text) === rec.sha256 && rec.id.endsWith(rec.sha256.slice(0, 12));
    if (!intact || !s.storedCopyIntact) err("statement-copy-not-intact", `${s.id}: the stored copy ${intact ? "is intact but the bundle says it is not" : "no longer hashes to its id"}`);
  }

  for (const s of bundle.sources) if (!sourceResolves(s, ctx)) err("dangling-source", `${s.kind} ${s.id} does not resolve in the corpus`);

  // 3. Rebuild
  if (text) {
    const trace = traceLineage(g, target, { context: ctx });
    for (const b of trace.summary.broken) err("broken-lineage", `${b.code} at ${b.at}: ${b.detail}`);
    const rebuilt = buildProofBundleFromTrace(g, target, trace, text);
    const diff = <T>(name: string, a: T[], b: T[], key: (x: T) => string) => {
      const ka = new Map(a.map(x => [key(x), canonicalJson(x)])), kb = new Map(b.map(x => [key(x), canonicalJson(x)]));
      const missing = [...kb.keys()].filter(k => !ka.has(k)), extra = [...ka.keys()].filter(k => !kb.has(k));
      const changed = [...ka.keys()].filter(k => kb.has(k) && ka.get(k) !== kb.get(k));
      if (missing.length || extra.length || changed.length) {
        err("rebuild-mismatch", `${name}: ${[missing.length ? `missing ${missing.slice(0, 5).join(", ")}` : "", extra.length ? `not in the lineage ${extra.slice(0, 5).join(", ")}` : "", changed.length ? `differ ${changed.slice(0, 5).join(", ")}` : ""].filter(Boolean).join("; ")}`);
      }
    };
    diff("claims", bundle.claims, rebuilt.claims, c => c.id);
    diff("results", bundle.results, rebuilt.results, r => r.id);
    diff("statements", bundle.statements, rebuilt.statements, s => `${s.id} ${s.documentUrl}`);
    diff("sources", bundle.sources, rebuilt.sources, s => `${s.kind}:${s.id}`);
    // The tier is the grader's, read through the lineage (a premise cycle has none): checked here, against the rebuild.
    const tiers = new Map(rebuilt.claims.map(c => [c.id, c.tier]));
    for (const c of bundle.claims) {
      const t = tiers.get(c.id);
      if (t !== undefined && t !== c.tier) err("claim-tier-mismatch", `${c.id}: grades ${t}, bundle says ${c.tier}`);
    }
    if (rebuilt.merkleRoot !== bundle.merkleRoot && !errors.length) err("rebuild-mismatch", `rebuilt root ${rebuilt.merkleRoot}, bundle says ${bundle.merkleRoot}`);
  }

  return { valid: errors.length === 0, errors };
}

const doiCache = new WeakMap<LineageContext, Set<string>>();
const doisOf = (ctx: LineageContext) => {
  let s = doiCache.get(ctx);
  if (!s) doiCache.set(ctx, (s = new Set([...ctx.papersByPmid.values()].flatMap(p => (p.doi ? [p.doi] : [])))));
  return s;
};

function sourceResolves(s: ProofSource, ctx: LineageContext): boolean {
  switch (s.kind) {
    case "pubmed": return /^\d+$/.test(s.id) && (!ctx.papersByPmid.size || ctx.papersByPmid.has(s.id));
    case "doi": return doisOf(ctx).has(s.id);
    case "nct": return /^(NCT\d{8}|ISRCTN\d+|ACTRN\d+)$/.test(s.id);
    case "regulatory": return ctx.regulatory.some(r => r.id === s.id);
    case "search": return /^https?:\/\//.test(s.url);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Every output, and the manifest
// ---------------------------------------------------------------------------------------------------------------------

/** Every output that carries a proof: each claim, each option of each model, each claim-backed input, each tool card. */
export function proofTargets(g: ArgumentGraph, ctx: LineageContext): Record<"claims" | "options" | "inputs" | "toolCards", ProofTarget[]> {
  return {
    claims: [...g.claims.keys()].sort(cmp).map(claimId => ({ kind: "claim" as const, claimId })),
    options: ctx.models.flatMap(m => m.options.map(o => ({ kind: "decision-option" as const, modelId: m.id, optionId: o.id }))),
    inputs: g.inputs.filter(i => i.basis === "claim").map(i => ({ kind: "model-input" as const, inputId: i.id })),
    toolCards: ctx.tools.flatMap(t => t.cards.map(c => ({ kind: "tool-card" as const, toolId: t.id, cardId: c.id }))),
  };
}

export type ProofBundles = Record<"claims" | "options" | "inputs" | "toolCards", ProofBundle[]>;

export function buildAllProofBundles(g: ArgumentGraph, ctx: LineageContext): ProofBundles {
  const t = proofTargets(g, ctx);
  const build = (xs: ProofTarget[]) => xs.map(x => buildProofBundle(g, x, ctx));
  return { claims: build(t.claims), options: build(t.options), inputs: build(t.inputs), toolCards: build(t.toolCards) };
}

export type ProofManifest = {
  version: 1;
  graphSha256: string;
  /** Merkle root over `<surface>|<id>|<root>` of every bundle: one hash for every proof in the corpus. */
  merkleRoot: string;
  /**
   * Merkle root over `claim|<id>|<root>` of the claim bundles alone (`claimProofRoots`): the root the reasoning API's
   * index.json carries as `proof.claimsMerkleRoot` and the /reasoning/ page prints. `build-proof-api.ts --check` holds
   * the two equal, with `graphSha256`, so the page and the manifest cannot drift apart unnoticed.
   */
  claimsMerkleRoot: string;
  /** The section hashes the graph hash is made of, so a verifier can say which part of the graph changed. */
  graphSections: Record<string, string>;
  counts: { claims: number; options: number; inputs: number; toolCards: number; total: number; distinctRoots: number; judgmentInputs: number };
  /** Output id to the root of its bundle; the bundle is `proofs/<root>.json`. */
  index: { claims: Record<string, string>; options: Record<string, string>; inputs: Record<string, string>; toolCards: Record<string, string> };
};

/** The roots of every bundle, and one corpus root over them. */
export function buildProofManifest(g: ArgumentGraph, ctx: LineageContext, bundles: ProofBundles = buildAllProofBundles(g, ctx)): ProofManifest {
  const index = (bs: ProofBundle[]) => Object.fromEntries(bs.map(b => [b.output.id, b.merkleRoot]).sort(([a], [b]) => cmp(a!, b!)));
  const all = [...bundles.claims, ...bundles.options, ...bundles.inputs, ...bundles.toolCards];
  return {
    version: 1,
    graphSha256: computeGraphSha256(g),
    merkleRoot: merkleRoot(all.map(b => sha256Hex(`${b.output.surface}|${b.output.id}|${b.merkleRoot}`))),
    claimsMerkleRoot: claimsRootOf(bundles.claims.map(b => [b.output.id, b.merkleRoot])),
    graphSections: graphSectionHashes(g),
    counts: {
      claims: bundles.claims.length, options: bundles.options.length, inputs: bundles.inputs.length, toolCards: bundles.toolCards.length,
      total: all.length, distinctRoots: new Set(all.map(b => b.merkleRoot)).size, judgmentInputs: g.inputs.filter(i => i.basis !== "claim").length,
    },
    index: { claims: index(bundles.claims), options: index(bundles.options), inputs: index(bundles.inputs), toolCards: index(bundles.toolCards) },
  };
}

/** The Merkle root over `claim|<claimId>|<root>` of a set of claim bundle roots; the order they come in does not matter. */
export const claimsRootOf = (roots: Iterable<readonly [string, string]>): string => merkleRoot([...roots].map(([id, r]) => sha256Hex(`claim|${id}|${r}`)));

/** The root of the claim bundles alone, for claims.json: a Merkle root over `<claimId>|<root>`. */
export function claimProofRoots(g: ArgumentGraph, ctx: LineageContext): { roots: Map<string, string>; merkleRoot: string } {
  const roots = new Map<string, string>();
  for (const id of [...g.claims.keys()].sort(cmp)) roots.set(id, buildProofBundle(g, { kind: "claim", claimId: id }, ctx).merkleRoot);
  return { roots, merkleRoot: claimsRootOf(roots) };
}

/**
 * Whether a proof manifest and the reasoning API's index.json describe the same graph and the same claim proofs: the
 * index's `proof.graphSha256` and `proof.claimsMerkleRoot` against the manifest's, and the manifest's own claims root
 * against the claim roots in its index. Each difference is one line naming both values; an empty list means they agree.
 * An index with no `proof` block is itself an error: the page would print nothing to check against.
 */
export function crossCheckManifest(manifest: Pick<ProofManifest, "graphSha256" | "claimsMerkleRoot" | "index">, index?: { proof?: { graphSha256?: string; claimsMerkleRoot?: string } }): string[] {
  const errors: string[] = [];
  const fromIndex = claimsRootOf(Object.entries(manifest.index.claims));
  if (manifest.claimsMerkleRoot !== fromIndex) errors.push(`manifest claimsMerkleRoot ${manifest.claimsMerkleRoot} is not the root of its own claim index (${fromIndex})`);
  if (!index) return errors;
  if (!index.proof) return [...errors, "index.json has no proof block"];
  if (index.proof.graphSha256 !== manifest.graphSha256) errors.push(`index.json graphSha256 ${index.proof.graphSha256} differs from manifest ${manifest.graphSha256}`);
  if (index.proof.claimsMerkleRoot !== manifest.claimsMerkleRoot) errors.push(`index.json claimsMerkleRoot ${index.proof.claimsMerkleRoot} differs from manifest ${manifest.claimsMerkleRoot}`);
  return errors;
}
