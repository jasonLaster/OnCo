/**
 * Every paper's version 2 result ids (src/lib/paper-result-v2.ts), apart from the documents in
 * src/data/paper-results-v2.ts so that a reader that needs only ids, the reasoning graph's `citableResults()` and the
 * Convex rekey, loads neither the review files nor the corpus graph.
 */
import { convexEdition } from "@/lib/convex-edition";
import { resultIds } from "@/lib/paper-result-v2-migrate";

let ids: Readonly<Record<string, readonly string[]>> | undefined;

/** Seed the cached v2 ids from a verified prebuilt reasoning snapshot. */
export function seedPaperResultIdsV2(precomputed: Readonly<Record<string, readonly string[]>>): void {
  if (!ids) ids = precomputed;
}

/**
 * Every paper's version 2 result ids, in the order of its version 1 results: a result's name when it has one, its
 * content id otherwise. Ids are a function of the version 1 results alone (`resultIds`), so they are known without
 * converting a paper, and they are the ids `paperResultsV2()` gives each paper's results. Worked out on first call
 * and kept: `paperResults` is complete once its module has loaded (src/data/paper-results-import-order.test.ts).
 */
export function paperResultIdsV2(): Readonly<Record<string, readonly string[]>> {
  if (!ids) {
    const edition = convexEdition();
    if (!edition) throw new Error("Convex edition is unavailable. Run: bun run convex:materialize");
    const out: Record<string, readonly string[]> = {};
    for (const [pmid, rs] of Object.entries(edition.paperResults)) {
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
