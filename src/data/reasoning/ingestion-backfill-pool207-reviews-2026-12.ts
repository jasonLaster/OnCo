import batch from "../paper-results-fulltext-pool207-reviews-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { DEFAULT_RULES, definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { INITIAL } from "./glioblastoma-mgmt/situations";

// Cached JATS SHA-256
// PMC6438173 b8148592c1332a030292218d81b3cdf0e5eecf7e65e3a82b423a7b945c2d5988
// PMC4154969 b70b3cf5e94106ecfac36a94f48bd2f69d9193ea4e58e8469250dede6d59e506
// The metformin review counts incident cancers and cancer deaths among people with diabetes.
// No slice describes this population. Keep these results on the paper, outside treatment claims.

const additions: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p207-gbm", n: 41117, description: "Unique patients across the glioblastoma resection review. Each comparison used a subset." },
    { id: "p207-gbm-os", containedIn: "p207-gbm", description: "Studies contributing overall survival by extent of resection." },
    { id: "p207-gbm-class", containedIn: "p207-gbm-os", description: "Overall survival studies that the reviewers rated class II." },
    { id: "p207-gbm-pfs", containedIn: "p207-gbm", overlapsWith: ["p207-gbm-os"], description: "Studies contributing progression outcomes by extent of resection." },
  ] },
};

const surgery = (operation: string, comparison: string): PoolDesign => ({
  slice: "glioblastoma-mgmt", population: INITIAL, comparatorKind: "active",
  intervention: [{ kind: "procedure", id: operation }],
  comparator: [{ kind: "procedure", id: comparison }],
});

const designs = {
  gross: surgery("gross-total-resection", "subtotal-resection"),
  subtotal: surgery("subtotal-resection", "brain-biopsy"),
  any: surgery("any-glioma-resection", "brain-biopsy"),
};

const limits = {
  selection: "Age, general health, tumour size and location differed between groups. These differences could explain part of the association.",
  partial: "The subtotal group included partial removals. The studies used different definitions and people who had only a biopsy may have had a different outlook from the start.",
  pooled: "This comparison combines different amounts of tumour removal. It cannot establish how much can safely be removed for an individual.",
  progression: "Few studies reported progression. How they judged tumour growth and which patients could have surgery may both have affected the result.",
  subset: "These patients also contributed to the main analysis. Restricting it to higher quality studies cannot remove all differences between the surgery groups.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["gtr-death-1y", "gross", "overall-survival", "selection",
    "People who had all visible tumour removed had a lower risk of death at one year than those who had part removed. The risk ratio was 0.62."],
  ["gtr-death-2y", "gross", "overall-survival", "selection",
    "At two years, the risk ratio for death was 0.84 for removal of all visible tumour compared with partial removal."],
  ["str-death-1y", "subtotal", "overall-survival", "partial",
    "At one year, people who had part of the tumour removed had a lower risk of death than those who had a biopsy alone. The risk ratio was 0.85."],
  ["str-death-2y", "subtotal", "overall-survival", "partial",
    "At two years, the review found no clear difference in mortality between partial removal and biopsy alone. The risk ratio was 0.99."],
  ["any-death-1y", "any", "overall-survival", "pooled",
    "The risk ratio for death at one year was 0.77 for any tumour removal compared with biopsy alone."],
  ["any-death-2y", "any", "overall-survival", "pooled",
    "At two years, the risk ratio for death was 0.94 for any tumour removal compared with biopsy alone. The rounded interval reached 1."],
  ["class-death-1y", "gross", "overall-survival", "subset",
    "In the higher quality studies, the risk ratio for death at one year was 0.62 for removal of all visible tumour compared with partial removal."],
  ["class-death-2y", "gross", "overall-survival", "subset",
    "In the higher quality studies, the difference in mortality at two years between removal of all visible tumour and partial removal was uncertain. The risk ratio was 0.72."],
  ["gtr-progression-6m", "gross", "progression-free-survival", "progression",
    "At six months, the review found no clear difference in progression between removal of all visible tumour and partial removal. The risk ratio was 0.72."],
  ["gtr-progression-1y", "gross", "progression-free-survival", "progression",
    "At one year, the risk ratio for progression was 0.66 for removal of all visible tumour compared with partial removal."],
  ["str-progression-6m", "subtotal", "progression-free-survival", "progression",
    "At six months, the risk ratio for progression was 0.72 for partial removal compared with biopsy alone. The interval reached 1."],
  ["str-progression-1y", "subtotal", "progression-free-survival", "progression",
    "At one year, the review found no clear difference in progression between partial removal and biopsy alone. The risk ratio was 0.96."],
  ["any-progression-6m", "any", "progression-free-survival", "progression",
    "The risk ratio for progression at six months was 0.61 for any tumour removal compared with biopsy alone."],
  ["any-progression-1y", "any", "progression-free-survival", "progression",
    "At one year, the difference in progression between any tumour removal and biopsy alone was uncertain. The risk ratio was 0.84."],
];

export const pool207 = definePool({
  pool: 207, prefix: "p207-", results: batch, additions, designs, limits, readings,
  rules: {
    inference: () => "systematic-review",
    applicability: (row, context) => ({
      ...DEFAULT_RULES.applicability(row, context),
      confounded: limits.selection,
    }),
  },
});
