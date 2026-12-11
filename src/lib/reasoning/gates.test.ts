import { describe, expect, it } from "vitest";
import { graph } from "@/lib/graph";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { argumentData, argumentGraph } from "@/data/reasoning";
import { allowedNumbers, statementNumbers, type Claim } from "./argument";
import { situationGaps } from "./situation";

/**
 * The rules an argument graph is held to. Each is a property a reader cannot check by eye across a few hundred
 * claims, and each failure is a way a confident page can be wrong: a claim with nothing under it, a number with no
 * source, a trial population silently treated as the reader's, a superseded data cut still carrying a conclusion.
 */
const g = argumentGraph();
const claims = [...g.claims.values()];
const corpus = graph();
const DOUBT_NOTE_KEYS = new Set(["imprecise", "subgroup", "post-randomization", "analysis", "immature", "confounded", "superseded"]);

describe("argument graph: identity and references", () => {
  it("gives every claim, defeater, binding and cohort a distinct id", () => {
    const dup = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i);
    expect(dup([...argumentData.claims.map(c => c.id), ...argumentData.defeaters.map(d => d.id)])).toEqual([]);
    expect(dup(argumentData.bindings.map(b => b.result))).toEqual([]);
    expect(dup(argumentData.cohorts.map(c => c.id))).toEqual([]);
  });

  it("resolves every result a line, defeater or binding names", () => {
    const missing = [
      ...claims.flatMap(c => c.evidence.flatMap(l => (l.result && !g.results.has(l.result) ? [`${c.id} -> ${l.result}`] : []))),
      ...argumentData.bindings.filter(b => !g.results.has(b.result)).map(b => `binding ${b.result}`),
      ...argumentData.defeaters.flatMap(d => [d.target, d.basis, ...(d.resolution ? [d.resolution.basis] : [])]
        .flatMap(x => ("result" in x && !g.results.has(x.result) ? [`${d.id} -> ${x.result}`] : []))),
    ];
    expect(missing).toEqual([]);
  });

  it("types the population, endpoint and treatments of every result an argument cites", () => {
    const cited = new Set(claims.flatMap(c => c.evidence.flatMap(l => (l.result ? [l.result] : []))));
    expect([...cited].filter(r => !g.bindings.has(r))).toEqual([]);
  });

  it("registers the cohort of every cited result, and every cohort's parent", () => {
    const bad: string[] = [];
    for (const b of argumentData.bindings) {
      const r = g.results.get(b.result)?.result;
      const cohort = r && "cohort" in r ? r.cohort : undefined;
      if (!cohort) bad.push(`${b.result}: no cohort`);
      else if (!g.cohorts.has(cohort)) bad.push(`${b.result}: cohort ${cohort} not registered`);
    }
    for (const c of argumentData.cohorts) if (c.containedIn && !g.cohorts.has(c.containedIn)) bad.push(`${c.id} inside unknown ${c.containedIn}`);
    expect(bad).toEqual([]);
  });

  it("resolves premises, defeater targets and the corpus ids a situation or treatment names", () => {
    const bad: string[] = [];
    for (const c of claims) {
      for (const p of c.premises) if (!g.claims.has(p)) bad.push(`${c.id} premise ${p}`);
      if (!corpus.get(c.situation.cancer)) bad.push(`${c.id} cancer ${c.situation.cancer}`);
      for (const d of [...c.intervention, ...c.comparator]) if (corpus.get(d)?.kind !== "drug") bad.push(`${c.id} drug ${d}`);
    }
    for (const b of argumentData.bindings) {
      if (!corpus.get(b.population.cancer)) bad.push(`${b.result} cancer ${b.population.cancer}`);
      for (const d of [...b.intervention, ...b.comparator]) if (corpus.get(d)?.kind !== "drug") bad.push(`${b.result} drug ${d}`);
    }
    for (const d of argumentData.defeaters) {
      for (const x of [d.target, d.basis]) if ("claim" in x && !g.claims.has(x.claim)) bad.push(`${d.id} claim ${x.claim}`);
    }
    for (const c of argumentData.cohorts) if (c.trial && corpus.get(c.trial)?.kind !== "trial") bad.push(`cohort ${c.id} trial ${c.trial}`);
    for (const u of argumentData.consumers) {
      const tool = DECISION_TOOLS.find(t => t.id === u.tool);
      if (!tool?.cards.some(card => card.id === u.card)) bad.push(`consumer ${u.tool}#${u.card}`);
      for (const c of u.claims) if (!g.claims.has(c)) bad.push(`consumer ${u.tool}#${u.card} claim ${c}`);
    }
    expect(bad).toEqual([]);
  });

  it("names a real earlier result in every supersedes", () => {
    const bad = [...g.results].flatMap(([rid, { result }]) =>
      "supersedes" in result && result.supersedes && !g.results.has(result.supersedes) ? [`${rid} supersedes ${result.supersedes}`] : []);
    expect(bad).toEqual([]);
  });
});

describe("argument graph: structure", () => {
  it("has no cycle among premises", () => {
    const cyclic = claims.filter(c => g.premisesOf(c.id).includes(c.id)).map(c => c.id);
    expect(cyclic).toEqual([]);
  });

  it("rests every claim on evidence, a premise, a stated assumption, or the search that looked", () => {
    const bare = claims.filter(c => !c.evidence.length && !c.premises.length && !c.assumption && !c.searches.length).map(c => c.id);
    expect(bare).toEqual([]);
  });

  it("does not let a claim rest only on superseded data cuts", () => {
    const stale = claims.filter(c => {
      const results = c.evidence.filter(l => l.result && l.direction === "supports").map(l => l.result!);
      return results.length > 0 && results.every(r => g.supersededBy(r));
    }).map(c => c.id);
    expect(stale).toEqual([]);
  });
});

describe("argument graph: numbers and applicability", () => {
  it("takes every number in a claim from a result it cites, a quote, a search or a premise", () => {
    const unsourced = claims.flatMap(c => {
      const ok = allowedNumbers(g, c);
      return statementNumbers(c.statement).filter(n => ![String(n), n.toFixed(1), n.toFixed(2)].some(f => ok.has(f))).map(n => `${c.id}: ${n}`);
    });
    expect(unsourced).toEqual([]);
  });

  it("states every way a cited result's people, treatments, endpoint or clock differ from the claim's", () => {
    const silent = claims.flatMap(c => c.evidence.flatMap(l => g.lineGaps(c, l)
      .filter(gap => l.applicability[gap.key] === undefined)
      .map(gap => `${c.id} <- ${l.result}: ${gap.key} ${gap.detail}`)));
    expect(silent).toEqual([]);
  });

  it("keeps no applicability note for a gap that is not there", () => {
    const stale = claims.flatMap(c => c.evidence.flatMap(l => {
      const live = new Set(g.lineGaps(c, l).map(x => x.key));
      return Object.keys(l.applicability).filter(k => !live.has(k) && !DOUBT_NOTE_KEYS.has(k)).map(k => `${c.id} <- ${l.result ?? l.quote?.label}: ${k}`);
    }));
    expect(stale).toEqual([]);
  });

  it("answers the doubts a randomized line carries, or says it is accepting them", () => {
    const open = claims.flatMap((c: Claim) => g.doubts(c)
      .filter(d => d.status === "open" && c.evidence.find(l => l.result === d.on.result)?.inference.startsWith("randomized"))
      .map(d => d.key));
    expect(open).toEqual([]);
  });
});

describe("situation arithmetic", () => {
  it("finds a population that differs, one that is broader, and one that matches", () => {
    const claim = { cancer: "breast-cancer", receptorStatus: ["triple-negative" as const], phase: ["post-neoadjuvant" as const], neoadjuvantImmunotherapy: ["given" as const] };
    expect(situationGaps(claim, { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["not-given"] })
      .map(x => `${x.dimension}:${x.kind}`)).toEqual(["neoadjuvantImmunotherapy:differs"]);
    expect(situationGaps(claim, { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"] }).map(x => `${x.dimension}:${x.kind}`))
      .toEqual(["neoadjuvantImmunotherapy:broader"]);
    expect(situationGaps(claim, { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"], germlineBrca: ["no-variant"] })).toEqual([]);
  });
});

describe("graph rules", () => {
  it("reads figures in a statement and skips trial names and the labels of a scale", () => {
    expect(statementNumbers("KEYNOTE-522 grade 3 or 4 events in 12.5% (95% CI 1,174 to 2.0), phase 1, I-SPY2")).toEqual([12.5, 95, 1174, 2.0]);
  });

  it("flags every earlier cut in a supersedes chain, not only the first", () => {
    expect(g.supersededBy("olympia-os-hr-itt-2021")).toBe("olympia-os-hr-itt-2022");
    expect(g.supersededBy("olympia-os-hr-itt-2022")).toBe("olympia-os-hr-itt-2026");
    expect(g.supersededBy("olympia-os-hr-itt-2026")).toBeUndefined();
  });

  it("calls a response subgroup post-randomization only when the trial randomized before the response", () => {
    const keys = (id: string) => g.doubts(g.claims.get(id)!).map(d => d.key.split("/").slice(1).join("/"));
    expect(keys("pembrolizumab-efs-rcb2")).toContain("keynote-522-efs-hr-rcb2/post-randomization");
    expect(keys("adjuvant-avelumab-residual-without-io").some(k => k.endsWith("/post-randomization"))).toBe(false);
  });
});

describe("model inputs", () => {
  it("gives every input a distinct id and points claim inputs at claims that exist", () => {
    const ids = g.inputs.map(i => i.id);
    expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]);
    expect(g.inputs.filter(i => g.inputStanding(i).verdict === "missing-claim").map(i => i.id)).toEqual([]);
  });

  it("names a decision card only where the tool and card exist", () => {
    const cards = new Set(DECISION_TOOLS.flatMap(t => t.cards.map(c => `${t.id}#${c.id}`)));
    const tools = new Set(DECISION_TOOLS.map(t => t.id));
    expect(g.inputs.filter(i => tools.has(i.use.split("#")[0]) && !cards.has(i.use)).map(i => i.id)).toEqual([]);
  });

  it("lets an open defeater on a result reach an input that uses its numbers", () => {
    const s = g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-capecitabine-os")!);
    expect(s.verdict).toBe("contested");
    expect(s.open.some(o => o.includes("create-x-subgroup-rates-have-no-time-point"))).toBe(true);
  });
});
