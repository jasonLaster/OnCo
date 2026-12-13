import batch from "../paper-results-fulltext-pool188-abstract-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { active } from "./salivary-gland/situations";
import { relapse } from "./t-cell-lymphoma/situations";

// Every span is from the PubMed abstract. On 12 December 2026 the full text of all four papers was unreachable:
// Europe PMC's fullTextXML returned HTTP 500 for every PMCID, and NCBI's PMC efetch returns no body because the
// publishers (JCO, Annals of Oncology, Blood) do not allow XML download. Rows a full text would add (lenvatinib and
// axitinib harms by grade, PROPEL's response interval and subgroups, ASCEMBL's subgroups) are a named gap, not a guess.
//
// ASCEMBL's primary-analysis harms (p188-asc-*) are superseded by the week 96 report (cml-ascembl-severe and
// cml-ascembl-stop name them in `supersedes`), so no claim reads them: a head claim cites the latest cut.
// p188-axi-shrinkage, p188-axi-stable and p188-propel-dor have no endpoint in the binding vocabulary and stay unbound.

const designs = {
  lenvatinib: { slice: "salivary-gland", population: active, intervention: ["lenvatinib"], comparator: [], comparatorKind: "none" },
  pralatrexate: { slice: "t-cell-lymphoma", population: relapse, intervention: ["pralatrexate"], comparator: [], comparatorKind: "none" },
} satisfies Record<string, PoolDesign>;

const limits = {
  lenPfs: "Few participants had progressed when the median was estimated, so it is uncertain. The report does not say when timing began.",
  lenHarm: "These are the commonest severe side effects the report lists. Rarer severe harms are not counted here.",
  lenStop: "Stopping for drug-related issues covers more than one severe side effect, and the report does not break the reasons down.",
  propelResponse: "Response was judged by independent central review. A response does not show that people lived longer.",
  propelSurvival: "The report does not say when timing began. Without a comparison group, survival also reflects who enrolled.",
  propelHarm: "These are the commonest severe side effects the report lists. Rarer severe harms are not counted here.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["len-pfs", "lenvatinib", "progression-free-survival", "lenPfs",
    "Median progression-free survival with lenvatinib was 17.5 months, estimated from only eight progression events."],
  ["len-hypertension", "lenvatinib", "adverse-event", "lenHarm",
    "On lenvatinib, 28.1% of evaluable participants had grade 3 or 4 high blood pressure."],
  ["len-oral-pain", "lenvatinib", "adverse-event", "lenHarm",
    "On lenvatinib, 9.4% of evaluable participants had grade 3 or 4 mouth pain."],
  ["len-stop", "lenvatinib", "treatment-discontinuation", "lenStop",
    "Of 32 evaluable participants, 18 stopped lenvatinib because of drug-related issues."],
  ["propel-cr", "pralatrexate", "complete-response", "propelResponse",
    "With pralatrexate alone, 12 of 109 evaluable people had a complete response (11%)."],
  ["propel-pfs", "pralatrexate", "progression-free-survival", "propelSurvival",
    "Median progression-free survival with pralatrexate alone was 3.5 months."],
  ["propel-os", "pralatrexate", "overall-survival", "propelSurvival",
    "Median overall survival with pralatrexate alone was 14.5 months."],
  ["propel-thrombocytopenia", "pralatrexate", "adverse-event", "propelHarm",
    "On pralatrexate, 32% had a grade 3 or 4 fall in platelets."],
  ["propel-mucositis", "pralatrexate", "adverse-event", "propelHarm",
    "On pralatrexate, 22% had grade 3 or 4 mouth sores and inflammation (mucositis)."],
  ["propel-neutropenia", "pralatrexate", "adverse-event", "propelHarm",
    "On pralatrexate, 22% had a grade 3 or 4 fall in neutrophils, the white cells that fight infection."],
  ["propel-anaemia", "pralatrexate", "adverse-event", "propelHarm",
    "On pralatrexate, 18% had grade 3 or 4 anaemia."],
];

const additions: Record<string, SliceAddition> = {
  "salivary-gland": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "t-cell-lymphoma": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p188-propel-responders", containedIn: "tcl-propel", n: 32, description: "PROPEL participants who responded to pralatrexate on central review." },
  ] },
};

export const pool188 = definePool({
  pool: 188, prefix: "p188-", results: batch, additions, designs, limits, readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "The study had no comparison group. " },
    // Every timed row is not-stated in its abstract; the claim carries no clock rather than a guessed one.
    timeOrigin: () => undefined,
  },
});
