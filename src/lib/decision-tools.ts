import { gallbladderPolypTool } from "@/data/decision-tools/gallbladder-polyp";
import { incidentalGallbladderCancerTool } from "@/data/decision-tools/incidental-gallbladder-cancer";
import { tnbcAfterChemotherapyTool } from "@/data/decision-tools/tnbc-after-chemotherapy";
import { pancreaticFirstTreatmentTool } from "@/data/decision-tools/pancreatic-first-treatment";
import { colorectalAdjuvantChemotherapyTool } from "@/data/decision-tools/colorectal-adjuvant-chemotherapy";
import { lungEarlyStageTool } from "@/data/decision-tools/lung-early-stage";
import { prostateLocalisedTool } from "@/data/decision-tools/prostate-localised";
import { breastSurgeryChoiceTool } from "@/data/decision-tools/breast-surgery-choice";
import { bccLowRiskTreatmentTool } from "@/data/decision-tools/bcc-low-risk-treatment";

import { COMPILED_DECISION_TOOLS, COMPILED_MODEL_IDS, compiledToolConfig } from "@/lib/compiled-decision-tools";
import { answerIndex, enumerateAnswers, type Answers, type ClientTool, type DecisionTool } from "@/lib/decision-tool-core";

export * from "@/lib/decision-tool-core";

/**
 * Decision aids (/tools/<id>/): a handful of questions, and for the answers given, the statements that apply, quoted
 * word for word with the page they were read from. Two kinds, one shape (`DecisionTool` in decision-tool-core.ts):
 *
 *  - Hand-written aids, in src/data/decision-tools/<id>.ts: every card quotes a guideline, and a small pure function
 *    maps a complete set of answers to the cards in order. Nothing is inferred beyond that mapping; where a guideline
 *    is silent the card says so and points at the multidisciplinary team.
 *  - Aids compiled from a decision model in the argument graph (src/lib/compiled-decision-tools.ts): each card is one
 *    of the model's options, quoting the cited papers, and the mapping is the model's eligibility rule.
 *
 * This module is the registry and is server-only, because the compiled aids reach the argument graph. The interactive
 * view imports decision-tool-core.ts and receives `clientTool(tool)` and the card evidence as props. The cancer,
 * subtype and term pages named in `entityIds` show a pill to an aid; the sitemap and the mobile audit pick the routes
 * up from here. Tests (src/lib/decision-tools.test.ts) walk every combination of answers and check that every quote has
 * an https URL and every card is reachable.
 */

/** Every hand-written aid, served or superseded. */
export const HAND_WRITTEN_DECISION_TOOLS: DecisionTool[] = [gallbladderPolypTool, incidentalGallbladderCancerTool, tnbcAfterChemotherapyTool, pancreaticFirstTreatmentTool, colorectalAdjuvantChemotherapyTool, lungEarlyStageTool, prostateLocalisedTool, breastSurgeryChoiceTool, bccLowRiskTreatmentTool];

export { COMPILED_DECISION_TOOLS };

/**
 * The compiled aids that are served. A config marked `status: "shadow"` is compiled and tested against the hand-written
 * aid of the same id but never served in its place. Read from the configs, so listing the aids never builds the graph;
 * a compiled aid's id is already its config's `toolId` when it has one (src/lib/compiled-decision-tools.ts).
 */
const SERVED_COMPILED_DECISION_TOOLS: DecisionTool[] = COMPILED_DECISION_TOOLS.filter((_, i) => compiledToolConfig(COMPILED_MODEL_IDS[i])?.status !== "shadow");
const servedCompiled = new Map(SERVED_COMPILED_DECISION_TOOLS.map((t) => [t.id, t]));
const handWrittenIds = new Set(HAND_WRITTEN_DECISION_TOOLS.map((t) => t.id));

/**
 * Hand-written aids superseded by a served compiled aid of the same id. They are kept as the reference the compiled aid
 * was proved equal to (src/data/decision-tools/<id>.test.ts and src/lib/reasoning/decision-compiler-batch2.test.ts),
 * and are not served.
 */
export const REFERENCE_DECISION_TOOLS: DecisionTool[] = HAND_WRITTEN_DECISION_TOOLS.filter((t) => servedCompiled.has(t.id));

/** The hand-written aids still served: those no compiled aid has replaced. */
export const CLASSIC_DECISION_TOOLS: DecisionTool[] = HAND_WRITTEN_DECISION_TOOLS.filter((t) => !servedCompiled.has(t.id));

/**
 * Every hand-written aid's id, each as a reader gets it now: the hand-written aid, or the compiled aid served in its
 * place, in the hand-written order. The safety audit, the model differential and Eval v3 walk these, so replacing an
 * aid never drops its answer vectors from them (src/lib/reasoning/eval-v4-tool-safety.ts, tool-differential.ts).
 */
export const AUDITED_DECISION_TOOLS: DecisionTool[] = HAND_WRITTEN_DECISION_TOOLS.map((t) => servedCompiled.get(t.id) ?? t);

/**
 * Every aid served, in the order /tools/ lists them: the hand-written aids, each in its own place whether served as
 * written or replaced by its compiled aid, then the compiled aids that replace none.
 */
export const DECISION_TOOLS: DecisionTool[] = [...AUDITED_DECISION_TOOLS, ...SERVED_COMPILED_DECISION_TOOLS.filter((t) => !handWrittenIds.has(t.id))];

/** Whether the aid served under this id is compiled from a decision model. Read from the registry, never the graph. */
export const isCompiledTool = (t: Pick<DecisionTool, "id">) => servedCompiled.has(t.id);

export function toolById(id: string): DecisionTool | undefined {
  return DECISION_TOOLS.find((t) => t.id === id);
}

/** Tools that name this record (cancer, subtype or term) among the pages they belong to. */
export function toolsFor(entityId: string): DecisionTool[] {
  return DECISION_TOOLS.filter((t) => t.entityIds.includes(entityId));
}

/**
 * A tool as plain JSON for the interactive view. A hand-written tool's `decide` is run for every complete set of
 * answers and each distinct result stored once; a compiled tool sends its eligibility program, which is smaller than
 * its table and computes the same cards (src/lib/reasoning/decision-compiler.test.ts).
 */
export function clientTool(tool: DecisionTool): ClientTool {
  const { decide: _decide, compiled, ...rest } = tool;
  void _decide;
  const base = { ...rest, cards: tool.cards, sources: tool.sources };
  if (compiled) return { ...base, compiled: { model: compiled.model, unasked: compiled.unasked, incomparable: compiled.incomparable, ...(compiled.gapCard ? { gapCard: compiled.gapCard } : {}) }, logic: { kind: "program", ...compiled.program } };
  const index = new Map(tool.cards.map((c, i) => [c.id, i]));
  const rows: number[][] = [];
  const seen = new Map<string, number>();
  const all = enumerateAnswers(tool);
  const table: number[] = new Array(all.length);
  for (const a of all) {
    const row = tool.decide(a).map((id) => {
      const i = index.get(id);
      if (i === undefined) throw new Error(`${tool.id}: decide returned unknown card ${id}`);
      return i;
    });
    const key = row.join(",");
    let r = seen.get(key);
    if (r === undefined) { r = rows.length; rows.push(row); seen.set(key, r); }
    table[answerIndex(tool, a as Answers)!] = r;
  }
  return { ...base, logic: { kind: "table", rows, table } };
}
