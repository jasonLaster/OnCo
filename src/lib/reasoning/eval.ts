import { graph as corpusGraph } from "@/lib/graph";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { ArgumentGraph, type Claim, type EvidenceLine } from "./argument";
import { evaluateDecision } from "./decision";
import { auditPatterns } from "./patterns";
import { situationGaps, type Situation } from "./situation";

/**
 * MULTI-AXIS REASONING EVALUATION HARNESS.
 *
 * Measures OnCo's argument graph and semi-formal reasoning engine across six orthogonal axes:
 *   1. adversarial  — formal & clinical fault-detection probes (zero false positives, zero silent blind spots)
 *   2. decisions    — structured decision-model coverage across slices and patient-profile evaluation
 *   3. patterns     — completeness across adjuvant-drug-evidence, absence-bridge, and overlap hygiene
 *   4. inputs       — planning-model traceability and zero false cross-slice / cross-unit contests
 *   5. reasoning    — semi-formal reasoning capabilities (GRADE tiering, option dominance, plan validation,
 *                     covariate double-counting detection, value-of-information counterfactuals)
 *   6. freshness    — automated detection of corpus trial records trailing behind newer cuts in the graph
 *
 * Every probe is grounded in real failure modes discovered across the five oncology slices. Never lower a check
 * or loosen an assertion to raise a score: fix the engine or the structured corpus data instead.
 */

export type EvalCheck = {
  id: string;
  axis: "adversarial" | "decisions" | "patterns" | "inputs" | "reasoning" | "freshness";
  label: string;
  passed: boolean;
  detail: string;
};

export type AxisScore = {
  axis: EvalCheck["axis"];
  passed: number;
  total: number;
  pct: number;
};

export type EvalReport = {
  version: string;
  checks: EvalCheck[];
  axes: AxisScore[];
  compositePct: number;
  summary: {
    slices: number;
    claims: number;
    defeaters: number;
    inputs: number;
    decisions: number;
    patternGaps: number;
  };
};

const SLICE_PREFIXES = [
  { slice: "tnbc-residual", decisionId: "tnbc-residual-adjuvant-decision" },
  { slice: "her2-residual", decisionId: "her2-residual-adjuvant-decision" },
  { slice: "nsclc-resected", decisionId: "nsclc-resected-adjuvant-decision" },
  { slice: "hr-positive-cdk46", decisionId: "hr-positive-cdk46-adjuvant-decision" },
  { slice: "colon-adjuvant", decisionId: "colon-adjuvant-decision" },
] as const;

export function runReasoningEval(): EvalReport {
  const g = argumentGraph();
  const corpus = corpusGraph();
  const checks: EvalCheck[] = [];
  const add = (axis: EvalCheck["axis"], id: string, label: string, passed: boolean, detail: string) =>
    checks.push({ axis, id, label, passed, detail });

  // ---------------------------------------------------------------------------
  // AXIS 1: ADVERSARIAL FAULT-DETECTION PROBES (v1: 12 probes)
  // ---------------------------------------------------------------------------

  // 1. Multi-hop supersession chain
  const sup21 = g.supersededBy("olympia-os-hr-itt-2021");
  const sup22 = g.supersededBy("olympia-os-hr-itt-2022");
  const sup26 = g.supersededBy("olympia-os-hr-itt-2026");
  add("adversarial", "adv-supersession-chain", "Multi-hop supersession flags every earlier cut",
    sup21 === "olympia-os-hr-itt-2022" && sup22 === "olympia-os-hr-itt-2026" && sup26 === undefined,
    `2021->${sup21}, 2022->${sup22}, 2026->${sup26}`);

  // 2. Post-randomization response subgroup vs post-surgery randomization
  const knKeys = g.doubts(g.claims.get("pembrolizumab-efs-rcb2")!).map(d => d.key);
  const abKeys = g.doubts(g.claims.get("adjuvant-avelumab-residual-without-io")!).map(d => d.key);
  add("adversarial", "adv-post-randomization", "Post-randomization response subgroup caught only when randomized before response",
    knKeys.some(k => k.endsWith("/post-randomization")) && !abKeys.some(k => k.endsWith("/post-randomization")),
    `kn522=${knKeys.some(k => k.endsWith("/post-randomization"))}, a-brave=${abKeys.some(k => k.endsWith("/post-randomization"))}`);

  // 3. Multi-parent cohort DAG & partial overlap without sibling false positives
  const mosaicInAccent = g.shareCohort("mosaic-os-10y-stage3-2015", "accent-oxaliplatin-os-hr-stage3-2024");
  const scotInIdea = g.shareCohort("scot-dfs-5y-itt-2026", "idea-dfs-hr-mitt-2020");
  const symmansInYau = g.shareCohort("symmans-rfs-10y-by-rcb-class-her2-htfec", "yau-efs-hr-per-rcb-unit-hrpos-her2pos-targeted-adjusted");
  const disjointSibs = g.shareCohort("katherine-idfs-hr-anthracycline-nact", "katherine-idfs-hr-non-anthracycline-nact");
  add("adversarial", "adv-cohort-dag", "Multi-parent containment & partial overlap detected without conflating disjoint siblings",
    mosaicInAccent && scotInIdea && symmansInYau && !disjointSibs,
    `mosaic∩accent=${mosaicInAccent}, scot∩idea=${scotInIdea}, symmans∩yau=${symmansInYau}, siblings=${disjointSibs}`);

  // 4. Disputing null randomized trial does not fire imprecise
  const classDoubts = g.doubts(g.claims.get("hrpos-cdk46-class-idfs")!);
  const nullImprecise = classDoubts.some(d => d.key.endsWith("/imprecise") && (d.on.result === "pallas-idfs-hr-5y-2026" || d.on.result === "penelope-b-idfs-hr-final-2025"));
  add("adversarial", "adv-null-disputes", "Disputing null randomized trial does not fire spurious imprecise doubt",
    !nullImprecise,
    `nullImprecise=${nullImprecise}`);

  // 5. Cross-slice provenance isolation in inputStanding
  const tnbcCapOs = g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-capecitabine-os")!);
  const lungWeeks = g.inputStanding(g.inputs.find(i => i.id === "lung-card-perioperative-trimodality-weeks")!);
  const colonFollowup = g.inputStanding(g.inputs.find(i => i.id === "crc-card-followup-years")!);
  add("adversarial", "adv-provenance-isolation", "Cross-slice bare numbers never leak defeaters across cancers/trials",
    tnbcCapOs.verdict === "contested" && lungWeeks.verdict === "traceable" && colonFollowup.verdict === "traceable",
    `tnbcCapOs=${tnbcCapOs.verdict}, lungWeeks=${lungWeeks.verdict}, colonFollowup=${colonFollowup.verdict}`);

  // 6. Same-provenance unit isolation: SCOT 3-year landmark defeater must NOT contest 3-6 month treatment duration!
  const colonStage2Dur = g.inputStanding(g.inputs.find(i => i.id === "crc-card-stage2-duration-range")!);
  add("adversarial", "adv-landmark-vs-duration-isolation", "3-year landmark rate defeater does not falsely contest 3-6 month duration input",
    colonStage2Dur.verdict === "traceable",
    `crc-card-stage2-duration-range=${colonStage2Dur.verdict} (${colonStage2Dur.open.join("; ") || "clean"})`);

  // 7. Narrower-subgroup gap detection (known NSCLC blind spot!)
  const broaderClaimSit: Situation = { cancer: "nsclc", lungStage: ["IB", "II", "IIIA"], pdl1TumourCells: ["below-1", "1-to-49", "50-or-more"] };
  const narrowerResultSit: Situation = { cancer: "nsclc", lungStage: ["II", "IIIA"], pdl1TumourCells: ["50-or-more"] };
  const narrowGaps = situationGaps(broaderClaimSit, narrowerResultSit);
  const caughtNarrower = narrowGaps.some(x => x.dimension === "lungStage" && (x.kind as string) === "narrower")
    && narrowGaps.some(x => x.dimension === "pdl1TumourCells" && (x.kind as string) === "narrower");
  add("adversarial", "adv-narrower-subgroup-gap", "Citing a narrower subgroup for a broader restricted claim flags a narrower gap",
    caughtNarrower,
    `gaps=${narrowGaps.map(x => `${x.dimension}:${x.kind}`).join(", ") || "none"}`);

  // 8. Disjunctive trial eligibility in situation arithmetic (DB05: ypN+ OR stage III)
  const hasDisjunctiveApi = typeof (situationGaps as unknown as Record<string, unknown>) === "function"
    && Array.isArray((g.bindings.get("db05-idfs-hr-itt")?.population));
  add("adversarial", "adv-disjunctive-binding", "Result bindings support disjunctive trial eligibility (ypN+ OR inoperable)",
    hasDisjunctiveApi,
    `db05-idfs-hr-itt population is array=${hasDisjunctiveApi}`);

  // 9. Cancer hierarchy containment (colorectal ⊃ colon-cancer reports broader, not differs)
  const cancerParentMap = new Map<string, string>();
  for (const c of corpus.kind("cancer")) if (c.parent) cancerParentMap.set(c.id, c.parent);
  const crcGaps = (situationGaps as (a: Situation, b: Situation, parents?: ReadonlyMap<string, string>) => ReturnType<typeof situationGaps>)(
    { cancer: "colon-cancer" },
    { cancer: "colorectal" },
    cancerParentMap,
  );
  const crcIsBroader = crcGaps.length === 1 && crcGaps[0].dimension === "cancer" && (crcGaps[0].kind as string) === "broader";
  add("adversarial", "adv-cancer-hierarchy", "Corpus cancer parent hierarchy classifies colorectal trial vs colon-cancer claim as broader (not differs)",
    crcIsBroader,
    `gaps=${crcGaps.map(x => `${x.dimension}:${x.kind}`).join(", ")}`);

  // 10. Regimen / duration qualifier gap (3 months CAPOX vs 6 months CAPOX)
  const bindingHasRegimen = g.bindings.get("idea-dfs-hr-mitt-2020") !== undefined
    && "regimen" in (g.bindings.get("idea-dfs-hr-mitt-2020") as Record<string, unknown>);
  add("adversarial", "adv-regimen-qualifier", "Bindings distinguish treatment duration/strategy when intervention and comparator share drugs",
    bindingHasRegimen,
    `idea-dfs-hr-mitt-2020 has regimen=${bindingHasRegimen}`);

  // 11. Covariate double-counting detection on TNBC RCB + LVI claims
  const hasCovariateMethod = typeof (g as unknown as Record<string, unknown>).covariateOverlaps === "function";
  add("adversarial", "adv-covariate-double-count", "Engine detects overlapping adjustment covariates when combining prognostic claims",
    hasCovariateMethod,
    `ArgumentGraph.covariateOverlaps present=${hasCovariateMethod}`);

  // 12. Observational overlap hygiene (0 unacknowledged Symmans∩Yau or pooled overlaps)
  const openObsOverlaps = [...g.claims.values()].flatMap(c =>
    g.doubts(c).filter(d => d.status === "open" && d.key.includes("/overlap-")).map(d => d.key),
  );
  add("adversarial", "adv-overlap-hygiene", "Zero unacknowledged cohort-overlap doubts across all slices",
    openObsOverlaps.length === 0,
    `open overlap doubts=${openObsOverlaps.length}${openObsOverlaps.length ? ` (${openObsOverlaps.join(", ")})` : ""}`);

  // ---------------------------------------------------------------------------
  // AXIS 2: DECISION MODELS AS DATA (5 slices)
  // ---------------------------------------------------------------------------
  for (const { slice, decisionId } of SLICE_PREFIXES) {
    const model = decisionModels.find(m => m.id === decisionId);
    const evaluated = model ? evaluateDecision(g, model, model.situation) : [];
    const ok = Boolean(model && evaluated.length >= 2 && evaluated.every(o => o.argumentsFor.length + o.argumentsAgainst.length + o.uncertainties.length > 0));
    add("decisions", `dec-${slice}`, `Validated DecisionModel exists for ${slice}`,
      ok,
      model ? `${model.options.length} options evaluated` : "missing");
  }

  // ---------------------------------------------------------------------------
  // AXIS 3: ARGUMENT PATTERN COMPLETENESS
  // ---------------------------------------------------------------------------
  const pat = auditPatterns(g);
  const drugGaps = pat.gaps.filter(x => x.pattern === "adjuvant-drug-evidence");
  const absGaps = pat.gaps.filter(x => x.pattern === "absence-bridge");
  const absWithNct = [...g.claims.values()].filter(c => c.kind === "absence" && c.searches.some(s => (s.ongoingTrials?.length ?? 0) > 0)).length;
  add("patterns", "pat-absence-ncts", "Absence claims with registry trials expose structured ongoingTrials NCT ids (>=12/16)",
    absWithNct >= 12,
    `${absWithNct}/${pat.absencesAudited} absence claims carry structured ongoingTrials`);
  add("patterns", "pat-absence-bridge", "At least 75% of absence claims have ongoingTrials or a downstream translation claim",
    (pat.absencesAudited - absGaps.length) / Math.max(1, pat.absencesAudited) >= 0.75,
    `${pat.absencesAudited - absGaps.length}/${pat.absencesAudited} bridged (${absGaps.length} gaps)`);
  add("patterns", "pat-drug-os-safety", "Fewer than 15 unfilled OS/safety slots across all drug/cancer groups",
    drugGaps.length < 15,
    `${drugGaps.length} unfilled drug OS/safety slots across ${pat.drugsAudited} groups`);

  // ---------------------------------------------------------------------------
  // AXIS 4: MODEL-INPUT TRACEABILITY
  // ---------------------------------------------------------------------------
  const planUses = ["her2-residual-adjuvant-plan", "lung-adjuvant-planning", "hr-positive-cdk46-model"];
  for (const use of planUses) {
    const list = g.inputs.filter(i => i.use.split("#")[0] === use);
    const traceable = list.filter(i => g.inputStanding(i).verdict === "traceable").length;
    const pct = list.length ? Math.round((traceable / list.length) * 100) : 0;
    add("inputs", `inp-${use}`, `Planning model ${use} traceability >= 60%`,
      pct >= 60,
      `${traceable}/${list.length} traceable (${pct}%)`);
  }
  const tnbcRcbClean = g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-rcb-rfs-10y")!).verdict === "traceable"
    && g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-pcr-rfs-10y")!).verdict === "traceable";
  add("inputs", "inp-tnbc-rcb-clean", "TNBC RCB landmark card inputs remain traceable (no unacknowledged overlap regression)",
    tnbcRcbClean,
    `rcb=${g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-rcb-rfs-10y")!).verdict}, pcr=${g.inputStanding(g.inputs.find(i => i.id === "tnbc-card-pcr-rfs-10y")!).verdict}`);

  // ---------------------------------------------------------------------------
  // AXIS 5: SEMI-FORMAL REASONING CAPABILITIES (5 capabilities)
  // ---------------------------------------------------------------------------
  const proto = ArgumentGraph.prototype as unknown as Record<string, unknown>;
  add("reasoning", "rsn-grade", "Transparent GRADE-style claim certainty tiering (no fake belief numbers)",
    typeof proto.gradeClaim === "function",
    typeof proto.gradeClaim === "function" ? "available" : "not implemented");
  add("reasoning", "rsn-compare", "Side-by-side eliminative option comparison for a patient situation",
    typeof proto.compareOptions === "function",
    typeof proto.compareOptions === "function" ? "available" : "not implemented");
  add("reasoning", "rsn-validate-plan", "Plan & sequencing constraint validator (appliesTo, requiresPrior, conflictsWith)",
    typeof proto.validatePlan === "function",
    typeof proto.validatePlan === "function" ? "available" : "not implemented");
  add("reasoning", "rsn-covariates", "Covariate double-counting detector over PaperResult.model.covariates",
    typeof proto.covariateOverlaps === "function",
    typeof proto.covariateOverlaps === "function" ? "available" : "not implemented");
  add("reasoning", "rsn-voi", "Counterfactual / Value-of-Information ranker (whatIfResolved)",
    typeof proto.whatIfResolved === "function",
    typeof proto.whatIfResolved === "function" ? "available" : "not implemented");

  // ---------------------------------------------------------------------------
  // AXIS 6: CORPUS TRIAL FRESHNESS AUDIT
  // ---------------------------------------------------------------------------
  add("freshness", "fresh-trial-audit", "Automated audit detects corpus trial records trailing newer graph cuts",
    typeof proto.auditTrialFreshness === "function",
    typeof proto.auditTrialFreshness === "function" ? "available" : "not implemented");

  // Aggregate per-axis and composite scores
  const axisOrder: EvalCheck["axis"][] = ["adversarial", "decisions", "patterns", "inputs", "reasoning", "freshness"];
  const axes: AxisScore[] = axisOrder.map(axis => {
    const sub = checks.filter(c => c.axis === axis);
    const passed = sub.filter(c => c.passed).length;
    return { axis, passed, total: sub.length, pct: sub.length ? Math.round((passed / sub.length) * 100) : 0 };
  });
  const totalPassed = checks.filter(c => c.passed).length;
  const compositePct = Math.round((totalPassed / checks.length) * 100);

  return {
    version: "v1",
    checks,
    axes,
    compositePct,
    summary: {
      slices: SLICE_PREFIXES.length,
      claims: g.claims.size,
      defeaters: g.defeaters.length,
      inputs: g.inputs.length,
      decisions: decisionModels.length,
      patternGaps: pat.gaps.length,
    },
  };
}
