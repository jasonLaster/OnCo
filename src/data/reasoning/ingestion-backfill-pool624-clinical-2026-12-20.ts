import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool624-2026-12-20.json";
import {
  DEFAULT_RULES,
  definePool,
  descriptiveAnalysis,
  intervalSpansOne,
  type PoolDesign,
  type PoolReading,
  type PoolRules,
  type SliceAdditions,
} from "./ingestion-pool";

const gastricPop = {
  cancer: "gastric",
  phase: ["metastatic-later-line"],
  resectability: ["locally-advanced", "metastatic"],
  performanceStatus: ["0-1"],
  gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
} as const satisfies Situation;

const hodgkinPop = {
  cancer: "hodgkin-lymphoma",
  clinicalStage: ["II", "III", "IV"],
  chlSetting: ["advanced-untreated", "other"],
  chlAge: ["under-12", "12-14", "15", "16-17"],
} as const satisfies Situation;

const thyroidPop = {
  cancer: "thyroid",
  thyroidHistology: ["differentiated"],
  raiRefractory: ["refractory"],
  thyroidDiseaseCourse: ["progressive-or-symptomatic"],
} as const satisfies Situation;

const breastPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive"],
  phase: ["neoadjuvant"],
  neoadjuvantHer2Therapy: ["single"],
} as const satisfies Situation;

const designs = {
  kn063: {
    slice: "gastric-gej-treatment",
    population: gastricPop,
    intervention: ["pembrolizumab"],
    comparator: ["paclitaxel"],
    comparatorKind: "active",
  },
  euronetTitration: {
    slice: "hodgkin-lymphoma",
    population: hodgkinPop,
    intervention: [
      "vincristine",
      "etoposide",
      "prednisone",
      "doxorubicin",
      { kind: "strategy", id: "response-adapted-radiotherapy-omission" },
    ],
    comparator: [],
    comparatorKind: "none",
  },
  euronetRand: {
    slice: "hodgkin-lymphoma",
    population: hodgkinPop,
    intervention: ["cyclophosphamide", "vincristine", "prednisone", "dacarbazine"],
    comparator: ["cyclophosphamide", "vincristine", "prednisone", "procarbazine"],
    comparatorKind: "active",
  },
  reality: {
    slice: "thyroid-treatment",
    population: thyroidPop,
    intervention: [{ kind: "strategy", id: "apatinib" }],
    comparator: [],
    comparatorKind: "placebo",
  },
  realitySingle: {
    slice: "thyroid-treatment",
    population: thyroidPop,
    intervention: [{ kind: "strategy", id: "apatinib" }],
    comparator: [],
    comparatorKind: "none",
  },
  neoalttoMirna: {
    slice: "her2-residual",
    population: breastPop,
    intervention: ["trastuzumab", "paclitaxel"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

type DesignKey = keyof typeof designs;

const limits = {
  kn063Underpowered:
    "KEYNOTE-063 halted enrolment early after KEYNOTE-061 was negative, leaving the open-label comparison underpowered and paclitaxel monotherapy was used rather than paclitaxel plus ramucirumab.",
  euronetTitration:
    "Single-group response-adapted per-protocol analysis without a randomised control arm omitting or adding radiotherapy.",
  euronetRandNi:
    "Embedded open-label per-protocol non-inferiority analysis after randomisation stopped early; the lower confidence bound sits at the prespecified non-inferiority boundary.",
  euronetSubgroup:
    "Unplanned post-hoc per-protocol subgroup analysis without multiplicity adjustment.",
  euronetGonad:
    "Measured in a subset of patients with post-treatment semen or hormone testing rather than the full randomised cohort.",
  euronetSafety:
    "Descriptive regimen-specific safety cohorts include both randomised and non-randomised patients who received each regimen.",
  realityInterim:
    "Prespecified interim analysis in Chinese centres with a placebo comparator rather than an active VEGFR inhibitor, and investigator-assessed progression-free survival.",
  realityOs:
    "Secondary interim overall survival analysis with limited follow-up and crossover from placebo to apatinib after disease progression.",
  realitySafety:
    "Randomisation-phase safety rates from a small placebo-controlled trial in Chinese centres.",
  neoalttoMirna:
    "Exploratory post-hoc biomarker analysis from a single neoadjuvant trastuzumab arm without external validation or multiplicity adjustment.",
} as const;

type LimitKey = keyof typeof limits;

const additions = {
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p624-kn063-itt",
        n: 94,
        description:
          "KEYNOTE-063 intention-to-treat cohort: Asian patients with previously treated locally advanced unresectable or metastatic PD-L1-positive (CPS 1 or higher) gastric or gastro-oesophageal junction adenocarcinoma randomised to pembrolizumab or paclitaxel.",
      },
      {
        id: "p624-kn063-safety",
        n: 91,
        containedIn: "p624-kn063-itt",
        description: "KEYNOTE-063 as-treated safety cohort: randomised patients who received at least one dose of pembrolizumab or paclitaxel.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "hodgkin-lymphoma": {
    cohorts: [
      {
        id: "p624-euronet-itt",
        n: 1365,
        description:
          "EuroNet-PHL-C1 intermediate- and advanced-stage ITT cohort: children and adolescents with newly diagnosed intermediate-stage or advanced-stage classical Hodgkin lymphoma.",
      },
      {
        id: "p624-euronet-pp",
        n: 1287,
        containedIn: "p624-euronet-itt",
        description: "EuroNet-PHL-C1 titration study per-protocol cohort.",
      },
      {
        id: "p624-euronet-ar",
        n: 514,
        containedIn: "p624-euronet-pp",
        description: "EuroNet-PHL-C1 adequate-response per-protocol cohort treated without radiotherapy.",
      },
      {
        id: "p624-euronet-ir",
        n: 773,
        containedIn: "p624-euronet-pp",
        description: "EuroNet-PHL-C1 inadequate-response per-protocol cohort scheduled for standard radiotherapy.",
      },
      {
        id: "p624-euronet-rand-pp",
        n: 892,
        containedIn: "p624-euronet-pp",
        description: "EuroNet-PHL-C1 embedded randomised per-protocol cohort assigned to COPP or COPDAC consolidation.",
      },
      {
        id: "p624-euronet-rand-ar",
        n: 349,
        containedIn: "p624-euronet-rand-pp",
        description: "EuroNet-PHL-C1 embedded randomised adequate-response subgroup treated without radiotherapy.",
      },
      {
        id: "p624-euronet-rand-ir",
        n: 543,
        containedIn: "p624-euronet-rand-pp",
        description: "EuroNet-PHL-C1 embedded randomised inadequate-response subgroup scheduled for radiotherapy.",
      },
      {
        id: "p624-euronet-semen",
        n: 45,
        containedIn: "p624-euronet-pp",
        description: "EuroNet-PHL-C1 post-treatment semen analysis cohort after COPP or COPDAC consolidation.",
      },
      {
        id: "p624-euronet-male-fsh",
        n: 208,
        containedIn: "p624-euronet-rand-pp",
        description: "EuroNet-PHL-C1 randomised male cohort with post-treatment serum FSH measurements.",
      },
      {
        id: "p624-euronet-female-fsh",
        n: 113,
        containedIn: "p624-euronet-rand-pp",
        description: "EuroNet-PHL-C1 randomised post-pubertal female cohort not taking hormonal contraceptives with follow-up serum FSH.",
      },
      {
        id: "p624-euronet-safety",
        n: 1365,
        containedIn: "p624-euronet-itt",
        description: "EuroNet-PHL-C1 regimen-specific ITT safety cohorts receiving OEPA, COPP, or COPDAC.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "thyroid-treatment": {
    cohorts: [
      {
        id: "p624-reality-itt",
        n: 92,
        description:
          "REALITY intention-to-treat and safety cohort: Chinese patients with progressive locally advanced or metastatic radioactive iodine-refractory differentiated thyroid cancer randomised to apatinib or placebo.",
      },
      {
        id: "p624-reality-resp",
        n: 25,
        containedIn: "p624-reality-itt",
        description: "REALITY apatinib confirmed responders.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      {
        id: "p624-neoaltto-mirna",
        n: 92,
        description:
          "NeoALTTO trastuzumab-arm baseline miRNA cohort: patients with HER2-positive early breast cancer in the neoadjuvant trastuzumab arm with baseline tumour miRNA profiling.",
      },
      {
        id: "p624-neoaltto-mirna-landmark",
        n: 77,
        containedIn: "p624-neoaltto-mirna",
        description: "NeoALTTO trastuzumab-arm landmark miRNA cohort adjusted for pathological complete response.",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  applicability(r, c) {
    const notes: Record<string, string> = {};
    if (r.kind === "relative-effect" && intervalSpansOne(r)) {
      notes.imprecise = "Confidence interval crosses no effect.";
    }
    if (r.analysis === "post-hoc" || r.analysis === "exploratory") {
      notes.analysis = "Exploratory or post-hoc analysis without multiplicity control.";
    }
    if (r.analysis === "interim") {
      notes.immature = "Prespecified interim analysis prior to final event count.";
    }
    return notes;
  },
  kind(r, c) {
    if (r.endpointType === "safety" || c.endpoint === "treatment-discontinuation" || c.endpoint === "adverse-event") {
      return "safety";
    }
    if (r.groupBasis === "measured-characteristic" || r.groupBasis === "single-group" || c.design.comparatorKind === "none") {
      return "rate";
    }
    if (descriptiveAnalysis(r) || r.analysisSet === "per-protocol" && r.analysis === "post-hoc") {
      return "rate";
    }
    if (c.result === "34895479-rand-efs-5y-ar" || c.result === "34895479-rand-efs-5y-ir") {
      return "rate";
    }
    return DEFAULT_RULES.kind(r, c);
  },
  inference(r, c) {
    if (r.groupBasis === "measured-characteristic") return "prognostic-association";
    if (r.groupBasis === "single-group" || c.design.comparatorKind === "none") return "single-arm";
    if (c.result === "34895479-rand-efs-5y-ar" || c.result === "34895479-rand-efs-5y-ir") return "randomized-subgroup";
    if (r.groupBasis === "received-treatment") return "observational-comparison";
    return DEFAULT_RULES.inference(r, c);
  },
  uncontrolled: {
    when: (r, c) =>
      c.design.comparatorKind === "none" ||
      r.groupBasis === "single-group" ||
      r.groupBasis === "measured-characteristic",
    note: "No concurrent randomised control group for this estimate.",
  },
};

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // KEYNOTE-063 (34878659)
  [
    "34878659-os-hr",
    "kn063",
    "overall-survival",
    "kn063Underpowered",
    "In KEYNOTE-063 (94 Asian patients with previously treated PD-L1-positive advanced gastric or gastro-oesophageal junction cancer; 83 deaths at 24 months median follow-up), overall survival hazard ratio for pembrolizumab versus paclitaxel was 0.99 (95% CI 0.63 to 1.54), which crosses no effect.",
  ],
  [
    "34878659-os-median",
    "kn063",
    "overall-survival",
    "kn063Underpowered",
    "In KEYNOTE-063 (94 Asian patients with previously treated PD-L1-positive advanced gastric or gastro-oesophageal junction cancer), median overall survival was 8 months (95% CI 4 to 10) with pembrolizumab (n=47) and 8 months (95% CI 5 to 11) with paclitaxel (n=47).",
  ],
  [
    "34878659-pfs-hr",
    "kn063",
    "progression-free-survival",
    "kn063Underpowered",
    "In KEYNOTE-063 (94 Asian patients with previously treated PD-L1-positive advanced gastric or gastro-oesophageal junction cancer), progression-free survival hazard ratio for pembrolizumab versus paclitaxel was 1.62 (95% CI 1.04 to 2.52), favouring paclitaxel.",
  ],
  [
    "34878659-pfs-median",
    "kn063",
    "progression-free-survival",
    "kn063Underpowered",
    "In KEYNOTE-063 (94 Asian patients with previously treated PD-L1-positive advanced gastric or gastro-oesophageal junction cancer), median progression-free survival was 2 months (95% CI 1 to 3) with pembrolizumab (n=47) versus 4 months (95% CI 3 to 6) with paclitaxel (n=47).",
  ],
  [
    "34878659-orr",
    "kn063",
    "objective-response",
    "kn063Underpowered",
    "In KEYNOTE-063 (Asian patients with previously treated PD-L1-positive advanced gastric or gastro-oesophageal junction cancer), confirmed objective response occurred in 6 of 47 patients (13%) on pembrolizumab and 9 of 47 (19%) on paclitaxel.",
  ],
  [
    "34878659-cr",
    "kn063",
    "complete-response",
    "kn063Underpowered",
    "In KEYNOTE-063 (Asian patients with previously treated PD-L1-positive advanced gastric or gastro-oesophageal junction cancer), confirmed complete response occurred in 2 of 47 patients (4%) on pembrolizumab and 3 of 47 (6%) on paclitaxel.",
  ],
  [
    "34878659-trae-any",
    "kn063",
    "adverse-event",
    "kn063Underpowered",
    "In KEYNOTE-063 (as-treated safety cohort of Asian patients with advanced gastric or gastro-oesophageal junction cancer), any-grade treatment-related adverse events occurred in 28 of 47 patients (60%) on pembrolizumab versus 42 of 44 (96%) on paclitaxel.",
  ],
  [
    "34878659-trae-g35",
    "kn063",
    "adverse-event",
    "kn063Underpowered",
    "In KEYNOTE-063 (as-treated safety cohort of Asian patients with advanced gastric or gastro-oesophageal junction cancer), grade 3 to 5 treatment-related adverse events occurred in 5 of 47 patients (11%) on pembrolizumab versus 28 of 44 (64%) on paclitaxel.",
  ],
  [
    "34878659-trae-disc",
    "kn063",
    "treatment-discontinuation",
    "kn063Underpowered",
    "In KEYNOTE-063 (as-treated safety cohort of Asian patients with advanced gastric or gastro-oesophageal junction cancer), treatment-related adverse events led to discontinuation in 1 of 47 patients (2%) on pembrolizumab versus 6 of 44 (14%) on paclitaxel.",
  ],
  [
    "34878659-trae-death",
    "kn063",
    "adverse-event",
    "kn063Underpowered",
    "In KEYNOTE-063 (as-treated safety cohort of Asian patients with advanced gastric or gastro-oesophageal junction cancer), treatment-related adverse events led to death in 0 of 47 patients on pembrolizumab versus 2 of 44 (5%) on paclitaxel.",
  ],
  [
    "34878659-imae",
    "kn063",
    "adverse-event",
    "kn063Underpowered",
    "In KEYNOTE-063 (as-treated safety cohort of Asian patients with advanced gastric or gastro-oesophageal junction cancer), immune-mediated adverse events and infusion reactions occurred in 9 of 47 patients (19%) on pembrolizumab versus 5 of 44 (11%) on paclitaxel.",
  ],

  // EuroNet-PHL-C1 (34895479)
  [
    "34895479-ar-efs-5y",
    "euronetTitration",
    "event-free-survival",
    "euronetTitration",
    "In EuroNet-PHL-C1 (514 per-protocol children and adolescents with intermediate-stage or advanced-stage classical Hodgkin lymphoma and adequate early response to OEPA treated without radiotherapy), 5-year event-free survival was 90.1% (95% CI 87.5 to 92.7) at 66.5 months median follow-up.",
  ],
  [
    "34895479-ir-efs-5y",
    "euronetTitration",
    "event-free-survival",
    "euronetTitration",
    "In EuroNet-PHL-C1 (773 per-protocol children and adolescents with intermediate-stage or advanced-stage classical Hodgkin lymphoma and inadequate early response scheduled for radiotherapy), 5-year event-free survival was 87.1% (95% CI 84.7 to 89.5) at 66.5 months median follow-up.",
  ],
  [
    "34895479-rand-efs-5y-pp",
    "euronetRand",
    "event-free-survival",
    "euronetRandNi",
    "In the EuroNet-PHL-C1 embedded randomised non-inferiority trial (892 per-protocol children and adolescents with intermediate-stage or advanced-stage classical Hodgkin lymphoma), 5-year event-free survival was 86.1% (95% CI 82.9 to 89.4) with COPDAC (n=448) versus 89.9% (95% CI 87.1 to 92.8) with COPP (n=444), a difference of -3.7 percentage points (95% CI -8.0 to 0.6; non-inferiority margin -8 percentage points).",
  ],
  [
    "34895479-rand-efs-5y-ar",
    "euronetRand",
    "event-free-survival",
    "euronetSubgroup",
    "In an unplanned EuroNet-PHL-C1 subgroup of 349 randomised per-protocol patients with adequate early response treated without radiotherapy, 5-year event-free survival was 82.9% (95% CI 77.2 to 89.0) with COPDAC (n=160) versus 91.9% (95% CI 88.1 to 95.9) with COPP (n=189), a difference of -9.1 percentage points (95% CI -16.1 to -2.0).",
  ],
  [
    "34895479-rand-efs-5y-ir",
    "euronetRand",
    "event-free-survival",
    "euronetSubgroup",
    "In an unplanned EuroNet-PHL-C1 subgroup of 543 randomised per-protocol patients with inadequate early response scheduled for radiotherapy, 5-year event-free survival was 87.9% (95% CI 84.2 to 91.8) with COPDAC (n=288) versus 88.3% (95% CI 84.4 to 92.4) with COPP (n=255), a difference of -0.4 percentage points (95% CI -5.9 to 5.1).",
  ],
  [
    "34895479-azoospermia",
    "euronetRand",
    "adverse-event",
    "euronetGonad",
    "In EuroNet-PHL-C1 male patients with post-treatment semen analysis at 40 months median follow-up, azoospermia occurred in 19 of 23 patients (83%) after COPP versus 0 of 22 after COPDAC (p<0.0001).",
  ],
  [
    "34895479-male-fsh",
    "euronetRand",
    "adverse-event",
    "euronetGonad",
    "In EuroNet-PHL-C1 randomised male patients with post-treatment hormone testing, elevated serum FSH above 10 U/L occurred in 69 of 105 boys (66%) after COPP versus 9 of 103 (9%) after COPDAC (p<0.0001).",
  ],
  [
    "34895479-female-fsh",
    "euronetRand",
    "adverse-event",
    "euronetGonad",
    "In EuroNet-PHL-C1 randomised female patients at 29.4 months median follow-up, median serum FSH was 8.1 U/L (IQR 5.7 to 22.5; n=55) after COPP versus 5.5 U/L (IQR 3.4 to 6.7; n=58) after COPDAC (p<0.0001).",
  ],
  [
    "34895479-haem-g34-neutropenia",
    "euronetRand",
    "adverse-event",
    "euronetSafety",
    "In EuroNet-PHL-C1 safety cohorts, grade 3 to 4 decreased neutrophils occurred in 1,160 of 1,365 patients (85%) during OEPA, 223 of 528 (42%) during COPP, and 174 of 819 (21%) during COPDAC.",
  ],
  [
    "34895479-haem-g34-wbc",
    "euronetRand",
    "adverse-event",
    "euronetSafety",
    "In EuroNet-PHL-C1 safety cohorts, grade 3 to 4 decreased white blood cells occurred in 815 of 1,365 patients (60%) during OEPA, 231 of 528 (44%) during COPP, and 84 of 819 (10%) during COPDAC.",
  ],
  [
    "34895479-haem-g34-hb",
    "euronetRand",
    "adverse-event",
    "euronetSafety",
    "In EuroNet-PHL-C1 safety cohorts, grade 3 to 4 decreased haemoglobin occurred in 205 of 1,365 patients (15%) during OEPA, 37 of 528 (7%) during COPP, and 20 of 819 (2%) during COPDAC.",
  ],

  // REALITY (34913959)
  [
    "34913959-pfs-hr",
    "reality",
    "progression-free-survival",
    "realityInterim",
    "In REALITY (92 patients with progressive locally advanced or metastatic radioactive iodine-refractory differentiated thyroid cancer; 51 events at 18.1 months median follow-up), apatinib reduced the hazard of progression or death versus placebo (hazard ratio 0.26, 95% CI 0.14 to 0.47; log-rank p<0.001).",
  ],
  [
    "34913959-pfs-median",
    "reality",
    "progression-free-survival",
    "realityInterim",
    "In REALITY (92 patients with progressive radioactive iodine-refractory differentiated thyroid cancer), median investigator-assessed progression-free survival was 22.2 months (95% CI 10.91 to not reached) with apatinib (n=46) versus 4.5 months (95% CI 1.94 to 9.17) with placebo (n=46).",
  ],
  [
    "34913959-pfs-12m",
    "reality",
    "progression-free-survival",
    "realityInterim",
    "In REALITY (92 patients with progressive radioactive iodine-refractory differentiated thyroid cancer), 12-month progression-free survival was 60.3% (95% CI 40.8 to 75.2) with apatinib (n=46) versus 12.4% (95% CI 3.4 to 27.4) with placebo (n=46).",
  ],
  [
    "34913959-pfs-24m",
    "reality",
    "progression-free-survival",
    "realityInterim",
    "In REALITY (92 patients with progressive radioactive iodine-refractory differentiated thyroid cancer), 24-month progression-free survival was 37.2% (95% CI 15.1 to 59.7) with apatinib (n=46) versus 4.1% (95% CI 0.3 to 17.2) with placebo (n=46).",
  ],
  [
    "34913959-os-hr",
    "reality",
    "overall-survival",
    "realityOs",
    "In REALITY (92 patients with progressive radioactive iodine-refractory differentiated thyroid cancer at 18.1 months median follow-up), overall survival hazard ratio for apatinib versus placebo was 0.42 (95% CI 0.18 to 0.97; p=0.04).",
  ],
  [
    "34913959-os-median",
    "reality",
    "overall-survival",
    "realityOs",
    "In REALITY (92 patients with progressive radioactive iodine-refractory differentiated thyroid cancer), median overall survival was not reached (95% CI 26.25 to not reached) with apatinib (n=46) versus 29.9 months (95% CI 18.96 to not reached) with placebo (n=46).",
  ],
  [
    "34913959-orr",
    "reality",
    "objective-response",
    "realityInterim",
    "In REALITY (92 patients with progressive radioactive iodine-refractory differentiated thyroid cancer), confirmed objective response occurred in 25 of 46 patients (54.3%, 95% CI 39.0 to 69.1) on apatinib versus 1 of 46 (2.2%, 95% CI 0.1 to 11.5) on placebo (p<0.001).",
  ],
  [
    "34913959-trae-g3",
    "realitySingle",
    "adverse-event",
    "realitySafety",
    "In REALITY (radioactive iodine-refractory differentiated thyroid cancer safety cohort), grade 3 or higher treatment-related adverse events occurred in 34 of 46 patients (73.9%) who received apatinib.",
  ],
  [
    "34913959-trae-g3-htn",
    "realitySingle",
    "adverse-event",
    "realitySafety",
    "In REALITY (radioactive iodine-refractory differentiated thyroid cancer safety cohort), grade 3 or higher treatment-related hypertension occurred in 16 of 46 patients (34.8%) who received apatinib.",
  ],
  [
    "34913959-ae-disc",
    "reality",
    "treatment-discontinuation",
    "realitySafety",
    "In REALITY (radioactive iodine-refractory differentiated thyroid cancer safety cohort), adverse events led to treatment discontinuation in 3 of 46 patients (6.5%) on apatinib and 3 of 46 on placebo.",
  ],

  // NeoALTTO miRNA (34921525)
  [
    "34921525-efs-mir153",
    "neoalttoMirna",
    "event-free-survival",
    "neoalttoMirna",
    "In the NeoALTTO trastuzumab neoadjuvant arm (92 patients with HER2-positive early breast cancer), higher baseline tumour hsa-miR-153-3p expression was associated with worse event-free survival (hazard ratio 1.83, 95% CI 1.34 to 2.50).",
  ],
  [
    "34921525-efs-mir219a",
    "neoalttoMirna",
    "event-free-survival",
    "neoalttoMirna",
    "In the NeoALTTO trastuzumab neoadjuvant arm (92 patients with HER2-positive early breast cancer), higher baseline tumour hsa-miR-219a-5p expression was associated with lower event-free survival hazard (hazard ratio 0.629, 95% CI 0.51 to 0.79).",
  ],
  [
    "34921525-efs-mir153-pcr-adj",
    "neoalttoMirna",
    "event-free-survival",
    "neoalttoMirna",
    "In the NeoALTTO trastuzumab neoadjuvant arm landmark analysis adjusted for pathological complete response (77 patients, 25 events), baseline hsa-miR-153-3p expression had an event-free survival hazard ratio of 1.938 (95% CI 1.387 to 2.763).",
  ],
  [
    "34921525-efs-mir219a-pcr-adj",
    "neoalttoMirna",
    "event-free-survival",
    "neoalttoMirna",
    "In the NeoALTTO trastuzumab neoadjuvant arm landmark analysis adjusted for pathological complete response (77 patients, 25 events), baseline hsa-miR-219a-5p expression had an event-free survival hazard ratio of 0.618 (95% CI 0.499 to 0.785).",
  ],
  [
    "34921525-pcr-mir31",
    "neoalttoMirna",
    "pathologic-complete-response",
    "neoalttoMirna",
    "In the NeoALTTO trastuzumab neoadjuvant arm (92 patients with HER2-positive early breast cancer), higher baseline tumour hsa-miR-31-3p expression was associated with lower odds of pathological complete response (odds ratio 0.70, 95% CI 0.53 to 0.92).",
  ],
  [
    "34921525-pcr-mir382",
    "neoalttoMirna",
    "pathologic-complete-response",
    "neoalttoMirna",
    "In the NeoALTTO trastuzumab neoadjuvant arm (92 patients with HER2-positive early breast cancer), higher baseline tumour hsa-miR-382-3p expression was associated with higher odds of pathological complete response (odds ratio 1.39, 95% CI 1.01 to 1.91).",
  ],
];

export const pool624 = definePool({
  pool: 624,
  results: batch,
  designs,
  limits,
  rules,
  additions,
  readings,
});
