import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument-schema";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool531-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// MEQAPAG pooled several cancers and gives no estimate for any one of them. Breast cancer was only the most common site
// in Table 1, so the claims describe advanced solid tumours and stay out of the breast cancer evidence.
const mixed = { cancer: "metastatic-cancer", disease: ["solid-tumours"] } satisfies Situation;
const adherence = "The trial stopped early for futility. It mixed several cancers and gives no estimate for any one of them. Restricting the analysis to people who kept taking tablets may have changed the balance between groups.";
const safety = "The trial mixed several cancers. The safety analysis included everyone who took a dose. A person could have more than one event.";
const melatonin = [{ kind: "strategy" as const, id: "melatonin-supplementation" }];

// The efficacy rows cover only people who kept taking the tablets, a per-protocol set, so they describe what was seen.
type MixedReading = [string, Endpoint, ClaimInput["kind"], string, string, "randomization"?];
const mixedReadings: MixedReading[] = [
  ["qol", "quality-of-life", "rate", "Among 55 older adults with advanced solid tumours who completed both questionnaires in MEQAPAG, the change in global quality of life over three months did not clearly differ between melatonin and placebo (probabilistic index 0.52, 95% CI 0.38 to 0.67, p = 0.8).", adherence],
  ["qol-0", "quality-of-life", "rate", "At entry to MEQAPAG for older adults with advanced solid tumours, median global quality of life was 66.60 points in 30 people assigned melatonin and 58.30 in 28 assigned placebo.", "These scores describe the starting point before supplementation, across several cancers."],
  ["qol-1", "quality-of-life", "rate", "At three months in MEQAPAG for older adults with advanced solid tumours, median global quality of life was 66.60 points in 29 people on melatonin and 58.30 in 26 on placebo.", adherence],
  ["qol-2", "quality-of-life", "rate", "At six months in MEQAPAG for older adults with advanced solid tumours, median global quality of life was 50 points in 26 people assigned melatonin and 66.60 in 23 assigned placebo.", adherence],
  ["qol-3", "quality-of-life", "rate", "At twelve months in MEQAPAG for older adults with advanced solid tumours, median global quality of life was 66.60 points in 23 people assigned melatonin and 54.15 in 18 assigned placebo.", adherence],
  ["domains", "quality-of-life", "rate", "MEQAPAG found no clinically meaningful difference in quality-of-life subscales between melatonin and placebo in older adults with advanced solid tumours.", adherence],
  ["eld", "quality-of-life", "rate", "MEQAPAG reported no difference on the older adult quality-of-life questionnaire between melatonin and placebo in advanced solid tumours.", adherence],
  ["pfs", "progression-free-survival", "rate", "Among 59 older adults with advanced solid tumours meeting the MEQAPAG adherence criterion, median progression-free survival was not reached with melatonin and was 13 months with placebo.", adherence, "randomization"],
  ["os", "overall-survival", "rate", "Among 59 older adults with advanced solid tumours meeting the MEQAPAG adherence criterion, median overall survival was not reached with melatonin or placebo.", adherence, "randomization"],
  ["os-events", "overall-survival", "rate", "MEQAPAG recorded 4 deaths among 30 older adults with advanced solid tumours taking melatonin and 5 among 29 taking placebo in the per-protocol analysis.", adherence, "randomization"],
  ["ae", "adverse-event", "safety", "Among 97 older adults with advanced solid tumours in MEQAPAG, investigators attributed 9 adverse events to supplementation with melatonin and 3 to placebo.", safety],
  ["sae", "adverse-event", "safety", "Among 97 older adults with advanced solid tumours in MEQAPAG, there were 15 initial serious adverse event reports with melatonin and 18 with placebo.", safety],
  ["stop", "treatment-discontinuation", "rate", "In the MEQAPAG adherence analysis of 59 older adults with advanced solid tumours, 2 stopped melatonin and 1 stopped placebo.", adherence],
  ["tox-stop", "treatment-discontinuation", "safety", "In the MEQAPAG adherence analysis of older adults with advanced solid tumours, 2 of 30 people taking melatonin stopped because of toxicity.", adherence],
];
const meq = (key: string) => "41421991-" + key;
const bindings = mixedReadings.map(([key, endpoint]): ResultBindingInput => ({
  result: meq(key), population: mixed, intervention: melatonin, comparatorKind: "placebo", endpoint,
}));
const claims = mixedReadings.map(([key, endpoint, kind, statement, , timeOrigin]): ClaimInput => ({
  id: meq(key) + "-claim", statement, kind, situation: mixed, intervention: melatonin, outcome: { endpoint, timeOrigin },
  evidence: [{ result: meq(key), direction: "supports", applicability: {}, inference: "rate-description" }],
}));

const additions = {
  "cup-treatment": {
    bindings, claims,
    defeaters: mixedReadings.map(([key, , , , statement]) => ({
      id: meq(key) + "-claim-limit", target: { claim: meq(key) + "-claim" }, basis: { result: meq(key) },
      kind: "undercutting" as const, status: "residual" as const, statement,
    })),
    cohorts: [
      { id: "p531-meq", trial: "meqapag", n: 97, description: "Randomised MEQAPAG participants who took at least one dose" },
      { id: "p531-meq-pp", containedIn: "p531-meq", n: 59, description: "Participants who took at least two months of tablets" },
      { id: "p531-meq-pairs", containedIn: "p531-meq-pp", n: 55, description: "Participants with baseline and three-month global scores" },
    ],
  },
  "metastatic-hrpos": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p531-yin", trial: "tqb3616-iii-01", n: 293, description: "All women randomised to culmerciclib or placebo with fulvestrant" },
      { id: "p531-yin-ai", containedIn: "p531-yin", n: 172, description: "Prior aromatase inhibitors" },
      { id: "p531-yin-pr", containedIn: "p531-yin", description: "Progesterone receptor-negative disease" },
      { id: "p531-yin-low", containedIn: "p531-yin", n: 202, description: "Low HER2 expression" },
      { id: "p531-yin-resistant", containedIn: "p531-yin", n: 63, description: "Primary endocrine resistance" },
      { id: "p531-yin-measurable", containedIn: "p531-yin", n: 253, description: "Measurable disease in the response analysis, from the two arm denominators" },
      { id: "p531-yin-pp", containedIn: "p531-yin", n: 279, description: "Per-protocol population, from the arm sizes in Supplementary Table 2" },
      { id: "p531-yin-dor", containedIn: "p531-yin", description: "Responders according to investigators" },
      { id: "p531-yin-irc-dor", containedIn: "p531-yin", description: "Responders according to independent review" },
    ],
  },
} satisfies SliceAdditions;

const yin = {
  slice: "metastatic-hrpos",
  population: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"] },
  intervention: ["tqb3616", "fulvestrant"], comparator: ["fulvestrant"], comparatorKind: "active",
} satisfies PoolDesign;
const limits = {
  primary: "This planned interim analysis measured progression or death. The trial excluded women who had already taken standard drugs in this class.",
  survival: "Survival follow-up was immature. Longer follow-up could change the estimate.",
  landmark: "Follow-up was still short at the interim analysis. Later estimates rest on fewer women.",
  subgroup: "These women also contribute to the main interim analysis. The paper does not establish a difference in benefit between subgroups.",
  sensitivity: "This sensitivity analysis reuses trial participants and changes how follow-up or eligibility is counted.",
  response: "A tumour response at the interim analysis cannot establish whether women live longer.",
  measurable: "The baseline text disagrees with the response denominators. The analysis here uses the arm counts in the response report.",
  harm: "These events occurred during treatment or shortly afterwards. The groups spent different amounts of time on treatment.",
  related: "The investigators judged which events were related to treatment. The groups spent different amounts of time on treatment.",
  conduct: "People stopped treatment for several reasons, including progression.",
};

export const pool531 = definePool({
  pool: 531, results: batch, additions, designs: { yin }, prefix: "41413016-", limits,
  rules: {
    kind: (r, context) => r.kind === "landmark-rate" || r.kind === "event-count" && r.endpointType !== "safety" || r.kind === "effect-modification-claim" || r.id.endsWith("-discontinued") || context.limit === limits.sensitivity || r.endpointType !== "safety" && descriptiveAnalysis(r) ? "rate" : DEFAULT_RULES.kind(r, context),
    inference: r => r.endpointType === "safety" || r.kind === "landmark-rate" || r.kind === "event-count" || r.id.endsWith("-discontinued") ? "rate-description" : r.subgroup || r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison",
  },
  readings: [
    ["pfs", "yin", "progression-free-survival", "primary", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant was 0.36 (95% CI 0.26 to 0.51)."],
    ["pfs-median", "yin", "progression-free-survival", "primary", "In Yin’s trial of previously treated advanced breast cancer, median progression-free survival was 16.6 months in 194 women on culmerciclib plus fulvestrant and 7.5 months in 99 women on placebo plus fulvestrant."],
    ["pfs-events", "yin", "progression-free-survival", "primary", "In Yin’s trial of previously treated advanced breast cancer, investigators recorded progression or death in 68 of 194 women on culmerciclib plus fulvestrant and 66 of 99 on placebo plus fulvestrant."],
    ["irc-pfs", "yin", "progression-free-survival", "primary", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant by independent review was 0.42 (95% CI 0.28 to 0.62)."],
    ["irc-pfs-median", "yin", "progression-free-survival", "primary", "In Yin’s trial of previously treated advanced breast cancer, median progression-free survival by independent review was not estimable in 194 women on culmerciclib plus fulvestrant and 10.4 months in 99 women on placebo plus fulvestrant."],
    ["os", "yin", "overall-survival", "survival", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for death with culmerciclib plus fulvestrant versus placebo plus fulvestrant was 0.67 (95% CI 0.36 to 1.22) and the interval crosses no effect."],
    ["os-median", "yin", "overall-survival", "survival", "In Yin’s trial of previously treated advanced breast cancer, median overall survival was not reached in 194 women on culmerciclib plus fulvestrant and not reached in 99 women on placebo plus fulvestrant."],
    ["pfs-6", "yin", "progression-free-survival", "landmark", "In Yin’s trial of previously treated advanced breast cancer, estimated progression-free survival at 6 months was 82.7% (95% CI 76.3 to 87.5) on culmerciclib plus fulvestrant and 51.5% (95% CI 41.1 to 60.9) on placebo plus fulvestrant."],
    ["pfs-12", "yin", "progression-free-survival", "landmark", "In Yin’s trial of previously treated advanced breast cancer, estimated progression-free survival at 12 months was 65.9% (95% CI 57.8 to 72.7) on culmerciclib plus fulvestrant and 32.8% (95% CI 23.1 to 42.8) on placebo plus fulvestrant."],
    ["pfs-18", "yin", "progression-free-survival", "landmark", "In Yin’s trial of previously treated advanced breast cancer, estimated progression-free survival at 18 months was 44.4% (95% CI 30.2 to 57.6) on culmerciclib plus fulvestrant and not estimable on placebo plus fulvestrant."],
    ["os-6", "yin", "overall-survival", "landmark", "In Yin’s trial of previously treated advanced breast cancer, estimated overall survival at 6 months was 97.4% (95% CI 93.8 to 98.9) on culmerciclib plus fulvestrant and 99% (95% CI 93.1 to 99.9) on placebo plus fulvestrant."],
    ["os-12", "yin", "overall-survival", "landmark", "In Yin’s trial of previously treated advanced breast cancer, estimated overall survival at 12 months was 89.5% (95% CI 84.1 to 93.2) on culmerciclib plus fulvestrant and 87.7% (95% CI 78.8 to 93) on placebo plus fulvestrant."],
    ["os-18", "yin", "overall-survival", "landmark", "In Yin’s trial of previously treated advanced breast cancer, estimated overall survival at 18 months was 79% (95% CI 66.4 to 87.3) on culmerciclib plus fulvestrant and 73.9% (95% CI 60.5 to 83.3) on placebo plus fulvestrant."],
    ["pfs-ai", "yin", "progression-free-survival", "subgroup", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant among women with prior aromatase inhibitor use was 0.3 (95% CI 0.2 to 0.47)."],
    ["pfs-pr", "yin", "progression-free-survival", "subgroup", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant among women with progesterone receptor-negative disease was 0.33 (95% CI 0.17 to 0.65)."],
    ["pfs-low", "yin", "progression-free-survival", "subgroup", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant among women with low HER2 expression was 0.31 (95% CI 0.2 to 0.47)."],
    ["pfs-resistant", "yin", "progression-free-survival", "subgroup", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant among women with primary endocrine resistance was 0.39 (95% CI 0.2 to 0.73)."],
    ["pfs-consistency", "yin", "progression-free-survival", "subgroup", "In Yin’s trial of previously treated advanced breast cancer, the authors reported consistent progression-free survival findings across subgroups for culmerciclib plus fulvestrant versus placebo plus fulvestrant, without an interaction test."],
    ["pfs-interrupt-median", "yin", "progression-free-survival", "sensitivity", "In Yin’s trial of previously treated advanced breast cancer, median progression-free survival when follow-up was censored for prolonged pandemic interruptions of culmerciclib was 16.6 months in 194 women on culmerciclib plus fulvestrant and 7.39 months in 99 women on placebo plus fulvestrant."],
    ["pfs-interrupt", "yin", "progression-free-survival", "sensitivity", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant when follow-up was censored for prolonged pandemic interruptions of culmerciclib was 0.34 (95% CI 0.23 to 0.52)."],
    ["pfs-both-median", "yin", "progression-free-survival", "sensitivity", "In Yin’s trial of previously treated advanced breast cancer, median progression-free survival when follow-up was censored for prolonged pandemic interruptions of both drugs was 16.6 months in 194 women on culmerciclib plus fulvestrant and 7.39 months in 99 women on placebo plus fulvestrant."],
    ["pfs-both", "yin", "progression-free-survival", "sensitivity", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant when follow-up was censored for prolonged pandemic interruptions of both drugs was 0.37 (95% CI 0.25 to 0.54)."],
    ["pp-median", "yin", "progression-free-survival", "sensitivity", "In Yin’s trial of previously treated advanced breast cancer, median progression-free survival in the per-protocol analysis was not estimable in 183 women on culmerciclib plus fulvestrant and 7.4 months in 96 women on placebo plus fulvestrant."],
    ["pfs-pp", "yin", "progression-free-survival", "sensitivity", "In Yin’s trial of previously treated advanced breast cancer, the hazard ratio for progression or death with culmerciclib plus fulvestrant versus placebo plus fulvestrant in the per-protocol analysis was 0.36 (95% CI 0.25 to 0.51)."],
    ["orr", "yin", "objective-response", "response", "In Yin’s trial of previously treated advanced breast cancer, investigator-assessed objective response was 40.2% (95% CI 33.3 to 47.5) on culmerciclib plus fulvestrant and 12.1% (95% CI 6.4 to 20.2) on placebo plus fulvestrant."],
    ["orr-odds", "yin", "objective-response", "response", "In Yin’s trial of previously treated advanced breast cancer, the odds ratio for investigator-assessed objective response with culmerciclib plus fulvestrant versus placebo plus fulvestrant was 5.28 (95% CI 2.66 to 10.47)."],
    ["measurable", "yin", "objective-response", "measurable", "In Yin’s trial of previously treated advanced breast cancer, investigators recorded an objective response among women with measurable disease in 78 of 168 on culmerciclib plus fulvestrant and 12 of 85 on placebo plus fulvestrant."],
    ["measurable-odds", "yin", "objective-response", "measurable", "In Yin’s trial of previously treated advanced breast cancer, the odds ratio for investigator-assessed objective response among women with measurable disease with culmerciclib plus fulvestrant versus placebo plus fulvestrant was 5.46 (95% CI 2.74 to 10.86)."],
    ["irc-orr", "yin", "objective-response", "response", "In Yin’s trial of previously treated advanced breast cancer, independently assessed objective response was 35.6% (95% CI 28.8 to 42.7) on culmerciclib plus fulvestrant and 13.1% (95% CI 7.2 to 21.4) on placebo plus fulvestrant."],
    ["irc-orr-odds", "yin", "objective-response", "response", "In Yin’s trial of previously treated advanced breast cancer, the odds ratio for independently assessed objective response with culmerciclib plus fulvestrant versus placebo plus fulvestrant was 3.74 (95% CI 1.93 to 7.23)."],
    ["complete", "yin", "complete-response", "response", "In Yin’s trial of previously treated advanced breast cancer, investigators recorded a complete response in 5 of 194 on culmerciclib plus fulvestrant and 0 of 99 on placebo plus fulvestrant."],
    ["teae", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a treatment-emergent adverse event occurred in 191 of 194 on culmerciclib plus fulvestrant and 95 of 99 on placebo plus fulvestrant."],
    ["teae-severe", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a grade 3 or worse treatment-emergent adverse event occurred in 119 of 194 on culmerciclib plus fulvestrant and 20 of 99 on placebo plus fulvestrant."],
    ["serious", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a serious adverse event occurred in 36 of 194 on culmerciclib plus fulvestrant and 10 of 99 on placebo plus fulvestrant."],
    ["serious-severe", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a serious adverse event of grade 3 or worse occurred in 32 of 194 on culmerciclib plus fulvestrant and 7 of 99 on placebo plus fulvestrant."],
    ["reduce", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a dose reduction due to a treatment-emergent adverse event occurred in 66 of 194 on culmerciclib plus fulvestrant and 1 of 99 on placebo plus fulvestrant."],
    ["reduce-severe", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a dose reduction due to a grade 3 or worse treatment-emergent adverse event occurred in 51 of 194 on culmerciclib plus fulvestrant and 1 of 99 on placebo plus fulvestrant."],
    ["interrupt", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a treatment interruption due to a treatment-emergent adverse event occurred in 116 of 194 on culmerciclib plus fulvestrant and 18 of 99 on placebo plus fulvestrant."],
    ["interrupt-severe", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a treatment interruption due to a grade 3 or worse treatment-emergent adverse event occurred in 81 of 194 on culmerciclib plus fulvestrant and 12 of 99 on placebo plus fulvestrant."],
    ["stop", "yin", "treatment-discontinuation", "harm", "In Yin’s trial of previously treated advanced breast cancer, treatment discontinuation due to a treatment-emergent adverse event occurred in 1 of 194 on culmerciclib plus fulvestrant and 0 of 99 on placebo plus fulvestrant."],
    ["fatal", "yin", "adverse-event", "harm", "In Yin’s trial of previously treated advanced breast cancer, a fatal treatment-emergent adverse event occurred in 2 of 194 on culmerciclib plus fulvestrant and 2 of 99 on placebo plus fulvestrant and investigators judged none of these deaths treatment-related."],
    ["trae", "yin", "adverse-event", "related", "In Yin’s trial of previously treated advanced breast cancer, a treatment-related adverse event occurred in 191 of 194 on culmerciclib plus fulvestrant and 87 of 99 on placebo plus fulvestrant."],
    ["trae-severe", "yin", "adverse-event", "related", "In Yin’s trial of previously treated advanced breast cancer, a grade 3 or worse treatment-related adverse event occurred in 112 of 194 on culmerciclib plus fulvestrant and 12 of 99 on placebo plus fulvestrant."],
    ["trae-interrupt", "yin", "adverse-event", "related", "In Yin’s trial of previously treated advanced breast cancer, a treatment interruption due to a treatment-related adverse event occurred in 103 of 194 on culmerciclib plus fulvestrant and 13 of 99 on placebo plus fulvestrant."],
    ["trae-reduce", "yin", "adverse-event", "related", "In Yin’s trial of previously treated advanced breast cancer, a dose reduction due to a treatment-related adverse event occurred in 66 of 194 on culmerciclib plus fulvestrant and 1 of 99 on placebo plus fulvestrant."],
    ["trae-stop", "yin", "treatment-discontinuation", "related", "In Yin’s trial of previously treated advanced breast cancer, no one stopped culmerciclib plus fulvestrant or placebo plus fulvestrant because of a treatment-related adverse event."],
    ["trae-death", "yin", "adverse-event", "related", "In Yin’s trial of previously treated advanced breast cancer, investigators attributed no deaths to treatment in either the culmerciclib plus fulvestrant or placebo plus fulvestrant arm."],
    ["discontinued", "yin", "treatment-discontinuation", "conduct", "In Yin’s trial of previously treated advanced breast cancer, treatment discontinuation for any reason occurred in 96 of 194 on culmerciclib plus fulvestrant and 69 of 99 on placebo plus fulvestrant."],
  ],
});
