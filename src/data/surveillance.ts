import { siteContentData } from "@/lib/convex-site";
import type { Schedule } from "@/lib/surveillance";

const _data = siteContentData<{
  SCHEDULES: Schedule[];
}>("clinical-guide/surveillance");

/**
 * Check-up schedules by record (see src/lib/surveillance.ts). The first two are rare diseases; a cancer's follow-up goes
 * in the same list, keyed by the cancer's id.
 */
export const SCHEDULES: Schedule[] = _data.SCHEDULES;

export const scheduleFor = (id: string): Schedule | undefined => SCHEDULES.find((s) => s.subject === id);
