import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool447-biomarkers-2026-12.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Two biomarker studies with no randomised comparison.
//
// 36531232 (Zhang, HLA loss of heterozygosity in lung cancer): only the survival medians in the reused dataset of
// patients given immune checkpoint inhibitors are read into a slice. The article calls the patients advanced and
// reports no stage, line of treatment or drug names, so the binding is to stage III or IV NSCLC with a checkpoint
// inhibitor strategy and the defeater says what is missing.
//
// 38429524 (Gunjur, gut microbial signature in CA209-538): unbound. The discovery cohort mixes upper gastrointestinal
// and biliary, neuroendocrine and rare gynaecological cancers, which no single slice represents, and the external
// melanoma results are classifier AUCs, which a reading cannot cite.
const population = { cancer: "nsclc", clinicalStage: ["III", "IV"] } as const satisfies Situation;

const designs = {
  hlaLoh: { slice: "metastatic-nsclc", population, intervention: [{ kind: "strategy", id: "immune-checkpoint-inhibitor" }], comparator: [], comparatorKind: "none" },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p447-hl-ici89", n: 89,
        description: "Patients with NSCLC treated with immune checkpoint inhibitors in a public dataset from Anagnostou and colleagues, reanalysed by Zhang and colleagues by HLA class I loss of heterozygosity. Stage, line of treatment and drugs are not reported in the article.",
      },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const cohort = "In Zhang and colleagues' reanalysis of a public dataset of 89 patients with NSCLC treated with immune checkpoint inhibitors";

export const pool447 = definePool({
  pool: 447, results: batch, prefix: "p447-hl-ici-", additions, designs,
  limits: {
    medians: "The article gives no group sizes, confidence intervals, follow-up or test result for this comparison, and it does not report stage, line of treatment or which drugs were given. The data come from 89 patients in a dataset published by another group.",
  },
  readings: [
    ["os", "hlaLoh", "overall-survival", "medians", `${cohort}, median overall survival was 17 months in patients whose tumours had HLA loss of heterozygosity and was not reached in patients without it. The article text reports no interval or test for this comparison.`],
    ["pfs", "hlaLoh", "progression-free-survival", "medians", `${cohort}, median progression-free survival was 3 months in patients whose tumours had HLA loss of heterozygosity and 11 months in patients without it. The article text reports no interval or test for this comparison.`],
  ],
  rules: {
    // A prognosis claim raises no confounding doubt for a note to answer. The no-control defeater states the limit.
    applicability: () => ({}),
    kind: () => "prognosis",
    inference: () => "prognostic-association",
    uncontrolled: {
      when: () => true,
      note: "Every patient received immune checkpoint inhibitors and the groups were defined by a tumour marker, not by treatment, so this result cannot show whether HLA loss of heterozygosity changes the benefit of treatment. ",
    },
  },
});
