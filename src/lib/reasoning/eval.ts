import { graph as corpusGraph } from "@/lib/graph";
import { DECISION_TOOLS } from "@/lib/decision-tools";
import { argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import type { PaperResult } from "@/lib/paper-result";
// Namespace imports on purpose: a probe that calls an API the engine does not have fails as that probe, with the name
// of what is missing, instead of failing the whole run at load time. That is how the v2 baseline was measured.
import * as A from "./argument";
import * as D from "./decision";
import * as P from "./patterns";
import * as Rz from "./reasoner";
import * as S from "./situation";
import { runV3Probes } from "./eval-v3";
import { runV4BiasProbes } from "./eval-v4-bias";
import { runV4TumorBoardProbes } from "./eval-v4-tumor-board";
import { runV4StressProbes, runV4SurfacesProbes } from "./eval-v4-surfaces-stress";
import { runV4ToolSafetyProbes } from "./eval-v4-tool-safety";
import type { ArgumentData, ArgumentGraph, Claim, CitedResult, Defeater, EvidenceLine, ResultBinding } from "./argument";
import type { DecisionModel } from "./decision";
import type { Dimension, Situation } from "./situation";

/**
 * MULTI-AXIS REASONING EVALUATION HARNESS, v2.
 *
 * Six axes, as in v1: adversarial, decisions, patterns, inputs, reasoning, freshness. v2 holds the engine to three
 * rules v1 did not:
 *
 *   1. Behaviour over existence. A probe calls the engine on the real graph and on in-memory mutations of it
 *      (`new ArgumentGraph(...)` over edited copies of its data), and checks what comes back. That a method exists
 *      scores nothing.
 *   2. Quantify over the corpus. Where a property should hold for every claim, option, branch or supersedes edge, the
 *      probe checks every one, and reports the count it checked; a single hand-picked case is only a smoke test.
 *   3. Real ids. v1's null-dispute probe named result ids that the claim does not cite, so it passed vacuously. Every
 *      named id here is asserted to exist, and to be cited where the probe says it is, before anything is tested.
 *
 * A probe that throws fails, with the error as its detail. Never lower a check or loosen an assertion to raise a
 * score: fix the engine, or report the corpus.
 */

/** The six axes of v1 to v3, plus all five Eval v4 axes: bias, tumor-board, surfaces, tool-safety, stress. */
export type EvalAxis = "adversarial" | "decisions" | "patterns" | "inputs" | "reasoning" | "freshness" | "bias" | "tumor-board" | "surfaces" | "tool-safety" | "stress";

export type EvalCheck = {
  id: string;
  axis: EvalAxis;
  label: string;
  passed: boolean;
  detail: string;
  /** Sub-assertions passed and run inside the probe, so a partial pass is visible. */
  assertions?: { passed: number; total: number };
};

export type AxisScore = { axis: EvalAxis; passed: number; total: number; pct: number };

export type EvalReport = {
  version: string;
  /** Present only on a diagnostic subset. Scores then cover just these checks. */
  selectedChecks?: string[];
  checks: EvalCheck[];
  axes: AxisScore[];
  compositePct: number;
  /** Sub-assertions across every probe: a finer measure than whole probes. */
  assertionPct: number;
  /** Wall time of the whole run, in milliseconds. */
  elapsedMs: number;
  summary: { slices: number; claims: number; defeaters: number; inputs: number; decisions: number; patternGaps: number };
};

/**
 * Enumerates per-slice decision probes directly from `namedSlices` in src/data/reasoning/index.ts so every registered
 * slice is covered automatically and no future slice (even one accidentally added without a decision model) can ever be
 * silently omitted from Eval v4. A slice with several decision models numbers them.
 */
function sliceProbes(): { slice: string; sliceName: string; claimsCount: number; decisionId?: string }[] {
  const out: { slice: string; sliceName: string; claimsCount: number; decisionId?: string }[] = [];
  const seenModels = new Set<string>();
  for (const [sliceName, sliceData] of namedSlices) {
    const decisions = "decisions" in sliceData && Array.isArray(sliceData.decisions)
      ? (sliceData.decisions as readonly { id: string }[])
      : [];
    if (decisions.length === 0) {
      out.push({ slice: sliceName, sliceName, claimsCount: sliceData.claims.length });
      continue;
    }
    decisions.forEach((d, idx) => {
      seenModels.add(d.id);
      const n = decisions.length > 1 ? `-${idx + 1}` : "";
      out.push({ slice: `${sliceName}${n}`, sliceName, claimsCount: sliceData.claims.length, decisionId: d.id });
    });
  }
  for (const m of decisionModels) {
    if (!seenModels.has(m.id)) {
      out.push({ slice: `unowned-${m.id}`, sliceName: "", claimsCount: 0, decisionId: m.id });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Harness helpers
// ---------------------------------------------------------------------------------------------------------------------

/** A probe's ledger of sub-assertions. `fail` messages are kept (first few) for the detail line. */
class Ledger {
  passed = 0;
  total = 0;
  failures: string[] = [];
  notes: string[] = [];
  check(ok: boolean, what: string) {
    this.total++;
    if (ok) this.passed++;
    else this.failures.push(what);
    return ok;
  }
  note(s: string) { this.notes.push(s); }
  get ok() { return this.total > 0 && this.passed === this.total; }
  detail() {
    const head = `${this.passed}/${this.total} assertions`;
    const fails = this.failures.length ? `; FAIL: ${this.failures.slice(0, 4).join(" | ")}${this.failures.length > 4 ? ` (+${this.failures.length - 4} more)` : ""}` : "";
    return `${head}${this.notes.length ? `; ${this.notes.join("; ")}` : ""}${fails}`;
  }
}

/** Deterministic PRNG (mulberry32), so a seeded probe draws the same cases on every run. */
function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n: number) => Math.floor(next() * n),
    pick: <T>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)],
    subset: <T>(xs: readonly T[]) => {
      const out = xs.filter(() => next() < 0.5);
      return out.length ? out : [xs[Math.floor(next() * xs.length)]];
    },
  };
}

/** A shallow copy of a graph's data that a probe may edit without touching the real graph. */
function dataOf(g: ArgumentGraph): ArgumentData {
  return {
    claims: [...g.claims.values()],
    defeaters: [...g.defeaters],
    bindings: [...g.bindings.values()],
    cohorts: [...g.cohorts.values()],
    consumers: [...g.consumers],
    inputs: [...g.inputs],
  };
}

/** A new graph over an edited copy of `g`'s data and results. The real graph is never changed. */
function mutate(g: ArgumentGraph, edit: (d: ArgumentData, results: Map<string, CitedResult>) => void): ArgumentGraph {
  const d = dataOf(g);
  const results = new Map(g.results);
  edit(d, results);
  return new A.ArgumentGraph(d, results, { cancerParents: g.cancerParents });
}

const replaceClaim = (d: ArgumentData, c: Claim) => { d.claims = d.claims.map(x => (x.id === c.id ? c : x)); };

/** The tier as an index: 0 high .. 3 very-low; untested is 4 and never compared as a certainty. */
const tierIdx = (t: string) => (t === "untested" ? 4 : (Rz.GRADE_TIERS as readonly string[]).indexOf(t));
const tierOf = (g: ArgumentGraph, id: string) => g.gradeClaim(id).tier;

type Clinical = Extract<PaperResult, { endpoint: string }>;
const clinicalOf = (g: ArgumentGraph, rid: string) => {
  const r = g.results.get(rid)?.result;
  return r && "endpoint" in r ? (r as Clinical) : undefined;
};
const ciOf = (g: ArgumentGraph, rid: string) => (clinicalOf(g, rid) as { confidenceInterval?: { lower: number; upper: number } } | undefined)?.confidenceInterval;
const crossesOne = (ci?: { lower: number; upper: number }) => Boolean(ci && ci.lower < 1 && ci.upper > 1);

/** A copy of a cited result under a new id and (optionally) a new cohort, with its binding copied too. */
function cloneResult(g: ArgumentGraph, d: ArgumentData, results: Map<string, CitedResult>, rid: string, newId: string, edits: Record<string, unknown> = {}) {
  const src = g.results.get(rid)!;
  results.set(newId, { pmid: (edits.pmid as string | undefined) ?? src.pmid, result: { ...(src.result as object), id: newId, ...edits } as unknown as PaperResult });
  const b = g.bindings.get(rid);
  if (b) d.bindings = [...d.bindings, { ...b, result: newId }];
}

/**
 * Each grade mutation needs a fresh graph, but rebuilding every unrelated trial for
 * every claim is quadratic. Keep the claims being graded and all their premises.
 * Include uncited results by root cohort and paper (interaction tests and subsequent
 * therapy), plus later cuts. Check the complete unmodified ledgers against the full
 * graph before running the same mutations, including the cross-design donor from g.
 */
function gradeFixtures(g: ArgumentGraph) {
  const bySource = new Map<string, string[]>();
  const order = new Map([...g.results.keys()].map((id, i) => [id, i]));
  const sources = (id: string) => {
    const { pmid, result } = g.results.get(id)!;
    const roots = "cohort" in result && result.cohort ? g.rootCohorts(result.cohort) : [];
    return [`pmid:${pmid}`, ...roots];
  };
  for (const id of g.results.keys()) for (const key of sources(id)) {
    const list = bySource.get(key);
    if (list) list.push(id); else bySource.set(key, [id]);
  }
  return (ids: string[]) => {
    const claims = [...new Set(ids.flatMap(id => [id, ...g.premisesOf(id)]))].map(id => g.claims.get(id)!);
    const cited = claims.flatMap(c => c.evidence.flatMap(l => l.result ? [l.result] : []));
    const results = new Set(cited.flatMap(id => sources(id).flatMap(key => bySource.get(key)!)));
    for (const id of results) {
      const next = g.supersededBy(id);
      if (next) results.add(next);
    }
    // Keep the original order when several interaction tests inform a ledger entry.
    const ordered = [...results].sort((a, b) => order.get(a)! - order.get(b)!);
    const cohorts = new Set(ordered.flatMap(id => {
      const r = g.results.get(id)!.result;
      return "cohort" in r && r.cohort ? g.cohortChain(r.cohort) : [];
    }));
    const fixture = new A.ArgumentGraph({
      claims, consumers: [], defeaters: [...new Set(claims.flatMap(c => g.defeatersOn(c.id)))],
      cohorts: [...cohorts].flatMap(id => g.cohorts.get(id) ?? []),
      bindings: ordered.flatMap(id => g.bindings.get(id) ?? []),
    }, new Map(ordered.map(id => [id, g.results.get(id)!])), { cancerParents: g.cancerParents });
    for (const id of ids) {
      if (JSON.stringify(fixture.gradeClaim(id)) !== JSON.stringify(g.gradeClaim(id))) {
        throw new Error(`Grade fixture changed the ledger for ${id}`);
      }
    }
    return fixture;
  };
}

const supportingResultLines = (c: Claim) => c.evidence.filter(l => l.result && l.direction === "supports");

// ---------------------------------------------------------------------------------------------------------------------
// The evaluation
// ---------------------------------------------------------------------------------------------------------------------

export function runReasoningEval(options: {
  only?: readonly string[];
  onProgress?: (id: string, result?: { passed: boolean; elapsedMs: number }) => void;
} = {}): EvalReport {
  const selected = options.only && new Set(options.only);
  if (selected && (!selected.size || selected.has(""))) throw new Error("Expected at least one nonempty check ID");
  const startedAt = performance.now();
  const corpus = corpusGraph();
  // Wiring: argumentGraph() itself should read the corpus cancer hierarchy. Checked before the harness sets it.
  const wiredParents = argumentGraph().cancerParents.size;
  const g = argumentGraph();
  if (!g.cancerParents.size) g.setCancerParents(A.cancerParentsFrom(corpus.kind("cancer")));
  const claims = [...g.claims.values()];
  const checks: EvalCheck[] = [];

  const probe = (axis: EvalAxis, id: string, label: string, run: (L: Ledger) => void) => {
    if (selected && !selected.has(id)) return;
    options.onProgress?.(id);
    const start = performance.now();
    const L = new Ledger();
    try {
      run(L);
      checks.push({ axis, id, label, passed: L.ok, detail: L.detail(), assertions: { passed: L.passed, total: L.total } });
    } catch (e) {
      const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
      checks.push({ axis, id, label, passed: false, detail: `threw: ${msg}${L.total ? ` (after ${L.passed}/${L.total} assertions)` : ""}`, assertions: { passed: L.passed, total: Math.max(L.total, L.passed + 1) } });
    }
    options.onProgress?.(id, { passed: checks[checks.length - 1].passed, elapsedMs: Math.round(performance.now() - start) });
  };
  const model = (id: string) => {
    const m = decisionModels.find(x => x.id === id);
    if (!m) throw new Error(`no decision model ${id}`);
    return m;
  };
  const claim = (id: string) => {
    const c = g.claims.get(id);
    if (!c) throw new Error(`no claim ${id}`);
    return c;
  };

  // =====================================================================================================================
  // AXIS 1: ADVERSARIAL
  // =====================================================================================================================

  probe("adversarial", "sit-lattice", "Situation relations form a lattice: one kind per dimension, broader/narrower dual, within transitive and exact", L => {
    const r = rng(20261211);
    const KINDS = new Set(["match", "broader", "narrower", "partial", "differs"]);
    const DUAL: Record<string, string> = { match: "match", broader: "narrower", narrower: "broader", partial: "partial", differs: "differs" };
    const dims = S.DIMENSION_NAMES;
    const gen = (): Situation => {
      const s: Record<string, unknown> = { cancer: "breast-cancer" };
      for (const d of dims) if (r.next() < 0.25) s[d] = r.subset(S.DIMENSIONS[d] as readonly string[]);
      return s as Situation;
    };
    const narrow = (b: Situation): Situation => {
      const s: Record<string, unknown> = { cancer: b.cancer };
      for (const d of dims) {
        const v = b[d] as readonly string[] | undefined;
        if (v) s[d] = r.subset(v);
        else if (r.next() < 0.15) s[d] = r.subset(S.DIMENSIONS[d] as readonly string[]);
      }
      return s as Situation;
    };
    const widen = (b: Situation): Situation => {
      const s: Record<string, unknown> = { cancer: b.cancer };
      for (const d of dims) {
        const v = b[d] as readonly string[] | undefined;
        if (!v || r.next() < 0.3) continue;
        s[d] = [...new Set([...v, ...r.subset(S.DIMENSIONS[d] as readonly string[]).filter(() => r.next() < 0.3)])];
      }
      return s as Situation;
    };
    let kindBad = 0, dualBad = 0, withinBad = 0, gapsBad = 0, pairs = 0;
    const withinByRelation = (inner: Situation, outer: Situation) => dims.every(d => ["match", "narrower"].includes(S.dimensionRelation(outer, inner, d)));
    for (let i = 0; i < 400; i++) {
      const a = r.next() < 0.5 ? gen() : narrow(gen());
      const b = r.next() < 0.3 ? narrow(a) : r.next() < 0.5 ? widen(a) : gen();
      pairs++;
      for (const d of dims) {
        const ab = S.dimensionRelation(a, b, d), ba = S.dimensionRelation(b, a, d);
        if (!KINDS.has(ab)) kindBad++;
        if (DUAL[ab] !== ba) dualBad++;
        // situationGaps(claim=a, result=b) must agree with the relation wherever a restricts the dimension.
        if (a[d]) {
          const gap = S.situationGaps(a, b).find(x => x.dimension === d);
          if ((gap?.kind ?? "match") !== ab) gapsBad++;
        }
      }
      if (S.within(b, a) !== withinByRelation(b, a)) withinBad++;
      if (S.within(a, b) !== withinByRelation(a, b)) withinBad++;
    }
    let transBad = 0, chains = 0;
    for (let i = 0; i < 200; i++) {
      const b = gen(), a = narrow(b), c = widen(b);
      if (!S.within(a, b) || !S.within(b, c)) continue;
      chains++;
      if (!S.within(a, c)) transBad++;
    }
    L.check(kindBad === 0, `${kindBad} relations outside the five kinds`);
    L.check(dualBad === 0, `${dualBad} dimension pairs where broader(a,b) is not narrower(b,a)`);
    L.check(gapsBad === 0, `${gapsBad} disagreements between situationGaps and dimensionRelation`);
    L.check(withinBad === 0, `${withinBad} pairs where within() is not "every dimension match or narrower"`);
    L.check(chains >= 150 && transBad === 0, `${transBad}/${chains} transitivity failures`);
    L.note(`${pairs} seeded pairs x ${dims.length} dimensions, ${chains} chains`);
  });

  probe("adversarial", "sit-disjunction-truth-table", "Disjunctive eligibility is three-valued: applies, ineligible, or undetermined naming the missing dimension", L => {
    const her2 = model("her2-residual-adjuvant-decision");
    const base: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"] };
    const ev = (p: Situation) => D.evaluateDecision(g, her2, p).find(o => o.id === "opt-her2-tdxd")!;
    const rows: [string, Situation, string, Dimension[] | undefined][] = [
      ["ypN+ stage II", { ...base, residualNodes: ["ypn-positive"], clinicalStage: ["II"] }, "applies", undefined],
      ["ypN0 stage III", { ...base, residualNodes: ["ypn0"], clinicalStage: ["III"] }, "applies", undefined],
      ["ypN0 stage II", { ...base, residualNodes: ["ypn0"], clinicalStage: ["II"] }, "ineligible", undefined],
      ["nodes unknown stage II", { ...base, clinicalStage: ["II"] }, "undetermined", ["residualNodes"]],
    ];
    for (const [name, p, want, missing] of rows) {
      const o = ev(p);
      L.check(o.eligibility === want, `${name}: eligibility ${o.eligibility}, want ${want}`);
      L.check(o.applies === (want === "applies"), `${name}: applies ${o.applies} disagrees with ${want}`);
      if (missing) L.check(JSON.stringify(o.missingDimensions) === JSON.stringify(missing), `${name}: missingDimensions ${JSON.stringify(o.missingDimensions)}`);
      else L.check((o.missingDimensions ?? []).length === 0, `${name}: missingDimensions should be empty, got ${JSON.stringify(o.missingDimensions)}`);
    }
    // Over every branch of every option of every model: the branch itself applies; dropping one restricted dimension
    // from it never makes the option ineligible, and when it is undetermined the dropped dimension is named.
    let branches = 0, selfBad = 0, dropBad = 0, drops = 0;
    for (const m of decisionModels) {
      for (const opt of m.options) {
        for (const b of D.optionSituations(opt)) {
          branches++;
          const self = D.evaluateDecision(g, { ...m, options: [opt] }, b)[0];
          if (self.eligibility !== "applies") selfBad++;
          for (const d of S.DIMENSION_NAMES) {
            if (!b[d]) continue;
            drops++;
            const p = { ...b } as Record<string, unknown>;
            delete p[d];
            const o = D.evaluateDecision(g, { ...m, options: [opt] }, p as Situation)[0];
            if (o.eligibility === "ineligible" || (o.eligibility === "undetermined" && !o.missingDimensions.includes(d))) dropBad++;
          }
        }
      }
    }
    L.check(selfBad === 0, `${selfBad}/${branches} branches do not apply to themselves`);
    L.check(dropBad === 0, `${dropBad}/${drops} dropped dimensions turned an option ineligible or went unnamed`);
    L.note(`${branches} branches, ${drops} single-dimension drops across ${decisionModels.length} models`);
  });

  probe("adversarial", "sit-coverage-joint", "Joint (Cartesian) coverage finds an empty cell that every marginal hides", L => {
    const claimSit: Situation = { cancer: "nsclc", lungStage: ["IB", "II", "IIIA"], pdl1TumourCells: ["below-1", "50-or-more"] };
    const supports: Situation[] = [
      { cancer: "nsclc", lungStage: ["IB"], pdl1TumourCells: ["below-1"] },
      { cancer: "nsclc", lungStage: ["II", "IIIA"], pdl1TumourCells: ["50-or-more"] },
    ];
    const cells = S.jointCoverageGaps(claimSit, supports, g.cancerParents);
    const has = (st: string, pd: string) => cells.some(c => c.lungStage === st && c.pdl1TumourCells === pd);
    L.check(has("IB", "50-or-more"), `cell (IB, >=50) not reported; got ${JSON.stringify(cells)}`);
    L.check(cells.length === 3 && has("II", "below-1") && has("IIIA", "below-1"), `expected exactly 3 empty cells, got ${cells.length}`);
    const filled = S.jointCoverageGaps(claimSit, [...supports, { cancer: "nsclc", lungStage: ["IB"], pdl1TumourCells: ["50-or-more"] }, { cancer: "nsclc", lungStage: ["II", "IIIA"], pdl1TumourCells: ["below-1"] }], g.cancerParents);
    L.check(filled.length === 0, `filled grid still reports ${filled.length} cells`);
    L.check(S.jointCoverageGaps(claimSit, [{ cancer: "nsclc" }], g.cancerParents).length === 0, "an unrestricted population should cover every cell");

    // The same fixture through ArgumentGraph: two supporting lines, a claim-level advisory `coverage` doubt.
    const base = claims.find(c => c.kind === "effect" && c.situation.cancer === "nsclc" && supportingResultLines(c).length)!;
    const seedRid = supportingResultLines(base)[0].result!;
    const G = mutate(g, (d, results) => {
      d.cohorts = [...d.cohorts, { id: "eval-cov-a", description: "eval" }, { id: "eval-cov-b", description: "eval" }];
      cloneResult(g, d, results, seedRid, "eval-cov-r1", { cohort: "eval-cov-a" });
      cloneResult(g, d, results, seedRid, "eval-cov-r2", { cohort: "eval-cov-b" });
      d.bindings = d.bindings.map(b => (b.result === "eval-cov-r1" ? { ...b, population: supports[0] } : b.result === "eval-cov-r2" ? { ...b, population: supports[1] } : b));
      const line = base.evidence.find(l => l.result === seedRid)!;
      d.claims = [...d.claims, { ...base, id: "eval-cov-claim", situation: claimSit, evidence: [{ ...line, result: "eval-cov-r1" }, { ...line, result: "eval-cov-r2" }] }];
    });
    const synth = G.claims.get("eval-cov-claim")!;
    const gc = G.coverageGaps(synth);
    L.check(gc.some(c => c.lungStage === "IB" && c.pdl1TumourCells === "50-or-more"), "ArgumentGraph.coverageGaps misses (IB, >=50)");
    const cov = G.doubts(synth).filter(x => x.key.endsWith("/coverage"));
    L.check(cov.length === 1 && cov[0].advisory === true, `expected one advisory claim-level coverage doubt, got ${cov.length}`);
    L.check(G.lineGaps(synth, synth.evidence[0]).every(x => x.population?.kind !== "narrower"), "marginals are covered, so no per-line narrower gap should fire");

    // The real graph: the HER2 RCB claim either flags dual blockade as uncovered, or has been fixed by citing dual
    // blockade or scoping its situation to single blockade. Widening it to single+dual in memory must always catch dual.
    const her2 = claim("her2-rcb-separates-outcome-on-trastuzumab");
    const real = g.coverageGaps(her2);
    const claimsDual = !her2.situation.neoadjuvantHer2Therapy || her2.situation.neoadjuvantHer2Therapy.includes("dual");
    const coversDual = supportingResultLines(her2).some(l => {
      const p = g.bindings.get(l.result!)?.population;
      return p && S.situationBranches(p).some(b => !b.neoadjuvantHer2Therapy || b.neoadjuvantHer2Therapy.includes("dual"));
    });
    L.check(real.some(c => c.neoadjuvantHer2Therapy === "dual") || (real.length === 0 && (coversDual || !claimsDual)), `her2 RCB claim: ${JSON.stringify(real.slice(0, 3))}`);
    if (!coversDual) {
      const Gdual = mutate(g, d => replaceClaim(d, { ...her2, situation: { ...her2.situation, neoadjuvantHer2Therapy: ["single", "dual"] } }));
      L.check(Gdual.coverageGaps(Gdual.claims.get(her2.id)!).some(c => c.neoadjuvantHer2Therapy === "dual"), "widening her2 RCB claim back to single+dual misses dual");
    }
    // Yield over the corpus.
    let withCells = 0, jointOnly = 0;
    for (const c of claims) {
      const cells2 = g.coverageGaps(c);
      if (!cells2.length) continue;
      withCells++;
      if (!c.evidence.some(l => g.lineGaps(c, l).some(x => x.population?.kind === "narrower"))) jointOnly++;
    }
    L.note(`corpus: ${withCells} claims with uncovered cells, ${jointOnly} only jointly uncovered`);
  });

  probe("adversarial", "adv-null-disputes-real", "A disputing null trial never fires `imprecise`; a supporting line whose CI crosses 1 always does", L => {
    const c = claim("hrpos-cdk46-class-idfs");
    for (const rid of ["pallas-idfs-hr-itt-2026", "penelope-b-idfs-hr-itt-2021"]) {
      const line = c.evidence.find(l => l.result === rid);
      L.check(line?.direction === "disputes", `${rid} is not a disputing line of hrpos-cdk46-class-idfs`);
      L.check(crossesOne(ciOf(g, rid)), `${rid} CI does not cross 1; the probe would be vacuous`);
      L.check(!g.doubts(c).some(d => d.on.result === rid && d.key.endsWith("/imprecise")), `${rid} fires imprecise as a disputing line`);
      // Flip it to supporting in memory: now it must fire.
      const G = mutate(g, d => replaceClaim(d, { ...c, evidence: c.evidence.map(l => (l.result === rid ? { ...l, direction: "supports" as const } : l)) }));
      L.check(G.doubts(G.claims.get(c.id)!).some(d => d.on.result === rid && d.key.endsWith("/imprecise")), `${rid} flipped to supports does not fire imprecise`);
    }
    let lines = 0, bad = 0;
    for (const cl of claims) {
      if (cl.kind !== "effect") continue;
      const ds = g.doubts(cl);
      for (const l of cl.evidence) {
        const r = l.result ? clinicalOf(g, l.result) : undefined;
        if (!r || r.kind !== "relative-effect") continue;
        lines++;
        const fired = ds.some(d => d.on.result === l.result && d.key.endsWith("/imprecise"));
        const want = l.direction === "supports" && crossesOne(ciOf(g, l.result!));
        if (fired !== want) bad++;
      }
    }
    L.check(bad === 0, `${bad}/${lines} relative-effect lines where imprecise fired wrongly`);
    L.note(`${lines} relative-effect lines on effect claims`);
  });

  probe("adversarial", "adv-typed-interventions", "Interventions accept drug ids and typed non-drug items, and lines compare them by kind, id and qualifier", L => {
    const items = ["capecitabine", { kind: "radiotherapy", id: "whole-breast-irradiation" }, { kind: "procedure", id: "mastectomy", qualifier: "skin-sparing" }, { kind: "drug", id: "pembrolizumab" }, { kind: "strategy", id: "ctdna-guided" }, { kind: "observation", id: "active-surveillance" }];
    L.check(A.InterventionSchema.safeParse(items).success, "InterventionSchema rejects a valid mixed list");
    for (const bad of [[{ kind: "surgery", id: "x" }], [{ kind: "procedure", id: "Not Kebab" }], [{ kind: "procedure", id: "x", extra: 1 }], [{ kind: "procedure", id: "x", qualifier: "" }]]) {
      L.check(!A.InterventionSchema.safeParse(bad).success, `InterventionSchema accepts ${JSON.stringify(bad)}`);
    }
    // Every real claim, binding and option still parses to the same intervention list.
    let reparsed = 0, drift = 0;
    for (const c of claims) { reparsed++; if (JSON.stringify(A.ClaimSchema.parse(c).intervention) !== JSON.stringify(c.intervention)) drift++; }
    for (const m of decisionModels) for (const o of m.options) { reparsed++; if (JSON.stringify(D.DecisionOptionSchema.parse(o).intervention) !== JSON.stringify(o.intervention)) drift++; }
    L.check(drift === 0, `${drift}/${reparsed} records change on re-parse`);
    const effect = claims.find(c => c.kind === "effect" && supportingResultLines(c).length && c.intervention.length)!;
    const rid = supportingResultLines(effect)[0].result!;
    L.check(A.ClaimSchema.safeParse({ ...effect, intervention: items }).success, "ClaimSchema rejects typed interventions");
    L.check(D.DecisionOptionSchema.safeParse({ ...model("breast-surgery-decision").options[0], intervention: [{ kind: "procedure", id: "breast-conserving-surgery" }] }).success, "DecisionOptionSchema rejects typed interventions");
    const gapFor = (claimItems: unknown[], bindingItems: unknown[]) => {
      const G = mutate(g, d => {
        d.bindings = d.bindings.map(b => (b.result === rid ? { ...b, intervention: bindingItems } as ResultBinding : b));
        replaceClaim(d, A.ClaimSchema.parse({ ...effect, intervention: claimItems, comparator: effect.comparator }));
      });
      const c = G.claims.get(effect.id)!;
      return G.lineGaps(c, c.evidence.find(l => l.result === rid)!).some(x => x.key === "intervention");
    };
    const rt = { kind: "radiotherapy", id: "whole-breast-irradiation" };
    L.check(!gapFor([rt], [rt]), "same typed radiotherapy reported as an intervention gap");
    L.check(gapFor([rt], [{ ...rt, qualifier: "hypofractionated" }]), "a different qualifier is not a gap");
    L.check(gapFor([rt], ["whole-breast-irradiation"]), "a drug id and a radiotherapy of the same id compare equal");
    L.check(!gapFor(["capecitabine"], [{ kind: "drug", id: "capecitabine" }]), "a string drug id and {kind: drug} of it differ");
    L.check(gapFor([{ kind: "procedure", id: "mastectomy" }], [{ kind: "observation", id: "mastectomy" }]), "kinds are not compared");
  });

  probe("adversarial", "adv-supersession-chain", "Multi-hop supersession flags every earlier cut", L => {
    L.check(g.supersededBy("olympia-os-hr-itt-2021") === "olympia-os-hr-itt-2022", "2021 not superseded by 2022");
    L.check(g.supersededBy("olympia-os-hr-itt-2022") === "olympia-os-hr-itt-2026", "2022 not superseded by 2026");
    L.check(g.supersededBy("olympia-os-hr-itt-2026") === undefined, "2026 should be the head");
  });

  probe("adversarial", "adv-post-randomization", "A response subgroup is post-randomization only when the trial randomized before the response", L => {
    const k = (id: string) => g.doubts(claim(id)).map(d => d.key);
    L.check(k("pembrolizumab-efs-rcb2").some(x => x.endsWith("/post-randomization")), "KEYNOTE-522 RCB-2 not flagged");
    L.check(!k("adjuvant-avelumab-residual-without-io").some(x => x.endsWith("/post-randomization")), "A-BRAVE wrongly flagged");
  });

  probe("adversarial", "adv-cohort-dag", "Multi-parent containment and declared overlap, without conflating disjoint siblings", L => {
    L.check(g.shareCohort("mosaic-os-10y-stage3-2015", "accent-oxaliplatin-os-hr-stage3-2024"), "MOSAIC inside ACCENT missed");
    L.check(g.shareCohort("scot-dfs-5y-itt-2026", "idea-dfs-hr-mitt-2020"), "SCOT/IDEA overlap missed");
    L.check(g.shareCohort("symmans-rfs-10y-by-rcb-class-her2-htfec", "yau-efs-hr-per-rcb-unit-hrpos-her2pos-targeted-adjusted"), "Symmans/Yau overlap missed");
    L.check(!g.shareCohort("katherine-idfs-hr-anthracycline-nact", "katherine-idfs-hr-non-anthracycline-nact"), "disjoint KATHERINE siblings conflated");
  });

  probe("adversarial", "adv-narrower-subgroup-gap", "A narrower subgroup cited for a broader claim is a narrower gap, and within the claim", L => {
    const claimSit: Situation = { cancer: "nsclc", lungStage: ["IB", "II", "IIIA"], pdl1TumourCells: ["below-1", "1-to-49", "50-or-more"] };
    const resultSit: Situation = { cancer: "nsclc", lungStage: ["II", "IIIA"], pdl1TumourCells: ["50-or-more"] };
    const gaps = S.situationGaps(claimSit, resultSit);
    L.check(gaps.length === 2 && gaps.every(x => x.kind === "narrower"), `gaps ${gaps.map(x => `${x.dimension}:${x.kind}`).join(",")}`);
    L.check(S.within(resultSit, claimSit) && !S.within(claimSit, resultSit), "within() disagrees");
  });

  probe("adversarial", "adv-cancer-hierarchy", "argumentGraph() reads the corpus cancer hierarchy itself; colorectal is broader than colon", L => {
    L.check(wiredParents > 0, "argumentGraph() has no cancer parents until a caller sets them");
    const gaps = S.situationGaps({ cancer: "colon-cancer" }, { cancer: "colorectal" }, g.cancerParents);
    L.check(gaps.length === 1 && gaps[0].kind === "broader", `colon vs colorectal: ${gaps.map(x => x.kind).join(",")}`);
    L.check(S.situationGaps({ cancer: "colon-cancer" }, { cancer: "rectal-cancer" }, g.cancerParents)[0]?.kind === "differs", "colon vs rectal not differs");
  });

  probe("adversarial", "adv-regimen-qualifier", "A strategy or schedule the result did not compare is a regimen gap", L => {
    const base = claims.find(c => c.evidence.some(l => l.result === "idea-dfs-hr-mitt-2020"))!;
    const line = base.evidence.find(l => l.result === "idea-dfs-hr-mitt-2020")!;
    L.check(!g.lineGaps(A.ClaimSchema.parse({ ...base, regimen: "3-months-vs-6-months" }), line).some(x => x.key === "regimen"), "matching regimen reported");
    L.check(g.lineGaps(A.ClaimSchema.parse({ ...base, regimen: "ctdna-guided" }), line).some(x => x.key === "regimen"), "other regimen missed");
  });

  probe("adversarial", "adv-overlap-hygiene", "No unacknowledged cohort-overlap doubt anywhere in the graph", L => {
    const open = claims.flatMap(c => g.doubts(c).filter(d => d.status === "open" && d.key.includes("/overlap-")).map(d => d.key));
    L.check(open.length === 0, `${open.length} open overlap doubts: ${open.slice(0, 3).join(", ")}`);
  });

  // =====================================================================================================================
  // AXIS 2: DECISIONS (every registered slice in namedSlices)
  // =====================================================================================================================

  const SLICES = sliceProbes();
  for (const { slice, sliceName, claimsCount, decisionId } of SLICES) {
    probe("decisions", `dec-${slice}`, `Decision model for ${slice} evaluates, resolves every claim, and each branch applies to itself`, L => {
      L.check(Boolean(sliceName), `decision model ${decisionId} is in no registered slice of namedSlices`);
      L.check(claimsCount > 0, `slice ${sliceName || slice} registers ${claimsCount} claims`);
      L.check(Boolean(decisionId), `slice ${sliceName} in namedSlices registers no decision model`);
      if (!decisionId) return;
      const m = model(decisionId);
      const evaluated = D.evaluateDecision(g, m, m.situation);
      L.check(evaluated.length >= 2, `${evaluated.length} options`);
      L.check(evaluated.every(o => o.argumentsFor.length + o.argumentsAgainst.length + o.uncertainties.length > 0), "an option cites nothing");
      const cited = m.options.flatMap(o => [...o.argumentsFor.map(a => a.claim), ...o.argumentsAgainst.map(a => a.claim), ...o.uncertainties]);
      const missing = cited.filter(c => !g.claims.has(c));
      L.check(missing.length === 0, `unresolved claims ${missing.join(",")}`);
      const self = m.options.flatMap(o => D.optionSituations(o).map(b => D.evaluateDecision(g, { ...m, options: [o] }, b)[0].applies));
      L.check(self.every(Boolean), `${self.filter(x => !x).length} branches do not apply to themselves`);
      L.note(`${m.options.length} options`);
    });
  }

  // =====================================================================================================================
  // AXIS 3: PATTERNS
  // =====================================================================================================================

  const cardText = (use: string) => {
    const [tool, card] = use.split("#");
    const c = DECISION_TOOLS.find(t => t.id === tool)?.cards.find(x => x.id === card) as { title?: string; meaning?: string; quotes?: { text: string }[]; questions?: string[] } | undefined;
    return c ? [c.title ?? "", c.meaning ?? "", ...(c.quotes ?? []).map(q => q.text), ...(c.questions ?? [])].join(" ") : undefined;
  };
  const pat = P.auditPatterns(g, { cardText });

  probe("patterns", "pat-absence-ncts", "Absence claims with registry trials expose structured NCT ids (>=12)", L => {
    const n = claims.filter(c => c.kind === "absence" && c.searches.some(s => (s.ongoingTrials?.length ?? 0) > 0)).length;
    L.check(n >= 12, `${n}/${pat.absencesAudited}`);
    L.note(`${n}/${pat.absencesAudited} absence claims carry ongoingTrials`);
  });
  probe("patterns", "pat-absence-bridge", "At least 75% of absence claims bridge to ongoing trials or a translation claim", L => {
    const gaps = pat.gaps.filter(x => x.pattern === "absence-bridge").length;
    L.check((pat.absencesAudited - gaps) / Math.max(1, pat.absencesAudited) >= 0.75, `${pat.absencesAudited - gaps}/${pat.absencesAudited} bridged`);
    L.note(`${pat.absencesAudited - gaps}/${pat.absencesAudited} bridged`);
  });
  // Measure OS/safety completeness as a fill rate across all audited drug groups rather than an absolute count:
  // an absolute cap (<15) written for 5-9 slices (~30 groups, ~77% filled) breaks mechanically as the graph scales to
  // 13-22+ slices (46-80+ groups). Requiring >=80% filled is tighter than <15 was at 9 slices and stays scale-invariant.
  probe("patterns", "pat-drug-os-safety", "At least 80% of OS and safety slots across audited drug groups are filled", L => {
    const n = pat.gaps.filter(x => x.pattern === "adjuvant-drug-evidence").length;
    const totalSlots = Math.max(1, pat.drugsAudited * 2);
    const filled = totalSlots - n;
    const pct = ((filled / totalSlots) * 100).toFixed(2);
    L.check(filled / totalSlots >= 0.8, `${filled}/${totalSlots} filled (${pct}%, ${n} unfilled)`);
    L.note(`${filled}/${totalSlots} slots filled (${pct}%, ${n} unfilled across ${pat.drugsAudited} groups)`);
  });

  probe("patterns", "pat-card-integrity", "A card printing no figure is owed no model input; a card printing figures with none is still flagged", L => {
    const spurious = pat.gaps.filter(x => x.slot === "model-inputs" && A.statementNumbers(cardText(x.subject) ?? "1").length === 0);
    L.check(spurious.length === 0, `${spurious.length} model-inputs gaps on cards with no figure (${spurious.slice(0, 3).map(x => x.subject).join(", ")})`);
    const remaining = pat.gaps.filter(x => x.slot === "model-inputs").length;
    // Synthetic: a consumer card whose text prints a figure, with no input, must still be flagged.
    const G = mutate(g, d => { d.consumers = [...d.consumers, { tool: "eval-tool", card: "eval-card", claims: [claims[0].id] }]; });
    const synthetic = P.auditPatterns(G, { cardText: use => (use === "eval-tool#eval-card" ? "Recurrence fell from 30% to 20%." : cardText(use)) });
    L.check(synthetic.gaps.some(x => x.subject === "eval-tool#eval-card" && x.slot === "model-inputs"), "a card printing figures with no input is not flagged");
    const silent = P.auditPatterns(G, { cardText: use => (use === "eval-tool#eval-card" ? "Ask your team which option suits you." : cardText(use)) });
    L.check(!silent.gaps.some(x => x.subject === "eval-tool#eval-card"), "a card printing no figure is flagged");
    L.note(`${remaining} model-inputs gaps remain on cards that print figures`);
  });

  probe("patterns", "cite-closure", "Uncited same-trial, same-endpoint strata whose CI crosses 1 under a positive effect claim are found", L => {
    const rows = g.citeClosure();
    // Every row the engine reports is checked independently.
    let invalid = 0;
    for (const r of rows) {
      const c = g.claims.get(r.claim);
      const cited = c?.evidence.some(l => l.result === r.stratum);
      const ci = ciOf(g, r.stratum), head = ciOf(g, r.cited);
      if (!c || c.kind !== "effect" || cited || !crossesOne(ci) || !head || head.upper >= 1) invalid++;
    }
    L.check(invalid === 0, `${invalid}/${rows.length} reported rows fail an independent recheck`);
    // Synthetic: a positive claim citing one result, with an uncited null stratum of the same trial and endpoint.
    const base = claim("her2-tdm1-idfs-residual");
    const positive = supportingResultLines(base).find(l => { const ci = ciOf(g, l.result!); return ci && ci.upper < 1 && clinicalOf(g, l.result!)?.kind === "relative-effect"; })!;
    L.check(Boolean(positive), "no positive line on her2-tdm1-idfs-residual to seed the fixture");
    const cohort = clinicalOf(g, positive.result!)!.cohort!;
    const build = (stratumEdits: Record<string, unknown>, citeStratum: boolean) => mutate(g, (d, results) => {
      d.cohorts = [...d.cohorts, { id: "eval-closure-sub", description: "eval stratum", containedIn: cohort }];
      cloneResult(g, d, results, positive.result!, "eval-closure-stratum", { cohort: "eval-closure-sub", confidenceInterval: { lower: 0.7, upper: 1.3, levelPercent: 95 }, estimate: 0.95, subgroup: { label: "eval stratum", basis: "measured-characteristic", prespecified: true }, supersedes: undefined, ...stratumEdits });
      if (stratumEdits.endpoint) d.bindings = d.bindings.map(b => (b.result === "eval-closure-stratum" ? { ...b, endpoint: "overall-survival" as const } : b));
      const c = d.claims.find(x => x.id === base.id)!;
      if (citeStratum) replaceClaim(d, { ...c, evidence: [...c.evidence, { ...positive, result: "eval-closure-stratum", direction: "disputes" as const }] });
    });
    const hit = (G: ArgumentGraph) => G.citeClosure().some(r => r.claim === base.id && r.stratum === "eval-closure-stratum");
    L.check(hit(build({}, false)), "an uncited null stratum is missed");
    L.check(!hit(build({}, true)), "a cited stratum is still reported");
    L.check(!hit(build({ confidenceInterval: { lower: 0.5, upper: 0.9, levelPercent: 95 }, estimate: 0.7 }, false)), "a stratum whose CI excludes 1 is reported");
    L.check(!hit(build({ endpoint: "Overall survival" }, false)), "a stratum on another endpoint is reported");
    L.note(`corpus yield: ${rows.length} uncited null strata under ${new Set(rows.map(r => r.claim)).size} positive claims`);
  });

  probe("patterns", "stale-notes-audit", "Applicability notes that name neither a live gap nor a live doubt are reported", L => {
    const rows = g.staleNotes();
    let invalid = 0;
    for (const r of rows) {
      const c = g.claims.get(r.claim)!;
      const l = c.evidence.find(x => (x.result ?? x.quote?.label) === r.line);
      if (!l) { invalid++; continue; }
      const live = new Set(g.lineGaps(c, l).map(x => x.key));
      const doubts = new Set(g.doubts(c).filter(x => x.on.result === l.result).map(x => x.key.split("/").slice(2).join("/")));
      if (live.has(r.key) || doubts.has(r.key)) invalid++;
    }
    L.check(invalid === 0, `${invalid}/${rows.length} reported notes are live`);
    // Synthetic: a note for a doubt the line does not raise is stale; a note for a live gap is not.
    const c = claims.find(x => x.evidence.some(l => l.result && g.lineGaps(x, l).length && !g.doubts(x).some(d => d.on.result === l.result && d.key.endsWith("/immature"))))!;
    const li = c.evidence.findIndex(l => l.result && g.lineGaps(c, l).length && !g.doubts(c).some(d => d.on.result === l.result && d.key.endsWith("/immature")));
    const G = mutate(g, d => replaceClaim(d, { ...c, evidence: c.evidence.map((l, i) => (i === li ? { ...l, applicability: { ...l.applicability, immature: "eval: stated without a doubt" } } : l)) }));
    const syn = G.staleNotes().filter(r => r.claim === c.id);
    L.check(syn.some(r => r.key === "immature"), "an injected stale note is not reported");
    const liveKey = g.lineGaps(c, c.evidence[li])[0].key;
    L.check(!syn.some(r => r.key === liveKey && r.line === c.evidence[li].result), `a note for the live gap ${liveKey} is reported`);
    L.note(`corpus: ${rows.length} stale notes across ${new Set(rows.map(r => r.claim)).size} claims`);
  });

  // =====================================================================================================================
  // AXIS 4: MODEL-INPUT TRACEABILITY
  // =====================================================================================================================

  const input = (id: string) => {
    const i = g.inputs.find(x => x.id === id);
    if (!i) throw new Error(`no input ${id}`);
    return g.inputStanding(i);
  };
  for (const use of ["her2-residual-adjuvant-plan", "lung-adjuvant-planning", "hr-positive-cdk46-model"]) {
    probe("inputs", `inp-${use}`, `Planning model ${use} traceability >= 60%`, L => {
      const list = g.inputs.filter(i => i.use.split("#")[0] === use);
      const traceable = list.filter(i => g.inputStanding(i).verdict === "traceable").length;
      const pct = list.length ? Math.round((traceable / list.length) * 100) : 0;
      L.check(list.length > 0 && pct >= 60, `${traceable}/${list.length} (${pct}%)`);
      L.note(`${traceable}/${list.length} traceable (${pct}%)`);
    });
  }
  probe("inputs", "inp-tnbc-rcb-clean", "TNBC RCB landmark card inputs stay traceable", L => {
    L.check(input("tnbc-card-rcb-rfs-10y").verdict === "traceable", `rcb ${input("tnbc-card-rcb-rfs-10y").verdict}`);
    L.check(input("tnbc-card-pcr-rfs-10y").verdict === "traceable", `pcr ${input("tnbc-card-pcr-rfs-10y").verdict}`);
  });
  probe("inputs", "adv-provenance-isolation", "A defeater on a result reaches inputs of its own provenance only", L => {
    L.check(input("tnbc-card-capecitabine-os").verdict === "contested", "TNBC capecitabine OS should be contested");
    L.check(input("lung-card-perioperative-trimodality-weeks").verdict === "traceable", "lung weeks contested across slices");
    L.check(input("crc-card-followup-years").verdict === "traceable", "colon follow-up contested across slices");
  });
  probe("inputs", "adv-landmark-vs-duration-isolation", "A 3-year landmark defeater does not contest a 3-6 month duration input", L => {
    const s = input("crc-card-stage2-duration-range");
    L.check(s.verdict === "traceable", `${s.verdict}: ${s.open.join("; ")}`);
  });

  // =====================================================================================================================
  // AXIS 5: REASONING
  // =====================================================================================================================

  const gradeFixture = gradeFixtures(g);
  probe("reasoning", "grade-monotone", "GRADE tiers move the right way under defeaters, resolutions, duplicates, independent lines and wider intervals", L => {
    const graded = claims.filter(c => tierOf(g, c.id) !== "untested");
    // Each mutation checks the same direct dependents. Index the unchanged graph once,
    // preserving claim order and counting a repeated premise just once per claim.
    const dependents = new Map<string, string[]>();
    for (const c of claims) for (const premise of new Set(c.premises)) {
      const ids = dependents.get(premise);
      if (ids) ids.push(c.id);
      else dependents.set(premise, [c.id]);
    }
    let n = 0;
    const kinds: Defeater["kind"][] = ["rebutting", "undermining", "undercutting"];
    const bad: Record<string, number> = { defeater: 0, resolve: 0, note: 0, duplicate: 0, sameCohort: 0, independent: 0, crossDesign: 0, widen: 0 };
    const randomizedLines = claims.flatMap(c => supportingResultLines(c).filter(l => l.inference === "randomized-comparison").map(l => ({ c, l })));
    graded.forEach((c, i) => {
      const before = tierIdx(tierOf(g, c.id));
      const deps = (dependents.get(c.id) ?? []).map(id => [id, tierIdx(tierOf(g, id))] as const);
      const fixture = gradeFixture([c.id, ...deps.map(([id]) => id)]);
      // (a) An open defeater never raises the tier, of the claim or of a claim resting on it.
      const Ga = mutate(fixture, d => { d.defeaters = [...d.defeaters, { id: `eval-defeater-${i}`, target: { claim: c.id }, kind: kinds[i % 3], statement: "eval", basis: { claim: c.id }, status: "open" }]; });
      n++; if (tierIdx(tierOf(Ga, c.id)) < before) bad.defeater++;
      for (const [id, t] of deps) if (tierIdx(tierOf(Ga, id)) < t) bad.defeater++;
      // (b) Resolving a stated defeater never lowers it.
      for (const df of g.defeatersOn(c.id).filter(x => x.status !== "resolved")) {
        const Gb = mutate(fixture, d => { d.defeaters = d.defeaters.map(x => (x.id === df.id ? { ...x, status: "resolved" as const, resolution: { statement: "eval", basis: x.basis } } : x)); });
        n++; if (tierIdx(tierOf(Gb, c.id)) > before) bad.resolve++;
      }
      // (b') Acknowledging an open doubt in a note never lowers it.
      const open = g.doubts(c).filter(x => x.status === "open" && x.on.result);
      if (open.length) {
        const Gn = mutate(fixture, d => replaceClaim(d, { ...c, evidence: c.evidence.map(l => {
          const keys = open.filter(x => x.on.result === l.result).map(x => { const s = x.key.split("/").slice(2).join("/"); return s.startsWith("gap-") ? s.slice(4) : s; });
          return keys.length ? { ...l, applicability: { ...l.applicability, ...Object.fromEntries(keys.map(k => [k, "eval note"])) } } : l;
        }) }));
        n++; if (tierIdx(tierOf(Gn, c.id)) > before) bad.note++;
      }
      const sup = supportingResultLines(c);
      if (!sup.length) return;
      const line = sup[i % sup.length];
      // (c) The same line twice, or a copy of its result in the same cohort, changes nothing.
      const Gc = mutate(fixture, d => replaceClaim(d, { ...c, evidence: [...c.evidence, line] }));
      n++; if (tierIdx(tierOf(Gc, c.id)) !== before) bad.duplicate++;
      const Gs = mutate(fixture, (d, results) => {
        cloneResult(g, d, results, line.result!, `eval-same-${i}`, { supersedes: undefined });
        replaceClaim(d, { ...c, evidence: [...c.evidence, { ...line, result: `eval-same-${i}`, overlapNote: "eval duplicate" }] });
      });
      n++; if (tierIdx(tierOf(Gs, c.id)) !== before) bad.sameCohort++;
      // (d) An independent concordant line never lowers it: a copy in a new cohort, and a randomized line of another design.
      const Gi = mutate(fixture, (d, results) => {
        d.cohorts = [...d.cohorts, { id: `eval-indep-${i}`, description: "eval" }];
        cloneResult(g, d, results, line.result!, `eval-indep-${i}`, { cohort: `eval-indep-${i}`, supersedes: undefined, pmid: `eval-${i}` });
        replaceClaim(d, { ...c, evidence: [...c.evidence, { ...line, result: `eval-indep-${i}` }] });
      });
      n++; if (tierIdx(tierOf(Gi, c.id)) > before) bad.independent++;
      if (randomizedLines.length) {
        const donor = randomizedLines[(i * 7) % randomizedLines.length];
        const Gx = mutate(fixture, (d, results) => {
          d.cohorts = [...d.cohorts, { id: `eval-xdesign-${i}`, description: "eval" }];
          cloneResult(g, d, results, donor.l.result!, `eval-xdesign-${i}`, { cohort: `eval-xdesign-${i}`, supersedes: undefined, pmid: `eval-x-${i}` });
          replaceClaim(d, { ...c, evidence: [...c.evidence, { ...donor.l, direction: "supports" as const, result: `eval-xdesign-${i}`, applicability: {} }] });
        });
        n++; if (tierIdx(tierOf(Gx, c.id)) > before) bad.crossDesign++;
      }
      // (e) Widening a supporting interval across 1 never raises it.
      if (c.kind === "effect") {
        const rel = sup.find(l => clinicalOf(g, l.result!)?.kind === "relative-effect" && ciOf(g, l.result!) && !crossesOne(ciOf(g, l.result!)));
        if (rel) {
          const Gw = mutate(fixture, (_d, results) => {
            const src = results.get(rel.result!)!;
            const ci = ciOf(g, rel.result!)!;
            results.set(rel.result!, { ...src, result: { ...(src.result as object), confidenceInterval: { ...ci, lower: Math.min(ci.lower, 0.5), upper: Math.max(ci.upper, 1.6) } } as unknown as PaperResult });
          });
          n++; if (tierIdx(tierOf(Gw, c.id)) < before) bad.widen++;
        }
      }
    });
    for (const [k, v] of Object.entries(bad)) L.check(v === 0, `${v} ${k} violations`);
    L.note(`${n} mutations over ${graded.length} graded claims`);
  });

  probe("reasoning", "grade-structure", "Tier never exceeds the weakest premise, ignores line order, leaves absence untested, and names every downgrade's cause", L => {
    const order = (t: string) => tierIdx(t);
    let floorBad = 0, pairs = 0;
    for (const c of claims) {
      const t = tierOf(g, c.id);
      if (t === "untested") continue;
      for (const p of c.premises) {
        const pt = tierOf(g, p);
        if (pt === "untested") continue;
        pairs++;
        if (order(t) < order(pt)) floorBad++;
      }
    }
    L.check(floorBad === 0, `${floorBad}/${pairs} claims more certain than a premise`);
    // Under mutation: weaken every graded premise with two open defeaters; dependents must follow it down.
    const premised = claims.filter(c => c.premises.some(p => tierOf(g, p) !== "untested"));
    const G = mutate(g, d => {
      const ps = new Set(premised.flatMap(c => c.premises));
      d.defeaters = [...d.defeaters, ...[...ps].flatMap(p => [
        { id: `eval-weaken-r-${p}`, target: { claim: p }, kind: "rebutting" as const, statement: "eval", basis: { claim: p }, status: "open" as const },
        { id: `eval-weaken-u-${p}`, target: { claim: p }, kind: "undermining" as const, statement: "eval", basis: { claim: p }, status: "open" as const },
      ])];
    });
    let mutFloorBad = 0;
    for (const c of premised) {
      const t = tierOf(G, c.id);
      if (t === "untested") continue;
      for (const p of c.premises) { const pt = tierOf(G, p); if (pt !== "untested" && order(t) < order(pt)) mutFloorBad++; }
    }
    L.check(mutFloorBad === 0, `${mutFloorBad} dependents left above a weakened premise (${premised.length} premised claims)`);
    // Line order.
    const r = rng(7);
    let orderBad = 0;
    for (const c of claims) {
      if (c.evidence.length < 2) continue;
      const shuffled = [...c.evidence].sort(() => r.next() - 0.5);
      const fixture = gradeFixture([c.id]);
      const Gr = mutate(fixture, d => replaceClaim(d, { ...c, evidence: [...c.evidence].reverse() }));
      const Gs = mutate(fixture, d => replaceClaim(d, { ...c, evidence: shuffled }));
      if (tierOf(Gr, c.id) !== tierOf(g, c.id) || tierOf(Gs, c.id) !== tierOf(g, c.id)) orderBad++;
    }
    L.check(orderBad === 0, `${orderBad} claims change tier when their lines are reordered`);
    // Absence claims are untested, even when given a graded premise.
    const absences = claims.filter(c => c.kind === "absence");
    L.check(absences.every(c => tierOf(g, c.id) === "untested"), "an absence claim is graded");
    const gradedId = claims.find(c => tierOf(g, c.id) === "high" && c.premises.length === 0)!.id;
    const Gp = mutate(g, d => { d.claims = d.claims.map(c => (c.kind === "absence" ? { ...c, premises: [...c.premises, gradedId] } : c)); });
    const gradedAbsence = absences.filter(c => tierOf(Gp, c.id) !== "untested").map(c => c.id);
    L.check(gradedAbsence.length === 0, `${gradedAbsence.length} absence claims graded once given a premise`);
    // Every downgrade names the doubt, defeater, disputing line, premise or assumption that caused it.
    let entries = 0, unnamed = 0, unresolved = 0;
    for (const c of claims) {
      const gr = g.gradeClaim(c.id);
      const doubtKeys = new Set(g.doubts(c).map(x => x.key));
      const defeaterIds = new Set(g.defeatersOn(c.id).map(x => x.id));
      const typed = new Set((c.assumptions ?? []).map(a => `${c.id}/assumption/${a.id}`));
      const known = (k: string) => doubtKeys.has(k) || defeaterIds.has(k) || c.premises.includes(k) || k === `${c.id}/assumption` || typed.has(k)
        || c.evidence.some(l => (l.direction === "disputes" && `${c.id}/${l.result}/disputes` === k) || `${c.id}/${l.result}/single-arm` === k);
      for (const e of gr.ledger) {
        if (!e.steps) continue;
        entries++;
        const keys = (e as { keys?: string[] }).keys ?? [];
        if (!keys.length) unnamed++;
        else if (!keys.every(known)) unresolved++;
      }
    }
    L.check(entries > 0 && unnamed === 0, `${unnamed}/${entries} downgrades name no key`);
    L.check(unresolved === 0, `${unresolved}/${entries} downgrades name a key that resolves to nothing`);
  });

  probe("reasoning", "grade-anchors", "Clinical ordinal anchors: the left claim is at least as certain as the right", L => {
    const ANCHORS: [string, string, string][] = [
      ["her2-tdm1-os-residual", "her2-neratinib-after-tdm1", "KATHERINE's randomized OS against a benefit borrowed from ExteNET with no trial after T-DM1"],
      ["hrpos-abemaciclib-idfs-node-positive", "hrpos-abemaciclib-cohort-2", "monarchE's whole trial against its Ki-67 cohort 2 subgroup"],
      ["her2-tdm1-idfs-residual", "capecitabine-effect-carries-over-after-io", "a direct randomized effect against a translation across an untested setting"],
      ["her2-tdm1-idfs-residual", "her2-tdm1-effect-after-dual-blockade", "KATHERINE overall against its extension to dual blockade, which it barely enrolled"],
      ["olaparib-idfs-gbrca-residual-without-io", "olaparib-effect-carries-over-after-io", "OlympiA's measured effect against its translation to after pembrolizumab"],
      ["capecitabine-dfs-residual-tnbc-without-io", "capecitabine-effect-carries-over-after-io", "capecitabine's measured effect against its translation after pembrolizumab"],
      ["hrpos-ribociclib-idfs-stage-ii-iii", "hrpos-ribociclib-idfs-node-negative", "NATALEE's whole trial against its node-negative subgroup"],
      ["nsclc-osimertinib-os-egfr", "nsclc-osimertinib-os-l858r-uncertain", "ADAURA's overall OS against a post hoc mutation subgroup"],
      ["colon-oxaliplatin-os-stage3", "colon-oxaliplatin-older", "MOSAIC's stage III OS against pooled post hoc analyses in older people"],
      ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-after-dual-blockade", "DESTINY-Breast05 overall against its extension to the dual-blockade reader"],
      ["her2-tdm1-idfs-residual", "her2-pertuzumab-node-positive-not-residual", "a residual-disease trial against one that did not select for residual disease"],
      ["hrpos-abemaciclib-idfs-node-positive", "hrpos-cdk46-class-idfs", "one drug's trial against a class claim two null trials dispute"],
    ];
    for (const [a, b, why] of ANCHORS) {
      const ta = tierOf(g, claim(a).id), tb = tierOf(g, claim(b).id);
      L.check(ta !== "untested" && tb !== "untested" && tierIdx(ta) <= tierIdx(tb), `${a} (${ta}) < ${b} (${tb}): ${why}`);
    }
    L.note(`${ANCHORS.length} ordinal anchors`);
  });

  probe("reasoning", "cov-compose", "Stacked TNBC modifiers: RCB and LVI double counts found, one I-SPY2 model never counted against itself", L => {
    const doubles = (ids: string[], G = g) => G.covariateOverlaps(ids).overlaps.filter(o => o.kind === "double-count");
    L.check(doubles(["rcb-separates-outcome-without-io", "residual-lvi-prognosis"]).some(o => o.concepts.includes("rcb")), "RCB x LVI double count missed");
    L.check(doubles(["residual-lvi-prognosis", "delay-to-adjuvant-chemotherapy"]).some(o => o.concepts.includes("lvi")), "LVI x delay double count missed");
    // Negative control: the two I-SPY2 ratios are joint estimates from one Cox model.
    const ispy = claim("rcb-still-prognostic-after-io");
    L.check(ispy.evidence.length === 2 && g.results.get(ispy.evidence[0].result!)?.pmid === g.results.get(ispy.evidence[1].result!)?.pmid, "fixture: I-SPY2 claim no longer cites two results of one paper");
    L.check(doubles(["rcb-still-prognostic-after-io"]).length === 0, "one model double-counted within its own claim");
    const Gsplit = mutate(g, d => {
      d.claims = d.claims.flatMap(c => (c.id === ispy.id ? [{ ...c, id: "eval-ispy-a", evidence: [c.evidence[0]] }, { ...c, id: "eval-ispy-b", evidence: [c.evidence[1]] }] : [c]));
    });
    L.check(doubles(["eval-ispy-a", "eval-ispy-b"], Gsplit).length === 0, "the same I-SPY2 model, split across two claims, is flagged as a cross-model double count");
    // Positive control inside one claim: Yau's RCB ratio and Lee's LVI ratio (adjusted for RCB) cited together.
    const Gin = mutate(g, d => {
      const lvi = d.claims.find(c => c.id === "residual-lvi-prognosis")!;
      const rcb = d.claims.find(c => c.id === "rcb-separates-outcome-without-io")!;
      d.claims = [...d.claims, { ...lvi, id: "eval-rcb-plus-lvi", evidence: [rcb.evidence.find(l => l.result === "yau-efs-hr-per-rcb-unit-tnbc-adjusted")!, lvi.evidence.find(l => l.result === "lee-dfs-hr-lvi-residual-tnbc-adjusted")!] }];
    });
    L.check(doubles(["eval-rcb-plus-lvi"], Gin).some(o => o.concepts.includes("rcb")), "RCB counted twice inside one claim is missed");
  });

  const her2Post: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["post-neoadjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"], residualNodes: ["ypn-positive"], hormoneReceptor: ["positive"] };
  const her2Ext = (prior: Situation["adjuvantHer2Therapy"]): Situation => ({ cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["extended-adjuvant"], pathologicResponse: ["rcb-ii"], neoadjuvantHer2Therapy: ["dual"], hormoneReceptor: ["positive"], adjuvantHer2Therapy: prior });

  probe("reasoning", "plan-traps", "Sequencing: T-DM1 then neratinib is valid with its uncertainty; neratinib first is not; conflicts are symmetric; order matters", L => {
    const her2 = model("her2-residual-adjuvant-decision");
    const seq = g.validatePlan(her2, [her2Post, her2Ext(["trastuzumab-emtansine"])], ["opt-her2-tdm1", "opt-her2-neratinib"], []);
    L.check(seq.valid, `T-DM1 then neratinib invalid: ${seq.issues.filter(i => i.severity === "error").map(i => `${i.kind}: ${i.detail}`).join("; ")}`);
    L.check(seq.issues.some(i => i.kind === "uncertainty" && i.detail.includes("her2-no-rct-neratinib-after-adc")), "the untested neratinib-after-ADC question is not carried");
    L.check(!seq.issues.some(i => i.kind === "requires-prior" && i.severity === "error"), "T-DM1 does not satisfy neratinib's trastuzumab prerequisite");
    L.check(seq.issues.some(i => i.severity === "warning" && /trastuzumab-emtansine/.test(i.detail) && /trastuzumab\b/.test(i.detail) && i.option === "opt-her2-neratinib"), "satisfying trastuzumab by T-DM1 is not stated as a warning");
    const first = g.validatePlan(her2, her2Ext(["trastuzumab"]), ["opt-her2-neratinib"], []);
    L.check(!first.valid && first.issues.some(i => i.kind === "requires-prior"), "neratinib with nothing before it passes");
    const reversed = g.validatePlan(her2, [her2Ext(["trastuzumab-emtansine"]), her2Post], ["opt-her2-neratinib", "opt-her2-tdm1"], []);
    L.check(!reversed.valid && reversed.issues.some(i => i.kind === "requires-prior" && i.option === "opt-her2-neratinib"), "neratinib before T-DM1 passes: order ignored");
    L.check(g.validatePlan(her2, her2Ext(["trastuzumab"]), ["opt-her2-neratinib"], ["trastuzumab"]).valid, "neratinib after recorded trastuzumab fails");
    L.check(g.validatePlan(her2, her2Post, ["opt-her2-tdxd"]).valid, "a single-situation plan no longer works");
    // conflictsWith declared on one side only still binds both orders, for every declared pair in every model.
    const oneSided: DecisionModel = { ...her2, options: her2.options.map(o => (o.id === "opt-her2-tdm1" ? { ...o, conflictsWith: o.conflictsWith.filter(x => x !== "opt-her2-tdxd") } : o)) };
    for (const order of [["opt-her2-tdxd", "opt-her2-tdm1"], ["opt-her2-tdm1", "opt-her2-tdxd"]]) {
      L.check(g.validatePlan(oneSided, her2Post, order).issues.some(i => i.kind === "conflict"), `one-sided conflict missed in order ${order.join(" > ")}`);
    }
    let pairs = 0, missed = 0;
    for (const m of decisionModels) for (const o of m.options) for (const other of o.conflictsWith) {
      for (const order of [[o.id, other], [other, o.id]]) {
        pairs++;
        if (!g.validatePlan(m, m.situation, order).issues.some(i => i.kind === "conflict")) missed++;
      }
    }
    L.check(missed === 0, `${missed}/${pairs} ordered conflict pairs not flagged`);
  });

  probe("reasoning", "plan-open-world", "Two options with no declared conflict are still checked against the graph's absence and safety claims", L => {
    const tnbc = model("tnbc-residual-adjuvant-decision");
    const plan = g.validatePlan(tnbc, tnbc.situation, ["opt-tnbc-adjuvant-pembrolizumab", "opt-tnbc-adjuvant-capecitabine"]);
    const w = plan.combinationWarnings ?? [];
    L.check(w.some(x => x.kind === "untested-combination" && x.claims.includes("no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab")), `untested combination missed: ${JSON.stringify(w.map(x => x.kind))}`);
    L.check(w.some(x => x.kind === "combination-safety-evidence" && x.claims.includes("capecitabine-plus-pembrolizumab-toxicity")), "combination safety evidence missed");
    L.check(plan.issues.some(i => i.kind === "untested-combination" && i.severity === "warning"), "the warning is not carried in issues");
    L.check(!plan.issues.some(i => i.kind === "conflict"), "an undeclared conflict was invented");
    // Every warning names claims that mention drugs of two selected options.
    const her2 = model("her2-residual-adjuvant-decision");
    const seq = g.validatePlan(her2, [her2Post, her2Ext(["trastuzumab-emtansine"])], ["opt-her2-tdm1", "opt-her2-neratinib"]);
    L.check((seq.combinationWarnings ?? []).some(x => x.claims.includes("her2-no-rct-neratinib-after-adc")), "neratinib after T-DM1 not recognised as an untested sequence");
    // Controls: a declared conflict is a conflict, not a combination warning; one option has no combination.
    L.check((g.validatePlan(her2, her2Post, ["opt-her2-tdxd", "opt-her2-tdm1"]).combinationWarnings ?? []).length === 0, "a declared conflict also produced combination warnings");
    L.check((g.validatePlan(tnbc, tnbc.situation, ["opt-tnbc-adjuvant-capecitabine"]).combinationWarnings ?? []).length === 0, "a single option produced a combination warning");
    // Corpus yield over every non-conflicting option pair.
    let pairs = 0, warned = 0;
    for (const m of decisionModels) for (let i = 0; i < m.options.length; i++) for (let j = i + 1; j < m.options.length; j++) {
      const [a, b] = [m.options[i], m.options[j]];
      if (a.conflictsWith.includes(b.id) || b.conflictsWith.includes(a.id)) continue;
      pairs++;
      if ((g.validatePlan(m, m.situation, [a.id, b.id]).combinationWarnings ?? []).length) warned++;
    }
    L.note(`corpus: ${warned}/${pairs} undeclared option pairs carry combination evidence`);
  });

  probe("reasoning", "compare-incomparable", "Without a head-to-head claim two options are incomparable; a new open defeater never improves an option", L => {
    const her2 = model("her2-residual-adjuvant-decision");
    const single: Situation = { ...her2Post, neoadjuvantHer2Therapy: ["single"] };
    const rel = (m: DecisionModel, p: Situation) => g.compareOptions(m, p).pairs?.find(x => [x.a, x.b].sort().join() === ["opt-her2-tdm1", "opt-her2-tdxd"].sort().join());
    L.check(rel(her2, single)?.relation === "head-to-head", `T-DXd vs T-DM1 not head-to-head with DB05 cited: ${rel(her2, single)?.relation}`);
    const drop = (ids: string[]): DecisionModel => ({ ...her2, options: her2.options.map(o => ({ ...o, argumentsFor: o.argumentsFor.filter(a => !ids.includes(a.claim)), argumentsAgainst: o.argumentsAgainst.filter(a => !ids.includes(a.claim)) })) });
    const without = drop(["her2-tdxd-idfs-vs-tdm1"]);
    L.check(rel(without, single)?.relation === "incomparable", `without her2-tdxd-idfs-vs-tdm1 (single blockade): ${rel(without, single)?.relation}`);
    L.check(rel(without, her2Post)?.relation === "head-to-head", "dual blockade still has the dual-blockade head-to-head claim");
    L.check(rel(drop(["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-after-dual-blockade"]), her2Post)?.relation === "incomparable", "with both head-to-head claims removed, still comparable");
    const cmp = g.compareOptions(without, single);
    const tdxd = cmp.options.find(o => o.id === "opt-her2-tdxd")!, tdm1 = cmp.options.find(o => o.id === "opt-her2-tdm1")!;
    L.check(!tdxd.dominatedBy.includes(tdm1.id) && !tdm1.dominatedBy.includes(tdxd.id), "an incomparable pair still dominates");
    // An open defeater on an option's argument for it never improves that option's standing.
    const VERDICT = { supported: 0, uncertain: 1, contested: 2, undetermined: 3, ineligible: 4 } as Record<string, number>;
    let n = 0, bad = 0;
    for (const [m, p] of [[her2, her2Post], [model("tnbc-residual-adjuvant-decision"), model("tnbc-residual-adjuvant-decision").situation], [model("hr-positive-cdk46-adjuvant-decision"), { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["adjuvant-after-primary-surgery"], clinicalStage: ["III"], axillaryNodes: ["4-or-more"] } as Situation]] as const) {
      const before = g.compareOptions(m, p);
      for (const o of m.options) {
        if (!o.argumentsFor.length) continue;
        const G = mutate(g, d => { d.defeaters = [...d.defeaters, ...o.argumentsFor.map((a, k) => ({ id: `eval-opt-${o.id}-${k}`, target: { claim: a.claim }, kind: "rebutting" as const, statement: "eval", basis: { claim: a.claim }, status: "open" as const }))]; });
        const after = G.compareOptions(m, p);
        const b = before.options.find(x => x.id === o.id)!, a = after.options.find(x => x.id === o.id)!;
        n++;
        if (VERDICT[a.verdict] < VERDICT[b.verdict] || tierIdx(a.strongestFor) < tierIdx(b.strongestFor) || a.openDefeaters.length < b.openDefeaters.length || a.dominatedBy.length < b.dominatedBy.length) bad++;
      }
    }
    L.check(bad === 0, `${bad}/${n} options improved after an open defeater on their own case`);
  });

  // =====================================================================================================================
  // AXIS 6: FRESHNESS
  // =====================================================================================================================

  probe("freshness", "fresh-chain", "Every supersedes chain is acyclic, unbranched and within one cohort; every cited earlier cut says so", L => {
    const real = g.auditSupersession();
    let edges = 0;
    for (const [, c] of g.results) if ((c.result as { supersedes?: string }).supersedes) edges++;
    L.check(real.edges === edges, `audit counted ${real.edges} edges, the results hold ${edges}`);
    L.check(real.cycles.length === 0, `${real.cycles.length} cycles`);
    L.check(real.branches.length === 0, `${real.branches.length} branches`);
    L.check(real.cohortMismatches.length === 0, `${real.cohortMismatches.length} cross-cohort edges: ${JSON.stringify(real.cohortMismatches.slice(0, 2))}`);
    L.check(real.unnotedCitations.length === 0, `${real.unnotedCitations.length} cited earlier cuts without a superseded note`);
    // Faults injected in memory: each must be found.
    const head = "olympia-os-hr-itt-2026";
    const G = mutate(g, (d, results) => {
      cloneResult(g, d, results, "olympia-os-hr-itt-2021", "eval-branch", { supersedes: "olympia-os-hr-itt-2021" });
      cloneResult(g, d, results, head, "eval-cyc-a", { supersedes: "eval-cyc-b" });
      cloneResult(g, d, results, head, "eval-cyc-b", { supersedes: "eval-cyc-a" });
      cloneResult(g, d, results, "monarche-idfs-hr-itt-2026", "eval-cross", { supersedes: head });
      const c = d.claims.find(x => x.evidence.some(l => l.result === head))!;
      replaceClaim(d, { ...c, evidence: [...c.evidence, { ...c.evidence.find(l => l.result === head)!, result: "olympia-os-hr-itt-2022", applicability: {} }] });
    });
    const f = G.auditSupersession();
    L.check(f.branches.some(b => b.earlier === "olympia-os-hr-itt-2021"), "injected branch missed");
    L.check(f.cycles.some(cy => cy.includes("eval-cyc-a") && cy.includes("eval-cyc-b")), "injected cycle missed");
    L.check(f.cohortMismatches.some(m => m.later === "eval-cross"), "injected cross-cohort edge missed");
    L.check(f.unnotedCitations.some(u => u.result === "olympia-os-hr-itt-2022"), "injected unnoted earlier cut missed");
    L.note(`${edges} supersedes edges`);
  });

  probe("freshness", "fresh-trial-content", "Trial freshness reads content: superseded figures in `result`, or the head's paper missing from keyPapers; never the year", L => {
    const paperIdByPmid = new Map<string, string>();
    for (const p of corpus.kind("paper") as { id: string; pmid?: string }[]) if (p.pmid) paperIdByPmid.set(p.pmid, p.id);
    const rows = g.auditTrialFreshness(corpus);
    let invalid = 0;
    for (const r of rows) {
      const t = corpus.get(r.trial) as { result?: string; keyPapers?: string[] } | undefined;
      if (g.supersededBy(r.latest)) invalid++;
      else if (r.status === "missing-head-paper") { const pid = paperIdByPmid.get(g.results.get(r.latest)!.pmid); if (pid && t?.keyPapers?.includes(pid)) invalid++; }
      else if (r.status !== "stale-figures") invalid++;
    }
    L.check(invalid === 0, `${invalid}/${rows.length} reported rows fail an independent recheck`);
    // Seeded fault injection on trials the audit calls clean.
    const flagged = new Set(rows.map(r => r.trial));
    const heads: { trial: string; head: string; earlier: string }[] = [];
    for (const [rid, c] of g.results) {
      const earlier = (c.result as { supersedes?: string }).supersedes;
      const coh = (c.result as { cohort?: string }).cohort;
      if (!earlier || g.supersededBy(rid) || !coh) continue;
      for (const t of new Set(g.cohortChain(coh).map(x => g.cohorts.get(x)?.trial).filter((x): x is string => Boolean(x)))) {
        if (!flagged.has(t) && (corpus.get(t) as { kind?: string } | undefined)?.kind === "trial") heads.push({ trial: t, head: rid, earlier });
      }
    }
    L.check(heads.length > 0, "no clean trial with a supersedes chain to inject into");
    const r = rng(42);
    const sample = [...heads].sort(() => r.next() - 0.5).slice(0, 4);
    const nums = (rid: string) => Rz.headlineNumbers(g.results.get(rid)!.result);
    let injected = 0, missedStale = 0, missedPaper = 0, falseYear = 0, falseSilent = 0;
    for (const h of sample) {
      const rec = corpus.get(h.trial) as Record<string, unknown>;
      const headNums = new Set(nums(h.head));
      const unique = nums(h.earlier).filter(x => !headNums.has(x));
      const over = (edit: Record<string, unknown>): Rz.FreshnessCorpus => ({ get: id => (id === h.trial ? { ...rec, ...edit } : corpus.get(id)), kind: k => corpus.kind(k) });
      const hit = (fc: Rz.FreshnessCorpus, status?: string) => g.auditTrialFreshness(fc).some(x => x.trial === h.trial && x.latest === h.head && (!status || x.status === status));
      injected++;
      if (unique.length && !hit(over({ result: `${rec.result ?? ""} Earlier cut: ${unique[0]}.` }), "stale-figures")) missedStale++;
      const pid = paperIdByPmid.get(g.results.get(h.head)!.pmid);
      if (pid && !hit(over({ keyPapers: ((rec.keyPapers as string[] | undefined) ?? []).filter(x => x !== pid) }), "missing-head-paper")) missedPaper++;
      if (hit(over({ yearReported: 1990 }))) falseYear++;
      if (hit(over({ result: "Reported; see the papers." }))) falseSilent++;
    }
    L.check(missedStale === 0, `${missedStale}/${injected} injected superseded figures missed`);
    L.check(missedPaper === 0, `${missedPaper}/${injected} removed head papers missed`);
    L.check(falseYear === 0, `${falseYear}/${injected} trials flagged for an old yearReported alone`);
    L.check(falseSilent === 0, `${falseSilent}/${injected} trials flagged only for printing no figure`);
    L.note(`corpus: ${rows.length} rows (${rows.filter(x => x.status === "stale-figures").length} stale figures, ${rows.filter(x => x.status === "missing-head-paper").length} missing head paper); ${injected} trials injected`);
  });

  probe("freshness", "fresh-cross-trial", "A claim spanning trials that cites one trial's superseded cut beside another's head is found", L => {
    const rows = g.auditCrossTrialFreshness();
    let invalid = 0;
    for (const r of rows) {
      const c = g.claims.get(r.claim);
      if (!c || !g.supersededBy(r.result) || g.supersededBy(r.head) || c.evidence.some(l => l.result === r.head) || r.trials.length < 2) invalid++;
    }
    L.check(invalid === 0, `${invalid}/${rows.length} reported rows fail an independent recheck`);
    const base = claim("hrpos-cdk46-class-idfs");
    const mk = (lines: EvidenceLine[]) => mutate(g, d => { d.claims = [...d.claims, { ...base, id: "eval-cross-trial", evidence: lines }]; });
    const tmpl = base.evidence[0];
    const stale = mk([{ ...tmpl, result: "olympia-os-hr-itt-2021", applicability: { superseded: "eval" } }, { ...tmpl, result: "monarche-idfs-hr-itt-2026" }]);
    L.check(stale.auditCrossTrialFreshness().some(r => r.claim === "eval-cross-trial" && r.result === "olympia-os-hr-itt-2021" && r.head === "olympia-os-hr-itt-2026"), "superseded OlympiA cut beside monarchE's head missed");
    const fresh = mk([{ ...tmpl, result: "olympia-os-hr-itt-2021", applicability: { superseded: "eval" } }, { ...tmpl, result: "olympia-os-hr-itt-2026" }, { ...tmpl, result: "monarche-idfs-hr-itt-2026" }]);
    L.check(!fresh.auditCrossTrialFreshness().some(r => r.claim === "eval-cross-trial"), "reported although the head is cited too");
    const oneTrial = mk([{ ...tmpl, result: "olympia-os-hr-itt-2021", applicability: { superseded: "eval" } }]);
    L.check(!oneTrial.auditCrossTrialFreshness().some(r => r.claim === "eval-cross-trial"), "a one-trial claim reported as cross-trial");
    L.note(`corpus: ${rows.length} cross-trial claims cite a non-head cut`);
  });

  // =====================================================================================================================
  // EVAL v3 (src/lib/reasoning/eval-v3.ts). Parallel probe files take the same context and are called beside it.
  // =====================================================================================================================

  const v4 = { g, corpus, claims, decisionModels, probe, model, claim, mutate, cloneResult, replaceClaim, rng, tierIdx, startedAt };
  runV3Probes(v4);
  runV4BiasProbes(v4);
  runV4TumorBoardProbes({ g, decisionModels, probe, model, rng });
  runV4SurfacesProbes(v4);
  runV4ToolSafetyProbes({ g, probe: (_axis, id, label, run) => probe("tool-safety", id, label, run) });
  runV4StressProbes(v4);

  // ---------------------------------------------------------------------------------------------------------------------
  if (selected) {
    const missing = [...selected].filter(id => !checks.some(c => c.id === id));
    if (missing.length) throw new Error(`Unknown reasoning checks: ${missing.join(", ")}`);
  }
  const axisOrder: EvalAxis[] = ["adversarial", "decisions", "patterns", "inputs", "reasoning", "freshness", "bias", "tumor-board", "surfaces", "tool-safety", "stress"];
  const axes: AxisScore[] = axisOrder.filter(axis => !selected || checks.some(c => c.axis === axis)).map(axis => {
    const sub = checks.filter(c => c.axis === axis);
    const passed = sub.filter(c => c.passed).length;
    return { axis, passed, total: sub.length, pct: sub.length ? Math.round((passed / sub.length) * 100) : 0 };
  });
  const totalPassed = checks.filter(c => c.passed).length;
  const ap = checks.reduce((n, c) => n + (c.assertions?.passed ?? 0), 0), at = checks.reduce((n, c) => n + (c.assertions?.total ?? 0), 0);
  return {
    version: "v4",
    ...(selected && { selectedChecks: [...selected] }),
    checks,
    axes,
    compositePct: Math.round((totalPassed / checks.length) * 100),
    assertionPct: at ? Math.round((ap / at) * 100) : 0,
    elapsedMs: Math.round(performance.now() - startedAt),
    summary: { slices: namedSlices.length, claims: g.claims.size, defeaters: g.defeaters.length, inputs: g.inputs.length, decisions: decisionModels.length, patternGaps: pat.gaps.length },
  };
}
