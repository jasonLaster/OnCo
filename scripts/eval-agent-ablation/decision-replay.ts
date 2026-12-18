/** Recompute criteria on immutable answers. No tool calls or new predictions. */
import { z } from "zod";
import { connection, restore, rpc } from "../evals/store";
import { query } from "../evals/sync";
import type { Run } from "../evals/model";
import { arms } from "./mcp-server";
import { models } from "./models";
import { decisions } from "./decisions";
import { decisionPrompt, scoreDecision } from "./decision-grader";
import { summarizeRun } from "./grader";

const archived = z.object({
  set: z.literal("decisions"), model: z.enum(models),
  revision: z.string().regex(/^[a-f0-9]{40}$/),
  planned: z.number().int(),
  results: z.array(z.object({
    model: z.string(), modelIds: z.array(z.string()).optional(), arm: z.enum(arms), id: z.string(), question: z.string(),
    result: z.string().min(1), error: z.undefined().optional(),
    responseSizes: z.array(z.object({ resultBytes: z.number().int().nonnegative(), originalBytes: z.number().int().nonnegative().optional() })).optional(),
    toolNames: z.array(z.string()).optional(), graphCalls: z.number().int().nonnegative().optional(),
    toolCalls: z.number().int().nonnegative(), toolErrors: z.number().int().nonnegative(),
    duration_ms: z.number().nonnegative(),
  })),
});

export function replayDecisions(run: Run, raw: unknown) {
  if (run.suite !== "agent-ablation" || run.mode !== "Decision scenarios" || run.status !== "complete" ||
    run.exclusion || run.dirty !== false || run.exit !== 0 || !run.inputs || !run.commit || !run.report ||
    run.cases !== decisions.length * arms.length) throw Error("Select one full, clean decision run without invocation errors");
  const parsed = archived.safeParse(raw);
  if (!parsed.success) throw Error("Invalid decision report");
  const data = parsed.data;
  if (data.revision !== run.commit || run.variant?.toLowerCase() !== data.model || data.planned !== run.cases ||
      data.results.length !== run.cases) throw Error("Decision run metadata mismatch");
  const seen = new Set<string>();
  const results = data.results.map(row => {
    const key = row.arm + "/" + row.id;
    const t = decisions.find(item => item.id === row.id);
    if (!t || seen.has(key) || row.model !== data.model || row.question !== decisionPrompt(t)) {
      throw Error("Decision matrix is incomplete or the question changed");
    }
    seen.add(key);
    return { ...row, title: t.title, category: t.category, requireSource: !!t.requireSource, grade: scoreDecision(t, row.result) };
  });
  return { ...data, results, summary: summarizeRun(results), replayOf: run.key,
    originalInputs: run.inputs, citationPolicy: "scenario-sources" };
}

export async function fromRun(key: string) {
  const config = connection();
  if (!config || !/^[a-f0-9]{64}$/.test(key)) throw Error("Supply a configured archive and a decision run key");
  const data = await query<{run: Run} | null>(config, "detail", { key, page: 0 });
  if (data?.run.suite !== "agent-ablation" || !data.run.report || data.run.exclusion) throw Error("No available agent report");
  return replayDecisions(data.run, await restore(rpc(config), data.run.report));
}
