import { v } from "convex/values";

const text = v.string(), number = v.number();
export const source = v.union(...["ci", "modal", "local", "publish", "explorer-sync"].map(s => v.literal(s)));
export const daily = {day: text, source, downloads: number, bytes: number};
const sample = v.object({from: text, to: text, bytes: number});
const collected = {
  collectedAt: text,
  ci: v.boolean(),
  window: v.union(v.null(), v.object({from: text, to: text, executions: number})),
  functions: v.array(v.object({name: text, calls: number, cached: number, ioBytes: number, returnBytes: number})),
  insights: v.array(v.object({name: text, kind: text, count: number})),
  // Written by the first version of the collector and no longer read.
  recent: v.optional(v.object({from: text, bytes: number})),
};
// A collection sends one sample of database I/O; the store keeps two days of them.
export const snapshot = {...collected, sample: v.optional(sample)};
export const stored = {...collected, samples: v.optional(v.array(sample))};
/** Period-to-date database I/O, copied from the Convex dashboard. */
export const reading = {collectedAt: text, ioGb: number};
