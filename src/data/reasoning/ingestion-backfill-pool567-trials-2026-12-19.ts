import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool567-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const mcrcPop = {
  cancer: "colorectal", clinicalStage: ["IV"], phase: ["metastatic-later-line"],
  priorCrcLines: ["two", "three-or-more"], crcChemoRefractory: ["yes"], performanceStatus: ["0-1"],
} as const satisfies Situation;

const paolaNonBrca = {
  cancer: "ovarian", clinicalStage: ["III", "IV"], ovarianGrade: ["high-grade"],
  platinumResponse: ["complete-or-partial", "no-evidence-of-disease"], firstLineBevacizumab: ["given"],
  tumourBrca: ["wild-type"],
} as const satisfies Situation;

const paolaNonBrcaHrdPos = {
  ...paolaNonBrca, hrdStatus: ["hrd-positive"],
} as const satisfies Situation;

const troikaPop = {
  cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["neoadjuvant"],
} as const satisfies Situation;

const astrumItt = {
  cancer: "esophageal", phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"],
  oesophagealHistology: ["squamous"], oesophagealCps: ["1-to-9", "10-or-more"],
} as const satisfies Situation;

const astrumCps19 = {
  ...astrumItt, oesophagealCps: ["1-to-9"],
} as const satisfies Situation;

const astrumCps10 = {
  ...astrumItt, oesophagealCps: ["10-or-more"],
} as const satisfies Situation;

const designs = {
  preconnect: {
    slice: "metastatic-colorectal", population: mcrcPop,
    intervention: ["trifluridine-tipiracil"], comparator: [], comparatorKind: "none",
  },
  preconnectNeut: {
    slice: "metastatic-colorectal", population: mcrcPop,
    intervention: [{ kind: "observation", id: "neutropenia-during-treatment" }],
    comparator: [{ kind: "observation", id: "no-neutropenia-during-treatment" }],
    comparatorKind: "observation",
  },
  preconnectSevNeut: {
    slice: "metastatic-colorectal", population: mcrcPop,
    intervention: [{ kind: "observation", id: "severe-neutropenia-during-treatment" }],
    comparator: [{ kind: "observation", id: "no-severe-neutropenia-during-treatment" }],
    comparatorKind: "observation",
  },
  paolaPanel: {
    slice: "ovarian-maintenance", population: paolaNonBrca,
    intervention: ["olaparib", "bevacizumab"], comparator: ["bevacizumab"], comparatorKind: "placebo",
  },
  paolaPanelHrdPos: {
    slice: "ovarian-maintenance", population: paolaNonBrcaHrdPos,
    intervention: ["olaparib", "bevacizumab"], comparator: ["bevacizumab"], comparatorKind: "placebo",
  },
  troika: {
    slice: "her2-residual", population: troikaPop,
    intervention: [{ kind: "drug", id: "trastuzumab", qualifier: "hd201" }],
    comparator: ["trastuzumab"], comparatorKind: "active",
  },
  troikaTpcr: {
    slice: "her2-residual", population: troikaPop,
    intervention: [{ kind: "observation", id: "tpcr-achieved" }],
    comparator: [{ kind: "observation", id: "residual-disease" }],
    comparatorKind: "observation",
  },
  troikaBpcr: {
    slice: "her2-residual", population: troikaPop,
    intervention: [{ kind: "observation", id: "bpcr-achieved" }],
    comparator: [{ kind: "observation", id: "no-bpcr" }],
    comparatorKind: "observation",
  },
  astrumItt: {
    slice: "oesophageal-treatment", population: astrumItt,
    intervention: ["serplulimab", "cisplatin", "fluorouracil"],
    comparator: ["cisplatin", "fluorouracil"], comparatorKind: "placebo",
  },
  astrumCps19: {
    slice: "oesophageal-treatment", population: astrumCps19,
    intervention: ["serplulimab", "cisplatin", "fluorouracil"],
    comparator: ["cisplatin", "fluorouracil"], comparatorKind: "placebo",
  },
  astrumCps10: {
    slice: "oesophageal-treatment", population: astrumCps10,
    intervention: ["serplulimab", "cisplatin", "fluorouracil"],
    comparator: ["cisplatin", "fluorouracil"], comparatorKind: "placebo",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  preconnectSingle: "Open-label single-arm early-access study with no comparator arm; assessment intervals followed local standard of care and overall survival was not assessed because patients withdrew once the drug became commercially available.",
  preconnectDot: "Subgroups by completed cycles are defined after treatment begins, so survival and response rise with duration of treatment by construction rather than showing a causal effect of longer dosing.",
  preconnectQol: "Restricted to non-censored patients with definitive global health status deterioration or death in a single-arm study; time origin for quality-of-life deterioration is not stated in the report.",
  preconnectNeut: "Observational exploratory time-dependent Cox association in a single-arm study; on-treatment neutropenia is a post-baseline event reflecting drug exposure rather than a randomised contrast.",
  paolaPanel: "Exploratory post hoc subgroup analysis from the primary PAOLA-1 data cutoff with small subgroup sizes, individual-gene arm imbalances and wide confidence intervals that cannot rule out benefit or harm; all patients also received bevacizumab.",
  troikaSurv: "Secondary survival endpoint analysed in the per-protocol set with no prespecified equivalence margin; newer post-relapse anti-HER2 therapies were not assessed.",
  troikaPcr: "Exploratory post-randomisation prognostic association pooling both treatment arms in the per-protocol set.",
  troikaSafety: "Descriptive post-treatment follow-up safety summary limited to patients entering the post-treatment analysis set; excludes treatment-period events.",
  astrumPfs: "Conducted solely at centres in China; baseline liver and lung metastases were not stratification factors; a small group of placebo-assigned patients received serplulimab in error but were analysed as randomised in the intention-to-treat set.",
  astrumOs: "Prespecified interim overall survival analysis conducted solely in China; Results and Figure 4b report one more death than the event count stated for the Methods alpha-spending adjustment, and subsequent immunotherapy use differed between arms.",
  astrumResp: "Secondary response endpoint in a China-only trial without formal multiplicity control across all secondary response comparisons.",
  astrumSub: "Prespecified subgroup analysis without formal interaction testing or multiplicity control in a China-only trial. Survival results are from an interim analysis.",
  astrumSafety: "As-treated safety set in a China-only trial, moving placebo-assigned patients who received serplulimab in error into the serplulimab safety arm; longer mean treatment exposure in the serplulimab group.",
} as const;

const additions = {
  "metastatic-colorectal": {
    cohorts: [
      { id: "p567-preconnect-treated", trial: "preconnect", n: 914, description: "PRECONNECT treated adults with refractory metastatic colorectal cancer receiving at least one dose of trifluridine/tipiracil" },
      { id: "p567-preconnect-qol-uncensored", trial: "preconnect", n: 422, containedIn: "p567-preconnect-treated", description: "PRECONNECT patients with non-censored global health status deterioration or death" },
      { id: "p567-preconnect-neutropenia-model", trial: "preconnect", n: 836, containedIn: "p567-preconnect-treated", description: "PRECONNECT patients with complete baseline prognostic data retained in the logistic regression model for neutropenia" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      { id: "p567-paola-predefined", trial: "paola-1", n: 54, containedIn: "paola-itt", description: "PAOLA-1 patients with non-BRCA HRR gene mutations on the predefined panel" },
      { id: "p567-paola-expanded", trial: "paola-1", n: 72, containedIn: "paola-itt", description: "PAOLA-1 patients with non-BRCA HRR gene mutations on the expanded panel" },
      { id: "p567-paola-restricted", trial: "paola-1", n: 30, containedIn: "paola-itt", description: "PAOLA-1 patients with non-BRCA HRR gene mutations on the restricted five-gene panel" },
      { id: "p567-paola-study19", trial: "paola-1", n: 79, containedIn: "paola-itt", description: "PAOLA-1 patients with non-BRCA HRR gene mutations on the Study 19 panel" },
      { id: "p567-paola-nova", trial: "paola-1", n: 44, containedIn: "paola-itt", description: "PAOLA-1 patients with non-BRCA HRR gene mutations on the NOVA panel" },
      { id: "p567-paola-ariel3", trial: "paola-1", n: 61, containedIn: "paola-itt", description: "PAOLA-1 patients with non-BRCA HRR gene mutations on the ARIEL3 panel" },
      { id: "p567-paola-expanded-hrd-pos", trial: "paola-1", n: 25, containedIn: "p567-paola-expanded", description: "PAOLA-1 expanded-panel non-BRCA HRRm subgroup with HRD-positive tumours (GIS >= 42)" },
      { id: "p567-paola-expanded-hrd-neg-unk", trial: "paola-1", containedIn: "p567-paola-expanded", description: "PAOLA-1 expanded-panel non-BRCA HRRm subgroup with HRD-negative or HRD-unknown tumours" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      { id: "p567-troika-mfas", trial: "troika", n: 502, description: "TROIKA modified full analysis set of randomised and treated patients with ERBB2-positive early breast cancer" },
      { id: "p567-troika-pps", trial: "troika", n: 474, containedIn: "p567-troika-mfas", description: "TROIKA per-protocol set without major protocol deviations affecting primary efficacy" },
      { id: "p567-troika-ptas", trial: "troika", n: 476, containedIn: "p567-troika-mfas", description: "TROIKA post-treatment safety analysis set (HD201 n = 234, referent trastuzumab n = 242)" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      { id: "p567-astrum007-itt", trial: "astrum-007", n: 551, description: "ASTRUM-007 intention-to-treat population with previously untreated PD-L1-positive (CPS >= 1) locally advanced or metastatic oesophageal squamous cell carcinoma" },
      { id: "p567-astrum007-cps-1-9", trial: "astrum-007", n: 310, containedIn: "p567-astrum007-itt", description: "ASTRUM-007 prespecified subgroup with PD-L1 1 <= CPS < 10" },
      { id: "p567-astrum007-cps-10plus", trial: "astrum-007", n: 241, containedIn: "p567-astrum007-itt", description: "ASTRUM-007 prespecified subgroup with PD-L1 CPS >= 10" },
      { id: "p567-astrum007-safety", trial: "astrum-007", n: 550, containedIn: "p567-astrum007-itt", description: "ASTRUM-007 safety set receiving at least one dose of study treatment" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool567 = definePool({
  pool: 567,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r, c) =>
      r.endpointType === "safety" || c.endpoint === "adverse-event" || c.endpoint === "treatment-discontinuation" || c.endpoint === "cardiac-event"
        ? "safety"
        : c.design.comparatorKind === "observation"
          ? "prognosis"
          : c.design.comparatorKind === "none" || descriptiveAnalysis(r)
            ? "rate"
            : "effect",
    inference: (r, c) => {
      if (r.endpointType === "safety") return "rate-description";
      if (c.design.comparatorKind === "none") return "single-arm";
      if (c.design.comparatorKind === "observation") return "prognostic-association";
      if (r.groupBasis === "received-treatment") return "observational-comparison";
      return r.subgroup ? "randomized-subgroup" : "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none" || c.design.comparatorKind === "observation",
      note: "No concurrent randomised control group supports a causal treatment effect.",
    },
  },
  readings: [
    // --- 36707808 PRECONNECT ---
    ["36707808-pfs-all", "preconnect", "progression-free-survival", "preconnectSingle",
      "In PRECONNECT (914 treated patients with previously treated metastatic colorectal cancer), median progression-free survival on single-arm trifluridine/tipiracil was 2.8 months (95% confidence interval 2.7 to 3.0 months)."],
    ["36707808-pfs-dot", "preconnect", "progression-free-survival", "preconnectDot",
      "In PRECONNECT post-baseline duration-of-treatment subgroups, median progression-free survival was 2.2 months (95% confidence interval 2.0 to 2.3) among 632 patients completing 0 to 3 cycles and 9.4 months (95% confidence interval 8.7 to 10.5) among 63 patients completing 8 or more cycles."],
    ["36707808-orr-all", "preconnect", "objective-response", "preconnectSingle",
      "In PRECONNECT (914 treated patients with metastatic colorectal cancer), the objective response rate with trifluridine/tipiracil was 2.1% (95% confidence interval 1.3% to 3.2%)."],
    ["36707808-orr-dot", "preconnect", "objective-response", "preconnectDot",
      "In PRECONNECT duration-of-treatment subgroups, the objective response rate was 0.6% (95% confidence interval 0.2% to 1.6%) in 632 patients completing 0 to 3 cycles, 4.6% (95% confidence interval 2.2% to 8.2%) in 219 completing 4 to 7 cycles, and 7.9% (95% confidence interval 2.6% to 17.6%) in 63 completing 8 or more cycles."],
    ["36707808-qol-ttd", "preconnect", "quality-of-life", "preconnectQol",
      "In PRECONNECT non-censored quality-of-life data (422 patients with refractory metastatic colorectal cancer on trifluridine/tipiracil), median time to definitive deterioration of global health status (10 points or more, or death) was 3.7 months (95% confidence interval 3.3 to 3.8)."],
    ["36707808-pfs-neutropenia-hr", "preconnectNeut", "progression-free-survival", "preconnectNeut",
      "In an exploratory time-dependent Cox analysis of PRECONNECT (914 patients on trifluridine/tipiracil), neutropenia occurrence during treatment was associated with a hazard ratio for progression or death of 0.36 (95% confidence interval 0.31 to 0.42)."],
    ["36707808-pfs-severe-neutropenia-hr", "preconnectSevNeut", "progression-free-survival", "preconnectNeut",
      "In an exploratory time-dependent Cox analysis of PRECONNECT (914 patients on trifluridine/tipiracil), severe neutropenia occurrence during treatment was associated with a hazard ratio for progression or death of 0.44 (95% confidence interval 0.38 to 0.51)."],
    ["36707808-ae-any", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, 883 of 914 patients (96.6%) treated with trifluridine/tipiracil for metastatic colorectal cancer experienced at least one treatment-emergent adverse event."],
    ["36707808-ae-grade3plus", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, 683 of 914 patients (74.7%) treated with trifluridine/tipiracil experienced a grade 3 or higher treatment-emergent adverse event."],
    ["36707808-trae-any", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, 721 of 914 patients (78.9%) treated with trifluridine/tipiracil experienced a treatment-related adverse event."],
    ["36707808-trae-grade3plus", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, 459 of 914 patients (50.2%) treated with trifluridine/tipiracil experienced a grade 3 or higher treatment-related adverse event."],
    ["36707808-sae-any", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, 335 of 914 patients (36.7%) treated with trifluridine/tipiracil reported a serious treatment-emergent adverse event."],
    ["36707808-sae-related", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, 97 of 914 patients (10.6%) treated with trifluridine/tipiracil reported at least one serious treatment-related adverse event."],
    ["36707808-ae-withdrawal", "preconnect", "treatment-discontinuation", "preconnectSingle",
      "In PRECONNECT, treatment-emergent adverse events led to study drug withdrawal in 195 of 914 patients (21.3%) receiving trifluridine/tipiracil."],
    ["36707808-ae-dose-reduction", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, treatment-emergent adverse events led to study drug dose reduction in 106 of 914 patients (11.6%) receiving trifluridine/tipiracil."],
    ["36707808-trae-dose-reduction", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, treatment-related adverse events led to study drug dose reduction in 93 of 914 patients (10.2%) receiving trifluridine/tipiracil."],
    ["36707808-ae-dose-delay", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, treatment-emergent adverse events led to study drug delay or temporary interruption in 481 of 914 patients (printed as 52.5%) receiving trifluridine/tipiracil."],
    ["36707808-trae-dose-delay", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, treatment-related adverse events led to study drug delay or temporary interruption in 384 of 914 patients (42.0%) receiving trifluridine/tipiracil."],
    ["36707808-trae-grade3plus-neutropenia", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, grade 3 or higher treatment-related neutropenia occurred in 348 of 914 patients (38.1%) treated with trifluridine/tipiracil."],
    ["36707808-trae-grade3plus-anaemia", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, grade 3 or higher treatment-related anaemia occurred in 66 of 914 patients (7.2%) treated with trifluridine/tipiracil."],
    ["36707808-trae-grade3plus-asthenia", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, grade 3 or higher treatment-related asthenia occurred in 31 of 914 patients (3.4%) treated with trifluridine/tipiracil."],
    ["36707808-trae-grade3plus-diarrhoea", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, grade 3 or higher treatment-related diarrhoea occurred in 28 of 914 patients (3.1%) treated with trifluridine/tipiracil."],
    ["36707808-trae-grade3plus-febrile-neutropenia", "preconnect", "adverse-event", "preconnectSingle",
      "In PRECONNECT, grade 3 or higher treatment-related febrile neutropenia occurred in 11 of 914 patients (1.2%) treated with trifluridine/tipiracil."],
    ["36707808-ae-grade3plus-cardiac", "preconnect", "cardiac-event", "preconnectSingle",
      "In PRECONNECT, grade 3 or higher treatment-emergent cardiac disorders occurred in 6 of 914 patients (0.7%) treated with trifluridine/tipiracil."],
    ["36707808-trae-grade3plus-cardiac", "preconnect", "cardiac-event", "preconnectSingle",
      "In PRECONNECT, grade 3 or higher treatment-related cardiac disorders occurred in 1 of 914 patients (0.1%) treated with trifluridine/tipiracil."],

    // --- 36716415 PAOLA-1 non-BRCA HRR gene panels ---
    ["36716415-pfs-hr-predefined", "paolaPanel", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with non-BRCA homologous recombination repair mutations on the predefined 13-gene panel (n = 54), the progression-free survival hazard ratio for maintenance olaparib plus bevacizumab versus placebo plus bevacizumab was 0.95 (95% confidence interval 0.49 to 1.94), crossing no effect."],
    ["36716415-pfs-hr-expanded", "paolaPanel", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with non-BRCA homologous recombination repair mutations on the expanded panel (n = 72), the progression-free survival hazard ratio for maintenance olaparib plus bevacizumab versus placebo plus bevacizumab was 1.01 (95% confidence interval 0.55 to 1.95), crossing no effect."],
    ["36716415-pfs-2y-restricted", "paolaPanel", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with non-BRCA homologous recombination repair mutations on the restricted five-gene panel (n = 30), two-year progression-free survival was 47.7% with olaparib plus bevacizumab versus 45.0% with placebo plus bevacizumab (11 vs 6 events; hazard ratio not calculated because fewer than 20 events occurred)."],
    ["36716415-pfs-hr-study19", "paolaPanel", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with non-BRCA homologous recombination repair mutations on the Study 19 panel (n = 79), the progression-free survival hazard ratio for maintenance olaparib plus bevacizumab versus placebo plus bevacizumab was 0.92 (95% confidence interval 0.51 to 1.73), crossing no effect."],
    ["36716415-pfs-hr-nova", "paolaPanel", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with non-BRCA homologous recombination repair mutations on the NOVA panel (n = 44), the progression-free survival hazard ratio for maintenance olaparib plus bevacizumab versus placebo plus bevacizumab was 1.83 (95% confidence interval 0.76 to 5.43), crossing no effect."],
    ["36716415-pfs-hr-ariel3", "paolaPanel", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with non-BRCA homologous recombination repair mutations on the ARIEL3 panel (n = 61), the progression-free survival hazard ratio for maintenance olaparib plus bevacizumab versus placebo plus bevacizumab was 1.35 (95% confidence interval 0.65 to 3.14), crossing no effect."],
    ["36716415-pfs-median-expanded-hrd-pos", "paolaPanelHrdPos", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with expanded-panel non-BRCA homologous recombination repair mutations and HRD-positive tumours (GIS of 42 or higher; n = 25), median progression-free survival was 28.1 months with olaparib plus bevacizumab versus 17.7 months with placebo plus bevacizumab."],
    ["36716415-pfs-median-expanded-hrd-neg-unk", "paolaPanel", "progression-free-survival", "paolaPanel",
      "In PAOLA-1 patients with expanded-panel non-BRCA homologous recombination repair mutations and HRD-negative (n = 33) or HRD-unknown (n = 14) tumours, median progression-free survival was 16.1 months with olaparib plus bevacizumab versus 16.6 months with placebo plus bevacizumab."],

    // --- 36721174 TROIKA final analysis ---
    ["36721174-efs-3y-pps", "troika", "event-free-survival", "troikaSurv",
      "In the TROIKA per-protocol set (n = 474) for ERBB2-positive early breast cancer, three-year event-free survival was 85.6% (95% confidence interval 80.28% to 89.52%) with HD201 (n = 238) and 84.9% (95% confidence interval 79.54% to 88.88%) with referent trastuzumab (n = 236)."],
    ["36721174-efs-logrank-pps", "troika", "event-free-survival", "troikaSurv",
      "In the TROIKA per-protocol set (HD201 n = 238, referent trastuzumab n = 236), the log-rank test showed no clear difference in event-free survival between arms (p = 0.938)."],
    ["36721174-efs-hr-pps", "troika", "event-free-survival", "troikaSurv",
      "In the TROIKA per-protocol set (n = 474), the adjusted event-free survival hazard ratio for HD201 versus referent trastuzumab was 1.02 (95% confidence interval 0.63 to 1.63; p = 0.945), showing no clear difference without an equivalence margin."],
    ["36721174-os-3y-pps", "troika", "overall-survival", "troikaSurv",
      "In the TROIKA per-protocol set (n = 474), three-year overall survival was 95.5% (95% confidence interval 91.90% to 97.59%) with HD201 (n = 238) and 96.0% (95% confidence interval 92.45% to 97.90%) with referent trastuzumab (n = 236)."],
    ["36721174-os-logrank-pps", "troika", "overall-survival", "troikaSurv",
      "In the TROIKA per-protocol set (HD201 n = 238, referent trastuzumab n = 236), the log-rank test showed no clear difference in overall survival between arms (p = 0.606)."],
    ["36721174-efs-by-tpcr-hr", "troikaTpcr", "event-free-survival", "troikaPcr",
      "Across both arms of the TROIKA per-protocol set (n = 474), achieving a locally assessed total pathological complete response was associated with an event-free survival hazard ratio of 0.53 (95% confidence interval 0.32 to 0.87; p = 0.013) compared with residual disease."],
    ["36721174-efs-events-by-tpcr", "troikaTpcr", "event-free-survival", "troikaPcr",
      "Across both arms of the TROIKA per-protocol set, event-free survival events occurred in 24 of 222 patients (10.8%) with locally assessed total pathological complete response versus 45 of 252 (17.9%) with residual disease."],
    ["36721174-efs-by-bpcr-hr", "troikaBpcr", "event-free-survival", "troikaPcr",
      "Across both arms of the TROIKA per-protocol set (n = 474), achieving a locally assessed breast pathological complete response was associated with an event-free survival hazard ratio of 0.54 (95% confidence interval 0.33 to 0.89; p = 0.014)."],
    ["36721174-ptae-any", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, any post-treatment adverse event occurred in 64 of 234 patients (27.4%) in the HD201 group and 72 of 242 (29.8%) in the referent trastuzumab group."],
    ["36721174-ptae-related", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, treatment-related post-treatment adverse events occurred in 21 of 234 patients (9.0%) with HD201 and 23 of 242 (9.5%) with referent trastuzumab."],
    ["36721174-ptae-grade3plus", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, grade 3 or higher post-treatment adverse events occurred in 7 of 234 patients (3.0%) with HD201 and 13 of 242 (5.4%) with referent trastuzumab."],
    ["36721174-ptae-serious", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, serious post-treatment adverse events occurred in 4 of 234 patients (1.7%) with HD201 and 5 of 242 (2.1%) with referent trastuzumab."],
    ["36721174-ptae-serious-related", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, 0 of 234 patients (0.0%) with HD201 and 0 of 242 (0.0%) with referent trastuzumab had a treatment-related serious post-treatment adverse event."],
    ["36721174-ptae-special-interest", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, post-treatment adverse events of special interest occurred in 35 of 234 patients (15.0%) with HD201 and 40 of 242 (16.5%) with referent trastuzumab."],
    ["36721174-ptae-cardiac", "troika", "cardiac-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, cardiac disorders occurred in 19 of 234 patients (8.1%) with HD201 and 27 of 242 (11.2%) with referent trastuzumab."],
    ["36721174-ptae-related-cardiac", "troika", "cardiac-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, treatment-related cardiac disorders occurred in 12 of 234 patients (5.1%) with HD201 and 11 of 242 (4.5%) with referent trastuzumab."],
    ["36721174-ptae-neoplasms", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, benign, malignant or unspecified neoplasms occurred in 16 of 234 patients (6.8%) with HD201 and 14 of 242 (5.8%) with referent trastuzumab."],
    ["36721174-ptae-blood", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, blood and lymphatic system disorders occurred in 12 of 234 patients (5.1%) with HD201 and 10 of 242 (4.1%) with referent trastuzumab."],
    ["36721174-ptae-related-blood", "troika", "adverse-event", "troikaSafety",
      "During the TROIKA post-treatment follow-up period, treatment-related blood and lymphatic system disorders occurred in 6 of 234 patients (2.6%) with HD201 and 1 of 242 (0.4%) with referent trastuzumab."],

    // --- 36732627 ASTRUM-007 ---
    ["36732627-pfs-irrc-hr", "astrumItt", "progression-free-survival", "astrumPfs",
      "At the final progression-free survival analysis of ASTRUM-007 (551 randomised patients with PD-L1-positive oesophageal squamous cell carcinoma), adding serplulimab to chemotherapy yielded a stratified hazard ratio of 0.60 (95% confidence interval 0.48 to 0.75; P < 0.0001) on blinded independent review, with median progression-free survival of 5.8 versus 5.3 months."],
    ["36732627-pfs-irrc-median", "astrumItt", "progression-free-survival", "astrumPfs",
      "At the final progression-free survival analysis of ASTRUM-007, median progression-free survival by blinded independent review was 5.8 months (95% confidence interval 5.7 to 6.9) with serplulimab plus chemotherapy (n = 368) versus 5.3 months (95% confidence interval 4.3 to 5.6) with placebo plus chemotherapy (n = 183; stratified hazard ratio 0.60)."],
    ["36732627-pfs-irrc-12m", "astrumItt", "progression-free-survival", "astrumPfs",
      "At the final progression-free survival analysis of ASTRUM-007, the 12-month progression-free survival rate on blinded independent review was 26% with serplulimab plus chemotherapy (n = 368) versus 9% with placebo plus chemotherapy (n = 183)."],
    ["36732627-pfs-inv-hr", "astrumItt", "progression-free-survival", "astrumPfs",
      "In ASTRUM-007 (551 randomised patients), investigator-assessed progression-free survival gave a stratified hazard ratio of 0.56 (95% confidence interval 0.45 to 0.70) for serplulimab plus chemotherapy versus placebo plus chemotherapy."],
    ["36732627-os-interim-hr", "astrumItt", "overall-survival", "astrumOs",
      "At the prespecified interim overall survival analysis of ASTRUM-007 (551 randomised patients with PD-L1-positive oesophageal squamous cell carcinoma), adding serplulimab to chemotherapy prolonged survival with a stratified hazard ratio of 0.68 (95% confidence interval 0.53 to 0.87; P = 0.0020) and median overall survival of 15.3 versus 11.8 months."],
    ["36732627-os-interim-median", "astrumItt", "overall-survival", "astrumOs",
      "At the prespecified interim overall survival analysis of ASTRUM-007, median overall survival was 15.3 months (95% confidence interval 14.0 to 18.6) with serplulimab plus chemotherapy (n = 368) versus 11.8 months (95% confidence interval 9.7 to 14.0) with placebo plus chemotherapy (n = 183)."],
    ["36732627-orr-confirmed-irrc", "astrumItt", "objective-response", "astrumResp",
      "In ASTRUM-007, the confirmed objective response rate by blinded independent review was 57.6% (95% confidence interval 52.4% to 62.7%) with serplulimab plus chemotherapy (n = 368) versus 42.1% (95% confidence interval 34.8% to 49.6%) with placebo plus chemotherapy (n = 183)."],
    ["36732627-orr-confirmed-irrc-or", "astrumItt", "objective-response", "astrumResp",
      "In ASTRUM-007 (551 randomised patients), the odds ratio for confirmed objective response by blinded independent review was 1.85 (95% confidence interval 1.29 to 2.65; P = 0.0007) favouring serplulimab plus chemotherapy over placebo plus chemotherapy."],
    ["36732627-cr-confirmed-irrc", "astrumItt", "complete-response", "astrumResp",
      "In ASTRUM-007, confirmed complete responses on blinded independent review occurred in 50 of 368 patients (14%) with serplulimab plus chemotherapy versus 12 of 183 (7%) with placebo plus chemotherapy."],
    ["36732627-orr-unconfirmed-irrc", "astrumItt", "objective-response", "astrumResp",
      "In ASTRUM-007, the unconfirmed objective response rate by blinded independent review was 65.8% with serplulimab plus chemotherapy (n = 368) versus 50.3% with placebo plus chemotherapy (n = 183)."],
    ["36732627-orr-unconfirmed-irrc-or", "astrumItt", "objective-response", "astrumResp",
      "In ASTRUM-007 (551 randomised patients), the odds ratio for unconfirmed objective response by blinded independent review was 1.93 (95% confidence interval 1.34 to 2.78; P = 0.0004) for serplulimab plus chemotherapy versus placebo plus chemotherapy."],
    ["36732627-pfs-hr-cps-1-9", "astrumCps19", "progression-free-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 1 to below 10 (n = 206 vs 104), the independent-review progression-free survival hazard ratio for serplulimab plus chemotherapy versus placebo plus chemotherapy was 0.70 (95% confidence interval 0.52 to 0.94)."],
    ["36732627-pfs-median-cps-1-9", "astrumCps19", "progression-free-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 1 to below 10, median independent-review progression-free survival was 5.7 months with serplulimab plus chemotherapy (n = 206) versus 5.3 months with placebo plus chemotherapy (n = 104)."],
    ["36732627-os-hr-cps-1-9", "astrumCps19", "overall-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 1 to below 10 (n = 206 vs 104), the interim overall survival hazard ratio for serplulimab plus chemotherapy versus placebo plus chemotherapy was 0.74 (95% confidence interval 0.54 to 1.03), crossing no effect."],
    ["36732627-os-median-cps-1-9", "astrumCps19", "overall-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 1 to below 10, median interim overall survival was 14.2 months with serplulimab plus chemotherapy (n = 206) versus 11.4 months with placebo plus chemotherapy (n = 104)."],
    ["36732627-pfs-hr-cps-10plus", "astrumCps10", "progression-free-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 10 or higher (n = 162 vs 79), the independent-review progression-free survival hazard ratio for serplulimab plus chemotherapy versus placebo plus chemotherapy was 0.48 (95% confidence interval 0.34 to 0.68)."],
    ["36732627-pfs-median-cps-10plus", "astrumCps10", "progression-free-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 10 or higher, median independent-review progression-free survival was 7.1 months with serplulimab plus chemotherapy (n = 162) versus 5.3 months with placebo plus chemotherapy (n = 79)."],
    ["36732627-os-hr-cps-10plus", "astrumCps10", "overall-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 10 or higher (n = 162 vs 79), the interim overall survival hazard ratio for serplulimab plus chemotherapy versus placebo plus chemotherapy was 0.59 (95% confidence interval 0.40 to 0.88)."],
    ["36732627-os-median-cps-10plus", "astrumCps10", "overall-survival", "astrumSub",
      "In the ASTRUM-007 prespecified subgroup with PD-L1 CPS of 10 or higher, median interim overall survival was 18.6 months with serplulimab plus chemotherapy (n = 162) versus 13.9 months with placebo plus chemotherapy (n = 79)."],
    ["36732627-trae-any", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), any-grade treatment-related adverse events occurred in 376 of 382 patients (98%) receiving serplulimab plus chemotherapy and 165 of 168 (98%) receiving placebo plus chemotherapy."],
    ["36732627-trae-grade3plus", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), grade 3 or higher treatment-related adverse events occurred in 201 of 382 patients (53%) receiving serplulimab plus chemotherapy and 81 of 168 (48%) receiving placebo plus chemotherapy."],
    ["36732627-trae-grade5", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), deaths due to treatment-related adverse events occurred in 11 of 382 patients (3%) receiving serplulimab plus chemotherapy and 3 of 168 (2%) receiving placebo plus chemotherapy."],
    ["36732627-trae-serious", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), treatment-related serious adverse events occurred in 139 of 382 patients (36%) receiving serplulimab plus chemotherapy and 54 of 168 (32%) receiving placebo plus chemotherapy."],
    ["36732627-trae-discontinuation", "astrumItt", "treatment-discontinuation", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), treatment-related adverse events led to treatment discontinuation in 130 of 382 patients (34%) receiving serplulimab plus chemotherapy and 39 of 168 (23%) receiving placebo plus chemotherapy."],
    ["36732627-irae-any", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), immune-related adverse events of any grade occurred in 132 of 382 patients (35%) receiving serplulimab plus chemotherapy and 30 of 168 (18%) receiving placebo plus chemotherapy."],
    ["36732627-irae-grade3plus", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), grade 3 or higher immune-related adverse events occurred in 33 of 382 patients (9%) receiving serplulimab plus chemotherapy and 4 of 168 (2%) receiving placebo plus chemotherapy."],
    ["36732627-irae-grade5", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set (n = 550), grade 5 immune-related adverse events occurred in 6 of 382 patients (2%) receiving serplulimab plus chemotherapy, with none in the placebo plus chemotherapy group (n = 168)."],
    ["36732627-teae-any", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, any-grade treatment-emergent adverse events occurred in 379 of 382 patients (99%) receiving serplulimab plus chemotherapy and 167 of 168 (99%) receiving placebo plus chemotherapy."],
    ["36732627-teae-grade3plus", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, grade 3 or higher treatment-emergent adverse events occurred in 243 of 382 patients (64%) receiving serplulimab plus chemotherapy and 99 of 168 (59%) receiving placebo plus chemotherapy."],
    ["36732627-trae-grade3plus-anemia", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, grade 3 or higher treatment-related anaemia occurred in 67 of 382 patients (18%) receiving serplulimab plus chemotherapy and 34 of 168 (20%) receiving placebo plus chemotherapy."],
    ["36732627-trae-grade3plus-neutrophil-decreased", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, grade 3 or higher treatment-related decreases in neutrophil count occurred in 71 of 382 patients (19%) receiving serplulimab plus chemotherapy and 29 of 168 (17%) receiving placebo plus chemotherapy."],
    ["36732627-trae-grade3plus-wbc-decreased", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, grade 3 or higher treatment-related decreases in white blood cell count occurred in 43 of 382 patients (11%) receiving serplulimab plus chemotherapy and 11 of 168 (7%) receiving placebo plus chemotherapy."],
    ["36732627-trae-grade3plus-platelet-decreased", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, grade 3 or higher treatment-related decreases in platelet count occurred in 15 of 382 patients (4%) receiving serplulimab plus chemotherapy and 3 of 168 (2%) receiving placebo plus chemotherapy."],
    ["36732627-trae-grade3plus-hyponatremia", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, grade 3 or higher treatment-related hyponatraemia occurred in 18 of 382 patients (5%) receiving serplulimab plus chemotherapy and 4 of 168 (2%) receiving placebo plus chemotherapy."],
    ["36732627-irae-hypothyroidism-any", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, any-grade immune-mediated hypothyroidism occurred in 41 of 382 patients (11%) receiving serplulimab plus chemotherapy and 4 of 168 (2%) receiving placebo plus chemotherapy."],
    ["36732627-irae-dermatitis-any", "astrumItt", "adverse-event", "astrumSafety",
      "In the ASTRUM-007 safety set, any-grade immune-mediated dermatitis occurred in 24 of 382 patients (6%) receiving serplulimab plus chemotherapy and 5 of 168 (3%) receiving placebo plus chemotherapy."],
  ],
});
