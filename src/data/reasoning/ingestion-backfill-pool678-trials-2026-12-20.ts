import batch from "../paper-results-fulltext-pool678-trials-2026-12-20.json";
import { definePool, DEFAULT_RULES, descriptiveAnalysis, type PoolDesign, type PoolRules } from "./ingestion-pool";

const rules: PoolRules = {
  ...DEFAULT_RULES,
  applicability(r, c) {
    const base = { ...DEFAULT_RULES.applicability(r, c) };
    if (r.id === "35194005-inv-pfs-hr" || r.id === "35194005-irc-pfs-hr") {
      base.imprecise = "Small exploratory single-country subgroup with a wide 95% confidence interval crossing no effect.";
    }
    return base;
  },
  kind(r, c) {
    if (r.id === "35194005-ae-discontinuation") return "safety";
    if (r.endpointType === "safety") return "safety";
    if (r.groupBasis === "measured-characteristic" || r.groupBasis === "single-group") return "rate";
    if (descriptiveAnalysis(r)) return "rate";
    return DEFAULT_RULES.kind(r, c);
  },
  inference(r, c) {
    if (r.groupBasis === "measured-characteristic") return "prognostic-association";
    if (r.groupBasis === "single-group") return "single-arm";
    if (r.subgroup) return "randomized-subgroup";
    return DEFAULT_RULES.inference(r, c);
  },
  uncontrolled: {
    when(r) {
      return r.groupBasis === "single-group" || r.groupBasis === "measured-characteristic";
    },
    note: "No concurrent randomised comparator arm for this contrast."
  }
};

export const pool678 = definePool({
  pool: 678,
  results: batch,
  rules,
  designs: {
    pisces: {
      slice: "rcc-treatment",
      population: {
        cancer: "rcc",
        phase: ["metastatic-first-line"]
      },
      intervention: ["pazopanib", "sunitinib"],
      comparator: [],
      comparatorKind: "none"
    },
    galliumChina: {
      slice: "indolent-mantle-lymphoma",
      population: {
        cancer: "follicular-lymphoma",
        flSetting: ["advanced-untreated-needing-treatment"]
      },
      intervention: [
        "obinutuzumab",
        { kind: "strategy", id: "fl-investigator-choice-chemotherapy" }
      ],
      comparator: [
        "rituximab",
        { kind: "strategy", id: "fl-investigator-choice-chemotherapy" }
      ],
      comparatorKind: "active"
    },
    pollux: {
      slice: "myeloma-treatment",
      population: {
        cancer: "multiple-myeloma",
        myelomaSetting: ["relapsed-refractory"]
      },
      intervention: ["daratumumab", "lenalidomide", "dexamethasone"],
      comparator: ["lenalidomide", "dexamethasone"],
      comparatorKind: "active"
    },
    castor: {
      slice: "myeloma-treatment",
      population: {
        cancer: "multiple-myeloma",
        myelomaSetting: ["relapsed-refractory"]
      },
      intervention: ["daratumumab", "bortezomib", "dexamethasone"],
      comparator: ["bortezomib", "dexamethasone"],
      comparatorKind: "active"
    }
  } satisfies Record<string, PoolDesign>,
  additions: {
    "rcc-treatment": {
      cohorts: [
        {
          id: "p678-pisces-biomarker",
          n: 67,
          description: "PISCES ancillary biomarker cohort in metastatic renal cell carcinoma treated with pazopanib and sunitinib in crossover sequence",
          trial: "pisces"
        }
      ],
      bindings: [],
      claims: [],
      defeaters: []
    },
    "indolent-mantle-lymphoma": {
      cohorts: [
        {
          id: "p678-gallium-china",
          n: 58,
          description: "GALLIUM Chinese ITT and safety subpopulation with previously untreated advanced follicular lymphoma",
          containedIn: "iml-gallium",
          trial: "gallium"
        },
        {
          id: "p678-gallium-china-pet",
          n: 42,
          description: "GALLIUM Chinese PET-evaluable subpopulation at end of induction",
          containedIn: "p678-gallium-china",
          trial: "gallium"
        }
      ],
      bindings: [],
      claims: [],
      defeaters: []
    },
    "myeloma-treatment": {
      cohorts: [
        {
          id: "p678-pollux-75plus",
          n: 64,
          description: "POLLUX subgroup aged 75 years or older with relapsed or refractory multiple myeloma",
          containedIn: "p563-pollux-itt",
          trial: "pollux"
        },
        {
          id: "p678-pollux-65-74",
          n: 232,
          description: "POLLUX subgroup aged 65 to 74 years with relapsed or refractory multiple myeloma",
          containedIn: "p563-pollux-itt",
          trial: "pollux"
        },
        {
          id: "p678-castor-75plus",
          n: 58,
          description: "CASTOR subgroup aged 75 years or older with relapsed or refractory multiple myeloma",
          containedIn: "p561-castor-itt",
          trial: "castor"
        },
        {
          id: "p678-castor-75plus-safety",
          n: 55,
          description: "CASTOR treated safety subgroup aged 75 years or older",
          containedIn: "p678-castor-75plus",
          trial: "castor"
        },
        {
          id: "p678-castor-65-74",
          n: 183,
          description: "CASTOR subgroup aged 65 to 74 years with relapsed or refractory multiple myeloma",
          containedIn: "p561-castor-itt",
          trial: "castor"
        }
      ],
      bindings: [],
      claims: [],
      defeaters: []
    }
  },
  limits: {
    piscesPostTx: "Exploratory ancillary biomarker analysis of 67 patients in Methods (abstract states a different sample size); groups were defined by post-treatment week-20 monocyte changes without per-group counts, confidence intervals or multivariable adjustment.",
    piscesSingle: "Exploratory single-cohort response count from the PISCES ancillary biomarker subset of 67 patients.",
    galliumChina: "Exploratory unpowered single-country subgroup of 58 Chinese patients in open-label GALLIUM; no patient received bendamustine.",
    galliumChinaPet: "Exploratory PET-evaluable subset of the Chinese subgroup in open-label GALLIUM; no patient received bendamustine.",
    polluxItt: "Updated ITT progression-free survival cut-off at median follow-up of 25.4 months in open-label POLLUX; overall survival remained immature.",
    polluxSubgroup: "Exploratory age-subgroup analysis of open-label POLLUX without formal multiplicity control or geriatric frailty assessment; overall survival remained immature.",
    castorItt: "Updated ITT progression-free survival cut-off at median follow-up of 19.4 months in open-label CASTOR; overall survival remained immature.",
    castorSubgroup: "Exploratory age-subgroup analysis of open-label CASTOR without formal multiplicity control or geriatric frailty assessment; overall survival remained immature.",
    castor75Safety: "Small exploratory safety subgroup aged 75 years or older in open-label CASTOR; 3 randomised D-Vd patients did not receive treatment."
  },
  readings: [
    // Paper 1: PISCES ancillary biomarker study (35011579)
    [
      "35011579-vegfr1-pfs-median",
      "pisces",
      "progression-free-survival",
      "piscesPostTx",
      "In the PISCES ancillary biomarker cohort of metastatic renal cell carcinoma (n = 67 in Methods; abstract states a different sample size), median progression-free survival was 24 months with a greater than 20% week-20 VEGFR-1+CD14 decrease versus 9 months with a less than 20% decrease (log-rank p = 0.032)."
    ],
    [
      "35011579-vegfr1-os-median",
      "pisces",
      "overall-survival",
      "piscesPostTx",
      "In the PISCES ancillary biomarker cohort of metastatic renal cell carcinoma (n = 67), median overall survival was 37 months with a greater than 20% week-20 VEGFR-1+CD14 decrease versus 16 months with a less than 20% decrease (log-rank p = 0.033)."
    ],
    [
      "35011579-best-cr",
      "pisces",
      "complete-response",
      "piscesSingle",
      "In the PISCES ancillary biomarker cohort of metastatic renal cell carcinoma treated with pazopanib and sunitinib, 4 of 67 patients had a RECIST 1.1 complete response."
    ],

    // Paper 3: GALLIUM Chinese subgroup (35194005)
    [
      "35194005-inv-pfs-hr",
      "galliumChina",
      "progression-free-survival",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma (n = 58), the investigator-assessed progression-free survival hazard ratio for obinutuzumab versus rituximab plus chemotherapy was 0.35 (95% CI 0.09 to 1.34; P = 0.112), which crosses no effect."
    ],
    [
      "35194005-inv-pfs-3y",
      "galliumChina",
      "progression-free-survival",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma (n = 58), investigator-assessed 3-year progression-free survival was 81.8% (95% CI 58.5 to 92.8) with obinutuzumab plus chemotherapy (n = 25) versus 70.2% (95% CI 50.5 to 83.2) with rituximab plus chemotherapy (n = 33)."
    ],
    [
      "35194005-irc-pfs-hr",
      "galliumChina",
      "progression-free-survival",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma (n = 58), the independent-review progression-free survival hazard ratio for obinutuzumab versus rituximab plus chemotherapy was 0.29 (95% CI 0.08 to 1.11; P = 0.058), which crosses no effect."
    ],
    [
      "35194005-os-3y",
      "galliumChina",
      "overall-survival",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma (n = 58), 3-year overall survival was 95.5% (95% CI 71.9 to 99.4) with obinutuzumab plus chemotherapy (n = 25) versus 90.2% (95% CI 72.5 to 96.7) with rituximab plus chemotherapy (n = 33; P = 0.45)."
    ],
    [
      "35194005-inv-orr-no-pet",
      "galliumChina",
      "objective-response",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma, investigator-assessed end-of-induction overall response without PET was 20 of 25 (80.0%) with obinutuzumab plus chemotherapy versus 30 of 33 (90.9%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-inv-cr-no-pet",
      "galliumChina",
      "complete-response",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma, investigator-assessed end-of-induction complete response without PET was 6 of 25 (24.0%) with obinutuzumab plus chemotherapy versus 7 of 33 (21.2%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-irc-orr-no-pet",
      "galliumChina",
      "objective-response",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma, independent-review end-of-induction overall response without PET was 21 of 25 (84.0%) with obinutuzumab plus chemotherapy versus 29 of 33 (87.9%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-irc-cr-no-pet",
      "galliumChina",
      "complete-response",
      "galliumChina",
      "In the GALLIUM Chinese subgroup of untreated advanced follicular lymphoma, independent-review end-of-induction complete response without PET was 10 of 25 (40.0%) with obinutuzumab plus chemotherapy versus 11 of 33 (33.3%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-inv-cr-pet",
      "galliumChina",
      "complete-response",
      "galliumChinaPet",
      "In the GALLIUM Chinese PET-evaluable subgroup of untreated advanced follicular lymphoma, investigator-assessed end-of-induction complete response with PET was 10 of 19 (52.6%) with obinutuzumab plus chemotherapy versus 14 of 23 (60.9%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-irc-cr-pet",
      "galliumChina",
      "complete-response",
      "galliumChinaPet",
      "In the GALLIUM Chinese PET-evaluable subgroup of untreated advanced follicular lymphoma, independent-review end-of-induction complete response with PET was 14 of 19 (73.7%) with obinutuzumab plus chemotherapy versus 12 of 23 (52.2%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-grade3-5-ae",
      "galliumChina",
      "adverse-event",
      "galliumChina",
      "In the GALLIUM Chinese safety subgroup of untreated advanced follicular lymphoma, grade 3 to 5 adverse events occurred in 88.0% (n = 25) with obinutuzumab plus chemotherapy versus 97.0% (n = 33) with rituximab plus chemotherapy."
    ],
    [
      "35194005-grade5-ae",
      "galliumChina",
      "adverse-event",
      "galliumChina",
      "In the GALLIUM Chinese safety subgroup of untreated advanced follicular lymphoma, fatal grade 5 adverse events occurred in 0 of 25 patients with obinutuzumab plus chemotherapy versus 2 of 33 (6.1%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-sae",
      "galliumChina",
      "adverse-event",
      "galliumChina",
      "In the GALLIUM Chinese safety subgroup of untreated advanced follicular lymphoma, serious adverse events occurred in 11 of 25 (44.0%) with obinutuzumab plus chemotherapy versus 11 of 33 (33.3%) with rituximab plus chemotherapy."
    ],
    [
      "35194005-ae-discontinuation",
      "galliumChina",
      "treatment-discontinuation",
      "galliumChina",
      "In the GALLIUM Chinese safety subgroup of untreated advanced follicular lymphoma, adverse events led to discontinuation of any study drug in 3 of 25 (12.0%) with obinutuzumab plus chemotherapy versus 7 of 33 (21.2%) with rituximab plus chemotherapy."
    ],

    // Paper 4: POLLUX & CASTOR age subgroups (31221782)
    [
      "31221782-pollux-itt-pfs-hr",
      "pollux",
      "progression-free-survival",
      "polluxItt",
      "In POLLUX for relapsed or refractory multiple myeloma (ITT n = 569; median follow-up 25.4 months), daratumumab plus lenalidomide and dexamethasone had a progression-free survival hazard ratio of 0.41 (95% CI 0.31 to 0.53; P < 0.0001) versus lenalidomide and dexamethasone."
    ],
    [
      "31221782-pollux-75plus-pfs-hr",
      "pollux",
      "progression-free-survival",
      "polluxSubgroup",
      "In POLLUX patients aged 75 years or older with relapsed or refractory multiple myeloma (D-Rd n = 29, Rd n = 35), the progression-free survival hazard ratio was 0.27 (95% CI 0.10 to 0.69; P = 0.0042)."
    ],
    [
      "31221782-pollux-75plus-pfs-median",
      "pollux",
      "progression-free-survival",
      "polluxSubgroup",
      "In POLLUX patients aged 75 years or older with relapsed or refractory multiple myeloma, median progression-free survival was 28.9 months with daratumumab plus lenalidomide and dexamethasone (n = 29) versus 11.4 months with lenalidomide and dexamethasone (n = 35; P = 0.0042)."
    ],
    [
      "31221782-pollux-75plus-pfs-18m",
      "pollux",
      "progression-free-survival",
      "polluxSubgroup",
      "In POLLUX patients aged 75 years or older with relapsed or refractory multiple myeloma, 18-month progression-free survival was 86.2% with daratumumab plus lenalidomide and dexamethasone (n = 29) versus 36.9% with lenalidomide and dexamethasone (n = 35)."
    ],
    [
      "31221782-pollux-65-74-pfs-hr",
      "pollux",
      "progression-free-survival",
      "polluxSubgroup",
      "In POLLUX patients aged 65 to 74 years with relapsed or refractory multiple myeloma (D-Rd n = 124, Rd n = 108), the progression-free survival hazard ratio was 0.40 (95% CI 0.27 to 0.60; P < 0.0001)."
    ],
    [
      "31221782-pollux-65-74-pfs-18m",
      "pollux",
      "progression-free-survival",
      "polluxSubgroup",
      "In POLLUX patients aged 65 to 74 years with relapsed or refractory multiple myeloma, 18-month progression-free survival was 72.0% with daratumumab plus lenalidomide and dexamethasone (n = 124) versus 48.7% with lenalidomide and dexamethasone (n = 108)."
    ],
    [
      "31221782-pollux-75plus-orr",
      "pollux",
      "objective-response",
      "polluxSubgroup",
      "In POLLUX response-evaluable patients aged 75 years or older with relapsed or refractory multiple myeloma, overall response rate was 93.1% with daratumumab plus lenalidomide and dexamethasone versus 76.5% with lenalidomide and dexamethasone (P = 0.0740)."
    ],
    [
      "31221782-pollux-75plus-cr",
      "pollux",
      "complete-response-or-better",
      "polluxSubgroup",
      "In POLLUX response-evaluable patients aged 75 years or older with relapsed or refractory multiple myeloma, complete response or better was 55.2% with daratumumab plus lenalidomide and dexamethasone versus 8.8% with lenalidomide and dexamethasone (P < 0.0001)."
    ],
    [
      "31221782-pollux-75plus-mrd",
      "pollux",
      "mrd-negativity",
      "polluxSubgroup",
      "In POLLUX patients aged 75 years or older with relapsed or refractory multiple myeloma, MRD negativity was 27.6% with daratumumab plus lenalidomide and dexamethasone versus 5.7% with lenalidomide and dexamethasone (P = 0.014464)."
    ],
    [
      "31221782-pollux-65-74-orr",
      "pollux",
      "objective-response",
      "polluxSubgroup",
      "In POLLUX response-evaluable patients aged 65 to 74 years with relapsed or refractory multiple myeloma, overall response rate was 92.6% with daratumumab plus lenalidomide and dexamethasone versus 80.2% with lenalidomide and dexamethasone (P = 0.0057)."
    ],
    [
      "31221782-pollux-65-74-cr",
      "pollux",
      "complete-response-or-better",
      "polluxSubgroup",
      "In POLLUX response-evaluable patients aged 65 to 74 years with relapsed or refractory multiple myeloma, complete response or better was 50.0% with daratumumab plus lenalidomide and dexamethasone versus 22.6% with lenalidomide and dexamethasone (P < 0.0001)."
    ],
    [
      "31221782-pollux-65-74-mrd",
      "pollux",
      "mrd-negativity",
      "polluxSubgroup",
      "In POLLUX patients aged 65 to 74 years with relapsed or refractory multiple myeloma, MRD negativity was 23.4% with daratumumab plus lenalidomide and dexamethasone versus 8.3% with lenalidomide and dexamethasone (P = 0.001520)."
    ],
    [
      "31221782-pollux-75plus-grade34-teae",
      "pollux",
      "adverse-event",
      "polluxSubgroup",
      "In POLLUX patients aged 75 years or older with relapsed or refractory multiple myeloma, grade 3 or 4 treatment-emergent adverse events occurred in 25 of 29 (86.2%) with daratumumab plus lenalidomide and dexamethasone versus 27 of 35 (77.1%) with lenalidomide and dexamethasone."
    ],
    [
      "31221782-pollux-75plus-discontinuation",
      "pollux",
      "treatment-discontinuation",
      "polluxSubgroup",
      "In POLLUX patients aged 75 years or older with relapsed or refractory multiple myeloma, treatment discontinuation occurred in 9 of 29 (31.0%) treated with daratumumab plus lenalidomide and dexamethasone versus 24 of 35 (68.6%) treated with lenalidomide and dexamethasone."
    ],
    [
      "31221782-castor-itt-pfs-hr",
      "castor",
      "progression-free-survival",
      "castorItt",
      "In CASTOR for relapsed or refractory multiple myeloma (ITT n = 498; median follow-up 19.4 months), daratumumab plus bortezomib and dexamethasone had a progression-free survival hazard ratio of 0.31 (95% CI 0.24 to 0.39; P < 0.0001) versus bortezomib and dexamethasone."
    ],
    [
      "31221782-castor-75plus-pfs-hr",
      "castor",
      "progression-free-survival",
      "castorSubgroup",
      "In CASTOR patients aged 75 years or older with relapsed or refractory multiple myeloma (D-Vd n = 23, Vd n = 35), the progression-free survival hazard ratio was 0.26 (95% CI 0.10 to 0.65; P = 0.0022)."
    ],
    [
      "31221782-castor-75plus-pfs-median",
      "castor",
      "progression-free-survival",
      "castorSubgroup",
      "In CASTOR patients aged 75 years or older with relapsed or refractory multiple myeloma, median progression-free survival was 17.9 months with daratumumab plus bortezomib and dexamethasone (n = 23) versus 8.1 months with bortezomib and dexamethasone (n = 35; P = 0.0022)."
    ],
    [
      "31221782-castor-65-74-pfs-hr",
      "castor",
      "progression-free-survival",
      "castorSubgroup",
      "In CASTOR patients aged 65 to 74 years with relapsed or refractory multiple myeloma (D-Vd n = 96, Vd n = 87), the progression-free survival hazard ratio was 0.25 (95% CI 0.16 to 0.40; P < 0.0001)."
    ],
    [
      "31221782-castor-65-74-pfs-median",
      "castor",
      "progression-free-survival",
      "castorSubgroup",
      "In CASTOR patients aged 65 to 74 years with relapsed or refractory multiple myeloma, median progression-free survival was 18.9 months with daratumumab plus bortezomib and dexamethasone (n = 96) versus 6.1 months with bortezomib and dexamethasone (n = 87; P < 0.0001)."
    ],
    [
      "31221782-castor-75plus-orr",
      "castor",
      "objective-response",
      "castorSubgroup",
      "In CASTOR response-evaluable patients aged 75 years or older with relapsed or refractory multiple myeloma, overall response rate was 95.0% with daratumumab plus bortezomib and dexamethasone versus 78.8% with bortezomib and dexamethasone (P = 0.1134)."
    ],
    [
      "31221782-castor-75plus-cr",
      "castor",
      "complete-response-or-better",
      "castorSubgroup",
      "In CASTOR response-evaluable patients aged 75 years or older with relapsed or refractory multiple myeloma, complete response or better was 25.0% with daratumumab plus bortezomib and dexamethasone versus 3.0% with bortezomib and dexamethasone (P = 0.0154)."
    ],
    [
      "31221782-castor-65-74-orr",
      "castor",
      "objective-response",
      "castorSubgroup",
      "In CASTOR response-evaluable patients aged 65 to 74 years with relapsed or refractory multiple myeloma, overall response rate was 82.8% with daratumumab plus bortezomib and dexamethasone versus 62.4% with bortezomib and dexamethasone (P = 0.0022)."
    ],
    [
      "31221782-castor-65-74-cr",
      "castor",
      "complete-response-or-better",
      "castorSubgroup",
      "In CASTOR response-evaluable patients aged 65 to 74 years with relapsed or refractory multiple myeloma, complete response or better was 33.3% with daratumumab plus bortezomib and dexamethasone versus 10.6% with bortezomib and dexamethasone (P = 0.0003)."
    ],
    [
      "31221782-castor-65-74-mrd",
      "castor",
      "mrd-negativity",
      "castorSubgroup",
      "In CASTOR patients aged 65 to 74 years with relapsed or refractory multiple myeloma, MRD negativity was 15.6% with daratumumab plus bortezomib and dexamethasone versus 2.3% with bortezomib and dexamethasone (P = 0.000959)."
    ],
    [
      "31221782-castor-75plus-grade34-teae",
      "castor",
      "adverse-event",
      "castor75Safety",
      "In CASTOR treated patients aged 75 years or older with relapsed or refractory multiple myeloma, grade 3 or 4 treatment-emergent adverse events occurred in 18 (90.0%) with daratumumab plus bortezomib and dexamethasone versus 26 of 35 (74.3%) with bortezomib and dexamethasone."
    ],
    [
      "31221782-castor-75plus-discontinuation",
      "castor",
      "treatment-discontinuation",
      "castor75Safety",
      "In CASTOR treated patients aged 75 years or older with relapsed or refractory multiple myeloma, treatment discontinuation occurred in 11 (55.0%) with daratumumab plus bortezomib and dexamethasone versus 15 of 35 (42.9%) with bortezomib and dexamethasone."
    ]
  ]
});
