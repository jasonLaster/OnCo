import type { PaperResult } from "@/lib/paper-result";
// Namespace imports on purpose, as in eval.ts: a probe that calls an API the engine does not have yet fails as that
// probe, with the name of what is missing, instead of failing the whole run at load time. That is how the v3 baseline
// was measured on the unchanged engine.
import { AUDITED_DECISION_TOOLS, DECISION_TOOLS } from "@/lib/decision-tools";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import * as Data from "@/data/reasoning";
import * as St from "./statements";
import * as Td from "./tool-differential";
import { COHORT_ONLY_SLICES, cohortOnlyProblems, priorHistoryProblems } from "./eval-assertions";
import * as A from "./argument";
import * as D from "./decision";
import * as I from "./intervention";
import * as P from "./patterns";
import * as Rz from "./reasoner";
import * as S from "./situation";
import type { ArgumentData, ArgumentGraph, CitedResult, Claim, ResultBinding } from "./argument";
import type { DecisionModel, DecisionOption } from "./decision";
import type { Dimension, Situation, SituationOrUnion } from "./situation";

/**
 * EVAL v3 PROBES: the engine held to what Strategist #2's audit of the 13-slice, 477-claim graph found it could not yet
 * say. Each probe checks behaviour on the real graph and on in-memory mutations of it, as v2's probes do, and names
 * every corpus id it relies on before testing anything with it.
 *
 *   dim-scope-closed               every dimension declares the cancers it may be used for; a situation outside that
 *                                  scope is rejected; one corpus trial holding two root cohorts is two provenances.
 *   dim-liveness-and-implication   dead dimensions are reported; a full-domain restriction of an exhaustive dimension
 *                                  is the open dimension; declared implications make equivalent situations equal.
 *   threshold-boundary-sweep       thresholded dimensions partition their quantity, and eligibility flips on the
 *                                  documented side of every cut.
 *   cut-alignment                  a source cut that is not the band's cut, or an assay that is not the claim's, is a
 *                                  gap that needs a note.
 *   composite-decomposition        a composite group (CPG) is not a stand-in for the atomic criterion an option needs.
 *   line-state-machine             prior lines by drug class and outcome decide eligibility, monotonically.
 *   cross-resistance-class         two options sharing a payload class in one plan carry a cross-resistance warning.
 *   crossover-closure              an OS claim on a trial with a subsequent-therapy imbalance carries that doubt.
 *   grade-no-subgroup-high         randomized evidence made only of subgroup lines is never graded high.
 *   calibration-and-scale          slices enumerate themselves; landmarks are part of an estimand; an input carried
 *                                  only by a superseded cut says so; BCC creams owe no OS trial.
 *   eval-runtime-budget            the run reaches this point within EVAL_BUDGET_MS. Timing only, never correctness.
 *
 * HOOK FOR PARALLEL PROBES. A probe file of its own (statement store, decide()-differential) exports a function of
 * the same shape as `runV3Probes` and is called beside it in `runReasoningEval`; it receives the same `ProbeContext`.
 * Probe ids are unique across files; the axes are eval.ts's six.
 */

export type ProbeAxis = "adversarial" | "decisions" | "patterns" | "inputs" | "reasoning" | "freshness" | "surfaces" | "stress";

/** What a probe records: sub-assertions and notes. The same shape as eval.ts's ledger. */
export type ProbeLedger = { check(ok: boolean, what: string): boolean; note(s: string): void };

/** Everything a probe file needs from the harness, passed in so that no probe file imports eval.ts. */
export type ProbeContext = {
  g: ArgumentGraph;
  corpus: { get(id: string): unknown; kind(kind: string): readonly unknown[] };
  claims: Claim[];
  decisionModels: DecisionModel[];
  probe: (axis: ProbeAxis, id: string, label: string, run: (L: ProbeLedger) => void) => void;
  model: (id: string) => DecisionModel;
  claim: (id: string) => Claim;
  mutate: (g: ArgumentGraph, edit: (d: ArgumentData, results: Map<string, CitedResult>) => void) => ArgumentGraph;
  cloneResult: (g: ArgumentGraph, d: ArgumentData, results: Map<string, CitedResult>, rid: string, newId: string, edits?: Record<string, unknown>) => void;
  replaceClaim: (d: ArgumentData, c: Claim) => void;
  rng: (seed: number) => { next(): number; int(n: number): number; pick<T>(xs: readonly T[]): T; subset<T>(xs: readonly T[]): T[] };
  tierIdx: (t: string) => number;
  /** performance.now() when runReasoningEval started, for the scale probe. */
  startedAt: number;
};

/**
 * The eval's time budget, read after `calibration-and-scale`. It was set on the 13-slice graph, at about ten times what
 * the run took on a quiet machine. The graph now has 74 slices, and CI reads 46 to 153 s at this point depending partly
 * on the runner (130 reports, 22 to 24 December 2026). Do not raise it: the miss is real, and stays reported as a
 * failure until the eval is faster. Owner: the Continual improvement manager.
 */
export const EVAL_BUDGET_MS = 60_000;

/**
 * The only check whose result depends on the clock. It is separate so that a slow runner can neither cause nor hide a
 * correctness failure; eval-v4-surfaces-stress.test.ts requires every other check to pass. Keep it to one assertion.
 */
export const EVAL_RUNTIME_CHECK = "eval-runtime-budget";

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function runV3Probes(ctx: ProbeContext): void {
  const { g, corpus, claims, decisionModels, probe, model, claim, mutate, cloneResult, replaceClaim, rng, tierIdx } = ctx;
  const parents = g.cancerParents;

  /** Every situation the graph states: claim situations, binding populations, decision situations and option branches. */
  const realSituations = (): { where: string; s: SituationOrUnion }[] => [
    ...claims.map(c => ({ where: `claim ${c.id}`, s: c.situation as SituationOrUnion })),
    ...[...g.bindings.values()].map(b => ({ where: `binding ${b.result}`, s: b.population })),
    ...decisionModels.flatMap(m => [
      { where: `model ${m.id}`, s: m.situation as SituationOrUnion },
      ...m.options.map(o => ({ where: `option ${m.id}/${o.id}`, s: o.appliesTo })),
    ]),
  ];
  const evalShape = (m: DecisionModel, p: Situation) =>
    D.evaluateDecision(g, m, p).map(o => ({ id: o.id, eligibility: o.eligibility, missing: o.missingDimensions }));

  // ===================================================================================================================
  // 1. dim-scope-closed
  // ===================================================================================================================
  probe("adversarial", "dim-scope-closed", "Every dimension declares its cancers; out-of-scope situations are rejected, every real one accepted; one corpus trial with two root cohorts is two provenances", L => {
    const meta = S.DIMENSION_META as Record<string, { cancers: readonly string[] | "all" }>;
    let undeclared = 0, unresolved = 0;
    for (const d of S.DIMENSION_NAMES) {
      const m = meta[d];
      if (!m || !(m.cancers === "all" || (Array.isArray(m.cancers) && m.cancers.length))) { undeclared++; continue; }
      if (m.cancers !== "all") for (const c of m.cancers) if ((corpus.get(c) as { kind?: string } | undefined)?.kind !== "cancer") unresolved++;
    }
    L.check(undeclared === 0, `${undeclared}/${S.DIMENSION_NAMES.length} dimensions declare no cancer scope`);
    L.check(unresolved === 0, `${unresolved} declared scope cancers are not corpus cancers`);
    const real = realSituations();
    const bad = real.flatMap(x => S.validateSituationScope(x.s, parents).map(v => `${x.where}: ${v.dimension} in ${v.cancer}`));
    L.check(bad.length === 0, `${bad.length} real situations rejected: ${bad.slice(0, 3).join("; ")}`);
    L.note(`${real.length} real situations accepted`);
    for (const id of ["prostate", "colon-cancer", "rectal-cancer", "incidental-gallbladder-cancer", "nsclc"]) {
      L.check((corpus.get(id) as { kind?: string } | undefined)?.kind === "cancer", `fixture cancer ${id} is not a corpus cancer`);
    }
    const reject: [string, SituationOrUnion][] = [
      ["polyp size in prostate cancer", { cancer: "prostate", polypSizeBand: ["le5"] }],
      ["receptor status in colon cancer", { cancer: "colon-cancer", receptorStatus: ["triple-negative"] }],
      ["HRD in lung cancer", { cancer: "nsclc", hrdStatus: ["hrd-positive"] }],
      ["one out-of-scope branch of a union", [{ cancer: "breast-cancer", receptorStatus: ["her2-positive"] }, { cancer: "prostate", bccRisk: ["high"] }]],
    ];
    for (const [name, s] of reject) L.check(S.validateSituationScope(s, parents).length > 0, `not rejected: ${name}`);
    const accept: [string, Situation][] = [
      ["polyp size under incidental gallbladder cancer (ancestor gallbladder)", { cancer: "incidental-gallbladder-cancer", polypSizeBand: ["ge10"] }],
      ["primary site under rectal cancer (ancestor colorectal)", { cancer: "rectal-cancer", primarySite: ["rectum"] }],
      ["stage, an all-cancer dimension, in prostate cancer", { cancer: "prostate", clinicalStage: ["II"] }],
    ];
    for (const [name, s] of accept) L.check(S.validateSituationScope(s, parents).length === 0, `rejected: ${name}`);
    // A cancer is in scope through its ancestors, never through its descendants.
    L.check(S.validateSituationScope({ cancer: "biliary-tract-cancer", polypSizeBand: ["le5"] }, parents).length > 0, "a dimension scoped to gallbladder accepted for its parent, biliary tract cancer");

    // The merged-trial provenance trap: gog-0218-icon7 is one corpus trial page holding two root cohorts.
    for (const [cid, trial] of [["icon7-itt", "gog-0218-icon7"], ["gog218-itt", "gog-0218-icon7"]] as const) {
      const c = g.cohorts.get(cid);
      L.check(c?.trial === trial && !c.containedIn, `fixture: ${cid} is not a root cohort of ${trial}`);
    }
    const inp = g.inputs.find(i => i.id === "ovarian-input-bev-pfs");
    const ic = inp?.claim ? g.claims.get(inp.claim) : undefined;
    L.check(Boolean(inp && ic && ic.evidence.every(l => !l.result || l.result.startsWith("gog218"))), "fixture: ovarian-input-bev-pfs no longer rests on GOG-0218 alone");
    if (!inp || !ic) return;
    const value = inp.values[0];
    const icon7Src = "icon7-rmst-itt", gogSrc = ic.evidence.find(l => l.result)!.result!;
    L.check(g.results.has(icon7Src) && (g.results.get(icon7Src)!.result as { cohort?: string }).cohort === "icon7-itt", `fixture: ${icon7Src} is not an ICON7 result`);
    L.check(!g.sameProvenance(icon7Src, gogSrc), `${icon7Src} (ICON7) and ${gogSrc} (GOG-0218) treated as one provenance`);
    const withDefeater = (src: string, cohort: string) => mutate(g, (d, results) => {
      cloneResult(g, d, results, src, "eval-trap-result", { cohort, estimate: value, pmid: "eval-trap-pmid", supersedes: undefined });
      d.defeaters = [...d.defeaters, { id: "eval-trap-defeater", target: { result: "eval-trap-result" }, kind: "undermining", statement: "eval", basis: { result: "eval-trap-result" }, status: "open" }];
    });
    const fromIcon7 = withDefeater(icon7Src, "icon7-itt").inputStanding(inp);
    L.check(!fromIcon7.open.some(o => o.includes("eval-trap-defeater")), `a defeater on an ICON7 result contests GOG-0218's input: ${fromIcon7.open.join("; ")}`);
    const fromGog = withDefeater(gogSrc, "gog218-itt").inputStanding(inp);
    L.check(fromGog.open.some(o => o.includes("eval-trap-defeater")), "control: a defeater on another GOG-0218 result no longer reaches GOG-0218's input");
  });

  // ===================================================================================================================
  // 2. dim-liveness-and-implication
  // ===================================================================================================================
  probe("adversarial", "dim-liveness-and-implication", "Dead dimensions are reported or removed; a full-domain restriction of an exhaustive dimension is open; declared implications make equivalent situations equal", L => {
    const meta = S.DIMENSION_META as Record<string, { exhaustive?: true; reservedReason?: string }>;
    const live = S.dimensionLiveness(realSituations().map(x => x.s));
    L.check(Array.isArray(live.dead), "dimensionLiveness reports no dead list");
    const unexplained = live.dead.filter(d => !meta[d]?.reservedReason);
    L.check(unexplained.length === 0, `dead dimensions with no reservedReason: ${unexplained.join(", ")}`);
    for (const d of ["residualLvi", "adjuvantCapecitabine"]) {
      const kept = (S.DIMENSION_NAMES as readonly string[]).includes(d);
      L.check(!kept || Boolean(meta[d]?.reservedReason), `${d} has no use in the graph and is neither removed nor reserved`);
    }
    L.check(live.live.includes("disease" as Dimension) || !(S.DIMENSION_NAMES as readonly string[]).includes("disease"), "`disease` is used by the melanoma binding but reported dead");
    L.note(`dead: ${live.dead.join(", ") || "none"}; live ${live.live.length}/${S.DIMENSION_NAMES.length}`);

    // Full-domain normalization on every exhaustive dimension; a non-exhaustive one keeps the unclassified people.
    const exhaustive = S.DIMENSION_NAMES.filter(d => meta[d]?.exhaustive);
    L.check(exhaustive.includes("polypSizeBand") && exhaustive.includes("ageBand"), `polypSizeBand and ageBand not exhaustive (${exhaustive.join(", ")})`);
    let relBad = 0;
    for (const d of exhaustive) {
      const open: Situation = { cancer: "breast-cancer" };
      const full = { cancer: "breast-cancer", [d]: [...S.DIMENSIONS[d]] } as Situation;
      if (S.dimensionRelation(open, full, d) !== "match" || S.dimensionRelation(full, open, d) !== "match" || !S.within(open, full) || !S.within(full, open)) relBad++;
    }
    L.check(relBad === 0, `${relBad}/${exhaustive.length} exhaustive dimensions where every value is not the open dimension`);
    const cpgFull: Situation = { cancer: "prostate", prostateCpg: ["1", "2", "3", "4", "5"] };
    L.check(S.dimensionRelation(cpgFull, { cancer: "prostate" }, "prostateCpg") === "broader", "a non-exhaustive dimension (CPG, assigned by a team) lost its unclassified people");
    // On the real decision models: a patient restricting an exhaustive dimension to every value is evaluated as one who
    // leaves it open, for every option of every model whose branches restrict it.
    let pairs = 0, diff = 0;
    for (const m of decisionModels) for (const o of m.options) for (const b of D.optionSituations(o)) for (const d of exhaustive) {
      if (!b[d]) continue;
      const p = { ...b } as Record<string, unknown>;
      delete p[d];
      const full = { ...p, [d]: [...S.DIMENSIONS[d]] };
      pairs++;
      if (!sameJson(evalShape(m, p as Situation), evalShape(m, full as Situation))) diff++;
    }
    L.check(pairs > 0 && diff === 0, `${diff}/${pairs} real branches evaluate differently for an open and a full-domain exhaustive dimension`);
    // The gallbladder branch listing every size band applies to a patient whose size is not recorded, rather than
    // asking for it.
    const gb = model("gallbladder-polyp-decision");
    const fullBranch = gb.options.flatMap(o => D.optionSituations(o).map(b => ({ o, b }))).find(x => x.b.polypSizeBand?.length === 3);
    L.check(Boolean(fullBranch), "fixture: no gallbladder branch lists every size band");
    if (fullBranch) {
      const p = { ...fullBranch.b } as Record<string, unknown>;
      delete p.polypSizeBand;
      const ev = D.evaluateDecision(g, { ...gb, options: [fullBranch.o] }, p as Situation)[0];
      L.check(ev.eligibility === "applies", `full-domain size branch: ${ev.eligibility} (${ev.missingDimensions.join(", ")}) for a patient whose size is open`);
    }

    // Declared implications.
    const rules = S.DIMENSION_IMPLICATIONS as readonly { id: string; cancers: readonly string[]; if: { dimension: Dimension; values: readonly string[] }; then: { dimension: Dimension; values: readonly string[] }; basis: string }[];
    L.check(rules.length > 0, "no declared implications");
    let ruleBad = 0;
    for (const r of rules) {
      const ok = [r.if, r.then].every(x => (S.DIMENSION_NAMES as readonly string[]).includes(x.dimension) && x.values.length > 0 && x.values.every(v => (S.DIMENSIONS[x.dimension] as readonly string[]).includes(v)))
        && r.cancers.length > 0 && r.cancers.every(c => S.validateSituationScope({ cancer: c, [r.if.dimension]: r.if.values, [r.then.dimension]: r.then.values } as Situation, parents).length === 0)
        && r.basis.length > 0;
      if (!ok) ruleBad++;
    }
    L.check(ruleBad === 0, `${ruleBad}/${rules.length} implications name an unknown value, an out-of-scope cancer, or no basis`);
    // Pancreatic: metastatic on the scan and AJCC stage IV are the same people (stage IV is M1).
    const panc = model("pancreatic-first-decision");
    const met = panc.options.flatMap(o => D.optionSituations(o)).find(b => b.resectability?.length === 1 && b.resectability[0] === "metastatic");
    L.check(Boolean(met), "fixture: no pancreatic branch for metastatic disease");
    if (met) {
      const rest: Situation = { ...met };
      delete rest.resectability;
      const byStage: Situation = { ...rest, clinicalStage: ["IV"] };
      const both: Situation = { ...byStage, resectability: ["metastatic"] };
      L.check(sameJson(evalShape(panc, byStage), evalShape(panc, both)), "pancreatic: stage IV and stage IV with metastatic scan evaluate differently");
      L.check(sameJson(evalShape(panc, both), evalShape(panc, { ...rest, resectability: ["metastatic"] })), "pancreatic: metastatic scan with and without stage IV evaluate differently");
      const local: Situation = { ...rest, clinicalStage: ["I", "II", "III"] };
      const metOpt = panc.options.find(o => D.optionSituations(o).every(b => b.resectability?.every(v => v === "metastatic")));
      if (metOpt) L.check(D.evaluateDecision(g, { ...panc, options: [metOpt] }, local)[0].eligibility === "ineligible", "pancreatic stage I-III still undetermined for a metastatic-only option");
      // No false gap: a claim about stage IV disease citing a result in metastatic-on-scan people.
      const gaps = S.situationGaps({ cancer: "pancreatic", clinicalStage: ["IV"] }, { cancer: "pancreatic", resectability: ["metastatic"] }, parents);
      L.check(!gaps.some(x => x.dimension === "clinicalStage"), `false clinicalStage gap between stage IV and metastatic-on-scan: ${JSON.stringify(gaps)}`);
    }
    // Guard: the corpus says tumour BRCA testing does not nest exactly inside MyChoice HRD (PAOLA-1 cohort note), so a
    // BRCA-mutated population is not read as HRD-positive.
    const paolaBrca = g.cohorts.get("paola-brca");
    L.check(Boolean(paolaBrca?.description.includes("preclude exact nesting")), "fixture: the PAOLA-1 BRCA cohort no longer records inexact nesting");
    L.check(S.situationGaps({ cancer: "ovarian", hrdStatus: ["hrd-positive"] }, { cancer: "ovarian", tumourBrca: ["mutated"] }, parents).some(x => x.dimension === "hrdStatus"), "tumour BRCA mutation read as HRD-positive against the corpus's PAOLA-1 note");
    // Normalization is idempotent and never widens.
    const r = rng(311);
    let idemBad = 0;
    for (let i = 0; i < 200; i++) {
      const base = r.pick(realSituations().map(x => x.s).flatMap(S.situationBranches));
      const n1 = S.normalizeSituation(base, parents), n2 = S.normalizeSituation(n1, parents);
      if (!sameJson(n1, n2) || !S.within(n1, base, parents) || !S.within(base, n1, parents)) idemBad++;
    }
    L.check(idemBad === 0, `${idemBad}/200 real branches where normalization is not idempotent or changes the people`);
  });

  // ===================================================================================================================
  // 3. threshold-boundary-sweep
  // ===================================================================================================================
  probe("adversarial", "threshold-boundary-sweep", "Thresholded dimensions partition their quantity with no hole or overlap, and eligibility flips on the documented side of every cut", L => {
    const N = S.NUMERIC_DIMENSIONS as Record<string, { unit: string; cuts: readonly number[]; bands: readonly string[]; dimension?: Dimension }>;
    for (const name of ["polypSizeBand", "pdl1TumourCells", "ageBand", "ki67", "psa"]) L.check(Boolean(N[name]), `no numeric definition for ${name}`);
    let sweeps = 0, partitionBad = 0, overlapBad = 0;
    for (const [name, def] of Object.entries(N)) {
      L.check(def.bands.length === def.cuts.length + 1, `${name}: ${def.bands.length} bands for ${def.cuts.length} cuts`);
      if (def.dimension) L.check(sameJson([...def.bands], [...S.DIMENSIONS[def.dimension]]), `${name}: bands ${def.bands.join(",")} are not the dimension's values`);
      const bands = S.numericBands(name);
      const max = Math.max(...def.cuts) * 2 + 1;
      for (let v = 0; v <= max; v += 0.25) {
        const hits = bands.filter(b => (b.minInclusive ? v >= b.min : v > b.min) && (b.max === undefined || (b.maxInclusive ? v <= b.max : v < b.max)));
        if (hits.length !== 1) overlapBad++;
        if (hits.length === 1 && S.classifyNumeric(name, v) !== hits[0].value) partitionBad++;
      }
      def.cuts.forEach((c, i) => {
        for (const v of [c - 0.01, c, c + 0.01]) {
          sweeps++;
          const band = S.classifyNumeric(name, v);
          if (!band || !def.bands.includes(band)) partitionBad++;
        }
        L.check(S.classifyNumeric(name, c - 0.01) === def.bands[i] && S.classifyNumeric(name, c + 0.01) === def.bands[i + 1], `${name}: ${c} +/- 0.01 is not ${def.bands[i]} / ${def.bands[i + 1]}`);
        const side = S.classifyNumeric(name, c);
        const want = S.numericBands(name)[i].maxInclusive ? def.bands[i] : def.bands[i + 1];
        L.check(side === want, `${name}: the cut ${c} itself falls in ${side}, documented ${want}`);
      });
    }
    L.check(partitionBad === 0, `${partitionBad} values with no band or the wrong band`);
    L.check(overlapBad === 0, `${overlapBad} values in no band or in two`);
    // Documented sides.
    const spots: [string, number, string][] = [
      ["polypSizeBand", 5.99, "le5"], ["polypSizeBand", 6, "6to9"], ["polypSizeBand", 9.99, "6to9"], ["polypSizeBand", 10, "ge10"],
      ["pdl1TumourCells", 0.99, "below-1"], ["pdl1TumourCells", 1, "1-to-49"], ["pdl1TumourCells", 49.99, "1-to-49"], ["pdl1TumourCells", 50, "50-or-more"],
      ["ageBand", 69.99, "under-70"], ["ageBand", 70, "70-or-older"], ["ki67", 19.99, "below-20-percent"], ["ki67", 20, "20-percent-or-more"],
      ["psa", 9.99, "below-10"], ["psa", 10, "10-to-20"], ["psa", 20, "10-to-20"], ["psa", 20.01, "above-20-to-40"], ["psa", 40, "above-20-to-40"], ["psa", 40.01, "above-40"],
    ];
    for (const [name, v, want] of spots) L.check(S.classifyNumeric(name, v) === want, `${name} ${v}: ${S.classifyNumeric(name, v)}, want ${want}`);
    L.check(S.classifyNumeric("polypSizeBand", -1) === undefined && S.classifyNumeric("polypSizeBand", Number.NaN) === undefined, "a negative or missing size is classified");
    // Eligibility flips on every real option branch that restricts a thresholded dimension, at every cut.
    let flips = 0, flipBad = 0;
    for (const m of decisionModels) for (const o of m.options) for (const b of D.optionSituations(o)) {
      for (const [name, def] of Object.entries(N)) {
        const d = def.dimension;
        if (!d || !b[d]) continue;
        for (const c of def.cuts) for (const v of [c - 0.01, c, c + 0.01]) {
          const band = S.classifyNumeric(name, v)!;
          const p = { ...b, [d]: [band] } as Situation;
          // The branch alone: another branch of the same option may admit the band.
          const ev = D.evaluateDecision(g, { ...m, options: [{ ...o, appliesTo: b }] }, p)[0];
          const inside = (b[d] as readonly string[]).includes(band);
          flips++;
          if ((ev.eligibility === "applies") !== inside || (!inside && ev.eligibility !== "ineligible")) flipBad++;
        }
      }
    }
    L.check(flips > 0 && flipBad === 0, `${flipBad}/${flips} boundary evaluations on real branches went the wrong way`);
    L.note(`${sweeps} cut sweeps; ${flips} boundary evaluations on real branches`);
  });

  // ===================================================================================================================
  // 4. cut-alignment
  // ===================================================================================================================
  probe("adversarial", "cut-alignment", "A source cut that is not the band's cut, or an assay that is not the claim's, is a gap owed a note", L => {
    const base = claim("gbpolyp-after-growth");
    const line = base.evidence.find(l => l.result === "gbpolyp-reached");
    L.check(Boolean(line) && Boolean(g.bindings.get("gbpolyp-reached")), "fixture: gbpolyp-after-growth no longer cites gbpolyp-reached");
    if (!line) return;
    const binding = g.bindings.get("gbpolyp-reached")!;
    type Interval = { dimension: Dimension; min?: number; max?: number; minInclusive?: boolean; maxInclusive?: boolean; unit?: string };
    const parsed = A.ResultBindingSchema.safeParse({ ...binding, sourceInterval: { dimension: "polypSizeBand", max: 6, maxInclusive: false, unit: "mm" }, assay: "ultrasound" });
    L.check(parsed.success, "ResultBindingSchema rejects sourceInterval and assay");
    L.check(!A.ResultBindingSchema.safeParse({ ...binding, sourceInterval: { dimension: "polypDiameter", max: 6 } }).success, "ResultBindingSchema accepts a sourceInterval on an unknown dimension");
    L.check(A.ClaimSchema.safeParse({ ...base, assay: "tps-22c3" }).success, "ClaimSchema rejects an assay");
    const gapsWith = (band: string, interval: Interval | undefined, claimAssay?: string, bindingAssay?: string) => {
      const G = mutate(g, d => {
        d.bindings = d.bindings.map(b => (b.result === binding.result ? { ...b, population: { ...(b.population as Situation), polypSizeBand: [band] }, ...(interval ? { sourceInterval: interval } : {}), ...(bindingAssay ? { assay: bindingAssay } : {}) } as ResultBinding : b));
        replaceClaim(d, { ...base, situation: { ...base.situation, polypSizeBand: [band] }, ...(claimAssay ? { assay: claimAssay } : {}) } as Claim);
      });
      const c = G.claims.get(base.id)!;
      return G.lineGaps(c, c.evidence.find(l => l.result === binding.result)!);
    };
    const cutGap = (gs: A.LineGap[]) => gs.some(x => x.key === "polypSizeBand" && !x.advisory);
    L.check(!cutGap(gapsWith("le5", undefined)), "a binding with no source interval has a cut gap");
    L.check(!cutGap(gapsWith("le5", { dimension: "polypSizeBand", max: 6, maxInclusive: false, unit: "mm" })), "below 6 mm reported as misaligned with le5, whose upper cut is 6 mm, open");
    L.check(cutGap(gapsWith("le5", { dimension: "polypSizeBand", max: 7, maxInclusive: false, unit: "mm" })), "below 7 mm (a Canadian-style cut) not reported against le5");
    L.check(cutGap(gapsWith("le5", { dimension: "polypSizeBand", max: 4.15, maxInclusive: true, unit: "mm" })), "4.15 mm (a Bhatt-style cut) not reported against le5");
    L.check(cutGap(gapsWith("le5", { dimension: "polypSizeBand", max: 6, maxInclusive: true, unit: "mm" })), "6 mm or below (closed) not reported against le5");
    L.check(!cutGap(gapsWith("ge10", { dimension: "polypSizeBand", min: 10, minInclusive: true, unit: "mm" })), "10 mm or more reported against ge10");
    L.check(cutGap(gapsWith("ge10", { dimension: "polypSizeBand", min: 10, minInclusive: false, unit: "mm" })), "more than 10 mm (open) not reported against ge10");
    L.check(cutGap(gapsWith("ge10", { dimension: "polypSizeBand", min: 10, minInclusive: true, unit: "cm" })), "an interval in another unit not reported");
    const assayGap = (gs: A.LineGap[]) => gs.some(x => x.key === "assay" && !x.advisory);
    L.check(assayGap(gapsWith("ge10", undefined, "tps-22c3", "sp263-tumour-cells")), "a binding assay that differs from the claim's is not a gap");
    L.check(!assayGap(gapsWith("ge10", undefined, "tps-22c3", "tps-22c3")), "the same assay reported as a gap");
    L.check(!assayGap(gapsWith("ge10", undefined, undefined, "tps-22c3")), "an assay on a claim that names none reported as a gap");
    // A note under the gap's key answers it: the gate on unanswered gaps reads `applicability[gap.key]`.
    const G = mutate(g, d => {
      d.bindings = d.bindings.map(b => (b.result === binding.result ? { ...b, sourceInterval: { dimension: "polypSizeBand", min: 11, unit: "mm" } } as ResultBinding : b));
      replaceClaim(d, { ...base, evidence: base.evidence.map(l => (l.result === binding.result ? { ...l, applicability: { ...l.applicability, polypSizeBand: "eval: the source cut is 11 mm" } } : l)) });
    });
    const c = G.claims.get(base.id)!;
    const l2 = c.evidence.find(l => l.result === binding.result)!;
    L.check(G.lineGaps(c, l2).filter(x => !x.advisory && l2.applicability[x.key] === undefined).length === 0, "a note keyed by the dimension does not answer the cut gap");
    // The real graph declares no source interval or assay yet: no new owed note anywhere.
    const owed = claims.flatMap(cl => cl.evidence.flatMap(l => g.lineGaps(cl, l).filter(x => (x.key === "assay" || x.detail.startsWith("cut")) && !x.advisory && l.applicability[x.key] === undefined)));
    L.check(owed.length === 0, `${owed.length} cut or assay gaps owed on the real graph`);
  });

  // ===================================================================================================================
  // 5. composite-decomposition
  // ===================================================================================================================
  probe("adversarial", "composite-decomposition", "A composite group is decomposed into its atomic criteria: CPG 4 by PSA 25 alone is not the docetaxel criterion; PSA 45 is", L => {
    const rule = (S.COMPOSITE_RULES as Record<string, { dimension: Dimension; atoms: readonly string[]; basis: { claim: string } }>).prostateCpg;
    L.check(Boolean(rule) && rule.dimension === "prostateCpg" && sameJson([...rule.atoms].sort(), ["gleasonGradeGroup", "psa", "tStage"]), "no prostateCpg rule over psa, gleasonGradeGroup and tStage");
    if (!rule) return;
    L.check(g.claims.has(rule.basis.claim) && claim(rule.basis.claim).evidence.some(l => l.quote?.text.includes("Cambridge Prognostic Group")), `the CPG rule's basis ${rule.basis.claim} does not quote NICE table 1`);
    const psas = [5, 9.99, 10, 15, 20, 20.01, 30, 40, 40.01, 50], ggs = [1, 2, 3, 4, 5], ts = ["T1", "T2", "T3", "T4"];
    let cells = 0, unclassified = 0, monotoneBad = 0;
    const cpg = (psa: number, gg: number, t: string) => S.classifyComposite("prostateCpg", { psa, gleasonGradeGroup: gg, tStage: t });
    for (const psa of psas) for (const gg of ggs) for (const t of ts) {
      cells++;
      const v = cpg(psa, gg, t);
      if (!v || !(S.DIMENSIONS.prostateCpg as readonly string[]).includes(v)) { unclassified++; continue; }
      const up = [cpg(psas[Math.min(psas.indexOf(psa) + 1, psas.length - 1)], gg, t), cpg(psa, Math.min(gg + 1, 5), t), cpg(psa, gg, ts[Math.min(ts.indexOf(t) + 1, 3)])];
      if (up.some(u => !u || Number(u) < Number(v))) monotoneBad++;
    }
    L.check(unclassified === 0, `${unclassified}/${cells} complete atom sets unclassified`);
    L.check(monotoneBad === 0, `${monotoneBad}/${cells} cells where raising PSA, grade group or T stage lowers the CPG`);
    const spots: [number, number, string, string][] = [
      [5, 1, "T1", "1"], [5, 2, "T2", "2"], [15, 1, "T2", "2"], [15, 2, "T2", "3"], [5, 3, "T2", "3"], [20, 3, "T2", "3"],
      [25, 2, "T2", "4"], [5, 4, "T2", "4"], [5, 1, "T3", "4"], [25, 4, "T2", "5"], [25, 2, "T3", "5"], [5, 5, "T1", "5"], [5, 1, "T4", "5"],
    ];
    for (const [psa, gg, t, want] of spots) L.check(cpg(psa, gg, t) === want, `PSA ${psa}, GG${gg}, ${t}: CPG ${cpg(psa, gg, t)}, NICE table 1 gives ${want}`);
    L.check(S.classifyComposite("prostateCpg", { psa: 25, tStage: "T2" }) === "4" || S.classifyComposite("prostateCpg", { psa: 25, tStage: "T2" }) === undefined, "an incomplete atom set classified below what PSA alone already decides");
    L.check(S.classifyComposite("prostateCpg", { psa: 5, tStage: "T2" }) === undefined, "CPG assigned without the grade group that decides it");

    // The docetaxel criterion, from the quoted NG131 recommendation the graph holds.
    const doc = claim("prostate-docetaxel");
    L.check(doc.evidence.some(l => /PSA greater than 40/.test(l.quote?.text ?? "") && /Gleason score 8 to 10/.test(l.quote?.text ?? "")), "fixture: prostate-docetaxel no longer quotes the T3/T4, Gleason 8-10 or PSA above 40 criterion");
    const requirement = { anyOf: [
      { criterion: { quantity: "tStage", values: ["T3", "T4"] } },
      { criterion: { quantity: "gleasonGradeGroup", values: [4, 5] } },
      { criterion: { quantity: "psa", min: 40, minInclusive: false } },
    ] };
    const req = (atoms: Record<string, unknown>) => S.evaluateCompositeRequirement(requirement as never, atoms as never).eligibility;
    L.check(req({ psa: 25, gleasonGradeGroup: 2, tStage: "T2" }) === "ineligible", "CPG 4 by PSA 25 alone meets the docetaxel criterion");
    L.check(req({ psa: 25, gleasonGradeGroup: 3, tStage: "T2" }) === "ineligible", "Gleason 4+3 with PSA 25 meets the docetaxel criterion");
    L.check(req({ psa: 45, gleasonGradeGroup: 2, tStage: "T2" }) === "applies", "PSA 45 does not meet the docetaxel criterion");
    L.check(req({ psa: 40, gleasonGradeGroup: 2, tStage: "T2" }) === "ineligible", "PSA exactly 40 meets 'greater than 40'");
    L.check(req({ psa: 45 }) === "applies", "PSA 45 alone, other atoms unknown, does not already meet an any-of criterion");
    L.check(req({ psa: 25, tStage: "T2" }) === "undetermined", "PSA 25 and T2 with grade group unknown is not undetermined");
    // Through a decision option: the same patient group (CPG 4), different atoms, different eligibility.
    const prost = model("prostate-localised-decision");
    const option = { id: "eval-docetaxel", label: "eval docetaxel", appliesTo: { cancer: "prostate", prostateCpg: ["4", "5"], radicalTreatment: ["considering"] }, intervention: ["docetaxel"], argumentsFor: [{ claim: "prostate-docetaxel", summary: "eval" }], argumentsAgainst: [], uncertainties: [], requiresPrior: [], conflictsWith: [], atomicCriteria: requirement };
    const parsed = D.DecisionOptionSchema.safeParse(option);
    L.check(parsed.success, `DecisionOptionSchema rejects atomicCriteria${parsed.success ? "" : `: ${parsed.error.issues[0]?.message}`}`);
    const m: DecisionModel = { ...prost, options: [(parsed.success ? parsed.data : option) as DecisionOption] };
    const patient: Situation = { cancer: "prostate", prostateCpg: ["4"], radicalTreatment: ["considering"] };
    const at = (atoms?: Record<string, unknown>) => D.evaluateDecision(g, m, patient, atoms ? { atoms: atoms as S.AtomicValues } : {})[0].eligibility;
    L.check(at({ psa: 25, gleasonGradeGroup: 2, tStage: "T2" }) === "ineligible", "a CPG 4 patient by PSA 25 alone is eligible for the docetaxel option");
    L.check(at({ psa: 45, gleasonGradeGroup: 2, tStage: "T2" }) === "applies", "a CPG 4 patient with PSA 45 is not eligible for the docetaxel option");
    L.check(at() === "undetermined", "with no atoms recorded the docetaxel option is not undetermined");
    L.check(D.evaluateDecision(g, prost, patient).every(o => o.id !== "eval-docetaxel"), "control");
  });

  // ===================================================================================================================
  // 6. line-state-machine
  // ===================================================================================================================
  const hrClaim = claims.find(c => c.id.startsWith("hrpos-") && c.kind === "effect")!.id;
  const metastatic: Situation = { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["metastatic-later-line", "metastatic-first-line"] };
  probe("reasoning", "line-state-machine", "Prior lines decide eligibility by drug class and outcome: progressed is not completed, and an unrelated line never unlocks an option", L => {
    const PL = D.PriorLineSchema;
    L.check(PL.safeParse({ drug: "palbociclib", outcome: "progressed", line: 1 }).success, "PriorLineSchema rejects a valid line");
    L.check(!PL.safeParse({ drug: "palbociclib", outcome: "relapsed" }).success, "PriorLineSchema accepts an unknown outcome");
    L.check(!PL.safeParse({ outcome: "progressed" }).success, "PriorLineSchema accepts a line naming neither drug nor class");
    const classes = I.DRUG_CLASSES as Record<string, readonly string[]>;
    for (const c of ["cdk46-inhibitor", "parp-inhibitor", "pd1-pdl1-inhibitor", "her2-adc", "top1i-adc", "platinum", "egfr-tki", "endocrine-therapy"]) L.check((classes[c]?.length ?? 0) > 0, `DRUG_CLASSES has no ${c}`);
    const missing = Object.values(classes).flat().filter(d => (corpus.get(d) as { kind?: string } | undefined)?.kind !== "drug");
    L.check(missing.length === 0, `DRUG_CLASSES names drugs the corpus does not have: ${[...new Set(missing)].join(", ")}`);
    L.check(I.drugClassesOf("palbociclib").includes("cdk46-inhibitor") && I.drugClassesOf("trastuzumab-deruxtecan").includes("top1i-adc"), "drugClassesOf misses a class");

    const opt = (id: string, extra: Record<string, unknown>) => D.DecisionOptionSchema.parse({ id, label: id, appliesTo: metastatic, intervention: [], argumentsFor: [{ claim: hrClaim, summary: "eval" }], ...extra });
    const afterCdk = opt("eval-after-cdk-progression", { intervention: ["fulvestrant"], requiresPriorClass: [{ drugClass: "cdk46-inhibitor", outcome: "progressed" }] });
    const afterAnyCdk = opt("eval-after-any-cdk", { intervention: ["fulvestrant"], requiresPriorClass: [{ drugClass: "cdk46-inhibitor", outcome: "any" }] });
    const firstOnly = opt("eval-first-line-only", { intervention: ["ribociclib", "letrozole"], excludesPriorOutcome: [{ outcome: "any" }] });
    const plain = opt("eval-no-history-rule", { intervention: ["capecitabine"] });
    const m: DecisionModel = { id: "eval-lines", title: "eval", situation: metastatic, options: [afterCdk, afterAnyCdk, firstOnly, plain] };
    const ev = (priorLines: D.PriorLine[]) => Object.fromEntries(D.evaluateDecision(g, m, metastatic, { priorLines }).map(o => [o.id, o.eligibility]));
    const progressedPalbo: D.PriorLine = { drug: "palbociclib", outcome: "progressed", line: 1 };
    const completedClass: D.PriorLine = { drugClass: "cdk46-inhibitor", outcome: "completed", line: 1 };
    const platinum: D.PriorLine = { drug: "carboplatin", outcome: "progressed", line: 1 };
    const none = ev([]);
    L.check(none["eval-after-cdk-progression"] === "ineligible" && none["eval-first-line-only"] === "applies", `no history: ${JSON.stringify(none)}`);
    const p = ev([progressedPalbo]);
    L.check(p["eval-after-cdk-progression"] === "applies", "palbociclib, progressed, does not satisfy a CDK4/6 class prerequisite");
    L.check(p["eval-first-line-only"] === "ineligible", "a first-line-only option still applies after a prior line");
    const c = ev([completedClass]);
    L.check(c["eval-after-cdk-progression"] === "ineligible", "a completed CDK4/6 course satisfies a progressed-on prerequisite");
    L.check(c["eval-after-any-cdk"] === "applies", "a completed CDK4/6 course does not satisfy an any-outcome prerequisite");
    L.check(ev([platinum])["eval-after-cdk-progression"] === "ineligible", "progression on platinum satisfies a CDK4/6 prerequisite");
    L.check(Object.values(ev([progressedPalbo, platinum])).every(Boolean), "control");
    // Monotone over seeded histories: adding a line of another class never turns an option from ineligible to applies,
    // unless it is the class the option requires.
    const r = rng(6);
    const pool: D.PriorLine[] = [progressedPalbo, completedClass, platinum, { drug: "olaparib", outcome: "intolerant" }, { drugClass: "pd1-pdl1-inhibitor", outcome: "ongoing" }, { drug: "letrozole", outcome: "completed" }];
    let n = 0, unlocked = 0;
    for (let i = 0; i < 80; i++) {
      const hist = pool.filter(() => r.next() < 0.4);
      const extra = r.pick(pool);
      const before = ev(hist), after = ev([...hist, extra]);
      for (const o of m.options) {
        n++;
        const requires = (o.requiresPriorClass ?? []).map(x => x.drugClass);
        const extraClasses = extra.drug ? I.drugClassesOf(extra.drug) : [extra.drugClass!];
        if (before[o.id] === "ineligible" && after[o.id] === "applies" && !requires.some(x => extraClasses.includes(x))) unlocked++;
      }
    }
    L.check(unlocked === 0, `${unlocked}/${n} options unlocked by an unrelated prior line`);
    // Through a plan: the prerequisite error names the class; a real model without history rules gains only trial caveats.
    const plan = g.validatePlan(m, metastatic, ["eval-after-cdk-progression"], [], { priorLines: [completedClass] });
    L.check(!plan.valid && plan.issues.some(x => x.kind === "requires-prior-line" && /cdk46-inhibitor/.test(x.detail)), `plan with a completed CDK4/6 course: ${JSON.stringify(plan.issues.map(x => x.kind))}`);
    const first = g.validatePlan(m, metastatic, ["eval-no-history-rule", "eval-first-line-only"], [], { priorLines: [] });
    L.check(first.issues.some(x => x.kind === "excluded-by-prior-line" && x.option === "eval-first-line-only"), "a first-line-only option placed after another plan step is not excluded");
    // This compared the whole output until prior lines began to reach the linked trials' entry rules (939b8b681f). Added
    // caveats are intended, so each part is now checked by itself; everything else must still be identical.
    const changed: string[] = [], lost: string[] = [], unexplained: string[] = [], emptyChanged: string[] = [];
    let added = 0;
    for (const rm of decisionModels) {
      const before = D.evaluateDecision(g, rm, rm.situation);
      const diff = priorHistoryProblems(before, D.evaluateDecision(g, rm, rm.situation, { priorLines: [progressedPalbo, platinum] }));
      changed.push(...diff.changedFields);
      lost.push(...diff.lostCaveats);
      unexplained.push(...diff.unexplainedCaveats);
      added += diff.addedCaveats.length;
      if (!sameJson(before, D.evaluateDecision(g, rm, rm.situation, { priorLines: [] }))) emptyChanged.push(rm.id);
    }
    L.check(changed.length === 0, `a prior history changes more than trial caveats although no option states a history rule: ${changed.slice(0, 5).join(", ")}`);
    L.check(lost.length === 0, `a prior history removes trial caveats: ${lost.slice(0, 5).join(", ")}`);
    L.check(unexplained.length === 0, `caveats added by a prior history without a prior-treatment atom: ${unexplained.slice(0, 5).join(", ")}`);
    L.check(emptyChanged.length === 0, `an empty history changes ${emptyChanged.slice(0, 5).join(", ")}`);
    // Positive control: CheckMate 227 took patients with no prior systemic anticancer therapy.
    const nsclc = model("metastatic-nsclc-1l-decision");
    const caveats227 = (priorLines: D.PriorLine[]) => D.evaluateDecision(g, nsclc, nsclc.situation, { priorLines }).find(o => o.id === "opt-mnsclc-227-positive")?.trialCaveats.map(x => x.ruleId);
    L.check(caveats227([])?.includes("checkmate-227-reg-1") === false && caveats227([platinum])?.includes("checkmate-227-reg-1") === true, "control: prior carboplatin does not add checkmate-227-reg-1 to opt-mnsclc-227-positive");
    L.note(`${added} trial caveats added across ${decisionModels.length} real models`);
  });

  // ===================================================================================================================
  // 7. cross-resistance-class
  // ===================================================================================================================
  probe("reasoning", "cross-resistance-class", "Sequencing two options that share an ADC payload class carries a cross-resistance warning; different payloads do not", L => {
    const PC = I.DRUG_PAYLOAD_CLASS as Record<string, string>;
    for (const d of ["trastuzumab-deruxtecan", "sacituzumab-govitecan", "datopotamab-deruxtecan"]) L.check(PC[d] === "top1i-adc", `${d} payload class ${PC[d]}`);
    L.check(PC["trastuzumab-emtansine"] === "microtubule-adc", `trastuzumab-emtansine payload class ${PC["trastuzumab-emtansine"]}`);
    for (const d of Object.keys(PC)) L.check((corpus.get(d) as { kind?: string } | undefined)?.kind === "drug", `DRUG_PAYLOAD_CLASS names ${d}, not a corpus drug`);
    L.check(I.InterventionItemSchema.safeParse({ kind: "drug", id: "eval-adc", payloadClass: "top1i-adc" }).success, "a typed drug with a payload class is rejected");
    L.check(I.interventionKey({ kind: "drug", id: "sacituzumab-govitecan", payloadClass: "top1i-adc" } as I.InterventionItem) === "sacituzumab-govitecan", "a payload class changed the drug's identity");
    const breast: Situation = { cancer: "breast-cancer", phase: ["metastatic-later-line", "metastatic-first-line"] };
    const opt = (id: string, intervention: unknown[]) => D.DecisionOptionSchema.parse({ id, label: id, appliesTo: breast, intervention, argumentsFor: [{ claim: "her2-tdxd-idfs-vs-tdm1", summary: "eval" }] });
    const m: DecisionModel = { id: "eval-adc", title: "eval", situation: breast, options: [
      opt("tdxd", ["trastuzumab-deruxtecan"]), opt("sg", ["sacituzumab-govitecan"]), opt("tdm1", ["trastuzumab-emtansine"]), opt("dato", ["datopotamab-deruxtecan"]),
      opt("typed", [{ kind: "drug", id: "eval-adc", payloadClass: "top1i-adc" }]), opt("cape", ["capecitabine"]),
    ] };
    const cross = (G: ArgumentGraph, seq: string[]) => G.validatePlan(m, breast, seq).issues.filter(x => (x.kind as string) === "cross-resistance");
    L.check(cross(g, ["tdxd", "sg"]).length > 0, "T-DXd then sacituzumab govitecan carries no cross-resistance warning");
    L.check(cross(g, ["sg", "tdxd"]).length > 0, "sacituzumab govitecan then T-DXd carries no cross-resistance warning");
    L.check(cross(g, ["tdxd", "dato"]).length > 0, "T-DXd then Dato-DXd carries no cross-resistance warning");
    L.check(cross(g, ["tdxd", "typed"]).length > 0, "a typed payload class is not read");
    L.check(cross(g, ["tdm1", "tdxd"]).length === 0, "T-DM1 (microtubule payload) then T-DXd (topoisomerase I payload) warned as cross-resistant");
    L.check(cross(g, ["tdxd", "cape"]).length === 0, "an ADC then capecitabine warned as cross-resistant");
    L.check(cross(g, ["tdxd"]).length === 0, "a single option warned");
    L.check(cross(g, ["tdxd", "sg"]).every(x => x.severity === "warning" && x.option === "sg"), "the warning is not a warning on the later option");
    // From history: a top1i ADC already given, then a plan of another.
    const fromHistory = g.validatePlan(m, breast, ["sg"], [], { priorLines: [{ drug: "trastuzumab-deruxtecan", outcome: "progressed" }] });
    L.check(fromHistory.issues.some(x => (x.kind as string) === "cross-resistance"), "a prior T-DXd line then sacituzumab govitecan carries no warning");
    // A claim that measured the sequence answers it.
    const measured = mutate(g, (d, results) => {
      const donor = claims.find(c => c.kind === "effect" && c.evidence.some(l => l.result && l.direction === "supports"))!;
      const line = donor.evidence.find(l => l.result && l.direction === "supports")!;
      cloneResult(g, d, results, line.result!, "eval-seq-result", { supersedes: undefined });
      d.claims = [...d.claims, { ...donor, id: "eval-seq-claim", kind: "rate", intervention: ["sacituzumab-govitecan"], comparator: [], situation: { cancer: "breast-cancer", adjuvantHer2Therapy: ["trastuzumab-deruxtecan"] }, evidence: [{ ...line, result: "eval-seq-result" }], premises: [] }];
    });
    L.check(cross(measured, ["tdxd", "sg"]).length === 0, "a claim that measured sacituzumab govitecan after T-DXd does not answer the warning");
  });

  // ===================================================================================================================
  // 8. crossover-closure
  // ===================================================================================================================
  probe("patterns", "crossover-closure", "An overall-survival claim on a trial with a subsequent-therapy imbalance of 15 points or more carries a crossover doubt, advisory, and stated when noted", L => {
    const sub = "pallas-subsequent-cdk46-after-recurrence-2026";
    const sr = g.results.get(sub)?.result as { cohort?: string; groups?: { percent?: number }[] } | undefined;
    L.check(sr?.cohort === "pallas-itt" && sameJson(sr.groups?.map(x => x.percent), [65.7, 33]), `fixture: ${sub} is not PALLAS's 65.7% against 33.0%`);
    const os = claim("hrpos-palbociclib-os-pallas");
    const osLines = os.evidence.filter(l => l.result && g.bindings.get(l.result)?.endpoint === "overall-survival");
    L.check(osLines.length >= 1, "fixture: hrpos-palbociclib-os-pallas cites no OS result");
    const rows = Rz.auditCrossover(g);
    L.check(rows.some(r => r.result === sub && r.claims.includes(os.id) && Math.abs(r.imbalancePp - 32.7) < 0.05), `auditCrossover misses PALLAS: ${JSON.stringify(rows.slice(0, 2))}`);
    const doubtsOf = (G: ArgumentGraph, cid: string) => G.doubts(G.claims.get(cid)!).filter(d => d.key.endsWith("/crossover-imbalance"));
    const real = doubtsOf(g, os.id);
    L.check(real.length === osLines.length, `${real.length} crossover doubts on ${osLines.length} PALLAS OS lines`);
    L.check(real.every(d => d.advisory === true), "a crossover doubt is not advisory");
    L.check(real.every(d => d.status === "residual"), "the PALLAS crossover doubt is open although a stated defeater names the subsequent-therapy result");
    L.check(!doubtsOf(g, "hrpos-palbociclib-no-idfs-benefit-pallas").length, "an invasive disease-free survival claim carries the OS crossover doubt");
    L.check(!doubtsOf(g, "hrpos-palbociclib-os-penelope-b").length, "PENELOPE-B's OS claim carries PALLAS's crossover doubt");
    // Every crossover doubt in the graph is advisory, so the gates and lint owe nothing for it.
    const all = claims.flatMap(c => g.doubts(c).filter(d => d.key.endsWith("/crossover-imbalance")));
    L.check(all.every(d => d.advisory), "a non-advisory crossover doubt");
    // Mutations: remove the imbalance; shrink it below 15 points; inject one into PRIMA.
    const without = mutate(g, (_d, results) => { results.delete(sub); });
    L.check(doubtsOf(without, os.id).length === 0, "the crossover doubt stays with the subsequent-therapy result removed");
    const small = mutate(g, (_d, results) => { const s = results.get(sub)!; results.set(sub, { ...s, result: { ...(s.result as object), groups: [{ group: "Endocrine therapy alone", percent: 40 }, { group: "Palbociclib plus endocrine therapy", percent: 33 }] } as unknown as PaperResult }); });
    L.check(doubtsOf(small, os.id).length === 0, "a 7-point difference raises a crossover doubt");
    const primaOs = claim("ovarian-prima-os-hrd");
    L.check(doubtsOf(g, primaOs.id).length === 0, "fixture: PRIMA's OS claim already carries a crossover doubt");
    const inject = (pctA: number, pctB: number, note: boolean) => mutate(g, (d, results) => {
      results.set("eval-prima-subsequent", { pmid: "eval-prima", result: { kind: "reported-percentage", id: "eval-prima-subsequent", cohort: "prima-itt", endpoint: "PARP inhibitor given after progression", endpointType: "clinical", population: "eval", groupBasis: "assigned-treatment", groups: [{ group: "Placebo", percent: pctA }, { group: "Niraparib", percent: pctB }], source: { section: "abstract", text: "eval" } } as unknown as PaperResult });
      if (note) replaceClaim(d, { ...primaOs, evidence: primaOs.evidence.map(l => ({ ...l, applicability: { ...l.applicability, "crossover-imbalance": "eval note" } })) });
    });
    const injected = doubtsOf(inject(40, 12, false), primaOs.id);
    L.check(injected.length > 0 && injected.every(d => d.status === "open" && d.advisory), "an injected 28-point imbalance in PRIMA raises no open advisory doubt on its OS claim");
    L.check(doubtsOf(inject(40, 12, true), primaOs.id).every(d => d.status === "residual") && doubtsOf(inject(40, 12, true), primaOs.id).length > 0, "a note does not state the crossover doubt");
    L.check(doubtsOf(inject(26.9, 12, false), primaOs.id).length === 0, "a 14.9-point imbalance raises a crossover doubt");
    // The grade does not move for an advisory doubt, and no input on the PALLAS claim is contested by it.
    for (const i of g.inputs.filter(x => x.claim === os.id)) L.check(g.inputStanding(i).verdict === "traceable", `${i.id} contested`);
    L.note(`${rows.length} trials with a subsequent-therapy imbalance; ${all.length} crossover doubts`);
  });

  // ===================================================================================================================
  // 9. grade-no-subgroup-high
  // ===================================================================================================================
  probe("reasoning", "grade-no-subgroup-high", "Randomized evidence made only of subgroup lines is capped at moderate, with a ledger entry naming each subgroup line", L => {
    const isSub = (G: ArgumentGraph, rid: string, inference: string) => inference === "randomized-subgroup" || Boolean((G.results.get(rid)?.result as { subgroup?: unknown } | undefined)?.subgroup);
    const subgroupOnly = (G: ArgumentGraph, c: Claim) => {
      const gr = G.gradeClaim(c.id);
      if (gr.basis !== "randomized") return false;
      const lines = c.evidence.filter(l => l.result && l.direction === "supports" && gr.primaryLines.includes(l.result));
      return lines.length > 0 && lines.every(l => isSub(G, l.result!, l.inference));
    };
    let capped = 0, high = 0, unnamed = 0;
    for (const c of claims) {
      if (!subgroupOnly(g, c)) continue;
      const gr = g.gradeClaim(c.id);
      capped++;
      if (gr.tier === "high") high++;
      const keys = new Set(g.doubts(c).map(d => d.key));
      const entry = gr.ledger.find(e => e.keys.some(k => k.endsWith("/subgroup-only")));
      // Lowered from high with no step that says why, or a cap whose keys name no doubt of the claim.
      if (gr.tier !== "high" && !gr.ledger.some(e => e.steps > 0)) unnamed++;
      if (entry && !(entry.steps > 0 && entry.keys.every(k => keys.has(k)))) unnamed++;
    }
    L.check(high === 0, `${high}/${capped} subgroup-only claims graded high`);
    L.check(unnamed === 0, `${unnamed} capped claims whose downgrade names no subgroup line key that resolves`);
    L.check(capped >= 8, `only ${capped} subgroup-only randomized claims found (8 graded high on the v2 engine)`);
    for (const id of ["ovarian-prima-pfs-hrd", "hrpos-abemaciclib-idfs-ki67-low", "colon-duration-high-risk"]) {
      const gr = g.gradeClaim(claim(id).id);
      const e = gr.ledger.find(x => x.keys.some(k => k.endsWith("/subgroup-only")));
      L.check(gr.tier !== "high" && Boolean(e) && e!.keys.every(k => k.startsWith(`${id}/`)), `${id}: ${gr.tier}, ledger ${JSON.stringify(gr.ledger.map(x => x.keys))}`);
    }
    // Mutation: adding a whole-trial randomized line lifts the cap; it never lowers the claim.
    const target = claim("hrpos-abemaciclib-idfs-ki67-low");
    const donor = claims.flatMap(c => c.evidence.filter(l => l.result && l.direction === "supports" && l.inference === "randomized-comparison" && !isSub(g, l.result, l.inference))).find(Boolean)!;
    const G = mutate(g, (d, results) => {
      d.cohorts = [...d.cohorts, { id: "eval-itt", description: "eval" }];
      cloneResult(g, d, results, target.evidence.find(l => l.result)!.result!, "eval-itt-line", { cohort: "eval-itt", subgroup: undefined, supersedes: undefined, pmid: "eval-itt" });
      replaceClaim(d, { ...target, evidence: [...target.evidence, { ...donor, result: "eval-itt-line", inference: "randomized-comparison", applicability: Object.fromEntries(g.lineGaps(target, target.evidence[0]).map(x => [x.key, "eval"])) }] });
    });
    L.check(!G.gradeClaim(target.id).ledger.some(e => e.keys.some(k => k.endsWith("/subgroup-only"))), "the subgroup cap stays after a whole-trial randomized line is added");
    L.check(tierIdx(G.gradeClaim(target.id).tier) <= tierIdx(g.gradeClaim(target.id).tier), "adding a whole-trial line lowered the claim");
    L.note(`${capped} subgroup-only randomized claims`);
  });

  // ===================================================================================================================
  // 10. calibration-and-scale
  // ===================================================================================================================
  probe("freshness", "calibration-and-scale", "Slices enumerate from the decision models; a landmark is part of the estimand; a superseded-only input says so; BCC creams owe no OS trial", L => {
    // (a) Slices: every registered entry in namedSlices and reasoningSlices is covered and owns >=1 decision model,
    // except the named cohort-only slices, which must hold cohorts and nothing else.
    const named = Data.namedSlices as readonly (readonly [string, { readonly claims: readonly unknown[]; readonly decisions?: readonly { id: string }[] }])[] | undefined;
    const registry = Data.reasoningSlices as readonly { slice: string; decisionIds: readonly string[] }[] | undefined;
    L.check(Array.isArray(named) && named.length >= 33, `namedSlices: ${named?.length}`);
    L.check(Array.isArray(registry) && registry.length === (named?.length ?? -1), `reasoningSlices: ${registry?.length} vs namedSlices: ${named?.length}`);
    if (named && registry) {
      L.check(named.every(([name], i) => registry[i]?.slice === name), "namedSlices and reasoningSlices order diverged");
      const emptySlices = named.filter(([name, s]) => !COHORT_ONLY_SLICES.has(name) && (!s.claims.length || !(s.decisions?.length))).map(([name]) => name);
      L.check(emptySlices.length === 0, `slices without claims or decisions: ${emptySlices.join(", ")}`);
      const cohortOnly = [...COHORT_ONLY_SLICES].flatMap(id => cohortOnlyProblems(named.find(([name]) => name === id)?.[1], g.cohorts).map(p => `${id}: ${p}`));
      L.check(cohortOnly.length === 0, `cohort-only slices: ${cohortOnly.join("; ")}`);
      const owners = decisionModels.map(m => registry.filter(r => r.decisionIds.includes(m.id)).length);
      L.check(owners.every(n => n === 1), `${owners.filter(n => n !== 1).length} decision models not owned by exactly one slice`);
    }
    // (b) Landmarks.
    const audit = g.auditSupersession() as Rz.SupersessionAudit & { landmarkMismatches?: { earlier: string; later: string; earlierLandmark: string; laterLandmark: string }[] };
    const lmOf = (rid: string) => { const r = g.results.get(rid)?.result as { landmark?: { value: number; unit: string } | string } | undefined; return r?.landmark && typeof r.landmark === "object" ? `${r.landmark.value} ${r.landmark.unit}` : undefined; };
    let mism = 0;
    for (const [rid, c] of g.results) { const e = (c.result as { supersedes?: string }).supersedes; if (e && lmOf(e) && lmOf(rid) && lmOf(e) !== lmOf(rid)) mism++; }
    L.check(Array.isArray(audit.landmarkMismatches) && audit.landmarkMismatches.length === mism && mism > 0, `landmarkMismatches ${audit.landmarkMismatches?.length}, the graph holds ${mism}`);
    L.check(Boolean(audit.landmarkMismatches?.some(x => x.earlier === "opra-dfs-3y" && x.later === "opra-dfs-5y")), "OPRA's 3-year to 5-year edge not reported as a landmark change");
    const fresh = g.auditTrialFreshness(corpus as Rz.FreshnessCorpus);
    // A stale figure from another landmark is still reported (the later paper may re-estimate it), but labelled.
    const crossRows = fresh.filter(r => r.status === "stale-figures" && r.earlier.length > 0 && r.earlier.every(e => lmOf(e) !== undefined && lmOf(e) !== lmOf(r.latest)));
    const unlabelled = crossRows.filter(r => !(r as { acrossLandmark?: boolean }).acrossLandmark);
    L.check(crossRows.length > 0 && unlabelled.length === 0, `${unlabelled.length}/${crossRows.length} stale rows from another landmark not labelled: ${unlabelled.map(r => r.trial).join(", ")}`);
    L.check(fresh.every(r => !(r as { acrossLandmark?: boolean }).acrossLandmark || r.earlier.some(e => lmOf(e) !== lmOf(r.latest))), "a row labelled across-landmark has every earlier cut at the head's landmark");
    L.check(!fresh.some(r => r.status === "stale-figures" && r.trial === "olympia"), "OlympiA's published summary still quotes a superseded figure");
    // Restore the original iDFS estimate on a copy so the control survives a refresh of the published summary.
    const olympia = corpus.get("olympia") as Record<string, unknown>;
    const control = g.auditTrialFreshness({
      kind: k => corpus.kind(k),
      get: id => id === "olympia" ? { ...olympia, result: "iDFS HR 0.58." } : corpus.get(id),
    });
    L.check(control.some(r => r.status === "stale-figures" && r.trial === "olympia" && r.earlier.includes("olympia-idfs-hr-itt-2021") && r.acrossLandmark === false), "control: OlympiA's injected earlier iDFS estimate was missed or labelled another landmark");
    // (c) An input whose figures only a superseded cut carries.
    // In a multi-cut series adjacent estimates can be identical. Select the line and
    // its actual head together, with a value absent from every current cited result.
    function inputFixture() {
      for (const target of claims) {
        for (const { result: early, applicability } of target.evidence) {
          if (!early || !applicability.superseded) continue;
          const head = g.supersededBy(early);
          if (!head || g.supersededBy(head) || lmOf(early) !== lmOf(head) || !target.evidence.some(l => l.result === head)) continue;
          const current = [target.id, ...g.premisesOf(target.id)].flatMap(id => g.claims.get(id)!.evidence)
            .flatMap(l => l.result && !g.supersededForEstimand(l.result) ? A.resultEstimateNumbers(g.results.get(l.result)!.result) : []);
          const onlyEarly = Rz.headlineNumbers(g.results.get(early)!.result).filter(n => !current.some(v => Math.abs(n - v) < 1e-9));
          const inHead = Rz.headlineNumbers(g.results.get(head)!.result);
          if (onlyEarly.length && inHead.length) return { target, early, head, onlyEarly, inHead };
        }
      }
    }
    const fixture = inputFixture();
    L.check(Boolean(fixture), "fixture: no same-landmark pair with distinct earlier and current figures");
    if (fixture) {
      const { target, early, head, onlyEarly, inHead } = fixture;
      L.check(onlyEarly.length > 0 && inHead.length > 0 && !A.resultEstimateNumbers(g.results.get(head)!.result).includes(onlyEarly[0]), `fixture: ${early} has no figure its head ${head} lacks`);
      const standing = (values: number[]) => mutate(g, d => { d.inputs = [...(d.inputs ?? []), { id: "eval-superseded-input", use: "eval", label: "eval", values, basis: "claim", claim: target.id }]; }).inputStanding({ id: "eval-superseded-input", use: "eval", label: "eval", values, basis: "claim", claim: target.id }) as ReturnType<ArgumentGraph["inputStanding"]> & { warnings?: string[] };
      const old = standing([onlyEarly[0]]);
      L.check((old.warnings ?? []).some(w => w.includes(early)), `an input carried only by ${early} (superseded by ${head}) carries no warning: ${JSON.stringify(old)}`);
      L.check((standing([inHead[0]]).warnings ?? []).length === 0, "an input carried by the head cut is warned");
      L.check(old.verdict === g.inputStanding({ id: "x", use: "eval", label: "eval", values: [], basis: "claim", claim: target.id }).verdict, "the warning changed the verdict");
    }
    // (d) The OS slot is not owed for topical treatment of basal cell carcinoma; its safety slots still are.
    const pat = P.auditPatterns(g);
    const bccOs = pat.gaps.filter(x => x.pattern === "adjuvant-drug-evidence" && x.subject.startsWith("basal-cell-carcinoma:") && x.slot === "overall-survival");
    L.check(bccOs.length === 0, `${bccOs.length} BCC topical groups asked for overall survival`);
    L.check(pat.gaps.some(x => x.subject.startsWith("basal-cell-carcinoma:") && x.slot === "safety-or-discontinuation"), "control: BCC safety slots are no longer asked for");
    L.check(pat.gaps.some(x => x.subject.startsWith("colorectal:") && x.slot === "overall-survival"), "control: colorectal OS slots are no longer asked for");
    L.note(`${mism} landmark changes`);
  });

  // Read at the same point as when it was part of calibration-and-scale, so earlier readings stay comparable.
  probe("freshness", EVAL_RUNTIME_CHECK, "The evaluation reaches this point within its time budget (timing only)", L => {
    const elapsed = Math.round(performance.now() - ctx.startedAt);
    L.check(elapsed < EVAL_BUDGET_MS, `eval took ${elapsed} ms, budget ${EVAL_BUDGET_MS} ms`);
    L.note(`${elapsed} ms to this probe`);
  });

  // ===================================================================================================================
  // 11. statement-record-roundtrip (Probe 9)
  // ===================================================================================================================
  probe("freshness", "statement-record-roundtrip", "Every slice and tool quote hashes into a canonical StatementRecord; mutating one character marks exactly its dependents stale", L => {
    const reg = St.buildStatementRegistry(g, DECISION_TOOLS);
    L.check(reg.records.length > 0 && reg.quoteCounts.total >= reg.records.length, `${reg.quoteCounts.total} quotes -> ${reg.records.length} statements`);
    // Pick a statement shared by both a claim and a tool card.
    const shared = reg.records.find(s => {
      const link = reg.links.get(s.id);
      return link && link.citedByClaims.length > 0 && link.citedByToolCards.length > 0;
    });
    L.check(Boolean(shared), "no statement shared by both a claim and a tool card");
    if (shared) {
      const link = reg.links.get(shared.id)!;
      const diff = St.diffStatementSnapshots(reg, { [shared.id]: `${shared.text}!` });
      L.check(diff.changed.length === 1 && diff.changed[0].id === shared.id, `expected 1 changed statement, got ${diff.changed.length}`);
      L.check(link.citedByClaims.every(c => diff.staleClaims.includes(c)), "missing direct citing claim in staleClaims");
      L.check(link.citedByToolCards.every(c => diff.staleCards.includes(c)), "missing direct citing tool card in staleCards");
      L.check(link.citedByInputs.every(i => diff.staleInputs.includes(i)), "missing direct citing input in staleInputs");
      // Whitespace-only edit leaves nothing stale.
      const ws = St.diffStatementSnapshots(reg, { [shared.id]: `  ${shared.text.replace(/ /g, "  ")}  ` });
      L.check(ws.changed.length === 0 && ws.staleClaims.length === 0 && ws.staleCards.length === 0, "whitespace-only edit marked records stale");
    }
    L.note(`${reg.quoteCounts.total} quotes -> ${reg.records.length} statements; ${reg.diagnostics.unlinkedToolQuotes.length} unlinked tool quotes`);
  });

  // ===================================================================================================================
  // 12. regulatory-chain-replay (Probe 10)
  // ===================================================================================================================
  probe("freshness", "regulatory-chain-replay", "Typed NICE/FDA/EMA regulatory records resolve cleanly, have acyclic supersession, and replay date windows accurately", L => {
    const reg = St.buildStatementRegistry(g, DECISION_TOOLS);
    const audit = St.auditRegulatoryRecords(REGULATORY_RECORDS, reg);
    L.check(REGULATORY_RECORDS.length >= 20, `only ${REGULATORY_RECORDS.length} regulatory records`);
    L.check(audit.problems.length === 0, `regulatory audit problems: ${audit.problems.slice(0, 3).join("; ")}`);
    // Replay 2026-09-24 -> 2026-12-11 catches KEYTRUDA DailyMed label update (2026-10-16).
    const recent = St.replayRegulatoryAsOf(REGULATORY_RECORDS, "2026-09-24", "2026-12-11");
    L.check(recent.transitions.some(t => t.identifier.toUpperCase().includes("KEYTRUDA")), `KEYTRUDA 2026-10-16 transition missed: ${recent.transitions.map(t => t.recordId).join(", ")}`);
    // Replay 2024-12-31 -> 2025-12-31 catches TA1052 termination (2025-04-02) and NG101 update.
    const y2025 = St.replayRegulatoryAsOf(REGULATORY_RECORDS, "2024-12-31", "2025-12-31");
    L.check(y2025.transitions.some(t => t.identifier === "TA1052"), "TA1052 termination missed in 2025 replay");
    L.check(y2025.transitions.some(t => t.identifier === "NG101"), "NG101 2025 update missed in 2025 replay");
    // Empty window yields zero transitions.
    const empty = St.replayRegulatoryAsOf(REGULATORY_RECORDS, "2026-12-11", "2026-12-11");
    L.check(empty.transitions.length === 0, `empty window returned ${empty.transitions.length} transitions`);
    L.note(`${REGULATORY_RECORDS.length} regulatory records; ${recent.transitions.length} transition(s) since 2026-09-24`);
  });

  // ===================================================================================================================
  // 13. decide-vs-model-differential (Probe 11)
  // ===================================================================================================================
  probe("decisions", "decide-vs-model-differential", "Every answer combination of all 9 decision tools maps to a valid Situation and diffs decide() against evaluateDecision()", L => {
    const report = Td.diffAllDecisionTools(g);
    // Every hand-written aid's id as served, so an aid replaced by its compiled version is still diffed.
    L.check(report.unadapted.length === 0 && report.tools.length === AUDITED_DECISION_TOOLS.length && report.tools.length >= 9, `covered ${report.tools.length}/${AUDITED_DECISION_TOOLS.length} hand-written tools (${report.unadapted.length} unadapted)`);
    L.check(report.vectors >= 1000, `only ${report.vectors} answer vectors enumerated`);
    // The original witnesses are regressions now. Keep exercising the detector with a deliberately
    // broken copy: a symptom-driven operation and an unconditional discharge must never coexist.
    const byTool = new Map(report.tools.map(t => [t.toolId, t]));
    for (const id of ["gallbladder-polyp", "bcc-low-risk-treatment", "incidental-gallbladder-cancer", "breast-surgery-choice", "pancreatic-first-treatment"]) {
      const result = byTool.get(id);
      L.check(!!result && !result.mismatches.some(m => m.kind === "shown-ineligible" || m.kind === "contradictory-cards"), `${id}: incompatible routing`);
    }
    L.check(byTool.get("breast-surgery-choice")?.byKind["omitted-eligible"] === 0, "breast surgery option omitted");
    L.check(byTool.get("bcc-low-risk-treatment")?.byKind["omitted-eligible"] === 0, "high-risk BCC option omitted");
    const polyp = AUDITED_DECISION_TOOLS.find(t => t.id === "gallbladder-polyp")!;
    const broken = Td.diffToolAgainst({
      graph: g, models: decisionModels, adapter: Td.TOOL_ADAPTERS[polyp.id]!,
      tool: { ...polyp, decide: a => a.symptoms === "yes" ? ["symptoms", "no-follow-up"] : polyp.decide(a) },
    });
    L.check(broken.byKind["contradictory-cards"] > 0 && broken.byKind["shown-ineligible"] > 0, "injected discharge beside surgery escaped detection");
    L.note(`${report.tools.length} tools, ${report.vectors} vectors, ${report.mismatches} distinct mismatches (${report.vectorsWithMismatch} vectors with mismatch)`);
  });
}
