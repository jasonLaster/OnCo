/**
 * Lists a paper's open questions under the version 2 result schema, and checks the decisions a reader writes for
 * them in src/data/paper-result-reviews/<pmid>.json.
 *
 *   npx tsx scripts/check-paper-result-reviews.ts --open <pmid>...   what is still open, with the arms on record
 *   npx tsx scripts/check-paper-result-reviews.ts --unanswered <pmid>...   what has no decision yet; exits 1 if anything
 *   npx tsx scripts/check-paper-result-reviews.ts [<pmid>...]        check review files (all of them when none named)
 *
 * `--slice <id>` stands for the PubMed ids of one backfill slice in docs/proposals/paper-result-schema-v2-backfill-slices.json.
 *
 * A check fails when a file does not parse, names a group or endpoint no result uses, links an arm that is not in the
 * record it names, names a drug or trial the corpus does not hold, or makes the migration throw, and when the
 * generated index of review files (scripts/build-paper-result-review-index.ts) does not list exactly the files.
 */
import fs from "node:fs";
import { z } from "zod";
import { PaperResultSchema } from "../src/lib/paper-result";
import { PaperResultsV2Schema } from "../src/lib/paper-result-v2";
import { migratePaper } from "../src/lib/paper-result-v2-migrate";
import { assertLocalCorpusScriptAllowed } from "./local-worker-guard";
import { paperContexts, readAllResults, readReviews } from "./migrate-paper-results-v2";

/** A label that speaks of adverse events, adverse reactions, toxicity or complications as a whole, not one named event. */
export const ANY_ADVERSE_EVENT = /adverse (?:events?|reactions?)|\bAEs?\b|toxic|complications?\b/i;

export async function checkReviews(pmids?: string[]): Promise<string[]> {
  const problems: string[] = [];
  let reviews: ReturnType<typeof readReviews>;
  try {
    reviews = readReviews();
  } catch (e) {
    return [`A review file does not parse: ${(e as Error).message}`];
  }
  if (fs.existsSync("src/data/paper-result-reviews") && fs.readdirSync("src/data/paper-result-reviews").some(f => f.endsWith(".json"))) {
    const { REVIEW_INDEX, reviewIndexIsCurrent } = await import("./build-paper-result-review-index");
    if (!reviewIndexIsCurrent()) problems.push(`${REVIEW_INDEX} does not list exactly the review files: run npx tsx scripts/build-paper-result-review-index.ts`);
  }
  const all = await readAllResults();
  const contexts = await paperContexts(reviews);
  const { graph } = await import("../src/lib/graph");
  for (const pmid of pmids ?? Object.keys(reviews)) {
    const review = reviews[pmid];
    if (!review) { problems.push(`${pmid}: no review file`); continue; }
    if (!all[pmid]) { problems.push(`${pmid}: no results for this paper`); continue; }
    const context = contexts[pmid] ?? {};
    for (const [label, e] of Object.entries(review.endpoints ?? {})) {
      if (e.canonical === "adverse-events" && !ANY_ADVERSE_EVENT.test(label)) {
        problems.push(`${pmid} ${label}: if the label names one event, use adverse-event-term. If the endpoint covers any adverse event, keep adverse-events and include "adverse event" in the result and review labels.`);
      }
    }
    for (const [label, g] of Object.entries(review.groups ?? {})) {
      for (const d of g.drugIds ?? []) if (graph().get(d)?.kind !== "drug") problems.push(`${pmid} ${label}: ${d} is not a drug in the corpus`);
      if (g.decision === "arm" && g.record !== "paper" && g.record !== "article" && !(context.trials ?? []).includes(g.record!)) {
        problems.push(`${pmid} ${label}: ${g.record} is not a trial this paper links`);
      }
    }
    try {
      const doc = migratePaper(z.array(PaperResultSchema).parse(all[pmid]), context);
      const parsed = PaperResultsV2Schema.safeParse(doc);
      if (!parsed.success) problems.push(`${pmid}: ${parsed.error.issues.slice(0, 3).map(i => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    } catch (e) {
      problems.push(`${pmid}: ${(e as Error).message}`);
    }
  }
  return problems;
}

/** One paper's open questions, with what a reader needs to answer them. */
export async function openQuestions(pmid: string) {
  const all = await readAllResults();
  const context = (await paperContexts())[pmid] ?? {};
  const doc = migratePaper(z.array(PaperResultSchema).parse(all[pmid]), context);
  const label = (k: string) => doc.groups[k]?.label ?? doc.endpoints[k]?.label ?? k;
  return {
    pmid,
    alreadyReviewed: context.review !== undefined,
    armsOnRecord: (context.arms ?? []).map(a => ({ record: a.record, name: a.name, drugIds: (a.regimen ?? []).map(r => r.drugId).filter(Boolean) })),
    linkedTrials: context.trials ?? [],
    paperBiomarkers: (context.biomarkerDefinitions ?? []).map(b => b.name),
    groups: Object.values(doc.groups).map(g => ({ label: g.label, basis: g.basis, arm: g.arm?.name, biomarker: g.biomarker && doc.biomarkers[g.biomarker].name })),
    questions: (doc.review ?? []).map(q => ({ issue: q.issue, labels: q.keys?.map(label), candidates: q.candidates })),
    endpointsWithoutId: Object.values(doc.endpoints)
      .filter(e => !e.canonical && e.idFrom !== "review" && e.type !== "patient-reported" && e.type !== "biomarker")
      .map(e => ({ label: e.label, definition: e.definition, type: e.type })),
  };
}

/**
 * The labels in a paper's open questions, and its endpoints without an id, that its review file does not decide. A
 * decision of any kind answers a label, "unsure" with its note included; the backfill is done for a paper when this
 * is empty (docs/proposals/paper-result-schema-v2-backfill.md).
 */
export async function unanswered(pmid: string): Promise<string[]> {
  const open = await openQuestions(pmid);
  const review = readReviews()[pmid];
  const decided = new Set([...Object.keys(review?.groups ?? {}), ...Object.keys(review?.endpoints ?? {})]);
  const labels = [
    ...open.questions.flatMap(q => (q.labels ?? []).map(l => `${q.issue}: ${l}`)),
    ...open.endpointsWithoutId.map(e => `endpoint without an id: ${e.label}`),
  ];
  return [...new Set(labels)].filter(l => !decided.has(l.slice(l.indexOf(": ") + 2)));
}

export const SLICES = "docs/proposals/paper-result-schema-v2-backfill-slices.json";

/** The arguments with `--slice <id>` replaced by that slice's PubMed ids. */
export function expandSlices(args: string[]): string[] {
  const i = args.indexOf("--slice");
  if (i < 0) return args;
  const id = args[i + 1];
  const slices = JSON.parse(fs.readFileSync(SLICES, "utf8")) as { slices: { id: string; pmids: string[] }[] };
  const slice = slices.slices.find(s => s.id === id);
  if (!slice) throw new Error(`No backfill slice ${id} in ${SLICES}`);
  return expandSlices([...args.slice(0, i), ...slice.pmids, ...args.slice(i + 2)]);
}

async function main() {
  assertLocalCorpusScriptAllowed("tsx scripts/check-paper-result-reviews.ts");
  const args = expandSlices(process.argv.slice(2));
  if (args[0] === "--open") {
    for (const pmid of args.slice(1)) console.log(JSON.stringify(await openQuestions(pmid), null, 2));
    return;
  }
  if (args[0] === "--unanswered") {
    let left = 0;
    for (const pmid of args.slice(1)) {
      const open = await unanswered(pmid);
      left += open.length;
      for (const l of open) console.log(`${pmid} ${l}`);
    }
    console.log(left ? `${left} without a decision` : "Every question and endpoint has a decision.");
    if (left) process.exitCode = 1;
    return;
  }
  const problems = await checkReviews(args.length ? args : undefined);
  console.log(problems.length ? problems.join("\n") : "Every review file checks.");
  if (problems.length) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("check-paper-result-reviews.ts")) main().catch(e => { console.error(e); process.exit(1); });
