import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { gradeClaim } from "./reasoner";
import { API_TIERS, buildReasoningApi, mergeOpenQuestions, reasoningApiFiles, REASONING_API_BASE, type ApiOpenQuestion } from "./api-export";

const SLOW_MS = Number(process.env.SLOW_TEST_MS ?? 120_000);

/**
 * The static reasoning API (scripts/build-reasoning-api.ts) and the /reasoning/ page read these objects. The checks
 * compare them with the engine directly, so a file can never print a tier, a pair or a count the engine did not.
 */
describe("reasoning API export", () => {
  const api = buildReasoningApi();
  const g = argumentGraph();

  it("covers every claim and every decision model, each assigned to a slice", () => {
    expect(api.claims.count).toBe(g.claims.size);
    expect(new Set(api.claims.claims.map(c => c.id)).size).toBe(g.claims.size);
    expect(api.claims.claims.filter(c => c.slice === "unassigned").map(c => c.id)).toEqual([]);
    expect(api.decisions.map(d => d.id)).toEqual(decisionModels.map(m => m.id));
    expect(api.decisions.filter(d => d.slice === "unassigned").map(d => d.id)).toEqual([]);
    expect(api.index.counts.slices).toBe(api.index.slices.length);
    expect(api.index.slices.reduce((n, s) => n + s.claims, 0)).toBe(g.claims.size);
  }, SLOW_MS);

  it("prints the engine's tier and downgrade ledger for every claim", () => {
    for (const c of api.claims.claims) {
      const grade = gradeClaim(g, c.id);
      expect(c.tier).toBe(grade.tier);
      expect(c.downgrades.reduce((n, d) => n + d.steps, 0)).toBe(grade.ledger.reduce((n, e) => n + e.steps, 0));
      expect(c.statement).toBe(g.claims.get(c.id)!.statement);
    }
    const tiers = Object.fromEntries(API_TIERS.map(t => [t, api.claims.claims.filter(c => c.tier === t).length]));
    expect(api.index.tiers).toEqual(tiers);
  });

  it("names only PMIDs and trial ids the graph cites, in their own formats", () => {
    const pmids = new Set([...g.results.values()].map(r => r.pmid));
    for (const c of api.claims.claims) {
      for (const p of c.citedPmids) expect(pmids.has(p)).toBe(true);
      for (const t of c.ongoingTrials) expect(t).toMatch(/^NCT\d{8}$/);
      for (const d of c.openDefeaters) expect(g.defeaters.find(x => x.id === d)?.status).toBe("open");
      for (const p of c.premises) expect(g.claims.has(p)).toBe(true);
    }
  });

  it("keeps the claim index lean: about half a kilobyte a claim", () => {
    // The index is fetched whole by the workbench and the WebMCP tools. It grows with the corpus (a slice adds 20 to
    // 50 claims), so the budget is per claim; at 550 claims it is under 300 KB.
    const bytes = Buffer.byteLength(JSON.stringify(api.claims));
    expect(bytes / api.claims.count).toBeLessThan(560);
  });

  it("compares each decision's options as the engine does, at the decision's own situation", () => {
    for (const d of api.decisions) {
      const m = decisionModels.find(x => x.id === d.id)!;
      const cmp = g.compareOptions(m, m.situation);
      expect(d.ranking).toEqual(cmp.ranking);
      expect(d.pairs).toEqual(cmp.pairs);
      expect(d.options.map(o => [o.id, o.verdict, o.eligibility, o.strongestFor])).toEqual(cmp.options.map(o => [o.id, o.verdict, o.eligibility, o.strongestFor]));
      const ids = new Set(d.options.map(o => o.id));
      for (const o of d.options) {
        for (const c of o.conflictsWith) expect(ids.has(c)).toBe(true);
        expect(o.appliesTo.length).toBeGreaterThan(0);
        for (const a of [...o.argumentsFor, ...o.argumentsAgainst]) expect(a.tier).toBe(g.claims.has(a.claim) ? gradeClaim(g, a.claim).tier : "untested");
      }
      expect(d.openQuestions.length).toBe(g.whatIfResolved(m, m.situation).length);
    }
  });

  it("records at least one head-to-head pair and keeps every other pair incomparable", () => {
    const pairs = api.decisions.flatMap(d => d.pairs);
    expect(pairs.some(p => p.relation === "head-to-head")).toBe(true);
    for (const p of pairs) expect(p.relation === "head-to-head" ? p.claims.length > 0 : p.claims.length === 0).toBe(true);
  });

  it("ranks the top open questions across models, with registry links for trials", () => {
    const top = api.index.openQuestions;
    expect(top.length).toBeGreaterThan(0);
    expect(top.length).toBeLessThanOrEqual(25);
    expect(new Set(top.map(q => `${q.kind}:${q.id}`)).size).toBe(top.length);
    for (let i = 1; i < top.length; i++) expect(top[i - 1].unblocksOptions.length).toBeGreaterThanOrEqual(top[i].unblocksOptions.length);
    for (const q of top) {
      if (q.kind === "ongoing-trial") expect(q.url).toBe(`https://clinicaltrials.gov/study/${q.id}`);
      for (const o of q.options) expect(q.models).toContain(o.split("/")[0]);
    }
    expect(top.some(q => q.kind === "ongoing-trial")).toBe(true);
  });

  it("merges a question several models share, counting every option it moves", () => {
    const base: ApiOpenQuestion = { kind: "ongoing-trial", id: "NCT00000001", statement: "would answer a", models: ["m1"], cancers: ["x"], options: ["m1/o1"], claims: ["a"], inputs: [], unblocksOptions: ["m1/o1"], unblocksInputs: [] };
    const other: ApiOpenQuestion = { ...base, id: "NCT00000002", options: ["m1/o1", "m1/o2"], unblocksOptions: [] };
    const merged = mergeOpenQuestions([other, base, { ...base, statement: "would answer b", models: ["m2"], cancers: ["y"], options: ["m2/o9"], claims: ["b"], unblocksOptions: ["m2/o9"] }]);
    expect(merged.map(q => q.id)).toEqual(["NCT00000001", "NCT00000002"]);
    expect(merged[0]).toMatchObject({ statement: "would answer a; b", models: ["m1", "m2"], cancers: ["x", "y"], options: ["m1/o1", "m2/o9"], unblocksOptions: ["m1/o1", "m2/o9"] });
  });

  it("summarises the audits and the eval with the engine's counts", () => {
    expect(api.audits.citeClosure.count).toBe(g.citeClosure().length);
    expect(api.audits.supersession.edges).toBe(g.auditSupersession().edges);
    expect(api.audits.patterns.gaps).toBe(Object.values(api.audits.patterns.byPattern).reduce((n, x) => n + x, 0));
    expect(api.audits.coverageGaps.claims).toBe([...g.claims.values()].filter(c => g.coverageGaps(c).length).length);
    expect(api.index.eval.checks).toBeGreaterThan(0);
    expect(api.index.eval.passed).toBeLessThanOrEqual(api.index.eval.checks);
  });

  it("lists one file per decision under the versioned base, matching the index", () => {
    const files = reasoningApiFiles(api);
    expect(files.map(f => f.path).slice(0, 3)).toEqual(["index.json", "claims.json", "audits.json"]);
    expect(files.filter(f => f.path.startsWith("decisions/")).length).toBe(api.decisions.length);
    for (const d of api.index.decisions) expect(d.url).toBe(`${REASONING_API_BASE}/decisions/${d.id}.json`);
    for (const f of files) expect(() => JSON.parse(JSON.stringify(f.data))).not.toThrow();
  });
});
