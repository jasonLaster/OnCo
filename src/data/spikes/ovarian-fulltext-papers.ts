import type { EntityInput } from "@/lib/schema";
import type { Spike, SpikeSupplement } from "./index";
import { papersFulltextOvarian202612 } from "../papers-fulltext-ovarian-2026-12";
import facts from "../fulltext-ovarian-facts.json";

/**
 * Links and supplements for the ovarian papers read in full (../papers-fulltext-ovarian-2026-12.ts). Each new paper
 * becomes a key paper of the trial it reports or analyses; failing that, of the first technology it names; failing
 * that, of its first drug; failing that, of its first cancer.
 *
 * The allocation, arms, sample size and eligibility that the papers state are supplemented onto the trial records the
 * corpus already holds. Supplements fill gaps only, so a hand-written value on a trial record wins.
 */
const anchor = (p: (typeof papersFulltextOvarian202612)[number]): string =>
  p.trials?.[0] ?? p.technologies?.[0] ?? p.drugs?.[0] ?? p.cancers?.[0] ?? "ovarian";

const { paperSupplements, trialFacts } = facts as unknown as {
  paperSupplements: SpikeSupplement[];
  trialFacts: Record<string, Record<string, unknown> & { sourcePmids: string[] }>;
};
const supplements: SpikeSupplement[] = [
  ...papersFulltextOvarian202612.map(p => ({ id: anchor(p), keyPapers: [p.id] })),
  ...paperSupplements,
  ...Object.entries(trialFacts).map(([id, { sourcePmids: _, ...f }]) => ({ id, ...f }) as SpikeSupplement),
];

const spike: Spike = {
  cancerId: "ovarian",
  entities: papersFulltextOvarian202612 as EntityInput[],
  supplements,
  patch: {},
};
export default spike;
