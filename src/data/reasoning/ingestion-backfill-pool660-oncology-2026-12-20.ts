import batch from "../paper-results-fulltext-pool660-oncology-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const selectPop = {
  cancer: "thyroid",
  thyroidHistology: ["differentiated"],
  raiRefractory: ["refractory"],
  thyroidDiseaseCourse: ["progressive-or-symptomatic"],
} as const;

const cosmosCombined = { kind: "procedure", id: "distal-pancreatectomy-combined-splenic-vein-division" } as const;
const cosmosSeparate = { kind: "procedure", id: "distal-pancreatectomy-separate-splenic-vein-division" } as const;

const mzlPop = { cancer: "marginal-zone-lymphoma", performanceStatus: ["0-1", "2"] } as const;
const flPop = {
  cancer: "follicular-lymphoma",
  performanceStatus: ["0-1", "2"],
  flSetting: ["relapsed-after-two-or-more-lines"],
  flPriorChemoimmunotherapy: ["anti-cd20-and-alkylator"],
} as const;
const sllPop = { cancer: "cll", performanceStatus: ["0-1", "2"], cllLine: ["relapsed-refractory"] } as const;

const unityMixedPop = [mzlPop, flPop] as const;
const unityMixedNote = "The UNITY-NHL intent-to-treat population pooled marginal zone lymphoma, follicular lymphoma, and small lymphocytic lymphoma.";

const unityMixedOutcomes = [
  [
    "33683917-orr-itt",
    "objective-response",
    "rate",
    "In UNITY-NHL, the independent review committee overall response rate with umbralisib across relapsed or refractory indolent non-Hodgkin lymphoma was 47.1% across 208 treated patients.",
  ],
  [
    "33683917-safety-any-teae",
    "adverse-event",
    "safety",
    "In UNITY-NHL, 207 of 208 patients (99.5%) receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma experienced at least one treatment-emergent adverse event.",
  ],
  [
    "33683917-safety-g3plus-teae",
    "adverse-event",
    "safety",
    "In UNITY-NHL, 53.4% of 208 patients receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma experienced at least one grade 3 or higher treatment-emergent adverse event.",
  ],
  [
    "33683917-safety-serious-teae",
    "adverse-event",
    "safety",
    "In UNITY-NHL, 63 of 208 patients (30.3%) receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma experienced a serious treatment-emergent adverse event.",
  ],
  [
    "33683917-safety-discont-teae",
    "treatment-discontinuation",
    "safety",
    "In UNITY-NHL, treatment-emergent adverse events led 32 of 208 patients (15.4%) receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma to discontinue treatment.",
  ],
  [
    "33683917-safety-discont-trae",
    "treatment-discontinuation",
    "safety",
    "In UNITY-NHL, treatment-related adverse events led 31 of 208 patients (14.9%) receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma to discontinue treatment.",
  ],
  [
    "33683917-safety-g3plus-neutropenia",
    "adverse-event",
    "safety",
    "In UNITY-NHL, grade 3 or higher neutropenia occurred in 11.5% of 208 patients receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma.",
  ],
  [
    "33683917-safety-g3plus-diarrhea",
    "adverse-event",
    "safety",
    "In UNITY-NHL, grade 3 diarrhea occurred in 10.1% of 208 patients receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma.",
  ],
  [
    "33683917-safety-g3plus-alt",
    "adverse-event",
    "safety",
    "In UNITY-NHL, grade 3 or higher ALT elevation occurred in 6.7% of 208 patients receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma.",
  ],
  [
    "33683917-safety-g3plus-ast",
    "adverse-event",
    "safety",
    "In UNITY-NHL, grade 3 or higher AST elevation occurred in 7.2% of 208 patients receiving umbralisib for relapsed or refractory indolent non-Hodgkin lymphoma.",
  ],
  [
    "33683917-safety-dose-reduction",
    "adverse-event",
    "safety",
    "In UNITY-NHL, treatment-emergent adverse events led to umbralisib dose reduction in 24 of 208 patients (11.5%) with relapsed or refractory indolent non-Hodgkin lymphoma.",
  ],
] as const;

const additions = {
  "thyroid-treatment": {
    cohorts: [
      { id: "p660-select-lenvatinib", description: "SELECT lenvatinib arm analysed by baseline NLR", n: 261, trial: "select-lenvatinib", containedIn: "thy-select" },
      { id: "p660-select-ecog01", description: "SELECT lenvatinib arm with baseline ECOG PS 0 or 1", n: 248, containedIn: "p660-select-lenvatinib" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "pancreatic-first": {
    cohorts: [
      { id: "p660-cosmos-dp-mitt", description: "COSMOS-DP modified intention-to-treat primary analysis cohort undergoing distal pancreatectomy", n: 309 },
      { id: "p660-cosmos-dp-pp", description: "COSMOS-DP per-protocol cohort undergoing distal pancreatectomy", n: 279, containedIn: "p660-cosmos-dp-mitt" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "urothelial-treatment": {
    cohorts: [
      { id: "p660-olympus-pk", description: "OLYMPUS pharmacokinetic substudy in low-grade upper tract urothelial carcinoma", n: 6 },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "indolent-mantle-lymphoma": {
    cohorts: [
      { id: "p660-unity-nhl-itt", description: "UNITY-NHL umbralisib monotherapy intent-to-treat population", n: 208, trial: "nct02793583" },
      { id: "p660-unity-nhl-mzl", description: "UNITY-NHL relapsed or refractory marginal zone lymphoma cohort", n: 69, containedIn: "p660-unity-nhl-itt" },
      { id: "p660-unity-nhl-fl", description: "UNITY-NHL relapsed or refractory follicular lymphoma cohort", n: 117, containedIn: "p660-unity-nhl-itt" },
    ],
    bindings: unityMixedOutcomes.map(([result, endpoint]) => ({
      result,
      endpoint,
      population: [...unityMixedPop],
      intervention: ["umbralisib"],
      comparatorKind: "none" as const,
    })),
    claims: unityMixedOutcomes.map(([result, endpoint, kind, statement]) => ({
      id: `${result}-claim`,
      kind,
      situation: mzlPop,
      intervention: ["umbralisib"],
      statement,
      outcome: { endpoint },
      evidence: [
        {
          result,
          direction: "supports" as const,
          inference: "single-arm" as const,
          applicability: { cancer: unityMixedNote },
        },
      ],
    })),
    defeaters: unityMixedOutcomes.map(([result]) => ({
      id: `${result}-no-control`,
      target: { claim: `${result}-claim` },
      kind: "undermining" as const,
      status: "open" as const,
      basis: { result },
      statement: "There was no concurrent control arm in UNITY-NHL. The intent-to-treat population pooled marginal zone, follicular, and small lymphocytic lymphoma, and United States accelerated approvals of umbralisib were later withdrawn over safety concerns.",
    })),
  },
  "cll-treatment": {
    cohorts: [
      { id: "p660-unity-nhl-sll", description: "UNITY-NHL relapsed or refractory small lymphocytic lymphoma cohort", n: 22, trial: "nct02793583" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} satisfies SliceAdditions;

const designs = {
  select: {
    slice: "thyroid-treatment",
    population: selectPop,
    intervention: ["lenvatinib"],
    comparatorKind: "none",
  },
  cosmos: {
    slice: "pancreatic-first",
    population: { cancer: "pancreatic", resectability: ["resectable"] },
    intervention: [cosmosCombined],
    comparator: [cosmosSeparate],
    comparatorKind: "active",
  },
  olympus: {
    slice: "urothelial-treatment",
    population: { cancer: "urothelial" },
    intervention: ["mitomycin"],
    comparatorKind: "none",
  },
  unityMzl: {
    slice: "indolent-mantle-lymphoma",
    population: mzlPop,
    intervention: ["umbralisib"],
    comparatorKind: "none",
  },
  unityFl: {
    slice: "indolent-mantle-lymphoma",
    population: flPop,
    intervention: ["umbralisib"],
    comparatorKind: "none",
  },
  unitySll: {
    slice: "cll-treatment",
    population: sllPop,
    intervention: ["umbralisib"],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  selectPostHoc:
    "This exploratory post hoc analysis of the SELECT lenvatinib arm had no placebo interaction test, all P values are nominal, and baseline tumour burden and metastatic site counts differed between subgroups.",
  cosmosPrimary:
    "COSMOS-DP enrolled a mixed pancreatic body and tail tumour population rather than pancreatic cancer alone, and higher-than-planned fistula rates reduced statistical power.",
  cosmosSecondary:
    "COSMOS-DP enrolled a mixed pancreatic body and tail tumour population, and secondary endpoint comparisons were exploratory with wide confidence intervals crossing no effect.",
  olympusPk:
    "This OLYMPUS pharmacokinetic substudy enrolled only six single-arm participants with low-grade upper tract urothelial carcinoma.",
  unitySingleArm:
    "UNITY-NHL was an open-label single-arm phase IIb cohort study without a randomised comparator, and United States accelerated approvals of umbralisib were later withdrawn over safety concerns.",
} as const;

export const pool660 = definePool({
  pool: 660,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    applicability: (r): Record<string, string> => {
      if (r.id.startsWith("33656542-") && r.id !== "33656542-pf-mitt-rates" && r.id !== "33656542-pf-pp-rates" && r.id !== "33656542-mortality-mitt") {
        return { imprecise: "The confidence interval crosses no effect." };
      }
      if (r.id === "33637020-orr-nlr-or") {
        return { imprecise: "The confidence interval crosses no effect." };
      }
      return {};
    },
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      if (r.id.startsWith("33637020-")) return r.kind === "relative-effect" ? "prognosis" : "rate";
      if (r.id.startsWith("33656542-")) return r.analysis === "primary" ? "effect" : "rate";
      return "rate";
    },
    inference: (r) => {
      if (r.id.startsWith("33637020-")) {
        return r.kind === "relative-effect" ? "prognostic-association" : "rate-description";
      }
      if (r.id.startsWith("33656542-")) {
        return r.analysis === "primary" ? "randomized-comparison" : "randomized-subgroup";
      }
      return "single-arm";
    },
    uncontrolled: {
      when: (r) => r.id.startsWith("33677615-") || r.id.startsWith("33683917-"),
      note: "There was no concurrent control arm in this study.",
    },
  },
  readings: [
    [
      "33637020-pfs-ecog0-vs-1",
      "select",
      "progression-free-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, the unadjusted progression-free survival hazard ratio for baseline ECOG PS 0 versus 1 was 0.52 (95% CI 0.35 to 0.77; nominal P = 0.001).",
    ],
    [
      "33637020-os-ecog0-vs-1",
      "select",
      "overall-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, the unadjusted overall survival hazard ratio for baseline ECOG PS 0 versus 1 was 0.42 (95% CI 0.26 to 0.69; nominal P = 0.0004).",
    ],
    [
      "33637020-orr-ecog-rates",
      "select",
      "objective-response",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, objective response occurred in 113 of 144 patients (78.5%, 95% CI 71.8 to 85.2) with baseline ECOG PS 0 versus 53 of 104 patients (51.0%, 95% CI 41.4 to 60.6) with baseline ECOG PS 1.",
    ],
    [
      "33637020-cr-ecog-rates",
      "select",
      "complete-response",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, complete response occurred in 3 of 144 patients (2.1%) with baseline ECOG PS 0 versus 1 of 104 patients (1.0%) with baseline ECOG PS 1.",
    ],
    [
      "33637020-pfs-nlr-le3-vs-gt3",
      "select",
      "progression-free-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, the unadjusted progression-free survival hazard ratio for baseline NLR 3 or less versus greater than 3 was 0.43 (95% CI 0.29 to 0.65; nominal P < 0.0001) across 261 patients.",
    ],
    [
      "33637020-os-nlr-le3-vs-gt3",
      "select",
      "overall-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, the unadjusted overall survival hazard ratio for baseline NLR 3 or less versus greater than 3 was 0.48 (95% CI 0.29 to 0.78; nominal P = 0.0029) across 261 patients.",
    ],
    [
      "33637020-orr-nlr-rates",
      "select",
      "objective-response",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, objective response rate was 70.2% (95% CI 62.1 to 78.4) among 121 patients with baseline NLR 3 or less versus 60.0% (95% CI 51.9 to 68.1) among 140 patients with baseline NLR greater than 3.",
    ],
    [
      "33637020-mv-pfs-ecog",
      "select",
      "progression-free-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm multivariable Cox analysis for radioiodine-refractory differentiated thyroid cancer, the adjusted progression-free survival hazard ratio for baseline ECOG PS 0 versus 1 was 0.55 (95% CI 0.36 to 0.82; nominal P = 0.0032).",
    ],
    [
      "33637020-mv-pfs-nlr",
      "select",
      "progression-free-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm multivariable Cox analysis for radioiodine-refractory differentiated thyroid cancer, the adjusted progression-free survival hazard ratio per unit increase in baseline NLR was 1.08 (95% CI 1.03 to 1.12; nominal P = 0.0009).",
    ],
    [
      "33637020-mv-os-ecog",
      "select",
      "overall-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm multivariable Cox analysis for radioiodine-refractory differentiated thyroid cancer, the adjusted overall survival hazard ratio for baseline ECOG PS 0 versus 1 was 0.43 (95% CI 0.26 to 0.72; nominal P = 0.0012).",
    ],
    [
      "33637020-mv-os-nlr",
      "select",
      "overall-survival",
      "selectPostHoc",
      "In the SELECT lenvatinib arm multivariable Cox analysis for radioiodine-refractory differentiated thyroid cancer, the adjusted overall survival hazard ratio per unit increase in baseline NLR was 1.07 (95% CI 1.02 to 1.14; nominal P = 0.0128).",
    ],
    [
      "33637020-safety-trae-g3plus",
      "select",
      "adverse-event",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, grade 3 or higher treatment-related adverse events occurred in 77.8% of 144 patients with baseline ECOG PS 0, compared with 72.1% of 104 patients with baseline ECOG PS 1.",
    ],
    [
      "33637020-safety-serious-teae",
      "select",
      "adverse-event",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, serious treatment-emergent adverse events occurred in 41.0% of 144 patients with baseline ECOG PS 0, compared with 60.6% of 104 patients with baseline ECOG PS 1.",
    ],
    [
      "33637020-safety-teae-discont",
      "select",
      "treatment-discontinuation",
      "selectPostHoc",
      "In the SELECT lenvatinib arm for radioiodine-refractory differentiated thyroid cancer, treatment-emergent adverse events led to lenvatinib discontinuation in 11.1% of 144 patients with baseline ECOG PS 0, compared with 19.2% of 104 patients with baseline ECOG PS 1.",
    ],
    [
      "33656542-pf-mitt-rates",
      "cosmos",
      "adverse-event",
      "cosmosPrimary",
      "In COSMOS-DP for patients undergoing distal pancreatectomy, grade B or C pancreatic fistula occurred in 44 of 154 patients (28.6%, 95% CI 21.6 to 36.4) with combined splenic vein division versus 42 of 155 patients (27.1%, 95% CI 20.3 to 34.8) with separate division, meeting the 0.09 risk-difference non-inferiority margin (one-sided P = 0.047).",
    ],
    [
      "33656542-pf-pp-rates",
      "cosmos",
      "adverse-event",
      "cosmosPrimary",
      "In the COSMOS-DP per-protocol set for patients undergoing distal pancreatectomy, grade B or C pancreatic fistula occurred in 36 of 133 patients (27.1%, 95% CI 19.7 to 35.5) with combined splenic vein division versus 40 of 146 patients (27.4%, 95% CI 20.3 to 35.4) with separate division (one-sided non-inferiority P = 0.03).",
    ],
    [
      "33656542-hemorrhage-mitt",
      "cosmos",
      "adverse-event",
      "cosmosSecondary",
      "In COSMOS-DP for patients undergoing distal pancreatectomy, postoperative intra-abdominal hemorrhage occurred in 2 of 154 patients (1.3%) with combined splenic vein division and 2 of 155 patients (1.3%) with separate division (P > 0.99).",
    ],
    [
      "33656542-complications-mitt",
      "cosmos",
      "adverse-event",
      "cosmosSecondary",
      "In COSMOS-DP for patients undergoing distal pancreatectomy, postoperative complications occurred in 101 of 154 patients (65.6%) with combined splenic vein division versus 107 patients (68.6%) with separate division (P = 0.63).",
    ],
    [
      "33656542-mortality-mitt",
      "cosmos",
      "early-death",
      "cosmosSecondary",
      "In COSMOS-DP for patients undergoing distal pancreatectomy, postoperative mortality was 0 of 154 patients with combined splenic vein division and 0 of 155 patients with separate division.",
    ],
    [
      "33656542-intraop-ae-mitt",
      "cosmos",
      "adverse-event",
      "cosmosSecondary",
      "In COSMOS-DP for patients undergoing distal pancreatectomy, intraoperative adverse events occurred in 6 of 154 patients (3.9%) with combined splenic vein division versus 4 of 155 patients (2.6%) with separate division (P = 0.54).",
    ],
    [
      "33656542-svt-1mo-mitt",
      "cosmos",
      "adverse-event",
      "cosmosSecondary",
      "In COSMOS-DP for patients undergoing distal pancreatectomy, splenic vein thrombosis at 1 month occurred in 13 patients (9.2%) with combined splenic vein division versus 8 patients (5.6%) with separate division (P = 0.27).",
    ],
    [
      "33656542-pancreatic-injury-mitt",
      "cosmos",
      "adverse-event",
      "cosmosSecondary",
      "In COSMOS-DP for patients undergoing distal pancreatectomy, intraoperative pancreatic injury occurred in 9 patients (5.9%) with combined splenic vein division versus 3 patients (2.0%) with separate division (P = 0.14).",
    ],
    [
      "33677615-safety-ureteral-stenosis",
      "olympus",
      "adverse-event",
      "olympusPk",
      "In the OLYMPUS pharmacokinetic substudy of UGN-101 mitomycin gel for low-grade upper tract urothelial carcinoma, 2 of 6 participants developed treatment-related ureteral stenosis during repeated instillations.",
    ],
    [
      "33677615-safety-mild-leukopenia",
      "olympus",
      "adverse-event",
      "olympusPk",
      "In the OLYMPUS pharmacokinetic substudy of UGN-101 mitomycin gel for low-grade upper tract urothelial carcinoma, 1 of 6 participants developed mild leukopenia after 3 instillations.",
    ],
    [
      "33683917-orr-mzl",
      "unityMzl",
      "objective-response",
      "unitySingleArm",
      "In UNITY-NHL, the independent review committee overall response rate with umbralisib in 69 patients with relapsed or refractory marginal zone lymphoma was 49.3% (95% CI 37.0 to 61.6).",
    ],
    [
      "33683917-cr-mzl",
      "unityMzl",
      "complete-response",
      "unitySingleArm",
      "In UNITY-NHL, independent review committee complete response with umbralisib occurred in 11 of 69 patients (15.9%) with relapsed or refractory marginal zone lymphoma.",
    ],
    [
      "33683917-pfs-median-mzl",
      "unityMzl",
      "progression-free-survival",
      "unitySingleArm",
      "In UNITY-NHL, median progression-free survival with umbralisib in 69 patients with relapsed or refractory marginal zone lymphoma was not reached (95% CI 12.1 months to not estimable) at a median follow-up of 27.8 months.",
    ],
    [
      "33683917-pfs-2y-mzl",
      "unityMzl",
      "progression-free-survival",
      "unitySingleArm",
      "In UNITY-NHL, 2-year progression-free survival with umbralisib in 69 patients with relapsed or refractory marginal zone lymphoma was 50.5%.",
    ],
    [
      "33683917-orr-fl",
      "unityFl",
      "objective-response",
      "unitySingleArm",
      "In UNITY-NHL, the independent review committee overall response rate with umbralisib in 117 patients with relapsed or refractory follicular lymphoma was 45.3% (95% CI 36.1 to 54.8).",
    ],
    [
      "33683917-cr-fl",
      "unityFl",
      "complete-response",
      "unitySingleArm",
      "In UNITY-NHL, independent review committee complete response with umbralisib occurred in 6 of 117 patients (5.1%) with relapsed or refractory follicular lymphoma.",
    ],
    [
      "33683917-pfs-median-fl",
      "unityFl",
      "progression-free-survival",
      "unitySingleArm",
      "In UNITY-NHL, median progression-free survival with umbralisib in 117 patients with relapsed or refractory follicular lymphoma was 10.6 months (95% CI 7.2 to 13.7) at a median follow-up of 27.5 months.",
    ],
    [
      "33683917-pfs-2y-fl",
      "unityFl",
      "progression-free-survival",
      "unitySingleArm",
      "In UNITY-NHL, 2-year progression-free survival with umbralisib in 117 patients with relapsed or refractory follicular lymphoma was 18.1%.",
    ],
    [
      "33683917-orr-sll",
      "unitySll",
      "objective-response",
      "unitySingleArm",
      "In UNITY-NHL, the independent review committee overall response rate with umbralisib in 22 patients with relapsed or refractory small lymphocytic lymphoma was 50.0% (95% CI 28.2 to 71.8).",
    ],
    [
      "33683917-cr-sll",
      "unitySll",
      "complete-response",
      "unitySingleArm",
      "In UNITY-NHL, independent review committee complete response with umbralisib occurred in 1 of 22 patients (4.5%) with relapsed or refractory small lymphocytic lymphoma.",
    ],
    [
      "33683917-pfs-median-sll",
      "unitySll",
      "progression-free-survival",
      "unitySingleArm",
      "In UNITY-NHL, median progression-free survival with umbralisib in 22 patients with relapsed or refractory small lymphocytic lymphoma was 20.9 months (95% CI 7.4 to 24.1) at a median follow-up of 29.3 months.",
    ],
    [
      "33683917-pfs-2y-sll",
      "unitySll",
      "progression-free-survival",
      "unitySingleArm",
      "In UNITY-NHL, 2-year progression-free survival with umbralisib in 22 patients with relapsed or refractory small lymphocytic lymphoma was 31.3%.",
    ],
  ],
});
