import type { ClaimInput } from "@/lib/reasoning/argument";
import { blockade, induction, selective, sequence, shortCourse } from "./bindings";
import { DMMR, LOCAL, OPRA_WW, PRODIGE, PROSPECT, RAPIDO } from "./situations";

const comparison = { direction: "supports", inference: "randomized-comparison" } as const;
const single = { direction: "supports", inference: "single-arm" } as const;
const opraCut = {
  applicability: { superseded: "The five-year update extends the original three-year analysis." },
  overlapNote: "Both reports follow the same randomized OPRA patients.",
};
const expanded = {
  clinicalStage: "The expanded protocol allowed stages I to III. Its locally advanced rectal cohort is reported separately by site without a stage II-III breakdown.",
};
const rectalCut = {
  applicability: { superseded: "The expanded rectal cohort supersedes the initial report." },
  overlapNote: "The first twelve patients are part of the later series.",
};
const margin = "The interval includes one. The trial tested noninferiority against an upper hazard ratio limit of 1.29.";

export const trialClaims: ClaimInput[] = [
  {
    id: "rectal-rapido-safety", kind: "safety", situation: RAPIDO, ...shortCourse,
    outcome: { endpoint: "adverse-event" },
    statement: "During preoperative treatment in RAPIDO, grade 3 or worse diarrhoea affected 81 of 460 patients with short-course radiation then chemotherapy versus 41 of 441 with standard chemoradiotherapy.",
    evidence: [{ ...comparison, result: "rapido-diarrhoea" }],
  },
  {
    id: "rectal-prodige-safety", kind: "safety", situation: PRODIGE, ...induction,
    outcome: { endpoint: "adverse-event" },
    statement: "Across the whole treatment period in PRODIGE-23, serious adverse events affected 63 of 231 patients with induction chemotherapy versus 50 of 230 with chemoradiotherapy first (P = 0.167).",
    evidence: [{ ...comparison, result: "prodige23-serious" }],
  },
  {
    id: "rectal-rapido-failure", kind: "effect", situation: RAPIDO, ...shortCourse,
    outcome: { endpoint: "disease-related-treatment-failure", timeOrigin: "randomization" },
    statement: "In MRI high-risk rectal cancer, RAPIDO found less disease-related treatment failure with short-course radiation then chemotherapy before surgery than with long-course chemoradiotherapy and optional postoperative chemotherapy (23.7% versus 30.4% at three years and 27.8% versus 34.0% at five years).",
    evidence: [
      { ...comparison, result: "rapido-drtf-5y" },
      { ...comparison, result: "rapido-drtf-3y", applicability: { superseded: "The five-year report updates this composite." },
        overlapNote: "Both estimates come from the same RAPIDO trial." },
    ],
  },
  {
    id: "rectal-rapido-lrf", kind: "effect", situation: RAPIDO, ...shortCourse,
    outcome: { endpoint: "local-treatment-failure", timeOrigin: "randomization" },
    statement: "At a median 5.6 years of follow-up in RAPIDO, locoregional failure occurred in 54 of 460 patients after short-course radiation and chemotherapy and 36 of 446 after standard chemoradiotherapy (P = 0.07).",
    evidence: [{ ...comparison, result: "rapido-lrf" }],
  },
  {
    id: "rectal-rapido-recurrence", kind: "rate", situation: RAPIDO, ...shortCourse,
    outcome: { endpoint: "local-recurrence" },
    statement: "In RAPIDO's more restricted pelvic recurrence analysis, recurrence was more frequent after short-course radiation and chemotherapy than after standard chemoradiotherapy (44 of 431 versus 26 of 428, P = 0.027).",
    evidence: [{ result: "rapido-lrr", direction: "supports", inference: "observational-comparison" }],
  },
  {
    id: "rectal-prodige-dfs", kind: "effect", situation: PRODIGE, ...induction,
    outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
    statement: "In PRODIGE-23, disease-free survival with induction mFOLFIRINOX before chemoradiotherapy versus chemoradiotherapy first was 76% versus 69% at three years and 67.6% versus 62.5% at seven years, with postoperative chemotherapy planned in both groups.",
    evidence: [
      { ...comparison, result: "prodige23-dfs-7y" },
      { ...comparison, result: "prodige23-dfs-3y", applicability: { superseded: "The longer follow-up updates disease-free survival." },
        overlapNote: "The same trial supplies both time points." },
    ],
  },
  {
    id: "rectal-prodige-os", kind: "effect", situation: PRODIGE, ...induction,
    outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
    statement: "Seven-year overall survival in PRODIGE-23 was 81.9% with induction mFOLFIRINOX and 76.1% with chemoradiotherapy first, a secondary outcome.",
    evidence: [{ ...comparison, result: "prodige23-os-7y" }],
  },
  {
    id: "rectal-opra-preservation", kind: "effect", situation: LOCAL, ...sequence,
    outcome: { endpoint: "tme-free-survival", timeOrigin: "randomization" },
    statement: "In OPRA, survival without total mesorectal excision was lower with chemotherapy before chemoradiotherapy than with consolidation chemotherapy afterwards (41% versus 53% at three years and 39% versus 54% at five years).",
    evidence: [{ ...comparison, result: "opra-tme-free-5y" }, { ...comparison, result: "opra-tme-free-3y", ...opraCut }],
  },
  {
    id: "rectal-opra-dfs", kind: "effect", situation: LOCAL, ...sequence,
    outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
    statement: "OPRA reported disease-free survival of 76% in both groups at three years and 71% with induction versus 69% with consolidation at five years (P = 0.68).",
    evidence: [{ ...comparison, result: "opra-dfs-5y" }, { ...comparison, result: "opra-dfs-3y", ...opraCut }],
  },
  {
    id: "rectal-opra-regrowth", kind: "rate", situation: OPRA_WW,
    outcome: { endpoint: "local-regrowth", timeOrigin: "post-treatment" },
    statement: "Among patients who entered watch and wait in OPRA, regrowth occurred in 46 of 105 after induction and 35 of 120 after consolidation, with 76 of the 81 regrowths occurring within two years of restaging.",
    evidence: [
      { result: "opra-regrowth", direction: "supports", inference: "observational-comparison" },
      { result: "opra-regrowth-timing", direction: "supports", inference: "rate-description",
        overlapNote: "Timing is conditional on regrowth in the same watch-and-wait group." },
    ],
  },
  {
    id: "rectal-prospect-dfs", kind: "effect", situation: PROSPECT, ...selective,
    outcome: { endpoint: "disease-free-survival", timeOrigin: "randomization" },
    statement: "In PROSPECT candidates for sphincter-sparing surgery, FOLFOX with selective chemoradiotherapy met the disease-free survival noninferiority criterion against routine chemoradiotherapy (hazard ratio 0.92, 90.2% CI 0.74 to 1.14, margin 1.29), with five-year rates of 80.8% versus 78.6% among those starting treatment.",
    evidence: [
      { ...comparison, result: "prospect-dfs-hr", applicability: { imprecise: margin } },
      { ...comparison, result: "prospect-dfs-hr-itt", applicability: { imprecise: margin },
        overlapNote: "The supplementary analysis includes everyone randomized, including those who began treatment." },
      { ...comparison, result: "prospect-dfs-5y", overlapNote: "Absolute rates in the primary per-protocol analysis." },
    ],
  },
  {
    id: "rectal-prospect-radiation", kind: "rate", situation: PROSPECT, intervention: ["folfox"],
    outcome: { endpoint: "treatment-received" },
    statement: "In the PROSPECT FOLFOX group, 53 of 585 patients received chemoradiotherapy before surgery and 61 of 585 received it at some point.",
    evidence: [
      { result: "prospect-crt-preop", direction: "supports", inference: "rate-description" },
      { result: "prospect-crt-any", direction: "supports", inference: "rate-description", overlapNote: "The total includes all preoperative courses." },
    ],
  },
  {
    id: "rectal-dmmr-response", kind: "rate", situation: DMMR, ...blockade,
    outcome: { endpoint: "clinical-complete-response", timeOrigin: "end-of-neoadjuvant-therapy" },
    statement: "In the single-arm study by Cercek and colleagues, all 12 initial patients and all 49 in the updated group who completed dostarlimab for mismatch repair-deficient rectal cancer had a clinical complete response, and all 49 chose nonoperative management.",
    evidence: [{ ...single, result: "cercek-ccr-2025", applicability: expanded }, { ...single, result: "cercek-ccr-2022", ...rectalCut }],
  },
  {
    id: "rectal-dmmr-sustained", kind: "rate", situation: DMMR, ...blockade,
    outcome: { endpoint: "clinical-complete-response", timeOrigin: "end-of-neoadjuvant-therapy" },
    statement: "The number of patients with rectal cancer documented to have a clinical complete response lasting at least 12 months after dostarlimab rose from 4 in the first report to 37 at the update.",
    evidence: [{ ...single, result: "cercek-sustained-2025", applicability: expanded }, { ...single, result: "cercek-sustained-2022", ...rectalCut }],
  },
];
