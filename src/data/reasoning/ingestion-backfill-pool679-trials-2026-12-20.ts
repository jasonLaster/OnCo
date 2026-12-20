import batch from "../paper-results-fulltext-pool679-trials-2026-12-20.json";
import { definePool, DEFAULT_RULES, type PoolDesign } from "./ingestion-pool";

const greenDesign = {
  slice: "cll-treatment",
  population: {
    cancer: "cll",
    cllLine: ["first-line"],
    cllFitness: ["fit-for-chemoimmunotherapy"],
  },
  intervention: ["obinutuzumab", "fludarabine", "cyclophosphamide"],
  comparator: [],
  comparatorKind: "none",
} as const satisfies PoolDesign;

const greenIghvMutDesign = {
  ...greenDesign,
  population: {
    cancer: "cll",
    cllLine: ["first-line"],
    cllFitness: ["fit-for-chemoimmunotherapy"],
    cllIghvStatus: ["mutated"],
  },
} as const satisfies PoolDesign;

const greenIghvUnmutDesign = {
  ...greenDesign,
  population: {
    cancer: "cll",
    cllLine: ["first-line"],
    cllFitness: ["fit-for-chemoimmunotherapy"],
    cllIghvStatus: ["unmutated"],
  },
} as const satisfies PoolDesign;

const mcl0208Design = {
  slice: "indolent-mantle-lymphoma",
  population: {
    cancer: "mantle-cell-lymphoma",
    clinicalStage: ["II", "III", "IV"],
    mclLine: ["first-line"],
    mclFrontlineGroup: ["age-18-to-65-transplant-fit"],
  },
  intervention: ["rituximab", { kind: "procedure", id: "autologous-stem-cell-transplant" }],
  comparator: [],
  comparatorKind: "none",
} as const satisfies PoolDesign;

const mabrellaFlDesign = {
  slice: "indolent-mantle-lymphoma",
  population: {
    cancer: "follicular-lymphoma",
    flSetting: ["advanced-untreated-needing-treatment"],
  },
  intervention: ["rituximab"],
  comparator: [],
  comparatorKind: "none",
} as const satisfies PoolDesign;

const limits = {
  greenSingleArm:
    "GREEN is a non-randomised, open-label, single-arm phase 3b safety study with no comparator arm or formal hypothesis testing.",
  greenSubgroup:
    "Exploratory biomarker subgroup from the non-randomised single-arm GREEN phase 3b study, with few PFS events and wide confidence intervals.",
  mclPrognostic:
    "Correlative biomarker analysis of 186 of 300 enrolled FIL-MCL0208 patients; survival time origin is not stated in the main text and multivariable Cox HRs are only printed in an image table.",
  mclMipig:
    "Prognostic model derived in 172 of 300 FIL-MCL0208 patients with complete MIPI-g data; survival time origin is not stated in the main text.",
  mclNordic:
    "External validation in the Nordic MCL2 and MCL3 phase 2 trials after re-calling sequencing variants; survival time origin is not stated.",
  mabrellaSingleArm:
    "MabRella is an open-label, single-arm phase 3b study without a concurrent intravenous rituximab comparator, and patients switched at varying cycles.",
} as const;

export const pool679 = definePool({
  pool: 679,
  results: batch,
  designs: {
    green: greenDesign,
    greenMut: greenIghvMutDesign,
    greenUnmut: greenIghvUnmutDesign,
    mcl: mcl0208Design,
    mabrellaFl: mabrellaFlDesign,
  },
  limits,
  rules: {
    ...DEFAULT_RULES,
    applicability: (r, c) => {
      const notes: Record<string, string> = {};
      if (r.subgroup) notes.subgroup = r.subgroup.definition;
      if (r.analysis === "exploratory") notes.analysis = "Exploratory analysis without multiplicity control.";
      return notes;
    },
    kind: (r, c) => {
      if (r.endpointType === "safety") return "safety";
      if (r.id.startsWith("31537689-")) return "prognosis";
      return "rate";
    },
    inference: (r, c) => {
      if (r.id.startsWith("31537689-")) return "prognostic-association";
      return "single-arm";
    },
    uncontrolled: {
      when: (r) => !r.id.startsWith("31537689-"),
      note: "Single-arm cohort without a concurrent comparator.",
    },
  },
  additions: {
    "cll-treatment": {
      cohorts: [
        {
          id: "p679-green-gfc",
          n: 140,
          description: "GREEN prespecified subgroup of previously untreated, fit patients with CLL receiving obinutuzumab plus fludarabine and cyclophosphamide",
          trial: "nct01905943",
        },
        {
          id: "p679-green-gfc-ighv-mut",
          n: 37,
          description: "IGHV-mutated subgroup within GREEN G-FC cohort",
          containedIn: "p679-green-gfc",
          trial: "nct01905943",
        },
        {
          id: "p679-green-gfc-ighv-unmut",
          n: 78,
          description: "IGHV-unmutated subgroup within GREEN G-FC cohort",
          containedIn: "p679-green-gfc",
          trial: "nct01905943",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "indolent-mantle-lymphoma": {
      cohorts: [
        {
          id: "p679-mcl0208-mol",
          n: 186,
          description: "FIL-MCL0208 molecular cohort of young fit advanced-stage MCL patients evaluable for targeted NGS mutations and copy number abnormalities",
          trial: "nct02354313",
        },
        {
          id: "p679-mcl0208-mipig",
          n: 172,
          description: "FIL-MCL0208 patients with complete MIPI-g prognostic model data",
          containedIn: "p679-mcl0208-mol",
          trial: "nct02354313",
        },
        {
          id: "p679-nordic-val",
          n: 152,
          description: "Nordic Lymphoma Group MCL2 and MCL3 external validation series for MIPI-g",
        },
        {
          id: "p679-mabrella-all",
          n: 140,
          description: "Spanish MabRella cohort of first-line CD20+ DLBCL (n=29) or grade 1 to 3a FL (n=111) patients switched from IV to SC rituximab",
          trial: "nct01987505",
        },
        {
          id: "p679-mabrella-fl",
          n: 111,
          description: "Follicular lymphoma subgroup of the Spanish MabRella cohort",
          containedIn: "p679-mabrella-all",
          trial: "nct01987505",
        },
        {
          id: "p679-mabrella-induction",
          n: 56,
          description: "Spanish MabRella patients who received SC rituximab during induction (29 DLBCL, 27 FL)",
          containedIn: "p679-mabrella-all",
          trial: "nct01987505",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "dlbcl-treatment": {
      cohorts: [
        {
          id: "p679-mabrella-dlbcl",
          n: 29,
          description: "Diffuse large B-cell lymphoma subgroup of the Spanish MabRella cohort",
          trial: "nct01987505",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  readings: [
    [
      "31455851-grade3-ae",
      "green",
      "adverse-event",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, 122 of 140 patients (87.1%) experienced grade 3 or higher adverse events.",
    ],
    [
      "31455851-sae",
      "green",
      "adverse-event",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, 59 of 140 patients (42.1%) experienced serious adverse events.",
    ],
    [
      "31455851-ae-discontinuation",
      "green",
      "treatment-discontinuation",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, 14 of 140 patients (10.0%) discontinued G-FC prematurely because of adverse events.",
    ],
    [
      "31455851-grade3-irr",
      "green",
      "adverse-event",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, 27 of 140 patients (19.3%) experienced grade 3 or higher infusion-related reactions.",
    ],
    [
      "31455851-grade3-infections",
      "green",
      "adverse-event",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, 22 of 140 patients (15.7%) experienced grade 3 or higher infections.",
    ],
    [
      "31455851-orr",
      "green",
      "objective-response",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, investigator-assessed overall response rate at final response assessment was 90.0% (126 of 140; 95% CI 83.8 to 94.4%).",
    ],
    [
      "31455851-cr",
      "green",
      "complete-response",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, confirmed complete response rate at final response assessment was 26.4% (37 of 140; 95% CI 19.3 to 34.5%).",
    ],
    [
      "31455851-mrd-pb-itt",
      "green",
      "mrd-negativity",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, peripheral blood MRD negativity by ITT at final response assessment was 64.3% (90 of 140).",
    ],
    [
      "31455851-mrd-bm-itt",
      "green",
      "mrd-negativity",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL, bone marrow MRD negativity by ITT at final response assessment was 35.7% (50 of 140).",
    ],
    [
      "31455851-pfs-2yr",
      "green",
      "progression-free-survival",
      "greenSingleArm",
      "In the GREEN G-FC subgroup of previously untreated fit patients with CLL (n = 140), estimated 2-year progression-free survival was 91% (95% CI 84 to 96%) after 12 PFS events and 25.6 months median observation.",
    ],
    [
      "31455851-pfs-2yr-ighv-mut",
      "greenMut",
      "progression-free-survival",
      "greenSubgroup",
      "In the GREEN G-FC IGHV-mutated subgroup (n = 37) of previously untreated fit patients with CLL, estimated 2-year progression-free survival was 96% (95% CI 75 to 99%).",
    ],
    [
      "31455851-pfs-2yr-ighv-unmut",
      "greenUnmut",
      "progression-free-survival",
      "greenSubgroup",
      "In the GREEN G-FC IGHV-unmutated subgroup (n = 78) of previously untreated fit patients with CLL, estimated 2-year progression-free survival was 88% (95% CI 76 to 94%).",
    ],
    [
      "31537689-kmt2d-pfs-4yr",
      "mcl",
      "progression-free-survival",
      "mclPrognostic",
      "In the FIL-MCL0208 molecular cohort of younger transplant-fit mantle cell lymphoma patients (n = 186), 4-year progression-free survival was 33.2% with KMT2D mutations versus 63.7% in wild-type cases (P < 0.001).",
    ],
    [
      "31537689-kmt2d-os-4yr",
      "mcl",
      "overall-survival",
      "mclPrognostic",
      "In the FIL-MCL0208 molecular cohort of younger transplant-fit mantle cell lymphoma patients (n = 186), 4-year overall survival was 62.3% with KMT2D mutations versus 86.8% in wild-type cases (P = 0.002).",
    ],
    [
      "31537689-combined-pfs-4yr",
      "mcl",
      "progression-free-survival",
      "mclPrognostic",
      "In the FIL-MCL0208 molecular cohort (n = 186), patients with KMT2D mutations or TP53 disruption (n = 49) had 4-year progression-free survival of 32.0% versus 69.9% in wild-type patients (P < 0.0001).",
    ],
    [
      "31537689-combined-os-4yr",
      "mcl",
      "overall-survival",
      "mclPrognostic",
      "In the FIL-MCL0208 molecular cohort (n = 186), patients with KMT2D mutations or TP53 disruption (n = 49) had 4-year overall survival of 65.1% versus 90.3% in wild-type patients (P < 0.0001).",
    ],
    [
      "31537689-mipig-pfs-4yr",
      "mcl",
      "progression-free-survival",
      "mclMipig",
      "In FIL-MCL0208 patients with complete MIPI-g data (n = 172), 4-year progression-free survival was 72.0% in low-risk (n = 121), 42.2% in intermediate-risk (n = 38), and 11.5% in high-risk (n = 13) groups (P < 0.0001).",
    ],
    [
      "31537689-mipig-os-4yr",
      "mcl",
      "overall-survival",
      "mclMipig",
      "In FIL-MCL0208 patients with complete MIPI-g data (n = 172), 4-year overall survival was 94.5% in low-risk (n = 121), 65.8% in intermediate-risk (n = 38), and 44.9% in high-risk (n = 13) groups (P < 0.0001).",
    ],
    [
      "31537689-nordic-mipig-os-4yr",
      "mcl",
      "overall-survival",
      "mclNordic",
      "In the Nordic MCL2 and MCL3 external validation series, 4-year overall survival by MIPI-g risk group was 91.3% for low risk (n = 103), 72.2% for intermediate risk (n = 36), and 15.4% for high risk (n = 13).",
    ],
    [
      "31573078-arr-any",
      "mabrellaFl",
      "adverse-event",
      "mabrellaSingleArm",
      "In the Spanish MabRella study of switching to subcutaneous rituximab during first-line lymphoma treatment, administration-related reactions occurred in 68 of 140 patients overall (48.6%; 95% CI 40.1 to 57.1%), including 58 of 111 with follicular lymphoma (52.3%) and 10 of 29 with DLBCL (34.5%).",
    ],
    [
      "31573078-arr-grade3",
      "mabrellaFl",
      "adverse-event",
      "mabrellaSingleArm",
      "In the Spanish MabRella study of switching to subcutaneous rituximab, grade 3 administration-related reactions occurred in 3 of 140 patients overall (2.1%: 3 of 111 with follicular lymphoma and 0 of 29 with DLBCL), with no grade 4 or higher reactions.",
    ],
    [
      "31573078-ae-grade3",
      "mabrellaFl",
      "adverse-event",
      "mabrellaSingleArm",
      "In the Spanish MabRella study of switching to subcutaneous rituximab, grade 3 or higher adverse events occurred in 54 of 140 patients overall (38.6%: 40 of 111 with follicular lymphoma and 14 of 29 with DLBCL).",
    ],
    [
      "31573078-ae-withdrawal",
      "mabrellaFl",
      "treatment-discontinuation",
      "mabrellaSingleArm",
      "In the Spanish MabRella study of switching to subcutaneous rituximab, permanent treatment withdrawal due to adverse events occurred in 1 of 140 patients (0.7%: 1 of 111 with follicular lymphoma and 0 of 29 with DLBCL).",
    ],
    [
      "31573078-cr-cru-induction",
      "mabrellaFl",
      "complete-response",
      "mabrellaSingleArm",
      "In the Spanish MabRella study among 56 patients receiving subcutaneous rituximab during induction, complete or unconfirmed complete response was 69.6% overall (74.1% in 27 follicular lymphoma patients and 65.5% in 29 DLBCL patients).",
    ],
    [
      "31573078-eq5d-vas-maintenance",
      "mabrellaFl",
      "quality-of-life",
      "mabrellaSingleArm",
      "In Spanish MabRella follicular lymphoma patients completing EQ-5D at the end of subcutaneous rituximab maintenance (n = 88), mean health state visual analogue scale score was 73.9 (SD 21.3).",
    ],
  ],
});
