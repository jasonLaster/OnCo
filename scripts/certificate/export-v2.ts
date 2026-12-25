/** onco-cert-input-v2 exporter (CONTRACT-v2.md). Reads the kernel; changes nothing. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { argumentData, argumentGraph, decisionModels } from "../../src/data/reasoning";
import { isReasoningEligibleResult } from "../../src/lib/paper-result";
import { ArgumentGraph } from "../../src/lib/reasoning/argument";
import { optionSituations } from "../../src/lib/reasoning/decision";
import type { DecisionModel } from "../../src/lib/reasoning/decision-schema";
import { compareOptions } from "../../src/lib/reasoning/reasoner";
import { challengeOf } from "../../src/lib/reasoning/refutation";

const lock = JSON.parse(readFileSync("convex-edition.lock.json", "utf8"));
const sorted = (xs: Iterable<string>) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));
const byId = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
const checkId = (s: string, what: string) => {
  if (!s || s !== s.trim()) throw new Error(`invalid ${what} id: ${JSON.stringify(s)}`);
  return s;
};
const lines = (g: ArgumentGraph, id: string, direction: "supports" | "disputes") =>
  sorted((g.claims.get(id)?.evidence ?? []).flatMap(l => {
    if (!l.result || l.direction !== direction) return [];
    const cited = g.results.get(l.result);
    if (cited && !isReasoningEligibleResult(cited.result)) {
      throw new Error(`refusing to export non-checked result ${l.result} (trust=${String(cited.result.trust)})`);
    }
    return cited ? [checkId(l.result, "result")] : [];
  }));

export function exportModel(g: ArgumentGraph, model: DecisionModel, stripped: ArgumentGraph) {
  if (!Number.isInteger(lock.seq) || lock.seq < 0) throw new Error(`invalid edition.seq: ${lock.seq}`);
  if (typeof lock.manifestSha256 !== "string" || !/^[0-9a-f]{64}$/.test(lock.manifestSha256)) {
    throw new Error(`invalid edition.manifestSha256: ${lock.manifestSha256}`);
  }
  checkId(model.id, "model");
  const closure = new Set<string>();
  const seenOptions = new Set<string>();
  for (const o of model.options) {
    checkId(o.id, "option");
    if (seenOptions.has(o.id)) throw new Error(`duplicate option id ${o.id} in model ${model.id}`);
    seenOptions.add(o.id);
    for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) {
      checkId(a.claim, "argument claim");
      if (!g.claims.has(a.claim)) throw new Error(`option ${o.id} argues for claim ${a.claim} missing from graph`);
      closure.add(a.claim);
      for (const p of g.premisesOf(a.claim)) {
        if (!g.claims.has(p)) throw new Error(`missing premise ${p}`);
        closure.add(checkId(p, "premise claim"));
      }
    }
  }
  const basisClaims = new Set<string>();
  const defeaterBases = new Map<string, string>();
  const claims = sorted(closure).map(id => {
    const c = g.claims.get(id)!;
    const challenge = challengeOf(g, c);
    const seenDefeaters = new Set<string>();
    const defeaters = g.defeatersOn(c).map(d => {
      checkId(d.id, "defeater");
      if (seenDefeaters.has(d.id)) throw new Error(`claim ${id} has duplicate defeater ${d.id}`);
      seenDefeaters.add(d.id);
      const basisResult = "result" in d.basis ? checkId(d.basis.result, "basisResult") : null;
      const basisClaim = "claim" in d.basis ? checkId(d.basis.claim, "basisClaim") : null;
      const basisKey = JSON.stringify([basisResult, basisClaim]);
      const prev = defeaterBases.get(d.id);
      if (prev !== undefined && prev !== basisKey) throw new Error(`defeater ${d.id} has conflicting bases across claims`);
      defeaterBases.set(d.id, basisKey);
      if (basisClaim !== null) basisClaims.add(basisClaim);
      return { id: d.id, basisResult, basisClaim };
    }).sort(byId);
    const seenRefuters = new Set<string>();
    const refuters = (challenge?.refuters ?? []).map(r => {
      checkId(r.result, "refuter result");
      if (seenRefuters.has(r.result)) throw new Error(`claim ${id} has duplicate refuter result ${r.result}`);
      seenRefuters.add(r.result);
      return {
        result: r.result, relation: r.relation, harder: r.tier === "indirect", gaps: sorted(r.gaps.map(x => x.kind)), kernelAnswered: Boolean(r.answeredBy),
      };
    }).sort((a, b) => a.result.localeCompare(b.result));
    return {
      id, tier: g.gradeClaim(id).tier,
      premises: sorted(c.premises.map(p => checkId(p, "premise"))),
      disputes: lines(g, id, "disputes"),
      defeaters,
      refuters,
      kernelStatus: challenge?.status ?? null,
    };
  });
  const supports = Object.fromEntries(sorted(basisClaims).map(k => [k, lines(g, k, "supports")]));
  // One compareOptions call per distinct patient: it grades every option of the model at once.
  const memo = new Map<string, ReturnType<typeof compareOptions>>();
  const at = (s: ReturnType<typeof optionSituations>[number]) => {
    const key = JSON.stringify(s);
    return memo.get(key) ?? memo.set(key, compareOptions(g, model, s)).get(key)!;
  };
  const options = model.options.map(o => ({
    id: o.id, argumentsFor: sorted(o.argumentsFor.map(a => a.claim)),
    branches: optionSituations(o).map((s, index) => ({ index, verdict: at(s).options.find(x => x.id === o.id)!.verdict })),
  })).sort(byId);
  const grades = Object.fromEntries(claims.map(({ id }) => {
    const c = g.claims.get(id)!;
    const { start, ledger } = g.gradeClaim(id);
    const sp = c.safetyProfile;
    return [id, {
      start,
      steps: ledger.map(e => e.steps),
      withoutSearch: stripped.gradeClaim(id).tier,
      effect: c.kind === "effect",
      kind: c.kind,
      safetyProfile: sp ? { trust: sp.trust, lostCount: sp.lost.length } : null,
    }];
  }));
  const cases = Object.fromEntries(model.options.map(o => {
    const optionFor = sorted(o.argumentsFor.map(a => a.claim));
    const optionAgainst = sorted(o.argumentsAgainst.map(a => a.claim));
    return [o.id, {
      against: optionAgainst,
      branches: optionSituations(o).map(s => {
        const { options, pairs } = at(s);
        const current = options.find(x => x.id === o.id)!;
        const branchFor = sorted(current.for.map(a => a.claim));
        const branchAgainst = sorted(current.against.map(a => a.claim));
        return {
          eligibility: current.eligibility, open: current.openDefeaters.length,
          survivalGuardTriggered: Boolean(current.survivalGuard?.triggered),
          ...(branchFor.length !== optionFor.length || branchFor.some((c, i) => c !== optionFor[i]) ? { argumentsFor: branchFor } : {}),
          ...(branchAgainst.length !== optionAgainst.length || branchAgainst.some((c, i) => c !== optionAgainst[i]) ? { against: branchAgainst } : {}),
          dominance: options.flatMap(x => x.dominatedBy.map(by => [by, x.id])),
          comparisons: pairs.filter(p => p.relation === "head-to-head").map(p => [p.a, p.b, sorted(p.claims)]),
        };
      }),
    }];
  }));
  return { format: "onco-cert-input-v2", edition: { seq: lock.seq, manifestSha256: lock.manifestSha256 },
    model: model.id, claims, supports, options, derivation: { grades, cases, cuts: model === decisionModels[0] ? cuts : null } };
}

// One edition-wide witness, including cuts outside the decision models. Keep every edge,
// even when two later results both name the same predecessor.
function cutOrder(g: ArgumentGraph) {
  const prior = new Map<string, string>();
  for (const [id, { result }] of g.results) {
    if (!isReasoningEligibleResult(result)) continue;
    if ("endpoint" in result && "supersedes" in result && typeof result.supersedes === "string") {
      prior.set(id, result.supersedes);
    }
  }
  const done = new Set<string>(), active = new Set<string>();
  function visit(id: string) {
    if (done.has(id)) return;
    if (active.has(id)) throw new Error(`supersession cycle through ${id}`);
    active.add(id);
    const pred = prior.get(id);
    if (pred !== undefined) visit(pred);
    active.delete(id);
    done.add(id);
  }
  sorted(prior.keys()).forEach(visit);
  return [...done].map(id => [id, prior.get(id) ?? null]);
}

const dir = process.argv[2];
if (!dir) throw new Error("expected a fresh output directory");
mkdirSync(dir);
if (!decisionModels.length || decisionModels.length !== lock.kinds["decision-model"]) {
  throw new Error("decision model count differs from edition lock or is zero");
}
const graph = argumentGraph();
const cuts = cutOrder(graph);
// Separate graph and grade cache. Remove search metadata after schema validation,
// including required absence searches, without mutating the published graph.
const stripped = new ArgumentGraph({ ...argumentData,
  claims: argumentData.claims.map(c => ({ ...c, searches: [], challenge: undefined })),
}, graph.results, { cancerParents: graph.cancerParents });
console.log(`Supersession witness: ${cuts.length} results`);
for (const model of decisionModels) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(model.id)) throw new Error("unsafe model filename");
  const json = JSON.stringify(exportModel(graph, model, stripped), null, 1);
  writeFileSync(`${dir}/cert-${model.id}.json`, json + "\n", { flag: "wx" });
}
console.log(`Edition ${lock.seq}, ${decisionModels.length} models`);
