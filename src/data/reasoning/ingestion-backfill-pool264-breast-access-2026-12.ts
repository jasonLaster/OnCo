import batch from "../paper-results-fulltext-pool264-breast-access-2026-12.json";
import { RESIDUAL_HER2_AFTER_DUAL } from "./her2-residual/situations";
import { DEFAULT_RULES, definePool, type PoolDesign } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC13791737  17ec163a427ddf3f0e1cda6a0b3f531fbf8c9a1b4080bb21cc5c18d446e2f057
// PMC13536129  078efc8fc7ec97d721c10488f97ea9ab197d515b619bf43f698cba47eade31c8

const overall: PoolDesign = {
  slice: "her2-residual", population: RESIDUAL_HER2_AFTER_DUAL,
  intervention: ["trastuzumab-emtansine"], comparator: ["trastuzumab", "pertuzumab"], comparatorKind: "active",
};
const primary: PoolDesign = {
  ...overall, population: { ...overall.population, neoadjuvantAnthracyclineTaxane: ["not-given"] },
};
const survival = "invasive-disease-free-survival";
const safety = "adverse-event";

// The Myanmar study measures township access. It has no cancer treatment contrast.
// Jia's baseline distributions, prognostic factors and strata without a matching
// situation (including lymphovascular invasion) stay available at paper level.
export const pool264 = definePool({
  pool: 264, prefix: "p264-", results: batch,
  additions: {
    "her2-residual": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p264-screened", n: 794, description: "Patients screened after preoperative treatment at the three centres in China." },
        { id: "p264-pairs", n: 150, containedIn: "jia-ac-naive", description: "Matched pairs in the Results and Table 2. The arm headings in Table S4 disagree with both the text and the category counts." },
        { id: "p264-complete", containedIn: "jia-ac-naive", description: "Patients with clinical nodal stage recorded, excluding the five with unknown status." },
        { id: "p264-expanded", n: 217, overlapsWith: ["jia-all"], description: "The primary cohort plus patients who received fewer than seventeen cycles of HER2 therapy." },
        { id: "p264-chemo", n: 28, containedIn: "jia-ac-naive", description: "Patients who also received postoperative chemotherapy." },
        { id: "p264-safe", n: 129, containedIn: "jia-ac-naive", description: "Patients with safety documentation, 70 on both antibodies and 59 on T-DM1." },
        { id: "p264-grade4", n: 8, containedIn: "p264-safe", description: "Patients with documented grade four thrombocytopenia on T-DM1." },
      ],
    },
  },
  designs: {
    primary, overall,
    ii: { ...primary, population: { ...primary.population, clinicalStage: ["II"] } },
    iii: { ...primary, population: { ...primary.population, clinicalStage: ["III"] } },
    alnd: { ...primary, population: { ...primary.population, axillaryStagingMethod: ["alnd"] } },
    noChemo: { ...primary, population: { ...primary.population, adjuvantChemotherapy: ["not-given"] } },
  },
  limits: {
    cohort: "Treatment was chosen, and the groups differed in calendar period and pathology. There were few events and follow-up was short.",
    model: "These analyses reuse the same observational data. Adjustment can only account for recorded differences between the groups.",
    pairs: "Matching selected a subset and omitted tumour grade because many records lacked it. The arm headings in the appendix disagree with the number of pairs in the main report.",
    wider: "The wider analysis includes the primary cohort. It gives no separate treatment estimate for the additional patients.",
    subgroup: "This exploratory comparison was within one subgroup. The authors reported no interaction test to establish whether the association differed across groups.",
    records: "Only a subset had safety records. Outpatient events could be missed and neuropathy was not systematically assessed.",
  },
  readings: [
    ["events", "primary", survival, "cohort", "After surgery the researchers counted 2 invasive disease or death events among 89 people given T-DM1 and 19 among 123 given both antibodies."],
    ["two-year", "primary", survival, "cohort", "At two years after surgery, estimated invasive disease-free survival was 97.6% with T-DM1 and 89.5% with both antibodies."],
    ["logrank", "primary", survival, "cohort", "The unadjusted survival curves differed in the log-rank test."],
    ["unadjusted", "primary", survival, "cohort", "The unadjusted hazard ratio for invasive disease or death with T-DM1 was 0.23. The reported interval reached 1.00."],
    ["treatment-m1", "primary", survival, "model", "A model designed to reduce small-sample bias found a lower hazard of invasive disease or death with T-DM1."],
    ["treatment-m2", "primary", survival, "model", "After weighting by the probability of receiving each treatment, the hazard ratio with T-DM1 was 0.13."],
    ["treatment-m3", "primary", survival, "model", "Combining treatment weighting with adjustment for clinical factors gave a hazard ratio of 0.09 with T-DM1."],
    ["treatment-m4", "primary", survival, "pairs", "In matched pairs, the hazard ratio for invasive disease or death with T-DM1 was 0.19."],
    ["matched-2y", "primary", survival, "pairs", "In matched pairs, two-year invasive disease-free survival was 97.2% with T-DM1 and 87.5% with both antibodies."],
    ["matched-3y", "primary", survival, "pairs", "In matched pairs, three-year invasive disease-free survival was 97.2% with T-DM1 and 77.4% with both antibodies."],
    ["treatment-m5", "overall", survival, "wider", "Including people given anthracyclines before surgery, the adjusted hazard ratio with T-DM1 was 0.15."],
    ["overall-2y", "overall", survival, "wider", "Across the full cohort, two-year invasive disease-free survival was 97.8% with T-DM1 and 90.4% with both antibodies."],
    ["overall-3y", "overall", survival, "wider", "Across the full cohort, three-year invasive disease-free survival was 97.8% with T-DM1 and 84.4% with both antibodies."],
    ["treatment-s5", "primary", survival, "model", "Allowing baseline hazards to vary by centre gave a hazard ratio of 0.19 with T-DM1."],
    ["treatment-s6a", "primary", survival, "model", "Grouping unknown clinical nodal status with the lowest nodal stages gave a hazard ratio of 0.17 with T-DM1."],
    ["treatment-s6b", "primary", survival, "model", "Grouping unknown clinical nodal status with the intermediate nodal stage gave a hazard ratio of 0.17 with T-DM1."],
    ["treatment-s6c", "primary", survival, "model", "Excluding patients with unknown clinical nodal status gave a hazard ratio of 0.18 with T-DM1."],
    ["treatment-s7", "primary", survival, "model", "After additional adjustment for when surgery took place, the hazard ratio with T-DM1 was 0.20."],
    ["treatment-s8", "primary", survival, "wider", "Including shorter courses of HER2 therapy gave an adjusted hazard ratio of 0.16 with T-DM1."],
    ["expanded-events", "primary", survival, "wider", "Including shorter courses, there were 2 invasive disease or death events among 91 people given T-DM1 and 20 among 126 given both antibodies."],
    ["sub-ii", "ii", survival, "subgroup", "In clinical stage II, the authors reported no statistically significant difference in invasive disease-free survival."],
    ["sub-iii", "iii", survival, "subgroup", "In clinical stage III, T-DM1 was associated with a lower hazard of invasive disease or death."],
    ["sub-iii-2y", "iii", survival, "subgroup", "In clinical stage III, two-year invasive disease-free survival was 98.1% with T-DM1 and 88.0% with both antibodies."],
    ["sub-alnd", "alnd", survival, "subgroup", "Among people who had axillary dissection, T-DM1 was associated with a lower hazard of invasive disease or death."],
    ["sub-alnd-2y", "alnd", survival, "subgroup", "After axillary dissection, two-year invasive disease-free survival was 97.2% with T-DM1 and 88.9% with both antibodies."],
    ["sub-no-chemo", "noChemo", survival, "subgroup", "Among people who received no additional chemotherapy after surgery, the adjusted hazard ratio with T-DM1 was 0.11."],
    ["sub-no-chemo-2y", "noChemo", survival, "subgroup", "Without additional chemotherapy after surgery, two-year invasive disease-free survival was 98.8% with T-DM1 and 92.1% with both antibodies."],
    ["safe-stop", "primary", safety, "records", "Among people with safety records, 7 of 59 stopped T-DM1 and 0 of 70 stopped both antibodies."],
    ["safe-reduce", "primary", safety, "records", "Dose reductions were recorded for 32 of 59 people on T-DM1 and 6 of 70 on both antibodies."],
    ["safe-platelet3", "primary", safety, "records", "Grade 3 low platelet counts were recorded for 15 of 59 people on T-DM1 and 0 of 70 on both antibodies."],
    ["safe-platelet4", "primary", safety, "records", "Grade 4 low platelet counts were recorded for 8 of 59 people on T-DM1 and 0 of 70 on both antibodies."],
    ["safe-neutrophils3", "primary", safety, "records", "Grade 3 falls in neutrophils were recorded for 2 of 59 people on T-DM1 and 2 of 70 on both antibodies."],
    ["safe-liver3", "primary", safety, "records", "Grade 3 liver toxicity was recorded for 2 of 59 people on T-DM1 and 0 of 70 on both antibodies."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.kind === "relative-effect" || r.kind === "comparison-test" ? "effect" : "rate",
    inference: r => r.kind === "relative-effect" || r.kind === "comparison-test" ? "observational-comparison" : "observational-rate",
    applicability(r, c) {
      const notes = DEFAULT_RULES.applicability(r, c);
      if (r.kind === "relative-effect" || r.kind === "comparison-test") {
        notes.confounded = "Treatment was chosen. Differences between the groups could contribute to the association.";
      }
      return notes;
    },
  },
});
