// Pure deterministic Dung/ASPIC+ grounded semantics evaluator for scripts/formal-mcp/.
// Handles:
// - Structural defeater synthesis (overrides, supersessions, conflicts, trialFits, safetyGates, secondary-only claims, pivots)
// - Arbitrary-depth chained defeaters of defeaters (grounded fixed point: IN / OUT / UNDEC)
// - Ordered interacting safety gates (failed/open prerequisite blocks downstream gates)
// - Weakest-premise strength propagation (strong > moderate > weak > insufficient)
// - Deterministic option standings & non-mutating what-if pivot simulation.
import { expandRegimen } from "../../packages/convex-mirror/convex/lib/regimens.js";
import type {
  ArgumentGraphInput,
  DefeaterNode,
  EvaluateGraphInput,
  EvidenceStrength,
  OptionVerdict,
  SafetyGateNode,
} from "./graph-schema";

export type NodeLabel = "IN" | "OUT" | "UNDEC";
export type OptionStanding = "supported" | "caveated" | "blocked_pending_pivot" | "defeated";
export type ComputedGateState = "open" | "passed" | "failed" | "satisfied_in_chart" | "addressed_in_plan" | "blocked";

export const STRENGTH_RANK: Record<EvidenceStrength, number> = {
  insufficient: 0,
  weak: 1,
  moderate: 2,
  strong: 3,
};

const RANK_TO_STRENGTH: Record<number, EvidenceStrength> = {
  0: "insufficient",
  1: "weak",
  2: "moderate",
  3: "strong",
};

export function minStrength(a: EvidenceStrength, b: EvidenceStrength): EvidenceStrength {
  return RANK_TO_STRENGTH[Math.min(STRENGTH_RANK[a], STRENGTH_RANK[b])];
}

/** One standing limit weakens evidence by one grade. It never lifts it, and it never wipes out usable evidence. */
export function lowerOneGrade(s: EvidenceStrength): EvidenceStrength {
  return s === "strong" ? "moderate" : s === "moderate" ? "weak" : s;
}

export function verdictImpliedStrength(verdict: OptionVerdict): EvidenceStrength {
  switch (verdict) {
    case "recommended":
      return "strong";
    case "recommended_with_caveats":
      return "moderate";
    case "hold_pending_pivot":
    case "equipoise":
      return "weak";
    case "not_recommended":
      return "insufficient";
  }
}

export interface StructuralIssue {
  code:
    | "override_cycle"
    | "supersession_cycle"
    | "gate_dependency_cycle"
    | "premise_cycle"
    | "unresolved_defeater_cycle"
    | "dangling_reference"
    | "gate_order_violation"
    | "gate_unsatisfied_citation";
  nodeId?: string;
  details: Record<string, unknown>;
}

export interface ComputedGateResult {
  id: string;
  optionId: string;
  drug: string;
  gateKind: SafetyGateNode["gateKind"];
  declaredStatus: SafetyGateNode["status"];
  computedStatus: ComputedGateState;
  blockedByGateIds: string[];
  order?: number;
}

export interface EvaluatedOption {
  id: string;
  label: string;
  declaredVerdict: OptionVerdict;
  standing: OptionStanding;
  weakestPremiseStrength: EvidenceStrength;
  effectiveConclusionStrength: EvidenceStrength;
  activeSupportingClaimIds: string[];
  supersededSupportingClaimIds: string[];
  activeRebuttingDefeaterIds: string[];
  activeUndercuttingDefeaterIds: string[];
  /** Listed defeaters that still stand against this option, its supporting claims or any premise under them. */
  standingDefeaterIds: string[];
  /** Gates that rule the option out: a failed gate, or a contraindication nobody has cleared. */
  failedGateIds: string[];
  blockingGateIds: string[];
  blockingPivotIds: string[];
}

export interface GraphEvaluation {
  overriddenChartFactIds: string[];
  supersededClaimIds: string[];
  claimStandings: Record<string, NodeLabel>;
  claimEffectiveStrengths: Record<string, EvidenceStrength>;
  claimActiveUndercutters: Record<string, string[]>;
  defeaterStandings: Record<string, NodeLabel | "NOT_APPLICABLE">;
  gateStates: Record<string, ComputedGateResult>;
  optionStandings: Record<string, OptionStanding>;
  options: Record<string, EvaluatedOption>;
  structuralIssues: StructuralIssue[];
}

/** Merge incoming ArgumentGraphInput into an existing graph by node id when incoming.merge === true. */
export function mergeArgumentGraphs(
  existing: ArgumentGraphInput | undefined,
  incoming: ArgumentGraphInput,
): ArgumentGraphInput {
  if (!incoming.merge || !existing) {
    return { ...incoming, merge: false };
  }
  const mergeById = <T extends { id: string }>(prev: T[] = [], next: T[] = []): T[] => {
    const map = new Map<string, T>();
    for (const item of prev) map.set(item.id, item);
    for (const item of next) map.set(item.id, item);
    return [...map.values()];
  };
  const mergeSup = (
    prev: ArgumentGraphInput["supersessions"] = [],
    next: ArgumentGraphInput["supersessions"] = [],
  ) => {
    const map = new Map<string, NonNullable<ArgumentGraphInput["supersessions"]>[number]>();
    for (const s of prev) map.set(`${s.newerClaimId}->${s.olderClaimId}`, s);
    for (const s of next) map.set(`${s.newerClaimId}->${s.olderClaimId}`, s);
    return [...map.values()];
  };

  return {
    merge: false,
    chartFacts: mergeById(existing.chartFacts, incoming.chartFacts),
    claims: mergeById(existing.claims, incoming.claims),
    supersessions: mergeSup(existing.supersessions, incoming.supersessions),
    conflicts: mergeById(existing.conflicts, incoming.conflicts),
    trialFits: mergeById(existing.trialFits, incoming.trialFits),
    safetyGates: mergeById(existing.safetyGates, incoming.safetyGates),
    pivots: mergeById(existing.pivots, incoming.pivots),
    options: mergeById(existing.options, incoming.options),
    defeaters: mergeById(existing.defeaters, incoming.defeaters),
  };
}

function detectCycles(edges: Map<string, string[]>): string[][] {
  const visited = new Set<string>();
  const stack = new Set<string>();
  const cycles: string[][] = [];

  const dfs = (node: string, path: string[]) => {
    visited.add(node);
    stack.add(node);
    for (const next of edges.get(node) ?? []) {
      if (stack.has(next)) {
        const idx = path.indexOf(next);
        cycles.push(idx >= 0 ? [...path.slice(idx), next] : [node, next]);
      } else if (!visited.has(next)) {
        dfs(next, [...path, next]);
      }
    }
    stack.delete(node);
  };

  for (const node of edges.keys()) {
    if (!visited.has(node)) dfs(node, [node]);
  }
  return cycles;
}

/** The claims given and every premise beneath them. */
export function premiseClosure(graph: ArgumentGraphInput, claimIds: readonly string[]): Set<string> {
  const premisesOf = new Map(graph.claims.map((c) => [c.id, c.premises ?? []]));
  const seen = new Set<string>();
  const queue = [...claimIds];
  while (queue.length) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...(premisesOf.get(id) ?? []));
  }
  return seen;
}

export function evaluateArgumentGraph(graph: ArgumentGraphInput): GraphEvaluation {
  const structuralIssues: StructuralIssue[] = [];

  const chartFactIds = new Set(graph.chartFacts.map((c) => c.id));
  const unresolvedFactIds = new Set(
    graph.chartFacts.filter((c) => c.category === "pending_test" || c.category === "failed_test" || c.category === "unknown").map((c) => c.id),
  );
  const claimMap = new Map(graph.claims.map((c) => [c.id, c]));
  const optionMap = new Map(graph.options.map((o) => [o.id, o]));
  const explicitDefeaters = graph.defeaters ?? [];
  const defeaterMap = new Map(explicitDefeaters.map((d) => [d.id, d]));

  // 1. ChartFact overrides & cycle detection
  const overrideEdges = new Map<string, string[]>();
  const overriddenChartFacts = new Set<string>();
  for (const cf of graph.chartFacts) {
    if (cf.overrides) {
      if (!chartFactIds.has(cf.overrides)) {
        structuralIssues.push({
          code: "dangling_reference",
          nodeId: cf.id,
          details: { field: "overrides", targetId: cf.overrides },
        });
      } else {
        overrideEdges.set(cf.id, [...(overrideEdges.get(cf.id) ?? []), cf.overrides]);
        overriddenChartFacts.add(cf.overrides);
      }
    }
  }
  for (const cycle of detectCycles(overrideEdges)) {
    structuralIssues.push({ code: "override_cycle", details: { cycle } });
  }

  // 2. Supersessions & cycle detection
  const supEdges = new Map<string, string[]>();
  const supersededClaimIds = new Set<string>();
  for (const sup of graph.supersessions ?? []) {
    if (!claimMap.has(sup.newerClaimId)) {
      structuralIssues.push({
        code: "dangling_reference",
        nodeId: sup.newerClaimId,
        details: { field: "supersessions.newerClaimId", targetId: sup.newerClaimId },
      });
    }
    if (!claimMap.has(sup.olderClaimId)) {
      structuralIssues.push({
        code: "dangling_reference",
        nodeId: sup.olderClaimId,
        details: { field: "supersessions.olderClaimId", targetId: sup.olderClaimId },
      });
    }
    supEdges.set(sup.newerClaimId, [...(supEdges.get(sup.newerClaimId) ?? []), sup.olderClaimId]);
    supersededClaimIds.add(sup.olderClaimId);
  }
  for (const cycle of detectCycles(supEdges)) {
    structuralIssues.push({ code: "supersession_cycle", details: { cycle } });
  }

  // 3. Ordered & interacting safety gates
  const gates = graph.safetyGates ?? [];
  const gateMap = new Map(gates.map((g) => [g.id, g]));
  const gateDepEdges = new Map<string, string[]>();

  // Group gates by optionId for order-based dependencies
  const gatesByOption = new Map<string, SafetyGateNode[]>();
  for (const g of gates) {
    if (!optionMap.has(g.optionId)) {
      structuralIssues.push({
        code: "dangling_reference",
        nodeId: g.id,
        details: { field: "safetyGates.optionId", targetId: g.optionId },
      });
    }
    gatesByOption.set(g.optionId, [...(gatesByOption.get(g.optionId) ?? []), g]);
    for (const dep of g.dependsOn ?? []) {
      if (!gateMap.has(dep)) {
        structuralIssues.push({
          code: "dangling_reference",
          nodeId: g.id,
          details: { field: "safetyGates.dependsOn", targetId: dep },
        });
      } else {
        gateDepEdges.set(g.id, [...(gateDepEdges.get(g.id) ?? []), dep]);
      }
    }
  }
  for (const cycle of detectCycles(gateDepEdges)) {
    structuralIssues.push({ code: "gate_dependency_cycle", details: { cycle } });
  }

  // Resolve gates iteratively in order so failed/open prerequisites block downstream gates
  const gateStates: Record<string, ComputedGateResult> = {};
  for (const g of gates) {
    let initial: ComputedGateState = g.status;
    if (g.status === "satisfied_in_chart") {
      if (!g.satisfiedByChartFactId || !chartFactIds.has(g.satisfiedByChartFactId)) {
        structuralIssues.push({
          code: "gate_unsatisfied_citation",
          nodeId: g.id,
          details: { reason: "missing_or_unknown_chart_fact", satisfiedByChartFactId: g.satisfiedByChartFactId ?? null },
        });
        initial = "open";
      } else if (overriddenChartFacts.has(g.satisfiedByChartFactId)) {
        structuralIssues.push({
          code: "gate_unsatisfied_citation",
          nodeId: g.id,
          details: { reason: "chart_fact_overridden", satisfiedByChartFactId: g.satisfiedByChartFactId },
        });
        initial = "open";
      } else if (unresolvedFactIds.has(g.satisfiedByChartFactId)) {
        structuralIssues.push({
          code: "gate_unsatisfied_citation",
          nodeId: g.id,
          details: { reason: "chart_fact_has_no_result", satisfiedByChartFactId: g.satisfiedByChartFactId },
        });
        initial = "open";
      }
    }
    gateStates[g.id] = {
      id: g.id,
      optionId: g.optionId,
      drug: g.drug,
      gateKind: g.gateKind,
      declaredStatus: g.status,
      computedStatus: initial,
      blockedByGateIds: [],
      ...(g.order !== undefined ? { order: g.order } : {}),
    };
  }

  // "Keytruda" and "pembrolizumab" are one drug, and a gate on a combination is a gate on each drug in it.
  const gateDrugs = new Map(gates.map((g) => [g.id, new Set([g.drug.trim().toLowerCase(), ...expandRegimen([g.drug]).drugs])]));
  const shareDrug = (a: string, b: string) => [...gateDrugs.get(a)!].some((d) => gateDrugs.get(b)!.has(d));

  // Propagate gate blocking along explicit dependsOn and same-option numeric order
  for (let iter = 0; iter <= gates.length; iter++) {
    let changed = false;
    for (const g of gates) {
      const state = gateStates[g.id];
      const blockers = new Set<string>();

      // Explicit dependsOn prerequisites: any failed, blocked, or open prerequisite blocks g
      for (const depId of g.dependsOn ?? []) {
        const depState = gateStates[depId];
        if (!depState) continue;
        if (depState.computedStatus === "failed" || depState.computedStatus === "blocked" || depState.computedStatus === "open") {
          blockers.add(depId);
        }
      }

      // Same-option, same-drug ordered prerequisites: any lower-order gate on the same drug that failed or is an open
      // first-dose test, contraindication or drug interaction blocks g. Cross-drug dependencies use explicit dependsOn.
      if (g.order !== undefined) {
        for (const peer of gatesByOption.get(g.optionId) ?? []) {
          if (peer.id === g.id || peer.order === undefined || peer.order >= g.order) continue;
          if (!shareDrug(peer.id, g.id)) continue;
          const peerState = gateStates[peer.id];
          const peerBlocks =
            peerState.computedStatus === "failed" ||
            peerState.computedStatus === "blocked" ||
            (peerState.computedStatus === "open" &&
              (peer.gateKind === "before_first_dose_test" || peer.gateKind === "contraindication" || peer.gateKind === "drug_interaction"));
          if (peerBlocks) blockers.add(peer.id);
        }
      }

      if (blockers.size > 0) {
        const nextBlockers = [...blockers];
        const wasBlocked = state.computedStatus === "blocked" && state.blockedByGateIds.length === nextBlockers.length;
        if (!wasBlocked) {
          state.blockedByGateIds = nextBlockers;
          if (state.computedStatus !== "failed") {
            state.computedStatus = "blocked";
          }
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  // Flag gate order violations: a gate declared "passed" or "addressed_in_plan" or "satisfied_in_chart" when blocked by an earlier failed/open gate
  for (const g of gates) {
    const state = gateStates[g.id];
    if (
      state.blockedByGateIds.length > 0 &&
      (g.status === "passed" || g.status === "addressed_in_plan" || g.status === "satisfied_in_chart")
    ) {
      structuralIssues.push({
        code: "gate_order_violation",
        nodeId: g.id,
        details: {
          optionId: g.optionId,
          declaredStatus: g.status,
          blockedByGateIds: state.blockedByGateIds,
        },
      });
    }
  }

  // 4. Build Dung/ASPIC+ argumentation framework over claims & defeaters
  // Synthesize structural defeaters from conflicts, secondary-only claims, trialFits, gates
  interface InternalDefeater {
    id: string;
    kind: DefeaterNode["kind"];
    targetKind: "claim" | "option" | "defeater";
    targetId: string;
    basisClaimId?: string;
    basisChartFactId?: string;
    notApplicable?: boolean;
    inlineAnswer?: boolean;
  }

  const allDefeaters = new Map<string, InternalDefeater>();
  const explicitIds = new Set(explicitDefeaters.map((d) => d.id));
  // A test nobody has a result for can raise an objection, but it cannot answer one.
  const unknownFactIds = new Set(
    graph.chartFacts.filter((f) => f.category === "pending_test" || f.category === "failed_test" || f.category === "unknown").map((f) => f.id),
  );

  for (const d of explicitDefeaters) {
    // Check target existence
    const targetExists =
      (d.targetKind === "claim" && claimMap.has(d.targetId)) ||
      (d.targetKind === "option" && optionMap.has(d.targetId)) ||
      (d.targetKind === "defeater" && defeaterMap.has(d.targetId));
    if (!targetExists) {
      structuralIssues.push({
        code: "dangling_reference",
        nodeId: d.id,
        details: { field: "defeaters.targetId", targetKind: d.targetKind, targetId: d.targetId },
      });
    }
    for (const [field, id, known] of [
      ["defeaters.basisClaimId", d.basisClaimId, claimMap],
      ["defeaters.basisChartFactId", d.basisChartFactId, chartFactIds],
    ] as const) {
      if (id && !known.has(id)) structuralIssues.push({ code: "dangling_reference", nodeId: d.id, details: { field, targetId: id } });
    }
    const isNotApplicable = d.status === "not_applicable" && Boolean(d.statusReason?.trim());
    // When a writer marks a claim/option defeater status: "answered" with a statusReason AND a basisClaimId/basisChartFactId,
    // treat that basis as an inline answer (synthesized counter-defeater) rather than the basis of the objection itself.
    const isInlineAnswer =
      d.status === "answered" &&
      d.targetKind !== "defeater" &&
      Boolean(d.statusReason?.trim()) &&
      (Boolean(d.basisClaimId) || Boolean(d.basisChartFactId));

    allDefeaters.set(d.id, {
      id: d.id,
      kind: d.kind,
      targetKind: d.targetKind,
      targetId: d.targetId,
      basisClaimId: isInlineAnswer ? undefined : d.basisClaimId,
      basisChartFactId: isInlineAnswer ? undefined : d.basisChartFactId,
      notApplicable: isNotApplicable,
      inlineAnswer: isInlineAnswer,
    });

    if (isInlineAnswer) {
      const claimNonCircular =
        Boolean(d.basisClaimId && claimMap.has(d.basisClaimId)) &&
        !(
          d.targetKind === "claim" &&
          (d.basisClaimId === d.targetId ||
            premiseClosure(graph, [d.targetId]).has(d.basisClaimId!) ||
            premiseClosure(graph, [d.basisClaimId!]).has(d.targetId))
        );
      const hasValidFact = Boolean(d.basisChartFactId && chartFactIds.has(d.basisChartFactId) && !unknownFactIds.has(d.basisChartFactId));
      if (claimNonCircular || hasValidFact) {
        allDefeaters.set(`__synth:answer:${d.id}`, {
          id: `__synth:answer:${d.id}`,
          kind: "undercutting",
          targetKind: "defeater",
          targetId: d.id,
          ...(claimNonCircular ? { basisClaimId: d.basisClaimId } : {}),
          ...(hasValidFact ? { basisChartFactId: d.basisChartFactId } : {}),
        });
      }
    }
  }

  // Synthesize defeaters from conflicts
  for (const conf of graph.conflicts ?? []) {
    if (conf.resolution === "prefer_a") {
      allDefeaters.set(`__synth:conflict:${conf.id}:b`, {
        id: `__synth:conflict:${conf.id}:b`,
        kind: "rebutting",
        targetKind: "claim",
        targetId: conf.claimB,
        basisClaimId: conf.claimA,
      });
    } else if (conf.resolution === "prefer_b") {
      allDefeaters.set(`__synth:conflict:${conf.id}:a`, {
        id: `__synth:conflict:${conf.id}:a`,
        kind: "rebutting",
        targetKind: "claim",
        targetId: conf.claimA,
        basisClaimId: conf.claimB,
      });
    } else {
      allDefeaters.set(`__synth:conflict:${conf.id}:ua`, {
        id: `__synth:conflict:${conf.id}:ua`,
        kind: "undercutting",
        targetKind: "claim",
        targetId: conf.claimA,
      });
      allDefeaters.set(`__synth:conflict:${conf.id}:ub`, {
        id: `__synth:conflict:${conf.id}:ub`,
        kind: "undercutting",
        targetKind: "claim",
        targetId: conf.claimB,
      });
    }
  }

  // Synthesize undercutting defeaters for secondary-only sources.
  // Exploratory subgroup status is NOT synthesized as a hidden Check 3 undercutting defeater (it is not in get_graph_claims);
  // instead, exploratory claims are capped below "strong" directly during Check 7 strength computation.
  for (const c of graph.claims) {
    if (c.source.kind === "secondary_only") {
      allDefeaters.set(`__synth:secondary:${c.id}`, {
        id: `__synth:secondary:${c.id}`,
        kind: "undercutting",
        targetKind: "claim",
        targetId: c.id,
      });
    }
  }

  // Synthesize option-level undercutting defeaters from trialFits exclusions/mismatches
  for (const tf of graph.trialFits ?? []) {
    if (
      (tf.relation === "excluded" || tf.relation === "mismatches") &&
      (tf.severity === "hard_exclusion" || tf.severity === "extrapolation_gap")
    ) {
      allDefeaters.set(`__synth:trialfit:${tf.id}`, {
        id: `__synth:trialfit:${tf.id}`,
        kind: "undercutting",
        targetKind: "option",
        targetId: tf.optionId,
        basisChartFactId: tf.chartFactId,
      });
    }
  }

  // Build attack adjacency for grounded extension over:
  //   node key: "claim:<id>" or "defeater:<id>"
  const attackersOf = new Map<string, Set<string>>();
  const addAttack = (attackerKey: string, targetKey: string) => {
    if (!attackersOf.has(targetKey)) attackersOf.set(targetKey, new Set());
    attackersOf.get(targetKey)!.add(attackerKey);
  };

  const allNodes = new Set<string>();
  for (const c of graph.claims) {
    allNodes.add(`claim:${c.id}`);
  }
  for (const d of allDefeaters.values()) {
    if (d.notApplicable) continue;
    allNodes.add(`defeater:${d.id}`);
  }

  // Supersession attacks: newer claim rebuts older claim
  for (const sup of graph.supersessions ?? []) {
    if (claimMap.has(sup.newerClaimId) && claimMap.has(sup.olderClaimId)) {
      addAttack(`claim:${sup.newerClaimId}`, `claim:${sup.olderClaimId}`);
    }
  }

  // Defeater attacks
  for (const d of allDefeaters.values()) {
    if (d.notApplicable) continue;
    const dKey = `defeater:${d.id}`;
    if (d.targetKind === "defeater" && allDefeaters.has(d.targetId) && !allDefeaters.get(d.targetId)!.notApplicable) {
      addAttack(dKey, `defeater:${d.targetId}`);
    } else if (d.targetKind === "claim" && d.kind === "rebutting" && claimMap.has(d.targetId)) {
      addAttack(dKey, `claim:${d.targetId}`);
    }
  }

  // An explicit defeater (rebutting, undercutting, or undermining) on a claim (or its premises)
  // defeats any counter-defeater / inline answer that rests on that claim via basisClaimId.
  for (const d of allDefeaters.values()) {
    if (d.notApplicable || d.targetKind !== "defeater" || !d.basisClaimId || !claimMap.has(d.basisClaimId)) continue;
    const basisClosure = premiseClosure(graph, [d.basisClaimId]);
    for (const att of allDefeaters.values()) {
      if (!explicitIds.has(att.id) || att.notApplicable) continue;
      if (att.targetKind === "claim" && basisClosure.has(att.targetId)) {
        addAttack(`defeater:${att.id}`, `defeater:${d.id}`);
      }
    }
  }

  // Fixed-point grounded labeling
  const labels = new Map<string, NodeLabel>();

  // Pre-mark defeaters whose basisChartFactId is overridden, and answers that rest on an unknown, as OUT
  for (const d of allDefeaters.values()) {
    if (d.notApplicable) continue;
    if (d.basisChartFactId && (overriddenChartFacts.has(d.basisChartFactId) || (d.targetKind === "defeater" && unknownFactIds.has(d.basisChartFactId)))) {
      labels.set(`defeater:${d.id}`, "OUT");
    }
  }

  const maxIter = allNodes.size + 2;
  for (let i = 0; i < maxIter; i++) {
    let changed = false;
    for (const node of allNodes) {
      if (labels.has(node)) continue;

      // If this is a defeater with a basisClaimId that is OUT, the defeater loses its basis and becomes OUT
      if (node.startsWith("defeater:")) {
        const dId = node.slice("defeater:".length);
        const d = allDefeaters.get(dId);
        if (d?.basisClaimId && labels.get(`claim:${d.basisClaimId}`) === "OUT") {
          labels.set(node, "OUT");
          changed = true;
          continue;
        }
      }

      // A defeater cannot stand before the claim it rests on does, or the answer would depend on the order of the lists.
      const basisId = node.startsWith("defeater:") ? allDefeaters.get(node.slice("defeater:".length))?.basisClaimId : undefined;
      const basisHolds = !basisId || !claimMap.has(basisId) || labels.get(`claim:${basisId}`) === "IN";

      const attackers = [...(attackersOf.get(node) ?? [])];
      if (attackers.some((a) => labels.get(a) === "IN")) {
        labels.set(node, "OUT");
        changed = true;
      } else if (basisHolds && attackers.every((a) => labels.get(a) === "OUT")) {
        labels.set(node, "IN");
        changed = true;
      }
    }
    if (!changed) break;
  }

  for (const node of allNodes) {
    if (!labels.has(node)) {
      labels.set(node, "UNDEC");
      if (node.startsWith("defeater:")) {
        structuralIssues.push({
          code: "unresolved_defeater_cycle",
          nodeId: node.slice("defeater:".length),
          details: { node },
        });
      }
    }
  }

  const claimStandings: Record<string, NodeLabel> = {};
  for (const c of graph.claims) {
    claimStandings[c.id] = labels.get(`claim:${c.id}`) ?? "IN";
  }

  const defeaterStandings: Record<string, NodeLabel | "NOT_APPLICABLE"> = {};
  for (const d of explicitDefeaters) {
    const internal = allDefeaters.get(d.id);
    defeaterStandings[d.id] = internal?.notApplicable ? "NOT_APPLICABLE" : (labels.get(`defeater:${d.id}`) ?? "IN");
  }

  // Active undercutting defeaters per claim
  const claimActiveUndercutters: Record<string, string[]> = {};
  for (const c of graph.claims) claimActiveUndercutters[c.id] = [];
  for (const d of allDefeaters.values()) {
    if (d.notApplicable) continue;
    if (d.targetKind === "claim" && d.kind !== "rebutting" && labels.get(`defeater:${d.id}`) === "IN") {
      if (claimActiveUndercutters[d.targetId]) {
        claimActiveUndercutters[d.targetId].push(d.id);
      }
    }
  }

  // 5. Weakest-premise strength propagation across claim premise chains
  const premiseEdges = new Map<string, string[]>();
  for (const c of graph.claims) {
    for (const pId of c.premises ?? []) {
      if (!claimMap.has(pId)) {
        structuralIssues.push({
          code: "dangling_reference",
          nodeId: c.id,
          details: { field: "claims.premises", targetId: pId },
        });
      } else {
        premiseEdges.set(c.id, [...(premiseEdges.get(c.id) ?? []), pId]);
      }
    }
  }
  for (const cycle of detectCycles(premiseEdges)) {
    structuralIssues.push({ code: "premise_cycle", details: { cycle } });
  }

  const claimEffectiveStrengths: Record<string, EvidenceStrength> = {};
  const computeClaimStrength = (claimId: string, visiting: Set<string>): EvidenceStrength => {
    if (claimEffectiveStrengths[claimId]) return claimEffectiveStrengths[claimId];
    const c = claimMap.get(claimId);
    if (!c) return "insufficient";
    if (visiting.has(claimId)) return "weak";

    const standing = claimStandings[claimId];
    if (standing === "OUT" || supersededClaimIds.has(claimId)) {
      claimEffectiveStrengths[claimId] = "insufficient";
      return "insufficient";
    }

    // Evidence with no stated strength supports nothing until the writer grades it. A claim that only combines premises
    // may leave it out and takes the strength of its weakest premise.
    let eff: EvidenceStrength = c.strength ?? (c.premises?.length ? "strong" : "insufficient");
    if (standing === "UNDEC") eff = minStrength(eff, "weak");
    const undercutters = claimActiveUndercutters[claimId] ?? [];
    // Secondary sources and unresolved conflicts are weak evidence at best.
    if (undercutters.some((id) => id.startsWith("__synth:secondary:") || id.startsWith("__synth:conflict:"))) {
      eff = minStrength(eff, "weak");
    }
    // An exploratory subgroup cannot be "strong", stated or taken from its premises; downgrade it, but don't double-penalize
    // an already-conservative "moderate" or "weak" strength stated by the writer.
    if (c.subgroupStatus === "exploratory" && eff === "strong") {
      eff = minStrength(eff, "weak");
    }
    if (undercutters.some((id) => !id.startsWith("__synth:"))) eff = lowerOneGrade(eff);

    visiting.add(claimId);
    for (const pId of c.premises ?? []) {
      eff = minStrength(eff, computeClaimStrength(pId, visiting));
    }
    visiting.delete(claimId);

    claimEffectiveStrengths[claimId] = eff;
    return eff;
  };

  for (const c of graph.claims) {
    computeClaimStrength(c.id, new Set());
  }

  // 6. Compute deterministic standing & weakest-premise strength for each Option
  const optionStandings: Record<string, OptionStanding> = {};
  const optionsOut: Record<string, EvaluatedOption> = {};

  for (const opt of graph.options) {
    const underlying = premiseClosure(graph, opt.supportingClaimIds);
    const activeSupportingClaimIds: string[] = [];
    const supersededSupportingClaimIds: string[] = [];
    for (const cid of opt.supportingClaimIds) {
      if (!claimMap.has(cid)) {
        structuralIssues.push({
          code: "dangling_reference",
          nodeId: opt.id,
          details: { field: "options.supportingClaimIds", targetId: cid },
        });
        continue;
      }
      if (supersededClaimIds.has(cid)) {
        supersededSupportingClaimIds.push(cid);
      } else if (claimStandings[cid] === "IN") {
        activeSupportingClaimIds.push(cid);
      }
    }

    const activeRebuttingDefeaterIds: string[] = [];
    const activeUndercuttingDefeaterIds: string[] = [];

    // Option-level defeaters (explicit + synthesized trialFits)
    for (const d of allDefeaters.values()) {
      if (d.notApplicable) continue;
      if (d.targetKind !== "option" || d.targetId !== opt.id) continue;
      if (labels.get(`defeater:${d.id}`) !== "IN") continue;
      if (d.kind === "rebutting") activeRebuttingDefeaterIds.push(d.id);
      else activeUndercuttingDefeaterIds.push(d.id);
    }

    const optionUndercut = activeUndercuttingDefeaterIds.length > 0;

    // Carry undercutting defeaters from active supporting claims and from every premise under them.
    // Synthetic secondary-only labels only apply to claims actually needed by the conclusion.
    const neededIds = opt.neededClaimIds?.length ? opt.neededClaimIds : opt.supportingClaimIds;
    const neededClosure = premiseClosure(
      graph,
      neededIds.filter((cid) => activeSupportingClaimIds.includes(cid)),
    );
    for (const cid of premiseClosure(graph, activeSupportingClaimIds)) {
      for (const did of claimActiveUndercutters[cid] ?? []) {
        if (did.startsWith("__synth:secondary:") && !neededClosure.has(cid)) {
          continue;
        }
        if (!activeUndercuttingDefeaterIds.includes(did)) {
          activeUndercuttingDefeaterIds.push(did);
        }
      }
    }

    const standingDefeaterIds = [...allDefeaters.values()]
      .filter((d) => explicitIds.has(d.id) && !d.notApplicable && labels.get(`defeater:${d.id}`) === "IN")
      .filter((d) => (d.targetKind === "option" && d.targetId === opt.id) || (d.targetKind === "claim" && underlying.has(d.targetId)))
      .map((d) => d.id);

    // Safety gates on this option
    const failedGateIds: string[] = [];
    const blockingGateIds: string[] = [];
    for (const g of gatesByOption.get(opt.id) ?? []) {
      const gs = gateStates[g.id];
      if (gs.computedStatus === "failed" || (g.gateKind === "contraindication" && gs.computedStatus === "open")) {
        failedGateIds.push(g.id);
        activeRebuttingDefeaterIds.push(`__gate:${g.id}`);
      } else if (
        (gs.computedStatus === "open" || gs.computedStatus === "blocked") &&
        (g.gateKind === "before_first_dose_test" || g.gateKind === "drug_interaction")
      ) {
        blockingGateIds.push(g.id);
      }
    }

    // Blocking pivots affecting this option
    const blockingPivotIds: string[] = [];
    for (const pv of graph.pivots ?? []) {
      if (pv.changesPreferredOption === false) continue;
      if (pv.blocksImmediateStart && pv.affectedOptionIds.includes(opt.id)) {
        blockingPivotIds.push(pv.id);
      }
    }

    // Standing
    const allSupportLost = opt.supportingClaimIds.length > 0 && activeSupportingClaimIds.length === 0;
    const hasActiveOpposing = (opt.opposingClaimIds ?? []).some((cid) => claimStandings[cid] === "IN");
    let standing: OptionStanding;
    if (activeRebuttingDefeaterIds.length > 0 || allSupportLost || (opt.supportingClaimIds.length === 0 && hasActiveOpposing)) {
      standing = "defeated";
    } else if (blockingGateIds.length > 0 || blockingPivotIds.length > 0) {
      standing = "blocked_pending_pivot";
    } else if (activeUndercuttingDefeaterIds.length > 0 || activeSupportingClaimIds.length === 0) {
      standing = "caveated";
    } else {
      standing = "supported";
    }

    // Weakest needed premise strength.
    // A failed safety gate blocks/defeats the option in Check 5, but does not erase the underlying premise strength
    // of a held option (e.g. hold_pending_pivot while awaiting a surgical healing window).
    const hasNonGateRebuttingDefeater = activeRebuttingDefeaterIds.some((id) => !id.startsWith("__gate:"));
    const evidenceDefeated =
      hasNonGateRebuttingDefeater || allSupportLost || (opt.supportingClaimIds.length === 0 && hasActiveOpposing);
    let weakest: EvidenceStrength;
    if (evidenceDefeated || neededIds.length === 0 || activeSupportingClaimIds.length === 0) {
      weakest = "insufficient";
    } else {
      weakest = "strong";
      for (const cid of neededIds) {
        weakest = minStrength(weakest, claimEffectiveStrengths[cid] ?? "insufficient");
      }
      // Limits on claims are already in their strengths. A limit on the option itself costs one grade here.
      if (optionUndercut) weakest = lowerOneGrade(weakest);
    }

    // An unqualified "recommended" is at least a moderate conclusion, whatever label is attached to it.
    let effectiveConclusionStrength = opt.conclusionStrength ?? verdictImpliedStrength(opt.declaredVerdict);
    if (opt.declaredVerdict === "recommended" && STRENGTH_RANK[effectiveConclusionStrength] < STRENGTH_RANK.moderate) {
      effectiveConclusionStrength = "moderate";
    }

    optionStandings[opt.id] = standing;
    optionsOut[opt.id] = {
      id: opt.id,
      label: opt.label,
      declaredVerdict: opt.declaredVerdict,
      standing,
      weakestPremiseStrength: weakest,
      effectiveConclusionStrength,
      activeSupportingClaimIds,
      supersededSupportingClaimIds,
      activeRebuttingDefeaterIds,
      activeUndercuttingDefeaterIds,
      standingDefeaterIds,
      failedGateIds,
      blockingGateIds,
      blockingPivotIds,
    };
  }

  return {
    overriddenChartFactIds: [...overriddenChartFacts],
    supersededClaimIds: [...supersededClaimIds],
    claimStandings,
    claimEffectiveStrengths,
    claimActiveUndercutters,
    defeaterStandings,
    gateStates,
    optionStandings,
    options: optionsOut,
    structuralIssues,
  };
}

export interface PivotSimulationResult {
  baseStandings: Record<string, OptionStanding>;
  simulatedStandings: Record<string, OptionStanding>;
  flips: Array<{ optionId: string; before: OptionStanding; after: OptionStanding }>;
  pivotBranches: Array<{ pivotId: string; outcome: "positive" | "negative"; branch?: string; affectedOptionIds: string[] }>;
  evaluation: GraphEvaluation;
}

/** Deterministic, non-mutating what-if simulation over pivots, gates, and defeaters. */
export function simulateArgumentGraph(
  baseGraph: ArgumentGraphInput,
  input: Pick<EvaluateGraphInput, "assumePivots" | "resolveGates" | "resolveDefeaters">,
): PivotSimulationResult {
  const baseEval = evaluateArgumentGraph(baseGraph);
  const assumed = input.assumePivots ?? {};
  const resolvedGates = new Set(input.resolveGates ?? []);
  const resolvedDefeaters = new Set(input.resolveDefeaters ?? []);

  const pivotBranches: PivotSimulationResult["pivotBranches"] = [];
  const nextPivots = (baseGraph.pivots ?? []).map((pv) => {
    const outcome = assumed[pv.id];
    if (!outcome) return pv;
    pivotBranches.push({
      pivotId: pv.id,
      outcome,
      branch: outcome === "positive" ? pv.ifPositive : pv.ifNegative,
      affectedOptionIds: pv.affectedOptionIds,
    });
    return { ...pv, blocksImmediateStart: false };
  });

  const nextGates = (baseGraph.safetyGates ?? []).map((g) => {
    if (!resolvedGates.has(g.id)) return g;
    return { ...g, status: "passed" as const };
  });

  const nextDefeaters: DefeaterNode[] = (baseGraph.defeaters ?? []).map((d) => {
    if (!resolvedDefeaters.has(d.id)) return d;
    return { ...d, status: "not_applicable" as const, statusReason: "Resolved in what-if simulation" };
  });

  const simGraph: ArgumentGraphInput = {
    ...baseGraph,
    pivots: nextPivots,
    safetyGates: nextGates,
    defeaters: nextDefeaters,
  };

  const simEval = evaluateArgumentGraph(simGraph);
  const flips: PivotSimulationResult["flips"] = [];
  for (const opt of baseGraph.options) {
    const before = baseEval.optionStandings[opt.id];
    const after = simEval.optionStandings[opt.id];
    if (before !== after) {
      flips.push({ optionId: opt.id, before, after });
    }
  }

  return {
    baseStandings: baseEval.optionStandings,
    simulatedStandings: simEval.optionStandings,
    flips,
    pivotBranches,
    evaluation: simEval,
  };
}
