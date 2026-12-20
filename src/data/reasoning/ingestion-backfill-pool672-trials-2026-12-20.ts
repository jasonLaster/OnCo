import batch from "../paper-results-fulltext-pool672-trials-2026-12-20.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const kn061Design = {
  slice: "gastric-gej-treatment",
  population: {
    cancer: "gastric",
    phase: ["metastatic-later-line"],
    resectability: ["locally-advanced", "metastatic"],
    gastricCps: ["1-to-4", "5-to-9", "10-or-more"],
  },
  intervention: ["pembrolizumab"],
  comparator: ["paclitaxel"],
  comparatorKind: "active",
} as const satisfies PoolDesign;

const meteorCaboDesign = {
  slice: "rcc-treatment",
  population: {
    cancer: "rcc",
    phase: ["metastatic-later-line"],
    rccHistology: ["clear-cell"],
  },
  intervention: ["cabozantinib"],
  comparator: [],
  comparatorKind: "none",
} as const satisfies PoolDesign;

const meteorEveDesign = {
  slice: "rcc-treatment",
  population: {
    cancer: "rcc",
    phase: ["metastatic-later-line"],
    rccHistology: ["clear-cell"],
  },
  intervention: ["everolimus"],
  comparator: [],
  comparatorKind: "none",
} as const satisfies PoolDesign;

const paolaJpDesign = {
  slice: "ovarian-maintenance",
  population: {
    cancer: "ovarian",
    clinicalStage: ["III", "IV"],
    ovarianGrade: ["high-grade"],
    platinumResponse: ["complete-or-partial", "no-evidence-of-disease"],
    firstLineBevacizumab: ["given"],
  },
  intervention: ["olaparib", "bevacizumab"],
  comparator: ["bevacizumab"],
  comparatorKind: "placebo",
} as const satisfies PoolDesign;

const paolaJpHrdDesign = {
  slice: "ovarian-maintenance",
  population: {
    cancer: "ovarian",
    clinicalStage: ["III", "IV"],
    ovarianGrade: ["high-grade"],
    platinumResponse: ["complete-or-partial", "no-evidence-of-disease"],
    firstLineBevacizumab: ["given"],
    hrdStatus: ["hrd-positive"],
  },
  intervention: ["olaparib", "bevacizumab"],
  comparator: ["bevacizumab"],
  comparatorKind: "placebo",
} as const satisfies PoolDesign;

const designs = {
  kn061: kn061Design,
  meteorCabo: meteorCaboDesign,
  meteorEve: meteorEveDesign,
  paolaJp: paolaJpDesign,
  paolaJpHrd: paolaJpHrdDesign,
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "prostate-localised": {
    cohorts: [
      {
        id: "p672-rarp-vent",
        description: "Men undergoing robot-assisted radical prostatectomy randomised to lung-protective versus conventional ventilation",
        n: 24,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      {
        id: "p672-kn061-hrqol",
        description: "KEYNOTE-061 PD-L1 CPS 1 or higher HRQoL analysis population",
        trial: "keynote-061",
        n: 371,
        containedIn: "p621-kn061-cps1",
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "rcc-treatment": {
    cohorts: [
      {
        id: "p672-meteor-bm-cabo",
        description: "METEOR cabozantinib arm patients with baseline plasma biomarker data",
        n: 316,
      },
      {
        id: "p672-meteor-bm-eve",
        description: "METEOR everolimus arm patients with baseline plasma biomarker data",
        n: 305,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      {
        id: "p672-paola-jp",
        description: "PAOLA-1/ENGOT-ov25 prespecified Japan subset ITT population",
        trial: "paola-1",
        n: 24,
        containedIn: "paola-itt",
      },
      {
        id: "p672-paola-jp-hrd",
        description: "PAOLA-1/ENGOT-ov25 Japan subset HRD-positive subgroup",
        trial: "paola-1",
        n: 16,
        containedIn: ["p672-paola-jp", "paola-hrd"],
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool672 = definePool({
  pool: 672,
  results: batch,
  designs,
  rules: {
    applicability: (r) => {
      if (r.id.startsWith("34363528-")) {
        return { analysis: "Exploratory quality-of-life analysis without formal alpha control" };
      }
      if (r.id.startsWith("34364385-")) {
        return { analysis: "Retrospective exploratory plasma biomarker analysis without multiplicity adjustment" };
      }
      if (r.id.startsWith("34378365-")) {
        const notes: Record<string, string> = {};
        if (r.subgroup && r.subgroup.prespecified !== true) {
          notes.subgroup = "Small regional subgroup from PAOLA-1 not powered for formal hypothesis testing";
        }
        if (r.analysis === "exploratory") {
          notes.analysis = "Exploratory HRD-positive subgroup analysis without formal alpha control";
        }
        return notes;
      }
      return {};
    },
    kind: (r) => {
      if (r.endpointType === "safety") return "safety";
      return "rate";
    },
    inference: (r) => {
      if (r.id.startsWith("34364385-")) return "prognostic-association";
      if (r.id.startsWith("34378365-")) return "randomized-subgroup";
      return "randomized-comparison";
    },
  },
  additions,
  readings: [
    [
      "34363528-qlqc30-ghs-diff",
      "kn061",
      "quality-of-life",
      "KEYNOTE-061 missed its primary survival endpoints, this quality-of-life analysis was exploratory with no formal hypothesis testing, and the confidence interval crosses no effect.",
      "In KEYNOTE-061, among 371 patients with PD-L1-positive advanced gastric or gastro-oesophageal junction cancer receiving second-line pembrolizumab (188 patients) versus paclitaxel (183 patients), the week 12 least-squares mean difference in EORTC QLQ-C30 global health status/quality of life was −3.54 points (95% CI −8.92 to 1.84; nominal P = 0.196).",
    ],
    [
      "34363528-eq5d-utility-diff",
      "kn061",
      "quality-of-life",
      "KEYNOTE-061 missed its primary survival endpoints, and this open-label exploratory quality-of-life analysis had no formal multiplicity control.",
      "In KEYNOTE-061, among 371 patients with PD-L1-positive advanced gastric or gastro-oesophageal junction cancer receiving second-line pembrolizumab versus paclitaxel, the least-squares mean difference in EQ-5D-3L utility score was −0.07 (95% CI −0.13 to −0.01; nominal P = 0.029).",
    ],
    [
      "34363528-eq5d-vas-diff",
      "kn061",
      "quality-of-life",
      "KEYNOTE-061 missed its primary survival endpoints, this quality-of-life analysis was exploratory with no formal multiplicity control, and the confidence interval crosses no effect.",
      "In KEYNOTE-061, among 371 patients with PD-L1-positive advanced gastric or gastro-oesophageal junction cancer receiving second-line pembrolizumab versus paclitaxel, the least-squares mean difference in EQ-5D-3L visual analog scale score was −2.37 (95% CI −7.17 to 2.43; nominal P = 0.331).",
    ],
    [
      "34363528-ttd-ghs-hr",
      "kn061",
      "quality-of-life",
      "KEYNOTE-061 missed its primary survival endpoints, this exploratory quality-of-life analysis had no formal hypothesis testing, and the confidence interval crosses no effect.",
      "In KEYNOTE-061, among 371 patients with PD-L1-positive advanced gastric or gastro-oesophageal junction cancer, the hazard ratio for time to deterioration in EORTC QLQ-C30 global health status/quality of life with pembrolizumab versus paclitaxel was 1.06 (95% CI 0.71 to 1.58).",
    ],
    [
      "34363528-ttd-nausea-hr",
      "kn061",
      "quality-of-life",
      "KEYNOTE-061 missed its primary survival endpoints, this exploratory quality-of-life analysis had no formal hypothesis testing, and the confidence interval crosses no effect.",
      "In KEYNOTE-061, among 371 patients with PD-L1-positive advanced gastric or gastro-oesophageal junction cancer, the hazard ratio for time to deterioration in EORTC QLQ-C30 nausea/vomiting with pembrolizumab versus paclitaxel was 0.81 (95% CI 0.50 to 1.33).",
    ],
    [
      "34363528-ttd-appetite-hr",
      "kn061",
      "quality-of-life",
      "KEYNOTE-061 missed its primary survival endpoints, this exploratory quality-of-life analysis had no formal hypothesis testing, and the confidence interval crosses no effect.",
      "In KEYNOTE-061, among 371 patients with PD-L1-positive advanced gastric or gastro-oesophageal junction cancer, the hazard ratio for time to deterioration in EORTC QLQ-C30 appetite loss with pembrolizumab versus paclitaxel was 1.22 (95% CI 0.76 to 1.96).",
    ],
    [
      "34363528-ttd-pain-hr",
      "kn061",
      "quality-of-life",
      "KEYNOTE-061 missed its primary survival endpoints, this exploratory quality-of-life analysis had no formal hypothesis testing, and the confidence interval crosses no effect.",
      "In KEYNOTE-061, among 371 patients with PD-L1-positive advanced gastric or gastro-oesophageal junction cancer, the hazard ratio for time to deterioration in EORTC QLQ-STO22 pain with pembrolizumab versus paclitaxel was 1.09 (95% CI 0.65 to 1.83).",
    ],
    [
      "34364385-pfs-hgf-cabo",
      "meteorCabo",
      "progression-free-survival",
      "This was a retrospective exploratory biomarker analysis without multiplicity adjustment comparing baseline biomarker strata within one treatment arm rather than randomised treatment allocation.",
      "In METEOR, among 316 patients with previously treated advanced clear-cell renal cell carcinoma assigned to cabozantinib, high versus low baseline plasma HGF had a progression-free survival hazard ratio of 1.77 (95% CI 1.30 to 2.40; P < 0.05).",
    ],
    [
      "34364385-pfs-hgf-eve",
      "meteorEve",
      "progression-free-survival",
      "This was a retrospective exploratory biomarker analysis without multiplicity adjustment comparing baseline biomarker strata within one treatment arm rather than randomised treatment allocation.",
      "In METEOR, among 305 patients with previously treated advanced clear-cell renal cell carcinoma assigned to everolimus, high versus low baseline plasma HGF had a progression-free survival hazard ratio of 1.48 (95% CI 1.12 to 1.95; P < 0.05).",
    ],
    [
      "34364385-pfs-axl-cabo",
      "meteorCabo",
      "progression-free-survival",
      "This was a retrospective exploratory biomarker analysis without multiplicity adjustment, and the treatment interaction for AXL was not confirmed when modelled continuously.",
      "In METEOR, among 316 patients with previously treated advanced clear-cell renal cell carcinoma assigned to cabozantinib, high versus low baseline plasma AXL had a progression-free survival hazard ratio of 1.45 (95% CI 1.07 to 1.96; P < 0.05).",
    ],
    [
      "34364385-os-hgf-cabo",
      "meteorCabo",
      "overall-survival",
      "This was a retrospective exploratory biomarker analysis without multiplicity adjustment comparing baseline biomarker strata within one treatment arm rather than randomised treatment allocation.",
      "In METEOR, among 316 patients with previously treated advanced clear-cell renal cell carcinoma assigned to cabozantinib, high versus low baseline plasma HGF had an overall survival hazard ratio of 2.79 (95% CI 1.92 to 4.05; P < 0.05).",
    ],
    [
      "34364385-os-hgf-eve",
      "meteorEve",
      "overall-survival",
      "This was a retrospective exploratory biomarker analysis without multiplicity adjustment comparing baseline biomarker strata within one treatment arm rather than randomised treatment allocation.",
      "In METEOR, among 305 patients with previously treated advanced clear-cell renal cell carcinoma assigned to everolimus, high versus low baseline plasma HGF had an overall survival hazard ratio of 1.78 (95% CI 1.32 to 2.42; P < 0.05).",
    ],
    [
      "34364385-os-mv-hgf-cabo",
      "meteorCabo",
      "overall-survival",
      "This was a retrospective exploratory multivariable biomarker model without multiplicity adjustment.",
      "In METEOR, in a multi-biomarker multivariable model among cabozantinib-treated patients with advanced clear-cell renal cell carcinoma, high versus low baseline plasma HGF had an overall survival hazard ratio of 2.17 (95% CI 1.41 to 3.35; P < 0.001).",
    ],
    [
      "34364385-os-mv-gas6-cabo",
      "meteorCabo",
      "overall-survival",
      "This was a retrospective exploratory multivariable biomarker model without multiplicity adjustment.",
      "In METEOR, in a multi-biomarker multivariable model among cabozantinib-treated patients with advanced clear-cell renal cell carcinoma, high versus low baseline plasma GAS6 had an overall survival hazard ratio of 1.62 (95% CI 1.08 to 2.42; P = 0.02).",
    ],
    [
      "34364385-os-mv-vegf-cabo",
      "meteorCabo",
      "overall-survival",
      "This was a retrospective exploratory multivariable biomarker model without multiplicity adjustment.",
      "In METEOR, in a multi-biomarker multivariable model among cabozantinib-treated patients with advanced clear-cell renal cell carcinoma, high versus low baseline plasma VEGF had an overall survival hazard ratio of 1.62 (95% CI 1.04 to 2.53; P = 0.03).",
    ],
    [
      "34378365-pfs-inv-hr",
      "paolaJp",
      "progression-free-survival",
      "The Japan subset was small, was not powered for formal hypothesis testing, and the confidence interval reaches no effect.",
      "In the prespecified PAOLA-1 Japan subset of 24 patients with newly diagnosed advanced ovarian cancer, the hazard ratio for investigator-assessed progression-free survival with maintenance olaparib plus bevacizumab versus placebo plus bevacizumab was 0.34 (95% CI 0.11 to 1.00; 16 events).",
    ],
    [
      "34378365-pfs-bicr-hr",
      "paolaJp",
      "progression-free-survival",
      "The Japan subset was small, was not powered for formal hypothesis testing, and the confidence interval crosses no effect.",
      "In the PAOLA-1 Japan subset of 24 patients with newly diagnosed advanced ovarian cancer, the blinded independent central review sensitivity analysis hazard ratio for progression-free survival with olaparib plus bevacizumab versus placebo plus bevacizumab was 0.40 (95% CI 0.13 to 1.23).",
    ],
    [
      "34378365-pfs-hrd-hr",
      "paolaJpHrd",
      "progression-free-survival",
      "This exploratory subgroup included only 16 patients, was not powered for formal hypothesis testing, and the confidence interval crosses no effect.",
      "In the PAOLA-1 Japan subset HRD-positive subgroup of 16 patients with newly diagnosed advanced ovarian cancer, the hazard ratio for progression-free survival with olaparib plus bevacizumab versus placebo plus bevacizumab was 0.57 (95% CI 0.16 to 2.09).",
    ],
    [
      "34378365-sae",
      "paolaJp",
      "adverse-event",
      "The Japan safety subset included only 24 patients and adverse events were analysed descriptively.",
      "In the PAOLA-1 Japan subset of 24 patients with newly diagnosed advanced ovarian cancer, serious adverse events occurred in 27% of 15 patients receiving olaparib plus bevacizumab and 22% of 9 patients receiving placebo plus bevacizumab.",
    ],
    [
      "34378365-ae-discontinuation",
      "paolaJp",
      "treatment-discontinuation",
      "The Japan safety subset included only 24 patients and adverse events were analysed descriptively.",
      "In the PAOLA-1 Japan subset of 24 patients with newly diagnosed advanced ovarian cancer, treatment discontinuation because of adverse events occurred in 27% of 15 patients receiving olaparib plus bevacizumab and 11% of 9 patients receiving placebo plus bevacizumab.",
    ],
  ],
});
