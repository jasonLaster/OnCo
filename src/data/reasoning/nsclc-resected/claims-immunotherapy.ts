import type { ClaimInput } from "@/lib/reasoning/argument";
import { NO_DRIVER_AFTER_CHEMO, NO_DRIVER_II_IIIA_PDL1_1, NO_DRIVER_II_IIIA_PDL1_50, NO_DRIVER_WITHOUT_CHEMO } from "./situations";

/**
 * Checkpoint antibodies after resection and adjuvant chemotherapy. IMpower010 is the case the argument graph was built
 * for: its disease-free survival in the whole trial crossed significance at the interim analysis (p=0.040) and did not
 * at the final one (P = .07), and overall survival has not separated except in PD-L1 50% or more. PEARLS found the
 * opposite PD-L1 pattern for disease-free survival. ANVIL, a third trial, found no effect.
 */
const DRIVER_OPEN = "IMpower010 did not exclude EGFR or ALK disease in this population; the paper read does not give how many had either.";
const PEARLS_DRIVER = "PEARLS did not restrict by EGFR or ALK in the abstract read.";
const FINAL_DFS = "The 2025 report is the final disease-free survival analysis (January 2024 cutoff), which replaces the 2021 interim estimate.";

export const immunotherapyClaims: ClaimInput[] = [
  {
    id: "nsclc-atezolizumab-dfs-pdl1-1",
    statement: "After resection and adjuvant chemotherapy for stage II to IIIA disease with PD-L1 on 1% or more of tumour cells, a year of atezolizumab lengthened disease-free survival against best supportive care at the final analysis (hazard ratio 0.70, 95% CI 0.55 to 0.91), slightly less than the interim 0.66.",
    kind: "effect",
    situation: NO_DRIVER_II_IIIA_PDL1_1,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["atezolizumab"],
    evidence: [
      { result: "impower010-dfs-hr-stage-ii-iiia-pdl1-1-2025", direction: "supports", inference: "randomized-subgroup",
        applicability: { driverAlteration: DRIVER_OPEN, analysis: FINAL_DFS } },
      { result: "impower010-dfs-hr-stage-ii-iiia-pdl1-1-2021", direction: "supports", inference: "randomized-subgroup",
        applicability: { driverAlteration: DRIVER_OPEN, superseded: FINAL_DFS,
          immature: "The interim disease-free survival analysis, at a median follow-up of 32.2 months." },
        overlapNote: "The interim estimate for the same patients, kept to show the effect held at the final analysis." },
    ],
  },
  {
    id: "nsclc-atezolizumab-dfs-all-comers-lost-significance",
    statement: "Across IMpower010's whole population (stage IB to IIIA, any PD-L1), atezolizumab's disease-free survival benefit at the interim analysis (hazard ratio 0.81, p=0.040) did not hold at the final analysis (hazard ratio 0.85, 95% CI 0.71 to 1.01; P = .07).",
    kind: "effect",
    situation: NO_DRIVER_AFTER_CHEMO,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["atezolizumab"],
    evidence: [
      { result: "impower010-dfs-hr-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_OPEN, imprecise: "The claim is that significance was lost: the interval crossing 1 is the finding.", analysis: FINAL_DFS } },
      { result: "impower010-dfs-hr-itt-2021", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_OPEN, superseded: "The interim estimate the claim contrasts with the final one.", immature: "Interim analysis." },
        overlapNote: "The same patients at the interim analysis; the claim is about the change between cuts." },
    ],
  },
  {
    id: "nsclc-atezolizumab-os-not-shown",
    statement: "Atezolizumab has not lengthened overall survival in IMpower010's whole population (hazard ratio 0.97, 95% CI 0.78 to 1.22) or in stage II to IIIA with PD-L1 1% or more (hazard ratio 0.77, 95% CI 0.56 to 1.06) at the second interim analysis.",
    kind: "effect",
    situation: NO_DRIVER_AFTER_CHEMO,
    outcome: { endpoint: "overall-survival" },
    intervention: ["atezolizumab"],
    evidence: [
      { result: "impower010-os-hr-itt-2025", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: DRIVER_OPEN, imprecise: "The interval includes no effect, which is the claim.", immature: "Second interim analysis of overall survival; a later analysis may differ." } },
      { result: "impower010-os-hr-stage-ii-iiia-pdl1-1-2025", direction: "supports", inference: "randomized-subgroup",
        applicability: { driverAlteration: DRIVER_OPEN, imprecise: "The interval includes no effect, which is the claim.", immature: "Second interim analysis of overall survival." },
        overlapNote: "A subgroup inside the whole-trial estimate." },
    ],
  },
  {
    id: "nsclc-atezolizumab-os-pdl1-50",
    statement: "In stage II to IIIA disease with PD-L1 on 50% or more of tumour cells and no EGFR or ALK alteration, atezolizumab after chemotherapy was associated with longer overall survival (unstratified hazard ratio 0.44, 95% CI 0.26 to 0.74) and disease-free survival (0.49, 95% CI 0.32 to 0.75), in a group of 209 not formed for a test.",
    kind: "effect",
    situation: NO_DRIVER_II_IIIA_PDL1_50,
    outcome: { endpoint: "overall-survival" },
    intervention: ["atezolizumab"],
    evidence: [
      { result: "impower010-os-hr-stage-ii-iiia-pdl1-50-no-egfr-alk-2025", direction: "supports", inference: "randomized-subgroup",
        applicability: { subgroup: "Not stated as prespecified; the PD-L1 50% or more analyses were exploratory at the first overall survival report.", immature: "Second interim analysis of overall survival." } },
      { result: "impower010-dfs-hr-stage-ii-iiia-pdl1-50-no-egfr-alk-2025", direction: "supports", inference: "randomized-subgroup",
        applicability: { endpoint: "Disease-free survival in the same group, cited for the second figure.", subgroup: "Not stated as prespecified." },
        overlapNote: "The same 209 patients' disease-free survival." },
      { result: "impower010-os-hr-stage-ii-iiia-pdl1-50-2025", direction: "supports", inference: "randomized-subgroup",
        applicability: { driverAlteration: "Includes the patients with EGFR or ALK alterations that the claim's group leaves out (229 against 209).",
          subgroup: "Not stated as prespecified.", immature: "Second interim analysis of overall survival." },
        overlapNote: "The same group before EGFR and ALK disease was removed." },
    ],
  },
  {
    id: "nsclc-pembrolizumab-adjuvant-dfs",
    statement: "In PEARLS, a year of adjuvant pembrolizumab lengthened disease-free survival against placebo across stage IB to IIIA (hazard ratio 0.76, 95% CI 0.63 to 0.91; median 53.6 against 42.0 months) but not significantly in PD-L1 50% or more (0.82, 95% CI 0.57 to 1.18), the reverse of IMpower010's pattern.",
    kind: "effect",
    situation: NO_DRIVER_AFTER_CHEMO,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["pembrolizumab"],
    evidence: [
      { result: "keynote-091-dfs-hr-itt-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: PEARLS_DRIVER, adjuvantChemotherapy: "Adjuvant chemotherapy was optional; the US label gives 1010 of 1177 as having had it.",
          immature: "Second interim analysis; no later disease-free survival paper was found." } },
      { result: "keynote-091-dfs-median-itt-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: PEARLS_DRIVER, adjuvantChemotherapy: "Optional, as for the hazard ratio.", immature: "Second interim analysis." },
        overlapNote: "The medians behind the same hazard ratio." },
      { result: "keynote-091-dfs-hr-tps-50-2022", direction: "supports", inference: "randomized-subgroup",
        applicability: { driverAlteration: PEARLS_DRIVER, adjuvantChemotherapy: "Optional.",
          imprecise: "The interval includes no effect: this is the 'not significantly' part of the claim.", immature: "Second interim analysis." },
        overlapNote: "A dual-primary subgroup inside the same trial." },
    ],
  },
  {
    id: "nsclc-pembrolizumab-adjuvant-after-chemotherapy",
    statement: "The US label confines adjuvant pembrolizumab to people who have had adjuvant platinum-based chemotherapy: in the 1010 PEARLS patients who had it, the disease-free survival hazard ratio was 0.73 (0.60, 0.89).",
    kind: "practice",
    situation: NO_DRIVER_AFTER_CHEMO,
    intervention: ["pembrolizumab"],
    evidence: [
      { quote: { label: "KEYTRUDA US prescribing information, section 14 (DailyMed, effective 16 October 2026)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287",
          text: "Table 76: Efficacy Results in KEYNOTE-091 for Patients Who Received Adjuvant Chemotherapy Endpoint KEYTRUDA 200 mg every 3 weeks n=506 Placebo n=504 NR = not reached DFS Number (%) of patients with event 177 (35%) 231 (46%) Median in months (95% CI) 58.7 (39.2, NR) 34.9 (28.6, NR) Hazard ratio Based on the unstratified univariate Cox regression model (95% CI) 0.73 (0.60, 0.89)",
          checkedOn: "2026-12-11" },
        direction: "supports", inference: "regulatory" },
      { quote: { label: "KEYTRUDA US prescribing information, section 14 (DailyMed, effective 16 October 2026)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287",
          text: "Of 1177 patients randomized, 1010 (86%) received adjuvant platinum-based chemotherapy following resection.", checkedOn: "2026-12-11" },
        direction: "supports", inference: "regulatory" },
    ],
  },
  {
    id: "nsclc-pembrolizumab-adjuvant-without-chemotherapy",
    statement: "Without adjuvant chemotherapy, PEARLS showed no disease-free survival benefit from pembrolizumab: in 167 patients the hazard ratio was 1.25 (95% CI: 0.76, 2.05), an exploratory subgroup.",
    kind: "practice",
    situation: NO_DRIVER_WITHOUT_CHEMO,
    intervention: ["pembrolizumab"],
    evidence: [
      { quote: { label: "KEYTRUDA US prescribing information, section 14 (DailyMed, effective 16 October 2026)", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9333c79b-d487-4538-a9f0-71b91a02b287",
          text: "In an exploratory subgroup analysis of the 167 patients (14%) who did not receive adjuvant chemotherapy, the DFS HR was 1.25 (95% CI: 0.76, 2.05). OS results were not mature with only 42% of pre-specified OS events in the overall population.",
          checkedOn: "2026-12-11" },
        direction: "supports", inference: "regulatory" },
    ],
  },
  {
    id: "nsclc-adjuvant-nivolumab-no-dfs-benefit",
    statement: "A third adjuvant checkpoint trial, ANVIL, found no disease-free survival benefit from a year of nivolumab after resection and planned adjuvant therapy in disease without sensitizing EGFR or ALK variants (hazard ratio 0.97, 95% CI 0.81 to 1.17), nor in PD-L1 50% or more (0.86, 95% CI 0.59 to 1.25).",
    kind: "effect",
    situation: NO_DRIVER_AFTER_CHEMO,
    outcome: { endpoint: "disease-free-survival" },
    intervention: ["nivolumab"],
    evidence: [
      { result: "anvil-dfs-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { lungStage: "Eligibility was by tumour size (4 cm or more) and nodes (N1 or N2), not by stage group; the abstract gives no edition.",
          stagingEdition: "Not stated in the abstract.", adjuvantChemotherapy: "After 'planned standard adjuvant therapy', which the abstract does not say was chemotherapy for everyone.",
          imprecise: "No effect is the claim; the trial stopped for futility." } },
      { result: "anvil-dfs-hr-pdl1-50-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { lungStage: "By size and nodes, as for the whole trial.", stagingEdition: "Not stated.", adjuvantChemotherapy: "Planned standard adjuvant therapy, not stated as chemotherapy for all.",
          imprecise: "No effect is the claim." },
        overlapNote: "A co-primary subgroup of the same trial." },
    ],
  },
  {
    id: "nsclc-adjuvant-checkpoint-safety",
    statement: "Adjuvant checkpoint antibodies carry a cost: grade 3 or worse adverse events in 198 of 580 with pembrolizumab against 150 of 581 with placebo in PEARLS, and atezolizumab-related grade 3 or 4 events in 53 of 495 in IMpower010.",
    kind: "safety",
    situation: NO_DRIVER_AFTER_CHEMO,
    outcome: { endpoint: "adverse-event" },
    intervention: ["pembrolizumab", "atezolizumab"],
    evidence: [
      { result: "keynote-091-grade-3-ae-2022", direction: "supports", inference: "randomized-comparison",
        applicability: { driverAlteration: PEARLS_DRIVER, adjuvantChemotherapy: "Optional in PEARLS.", intervention: "Pembrolizumab only; the claim names two antibodies.",
          immature: "Second interim analysis." } },
      { result: "impower010-grade-3-4-trae-2021", direction: "supports", inference: "single-arm",
        applicability: { driverAlteration: DRIVER_OPEN, intervention: "Atezolizumab only; events the investigators attributed to the drug, in the treated arm alone.", immature: "Reported with the interim disease-free survival analysis; the 2023 report gives the same counts." } },
    ],
  },
];
