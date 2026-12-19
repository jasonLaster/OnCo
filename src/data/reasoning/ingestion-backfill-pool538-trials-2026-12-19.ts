import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool538-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const myelomaRrmm: Situation = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["relapsed-refractory"],
  priorMyelomaLines: ["two", "three", "four", "five-or-more"],
};

const endoAll: Situation = {
  cancer: "advanced-recurrent-endometrial-cancer",
  phase: ["metastatic-later-line"],
  endometrialHistory: ["progression-after-platinum-no-prior-pd-or-vegf"],
  performanceStatus: ["0-1"],
};
const endoPmmr: Situation = { ...endoAll, mismatchRepair: ["proficient"] };
const endoDmmr: Situation = { ...endoAll, mismatchRepair: ["deficient"] };

const gastricFirst: Situation = {
  cancer: "gastric",
  phase: ["metastatic-first-line"],
  resectability: ["locally-advanced", "metastatic"],
  gastricHer2: ["negative"],
  performanceStatus: ["0-1"],
};

const dlbcl2l: Situation = {
  cancer: "dlbcl",
  dlbclLine: ["second-line"],
  dlbclRelapseTiming: ["primary-refractory", "relapse-within-12-months"],
  transplantEligibility: ["eligible"],
};
const dlbcl3lPostSoc: Situation = {
  cancer: "dlbcl",
  dlbclLine: ["third-line-or-later"],
  priorCarT: ["not-given"],
};
const dlbcl3lPostCarT: Situation = {
  cancer: "dlbcl",
  dlbclLine: ["third-line-or-later"],
  priorCarT: ["given"],
};

const socStrategy = { kind: "strategy" as const, id: "salvage-immunochemotherapy-and-transplant-in-responders" };
const ciStrategy = { kind: "strategy" as const, id: "subsequent-cellular-immunotherapy" };
const other3lStrategy = { kind: "strategy" as const, id: "other-subsequent-antilymphoma-therapy" };
const chemo3lStrategy = { kind: "strategy" as const, id: "third-line-chemotherapy" };
const sctProcedure = { kind: "procedure" as const, id: "stem-cell-transplantation" };

type DesignKey =
  | "icaria"
  | "k775All"
  | "k775Pmmr"
  | "k775Dmmr"
  | "fight"
  | "zuma2l"
  | "zumaSocCiVsOther"
  | "zumaSocCiSingle"
  | "zumaAxi3lCompare"
  | "zumaAxiChemoSingle"
  | "zumaAxiSctVsNoSct"
  | "zumaAxiRetreatSingle"
  | "zumaAxiCiVsOther"
  | "zumaAxiChemoVsOther"
  | "zumaAxiSctVsOther";

const designs: Record<DesignKey, PoolDesign> = {
  icaria: {
    slice: "myeloma-treatment",
    population: myelomaRrmm,
    intervention: ["isatuximab", "pomalidomide", "dexamethasone"],
    comparator: ["pomalidomide", "dexamethasone"],
    comparatorKind: "active",
  },
  k775All: {
    slice: "gynae-endometrial-cervical",
    population: endoAll,
    intervention: ["lenvatinib", "pembrolizumab"],
    comparator: ["doxorubicin", "paclitaxel"],
    comparatorKind: "active",
    regimen: "versus-either-doxorubicin-or-paclitaxel",
  },
  k775Pmmr: {
    slice: "gynae-endometrial-cervical",
    population: endoPmmr,
    intervention: ["lenvatinib", "pembrolizumab"],
    comparator: ["doxorubicin", "paclitaxel"],
    comparatorKind: "active",
    regimen: "versus-either-doxorubicin-or-paclitaxel",
  },
  k775Dmmr: {
    slice: "gynae-endometrial-cervical",
    population: endoDmmr,
    intervention: ["lenvatinib", "pembrolizumab"],
    comparator: ["doxorubicin", "paclitaxel"],
    comparatorKind: "active",
    regimen: "versus-either-doxorubicin-or-paclitaxel",
  },
  fight: {
    slice: "gastric-gej-treatment",
    population: gastricFirst,
    intervention: ["bemarituzumab", "folfox"],
    comparator: ["folfox"],
    comparatorKind: "active",
    regimen: "modified-folfox-six",
  },
  zuma2l: {
    slice: "dlbcl-treatment",
    population: dlbcl2l,
    intervention: ["axicabtagene-ciloleucel"],
    comparator: [socStrategy],
    comparatorKind: "active",
  },
  zumaSocCiVsOther: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostSoc,
    intervention: [ciStrategy],
    comparator: [other3lStrategy],
    comparatorKind: "active",
  },
  zumaSocCiSingle: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostSoc,
    intervention: [ciStrategy],
    comparator: [],
    comparatorKind: "none",
  },
  zumaAxi3lCompare: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostCarT,
    intervention: [chemo3lStrategy],
    comparator: [other3lStrategy],
    comparatorKind: "active",
  },
  zumaAxiChemoSingle: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostCarT,
    intervention: [chemo3lStrategy],
    comparator: [],
    comparatorKind: "none",
  },
  zumaAxiSctVsNoSct: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostCarT,
    intervention: [chemo3lStrategy, sctProcedure],
    comparator: [chemo3lStrategy],
    comparatorKind: "active",
  },
  zumaAxiRetreatSingle: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostCarT,
    intervention: ["axicabtagene-ciloleucel"],
    comparator: [],
    comparatorKind: "none",
    regimen: "third-line-axi-cel-retreatment",
  },
  zumaAxiCiVsOther: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostCarT,
    intervention: [ciStrategy],
    comparator: [other3lStrategy],
    comparatorKind: "active",
  },
  zumaAxiChemoVsOther: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostCarT,
    intervention: [chemo3lStrategy],
    comparator: [other3lStrategy],
    comparatorKind: "active",
  },
  zumaAxiSctVsOther: {
    slice: "dlbcl-treatment",
    population: dlbcl3lPostCarT,
    intervention: [sctProcedure],
    comparator: [other3lStrategy],
    comparatorKind: "active",
  },
};

type LimitKey =
  | "icariaOs"
  | "icariaOsMedian"
  | "icariaRpsft"
  | "icariaCovid"
  | "icariaPfsInv"
  | "icariaExploratory"
  | "icariaMrd"
  | "icariaSubseq"
  | "icariaSubseqDara"
  | "icariaSafety"
  | "icariaFatalConflict"
  | "k775Ea"
  | "k775EaNull"
  | "k775EaDmmr"
  | "k775EaSafety"
  | "fightItt"
  | "fightIttNull"
  | "fightFgfr2b10"
  | "fightSafety"
  | "zuma2lPostHoc"
  | "zumaSoc3l"
  | "zumaSocSingle"
  | "zumaAxi3l"
  | "zumaAxiSingle"
  | "zumaAxiSct"
  | "zumaAxiRetreat"
  | "zumaAnyLineCox"
  | "zumaAnyLineChemo";

const limits: Record<LimitKey, string> = {
  icariaOs: "Open-label randomised trial; final overall survival did not cross the prespecified one-sided significance boundary after interim alpha spending, the confidence interval crosses no effect, and subsequent daratumumab use was much higher in the control arm.",
  icariaOsMedian: "Open-label randomised trial; final overall survival did not cross the prespecified one-sided significance boundary after interim alpha spending, and subsequent daratumumab use was much higher in the control arm.",
  icariaRpsft: "The main overall survival analysis missed its significance boundary. This is an exploratory counterfactual rank-preserving structural failure time sensitivity analysis reconstructing survival without daratumumab crossover; relies on a constant treatment effect assumption.",
  icariaCovid: "The main overall survival analysis missed its significance boundary. This is an exploratory sensitivity analysis censoring deaths due to coronavirus disease 2019 infection, which occurred only in the isatuximab arm.",
  icariaPfsInv: "Prespecified investigator-assessed sensitivity analysis ignoring symptomatic deterioration in an open-label trial; independent review committee progression-free survival was not updated at this cutoff.",
  icariaExploratory: "Exploratory investigator-assessed response analysis from the open-label trial without updated independent review committee confirmation.",
  icariaMrd: "Exploratory minimal residual disease analysis in an open-label trial with very incomplete sampling; most patients did not have minimal residual disease data available.",
  icariaSubseq: "Exploratory descriptive summary of off-protocol subsequent therapy chosen at investigator discretion in an open-label trial.",
  icariaSubseqDara: "Describes only people who went on to further therapy, a group formed after randomisation, so the arms are not a randomised comparison here. Doctors chose the therapy.",
  icariaSafety: "Open-label safety follow-up with longer cumulative treatment exposure in the isatuximab arm than in the control arm.",
  icariaFatalConflict: "Open-label safety follow-up; the main text and supplementary overall safety summary report differing fatal treatment-emergent adverse event counts.",
  k775Ea: "Exploratory regional subgroup analysis of KEYNOTE-775 enrolled in Japan, Republic of Korea, and Taiwan; not powered for hypothesis testing and no alpha was assigned.",
  k775EaNull: "Exploratory East Asia subgroup analysis of KEYNOTE-775 with no assigned alpha; the confidence interval crosses no effect.",
  k775EaDmmr: "Very small exploratory East Asia mismatch repair deficient subgroup of KEYNOTE-775 with no assigned alpha and wide, imprecise confidence intervals.",
  k775EaSafety: "Exploratory regional subgroup safety analysis of open-label KEYNOTE-775 with longer median treatment duration in the combination arm.",
  fightItt: "Randomised phase 2 trial cut down from a planned phase 3. Its primary endpoint, progression-free survival, was not significantly improved at the primary analysis, and the final analysis had no formal hypothesis testing; the control arm received mFOLFOX6 alone without checkpoint immunotherapy.",
  fightIttNull: "Randomised phase 2 trial whose primary endpoint, progression-free survival, was not significantly improved at the primary analysis. The final analysis had no formal hypothesis testing, the confidence interval includes no difference and the control arm did not include checkpoint immunotherapy.",
  fightFgfr2b10: "Prespecified exploratory subgroup with higher FGFR2b expression, from a phase 2 trial whose primary endpoint was not significantly improved. There was no formal hypothesis testing and no checkpoint-immunotherapy control.",
  fightSafety: "Safety analysis set from a trial that did not mandate ocular prophylaxis and required discontinuation for corneal events not resolving promptly.",
  zuma2lPostHoc: "Exploratory post hoc analysis of off-protocol subsequent third-line therapy initiation at the primary ZUMA-7 event-free survival cutoff.",
  zumaSoc3l: "Exploratory post hoc observational comparison of off-protocol third-line therapies chosen by investigators after second-line standard care; subject to confounding by indication, unscheduled investigator assessments, and unavailable baseline covariates at third-line start.",
  zumaSocSingle: "Exploratory post hoc single-group summary of investigator-assessed responses to off-protocol subsequent cellular immunotherapy without blinded central review.",
  zumaAxi3l: "Exploratory post hoc observational summary of off-protocol third-line therapies chosen by investigators after second-line axi-cel; small subgroups, unscheduled investigator assessments, and confounding by indication.",
  zumaAxiSingle: "Exploratory post hoc single-group summary of investigator-assessed outcomes after off-protocol third-line chemotherapy following second-line axi-cel without blinded central review.",
  zumaAxiSct: "Post hoc comparison grouped by whether patients reached stem cell transplantation after third-line chemotherapy; strongly confounded by chemosensitivity selection and immortal-time bias, with very small transplant numbers.",
  zumaAxiRetreat: "Tiny post hoc single-group cohort of initial axi-cel responders retreated on protocol; most also underwent subsequent stem cell transplantation, preventing separation of retreatment and transplant effects.",
  zumaAnyLineCox: "Exploratory post hoc time-varying Cox analysis of non-randomised off-protocol subsequent therapies; confounded by patient selection, disease aggressiveness, and clinician choice, with unavailable baseline characteristics at subsequent therapy start.",
  zumaAnyLineChemo: "Exploratory post hoc time-varying Cox analysis of non-randomised off-protocol subsequent chemotherapy; confounded by indication and the confidence interval crosses no effect.",
};

const additions: SliceAdditions = {
  "myeloma-treatment": {
    cohorts: [
      { id: "p538-icaria-itt", trial: "icaria-mm", n: 307, description: "ICARIA-MM randomized ITT population: relapsed and refractory multiple myeloma after at least two prior therapies including lenalidomide and a proteasome inhibitor (Isa-Pd n=154, Pd n=153)" },
      { id: "p538-icaria-safety", trial: "icaria-mm", n: 301, containedIn: "p538-icaria-itt", description: "ICARIA-MM safety population receiving at least a partial dose of study treatment (Isa-Pd n=152, Pd n=149)" },
      { id: "p538-icaria-subseq", trial: "icaria-mm", n: 221, containedIn: "p538-icaria-itt", description: "ICARIA-MM patients receiving subsequent anti-myeloma therapy (Isa-Pd n=102, Pd n=119)" },
      { id: "p538-icaria-subseq-dara-any", trial: "icaria-mm", n: 78, containedIn: "p538-icaria-subseq", description: "ICARIA-MM patients evaluable for response on subsequent daratumumab in any line (Isa-Pd n=21, Pd n=57)" },
      { id: "p538-icaria-subseq-dara-1st", trial: "icaria-mm", n: 61, containedIn: "p538-icaria-subseq", description: "ICARIA-MM patients receiving daratumumab-based therapy as first subsequent line (Isa-Pd n=9, Pd n=52)" },
      { id: "p538-icaria-subseq-nondara-1st", trial: "icaria-mm", n: 160, containedIn: "p538-icaria-subseq", description: "ICARIA-MM patients receiving non-daratumumab-based therapy as first subsequent line (Isa-Pd n=93, Pd n=67)" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gynae-endometrial-cervical": {
    cohorts: [
      { id: "p538-k775-ea-itt", trial: "keynote-775", n: 155, containedIn: "gyn-k775", description: "Study 309/KEYNOTE-775 East Asia all-comer subgroup enrolled in Japan, Republic of Korea, and Taiwan (lenvatinib+pembrolizumab n=77, TPC n=78)" },
      { id: "p538-k775-ea-pmmr", trial: "keynote-775", n: 134, containedIn: ["p538-k775-ea-itt", "gyn-k775-p"], description: "Study 309/KEYNOTE-775 East Asia pMMR subgroup (lenvatinib+pembrolizumab n=66, TPC n=68)" },
      { id: "p538-k775-ea-dmmr", trial: "keynote-775", n: 21, containedIn: "p538-k775-ea-itt", description: "Study 309/KEYNOTE-775 East Asia dMMR subgroup (lenvatinib+pembrolizumab n=11, TPC n=10)" },
      { id: "p538-k775-ea-safety", trial: "keynote-775", n: 152, containedIn: ["p538-k775-ea-itt", "gyn-k775-safety"], description: "Study 309/KEYNOTE-775 East Asia all-comer safety population (lenvatinib+pembrolizumab n=77, TPC n=75)" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "gastric-gej-treatment": {
    cohorts: [
      { id: "p538-fight-itt", trial: "fight-gastric", n: 155, description: "FIGHT phase 2 randomized ITT population: first-line HER2 non-positive, FGFR2b-selected advanced gastric or GEJ adenocarcinoma (bemarituzumab-mFOLFOX6 n=77, placebo-mFOLFOX6 n=78)" },
      { id: "p538-fight-fgfr2b-10", trial: "fight-gastric", n: 98, containedIn: "p538-fight-itt", description: "FIGHT prespecified FGFR2b >=10% 2+/3+ IHC subgroup (bemarituzumab-mFOLFOX6 n=46, placebo-mFOLFOX6 n=52)" },
      { id: "p538-fight-safety", trial: "fight-gastric", n: 153, containedIn: "p538-fight-itt", description: "FIGHT safety analysis set receiving at least one dose of study treatment (bemarituzumab-mFOLFOX6 n=76, placebo-mFOLFOX6 n=77)" },
      { id: "p538-fight-responders", trial: "fight-gastric", n: 63, containedIn: "p538-fight-itt", description: "FIGHT ITT responders evaluated for duration of response (bemarituzumab-mFOLFOX6 n=37, placebo-mFOLFOX6 n=26)" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "dlbcl-treatment": {
    cohorts: [
      { id: "p538-zuma7-soc-3l", trial: "zuma-7", n: 127, containedIn: "zuma7-itt", description: "ZUMA-7 SOC arm patients who received off-protocol subsequent third-line therapy (3L cellular immunotherapy n=68, other 3L therapy n=59)" },
      { id: "p538-zuma7-soc-3l-ci", trial: "zuma-7", n: 68, containedIn: "p538-zuma7-soc-3l", description: "ZUMA-7 SOC arm patients who received off-protocol third-line cellular immunotherapy" },
      { id: "p538-zuma7-soc-any-ci", trial: "zuma-7", n: 100, containedIn: "p538-zuma7-soc-3l", description: "ZUMA-7 SOC arm patients who received subsequent cellular immunotherapy in any line (3L n=68, 4L+ n=32)" },
      { id: "p538-zuma7-axicel-3l", trial: "zuma-7", n: 84, containedIn: "zuma7-itt", description: "ZUMA-7 axi-cel arm patients who received subsequent third-line therapy (3L chemotherapy n=60, 3L axi-cel retreatment n=8, other 3L therapy n=16)" },
      { id: "p538-zuma7-axicel-3l-chemo", trial: "zuma-7", n: 60, containedIn: "p538-zuma7-axicel-3l", description: "ZUMA-7 axi-cel arm patients who received third-line chemotherapy (reached SCT n=10, did not reach SCT n=50)" },
      { id: "p538-zuma7-axicel-3l-ci", trial: "zuma-7", n: 8, containedIn: "p538-zuma7-axicel-3l", description: "ZUMA-7 axi-cel arm initial responders who received on-protocol third-line axi-cel retreatment" },
      { id: "p538-zuma7-axicel-3l-nosct-postci", trial: "zuma-7", n: 76, containedIn: "p538-zuma7-axicel-3l", description: "ZUMA-7 axi-cel arm subsequent-therapy patients excluding 6 who underwent SCT after 3L axi-cel retreatment (19/76 reached SCT in any line)" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // ICARIA-MM (38299578) — PFS2, TTNT, VGPR>=, and subsequent-daratumumab ORR/PFS left unbound (no exact endpoint or heterogeneous off-protocol regimen).
  ["38299578-os-hr", "icaria", "overall-survival", "icariaOs",
    "In the final overall survival analysis of ICARIA-MM in relapsed and refractory multiple myeloma (n = 307; 220 deaths; median follow-up 52.4 months), isatuximab plus pomalidomide and dexamethasone versus pomalidomide and dexamethasone gave an overall survival hazard ratio of 0.78 (95% CI 0.59 to 1.02; one-sided P = 0.0319), which crosses no effect and did not cross the prespecified one-sided 0.02 boundary."],
  ["38299578-os-median", "icaria", "overall-survival", "icariaOsMedian",
    "In ICARIA-MM in relapsed and refractory multiple myeloma (median follow-up 52.4 months; 220 deaths), final median overall survival was 24.6 months (95% CI 20.3 to 31.3; n = 154) with isatuximab plus pomalidomide and dexamethasone versus 17.7 months (95% CI 14.4 to 26.2; n = 153) with pomalidomide and dexamethasone."],
  ["38299578-os-rpsft-hr", "icaria", "overall-survival", "icariaRpsft",
    "In an ICARIA-MM rank-preserving structural failure time sensitivity analysis adjusting for subsequent daratumumab use in relapsed and refractory multiple myeloma (n = 307), the overall survival hazard ratio for isatuximab plus pomalidomide and dexamethasone versus pomalidomide and dexamethasone was 0.706 (95% CI 0.538 to 0.926). The main overall survival analysis missed its significance boundary, and this estimate relies on modelling."],
  ["38299578-os-covid-hr", "icaria", "overall-survival", "icariaCovid",
    "In an ICARIA-MM sensitivity analysis censoring deaths due to coronavirus disease 2019 infection in relapsed and refractory multiple myeloma (n = 307; 4 deaths in the isatuximab arm), the stratified overall survival hazard ratio for isatuximab plus pomalidomide and dexamethasone versus pomalidomide and dexamethasone was 0.759 (95% CI 0.580 to 0.994). The main overall survival analysis missed its significance boundary."],
  ["38299578-pfs-inv-hr", "icaria", "progression-free-survival", "icariaPfsInv",
    "In ICARIA-MM in relapsed and refractory multiple myeloma (n = 307; median follow-up 52.4 months), updated investigator-assessed progression-free survival ignoring symptomatic deterioration favoured isatuximab plus pomalidomide and dexamethasone over pomalidomide and dexamethasone (hazard ratio 0.57, 95% CI 0.44 to 0.73; one-sided P < 0.0001)."],
  ["38299578-pfs-inv-median", "icaria", "progression-free-survival", "icariaPfsInv",
    "In ICARIA-MM in relapsed and refractory multiple myeloma (median follow-up 52.4 months), updated investigator-assessed median progression-free survival was 11.1 months (95% CI 7.8 to 13.8; n = 154) with isatuximab plus pomalidomide and dexamethasone versus 5.9 months (95% CI 4.5 to 7.9; n = 153) with pomalidomide and dexamethasone."],
  ["38299578-orr-inv", "icaria", "objective-response", "icariaExploratory",
    "In ICARIA-MM in relapsed and refractory multiple myeloma, updated investigator-assessed overall response rate was 63% (97 of 154; 95% CI 55 to 71) with isatuximab plus pomalidomide and dexamethasone versus 33% (51 of 153; 95% CI 26 to 41) with pomalidomide and dexamethasone."],
  ["38299578-mrd-negativity", "icaria", "mrd-negativity", "icariaMrd",
    "In ICARIA-MM in relapsed and refractory multiple myeloma, minimal residual disease negativity at 10-5 sensitivity occurred in ten of 154 (6%) patients assigned to isatuximab plus pomalidomide and dexamethasone (18 with data available) versus none of 153 assigned to pomalidomide and dexamethasone (3 with data available)."],
  ["38299578-subseq-therapy-any", "icaria", "treatment-received", "icariaSubseq",
    "In ICARIA-MM in relapsed and refractory multiple myeloma, subsequent anti-myeloma therapy was received by 102 of 154 (66%) patients in the isatuximab plus pomalidomide and dexamethasone arm versus 119 of 153 (78%) in the pomalidomide and dexamethasone arm."],
  ["38299578-subseq-dara-use", "icaria", "treatment-received", "icariaSubseqDara",
    "Among ICARIA-MM patients receiving subsequent anti-myeloma therapy for relapsed and refractory multiple myeloma, daratumumab was given to 23 of 102 (23%) in the isatuximab plus pomalidomide and dexamethasone arm versus 71 of 119 (60%) in the pomalidomide and dexamethasone arm."],
  ["38299578-teae-grade3plus", "icaria", "adverse-event", "icariaSafety",
    "In the ICARIA-MM safety population in relapsed and refractory multiple myeloma, any grade 3 or higher treatment-emergent adverse event occurred in 138 of 152 (91%) patients treated with isatuximab plus pomalidomide and dexamethasone versus 113 of 149 (76%) treated with pomalidomide and dexamethasone."],
  ["38299578-tr-teae-grade3plus", "icaria", "adverse-event", "icariaSafety",
    "In the ICARIA-MM safety population in relapsed and refractory multiple myeloma, any treatment-related grade 3 or higher treatment-emergent adverse event occurred in 115 of 152 (76%) patients with isatuximab plus pomalidomide and dexamethasone versus 75 of 149 (50%) with pomalidomide and dexamethasone."],
  ["38299578-teae-sae", "icaria", "adverse-event", "icariaSafety",
    "In the ICARIA-MM safety population in relapsed and refractory multiple myeloma, treatment-emergent serious adverse events occurred in 112 of 152 (74%) patients with isatuximab plus pomalidomide and dexamethasone versus 91 of 149 (61%) with pomalidomide and dexamethasone."],
  ["38299578-teae-fatal", "icaria", "adverse-event", "icariaFatalConflict",
    "In the ICARIA-MM safety population in relapsed and refractory multiple myeloma, treatment-emergent adverse events with a fatal outcome were reported in 23 of 152 (15%) patients with isatuximab plus pomalidomide and dexamethasone versus 19 of 149 (13%) with pomalidomide and dexamethasone. The supplement counts only deaths during the treatment period. That count is lower in both arms and slightly higher in the control arm, so the excess with isatuximab is uncertain."],
  ["38299578-tr-death", "icaria", "adverse-event", "icariaSafety",
    "In the ICARIA-MM safety population in relapsed and refractory multiple myeloma, treatment-related deaths occurred in two of 152 (1%) patients with isatuximab plus pomalidomide and dexamethasone versus two of 149 (1%) with pomalidomide and dexamethasone."],
  ["38299578-teae-discontinuation", "icaria", "treatment-discontinuation", "icariaSafety",
    "In the ICARIA-MM safety population in relapsed and refractory multiple myeloma, definitive treatment discontinuation due to treatment-emergent adverse events occurred in 19 of 152 (13%) patients with isatuximab plus pomalidomide and dexamethasone versus 22 of 149 (15%) with pomalidomide and dexamethasone."],
  ["38299578-spm", "icaria", "second-primary", "icariaSafety",
    "In the ICARIA-MM safety population in relapsed and refractory multiple myeloma, second primary malignancies occurred in ten of 152 (7%) patients with isatuximab plus pomalidomide and dexamethasone versus three of 149 (2%) with pomalidomide and dexamethasone."],

  // KEYNOTE-775 East Asia subgroup (38302725)
  ["38302725-pfs-pmmr-hr", "k775Pmmr", "progression-free-survival", "k775EaNull",
    "In the KEYNOTE-775 East Asia subgroup with previously treated mismatch repair proficient advanced or recurrent endometrial cancer (n = 66 versus n = 68; median follow-up 34.3 months), the progression-free survival hazard ratio for lenvatinib plus pembrolizumab versus physician's choice chemotherapy was 0.74 (95% CI 0.49 to 1.10), which crosses no effect."],
  ["38302725-pfs-pmmr-median", "k775Pmmr", "progression-free-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia mismatch repair proficient endometrial cancer subgroup (median follow-up 34.3 months), median progression-free survival was 6.7 months (95% CI 3.7 to 7.6; n = 66) with lenvatinib plus pembrolizumab versus 3.8 months (95% CI 3.6 to 5.6; n = 68) with physician's choice chemotherapy."],
  ["38302725-pfs-pmmr-6m", "k775Pmmr", "progression-free-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia mismatch repair proficient endometrial cancer subgroup (median follow-up 34.3 months), 6-month progression-free survival rates were 51% (n = 66) with lenvatinib plus pembrolizumab versus 37% (n = 68) with physician's choice chemotherapy."],
  ["38302725-pfs-all-hr", "k775All", "progression-free-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer subgroup with previously treated advanced or recurrent endometrial cancer (n = 155; median follow-up 34.3 months), the progression-free survival hazard ratio for lenvatinib plus pembrolizumab versus physician's choice chemotherapy was 0.64 (95% CI 0.44 to 0.94)."],
  ["38302725-pfs-all-median", "k775All", "progression-free-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer endometrial cancer subgroup (n = 155; median follow-up 34.3 months), median progression-free survival was 7.2 months (95% CI 3.8 to 9.0; n = 77) with lenvatinib plus pembrolizumab versus 3.7 months (95% CI 3.6 to 5.6; n = 78) with physician's choice chemotherapy."],
  ["38302725-pfs-all-6m", "k775All", "progression-free-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer endometrial cancer subgroup (n = 155; median follow-up 34.3 months), 6-month progression-free survival rates were 54% (n = 77) with lenvatinib plus pembrolizumab versus 36% (n = 78) with physician's choice chemotherapy."],
  ["38302725-pfs-dmmr-hr", "k775Dmmr", "progression-free-survival", "k775EaDmmr",
    "In the KEYNOTE-775 East Asia mismatch repair deficient endometrial cancer subgroup (n = 11 versus n = 10; median follow-up 34.3 months), the progression-free survival hazard ratio for lenvatinib plus pembrolizumab versus physician's choice chemotherapy was 0.25 (95% CI 0.07 to 0.89)."],
  ["38302725-pfs-dmmr-median", "k775Dmmr", "progression-free-survival", "k775EaDmmr",
    "In the KEYNOTE-775 East Asia mismatch repair deficient endometrial cancer subgroup (median follow-up 34.3 months), median progression-free survival was not reached (95% CI 2.0 months to not reached; n = 11) with lenvatinib plus pembrolizumab versus 3.7 months (95% CI 1.2 to 7.2; n = 10) with physician's choice chemotherapy."],
  ["38302725-os-pmmr-hr", "k775Pmmr", "overall-survival", "k775EaNull",
    "In the KEYNOTE-775 East Asia mismatch repair proficient endometrial cancer subgroup (n = 66 versus n = 68; median follow-up 34.3 months), the overall survival hazard ratio for lenvatinib plus pembrolizumab versus physician's choice chemotherapy was 0.68 (95% CI 0.45 to 1.02), which crosses no effect."],
  ["38302725-os-pmmr-median", "k775Pmmr", "overall-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia mismatch repair proficient endometrial cancer subgroup (median follow-up 34.3 months), median overall survival was 17.7 months (95% CI 11.2 to 31.5; n = 66) with lenvatinib plus pembrolizumab versus 13.2 months (95% CI 10.5 to 15.5; n = 68) with physician's choice chemotherapy."],
  ["38302725-os-pmmr-12m", "k775Pmmr", "overall-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia mismatch repair proficient endometrial cancer subgroup (median follow-up 34.3 months), 12-month overall survival rates were 59% (n = 66) with lenvatinib plus pembrolizumab versus 54% (n = 68) with physician's choice chemotherapy."],
  ["38302725-os-all-hr", "k775All", "overall-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer endometrial cancer subgroup (n = 155; median follow-up 34.3 months), the overall survival hazard ratio for lenvatinib plus pembrolizumab versus physician's choice chemotherapy was 0.61 (95% CI 0.41 to 0.90)."],
  ["38302725-os-all-median", "k775All", "overall-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer endometrial cancer subgroup (n = 155; median follow-up 34.3 months), median overall survival was 20.6 months (95% CI 12.1 to 34.6; n = 77) with lenvatinib plus pembrolizumab versus 12.2 months (95% CI 10.4 to 15.5; n = 78) with physician's choice chemotherapy."],
  ["38302725-os-all-12m", "k775All", "overall-survival", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer endometrial cancer subgroup (n = 155; median follow-up 34.3 months), 12-month overall survival rates were 62% (n = 77) with lenvatinib plus pembrolizumab versus 52% (n = 78) with physician's choice chemotherapy."],
  ["38302725-os-dmmr-hr", "k775Dmmr", "overall-survival", "k775EaDmmr",
    "In the KEYNOTE-775 East Asia mismatch repair deficient endometrial cancer subgroup (n = 11 versus n = 10; median follow-up 34.3 months), the overall survival hazard ratio for lenvatinib plus pembrolizumab versus physician's choice chemotherapy was 0.31 (95% CI 0.08 to 1.26), which crosses no effect."],
  ["38302725-os-dmmr-median", "k775Dmmr", "overall-survival", "k775EaDmmr",
    "In the KEYNOTE-775 East Asia mismatch repair deficient endometrial cancer subgroup (median follow-up 34.3 months), median overall survival was not reached (95% CI 11.3 months to not reached; n = 11) with lenvatinib plus pembrolizumab versus 6.7 months (95% CI 1.2 months to not reached; n = 10) with physician's choice chemotherapy."],
  ["38302725-orr-pmmr", "k775Pmmr", "objective-response", "k775Ea",
    "In the KEYNOTE-775 East Asia mismatch repair proficient endometrial cancer subgroup, blinded central review objective response rate was 36% (95% CI 25 to 49; n = 66) with lenvatinib plus pembrolizumab versus 22% (95% CI 13 to 34; n = 68) with physician's choice chemotherapy."],
  ["38302725-cr-pmmr", "k775Pmmr", "complete-response", "k775Ea",
    "In the KEYNOTE-775 East Asia mismatch repair proficient endometrial cancer subgroup, complete response occurred in 6 of 66 (9.1%) patients with lenvatinib plus pembrolizumab versus 3 of 68 (4.4%) with physician's choice chemotherapy."],
  ["38302725-orr-all", "k775All", "objective-response", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer endometrial cancer subgroup, blinded central review objective response rate was 39% (95% CI 28 to 51; n = 77) with lenvatinib plus pembrolizumab versus 21% (95% CI 12 to 31; n = 78) with physician's choice chemotherapy."],
  ["38302725-cr-all", "k775All", "complete-response", "k775Ea",
    "In the KEYNOTE-775 East Asia all-comer endometrial cancer subgroup, complete response occurred in 9 of 77 (11.7%) patients with lenvatinib plus pembrolizumab versus 4 of 78 (5.1%) with physician's choice chemotherapy."],
  ["38302725-orr-dmmr", "k775Dmmr", "objective-response", "k775EaDmmr",
    "In the KEYNOTE-775 East Asia mismatch repair deficient endometrial cancer subgroup, objective response rate was 55% (95% CI 23 to 83; n = 11) with lenvatinib plus pembrolizumab versus 10% (95% CI 0 to 45; n = 10) with physician's choice chemotherapy."],
  ["38302725-ae-grade3to5", "k775All", "adverse-event", "k775EaSafety",
    "In the KEYNOTE-775 East Asia endometrial cancer safety population, grade 3 to 5 adverse events occurred in 68 of 77 (88.3%) patients receiving lenvatinib plus pembrolizumab versus 57 of 75 (76.0%) receiving physician's choice chemotherapy."],
  ["38302725-trae-grade3to5", "k775All", "adverse-event", "k775EaSafety",
    "In the KEYNOTE-775 East Asia endometrial cancer safety population, grade 3 to 5 treatment-related adverse events occurred in 57 of 77 (74.0%) patients receiving lenvatinib plus pembrolizumab versus 54 of 75 (72.0%) receiving physician's choice chemotherapy."],
  ["38302725-ae-discontinuation", "k775All", "treatment-discontinuation", "k775EaSafety",
    "In the KEYNOTE-775 East Asia endometrial cancer safety population, adverse events led to treatment discontinuation in 29 of 77 (37.7%) patients receiving lenvatinib plus pembrolizumab versus 5 of 75 (6.7%) receiving physician's choice chemotherapy."],
  ["38302725-trae-death", "k775All", "adverse-event", "k775EaSafety",
    "In the KEYNOTE-775 East Asia endometrial cancer safety population, deaths due to treatment-related adverse events occurred in none of 77 patients receiving lenvatinib plus pembrolizumab versus three of 75 (4.0%) receiving physician's choice chemotherapy."],

  // FIGHT phase 2 final analysis (38308771) — DOR left unbound (no duration-of-response endpoint).
  ["38308771-pfs-itt-hr", "fight", "progression-free-survival", "fightIttNull",
    "In the final analysis of the phase 2 FIGHT trial in first-line HER2-negative, FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma (n = 155; median PFS follow-up 6.8 months), bemarituzumab plus mFOLFOX6 versus placebo plus mFOLFOX6 gave a progression-free survival hazard ratio of 0.72 (95% CI 0.49 to 1.08), which includes no difference. The primary analysis of this phase 2 trial did not show a significant improvement in progression-free survival."],
  ["38308771-pfs-itt-median", "fight", "progression-free-survival", "fightItt",
    "In the final analysis of FIGHT in first-line FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma (n = 155), median investigator-assessed progression-free survival was 9.5 months (95% CI 7.3 to 13.7; n = 77) with bemarituzumab plus mFOLFOX6 versus 7.4 months (95% CI 5.7 to 8.4; n = 78) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-pfs-itt-12m", "fight", "progression-free-survival", "fightItt",
    "In the final analysis of FIGHT in first-line FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma, 12-month estimated progression-free survival was 45.5% (95% CI 32.7 to 57.5; n = 77) with bemarituzumab plus mFOLFOX6 versus 22.2% (95% CI 12.8 to 33.3; n = 78) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-os-itt-hr", "fight", "overall-survival", "fightIttNull",
    "In the final analysis of FIGHT in first-line HER2-negative, FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma (n = 155; median OS follow-up 13.5 months), bemarituzumab plus mFOLFOX6 versus placebo plus mFOLFOX6 gave an overall survival hazard ratio of 0.77 (95% CI 0.52 to 1.14), which includes no difference. The primary analysis of this phase 2 trial did not show a significant improvement in progression-free survival."],
  ["38308771-os-itt-median", "fight", "overall-survival", "fightItt",
    "In the final analysis of FIGHT in first-line FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma (n = 155; median OS follow-up 13.5 months), median overall survival was 19.2 months (95% CI 13.6 to 24.2; n = 77) with bemarituzumab plus mFOLFOX6 versus 13.5 months (95% CI 9.3 to 15.9; n = 78) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-os-itt-24m", "fight", "overall-survival", "fightItt",
    "In the final analysis of FIGHT in first-line FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma, 24-month overall survival was 39.7% (n = 77) with bemarituzumab plus mFOLFOX6 versus 28.6% (n = 78) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-orr-itt", "fight", "objective-response", "fightItt",
    "In the final analysis of FIGHT in first-line FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma, objective response rate was 48.1% (37 of 77; 95% CI 36.5 to 59.7) with bemarituzumab plus mFOLFOX6 versus 33.3% (26 of 78; 95% CI 23.1 to 44.9) with placebo plus mFOLFOX6."],
  ["38308771-cr-itt", "fight", "complete-response", "fightItt",
    "In the final analysis of FIGHT in first-line FGFR2b-selected advanced gastric or gastro-oesophageal junction adenocarcinoma, complete response occurred in 4 of 77 (5.2%) patients with bemarituzumab plus mFOLFOX6 versus 2 of 78 (2.6%) with placebo plus mFOLFOX6."],
  ["38308771-pfs-fgfr2b10-hr", "fight", "progression-free-survival", "fightFgfr2b10",
    "In the FIGHT prespecified subgroup with FGFR2b staining in at least 10% of tumour cells in first-line HER2-negative advanced gastric or gastro-oesophageal junction adenocarcinoma (n = 46 versus n = 52; minimum follow-up 24 months), bemarituzumab plus mFOLFOX6 versus placebo plus mFOLFOX6 gave a progression-free survival hazard ratio of 0.43 (95% CI 0.26 to 0.73). The primary analysis of this phase 2 trial did not show a significant improvement in progression-free survival."],
  ["38308771-pfs-fgfr2b10-median", "fight", "progression-free-survival", "fightFgfr2b10",
    "In the FIGHT prespecified subgroup with FGFR2b staining in at least 10% of tumour cells in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, median progression-free survival was 14.0 months (95% CI 7.2 to 19.0; n = 46) with bemarituzumab plus mFOLFOX6 versus 7.3 months (95% CI 5.4 to 8.2; n = 52) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-pfs-fgfr2b10-12m", "fight", "progression-free-survival", "fightFgfr2b10",
    "In the FIGHT prespecified subgroup with FGFR2b staining in at least 10% of tumour cells in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, 12-month progression-free survival was 54.4% (95% CI 36.6 to 69.2; n = 46) with bemarituzumab plus mFOLFOX6 versus 17.8% (95% CI 7.9 to 31.0; n = 52) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-os-fgfr2b10-hr", "fight", "overall-survival", "fightFgfr2b10",
    "In the FIGHT prespecified subgroup with FGFR2b staining in at least 10% of tumour cells in first-line HER2-negative advanced gastric or gastro-oesophageal junction adenocarcinoma (n = 46 versus n = 52; minimum follow-up 24 months), bemarituzumab plus mFOLFOX6 versus placebo plus mFOLFOX6 gave an overall survival hazard ratio of 0.52 (95% CI 0.31 to 0.85). The primary analysis of this phase 2 trial did not show a significant improvement in progression-free survival."],
  ["38308771-os-fgfr2b10-median", "fight", "overall-survival", "fightFgfr2b10",
    "In the FIGHT prespecified subgroup with FGFR2b staining in at least 10% of tumour cells in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, median overall survival was 24.7 months (95% CI 14.2 to 30.1; n = 46) with bemarituzumab plus mFOLFOX6 versus 11.1 months (95% CI 8.4 to 13.8; n = 52) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-os-fgfr2b10-24m", "fight", "overall-survival", "fightFgfr2b10",
    "In the FIGHT prespecified subgroup with FGFR2b staining in at least 10% of tumour cells in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, 24-month overall survival was 51.3% (n = 46) with bemarituzumab plus mFOLFOX6 versus 21.3% (n = 52) with placebo plus mFOLFOX6. The trial missed its primary endpoint."],
  ["38308771-orr-fgfr2b10", "fight", "objective-response", "fightFgfr2b10",
    "In the FIGHT prespecified FGFR2b-enriched subgroup in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, objective response rate was 56.5% (26 of 46; 95% CI 41.1 to 71.1) with bemarituzumab plus mFOLFOX6 versus 36.5% (19 of 52; 95% CI 23.6 to 51.0) with placebo plus mFOLFOX6."],
  ["38308771-cr-fgfr2b10", "fight", "complete-response", "fightFgfr2b10",
    "In the FIGHT prespecified FGFR2b-enriched subgroup in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, complete response occurred in 2 of 46 (4.3%) patients with bemarituzumab plus mFOLFOX6 versus 1 of 52 (1.9%) with placebo plus mFOLFOX6."],
  ["38308771-teae-grade3plus", "fight", "adverse-event", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, grade 3 or higher treatment-emergent adverse events occurred in 63 of 76 (82.9%) patients treated with bemarituzumab plus mFOLFOX6 versus 58 of 77 (75.3%) treated with placebo plus mFOLFOX6."],
  ["38308771-trae-grade3plus", "fight", "adverse-event", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, grade 3 or higher treatment-related adverse events occurred in 57 of 76 (75.0%) patients with bemarituzumab plus mFOLFOX6 versus 48 of 77 (62.3%) with placebo plus mFOLFOX6."],
  ["38308771-teae-serious", "fight", "adverse-event", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, serious treatment-emergent adverse events occurred in 26 of 76 (34.2%) patients with bemarituzumab plus mFOLFOX6 versus 28 of 77 (36.4%) with placebo plus mFOLFOX6."],
  ["38308771-teae-fatal", "fight", "adverse-event", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, fatal treatment-emergent adverse events occurred in 5 of 76 (6.6%) patients with bemarituzumab plus mFOLFOX6 versus 4 of 77 (5.2%) with placebo plus mFOLFOX6."],
  ["38308771-teae-discontinuation", "fight", "treatment-discontinuation", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, treatment-emergent adverse events led to discontinuation of bemarituzumab or placebo in 31 of 76 (40.8%) patients with bemarituzumab plus mFOLFOX6 versus 4 of 77 (5.2%) with placebo plus mFOLFOX6."],
  ["38308771-corneal-ae-any", "fight", "adverse-event", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, any-grade corneal adverse events occurred in 51 of 76 (67.1%) patients with bemarituzumab plus mFOLFOX6 versus 8 of 77 (10.4%) with placebo plus mFOLFOX6."],
  ["38308771-corneal-ae-grade3plus", "fight", "adverse-event", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, grade 3 or higher corneal adverse events occurred in 21 of 76 (27.6%) patients with bemarituzumab plus mFOLFOX6 versus 0 of 77 with placebo plus mFOLFOX6."],
  ["38308771-corneal-ae-discontinuation", "fight", "treatment-discontinuation", "fightSafety",
    "In the FIGHT safety analysis set in first-line advanced gastric or gastro-oesophageal junction adenocarcinoma, corneal disorders led to study drug discontinuation in 24 of 76 (31.6%) patients with bemarituzumab plus mFOLFOX6 versus 0 of 77 with placebo plus mFOLFOX6."],

  // ZUMA-7 subsequent antilymphoma therapies (38315832)
  ["38315832-received-3l", "zuma2l", "treatment-received", "zuma2lPostHoc",
    "In ZUMA-7 for early relapsed or primary refractory large B-cell lymphoma, subsequent third-line antilymphoma therapy was received by 84 of 180 (47%) patients randomised to second-line axicabtagene ciloleucel versus 127 of 179 (71%) randomised to standard of care."],
  ["38315832-soc-3l-pfs-median", "zumaSocCiVsOther", "progression-free-survival", "zumaSoc3l",
    "In ZUMA-7 among 127 standard-of-care arm patients receiving third-line therapy for relapsed or refractory large B-cell lymphoma (median PFS follow-up 16.6 months from third-line start), median progression-free survival was 6.3 months (95% CI 3.4 to 16.3; n = 68) with third-line cellular immunotherapy versus 1.9 months (95% CI 1.1 to 2.7; n = 59) with other third-line therapies."],
  ["38315832-soc-3l-pfs-12m", "zumaSocCiVsOther", "progression-free-survival", "zumaSoc3l",
    "In ZUMA-7 among 127 standard-of-care arm patients receiving third-line therapy for large B-cell lymphoma, 12-month progression-free survival from third-line start was 41% (n = 68) with third-line cellular immunotherapy versus 20% (n = 59) with other third-line therapies."],
  ["38315832-soc-3l-os-median", "zumaSocCiVsOther", "overall-survival", "zumaSoc3l",
    "In ZUMA-7 among 127 standard-of-care arm patients receiving third-line therapy for large B-cell lymphoma (median OS follow-up 20.0 months from third-line start), median overall survival was 16.3 months (95% CI 8.7 to not estimable; n = 68) with third-line cellular immunotherapy versus 9.5 months (95% CI 6.6 to 15.4; n = 59) with other third-line therapies."],
  ["38315832-soc-3l-os-12m", "zumaSocCiVsOther", "overall-survival", "zumaSoc3l",
    "In ZUMA-7 among 127 standard-of-care arm patients receiving third-line therapy for large B-cell lymphoma, 12-month overall survival from third-line start was 56% (n = 68) with third-line cellular immunotherapy versus 41% (n = 59) with other third-line therapies."],
  ["38315832-soc-3l-ci-orr", "zumaSocCiSingle", "objective-response", "zumaSocSingle",
    "In ZUMA-7 among 68 standard-of-care arm patients who received off-protocol third-line cellular immunotherapy for large B-cell lymphoma, investigator-assessed objective response rate was 57% (95% CI 45 to 69)."],
  ["38315832-soc-3l-ci-cr", "zumaSocCiSingle", "complete-response", "zumaSocSingle",
    "In ZUMA-7 among 68 standard-of-care arm patients who received off-protocol third-line cellular immunotherapy for large B-cell lymphoma, investigator-assessed complete response rate was 34% (95% CI 23 to 46)."],
  ["38315832-soc-any-ci-orr", "zumaSocCiSingle", "objective-response", "zumaSocSingle",
    "In ZUMA-7 among 100 standard-of-care arm patients who received off-protocol subsequent cellular immunotherapy in any line for large B-cell lymphoma, investigator-assessed objective response rate was 54% (95% CI 44 to 64)."],
  ["38315832-soc-any-ci-cr", "zumaSocCiSingle", "complete-response", "zumaSocSingle",
    "In ZUMA-7 among 100 standard-of-care arm patients who received off-protocol subsequent cellular immunotherapy in any line for large B-cell lymphoma, investigator-assessed complete response rate was 30% (95% CI 21 to 40)."],
  ["38315832-soc-any-ci-os-hr", "zumaSocCiVsOther", "overall-survival", "zumaAnyLineCox",
    "In ZUMA-7 standard-of-care arm patients receiving subsequent therapy for large B-cell lymphoma (n = 127; median OS follow-up 20.0 months), receiving cellular immunotherapy in any subsequent line versus no cellular immunotherapy was associated with a time-varying overall survival hazard ratio of 0.33 (95% CI 0.16 to 0.68)."],
  ["38315832-axicel-3l-pfs-median", "zumaAxi3lCompare", "progression-free-survival", "zumaAxi3l",
    "In ZUMA-7 among 84 axicabtagene ciloleucel arm patients receiving third-line therapy for large B-cell lymphoma (median PFS follow-up 15.7 months from third-line start), median progression-free survival was 1.7 months (95% CI 1.4 to 2.0; n = 60) with third-line chemotherapy, 3.5 months (95% CI 1.1 to not estimable; n = 8) with third-line axi-cel retreatment, and 3.5 months (95% CI 0.8 to 5.9; n = 16) with other third-line therapies."],
  ["38315832-axicel-3l-os-median", "zumaAxi3lCompare", "overall-survival", "zumaAxi3l",
    "In ZUMA-7 among 84 axicabtagene ciloleucel arm patients receiving third-line therapy for large B-cell lymphoma (median OS follow-up 18.6 months from third-line start), median overall survival was 8.1 months (95% CI 5.8 to 11.5; n = 60) with third-line chemotherapy, not reached (95% CI 8.7 to not estimable; n = 8) with third-line axi-cel retreatment, and 8.6 months (95% CI 5.5 to not estimable; n = 16) with other third-line therapies."],
  ["38315832-axicel-3l-chemo-orr", "zumaAxiChemoSingle", "objective-response", "zumaAxiSingle",
    "In ZUMA-7 among 60 axicabtagene ciloleucel arm patients who received third-line chemotherapy for large B-cell lymphoma, investigator-assessed objective response rate was 25% (95% CI 15 to 38)."],
  ["38315832-axicel-3l-chemo-cr", "zumaAxiChemoSingle", "complete-response", "zumaAxiSingle",
    "In ZUMA-7 among 60 axicabtagene ciloleucel arm patients who received third-line chemotherapy for large B-cell lymphoma, investigator-assessed complete response rate was 13% (95% CI 6 to 25)."],
  ["38315832-axicel-3l-chemo-sct-rate", "zumaAxiChemoSingle", "treatment-received", "zumaAxiSingle",
    "In ZUMA-7 among 60 axicabtagene ciloleucel arm patients who received third-line chemotherapy for large B-cell lymphoma, 10 of 60 (17%) proceeded to stem cell transplantation (9 autologous and 1 allogeneic)."],
  ["38315832-axicel-3l-chemo-sct-pfs", "zumaAxiSctVsNoSct", "progression-free-survival", "zumaAxiSct",
    "In ZUMA-7 among 60 axicabtagene ciloleucel arm patients receiving third-line chemotherapy for large B-cell lymphoma (median PFS follow-up 15.7 months), median progression-free survival from third-line start was 11.5 months (95% CI 2.4 to not estimable; n = 10) for those who reached stem cell transplantation versus 1.6 months (95% CI 1.2 to 1.8; n = 50) for those who did not."],
  ["38315832-axicel-3l-chemo-sct-os", "zumaAxiSctVsNoSct", "overall-survival", "zumaAxiSct",
    "In ZUMA-7 among 60 axicabtagene ciloleucel arm patients receiving third-line chemotherapy for large B-cell lymphoma (median OS follow-up 18.6 months), median overall survival from third-line start was 17.5 months (95% CI 2.4 to not estimable; n = 10) for those who reached stem cell transplantation versus 7.2 months (95% CI 4.8 to 9.1; n = 50) for those who did not."],
  ["38315832-axicel-3l-ci-orr", "zumaAxiRetreatSingle", "objective-response", "zumaAxiRetreat",
    "In ZUMA-7 among 8 axicabtagene ciloleucel arm initial responders who received on-protocol third-line axi-cel retreatment for large B-cell lymphoma, investigator-assessed objective response rate was 75%."],
  ["38315832-axicel-3l-ci-cr", "zumaAxiRetreatSingle", "complete-response", "zumaAxiRetreat",
    "In ZUMA-7 among 8 axicabtagene ciloleucel arm initial responders who received on-protocol third-line axi-cel retreatment for large B-cell lymphoma, investigator-assessed complete response rate was 50%."],
  ["38315832-axicel-any-ci-os-hr", "zumaAxiCiVsOther", "overall-survival", "zumaAnyLineCox",
    "In ZUMA-7 axicabtagene ciloleucel arm patients receiving subsequent therapy for large B-cell lymphoma (n = 84; median OS follow-up 18.6 months), subsequent cellular immunotherapy in any line versus other therapy was associated with a time-varying overall survival hazard ratio of 0.22 (95% CI 0.07 to 0.66)."],
  ["38315832-axicel-any-chemo-os-hr", "zumaAxiChemoVsOther", "overall-survival", "zumaAnyLineChemo",
    "In ZUMA-7 axicabtagene ciloleucel arm patients receiving subsequent therapy for large B-cell lymphoma (n = 84; median OS follow-up 18.6 months), subsequent chemotherapy in any line versus other therapy gave a time-varying overall survival hazard ratio of 1.50 (95% CI 0.58 to 3.89), which crosses no effect."],
  ["38315832-axicel-any-sct-os-hr", "zumaAxiSctVsOther", "overall-survival", "zumaAnyLineCox",
    "In ZUMA-7 axicabtagene ciloleucel arm patients receiving subsequent therapy excluding 6 who underwent transplant after third-line axi-cel retreatment (n = 76; median OS follow-up 18.6 months), subsequent stem cell transplantation in any line versus other therapy was associated with a time-varying overall survival hazard ratio of 0.39 (95% CI 0.17 to 0.88)."],
];

export const pool538 = definePool({
  pool: 538,
  results: batch,
  additions,
  designs,
  limits,
  readings,
  rules: {
    kind: (r, c) =>
      r.endpointType === "safety" || c.endpoint === "treatment-discontinuation"
        ? "safety"
        : descriptiveAnalysis(r) || r.groupBasis !== "assigned-treatment" || r.analysisMethod === "rpsft"
          ? "rate"
          : "effect",
    inference: (r) => {
      if (r.groupBasis === "single-group") return "single-arm";
      if (r.groupBasis === "received-treatment" || r.analysisMethod === "rpsft") return "observational-comparison";
      if ("subgroup" in r && r.subgroup?.formedAt === "after-randomization") return "observational-comparison";
      if ("subgroup" in r && r.subgroup) return "randomized-subgroup";
      return "randomized-comparison";
    },
    uncontrolled: {
      when: (r) => r.groupBasis === "single-group",
      note: "Single-group cohort with no concurrent comparator arm.",
    },
  },
});
