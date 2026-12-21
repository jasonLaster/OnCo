import { siteAuxData } from "@/lib/convex-site";

/**
 * FDA oncology approval notifications since 1 January 2020 as dated United States regulatory events,
 * keyed by product id. Loaded from the pinned Convex site dataset (`siteContent`, `aux/fda-oce-events`).
 */
export type FdaOceEvent = {
  date: string;
  type: "approval" | "label-change";
  region: "US";
  note: string;
  source: string;
  indication?: string;
};

const _data = siteAuxData<{ readOn: string; events: Record<string, FdaOceEvent[]> }>("fda-oce-events");

export const FDA_OCE_READ_ON: string = _data.readOn;
export const FDA_OCE_EVENTS: Record<string, FdaOceEvent[]> = _data.events;
