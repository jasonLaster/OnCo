import { siteContentData } from "@/lib/convex-site";

/**
 * Readout calendar: regulatory dates, advisory committees, expected trial readouts, congresses.
 * `confidence: "confirmed"` needs a source URL. `"expected"` means our editorial estimate of timing
 * based on trial registrations and sponsor statements; treat as a guess until confirmed.
 * Dates may be a day (YYYY-MM-DD), a month (YYYY-MM), or a quarter (YYYY-Qn).
 */
export type CalendarKind = "pdufa" | "adcom" | "readout-expected" | "congress" | "policy";

export type CalendarEvent = {
  date: string;
  title: string;
  kind: CalendarKind;
  refs: string[];
  note: string;
  source?: string;
  confidence: "confirmed" | "expected";
};

const _data = siteContentData<{
  calendar: CalendarEvent[];
}>("guideline/calendar");

export const calendar: CalendarEvent[] = _data.calendar;
