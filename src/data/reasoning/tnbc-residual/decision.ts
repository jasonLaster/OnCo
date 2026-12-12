import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { PCR_AFTER_IO, RESIDUAL_AFTER_IO, RESIDUAL_AFTER_IO_BRCA } from "./situations";

/**
 * Structured decision model for residual triple-negative breast cancer after neoadjuvant chemotherapy plus
 * pembrolizumab. Links every adjuvant option directly to its supporting, opposing, and absence claims so
 * clinicians and modellers can query the exact evidence standing and untested combinations.
 */
export const decisions: DecisionModelInput[] = [
  {
    id: "tnbc-residual-adjuvant-decision",
    title: "Adjuvant therapy for triple-negative breast cancer after neoadjuvant chemo-immunotherapy",
    situation: { ...RESIDUAL_AFTER_IO, pathologicResponse: [...(RESIDUAL_AFTER_IO.pathologicResponse ?? []), "pcr"] },
    options: [
      {
        id: "opt-tnbc-adjuvant-pembrolizumab",
        label: "Continue adjuvant pembrolizumab (KEYNOTE-522 schedule)",
        appliesTo: RESIDUAL_AFTER_IO,
        intervention: ["pembrolizumab"],
        argumentsFor: [
          { claim: "pembrolizumab-efs-rcb2", summary: "KEYNOTE-522 exploratory EFS advantage in RCB-II residual disease." },
          { claim: "kn522-quality-of-life", summary: "KEYNOTE-522 patient-reported outcomes: small adjuvant-phase differences, and no alpha assigned." },
        ],
        argumentsAgainst: [
          { claim: "pembrolizumab-no-signal-rcb3", summary: "No EFS separation seen in RCB-III residual disease in KEYNOTE-522." },
          { claim: "irae-rates-real-world", summary: "Real-world cohorts report immune-related events in 31% to 57.5% of patients and grade 3 or higher events in 13.6% to 26.1%." },
          { claim: "chronic-irae-melanoma", summary: "Melanoma data suggest lasting events are common after anti-PD-1 treatment; not measured in breast cancer." },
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
          { claim: "capecitabine-dfs-early-tnbc", summary: "Early triple-negative trials of capecitabine: SYSUCC-001 and CBCSG010 positive, GEICAM/CIBOMA not significant; none in residual disease after pembrolizumab." },
          { claim: "capecitabine-os-early-tnbc", summary: "Overall survival not significantly different in the two trials that report it; longer in the pooled analysis of all subtypes." },
        ],
        argumentsAgainst: [
          { claim: "capecitabine-toxicity-cbcsg010", summary: "CBCSG010: grade 3 or higher hand-foot syndrome and neutropenia with capecitabine given alongside chemotherapy." },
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
        uncertainties: [
          "no-rct-olaparib-vs-capecitabine-gbrca",
          "no-rct-olaparib-with-pembrolizumab",
          "no-rct-olaparib-after-neoadjuvant-io",
        ],
      },
      {
        id: "opt-tnbc-pcr-continue-adjuvant-pembrolizumab",
        label: "Continue adjuvant pembrolizumab after a complete response (KEYNOTE-522 schedule)",
        appliesTo: PCR_AFTER_IO,
        intervention: ["pembrolizumab"],
        argumentsFor: [
          { claim: "pembrolizumab-os-5y-whole-trial", summary: "KEYNOTE-522 overall survival benefit counted across everyone randomized; no figure for the complete-response group." },
        ],
        argumentsAgainst: [
          { claim: "pembrolizumab-efs-after-pcr", summary: "KEYNOTE-522: after a complete response, event-free survival was high in both arms and no difference was shown, in an exploratory group formed after randomization." },
          { claim: "irae-rates-real-world", summary: "Real-world immune-related adverse event rates, which continue into the adjuvant phase." },
          { claim: "chronic-irae-melanoma", summary: "Lasting events after adjuvant anti-PD-1, from melanoma." },
        ],
        uncertainties: ["no-rct-stopping-pembrolizumab-after-pcr"],
      },
      {
        id: "opt-tnbc-pcr-observe-after-neoadjuvant-chemo-immunotherapy",
        label: "Stop pembrolizumab after surgery and observe after a complete response",
        appliesTo: PCR_AFTER_IO,
        intervention: [{ kind: "observation", id: "observation-after-complete-response" }],
        argumentsFor: [
          { claim: "geparnuevo-neoadjuvant-only-after-pcr", summary: "GeparNuevo: patients with a complete response who had durvalumab only before surgery had a high 3-year invasive disease-free survival." },
          { claim: "geparnuevo-neoadjuvant-only-survival", summary: "GeparNuevo: survival was longer with neoadjuvant-only durvalumab, in a small phase II trial." },
        ],
        argumentsAgainst: [
          { claim: "pembrolizumab-os-5y-whole-trial", summary: "The whole-trial survival benefit was seen with the adjuvant phase included; it was not separated from the neoadjuvant phase." },
        ],
        uncertainties: ["no-rct-stopping-pembrolizumab-after-pcr"],
      },
    ],
  },
];
