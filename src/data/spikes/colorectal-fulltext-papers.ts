import type { EntityInput } from "@/lib/schema";
import type { Spike, SpikeSupplement } from "./index";
import { colorectalPaperSupplements, colorectalParentTrials, colorectalTrialFacts, papersFulltextColorectal } from "../papers-fulltext-colorectal";

/**
 * Links each colorectal paper read in full (../papers-fulltext-colorectal.ts) to the record it is about: its trial,
 * failing that its first technology, drug or cancer. Records other files own receive only what they lacked.
 */
const anchor = (p: (typeof papersFulltextColorectal)[number]): string =>
  p.trials?.[0] ?? p.technologies?.[0] ?? p.drugs?.[0] ?? p.cancers?.[0] ?? "colorectal";

const newTrialIds = new Set(colorectalParentTrials.map(t => t.id));
const factSupplements: SpikeSupplement[] = Object.entries(colorectalTrialFacts)
  .filter(([id]) => !newTrialIds.has(id))
  .map(([id, { sourcePmids: _, ...facts }]) => ({ id, ...facts }));

const spike: Spike = {
  cancerId: "colorectal",
  entities: [...papersFulltextColorectal, ...colorectalParentTrials] as EntityInput[],
  supplements: [...papersFulltextColorectal.map(p => ({ id: anchor(p), keyPapers: [p.id] })), ...colorectalPaperSupplements, ...factSupplements],
  patch: {},
};
export default spike;
