import { argumentGraph, decisionModels } from "@/data/reasoning";
import { graph } from "@/lib/graph";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { optionSituations } from "@/lib/reasoning/decision";
import { bindingModel, bindingOptions, type CompiledCardBinding } from "@/lib/reasoning/decision-compiler";
import { canonicalJson, computeGraphSha256 } from "@/lib/reasoning/proof";
import { normalizeSituation } from "@/lib/reasoning/situation";
import { trialsOfResult } from "@/lib/reasoning/trial-outcomes";
import { ownRegistryIds } from "../../trial-participation";
import { pilotTargets } from "./targets";

const unique = (ids: Iterable<string>) => [...new Set(ids)].sort();
type Edges = Map<string, Set<string>>;
function link(edges: Edges, from: string, to: string) {
  if (!edges.has(from)) edges.set(from, new Set());
  edges.get(from)!.add(to);
}
function closure(seeds: Iterable<string>, edges: Edges) {
  const reached = new Set(seeds);
  for (const id of reached) for (const next of edges.get(id) ?? []) reached.add(next);
  return reached;
}

type Registration = {
  nct: string;
  owners: string[];
  questions: { claim: string; on: string; url: string; searchIndex: number }[];
  evidence: { result: string; trial: string; enclosing: boolean }[];
  objections: { id: string; path: "literal" | "basis" | "target" | "cited"; result?: string; trial?: string }[];
};

export function buildManifest() {
  const g = argumentGraph();
  const owners = ownRegistryIds(graph().kind("trial"));
  const byNct: Edges = new Map();
  for (const [trial, ids] of owners) for (const nct of ids) link(byNct, nct, trial);
  const rows = new Map<string, Registration>();
  function registration(nct: string) {
    if (!rows.has(nct)) rows.set(nct, { nct, owners: unique(byNct.get(nct) ?? []), questions: [], evidence: [], objections: [] });
    return rows.get(nct)!;
  }

  const premises: Edges = new Map(), dependents: Edges = new Map(), targets: Edges = new Map();
  const absences = [...g.claims.values()].filter(c => c.kind === "absence");
  for (const c of absences) c.searches.forEach((s, searchIndex) => {
    for (const nct of s.ongoingTrials ?? []) registration(nct).questions.push({ claim: c.id, on: s.on, url: s.url, searchIndex });
  });
  for (const c of g.claims.values()) {
    for (const p of c.premises) { link(premises, p, c.id); link(dependents, p, c.id); }
    for (const a of c.assumptions ?? []) {
      for (const p of [...a.warrant ?? [], a.untestedPer]) if (p) link(dependents, p, c.id);
    }
    for (const d of g.defeatersOn(c.id)) {
      link(targets, d.id, c.id);
      for (const b of [d.basis, d.resolution?.basis]) if (b && "claim" in b) link(dependents, b.claim, c.id);
    }
  }
  const options = decisionModels.flatMap(m => m.options.map(o => ({
    id: m.id + "/" + o.id, model: m.id,
    claims: [...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim).concat(o.uncertainties),
    branches: optionSituations(o).map(s => m.id + "/" + canonicalJson(Object.fromEntries(
      Object.entries(normalizeSituation(s, g.cancerParents)).map(([k, v]) => [k, Array.isArray(v) ? [...v].sort() : v])))),
  })));
  const resultIds = (claim: string) => unique(g.claims.get(claim)?.evidence.flatMap(l => l.result ? [l.result] : []) ?? []);
  const cited = unique(options.flatMap(o => o.claims).flatMap(id => [id, ...g.premisesOf(id)]));
  const results = unique(cited.flatMap(resultIds));
  const papers: Edges = new Map();
  for (const result of results) {
    const r = g.results.get(result)!;
    link(papers, r.pmid, result);
    const owner = "cohort" in r.result && r.result.cohort ? g.cohorts.get(r.result.cohort)?.trial : undefined;
    for (const trial of trialsOfResult(g, result)) for (const nct of owners.get(trial) ?? [])
      registration(nct).evidence.push({ result, trial, enclosing: trial !== owner });
  }
  const open = g.defeaters.filter(d => d.status === "open");
  const ancestors: Edges = new Map();
  for (const [p, children] of dependents) for (const child of children) link(ancestors, child, p);
  const bearing = closure(options.flatMap(o => o.claims), ancestors);
  const decisionDefeaters = unique(open.filter(d => [...targets.get(d.id) ?? []].some(c => bearing.has(c))).map(d => d.id));
  for (const d of open) {
    for (const nct of unique(JSON.stringify(d).match(/\bNCT\d{8}\b/g) ?? []))
      registration(nct).objections.push({ id: d.id, path: "literal" });
    const add = (result: string, path: "basis" | "target" | "cited") => {
      for (const trial of trialsOfResult(g, result)) for (const nct of owners.get(trial) ?? [])
        registration(nct).objections.push({ id: d.id, path, result, trial });
    };
    if ("result" in d.basis) add(d.basis.result, "basis");
    if ("result" in d.target) add(d.target.result, "target");
    if ("claim" in d.target) for (const result of resultIds(d.target.claim)) add(result, "cited");
  }

  const inputs = g.inputs.map(i => ({
    id: i.id, use: i.use,
    claims: [...i.claim ? [i.claim] : [], ...i.composition ? [i.composition.baseline, ...i.composition.modifiers]
      .flatMap(c => [c.claim, ...c.via.map(v => v.claim)]) : []],
  }));
  const cards = DECISION_TOOLS.flatMap(tool => tool.cards.map(card => {
    const id = tool.id + "#" + card.id;
    const b = tool.compiled?.cards?.[card.id] as CompiledCardBinding | undefined;
    const model = tool.compiled && bindingModel(tool.compiled, card.id);
    return {
      id, options: model ? (b ? bindingOptions(b) : [card.id]).map(o => model + "/" + o) : [],
      claims: [...b?.claims ?? [], ...card.supportingClaim ? [card.supportingClaim] : [],
        ...tool.compiled ? [] : g.consumers.filter(u => u.tool + "#" + u.card === id).flatMap(u => u.claims)],
    };
  }));
  function reach(claims: Set<string>) {
    const touches = (id: string) => claims.has(id);
    const relevant = options.filter(o => o.claims.some(touches));
    const optionIds = new Set(relevant.map(o => o.id));
    const reachedInputs = inputs.filter(i => i.claims.some(touches));
    const uses = new Set(reachedInputs.map(i => i.use));
    return {
      claims: unique(claims), options: unique(optionIds), models: unique(relevant.map(o => o.model)),
      branches: relevant.flatMap(o => o.branches).length, situations: unique(relevant.flatMap(o => o.branches)).length,
      inputs: unique(reachedInputs.map(i => i.id)),
      cards: unique(cards.filter(c => uses.has(c.id) || c.claims.some(touches) || c.options.some(o => optionIds.has(o))).map(c => c.id)),
    };
  }
  const registrations = unique(rows.keys()).map(nct => {
    const r = rows.get(nct)!;
    const questions = unique(r.questions.map(q => q.claim));
    return { ...r, daily: !!(r.questions.length || r.evidence.length),
      questionReach: questions.length ? reach(closure(questions, dependents)) : null };
  });
  const questions = new Set(registrations.flatMap(r => r.questions.map(q => q.claim)));
  const tagged = registrations.filter(r => r.questions.length);
  const allOptions = new Set(options.map(o => o.id));
  const defeaters = new Set(g.defeaters.map(d => d.id));
  if (unique(pilotTargets.map(t => t.key)).length !== pilotTargets.length) throw new Error("Duplicate readout target");
  for (const t of pilotTargets) for (const l of t.links) {
    if (!rows.get(t.nct)?.questions.some(q => q.claim === l.claim) ||
        l.options.some(id => !allOptions.has(id)) || l.inputs.some(id => !inputs.some(i => i.id === id)) ||
        l.defeaters.some(id => !defeaters.has(id)) ||
        l.assumptions.some(a => !g.claims.get(a.claim)?.assumptions?.some(x => x.id === a.assumption)))
      throw new Error("Stale readout target " + t.key + " / " + l.claim);
  }
  return {
    schemaVersion: 1, graphSha256: computeGraphSha256(g), targets: pilotTargets, registrations, decisionDefeaters,
    papers: unique(papers.keys()).map(pmid => ({ pmid, results: unique(papers.get(pmid)!) })),
    refreshSearches: unique(absences.filter(c => !questions.has(c.id)).map(c => c.id)),
    reach: { direct: reach(questions), premises: reach(closure(questions, premises)), full: reach(closure(questions, dependents)) },
    counts: {
      absences: absences.length, searches: absences.flatMap(c => c.searches).length, taggedClaims: questions.size,
      mentions: tagged.flatMap(r => r.questions).length, pairs: tagged.reduce((n, r) => n + unique(r.questions.map(q => q.claim)).length, 0),
      questions: tagged.length, outsideCatalogue: tagged.filter(r => !r.owners.length).length,
      withOptions: tagged.filter(r => r.questionReach?.options.length).length, evidence: registrations.filter(r => r.evidence.length).length,
      citedClaims: cited.length, citedResults: results.length, pmids: papers.size, open: open.length, decisionDefeaters: decisionDefeaters.length,
      daily: registrations.filter(r => r.daily).length, weekly: registrations.length,
    },
  };
}
export type Manifest = ReturnType<typeof buildManifest>;
