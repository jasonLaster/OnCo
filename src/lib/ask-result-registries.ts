/**
 * Server only: the version 3 registry views Ask reads for a paper's reported results (src/lib/ask-paper-results.ts).
 * scripts/build-api.ts writes them into each paper's entity record, so the browser reads reviewed endpoint ids,
 * linked arms, subgroup levels and attribution without loading the corpus. Never import this from a client module:
 * it reaches the corpus graph (src/lib/client-bundle.test.ts).
 */
import { compactRegistries, resultRegistries, type PaperResultRegistries } from "./ask-paper-results";
import { setResultRegistrySource, type EntityLike } from "./ask";
import { paperResultsV3Reader } from "./paper-results-v3";

// Registry views need no reasoning cohort ids: a parent label becomes a population of its paper.
const reader = () => paperResultsV3Reader(NO_COHORTS);
const NO_COHORTS = new Set<string>();

const pmidOf = (e: { pmid?: string; pubmedIndex?: { pmid?: string } }) => e.pmid ?? e.pubmedIndex?.pmid;

/** One paper's registry views, or undefined when the corpus holds no results for it. A paper whose results do not
 * convert to version 3 throws, as the v3 migration test requires of every paper. */
export function paperResultRegistries(pmid: string): PaperResultRegistries | undefined {
  const doc = reader().get(pmid);
  return doc && compactRegistries(resultRegistries(doc));
}

/** The registry views of a paper entity's own `reportedResults`, only when they are the corpus rows for its PMID. */
export function entityResultRegistries(e: EntityLike): PaperResultRegistries | undefined {
  const pmid = e.kind === "paper" ? pmidOf(e as EntityLike & { pmid?: string; pubmedIndex?: { pmid?: string } }) : undefined;
  const registries = pmid && e.reportedResults?.length ? paperResultRegistries(pmid) : undefined;
  return registries && registries.rows.length === e.reportedResults!.length ? registries : undefined;
}

/** For server-side Ask (scripts, evals): entity records read from the graph get their registry views on first use. */
export function installAskResultRegistries() {
  setResultRegistrySource(entityResultRegistries);
}
