import type { ClaimInput } from "@/lib/reasoning/argument";
import { ALK_RESECTED, EGFR_AFTER_CHEMO, EGFR_RESECTED, EGFR_RESECTED_II_IIIA, EGFR_WITHOUT_CHEMO } from "./situations";

/**
 * What ADAURA and ALINA say about a targeted drug after surgery. ADAURA reported disease-free survival first (2020),
 * updated it (2022 cutoff), then reported overall survival at the planned final analysis (2023) and again in a post hoc
 * eight-year update (2026). Each later cut names the earlier in `supersedes`; the claims cite the latest and keep the
 * planned analysis beside it, because the latest is post hoc and incompletely followed.
 */
const UPDATE_EXPLORATORY = "The 2022-cutoff update is described by its authors as exploratory: no further formal testing was planned after the primary analysis.";
const ADAURA_STAGE = "Stage was known before randomization. The stage II to IIIA group excludes stage IB and overlaps with the overall trial population. These results cannot establish a difference in benefit by stage.";
const POST_HOC_FOLLOW_UP = "Post hoc: 431 of 558 survivors at the planned final analysis were followed further; the other 127 stay censored at the 2023 cutoff.";

export const targetedClaims: ClaimInput[] = [
  {
    id: "nsclc-osimertinib-dfs-egfr",
    statement: "After resection of EGFR-mutated stage IB to IIIA disease, three years of osimertinib lengthened disease-free survival against placebo (hazard ratio 0.27, 95% CI 0.21 to 0.34; 73% against 38% disease-free at 4 years), an effect first reported as 0.20 at the primary analysis.",
    kind: "effect",
    situation: EGFR_RESECTED,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["osimertinib"],
    evidence: [
      { result: "adaura-dfs-hr-itt-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { analysis: UPDATE_EXPLORATORY } },
      { result: "adaura-dfs-4y-itt-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { analysis: UPDATE_EXPLORATORY },
        overlapNote: "The landmark rates behind the same hazard ratio, cited for the absolute difference." },
      { result: "adaura-dfs-hr-itt-2020", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "The 2020 estimate (0.20) is replaced by the 2022-cutoff estimate (0.27) the claim states first; cited to show how far the effect moved with longer follow-up." },
        overlapNote: "The same patients two years earlier: not a second trial." },
    ],
  },
  {
    id: "nsclc-osimertinib-dfs-by-stage",
    statement: "Osimertinib lengthened disease-free survival at each seventh-edition stage, with the largest absolute difference in IIIA: at 48 months 80% against 59% in IB (hazard ratio 0.41), 74% against 42% in II (0.34) and 65% against 14% in IIIA (0.20).",
    kind: "effect",
    situation: EGFR_RESECTED,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["osimertinib"],
    evidence: [
      ...(["ib", "ii", "iiia"] as const).flatMap(st => [
        { result: `adaura-dfs-hr-stage-${st}-2022`, direction: "supports" as const, inference: "randomized-subgroup" as const,
          applicability: { analysis: UPDATE_EXPLORATORY, subgroup: "Stage was a stratification factor at randomization; the paper reports the by-stage estimates from a Cox model with a treatment-by-subgroup term and does not call them prespecified." } },
        { result: `adaura-dfs-48m-stage-${st}-2022`, direction: "supports" as const, inference: "randomized-subgroup" as const,
          applicability: { analysis: UPDATE_EXPLORATORY, subgroup: "As the stage hazard ratio: a stratification factor, not stated as a prespecified analysis." },
          overlapNote: "The landmark rates behind the same stage's hazard ratio." },
      ]),
    ],
  },
  {
    id: "nsclc-osimertinib-os-egfr",
    statement: "Osimertinib lengthened overall survival after resection of EGFR-mutated stage IB to IIIA disease: at the planned final analysis 88% against 78% were alive at 5 years (hazard ratio 0.49, 95.03% CI 0.34 to 0.70), and in a post hoc update 79% against 64% at 8 years (hazard ratio 0.52, 95% CI 0.39 to 0.71). In the update, survival favoured osimertinib in the Ex19del subgroup (hazard ratio 0.45, 95% CI 0.29 to 0.68), while the benefit for L858R remained uncertain. This alone does not establish a difference between mutations.",
    kind: "effect",
    situation: EGFR_RESECTED,
    outcome: { endpoint: "overall-survival" },
    intervention: ["osimertinib"],
    evidence: [
      { result: "adaura-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { analysis: POST_HOC_FOLLOW_UP } },
      { result: "adaura-os-8y-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { analysis: POST_HOC_FOLLOW_UP }, overlapNote: "The landmark rates behind the 2026 hazard ratio." },
      { result: "adaura-os-hr-itt-2023", direction: "supports", inference: "randomized-comparison",
        applicability: { superseded: "Replaced by the 2026 cut, which is post hoc; the 2023 estimate is the planned final analysis and the one the trial was tested on, so the claim states both." },
        overlapNote: "The planned final analysis of the same patients." },
      { result: "adaura-os-5y-itt-2023", direction: "supports", inference: "randomized-comparison",
        applicability: {}, overlapNote: "The 5-year rates of the planned final analysis." },
      { result: "adaura-os-hr-ex19del-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { analysis: POST_HOC_FOLLOW_UP, subgroup: "The report does not say whether the comparison by EGFR mutation was planned." },
        overlapNote: "The Ex19del subgroup is part of the overall ADAURA population. Its estimate describes survival for this mutation alone." },
      { result: "adaura-os-hr-l858r-2026", direction: "disputes", inference: "randomized-subgroup",
        applicability: { analysis: POST_HOC_FOLLOW_UP, subgroup: "The report does not say whether the comparison by EGFR mutation was planned." },
        overlapNote: "The L858R subgroup contributes to the overall ADAURA result. Its own survival interval includes no effect, so the benefit for this mutation remains uncertain." },
    ],
  },
  {
    id: "nsclc-osimertinib-os-egfr-stage-ii-iiia",
    statement: "In stage II to IIIA, the population ADAURA was designed around, 5-year overall survival was 85% with osimertinib and 73% with placebo (hazard ratio 0.49, 95.03% CI 0.33 to 0.73); the post hoc update gives 74% against 58% at 8 years (hazard ratio 0.53, 95% CI 0.38 to 0.75).",
    kind: "effect",
    situation: EGFR_RESECTED_II_IIIA,
    outcome: { endpoint: "overall-survival" },
    intervention: ["osimertinib"],
    evidence: [
      { result: "adaura-os-hr-stage-ii-iiia-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: ADAURA_STAGE, analysis: POST_HOC_FOLLOW_UP } },
      { result: "adaura-os-8y-stage-ii-iiia-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: ADAURA_STAGE, analysis: POST_HOC_FOLLOW_UP }, overlapNote: "The landmark rates behind the 2026 hazard ratio." },
      { result: "adaura-os-hr-stage-ii-iiia-2023", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: ADAURA_STAGE, superseded: "Replaced by the post hoc 2026 cut; kept as the planned final analysis." },
        overlapNote: "The planned final analysis of the same patients." },
      { result: "adaura-os-5y-stage-ii-iiia-2023", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: ADAURA_STAGE }, overlapNote: "The 5-year rates of the planned final analysis." },
    ],
  },
  {
    id: "nsclc-osimertinib-dfs-after-chemotherapy",
    statement: "For EGFR-mutated disease where adjuvant chemotherapy was given before randomization, osimertinib lengthened disease-free survival against placebo (hazard ratio 0.16, 95% CI 0.10 to 0.26), adding to chemotherapy rather than replacing it.",
    kind: "effect",
    situation: EGFR_AFTER_CHEMO,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["osimertinib"],
    evidence: [
      { result: "adaura-dfs-hr-with-adjuvant-chemo", direction: "supports", inference: "randomized-subgroup",
        applicability: {} },
    ],
  },
  {
    id: "nsclc-osimertinib-dfs-without-chemotherapy",
    statement: "For EGFR-mutated disease where adjuvant chemotherapy was not given, osimertinib still lengthened disease-free survival against placebo (hazard ratio 0.23, 95% CI 0.13 to 0.40), but against placebo, not against chemotherapy: no trial has compared osimertinib alone with chemotherapy after surgery.",
    kind: "effect",
    situation: EGFR_WITHOUT_CHEMO,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["osimertinib"],
    evidence: [
      { result: "adaura-dfs-hr-without-adjuvant-chemo", direction: "supports", inference: "randomized-subgroup",
        applicability: {} },
    ],
  },
  {
    id: "nsclc-osimertinib-os-l858r-uncertain",
    statement: "For people with EGFR L858R, the post hoc ADAURA analysis left the overall survival benefit of osimertinib uncertain (hazard ratio 0.72, 95% CI 0.46 to 1.11).",
    kind: "effect",
    situation: EGFR_RESECTED,
    outcome: { endpoint: "overall-survival" },
    intervention: ["osimertinib"],
    evidence: [
      { result: "adaura-os-hr-l858r-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { analysis: POST_HOC_FOLLOW_UP, subgroup: "Mutation type was a stratification factor; the 2026 paper does not say the comparison by mutation was planned.",
          imprecise: "The interval includes no effect: the claim is that the effect is uncertain, not absent." } },
    ],
  },
  {
    id: "nsclc-osimertinib-safety-update",
    statement: "ADAURA reported a safety profile consistent with its primary analysis, with one new serious event since the previous cutoff, a case of coronavirus pneumonia judged unrelated to treatment.",
    kind: "safety",
    situation: EGFR_RESECTED,
    outcome: { endpoint: "adverse-event" },
    intervention: ["osimertinib"],
    evidence: [
      { result: "adaura-new-serious-ae-2023", direction: "supports", inference: "rate-description",
        applicability: { intervention: "The abstract does not identify the treatment arm. This update gives neither the cumulative incidence nor a comparison of toxicity with placebo." } },
    ],
  },
  {
    id: "nsclc-alectinib-dfs-alk",
    statement: "After resection of ALK-positive stage IB to IIIA disease, two years of alectinib lengthened disease-free survival against four cycles of platinum-based chemotherapy (hazard ratio 0.24, 95% CI 0.13 to 0.43; 93.6% against 63.7% disease-free at 2 years), with overall survival data immature.",
    kind: "effect",
    situation: ALK_RESECTED,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["alectinib"],
    evidence: [
      { result: "alina-dfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: {} },
      { result: "alina-dfs-2y-itt", direction: "supports", inference: "randomized-comparison", applicability: {},
        overlapNote: "The landmark rates behind the same hazard ratio." },
      { result: "alina-dfs-hr-stage-ii-iiia", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "Stage was known before randomization. ALINA tested disease-free survival first in stage II or IIIA. This estimate alone cannot tell us the benefit in stage IB." },
        overlapNote: "The first population in the hierarchical test, inside the intention-to-treat population: the same result for most of the same people." },
    ],
  },
  {
    id: "nsclc-alectinib-discontinuation",
    statement: "In ALINA, 5% of patients receiving alectinib and 13% receiving chemotherapy stopped treatment because of adverse events.",
    kind: "safety",
    situation: ALK_RESECTED,
    outcome: { endpoint: "treatment-discontinuation" },
    intervention: ["alectinib"],
    // The safety publication is cited in the ALINA search but has no paper record in the corpus.
    evidence: [
      { quote: { label: "ALINA safety and quality-of-life report (PMID 42636834), abstract", url: "https://europepmc.org/article/MED/42636834",
          text: "There were fewer discontinuations due to adverse events with alectinib (seven [5%]) versus chemotherapy (15 [13%]).",
          checkedOn: "2026-12-11" },
        direction: "supports", inference: "rate-description" },
    ],
  },
];

