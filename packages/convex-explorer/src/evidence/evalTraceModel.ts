import type { InspectedArm, InspectedToolStep } from "../EvalRunPage";
import { graphLinksForCase } from "../evalGraphLinks";

export type GraphTraceParams = {
  runKey: string;
  caseId: string;
  arm?: string;
  step?: number;
};

export function parseGraphTraceParams(params: URLSearchParams): GraphTraceParams | null {
  const runKey = params.get("run")?.trim() || "";
  const caseId = params.get("case")?.trim() || "";
  if (!runKey || !caseId) return null;
  const arm = params.get("arm")?.trim() || undefined;
  const rawStep = Number(params.get("step"));
  const step = Number.isInteger(rawStep) && rawStep > 0 ? rawStep : undefined;
  return { runKey, caseId, arm, step };
}

/** Resolves a single eval tool step to an Atlas `/graph` node key (`claim:`, `decision:`, `entity:`). */
export function stepToAtlasNodeKey(
  step: InspectedToolStep,
  fallbackSliceId?: string,
  fallbackDecisionId?: string,
): string | undefined {
  const t = step.target;
  if (step.draftRead) return undefined;
  if (t?.claimId) {
    const slice = t.sliceId || fallbackSliceId;
    return slice ? `claim:${slice}/${t.claimId}` : `claim:${t.claimId}`;
  }
  if (step.tool === "evaluate_decision") {
    const slice = t?.sliceId || fallbackSliceId;
    const model = t?.modelId || fallbackDecisionId;
    if (slice && model) return `decision:${slice}/${model}`;
    if (model) return `decision:${model}`;
  }
  if (t?.sliceId && t?.modelId) {
    return `decision:${t.sliceId}/${t.modelId}`;
  }
  if (t?.pmid) {
    return `entity:${t.pmid.replace(/^PMID\s*/i, "").trim()}`;
  }
  if (t?.entityId) {
    return `entity:${t.entityId.trim()}`;
  }
  if (step.readIds.length > 0 && (step.tool === "get_paper_results" || step.tool === "read_paper" || step.tool === "get_entity" || step.tool === "get_supersession" || step.tool === "get_cohort")) {
    const first = step.readIds[0]!.replace(/^PMID\s*/i, "").trim();
    if (first) return `entity:${first}`;
  }
  return undefined;
}

/** Chooses the best initial `/graph` slice and node for an eval case + arm trace. */
export function initialGraphTargetForCase(
  caseId: string,
  steps?: InspectedToolStep[],
  category?: string,
): { sliceId?: string; nodeKey?: string } {
  const ref = graphLinksForCase(caseId, category);
  if (ref) {
    return {
      sliceId: ref.sliceId,
      nodeKey: `decision:${ref.sliceId}/${ref.decisionId}`,
    };
  }
  for (const s of steps ?? []) {
    const key = stepToAtlasNodeKey(s);
    if (key) {
      const sliceId = s.target?.sliceId;
      return { sliceId, nodeKey: key };
    }
  }
  return {};
}

/** Builds a canonical `/graph` URL that opens the wired Graph UI with the eval trace dock attached. */
export function graphTraceHref(opts: {
  runKey: string;
  caseId: string;
  arm?: string;
  sliceId?: string;
  nodeKey?: string;
  step?: number;
}): string {
  const base = opts.sliceId ? `/graph/${encodeURIComponent(opts.sliceId)}` : "/graph";
  const q = new URLSearchParams();
  if (opts.nodeKey) q.set("node", opts.nodeKey);
  q.set("run", opts.runKey);
  q.set("case", opts.caseId);
  if (opts.arm) q.set("arm", opts.arm);
  if (opts.step && opts.step > 0) q.set("step", String(opts.step));
  return `${base}?${q.toString()}`;
}

/** Returns a set of normalized identifiers (claimId, entityId/PMID, modelId) touched by a trace arm. */
export function collectTraceRecordIds(steps?: InspectedToolStep[]): Set<string> {
  const ids = new Set<string>();
  for (const s of steps ?? []) {
    if (s.target?.claimId) ids.add(s.target.claimId);
    if (s.target?.modelId) ids.add(s.target.modelId);
    if (s.target?.entityId) ids.add(s.target.entityId);
    if (s.target?.pmid) ids.add(s.target.pmid.replace(/^PMID\s*/i, "").trim());
    for (const rid of s.readIds ?? []) {
      const clean = rid.replace(/^PMID\s*/i, "").trim();
      if (clean) ids.add(clean);
    }
  }
  return ids;
}

/** Checks whether an Atlas node key (e.g. `claim:colon-adjuvant/foo` or `entity:29611518`) was touched in the trace. */
export function isAtlasKeyInTrace(nodeKey: string, traceIds: Set<string>, pmid?: string): boolean {
  if (!traceIds.size) return false;
  if (pmid && traceIds.has(pmid)) return true;
  const colon = nodeKey.indexOf(":");
  const rest = colon >= 0 ? nodeKey.slice(colon + 1) : nodeKey;
  if (traceIds.has(rest)) return true;
  const lastSlash = rest.lastIndexOf("/");
  if (lastSlash >= 0 && traceIds.has(rest.slice(lastSlash + 1))) return true;
  const firstSlash = rest.indexOf("/");
  if (firstSlash > 0 && traceIds.has(rest.slice(0, firstSlash))) return true;
  return false;
}

export function pickDefaultTraceArm(arms: InspectedArm[], requestedArm?: string): InspectedArm | undefined {
  if (requestedArm) {
    const exact = arms.find(a => a.arm === requestedArm);
    if (exact) return exact;
  }
  return (
    arms.find(a => a.arm === "guided-graph") ??
    arms.find(a => a.arm === "read-graph") ??
    arms.find(a => a.arm === "full-graph") ??
    arms.find(a => (a.telemetry.toolSteps?.length ?? 0) > 0) ??
    arms[0]
  );
}

export function isGraphArm(arm: string, steps?: InspectedToolStep[]): boolean {
  if (arm === "guided-graph" || arm === "read-graph" || arm === "full-graph") return true;
  return (steps ?? []).some(
    s =>
      s.tool === "search_claims" ||
      s.tool === "get_claim" ||
      s.tool === "evaluate_decision" ||
      s.tool === "create_claim" ||
      s.tool === "create_decision" ||
      s.tool === "get_cohort" ||
      s.tool === "get_supersession",
  );
}
