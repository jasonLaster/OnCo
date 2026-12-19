import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool546-trials-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const gistResected: Situation = { cancer: "gist", gistSetting: ["resected-high-risk"] };
const gistKit11: Situation = { cancer: "gist", gistSetting: ["resected-high-risk"], gistGenotype: ["kit-exon-11"] };
const gistKit9: Situation = { cancer: "gist", gistSetting: ["resected-high-risk"], gistGenotype: ["kit-exon-9"] };
const ovarianAdvanced: Situation = { cancer: "ovarian", clinicalStage: ["III", "IV"] };
const breastHrPos: Situation = {
  cancer: "breast-cancer",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  her2LowStatus: ["her2-low"],
  receptorStatus: ["hr-positive-her2-negative"],
};
const breastAll: Situation = {
  cancer: "breast-cancer",
  clinicalStage: ["IV"],
  phase: ["metastatic-later-line"],
  her2LowStatus: ["her2-low"],
  receptorStatus: ["hr-positive-her2-negative", "triple-negative"],
};
const cllRelapsed: Situation = {
  cancer: "cll",
  cllLine: ["relapsed-refractory"],
  cllPriorTargeted: ["targeted-therapy-naive", "venetoclax-exposed"],
};
const cllRelapsedTp53: Situation = {
  ...cllRelapsed,
  cllTp53Status: ["del17p-or-tp53-mutated"],
};

const imatinibOne: InterventionItem[] = [{ kind: "drug", id: "imatinib", qualifier: "one-year" }];
const imatinibThree: InterventionItem[] = [{ kind: "drug", id: "imatinib", qualifier: "three-years" }];
const ruptureObs: InterventionItem[] = [{ kind: "observation", id: "tumour-rupture" }];
const minorRuptureObs: InterventionItem[] = [{ kind: "observation", id: "minor-tumour-rupture" }];
const noRuptureObs: InterventionItem[] = [{ kind: "observation", id: "no-tumour-rupture" }];
const tpcStrategy: InterventionItem[] = [{ kind: "strategy", id: "investigator-choice-single-agent-chemotherapy" }];

type DesignKey =
  | "ssgRuptureProg"
  | "ssgMinorRuptureProg"
  | "ssgRuptureSingle"
  | "ssgOneVsThree"
  | "ssgKit11ThreeVsOne"
  | "ssgKit11ThreeSingle"
  | "ssgKit9Single"
  | "yo40268"
  | "db04AsianHrPos"
  | "db04AsianAll"
  | "alpineChina"
  | "alpineChinaTp53";

const designs: Record<DesignKey, PoolDesign> = {
  ssgRuptureProg: {
    slice: "gist-treatment",
    population: gistResected,
    intervention: [...ruptureObs],
    comparator: [...noRuptureObs],
    comparatorKind: "active",
  },
  ssgMinorRuptureProg: {
    slice: "gist-treatment",
    population: gistResected,
    intervention: [...minorRuptureObs],
    comparator: [...noRuptureObs],
    comparatorKind: "active",
  },
  ssgRuptureSingle: {
    slice: "gist-treatment",
    population: gistResected,
    intervention: ["imatinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "adjuvant-imatinib-one-or-three-years-in-ruptured-gist",
  },
  ssgOneVsThree: {
    slice: "gist-treatment",
    population: gistResected,
    intervention: [...imatinibOne],
    comparator: [...imatinibThree],
    comparatorKind: "active",
  },
  ssgKit11ThreeVsOne: {
    slice: "gist-treatment",
    population: gistKit11,
    intervention: [...imatinibThree],
    comparator: [...imatinibOne],
    comparatorKind: "active",
  },
  ssgKit11ThreeSingle: {
    slice: "gist-treatment",
    population: gistKit11,
    intervention: [...imatinibThree],
    comparator: [],
    comparatorKind: "none",
    regimen: "ruptured-gist-kit-exon-11-deletion-or-indel",
  },
  ssgKit9Single: {
    slice: "gist-treatment",
    population: gistKit9,
    intervention: ["imatinib"],
    comparator: [],
    comparatorKind: "none",
    regimen: "adjuvant-imatinib-one-or-three-years-in-ruptured-gist",
  },
  yo40268: {
    slice: "ovarian-maintenance",
    population: ovarianAdvanced,
    intervention: ["bevacizumab"],
    comparator: [],
    comparatorKind: "placebo",
    regimen: "concurrent-and-maintenance-with-carboplatin-paclitaxel",
  },
  db04AsianHrPos: {
    slice: "metastatic-hrpos",
    population: breastHrPos,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: [...tpcStrategy],
    comparatorKind: "active",
  },
  db04AsianAll: {
    slice: "metastatic-hrpos",
    population: breastAll,
    intervention: ["trastuzumab-deruxtecan"],
    comparator: [...tpcStrategy],
    comparatorKind: "active",
  },
  alpineChina: {
    slice: "cll-treatment",
    population: cllRelapsed,
    intervention: ["zanubrutinib"],
    comparator: ["ibrutinib"],
    comparatorKind: "active",
  },
  alpineChinaTp53: {
    slice: "cll-treatment",
    population: cllRelapsedTp53,
    intervention: ["zanubrutinib"],
    comparator: ["ibrutinib"],
    comparatorKind: "active",
  },
};

const additions: SliceAdditions = {
  "gist-treatment": {
    cohorts: [
      { id: "p546-ssgxviii-eff", trial: "ssgxviii", containedIn: "gist-ssg", n: 358, description: "SSG XVIII/AIO Efficacy Population: confirmed localised high-risk GIST without resected metastases." },
      { id: "p546-ssgxviii-rupture", trial: "ssgxviii", containedIn: "p546-ssgxviii-eff", n: 69, description: "SSG XVIII/AIO patients with ruptured GIST after retrospective modified Oslo classification." },
      { id: "p546-ssgxviii-rupture-kit11", trial: "ssgxviii", containedIn: "p546-ssgxviii-rupture", n: 31, description: "SSG XVIII/AIO patients with ruptured GIST and KIT exon 11 deletion or indel mutation." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [
      { id: "p546-yo40268-itt", trial: "yo40268", n: 100, description: "YO40268 ITT population: Chinese women with newly diagnosed FIGO stage III gross residual or stage IV ovarian, fallopian tube, or primary peritoneal cancer." },
      { id: "p546-yo40268-measurable", trial: "yo40268", containedIn: "p546-yo40268-itt", n: 52, description: "YO40268 patients with measurable residual disease at baseline." },
      { id: "p546-yo40268-responders", trial: "yo40268", containedIn: "p546-yo40268-measurable", n: 49, description: "YO40268 patients with investigator-assessed objective response." },
      { id: "p546-yo40268-safety", trial: "yo40268", containedIn: "p546-yo40268-itt", n: 99, description: "YO40268 safety evaluable population (as treated)." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p546-db04-asian-all", trial: "destiny-breast04", containedIn: "mhrpos-db04", n: 213, description: "DESTINY-Breast04 Asian subgroup: all randomised patients from Japan, China, Republic of Korea, and Taiwan." },
      { id: "p546-db04-asian-hrpos", trial: "destiny-breast04", containedIn: "p546-db04-asian-all", n: 188, description: "DESTINY-Breast04 Asian hormone receptor-positive subgroup." },
      { id: "p546-db04-asian-safety", trial: "destiny-breast04", containedIn: "p546-db04-asian-all", n: 210, description: "DESTINY-Breast04 Asian safety analysis set." },
      { id: "p546-db04-japan-safety", trial: "destiny-breast04", containedIn: "p546-db04-asian-safety", n: 85, description: "DESTINY-Breast04 Japan safety subgroup." },
      { id: "p546-db04-china-safety", trial: "destiny-breast04", containedIn: "p546-db04-asian-safety", n: 62, description: "DESTINY-Breast04 China safety subgroup." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "cll-treatment": {
    cohorts: [
      { id: "p546-alpine-china-itt", trial: "alpine", containedIn: "cll-alpine", n: 90, description: "ALPINE Chinese subgroup ITT population: adults with relapsed or refractory CLL or SLL enrolled in China." },
      { id: "p546-alpine-china-tp53", trial: "alpine", containedIn: "p546-alpine-china-itt", n: 30, description: "ALPINE Chinese subgroup with del(17p) or TP53 mutation." },
      { id: "p546-alpine-china-safety", trial: "alpine", containedIn: "p546-alpine-china-itt", n: 88, description: "ALPINE Chinese subgroup safety analysis set." },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
};

const limits = {
  ssgRetro: "Rupture status was classified retrospectively from medical records, some rupture records were unavailable, and p values were not adjusted for multiple testing. Rupture marks a worse outlook here. It does not show how well imatinib works.",
  ssgMinor: "Only a very small number of patients had a minor rupture, classification was retrospective, and p values were not adjusted for multiple testing. Rupture marks a worse outlook here. It does not show how well imatinib works.",
  ssgMv: "This post hoc multivariable model came from the efficacy population with some missing covariate values, and p values were not adjusted for multiple testing.",
  ssgMvDuration: "This post hoc multivariable model came from the efficacy population with some missing covariate values, and p values were not adjusted for multiple testing. Among all patients with ruptured tumours, the paper found no significant difference between the two durations, though that comparison may have had too few patients.",
  ssgKit11: "This post hoc mutational subgroup of ruptured tumours was small, with a single death in the 3-year group, so the estimates are fragile. P values were not adjusted for multiple testing, and treatments given after recurrence likely influenced overall survival. Among all patients with ruptured tumours, the paper found no significant difference between the two durations.",
  ssgKit9: "This post hoc mutational subset was very small and pooled both adjuvant imatinib duration arms.",
  yoBridging: "Because YO40268 was designed as a bridging trial in China, it was not powered for formal hypothesis testing on efficacy endpoints, and investigator assessment was used.",
  yoOs: "Overall survival data were immature at clinical cutoff with few deaths and median survival not reached; the interval crosses no effect.",
  yoOrr: "Responses were unconfirmed and measurable disease at baseline was imbalanced between treatment arms.",
  yoSafety: "Safety was analysed by treatment actually received rather than random allocation, and treatment duration was longer in the bevacizumab arm.",
  db04Asian: "This regional subgroup analysis of DESTINY-Breast04 was descriptive with no formal hypothesis testing or multiplicity adjustment, and survival time origin was not restated in this report.",
  db04AsianOsHr: "This regional subgroup analysis was descriptive with no formal hypothesis testing, and the confidence interval crosses no effect.",
  db04Safety: "This regional safety summary was descriptive, and median treatment duration was longer with trastuzumab deruxtecan than with chemotherapy.",
  db04CountryIld: "Country-level interstitial lung disease subsets were small and descriptive. They do not compare countries. The authors note that higher detection in Japan may reflect local monitoring practice as well as biology.",
  alpineChina: "This regional subgroup analysis of ALPINE in China was descriptive with no formal hypothesis testing, investigator assessment was open label, and survival time origin was not restated in this report.",
  alpineChinaOs: "This regional subgroup analysis of ALPINE in China was descriptive with no formal hypothesis testing. Few patients had died and median overall survival had not been reached in either group, so later follow-up could change this figure.",
  alpineChinaImprecise: "This regional subgroup analysis was descriptive with small numbers and no formal hypothesis testing, and the confidence interval crosses no effect.",
  alpineChinaSafety: "This regional safety analysis was descriptive in treated patients; two patients randomised to zanubrutinib did not receive study drug.",
};

type LimitKey = keyof typeof limits;

const readings: readonly PoolReading<DesignKey, LimitKey>[] = [
  // 38862742: SSG XVIII/AIO ruptured GIST
  ["38862742-rfs-rupture-vs-none", "ssgRuptureProg", "recurrence-free-survival", "ssgRetro", "In the SSG XVIII/AIO Efficacy Population of 358 patients with resected high-risk localised GIST treated with adjuvant imatinib, tumour rupture (69 patients) was associated with worse recurrence-free survival than no rupture (289 patients; HR 2.34, 95% CI 1.69 to 3.26, p < 0.001)."],
  ["38862742-os-rupture-vs-none", "ssgRuptureProg", "overall-survival", "ssgRetro", "In the SSG XVIII/AIO Efficacy Population of 358 patients with resected high-risk localised GIST treated with adjuvant imatinib, tumour rupture (69 patients) was associated with worse overall survival than no rupture (289 patients; HR 2.36, 95% CI 1.48 to 3.76, p < 0.001)."],
  ["38862742-rfs-10y-ruptured", "ssgRuptureSingle", "recurrence-free-survival", "ssgRetro", "Among 69 patients with ruptured high-risk localised GIST treated with adjuvant imatinib in SSG XVIII/AIO, 10-year recurrence-free survival from randomisation was 20.8%."],
  ["38862742-os-10y-ruptured", "ssgRuptureSingle", "overall-survival", "ssgRetro", "Among 69 patients with ruptured high-risk localised GIST treated with adjuvant imatinib in SSG XVIII/AIO, 10-year overall survival from randomisation was 58.8%."],
  ["38862742-rfs-minor-rupture", "ssgMinorRuptureProg", "recurrence-free-survival", "ssgMinor", "In the SSG XVIII/AIO Efficacy Population of high-risk localised GIST, patients with minor tumour rupture had worse recurrence-free survival than 289 patients without rupture (HR 2.24, 95% CI 1.04 to 4.81, p = 0.039)."],
  ["38862742-os-minor-rupture", "ssgMinorRuptureProg", "overall-survival", "ssgMinor", "In the SSG XVIII/AIO Efficacy Population of high-risk localised GIST, patients with minor tumour rupture had worse overall survival than 289 patients without rupture (HR 2.82, 95% CI 1.02 to 7.81, p = 0.037)."],
  ["38862742-rfs-mv-rupture", "ssgRuptureProg", "recurrence-free-survival", "ssgMv", "In the SSG XVIII/AIO multivariable Cox model for resected high-risk localised GIST, tumour rupture remained independently associated with worse recurrence-free survival versus no rupture (HR 2.34, 95% CI 1.66 to 3.28, p < 0.001)."],
  ["38862742-rfs-mv-1y-vs-3y", "ssgOneVsThree", "recurrence-free-survival", "ssgMvDuration", "In the SSG XVIII/AIO multivariable Cox model for resected high-risk localised GIST adjusting for rupture and other prognostic factors, 1-year adjuvant imatinib had worse recurrence-free survival than 3-year imatinib (HR 1.61, 95% CI 1.17 to 2.20, p = 0.003)."],
  ["38862742-os-mv-rupture", "ssgRuptureProg", "overall-survival", "ssgMv", "In the SSG XVIII/AIO multivariable Cox model for resected high-risk localised GIST, tumour rupture remained independently associated with worse overall survival versus no rupture (HR 2.50, 95% CI 1.53 to 4.08, p < 0.001)."],
  ["38862742-os-mv-1y-vs-3y", "ssgOneVsThree", "overall-survival", "ssgMvDuration", "In the SSG XVIII/AIO multivariable Cox model for resected high-risk localised GIST adjusting for rupture and other prognostic factors, 1-year adjuvant imatinib had worse overall survival than three-year imatinib (HR 1.98, 95% CI 1.22 to 3.20, p = 0.006)."],
  ["38862742-os-mv6-rupture", "ssgRuptureProg", "overall-survival", "ssgMv", "In the SSG XVIII/AIO multivariable Cox model adding age at study entry, tumour rupture remained independently associated with worse overall survival versus no rupture (HR 2.63, 95% CI 1.62 to 4.28, p < 0.001)."],
  ["38862742-os-mv6-1y-vs-3y", "ssgOneVsThree", "overall-survival", "ssgMvDuration", "In the SSG XVIII/AIO multivariable Cox model adding age at study entry, 1-year adjuvant imatinib remained associated with worse overall survival than 3-year imatinib (HR 1.92, 95% CI 1.19 to 3.11, p = 0.008)."],
  ["38862742-kit11-rfs-3y-vs-1y", "ssgKit11ThreeVsOne", "recurrence-free-survival", "ssgKit11", "In SSG XVIII/AIO among 31 patients with ruptured GIST harbouring a KIT exon 11 deletion or indel mutation, the recurrence-free survival hazard ratio for 3-year versus 1-year adjuvant imatinib was 0.45 (95% CI 0.19 to 1.04, p = 0.056), which crosses no effect."],
  ["38862742-kit11-os-3y-vs-1y", "ssgKit11ThreeVsOne", "overall-survival", "ssgKit11", "In SSG XVIII/AIO among 31 patients with ruptured GIST harbouring a KIT exon 11 deletion or indel mutation, the overall survival hazard ratio for 3-year versus 1-year adjuvant imatinib was 0.09 (95% CI 0.01 to 0.74, p = 0.016), an estimate that rests on a single death in the 3-year group."],
  ["38862742-kit11-os-10y-3y", "ssgKit11ThreeSingle", "overall-survival", "ssgKit11", "In SSG XVIII/AIO among 17 patients with ruptured GIST harbouring a KIT exon 11 deletion or indel mutation assigned to 3-year adjuvant imatinib, 10-year overall survival was 94.1% (1 death)."],
  ["38862742-discontinuation-ruptured", "ssgRuptureSingle", "treatment-discontinuation", "ssgRetro", "Among 69 patients with ruptured high-risk localised GIST in SSG XVIII/AIO, 18 (26.1%) discontinued adjuvant imatinib before the scheduled duration, including 8 who stopped because GIST recurred on imatinib."],
  ["38862742-kit9-recurrence-ruptured", "ssgKit9Single", "recurrence-free-survival", "ssgKit9", "In SSG XVIII/AIO among patients with ruptured GIST harbouring a KIT exon 9 mutation treated with adjuvant imatinib, all 13 of 13 tumours recurred."],

  // 38872480: YO40268 bevacizumab + CP in Chinese stage III/IV ovarian cancer
  ["38872480-pfs-hr", "yo40268", "progression-free-survival", "yoBridging", "In the YO40268 phase 3 bridging trial in 100 Chinese patients with newly diagnosed stage III or IV ovarian, fallopian tube, or primary peritoneal cancer, the investigator-assessed progression-free survival hazard ratio for bevacizumab plus carboplatin and paclitaxel versus placebo plus chemotherapy was 0.30 (stratified, 95% CI 0.17 to 0.53), with no formal hypothesis test planned."],
  ["38872480-pfs-median", "yo40268", "progression-free-survival", "yoBridging", "In YO40268 for Chinese patients with newly diagnosed stage III or IV ovarian, fallopian tube, or primary peritoneal cancer, median investigator-assessed progression-free survival was 22.6 months (95% CI 18.6 to not estimable) among 51 patients assigned bevacizumab plus chemotherapy versus 12.3 months (95% CI 9.5 to 15.0) among 49 assigned placebo plus chemotherapy."],
  ["38872480-pfs-12m", "yo40268", "progression-free-survival", "yoBridging", "In YO40268 for Chinese patients with newly diagnosed stage III or IV ovarian, fallopian tube, or primary peritoneal cancer, the 12-month investigator-assessed progression-free survival rate was 89.6% among 51 assigned bevacizumab plus chemotherapy versus 50.1% among 49 assigned placebo plus chemotherapy."],
  ["38872480-os-hr", "yo40268", "overall-survival", "yoOs", "In YO40268 among 100 Chinese patients with newly diagnosed stage III or IV ovarian, fallopian tube, or primary peritoneal cancer, immature overall survival showed 3 deaths with bevacizumab plus chemotherapy versus 6 with placebo plus chemotherapy (unstratified HR 0.47, 95% CI 0.12 to 1.88, crosses no effect)."],
  ["38872480-orr", "yo40268", "objective-response", "yoOrr", "In YO40268 among patients with measurable residual disease at baseline, unconfirmed investigator-assessed objective response occurred in 23 of 24 (96%, 95% CI 79 to 100) with bevacizumab plus chemotherapy versus 26 of 28 (93%, 95% CI 77 to 99) with placebo plus chemotherapy (difference 3 percentage points, 95% CI -13 to 19)."],
  ["38872480-cr", "yo40268", "complete-response", "yoOrr", "In YO40268 among patients with measurable residual disease at baseline, unconfirmed complete response occurred in 4 of 24 (17%) with bevacizumab plus chemotherapy versus 4 of 28 (14%) with placebo plus chemotherapy."],
  ["38872480-ae-grade34-any", "yo40268", "adverse-event", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, any-cause grade 3 or 4 adverse events occurred in 46 of 49 (93.9%) treated with bevacizumab plus chemotherapy versus 37 of 50 (74.0%) treated with placebo plus chemotherapy."],
  ["38872480-ae-grade34-tr", "yo40268", "adverse-event", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, treatment-related grade 3 or 4 adverse events occurred in 46 of 49 (93.9%) treated with bevacizumab plus chemotherapy versus 34 of 50 (68.0%) treated with placebo plus chemotherapy."],
  ["38872480-ae-serious-any", "yo40268", "adverse-event", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, serious adverse events occurred in 17 of 49 (34.7%) treated with bevacizumab plus chemotherapy versus 16 of 50 (32.0%) treated with placebo plus chemotherapy."],
  ["38872480-ae-grade5", "yo40268", "adverse-event", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, grade 5 adverse events occurred in 0 of 49 (0.0%) treated with bevacizumab plus chemotherapy and 0 of 50 (0.0%) treated with placebo plus chemotherapy."],
  ["38872480-ae-disc-any", "yo40268", "treatment-discontinuation", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, adverse events led to discontinuation of any study drug in 3 of 49 (6.1%) treated with bevacizumab plus chemotherapy versus 3 of 50 (6.0%) treated with placebo plus chemotherapy."],
  ["38872480-ae-disc-bev", "yo40268", "treatment-discontinuation", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, adverse events led to discontinuation of bevacizumab or placebo in 3 of 49 (6.1%) treated with bevacizumab plus chemotherapy versus 1 of 50 (2.0%) treated with placebo plus chemotherapy."],
  ["38872480-aesi-any", "yo40268", "adverse-event", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, any-grade adverse events of special interest for bevacizumab occurred in 37 of 49 (76%) with bevacizumab plus chemotherapy versus 20 of 50 (40%) with placebo plus chemotherapy."],
  ["38872480-aesi-grade34", "yo40268", "adverse-event", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, grade 3 or 4 adverse events of special interest for bevacizumab occurred in 8 of 49 (16%) with bevacizumab plus chemotherapy versus 4 of 50 (8%) with placebo plus chemotherapy."],
  ["38872480-ae-neutrophil", "yo40268", "adverse-event", "yoSafety", "In the YO40268 safety population for first-line advanced ovarian cancer in China, any-grade decreased neutrophil count occurred in 39 of 49 (80%) treated with bevacizumab plus chemotherapy versus 34 of 50 (68%) treated with placebo plus chemotherapy."],

  // 38884900: DESTINY-Breast04 Asian subgroup
  ["38884900-hrpos-pfs-hr", "db04AsianHrPos", "progression-free-survival", "db04Asian", "In the DESTINY-Breast04 Asian hormone receptor-positive HER2-low metastatic breast cancer subgroup (128 T-DXd versus 60 TPC), the blinded central review progression-free survival hazard ratio was 0.41 (95% CI 0.28 to 0.58)."],
  ["38884900-hrpos-pfs-median", "db04AsianHrPos", "progression-free-survival", "db04Asian", "In the DESTINY-Breast04 Asian hormone receptor-positive HER2-low metastatic breast cancer subgroup, median blinded central review progression-free survival was 10.9 months (95% CI 8.4 to 14.7) among 128 assigned trastuzumab deruxtecan versus 5.3 months (95% CI 4.2 to 6.8) among 60 assigned physician's choice chemotherapy."],
  ["38884900-hrpos-os-hr", "db04AsianHrPos", "overall-survival", "db04AsianOsHr", "In the DESTINY-Breast04 Asian hormone receptor-positive HER2-low metastatic breast cancer subgroup (128 T-DXd versus 60 TPC), the overall survival hazard ratio was 0.69 (95% CI 0.42 to 1.11), which crosses no effect."],
  ["38884900-hrpos-os-median", "db04AsianHrPos", "overall-survival", "db04Asian", "In the DESTINY-Breast04 Asian hormone receptor-positive HER2-low metastatic breast cancer subgroup, median overall survival was not reached (95% CI 20.8 months to not estimable) among 128 assigned trastuzumab deruxtecan versus 19.9 months (95% CI 16.7 to not estimable) among 60 assigned physician's choice chemotherapy."],
  ["38884900-hrpos-orr", "db04AsianHrPos", "objective-response", "db04Asian", "In the DESTINY-Breast04 Asian hormone receptor-positive HER2-low metastatic breast cancer subgroup, confirmed objective response occurred in 67 of 128 (52.3%, 95% CI 43.3 to 61.2) assigned trastuzumab deruxtecan versus 8 of 60 (13.3%, 95% CI 5.9 to 24.6) assigned physician's choice chemotherapy."],
  ["38884900-all-pfs-hr", "db04AsianAll", "progression-free-survival", "db04Asian", "In the DESTINY-Breast04 overall Asian subgroup of 213 patients with previously treated HER2-low metastatic breast cancer (147 T-DXd versus 66 TPC), the blinded central review progression-free survival hazard ratio was 0.38 (95% CI 0.27 to 0.53)."],
  ["38884900-all-pfs-median", "db04AsianAll", "progression-free-survival", "db04Asian", "In the DESTINY-Breast04 overall Asian subgroup with previously treated HER2-low metastatic breast cancer, median blinded central review progression-free survival was 10.9 months (95% CI 9.0 to 13.8) among 147 assigned trastuzumab deruxtecan versus 4.6 months (95% CI 2.8 to 6.4) among 66 assigned physician's choice chemotherapy."],
  ["38884900-all-os-hr", "db04AsianAll", "overall-survival", "db04Asian", "In the DESTINY-Breast04 overall Asian subgroup of 213 patients with previously treated HER2-low metastatic breast cancer (147 T-DXd versus 66 TPC), the overall survival hazard ratio was 0.61 (95% CI 0.39 to 0.95)."],
  ["38884900-all-os-median", "db04AsianAll", "overall-survival", "db04Asian", "In the DESTINY-Breast04 overall Asian subgroup with previously treated HER2-low metastatic breast cancer, median overall survival was not reached (95% CI 21.7 months to not estimable) among 147 assigned trastuzumab deruxtecan versus 19.9 months (95% CI 15.7 to not estimable) among 66 assigned physician's choice chemotherapy."],
  ["38884900-all-orr", "db04AsianAll", "objective-response", "db04Asian", "In the DESTINY-Breast04 overall Asian subgroup with previously treated HER2-low metastatic breast cancer, confirmed objective response occurred in 79 of 147 (53.7%, 95% CI 45.3 to 62.0) assigned trastuzumab deruxtecan versus 9 of 66 (13.6%, 95% CI 6.4 to 24.3) assigned physician's choice chemotherapy."],
  ["38884900-all-cr", "db04AsianAll", "complete-response", "db04Asian", "In the DESTINY-Breast04 overall Asian subgroup with previously treated HER2-low metastatic breast cancer, confirmed complete response occurred in 9 of 147 (6.1%) assigned trastuzumab deruxtecan versus 1 of 66 (1.5%) assigned physician's choice chemotherapy."],
  ["38884900-ae-grade3-teae", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, grade 3 or higher treatment-emergent adverse events occurred in 87 of 147 (59.2%) treated with trastuzumab deruxtecan versus 48 of 63 (76.2%) treated with physician's choice chemotherapy."],
  ["38884900-ae-serious-teae", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, serious treatment-emergent adverse events occurred in 38 of 147 (25.9%) treated with trastuzumab deruxtecan versus 15 of 63 (23.8%) treated with physician's choice chemotherapy."],
  ["38884900-ae-disc-teae", "db04AsianAll", "treatment-discontinuation", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, treatment-emergent adverse events associated with study drug discontinuation occurred in 26 of 147 (17.7%) treated with trastuzumab deruxtecan versus 4 of 63 (6.3%) treated with physician's choice chemotherapy."],
  ["38884900-ae-death-teae", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, treatment-emergent adverse events associated with death occurred in 2 of 147 (1.4%) treated with trastuzumab deruxtecan versus 1 of 63 (1.6%) treated with physician's choice chemotherapy."],
  ["38884900-ae-neutropenia-g3", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, grade 3 or higher drug-related neutropenia occurred in 24 of 147 (16.3%) treated with trastuzumab deruxtecan versus 38 of 63 (60.3%) treated with physician's choice chemotherapy."],
  ["38884900-ae-anemia-g3", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, grade 3 or higher drug-related anaemia occurred in 19 of 147 (12.9%) treated with trastuzumab deruxtecan versus 4 of 63 (6.3%) treated with physician's choice chemotherapy."],
  ["38884900-ae-leukopenia-g3", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, grade 3 or higher drug-related leukopenia occurred in 17 of 147 (11.6%) treated with trastuzumab deruxtecan versus 21 of 63 (33.3%) treated with physician's choice chemotherapy."],
  ["38884900-ae-lvef", "db04AsianAll", "cardiac-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, decreased left ventricular ejection fraction occurred in 3 of 147 (2.0%, all grade 2) treated with trastuzumab deruxtecan versus 0 of 63 treated with physician's choice chemotherapy."],
  ["38884900-ae-ild-any", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, adjudicated drug-related interstitial lung disease or pneumonitis of any grade occurred in 21 of 147 (14.3%) treated with trastuzumab deruxtecan versus 0 of 63 treated with physician's choice chemotherapy."],
  ["38884900-ae-ild-g3", "db04AsianAll", "adverse-event", "db04Safety", "In the DESTINY-Breast04 Asian safety analysis set, grade 3 adjudicated drug-related interstitial lung disease or pneumonitis occurred in 1 of 147 (0.7%) treated with trastuzumab deruxtecan versus 0 of 63 treated with physician's choice chemotherapy."],
  ["38884900-ae-ild-japan", "db04AsianAll", "adverse-event", "db04CountryIld", "In the DESTINY-Breast04 Japan safety subgroup, adjudicated drug-related interstitial lung disease or pneumonitis of any grade occurred in 15 of 56 (26.8%) treated with trastuzumab deruxtecan versus 0 of 29 treated with physician's choice chemotherapy."],
  ["38884900-ae-ild-china", "db04AsianAll", "adverse-event", "db04CountryIld", "In the DESTINY-Breast04 China safety subgroup, adjudicated drug-related interstitial lung disease or pneumonitis of any grade occurred in 5 of 45 (11.1%) treated with trastuzumab deruxtecan versus 0 of 17 treated with physician's choice chemotherapy."],

  // 38888616: ALPINE Chinese subgroup
  ["38888616-orr-inv", "alpineChina", "objective-response", "alpineChina", "In the ALPINE Chinese subgroup of relapsed or refractory CLL or SLL, investigator-assessed overall response occurred in 38 of 47 (80.9%, 95% CI 66.7 to 90.9) assigned zanubrutinib versus 31 of 43 (72.1%, 95% CI 56.3 to 84.7) assigned ibrutinib."],
  ["38888616-orr-irc", "alpineChina", "objective-response", "alpineChina", "In the ALPINE Chinese subgroup of relapsed or refractory CLL or SLL, independent review committee-assessed overall response occurred in 41 of 47 (87.2%, 95% CI 74.3 to 95.2) assigned zanubrutinib versus 33 of 43 (76.7%, 95% CI 61.4 to 88.2) assigned ibrutinib."],
  ["38888616-cr-inv", "alpineChina", "complete-response", "alpineChina", "In the ALPINE Chinese subgroup of relapsed or refractory CLL or SLL, investigator-assessed complete response occurred in 5 of 47 (10.6%) assigned zanubrutinib versus 4 of 43 (9.3%) assigned ibrutinib."],
  ["38888616-pfs-inv-hr", "alpineChina", "progression-free-survival", "alpineChina", "In the ALPINE Chinese subgroup of 90 patients with relapsed or refractory CLL or SLL, the investigator-assessed progression-free survival hazard ratio for zanubrutinib versus ibrutinib was 0.34 (95% CI 0.15 to 0.77) at a median follow-up of 22.6 months."],
  ["38888616-pfs-inv-median", "alpineChina", "progression-free-survival", "alpineChina", "In the ALPINE Chinese subgroup of relapsed or refractory CLL or SLL, median investigator-assessed progression-free survival was not reached among 47 assigned zanubrutinib versus 32.1 months (95% CI 21.4 to not evaluable) among 43 assigned ibrutinib."],
  ["38888616-pfs-inv-24m", "alpineChina", "progression-free-survival", "alpineChina", "In the ALPINE Chinese subgroup of relapsed or refractory CLL or SLL, the 24-month investigator-assessed progression-free survival rate was 84.1% (95% CI 69.5 to 92.1) among 47 assigned zanubrutinib versus 55.8% (95% CI 37.7 to 70.5) among 43 assigned ibrutinib."],
  ["38888616-pfs-inv-18m", "alpineChina", "progression-free-survival", "alpineChina", "In the ALPINE Chinese subgroup of relapsed or refractory CLL or SLL, the 18-month investigator-assessed progression-free survival rate was 88.9% (95% CI 75.3 to 95.2) among 47 assigned zanubrutinib versus 66.8% (95% CI 50.5 to 78.8) among 43 assigned ibrutinib."],
  ["38888616-tp53-pfs-inv-hr", "alpineChinaTp53", "progression-free-survival", "alpineChinaImprecise", "In the ALPINE Chinese subgroup of 30 patients with del(17p) or TP53-mutated relapsed or refractory CLL or SLL, the investigator-assessed progression-free survival hazard ratio for zanubrutinib versus ibrutinib was 0.49 (95% CI 0.14 to 1.67), which crosses no effect."],
  ["38888616-tp53-pfs-irc-hr", "alpineChinaTp53", "progression-free-survival", "alpineChinaImprecise", "In the ALPINE Chinese subgroup of 30 patients with del(17p) or TP53-mutated relapsed or refractory CLL or SLL, the independent review committee-assessed progression-free survival hazard ratio for zanubrutinib versus ibrutinib was 0.51 (95% CI 0.12 to 2.13), which crosses no effect."],
  ["38888616-tp53-pfs-inv-18m", "alpineChinaTp53", "progression-free-survival", "alpineChinaImprecise", "In the ALPINE Chinese subgroup with del(17p) or TP53-mutated relapsed or refractory CLL or SLL, the 18-month investigator-assessed progression-free survival rate was 73.3% (95% CI 43.6 to 89.1) among 16 assigned zanubrutinib versus 50.0% (95% CI 22.9 to 72.2) among 14 assigned ibrutinib."],
  ["38888616-os-hr", "alpineChina", "overall-survival", "alpineChinaImprecise", "In the ALPINE Chinese subgroup of 90 patients with relapsed or refractory CLL or SLL, 4 deaths occurred with zanubrutinib versus 8 with ibrutinib, with an overall survival hazard ratio of 0.45 (95% CI 0.14 to 1.50), which crosses no effect."],
  ["38888616-os-24m", "alpineChina", "overall-survival", "alpineChinaOs", "In the ALPINE Chinese subgroup of relapsed or refractory CLL or SLL, the 24-month overall survival rate was 91.1% (95% CI 78.0 to 96.6) among 47 assigned zanubrutinib versus 81.2% (95% CI 65.9 to 90.1) among 43 assigned ibrutinib."],
  ["38888616-ae-grade3-teae", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, grade 3 or higher treatment-emergent adverse events occurred in 29 of 45 (64.4%) treated with zanubrutinib versus 31 of 43 (72.1%) treated with ibrutinib."],
  ["38888616-ae-serious-teae", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, serious treatment-emergent adverse events occurred in 16 of 45 (35.6%) treated with zanubrutinib versus 22 of 43 (51.2%) treated with ibrutinib."],
  ["38888616-ae-disc-safety", "alpineChina", "treatment-discontinuation", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, treatment-emergent adverse events led to discontinuation in 3 of 45 (6.7%) treated with zanubrutinib versus 6 of 43 (14.0%) treated with ibrutinib."],
  ["38888616-ae-death-teae", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, treatment-emergent adverse events leading to death occurred in 2 of 45 (4.4%) treated with zanubrutinib versus 3 of 43 (7.0%) treated with ibrutinib."],
  ["38888616-ae-afib-any", "alpineChina", "cardiac-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, atrial fibrillation or flutter of any grade occurred in 0 of 45 treated with zanubrutinib versus 2 of 43 (4.7%) treated with ibrutinib."],
  ["38888616-ae-htn-g3", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, grade 3 or higher hypertension occurred in 2 of 45 (4.4%) treated with zanubrutinib versus 2 of 43 (4.7%) treated with ibrutinib."],
  ["38888616-ae-hemorrhage-any", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, any-grade haemorrhage occurred in 22 of 45 (48.9%) treated with zanubrutinib versus 15 of 43 (34.9%) treated with ibrutinib, with 0 grade 3 or higher events in either arm."],
  ["38888616-ae-infections-g3", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, grade 3 or higher infections occurred in 14 of 45 (31.1%) treated with zanubrutinib versus 16 of 43 (37.2%) treated with ibrutinib."],
  ["38888616-ae-neutropenia-g3", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, grade 3 or higher neutropenia occurred in 11 of 45 (24.4%) treated with zanubrutinib versus 13 of 43 (30.2%) treated with ibrutinib."],
  ["38888616-ae-spm", "alpineChina", "adverse-event", "alpineChinaSafety", "In the ALPINE Chinese safety analysis set for relapsed or refractory CLL or SLL, second primary malignancies occurred in 0 of 45 treated with zanubrutinib versus 5 of 43 (11.6%) treated with ibrutinib."],
];

export const pool546 = definePool({
  pool: 546,
  prefix: "p546-",
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r, c) =>
      r.endpointType === "safety"
        ? "safety"
        : descriptiveAnalysis(r) || c.design.comparatorKind === "none" || r.groupBasis === "measured-characteristic"
          ? "rate"
          : "effect",
    inference: (r, c) =>
      r.endpointType === "safety" || c.design.comparatorKind === "none"
        ? "rate-description"
        : r.groupBasis === "measured-characteristic"
          ? "prognostic-association"
          : r.subgroup
            ? "randomized-subgroup"
            : "randomized-comparison",
    uncontrolled: { when: (_r, c) => c.design.comparatorKind === "none", note: "There was no concurrent comparison group." },
  },
  readings,
});
