/**
 * The version 2 result layer (src/lib/paper-result-v2.ts) over every paper the site reads, converted once from
 * `paperResults` with each paper's record and review file (docs/proposals/paper-result-schema-v2-reconciled.md).
 * Version 1 stays the stored form; this is the typed layer derived from it, and readers move to it one at a time.
 * The first is `citableResults()` in src/data/reasoning/index.ts, which takes every result's id from here. Ids are
 * worked out for every paper at once; a paper's document only when it is first read, so the graph's cold start does
 * not pay for converting 69,500 results it does not read.
 *
 * Review files come from the generated index beside them (scripts/build-paper-result-review-index.ts), not from the
 * file system, so a page bundle or the edition writer reads the same decisions as a script.
 */
import { paperResults } from "@/data/paper-results";
import * as reviewFiles from "@/data/paper-result-reviews";
import { graph } from "@/lib/graph";
import type { PaperResult } from "@/lib/paper-result";
import { PaperReviewSchema, type PaperResultsV2, type PaperReview } from "@/lib/paper-result-v2";
import { migratePaper, resultIds, type PaperContext } from "@/lib/paper-result-v2-migrate";

/** Every review file, keyed by PubMed id. A file's name and the pmid it holds must agree. */
export function paperReviews(): Record<string, PaperReview> {
  const out: Record<string, PaperReview> = {};
  for (const [name, raw] of Object.entries(reviewFiles)) {
    if (!/^r\d+$/.test(name)) continue;
    const review = PaperReviewSchema.parse(raw);
    if (`r${review.pmid}` !== name) throw new Error(`${name.slice(1)}.json holds the review of ${review.pmid}`);
    out[review.pmid] = review;
  }
  return out;
}

type Arm = { name: string; regimen?: { drugId?: string }[] };
type PaperRecord = Omit<PaperContext, "arms"> & {
  pmid?: string; pubmedIndex?: { pmid: string }; trials?: string[]; studyDesign?: { arms?: Arm[] };
};

/** What each paper's record says about its arms, trials, endpoints, cohorts and biomarkers, with its review. */
export function paperContexts(reviews: Record<string, PaperReview> = paperReviews()): Record<string, PaperContext> {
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

/** One paper's results in version 2, and why its review was set aside if it was. */
function convertPaper(pmid: string, results: readonly PaperResult[], context: PaperContext = {}, ids?: readonly string[]): { doc: PaperResultsV2; problem?: string } {
  const rs = results as PaperResult[];
  const idList = ids ? [...ids] : undefined;
  try {
    return { doc: migratePaper(rs, context, idList) };
  } catch (e) {
    if (!context.review) throw new Error(`Results of ${pmid} do not convert to version 2: ${(e as Error).message}`);
    return { doc: migratePaper(rs, { ...context, review: undefined }, idList), problem: `${pmid}: ${(e as Error).message}` };
  }
}

/**
 * Converts every paper's results, with its context, all at once: for scripts and tests. A review decision that no
 * longer applies (a pool relabelled the group or endpoint it decides) is not allowed to take the paper down: the
 * paper is converted without its review and the reason is kept in `problems`. Result ids do not depend on the review,
 * so nothing that cites the paper moves. A result version 2 cannot hold at all still throws, as the migration test
 * requires of every result.
 */
export function convertPaperResults(
  results: Record<string, readonly PaperResult[]>, contexts: Record<string, PaperContext>,
): { output: Record<string, PaperResultsV2>; problems: string[] } {
  const output: Record<string, PaperResultsV2> = {};
  const problems: string[] = [];
  for (const [pmid, rs] of Object.entries(results)) {
    const { doc, problem } = convertPaper(pmid, rs, contexts[pmid]);
    output[pmid] = doc;
    if (problem) problems.push(problem);
  }
  return { output, problems };
}

// `paperResults` is complete once its module has loaded, whether or not the reasoning graph has
// (src/data/paper-results-import-order.test.ts), so everything below is worked out on first use and kept.

let ids: Readonly<Record<string, readonly string[]>> | undefined;
/**
 * Every paper's version 2 result ids, in the order of its version 1 results: a result's name when it has one, its
 * content id otherwise. Ids are a function of the version 1 results alone (`resultIds`), so they are known without
 * converting a paper, and they are the ids `paperResultsV2()` gives each paper's results.
 */
export function paperResultIdsV2(): Readonly<Record<string, readonly string[]>> {
  if (!ids) {
    const out: Record<string, readonly string[]> = {};
    for (const [pmid, rs] of Object.entries(paperResults)) {
      try {
        out[pmid] = resultIds(rs);
      } catch (e) {
        throw new Error(`Results of ${pmid} have no version 2 ids: ${(e as Error).message}`);
      }
    }
    ids = out;
  }
  return ids;
}

let contexts: Record<string, PaperContext> | undefined;
let docs: Readonly<Record<string, PaperResultsV2>> | undefined;
const converted = new Map<string, PaperResultsV2>();
const problems = new Map<string, string>();

function convertOnce(pmid: string): PaperResultsV2 {
  let doc = converted.get(pmid);
  if (!doc) {
    contexts ??= paperContexts();
    const out = convertPaper(pmid, paperResults[pmid], contexts[pmid], paperResultIdsV2()[pmid]);
    if (out.problem) problems.set(pmid, out.problem);
    converted.set(pmid, doc = out.doc);
  }
  return doc;
}

/**
 * Every paper's results in version 2, keyed by PubMed id, in the order of `paperResults`, each paper's results in
 * their version 1 order. A paper is converted the first time it is read, with its record and review file, and kept:
 * a page that reads one paper pays for that paper, and the reasoning graph, which needs only ids, pays for none.
 * Reading every entry converts every paper. The documents are not parsed here: scripts/migrate-paper-results-v2.test.ts
 * validates every one of them on every run.
 */
export function paperResultsV2(): Readonly<Record<string, PaperResultsV2>> {
  if (!docs) {
    const out = {} as Record<string, PaperResultsV2>;
    // A getter per paper, and no setter: the object reads like a plain record and cannot be written to.
    for (const pmid of Object.keys(paperResults)) Object.defineProperty(out, pmid, { enumerable: true, get: () => convertOnce(pmid) });
    docs = Object.preventExtensions(out);
  }
  return docs;
}

/** Review decisions that no longer apply, one line each; that paper was converted without its review. Converts every paper. */
export function paperResultsV2Problems(): readonly string[] {
  return Object.keys(paperResults).filter(pmid => convertOnce(pmid) && problems.has(pmid)).map(pmid => problems.get(pmid)!);
}
