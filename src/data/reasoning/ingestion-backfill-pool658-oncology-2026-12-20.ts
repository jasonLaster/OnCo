import batch from "../paper-results-fulltext-pool658-oncology-2026-12-20.json";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { EGFR } from "./metastatic-nsclc/situations";
import { MET } from "./pancreatic-first/situations";
import { PROSTATE } from "./prostate-localised/situations";

const flauraChinaPop = { ...EGFR, clinicalStage: ["III", "IV"] as const };
const sequoiaPop = { ...MET, phase: ["metastatic-later-line"] as const };

const designs = {
  flauraChina: {
    slice: "metastatic-nsclc",
    population: flauraChinaPop,
    intervention: ["osimertinib"],
    comparator: ["gefitinib"],
    comparatorKind: "active",
  },
  sequoia: {
    slice: "pancreatic-first",
    population: sequoiaPop,
    intervention: ["pegilodecakin", "folfox"],
    comparator: ["folfox"],
    comparatorKind: "active",
  },
  rtogGc: {
    slice: "prostate-localised",
    population: PROSTATE,
    intervention: [{ kind: "observation", id: "higher-decipher-gc" }],
    comparator: [{ kind: "observation", id: "lower-decipher-gc" }],
    comparatorKind: "observation",
  },
  rtogBical: {
    slice: "prostate-localised",
    population: PROSTATE,
    intervention: ["bicalutamide", { kind: "radiotherapy", id: "salvage-radiotherapy" }],
    comparator: [{ kind: "radiotherapy", id: "salvage-radiotherapy" }],
    comparatorKind: "placebo",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  flauraExp:
    "All prespecified FLAURA China analyses were exploratory with nominal p values and no formal alpha control, conducted in a mainland China expansion cohort.",
  flauraOsNull:
    "All prespecified FLAURA China analyses were exploratory with nominal p values; the overall survival hazard ratio confidence interval crosses no effect and many comparator-arm patients crossed over to osimertinib after progression.",
  flauraSafety:
    "All prespecified FLAURA China safety analyses were descriptive in a mainland China cohort; investigators attributed higher reported grade 3 or higher adverse events and discontinuations on osimertinib largely to local reporting of laboratory- and disease-related events.",
  sequoiaPrimary:
    "SEQUOIA was a randomized phase 3 trial in second-line metastatic pancreatic cancer after gemcitabine-containing therapy; the overall survival hazard ratio confidence interval crosses no effect.",
  sequoiaSecondary:
    "SEQUOIA missed its primary overall survival endpoint; secondary efficacy and safety endpoints are interpreted in the context of a negative phase 3 trial.",
  rtogGcPrognostic:
    "NRG/RTOG 9601 ancillary genomic classifier validation analysed archived prostatectomy specimens passing microarray quality control rather than the entire randomized trial cohort, and measures prognostic association rather than randomized treatment efficacy.",
  rtogGcSubgroup:
    "NRG/RTOG 9601 ancillary early salvage subgroup analysis was exploratory in a quality-control-selected subset of the randomized trial.",
  rtogBicalAncillary:
    "Treatment-arm multivariable hazard ratios come from the ancillary quality-control-selected subset of NRG/RTOG 9601 rather than the full intention-to-treat trial cohort.",
} as const;

type D = keyof typeof designs;
type L = keyof typeof limits;

// Unbound rows:
// - 33544337-tfst-hr (time to first subsequent therapy is distinct from time-to-treatment)
// - 33555926-ae-grade3-overall (pooled both-arms combined safety rate without arm contrast)
// - 33570548-interaction-dm/pcsm/os (biomarker-by-treatment interaction tests without a dedicated interaction endpoint)
// - 33570548-mfs-exp (single-arm exploratory metastasis-free survival in bicalutamide arm only)
const readings: readonly PoolReading<D, L>[] = [
  // 33544337 — FLAURA China
  [
    "33544337-pfs-hr",
    "flauraChina",
    "progression-free-survival",
    "flauraExp",
    "In FLAURA China (n = 136), first-line osimertinib had an investigator-assessed progression-free survival hazard ratio of 0.56 (95% CI 0.37 to 0.85; nominal p = 0.007) versus gefitinib in EGFR-mutated advanced NSCLC.",
  ],
  [
    "33544337-pfs-median",
    "flauraChina",
    "progression-free-survival",
    "flauraExp",
    "In FLAURA China, investigator-assessed median progression-free survival was 17.8 months (95% CI 13.6 to 20.7; n = 71) with osimertinib versus 9.8 months (95% CI 8.3 to 13.8; n = 65) with gefitinib in EGFR-mutated advanced NSCLC.",
  ],
  [
    "33544337-pfs-18m",
    "flauraChina",
    "progression-free-survival",
    "flauraExp",
    "In FLAURA China, 18-month investigator-assessed progression-free survival was 46.9% (95% CI 34.8 to 58.1; n = 71) with osimertinib versus 25.8% (95% CI 15.9 to 36.9; n = 65) with gefitinib in EGFR-mutated advanced NSCLC.",
  ],
  [
    "33544337-os-hr",
    "flauraChina",
    "overall-survival",
    "flauraOsNull",
    "In FLAURA China (n = 136), the final overall survival hazard ratio for osimertinib versus gefitinib was 0.85 (95% CI 0.56 to 1.29; nominal p = 0.442), which crosses no effect.",
  ],
  [
    "33544337-os-median",
    "flauraChina",
    "overall-survival",
    "flauraOsNull",
    "In FLAURA China, median overall survival was 33.1 months (95% CI 26.0 to 35.9; n = 71) with osimertinib versus 25.7 months (95% CI 19.6 to 32.8; n = 65) with gefitinib in EGFR-mutated advanced NSCLC.",
  ],
  [
    "33544337-os-36m",
    "flauraChina",
    "overall-survival",
    "flauraOsNull",
    "In FLAURA China, 36-month overall survival was 38.6% (95% CI 27.3 to 49.8; n = 71) with osimertinib versus 32.6% (95% CI 21.3 to 44.3; n = 65) with gefitinib in EGFR-mutated advanced NSCLC.",
  ],
  [
    "33544337-cns-progression",
    "flauraChina",
    "cns-recurrence",
    "flauraExp",
    "In FLAURA China, CNS progression occurred in 2 of 71 (3%) patients on osimertinib versus 13 of 65 (20%) patients on gefitinib regardless of baseline CNS metastasis status.",
  ],
  [
    "33544337-ae-grade3",
    "flauraChina",
    "adverse-event",
    "flauraSafety",
    "In FLAURA China, all-cause grade 3 or higher adverse events occurred in 38 of 71 (54%) patients on osimertinib versus 18 of 65 (28%) patients on gefitinib.",
  ],
  [
    "33544337-ae-grade3-related",
    "flauraChina",
    "adverse-event",
    "flauraSafety",
    "In FLAURA China, investigator-assessed treatment-related grade 3 or higher adverse events occurred in 18 of 71 (25%) patients on osimertinib versus 10 of 65 (15%) patients on gefitinib.",
  ],
  [
    "33544337-ae-sae",
    "flauraChina",
    "adverse-event",
    "flauraSafety",
    "In FLAURA China, all-cause serious adverse events occurred in 25 of 71 (35%) patients on osimertinib versus 12 of 65 (19%) patients on gefitinib.",
  ],
  [
    "33544337-ae-fatal",
    "flauraChina",
    "adverse-event",
    "flauraSafety",
    "In FLAURA China, fatal adverse events occurred in 7 of 71 (10%) patients on osimertinib versus 3 of 65 (5%) patients on gefitinib during treatment and 28-day follow-up, with one additional fatal event after 28-day follow-up in the gefitinib arm.",
  ],
  [
    "33544337-ae-discontinuation",
    "flauraChina",
    "treatment-discontinuation",
    "flauraSafety",
    "In FLAURA China, adverse events leading to treatment discontinuation occurred in 9 of 71 (13%) patients on osimertinib versus 4 of 65 (6%) patients on gefitinib.",
  ],
  [
    "33544337-ae-ild",
    "flauraChina",
    "adverse-event",
    "flauraSafety",
    "In FLAURA China, interstitial lung disease or pneumonitis occurred in 2 of 71 (3%) patients on osimertinib versus 2 of 65 (3%) patients on gefitinib.",
  ],

  // 33555926 — SEQUOIA
  [
    "33555926-os-hr",
    "sequoia",
    "overall-survival",
    "sequoiaPrimary",
    "In SEQUOIA (n = 567; 431 deaths), adding pegilodecakin to second-line FOLFOX in metastatic pancreatic cancer gave an overall survival hazard ratio of 1.05 (95% CI 0.86 to 1.27), which crosses no effect.",
  ],
  [
    "33555926-os-median",
    "sequoia",
    "overall-survival",
    "sequoiaPrimary",
    "In SEQUOIA, median overall survival in second-line metastatic pancreatic cancer was 5.8 months with pegilodecakin plus FOLFOX (n = 283) versus 6.3 months with FOLFOX alone (n = 284).",
  ],
  [
    "33555926-os-1y",
    "sequoia",
    "overall-survival",
    "sequoiaPrimary",
    "In SEQUOIA, 1-year overall survival in second-line metastatic pancreatic cancer was 14.7% with pegilodecakin plus FOLFOX (n = 283) versus 19.1% with FOLFOX alone (n = 284).",
  ],
  [
    "33555926-pfs-hr",
    "sequoia",
    "progression-free-survival",
    "sequoiaSecondary",
    "In SEQUOIA (n = 567), investigator-assessed progression-free survival hazard ratio for pegilodecakin plus FOLFOX versus FOLFOX alone was 0.98 (95% CI 0.81 to 1.19), which crosses no effect.",
  ],
  [
    "33555926-pfs-median",
    "sequoia",
    "progression-free-survival",
    "sequoiaSecondary",
    "In SEQUOIA, median investigator-assessed progression-free survival in second-line metastatic pancreatic cancer was 2.1 months with pegilodecakin plus FOLFOX (n = 283) and 2.1 months with FOLFOX alone (n = 284).",
  ],
  [
    "33555926-orr",
    "sequoia",
    "objective-response",
    "sequoiaSecondary",
    "In SEQUOIA, objective response rate in second-line metastatic pancreatic cancer was 4.6% with pegilodecakin plus FOLFOX versus 5.6% with FOLFOX alone, with no complete responses in either arm.",
  ],
  [
    "33555926-ae-grade3-thrombocytopenia",
    "sequoia",
    "adverse-event",
    "sequoiaSecondary",
    "In SEQUOIA, grade 3 or higher thrombocytopenia occurred in 25.2% of patients on pegilodecakin plus FOLFOX versus 3.6% on FOLFOX alone.",
  ],
  [
    "33555926-ae-grade3-anemia",
    "sequoia",
    "adverse-event",
    "sequoiaSecondary",
    "In SEQUOIA, grade 3 or higher anemia occurred in 16.2% of patients on pegilodecakin plus FOLFOX versus 4.0% on FOLFOX alone.",
  ],
  [
    "33555926-ae-grade3-neutropenia",
    "sequoia",
    "adverse-event",
    "sequoiaSecondary",
    "In SEQUOIA, grade 3 or higher neutropenia occurred in 29.5% of patients on pegilodecakin plus FOLFOX versus 22.7% on FOLFOX alone.",
  ],
  [
    "33555926-ae-grade3-fatigue",
    "sequoia",
    "adverse-event",
    "sequoiaSecondary",
    "In SEQUOIA, grade 3 or higher fatigue occurred in 17.6% of patients on pegilodecakin plus FOLFOX versus 10.8% on FOLFOX alone.",
  ],
  [
    "33555926-ae-sae",
    "sequoia",
    "adverse-event",
    "sequoiaSecondary",
    "In SEQUOIA, serious adverse events occurred in 43.2% of patients on pegilodecakin plus FOLFOX versus 36.7% on FOLFOX alone.",
  ],
  [
    "33555926-ae-fatal",
    "sequoia",
    "adverse-event",
    "sequoiaSecondary",
    "In SEQUOIA, deaths because of an adverse event occurred in 6.8% of patients on pegilodecakin plus FOLFOX versus 2.4% on FOLFOX alone, including 2 sepsis deaths deemed treatment-related on pegilodecakin plus FOLFOX.",
  ],
  [
    "33555926-ae-discontinuation",
    "sequoia",
    "treatment-discontinuation",
    "sequoiaSecondary",
    "In SEQUOIA, adverse events resulting in discontinuation of all study treatment occurred in 3.9% of patients on pegilodecakin plus FOLFOX versus 4.6% on FOLFOX alone.",
  ],

  // 33570548 — NRG/RTOG 9601 Decipher 22-Gene GC
  [
    "33570548-mva-dm",
    "rtogGc",
    "distant-metastasis",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (median follow-up 13 years), higher Decipher genomic classifier score (per 0.1 unit) was independently associated on multivariable analysis with distant metastasis (HR 1.17, 95% CI 1.05 to 1.32; p = 0.006).",
  ],
  [
    "33570548-mva-pcsm",
    "rtogGc",
    "prostate-cancer-mortality",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (median follow-up 13 years), higher Decipher genomic classifier score (per 0.1 unit) was independently associated on multivariable analysis with prostate cancer-specific mortality (HR 1.39, 95% CI 1.20 to 1.63; p < 0.001).",
  ],
  [
    "33570548-mva-os",
    "rtogGc",
    "overall-survival",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (median follow-up 13 years), higher Decipher genomic classifier score (per 0.1 unit) was independently associated on multivariable analysis with overall mortality (HR 1.17, 95% CI 1.06 to 1.29; p = 0.002).",
  ],
  [
    "33570548-uva-dm",
    "rtogGc",
    "distant-metastasis",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (n = 352; median follow-up 13 years), univariable Decipher genomic classifier score (per 0.1 unit) was associated with distant metastasis (HR 1.26, 95% CI 1.12 to 1.41; p < 0.001).",
  ],
  [
    "33570548-uva-pcsm",
    "rtogGc",
    "prostate-cancer-mortality",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (n = 352; median follow-up 13 years), univariable Decipher genomic classifier score (per 0.1 unit) was associated with prostate cancer-specific mortality (HR 1.51, 95% CI 1.30 to 1.77; p < 0.001).",
  ],
  [
    "33570548-uva-os",
    "rtogGc",
    "overall-survival",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (n = 352; median follow-up 13 years), univariable Decipher genomic classifier score (per 0.1 unit) was associated with overall mortality (HR 1.21, 95% CI 1.10 to 1.33; p < 0.001).",
  ],
  [
    "33570548-mva-tx-dm",
    "rtogBical",
    "distant-metastasis",
    "rtogBicalAncillary",
    "In the NRG/RTOG 9601 ancillary multivariable cohort (median follow-up 13 years), bicalutamide plus salvage radiotherapy versus placebo plus salvage radiotherapy had a distant metastasis hazard ratio of 0.62 (95% CI 0.39 to 0.97; p = 0.04).",
  ],
  [
    "33570548-mva-tx-pcsm",
    "rtogBical",
    "prostate-cancer-mortality",
    "rtogBicalAncillary",
    "In the NRG/RTOG 9601 ancillary multivariable cohort (median follow-up 13 years), bicalutamide plus salvage radiotherapy versus placebo plus salvage radiotherapy had a prostate cancer-specific mortality hazard ratio of 0.53 (95% CI 0.30 to 0.92; p = 0.02).",
  ],
  [
    "33570548-mva-tx-os",
    "rtogBical",
    "overall-survival",
    "rtogBicalAncillary",
    "In the NRG/RTOG 9601 ancillary multivariable cohort (median follow-up 13 years), bicalutamide plus salvage radiotherapy versus placebo plus salvage radiotherapy had an overall survival hazard ratio of 0.82 (95% CI 0.57 to 1.19; p = 0.29), which crosses no effect.",
  ],
  [
    "33570548-cat-dm",
    "rtogGc",
    "distant-metastasis",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (n = 352), distant metastasis cumulative incidence was 15.3% (95% CI 6.9% to 23.7%; n = 72) for high, 8.7% (95% CI 3.7% to 13.6%; n = 132) for intermediate, and 6.2% (95% CI 2.2% to 10.1%; n = 148) for low Decipher genomic classifier risk (p = 0.003).",
  ],
  [
    "33570548-cat-pcsm",
    "rtogGc",
    "prostate-cancer-mortality",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (n = 352), prostate cancer-specific mortality cumulative incidence was 9.8% (95% CI 2.9% to 16.8%; n = 72) for high, 2.4% (95% CI 0.0% to 5.0%; n = 132) for intermediate, and 0.7% (95% CI 0.0% to 2.0%; n = 148) for low Decipher genomic classifier risk (p < 0.001).",
  ],
  [
    "33570548-cat-os",
    "rtogGc",
    "overall-survival",
    "rtogGcPrognostic",
    "In the NRG/RTOG 9601 ancillary cohort (n = 352), overall survival rate was 83.2% (95% CI 74.4% to 91.9%; n = 72) for high, 90.6% (95% CI 85.5% to 95.7%; n = 132) for intermediate, and 94.5% (95% CI 90.7% to 98.2%; n = 148) for low Decipher genomic classifier risk (p = 0.013).",
  ],
  [
    "33570548-early-srt-dm",
    "rtogGc",
    "distant-metastasis",
    "rtogGcSubgroup",
    "In the NRG/RTOG 9601 ancillary early salvage subset with entry PSA below 0.7 ng/mL (n = 175), Decipher genomic classifier score (per 0.1 unit) was associated with distant metastasis (HR 1.31, 95% CI 1.11 to 1.56; p = 0.002).",
  ],
];

export const pool658 = definePool({
  pool: 658,
  results: batch,
  designs,
  limits,
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        {
          id: "p658-flaura-china-fas",
          n: 136,
          trial: "flaura",
          description:
            "FLAURA China full analysis set of Chinese adults with previously untreated EGFR-mutated advanced NSCLC (osimertinib n = 71, gefitinib n = 65; safety analysis set identical)",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "pancreatic-first": {
      cohorts: [
        {
          id: "p658-sequoia-itt",
          n: 567,
          trial: "sequoia-pancreatic",
          description:
            "SEQUOIA intention-to-treat population of adults with metastatic pancreatic ductal adenocarcinoma progressing after first-line gemcitabine-containing therapy (pegilodecakin plus FOLFOX n = 283, FOLFOX n = 284)",
        },
        {
          id: "p658-sequoia-safety",
          n: 529,
          trial: "sequoia-pancreatic",
          containedIn: "p658-sequoia-itt",
          description: "SEQUOIA safety population of patients who received at least one dose of study treatment",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
    "prostate-localised": {
      cohorts: [
        {
          id: "p658-rtog9601-gc-qc",
          n: 352,
          trial: "rtog-9601",
          description:
            "NRG/RTOG 9601 ancillary analytic cohort of men with biochemically recurrent prostate cancer after radical prostatectomy whose specimens passed 22-gene genomic classifier microarray quality control (176 placebo, 176 bicalutamide)",
        },
        {
          id: "p658-rtog9601-gc-mva",
          n: 351,
          trial: "rtog-9601",
          containedIn: "p658-rtog9601-gc-qc",
          description:
            "NRG/RTOG 9601 ancillary multivariable analytic cohort excluding one patient with missing Gleason score",
        },
        {
          id: "p658-rtog9601-gc-early-srt",
          n: 175,
          trial: "rtog-9601",
          containedIn: "p658-rtog9601-gc-qc",
          description:
            "NRG/RTOG 9601 ancillary early salvage radiotherapy subset with trial-entry PSA below 0.7 ng/mL (87 placebo, 88 bicalutamide)",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  readings,
  rules: {
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.analysis === "exploratory") {
        notes.analysis = "Exploratory analysis with no formal alpha control.";
      }
      if (r.id === "33544337-os-hr" || r.id === "33555926-os-hr" || r.id === "33555926-pfs-hr" || r.id === "33570548-mva-tx-os") {
        notes.imprecise = "Confidence interval crosses no effect.";
      }
      return notes;
    },
    kind(r, c) {
      if (r.endpointType === "safety" || c.endpoint === "treatment-discontinuation") return "safety";
      if (r.id.startsWith("33570548-") || r.id.startsWith("33544337-")) return "rate";
      if (r.kind === "relative-effect") return "effect";
      return "rate";
    },
    inference(r) {
      if (r.id.startsWith("33570548-mva-tx-")) return "randomized-subgroup";
      if (r.id.startsWith("33570548-")) return "prognostic-association";
      if (r.id.startsWith("33544337-")) return "randomized-subgroup";
      return "randomized-comparison";
    },
  },
});
