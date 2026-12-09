/**
 * Check-up schedules: one shape for cancer follow-up, inherited risk and rare disease. A check is always the same
 * sentence: this test, for these people, starting here, repeated this often, until this point. `every` is in months so
 * rows can be sorted and, later, turned into dates; a range is [least, most]. Where a source gives no interval, `every`
 * is left out and `repeat` says what it says instead, so a missing interval is never a guessed one.
 */
export type Check = {
  organ: string;
  test: string;
  who: string;
  start: string;
  /** Months between checks. */
  every?: number | [number, number];
  /** The stop: an age, an event or "for life". */
  until?: string;
  /** Used instead of `every` when the interval changes with age, or the source gives none. */
  repeat?: string;
  /** Key into the schedule's `sources`. */
  src: string;
  /** Experts differ; the page marks it. */
  disputed?: boolean;
};

/** A schedule for one condition, keyed by the id of any record: a cancer, a syndrome, a rare disease. */
export type Schedule = { subject: string; note: string; checks: Check[]; sources: Record<string, { label: string; url: string }> };

const span = (m: number) => (m % 12 === 0 ? { n: m / 12, u: "year" } : { n: m, u: "month" });

/** "Every year", "Every 6 months", "Every 1 to 3 years". */
export function everyLabel(every: number | [number, number]): string {
  if (typeof every === "number") {
    const { n, u } = span(every);
    return n === 1 ? `Every ${u}` : `Every ${n} ${u}s`;
  }
  const [a, b] = every.map(span);
  return a.u === b.u ? `Every ${a.n} to ${b.n} ${b.u}s` : `Every ${every[0]} to ${every[1]} months`;
}

/** The whole "then" of a check, for a table cell. */
export function thenLabel(c: Check): string {
  if (c.every === undefined) return c.repeat ?? "As the team advises";
  return [everyLabel(c.every), c.until].filter(Boolean).join(" ");
}
