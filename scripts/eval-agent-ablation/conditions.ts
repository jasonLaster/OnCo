import { readFileSync } from "node:fs";
import { arms, graphOnly, writesDraft, type Arm } from "./mcp-server";

// Retain the fifth key for reading old reports. New runs always include the skill in Graph.
export const conditions = [...arms, "guided-graph"] as const;
export type Condition = typeof conditions[number];
export const permission = (condition: Condition): Arm => condition === "guided-graph" ? "full-graph" : condition;

export function isEvidenceSet(set: unknown) {
  return set === "reversal" || set === "complex" || set === "holdout" || set === "charts" || set === "evidence" || set === "research" || set === "briefs" || set === "transfer" || set === "plans" || set === "judgment" || set === "pathways";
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
// The writable benchmark uses the shipped skill verbatim. Strip only the
// drafting section for the historical read-only control.
const writingSection = "\n\n## Build a session graph while answering";

export function systemPrompt(condition: Condition, limit?: number, writable = false) {
  const base = limit === undefined ? instruction : instruction +
    " You have at most " + limit + " evidence tool calls in total if tools are available. Every request counts, including parallel, empty or rejected requests. Stop earlier if the evidence is sufficient.";
  if (permission(condition) !== "full-graph") return base;
  if (!guide) {
    const file = new URL("../../.claude/skills/use-onco-graph/SKILL.md", import.meta.url);
    const body = readFileSync(file, "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();
    if (!body.startsWith("# ") || !body.includes(writingSection)) throw Error("Invalid graph skill");
    guide = body;
  }
  return base + "\n\n" + (writable ? guide : guide.split(writingSection)[0]);
}

type Call = {
  tool: string; isError: boolean; found: boolean; args?: Record<string, unknown>; blocked?: boolean;
  resultBytes: number; originalBytes?: number; readIds?: string[]; seenIds?: string[]; requestedIds?: string[];
  draftRead?: boolean;
  matches?: { id: string; kind: string; statement: string }[] | { pmid: string; title: string; year?: number }[];
};
const TARGET_KEYS = ["claimId", "modelId", "cohortId", "entityId", "resultId", "pmid", "sliceId", "kind", "view", "query", "q", "id"] as const;
function pickTarget({ args, tool }: Call) {
  if (!args || typeof args !== "object") return undefined;
  const search = tool === "search_claims" || tool === "search_papers";
  const out: Record<string, string | number> = {};
  if (search && typeof args.limit === "number") out.limit = args.limit;
  const keys = tool === "search_claims" ? ["query", "kind", "drug", "cancer"]
    : tool === "search_papers" ? ["query"] : TARGET_KEYS;
  for (const key of keys) {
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
    // Identifiers shown by search replies: leads, never reads. Absent when no search showed one.
    ...(calls.some(c => c.seenIds?.length) && { seenIds: calls.map(c => c.seenIds ?? []) }),
    // Identifiers the model itself requested (PMID argument, or the paper or trial entity it opened). The only ones the grader allows.
    ...(calls.some(c => c.requestedIds?.length) && { requestedIds: calls.map(c => c.requestedIds ?? []) }),
    responseSizes: calls.map(({ resultBytes, originalBytes }) => ({ resultBytes, originalBytes })),
    toolTrace: calls.map(c => ({
      tool: c.tool,
      found: c.found,
      isError: c.isError,
      ...(c.blocked ? { blocked: true } : {}),
      target: pickTarget(c),
      ...(c.draftRead && { draftRead: true }),
      ...(writesDraft(c.tool) && c.found && !c.isError ? { draft: c.args } : {}),
      ...((c.tool === "search_claims" || c.tool === "search_papers") && c.matches && !c.isError ? { matches: c.matches } : {}),
      ...(c.readIds?.length ? { readIds: c.readIds } : {}),
      ...(c.seenIds?.length ? { seenIds: c.seenIds } : {}),
      ...(c.requestedIds?.length ? { requestedIds: c.requestedIds } : {}),
      resultBytes: c.resultBytes,
    })),
    toolCalls: calls.length, toolErrors: calls.filter(c => c.isError).length,
    emptyLookups: calls.filter(c => !c.isError && !c.found).length,
    graphCalls: graph ? calls.filter(c => graphOnly(c.tool)).length : undefined,
    graphReads: graph ? reads.length : undefined,
  };
}
