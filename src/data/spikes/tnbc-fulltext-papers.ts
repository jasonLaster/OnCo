import type { EntityInput } from "@/lib/schema";
import type { Spike, SpikeSupplement } from "./index";
import { papersFulltext202612 } from "../papers-fulltext-2026-12";
import { fulltextParentTrials, trialFacts } from "../fulltext-parent-trials";

/**
 * The hundred papers read in full in December 2026 (../papers-fulltext-2026-12.ts), and the links that make each one
 * reachable from the record it is about. A paper becomes a key paper of the trial it reports or analyses; failing
 * that, of the first technology it names; failing that, of its first drug; failing that, of its first cancer. The
 * paper's own relation arrays were written from the article, so the link follows what the article studied.
 *
 * The trials those papers report and the corpus lacked are registry records in ../fulltext-parent-trials.ts; the
 * allocation, arms and sample size the papers state are merged onto them, or supplemented onto trials held elsewhere.
 */
const anchor = (p: (typeof papersFulltext202612)[number]): string =>
  p.trials?.[0] ?? p.technologies?.[0] ?? p.drugs?.[0] ?? p.cancers?.[0] ?? "tnbc";

const newTrialIds = new Set(fulltextParentTrials.map(t => t.id));
/** Trial facts for trials another file owns: allocation, arms and sample size as the papers state them. */
const factSupplements: SpikeSupplement[] = Object.entries(trialFacts)
  .filter(([id]) => !newTrialIds.has(id))
  .map(([id, { sourcePmids: _, ...facts }]) => ({ id, ...facts }));
const supplements: SpikeSupplement[] = [...papersFulltext202612.map(p => ({ id: anchor(p), keyPapers: [p.id] })), ...factSupplements];

const spike: Spike = {
  cancerId: "tnbc",
  entities: [...papersFulltext202612, ...fulltextParentTrials] as EntityInput[],
  supplements,
  patch: {},
};
export default spike;
