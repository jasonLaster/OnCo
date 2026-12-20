import { createHash } from "node:crypto";
import { z } from "zod";
import { connection, restore, rpc } from "../evals/store";
import { query } from "../evals/sync";
import type { Run } from "../evals/model";
import { chartPrompt } from "./charts";
import { systemPrompt } from "./conditions";
import { reversals, selectedQuestion } from "./reversal";

const report = z.object({
  set: z.literal("reversal"), model: z.literal("neon-medium"), sessionKind: z.literal("eval"),
  sessionGraph: z.literal(false).optional(), replayOf: z.undefined().optional(), revision: z.string(),
  results: z.array(z.object({
    id: z.string(), arm: z.enum(["entities", "full-graph", "bare", "paper-rag"]),
    question: z.string(), result: z.string(), systemHash: z.string(), error: z.undefined().optional(),
    modelIds: z.tuple([z.literal("gemini-4-neon-medium")]),
    fork: z.object({ ask: z.string(), matched: z.boolean(), branches: z.array(z.unknown()) }),
  })),
});

export function undisclosed(raw: unknown, commit: string) {
  const data = report.parse(raw);
  if (data.revision !== commit) throw Error("Control revision mismatch");
  const answers = new Map<string, string>();
  for (const row of data.results) {
    if (row.fork.matched || row.fork.branches.length || !row.fork.ask) continue;
    const key = row.arm + "/" + row.id;
    const chart = reversals.find(c => c.id === row.id);
    const prefix = "## Before disclosure\n\n";
    const answer = row.result.slice(prefix.length);
    if (!chart || row.question !== chartPrompt(chart) || !row.result.startsWith(prefix) ||
      row.systemHash !== createHash("sha256").update(systemPrompt(row.arm)).digest("hex") ||
      row.fork.ask !== selectedQuestion(answer) || answers.has(key)) throw Error("Control prompt or question changed");
    answers.set(key, answer);
  }
  return answers;
}

export async function blockedAnswers(key: string) {
  const config = connection();
  if (!config || !/^[a-f0-9]{64}$/.test(key)) throw Error("Supply an archived control run");
  const { run } = await query<{ run?: Run }>(config, "detail", {key, page: 0}) ?? {};
  if (run?.suite !== "agent-ablation" || run.status !== "complete" || run.dirty !== false ||
    run.exclusion || !run.report || !run.commit) throw Error("Expected a clean completed run");
  return undisclosed(await restore(rpc(config), run.report), run.commit);
}
