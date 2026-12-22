/** node_modules/.bin/tsx scripts/v3-backfill/check.ts --work DIR --model claude-sonnet-5-6 --effort low [--write]
 * Gates the worker's DIR/out/<pmid>.json, applies what passed through the converter and, with --write, stores the
 * sidecars and their provenance lines. DIR/check.json lists everything dropped or left for review. A reviewer may add
 * DIR/arms.json, {pmid: {"printed column header": "arm label"}}, for headers that word an arm differently, and
 * DIR/reject.json, {pmid: [[target, id, field]]}, for field values an auditor turned down. */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { applyBackfill, type Sidecar } from "../../src/lib/v3-backfill";
import { checkEntries, parseArticle, type Checked } from "./checks";
import { arg, documentFor, paperRows, SIDECARS } from "./shared";

const PROVENANCE = "docs/ingestion/provenance.jsonl";
const work = resolve(arg("work")), model = arg("model"), effort = arg("effort"), write = process.argv.includes("--write");
const inputs = join(work, arg("out", "out"));
const armsFile = join(work, "arms.json");
const headerMaps: Record<string, Record<string, string>> = existsSync(armsFile) ? JSON.parse(readFileSync(armsFile, "utf8")) : {};
const rejectFile = join(work, "reject.json");
const rejected: Record<string, string[][]> = existsSync(rejectFile) ? JSON.parse(readFileSync(rejectFile, "utf8")) : {};
const report: Record<string, Pick<Checked, "dropped" | "review">> = {};
const totals = { papers: 0, checked: 0, passed: 0, quoted: 0, inferred: 0, applied: 0, dropped: 0, review: 0 };
const reasons: Record<string, number> = {};
const date = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

for (const file of readdirSync(inputs).filter(f => /^\d+\.json$/.test(f)).sort()) {
  const pmid = file.slice(0, -5);
  if (!paperRows()[pmid]) continue;
  const { pmcid } = JSON.parse(readFileSync(join(work, "in", file), "utf8")) as { pmcid: string };
  if (!/^PMC\d+$/.test(pmcid)) throw Error("Bad PMCID for " + pmid);
  let raws: unknown[] = [];
  try {
    const out = JSON.parse(readFileSync(join(inputs, file), "utf8"));
    if (!Array.isArray(out.fields)) throw Error("no fields");
    raws = out.fields;
  } catch (e) {
    console.log(pmid, "unreadable output, left for a rerun:", (e as Error).message);
    continue;
  }
  const xml = readFileSync(join(work, "xml", pmcid + ".xml"), "utf8");
  const d = documentFor(pmid);
  const checked = checkEntries(raws, d, parseArticle(xml), headerMaps[pmid]);
  const { dropped, review } = checked;
  const turnedDown = new Set((rejected[pmid] ?? []).map(x => JSON.stringify(x)));
  const entries = checked.entries.filter(e => {
    if (e.target === "baseline" || !turnedDown.has(JSON.stringify([e.target, e.id, e.field]))) return true;
    review.push({ reason: "turned down by the auditor", entry: e });
    return false;
  });
  const sidecar: Sidecar = { pmid, pmcid, model, effort, entries };
  report[pmid] = { dropped, review };
  totals.papers++;
  totals.passed += entries.length;
  totals.dropped += dropped.length;
  totals.review += review.length;
  totals.checked += entries.length + dropped.length + review.length;
  totals.quoted += entries.filter(e => e.basis === "quoted").length;
  totals.inferred += entries.filter(e => e.basis === "inferred").length;
  totals.applied += applyBackfill(structuredClone(d), entries);
  documentFor(pmid, sidecar); // The converted document must still parse.
  for (const x of dropped) reasons[x.reason] = (reasons[x.reason] ?? 0) + 1;
  for (const x of review) reasons["review: " + x.reason] = (reasons["review: " + x.reason] ?? 0) + 1;
  const target = join(SIDECARS, file);
  if (!write || existsSync(target)) continue;
  mkdirSync(SIDECARS, { recursive: true });
  writeFileSync(target, JSON.stringify(sidecar, null, 1) + "\n");
  appendFileSync(PROVENANCE, entries.filter(e => e.basis === "quoted").map(e => JSON.stringify({ pmid, target: e.target,
    id: e.target === "baseline" ? [e.table, e.variable, e.level, e.arm].join(" | ") : e.id,
    fields: e.target === "baseline" ? ["n", ...(e.percent === undefined ? [] : ["percent"])] : [e.field],
    model, effort, audit: "script", auditModel: null, date }) + "\n").join(""));
}
writeFileSync(join(work, "check.json"), JSON.stringify(report, null, 1));
console.log({ ...totals, reasons, written: write });
