import type { EntityInput } from "@/lib/schema";
import type { Spike, SpikeSupplement } from "./index";
import { prostateFulltextPapers, prostateFulltextTrials, prostateTrialFacts } from "../prostate-fulltext";

/**
 * The prostate cancer papers read in full in December 2026 that had no record (../prostate-fulltext.ts). Each becomes a
 * key paper of the trial it reports, failing that of the first technology, drug or cancer it studied. The allocation,
 * arms and sample size the papers state are merged onto the new registry records, or supplemented onto trials held
 * elsewhere.
 */
const anchor = (p: (typeof prostateFulltextPapers)[number]): string =>
  p.trials?.[0] ?? p.technologies?.[0] ?? p.drugs?.[0] ?? p.cancers?.[0] ?? "prostate";

const newTrialIds = new Set(prostateFulltextTrials.map(t => t.id));
const strip = ({ sourcePmids: _, ...f }: (typeof prostateTrialFacts)[string]) => f;
const trials = prostateFulltextTrials.map(t => (prostateTrialFacts[t.id] ? { ...t, ...strip(prostateTrialFacts[t.id]) } : t));
const factSupplements = Object.entries(prostateTrialFacts)
  .filter(([id]) => !newTrialIds.has(id))
  .map(([id, f]) => ({ id, ...strip(f) })) as SpikeSupplement[];
const supplements: SpikeSupplement[] = [...prostateFulltextPapers.map(p => ({ id: anchor(p), keyPapers: [p.id!] })), ...factSupplements];

const spike: Spike = {
  cancerId: "prostate",
  entities: [...prostateFulltextPapers, ...trials] as EntityInput[],
  supplements: [...supplements, { id: "imbassador250", keyPapers: ["paper-imbassador250-powles-nat-med-2022"] }],
  patch: {},
};
export default spike;
