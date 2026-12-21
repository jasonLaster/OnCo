/**
 * Shared Convex siteContent loader for hand-written decision tools (`decision-tool/<id>`).
 * Reconstructs `DecisionTool.decide()` directly from the materialized `logic.table` lookup table.
 */
import { siteContentData } from "@/lib/convex-site";
import { answerIndex, type Answers, type ClientTool, type DecisionTool } from "@/lib/decision-tool-core";

export function loadHandDecisionTool(id: string): DecisionTool {
  const raw = siteContentData<ClientTool>(`decision-tool/${id}`);
  if (raw.logic.kind !== "table") {
    throw new Error(`decision-tool/${id}: expected table logic in Convex siteContent`);
  }
  const { logic, compiled: _compiled, ...rest } = raw;
  const cardIds = rest.cards.map((c) => c.id);
  const tool: DecisionTool = {
    ...rest,
    decide(answers: Answers): string[] {
      const idx = answerIndex(tool, answers);
      if (idx === undefined) return [];
      const row = logic.rows[logic.table[idx]];
      return row ? row.map((i) => cardIds[i]) : [];
    },
  };
  return tool;
}

/** Extracts `"<key>: <text>"` quoted standard-of-care rows directly from a tool's card quotes. */
export function extractQuotedRows(tool: DecisionTool, keys: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of keys) {
    const prefix = `${key}: `;
    let found: string | undefined;
    for (const card of tool.cards) {
      for (const q of card.quotes) {
        if (q.text.startsWith(prefix)) {
          found = q.text.slice(prefix.length);
          break;
        }
      }
      if (found !== undefined) break;
    }
    if (found === undefined) {
      throw new Error(`${tool.id}: missing quoted row "${key}" in Convex siteContent cards`);
    }
    out[key] = found;
  }
  return out;
}
