/**
 * Writes one answer on the local Claude subscription and prints it with its citation check. Invented patients only.
 *   bun scripts/written-answer/cli.ts --question "…"
 *   bun scripts/written-answer/cli.ts --chart chart.json     { "id", "synthetic": true, "question", "notes": [[heading, text]] }
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { generate } from "../../src/lib/written-answer/generate";
import { createSourceReader, politeFetch } from "../../src/lib/written-answer/sources";
import type { SyntheticChart } from "../../src/lib/written-answer/types";
import { callClaude } from "./claude-cli";

const { values } = parseArgs({ options: { question: { type: "string" }, chart: { type: "string" }, effort: { type: "string" } } });
const chart: Pick<SyntheticChart, "question" | "notes"> = values.chart
  ? JSON.parse(readFileSync(values.chart, "utf8"))
  : { question: values.question ?? "", notes: [] };
if (values.chart && (chart as SyntheticChart).synthetic !== true) throw new Error("Only invented patients: the chart file must say \"synthetic\": true.");
if (!chart.question.trim()) throw new Error("Give --question or --chart.");

const read = createSourceReader(politeFetch);
const made = await generate(chart, async q => {
  console.error(q.step);
  const r = await callClaude({ model: "claude-opus-5-6", system: q.system, prompt: q.prompt, web: q.web, effort: values.effort as "high" | undefined });
  return { text: r.text, usd: r.notionalUsd };
}, read);
console.log(made.answer);
console.log(`\n${made.report.words} words, $${made.usd.toFixed(2)} at list price. Confirmed ${made.report.counts.confirmed} of ${made.report.findings.length}.`);
for (const f of made.report.findings) console.log(`  ${f.status.padEnd(14)} ${f.text}  ${f.detail}`);
