/**
 * On the unedited wave base, build the queue and --scores-json map in one audit.
 * npx tsx scripts/reasoning/wave-baseline.ts --out base.json [--base SHA] [--queue-out queue.json] [--known-json checks.json]
 * Modal snapshots lack .git, so pass the coordinator's full base SHA there.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { z } from "zod";
import { auditYield, ingestionCandidates, type YieldInputs } from "../../src/lib/reasoning/ingestion-yield";
import { scoreMap } from "./yield-baseline";

const commit = z.string().regex(/^[a-f0-9]{40}$/, "Expected the full wave base SHA");
const known = z.record(z.string().min(1), z.union([z.number().int().nonnegative(), z.array(z.string().min(1))]));
const snapshot = z.strictObject({ base: commit, scores: scoreMap, known: known.optional() });

export function readWaveBaseline(file: string, base: string) {
  const data = snapshot.parse(JSON.parse(readFileSync(file, "utf8")));
  if (data.base !== base) throw Error(`Baseline is for ${data.base}, expected ${base}`);
  return data;
}

export function writeWaveBaseline(inputs: YieldInputs, base: string, out: string, queue?: string, checks?: unknown) {
  if (queue && resolve(queue) === resolve(out)) throw Error("Choose distinct baseline and queue paths");
  const report = auditYield(inputs);
  const scores = Object.fromEntries(report.papers.map(p => [p.pmid, p.score]));
  const data = snapshot.parse({ base, scores, known: checks });
  writeFileSync(out, JSON.stringify(data) + "\n");
  if (queue) writeFileSync(queue, JSON.stringify(ingestionCandidates(inputs, report)) + "\n");
}

async function main() {
  const { values } = parseArgs({ options: {
    out: { type: "string" }, base: { type: "string" }, "queue-out": { type: "string" }, "known-json": { type: "string" },
  } });
  if (!values.out) throw Error("Specify --out FILE");
  const base = commit.parse(values.base ?? execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim());
  const file = values["known-json"];
  const checks = file ? known.parse(JSON.parse(readFileSync(file, "utf8"))) : undefined;
  const { corpusYieldInputs } = await import("../../src/lib/reasoning/ingestion-corpus");
  writeWaveBaseline(corpusYieldInputs(), base, values.out, values["queue-out"], checks);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void main();
