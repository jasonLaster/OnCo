import { readFileSync } from "node:fs";
import { arms, graphOnly, writesDraft, type Arm } from "./mcp-server";

// Retain the fifth key for reading old reports. New runs always include the skill in Graph.
export const conditions = [...arms, "guided-graph"] as const;
export type Condition = typeof conditions[number];
export const permission = (condition: Condition): Arm => condition === "guided-graph" ? "full-graph" : condition;

export function isEvidenceSet(set: unknown) {
  return set === "complex" || set === "holdout" || set === "charts" || set === "evidence" || set === "research" || set === "briefs" || set === "transfer" || set === "plans" || set === "judgment" || set === "pathways";
}

export function available(_set: string) {
  return arms;
}

// Older command lines can specify either spelling, or both. Schedule one graph answer.
export function selectedArms(names: Condition[]) {
  return [...new Set(names.map(permission))];
}

// Rotate the first condition so the guided run is not always scheduled last.
// The CLI sessions remain independent and never share a transcript.
export function schedule<T>(tasks: T[], selected: Condition[], rotate: boolean) {
  return tasks.flatMap((task, index) => selected.map((_, i) =>
    ({ task, arm: selected[(i + (rotate ? index : 0)) % selected.length] })));
}

const instruction = "Answer the research question concisely in English. Use the provided evidence tools if available to verify your answer. Distinguish evidence from inference and state uncertainty. Cite only identifiers you can verify. Use PMID or NCT prefixes. Never guess.";
let guide: string | undefined;
// Fixed before the open research run. The named-study pilot completed
// 23 of 32 graph sessions within eight calls. Keep an unrestricted control.
export const researchLimit = 8;
// This instruction applies only to the writable condition. Keep the shared
// research guide identical across conditions so the control stays comparable.
const sessionGuide = `## Start with a provisional decision, then investigate what could change it

1. Before broad research, make one focused search_claims call and open one or two relevant claims with get_claim. As soon as you have a grounded premise, use create_claim for a tentative inference. In limitation, pose a specific unresolved question whose answer could reverse the choice. Immediately use create_decision to compare two plausible options with this draft. Reconcile apparently conflicting chart entries explicitly, including what each finding applies to. In patientQuestions record the most important missing patient facts separately from evidence gaps. For each, name whom to ask, the concrete question, and how different answers change the choice. Omit questions the chart already answers. Call evaluate_decision with the new modelId alone. Aim to complete this first comparison within eight tool calls. If the evidence cannot support a draft, keep the uncertainty explicit and never invent a premise.
2. Use the weakest assumption or strongest objection in that comparison to direct the next lookup. Search for counterevidence. Open a new source claim with get_claim, check its underlying paper or protocol when available, and test applicability against the original chart. Look for evidence that could change which option you favour. Stop when the key uncertainty is resolved or the available sources run out.
3. Revisit the same choice. Use create_claim with a fresh draft- ID to state what changed or held up, citing the newly opened premises and recording any remaining limitation. Read it back with get_claim. Create a revised decision under a new draft- modelId with the updated arguments for and against. Set revises to the first modelId to carry forward open patientQuestions and add only new ones. Use evaluate_decision on that revision before answering. Keep the earlier version intact. Before answering, recheck the chart against the returned patientQuestions. Research cannot settle an individual unknown. Explain how conflicting findings fit together, what to ask the team or patient next, and what turns on the answer. If a gap remains, explain what would settle it.

Respect any total tool allowance. Prioritize checking sources over completing a draft. Drafts are unreviewed reasoning. They cannot establish independent evidence, eligibility or safety. Cite only underlying publications and omit internal IDs and workflow details from the answer.`;

export function systemPrompt(condition: Condition, limit?: number, writable = false) {
  const base = limit === undefined ? instruction : instruction +
    " You have at most " + limit + " evidence tool calls in total if tools are available. Every request counts, including parallel, empty or rejected requests. Stop earlier if the evidence is sufficient.";
  if (permission(condition) !== "full-graph") return base;
  if (!guide) {
    const file = new URL("../../.claude/skills/use-onco-graph/SKILL.md", import.meta.url);
    const body = readFileSync(file, "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();
    if (!body.startsWith("# ")) throw Error("Invalid graph skill");
    guide = body;
  }
  return base + "\n\n" + guide + (writable ? "\n\n" + sessionGuide : "");
}

type Call = {
  tool: string; isError: boolean; found: boolean; args?: Record<string, unknown>; blocked?: boolean;
  resultBytes: number; originalBytes?: number; readIds?: string[];
  draftRead?: boolean;
  matches?: { id: string; kind: string; statement: string }[];
};
const TARGET_KEYS = ["claimId", "modelId", "cohortId", "entityId", "resultId", "pmid", "sliceId", "kind", "view", "query", "q", "id"] as const;
function pickTarget({ args, tool }: Call) {
  if (!args || typeof args !== "object") return undefined;
  const search = tool === "search_claims";
  const out: Record<string, string | number> = {};
  if (search && typeof args.limit === "number") out.limit = args.limit;
  for (const key of search ? ["query", "kind", "drug", "cancer"] : TARGET_KEYS) {
    const val = args[key];
    if (typeof val === "string" && val.trim()) {
      out[key === "q" ? "query" : key] = val.trim().slice(0, search ? 500 : 180);
    }
  }
  return Object.keys(out).length ? out : undefined;
}
export function toolAudit(condition: Condition, calls: Call[]) {
  const graph = permission(condition) === "full-graph";
  // Search hits, empty pages, schema inspection and rejected situations are
  // not evidence reads. This is a diagnostic, never an input to grading.
  const reads = calls.filter(c => c.found && !c.isError && graphOnly(c.tool) && c.tool !== "search_claims" && !writesDraft(c.tool) && !c.draftRead &&
    (c.tool !== "evaluate_decision" || !!c.args?.patientSituation));
  return {
    blockedCalls: calls.filter(c => c.blocked).length,
    toolNames: calls.map(c => c.tool),
    ...(calls.every(c => Array.isArray(c.readIds)) && { readIds: calls.map(c => c.readIds!) }),
    responseSizes: calls.map(({ resultBytes, originalBytes }) => ({ resultBytes, originalBytes })),
    toolTrace: calls.map(c => ({
      tool: c.tool,
      found: c.found,
      isError: c.isError,
      ...(c.blocked ? { blocked: true } : {}),
      target: pickTarget(c),
      ...(c.draftRead && { draftRead: true }),
      ...(writesDraft(c.tool) && c.found && !c.isError ? { draft: c.args } : {}),
      ...(c.tool === "search_claims" && c.matches && !c.isError ? { matches: c.matches } : {}),
      ...(c.readIds?.length ? { readIds: c.readIds } : {}),
      resultBytes: c.resultBytes,
    })),
    toolCalls: calls.length, toolErrors: calls.filter(c => c.isError).length,
    emptyLookups: calls.filter(c => !c.isError && !c.found).length,
    graphCalls: graph ? calls.filter(c => graphOnly(c.tool)).length : undefined,
    graphReads: graph ? reads.length : undefined,
  };
}
