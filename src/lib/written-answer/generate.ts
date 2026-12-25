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
  return raiseUrgency(renumber((at > 0 ? text.slice(at) : text).trim()));
}

/** Closes the gap a deleted step or question leaves. A list under a new heading starts again at 1. */
export function renumber(text: string): string {
  let n = 0;
  return text.split("\n").flatMap(line => {
    if (/^#/.test(line)) n = 0;
    const item = /^(\d{1,2})([.)])(?:\s+(.*))?$/.exec(line);
    if (!item) return [line];
    return item[3]?.trim() ? [`${++n}${item[2]} ${item[3]}`] : [];
  }).join("\n");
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
  answer = cleanAnswer(P.applyEdits(answer, patches).answer);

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
  // A figure whose paper could only be read in part may well be right, and a whole number turns up in other papers by
  // chance: those stay, and the page marks them. Repairing them deleted true figures (24 December 2026).
  const wrong = (r: VerificationReport) => flagged(r).filter(f => f.status !== "unverified" && f.status !== "unreachable" && !(f.status === "wrong-source" && !/\d\.\d|versus|\bvs\b/.test(f.text)));
  for (let round = 0; round < (opts.repairs ?? 2) && wrong(report).length; round++) {
    const fixed = await fitLength(await improve("repair", P.repairSystem, patient + section("Answer", answer) + section("Could not be confirmed", P.describeFindings(wrong(report))), false));
    if (splitParts(fixed).missing.length) continue;
    const next = await verify(fixed);
    // A repair that confirms less than the answer it replaces is not a repair.
    if (wrong(next).length > wrong(report).length) continue;
    answer = fixed;
    report = next;
    history.push({ answer, report });
  }
  return { answer, report, history, steps, usd: steps.reduce((n, s) => n + s.usd, 0) };
}
