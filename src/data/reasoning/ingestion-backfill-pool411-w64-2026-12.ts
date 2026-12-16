import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool411-w64-2026-12.json";
import { definePool, intervalSpansOne, type PoolDesign } from "./ingestion-pool";

// Pool 411: Lung-MAP (SWOG S1400, PMID 33125909) clinical cohort outcomes wired into metastatic-nsclc;
// cobimetinib in histiocytic neoplasms (NCT02649972, PMID 30867592) has no matching oncology slice so remains unbound.
const S1400_SQUAMOUS: Situation = {
  cancer: "nsclc",
  phase: ["metastatic-later-line"],
  driverAlteration: ["no-egfr-alk"],
  nsclcHistology: ["squamous"],
};

const designs = {
  screening: {
    slice: "metastatic-nsclc",
    population: S1400_SQUAMOUS,
    intervention: [{ kind: "strategy", id: "screened-at-progression" }],
    comparator: [{ kind: "strategy", id: "pre-screened-prior-to-progression" }],
    comparatorKind: "active",
    regimen: "lung-map-s1400-screening-timing",
  },
  targeted: {
    slice: "metastatic-nsclc",
    population: S1400_SQUAMOUS,
    intervention: [{ kind: "strategy", id: "biomarker-matched-targeted-therapy" }],
    comparator: [],
    comparatorKind: "none",
    regimen: "lung-map-s1400-pooled-targeted",
  },
  docetaxel: {
    slice: "metastatic-nsclc",
    population: S1400_SQUAMOUS,
    intervention: ["docetaxel"],
    comparator: [],
    comparatorKind: "none",
    regimen: "lung-map-s1400-pooled-docetaxel",
  },
  antiPdl1: {
    slice: "metastatic-nsclc",
    population: S1400_SQUAMOUS,
    intervention: ["durvalumab", "nivolumab", "ipilimumab"],
    comparator: [],
    comparatorKind: "none",
    regimen: "lung-map-s1400-pooled-anti-pdl1",
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  screeningNonRand:
    "Screening timing was not randomised, and survival was analysed only among assigned patients alive at least two weeks after sub-study assignment; the hazard ratio interval crosses no effect.",
  screeningMedians:
    "Screening timing was not randomised, and survival was analysed only among assigned patients alive at least two weeks after sub-study assignment.",
  pooledExploratory:
    "This exploratory analysis combines patients across separate Lung-MAP sub-studies without formal statistical comparison between treatment groups.",
} as const;

export const pool411 = definePool({
  pool: 411,
  results: batch,
  prefix: "p411-s1400-",
  additions: {
    "metastatic-nsclc": {
      cohorts: [
        {
          id: "p411-lungmap-screened",
          trial: "lung-map",
          n: 1864,
          description: "Lung-MAP (SWOG S1400, NCT02154490) patients with previously treated stage IV or recurrent squamous non-small-cell lung cancer enrolled to screening.",
        },
        {
          id: "p411-lungmap-tissue",
          trial: "lung-map",
          n: 1841,
          containedIn: "p411-lungmap-screened",
          description: "Lung-MAP (SWOG S1400) enrolled patients who submitted tumour tissue for central next-generation sequencing.",
        },
        {
          id: "p411-lungmap-biomarker",
          trial: "lung-map",
          n: 1674,
          containedIn: "p411-lungmap-tissue",
          description: "Lung-MAP (SWOG S1400) patients with successful biomarker results after initial or repeat sequencing.",
        },
        {
          id: "p411-lungmap-assigned",
          trial: "lung-map",
          n: 1404,
          containedIn: "p411-lungmap-biomarker",
          description: "Lung-MAP (SWOG S1400) patients with biomarker results who received a sub-study assignment.",
        },
        {
          id: "p411-lungmap-assigned-2wk",
          trial: "lung-map",
          n: 1317,
          containedIn: "p411-lungmap-assigned",
          description: "Assigned Lung-MAP (SWOG S1400) patients alive at least two weeks after sub-study assignment, analysed for overall survival by screening type (379 pre-screened and 938 screened at progression).",
        },
        {
          id: "p411-lungmap-registered",
          trial: "lung-map",
          n: 655,
          containedIn: "p411-lungmap-assigned",
          description: "Assigned Lung-MAP (SWOG S1400) patients who registered to a therapeutic sub-study.",
        },
        {
          id: "p411-lungmap-targeted",
          trial: "lung-map",
          n: 143,
          containedIn: "p411-lungmap-registered",
          description: "Eligible Lung-MAP (SWOG S1400) patients who received a biomarker-matched molecularly targeted therapy as their first line of therapy within Lung-MAP.",
        },
        {
          id: "p411-lungmap-docetaxel",
          trial: "lung-map",
          n: 56,
          containedIn: "p411-lungmap-registered",
          description: "Eligible Lung-MAP (SWOG S1400) patients randomised to docetaxel before closure of standard-of-care chemotherapy arms.",
        },
        {
          id: "p411-lungmap-anti-pdl1",
          trial: "lung-map",
          n: 315,
          containedIn: "p411-lungmap-registered",
          description: "Eligible checkpoint-inhibitor-naive Lung-MAP (SWOG S1400) patients who received durvalumab, nivolumab, or nivolumab plus ipilimumab as their first line of therapy within Lung-MAP.",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  designs,
  limits,
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.analysis === "exploratory") notes.analysis = limit;
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: r => (r.groupBasis === "single-group" ? "rate" : "effect"),
    inference: r => (r.groupBasis === "single-group" ? "single-arm" : "observational-comparison"),
    uncontrolled: {
      when: r => r.groupBasis === "single-group",
      note: "This pooled single-group cohort estimate has no concurrent control arm and cannot establish comparative efficacy.",
    },
  },
  readings: [
    [
      "screen-os-hr",
      "screening",
      "overall-survival",
      "screeningNonRand",
      "In Lung-MAP, overall survival from two weeks after sub-study assignment did not differ significantly between screened-at-progression and pre-screened patients (hazard ratio 1.10, 95% confidence interval 0.97 to 1.26, crosses no effect; p = 0.15).",
    ],
    [
      "screen-os-median",
      "screening",
      "overall-survival",
      "screeningMedians",
      "In Lung-MAP, median overall survival from two weeks after sub-study assignment was 8.3 months (95% CI 7.2 to 9.5) in 379 pre-screened patients and 7.0 months (95% CI 6.4 to 7.6) in 938 screened-at-progression patients.",
    ],
    [
      "targeted-orr",
      "targeted",
      "objective-response",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled biomarker-driven arms, 10 of 143 eligible patients (7%) responded to molecularly targeted therapy.",
    ],
    [
      "targeted-pfs",
      "targeted",
      "progression-free-survival",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled biomarker-driven arms, median progression-free survival from sub-study registration was 2.5 months (95% CI 1.7 to 2.8) among 143 patients receiving molecularly targeted therapy.",
    ],
    [
      "targeted-os",
      "targeted",
      "overall-survival",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled biomarker-driven arms, median overall survival from sub-study registration was 5.9 months (95% CI 4.8 to 7.8) among 143 patients receiving molecularly targeted therapy.",
    ],
    [
      "docetaxel-orr",
      "docetaxel",
      "objective-response",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled standard-of-care arms, 3 of 56 eligible patients (5%) responded to docetaxel.",
    ],
    [
      "docetaxel-pfs",
      "docetaxel",
      "progression-free-survival",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled standard-of-care arms, median progression-free survival from sub-study registration was 2.7 months (95% CI 1.9 to 2.9) among 56 patients receiving docetaxel.",
    ],
    [
      "docetaxel-os",
      "docetaxel",
      "overall-survival",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled standard-of-care arms, median overall survival from sub-study registration was 7.7 months (95% CI 6.7 to 9.2) among 56 patients receiving docetaxel.",
    ],
    [
      "pdl1-orr",
      "antiPdl1",
      "objective-response",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled non-match arms for checkpoint-inhibitor-naive disease, 53 of 315 eligible patients (17%) responded to anti-PD-1 or anti-PD-L1 therapy.",
    ],
    [
      "pdl1-pfs",
      "antiPdl1",
      "progression-free-survival",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled non-match arms for checkpoint-inhibitor-naive disease, median progression-free survival from sub-study registration was 3.0 months (95% CI 2.7 to 3.9) among 315 patients receiving anti-PD-1 or anti-PD-L1 therapy.",
    ],
    [
      "pdl1-os",
      "antiPdl1",
      "overall-survival",
      "pooledExploratory",
      "In Lung-MAP exploratory pooled non-match arms for checkpoint-inhibitor-naive disease, median overall survival from sub-study registration was 10.8 months (95% CI 9.4 to 12.3) among 315 patients receiving anti-PD-1 or anti-PD-L1 therapy.",
    ],
  ],
});
