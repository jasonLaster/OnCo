import type { ClaimInput } from "@/lib/reasoning/argument";
import { BREAST_RT } from "../breast-radiotherapy/situations";
import { RESIDUAL_AFTER_IO_BRCA, RESIDUAL_WITHOUT_IO_BRCA } from "./situations";

/**
 * Olaparib after surgery for people with a germline BRCA1 or BRCA2 variant. OlympiA enrolled before neoadjuvant
 * pembrolizumab; its 2026 report says no patient received it. Three data cuts exist; each claim cites the latest, and
 * the earlier cuts are linked by `supersedes` so a claim that cited only an old one would fail the build.
 */
const RECEPTOR = "OlympiA enrolled HER2-negative disease, hormone-receptor-positive included; this estimate counts both.";
const OLYMPIA_PHASE = "OlympiA enrolled after neoadjuvant or adjuvant chemotherapy; this estimate counts both.";
const OLYMPIA_RESPONSE = "Patients after adjuvant chemotherapy have no response to classify; this estimate includes them.";
const OLYMPIA_STAGE = "Clinical stage is not restricted in the result.";
const NOT_PEMBRO = "The 2026 report: \"OlympiA fully enrolled before pembrolizumab was licensed as neoadjuvant therapy in breast cancer so no patients received this drug\".";
const INTERIM = "The result is labelled an interim analysis; later cuts may move it.";
const SAME_TRIAL = "A subgroup of the same randomized trial: it shows the effect holds in the part of the trial nearest the claim, not that a second trial agrees.";

export const olaparibClaims: ClaimInput[] = [
  {
    id: "olaparib-idfs-gbrca-residual-without-io",
    statement: "For people with a germline BRCA1 or BRCA2 variant and residual disease after neoadjuvant chemotherapy without immunotherapy, olaparib lowered the hazard of invasive recurrence or death (OlympiA neoadjuvant subgroup hazard ratio 0.648, 95% CI 0.508 to 0.823; triple-negative neoadjuvant subgroup at the first cut 0.57, 95% CI 0.41 to 0.79).",
    kind: "effect",
    situation: RESIDUAL_WITHOUT_IO_BRCA,
    outcome: { endpoint: "invasive-disease-free-survival" },
    intervention: ["olaparib"],
    evidence: [
      { result: "olympia-idfs-hr-neoadjuvant-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { receptorStatus: RECEPTOR, clinicalStage: OLYMPIA_STAGE, analysis: "Exploratory subgroup of a prespecified stratum.", immature: INTERIM },
        overlapNote: SAME_TRIAL },
      { result: "olympia-idfs-hr-tnbc-neoadjuvant-2021", direction: "supports", inference: "randomized-subgroup",
        applicability: { clinicalStage: OLYMPIA_STAGE, subgroup: "Triple-negative disease after neoadjuvant chemotherapy: not stated as prespecified.", analysis: "Exploratory; no later data cut reports this subgroup." },
        overlapNote: SAME_TRIAL },
      { result: "olympia-idfs-hr-tnbc-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: OLYMPIA_PHASE, pathologicResponse: OLYMPIA_RESPONSE, clinicalStage: OLYMPIA_STAGE, analysis: "Exploratory subgroup of a prespecified stratum.", immature: INTERIM },
        overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "olaparib-os-gbrca-residual-without-io",
    statement: "Olaparib's overall survival benefit is established across OlympiA (hazard ratio 0.72, 95% CI 0.56 to 0.93) and in triple-negative disease (hazard ratio 0.713, 95% CI 0.536 to 0.944), but for those who had neoadjuvant chemotherapy the interval still includes no effect (hazard ratio 0.774, 95% CI 0.571 to 1.045).",
    kind: "effect",
    situation: RESIDUAL_WITHOUT_IO_BRCA,
    outcome: { endpoint: "overall-survival" },
    intervention: ["olaparib"],
    evidence: [
      { result: "olympia-os-hr-itt-2026", direction: "supports", inference: "randomized-comparison",
        applicability: { receptorStatus: RECEPTOR, phase: OLYMPIA_PHASE, pathologicResponse: OLYMPIA_RESPONSE, clinicalStage: OLYMPIA_STAGE, immature: INTERIM } },
      { result: "olympia-os-hr-tnbc-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { phase: OLYMPIA_PHASE, pathologicResponse: OLYMPIA_RESPONSE, clinicalStage: OLYMPIA_STAGE, analysis: "Exploratory subgroup of a prespecified stratum.", immature: INTERIM },
        overlapNote: SAME_TRIAL },
      { result: "olympia-os-hr-neoadjuvant-2026", direction: "supports", inference: "randomized-subgroup",
        applicability: { receptorStatus: RECEPTOR, clinicalStage: OLYMPIA_STAGE, analysis: "Exploratory subgroup of a prespecified stratum.", immature: INTERIM,
          imprecise: "The interval reaches 1.045. The subgroup nearest the claim is the one in which a survival benefit is not shown; a planner that uses the whole-trial 0.72 here borrows precision this subgroup does not have." },
        overlapNote: SAME_TRIAL },
    ],
  },
  {
    id: "olaparib-effect-carries-over-after-io",
    statement: "After neoadjuvant pembrolizumab, olaparib's benefit is borrowed from OlympiA, in which no patient had pembrolizumab, and for those who had neoadjuvant chemotherapy its survival estimate (hazard ratio 0.774) does not yet exclude no effect.",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO_BRCA,
    intervention: ["olaparib"],
    premises: ["olaparib-idfs-gbrca-residual-without-io", "olaparib-os-gbrca-residual-without-io", "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io"],
    assumption: `OlympiA's relative effect holds after neoadjuvant pembrolizumab and alongside adjuvant pembrolizumab. ${NOT_PEMBRO} PLANET (NCT07486687), not yet recruiting, will randomize pembrolizumab alongside olaparib or capecitabine; until it reports, nothing tests the combination.`,
  },
  {
    id: "olaparib-with-radiotherapy-skin",
    statement: "Olaparib given during radiotherapy raised grade 3 radiation dermatitis in SWOG S1706 (18 of 73 against 4 of 73, in inflammatory breast cancer), while a dose-finding trial in residual triple-negative disease saw it in 2 of 24.",
    kind: "safety",
    situation: RESIDUAL_AFTER_IO_BRCA,
    intervention: ["olaparib", BREAST_RT],
    evidence: [
      { result: "s1706-grade-3-radiation-dermatitis", direction: "supports", inference: "randomized-comparison",
        applicability: { receptorStatus: "Inflammatory breast cancer of any subtype; 18 and 21 patients per arm were triple-negative.",
          germlineBrca: "Not selected for BRCA status.", neoadjuvantImmunotherapy: "Not stated.",
          pathologicResponse: "Randomized after neoadjuvant therapy and mastectomy; the result does not restrict response." } },
      { result: "radioparp-acute-grade-3-radiodermatitis", direction: "supports", inference: "single-arm",
        applicability: { germlineBrca: "Not selected for BRCA status.", neoadjuvantImmunotherapy: "Not stated.", clinicalStage: "Not restricted in the result." } },
    ],
  },
];
