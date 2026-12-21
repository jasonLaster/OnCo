import batch from "../paper-results-fulltext-pool718-cryovate-2026-12-20.json";
import { definePool, DEFAULT_RULES, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";
import type { Situation } from "@/lib/reasoning/situation";

const cryovatePop = {
  cancer: "nsclc",
  clinicalStage: ["II", "III", "IV"],
  phase: ["metastatic-first-line"],
  driverAlteration: ["no-egfr-alk"],
  pdl1TumourCells: ["50-or-more"],
} as const satisfies Situation;

const designs = {
  cryovate: {
    slice: "metastatic-nsclc",
    population: cryovatePop,
    intervention: [{ kind: "procedure", id: "cryoactivation" }, "pembrolizumab"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p718-cryovate-itt",
        n: 8,
        description: "CRYOVATE phase 1 single-arm trial of cryoactivation followed by first-line pembrolizumab in previously untreated unresectable stage II or stage IV NSCLC with PD-L1 TPS of 50% or higher and no targetable EGFR, ALK, ROS1, or BRAF alterations",
      },
      {
        id: "p718-cryovate-ihc",
        n: 5,
        containedIn: "p718-cryovate-itt",
        description: "CRYOVATE patients with paired baseline and four-week tumour biopsies evaluable for immunohistochemistry",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  primaryFutility: "Single-arm pilot cohort stopped early for futility with a small sample size; one patient who withdrew consent early without radiographic progression was conservatively classified as progressive disease.",
  secondaryAfterMiss: "Secondary endpoint in a small single-arm pilot trial that missed its primary objective response rate target and stopped early for futility, with no concurrent pembrolizumab-alone control arm.",
  safetySmall: "Small single-arm pilot safety cohort that cannot exclude uncommon or delayed cryoactivation or immune-related toxicities.",
  krasExploratory: "Exploratory univariable analysis in a small single-arm pilot trial that missed its primary objective response rate target; the wide confidence interval crosses no effect and cannot establish a prognostic effect.",
} as const;

export const pool718 = definePool({
  pool: 718,
  results: batch,
  prefix: "39624249-",
  designs,
  additions,
  limits,
  rules: {
    ...DEFAULT_RULES,
    kind(r, c) {
      if (r.endpointType === "safety") return "safety";
      if (r.id === "39624249-kras-os-hr") return "prognosis";
      return "rate";
    },
    inference(r, c) {
      if (r.id === "39624249-kras-os-hr") return "prognostic-association";
      return "single-arm";
    },
    applicability(r, c) {
      const notes: Record<string, string> = {};
      if (r.id === "39624249-kras-os-hr") {
        notes.imprecise = "Wide confidence interval crossing no effect in an exploratory univariable analysis of a small pilot cohort.";
      }
      if (descriptiveAnalysis(r) && r.id !== "39624249-kras-os-hr") {
        notes.analysis = "Exploratory or post-hoc analysis in a single-arm pilot cohort.";
      }
      return notes;
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "No concurrent pembrolizumab-alone control arm.",
    },
  },
  readings: [
    [
      "orr",
      "cryovate",
      "objective-response",
      "primaryFutility",
      "In the CRYOVATE pilot trial of cryoactivation followed by pembrolizumab in previously untreated advanced non-small-cell lung cancer with high PD-L1 expression, 2 of 8 patients (25%) had a confirmed partial response, missing the primary objective response rate target of 35%.",
    ],
    [
      "cr",
      "cryovate",
      "complete-response",
      "secondaryAfterMiss",
      "In the CRYOVATE pilot trial of cryoactivation followed by pembrolizumab in previously untreated advanced non-small-cell lung cancer with high PD-L1 expression, 0 of 8 patients had a complete response.",
    ],
    [
      "pfs",
      "cryovate",
      "progression-free-survival",
      "secondaryAfterMiss",
      "In the CRYOVATE pilot trial of cryoactivation followed by pembrolizumab in previously untreated advanced non-small-cell lung cancer with high PD-L1 expression, median progression-free survival among 8 patients was 3.8 months at a median follow-up of 30.9 months.",
    ],
    [
      "os",
      "cryovate",
      "overall-survival",
      "secondaryAfterMiss",
      "In the CRYOVATE pilot trial of cryoactivation followed by pembrolizumab in previously untreated advanced non-small-cell lung cancer with high PD-L1 expression, median overall survival among 8 patients was 13.0 months (5 deaths) at a median follow-up of 30.9 months.",
    ],
    [
      "kras-os-hr",
      "cryovate",
      "overall-survival",
      "krasExploratory",
      "In an exploratory univariable analysis of the CRYOVATE pilot trial (8 patients, 5 deaths) at a median follow-up of 30.9 months, KRAS mutation status had an overall survival hazard ratio of 0.2 (95% CI 0.1 to 1.4, p = 0.15), which crosses no effect.",
    ],
    [
      "ae-g3plus",
      "cryovate",
      "adverse-event",
      "safetySmall",
      "In the CRYOVATE pilot trial of cryoactivation followed by pembrolizumab in previously untreated advanced non-small-cell lung cancer with high PD-L1 expression, 0 of 8 patients had a grade 3 or higher adverse event.",
    ],
    [
      "trae-g12",
      "cryovate",
      "adverse-event",
      "safetySmall",
      "In the CRYOVATE pilot trial of cryoactivation followed by pembrolizumab in previously untreated advanced non-small-cell lung cancer with high PD-L1 expression, 6 of 8 patients (75%) had treatment-related grade 1 or 2 adverse events.",
    ],
    [
      "irae-interruption",
      "cryovate",
      "treatment-discontinuation",
      "safetySmall",
      "In the CRYOVATE pilot trial of cryoactivation followed by pembrolizumab in previously untreated advanced non-small-cell lung cancer with high PD-L1 expression, 0 of 8 patients required pembrolizumab interruption or systemic corticosteroids for immune-related adverse events.",
    ],
  ],
});
