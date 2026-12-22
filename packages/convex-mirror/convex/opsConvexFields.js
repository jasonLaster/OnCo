import { v } from "convex/values";

const text = v.string(), number = v.number();
export const source = v.union(...["ci", "modal", "local", "publish", "explorer-sync"].map(s => v.literal(s)));
export const daily = {day: text, source, downloads: number, bytes: number};
export const snapshot = {
  collectedAt: text,
  ci: v.boolean(),
  recent: v.optional(v.object({from: text, bytes: number})),
  window: v.union(v.null(), v.object({from: text, to: text, executions: number})),
  functions: v.array(v.object({name: text, calls: number, cached: number, ioBytes: number, returnBytes: number})),
  insights: v.array(v.object({name: text, kind: text, count: number})),
};
export const billed = {collectedAt: text, usd: number, periodStart: v.optional(text)};
