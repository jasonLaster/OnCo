import { paragraphs } from "@/lib/text";

export const FOLD_OVER_CHARS = 1800;
export const FOLD_LEAD_PARAGRAPHS = 2;
export const FOLD_LEAD_CHARS = 1200;

/** A long summary split into lead paragraphs and folded remainder. */
export function splitSummary(text: string): { lead: string[]; rest: string[] } {
  const ps = paragraphs(text);
  if (text.length <= FOLD_OVER_CHARS) return { lead: ps, rest: [] };
  const n = ps[0] && ps[0].length >= FOLD_LEAD_CHARS ? 1 : FOLD_LEAD_PARAGRAPHS;
  return { lead: ps.slice(0, n), rest: ps.slice(n) };
}
