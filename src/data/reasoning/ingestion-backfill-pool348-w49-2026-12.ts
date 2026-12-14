import batch from "../paper-results-fulltext-pool348-w49-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { AFTER_ARPI } from "./metastatic-prostate/situations";

// PMC10852404 (CYPIDES, JATS; its supplement is not open access) and PMC11067800 (Ethiopian cervical follow-up,
// JATS plus the supplement DOCX files).
// CYPIDES phase 2 entered only men with AR ligand-binding domain mutations. The situation vocabulary cannot express
// that, so only the first phase, which did not require a mutation, is bound.
// The Ethiopian study compares no treatments and stays at paper level.
const additions: Record<string, SliceAddition> = {
  "metastatic-prostate": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p348-cypides-p1", n: 47, description: "CYPIDES first-phase participants given opevesostat, at all doses tested." },
    { id: "p348-cypides-p1-psa", n: 42, containedIn: "p348-cypides-p1", description: "First-phase participants counted in the PSA response." },
    { id: "p348-cypides-p1-recist", n: 18, containedIn: "p348-cypides-p1", description: "First-phase participants whose soft-tissue tumours could be assessed on imaging." },
  ] },
};

const designs = {
  opevesostat: { slice: "metastatic-prostate", population: AFTER_ARPI, comparatorKind: "none",
    intervention: ["opevesostat"], regimen: "Dose escalation, with glucocorticoid and mineralocorticoid replacement" },
} satisfies Record<string, PoolDesign>;

const limits = {
  psa: "The doses varied, only some treated men are counted and a fall in PSA does not establish longer life.",
  scan: "Only a small number of men had tumours that could be assessed on imaging.",
  time: "The doses varied and men with and without AR mutations are mixed. Without a comparison group, the time cannot be credited to the drug.",
  harm: "Most men in this part had higher doses than the dose chosen later, and replacement steroids changed as the study went on.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["p1-psa50", "opevesostat", "psa-response", "psa",
    "In the CYPIDES dose-finding part, PSA fell by half or more in 16 of 42 men given opevesostat."],
  ["p1-partial-response", "opevesostat", "objective-response", "scan",
    "In the CYPIDES dose-finding part, tumours shrank partly in 3 of 18 men who could be assessed."],
  ["p1-psa-progression", "opevesostat", "progression-free-survival", "time",
    "In the CYPIDES dose-finding part, the median time to PSA progression or death was 7 months."],
  ["p1-imaging-pfs", "opevesostat", "radiographic-progression-free-survival", "time",
    "In the CYPIDES dose-finding part, the median time to progression on imaging or death was 5 months."],
  ["p1-ai", "opevesostat", "adverse-event", "harm",
    "In the CYPIDES dose-finding part, adrenal insufficiency affected 17 of 47 men given opevesostat despite steroid replacement."],
  ["p1-g3-ae", "opevesostat", "adverse-event", "harm",
    "In the CYPIDES dose-finding part, 33 of 47 men had a severe or worse adverse event, from any cause."],
  ["p1-related-g3", "opevesostat", "adverse-event", "harm",
    "In the CYPIDES dose-finding part, 21 of 47 men had a severe or worse adverse event that investigators linked to opevesostat."],
  ["p1-sae", "opevesostat", "adverse-event", "harm",
    "In the CYPIDES dose-finding part, 29 of 47 men had a serious adverse event, from any cause."],
  ["p1-ae-discontinuation", "opevesostat", "treatment-discontinuation", "harm",
    "In the CYPIDES dose-finding part, adverse events led 20 of 47 men to stop opevesostat permanently."],
];

export const pool348 = definePool({
  pool: 348, prefix: "p348-", results: batch, additions, designs, limits, readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "There was no comparison group. The eligibility criteria required a prior taxane, but the baseline table includes men who had never received one. These results cannot isolate either group. " },
  },
});
