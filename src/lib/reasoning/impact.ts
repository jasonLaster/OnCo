import { graph } from "../graph";
import { interventionDrugs } from "./intervention";
import type { DecisionTool } from "../decision-tool-core";
import type { ArgumentGraph } from "./argument";
import { bindingModel, bindingOptions, type CompiledCardBinding } from "./decision-compiler";
import { buildProofBundleV2ForToolCard, proofContextV2, type ReleaseManifestV2 } from "./proof-v2";
import { regulatoryForPassage } from "./lineage";

type Tools = readonly DecisionTool[];
type Kind = "result" | "binding" | "claim" | "defeater" | "option" | "input" | "card" | "regulatory";
type Node = `${Kind}:${string}`;

/** Index the reverse of each dependency once. The visited set breaks cycles through a defeater's basis.
 * Restrict output receipts to the tools under review, even when the graph has other consumers. */
function propagate(g: ArgumentGraph, tools: Tools, seeds: Node[]) {
  const ctx = proofContextV2(g, tools);
  const edges = new Map<Node, Set<Node>>();
  const link = (from: Node, to: Node) => {
    const targets = edges.get(from) ?? new Set<Node>();
    targets.add(to);
    edges.set(from, targets);
  };
  for (const r of ctx.regulatory) {
    if (r.supersedes) link(`regulatory:${r.supersedes}`, `regulatory:${r.id}`);
    // Only document-level records can use the document-wide declared consumers.
    // For tables the actual quoted row supplies these edges below.
    if (!regulatoryForPassage(ctx, r.url).includes(r)) continue;
    for (const c of r.affectedClaims) link(`regulatory:${r.id}`, `claim:${c}`);
    for (const id of r.affectedToolCards) link(`regulatory:${r.id}`, `card:${id}`);
  }
  const quote = (url: string, text: string, to: Node) => {
    for (const r of regulatoryForPassage(ctx, url, text)) link(`regulatory:${r.id}`, to);
  };
  // A statement can also be quoted through a mirror. Index all its owners, even
  // when the declaring record only lists cards that quote its primary URL.
  for (const statement of ctx.registry.records) {
    const owners = ctx.registry.links.get(statement.id)!;
    for (const url of [statement.url, ...owners.mirrors]) {
      for (const id of owners.citedByClaims) quote(url, statement.text, `claim:${id}`);
      for (const id of owners.citedByDefeaters) quote(url, statement.text, `defeater:${id}`);
      for (const id of owners.citedByToolCards) quote(url, statement.text, `card:${id}`);
    }
  }
  for (const [id, { result }] of g.results) {
    if (result.source.url) quote(result.source.url, result.source.text, `result:${id}`);
    if ("supersedes" in result && result.supersedes) link(`result:${result.supersedes}`, `result:${id}`);
    if (g.bindings.has(id)) link(`result:${id}`, `binding:${id}`);
  }
  for (const c of g.claims.values()) {
    const claim: Node = `claim:${c.id}`;
    for (const line of c.evidence) {
      if (line.result) link(g.bindings.has(line.result) ? `binding:${line.result}` : `result:${line.result}`, claim);
      if (line.quote) quote(line.quote.url, line.quote.text, claim);
    }
    for (const p of c.premises) link(`claim:${p}`, claim);
    for (const d of g.defeatersOn(c.id)) {
      link(`defeater:${d.id}`, claim);
    }
  }
  for (const d of g.defeaters) {
    const to: Node = `defeater:${d.id}`;
    if ("result" in d.target) link(`result:${d.target.result}`, to);
    for (const basis of [d.basis, d.resolution?.basis]) {
      if (!basis) continue;
      if ("result" in basis) link(`result:${basis.result}`, to);
      else if ("claim" in basis) link(`claim:${basis.claim}`, to);
      else quote(basis.quote.url, basis.quote.text, to);
    }
  }
  for (const model of ctx.models) for (const o of model.options) {
    const to: Node = `option:${model.id}/${o.id}`;
    for (const arg of [...o.argumentsFor, ...o.argumentsAgainst]) link(`claim:${arg.claim}`, to);
    for (const u of o.uncertainties) link(`claim:${u}`, to);
  }
  for (const i of g.inputs) if (i.basis === "claim" && i.claim) {
    link(`claim:${i.claim}`, `input:${i.id}`);
    if (i.use.includes("#")) link(`input:${i.id}`, `card:${i.use}`);
  }
  const cards = new Map<string, [string, string]>();
  for (const tool of tools) for (const card of tool.cards) {
    const id = `${tool.id}#${card.id}`;
    cards.set(id, [tool.id, card.id]);
    const to: Node = `card:${id}`;
    for (const q of card.quotes) quote(q.source.url, q.text, to);
    if (card.supportingClaim) link(`claim:${card.supportingClaim}`, to);
    if (!tool.compiled) {
      for (const u of g.consumers) if (u.tool === tool.id && u.card === card.id)
        for (const c of u.claims) link(`claim:${c}`, to);
      continue;
    }
    const model = bindingModel(tool.compiled, card.id);
    const binding = tool.compiled.cards?.[card.id] as CompiledCardBinding | undefined;
    for (const o of binding ? bindingOptions(binding) : [card.id]) link(`option:${model}/${o}`, to);
    for (const c of binding?.claims ?? []) link(`claim:${c}`, to);
  }

  const reached = new Set(seeds);
  for (const node of reached) for (const next of edges.get(node) ?? []) reached.add(next);
  const ids = (kind: Kind) => [...reached].filter(k => k.startsWith(kind + ":")).map(k => k.slice(kind.length + 1)).sort();
  // An objection on the changed claim needs review. It only propagates to other claims when
  // its basis or target itself changed, not just because two claims cite a common result.
  const claimIds = ids("claim");
  const defeaterIds = new Set(ids("defeater"));
  for (const id of claimIds) for (const d of g.defeatersOn(id)) defeaterIds.add(d.id);
  const cardIds = ids("card").filter(id => cards.has(id));
  const contentRoots = Object.fromEntries(cardIds.map(id => {
    const [tool, card] = cards.get(id)!;
    return [id, buildProofBundleV2ForToolCard(g, tool, card, ctx).contentRoot];
  }));
  return {
    resultIds: ids("result"), bindingIds: ids("binding"), claimIds, defeaterIds: [...defeaterIds].sort(),
    optionIds: ids("option"), inputIds: ids("input"), regulatoryIds: ids("regulatory"), cardIds, contentRoots,
  };
}

/** Accept a result id or a PMID (every extraction from that paper). */
export function impactOfResultChange(g: ArgumentGraph, tools: Tools, resultId: string) {
  const ids = g.results.has(resultId) ? [resultId] : [...g.results].filter(([, r]) => r.pmid === resultId).map(([id]) => id);
  if (!ids.length) throw new Error(`Unknown result or PMID: ${resultId}`);
  return propagate(g, tools, ids.map<Node>(id => `result:${id}`));
}

export function impactOfRegulatoryChange(g: ArgumentGraph, tools: Tools, recordId: string) {
  const records = proofContextV2(g, tools).regulatory;
  const exact = records.find(r => r.id === recordId);
  const matches = exact ? [exact] : records.filter(r => `${r.authority}-${r.identifier}`.toLowerCase() === recordId.toLowerCase());
  if (!matches.length) throw new Error(`Unknown regulatory record: ${recordId}`);
  return propagate(g, tools, matches.map<Node>(r => `regulatory:${r.id}`));
}

/** Simulate withdrawal without mutating the shared registry. Roots identify
 * receipts to revisit, not hypothetical replacements. Include cancer roll-ups. */
export function traceRegulatoryWithdrawal(recordId: string, g: ArgumentGraph, tools: Tools) {
  const impact = impactOfRegulatoryChange(g, tools, recordId);
  const routes = new Set<string>();
  const corpus = graph();
  const addCancer = (id: string) => {
    const seen = new Set<string>();
    for (let c: string | undefined = id; c && !seen.has(c); c = g.cancerParents.get(c)) {
      seen.add(c);
      if (corpus.get(c)?.kind === "cancer") routes.add(`/cancers/${c}/`);
    }
  };
  const addDrugs = (ids: string[]) => {
    for (const id of ids) if (corpus.get(id)?.kind === "drug") routes.add(`/drugs/${id}/`);
  };
  for (const id of impact.claimIds) {
    const claim = g.claims.get(id);
    if (!claim) continue;
    addCancer(claim.situation.cancer);
    addDrugs(interventionDrugs(claim.intervention));
  }
  const options = new Set(impact.optionIds);
  for (const model of proofContextV2(g, tools).models) for (const option of model.options) {
    if (!options.has(`${model.id}/${option.id}`)) continue;
    addCancer(model.situation.cancer);
    addDrugs(interventionDrugs(option.intervention));
  }
  const affectedTools = new Set(impact.cardIds.map(id => id.split("#")[0]));
  for (const tool of tools) if (affectedTools.has(tool.id)) {
    routes.add(`/tools/${tool.id}/`);
    addCancer(tool.cancerId);
    for (const id of tool.entityIds) if (corpus.get(id)?.kind === "cancer") addCancer(id);
    addDrugs(tool.entityIds);
  }
  return { ...impact, withdrawn: [recordId], routes: [...routes].sort() };
}

export function impactOfClaimChange(g: ArgumentGraph, tools: Tools, claimId: string) {
  if (!g.claims.has(claimId)) throw new Error(`Unknown claim: ${claimId}`);
  return propagate(g, tools, [`claim:${claimId}`]);
}

/** Include added and removed outputs. A release-wide graph change alone moves no output. */
export function diffReleaseImpacts(before: ReleaseManifestV2, after: ReleaseManifestV2, predictedIds: Iterable<string>) {
  const predicted = new Set(predictedIds);
  const all = new Set([...Object.keys(before.contentRoots), ...Object.keys(after.contentRoots)]);
  const changed = [...all].filter(id => before.contentRoots[id] !== after.contentRoots[id]).sort();
  const changes = changed.map(id => ({ id, before: before.contentRoots[id] ?? null, after: after.contentRoots[id] ?? null }));
  const actual = new Set(changed);
  const missedPredicted = [...predicted].filter(id => !actual.has(id)).sort();
  const unexpectedChanged = changed.filter(id => !predicted.has(id));
  return { changed, changes, missedPredicted, unexpectedChanged, matches: !missedPredicted.length && !unexpectedChanged.length };
}
