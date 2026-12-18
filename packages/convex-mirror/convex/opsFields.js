import { totals } from "./opsMetrics";
import { v } from "convex/values";

const choices = (...values) => v.union(...values.map(value => v.literal(value)));
const text = v.string(), number = v.number();
export const statuses = ["open", "triaged", "in_progress", "done", "rejected"];
export const status = choices(...statuses);
export const submission = {
  id: text, area: choices("modal", "tokens", "brief", "tooling", "data", "gate", "other"),
  severity: choices("low", "medium", "high"), title: text, observation: text,
  evidenceRef: v.optional(text), proposal: v.optional(text), metric: v.optional(text), expectedSaving: v.optional(text),
  source: v.object({provider: text, model: text, role: text}),
};
export const resolution = {
  owner: v.optional(text), resolvedBy: v.optional(text), measuredEffect: v.optional(text),
};
const hour = v.optional(text); // legacy rows have daily precision only
export const rollup = {start: text, ...Object.fromEntries(Object.keys(totals()).map(k => [k, k === "runs" ? v.optional(number) : number]))};
export const job = {
  hour, finishedAt: v.optional(text),
  runId: text, job: text, day: text, kind: text, branchClass: choices("coordinator", "worker", "other"),
  cpu: number, memoryMb: number, wallS: number, usedCoreS: number, maxRssMb: number,
  exit: number, estUsd: number, failed: v.boolean(),
};
export const billing = {day: text, app: v.literal("onco-gates"), resource: text, usd: number};
export const usage = {
  hour, verifiedKnown: v.optional(v.boolean()),
  revision: text, day: text, provider: text, model: text, taskKind: text, pool: v.optional(text),
  requests: number, uncached: number, cacheRead: number, output: number,
  resultsAdded: number, verifiedResults: number,
};
export const run = {hour, fullSuite: v.optional(v.boolean()), day: text, runId: text, interrupted: v.boolean()};
export const daily = {
  day: text, interruptedRuns: number, billedUsd: v.union(number, v.null()),
  modal: v.array(v.object({
    kind: text, branchClass: text, jobs: number, failedJobs: number, failedUsd: number,
    estUsd: number, cores: number, used: number, memory: number, rss: number,
  })),
  tokens: v.array(v.object({
    taskKind: text, provider: text, model: text, tasks: number, requests: number,
    uncached: number, cacheRead: number, output: number, resultsAdded: number, verifiedResults: number,
  })),
};
