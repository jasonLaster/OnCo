import { CLAIM_INDEX_FILE, unpackClaims } from "./claim-index";
import { describe, expect, it } from "vitest";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { graph as corpusGraph } from "@/lib/graph";
import { eligibilityOf } from "./decision";
import { evaluateEligibilityLite, OTHER_VALUE } from "./eligibility";
import { gradeClaim, resolutionStandings, whatIfResolved } from "./reasoner";
import { DIMENSION_META, DIMENSION_NAMES, type Situation } from "./situation";
import { replayRegulatoryAsOf } from "./statements";
import { API_TIERS, buildReasoningApi, exportTimeline, mergeOpenQuestions, reasoningApiFiles, REASONING_API_BASE, type ApiDecision, type ApiOpenQuestion } from "./api-export";
import { corpusLineageContext } from "./lineage-export";
import { trialReasoningView } from "./entity-views";
import { claimProofRoots, computeGraphSha256 } from "./proof";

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
    expect(new Set(api.fullClaims.claims.map(c => c.id)).size).toBe(g.claims.size);
    expect(api.fullClaims.claims.filter(c => c.slice === "unassigned").map(c => c.id)).toEqual([]);
    expect(api.decisions.map(d => d.id)).toEqual(decisionModels.map(m => m.id));
    expect(api.decisions.filter(d => d.slice === "unassigned").map(d => d.id)).toEqual([]);
    expect(api.index.counts.slices).toBe(api.index.slices.length);
    expect(api.index.slices.reduce((n, s) => n + s.claims, 0)).toBe(g.claims.size);
  }, SLOW_MS);

  it("prints the engine's tier and downgrade ledger for every claim", () => {
    for (const c of api.fullClaims.claims) {
      const grade = gradeClaim(g, c.id);
      expect(c.tier).toBe(grade.tier);
      expect(c.downgrades.reduce((n, d) => n + d.steps, 0)).toBe(grade.ledger.reduce((n, e) => n + e.steps, 0));
      expect(c.statement).toBe(g.claims.get(c.id)!.statement);
    }
    const tiers = Object.fromEntries(API_TIERS.map(t => [t, api.fullClaims.claims.filter(c => c.tier === t).length]));
    expect(api.index.tiers).toEqual(tiers);
  });

  it("names only PMIDs and trial ids the graph cites, in their own formats", () => {
    const pmids = new Set([...g.results.values()].map(r => r.pmid));
    for (const c of api.fullClaims.claims) {
      for (const p of c.citedPmids) expect(pmids.has(p)).toBe(true);
      for (const t of c.ongoingTrials) expect(t).toMatch(/^NCT\d{8}$/);
      for (const d of c.openDefeaters) expect(g.defeaters.find(x => x.id === d)?.status).toBe("open");
      for (const p of c.premises) expect(g.claims.has(p)).toBe(true);
    }
  });

  it("names the graph it was built from and the root over every claim's proof bundle", () => {
    expect(api.index.proof).toEqual({ graphSha256: computeGraphSha256(g), claimsMerkleRoot: claimProofRoots(g, corpusLineageContext(g)).merkleRoot, claims: g.claims.size });
    expect(api.claims.proof).toEqual(api.index.proof);
    expect(api.index.proof!.graphSha256).toMatch(/^[0-9a-f]{64}$/);
    // A build over a graph handed in (a probe's edit) leaves it out unless asked, and computes it for that graph when asked.
    expect(buildReasoningApi(g, { audits: false, openQuestions: false }).index.proof).toBeUndefined();
    expect(buildReasoningApi(g, { audits: false, openQuestions: false, proofs: true }).claims.proof).toEqual(api.index.proof);
  }, SLOW_MS);

  it("indexes the same claims as the trial pages, including multi-trial claims", () => {
    for (const id of ["monarche", "keynote-522", "olympia"]) {
      const ids = api.claims.byTrial[id].map(i => api.claims.rows[i][0]);
      expect(ids.sort()).toEqual(trialReasoningView(id)!.claims.map(c => c.id).sort());
    }
  });

  it("keeps the claim index lean: about half a kilobyte a claim", () => {
    // Measure the exact file both clients fetch, including its proof and attribution.
    expect(reasoningApiFiles(api).find(f => f.path === CLAIM_INDEX_FILE)?.data).toBe(api.claims);
    const json = JSON.stringify(api.claims);
    const bytes = Buffer.byteLength(json);
    console.info(`Packed claim index: ${bytes} bytes for ${api.claims.count} claims`);
    expect(bytes / api.claims.count).toBeLessThan(560);
    expect(unpackClaims(JSON.parse(json))).toEqual(api.fullClaims);
  });

  it("compares each decision's options as the engine does, at the decision's own situation", () => {
    // Input standings depend only on the fixed graph. Recomputing all of them for
    // each model dominated this comparison. Compute an independent set once and
    // still run the engine for every model and its own patient situation.
    const standings = resolutionStandings(g);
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
      expect(d.openQuestions.length).toBe(whatIfResolved(g, m, m.situation, {}, standings).length);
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
    expect(files.map(f => f.path).slice(0, 4)).toEqual(["index.json", "claims.json", "audits.json", "timeline.json"]);
    expect(api.index.files.timeline).toBe(`${REASONING_API_BASE}/timeline.json`);
    expect(files.filter(f => f.path.startsWith("decisions/")).length).toBe(api.decisions.length);
    for (const d of api.index.decisions) expect(d.url).toBe(`${REASONING_API_BASE}/decisions/${d.id}.json`);
    for (const f of files) expect(() => JSON.parse(JSON.stringify(f.data))).not.toThrow();
  });
});

describe("reasoning API timeline", () => {
  const api = buildReasoningApi();
  const g = argumentGraph();
  const t = api.timeline;
  const supersedes = (rid: string) => (g.results.get(rid)?.result as { supersedes?: string } | undefined)?.supersedes;

  it("holds every chain of data cuts once, earliest cut first and its latest last, with the engine's papers", () => {
    const heads = [...g.results.keys()].filter(rid => !g.supersededBy(rid) && supersedes(rid) && g.results.has(supersedes(rid)!));
    expect(t.supersessions.map(c => c.head).sort()).toEqual(heads.sort());
    expect(t.supersessions.length).toBeGreaterThan(0);
    const papers = new Map(corpusGraph().kind("paper").map(p => { const x = p as { pmid?: string; pubmedIndex?: { pmid?: string }; year?: number }; return [x.pmid ?? x.pubmedIndex?.pmid, x]; }));
    for (const c of t.supersessions) {
      expect(c.cuts[c.cuts.length - 1].resultId).toBe(c.head);
      expect(c.cuts.length).toBeGreaterThanOrEqual(2);
      // Each cut is the one the next replaced.
      for (let i = 1; i < c.cuts.length; i++) expect(supersedes(c.cuts[i].resultId)).toBe(c.cuts[i - 1].resultId);
      for (const x of c.cuts) {
        expect(x.pmid).toBe(g.results.get(x.resultId)!.pmid);
        // A year is the corpus paper's own, or absent: never estimated.
        const paper = papers.get(x.pmid);
        if (x.year !== undefined) expect(x.year).toBe(paper?.year);
      }
    }
    const years = t.supersessions.map(c => c.cuts[c.cuts.length - 1].year ?? 0);
    for (let i = 1; i < years.length; i++) expect(years[i - 1]).toBeGreaterThanOrEqual(years[i]);
  });

  it("names the claims that cite each end of a chain, as claims.json does", () => {
    const rows = new Map(api.fullClaims.claims.map(c => [c.id, c]));
    for (const c of t.supersessions) {
      for (const id of c.citingHead) expect(g.claims.get(id)!.evidence.some(l => l.result === c.head)).toBe(true);
      for (const id of c.citingEarlierOnly) expect(rows.get(id)!.supersededByCuts!.some(s => s.latest === c.head)).toBe(true);
    }
    const stale = api.fullClaims.claims.flatMap(r => (r.supersededByCuts ?? []).map(s => `${r.id}|${s.latest}`));
    const listed = t.supersessions.flatMap(c => c.citingEarlierOnly.map(id => `${id}|${c.head}`));
    expect(new Set(listed)).toEqual(new Set(stale));
    for (const [id, slice] of Object.entries(t.claimSlices)) expect(rows.get(id)?.slice).toBe(slice);
    for (const [id, route] of Object.entries(t.trialRoutes)) {
      expect(corpusGraph().get(id)?.kind).toBe("trial");
      expect(route).toMatch(new RegExp(`/${id}/$`));
    }
  });

  it("places every dated regulatory record once, oldest first, as replayRegulatoryAsOf reads it", () => {
    const r = t.regulatory;
    const checked = REGULATORY_RECORDS.map(x => x.checkedOn).sort();
    expect(r.checkedFrom).toBe(checked[0]);
    expect(r.checkedTo).toBe(checked[checked.length - 1]);
    const dated = REGULATORY_RECORDS.filter(x => x.effectiveDate);
    expect(r.events.map(e => e.id).sort()).toEqual(dated.map(x => x.id).sort());
    expect(r.undated.map(e => e.id).sort()).toEqual(REGULATORY_RECORDS.filter(x => !x.effectiveDate).map(x => x.id).sort());
    for (const u of r.undated) expect(u.note.length).toBeGreaterThan(0);
    const replay = replayRegulatoryAsOf(REGULATORY_RECORDS, "0001-01-01", r.checkedTo);
    expect(r.events.map(e => [e.id, e.kind, e.date])).toEqual(replay.transitions.map(x => [x.recordId, x.kind, x.date]));
    for (const e of r.events) {
      const rec = REGULATORY_RECORDS.find(x => x.id === e.id)!;
      expect(e.date).toBe(rec.effectiveDate);
      expect(e.url).toBe(rec.url);
      expect(e.authority).toBe(rec.authority);
      if (rec.supersedes) expect(e.kind).toBe("supersession");
      if (rec.status === "superseded") expect(e.replaced).toBe(true);
    }
  });

  it("replays fixed windows ending at the latest reading, never at the build date", () => {
    const r = t.regulatory;
    expect(r.windows.length).toBeGreaterThan(0);
    expect(r.windows[0].asOf).toBe(r.checkedFrom);
    for (const w of r.windows) {
      expect(w.current).toBe(r.checkedTo);
      expect(w.asOf < w.current).toBe(true);
      const replay = replayRegulatoryAsOf(REGULATORY_RECORDS, w.asOf, w.current);
      expect(w.transitions.map(x => x.recordId)).toEqual(replay.transitions.map(x => x.recordId));
      expect(w.affectedClaims).toEqual(replay.affectedClaims);
    }
    expect(exportTimeline(g)).toEqual(t);
  });

  it("is skipped with the audits by a light build, and can be asked for alone", () => {
    const light = buildReasoningApi(g, { audits: false, openQuestions: false });
    expect(light.timeline.supersessions).toEqual([]);
    expect(light.timeline.regulatory.events).toEqual([]);
    const withTimeline = buildReasoningApi(g, { audits: false, openQuestions: false, timeline: true });
    expect(withTimeline.timeline.supersessions.length).toBe(t.supersessions.length);
  });
});

const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

/** Dimensions whose values cover every person, so "something else" is not a real answer (situation.ts `DIMENSION_META`, `exhaustive`). */
const EXHAUSTIVE_PROFILE_DIMENSIONS: readonly string[] = ["axillaryNodes", "ageBand", "polypSizeBand", "gbmAgeGroup"];

/**
 * Every value a profile can set: each dimension an option's branches restrict that the decision's own situation leaves
 * open or open to more than one value, and the cancer when branches name another. `OTHER_VALUE`, a value no branch
 * names, joins a dimension the situation leaves unrestricted unless its values are exhaustive.
 */
function profileValues(d: Pick<ApiDecision, "situation" | "options">): Map<string, string[]> {
  const situation = d.situation as unknown as Record<string, unknown>;
  const values = new Map<string, Set<string>>();
  for (const o of d.options) for (const b of o.branches as unknown as Record<string, unknown>[]) for (const [k, v] of Object.entries(b)) {
    const own = listOf(situation[k]);
    const named = k === "cancer" ? (typeof v === "string" && v !== situation.cancer ? [String(situation.cancer), v] : []) : listOf(v).filter(x => !own.length || own.includes(x));
    if (own.length !== 1 && named.length) values.set(k, new Set([...(values.get(k) ?? []), ...named]));
  }
  return new Map([...values].map(([k, vs]) => [k, [...vs, ...(k !== "cancer" && !listOf(situation[k]).length && !EXHAUSTIVE_PROFILE_DIMENSIONS.includes(k) ? [OTHER_VALUE] : [])]]));
}

/** The person a profile describes: the decision's own situation, narrowed by each value set. */
function patientOf(d: Pick<ApiDecision, "situation">, profile: Record<string, string>) {
  const out: Record<string, unknown> = { ...(d.situation as unknown as Record<string, unknown>) };
  for (const [k, v] of Object.entries(profile)) out[k] = k === "cancer" ? v : [v];
  return out as { cancer: string } & Record<string, string | readonly string[] | undefined>;
}

describe("published eligibility agrees with the engine for a patient profile", () => {
  const api = buildReasoningApi();
  const g = argumentGraph();
  const files = JSON.parse(JSON.stringify(api.decisions)) as ApiDecision[];

  it("with nothing set, says what the engine says at the decision's own situation", () => {
    for (const d of files) {
      const parents = new Map(Object.entries(d.cancerParents));
      const person = patientOf(d, {});
      for (const o of d.options) {
        const live = evaluateEligibilityLite(o.branches as never, person, parents);
        expect([d.id, o.id, live.eligibility, live.missingDimensions]).toEqual([d.id, o.id, o.eligibility, o.missingDimensions]);
      }
    }
  });

  it("agrees with the engine for every single value set on a dimension an option's branches restrict", () => {
    let checked = 0;
    for (const d of files) {
      const m = decisionModels.find(x => x.id === d.id)!;
      const parents = new Map(Object.entries(d.cancerParents));
      const dims = profileValues(d);
      // The enumeration misses nothing the engine says would decide an option.
      for (const named of d.options.flatMap(o => o.missingDimensions)) expect([...dims.keys()]).toContain(named);
      for (const [dim, values] of dims) {
        for (const v of values) {
          const person = patientOf(d, { [dim]: v });
          for (const o of d.options) {
            const engine = eligibilityOf(person as unknown as Situation, m.options.find(x => x.id === o.id)!.appliesTo, g.cancerParents);
            const live = evaluateEligibilityLite(o.branches as never, person, parents);
            expect([d.id, dim, v, o.id, live.eligibility]).toEqual([d.id, dim, v, o.id, engine.eligibility]);
            expect(live.missingDimensions).toEqual(engine.missingDimensions);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(100);
  }, SLOW_MS);

  it("knows every dimension whose values cover every person", () => {
    expect([...EXHAUSTIVE_PROFILE_DIMENSIONS].sort()).toEqual(DIMENSION_NAMES.filter(d => DIMENSION_META[d].exhaustive).sort());
  });
});

