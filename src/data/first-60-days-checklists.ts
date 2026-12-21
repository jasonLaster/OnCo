import { siteContentData } from "@/lib/convex-site";

/**
 * Hand-written, dated checklists for the first 60 days after a diagnosis, keyed by cancer id. Rendered as its own
 * step on /first-60-days/[id]/ (src/lib/first-60-days.ts adds the section only for cancers listed here). Each item
 * names the page it was read from: the days and weeks are the typical order those pages describe, not a schedule,
 * and nothing here is advice for an individual case. UK and NHS focus where the item is about services or money.
 */
export type ChecklistSource = { label: string; url: string };

export type ChecklistItem = {
  /** Typical timing, as a label ("Day 1 to 7", "Week 2 to 4", "By day 60"). */
  when: string;
  /** What to do or ask, in one sentence. */
  item: string;
  /** Why it matters, one sentence, sourced. */
  why: string;
  source: ChecklistSource;
  also?: ChecklistSource;
  /**
   * Care protocols (src/data/protocols/) whose subject the item is: a fertility referral links fertility preservation,
   * a DPD blood test the DPYD testing protocol. The guide page links each by name; src/lib/first-60-days.test.ts checks
   * every id is a protocol.
   */
  protocols?: string[];
};

const _data = siteContentData<{
  FIRST_60_DAYS_CHECKLISTS: Record<string, ChecklistItem[]>;
}>("clinical-guide/first-60-days-checklists");

export const FIRST_60_DAYS_CHECKLISTS: Record<string, ChecklistItem[]> = _data.FIRST_60_DAYS_CHECKLISTS;
