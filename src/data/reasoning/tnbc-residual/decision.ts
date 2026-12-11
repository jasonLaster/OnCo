import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { RESIDUAL_AFTER_IO, RESIDUAL_AFTER_IO_BRCA } from "./situations";

/**
 * Structured decision model for residual triple-negative breast cancer after neoadjuvant chemotherapy plus
 * pembrolizumab. Links every adjuvant option directly to its supporting, opposing, and absence claims so
 * clinicians and modellers can query the exact evidence standing and untested combinations.
 */
export const decisions: DecisionModelInput[] = [
  {
    id: "tnbc-residual-adjuvant-decision",
    title: "Adjuvant therapy for residual triple-negative breast cancer after chemo-immunotherapy",
    situation: RESIDUAL_AFTER_IO,
    options: [
      {
        id: "opt-tnbc-adjuvant-pembrolizumab",
        label: "Continue adjuvant pembrolizumab (KEYNOTE-522 schedule)",
        appliesTo: RESIDUAL_AFTER_IO,
        intervention: ["pembrolizumab"],
        argumentsFor: [
          { claim: "pembrolizumab-efs-rcb2", summary: "KEYNOTE-522 exploratory EFS advantage in RCB-II residual disease." },
        ],
        argumentsAgainst: [
          { claim: "pembrolizumab-no-signal-rcb3", summary: "No EFS separation seen in RCB-III residual disease in KEYNOTE-522." },
        ],
        uncertainties: ["no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io"],
      },
      {
        id: "opt-tnbc-adjuvant-capecitabine",
        label: "Add adjuvant capecitabine",
        appliesTo: RESIDUAL_AFTER_IO,
        intervention: ["capecitabine"],
        argumentsFor: [
          { claim: "capecitabine-dfs-residual-tnbc-without-io", summary: "CREATE-X and meta-analysis DFS benefit in chemo-only residual TNBC." },
          { claim: "capecitabine-os-residual-tnbc-without-io", summary: "CREATE-X OS benefit in chemo-only residual TNBC." },
          { claim: "capecitabine-effect-carries-over-after-io", summary: "Translation claim carrying capecitabine's effect into the post-pembrolizumab era." },
        ],
        argumentsAgainst: [
          { claim: "capecitabine-plus-pembrolizumab-toxicity", summary: "Combined toxicity of concurrent capecitabine and pembrolizumab." },
          { claim: "capecitabine-benefit-non-basal", summary: "Subgroup conflict over basal vs non-basal capecitabine benefit." },
        ],
        uncertainties: ["no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"],
      },
      {
        id: "opt-tnbc-adjuvant-olaparib",
        label: "Adjuvant olaparib (germline BRCA1/2 pathogenic variant)",
        appliesTo: RESIDUAL_AFTER_IO_BRCA,
        intervention: ["olaparib"],
        argumentsFor: [
          { claim: "olaparib-idfs-gbrca-residual-without-io", summary: "OlympiA IDFS benefit in germline BRCA residual TNBC." },
          { claim: "olaparib-os-gbrca-residual-without-io", summary: "OlympiA OS benefit across trial and post-neoadjuvant subgroup." },
          { claim: "olaparib-effect-carries-over-after-io", summary: "Translation claim carrying olaparib's effect after neoadjuvant immunotherapy." },
        ],
        argumentsAgainst: [
          { claim: "olaparib-with-radiotherapy-skin", summary: "Skin and mucosal toxicity when combined with radiotherapy." },
        ],
        uncertainties: ["no-reported-rct-adjuvant-adc-in-residual-tnbc"],
      },
    ],
  },
];
