// Replay and the offline board need source clocks, without loading validators or the clinical graph.
import type { ResearchNode, ResearchSource } from "./research-schema";

export function sourceOf(n: ResearchNode): ResearchSource | undefined {
  if (n.kind === "bet") return n.owner.role === "attributed" ? n.owner.attribution.source : undefined;
  if ("attribution" in n) return n.attribution.source;
  return "source" in n ? n.source : undefined;
}

export function bylineOf(n: ResearchNode) {
  const attribution = n.kind === "bet" && n.owner.role === "attributed" ? n.owner.attribution :
    "attribution" in n ? n.attribution : undefined;
  return (attribution?.reportedBy ?? attribution?.speaker)?.name;
}

/** Use the last possible instant for a coarse date. Reject calendar rollover and local timestamps. */
export function endOfPeriod(value: string): number {
  if (/^\d{4}$/.test(value)) return Date.parse(value + "-12-31T23:59:59.999Z");
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    const d = new Date(value + "-01T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + 1);
    return d.getTime() - 1;
  }
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z)?$/.test(value)) return NaN;
  const ms = Date.parse(value.length === 10 ? value + "T23:59:59.999Z" : value);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value.slice(0, 10) ? ms : NaN;
}
