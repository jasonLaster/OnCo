/** node_modules/.bin/tsx scripts/v3-backfill/check.ts --work DIR --model claude-sonnet-5-6 --effort low [--write]
 * [--audited claude-sonnet-5-6]   marks the lines as fully audited; --write can be run again after an audit.
 * Gates the worker's DIR/out/<pmid>.json, applies what passed through the converter and, with --write, stores the
 * sidecars and their provenance lines. DIR/check.json lists everything dropped or left for review. A reviewer may add
 * DIR/arms.json, {pmid: {"printed column header": "arm label"}}, for headers that word an arm differently, and
 * DIR/reject*.json, {pmid: [[target, id, field], ["baseline", "table | variable | level | arm"]]}, for values an
 * auditor turned down. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { applyBackfill, type BackfillEntry, type Sidecar } from "../../src/lib/v3-backfill";
import { archive } from "./archive";
import { checkEntries, parseArticle, type Checked, type PaperRow } from "./checks";
import { arg, documentFor, paperRows, SIDECARS } from "./shared";

const PROVENANCE = "docs/ingestion/provenance.jsonl";
const work = resolve(arg("work")), model = arg("model"), effort = arg("effort"), write = process.argv.includes("--write");
const inputs = join(work, arg("out", "out"));
const armsFile = join(work, "arms.json");
const headerMaps: Record<string, Record<string, string>> = existsSync(armsFile) ? JSON.parse(readFileSync(armsFile, "utf8")) : {};
const rejected: Record<string, Set<string>> = {};
for (const f of readdirSync(work).filter(f => /^reject.*\.json$/.test(f)))
  for (const [pmid, list] of Object.entries(JSON.parse(readFileSync(join(work, f), "utf8")) as Record<string, string[][]>))
    for (const x of list) (rejected[pmid] ??= new Set()).add(JSON.stringify(x));
const key = (e: BackfillEntry) => JSON.stringify(e.target === "baseline" ? ["baseline", baselineId(e)] : [e.target, e.id, e.field]);
const audited = process.argv.includes("--audited") ? arg("audited") : null;
const written = new Set<string>(), lines: string[] = [];
function baselineId(e: Extract<BackfillEntry, { target: "baseline" }>) { return [e.table, e.variable, e.level, e.arm].join(" | "); }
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
    // Some readers write "family" for the subgroupFamily target; same ids, same checks.
    raws = (out.fields as { target?: unknown }[]).map(r => r?.target === "family" ? { ...r, target: "subgroupFamily" } : r);
  } catch (e) {
    console.log(pmid, "unreadable output, left for a rerun:", (e as Error).message);
    continue;
  }
  const xml = readFileSync(join(work, "xml", pmcid + ".xml"), "utf8");
  const d = documentFor(pmid);
  const checked = checkEntries(raws, d, parseArticle(xml), headerMaps[pmid], paperRows()[pmid] as PaperRow[]);
  const { dropped, review } = checked;
  const entries = checked.entries.filter(e => {
    if (!rejected[pmid]?.has(key(e))) return true;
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
  if (!write) continue;
  mkdirSync(SIDECARS, { recursive: true });
  writeFileSync(join(SIDECARS, file), JSON.stringify(sidecar, null, 1) + "\n");
  written.add(pmid);
  lines.push(...entries.filter(e => e.basis === "quoted").map(e => JSON.stringify({ pmid, target: e.target,
    id: e.target === "baseline" ? baselineId(e) : e.id,
    fields: e.target === "baseline" ? ["n", ...(e.percent === undefined ? [] : ["percent"])] : [e.field],
    model, effort, audit: audited ? "full" : "script", auditModel: audited, date })));
}
if (write) { // This model's earlier lines for these papers are replaced, so a second run does not repeat them.
  const kept = readFileSync(PROVENANCE, "utf8").split("\n").filter(Boolean)
    .filter(l => { const x = JSON.parse(l) as { pmid: string; model: string }; return !(x.model === model && written.has(x.pmid)); });
  writeFileSync(PROVENANCE, [...kept, ...lines].join("\n") + "\n");
}
writeFileSync(join(work, "check.json"), JSON.stringify(report, null, 1));
if (write) archive(work, model, effort, arg("out", "out"));
console.log({ ...totals, reasons, written: write });
