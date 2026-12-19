import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool537-trials-2026-12-19.json";
import { definePool, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";

const PLATINUM_CHOICE = { kind: "strategy", id: "cisplatin-or-carboplatin" } as const;

const attlasPop = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  driverAlteration: ["egfr-sensitizing", "alk-rearranged"],
} as const satisfies Situation;

const attlasEgfrPop = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  driverAlteration: ["egfr-sensitizing"],
} as const satisfies Situation;

const attlasNoBrainPop = {
  ...attlasPop,
  cnsMetastasisStatus: ["none"],
} as const satisfies Situation;

const attlasSp263Lt1Pop = {
  ...attlasPop,
  pdl1TumourCells: ["below-1"],
  pdl1Assay: ["sp263"],
} as const satisfies Situation;

const attlasSp263Ge1Pop = {
  ...attlasPop,
  pdl1TumourCells: ["1-to-49", "50-or-more"],
  pdl1Assay: ["sp263"],
} as const satisfies Situation;

const attlasSp263Ge10Pop = {
  ...attlasPop,
  pdl1Assay: ["sp263"],
} as const satisfies Situation;

const attlasSp263Ge50Pop = {
  ...attlasPop,
  pdl1TumourCells: ["50-or-more"],
  pdl1Assay: ["sp263"],
} as const satisfies Situation;

const attlasSp142Pop = {
  ...attlasPop,
  pdl1Assay: ["sp142"],
} as const satisfies Situation;

const cm722Pop = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  driverAlteration: ["egfr-sensitizing", "egfr-exon20-insertion"],
} as const satisfies Situation;

const cm722EgfrPop = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  driverAlteration: ["egfr-sensitizing"],
} as const satisfies Situation;

const cm722Pdl1Ge50Pop = {
  cancer: "nsclc",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  pdl1TumourCells: ["50-or-more"],
  pdl1Assay: ["28-8"],
} as const satisfies Situation;

const cm214IntPoorPop = {
  cancer: "rcc",
  rccHistology: ["clear-cell"],
  phase: ["metastatic-first-line"],
  imdcRisk: ["intermediate", "poor"],
} as const satisfies Situation;

const imvigorPop = {
  cancer: "urothelial",
  phase: ["metastatic-first-line"],
} as const satisfies Situation;

const designs = {
  attlas: {
    slice: "metastatic-nsclc",
    population: attlasPop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  attlasAbcpOnly: {
    slice: "metastatic-nsclc",
    population: attlasPop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: [],
    comparatorKind: "none",
  },
  attlasNoBrain: {
    slice: "metastatic-nsclc",
    population: attlasNoBrainPop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  attlasEgfr: {
    slice: "metastatic-nsclc",
    population: attlasEgfrPop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  attlasSp263Lt1: {
    slice: "metastatic-nsclc",
    population: attlasSp263Lt1Pop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  attlasSp263Ge1: {
    slice: "metastatic-nsclc",
    population: attlasSp263Ge1Pop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  attlasSp263Ge10: {
    slice: "metastatic-nsclc",
    population: attlasSp263Ge10Pop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  attlasSp263Ge50: {
    slice: "metastatic-nsclc",
    population: attlasSp263Ge50Pop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  attlasSp142: {
    slice: "metastatic-nsclc",
    population: attlasSp142Pop,
    intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  cm722: {
    slice: "metastatic-nsclc",
    population: cm722Pop,
    intervention: ["nivolumab", "pemetrexed", PLATINUM_CHOICE],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  cm722NivoOnly: {
    slice: "metastatic-nsclc",
    population: cm722Pop,
    intervention: ["nivolumab", "pemetrexed", PLATINUM_CHOICE],
    comparator: [],
    comparatorKind: "none",
  },
  cm722Egfr: {
    slice: "metastatic-nsclc",
    population: cm722EgfrPop,
    intervention: ["nivolumab", "pemetrexed", PLATINUM_CHOICE],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  cm722Pdl1Ge50: {
    slice: "metastatic-nsclc",
    population: cm722Pdl1Ge50Pop,
    intervention: ["nivolumab", "pemetrexed", PLATINUM_CHOICE],
    comparator: ["pemetrexed", PLATINUM_CHOICE],
    comparatorKind: "active",
  },
  cm214BaselineFksi: {
    slice: "rcc-treatment",
    population: cm214IntPoorPop,
    intervention: [{ kind: "observation", id: "higher-baseline-fksi-19-total-score" }],
    comparator: [{ kind: "observation", id: "lower-baseline-fksi-19-total-score" }],
    comparatorKind: "observation",
  },
  cm214LongFksi: {
    slice: "rcc-treatment",
    population: cm214IntPoorPop,
    intervention: [{ kind: "observation", id: "improved-longitudinal-fksi-19-total-score" }],
    comparator: [{ kind: "observation", id: "unimproved-longitudinal-fksi-19-total-score" }],
    comparatorKind: "observation",
  },
  cm214LongFwb: {
    slice: "rcc-treatment",
    population: cm214IntPoorPop,
    intervention: [{ kind: "observation", id: "improved-longitudinal-fksi-19-fwb-score" }],
    comparator: [{ kind: "observation", id: "unimproved-longitudinal-fksi-19-fwb-score" }],
    comparatorKind: "observation",
  },
  cm214Landmark3mo: {
    slice: "rcc-treatment",
    population: cm214IntPoorPop,
    intervention: [{ kind: "observation", id: "stable-or-improved-fksi-19-at-3-months" }],
    comparator: [{ kind: "observation", id: "worsened-or-unobserved-fksi-19-at-3-months" }],
    comparatorKind: "observation",
  },
  imvigorGemCis: {
    slice: "urothelial-treatment",
    population: imvigorPop,
    intervention: ["atezolizumab", "gemcitabine", "cisplatin"],
    comparator: ["gemcitabine", "cisplatin"],
    comparatorKind: "active",
  },
  imvigorGemCarbo: {
    slice: "urothelial-treatment",
    population: imvigorPop,
    intervention: ["atezolizumab", "gemcitabine", "carboplatin"],
    comparator: ["gemcitabine", "carboplatin"],
    comparatorKind: "active",
  },
  imvigorGemCisPdl1: {
    slice: "urothelial-treatment",
    population: imvigorPop,
    intervention: [{ kind: "observation", id: "pdl1-ic2-3-with-gemcis" }],
    comparator: [{ kind: "observation", id: "pdl1-ic0-1-with-gemcis" }],
    comparatorKind: "observation",
  },
  imvigorGemCarboPdl1: {
    slice: "urothelial-treatment",
    population: imvigorPop,
    intervention: [{ kind: "observation", id: "pdl1-ic2-3-with-gemcarbo" }],
    comparator: [{ kind: "observation", id: "pdl1-ic0-1-with-gemcarbo" }],
    comparatorKind: "observation",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  attlasPrimary:
    "Open-label phase 3 trial in South Korea using investigator-assessed progression in the modified intention-to-treat population; few participants had ALK translocations or first-line third-generation EGFR TKI exposure, and the time origin is not stated.",
  attlasSecondary:
    "Open-label secondary endpoint from ATTLAS in the modified intention-to-treat population without multiplicity adjustment; high subsequent immunotherapy use in the control arm may affect survival, and the time origin is not stated.",
  attlasLandmark:
    "Open-label landmark rates from ATTLAS in the modified intention-to-treat population without multiplicity adjustment. The printed P values do not match the size of the differences between arms: the widest gap has the largest P value. The time origin is not stated.",
  attlasSingleArm:
    "Single-arm count from the open-label ATTLAS modified intention-to-treat population; the comparator arm had no reported events for this row.",
  attlasSubgroup:
    "Subgroup progression-free survival analysis in ATTLAS without multiplicity adjustment; exact modified intention-to-treat subgroup sample sizes and time origin are not stated.",
  attlasBiomarker:
    "Exploratory tissue biomarker subgroup analysis in ATTLAS without multiplicity adjustment; subgroup sizes are small and the time origin is not stated.",
  attlasSafety:
    "Open-label safety comparison in the ATTLAS modified intention-to-treat safety population; attribution to study treatment is investigator-assessed.",
  cm722Primary:
    "Open-label trial whose sample size was reduced because of slow accrual and the COVID-19 pandemic, with final analysis at fewer events than planned, lowering statistical power; the time origin is not stated.",
  cm722Secondary:
    "Secondary endpoint from CheckMate 722 analysed descriptively because the primary progression-free survival endpoint was not met; the time origin is not stated.",
  cm722SingleArm:
    "Single-arm count from CheckMate 722; no complete responses were observed in the chemotherapy arm.",
  cm722PostHoc:
    "Post hoc or exploratory unstratified subgroup analysis from CheckMate 722, a trial that missed its primary endpoint, without multiplicity adjustment. It cannot show that nivolumab helps this subgroup. The time origin is not stated.",
  cm722Safety:
    "Open-label safety summary in treated CheckMate 722 participants; attribution to study treatment is investigator-assessed.",
  cm214Prognostic:
    "Post hoc exploratory prognostic analysis pooling both CheckMate 214 treatment arms without multiplicity adjustment; demonstrates association rather than a causal effect of changing quality of life.",
  cm214Landmark:
    "Post hoc exploratory landmark analysis pooling both CheckMate 214 arms that combines unobserved and worsened scores into the reference group; survival estimates apply only to patients alive at the landmark.",
  imvigorSubgroup:
    "Exploratory survival analysis from IMvigor130, where overall survival for the whole trial did not reach its prespecified efficacy boundary. Investigators chose cisplatin or carboplatin, so the two platinum groups cannot be compared as if randomised. Median follow-up and time origin are not stated.",
  imvigorPrognostic:
    "Exploratory prognostic comparison by baseline tumour immune-cell PD-L1 status within a non-randomised platinum backbone in IMvigor130; confidence intervals, subgroup sizes, follow-up duration and time origin are not reported in the main text.",
} as const;

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p537-attlas-itt",
        description:
          "ATTLAS randomised population: stage IV NSCLC with EGFR mutation or ALK translocation after progression or intolerance to EGFR or ALK TKI (ABCP n = 154 vs PC n = 74)",
        n: 228,
        trial: "attlas",
      },
      {
        id: "p537-attlas-mitt",
        description:
          "ATTLAS modified intention-to-treat efficacy and safety population who received at least one dose and postbaseline safety assessment (ABCP n = 151 vs PC n = 74)",
        n: 225,
        containedIn: "p537-attlas-itt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-responders",
        description: "ATTLAS modified intention-to-treat participants achieving complete or partial response",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-brain-met",
        description: "ATTLAS modified intention-to-treat subgroup with brain metastases at enrollment",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-no-brain-met",
        description: "ATTLAS modified intention-to-treat subgroup without brain metastases at enrollment",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-del19",
        description: "ATTLAS modified intention-to-treat subgroup with EGFR exon 19 deletion",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-l858r",
        description: "ATTLAS modified intention-to-treat subgroup with EGFR L858R mutation",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-t790m-pos",
        description: "ATTLAS modified intention-to-treat subgroup with acquired EGFR T790M mutation",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-t790m-neg",
        description: "ATTLAS modified intention-to-treat subgroup without acquired EGFR T790M mutation",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-sp263-lt1",
        description: "ATTLAS exploratory biomarker subgroup with PD-L1 SP263 below 1%",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-sp263-ge1",
        description: "ATTLAS exploratory biomarker subgroup with PD-L1 SP263 1% or higher",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-sp263-ge10",
        description: "ATTLAS exploratory biomarker subgroup with PD-L1 SP263 10% or higher",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-sp263-ge50",
        description: "ATTLAS exploratory biomarker subgroup with PD-L1 SP263 50% or higher",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-sp142-pos",
        description: "ATTLAS exploratory biomarker subgroup with PD-L1 SP142 TC1/2/3 or IC1/2/3 (ABCP n = 13 vs PC n = 3)",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-inflamed-lt20",
        description: "ATTLAS exploratory biomarker subgroup with Lunit SCOPE IO inflamed score below 20%",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-attlas-inflamed-ge20",
        description: "ATTLAS exploratory biomarker subgroup with Lunit SCOPE IO inflamed score 20% or higher",
        containedIn: "p537-attlas-mitt",
        trial: "attlas",
      },
      {
        id: "p537-cm722-itt",
        description:
          "CheckMate 722 final analysis randomised population: stage IV or recurrent EGFR-mutated NSCLC after EGFR TKI progression assigned to nivolumab plus chemotherapy (n = 144) or chemotherapy (n = 150)",
        n: 294,
        trial: "checkmate-722",
      },
      {
        id: "p537-cm722-safety",
        description: "CheckMate 722 all treated safety population (nivolumab plus chemotherapy n = 141 vs chemotherapy n = 143)",
        n: 284,
        containedIn: "p537-cm722-itt",
        trial: "checkmate-722",
      },
      {
        id: "p537-cm722-responders",
        description: "CheckMate 722 patients with complete or partial response by blinded independent central review",
        containedIn: "p537-cm722-itt",
        trial: "checkmate-722",
      },
      {
        id: "p537-cm722-sensitizing",
        description: "CheckMate 722 post hoc subgroup with classic EGFR-sensitizing mutations (exon 19 deletion or L858R)",
        containedIn: "p537-cm722-itt",
        trial: "checkmate-722",
      },
      {
        id: "p537-cm722-1l-tki",
        description: "CheckMate 722 post hoc subgroup with one line of previous EGFR TKI",
        containedIn: "p537-cm722-itt",
        trial: "checkmate-722",
      },
      {
        id: "p537-cm722-sensitizing-1l-tki",
        description: "CheckMate 722 post hoc subgroup with both classic EGFR-sensitizing mutations and one line of previous EGFR TKI",
        containedIn: "p537-cm722-itt",
        trial: "checkmate-722",
      },
      {
        id: "p537-cm722-pdl1-ge50",
        description: "CheckMate 722 exploratory subgroup with tumour PD-L1 50% or higher (IHC 28-8)",
        containedIn: "p537-cm722-itt",
        trial: "checkmate-722",
      },
    ],
    bindings: [
      {
        result: "37861993-pfs-hr",
        population: attlasPop,
        endpoint: "progression-free-survival",
        intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
        comparator: ["pemetrexed", PLATINUM_CHOICE],
        comparatorKind: "active",
      },
    ],
    claims: [
      {
        id: "37861993-pfs-hr-claim",
        kind: "effect",
        statement:
          "In ATTLAS (modified intention-to-treat, n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), ABCP improved investigator-assessed progression-free survival over pemetrexed plus platinum (HR 0.62, 95% CI 0.45 to 0.86; P = .004).",
        situation: attlasPop,
        intervention: ["atezolizumab", "bevacizumab", "paclitaxel", "carboplatin"],
        comparator: ["pemetrexed", PLATINUM_CHOICE],
        outcome: { endpoint: "progression-free-survival", timeOrigin: "not-stated" },
        evidence: [
          {
            result: "37861993-pfs-hr",
            direction: "supports",
            inference: "randomized-comparison",
            applicability: {},
          },
          {
            result: "37861993-pfs-brain-met-no",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {
              analysis: "Exploratory subgroup analysis without multiplicity control.",
            },
            overlapNote:
              "No brain metastases at study enrollment. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
          {
            result: "37861993-pfs-egfr-del19",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {
              analysis: "Exploratory subgroup analysis without multiplicity control.",
            },
            overlapNote:
              "EGFR deletion 19. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
          {
            result: "37861993-pfs-t790m-yes",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {
              analysis: "Exploratory subgroup analysis without multiplicity control.",
            },
            overlapNote:
              "Acquired EGFR Thr790Met (T790M) mutation present. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
          {
            result: "37861993-pfs-pdl1-sp263-lt1",
            direction: "disputes",
            inference: "randomized-subgroup",
            applicability: {
              subgroup: "Subgroup was not prespecified in advance.",
              analysis: "Exploratory biomarker subgroup analysis without multiplicity control.",
            },
            overlapNote:
              "PD-L1 SP263 <1%. These patients also contribute to the trial comparison. The interval includes no difference.",
          },
        ],
      },
    ],
    defeaters: [
      {
        id: "37861993-pfs-hr-claim-limit",
        target: { claim: "37861993-pfs-hr-claim" },
        basis: { result: "37861993-pfs-hr" },
        kind: "undercutting",
        status: "residual",
        statement: limits.attlasPrimary,
      },
    ],
  },
  "rcc-treatment": {
    cohorts: [
      {
        id: "p537-cm214-fksi-baseline",
        description:
          "CheckMate 214 intermediate- or poor-risk advanced clear-cell RCC patients with baseline FKSI-19 total score available (pooled nivolumab plus ipilimumab and sunitinib arms)",
        n: 813,
        containedIn: "cm214-intermediate-poor",
        trial: "checkmate-214",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "urothelial-treatment": {
    cohorts: [
      {
        id: "p537-imvigor130-arms-ac",
        description:
          "IMvigor130 arms A (atezolizumab plus platinum chemotherapy, n = 451) and C (placebo plus platinum chemotherapy, n = 400) in previously untreated locally advanced or metastatic urothelial cancer",
        n: 851,
        trial: "imvigor130",
      },
      {
        id: "p537-imvigor130-gemcis",
        description: "IMvigor130 participants receiving investigator-selected gemcitabine plus cisplatin with atezolizumab (137) or placebo (136)",
        n: 273,
        containedIn: "p537-imvigor130-arms-ac",
        trial: "imvigor130",
      },
      {
        id: "p537-imvigor130-gemcarbo",
        description: "IMvigor130 participants receiving investigator-selected gemcitabine plus carboplatin with atezolizumab (314) or placebo (264)",
        n: 578,
        containedIn: "p537-imvigor130-arms-ac",
        trial: "imvigor130",
      },
      {
        id: "p537-imvigor130-armc-gemcis",
        description: "IMvigor130 arm C participants treated with placebo plus gemcitabine and cisplatin",
        n: 136,
        containedIn: "p537-imvigor130-gemcis",
        trial: "imvigor130",
      },
      {
        id: "p537-imvigor130-armc-gemcarbo",
        description: "IMvigor130 arm C participants treated with placebo plus gemcitabine and carboplatin",
        n: 264,
        containedIn: "p537-imvigor130-gemcarbo",
        trial: "imvigor130",
      },
      {
        id: "p537-imvigor130-gemcis-ic23",
        description: "IMvigor130 participants with PD-L1 SP142 IC2/3 tumours receiving gemcitabine plus cisplatin with atezolizumab or placebo",
        containedIn: "p537-imvigor130-gemcis",
        trial: "imvigor130",
      },
      {
        id: "p537-imvigor130-gemcarbo-ic23",
        description: "IMvigor130 participants with PD-L1 SP142 IC2/3 tumours receiving gemcitabine plus carboplatin with atezolizumab or placebo",
        containedIn: "p537-imvigor130-gemcarbo",
        trial: "imvigor130",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const isPrognostic = (r: PoolRow) =>
  r.groupBasis === "measured-characteristic" ||
  r.groupBasis === "repeated-measurement" ||
  r.groupBasis === "observed-outcome";

const descriptiveAnalysis = (r: PoolRow) =>
  Boolean(r.subgroup) ||
  r.analysis === "exploratory" ||
  r.analysis === "post-hoc" ||
  r.analysisSet === "per-protocol" ||
  r.groupBasis === "single-group";

export const pool537 = definePool({
  pool: 537,
  results: batch,
  designs,
  limits,
  additions,
  rules: {
    applicability: (r) => {
      const notes: Record<string, string> = {};
      if (r.subgroup && r.subgroup.prespecified !== true) {
        notes.subgroup = "Subgroup estimate; interpret with caution relative to the overall trial population.";
      }
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") {
        notes.analysis = "Exploratory or post hoc analysis without multiplicity control.";
      }
      if (
        r.kind === "relative-effect" &&
        r.confidenceInterval &&
        r.confidenceInterval.lower < 1 &&
        r.confidenceInterval.upper > 1
      ) {
        notes.imprecise = "Confidence interval crosses no effect.";
      }
      return notes;
    },
    kind: (r) =>
      r.endpointType === "safety"
        ? "safety"
        : isPrognostic(r)
          ? "prognosis"
          : descriptiveAnalysis(r)
            ? "rate"
            : "effect",
    inference: (r) =>
      isPrognostic(r)
        ? "prognostic-association"
        : r.groupBasis === "single-group"
          ? "rate-description"
          : r.subgroup
            ? "randomized-subgroup"
            : "randomized-comparison",
  },
  readings: [
    // ATTLAS (PMID 37861993) — 37861993-pfs-hr-claim is in additions with its 4 null-stratum qualifying lines
    [
      "37861993-pfs-median",
      "attlas",
      "progression-free-survival",
      "attlasPrimary",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), median investigator-assessed progression-free survival was 8.48 months with ABCP (n = 151) versus 5.62 months with pemetrexed plus platinum (n = 74).",
    ],
    [
      "37861993-pfs-6mo",
      "attlas",
      "progression-free-survival",
      "attlasLandmark",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), the 6-month progression-free survival rate was 0.72 (95% CI 0.64 to 0.79) with ABCP versus 0.48 (95% CI 0.36 to 0.59) with pemetrexed plus platinum (printed P = .163). The printed P values for these landmark rates do not match the size of the differences, so treat them with caution.",
    ],
    [
      "37861993-pfs-12mo",
      "attlas",
      "progression-free-survival",
      "attlasLandmark",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), the 12-month progression-free survival rate was 0.36 (95% CI 0.28 to 0.44) with ABCP versus 0.23 (95% CI 0.14 to 0.33) with pemetrexed plus platinum (printed P = .012). The printed P values for these landmark rates do not match the size of the differences, so treat them with caution.",
    ],
    [
      "37861993-pfs-24mo",
      "attlas",
      "progression-free-survival",
      "attlasLandmark",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), the 2-year progression-free survival rate was 0.13 (95% CI 0.07 to 0.20) with ABCP versus 0.09 (95% CI 0.03 to 0.18) with pemetrexed plus platinum (printed P = .006). The printed P values for these landmark rates do not match the size of the differences, so treat them with caution.",
    ],
    [
      "37861993-os-hr",
      "attlas",
      "overall-survival",
      "attlasSecondary",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), overall survival did not differ between ABCP and pemetrexed plus platinum (HR 1.01, 95% CI 0.69 to 1.46, crosses no effect; P = .975).",
    ],
    [
      "37861993-os-median",
      "attlas",
      "overall-survival",
      "attlasSecondary",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), median overall survival was 20.63 months (95% CI 18.14 to 25.69) with ABCP (n = 151) versus 20.27 months (95% CI 14.29 to 26.12) with pemetrexed plus platinum (n = 74).",
    ],
    [
      "37861993-os-12mo",
      "attlas",
      "overall-survival",
      "attlasSecondary",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), the 1-year overall survival rate was 0.67 (95% CI 0.59 to 0.74) with ABCP versus 0.71 (95% CI 0.59 to 0.80) with pemetrexed plus platinum (P = .455).",
    ],
    [
      "37861993-os-24mo",
      "attlas",
      "overall-survival",
      "attlasSecondary",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), the 2-year overall survival rate was 0.44 (95% CI 0.35 to 0.52) with ABCP versus 0.43 (95% CI 0.31 to 0.55) with pemetrexed plus platinum (P = .955).",
    ],
    [
      "37861993-orr",
      "attlas",
      "objective-response",
      "attlasSecondary",
      "In ATTLAS (n = 225; stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), investigator-assessed objective response rate was 69.5% (95% CI 61.5 to 76.8) with ABCP (n = 151) versus 41.9% (95% CI 30.5 to 53.9) with pemetrexed plus platinum (n = 74; P < .001).",
    ],
    [
      "37861993-cr",
      "attlasAbcpOnly",
      "complete-response",
      "attlasSingleArm",
      "In ATTLAS (stage IV EGFR-mutated or ALK-rearranged NSCLC after TKI failure), 1 of 151 patients (0.7%) in the ABCP arm achieved a complete response, while none did in the pemetrexed plus platinum arm.",
    ],
    [
      "37861993-pfs-brain-met-yes",
      "attlas",
      "progression-free-survival",
      "attlasSubgroup",
      "In the ATTLAS subgroup with brain metastases at enrollment, ABCP was associated with longer progression-free survival than pemetrexed plus platinum (8.41 versus 4.40 months; HR 0.32, 95% CI 0.19 to 0.53; P < .001).",
    ],
    [
      "37861993-pfs-brain-met-no",
      "attlasNoBrain",
      "progression-free-survival",
      "attlasSubgroup",
      "In the ATTLAS subgroup without brain metastases at enrollment, progression-free survival did not differ between ABCP and pemetrexed plus platinum (8.48 versus 7.33 months; HR 0.92, 95% CI 0.60 to 1.39, crosses no effect; P = .686).",
    ],
    [
      "37861993-pfs-egfr-del19",
      "attlasEgfr",
      "progression-free-survival",
      "attlasSubgroup",
      "In the ATTLAS EGFR exon 19 deletion subgroup, progression-free survival with ABCP versus pemetrexed plus platinum had an HR of 0.69 (95% CI 0.44 to 1.08, crosses no effect; P = .101).",
    ],
    [
      "37861993-pfs-egfr-l858r",
      "attlasEgfr",
      "progression-free-survival",
      "attlasSubgroup",
      "In the ATTLAS EGFR L858R subgroup, progression-free survival favoured ABCP over pemetrexed plus platinum (HR 0.52, 95% CI 0.31 to 0.88; P = .012).",
    ],
    [
      "37861993-pfs-t790m-yes",
      "attlasEgfr",
      "progression-free-survival",
      "attlasSubgroup",
      "In the ATTLAS subgroup with acquired EGFR T790M mutation, progression-free survival did not differ between ABCP and pemetrexed plus platinum (HR 1.07, 95% CI 0.59 to 1.94, crosses no effect; P = .824).",
    ],
    [
      "37861993-pfs-t790m-no",
      "attlasEgfr",
      "progression-free-survival",
      "attlasSubgroup",
      "In the ATTLAS subgroup without acquired EGFR T790M mutation, progression-free survival favoured ABCP over pemetrexed plus platinum (HR 0.44, 95% CI 0.26 to 0.66; P < .001).",
    ],
    [
      "37861993-pfs-pdl1-sp263-lt1",
      "attlasSp263Lt1",
      "progression-free-survival",
      "attlasBiomarker",
      "In the ATTLAS exploratory PD-L1 SP263 below 1% subgroup, progression-free survival with ABCP versus pemetrexed plus platinum was 8.28 versus 4.17 months (HR 0.64, 95% CI 0.38 to 1.10, crosses no effect; P = .104).",
    ],
    [
      "37861993-pfs-pdl1-sp263-ge1",
      "attlasSp263Ge1",
      "progression-free-survival",
      "attlasBiomarker",
      "In the ATTLAS exploratory PD-L1 SP263 1% or higher subgroup, progression-free survival favoured ABCP over pemetrexed plus platinum (8.34 versus 6.70 months; HR 0.47, 95% CI 0.25 to 0.87; P = .014).",
    ],
    [
      "37861993-pfs-pdl1-sp263-ge10",
      "attlasSp263Ge10",
      "progression-free-survival",
      "attlasBiomarker",
      "In the ATTLAS exploratory PD-L1 SP263 10% or higher subgroup, progression-free survival favoured ABCP over pemetrexed plus platinum (HR 0.41; P = .045).",
    ],
    [
      "37861993-pfs-pdl1-sp263-ge50",
      "attlasSp263Ge50",
      "progression-free-survival",
      "attlasBiomarker",
      "In the ATTLAS exploratory PD-L1 SP263 50% or higher subgroup, progression-free survival favoured ABCP over pemetrexed plus platinum (HR 0.24; P = .018).",
    ],
    [
      "37861993-pfs-pdl1-sp142-pos",
      "attlasSp142",
      "progression-free-survival",
      "attlasBiomarker",
      "In the ATTLAS exploratory PD-L1 SP142-positive subgroup (ABCP n = 13 versus PC n = 3), median progression-free survival was 15.21 versus 5.62 months (P = .018).",
    ],
    [
      "37861993-pfs-inflamed-lt20",
      "attlas",
      "progression-free-survival",
      "attlasBiomarker",
      "In the ATTLAS exploratory subgroup with Lunit SCOPE IO inflamed score below 20%, progression-free survival did not differ significantly between ABCP and pemetrexed plus platinum (HR 0.82; P = .394).",
    ],
    [
      "37861993-pfs-inflamed-ge20",
      "attlas",
      "progression-free-survival",
      "attlasBiomarker",
      "In the ATTLAS exploratory subgroup with Lunit SCOPE IO inflamed score 20% or higher, progression-free survival favoured ABCP over pemetrexed plus platinum (12.91 versus 4.86 months; HR 0.21, 95% CI 0.08 to 0.57; P = .002).",
    ],
    [
      "37861993-ae-any-teae",
      "attlas",
      "adverse-event",
      "attlasSafety",
      "In ATTLAS (safety population), any-grade treatment-emergent adverse events occurred in 149 of 151 patients (98.7%) on ABCP versus 62 of 74 patients (83.8%) on pemetrexed plus platinum.",
    ],
    [
      "37861993-ae-g3-teae",
      "attlas",
      "adverse-event",
      "attlasSafety",
      "In ATTLAS (safety population), grade 3 or higher treatment-emergent adverse events occurred in 61 of 151 patients (40.4%) on ABCP versus 16 of 74 patients (21.6%) on pemetrexed plus platinum.",
    ],
    [
      "37861993-ae-any-trae",
      "attlas",
      "adverse-event",
      "attlasSafety",
      "In ATTLAS (safety population), any-grade treatment-related adverse events occurred in 146 of 151 patients (96.7%) on ABCP versus 56 of 74 patients (75.7%) on pemetrexed plus platinum.",
    ],
    [
      "37861993-ae-g3-trae",
      "attlas",
      "adverse-event",
      "attlasSafety",
      "In ATTLAS (safety population), grade 3 or higher treatment-related adverse events occurred in 53 of 151 patients (35.1%) on ABCP versus 11 of 74 patients (14.9%) on pemetrexed plus platinum.",
    ],
    [
      "37861993-ae-serious",
      "attlas",
      "adverse-event",
      "attlasSafety",
      "In ATTLAS (safety population), any-grade serious adverse events occurred in 33 of 151 patients (21.9%) on ABCP versus 1 of 74 patients (1.4%) on pemetrexed plus platinum.",
    ],
    [
      "37861993-ae-dose-mod",
      "attlas",
      "adverse-event",
      "attlasSafety",
      "In ATTLAS (safety population), treatment-related adverse events led to dose interruption or modification in 82 of 151 patients (54.3%) on ABCP versus 10 of 74 patients (13.5%) on pemetrexed plus platinum.",
    ],
    [
      "37861993-ae-discont",
      "attlasAbcpOnly",
      "treatment-discontinuation",
      "attlasSingleArm",
      "In ATTLAS (safety population), treatment-related adverse events led to permanent treatment discontinuation in 2 of 151 patients (1.3%) on ABCP, while no patient in the pemetrexed plus platinum arm discontinued because of treatment-related adverse events.",
    ],
    [
      "37861993-ae-death",
      "attlasAbcpOnly",
      "adverse-event",
      "attlasSingleArm",
      "In ATTLAS (safety population), treatment-related adverse events led to death in 3 of 151 patients (2.0%) on ABCP (pneumonia in 2 and cerebral embolic infarction in 1), with no treatment-related deaths reported in the pemetrexed plus platinum arm.",
    ],

    // CheckMate 722 (PMID 38252907)
    [
      "38252907-pfs-hr",
      "cm722",
      "progression-free-survival",
      "cm722Primary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), nivolumab plus chemotherapy did not significantly improve blinded centrally reviewed progression-free survival over chemotherapy alone (HR 0.75, 95% CI 0.56 to 1.00; P = .0528), so the trial missed its primary endpoint.",
    ],
    [
      "38252907-pfs-median",
      "cm722",
      "progression-free-survival",
      "cm722Primary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), median progression-free survival was 5.6 months (95% CI 4.5 to 6.8) with nivolumab plus chemotherapy (n = 144) versus 5.4 months (95% CI 4.4 to 5.6) with chemotherapy alone (n = 150).",
    ],
    [
      "38252907-pfs-9mo",
      "cm722",
      "progression-free-survival",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), the 9-month progression-free survival rate was 25.9% with nivolumab plus chemotherapy (n = 144) versus 19.8% with chemotherapy alone (n = 150).",
    ],
    [
      "38252907-pfs-12mo",
      "cm722",
      "progression-free-survival",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), the 12-month progression-free survival rate was 21.2% with nivolumab plus chemotherapy (n = 144) versus 15.9% with chemotherapy alone (n = 150).",
    ],
    [
      "38252907-pfs-18mo",
      "cm722",
      "progression-free-survival",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), the 18-month progression-free survival rate was 14.8% with nivolumab plus chemotherapy (n = 144) versus 5.9% with chemotherapy alone (n = 150).",
    ],
    [
      "38252907-os-hr",
      "cm722",
      "overall-survival",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), overall survival with nivolumab plus chemotherapy versus chemotherapy alone had an HR of 0.82 (95% CI 0.61 to 1.10, crosses no effect).",
    ],
    [
      "38252907-os-median",
      "cm722",
      "overall-survival",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), median overall survival was 19.4 months (95% CI 16.1 to 21.0) with nivolumab plus chemotherapy (n = 144) versus 15.9 months (95% CI 14.0 to 18.8) with chemotherapy alone (n = 150).",
    ],
    [
      "38252907-os-18mo",
      "cm722",
      "overall-survival",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), the 18-month overall survival rate was 54% with nivolumab plus chemotherapy (n = 144) versus 46% with chemotherapy alone (n = 150).",
    ],
    [
      "38252907-orr",
      "cm722",
      "objective-response",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), centrally reviewed objective response rate was 31.3% (95% CI 23.8 to 39.5) with nivolumab plus chemotherapy versus 26.7% (95% CI 19.8 to 34.5) with chemotherapy alone.",
    ],
    [
      "38252907-orr-or",
      "cm722",
      "objective-response",
      "cm722Secondary",
      "In CheckMate 722 (n = 294; EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), the objective response odds ratio for nivolumab plus chemotherapy versus chemotherapy alone was 1.32 (95% CI 0.78 to 2.23, crosses no effect).",
    ],
    [
      "38252907-cr",
      "cm722NivoOnly",
      "complete-response",
      "cm722SingleArm",
      "In CheckMate 722 (EGFR-mutated metastatic or recurrent NSCLC after EGFR TKI progression), 3 of 144 patients in the nivolumab plus chemotherapy arm achieved a complete response, whereas no patient had a complete response in the chemotherapy arm.",
    ],
    [
      "38252907-pfs-egfr-sensitizing",
      "cm722Egfr",
      "progression-free-survival",
      "cm722PostHoc",
      "In the CheckMate 722 post hoc subgroup with classic EGFR-sensitizing mutations, progression-free survival was 5.6 versus 5.4 months for nivolumab plus chemotherapy versus chemotherapy alone (HR 0.72, 95% CI 0.54 to 0.97). The trial missed its primary endpoint, so this does not show that nivolumab helps this group.",
    ],
    [
      "38252907-pfs-1l-tki",
      "cm722",
      "progression-free-survival",
      "cm722PostHoc",
      "In the CheckMate 722 post hoc subgroup with one line of previous EGFR TKI, progression-free survival was 5.6 versus 5.4 months for nivolumab plus chemotherapy versus chemotherapy alone (HR 0.72, 95% CI 0.54 to 0.97). The trial missed its primary endpoint, so this does not show that nivolumab helps this group.",
    ],
    [
      "38252907-pfs-sensitizing-1l-tki",
      "cm722Egfr",
      "progression-free-survival",
      "cm722PostHoc",
      "In the CheckMate 722 post hoc subgroup with both EGFR-sensitizing mutations and one line of previous EGFR TKI, progression-free survival was 6.3 versus 5.4 months for nivolumab plus chemotherapy versus chemotherapy alone (HR 0.64, 95% CI 0.47 to 0.88). The trial missed its primary endpoint, so this does not show that nivolumab helps this group.",
    ],
    [
      "38252907-pfs-pdl1-ge50",
      "cm722Pdl1Ge50",
      "progression-free-survival",
      "cm722PostHoc",
      "In the CheckMate 722 exploratory subgroup with tumour PD-L1 50% or higher, progression-free survival for nivolumab plus chemotherapy versus chemotherapy alone had an HR of 0.65 (95% CI 0.36 to 1.15, which includes no difference). The trial missed its primary endpoint.",
    ],
    [
      "38252907-ae-any-trae",
      "cm722",
      "adverse-event",
      "cm722Safety",
      "In CheckMate 722 (treated safety population), any-grade treatment-related adverse events occurred in 120 of 141 patients (85.1%) on nivolumab plus chemotherapy versus 124 of 143 patients (86.7%) on chemotherapy alone.",
    ],
    [
      "38252907-ae-g34-trae",
      "cm722",
      "adverse-event",
      "cm722Safety",
      "In CheckMate 722 (treated safety population), grade 3 to 4 treatment-related adverse events occurred in 63 of 141 patients (44.7%) on nivolumab plus chemotherapy versus 42 of 143 patients (29.4%) on chemotherapy alone.",
    ],
    [
      "38252907-ae-discont",
      "cm722",
      "treatment-discontinuation",
      "cm722Safety",
      "In CheckMate 722 (treated safety population), any-grade treatment-related adverse events led to discontinuation in 21 of 141 patients (14.9%) on nivolumab plus chemotherapy versus 11 of 143 patients (7.7%) on chemotherapy alone.",
    ],
    [
      "38252907-ae-g34-discont",
      "cm722",
      "treatment-discontinuation",
      "cm722Safety",
      "In CheckMate 722 (treated safety population), grade 3 to 4 treatment-related adverse events led to discontinuation in 9 of 141 patients (6.4%) on nivolumab plus chemotherapy versus 4 of 143 patients (2.8%) on chemotherapy alone.",
    ],
    [
      "38252907-ae-serious-trae",
      "cm722",
      "adverse-event",
      "cm722Safety",
      "In CheckMate 722 (treated safety population), any-grade serious treatment-related adverse events occurred in 27 of 141 patients (19.1%) on nivolumab plus chemotherapy versus 13 of 143 patients (9.1%) on chemotherapy alone.",
    ],
    [
      "38252907-ae-death",
      "cm722",
      "adverse-event",
      "cm722Safety",
      "In CheckMate 722 (treated safety population), treatment-related deaths occurred in 2 of 141 patients (1.4%) on nivolumab plus chemotherapy and 2 of 143 patients (1.4%) on chemotherapy alone.",
    ],

    // CheckMate 214 HRQoL-OS (PMID 38280218)
    [
      "38280218-os-baseline-fksi-total",
      "cm214BaselineFksi",
      "overall-survival",
      "cm214Prognostic",
      "In CheckMate 214 (n = 813 with baseline FKSI-19 total score; IMDC intermediate- or poor-risk advanced clear-cell RCC, pooled arms), each 5-point higher baseline FKSI-19 total score was associated with lower mortality over 5 years of follow-up (HR 0.834, 95% CI 0.796 to 0.873; P < .0001).",
    ],
    [
      "38280218-os-longitudinal-fksi-total",
      "cm214LongFksi",
      "overall-survival",
      "cm214Prognostic",
      "In CheckMate 214 (IMDC intermediate- or poor-risk advanced clear-cell RCC, pooled arms), each 5-point longitudinal improvement in FKSI-19 total score was associated with lower risk of death (HR 0.690, 95% CI 0.640 to 0.744; P < .001).",
    ],
    [
      "38280218-os-longitudinal-fksi-fwb",
      "cm214LongFwb",
      "overall-survival",
      "cm214Prognostic",
      "In CheckMate 214 (IMDC intermediate- or poor-risk advanced clear-cell RCC, pooled arms), each 3-point longitudinal improvement in FKSI-19 function/well-being score was associated with lower risk of death (HR 0.484, 95% CI 0.406 to 0.578; P < .001).",
    ],
    [
      "38280218-os-landmark-3mo-hr",
      "cm214Landmark3mo",
      "overall-survival",
      "cm214Landmark",
      "In CheckMate 214 (IMDC intermediate- or poor-risk advanced clear-cell RCC, pooled arms), stable or improved FKSI-19 quality of life at the 3-month landmark was associated with longer overall survival than worsened or unobserved scores (HR 0.56, 95% CI 0.46 to 0.67; P < .0001).",
    ],
    [
      "38280218-os-landmark-3mo-median",
      "cm214Landmark3mo",
      "overall-survival",
      "cm214Landmark",
      "In CheckMate 214 (IMDC intermediate- or poor-risk advanced clear-cell RCC, pooled arms), median overall survival at the 3-month landmark was 55.9 months with stable or improved HRQoL versus 26.0 months with worsened or unobserved HRQoL.",
    ],

    // IMvigor130 (PMID 38280376)
    [
      "38280376-os-atezo-gemcis-hr",
      "imvigorGemCis",
      "overall-survival",
      "imvigorSubgroup",
      "In IMvigor130 exploratory analyses (first-line metastatic urothelial cancer), adding atezolizumab (n = 137) versus placebo (n = 136) to gemcitabine plus cisplatin gave an overall survival HR of 0.73 (95% CI 0.54 to 0.98). Overall survival for the whole trial did not reach its prespecified efficacy boundary.",
    ],
    [
      "38280376-os-atezo-gemcarbo-hr",
      "imvigorGemCarbo",
      "overall-survival",
      "imvigorSubgroup",
      "In IMvigor130 exploratory analyses (first-line metastatic urothelial cancer), adding atezolizumab (n = 314) versus placebo (n = 264) to gemcitabine plus carboplatin gave an overall survival HR of 0.91 (95% CI 0.75 to 1.10, crosses no effect).",
    ],
    [
      "38280376-os-gemcis-pdl1-median",
      "imvigorGemCisPdl1",
      "overall-survival",
      "imvigorPrognostic",
      "In IMvigor130 arm C (placebo plus gemcitabine and cisplatin, n = 136), median overall survival was 27.89 months in participants with PD-L1 IC2/3 tumours versus 12.81 months with PD-L1 IC0/1 tumours.",
    ],
    [
      "38280376-os-gemcarbo-pdl1-median",
      "imvigorGemCarboPdl1",
      "overall-survival",
      "imvigorPrognostic",
      "In IMvigor130 arm C (placebo plus gemcitabine and carboplatin, n = 264), median overall survival was 14.00 months in participants with PD-L1 IC2/3 tumours versus 13.01 months with PD-L1 IC0/1 tumours.",
    ],
    [
      "38280376-os-gemcis-ic23-atezo-median",
      "imvigorGemCis",
      "overall-survival",
      "imvigorSubgroup",
      "In IMvigor130 participants with PD-L1 IC2/3 metastatic urothelial tumours treated with gemcitabine plus cisplatin, median overall survival was not reached with atezolizumab versus 27.89 months with placebo.",
    ],
    [
      "38280376-os-gemcarbo-ic23-atezo-median",
      "imvigorGemCarbo",
      "overall-survival",
      "imvigorSubgroup",
      "In IMvigor130 participants with PD-L1 IC2/3 metastatic urothelial tumours treated with gemcitabine plus carboplatin, median overall survival was 17.91 months with atezolizumab versus 14.00 months with placebo.",
    ],
  ],
});
