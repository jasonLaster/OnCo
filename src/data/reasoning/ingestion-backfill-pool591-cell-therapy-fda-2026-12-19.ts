import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool591-cell-therapy-fda-2026-12-19.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  type PoolDesign,
  type PoolReading,
  type SliceAdditions,
} from "./ingestion-pool";

const nkg2dPop = {
  cancer: "aml",
  amlSetting: ["relapsed-refractory"],
} as const satisfies Situation;

const cmetPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative", "hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
} as const satisfies Situation;

const neoTcrPop = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
} as const satisfies Situation;

const tb01Pop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const designs = {
  nkg2d: {
    slice: "aml-mds-treatment",
    population: nkg2dPop,
    intervention: [{ kind: "strategy" as const, id: "nkg2d-car-t" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Single infusion of autologous NKG2D-CAR T cells without lymphodepletion",
  },
  cmet: {
    slice: "metastatic-tnbc",
    population: cmetPop,
    intervention: [{ kind: "strategy" as const, id: "intratumoral-cmet-mrna-car-t" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Single intratumoral injection of mRNA-transfected c-Met-CAR T cells before surgical excision",
  },
  neotcr: {
    slice: "cup-treatment",
    population: neoTcrPop,
    intervention: [{ kind: "strategy" as const, id: "non-viral-neotcr-t-cells" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "Non-viral CRISPR-edited autologous neoantigen-specific TCR T cells after lymphodepletion",
  },
  tb01: {
    slice: "metastatic-hrpos",
    population: tb01Pop,
    intervention: ["datopotamab-deruxtecan"],
    comparator: [{ kind: "strategy" as const, id: "investigator-choice-single-agent-chemotherapy" }],
    comparatorKind: "active",
    regimen: "Datopotamab deruxtecan-dlnk versus investigator's choice of single-agent chemotherapy",
  },
  tb01Dato: {
    slice: "metastatic-hrpos",
    population: tb01Pop,
    intervention: ["datopotamab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
    regimen: "Datopotamab deruxtecan-dlnk arm of TROPION-Breast01",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "aml-mds-treatment": {
    cohorts: [
      {
        id: "p591-nkg2d-treated",
        n: 12,
        description:
          "NCT02203825 phase 1 dose-escalation cohort: adults with acute myeloid leukaemia or relapsed/refractory multiple myeloma infused with autologous NKG2D-CAR T cells without lymphodepletion",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-tnbc": {
    cohorts: [
      {
        id: "p591-cmet-treated",
        n: 6,
        description:
          "NCT01837602 phase 0 cohort: women with metastatic c-Met-expressing breast cancer receiving a single intratumoral injection of mRNA c-Met-CAR T cells",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "cup-treatment": {
    cohorts: [
      {
        id: "p591-neotcr-treated",
        n: 16,
        description:
          "NCT03970382 phase 1a cohort: adults with refractory solid tumours infused with up to three non-viral CRISPR-edited autologous neoTCR T-cell products after lymphodepletion",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  nkg2dSafety:
    "Small single-centre dose-escalation cohort mixing acute myeloid leukaemia and multiple myeloma, infused without lymphodepletion.",
  nkg2dSurvival:
    "Small single-centre cohort mixing acute myeloid leukaemia and multiple myeloma; all infused patients received subsequent therapies after NKG2D-CAR T-cell infusion.",
  cmetSafety:
    "Small single-centre phase zero feasibility cohort mixing triple-negative and hormone-receptor-positive metastatic breast cancer, with surgical excision of the injected lesion shortly after injection.",
  neotcrSafety:
    "Small single-arm dose-escalation cohort across refractory solid tumours; most consented patients did not reach infusion and all infused patients received lymphodepleting chemotherapy.",
  neotcrResponse:
    "Small single-arm dose-escalation cohort across refractory solid tumours with response assessed at the first post-infusion scan and no objective responses observed.",
  tb01OsFinal:
    "Open-label trial; the FDA approval summary does not state the overall survival time origin or median follow-up duration, and the confidence interval crosses no effect.",
  tb01Safety:
    "Open-label FDA independent all-causality safety analysis in treated patients; treatment exposure and attribution differ from the investigator-assessed treatment-related adverse event analysis.",
  tb01DatoSafety:
    "Open-label FDA independent all-causality safety analysis reported for the datopotamab deruxtecan arm alone without a concurrent control percentage on this specific summary line.",
} as const;

type DesignKey = keyof typeof designs;
type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // 30396908: Baumeister et al., NKG2D-CAR T in AML/MM (NCT02203825)
  [
    "nkg2d-dlt",
    "nkg2d",
    "adverse-event",
    "nkg2dSafety",
    "In the Baumeister phase 1 study of autologous NKG2D-CAR T cells without lymphodepletion for acute myeloid leukaemia or relapsed/refractory multiple myeloma, 0 of 12 infused patients experienced dose-limiting toxicities, cytokine release syndrome or CAR T-cell-related neurotoxicity.",
  ],
  [
    "nkg2d-grade3-attrib",
    "nkg2d",
    "adverse-event",
    "nkg2dSafety",
    "In the Baumeister phase 1 study of autologous NKG2D-CAR T cells for acute myeloid leukaemia or relapsed/refractory multiple myeloma, 0 of 12 infused patients had grade 3 or higher adverse events attributed to NKG2D-CAR T cells (all 18 grade 3 and 8 grade 4 events among 120 reported adverse events were attributed to disease progression or infection).",
  ],
  [
    "nkg2d-os-median",
    "nkg2d",
    "overall-survival",
    "nkg2dSurvival",
    "In the Baumeister phase 1 study of autologous NKG2D-CAR T cells for acute myeloid leukaemia or relapsed/refractory multiple myeloma, median overall survival from infusion among 12 infused patients was 4.7 months.",
  ],
  [
    "nkg2d-os-3m",
    "nkg2d",
    "overall-survival",
    "nkg2dSurvival",
    "In the Baumeister phase 1 study of autologous NKG2D-CAR T cells for acute myeloid leukaemia or relapsed/refractory multiple myeloma, overall survival at 3 months from infusion was 75% among 12 infused patients.",
  ],
  [
    "nkg2d-os-6m",
    "nkg2d",
    "overall-survival",
    "nkg2dSurvival",
    "In the Baumeister phase 1 study of autologous NKG2D-CAR T cells for acute myeloid leukaemia or relapsed/refractory multiple myeloma, overall survival at 6 months from infusion was 42% among 12 infused patients.",
  ],

  // 29109077: Tchou et al., intratumoral mRNA c-Met-CAR T in metastatic breast cancer (NCT01837602)
  [
    "cmet-grade2plus-trae",
    "cmet",
    "adverse-event",
    "cmetSafety",
    "In the Tchou study of a single intratumoral injection of mRNA c-Met-CAR T cells for metastatic breast cancer, 0 of 6 treated patients had study-drug-related adverse events greater than grade 1.",
  ],
  [
    "cmet-erythema",
    "cmet",
    "adverse-event",
    "cmetSafety",
    "In the Tchou study of intratumoral mRNA c-Met-CAR T cells for metastatic breast cancer, 3 of 6 treated patients developed grade 1 injection-site erythema.",
  ],
  [
    "cmet-myalgia",
    "cmet",
    "adverse-event",
    "cmetSafety",
    "In the Tchou study of intratumoral mRNA c-Met-CAR T cells for metastatic breast cancer, 6 of 6 treated patients reported mild subjective myalgia that resolved within 24 hours.",
  ],
  [
    "cmet-grade3-unrelated",
    "cmet",
    "adverse-event",
    "cmetSafety",
    "In the Tchou study of intratumoral mRNA c-Met-CAR T cells for metastatic breast cancer, 6 grade 3 adverse events occurred across treated patients and all were deemed unrelated to the study drug.",
  ],

  // 36356599: Foy et al., non-viral CRISPR neoTCR T cells in refractory solid tumours (NCT03970382)
  [
    "neotcr-pancytopenia",
    "neotcr",
    "adverse-event",
    "neotcrSafety",
    "In the Foy study of non-viral CRISPR-edited autologous neoTCR T cells for refractory solid tumours, 16 of 16 infused patients experienced expected grade 3 to 4 pancytopenia from lymphodepleting chemotherapy.",
  ],
  [
    "neotcr-crs",
    "neotcr",
    "adverse-event",
    "neotcrSafety",
    "In the Foy study of non-viral CRISPR-edited autologous neoTCR T cells for refractory solid tumours, 1 of 16 infused patients developed grade 1 cytokine release syndrome possibly attributed to neoTCR T-cell therapy.",
  ],
  [
    "neotcr-encephalitis",
    "neotcr",
    "adverse-event",
    "neotcrSafety",
    "In the Foy study of non-viral CRISPR-edited autologous neoTCR T cells for refractory solid tumours, 1 of 16 infused patients developed grade 3 encephalitis on day 7 after infusion possibly attributed to neoTCR T-cell therapy.",
  ],
  [
    "neotcr-orr",
    "neotcr",
    "objective-response",
    "neotcrResponse",
    "In the Foy study of non-viral CRISPR-edited autologous neoTCR T cells for refractory solid tumours, 0 of 16 infused patients had an objective complete or partial response at day 28 (5 had stable disease and 11 had disease progression).",
  ],

  // 40864501: Royce et al., FDA Approval Summary for Dato-DXd in HR+/HER2- mBC (TROPION-Breast01)
  [
    "tb01-os-hr-final",
    "tb01",
    "overall-survival",
    "tb01OsFinal",
    "In the FDA approval summary of TROPION-Breast01 for previously treated unresectable or metastatic HR-positive, HER2-negative breast cancer (732 randomised patients), final overall survival showed no clear difference between datopotamab deruxtecan and investigator's choice of chemotherapy (hazard ratio 1.01, 95% CI 0.83 to 1.22).",
  ],
  [
    "tb01-os-median-final",
    "tb01",
    "overall-survival",
    "tb01OsFinal",
    "In the FDA approval summary of TROPION-Breast01 for previously treated unresectable or metastatic HR-positive, HER2-negative breast cancer (732 randomised patients), final median overall survival was 18.6 months (95% CI 17.3 to 20.1) with datopotamab deruxtecan (365 patients) versus 18.3 months (95% CI 17.3 to 20.5) with investigator's choice of chemotherapy (367 patients).",
  ],
  [
    "tb01-os-events-final",
    "tb01",
    "overall-survival",
    "tb01OsFinal",
    "In the FDA approval summary of TROPION-Breast01 for previously treated unresectable or metastatic HR-positive, HER2-negative breast cancer, final overall survival deaths occurred in 223 of 365 patients (61%) with datopotamab deruxtecan versus 213 of 367 patients (58%) with investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-grade34-teae",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), grade 3 to 4 treatment-emergent adverse events occurred in 33% of 360 patients receiving datopotamab deruxtecan versus 54% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-sae",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), serious adverse events occurred in 15% of 360 patients receiving datopotamab deruxtecan versus 18% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-fatal-teae",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), fatal treatment-emergent adverse events occurred in 0.3% of 360 patients receiving datopotamab deruxtecan versus 0.9% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-discontinuation",
    "tb01",
    "treatment-discontinuation",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), treatment-emergent adverse events leading to drug discontinuation occurred in 3.1% of 360 patients receiving datopotamab deruxtecan versus 2.8% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-dose-reduction",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), treatment-emergent adverse events leading to dose reduction occurred in 23% of 360 patients receiving datopotamab deruxtecan versus 32% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-dose-interruption",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), treatment-emergent adverse events leading to dosage interruption occurred in 22% of 360 patients receiving datopotamab deruxtecan versus 34% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-ild",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), interstitial lung disease or pneumonitis occurred in 4.2% of 360 patients receiving datopotamab deruxtecan versus 0% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-stomatitis-all",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), all-grade stomatitis occurred in 59% of 360 patients receiving datopotamab deruxtecan versus 17% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-stomatitis-grade3",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), grade 3 stomatitis occurred in 7% of 360 patients receiving datopotamab deruxtecan versus 2.6% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-ocular-all",
    "tb01Dato",
    "adverse-event",
    "tb01DatoSafety",
    "In the FDA independent safety analysis of TROPION-Breast01, 51% of 360 patients receiving datopotamab deruxtecan experienced an ocular adverse reaction.",
  ],
  [
    "tb01-fda-ocular-grade3",
    "tb01Dato",
    "adverse-event",
    "tb01DatoSafety",
    "In the FDA independent safety analysis of TROPION-Breast01, grade 3 ocular adverse reactions occurred in 1.9% of 360 patients receiving datopotamab deruxtecan, with no grade 4 events.",
  ],
  [
    "tb01-fda-dry-eye",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), dry eye occurred in 27% of 360 patients receiving datopotamab deruxtecan versus 13% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-keratitis",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), keratitis occurred in 24% of 360 patients receiving datopotamab deruxtecan versus 10% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
  [
    "tb01-fda-neutropenia-grade34",
    "tb01",
    "adverse-event",
    "tb01Safety",
    "In the FDA independent safety analysis of TROPION-Breast01 (711 treated patients), grade 3 to 4 neutropenia occurred in 1.6% of 360 patients receiving datopotamab deruxtecan versus 35% of 351 patients receiving investigator's choice of chemotherapy.",
  ],
];

const isSingleArm = (r: { groupBasis?: string }) => r.groupBasis === "single-group";

export const pool591 = definePool({
  pool: 591,
  prefix: "p591-",
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    ...DEFAULT_RULES,
    kind: (r, c) =>
      r.endpointType === "safety"
        ? "safety"
        : isSingleArm(r) || descriptiveAnalysis(r)
          ? "rate"
          : DEFAULT_RULES.kind(r, c),
    inference: (r, c) =>
      isSingleArm(r)
        ? "single-arm"
        : r.endpointType === "safety"
          ? "rate-description"
          : DEFAULT_RULES.inference(r, c),
    uncontrolled: {
      when: (r) => isSingleArm(r),
      note: "Uncontrolled single-arm early-phase study with no concurrent comparator group.",
    },
  },
});
