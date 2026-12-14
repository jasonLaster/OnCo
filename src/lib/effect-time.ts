/**
 * The time of its own that a ratio can have (`effectTime` on a relative effect, src/lib/paper-result.ts), and the
 * words for it. Kept apart from the schema so that a page which prints a ratio does not have to load the schema.
 */
type Duration = { value: number; unit: string };
export type EffectTime = { at: Duration } | { from?: Duration; until?: Duration };

/**
 * Whether a model's name says the ratio itself changes over time ("time-varying hazard ratio", "time-varying hazards",
 * "time-dependent effect", "time-varying coefficient"), so that each printed ratio belongs to one time or period. A
 * time-dependent covariate or exposure is a different thing: the exposure changes and one ratio still covers the
 * follow-up, so it does not match.
 */
export const timeVaryingRatioModel = (name: string | undefined): boolean =>
  name !== undefined && /\btime[- ](?:varying|dependent) (?:hazards?(?: ratios?)?|effects?|coefficients?)\b/i.test(name);

/**
 * A hazard ratio whose endpoint says "at 2 years" and which carries no `effectTime`. Either the publication printed
 * the ratio for that time, and the time belongs in `effectTime`, or the ratio covers the follow-up and the endpoint
 * should not say otherwise. Word-bounded, and "at" only: "per 10 years" and "5-year overall survival" are other things.
 */
export function untypedRatioTime(result: unknown): string | undefined {
  const r = result as { kind?: string; measure?: string; endpoint?: string; effectTime?: EffectTime } | undefined;
  if (!r || r.kind !== "relative-effect" || r.measure !== "hazard-ratio" || r.effectTime || !r.endpoint) return undefined;
  return /\bat \d+(?:\.\d+)? (?:days?|weeks?|months?|years?)\b/i.exec(r.endpoint)?.[0];
}

/**
 * The words that must travel with a ratio that has a time of its own: "at 2 years", "up to 28 months", "from 28
 * months", "from 2 to 5 years". Empty for a ratio that covers the follow-up analysed, and for anything that is not a
 * relative effect. Every place that prints the estimate of a relative effect prints this beside it, so 0.59 at 2 years
 * is never read as the ratio for the whole study.
 */
export function effectTimeText(result: unknown): string {
  const r = result as { kind?: string; effectTime?: EffectTime } | undefined;
  if (!r || r.kind !== "relative-effect" || !r.effectTime) return "";
  const say = (d: Duration) => `${d.value} ${d.value === 1 ? d.unit.replace(/s$/, "") : d.unit}`;
  const e = r.effectTime;
  if ("at" in e) return `at ${say(e.at)}`;
  if (e.from && e.until) return `from ${e.from.unit === e.until.unit ? e.from.value : say(e.from)} to ${say(e.until)}`;
  return e.from ? `from ${say(e.from)}` : e.until ? `up to ${say(e.until)}` : "";
}
