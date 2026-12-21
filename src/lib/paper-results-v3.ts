/** Read the same corrected rows, stable IDs and review decisions as the v2 layer.
 * Build and validate only the requested publication, including its reviewed inventory. */
import { paperResults } from "@/data/paper-results";
import { paperContexts, paperResultIdsV2 } from "@/data/paper-results-v2";
import { argumentData } from "@/data/reasoning";
import { pilotPublications } from "@/data/reasoning/cohort-pilot";
import type { PaperResultsV3 } from "./paper-result-v3";
import { migratePaperV3, type PaperContext } from "./paper-result-v3-migrate";

const inventories = new Map(pilotPublications.map(p => [p.pmid, p]));
let contexts: Record<string, PaperContext> | undefined;
let cohorts: Set<string> | undefined;
let documents: Readonly<Record<string, PaperResultsV3>> | undefined;

/** Enumerating PMIDs is cheap. Reading a property converts that paper at most once. */
export function allPaperResultsV3(): Readonly<Record<string, PaperResultsV3>> {
  if (!documents) {
    const out: Record<string, PaperResultsV3> = Object.create(null);
    for (const pmid of Object.keys(paperResults)) {
      let doc: PaperResultsV3 | undefined;
      Object.defineProperty(out, pmid, {
        enumerable: true,
        get() {
          if (doc) return doc;
          contexts ??= paperContexts();
          cohorts ??= new Set(argumentData.cohorts.map(c => c.id));
          doc = migratePaperV3(pmid, paperResults[pmid], contexts[pmid], inventories.get(pmid), cohorts, paperResultIdsV2()[pmid]);
          return doc;
        },
      });
    }
    documents = Object.preventExtensions(out);
  }
  return documents;
}

export function paperResultsV3(pmid: string): PaperResultsV3 | undefined {
  return allPaperResultsV3()[pmid];
}

const testsByPaper = new Map<string, Map<string, string[]>>();

/** Only inventories supply reviewed links. Avoid migrating unlinked papers on graph queries.
 * The v3 validator has checked each target against analysis, family and tested level.
 * An unlinked test or a statement of effect modification never supplies a target. */
export function interactionTestsV3(pmid: string, resultId: string): readonly string[] | undefined {
  if (!inventories.has(pmid)) return;
  let byTarget = testsByPaper.get(pmid);
  if (!byTarget) {
    const doc = paperResultsV3(pmid);
    if (!doc) return;
    byTarget = new Map<string, string[]>();
    for (const test of doc.results) {
      if (test.statistic !== "interaction") continue;
      for (const id of test.appliesTo ?? []) {
        const tests = byTarget.get(id);
        if (tests) tests.push(test.id);
        else byTarget.set(id, [test.id]);
      }
    }
    testsByPaper.set(pmid, byTarget);
  }
  return byTarget.get(resultId);
}
