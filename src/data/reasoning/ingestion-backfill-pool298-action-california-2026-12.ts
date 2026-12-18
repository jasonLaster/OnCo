import batch from "../paper-results-fulltext-pool298-2026-12.json";
import { bct } from "./mastectomy-type/bindings";
import { breast } from "./mastectomy-type/situations";
import { definePool, intervalSpansOne } from "./ingestion-pool";

// PMC4539728 (ACTION) and PMC5747359 (California), read from the cached JATS with fulltext-digest.
//
// ACTION describes who had died or faced catastrophic spending a year after diagnosis. No treatment situation
// states that contrast, so its rows stay unbound. Its imputed analysis (Table S3) also changes whether some
// intervals include one, beyond the single change the prose names; those rows carry the sentence as a conflict.
// The stratified tables cover lower-middle and upper-middle income countries only. The low income group
// (Cambodia and Myanmar) has no table of its own. No interaction test is reported. Table S1 (stage by site)
// and the baseline distributions in Table 1 are not extracted.
//
// California: the supplement (eTables, including the age and stage stratified models) is not open access and
// could not be retrieved, so the age-stratified findings stay unrecorded. The authors prespecified no
// interaction tests. Table 1 counts 31 963 deaths against 24 283 in the mortality tables, which the paper
// does not reconcile; its vital status rows are not extracted. Table 6 labels a row with the modelled
// alternative and its block with the operation received. The XML groups thousands with a plain space, which
// is written here as a thin space so the number check can read each count.
const bilateral = [{ kind: "procedure" as const, id: "bilateral-mastectomy" }];
const unilateral = [{ kind: "procedure" as const, id: "unilateral-mastectomy" }];
const design = { slice: "mastectomy-type", population: breast, comparatorKind: "active" as const };

export const pool298 = definePool({
  pool: 298,
  results: batch,
  prefix: "p298-",
  additions: {
    "mastectomy-type": {
      cohorts: [{ id: "p298-ca-mortality", containedIn: "mst-california", description: "California registry women included in the mortality analyses", n: 174917 }],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    unilateral: { ...design, intervention: unilateral, comparator: bct },
    bilateralUnilateral: { ...design, intervention: bilateral, comparator: unilateral },
    bilateral: { ...design, intervention: bilateral, comparator: bct },
  },
  limits: {
    registry: "This registry comparison cannot separate the operation from the differences between the women who had it. It lacked genetic testing, family history, other illnesses and details of drug treatment.",
    imprecise: "This registry comparison cannot separate the operation from differences between patients, and its interval includes no difference. That does not show the two are equal.",
  },
  rules: {
    kind: () => "effect",
    inference: () => "observational-comparison",
    applicability: (r, { limit }) => ({ confounded: limit, ...(intervalSpansOne(r) ? { imprecise: limit } : {}) }),
  },
  readings: [
    ["ca-os-surgical-procedure-unilateral-mastectomy", "unilateral", "overall-survival", "registry",
      "In California, unilateral mastectomy was associated with higher all-cause mortality than conservation with radiation (hazard ratio 1.35)."],
    ["ca-os-bilateral-vs-unilateral", "bilateralUnilateral", "overall-survival", "registry",
      "In the California Cancer Registry cohort by Kurian et al., bilateral mastectomy was associated with lower all-cause mortality than unilateral mastectomy (hazard ratio 0.75, 95% CI 0.70 to 0.82)."],
    ["ca-bcss-surgical-procedure-bilateral-mastectomy", "bilateral", "breast-cancer-mortality", "imprecise",
      "In California, deaths from breast cancer did not clearly differ after bilateral mastectomy versus conservation with radiation (hazard ratio 1.09)."],
  ],
});
