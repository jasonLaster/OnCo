import batch from "../paper-results-fulltext-pool227-detection-2026-12.json";
import { FIRST_LINE } from "./dlbcl-treatment/situations";
import { definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 of the cached PMC JATS before parsing.
// PMC6080308  a47e41aca0fa410ef46c54eae7f578fa4047ef7909358eb83e7efac27b7ba05c
// PMC8678141  9d9b77db0227f06b68290e68e70f60d1a18cd1eace2ed65c11bb99a7473cd77e

// The case-control CancerSEEK study, healthy controls and mixed solid tumours
// have no matching treatment population. Keep their results on the papers.
// The lymphoma analysis counts samples at each visit. A patient may contribute
// at both visits, and the paper does not specify overlap with the end cohort.
const assay = (id: string): PoolDesign => ({
  slice: "dlbcl-treatment", population: FIRST_LINE,
  intervention: [{ kind: "procedure", id }], comparator: [], comparatorKind: "none",
});

export const pool227 = definePool({
  pool: 227, results: batch, prefix: "p227-",
  additions: {
    "dlbcl-treatment": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p227-phased-serial", n: 107, description: "Large B-cell lymphoma treated with first-line immunochemotherapy, with blood collected before treatment." },
        { id: "p227-phased-one", n: 82, containedIn: "p227-phased-serial", description: "Blood available after one cycle of treatment." },
        { id: "p227-phased-two", n: 88, containedIn: "p227-phased-serial", description: "Blood available after two cycles of treatment." },
        { id: "p227-phased-two-negative", n: 52, containedIn: "p227-phased-two", description: "No circulating tumour DNA detected by CAPP-Seq after two cycles." },
        { id: "p227-phased-detected", containedIn: "p227-phased-serial", description: "People contributing the 98 PhasED-Seq-positive samples across both interim visits. The number of distinct people was not reported." },
        { id: "p227-phased-end", n: 19, description: "Large B-cell lymphoma assessed with both blood tests at the end of treatment." },
        { id: "p227-phased-end-progressed", n: 5, containedIn: "p227-phased-end", description: "Patients from the end-of-treatment analysis whose disease later progressed." },
      ],
    },
  },
  designs: { phased: assay("phased-seq"), capp: assay("capp-seq") },
  limits: {
    baseline: "These patients already had a lymphoma diagnosis. Detecting tumour DNA before treatment does not show how well the test detects small amounts left afterwards.",
    pooled: "A patient could contribute samples at both visits. This measures agreement among samples positive by PhasED-Seq and cannot estimate the chance of relapse.",
    interim: "The researchers tested the same samples with both methods. The study did not test whether changing treatment based on the extra detections helped patients.",
    negative: "The denominator includes only patients with a sample at this visit. A negative CAPP-Seq result could still miss small amounts of tumour DNA.",
    subset: "The denominator here includes only samples negative by CAPP-Seq. These are the same additional detections reported for the full group at this visit.",
    progression: "The researchers selected this small group by later progression. The result cannot tell someone with a positive test how likely their lymphoma is to progress.",
  },
  readings: [
    ["phased-baseline", "phased", "ctdna-detection", "baseline", "Before treatment for large B-cell lymphoma, PhasED-Seq detected tumour DNA in 98% of blood samples."],
    ["phased-overlap", "capp", "ctdna-detection", "pooled", "After one or two cycles of lymphoma treatment, CAPP-Seq also detected tumour DNA in 77 of the 98 samples that tested positive by PhasED-Seq."],
    ["phased-extra-one", "phased", "ctdna-detection", "interim", "After one cycle of lymphoma treatment, PhasED-Seq detected tumour DNA that CAPP-Seq missed in 8 of 82 samples."],
    ["phased-extra-two", "phased", "ctdna-detection", "interim", "After two cycles of lymphoma treatment, PhasED-Seq detected tumour DNA that CAPP-Seq missed in 13 of 88 samples."],
    ["phased-negative-two", "capp", "ctdna-detection", "negative", "After two cycles of lymphoma treatment, CAPP-Seq found no tumour DNA in 52 of 88 samples."],
    ["phased-rescue-two", "phased", "ctdna-detection", "subset", "Among the 52 samples that tested negative by CAPP-Seq after two cycles of lymphoma treatment, PhasED-Seq detected tumour DNA in 13 (25%)."],
    ["phased-end", "phased", "ctdna-detection", "progression", "PhasED-Seq detected tumour DNA at the end of treatment in all 5 patients whose lymphoma later progressed."],
    ["capp-end", "capp", "ctdna-detection", "progression", "CAPP-Seq detected tumour DNA at the end of treatment in 2 of the 5 patients whose lymphoma later progressed."],
  ],
  rules: { kind: () => "rate", inference: () => "observational-rate" },
});
