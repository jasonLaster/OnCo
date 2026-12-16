import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { BREAST_RT } from "../breast-radiotherapy/situations";
import { PCR_AFTER_IO, RESIDUAL_AFTER_IO, RESIDUAL_AFTER_IO_BRCA, RESIDUAL_WITHOUT_IO, RESIDUAL_WITHOUT_IO_BRCA, STAGE_II_III_TNBC } from "./situations";

/**
 * Structured decision model for triple-negative breast cancer after neoadjuvant chemotherapy, with or without
 * pembrolizumab. Links every adjuvant option directly to its supporting, opposing, and absence claims so
 * clinicians and modellers can query the exact evidence standing and untested combinations.
 *
 * The pembrolizumab, radiotherapy-timing and ctDNA options stay scoped to neoadjuvant immunotherapy. Capecitabine and
 * olaparib also apply where the course before surgery was chemotherapy alone: that is the population CREATE-X and
 * OlympiA randomized, and the hand-written decision aid (tnbc-after-chemotherapy) shows both cards whatever its
 * pembrolizumab answer.
 */
export const decisions: DecisionModelInput[] = [
  {
    id: "tnbc-residual-adjuvant-decision",
    title: "Adjuvant therapy for triple-negative breast cancer after neoadjuvant chemo-immunotherapy",
    situation: { ...RESIDUAL_AFTER_IO, pathologicResponse: [...(RESIDUAL_AFTER_IO.pathologicResponse ?? []), "pcr"], neoadjuvantImmunotherapy: ["given", "not-given"] },
    options: [
      {
        id: "opt-tnbc-adjuvant-pembrolizumab",
        label: "Continue adjuvant pembrolizumab (KEYNOTE-522 schedule)",
        appliesTo: RESIDUAL_AFTER_IO,
        intervention: ["pembrolizumab"], conflictsWith: ["opt-tnbc-residual-stop-pembrolizumab"],
        argumentsFor: [
          { claim: "pembrolizumab-efs-rcb2", summary: "KEYNOTE-522 exploratory EFS advantage in RCB-II residual disease." },
          { claim: "kn522-quality-of-life", summary: "KEYNOTE-522 patient-reported outcomes: small adjuvant-phase differences, and no alpha assigned." },
        ],
        argumentsAgainst: [
          { claim: "pembrolizumab-no-signal-rcb3", summary: "No EFS separation seen in RCB-III residual disease in KEYNOTE-522." },
          { claim: "irae-rates-real-world", summary: "Real-world cohorts report immune-related events in 31% to 57.5% of patients and grade 3 or higher events in 13.6% to 26.1%." },
          { claim: "chronic-irae-melanoma", summary: "Melanoma data suggest lasting events are common after anti-PD-1 treatment; not measured in breast cancer." },
        ],
        uncertainties: ["no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io", "no-reported-rct-stop-pembrolizumab-after-persistent-irae"],
      },
      {
        id: "opt-tnbc-adjuvant-capecitabine",
        label: "Add adjuvant capecitabine",
        // These strata inform the discussion. Subtyping and nodal status are optional,
        // and none of the strata establishes a predictive treatment interaction.
        appliesTo: [
          { ...RESIDUAL_AFTER_IO, intrinsicSubtype: ["basal"] },
          { ...RESIDUAL_AFTER_IO, intrinsicSubtype: ["non-basal"] },
          { ...RESIDUAL_AFTER_IO, residualNodes: ["ypn0"] },
          { ...RESIDUAL_AFTER_IO, residualNodes: ["ypn-positive"] },
          { ...RESIDUAL_AFTER_IO, pathologicResponse: ["rcb-i"] },
          { ...RESIDUAL_AFTER_IO, pathologicResponse: ["rcb-ii"] },
          { ...RESIDUAL_AFTER_IO, pathologicResponse: ["rcb-iii"] },
          { ...RESIDUAL_AFTER_IO, pathologicResponse: ["residual-class-not-stated"] },
          // The decision aid can report RCB-II or III together without a subtype or node result.
          RESIDUAL_AFTER_IO,
          // CREATE-X's own population: residual disease after neoadjuvant chemotherapy without immunotherapy.
          RESIDUAL_WITHOUT_IO,
        ],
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
          { claim: "capecitabine-benefit-non-basal", summary: "Studies disagree on whether basal subtype predicts benefit." },
          { claim: "capecitabine-association-by-lvi-rcb3-risk", summary: "An observational study grouped patients by residual burden and lymphovascular invasion. It cannot establish who benefits after immunotherapy." },
          { claim: "report-bre-residual-os", summary: "In BRE12-158, non-randomised receipt of capecitabine had an inconclusive survival interval that included no difference." },
          { claim: "report-tavares-2026-os-hr-capecitabine", summary: "In the retrospective cohort after neoadjuvant chemotherapy, non-randomised capecitabine assignment cannot establish a causal survival gain." },
        ],
        uncertainties: ["no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab"],
      },
      {
        id: "opt-tnbc-adjuvant-olaparib",
        label: "Adjuvant olaparib (pathogenic or likely pathogenic germline BRCA1/2 variant)",
        // OlympiA enrolled before neoadjuvant immunotherapy was standard, so its own population is the second branch.
        appliesTo: [RESIDUAL_AFTER_IO_BRCA, RESIDUAL_WITHOUT_IO_BRCA],
        intervention: ["olaparib"],
        argumentsFor: [
          { claim: "olaparib-idfs-gbrca-residual-without-io", summary: "OlympiA IDFS benefit in pathogenic or likely pathogenic germline BRCA1/2 residual TNBC." },
          { claim: "olaparib-os-gbrca-residual-without-io", summary: "OlympiA whole-trial OS benefit (HR 0.72); exploratory post-neoadjuvant subgroup interval includes no effect (HR 0.774, 95% CI 0.571 to 1.045)." },
          { claim: "olaparib-effect-carries-over-after-io", summary: "Translation claim extrapolating OlympiA's effect after neoadjuvant immunotherapy." },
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
        id: "opt-tnbc-adjuvant-radiotherapy",
        label: "Review the timing of postoperative radiotherapy if indicated by surgery and nodal findings",
        appliesTo: RESIDUAL_AFTER_IO,
        intervention: [BREAST_RT],
        argumentsFor: [
          { claim: "bsurg-whole", summary: "The NICE advice on whole-breast radiotherapy applies after breast conservation with clear margins. After mastectomy the team assesses the need for radiotherapy separately.",
            scopeNote: { record: "nice-ng101-2025-04", branch: 0, dimension: "breastProcedure", option: "any", detected: ["conservation"] } },
          { claim: "axrt-high-pmrt", summary: "After mastectomy, initial locally advanced disease or residual nodal metastases support irradiation." },
        ],
        argumentsAgainst: [
          { claim: "brt-pembro", summary: "A retrospective series observed more mild dermatitis with concurrent pembrolizumab than with radiotherapy alone." },
          { claim: "capecitabine-with-radiotherapy", summary: "Severe dermatitis occurred with concurrent capecitabine. The cohorts cannot establish the better schedule." },
          { claim: "olaparib-with-radiotherapy-skin", summary: "Adding olaparib increased severe dermatitis in a trial in inflammatory breast cancer. Its rates may differ in other settings." },
        ],
        uncertainties: ["brt-no-randomized-timing-pembrolizumab", "brt-no-randomized-timing-capecitabine", "brt-no-randomized-timing-olaparib"],
      },
      {
        id: "opt-tnbc-ctdna-detected",
        label: "Review surveillance and research on ctDNA-guided treatment escalation after detection",
        appliesTo: { ...RESIDUAL_AFTER_IO, ctdna: ["detected"] },
        intervention: [{ kind: "strategy", id: "ctdna-guided-escalation" }],
        argumentsFor: [
          { claim: "ctdna-prognosis-bre12-158", summary: "Detection after surgery was associated with a higher risk of distant recurrence or death." },
        ],
        argumentsAgainst: [
          { claim: "ctdna-triggered-pembrolizumab-c-trak-tn", summary: "In c-TRAK TN many patients already had metastases on imaging at detection. The trial did not establish clinical benefit from acting on the blood test." },
        ],
        uncertainties: ["wave10h-tnbc-positive-ctdna-survival-search"],
      },
      {
        id: "opt-tnbc-residual-stop-pembrolizumab",
        label: "Discuss whether to stop pembrolizumab after surgery for toxicity despite residual disease",
        appliesTo: RESIDUAL_AFTER_IO,
        intervention: [{ kind: "strategy", id: "stop-adjuvant-pembrolizumab" }],
        conflictsWith: ["opt-tnbc-adjuvant-pembrolizumab"],
        argumentsFor: [
          { claim: "irae-rates-real-world", summary: "Immune side effects can arise during postoperative treatment." },
        ],
        argumentsAgainst: [
          { claim: "pembrolizumab-os-5y-whole-trial", summary: "The regimen that improved overall survival included postoperative treatment. The trial did not test stopping at surgery." },
        ],
        uncertainties: ["no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io", "no-reported-rct-stop-pembrolizumab-after-persistent-irae"],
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
  {
    id: "tnbc-neoadjuvant-backbone-decision",
    title: "Chemotherapy with pembrolizumab before surgery for stage II or III triple-negative breast cancer",
    situation: STAGE_II_III_TNBC,
    options: [
      {
        id: "opt-tnbc-neoadjuvant-anthracycline",
        label: "Pembrolizumab with paclitaxel and carboplatin followed by doxorubicin and cyclophosphamide",
        appliesTo: STAGE_II_III_TNBC,
        intervention: ["pembrolizumab", "paclitaxel", "carboplatin", "doxorubicin", "cyclophosphamide"],
        conflictsWith: ["opt-tnbc-neoadjuvant-neopact"],
        argumentsFor: [
          { claim: "pembrolizumab-os-5y-whole-trial", summary: "KEYNOTE-522 showed a survival benefit for adding pembrolizumab before and after surgery." },
          { claim: "carboplatin-raises-pcr", summary: "BrighTNess supports a higher complete response rate with carboplatin in a regimen without immunotherapy." },
        ],
        argumentsAgainst: [
          { claim: "kn522-fatal-sepsis-with-mi", summary: "The label reports a fatal case of sepsis with a heart attack. It does not tell us how much the anthracycline contributed." },
          { claim: "carboplatin-efs-brightness", summary: "The event-free survival comparison for carboplatin alone in BrighTNess was post hoc." },
          { claim: "geparsixto-carboplatin-os", summary: "In GeparSixto, which used a different chemotherapy regimen, adding carboplatin did not show a statistically significant overall survival benefit." },
          { claim: "p76-na-os", summary: "In NACATRINE, adding carboplatin did not show a statistically significant overall survival benefit." },
        ],
      },
      {
        id: "opt-tnbc-neoadjuvant-neopact",
        label: "Discuss anthracycline-sparing docetaxel and carboplatin with pembrolizumab",
        appliesTo: STAGE_II_III_TNBC,
        intervention: ["pembrolizumab", "docetaxel", "carboplatin"],
        conflictsWith: ["opt-tnbc-neoadjuvant-anthracycline"],
        argumentsFor: [
          { claim: "neopact-anthracycline-free", summary: "NeoPACT observed complete responses with this regimen." },
        ],
        argumentsAgainst: [
          { claim: "neopact-death-after-mi", summary: "A patient died after a second heart attack. NeoPACT had no comparison group to show whether this regimen is safer for the heart." },
          { claim: "pembrolizumab-os-5y-whole-trial", summary: "KEYNOTE-522 established its survival benefit with an anthracycline-containing backbone." },
        ],
        uncertainties: ["no-rct-anthracycline-free-pembrolizumab"],
      },
    ],
  },
];
