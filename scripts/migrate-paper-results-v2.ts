/**
 * Builds the version 2 result layer (src/lib/paper-result-v2.ts) from every stored version 1 result and proves that
 * nothing was lost (docs/proposals/paper-result-schema-v2-reconciled.md).
 *
 *   npx tsx scripts/migrate-paper-results-v2.ts [--in <file>] [--out <file>] [--json] [--report <file>] [--papers <file>]
 *
 * By default it reads `paperResults` from src/data/paper-results.ts: every results file and pool, merged and corrected
 * as the site reads them. `--in` reads one `{ pmid: results[] }` file instead. It prints, per version 1 kind, how many
 * results converted, how many validate, and every version 1 value it could not find in the version 2 output.
 * `--out` writes the version 2 documents keyed by PubMed id; `--report` writes the report as JSON; `--papers` writes one
 * line per paper with its open questions, endpoints without an id, review file and cancers, which the backfill plan
 * (docs/proposals/paper-result-schema-v2-backfill.md) splits into slices. It changes nothing in the repository unless
 * told where to write.
 */
import fs from "node:fs";
import { PaperReviewSchema, type PaperReview } from "../src/lib/paper-result-v2";
import { migrateAll, type PaperContext } from "../src/lib/paper-result-v2-migrate";

/** The reviewers' decisions, one file per paper. */
export const REVIEW_DIR = "src/data/paper-result-reviews";

/** Every reader's decisions, keyed by PubMed id. A file's name and its pmid must agree. */
export function readReviews(dir = REVIEW_DIR): Record<string, PaperReview> {
  const out: Record<string, PaperReview> = {};
  if (!fs.existsSync(dir)) return out;
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith(".json")).sort()) {
    const review = PaperReviewSchema.parse(JSON.parse(fs.readFileSync(`${dir}/${file}`, "utf8")));
    if (`${review.pmid}.json` !== file) throw new Error(`${file} holds the review of ${review.pmid}`);
    out[review.pmid] = review;
  }
  return out;
}

type Arm = { name: string; regimen?: { drugId?: string }[] };
type PaperRecord = Omit<PaperContext, "arms"> & {
  pmid?: string; pubmedIndex?: { pmid: string }; trials?: string[]; studyDesign?: { arms?: Arm[] };
};

/** What each paper's record says about its arms, trials, endpoints, cohorts and biomarkers, with its review. */
export async function paperContexts(reviews: Record<string, PaperReview> = readReviews()): Promise<Record<string, PaperContext>> {
  const { graph } = await import("../src/lib/graph");
  const out: Record<string, PaperContext> = {};
  for (const p of graph().kind("paper") as unknown as PaperRecord[]) {
    const pmid = p.pmid ?? p.pubmedIndex?.pmid;
    if (!pmid) continue;
    const arms: NonNullable<PaperContext["arms"]> = (p.studyDesign?.arms ?? []).map(a => ({ record: "paper", name: a.name, regimen: a.regimen }));
    for (const trialId of p.trials ?? []) {
      for (const a of (graph().get(trialId) as { arms?: Arm[] } | undefined)?.arms ?? []) arms.push({ record: trialId, name: a.name, regimen: a.regimen });
    }
    out[pmid] = { endpoints: p.endpoints, cohorts: p.cohorts, biomarkerDefinitions: p.biomarkerDefinitions, arms, trials: p.trials, review: reviews[pmid] };
  }
  return out;
}

/** Every paper's version 1 results as the site reads them. */
export async function readAllResults(): Promise<Record<string, readonly unknown[]>> {
  const { paperResults } = await import("../src/data/paper-results");
  return paperResults;
}

async function main() {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : undefined; };
  const started = Date.now();
  const input = arg("--in") ? JSON.parse(fs.readFileSync(arg("--in")!, "utf8")) : await readAllResults();
  const { output, report } = migrateAll(input, await paperContexts());
  if (arg("--out")) fs.writeFileSync(arg("--out")!, JSON.stringify(output) + "\n");
  if (arg("--report")) fs.writeFileSync(arg("--report")!, JSON.stringify(report, null, 2) + "\n");
  if (arg("--papers")) {
    const { graph } = await import("../src/lib/graph");
    const cancersOf = new Map<string, string[]>();
    for (const p of graph().kind("paper") as unknown as { pmid?: string; pubmedIndex?: { pmid: string }; cancers?: string[] }[]) {
      const pmid = p.pmid ?? p.pubmedIndex?.pmid;
      if (pmid) cancersOf.set(pmid, p.cancers ?? []);
    }
    const reviewed = readReviews();
    const lines = Object.entries(output).map(([pmid, doc]) => {
      const issues: Record<string, number> = {};
      for (const q of doc.review ?? []) issues[q.issue] = (issues[q.issue] ?? 0) + 1;
      const endpointsWithoutId = Object.values(doc.endpoints).filter(e => !e.canonical && e.idFrom !== "review" && e.type !== "patient-reported" && e.type !== "biomarker").length;
      return JSON.stringify({ pmid, results: doc.results.length, issues, endpointsWithoutId, reviewed: pmid in reviewed, cancers: cancersOf.get(pmid) ?? [] });
    });
    fs.writeFileSync(arg("--papers")!, lines.join("\n") + "\n");
  }
  if (process.argv.includes("--json")) { console.log(JSON.stringify(report, null, 2)); return; }
  console.log(`${report.results} results in ${report.papers} papers (${Math.round((Date.now() - started) / 1000)} s)\n`);
  console.log("v1 kind".padEnd(28) + "v2 kind".padEnd(20) + "results  converted  valid  not carried  under another group");
  for (const k of report.byKind) {
    console.log(k.kind.padEnd(28) + k.v2.padEnd(20) + String(k.results).padStart(7) + String(k.converted).padStart(11) + String(k.valid).padStart(7)
      + String(k.uncoveredValues).padStart(13) + String(k.misplacedNumbers).padStart(21));
  }
  console.log(`\nRegistries: ${JSON.stringify(report.registries)}`);
  console.log(`For review: ${JSON.stringify(report.review)}`);
  const problems = report.byKind.flatMap(k => k.problems);
  if (problems.length) console.log(`\nNot carried:\n${problems.slice(0, 200).join("\n")}${problems.length > 200 ? `\n... and ${problems.length - 200} more` : ""}`);
  if (report.invalidPapers.length) console.log(`\nInvalid:\n${report.invalidPapers.slice(0, 200).join("\n")}${report.invalidPapers.length > 200 ? `\n... and ${report.invalidPapers.length - 200} more` : ""}`);
  if (problems.length || report.invalidPapers.length) process.exitCode = 1;
}

if (process.argv[1]?.endsWith("migrate-paper-results-v2.ts")) main().catch(e => { console.error(e); process.exit(1); });
