import { proseWords, splitParts } from "./extract";
import { raiseUrgency } from "./intake";
import * as P from "./prompts";
import type { SourceReader } from "./sources";
import type { SyntheticChart, VerificationReport } from "./types";
import { flagged, verifyAnswer } from "./verify";

export type Ask = (req: { step: string; system: string; prompt: string; web: boolean }) => Promise<{ text: string; usd: number }>;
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
  return raiseUrgency((at > 0 ? text.slice(at) : text).trim());
}

export async function generate(chart: Pick<SyntheticChart, "question" | "notes">, ask: Ask, read: SourceReader, opts: { repairs?: number } = {}): Promise<Generated> {
  const steps: Generated["steps"] = [];
  const run = async (step: string, system: string, prompt: string, web: boolean) => {
    const r = await ask({ step, system, prompt, web });
    steps.push({ step, text: r.text, usd: r.usd });
    return r.text;
  };
  const patient = P.casePrompt(chart);
  const section = (title: string, body: string) => `\n\n=== ${title} ===\n${body}`;

  /** The later steps improve an answer that already exists, so running out of money there keeps the answer. */
  const improve = async (step: string, system: string, prompt: string, web: boolean) => {
    try { return await run(step, system, prompt, web); }
    catch (e) { if ((e as { code?: string }).code === "budget") return ""; throw e; }
  };

  let answer = cleanAnswer(await run("write", P.writeSystem, patient, true));
  const patches = await improve("second reader", P.patchSystem.replace("{{WORDS}}", String(proseWords(answer))), patient + section("Answer", answer), false);
  answer = P.applyEdits(answer, patches).answer;

  const fitLength = async (text: string) => {
    const clean = cleanAnswer(text);
    if (proseWords(clean) <= P.WORD_LIMIT) return clean;
    const cut = cleanAnswer(await improve("trim", P.trimSystem, clean, false));
    return splitParts(cut).missing.length ? clean : cut;
  };
  answer = await fitLength(answer);
  const verify = (text: string) => verifyAnswer(text, read, { chartText: `${chart.question}\n${P.chartText(chart)}` });
  let report = await verify(answer);
  const history = [{ answer, report }];
  for (let round = 0; round < (opts.repairs ?? 2) && flagged(report).length; round++) {
    const fixed = await fitLength(await improve("repair", P.repairSystem, patient + section("Answer", answer) + section("Could not be confirmed", P.describeFindings(flagged(report))), false));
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
