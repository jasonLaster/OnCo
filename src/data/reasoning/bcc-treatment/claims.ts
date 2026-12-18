import type { ClaimInput } from "@/lib/reasoning/argument";
import { absenceClaims } from "./claims-absence";
import { practiceClaims } from "./claims-practice";
import { trialClaims } from "./claims-trials";
import { BCC, SINS, SUPERFICIAL } from "./situations";

const review = (text: string) => ({
  quote: { label: "Thomson et al., Cochrane review, abstract", url: "https://pubmed.ncbi.nlm.nih.gov/33202063/", checkedOn: "2026-12-12", text },
  direction: "supports" as const, inference: "systematic-review" as const,
});

export const claims: ClaimInput[] = [
  ...trialClaims, ...practiceClaims, ...absenceClaims,
  {
    id: "bcc-review-scope", kind: "rate", situation: BCC,
    statement: "The Cochrane review included 52 trials with 6,690 participants and 48 trials included only low-risk BCC.",
    // This comparison carries the review-wide study counts in its quoted context.
    evidence: [
      { result: "bcc-review-mohs-3y-rates", direction: "supports", inference: "rate-description" },
      review("Most studies (48/52) included only low-risk BCC (superficial (sBCC) and nodular (nBCC) histological subtypes)."),
      review("Overall, surgical interventions have the lowest recurrence rates."),
      review("Non-surgical treatments, when used for low-risk BCC, are less effective than surgical treatments, but recurrence rates are acceptable and cosmetic outcomes are probably superior."),
    ],
  },
  {
    id: "bcc-surgical-appearance", kind: "rate", situation: SINS,
    statement: "Observers rated appearance after excision good or excellent in 35.6% in the imiquimod comparison and 46.6% in the MAL-PDT comparison.",
    evidence: [
      { result: "bcc-cosmetic-imi-observer", direction: "supports", inference: "rate-description" },
      { result: "bcc-cosmetic-pdt-observer", direction: "supports", inference: "rate-description" },
    ],
  },
  {
    id: "bcc-dutch-ranking", kind: "translation", situation: SUPERFICIAL,
    statement: "The card treats the ordered five-year estimates as a clear ranking of all three therapies.",
    premises: ["bcc-dutch-control", "bcc-imi-pdt", "bcc-imi-fu", "bcc-fu-pdt"],
    regimen: "three-way-ranking-of-imiquimod-fluorouracil-and-mal-pdt",
    assumptions: [{
      id: "ordered-estimates-read-as-ranking", kind: "baseline-exchangeability",
      statement: "The five-year estimates and the pairwise comparisons are read as one ranking of all three therapies. Point estimates alone distinguish the two less effective options.",
      from: ["bcc-dutch-control", "bcc-imi-pdt", "bcc-imi-fu", "bcc-fu-pdt"],
      bridges: ["regimen"], carries: "direction-only", failsTo: "unknown-direction",
    }],
  },
  {
    id: "bcc-retreatment", kind: "translation", situation: SINS,
    statement: "The card uses failure of clinical success as a proxy for needing more treatment.",
    premises: ["bcc-sins-control"],
    outcome: { endpoint: "treatment-received" },
    assumptions: [{
      id: "clinical-failure-stands-for-further-treatment", kind: "endpoint-equivalence",
      statement: "Failure of clinical success is read as needing more treatment. Everyone with an initial failure or recurrence required further treatment and nobody else did.",
      from: ["bcc-sins-control"],
      bridges: ["endpoint"], carries: "absolute-risk", failsTo: "source-does-not-apply",
    }],
  },
  {
    id: "bcc-cream-schedule", kind: "translation", situation: SUPERFICIAL,
    statement: "The card compresses different trial regimens into daily cream treatment.",
    premises: ["bcc-dutch-schedule", "bcc-sins-control"],
    assumptions: [
      {
        id: "sins-course-applies-to-superficial-creams",
        kind: "exposure-equivalence",
        statement: "The SINS imiquimod course measured across superficial and nodular basal cell carcinoma stands for superficial cream regimens, and readers can infer days off and the different course lengths without an explicit schedule for each cream.",
        from: ["bcc-sins-control"],
        bridges: ["bccSubtype"],
        carries: "direction-only",
        failsTo: "source-does-not-apply",
      },
    ],
  },
  {
    id: "bcc-dutch-schedule", kind: "practice", situation: SUPERFICIAL,
    statement: "The Dutch trial used imiquimod once daily on five days per week for six weeks, fluorouracil twice daily for four weeks or two sessions of MAL-PDT a week apart.",
    evidence: [{ result: "bcc-dutch-1y", direction: "supports", inference: "rate-description",
      applicability: { superseded: "This paper defines the intervention schedule. The later comparison updates efficacy." } },
      { result: "bcc-dutch-5y", direction: "supports", inference: "rate-description", overlapNote: "The same regimens followed for five years." }],
  },
];
