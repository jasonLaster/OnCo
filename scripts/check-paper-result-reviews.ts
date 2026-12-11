/**
 * Lists a paper's open questions under the version 2 result schema, and checks the decisions a reader writes for
 * them in src/data/paper-result-reviews/<pmid>.json.
 *
 *   npx tsx scripts/check-paper-result-reviews.ts --open <pmid>...   what is still open, with the arms on record
 *   npx tsx scripts/check-paper-result-reviews.ts [<pmid>...]        check review files (all of them when none named)
 *
 * A check fails when a file does not parse, names a group or endpoint no result uses, links an arm that is not in the
 * record it names, names a drug or trial the corpus does not hold, or makes the migration throw.
 */
import { z } from "zod";
import { PaperResultSchema } from "../src/lib/paper-result";
import { PaperResultsV2Schema } from "../src/lib/paper-result-v2";
import { migratePaper, paperContexts, readAllResults, readReviews } from "./migrate-paper-results-v2";

/** A label that speaks of adverse events, toxicity or complications as a whole, not one named event. */
export const ANY_ADVERSE_EVENT = /adverse events?|\bAEs?\b|toxic|complications?\b/i;

export async function checkReviews(pmids?: string[]): Promise<string[]> {
  const problems: string[] = [];
  let reviews: ReturnType<typeof readReviews>;
  try {
    reviews = readReviews();
  } catch (e) {
    return [`A review file does not parse: ${(e as Error).message}`];
  }
  const all = readAllResults();
  const contexts = await paperContexts();
  const { graph } = await import("../src/lib/graph");
  for (const pmid of pmids ?? Object.keys(reviews)) {
    const review = reviews[pmid];
    if (!review) { problems.push(`${pmid}: no review file`); continue; }
    if (!all[pmid]) { problems.push(`${pmid}: no results for this paper`); continue; }
    const context = contexts[pmid] ?? {};
    for (const [label, e] of Object.entries(review.endpoints ?? {})) {
      if (e.canonical === "adverse-events" && !ANY_ADVERSE_EVENT.test(label)) problems.push(`${pmid} ${label}: names one event, so it is adverse-event-term, not adverse-events`);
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
  const all = readAllResults();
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

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--open") {
    for (const pmid of args.slice(1)) console.log(JSON.stringify(await openQuestions(pmid), null, 2));
    return;
  }
  const problems = await checkReviews(args.length ? args : undefined);
  console.log(problems.length ? problems.join("\n") : "Every review file checks.");
  if (problems.length) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("check-paper-result-reviews.ts")) main().catch(e => { console.error(e); process.exit(1); });
