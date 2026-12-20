import batch from "../paper-results-fulltext-pool602-clinical-2026-12.json";
import type { Situation } from "@/lib/reasoning/situation";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const upperGiPop = {
  cancer: "metastatic-cancer",
  disease: ["solid-tumours"],
} as const satisfies Situation;

const hrposLowPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  her2LowStatus: ["her2-low"],
} as const satisfies Situation;

const hrnegLowPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  her2LowStatus: ["her2-low"],
} as const satisfies Situation;

const her2LowAllPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative", "triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  her2LowStatus: ["her2-low"],
} as const satisfies Situation;

const lazaratosAllPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive", "hr-positive-her2-negative", "triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const lazaratosCnsPop = {
  cancer: "breast-cancer",
  receptorStatus: ["her2-positive", "hr-positive-her2-negative", "triple-negative"],
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  cnsMetastasisStatus: ["stable-treated", "active-progressing"],
} as const satisfies Situation;

const ispyHer2NegPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative", "hr-positive-her2-negative"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const ispyHrposPop = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const ispyTnPop = {
  cancer: "breast-cancer",
  receptorStatus: ["triple-negative"],
  phase: ["neoadjuvant"],
} as const satisfies Situation;

const additions = {
  "cup-treatment": {
    cohorts: [
      { id: "p602-epic-itt", trial: "nct02853474", n: 470, description: "EPIC intention-to-treat population with metastatic upper gastrointestinal cancer (pancreatic, biliary tract, gastric/oesophagogastric junction, and oesophageal)" },
      { id: "p602-epic-pp", trial: "nct02853474", n: 468, containedIn: "p602-epic-itt", description: "EPIC per-protocol dataset at risk at randomisation" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p602-huppert-all", n: 84, description: "Huppert and colleagues, multicentre retrospective cohort of HER2-low metastatic breast cancer treated sequentially with trastuzumab deruxtecan and sacituzumab govitecan" },
      { id: "p602-huppert-hrpos-sg-tdxd", n: 24, containedIn: "p602-huppert-all", description: "Huppert and colleagues, HR-positive/HER2-low metastatic breast cancer treated with sacituzumab govitecan then trastuzumab deruxtecan" },
      { id: "p602-huppert-hrpos-tdxd-sg", n: 32, containedIn: "p602-huppert-all", description: "Huppert and colleagues, HR-positive/HER2-low metastatic breast cancer treated with trastuzumab deruxtecan then sacituzumab govitecan" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-tnbc": {
    cohorts: [
      { id: "p602-huppert-hrneg-sg-tdxd", n: 25, description: "Huppert and colleagues, HR-negative/HER2-low metastatic breast cancer treated with sacituzumab govitecan then trastuzumab deruxtecan" },
      { id: "p602-huppert-hrneg-tdxd-sg", n: 3, description: "Huppert and colleagues, HR-negative/HER2-low metastatic breast cancer treated with trastuzumab deruxtecan then sacituzumab govitecan" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-her2": {
    cohorts: [
      { id: "p602-lazaratos-all", n: 38, description: "Lazaratos and colleagues, single-centre retrospective cohort of heavily pretreated HER2-positive and HER2-low metastatic breast cancer treated with trastuzumab deruxtecan" },
      { id: "p602-lazaratos-eval", n: 33, containedIn: "p602-lazaratos-all", description: "Lazaratos and colleagues, RECIST-evaluable patients treated with trastuzumab deruxtecan" },
      { id: "p602-lazaratos-cns", n: 15, containedIn: "p602-lazaratos-all", description: "Lazaratos and colleagues, patients with central nervous system metastases at trastuzumab deruxtecan initiation" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "tnbc-residual": {
    cohorts: [
      { id: "p602-ispy2-pembro-mif", trial: "i-spy-2", n: 54, description: "I-SPY 2 pembrolizumab arm patients with HER2-negative early breast cancer evaluated by multiplex immunofluorescence" },
      { id: "p602-ispy2-pembro-hrpos-tilhigh", trial: "i-spy-2", n: 20, containedIn: "p602-ispy2-pembro-mif", description: "I-SPY 2 pembrolizumab arm HR-positive/HER2-negative patients with high tumour-infiltrating lymphocytes" },
      { id: "p602-ispy2-pembro-tn-tilhigh", trial: "i-spy-2", n: 22, containedIn: "p602-ispy2-pembro-mif", description: "I-SPY 2 pembrolizumab arm triple-negative patients with high tumour-infiltrating lymphocytes" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const designs = {
  epic: {
    slice: "cup-treatment",
    population: upperGiPop,
    intervention: [{ kind: "strategy", id: "early-palliative-care" }],
    comparator: [{ kind: "strategy", id: "standard-oncological-care" }],
    comparatorKind: "active",
  },
  epicSingle: {
    slice: "cup-treatment",
    population: upperGiPop,
    intervention: [{ kind: "strategy", id: "early-palliative-care" }],
    comparator: [],
    comparatorKind: "none",
  },
  huppertHrposSgTdxd: {
    slice: "metastatic-hrpos",
    population: hrposLowPop,
    intervention: ["sacituzumab-govitecan", "trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
  },
  huppertHrposTdxdSg: {
    slice: "metastatic-hrpos",
    population: hrposLowPop,
    intervention: ["trastuzumab-deruxtecan", "sacituzumab-govitecan"],
    comparator: [],
    comparatorKind: "none",
  },
  huppertHrnegSgTdxd: {
    slice: "metastatic-tnbc",
    population: hrnegLowPop,
    intervention: ["sacituzumab-govitecan", "trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
  },
  huppertHrnegTdxdSg: {
    slice: "metastatic-tnbc",
    population: hrnegLowPop,
    intervention: ["trastuzumab-deruxtecan", "sacituzumab-govitecan"],
    comparator: [],
    comparatorKind: "none",
  },
  huppertSeqComp: {
    slice: "metastatic-hrpos",
    population: her2LowAllPop,
    intervention: ["sacituzumab-govitecan", "trastuzumab-deruxtecan"],
    comparator: ["trastuzumab-deruxtecan", "sacituzumab-govitecan"],
    comparatorKind: "active",
  },
  huppertTdxdSafety: {
    slice: "metastatic-hrpos",
    population: her2LowAllPop,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
  },
  huppertSgSafety: {
    slice: "metastatic-hrpos",
    population: her2LowAllPop,
    intervention: ["sacituzumab-govitecan"],
    comparator: [],
    comparatorKind: "none",
  },
  lazaratosAll: {
    slice: "metastatic-her2",
    population: lazaratosAllPop,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
  },
  lazaratosCns: {
    slice: "metastatic-her2",
    population: lazaratosCnsPop,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: [],
    comparatorKind: "none",
  },
  ispyAll: {
    slice: "tnbc-residual",
    population: ispyHer2NegPop,
    intervention: ["pembrolizumab", "paclitaxel"],
    comparator: [],
    comparatorKind: "none",
  },
  ispyHrpos: {
    slice: "tnbc-residual",
    population: ispyHrposPop,
    intervention: ["pembrolizumab", "paclitaxel"],
    comparator: [],
    comparatorKind: "none",
  },
  ispyTn: {
    slice: "tnbc-residual",
    population: ispyTnPop,
    intervention: ["pembrolizumab", "paclitaxel"],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  epicPrimary: "The trial was open-label, pooled four upper gastrointestinal primary sites, and some patients in the early palliative care arm missed planned visits while some standard care patients received palliative care for worsening health.",
  epicSecondary: "EPIC did not meet its primary overall survival endpoint. This secondary analysis from an open-label trial across mixed upper gastrointestinal cancers had no formal multiplicity adjustment.",
  epicPp: "EPIC did not meet its primary overall survival endpoint. Per-protocol analyses censor patients at protocol deviations and can introduce selection bias.",
  epicSubgroup: "EPIC did not meet its primary overall survival endpoint. Subgroup interaction tests had limited power to detect modest differences across strata.",
  epicAdherence: "EPIC did not meet its primary overall survival endpoint. Visit completion describes intervention delivery in the experimental arm rather than a comparative treatment effect.",
  huppertObs: "This retrospective chart review across multiple centres was non-randomised, used investigator-assessed responses without formal RECIST reads, and pooled patients with varied prior therapies and intervening treatments.",
  huppertSmall: "This retrospective subgroup was very small and non-randomised, with investigator-assessed responses and no formal RECIST reads.",
  huppertSeq: "Treatment sequence was not randomised in this retrospective cohort; selection bias, prior therapy differences, and unmeasured confounding can influence survival comparisons between sequences.",
  huppertSafety: "Adverse events and discontinuation reasons were abstracted retrospectively from clinical charts and pharmacy records without central adjudication, and all patients received both antibody-drug conjugates sequentially.",
  lazaratosObs: "This small single-centre retrospective case series had no control group, mixed HER2-positive and HER2-low disease, and short follow-up.",
  lazaratosTte: "This small single-centre retrospective case series had no control group, short follow-up, and did not explicitly define the time origin for survival analyses.",
  lazaratosSafety: "This small single-centre retrospective case series had no control group and relied on chart review for adverse-event grading.",
  lazaratosConflict: "This small single-centre retrospective case series had no control group and reported conflicting adverse-event counts, grades, or denominators across the abstract, text, and Table.",
  ispyBio: "These biomarker-stratified response rates were exploratory and hypothesis-generating within a small adaptive trial arm, without concurrent multiplex immunofluorescence controls or external validation.",
} as const;

export const pool602 = definePool({
  pool: 602,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind(r) {
      if (r.endpointType === "safety") return "safety";
      if (!r.id.startsWith("39526177-")) return "rate";
      if (r.id === "39526177-epc-adherence") return "rate";
      if (descriptiveAnalysis(r)) return "rate";
      return "effect";
    },
    inference(r) {
      if (r.id.startsWith("39526177-")) {
        if (r.id === "39526177-epc-adherence") return "rate-description";
        return DEFAULT_RULES.inference(r, {} as never);
      }
      if (r.id === "40234477-rwos-seq-mva") return "observational-comparison";
      return "observational-rate";
    },
    uncontrolled: {
      when: r => !r.id.startsWith("39526177-"),
      note: "This estimate comes from an observational or exploratory analysis without a randomised concurrent control group.",
    },
  },
  readings: [
    // 39526177 — EPIC (RCT)
    ["39526177-os-hr", "epic", "overall-survival", "epicPrimary",
      "In EPIC for metastatic upper gastrointestinal cancer (470 patients, 435 deaths, median follow-up 46 months), early palliative care plus standard oncological care had a stratified overall survival hazard ratio of 1.04 (95% CI 0.86 to 1.26, P = 0.68) versus standard oncological care alone, crossing no effect."],
    ["39526177-os-median", "epic", "overall-survival", "epicPrimary",
      "In EPIC for metastatic upper gastrointestinal cancer (470 patients, 435 deaths), median overall survival was 7.0 months (95% CI 6.1 to 8.8) with early palliative care plus standard oncological care (233 patients) versus 8.6 months (95% CI 6.8 to 9.8) with standard oncological care alone (237 patients)."],
    ["39526177-os-1yr", "epic", "overall-survival", "epicPrimary",
      "In EPIC for metastatic upper gastrointestinal cancer, estimated 1-year overall survival was 33.1% (95% CI 27.1 to 39.2%) with early palliative care plus standard oncological care (233 patients) versus 32.3% (95% CI 26.4 to 38.3%) with standard oncological care alone (237 patients)."],
    ["39526177-os-pp-hr", "epic", "overall-survival", "epicPp",
      "In the EPIC per-protocol sensitivity analysis for metastatic upper gastrointestinal cancer, early palliative care plus standard oncological care had a stratified overall survival hazard ratio of 1.04 (95% CI 0.84 to 1.29, P = 0.71) versus standard oncological care alone, crossing no effect."],
    ["39526177-os-pp-median", "epic", "overall-survival", "epicPp",
      "In the EPIC per-protocol sensitivity analysis for metastatic upper gastrointestinal cancer, median overall survival was 7.4 months (95% CI 6.0 to 9.6) with early palliative care plus standard oncological care (231 patients) versus 8.6 months (95% CI 6.9 to 9.9) with standard oncological care alone (237 patients)."],
    ["39526177-os-int-site", "epic", "overall-survival", "epicSubgroup",
      "In EPIC for metastatic upper gastrointestinal cancer (470 patients), a pre-planned interaction test showed no statistically significant heterogeneity in the overall survival effect of early palliative care across primary tumour locations (P = 0.24)."],
    ["39526177-os-int-ecog", "epic", "overall-survival", "epicSubgroup",
      "In EPIC for metastatic upper gastrointestinal cancer (470 patients), a pre-planned interaction test showed no statistically significant heterogeneity in the overall survival effect of early palliative care across ECOG performance status groups (P = 0.17)."],
    ["39526177-qol-tudd-ghs", "epic", "quality-of-life", "epicSecondary",
      "In EPIC for metastatic upper gastrointestinal cancer, time until definitive deterioration in EORTC QLQ-C30 global health status had a hazard ratio of 1.02 (95% CI 0.84 to 1.24, P = 0.83) for early palliative care versus standard oncological care alone, crossing no effect."],
    ["39526177-qol-tudd-pain", "epic", "quality-of-life", "epicSecondary",
      "In EPIC for metastatic upper gastrointestinal cancer, time until definitive deterioration in EORTC QLQ-C30 pain had a hazard ratio of 0.99 (95% CI 0.82 to 1.19, P = 0.88) for early palliative care versus standard oncological care alone, crossing no effect."],
    ["39526177-chemo-last-month", "epic", "treatment-received", "epicSecondary",
      "In EPIC for metastatic upper gastrointestinal cancer, chemotherapy in the last month of life was given to 77 of 214 patients (36.0%) in the early palliative care arm versus 67 of 218 patients (30.7%) in the standard oncological care arm (P = 0.25)."],
    ["39526177-advanced-directive", "epic", "treatment-received", "epicSecondary",
      "In EPIC for metastatic upper gastrointestinal cancer, an advanced directive was completed by 38 of 212 patients (17.9%) in the early palliative care arm versus 26 of 215 patients (12.1%) in the standard oncological care arm (P = 0.091)."],
    ["39526177-epc-adherence", "epicSingle", "treatment-received", "epicAdherence",
      "In EPIC for metastatic upper gastrointestinal cancer, 216 of 233 patients (92.7%) randomised to early palliative care received at least one palliative care visit."],

    // 40234477 — Huppert et al. (Multicenter retrospective sequential ADCs in HER2-low mBC)
    ["40234477-hrpos-sg-tdxd-rwrr", "huppertHrposSgTdxd", "objective-response", "huppertObs",
      "In Huppert and colleagues' retrospective cohort of HR-positive, HER2-low metastatic breast cancer treated with sacituzumab govitecan then trastuzumab deruxtecan, investigator-assessed real-world response was 17 of 22 (77.3%) on sacituzumab govitecan and 8 of 23 (34.8%) on trastuzumab deruxtecan."],
    ["40234477-hrpos-tdxd-sg-rwrr", "huppertHrposTdxdSg", "objective-response", "huppertObs",
      "In Huppert and colleagues' retrospective cohort of HR-positive, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan then sacituzumab govitecan, investigator-assessed real-world response was 15 of 32 (46.9%) on trastuzumab deruxtecan and 5 of 29 (17.2%) on sacituzumab govitecan."],
    ["40234477-hrneg-sg-tdxd-rwrr", "huppertHrnegSgTdxd", "objective-response", "huppertObs",
      "In Huppert and colleagues' retrospective cohort of HR-negative, HER2-low metastatic breast cancer treated with sacituzumab govitecan then trastuzumab deruxtecan, investigator-assessed real-world response was 17 of 25 (68.0%) on sacituzumab govitecan and 7 of 21 (33.3%) on trastuzumab deruxtecan."],
    ["40234477-hrneg-tdxd-sg-rwrr", "huppertHrnegTdxdSg", "objective-response", "huppertSmall",
      "In Huppert and colleagues' retrospective cohort of HR-negative, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan then sacituzumab govitecan, investigator-assessed real-world response was 1 of 3 (33.3%) on trastuzumab deruxtecan and 0 of 2 (0.0%) on sacituzumab govitecan."],
    ["40234477-hrpos-sg-tdxd-rwos", "huppertHrposSgTdxd", "overall-survival", "huppertObs",
      "In Huppert and colleagues' retrospective cohort of HR-positive, HER2-low metastatic breast cancer treated with sacituzumab govitecan then trastuzumab deruxtecan (24 patients), median real-world overall survival was 22.8 months from start of sacituzumab govitecan and 7.8 months from start of trastuzumab deruxtecan."],
    ["40234477-hrpos-tdxd-sg-rwos", "huppertHrposTdxdSg", "overall-survival", "huppertObs",
      "In Huppert and colleagues' retrospective cohort of HR-positive, HER2-low metastatic breast cancer treated with trastuzumab deruxtecan then sacituzumab govitecan (32 patients), median real-world overall survival was 17.7 months from start of trastuzumab deruxtecan and 5.8 months from start of sacituzumab govitecan."],
    ["40234477-hrneg-sg-tdxd-rwos", "huppertHrnegSgTdxd", "overall-survival", "huppertObs",
      "In Huppert and colleagues' retrospective cohort of HR-negative, HER2-low metastatic breast cancer treated with sacituzumab govitecan then trastuzumab deruxtecan (25 patients), median real-world overall survival was 16.5 months from start of sacituzumab govitecan and 6.5 months from start of trastuzumab deruxtecan."],
    ["40234477-rwos-seq-mva", "huppertSeqComp", "overall-survival", "huppertSeq",
      "In Huppert and colleagues' retrospective cohort of 84 patients with HER2-low metastatic breast cancer (multivariable Cox model stratified by hormone receptor status), receiving sacituzumab govitecan before trastuzumab deruxtecan versus the reverse sequence had a real-world overall survival hazard ratio of 0.461 (95% CI 0.246 to 0.864, P = 0.016)."],
    ["40234477-tdxd-ild", "huppertTdxdSafety", "adverse-event", "huppertSafety",
      "In Huppert and colleagues' retrospective cohort of 84 patients with HER2-low metastatic breast cancer treated sequentially with trastuzumab deruxtecan and sacituzumab govitecan, 14 of 84 patients (16.7%) were diagnosed with any-grade interstitial lung disease or pneumonitis during trastuzumab deruxtecan."],
    ["40234477-tdxd-ild-g5", "huppertTdxdSafety", "adverse-event", "huppertSafety",
      "In Huppert and colleagues' retrospective cohort of 84 patients with HER2-low metastatic breast cancer treated sequentially with trastuzumab deruxtecan and sacituzumab govitecan, 3 of 84 patients (3.6%) developed fatal grade 5 interstitial lung disease or pneumonitis during trastuzumab deruxtecan."],
    ["40234477-tdxd-disc", "huppertTdxdSafety", "treatment-discontinuation", "huppertSafety",
      "In Huppert and colleagues' retrospective cohort of 84 patients with HER2-low metastatic breast cancer treated sequentially with trastuzumab deruxtecan and sacituzumab govitecan, 10 of 84 patients (11.9%) discontinued trastuzumab deruxtecan due to toxicity."],
    ["40234477-sg-disc", "huppertSgSafety", "treatment-discontinuation", "huppertSafety",
      "In Huppert and colleagues' retrospective cohort of 84 patients with HER2-low metastatic breast cancer treated sequentially with trastuzumab deruxtecan and sacituzumab govitecan, 8 of 84 patients (9.5%) discontinued sacituzumab govitecan due to toxicity."],

    // 39851917 — Lazaratos et al. (Single-centre retrospective T-DXd in HER2+ and HER2-low mBC)
    ["39851917-orr", "lazaratosAll", "objective-response", "lazaratosObs",
      "In Lazaratos and colleagues' retrospective cohort of heavily pretreated HER2-positive and HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 21 of 33 evaluable patients (63.6%) had an objective response by RECIST criteria."],
    ["39851917-cr", "lazaratosAll", "complete-response", "lazaratosObs",
      "In Lazaratos and colleagues' retrospective cohort of heavily pretreated HER2-positive and HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 3 of 33 evaluable patients (9.1%) had a complete response by RECIST criteria."],
    ["39851917-pfs", "lazaratosAll", "progression-free-survival", "lazaratosTte",
      "In Lazaratos and colleagues' retrospective cohort of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan (median follow-up 245 days), median progression-free survival was 301 days."],
    ["39851917-os", "lazaratosAll", "overall-survival", "lazaratosTte",
      "In Lazaratos and colleagues' retrospective cohort of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan (median follow-up 245 days), median overall survival was 434 days."],
    ["39851917-cns-os", "lazaratosCns", "overall-survival", "lazaratosTte",
      "In Lazaratos and colleagues' retrospective subgroup of 15 patients with central nervous system metastases from HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan (median follow-up 245 days), median overall survival was 420 days."],
    ["39851917-ae-g45", "lazaratosAll", "adverse-event", "lazaratosSafety",
      "In Lazaratos and colleagues' retrospective cohort of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, no patients experienced grade 4 or 5 toxicities."],
    ["39851917-ae-any", "lazaratosAll", "adverse-event", "lazaratosSafety",
      "In Lazaratos and colleagues' retrospective cohort of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 27 of 38 patients (71.1%) experienced an adverse event on treatment."],
    ["39851917-ae-g3", "lazaratosAll", "adverse-event", "lazaratosConflict",
      "In Lazaratos and colleagues' retrospective cohort of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, the adverse-event table reported 6 of 38 patients (15.8%) with grade 3 adverse events, whereas the text reported a lower count using a smaller denominator."],
    ["39851917-ae-pneumonitis", "lazaratosAll", "adverse-event", "lazaratosConflict",
      "In Lazaratos and colleagues' retrospective cohort of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 4 of 38 patients (10.5%) experienced pneumonitis; the abstract and text disagreed on the grade breakdown."],
    ["39851917-ae-disc", "lazaratosAll", "treatment-discontinuation", "lazaratosConflict",
      "In Lazaratos and colleagues' retrospective cohort of 38 heavily pretreated patients with HER2-positive or HER2-low metastatic breast cancer treated with trastuzumab deruxtecan, 3 of 38 patients (7.9%) stopped treatment due to adverse events."],

    // 39510069 — Campbell et al. (I-SPY 2 multi-platform biomarkers for neoadjuvant pembrolizumab)
    ["39510069-pcr-til-low", "ispyAll", "pathologic-complete-response", "ispyBio",
      "In Campbell and colleagues' I-SPY2 biomarker substudy of neoadjuvant pembrolizumab plus chemotherapy for HER2-negative early breast cancer, tumours with low tumour-infiltrating lymphocytes (under 12.5% of total cells) had a 0% pathological complete response rate across both receptor subtypes."],
    ["39510069-pcr-til-high", "ispyAll", "pathologic-complete-response", "ispyBio",
      "In Campbell and colleagues' I-SPY2 biomarker substudy of neoadjuvant pembrolizumab plus chemotherapy for HER2-negative early breast cancer, tumours with high tumour-infiltrating lymphocytes had a pathological complete response rate of 82% in triple-negative disease and 45% in HR-positive, HER2-negative disease."],
    ["39510069-pcr-hrpos-coloc", "ispyHrpos", "pathologic-complete-response", "ispyBio",
      "In Campbell and colleagues' I-SPY2 biomarker substudy of neoadjuvant pembrolizumab plus chemotherapy for HR-positive, HER2-negative early breast cancer with high tumour-infiltrating lymphocytes, pathological complete response was 69% with high PD-1 and PD-L1 colocalization versus 0% with low colocalization (7 of 20 had low colocalization)."],
    ["39510069-pcr-tn-coloc", "ispyTn", "pathologic-complete-response", "ispyBio",
      "In Campbell and colleagues' I-SPY2 biomarker substudy of neoadjuvant pembrolizumab plus chemotherapy for triple-negative early breast cancer with high tumour-infiltrating lymphocytes, pathological complete response was 100% with high PD-1 and PD-L1 spatial proximity compared with 82% in the triple-negative high-TIL group overall."],
  ],
});
