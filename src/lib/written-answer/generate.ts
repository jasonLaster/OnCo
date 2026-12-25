import { proseWords, splitParts } from "./extract";
import { parsePlan, type Plan } from "./evidence";
import * as P from "./prompts";
import type { SourceReader } from "./sources";
import type { SyntheticChart, VerificationReport } from "./types";
import { flagged, verifyAnswer } from "./verify";

export type Ask = (req: { step: string; system: string; prompt: string; web: boolean }) => Promise<{ text: string; usd: number }>;
export const DESIGNS = ["draft", "arch_a", "arch_b", "arch_c", "arch_d", "arch_d_lite", "solo", "duo", "clear", "clear_patch"] as const;
export type Design = (typeof DESIGNS)[number];
/** What the live page runs. */
export const LIVE_DESIGN: Design = "solo";

export type Generated = {
  answer: string;
  report: VerificationReport;
  /** Checks made on the way: the first is the answer before any repair. */
  history: { answer: string; report: VerificationReport }[];
  steps: { step: string; text: string; usd: number }[];
  usd: number;
};

/** Models sometimes put a remark before the first heading. The reader should only get the four parts. */
export function cleanAnswer(text: string): string {
  const at = text.search(/^#{1,4}\s*(?:\d\.\s*)?What decides it/im);
  return (at > 0 ? text.slice(at) : text).trim();
}

export async function generate(design: Design, chart: Pick<SyntheticChart, "question" | "notes">, ask: Ask, read: SourceReader, opts: { repairs?: number; gather?: (plan: Plan) => Promise<string> } = {}): Promise<Generated> {
  const steps: Generated["steps"] = [];
  const run = async (step: string, system: string, prompt: string, web: boolean) => {
    const r = await ask({ step, system, prompt, web });
    steps.push({ step, text: r.text, usd: r.usd });
    return r.text;
  };
  const patient = P.casePrompt(chart);
  const section = (title: string, body: string) => `\n\n=== ${title} ===\n${body}`;

  let answer: string;
  if (design === "draft") answer = await run("draft", P.draftSystem, patient, true);
  else if (design === "arch_a") {
    const [draft, fit] = await Promise.all([run("draft", P.draftSystem, patient, true), run("fit", P.fitSystem, patient, true)]);
    const material = patient + section("Draft", draft) + section("Eligibility and label notes", fit);
    const critique = await run("critic", P.criticSystem, material, false);
    answer = await run("rewrite", P.rewriteSystem, material + section("Criticism", critique), false);
  } else if (design === "arch_b") {
    const deciding = await run("deciding", P.decidingSystem, patient, false);
    answer = await run("fork", P.forkSystem, patient + section("What a colleague thinks decides it", deciding), true);
  } else if (design === "arch_d" || design === "arch_d_lite") {
    const plan = await run("plan", P.planSystem, patient, false);
    const records = await opts.gather?.(parsePlan(plan)) ?? "";
    steps.push({ step: "records", text: records, usd: 0 });
    const material = patient + section("Plan", plan) + section("Records", records);
    answer = await run("write", P.packSystem, material, true);
    if (design === "arch_d") {
      const draft = patient + section("Records", records) + section("Draft", answer);
      const critique = await run("critic", P.packCriticSystem, draft, false);
      answer = await run("rewrite", P.packRewriteSystem, draft + section("Criticism", critique), false);
    }
  } else if (design === "solo") answer = await run("solo", P.soloSystem, patient, true);
  else if (design === "clear" || design === "clear_patch") {
    answer = cleanAnswer(await run("write", P.clearSystem, patient, true));
    if (design === "clear_patch") {
      const reply = await run("second reader", P.patchSystem.replace("{{WORDS}}", String(proseWords(answer))), patient + section("Answer", answer), true);
      answer = P.applyEdits(answer, reply).answer;
    }
  } else if (design === "duo") {
    const [draft, plan] = await Promise.all([run("solo", P.soloSystem, patient, true), run("plan", P.planSystem, patient, false)]);
    const records = await opts.gather?.(parsePlan(plan)) ?? "";
    steps.push({ step: "records", text: records, usd: 0 });
    const points = await run("reviewer", P.reviewerSystem, patient + section("Fetched records", records) + section("Answer", draft), true);
    answer = await run("editor", P.editorSystem, patient + section("Answer", draft) + section("Second reader", points), false);
  } else {
    const [one, two] = await Promise.all([run("draft", P.draftSystem, patient, true), run("contrarian", P.contrarianSystem, patient, true)]);
    const drafts = patient + section("Draft 1", one) + section("Draft 2", two);
    const errors = await run("hunter", P.hunterSystem, drafts, true);
    answer = await run("synthesis", P.synthesisSystem, drafts + section("Error report", errors), false);
  }

  const fitLength = async (text: string) => {
    const clean = cleanAnswer(text);
    if (proseWords(clean) <= P.WORD_LIMIT) return clean;
    const cut = cleanAnswer(await run("trim", P.trimSystem, clean, false));
    return splitParts(cut).missing.length ? clean : cut;
  };
  answer = await fitLength(answer);
  const verify = (text: string) => verifyAnswer(text, read, { chartText: `${chart.question}\n${P.chartText(chart)}` });
  let report = await verify(answer);
  const history = [{ answer, report }];
  for (let round = 0; round < (opts.repairs ?? 2) && flagged(report).length; round++) {
    const fixed = await fitLength(await run("repair", P.repairSystem, patient + section("Answer", answer) + section("Could not be confirmed", P.describeFindings(flagged(report))), true));
    if (splitParts(fixed).missing.length) continue;
    const next = await verify(fixed);
    // A repair that confirms less than the answer it replaces is not a repair.
    if (flagged(next).length > flagged(report).length) continue;
    answer = fixed;
    report = next;
    history.push({ answer, report });
  }
  return { answer, report, history, steps, usd: steps.reduce((n, s) => n + s.usd, 0) };
}
