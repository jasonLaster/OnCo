import { untypedRatioTime } from "../../src/lib/effect-time";
import { type PaperResult, resultNumbers, unsourcedNumbers } from "../../src/lib/paper-result";

const TIMED = new Set(["landmark-rate", "median-time-to-event", "restricted-mean-time"]);

/** Per-row checks shared by the batch checker and the worker examples. Duplicate IDs need the whole batch. */
export function resultProblems(result: PaperResult): string[] {
  const problems: string[] = [];
  const missing = unsourcedNumbers(result);
  if (missing.length) {
    const followUp = "followUp" in result && resultNumbers(result.followUp).some(n => missing.includes(n));
    let message = `numbers not in source text: ${missing.join(", ")}.`;
    if (followUp) message += " Quote followUp figures in source.text or context.text.";
    if (result.kind === "reported-percentage" && missing.includes(100) && result.groups.some(g => g.percent === 100)) {
      message += " Quote the printed 100%. For counts alone use observed-proportion.";
    }
    problems.push(message);
  }
  // Diagnostic accuracy and other paper-level results pass without an endpoint ID.
  if (!("endpoint" in result)) return problems;
  if (!result.id) problems.push("no id");
  if (!result.cohort) problems.push("no cohort");
  const ratioOnTime = result.kind === "relative-effect" && result.measure === "hazard-ratio";
  if ((TIMED.has(result.kind) || ratioOnTime) && !result.timeOrigin) problems.push("timed result without timeOrigin");
  // 0.59 at 2 years and 2.12 at 10 are one comparison in POSH: a ratio printed for one time must say so in a field.
  const untimed = untypedRatioTime(result);
  if (untimed) problems.push(`hazard ratio "${untimed}" without effectTime; type the time if the ratio is printed for it, or drop it from the endpoint if the ratio covers follow-up`);
  return problems;
}
