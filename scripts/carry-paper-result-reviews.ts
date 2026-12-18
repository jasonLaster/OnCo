/**
 * Carries review decisions written against an earlier corpus forward to today's (docs/proposals/
 * paper-result-schema-v2-reconciled.md, "Review decisions carried forward"). Each decision is checked on its own
 * against the paper's current results and records, exactly as the migration and scripts/check-paper-result-reviews.ts
 * check it. A decision that still checks is kept, word for word; one that does not is dropped and listed with the
 * reason.
 *
 *   npx tsx scripts/carry-paper-result-reviews.ts --from <dir> [--to src/data/paper-result-reviews] [--report <file>]
 *
 * Nothing is reworded or guessed: a decision is kept whole or dropped whole. A file that loses nothing is copied as it
 * is; one that loses a decision is rewritten with only that decision removed.
 */
import fs from "node:fs";
import { z } from "zod";
import { PaperResultSchema, type PaperResult } from "../src/lib/paper-result";
import { PaperReviewSchema, type PaperReview } from "../src/lib/paper-result-v2";
import { migratePaper, type PaperContext } from "../src/lib/paper-result-v2-migrate";
import { ANY_ADVERSE_EVENT } from "./check-paper-result-reviews";
import { REVIEW_DIR, paperContexts, readAllResults } from "./migrate-paper-results-v2";

type Decision = { kind: "group" | "endpoint"; label: string; decision: string };
export interface Dropped extends Decision { pmid?: string; reason: string; detail: string }
export interface CarryReport {
  files: number; filesKept: number; filesDropped: { pmid: string; reason: string }[];
  decisions: number; kept: number; dropped: Dropped[]; byReason: Record<string, number>;
}

/** The plain reason behind a refusal, from the migration's or the checker's own message. */
function reasonOf(message: string): string {
  if (/names a group no result uses|names an endpoint no result uses/.test(message)) return "label no longer used by any result";
  if (/no arm ".*" in /.test(message)) return "arm not in the record it names";
  if (/already its arm's name/.test(message)) return "label now names the arm itself";
  if (/which its label already gives/.test(message)) return "label now gives the id itself";
  if (/same as an unknown group/.test(message)) return "the other label is no longer used";
  if (/is not a drug in the corpus/.test(message)) return "drug not in the corpus";
  if (/is not a trial this paper links/.test(message)) return "trial no longer linked to the paper";
  if (/names one event/.test(message)) return "one named event given the any-event id";
  return "refused by the migration";
}

/** The checker's own refusals for one decision, beyond what the migration refuses. */
function checkerRefusals(pmid: string, d: Decision, body: Record<string, unknown>, context: PaperContext, isDrug: (id: string) => boolean): string[] {
  const out: string[] = [];
  if (d.kind === "endpoint" && body.canonical === "adverse-events" && !ANY_ADVERSE_EVENT.test(d.label)) out.push(`${d.label}: names one event, so it is adverse-event-term`);
  if (d.kind === "group") {
    for (const id of (body.drugIds as string[] | undefined) ?? []) if (!isDrug(id)) out.push(`${id} is not a drug in the corpus`);
    const record = body.record as string | undefined;
    if (body.decision === "arm" && record !== "paper" && record !== "article" && !(context.trials ?? []).includes(record!)) out.push(`${record} is not a trial this paper links`);
  }
  return out;
}

export function carryReview(review: PaperReview, results: PaperResult[], context: PaperContext, isDrug: (id: string) => boolean) {
  const keptGroups: NonNullable<PaperReview["groups"]> = {};
  const keptEndpoints: NonNullable<PaperReview["endpoints"]> = {};
  const dropped: Dropped[] = [];
  const attempt = (d: Decision, single: PaperReview, body: Record<string, unknown>) => {
    const refusals = checkerRefusals(review.pmid, d, body, context, isDrug);
    if (!refusals.length) {
      try { migratePaper(results, { ...context, review: single }); } catch (e) { refusals.push((e as Error).message); }
    }
    if (refusals.length) dropped.push({ ...d, reason: reasonOf(refusals[0]), detail: refusals.join("; ") });
    return !refusals.length;
  };
  for (const [label, body] of Object.entries(review.groups ?? {})) {
    // A same-as decision checks against the other label, which every other decision leaves in place.
    if (attempt({ kind: "group", label, decision: body.decision }, { pmid: review.pmid, reviewedBy: review.reviewedBy, groups: { [label]: body } }, body)) keptGroups[label] = body;
  }
  for (const [label, body] of Object.entries(review.endpoints ?? {})) {
    if (attempt({ kind: "endpoint", label, decision: body.decision }, { pmid: review.pmid, reviewedBy: review.reviewedBy, endpoints: { [label]: body } }, body)) keptEndpoints[label] = body;
  }
  const kept: PaperReview = { pmid: review.pmid, reviewedBy: review.reviewedBy };
  if (Object.keys(keptGroups).length) kept.groups = keptGroups;
  if (Object.keys(keptEndpoints).length) kept.endpoints = keptEndpoints;
  // What is kept must also hold together, not only one decision at a time.
  if (kept.groups || kept.endpoints) migratePaper(results, { ...context, review: kept });
  return { kept: kept.groups || kept.endpoints ? kept : undefined, dropped };
}

/** The file as written, less the dropped decisions: key order, empty maps and every other byte of it stay. */
function withoutDecisions(text: string, dropped: Dropped[]): string {
  const raw = JSON.parse(text) as { groups?: Record<string, unknown>; endpoints?: Record<string, unknown> };
  for (const d of dropped) delete raw[d.kind === "group" ? "groups" : "endpoints"]![d.label];
  return JSON.stringify(raw, null, 2) + "\n";
}

async function main() {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
  const from = arg("--from");
  if (!from) throw new Error("--from <dir> is required");
  const to = arg("--to") ?? REVIEW_DIR;
  const all = await readAllResults();
  // Contexts without any review, so each decision is checked alone.
  const contexts = await paperContexts({});
  const { graph } = await import("../src/lib/graph");
  const isDrug = (id: string) => graph().get(id)?.kind === "drug";
  const report: CarryReport = { files: 0, filesKept: 0, filesDropped: [], decisions: 0, kept: 0, dropped: [], byReason: {} };
  fs.mkdirSync(to, { recursive: true });
  for (const file of fs.readdirSync(from).filter(f => f.endsWith(".json")).sort()) {
    report.files++;
    const text = fs.readFileSync(`${from}/${file}`, "utf8");
    const review = PaperReviewSchema.parse(JSON.parse(text));
    const decisions = Object.keys(review.groups ?? {}).length + Object.keys(review.endpoints ?? {}).length;
    report.decisions += decisions;
    if (!all[review.pmid]) {
      report.filesDropped.push({ pmid: review.pmid, reason: "no results for this paper" });
      for (const [label, b] of Object.entries(review.groups ?? {})) report.dropped.push({ pmid: review.pmid, kind: "group", label, decision: b.decision, reason: "no results for this paper", detail: "" });
      for (const [label, b] of Object.entries(review.endpoints ?? {})) report.dropped.push({ pmid: review.pmid, kind: "endpoint", label, decision: b.decision, reason: "no results for this paper", detail: "" });
      continue;
    }
    const results = z.array(PaperResultSchema).parse(all[review.pmid]);
    const { kept, dropped } = carryReview(review, results, contexts[review.pmid] ?? {}, isDrug);
    report.dropped.push(...dropped.map(d => ({ ...d, pmid: review.pmid })));
    report.kept += decisions - dropped.length;
    if (kept) {
      report.filesKept++;
      fs.writeFileSync(`${to}/${file}`, dropped.length ? withoutDecisions(text, dropped) : text);
    } else report.filesDropped.push({ pmid: review.pmid, reason: "no decision still checks" });
  }
  for (const d of report.dropped) report.byReason[d.reason] = (report.byReason[d.reason] ?? 0) + 1;
  if (arg("--report")) fs.writeFileSync(arg("--report")!, JSON.stringify(report, null, 2) + "\n");
  console.log(`${report.files} files, ${report.decisions} decisions: kept ${report.kept} in ${report.filesKept} files, dropped ${report.dropped.length}`);
  console.log(JSON.stringify(report.byReason, null, 2));
  for (const f of report.filesDropped) console.log(`file ${f.pmid}: ${f.reason}`);
}

if (process.argv[1]?.endsWith("carry-paper-result-reviews.ts")) main().catch(e => { console.error(e); process.exit(1); });
