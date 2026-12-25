import { gradeFixtures } from "./eval-grade-fixtures";
import type { PaperResult } from "@/lib/paper-result";
import { graph as corpusGraph } from "@/lib/graph";
import { argumentGraph, decisionModels as realDecisionModels } from "@/data/reasoning";
// Namespace imports on purpose, as in eval.ts and eval-v3.ts: a probe that calls an API the engine does not have yet
// fails as that probe, with the name of what is missing, instead of failing the whole run at load time. That is how the
// Axis A baseline was measured on the unchanged engine.
import * as A from "./argument";
import * as Rz from "./reasoner";
import * as S from "./situation";
import { interventionKey, type InterventionItem } from "./intervention";
import type { ArgumentData, ArgumentGraph, CitedResult, Claim, Doubt, EvidenceLine } from "./argument";
import type { DecisionModel, DecisionOption } from "./decision";
import type { ProbeContext, ProbeLedger } from "./eval-v3";

/**
 * EVAL v4, AXIS A: METHODOLOGICAL AND STATISTICAL BIAS. Ten probes, each on the real 24-slice graph and on in-memory
 * mutations of it, that hold the engine to what a methodologist reads off a result before believing it:
 *
 *   v4-bias-ni-margin                 a non-inferiority result is judged against its margin, on its own scale, not 1.
 *   v4-bias-ci-level                  an interval printed below 95% with no alpha that explains it is said to be one.
 *   v4-bias-interaction-closure       a subgroup line carries its trial's interaction test (root cohort + endpoint).
 *   v4-bias-post-randomization-typed  a typed `formedAt` decides post-randomization, and a clock started before the
 *                                     group was formed is immortal time.
 *   v4-bias-nonph-single-hr           one hazard ratio flagged non-proportional needs a landmark or restricted-mean line.
 *   v4-bias-adjusted-estimate-rescue  a crossover-adjusted model never answers the randomized comparison's doubts.
 *   v4-bias-same-cohort-rescue        a clean line answers a domain's doubt only from other people, or a later cut.
 *   v4-bias-surrogate-os-closure      an option argued on a surrogate cites the survival claim on the same comparison.
 *   v4-bias-assessor-estimand         a later cut read by another assessor is flagged; investigator-read progression
 *                                     with no central reading cited is a doubt.
 *   v4-bias-noncomparative-support    "supported" needs comparative (effect) support at moderate or better.
 *
 * Every probe names the corpus ids it relies on and asserts them before testing with them. Never lower a check or
 * loosen an assertion to raise the score: fix the engine, or report the corpus.
 */

export type BiasAxis = "bias";

/** eval-v3's ProbeContext, with the axis this file scores on. eval-v4.ts composes it beside the other axes. */
export type BiasProbeContext = Omit<ProbeContext, "probe" | "decisionModels"> & {
  decisionModels: DecisionModel[];
  probe: (axis: BiasAxis, id: string, label: string, run: (L: ProbeLedger) => void) => void;
};

export const V4_BIAS_PROBE_IDS = [
  "v4-bias-ni-margin", "v4-bias-ci-level", "v4-bias-interaction-closure", "v4-bias-post-randomization-typed", "v4-bias-nonph-single-hr",
  "v4-bias-adjusted-estimate-rescue", "v4-bias-same-cohort-rescue", "v4-bias-surrogate-os-closure", "v4-bias-assessor-estimand", "v4-bias-noncomparative-support",
] as const;

const name = (d: Doubt) => d.key.split("/").slice(2).join("/");
const RATIO = new Set(["hazard-ratio", "odds-ratio", "ratio"]);
type Ci = { lower: number; upper: number; levelPercent?: number };
type Rec = Record<string, unknown> & { kind?: string; cohort?: string; confidenceInterval?: Ci; hypothesisTest?: Record<string, unknown> };

export function runV4BiasProbes(ctx: BiasProbeContext): void {
  const { g, claims, decisionModels, probe, claim, mutate, cloneResult, replaceClaim, tierIdx } = ctx;
  const gradeFixture = gradeFixtures(g);
  const R = (G: ArgumentGraph, rid: string) => G.results.get(rid)?.result as Rec | undefined;
  const doubtsOn = (G: ArgumentGraph, cid: string, rid: string) => G.doubts(G.claims.get(cid)!).filter(d => d.on.result === rid);
  const has = (G: ArgumentGraph, cid: string, rid: string, n: string) => doubtsOn(G, cid, rid).some(d => name(d) === n);
  const tier = (G: ArgumentGraph, cid: string) => tierIdx(G.gradeClaim(cid).tier);
  const line = (c: Claim, rid: string) => c.evidence.find(l => l.result === rid);
  const supporting = (c: Claim, rid: string) => line(c, rid)?.direction === "supports";
  /** Replace a result's fields in place under the same id. */
  const edit = (results: Map<string, CitedResult>, rid: string, fields: Record<string, unknown>) => {
    const src = results.get(rid)!;
    results.set(rid, { ...src, result: { ...(src.result as object), ...fields } as unknown as PaperResult });
  };
  const addLine = (d: ArgumentData, c: Claim, l: EvidenceLine) => replaceClaim(d, { ...c, evidence: [...c.evidence, l] });
  /** The probe's own reading of a non-inferiority margin: undefined when there is nothing to judge it by. */
  const niMet = (r: Rec | undefined): boolean | undefined => {
    const t = r?.hypothesisTest as { testType?: string; margin?: number; marginScale?: string } | undefined;
    if (!r || t?.testType !== "non-inferiority" || t.margin === undefined) return undefined;
    const ratio = t.marginScale ? RATIO.has(t.marginScale) : r.kind === "relative-effect";
    const ci = ratio ? r.confidenceInterval : (r.difference as { confidenceInterval?: Ci } | undefined)?.confidenceInterval;
    if (!ci) return undefined;
    return t.margin > (ratio ? 1 : 0) ? ci.upper < t.margin : ci.lower > t.margin;
  };

  // ===================================================================================================================
  // 1. v4-bias-ni-margin
  // ===================================================================================================================
  probe("bias", "v4-bias-ni-margin", "A non-inferiority result is judged against its own margin on its own scale: a breached margin is a doubt, a met one is not imprecision", L => {
    // Breached: IDEA high-risk stage II, 80% CI 1.05 to 1.31 against a margin of 1.2.
    const brC = claim("colon-duration-high-risk-stage2");
    L.check(supporting(brC, "idea-hrs2-dfs-hr-mitt") && niMet(R(g, "idea-hrs2-dfs-hr-mitt")) === false, "fixture: idea-hrs2-dfs-hr-mitt is not a supporting NI line whose margin is breached");
    L.check(has(g, brC.id, "idea-hrs2-dfs-hr-mitt", "ni-margin"), "idea-hrs2-dfs-hr-mitt: breached margin raises no ni-margin doubt");
    // Met: the interval crosses 1 but stays inside the margin; the crossing is not imprecision.
    const met: [string, string][] = [["colon-duration-stage3-os", "scot-os-hr-itt-2026"], ["colon-duration-scot-whole-trial", "scot-dfs-hr-itt-2018"], ["rectal-prospect-dfs", "prospect-dfs-hr-itt"], ["prostate-chhip", "chhip-failure-60-vs-74"]];
    for (const [cid, rid] of met) {
      const c = claim(cid), r = R(g, rid), ci = r?.confidenceInterval;
      L.check(supporting(c, rid) && Boolean(ci && ci.lower < 1 && ci.upper > 1) && niMet(r) === true, `fixture: ${rid} is not a supporting NI line crossing 1 inside its margin on ${cid}`);
      const ds = doubtsOn(g, cid, rid);
      L.check(!ds.some(d => name(d) === "imprecise" && !d.advisory), `${rid}: an interval inside its met margin still raises an owed imprecise doubt`);
      L.check(!ds.some(d => name(d) === "ni-margin"), `${rid}: a met margin raises ni-margin`);
      L.check(!g.gradeClaim(cid).ledger.some(e => e.domain === "imprecision" && e.keys.includes(`${cid}/${rid}/imprecise`)), `${cid}: imprecision downgrade counts ${rid}, whose margin is met`);
    }
    // Every supporting NI line in the corpus: the doubt fires exactly when the probe's own reading says the margin is not met.
    let n = 0, bad = 0;
    for (const c of claims) for (const l of c.evidence) {
      if (l.direction !== "supports" || !l.result) continue;
      const m = niMet(R(g, l.result));
      if (m === undefined) continue;
      n++;
      if (has(g, c.id, l.result, "ni-margin") !== !m) bad++;
    }
    L.check(n >= 8 && bad === 0, `${bad}/${n} supporting NI lines where ni-margin disagrees with the margin`);
    L.check(claims.every(c => g.doubts(c).filter(d => name(d) === "ni-margin").every(d => d.advisory === true)), "an ni-margin doubt is owed rather than advisory");
    // Mutation, ratio scale above 1: SCOT OS (upper 1.07) with the margin moved below and above the bound.
    const cS = claim("colon-duration-stage3-os");
    const tS = R(g, "scot-os-hr-itt-2026")!.hypothesisTest!;
    const below = mutate(g, (_d, res) => edit(res, "scot-os-hr-itt-2026", { hypothesisTest: { ...tS, margin: 1.05 } }));
    L.check(has(below, cS.id, "scot-os-hr-itt-2026", "ni-margin") && doubtsOn(below, cS.id, "scot-os-hr-itt-2026").some(d => name(d) === "imprecise" && !d.advisory), "ratio: margin moved below the upper bound does not raise ni-margin and owed imprecision");
    const above = mutate(g, (_d, res) => edit(res, "scot-os-hr-itt-2026", { hypothesisTest: { ...tS, margin: 1.2 } }));
    L.check(!has(above, cS.id, "scot-os-hr-itt-2026", "ni-margin"), "ratio: a wider margin raises ni-margin");
    // Ratio scale below 1 (a ratio of successes): SINS, lower bound 0.78 against 0.87.
    const cB = claim("bcc-sins-control");
    L.check(supporting(cB, "bcc-sins-rr-3y") && niMet(R(g, "bcc-sins-rr-3y")) === false, "fixture: bcc-sins-rr-3y is not a breached NI ratio below 1");
    L.check(has(g, cB.id, "bcc-sins-rr-3y", "ni-margin"), "bcc-sins-rr-3y: lower bound below a margin under 1 raises no ni-margin");
    const tB = R(g, "bcc-sins-rr-3y")!.hypothesisTest!;
    L.check(!has(mutate(g, (_d, res) => edit(res, "bcc-sins-rr-3y", { hypothesisTest: { ...tB, margin: 0.75 } })), cB.id, "bcc-sins-rr-3y", "ni-margin"), "ratio below 1: margin moved under the lower bound still raises ni-margin");
    // Difference scale: DYNAMIC 2-year RFS, difference -4.1 to 6.2 percentage points against -8.5.
    const cD = claim("colon-stage2-dynamic-rfs-os");
    L.check(supporting(cD, "dynamic-rfs-2y-itt") && niMet(R(g, "dynamic-rfs-2y-itt")) === true, "fixture: dynamic-rfs-2y-itt is not a met NI difference");
    L.check(!has(g, cD.id, "dynamic-rfs-2y-itt", "ni-margin"), "difference: a met margin raises ni-margin");
    const tD = R(g, "dynamic-rfs-2y-itt")!.hypothesisTest!;
    L.check(has(mutate(g, (_d, res) => edit(res, "dynamic-rfs-2y-itt", { hypothesisTest: { ...tD, margin: -3 } })), cD.id, "dynamic-rfs-2y-itt", "ni-margin"), "difference: margin moved above the lower bound does not raise ni-margin");
    L.check(!has(mutate(g, (_d, res) => edit(res, "dynamic-rfs-2y-itt", { hypothesisTest: { ...tD, margin: -5 } })), cD.id, "dynamic-rfs-2y-itt", "ni-margin"), "difference: margin moved below the lower bound raises ni-margin");
    L.note(`${n} supporting NI lines judged against their margins`);
  });

  // ===================================================================================================================
  // 2. v4-bias-ci-level
  // ===================================================================================================================
  probe("bias", "v4-bias-ci-level", "An interval printed below 95% with no prespecified alpha that explains it raises a level doubt; 95% and above, or a justifying alpha, do not", L => {
    const c = claim("colon-duration-depends-on-regimen");
    const f = R(g, "idea-hrs2-dfs-hr-folfox");
    L.check(supporting(c, "idea-hrs2-dfs-hr-folfox") && f?.confidenceInterval?.levelPercent === 80 && f.confidenceInterval.lower > 1, "fixture: idea-hrs2-dfs-hr-folfox is not a supporting 80% interval excluding 1");
    L.check(has(g, c.id, "idea-hrs2-dfs-hr-folfox", "level"), "idea-hrs2-dfs-hr-folfox: an 80% interval with no alpha raises no level doubt");
    // Corpus: the doubt fires exactly on supporting ratio lines below 95% that no prespecified alpha explains.
    let n = 0, bad = 0;
    for (const cl of claims) for (const l of cl.evidence) {
      if (!l.result) continue;
      const r = R(g, l.result), ci = r?.confidenceInterval;
      if (r?.kind !== "relative-effect" || !ci) continue;
      n++;
      const alpha = (r.hypothesisTest as { prespecifiedAlpha?: number } | undefined)?.prespecifiedAlpha;
      const want = l.direction === "supports" && ci.levelPercent !== undefined && ci.levelPercent < 94.95 && !(alpha !== undefined && ci.levelPercent + 0.5 >= 100 * (1 - 2 * alpha));
      if (has(g, cl.id, l.result, "level") !== want) bad++;
    }
    L.check(bad === 0, `${bad}/${n} ratio lines where the level doubt disagrees with the interval's level`);
    L.check(claims.every(x => g.doubts(x).filter(d => name(d) === "level").every(d => d.advisory === true)), "a level doubt is owed rather than advisory");
    // Mutation: a supporting 95% interval excluding 1, relabelled.
    const cH = claim("gbm-hegi-m"), h = R(g, "gbm-hegi-m");
    L.check(supporting(cH, "gbm-hegi-m") && h?.confidenceInterval?.levelPercent === 95 && h.confidenceInterval.upper < 1, "fixture: gbm-hegi-m is not a supporting 95% interval excluding 1");
    L.check(!has(g, cH.id, "gbm-hegi-m", "level"), "gbm-hegi-m: a 95% interval raises a level doubt");
    const relabel = (levelPercent: number, test?: Record<string, unknown>) => mutate(g, (_d, res) => edit(res, "gbm-hegi-m", { confidenceInterval: { ...h!.confidenceInterval!, levelPercent }, ...(test ? { hypothesisTest: test } : {}) }));
    L.check(has(relabel(80), cH.id, "gbm-hegi-m", "level"), "relabelled 80%: no level doubt");
    L.check(!has(relabel(99), cH.id, "gbm-hegi-m", "level"), "relabelled 99%: a level doubt");
    L.check(!has(relabel(80, { pValue: 0.01, prespecifiedAlpha: 0.1, sidedness: "one-sided" }), cH.id, "gbm-hegi-m", "level"), "relabelled 80% with a prespecified one-sided alpha of 0.10: still a level doubt");
    L.check(has(relabel(80, { pValue: 0.01, prespecifiedAlpha: 0.025, sidedness: "one-sided" }), cH.id, "gbm-hegi-m", "level"), "relabelled 80% with an alpha of 0.025, which does not explain it: no level doubt");
    L.note(`${n} ratio lines checked`);
  });

  // ===================================================================================================================
  // 3. v4-bias-interaction-closure
  // ===================================================================================================================
  probe("bias", "v4-bias-interaction-closure", "Subgroup lines carry their trial's interaction test, matched by root cohort and endpoint: a null test is a doubt, a missing one is advisory, and ICON7 never meets GOG-0218's", L => {
    const rows = (g.citeClosure as (o: { interactions: true }) => { kind?: string; claim: string; cited: string; interaction?: string }[])({ interactions: true }).filter(r => r.kind === "interaction");
    const rootsOf = (G: ArgumentGraph, rid: string) => { const coh = R(G, rid)?.cohort; return coh ? new Set(G.rootCohorts(coh)) : new Set<string>(); };
    const crossRoot = rows.filter(r => { const a = rootsOf(g, r.cited); return ![...rootsOf(g, r.interaction!)].some(x => a.has(x)); });
    L.check(rows.length > 0, "citeClosure({ interactions: true }) returns no interaction rows");
    L.check(crossRoot.length === 0, `${crossRoot.length} interaction rows pair a line with a test from another root cohort: ${crossRoot.slice(0, 2).map(r => `${r.cited}~${r.interaction}`).join("; ")}`);
    const endpointDiff = rows.filter(r => g.bindings.get(r.cited)?.endpoint !== (g.bindings.get(r.interaction!)?.endpoint ?? g.bindings.get(r.cited)?.endpoint));
    L.check(endpointDiff.length === 0, `${endpointDiff.length} interaction rows on another endpoint`);
    L.check(rows.every(r => !g.claims.get(r.claim)!.evidence.some(l => l.result === r.interaction)), "a cited interaction test reported as uncited");
    // The ICON7/GOG-0218 trap: one corpus trial page, two root cohorts.
    const hr = claim("ovarian-bev-high-risk");
    L.check(Boolean(line(hr, "icon7-rmst-high")) && R(g, "gog218-kelim-pfs-interaction")?.kind === "interaction-test", "fixture: ovarian-bev-high-risk no longer cites icon7-rmst-high, or gog218-kelim-pfs-interaction is gone");
    L.check(!rows.some(r => r.cited === "icon7-rmst-high" && r.interaction === "gog218-kelim-pfs-interaction"), "ICON7's high-risk line paired with GOG-0218's KELIM interaction test");
    // Hegi: methylated subgroup HR, interaction P=0.29, uncited by the subgroup claim.
    const m = claim("gbm-hegi-m");
    const ix = R(g, "gbm-hegi-interaction");
    L.check(supporting(m, "gbm-hegi-m") && ix?.kind === "interaction-test" && (ix.hypothesisTest as { pValue?: number }).pValue === 0.29 && !line(m, "gbm-hegi-interaction"), "fixture: gbm-hegi-m / gbm-hegi-interaction (P=0.29, uncited) changed");
    L.check(rows.some(r => r.claim === m.id && r.cited === "gbm-hegi-m" && r.interaction === "gbm-hegi-interaction"), "gbm-hegi-interaction not reported as the uncited test of gbm-hegi-m");
    L.check(has(g, m.id, "gbm-hegi-m", "interaction"), "gbm-hegi-m: a null interaction test raises no interaction doubt");
    const all = claims.flatMap(c => g.doubts(c).filter(d => name(d) === "interaction" || name(d) === "interaction-untested"));
    L.check(all.every(d => d.advisory === true), "an interaction doubt is owed rather than advisory");
    // Mutation: the test significant (P=0.01) clears the doubt; a significant clone cited by the claim clears it too.
    const sig = mutate(g, (_d, res) => edit(res, "gbm-hegi-interaction", { hypothesisTest: { pValue: 0.01 } }));
    L.check(!has(sig, m.id, "gbm-hegi-m", "interaction") && !has(sig, m.id, "gbm-hegi-m", "interaction-untested"), "an interaction test at P=0.01 still leaves an interaction doubt");
    const cited = mutate(g, (d, res) => {
      cloneResult(g, d, res, "gbm-hegi-interaction", "eval-ix-sig", { hypothesisTest: { pValue: 0.01 } });
      addLine(d, m, { result: "eval-ix-sig", direction: "supports", inference: "randomized-subgroup", applicability: Object.fromEntries(g.lineGaps(m, line(m, "gbm-hegi-m")!).map(x => [x.key, "eval"])) });
    });
    L.check(!has(cited, m.id, "gbm-hegi-m", "interaction"), "a cited significant interaction test (P=0.01) does not clear the doubt");
    // Mutation: the test deleted: the line has no test at all, an advisory.
    const gone = mutate(g, (d, res) => { res.delete("gbm-hegi-interaction"); d.claims = d.claims.filter(c => !c.evidence.some(l => l.result === "gbm-hegi-interaction")); });
    const ds = doubtsOn(gone, m.id, "gbm-hegi-m");
    L.check(ds.some(d => name(d) === "interaction-untested" && d.advisory === true) && !ds.some(d => name(d) === "interaction"), "with its interaction test deleted, gbm-hegi-m raises no advisory interaction-untested");
    L.note(`${rows.length} uncited interaction tests; ${all.filter(d => name(d) === "interaction").length} null-test doubts, ${all.filter(d => name(d) === "interaction-untested").length} untested advisories`);
  });

  // ===================================================================================================================
  // 4. v4-bias-post-randomization-typed
  // ===================================================================================================================
  probe("bias", "v4-bias-post-randomization-typed", "A typed subgroup formedAt decides post-randomization, the untyped heuristic is unchanged, and a group formed after the clock started is immortal time", L => {
    const k = claim("pembrolizumab-efs-rcb2"), rid = "keynote-522-efs-hr-rcb2";
    const sub = (G: ArgumentGraph, id: string) => R(G, id)?.subgroup as { basis?: string; formedAt?: string } | undefined;
    L.check(supporting(k, rid) && sub(g, rid)?.formedAt === "after-randomization" && R(g, rid)?.timeOrigin === "randomization", "fixture: keynote-522-efs-hr-rcb2 is not a typed after-randomization line timed from randomization");
    L.check(has(g, k.id, rid, "post-randomization") && has(g, k.id, rid, "immortal-time"), "KEYNOTE-522 RCB-2: typed after-randomization does not raise post-randomization and immortal-time");
    const ab = claim("adjuvant-avelumab-residual-without-io");
    L.check(sub(g, "a-brave-dfs-hr-stratum-b")?.formedAt === "before-randomization" && Boolean(line(ab, "a-brave-dfs-hr-stratum-b")), "fixture: a-brave-dfs-hr-stratum-b is not typed before-randomization");
    L.check(!has(g, ab.id, "a-brave-dfs-hr-stratum-b", "post-randomization") && !has(g, ab.id, "a-brave-dfs-hr-stratum-b", "immortal-time"), "A-BRAVE stratum B, formed before randomization, raises post-randomization or immortal-time");
    // Zero regressions: on untyped lines the doubt is the v2 heuristic, line for line.
    let untyped = 0, bad = 0;
    for (const c of claims) {
      if (c.kind !== "effect") continue;
      for (const l of c.evidence) {
        if (!l.result) continue;
        const r = R(g, l.result);
        if (!r || !("endpoint" in r)) continue;
        const s = r.subgroup as { basis?: string; formedAt?: string } | undefined;
        if (s?.formedAt) continue;
        untyped++;
        const pop = g.bindings.get(l.result)?.population;
        const before = pop ? S.situationBranches(pop).some(p => p.phase?.includes("neoadjuvant") ?? true) : true;
        const want = r.groupBasis === "assigned-treatment" && s?.basis === "observed-outcome" && before;
        if (has(g, c.id, l.result, "post-randomization") !== want) bad++;
      }
    }
    L.check(bad === 0, `${bad}/${untyped} untyped effect lines where post-randomization departs from the v2 heuristic`);
    // Mutation: a metastatic-phase clone typed after-randomization fires; untyped, the heuristic (metastatic) does not.
    const metastatic = (formedAt?: string) => mutate(g, (d, res) => {
      const s = sub(g, rid)!;
      cloneResult(g, d, res, rid, "eval-met-clone", { supersedes: undefined, subgroup: { ...s, formedAt } });
      d.bindings = d.bindings.map(b => (b.result === "eval-met-clone" ? { ...b, population: { ...(b.population as S.Situation), phase: ["metastatic-first-line"] } } : b));
      addLine(d, k, { ...line(k, rid)!, result: "eval-met-clone", applicability: {} });
    });
    L.check(has(metastatic("after-randomization"), k.id, "eval-met-clone", "post-randomization"), "a metastatic-phase clone typed after-randomization does not raise post-randomization");
    L.check(!has(metastatic(undefined), k.id, "eval-met-clone", "post-randomization"), "control: the untyped metastatic-phase clone raises post-randomization (the heuristic changed)");
    // Mutation: a KEYNOTE-522 clone typed before-randomization does not fire, and raises no immortal time.
    const typedBefore = mutate(g, (d, res) => {
      cloneResult(g, d, res, rid, "eval-k522-before", { supersedes: undefined, subgroup: { ...sub(g, rid)!, formedAt: "before-randomization" } });
      addLine(d, k, { ...line(k, rid)!, result: "eval-k522-before", applicability: {} });
    });
    L.check(!has(typedBefore, k.id, "eval-k522-before", "post-randomization") && !has(typedBefore, k.id, "eval-k522-before", "immortal-time"), "a KEYNOTE-522 clone typed before-randomization still fires");
    // Mutation: after-randomization but timed from surgery, when the group is formed: no immortal time.
    const fromSurgery = mutate(g, (d, res) => {
      cloneResult(g, d, res, rid, "eval-k522-surgery", { supersedes: undefined, timeOrigin: "surgery" });
      addLine(d, k, { ...line(k, rid)!, result: "eval-k522-surgery", applicability: {} });
    });
    L.check(has(fromSurgery, k.id, "eval-k522-surgery", "post-randomization") && !has(fromSurgery, k.id, "eval-k522-surgery", "immortal-time"), "a group timed from surgery, when it was formed, raises immortal-time (or lost post-randomization)");
    L.check(claims.every(c => g.doubts(c).filter(d => name(d) === "immortal-time").every(d => d.advisory === true)), "an immortal-time doubt is owed rather than advisory");
    L.note(`${untyped} untyped effect lines match the heuristic`);
  });

  // ===================================================================================================================
  // 5. v4-bias-nonph-single-hr
  // ===================================================================================================================
  probe("bias", "v4-bias-nonph-single-hr", "A single hazard ratio typed non-proportional raises a doubt unless a landmark or restricted-mean line from the same people and endpoint is cited", L => {
    // The schema holds `hazards` to hazard ratios.
    const typed = [...g.results.values()].filter(c => (c.result as { hazards?: string }).hazards !== undefined);
    L.check(typed.every(c => (c.result as Rec).kind === "relative-effect" && (c.result as Rec).measure === "hazard-ratio"), "a non-hazard-ratio result carries `hazards`");
    // Fixture: a supporting hazard ratio with no landmark or restricted-mean line of its cohort and endpoint cited.
    const timeKinds = new Set(["landmark-rate", "restricted-mean-time"]);
    const pick = claims.flatMap(c => c.evidence.filter(l => l.direction === "supports" && l.result && R(g, l.result)?.measure === "hazard-ratio" && R(g, l.result)?.cohort
      && !c.evidence.some(o => o.result && timeKinds.has(R(g, o.result)?.kind ?? "") && g.shareCohort(o.result, l.result!))).map(l => ({ c, rid: l.result! })))
      .find(x => x.c.id === "gbm-hegi-m") ?? undefined;
    L.check(Boolean(pick), "fixture: gbm-hegi-m is no longer a hazard-ratio line with no time-resolved companion");
    if (!pick) return;
    const { c, rid } = pick;
    const ep = g.bindings.get(rid)!.endpoint;
    L.check(!has(g, c.id, rid, "non-proportional"), `${rid}: an untyped hazard ratio raises non-proportional`);
    const flag = (hazards: string, companion?: { from: string; cohort: string; endpoint: string }) => mutate(g, (d, res) => {
      edit(res, rid, { hazards });
      if (companion) {
        cloneResult(g, d, res, companion.from, "eval-companion", { cohort: companion.cohort, supersedes: undefined, subgroup: undefined });
        d.bindings = d.bindings.map(b => (b.result === "eval-companion" ? { ...b, endpoint: companion.endpoint as A.ResultBinding["endpoint"] } : b));
        addLine(d, c, { result: "eval-companion", direction: "supports", inference: "randomized-comparison", overlapNote: "eval companion", applicability: {} });
      }
    });
    const coh = R(g, rid)!.cohort!;
    L.check(!has(flag("proportional"), c.id, rid, "non-proportional"), "hazards: proportional raises non-proportional");
    const flagged = doubtsOn(flag("non-proportional"), c.id, rid).find(d => name(d) === "non-proportional");
    L.check(Boolean(flagged) && flagged!.advisory === true, "a hazard ratio typed non-proportional raises no advisory non-proportional doubt");
    L.check(g.results.get("icon7-rmst-itt")?.result.kind === "restricted-mean-time" && [...g.results.values()].some(x => x.result.kind === "landmark-rate"), "fixture: no restricted-mean or landmark result to clone");
    const landmark = [...g.results.entries()].find(([, x]) => x.result.kind === "landmark-rate")![0];
    L.check(!has(flag("non-proportional", { from: "icon7-rmst-itt", cohort: coh, endpoint: ep }), c.id, rid, "non-proportional"), "a restricted-mean line from the same cohort and endpoint does not clear it");
    L.check(!has(flag("non-proportional", { from: landmark, cohort: coh, endpoint: ep }), c.id, rid, "non-proportional"), "a landmark line from the same cohort and endpoint does not clear it");
    L.check(has(flag("non-proportional", { from: landmark, cohort: "icon7-itt", endpoint: ep }), c.id, rid, "non-proportional"), "a landmark line from other people clears it");
    L.check(has(flag("non-proportional", { from: landmark, cohort: coh, endpoint: ep === "overall-survival" ? "progression-free-survival" : "overall-survival" }), c.id, rid, "non-proportional"), "a landmark line on another endpoint clears it");
    L.note(`${typed.length} results typed for proportional hazards in the corpus; mutations on ${rid}`);
  });

  // ===================================================================================================================
  // 6. v4-bias-adjusted-estimate-rescue
  // ===================================================================================================================
  probe("bias", "v4-bias-adjusted-estimate-rescue", "A crossover-adjusted estimate (IPCW, RPSFT, two-stage) raises model-based and never answers the randomized comparison's doubts: with it, a claim is never more certain than without", L => {
    const c = claim("mprost-psmafore-os");
    L.check(supporting(c, "psmafore-os-final") && supporting(c, "psmafore-os-crossover-adjusted"), "fixture: mprost-psmafore-os no longer cites both PSMAfore lines");
    L.check(R(g, "psmafore-os-crossover-adjusted")?.analysisMethod === "ipcw", "fixture: psmafore-os-crossover-adjusted is not typed ipcw");
    const ci = R(g, "psmafore-os-final")?.confidenceInterval;
    L.check(Boolean(ci && ci.lower < 1 && ci.upper > 1), "fixture: the PSMAfore ITT interval no longer crosses 1");
    L.check(has(g, c.id, "psmafore-os-crossover-adjusted", "model-based"), "the IPCW line raises no model-based doubt");
    const without = mutate(g, d => replaceClaim(d, { ...c, evidence: c.evidence.filter(l => l.result !== "psmafore-os-crossover-adjusted") }));
    L.check(tier(g, c.id) >= tier(without, c.id), `with the IPCW line ${g.gradeClaim(c.id).tier}, without it ${without.gradeClaim(c.id).tier}: the model rescued the null ITT line`);
    L.check(g.gradeClaim(c.id).ledger.some(e => e.domain === "imprecision" && e.steps > 0 && e.keys.includes(`${c.id}/psmafore-os-final/imprecise`)), "the ITT line's imprecision is not lowered once the IPCW line cannot answer it");
    // A renamed RPSFT clone behaves identically.
    const rpsft = mutate(g, (d, res) => {
      cloneResult(g, d, res, "psmafore-os-crossover-adjusted", "eval-rpsft", { analysisMethod: "rpsft" });
      replaceClaim(d, { ...c, evidence: c.evidence.map(l => (l.result === "psmafore-os-crossover-adjusted" ? { ...l, result: "eval-rpsft" } : l)) });
    });
    L.check(rpsft.gradeClaim(c.id).tier === g.gradeClaim(c.id).tier && has(rpsft, c.id, "eval-rpsft", "model-based"), "an RPSFT clone does not behave as the IPCW line");
    // Untyped, the same estimate would answer the ITT line's imprecision: the typing is what stops it.
    const untyped = mutate(g, (_d, res) => edit(res, "psmafore-os-crossover-adjusted", { analysisMethod: undefined }));
    L.check(!has(untyped, c.id, "psmafore-os-crossover-adjusted", "model-based"), "control: the untyped adjusted line raises model-based");
    // Corpus property: a model-based clone of any supporting ratio line, tight and clean, never raises a claim's tier,
    // in the same cohort or in an independent one.
    let n = 0, raised = 0;
    const ratioLines = claims.filter(x => x.kind === "effect").flatMap(x => x.evidence.filter(l => l.direction === "supports" && l.result && R(g, l.result)?.kind === "relative-effect").slice(0, 1).map(l => ({ x, l })));
    ratioLines.forEach(({ x, l }, i) => {
      const fixture = gradeFixture([x.id]);
      for (const independent of [false, true]) {
        const G = mutate(fixture, (d, res) => {
          cloneResult(g, d, res, l.result!, `eval-mb-${i}`, { analysisMethod: (["ipcw", "rpsft", "two-stage"] as const)[i % 3], estimate: 0.6, confidenceInterval: { lower: 0.45, upper: 0.8, levelPercent: 95 }, supersedes: undefined, analysis: undefined, maturity: undefined, subgroup: undefined, ...(independent ? { cohort: `eval-mb-${i}`, pmid: `eval-mb-${i}` } : {}) });
          addLine(d, x, { ...l, result: `eval-mb-${i}`, inference: "randomized-comparison", overlapNote: "eval", applicability: { ...l.applicability } });
        });
        n++;
        if (tier(G, x.id) < tier(g, x.id)) raised++;
      }
    });
    L.check(n > 50 && raised === 0, `${raised}/${n} claims made more certain by a crossover-adjusted clone`);
    L.note(`${n} model-based clones over ${ratioLines.length} effect claims`);
  });

  // ===================================================================================================================
  // 7. v4-bias-same-cohort-rescue
  // ===================================================================================================================
  probe("bias", "v4-bias-same-cohort-rescue", "A clean line answers a domain's doubt only when it counts other people and measures the claim's kind of outcome, or is a later cut of the same estimate", L => {
    // Fixtures: an imprecise ratio beside a rate from the same people; an imprecise efficacy ratio beside a harm.
    const fixtures: [string, string][] = [["bsurg-axillary-control", "bsurg-amaros-hr"], ["checkpoint-instead-of-capecitabine-residual-without-io", "breastimmune-03-dfs-hr-itt"], ["mprost-psmafore-os", "psmafore-os-final"]];
    for (const [cid, rid] of fixtures) {
      const c = claim(cid);
      L.check(supporting(c, rid) && has(g, cid, rid, "imprecise"), `fixture: ${rid} is not an imprecise supporting line of ${cid}`);
      L.check(g.gradeClaim(cid).ledger.some(e => e.domain === "imprecision" && e.steps > 0 && e.keys.includes(`${cid}/${rid}/imprecise`)), `${cid}: ${rid}'s imprecision answered by a line from the same people or of another outcome`);
    }
    // Corpus: no claim escapes imprecision through a clean line that shares patients with a concerned line and is not a
    // later cut of it (the strategist's count: 70 claim-domains, imprecision and risk of bias, on the v3 engine).
    const later = (G: ArgumentGraph, a: string, b: string) => { const seen = new Set([b]); for (let n = G.supersededBy(b); n && !seen.has(n); n = G.supersededBy(n)) { if (n === a) return true; seen.add(n); } return false; };
    let escapes = 0; const ex: string[] = [];
    for (const c of claims) {
      const gr = g.gradeClaim(c.id);
      if (!gr.primaryLines.length || gr.ledger.some(e => e.domain === "imprecision" && e.steps > 0)) continue;
      const fam = A.endpointFamily(c.outcome?.endpoint);
      const onFam = fam ? gr.primaryLines.filter(r => A.endpointFamily(g.endpointOf(r)) === fam) : gr.primaryLines;
      const judged = onFam.length ? onFam : gr.primaryLines;
      const ds = g.doubts(c).filter(d => (name(d) === "imprecise" && !d.advisory) || name(d) === "immature");
      const conc = judged.filter(r => ds.some(d => d.on.result === r));
      if (!conc.length) continue;
      const clean = judged.filter(r => !conc.includes(r));
      const onlyImmature = (rid: string) => ds.filter(d => d.on.result === rid).every(d => name(d) === "immature");
      const ok = clean.some(y => !A.isModelBased(R(g, y) as unknown as PaperResult)
        && conc.every(x => !g.shareCohort(x, y) || later(g, y, x) || (onlyImmature(x) && Rz.replacesReport(g, y, x))));
      if (!ok) { escapes++; ex.push(c.id); }
    }
    L.check(escapes === 0, `${escapes} claims escape imprecision through same-cohort or other-outcome lines: ${ex.slice(0, 4).join(", ")}`);
    // Mutation: a clean clone of a concerned line in the same cohort changes nothing; in another cohort it may answer.
    const lowered = claims.filter(c => g.gradeClaim(c.id).ledger.some(e => e.domain === "imprecision" && e.steps > 0)
      && c.evidence.some(l => l.direction === "supports" && l.result && has(g, c.id, l.result, "imprecise") && R(g, l.result)?.kind === "relative-effect"));
    let same = 0, sameBad = 0, indep = 0, indepLower = 0, cleared = 0;
    lowered.forEach((c, i) => {
      const fixture = gradeFixture([c.id]);
      const x = c.evidence.find(l => l.direction === "supports" && l.result && has(g, c.id, l.result, "imprecise") && R(g, l.result)?.kind === "relative-effect")!;
      // Clean in the domain under test only: a tight interval from a mature, final analysis. Everything else about the
      // line (an exploratory analysis, a subgroup) is kept, so a change can only come from imprecision being answered.
      const clean = { estimate: 0.63, confidenceInterval: { lower: 0.5, upper: 0.8, levelPercent: 95 }, supersedes: undefined, maturity: undefined, hypothesisTest: undefined };
      const Gs = mutate(fixture, (d, res) => { cloneResult(g, d, res, x.result!, `eval-sc-${i}`, clean); addLine(d, c, { ...x, result: `eval-sc-${i}`, overlapNote: "eval" }); });
      same++;
      if (tier(Gs, c.id) !== tier(g, c.id) || !Gs.gradeClaim(c.id).ledger.some(e => e.domain === "imprecision" && e.steps > 0)) sameBad++;
      const Gi = mutate(fixture, (d, res) => {
        cloneResult(g, d, res, x.result!, `eval-ic-${i}`, { ...clean, cohort: `eval-ic-${i}`, pmid: `eval-ic-${i}`, subgroup: undefined });
        addLine(d, c, { ...x, result: `eval-ic-${i}` });
      });
      indep++;
      if (tier(Gi, c.id) > tier(g, c.id)) indepLower++;
      if (!Gi.gradeClaim(c.id).ledger.some(e => e.domain === "imprecision" && e.steps > 0)) cleared++;
    });
    L.check(same > 10 && sameBad === 0, `${sameBad}/${same} claims whose tier moved, or whose imprecision was answered, when a precise clone joined from the same cohort`);
    L.check(indepLower === 0, `${indepLower}/${indep} claims lowered by a clean independent clone`);
    L.check(cleared > 0, "no independent clean clone of the same outcome ever answers an imprecision doubt");
    // An independent clean line of another kind of outcome does not answer it.
    const b = claim("bsurg-axillary-control");
    const otherOutcome = mutate(g, (d, res) => {
      cloneResult(g, d, res, "bsurg-amaros-hr", "eval-other-outcome", { cohort: "eval-other-outcome", pmid: "eval-oo", estimate: 0.63, confidenceInterval: { lower: 0.5, upper: 0.8, levelPercent: 95 } });
      d.bindings = d.bindings.map(x => (x.result === "eval-other-outcome" ? { ...x, endpoint: "adverse-event" as const } : x));
      addLine(d, b, { ...line(b, "bsurg-amaros-hr")!, result: "eval-other-outcome", applicability: { ...line(b, "bsurg-amaros-hr")!.applicability, endpoint: "eval" } });
    });
    L.check(otherOutcome.gradeClaim(b.id).ledger.some(e => e.domain === "imprecision" && e.steps > 0), "an independent harm line answers an imprecise recurrence ratio");
    L.note(`${same} same-cohort and ${indep} independent clean clones; ${cleared} independent clones answered the doubt`);
  });

  // ===================================================================================================================
  // 8. v4-bias-surrogate-os-closure
  // ===================================================================================================================
  probe("bias", "v4-bias-surrogate-os-closure", "A surrogate line is a doubt, and an option argued on a surrogate endpoint cites the graph's survival claim on the same comparison", L => {
    const t = claim("mprost-therap-psa");
    L.check(supporting(t, "therap-psa-response") && R(g, "therap-psa-response")?.endpointType === "surrogate", "fixture: therap-psa-response is not a supporting surrogate line of mprost-therap-psa");
    L.check(has(g, t.id, "therap-psa-response", "surrogate"), "therap-psa-response raises no surrogate doubt");
    L.check(claims.every(c => g.doubts(c).filter(d => name(d) === "surrogate").every(d => d.advisory === true)), "a surrogate doubt is owed rather than advisory");
    const closure = (models: DecisionModel[], G: ArgumentGraph = g) => (G as unknown as { surrogateClosure(m: DecisionModel[]): { model: string; option: string; claim: string; survivalClaims: string[] }[] }).surrogateClosure(models);
    const HARD = new Set(["overall-survival", "breast-cancer-mortality", "prostate-cancer-mortality", "disease-specific-survival"]);
    const key = (xs: readonly InterventionItem[]) => [...new Set(xs.map(interventionKey))].sort().join("+");
    const rows = closure(decisionModels);
    let bad = 0;
    for (const r of rows) {
      const m = decisionModels.find(x => x.id === r.model)!, o = m.options.find(x => x.id === r.option)!;
      const c = g.claims.get(r.claim)!;
      const cited = new Set([...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim));
      if (!o.argumentsFor.some(a => a.claim === r.claim) || !c.outcome || HARD.has(c.outcome.endpoint) || !r.survivalClaims.length) bad++;
      for (const s of r.survivalClaims) {
        const sc = g.claims.get(s);
        if (!sc || cited.has(s) || !sc.outcome || !HARD.has(sc.outcome.endpoint) || key(sc.intervention) !== key(c.intervention) || key(sc.comparator) !== key(c.comparator)) bad++;
      }
    }
    L.check(bad === 0, `${bad} surrogate-closure rows that are not an uncited survival claim on the same comparison`);
    // Every surrogate argument beside a survival claim on the same comparison that its option cites. `compliant` are
    // the ones whose survival claim speaks for people the option and the surrogate argument both cover; `elsewhere`
    // are the rest (medullary thyroid survival beside differentiated thyroid progression, a brain-metastasis subgroup
    // beside an option for people with no brain metastasis), where the survival claim is about other people and its
    // absence is not a gap for anyone eligible.
    const isHard = (id: string) => { const x = g.claims.get(id); return Boolean(x?.outcome && HARD.has(x.outcome.endpoint)); };
    const sameComparison = (a: Claim, b: Claim) => key(a.intervention) === key(b.intervention) && key(a.comparator) === key(b.comparator);
    /** The eligible people both claims speak for: one group per branch of the option that the two share. */
    const groups = (o: DecisionOption, c: Claim, sc: Claim) => S.situationBranches(o.appliesTo).flatMap(branch => {
      const shared = Rz.meetSituations(branch, c.situation, g.cancerParents);
      const both = shared && Rz.meetSituations(shared, sc.situation, g.cancerParents);
      return both ? [both] : [];
    });
    type Cited = { m: DecisionModel; o: DecisionOption; c: Claim; sc: Claim };
    const compliant: Cited[] = [], elsewhere: Cited[] = [];
    for (const m of decisionModels) for (const o of m.options) {
      const cited = [...new Set([...o.argumentsFor, ...o.argumentsAgainst].map(a => a.claim))];
      for (const a of o.argumentsFor) {
        const c = g.claims.get(a.claim);
        if (!c || c.kind !== "effect" || !c.outcome || HARD.has(c.outcome.endpoint) || !c.intervention.length) continue;
        for (const s of cited) {
          const sc = g.claims.get(s);
          if (!sc || sc.kind !== "effect" || !isHard(s) || !sc.evidence.some(l => l.result) || !sameComparison(sc, c)) continue;
          (groups(o, c, sc).length ? compliant : elsewhere).push({ m, o, c, sc });
        }
      }
    }
    L.check(compliant.length > 0, "no option cites a surrogate argument together with its survival claim");
    const without = (m: DecisionModel, oid: string, drop: (claim: string) => boolean): DecisionModel =>
      ({ ...m, options: m.options.map(o => (o.id === oid ? { ...o, argumentsFor: o.argumentsFor.filter(a => !drop(a.claim)), argumentsAgainst: o.argumentsAgainst.filter(a => !drop(a.claim)) } : o)) });
    const names = (m: DecisionModel, oid: string, surrogate: string, os: string) => closure([m]).some(r => r.option === oid && r.claim === surrogate && r.survivalClaims.includes(os));

    // The probe's own reading of what an option still shows once one survival claim is gone. Removing one claim is not
    // removing the evidence: KEYNOTE-355's survival result stays on the card when the regional analysis of the same
    // trial is still cited, and a result stays when another cited claim rests on it. It is still shown only when
    //   - each of its results is cited, itself or as a later cut, by a survival claim the option keeps; or
    //   - for every group of eligible people it speaks for, the option keeps a survival claim on the same comparison
    //     that speaks for all of that group and comes from the same studies.
    // One study is one paper, one cohort or a cohort inside another, or one corpus trial page under a shared root
    // cohort. A page alone is not a study (ICON7 and GOG-0218 share one), and neither is a declared overlap.
    const resultsOf = (c: Claim) => c.evidence.flatMap(l => (l.result ? [l.result] : []));
    const cuts = (rid: string) => { const out: string[] = []; for (let n: unknown = rid; typeof n === "string" && !out.includes(n); n = R(g, n)?.supersedes) out.push(n); return out; };
    const pages = (cohort: string) => g.cohortChain(cohort).flatMap(x => g.cohorts.get(x)?.trial ?? []);
    const sameStudy = (a: string, b: string) => {
      const pa = g.results.get(a)?.pmid;
      if (a === b || (Boolean(pa) && pa === g.results.get(b)?.pmid)) return true;
      const ca = R(g, a)?.cohort, cb = R(g, b)?.cohort;
      if (!ca || !cb) return false;
      if (g.cohortChain(ca).includes(cb) || g.cohortChain(cb).includes(ca)) return true;
      return pages(ca).some(t => pages(cb).includes(t)) && g.rootCohorts(ca).some(r => g.rootCohorts(cb).includes(r));
    };
    const stillShown = (o: DecisionOption, c: Claim, sc: Claim) => {
      const kept = [...o.argumentsFor, ...o.argumentsAgainst].flatMap(a => { const x = g.claims.get(a.claim); return x && x.id !== sc.id && isHard(x.id) ? [x] : []; });
      const cited = new Set(kept.flatMap(x => resultsOf(x).flatMap(cuts)));
      const needed = resultsOf(sc);
      if (needed.every(r => cited.has(r))) return true;
      const people = groups(o, c, sc);
      return people.length > 0 && people.every(y => kept.some(x => sameComparison(x, c) && S.within(y, x.situation, g.cancerParents)
        && needed.every(r => cited.has(r) || resultsOf(x).flatMap(cuts).some(q => sameStudy(q, r)))));
    };

    // Positive, on every compliant argument: left with no survival claim at all, the option opens a gap naming each one
    // it cited. Then one claim at a time: the gap opens exactly when the option no longer shows that evidence.
    let bare = 0, alone = 0, shown = 0, wrong = 0;
    const ex: string[] = [];
    for (const x of compliant) {
      if (names(without(x.m, x.o.id, isHard), x.o.id, x.c.id, x.sc.id)) bare++;
      const m2 = without(x.m, x.o.id, id => id === x.sc.id);
      const open = names(m2, x.o.id, x.c.id, x.sc.id);
      if (open) alone++; else shown++;
      if (open === stillShown(m2.options.find(o => o.id === x.o.id)!, x.c, x.sc)) { wrong++; ex.push(`${x.o.id}/${x.c.id}/${x.sc.id}`); }
    }
    L.check(bare === compliant.length, `${compliant.length - bare}/${compliant.length} compliant options open no gap when every survival claim they cite is removed`);
    L.check(wrong === 0, `${wrong}/${compliant.length} single removals where the gap disagrees with what the option still shows: ${ex.slice(0, 3).join(", ")}`);
    L.check(alone >= 200 && shown >= 50, `single removals: ${alone} open a gap and ${shown} are still shown by another cited claim; the corpus no longer exercises both`);
    // Negative, on population: a survival claim about people the option does not cover is never a gap for it.
    const stray = elsewhere.filter(x => names(without(x.m, x.o.id, isHard), x.o.id, x.c.id, x.sc.id));
    L.check(elsewhere.length > 0 && stray.length === 0, `${stray.length}/${elsewhere.length} survival claims about other people reported as a gap: ${stray.slice(0, 2).map(x => `${x.o.id}/${x.sc.id}`).join(", ")}`);

    // Named cases. Each removes one survival claim and leaves another from the same corpus trial page on the card.
    type Case = { model: string; option: string; surrogate: string; removed: string; stays: string; what: string; holds: (o: DecisionOption, c: Claim, removed: Claim, stays: Claim) => boolean };
    const shareStudy = (a: Claim, b: Claim) => resultsOf(a).some(q => resultsOf(b).some(r => sameStudy(q, r)));
    const sharePage = (a: Claim, b: Claim) => resultsOf(a).some(q => resultsOf(b).some(r => pages(R(g, q)?.cohort ?? "").some(t => pages(R(g, r)?.cohort ?? "").includes(t))));
    const run = (x: Case, expectGap: boolean) => {
      const m = decisionModels.find(d => d.id === x.model), o = m?.options.find(d => d.id === x.option);
      const c = g.claims.get(x.surrogate), removed = g.claims.get(x.removed), stays = g.claims.get(x.stays);
      const cites = (id: string) => [...o!.argumentsFor, ...o!.argumentsAgainst].some(a => a.claim === id);
      // A case that must stay closed starts from an option that cites the claim; one that must open need not, so a
      // gap already open in the corpus is still a fixture.
      const ok = Boolean(m && o && c && removed && stays) && o!.argumentsFor.some(a => a.claim === x.surrogate) && cites(x.stays) && (expectGap || cites(x.removed))
        && isHard(x.removed) && isHard(x.stays) && !isHard(x.surrogate) && sameComparison(removed!, c!) && groups(o!, c!, removed!).length > 0 && x.holds(o!, c!, removed!, stays!);
      L.check(ok, `fixture: ${x.option} no longer cites ${x.stays} beside ${x.surrogate}, or ${x.what} no longer describes ${x.removed}`);
      if (!ok) return;
      const m2 = without(m!, x.option, id => id === x.removed);
      L.check(names(m2, x.option, x.surrogate, x.removed) === expectGap, expectGap
        ? `${x.option}: ${x.removed} removed opens no gap, hidden by ${x.stays} (${x.what})`
        : `${x.option}: ${x.removed} removed opens a gap although ${x.stays} still shows it (${x.what})`);
    };
    const mustOpen: Case[] = [
      // ELEVATE-TN had three arms. Survival against chlorambucil-obinutuzumab does not show whether adding obinutuzumab to acalabrutinib helped people live longer.
      { model: "cll-treatment-decision", option: "cll-acalabrutinib-obinutuzumab", surrogate: "cll-elevate-tn-ao-vs-a", removed: "p91-et-os-combo", stays: "cll-elevate-tn-ao-os",
        what: "another comparison of the same trial", holds: (_o, c, removed, stays) => !sameComparison(stays, c) && shareStudy(removed, stays) },
      // SPOTLIGHT and GLOW share a corpus page and a drug, with different chemotherapy.
      { model: "gastric-gej-treatment-decision", option: "gge-zolbetuximab", surrogate: "gge-spot-pfs", removed: "gge-spot-os", stays: "gge-glow-os",
        what: "another trial and backbone on the same corpus page", holds: (_o, c, removed, stays) => !sameComparison(stays, c) && sharePage(removed, stays) },
      // HER2CLIMB survival in people with brain metastases says nothing shown to people with none.
      { model: "metastatic-her2-decision", option: "mher2-tucatinib-clear", surrogate: "mher2-climb-pfs", removed: "mher2-climb-os", stays: "mher2-active-os",
        what: "the same trial in people the option does not cover", holds: (o, c, removed, stays) => sameComparison(stays, c) && shareStudy(removed, stays) && groups(o, c, stays).length === 0 },
      // GOG-0218's null survival result is not shown by ICON7's exploratory high-risk subgroup, on the same page.
      { model: "ovarian-maintenance-decision", option: "ovarian-bevacizumab", surrogate: "ovarian-bev-pfs", removed: "ovarian-bev-os", stays: "ovarian-bev-high-risk",
        what: "another trial on the same corpus page", holds: (_o, c, removed, stays) => sameComparison(stays, c) && sharePage(removed, stays) && resultsOf(removed).some(r => !resultsOf(stays).some(q => sameStudy(q, r))) },
      // MIRASOL's survival in the subgroup given bevacizumab before does not speak for the eligible people who were not.
      { model: "ovarian-recurrent-decision", option: "ovrec-mirvetuximab-soravtansine", surrogate: "ovrec-mirasol-pfs", removed: "ovrec-mirasol-os", stays: "ovrec-mirasol-prior-bev-os",
        what: "a subgroup of the same trial that leaves eligible people out", holds: (o, c, removed, stays) => sameComparison(stays, c) && shareStudy(removed, stays) && groups(o, c, removed).some(y => !S.within(y, stays.situation, g.cancerParents)) },
    ];
    const mustStayClosed: Case[] = [
      // KEYNOTE-355's regional survival analysis beside the trial's own: one trial, one comparison, the same eligible people.
      { model: "metastatic-tnbc-sequencing-decision", option: "mtnbc-pembro-chemo", surrogate: "mtnbc-keynote-pfs", removed: "mtnbc-keynote-355-asia-os", stays: "mtnbc-keynote-os",
        what: "the same trial, comparison and people", holds: (o, c, removed, stays) => sameComparison(stays, c) && shareStudy(removed, stays) && groups(o, c, removed).every(y => S.within(y, stays.situation, g.cancerParents)) },
      // The stable-metastasis survival result is still cited, as a line of the whole-trial claim.
      { model: "metastatic-her2-decision", option: "mher2-tucatinib-stable", surrogate: "mher2-stable-cns", removed: "mher2-stable-os", stays: "mher2-climb-os",
        what: "the same result under another cited claim", holds: (_o, _c, removed, stays) => resultsOf(removed).every(r => resultsOf(stays).includes(r)) },
    ];
    for (const x of mustOpen) run(x, true);
    for (const x of mustStayClosed) run(x, false);
    L.note(`${rows.length} surrogate-closure gaps over ${decisionModels.length} models; ${compliant.length} compliant surrogate arguments: ${alone} open a gap alone, ${shown} still shown by another cited claim; ${elsewhere.length} survival claims about other people`);
  });

  // ===================================================================================================================
  // 9. v4-bias-assessor-estimand
  // ===================================================================================================================
  probe("bias", "v4-bias-assessor-estimand", "A later cut read by another assessor is an estimand change the supersession audit names; investigator-read progression with no central reading cited is a doubt", L => {
    type Mis = { earlier: string; later: string; earlierAssessor: string; laterAssessor: string };
    const mis = (G: ArgumentGraph) => (G.auditSupersession() as unknown as { assessorMismatches: Mis[] }).assessorMismatches;
    L.check((R(g, "crown-pfs-hr-5y")?.supersedes as string | undefined) === "crown-pfs-hr-primary", "fixture: crown-pfs-hr-5y no longer supersedes crown-pfs-hr-primary");
    L.check(/independent central/i.test(String(R(g, "crown-pfs-hr-primary")?.endpointDefinition)) && /investigator/i.test(String(R(g, "crown-pfs-hr-5y")?.endpointDefinition)), "fixture: CROWN's cuts no longer read BICR then investigator");
    const rows = mis(g);
    L.check(rows.some(r => r.earlier === "crown-pfs-hr-primary" && r.later === "crown-pfs-hr-5y" && r.earlierAssessor === "central" && r.laterAssessor === "investigator"), "CROWN's central primary superseded by an investigator-read cut is not reported");
    // Mutation: flip the later cut's reader to central and the mismatch goes; flip a matching edge and one appears.
    L.check(!mis(mutate(g, (_d, res) => edit(res, "crown-pfs-hr-5y", { endpointDefinition: "Blinded independent central review", reader: "central" }))).some(r => r.later === "crown-pfs-hr-5y"), "a central-read later cut is still reported as an assessor mismatch");
    const edges = [...g.results.keys()].filter(rid => typeof R(g, rid)?.supersedes === "string" && !rows.some(r => r.later === rid));
    const flipTarget = edges.find(rid => A.assessorOf(R(g, R(g, rid)!.supersedes as string) as unknown as PaperResult) === "investigator");
    L.check(Boolean(flipTarget), "fixture: no supersedes edge whose earlier cut is investigator-read and matches its later cut");
    if (flipTarget) L.check(mis(mutate(g, (_d, res) => edit(res, flipTarget, { reader: "central" }))).some(r => r.later === flipTarget), `flipping ${flipTarget} to central review reports no mismatch`);
    // Unblinded assessment: FLAURA's investigator-read primary PFS, with no central line cited.
    const f = claim("mnsclc-flaura-pfs"), rid = "flaura-pfs-hr-primary";
    L.check(supporting(f, rid) && A.assessorOf(R(g, rid) as unknown as PaperResult) === "investigator", "fixture: flaura-pfs-hr-primary is not a supporting investigator-read line of mnsclc-flaura-pfs");
    const d0 = doubtsOn(g, f.id, rid).find(d => name(d) === "unblinded-assessment");
    L.check(Boolean(d0) && d0!.advisory === true, "flaura-pfs-hr-primary raises no advisory unblinded-assessment doubt");
    const coCite = (cohort?: string) => mutate(g, (d, res) => {
      cloneResult(g, d, res, rid, "eval-bicr", { reader: "central", endpointDefinition: "Blinded independent central review", supersedes: undefined, ...(cohort ? { cohort, pmid: "eval-bicr" } : {}) });
      addLine(d, f, { ...line(f, rid)!, result: "eval-bicr", overlapNote: "eval: central reading of the same people" });
    });
    L.check(!has(coCite(), f.id, rid, "unblinded-assessment"), "a co-cited central reading of the same people does not clear unblinded-assessment");
    L.check(has(coCite("eval-bicr-elsewhere"), f.id, rid, "unblinded-assessment"), "a central reading of other people clears unblinded-assessment");
    L.check(!has(mutate(g, (_d, res) => edit(res, rid, { reader: "central" })), f.id, rid, "unblinded-assessment"), "a centrally read line raises unblinded-assessment");
    const n = claims.reduce((k, c) => k + g.doubts(c).filter(d => name(d) === "unblinded-assessment").length, 0);
    L.note(`${rows.length} assessor mismatches across supersedes edges; ${n} unblinded-assessment doubts`);
  });

  // ===================================================================================================================
  // 10. v4-bias-noncomparative-support
  // ===================================================================================================================
  probe("bias", "v4-bias-noncomparative-support", "Supported needs comparative support: the best effect claim for the option at moderate or better; a single-arm rate never equals a randomized comparison", L => {
    type Cmp = Rz.OptionComparison & { strongestComparative?: Rz.GradeTier };
    const at = (G: ArgumentGraph, m: DecisionModel, oid: string) => {
      const o = m.options.find(x => x.id === oid)!;
      return G.compareOptions(m, S.situationBranches(o.appliesTo)[0]).options.find(x => x.id === oid) as Cmp;
    };
    const strongest = (G: ArgumentGraph, args: { claim: string; tier: Rz.GradeTier }[]) => args.filter(a => G.claims.get(a.claim)?.kind === "effect").reduce<Rz.GradeTier>((b, a) => (tierIdx(a.tier) < tierIdx(b) ? a.tier : b), "untested");
    let n = 0, bad = 0, supported = 0;
    for (const m of decisionModels) for (const o of m.options) {
      const c = at(g, m, o.id);
      n++;
      if (c.strongestComparative !== strongest(g, c.for)) bad++;
      if (c.verdict === "supported") { supported++; if (tierIdx(c.strongestComparative ?? "untested") > 1) bad++; }
    }
    L.check(bad === 0, `${bad}/${n} options whose strongestComparative is not the best effect argument, or supported without one at moderate`);
    // Removing the no-control objection cannot change the design. Exercise the moderate-rate
    // challenge separately below with a randomized result reclassified as a rate.
    const mh = decisionModels.find(x => x.id === "metastatic-her2-decision")!;
    const live = at(g, mh, "mher2-tdxd-active");
    const noControl = "mher2-db12-no-control";
    L.check(live.openDefeaters.includes(noControl) && live.for.some(a => a.claim === "mher2-db12-brain" && a.tier === "low"),
      "DESTINY-Breast12 needs its open no-control limitation and low cohort grade");
    L.check(live.verdict !== "supported", "mher2-tdxd-active: supported on uncontrolled rates alone");
    const withoutCaveat = mutate(g, d => { d.defeaters = d.defeaters.filter(x => x.id !== noControl); });
    for (const [G, mid, oid] of [[withoutCaveat, mh.id, "mher2-tdxd-active"], [g, "rectal-neoadjuvant-decision", "rectal-dostarlimab"]] as const) {
      const m = decisionModels.find(x => x.id === mid)!;
      const c = at(G, m, oid);
      L.check(c.strongestFor === "low" && c.for.every(a => G.claims.get(a.claim)?.kind === "rate"), `fixture: ${oid} must rest on single-arm rates capped at low`);
      L.check(c.verdict !== "supported", `${oid}: supported on single-arm or rate claims alone`);
    }
    // Mutation: reclassify the comparative argument of a supported option as a rate: the verdict drops.
    const sup = decisionModels.flatMap(m => m.options.map(o => ({ m, o, c: at(g, m, o.id) }))).filter(x => x.c.verdict === "supported");
    L.check(sup.length > 0, "no supported option to reclassify");
    let drop = 0, back = 0;
    for (const x of sup) {
      const effects = x.c.for.filter(a => g.claims.get(a.claim)?.kind === "effect").map(a => a.claim);
      const G = mutate(g, d => { d.claims = d.claims.map(c => (effects.includes(c.id) ? { ...c, kind: "rate" as const } : c)); });
      if (at(G, x.m, x.o.id).verdict !== "supported") drop++;
      // And back: the same claims reclassified rate -> effect restore the verdict, so the kind alone moved it.
      const B = mutate(G, d => { d.claims = d.claims.map(c => (effects.includes(c.id) ? { ...c, kind: "effect" as const } : c)); });
      if (at(B, x.m, x.o.id).verdict === "supported") back++;
    }
    L.check(drop === sup.length, `${sup.length - drop}/${sup.length} supported options stay supported with their effect claims reclassified as rates`);
    L.check(back === sup.length, `${sup.length - back}/${sup.length} supported options not restored when the rates are reclassified back as effects`);
    // A single-arm rate relabelled as an effect is graded as a comparison with no comparator, not as comparative support.
    const before = at(withoutCaveat, mh, "mher2-tdxd-active");
    const rates = before.for.filter(a => g.claims.get(a.claim)?.kind === "rate").map(a => a.claim);
    L.check(rates.includes("mher2-db12-brain"), "fixture: mher2-tdxd-active has lost its single-arm rate");
    const Gr = mutate(withoutCaveat, d => { d.claims = d.claims.map(c => (rates.includes(c.id) ? { ...c, kind: "effect" as const } : c)); });
    const relabelled = at(Gr, mh, "mher2-tdxd-active");
    L.check(relabelled.verdict !== "supported" && tierIdx(relabelled.strongestComparative ?? "untested") > 1, `DESTINY-Breast12's single-arm rate relabelled as an effect passes as comparative support (${relabelled.strongestComparative})`);
    // Comparative support restores it: DESTINY-Breast03's randomized PFS comparison of T-DXd, argued for the option.
    const db03 = g.claims.get("mher2-db03-pfs");
    L.check(db03?.kind === "effect" && tierIdx(g.gradeClaim("mher2-db03-pfs").tier) <= 1, "fixture: mher2-db03-pfs is not a moderate+ effect claim");
    const withDb03 = { ...mh, options: mh.options.map(o => (o.id === "mher2-tdxd-active" ? { ...o, argumentsFor: [...o.argumentsFor, { claim: "mher2-db03-pfs", summary: "eval" }] } : o)) };
    const asRate = mutate(withoutCaveat, d => { d.claims = d.claims.map(c => c.id === "mher2-db03-pfs" ? { ...c, kind: "rate" as const } : c); });
    const rateOnly = at(asRate, withDb03, "mher2-tdxd-active");
    L.check(tierIdx(rateOnly.strongestFor) <= 1 && rateOnly.strongestComparative === "untested" && rateOnly.verdict === "uncertain",
      "A moderate or high rate without an effect claim must leave the option uncertain");
    L.check(at(g, withDb03, "mher2-tdxd-active").verdict === "uncertain", "Adding a comparison must not erase the open no-control limitation");
    const restored = at(withoutCaveat, withDb03, "mher2-tdxd-active");
    L.check(restored.verdict === "supported", `mher2-tdxd-active with a moderate randomized comparison argued for it: ${restored.verdict} (for ${restored.strongestFor}, comparative ${restored.strongestComparative})`);
    L.note(`${n} options at their own branch; ${supported} supported; ${sup.length} reclassified`);
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// A standalone harness: the same context eval.ts builds, for running Axis A on its own (eval-v4-bias.test.ts).
// ---------------------------------------------------------------------------------------------------------------------

export type BiasCheck = { id: string; label: string; passed: boolean; detail: string; assertions: { passed: number; total: number } };

class Ledger implements ProbeLedger {
  passed = 0; total = 0; failures: string[] = []; notes: string[] = [];
  check(ok: boolean, what: string) { this.total++; if (ok) this.passed++; else this.failures.push(what); return ok; }
  note(s: string) { this.notes.push(s); }
}

export function runV4BiasEval(): { checks: BiasCheck[]; passed: number; total: number } {
  const startedAt = performance.now();
  const corpus = corpusGraph();
  const g = argumentGraph();
  if (!g.cancerParents.size) g.setCancerParents(A.cancerParentsFrom(corpus.kind("cancer") as { id: string; parent?: string }[]));
  const claims = [...g.claims.values()];
  const decisionModels = [...realDecisionModels];
  const checks: BiasCheck[] = [];
  const dataOf = (G: ArgumentGraph): ArgumentData => ({ claims: [...G.claims.values()], defeaters: [...G.defeaters], bindings: [...G.bindings.values()], cohorts: [...G.cohorts.values()], consumers: [...G.consumers], inputs: [...G.inputs] });
  const mutate: ProbeContext["mutate"] = (G, edit) => { const d = dataOf(G); const results = new Map(G.results); edit(d, results); return new A.ArgumentGraph(d, results, { cancerParents: G.cancerParents }); };
  const cloneResult: ProbeContext["cloneResult"] = (G, d, results, rid, newId, edits = {}) => {
    const src = G.results.get(rid)!;
    results.set(newId, { pmid: (edits.pmid as string | undefined) ?? src.pmid, result: { ...(src.result as object), id: newId, ...edits } as unknown as PaperResult });
    const b = G.bindings.get(rid);
    if (b) d.bindings = [...d.bindings, { ...b, result: newId }];
  };
  const rng: ProbeContext["rng"] = seed => {
    let a = seed >>> 0;
    const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { next, int: n => Math.floor(next() * n), pick: xs => xs[Math.floor(next() * xs.length)], subset: xs => { const out = xs.filter(() => next() < 0.5); return out.length ? out : [xs[Math.floor(next() * xs.length)]]; } };
  };
  runV4BiasProbes({
    g, corpus, claims, decisionModels, startedAt, cloneResult, mutate, rng,
    replaceClaim: (d, c) => { d.claims = d.claims.map(x => (x.id === c.id ? c : x)); },
    tierIdx: t => (t === "untested" ? 4 : (Rz.GRADE_TIERS as readonly string[]).indexOf(t)),
    model: id => { const m = decisionModels.find(x => x.id === id); if (!m) throw new Error(`no decision model ${id}`); return m; },
    claim: id => { const c = g.claims.get(id); if (!c) throw new Error(`no claim ${id}`); return c; },
    probe: (_axis, id, label, run) => {
      const L = new Ledger();
      try {
        run(L);
        checks.push({ id, label, passed: L.failures.length === 0, detail: [...L.failures.map(f => `FAIL: ${f}`), ...L.notes].join("; "), assertions: { passed: L.passed, total: L.total } });
      } catch (e) {
        const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
        checks.push({ id, label, passed: false, detail: `threw: ${msg} (after ${L.passed}/${L.total} assertions)${L.failures.length ? `; FAIL: ${L.failures.join("; ")}` : ""}`, assertions: { passed: L.passed, total: Math.max(L.total, L.passed + 1) } });
      }
    },
  });
  return { checks, passed: checks.filter(c => c.passed).length, total: checks.length };
}
