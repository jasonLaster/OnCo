import batch from "../paper-results-fulltext-pool659-trials-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  columbaAsian: {
    slice: "myeloma-treatment",
    population: { cancer: "multiple-myeloma", myelomaSetting: ["relapsed-refractory"] },
    intervention: [{ kind: "drug", id: "daratumumab", qualifier: "subcutaneous" }],
    comparator: [{ kind: "drug", id: "daratumumab", qualifier: "intravenous" }],
    comparatorKind: "active",
    regimen: "Subcutaneous versus intravenous daratumumab",
  },
  rocs: {
    slice: "oesophageal-treatment",
    population: { cancer: "esophageal", resectability: ["locally-advanced", "metastatic"] },
    intervention: [{ kind: "radiotherapy", id: "palliative-external-beam-radiotherapy" }],
    comparator: [{ kind: "strategy", id: "usual-care-after-stent" }],
    comparatorKind: "active",
    regimen: "Palliative external beam radiotherapy plus usual care versus usual care alone after stent insertion",
  },
  robust: {
    slice: "dlbcl-treatment",
    population: {
      cancer: "dlbcl",
      dlbclLine: ["first-line"],
      dlbclIpi: ["2", "3-5"],
      dlbclCellOfOrigin: ["abc"],
    },
    intervention: ["lenalidomide", "rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparator: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    comparatorKind: "placebo",
    regimen: "Lenalidomide plus R-CHOP versus placebo plus R-CHOP",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "myeloma-treatment": {
    cohorts: [
      { id: "p659-columba-asian", n: 67, description: "COLUMBA Asian intent-to-treat and safety subgroup" },
      { id: "p659-columba-japanese", n: 42, description: "COLUMBA Japanese-only intent-to-treat subgroup" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      { id: "p659-rocs-mitt", n: 199, description: "ROCS modified intention-to-treat population after stent insertion" },
      { id: "p659-rocs-complete", n: 149, description: "ROCS complete-case modified intention-to-treat population at week 12" },
      { id: "p659-rocs-chemo-intended", n: 70, description: "ROCS modified intention-to-treat subgroup with multidisciplinary team intent to give chemotherapy" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "dlbcl-treatment": {
    cohorts: [
      { id: "p659-robust-itt", n: 570, description: "ROBUST intent-to-treat population with untreated ABC-type DLBCL" },
      { id: "p659-robust-safety", n: 567, description: "ROBUST safety population receiving at least one dose of study treatment" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

// 33627164 (moxetumomab pasudotox in hairy cell leukaemia) has no matching oncology slice; its results remain unbound at paper level.
export const pool659 = definePool({
  pool: 659,
  results: batch,
  designs,
  additions,
  rules: {
    applicability: (r, c): Record<string, string> => {
      const out: Record<string, string> = {};
      if (r.id.startsWith("33599794") || r.id === "33610215-post-stent-chemo-rr") {
        out.subgroup = c.limit;
      }
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
        out.analysis = c.limit;
      }
      if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        out.imprecise = c.limit;
      }
      return out;
    },
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (r.id.startsWith("33599794")) return "rate";
      if (r.id === "33610215-additional-rt-rr" || r.id === "33610215-post-stent-chemo-rr") return "rate";
      if (r.kind === "relative-effect") return "effect";
      return "rate";
    },
    inference: (r) => {
      if (r.id.startsWith("33599794") || r.id === "33610215-post-stent-chemo-rr") return "randomized-subgroup";
      return "randomized-comparison";
    },
  },
  limits: {
    columbaSubgroup:
      "Exploratory subgroup analysis of Asian participants in COLUMBA without formal alpha-controlled testing; small subgroup sizes produce wide intervals.",
    columbaPfs:
      "Exploratory subgroup analysis of COLUMBA without formal alpha-controlled testing; the progression-free survival interval crosses no effect and time origin is not stated in this subgroup report.",
    columbaSafety:
      "Exploratory subgroup safety analysis in Asian participants of COLUMBA; small arm sizes produce wide intervals and baseline cytopenias were imbalanced.",
    rocsSecondary:
      "The ROCS trial missed its primary endpoint of dysphagia deterioration or death; this secondary overall survival interval crosses no effect.",
    rocsSafety:
      "The ROCS trial missed its primary endpoint of dysphagia deterioration or death; toxicities were recorded in the open-label modified intention-to-treat population.",
    rocsPostHoc:
      "The ROCS trial missed its primary endpoint of dysphagia deterioration or death; this post-hoc comparison was not alpha-controlled.",
    robustPrimary:
      "ROBUST missed its primary endpoint of progression-free survival; the hazard ratio interval crosses no effect.",
    robustSecondary:
      "ROBUST missed its primary endpoint of progression-free survival; secondary efficacy findings are not confirmatory.",
    robustOsImmature:
      "ROBUST missed its primary endpoint of progression-free survival, and overall survival data were immature at analysis.",
    robustSafety:
      "Safety rates in ROBUST reflect the treated safety population; the trial missed its primary progression-free survival endpoint.",
  },
  readings: [
    [
      "33599794-asian-orr",
      "columbaAsian",
      "objective-response",
      "columbaSubgroup",
      "In the COLUMBA Asian subgroup with relapsed or refractory multiple myeloma, overall response rate was 66.7% (20 of 30) with subcutaneous daratumumab and 43.2% (16 of 37) with intravenous daratumumab.",
    ],
    [
      "33599794-asian-orr-rr",
      "columbaAsian",
      "objective-response",
      "columbaSubgroup",
      "In the COLUMBA Asian subgroup with relapsed or refractory multiple myeloma, the relative risk for overall response with subcutaneous versus intravenous daratumumab was 1.54 (95% CI 0.99 to 2.46).",
    ],
    [
      "33599794-asian-cr-or-better",
      "columbaAsian",
      "complete-response-or-better",
      "columbaSubgroup",
      "In the COLUMBA Asian subgroup with relapsed or refractory multiple myeloma, complete response or better occurred in 10.0% (3 of 30) with subcutaneous daratumumab and 2.7% (1 of 37) with intravenous daratumumab.",
    ],
    [
      "33599794-asian-pfs-hr",
      "columbaAsian",
      "progression-free-survival",
      "columbaPfs",
      "In the COLUMBA Asian subgroup with relapsed or refractory multiple myeloma, the progression-free survival hazard ratio for subcutaneous versus intravenous daratumumab was 0.62 (95% CI 0.32 to 1.22; P = 0.1612).",
    ],
    [
      "33599794-jp-pfs-hr",
      "columbaAsian",
      "progression-free-survival",
      "columbaPfs",
      "In the COLUMBA Japanese-only subgroup with relapsed or refractory multiple myeloma, the progression-free survival hazard ratio for subcutaneous versus intravenous daratumumab was 0.89 (95% CI 0.36 to 2.16; P = 0.7870).",
    ],
    [
      "33599794-asian-g34-teae",
      "columbaAsian",
      "adverse-event",
      "columbaSafety",
      "In the COLUMBA Asian safety subgroup with relapsed or refractory multiple myeloma, grade 3 or 4 treatment-emergent adverse events occurred in 53.3% (16 of 30) with subcutaneous daratumumab and 56.8% (21 of 37) with intravenous daratumumab.",
    ],
    [
      "33599794-asian-g34-neutropenia",
      "columbaAsian",
      "adverse-event",
      "columbaSafety",
      "In the COLUMBA Asian safety subgroup with relapsed or refractory multiple myeloma, grade 3 or 4 neutropenia occurred in 26.7% (8 of 30) with subcutaneous daratumumab and 13.5% (5 of 37) with intravenous daratumumab.",
    ],
    [
      "33599794-asian-irr-or",
      "columbaAsian",
      "adverse-event",
      "columbaSafety",
      "In the COLUMBA Asian safety subgroup with relapsed or refractory multiple myeloma, infusion-related reactions occurred in 10.0% with subcutaneous daratumumab versus 18.9% with intravenous daratumumab (odds ratio 0.48, 95% CI 0.11 to 2.03; P = 0.3120).",
    ],
    [
      "33599794-asian-ae-discont",
      "columbaAsian",
      "treatment-discontinuation",
      "columbaSafety",
      "In the COLUMBA Asian safety subgroup with relapsed or refractory multiple myeloma, treatment-emergent adverse events led to treatment discontinuation in 3.3% (1 of 30) with subcutaneous daratumumab and 2.7% (1 of 37) with intravenous daratumumab.",
    ],
    [
      "33610215-os-hr",
      "rocs",
      "overall-survival",
      "rocsSecondary",
      "In ROCS for incurable oesophageal cancer after stent insertion, the adjusted overall survival hazard ratio for palliative external beam radiotherapy plus usual care versus usual care alone was 1.06 (95% CI 0.78 to 1.45; p = 0.70).",
    ],
    [
      "33610215-g34-fatigue",
      "rocs",
      "adverse-event",
      "rocsSafety",
      "In ROCS for incurable oesophageal cancer after stent insertion, grade 3 to 4 fatigue occurred in 23% (22 of 97) with palliative external beam radiotherapy plus usual care and 19% (19 of 102) with usual care alone.",
    ],
    [
      "33610215-g34-vomiting",
      "rocs",
      "adverse-event",
      "rocsSafety",
      "In ROCS for incurable oesophageal cancer after stent insertion, grade 3 to 4 vomiting occurred in 11% (11 of 97) with palliative external beam radiotherapy plus usual care and 4% (4 of 102) with usual care alone.",
    ],
    [
      "33610215-additional-rt-rr",
      "rocs",
      "treatment-received",
      "rocsPostHoc",
      "In ROCS for incurable oesophageal cancer after stent insertion, additional palliative radiotherapy was received by 9% (9 of 97) in the external beam radiotherapy group versus 20% (20 of 102) in the usual care group (risk ratio 0.47, 95% CI 0.23 to 0.99; p = 0.039).",
    ],
    [
      "33610215-post-stent-chemo-rr",
      "rocs",
      "treatment-received",
      "rocsPostHoc",
      "In ROCS among patients with incurable oesophageal cancer intended for chemotherapy after stent insertion, 44% (15 of 34) in the external beam radiotherapy group versus 81% (29 of 36) in the usual care group received chemotherapy (risk ratio 0.55, 95% CI 0.36 to 0.83; p = 0.0016).",
    ],
    [
      "33621109-pfs-hr",
      "robust",
      "progression-free-survival",
      "robustPrimary",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, the progression-free survival hazard ratio for lenalidomide plus R-CHOP versus placebo plus R-CHOP was 0.85 (95% CI 0.63 to 1.14; P = 0.29).",
    ],
    [
      "33621109-pfs-2y",
      "robust",
      "progression-free-survival",
      "robustPrimary",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, 2-year progression-free survival was 67% among 285 patients assigned to lenalidomide plus R-CHOP and 64% among 285 assigned to placebo plus R-CHOP.",
    ],
    [
      "33621109-efs-hr",
      "robust",
      "event-free-survival",
      "robustSecondary",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, the event-free survival hazard ratio for lenalidomide plus R-CHOP versus placebo plus R-CHOP was 1.04 (95% CI 0.80 to 1.34; P = 0.73).",
    ],
    [
      "33621109-os-2y",
      "robust",
      "overall-survival",
      "robustOsImmature",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, estimated 2-year overall survival was 79% among 285 patients assigned to lenalidomide plus R-CHOP and 80% among 285 assigned to placebo plus R-CHOP.",
    ],
    [
      "33621109-orr",
      "robust",
      "objective-response",
      "robustSecondary",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, overall response rate was 91% in both the lenalidomide plus R-CHOP (n = 285) and placebo plus R-CHOP (n = 285) arms.",
    ],
    [
      "33621109-cr",
      "robust",
      "complete-response",
      "robustSecondary",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, complete response rate was 69% among 285 patients assigned to lenalidomide plus R-CHOP and 65% among 285 assigned to placebo plus R-CHOP.",
    ],
    [
      "33621109-g3plus-teae",
      "robust",
      "adverse-event",
      "robustSafety",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, grade 3 or higher treatment-emergent adverse events occurred in 78% of 283 patients receiving lenalidomide plus R-CHOP and 71% of 284 receiving placebo plus R-CHOP.",
    ],
    [
      "33621109-g34-neutropenia",
      "robust",
      "adverse-event",
      "robustSafety",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, grade 3 or 4 neutropenia occurred in 60% of 283 patients receiving lenalidomide plus R-CHOP and 48% of 284 receiving placebo plus R-CHOP.",
    ],
    [
      "33621109-g34-febrile-neutropenia",
      "robust",
      "adverse-event",
      "robustSafety",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, grade 3 or 4 febrile neutropenia occurred in 14% of 283 patients receiving lenalidomide plus R-CHOP and 9% of 284 receiving placebo plus R-CHOP.",
    ],
    [
      "33621109-ae-discont",
      "robust",
      "treatment-discontinuation",
      "robustSafety",
      "In ROBUST for previously untreated ABC-type diffuse large B-cell lymphoma, discontinuation of lenalidomide or placebo due to adverse events occurred in 17% of 283 patients receiving lenalidomide plus R-CHOP and 11% of 284 receiving placebo plus R-CHOP.",
    ],
  ],
});
