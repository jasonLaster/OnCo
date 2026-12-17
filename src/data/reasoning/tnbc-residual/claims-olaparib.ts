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
// A sentence of a trial's abstract that no result holds, quoted whole as the aid for triple-negative disease after
// chemotherapy quotes it (read on PubMed on 12 December 2026). It carries no estimate of its own and does not change
// how the claim is graded.
const abstract = (label: string, pmid: string, text: string, inference: "randomized-comparison" | "prognostic-association" = "randomized-comparison") => ({
  quote: { label: `${label}, abstract`, url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, checkedOn: "2026-12-12", text },
  direction: "supports" as const, inference,
});

export const olaparibClaims: ClaimInput[] = [
  {
    id: "olaparib-idfs-gbrca-residual-without-io",
    statement: "For people with a pathogenic or likely pathogenic germline BRCA1 or BRCA2 variant and residual disease after neoadjuvant chemotherapy without immunotherapy, adjuvant olaparib lowered the hazard of invasive recurrence or death (OlympiA neoadjuvant subgroup hazard ratio 0.648, 95% CI 0.508 to 0.823; triple-negative neoadjuvant subgroup at the first cut 0.57, 95% CI 0.41 to 0.79).",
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
      abstract("Tutt et al., OlympiA (NEJM 2021)", "34081848",
        "Among patients with high-risk, HER2-negative early breast cancer and germline BRCA1 or BRCA2 pathogenic or likely pathogenic variants, adjuvant olaparib after completion of local treatment and neoadjuvant or adjuvant chemotherapy was associated with significantly longer survival free of invasive or distant disease than was placebo."),
      abstract("Tutt et al., OlympiA (NEJM 2021)", "34081848",
        "We conducted a phase 3, double-blind, randomized trial involving patients with human epidermal growth factor receptor 2 (HER2)-negative early breast cancer with BRCA1 or BRCA2 germline pathogenic or likely pathogenic variants and high-risk clinicopathological factors who had received local treatment and neoadjuvant or adjuvant chemotherapy."),
      // The whole trial's 4-year rates, which the aid's olaparib card prints; the claim's own estimates are the subgroups'.
      abstract("Geyer et al., OlympiA overall survival (Annals of Oncology 2022)", "36228963",
        "Four-year IDFS for the olaparib group versus placebo group was 82.7% versus 75.4% (Δ 7.3%, 95% CI 3.0% to 11.5%) and 4-year DDFS was 86.5% versus 79.1% (Δ 7.4%, 95% CI 3.6% to 11.3%), respectively."),
    ],
  },
  {
    id: "olaparib-os-gbrca-residual-without-io",
    statement: "In OlympiA (pathogenic or likely pathogenic germline BRCA1 or BRCA2 variants in high-risk HER2-negative early breast cancer), adjuvant olaparib improved overall survival across the whole trial (hazard ratio 0.72, 95% CI 0.56 to 0.93) and favoured olaparib in the exploratory triple-negative subgroup (hazard ratio 0.713, 95% CI 0.536 to 0.944), whereas in the exploratory neoadjuvant chemotherapy subgroup the interval still includes no effect (hazard ratio 0.774, 95% CI 0.571 to 1.045).",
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
      abstract("Geyer et al., OlympiA overall survival (Annals of Oncology 2022)", "36228963",
        "Four-year OS was 89.8% in the olaparib group and 86.4% in the placebo group (Δ 3.4%, 95% CI -0.1% to 6.8%)."),
    ],
  },
  {
    id: "olaparib-effect-carries-over-after-io",
    statement: "For residual disease after neoadjuvant pembrolizumab in people with a pathogenic or likely pathogenic germline BRCA1 or BRCA2 variant, olaparib's benefit is extrapolated from OlympiA, in which no patient received pembrolizumab, and in the exploratory neoadjuvant subgroup its survival estimate (hazard ratio 0.774) still includes no effect.",
    kind: "translation",
    situation: RESIDUAL_AFTER_IO_BRCA,
    intervention: ["olaparib"],
    premises: [
      "olaparib-idfs-gbrca-residual-without-io",
      "olaparib-os-gbrca-residual-without-io",
      "no-rct-olaparib-after-neoadjuvant-io",
      "no-rct-olaparib-with-pembrolizumab",
      "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
    ],
    // Typed (docs/TRANSFERABILITY-ASSUMPTIONS.md): both OlympiA premises were measured before neoadjuvant pembrolizumab.
    assumptions: [
      {
        id: "ratio-holds-after-io",
        kind: "effect-homogeneity",
        statement: `OlympiA's relative effect holds after neoadjuvant pembrolizumab and alongside adjuvant pembrolizumab. ${NOT_PEMBRO} PLANET (NCT07486687), not yet recruiting, will randomize pembrolizumab alongside olaparib or capecitabine; while observational series report toxicity of the combination, until PLANET reports no randomized trial establishes its efficacy after neoadjuvant pembrolizumab.`,
        from: ["olaparib-idfs-gbrca-residual-without-io", "olaparib-os-gbrca-residual-without-io"],
        bridges: ["neoadjuvantImmunotherapy"],
        carries: "relative-effect",
        failsTo: "no-effect",
        untestedPer: "no-rct-olaparib-after-neoadjuvant-io",
      },
    ],
  },
  {
    id: "olaparib-with-radiotherapy-skin",
    statement: "Adding olaparib during radiotherapy raised grade 3 radiation dermatitis in SWOG S1706 (18 of 73 versus 4 of 73 in inflammatory breast cancer), while the RadioPARP dose-finding trial in residual triple-negative disease reported acute grade 3 radiodermatitis in 2 of 24 patients.",
    kind: "safety",
    situation: RESIDUAL_AFTER_IO_BRCA,
    intervention: ["olaparib", BREAST_RT],
    evidence: [
      { result: "s1706-grade-3-radiation-dermatitis", direction: "supports", inference: "randomized-comparison",
        applicability: { receptorStatus: "Inflammatory breast cancer of any subtype; 18 and 21 patients per arm were triple-negative; tested olaparib at 25 mg twice daily (well below standard 300 mg twice-daily adjuvant dosing).",
          germlineBrca: "Not selected for pathogenic germline BRCA status.", neoadjuvantImmunotherapy: "Not stated.",
          pathologicResponse: "Randomized after neoadjuvant therapy and mastectomy; the result does not restrict response." } },
      { result: "radioparp-acute-grade-3-radiodermatitis", direction: "supports", inference: "single-arm",
        applicability: { germlineBrca: "Not selected for pathogenic germline BRCA status; tested escalating doses of 50 to 200 mg twice daily (below 300 mg twice-daily adjuvant monotherapy).", neoadjuvantImmunotherapy: "Not stated.", clinicalStage: "Not restricted in the result." } },
    ],
  },
];
