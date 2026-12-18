import { createHash, randomUUID } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { gzipSync, strToU8 } from "fflate";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Suite } from "./catalog";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const inSandbox = () => process.env.ONCO_EVAL_MODAL === undefined
  ? root === "/repo" && !existsSync(resolve(root, ".git"))
  : process.env.ONCO_EVAL_MODAL === "1";
export function revision() {
  function git(...args: string[]) {
    try { return execFileSync("git", args, { cwd: root, stdio: ["ignore", "pipe", "ignore"], encoding: "utf8" }).trim(); }
    catch { return undefined; }
  }
  const commit = git("rev-parse", "HEAD");
  const tree = commit ? git("status", "--porcelain", "--untracked-files=normal") : undefined;
  return { commit, dirty: tree === undefined ? undefined : !!tree };
}

/** Bind receipts to the job that ran the checked-out code. Never infer a
 * workflow from a CI flag alone, a branch name or a different checkout. */
export function workflowReference(commit: string | undefined, kind: "run" | "test", env: Record<string, string | undefined> = process.env) {
  const { GITHUB_ACTIONS, GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: id, GITHUB_RUN_ATTEMPT: attempt, GITHUB_JOB: job } = env;
  if (GITHUB_ACTIONS !== "true" || !commit || commit !== env.GITHUB_SHA || !/^[a-f0-9]{40}$/.test(commit) ||
    !repo || !/^[\w-]+\/[\w-]+$/.test(repo) || !id || !/^\d+$/.test(id) || !attempt || !/^\d+$/.test(attempt) ||
    !job || !/^(gates|build|check|axe|links|factcheck)$/.test(job)) return;
  if (kind === "test" && !/^(gates|build|check)$/.test(job)) return;
  return repo + " · " + id + "/" + attempt + " · " + job;
}

export type Metric = {
  name: string; value: number; unit: "number" | "fraction" | "percent" | "ms" | "bytes";
  total?: number; target?: number; lower?: boolean;
};
export type Case = {
  id: string; group?: string; title?: string; detail?: string;
  state: "pass" | "miss" | "gap" | "alarm" | "stale" | "measured"; metrics: Metric[];
};
export type Score = { metrics: Metric[]; cases: Case[]; gate?: boolean };
export type Run = {
  key: string; suite: string; at: string; source: "command" | "modal" | "public" | "study" | "ratchet" | "github";
  status: "running" | "complete" | "error" | "interrupted";
  commit?: string; dirty?: boolean; exit?: number; durationMs?: number;
  variant?: string; mode?: string; reference?: string; inputs?: string; report?: string;
  metrics: Metric[]; gate?: boolean; cases: number; misses: number;
  exclusion?: { at: string; reason: string };
};
export type BlobData = { hash: string; body: string };
export type Bundle = { run: Run; rows: Case[]; blobs: BlobData[] };
export type CatalogEntry = Suite & { version: string };
export const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export const newKey = () => digest(randomUUID());

export function pack(value: unknown): BlobData {
  // Node and Bun ship different zlib implementations. Pin the codec and strip wall time so
  // the same source files always have the same archive key in CI, on Modal and on a laptop.
  const body = Buffer.from(gzipSync(strToU8(JSON.stringify(value)), { mtime: 0 })).toString("base64");
  return { hash: digest(body), body };
}
export function unpack(blob: BlobData): unknown {
  if (digest(blob.body) !== blob.hash) throw Error("Archive checksum mismatch");
  return JSON.parse(gunzipSync(Buffer.from(blob.body, "base64")).toString("utf8"));
}
export function definition(s: Suite, dir = root) {
  const blob = pack(s.files.map(file => ({ file, content: readFileSync(resolve(dir, file), "utf8") })));
  return { item: { ...s, version: blob.hash }, blob };
}
export function bundle(meta: Omit<Run, "metrics" | "cases" | "misses" | "gate">, score: Score, raw?: unknown, input?: BlobData): Bundle {
  const { cases: rows, metrics, gate } = score;
  const report = raw === undefined ? undefined : pack(raw);
  const misses = rows.filter(c => ["miss", "alarm", "gap"].includes(c.state)).length;
  const run = { ...meta, metrics, gate, cases: rows.length, misses, inputs: input?.hash, report: report?.hash };
  return { run, rows, blobs: [input, report].filter((x): x is BlobData => !!x) };
}

export function metric(name: string, value: number, unit: Metric["unit"] = "number", total?: number, target?: number, lower?: boolean): Metric {
  return { name, value, unit, total, target, lower };
}
export function ratio(name: string, value: number, total: number, target?: number) {
  return metric(name, value, "fraction", total, target);
}
export function percent(name: string, fraction: number, target?: number) {
  return metric(name, Number((fraction * 100).toFixed(6)), "percent", undefined,
    target === undefined ? undefined : Number((target * 100).toFixed(6)));
}
export const count = (name: string, value: number, max?: number) => metric(name, value, "number", undefined, max, true);
export const state = (pass?: boolean): Case["state"] => pass === undefined ? "measured" : pass ? "pass" : "miss";
export const empty = (): Score => ({ metrics: [], cases: [] });
