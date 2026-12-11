import type { ClaimInput } from "@/lib/reasoning/argument";
import { RESECTABLE_BEFORE_TREATMENT, RESECTED_ANY_STAGE } from "./situations";

/**
 * A checkpoint antibody given with chemotherapy before surgery, with or without a year of it afterwards, and
 * cisplatin-based chemotherapy after surgery. These trials randomized before any treatment, so their clocks start
 * months before the operation; the adjuvant trials' clocks start after it. A rate from one is not a rate from the other.
 */
const DRIVER_NOT_STATED = "The abstracts read do not say whether people with EGFR or ALK disease were excluded.";
const NO_EDITION = "The abstracts read do not name the staging edition.";
const CM816_STAGE = "Stage IB to IIIA: includes IB and excludes IIIB, so it only partly overlaps the claim's II to IIIB.";

export const perioperativeClaims: ClaimInput[] = [
  {
    id: "nsclc-perioperative-pembrolizumab-os",
    statement: "Pembrolizumab with neoadjuvant chemotherapy and then for a year after surgery lengthened overall survival in KEYNOTE-671 (hazard ratio 0.72, 95% CI 0.56 to 0.93, at the second interim analysis), and at five years 64.6% against 53.6% were alive (hazard ratio 0.74, 95% CI 0.59 to 0.92).",
    kind: "effect",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "overall-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-671-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED } },
      { result: "keynote-671-os-5y-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED }, overlapNote: "The five-year rates behind the 2026 hazard ratio." },
      { result: "keynote-671-os-hr-itt-2024", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED, superseded: "The 2024 estimate is the one the trial was tested on (one-sided p=0.0052 against a 0.0054 boundary); the 2026 update replaces it as the latest estimate.",
          immature: "Second interim analysis, at which the overall survival boundary was crossed." },
        overlapNote: "The tested analysis of the same patients." },
    ],
  },
  {
    id: "nsclc-perioperative-pembrolizumab-efs",
    statement: "In KEYNOTE-671, event-free survival at five years was 49.9% with perioperative pembrolizumab and 26.5% without (hazard ratio 0.58, 95% CI 0.48 to 0.69), the same hazard ratio as at the first interim analysis.",
    kind: "effect",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "event-free-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-671-efs-hr-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: { driverAlteration: DRIVER_NOT_STATED } },
      { result: "keynote-671-efs-5y-itt-2026", direction: "supports", inference: "randomized-comparison", applicability: { driverAlteration: DRIVER_NOT_STATED },
        overlapNote: "The five-year rates behind the same hazard ratio." },
      { result: "keynote-671-efs-hr-itt-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED, superseded: "The first interim estimate, cited for the comparison across cuts (0.58, then 0.59, then 0.58).", immature: "First interim analysis." },
        overlapNote: "The same patients at the first interim analysis." },
    ],
  },
  {
    id: "nsclc-neoadjuvant-nivolumab-os",
    statement: "Three cycles of nivolumab with chemotherapy before surgery, with no immunotherapy after, lengthened overall survival in CheckMate-816 at the final analysis (hazard ratio 0.72, 95% CI 0.523 to 0.998; 65.4% against 55.0% alive at 5 years), after the interim analysis had not met its boundary (hazard ratio 0.57).",
    kind: "effect",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "overall-survival" },
    intervention: ["nivolumab"],
    evidence: [
      { result: "checkmate-816-os-hr-final-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE } },
      { result: "checkmate-816-os-5y-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE }, overlapNote: "The five-year rates behind the final hazard ratio." },
      { result: "checkmate-816-os-hr-interim-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE, superseded: "The interim estimate, replaced by the final one; cited because the interim did not meet its boundary.",
          immature: "First interim analysis.", imprecise: "The 99.67% interval crossed 1; that is why the interim did not meet its criterion." },
        overlapNote: "The same patients at the interim analysis." },
    ],
  },
  {
    id: "nsclc-neoadjuvant-nivolumab-efs",
    statement: "In CheckMate-816, median event-free survival was 31.6 months with nivolumab plus chemotherapy and 20.8 months with chemotherapy alone (hazard ratio 0.63, 97.38% CI 0.43 to 0.91), and pathological complete response 24.0% against 2.2%.",
    kind: "effect",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "event-free-survival" },
    intervention: ["nivolumab"],
    evidence: [
      { result: "checkmate-816-efs-hr-2022", direction: "supports", inference: "randomized-comparison", applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE } },
      { result: "checkmate-816-efs-median-2022", direction: "supports", inference: "randomized-comparison", applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE },
        overlapNote: "The medians behind the same hazard ratio." },
      { result: "checkmate-816-pcr-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE, endpoint: "Pathological complete response, a co-primary endpoint; cited for the second figure, not as a stand-in for survival." },
        overlapNote: "The same patients' response at surgery." },
    ],
  },
  {
    id: "nsclc-perioperative-durvalumab-efs",
    statement: "In AEGEAN, perioperative durvalumab lengthened event-free survival in disease without EGFR or ALK alterations (hazard ratio 0.69, 95% CI 0.55 to 0.88) at the second interim analysis.",
    kind: "effect",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "event-free-survival" },
    intervention: ["durvalumab"],
    evidence: [
      { result: "aegean-efs-hr-mitt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { immature: "Second planned interim analysis of event-free survival." } },
      { result: "aegean-efs-hr-mitt-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "The first interim estimate (0.68), replaced by 0.69.", immature: "First interim analysis." },
        overlapNote: "The same patients at the first interim analysis." },
    ],
  },
  {
    id: "nsclc-perioperative-durvalumab-os",
    statement: "In AEGEAN, the interim analysis did not establish an overall survival benefit for perioperative durvalumab (hazard ratio 0.89, 95% CI 0.70 to 1.14).",
    kind: "effect",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "overall-survival" },
    intervention: ["durvalumab"],
    evidence: [
      { result: "aegean-os-hr-mitt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { imprecise: "The interval includes no effect.", immature: "Interim analysis of overall survival." } },
    ],
  },
  {
    id: "nsclc-neoadjuvant-nivolumab-safety",
    statement: "In CheckMate-816, 33.5% of treated patients had grade 3 or 4 treatment-related adverse events with nivolumab plus chemotherapy compared with 36.9% with chemotherapy alone.",
    kind: "safety",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "adverse-event" },
    intervention: ["nivolumab"],
    evidence: [
      { result: "checkmate-816-grade-3-4-trae-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE } },
    ],
  },
  {
    id: "nsclc-perioperative-pembrolizumab-safety",
    statement: "In KEYNOTE-671, grade 3 to 5 treatment-related adverse events occurred in 179 of 396 participants given pembrolizumab and 151 of 399 given placebo across both treatment phases.",
    kind: "safety",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "adverse-event" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-671-grade-3-5-trae-2024", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_NOT_STATED } },
    ],
  },
  {
    id: "nsclc-perioperative-durvalumab-safety",
    statement: "In the first AEGEAN report, 42.4% of patients in the durvalumab group and 43.2% in the placebo group had adverse events of maximum grade 3 or 4.",
    kind: "safety",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "adverse-event" },
    intervention: ["durvalumab"],
    evidence: [
      { result: "aegean-max-grade-3-4-ae-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: "AEGEAN excluded documented EGFR or ALK alterations from efficacy analyses. The abstract gives no such restriction for safety." } },
    ],
  },
  {
    id: "nsclc-pcr-after-nivolumab-prognosis",
    statement: "After nivolumab with chemotherapy, a complete pathological response marked a very different outlook: 95.3% of those with one were alive at 5 years against 55.7% of those without, a comparison of people sorted by their own response.",
    kind: "prognosis",
    situation: RESECTABLE_BEFORE_TREATMENT,
    outcome: { endpoint: "overall-survival" },
    evidence: [
      { result: "checkmate-816-os-5y-by-pcr-nivolumab-arm-2025", direction: "supports", inference: "prognostic-association",
        applicability: { driverAlteration: DRIVER_NOT_STATED, lungStage: CM816_STAGE, analysis: "Exploratory; the groups are formed by response at surgery, after randomization." } },
    ],
  },
  {
    id: "nsclc-cisplatin-adjuvant-os",
    statement: "Cisplatin-based chemotherapy after resection lengthened overall survival in the LACE pooled analysis (hazard ratio 0.89, 95% CI 0.82 to 0.96), a 5-year absolute benefit of 5.4%, with the benefit in stage II (0.83) and III (0.83) and none shown in IA (1.40, 95% CI 0.95 to 2.06) or IB (0.93, 95% CI 0.78 to 1.10).",
    kind: "effect",
    situation: RESECTED_ANY_STAGE,
    outcome: { endpoint: "overall-survival" },
    intervention: ["cisplatin"],
    evidence: [
      { result: "lace-os-hr-all", direction: "supports", inference: "randomized-comparison", applicability: {} },
      ...(["ii", "iii", "ia", "ib"] as const).map(st => ({
        result: `lace-os-hr-stage-${st}`, direction: "supports" as const, inference: "randomized-subgroup" as const,
        applicability: {
          subgroup: "Stage was tested for trend across groups (P = .04) in a pooled analysis; the abstract does not call the stage groups prespecified.",
          ...(st === "ia" || st === "ib" ? { imprecise: "The interval includes no effect, which is the claim for this stage." } : {}),
        },
        overlapNote: "A stage group inside the pooled population.",
      })),
    ],
  },
];
