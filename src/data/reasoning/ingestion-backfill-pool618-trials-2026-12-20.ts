import batch from "../paper-results-fulltext-pool618-trials-2026-12-20.json";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./gastric-gej-treatment/bindings";
import { cpsFive } from "./gastric-gej-treatment/situations";
import { definePool, descriptiveAnalysis, type SliceAdditions } from "./ingestion-pool";

const fl: Situation = { cancer: "follicular-lymphoma", performanceStatus: ["0-1"], flSetting: ["relapsed-after-one-line", "relapsed-after-two-or-more-lines"] };
const mzl: Situation = { cancer: "marginal-zone-lymphoma", performanceStatus: ["0-1"] };
const backbone = { kind: "strategy", id: "rchop-or-bendamustine-rituximab" } as const;
const contrast = { intervention: ["ibrutinib", backbone], comparator: [backbone] };
const lymphoma = "indolent-mantle-lymphoma";
const selene = { slice: lymphoma, ...contrast, comparatorKind: "active" } as const;
const pooled = "SELENE pooled follicular and marginal zone lymphoma. The estimate does not isolate either disease.";
const uncertain = "The interval crosses no effect. The trial missed its primary endpoint.";
const subgroup = "The comparison does not establish that the treatment works differently by lymphoma type.";
const safety = "The analysis counted patients who started treatment. An event during treatment need not have been caused by the study drug.";
const hero = "These post hoc groups could overlap. HERO included men with local or recurrent disease as well as metastatic disease and did not formally compare these subgroups.";
const pro = "This exploratory analysis pooled stomach, junction and oesophageal cancers. Patients knew their treatment and the analysis excluded assessments after treatment stopped.";

// The pooled estimates apply to a union. Use a follicular lymphoma question
// with an explicit population gap and keep the two histology results separate.
const additions = {
  [lymphoma]: {
    cohorts: [
      { id: "p618-selene-all", trial: "selene", description: "SELENE, randomised", n: 403 },
      { id: "p618-selene-treated", trial: "selene", description: "SELENE, treated", n: 400, containedIn: "p618-selene-all" },
      { id: "p618-selene-responders", trial: "selene", description: "SELENE, responders", n: 367, containedIn: "p618-selene-all" },
      { id: "p618-selene-fl", trial: "selene", description: "SELENE, follicular lymphoma", n: 347, containedIn: "p618-selene-all" },
      { id: "p618-selene-mzl", trial: "selene", description: "SELENE, marginal zone lymphoma", n: 56, containedIn: "p618-selene-all" },
      { id: "p618-selene-fl-treated", trial: "selene", description: "SELENE, treated follicular lymphoma", n: 344, containedIn: "p618-selene-fl" },
      { id: "p618-selene-mzl-treated", trial: "selene", description: "SELENE, treated marginal zone lymphoma", n: 56, containedIn: "p618-selene-treated" },
    ],
    bindings: [
      { result: "37722354-pfs", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "progression-free-survival" },
      { result: "37722354-pfs-median", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "progression-free-survival" },
      { result: "37722354-os", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "overall-survival" },
      { result: "37722354-os-median", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "overall-survival" },
      { result: "37722354-fact", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "quality-of-life" },
      { result: "37722354-fact-median", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "quality-of-life" },
      { result: "37722354-os-year", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "overall-survival" },
      { result: "37722354-orr", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "objective-response" },
      { result: "37722354-cr", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "complete-response" },
      { result: "37722354-ae", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "adverse-event" },
      { result: "37722354-fatal", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "adverse-event" },
      { result: "37722354-severe", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "adverse-event" },
      { result: "37722354-serious", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "adverse-event" },
      { result: "37722354-dose", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "adverse-event" },
      { result: "37722354-stop", population: [fl, mzl], ...contrast, comparatorKind: "active", endpoint: "treatment-discontinuation" },
    ],
    claims: [
      { id: "37722354-pfs-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, the hazard ratio for progression-free survival was 0.81 (95% confidence interval 0.63 to 1.04) with ibrutinib versus placebo alongside chemoimmunotherapy. The interval crosses no effect.",
        evidence: [{ result: "37722354-pfs", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy.", imprecise: uncertain } }] },
      { id: "37722354-pfs-median-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, median progression-free survival was 40.5 months with ibrutinib and 23.8 months with placebo alongside chemoimmunotherapy. The primary test did not establish a benefit.",
        evidence: [{ result: "37722354-pfs-median", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-os-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, the hazard ratio for overall survival was 0.98 (95% confidence interval 0.69 to 1.4) with ibrutinib versus placebo alongside chemoimmunotherapy. The interval crosses no effect.",
        evidence: [{ result: "37722354-os", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy.", imprecise: uncertain } }] },
      { id: "37722354-os-median-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, neither group reached median overall survival with ibrutinib or placebo alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-os-median", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-fact-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "quality-of-life", timeOrigin: "randomization" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, the hazard ratio for time to worsening on the fact-lym subscale was 1.27 (95% confidence interval 0.98 to 1.64) with ibrutinib versus placebo alongside chemoimmunotherapy. The interval crosses no effect.",
        evidence: [{ result: "37722354-fact", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy.", imprecise: uncertain } }] },
      { id: "37722354-fact-median-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "quality-of-life", timeOrigin: "randomization" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, median time to worsening on the fact-lym subscale was 24.8 versus 37 months with ibrutinib versus placebo alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-fact-median", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-os-year-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, seven-year overall survival was 67.4% versus 68.3% with ibrutinib versus placebo alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-os-year", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-orr-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "objective-response" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, objective response occurred in 185 of 202 patients on ibrutinib and 182 of 201 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-orr", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-cr-claim", kind: "effect", situation: fl, ...contrast, outcome: { endpoint: "complete-response" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, complete response occurred in 111 of 202 patients on ibrutinib and 101 of 201 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-cr", direction: "supports", inference: "randomized-comparison", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-ae-claim", kind: "safety", situation: fl, ...contrast, outcome: { endpoint: "adverse-event" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, treatment-emergent adverse events occurred in 199 of 201 patients on ibrutinib and 197 of 199 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-ae", direction: "supports", inference: "rate-description", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-fatal-claim", kind: "safety", situation: fl, ...contrast, outcome: { endpoint: "adverse-event" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, fatal treatment-emergent adverse events occurred in 13 of 201 patients on ibrutinib and 13 of 199 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-fatal", direction: "supports", inference: "rate-description", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-severe-claim", kind: "safety", situation: fl, ...contrast, outcome: { endpoint: "adverse-event" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, grade 3 or higher treatment-emergent adverse events occurred in 172 of 201 patients on ibrutinib and 150 of 199 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-severe", direction: "supports", inference: "rate-description", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-serious-claim", kind: "safety", situation: fl, ...contrast, outcome: { endpoint: "adverse-event" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, serious treatment-emergent adverse events occurred in 112 of 201 patients on ibrutinib and 74 of 199 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-serious", direction: "supports", inference: "rate-description", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-dose-claim", kind: "safety", situation: fl, ...contrast, outcome: { endpoint: "adverse-event" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, adverse events leading to dose reduction of ibrutinib or placebo occurred in 41 of 201 patients on ibrutinib and 21 of 199 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-dose", direction: "supports", inference: "rate-description", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
      { id: "37722354-stop-claim", kind: "safety", situation: fl, ...contrast, outcome: { endpoint: "treatment-discontinuation" },
        statement: "In SELENE for previously treated follicular or marginal zone lymphoma, adverse events leading to discontinuation of ibrutinib or placebo occurred in 62 of 201 patients on ibrutinib and 37 of 199 on placebo, both alongside chemoimmunotherapy.",
        evidence: [{ result: "37722354-stop", direction: "supports", inference: "rate-description", applicability: { cancer: pooled, flSetting: "Both lymphoma types had relapsed or resisted treatment after prior chemoimmunotherapy." } }] },
    ],
    defeaters: [
      { id: "37722354-pfs-limit", target: { claim: "37722354-pfs-claim" }, basis: { result: "37722354-pfs" }, kind: "undercutting", status: "residual", statement: pooled + " " + uncertain },
      { id: "37722354-pfs-median-limit", target: { claim: "37722354-pfs-median-claim" }, basis: { result: "37722354-pfs-median" }, kind: "undercutting", status: "residual", statement: pooled },
      { id: "37722354-os-limit", target: { claim: "37722354-os-claim" }, basis: { result: "37722354-os" }, kind: "undercutting", status: "residual", statement: pooled + " " + uncertain },
      { id: "37722354-os-median-limit", target: { claim: "37722354-os-median-claim" }, basis: { result: "37722354-os-median" }, kind: "undercutting", status: "residual", statement: pooled },
      { id: "37722354-fact-limit", target: { claim: "37722354-fact-claim" }, basis: { result: "37722354-fact" }, kind: "undercutting", status: "residual", statement: pooled + " " + uncertain },
      { id: "37722354-fact-median-limit", target: { claim: "37722354-fact-median-claim" }, basis: { result: "37722354-fact-median" }, kind: "undercutting", status: "residual", statement: pooled },
      { id: "37722354-os-year-limit", target: { claim: "37722354-os-year-claim" }, basis: { result: "37722354-os-year" }, kind: "undercutting", status: "residual", statement: pooled },
      { id: "37722354-orr-limit", target: { claim: "37722354-orr-claim" }, basis: { result: "37722354-orr" }, kind: "undercutting", status: "residual", statement: pooled },
      { id: "37722354-cr-limit", target: { claim: "37722354-cr-claim" }, basis: { result: "37722354-cr" }, kind: "undercutting", status: "residual", statement: pooled },
      { id: "37722354-ae-limit", target: { claim: "37722354-ae-claim" }, basis: { result: "37722354-ae" }, kind: "undercutting", status: "residual", statement: pooled + " " + safety },
      { id: "37722354-fatal-limit", target: { claim: "37722354-fatal-claim" }, basis: { result: "37722354-fatal" }, kind: "undercutting", status: "residual", statement: pooled + " " + safety },
      { id: "37722354-severe-limit", target: { claim: "37722354-severe-claim" }, basis: { result: "37722354-severe" }, kind: "undercutting", status: "residual", statement: pooled + " " + safety },
      { id: "37722354-serious-limit", target: { claim: "37722354-serious-claim" }, basis: { result: "37722354-serious" }, kind: "undercutting", status: "residual", statement: pooled + " " + safety },
      { id: "37722354-dose-limit", target: { claim: "37722354-dose-claim" }, basis: { result: "37722354-dose" }, kind: "undercutting", status: "residual", statement: pooled + " " + safety },
      { id: "37722354-stop-limit", target: { claim: "37722354-stop-claim" }, basis: { result: "37722354-stop" }, kind: "undercutting", status: "residual", statement: pooled + " " + safety },
    ],
  },
  "gastric-gej-treatment": { cohorts: [], bindings: [], claims: [], defeaters: [] },
  "metastatic-prostate": {
    cohorts: [
      { id: "p618-hero-all", description: "HERO, treated", trial: "hero", n: 930 },
      { id: "p618-hero-bp", description: "HERO, antihypertensives", trial: "hero", n: 490, containedIn: "p618-hero-all" },
      { id: "p618-hero-clot", description: "HERO, antithrombotics", trial: "hero", n: 364, containedIn: "p618-hero-all" },
      { id: "p618-hero-lipid", description: "HERO, lipid-modifying agents", trial: "hero", n: 368, containedIn: "p618-hero-all" },
    ], bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

// No general adjuvant HER2 slice covers ShortHER. Testosterone suppression
// is not a PSA response. Keep these estimates and duration of response on the papers.
export const pool618 = definePool({
  pool: 618, results: batch, additions,
  designs: {
    fl: { ...selene, population: fl }, mzl: { ...selene, population: mzl },
    cm: { ...arms.cm, slice: "gastric-gej-treatment", population: cpsFive, comparatorKind: "active" },
    hero: { slice: "metastatic-prostate", population: { cancer: "prostate" }, intervention: ["relugolix"], comparator: ["leuprolide"], comparatorKind: "active" },
  },
  rules: { kind: r => descriptiveAnalysis(r) ? "rate" : r.endpointType === "safety" ? "safety" : "effect" },
  readings: [
    ["37713020-severe-0", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer, grade 3 or higher adverse events occurred in 112 of 622 men on relugolix and 63 of 308 on leuprolide."],
    ["37713020-serious-0", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer, serious adverse events occurred in 76 of 622 men on relugolix and 47 of 308 on leuprolide."],
    ["37713020-withdrawal-0", "hero", "treatment-discontinuation", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer, adverse events leading to withdrawal occurred in 22 of 622 men on relugolix and 1 of 308 on leuprolide."],
    ["37713020-fatal-0", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer, fatal adverse events occurred in 7 of 622 men on relugolix and 9 of 308 on leuprolide."],
    ["37713020-severe-1", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antihypertensives, grade 3 or higher adverse events occurred in 69 of 314 men on relugolix and 36 of 176 on leuprolide."],
    ["37713020-serious-1", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antihypertensives, serious adverse events occurred in 47 of 314 men on relugolix and 25 of 176 on leuprolide."],
    ["37713020-withdrawal-1", "hero", "treatment-discontinuation", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antihypertensives, adverse events leading to withdrawal occurred in 9 of 314 men on relugolix and 1 of 176 on leuprolide."],
    ["37713020-fatal-1", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antihypertensives, fatal adverse events occurred in 5 of 314 men on relugolix and 5 of 176 on leuprolide."],
    ["37713020-severe-2", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antithrombotics, grade 3 or higher adverse events occurred in 65 of 227 men on relugolix and 40 of 137 on leuprolide."],
    ["37713020-serious-2", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antithrombotics, serious adverse events occurred in 53 of 227 men on relugolix and 34 of 137 on leuprolide."],
    ["37713020-withdrawal-2", "hero", "treatment-discontinuation", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antithrombotics, adverse events leading to withdrawal occurred in 10 of 227 men on relugolix and 0 of 137 on leuprolide."],
    ["37713020-fatal-2", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking antithrombotics, fatal adverse events occurred in 6 of 227 men on relugolix and 8 of 137 on leuprolide."],
    ["37713020-severe-3", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking lipid-modifying agents, grade 3 or higher adverse events occurred in 52 of 244 men on relugolix and 32 of 124 on leuprolide."],
    ["37713020-serious-3", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking lipid-modifying agents, serious adverse events occurred in 37 of 244 men on relugolix and 22 of 124 on leuprolide."],
    ["37713020-withdrawal-3", "hero", "treatment-discontinuation", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking lipid-modifying agents, adverse events leading to withdrawal occurred in 8 of 244 men on relugolix and 0 of 124 on leuprolide."],
    ["37713020-fatal-3", "hero", "adverse-event", hero, "In the post hoc analysis of HERO participants with advanced prostate cancer taking lipid-modifying agents, fatal adverse events occurred in 4 of 244 men on relugolix and 6 of 124 on leuprolide."],
    ["37713657-fact", "cm", "quality-of-life", pro, "In the exploratory CheckMate 649 analysis of advanced stomach, junction or oesophageal cancer with a PD-L1 combined positive score of at least five, the hazard ratio for symptom deterioration on the FACT-Ga total was 0.75 (95% confidence interval 0.58 to 0.97) with first-line nivolumab plus chemotherapy versus chemotherapy."],
    ["37713657-gacs", "cm", "quality-of-life", pro, "In the exploratory CheckMate 649 analysis of advanced stomach, junction or oesophageal cancer with a PD-L1 combined positive score of at least five, the hazard ratio for symptom deterioration on the Gastric Cancer Subscale was 0.65 (95% confidence interval 0.5 to 0.83) with first-line nivolumab plus chemotherapy versus chemotherapy."],
    ["37713657-eq", "cm", "quality-of-life", pro, "In the exploratory CheckMate 649 analysis of advanced stomach, junction or oesophageal cancer with a PD-L1 combined positive score of at least five, the hazard ratio for symptom deterioration on the EQ-5D utility index was 0.8 (95% confidence interval 0.65 to 0.99) with first-line nivolumab plus chemotherapy versus chemotherapy."],
    ["37722354-fl", "fl", "progression-free-survival", subgroup, "In SELENE for previously treated follicular lymphoma, the hazard ratio for progression or death was 0.81 (95% confidence interval 0.63 to 1.05) with ibrutinib versus placebo alongside chemoimmunotherapy. The interval crosses no effect."],
    ["37722354-fl-median", "fl", "progression-free-survival", subgroup, "In SELENE for previously treated follicular lymphoma, median progression-free survival was 38.4 versus 20.6 months with ibrutinib versus placebo alongside chemoimmunotherapy."],
    ["37722354-mzl", "mzl", "progression-free-survival", subgroup, "In SELENE for previously treated marginal zone lymphoma, the hazard ratio for progression or death was 0.72 (95% confidence interval 0.31 to 1.68) with ibrutinib versus placebo alongside chemoimmunotherapy. The interval crosses no effect."],
    ["37722354-mzl-median", "mzl", "progression-free-survival", subgroup, "In SELENE for previously treated marginal zone lymphoma, median progression-free survival was not reached with ibrutinib and was 91.6 months with placebo alongside chemoimmunotherapy."],
    ["37722354-orr-mzl", "mzl", "objective-response", "Few patients had marginal zone lymphoma. These counts cannot establish a treatment advantage.", "In SELENE for previously treated marginal zone lymphoma, objective response occurred in 25 of 28 patients on ibrutinib and 23 of 28 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-cr-mzl", "mzl", "complete-response", "Few patients had marginal zone lymphoma. These counts cannot establish a treatment advantage.", "In SELENE for previously treated marginal zone lymphoma, complete response occurred in 18 of 28 patients on ibrutinib and 17 of 28 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-fatal-fl", "fl", "adverse-event", safety, "In SELENE for previously treated follicular lymphoma, fatal treatment-emergent adverse events occurred in 10 of 173 patients on ibrutinib and 11 of 171 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-fatal-mzl", "mzl", "adverse-event", safety, "In SELENE for previously treated marginal zone lymphoma, fatal treatment-emergent adverse events occurred in 3 of 28 patients on ibrutinib and 2 of 28 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-severe-fl", "fl", "adverse-event", safety, "In SELENE for previously treated follicular lymphoma, grade 3 or higher treatment-emergent adverse events occurred in 147 of 173 patients on ibrutinib and 123 of 171 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-severe-mzl", "mzl", "adverse-event", safety, "In SELENE for previously treated marginal zone lymphoma, grade 3 or higher treatment-emergent adverse events occurred in 25 of 28 patients on ibrutinib and 27 of 28 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-serious-fl", "fl", "adverse-event", safety, "In SELENE for previously treated follicular lymphoma, serious treatment-emergent adverse events occurred in 92 of 173 patients on ibrutinib and 56 of 171 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-serious-mzl", "mzl", "adverse-event", safety, "In SELENE for previously treated marginal zone lymphoma, serious treatment-emergent adverse events occurred in 20 of 28 patients on ibrutinib and 18 of 28 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-dose-fl", "fl", "adverse-event", safety, "In SELENE for previously treated follicular lymphoma, adverse events leading to dose reduction of ibrutinib or placebo occurred in 33 of 173 patients on ibrutinib and 18 of 171 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-dose-mzl", "mzl", "adverse-event", safety, "In SELENE for previously treated marginal zone lymphoma, adverse events leading to dose reduction of ibrutinib or placebo occurred in 8 of 28 patients on ibrutinib and 3 of 28 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-stop-fl", "fl", "treatment-discontinuation", safety, "In SELENE for previously treated follicular lymphoma, adverse events leading to discontinuation of ibrutinib or placebo occurred in 54 of 173 patients on ibrutinib and 30 of 171 on placebo, both alongside chemoimmunotherapy."],
    ["37722354-stop-mzl", "mzl", "treatment-discontinuation", safety, "In SELENE for previously treated marginal zone lymphoma, adverse events leading to discontinuation of ibrutinib or placebo occurred in 8 of 28 patients on ibrutinib and 7 of 28 on placebo, both alongside chemoimmunotherapy."],
  ],
});
