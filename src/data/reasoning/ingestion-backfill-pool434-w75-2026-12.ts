import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool434-w75-2026-12.json";
import { definePool, type PoolDesign, type PoolRules } from "./ingestion-pool";

// Wave 2026-12-w75, pool434. The dose study reported safety across both cancers.
// Its response and survival analyses use the ovarian cohort alone.
const ovarian: Situation = { cancer: "ovarian", performanceStatus: ["0-1"] };
const drugs = ["alpelisib", "olaparib"];
const treatment = {
  slice: "ovarian-recurrent", population: ovarian, intervention: drugs, comparator: [], comparatorKind: "none",
} satisfies PoolDesign;
const resistant: Situation = { ...ovarian, cancer: "platinum-resistant-ovarian-cancer" };
const survivorship: Situation = { cancer: "breast-cancer", phase: ["neoadjuvant", "adjuvant-after-primary-surgery"] };
const designs = {
  ovarian: treatment,
  resistant: { ...treatment, population: resistant },
  somatic: { ...treatment, population: { ...ovarian, tumourBrca: ["mutated"] } },
  wild: { ...treatment, population: { ...resistant, germlineBrca: ["no-variant"], tumourBrca: ["wild-type"] } },
  anthracycline: {
    slice: "breast-survivorship", population: survivorship,
    intervention: [{ kind: "strategy", id: "anthracycline-chemotherapy" }],
    comparatorKind: "none",
  },
  nonanthracycline: {
    slice: "breast-survivorship", population: survivorship,
    intervention: [{ kind: "strategy", id: "nonanthracycline-chemotherapy" }],
    comparatorKind: "none",
  },
  model: {
    slice: "breast-survivorship",
    population: survivorship,
    intervention: [{ kind: "strategy", id: "anthracycline-chemotherapy" }],
    comparator: [{ kind: "strategy", id: "nonanthracycline-chemotherapy" }],
    // Both arms are modelled scenarios in one simulated population, not a concurrent active control group.
    comparatorKind: "none",
  },
} satisfies Record<string, PoolDesign>;

const limits = {
  response: "Tumour response was a secondary outcome. The investigators assessed scans without independent review or a required confirmation scan.",
  subgroup: "These small exploratory groups come from the same trial. Responses within them cannot establish whether a marker changes the benefit of adding alpelisib.",
  progression: "The investigators assessed progression in a small exploratory analysis. Patients received different doses and there was no independent scan review.",
  survival: "Few deaths had occurred by the data cut. The main report does not specify when the survival clock started.",
  model: "The model assumed a lifelong change in a single marker of ageing. Its projections cannot predict an individual survivor’s lifespan.",
  modelInput: "The model assumed a lifelong change in a single marker of ageing. This statement restates a treatment-specific model input, not an independent finding: the authors write that “we applied the treatment-specific hazards of breast cancer and non–breast cancer death” in each scenario. Its projections cannot predict an individual survivor’s lifespan.",
  gap: "Each regimen had its own baseline life expectancy. The difference in years attributed to ageing cannot be read as the difference in survival between treatments.",
  validation: "The model reproduced a pattern in the ABC trials over limited follow-up. That comparison cannot validate what happens over a lifetime.",
  validationInput: "The model reproduced a pattern in the ABC trials over limited follow-up. Higher breast cancer survival with anthracycline restates a treatment-specific model input, not an independent finding: the authors write that “we applied the treatment-specific hazards of breast cancer and non–breast cancer death” in each scenario. That comparison cannot validate what happens over a lifetime.",
} as const;

let modelled = false;
const rules: PoolRules = {
  kind: (_, { design }) => design.slice === "breast-survivorship" ? "prognosis" : "rate",
  inference: (_, { design }) => design.slice === "breast-survivorship" ? "rate-description" : "single-arm",
  applicability(row, { design, limit }) {
    const notes: Record<string, string> = {};
    if (design.slice === "breast-survivorship") {
      notes.analysis = "The researchers simulated two scenarios in the same population. The survival estimates are projections.";
    } else {
      notes.imprecise = "The trial was small and designed to select doses.";
      if (row.subgroup) notes.subgroup = limit;
      if (row.analysis === "exploratory") notes.analysis = limit;
      if (row.id === "30880072-os") notes.immature = limit;
    }
    return notes;
  },
  // Every reading here lacks a concurrent control, so every defeater is open. The note differs by slice: `note` is read
  // straight after `when` for the same row, so `when` records which slice that row belongs to.
  uncontrolled: {
    when: (_, { design }) => {
      modelled = design.slice === "breast-survivorship";
      return true;
    },
    get note() {
      return modelled
        ? "These are modelled counterfactual scenarios, not observed outcomes: no group was treated and followed alongside another, so the comparison cannot show what the treatments did to real survivors. "
        : "Everyone received the combination, so the study cannot isolate the effect of either drug. ";
    },
  },
};

// A union on the binding preserves the breast participants in the safety denominator.
const pooled = {
  population: [ovarian, { cancer: "breast-cancer", performanceStatus: ["0-1"] } satisfies Situation],
  intervention: drugs, comparatorKind: "none" as const,
};
const safety = { kind: "safety" as const, situation: ovarian, intervention: drugs };
const pooledLine = {
  direction: "supports" as const, inference: "single-arm" as const,
  applicability: { cancer: "This estimate includes people with recurrent breast cancer as well as ovarian cancer." },
};
const safetyLimit = "The study had no control group and pooled several dose levels. It cannot give an ovarian cancer risk at the selected dose.";

export const pool434 = definePool({
  pool: 434, results: batch, designs, limits, rules,
  additions: {
    "ovarian-recurrent": {
      cohorts: [
        { id: "p434-enrolled", trial: "nct01623349", n: 34, description: "Enrolled for alpelisib and olaparib" },
        { id: "p434-escalation", n: 28, containedIn: "p434-enrolled", description: "Dose escalation, including two patients who did not start treatment" },
        { id: "p434-treated", n: 32, containedIn: "p434-enrolled", description: "All treated patients across both cancers" },
        { id: "p434-bc", n: 4, containedIn: ["p434-escalation", "p434-treated"], description: "Breast cancer in dose escalation" },
        { id: "p434-ov", n: 28, containedIn: "p434-treated", description: "Treated ovarian, fallopian tube or primary peritoneal cancer" },
        { id: "p434-responders", n: 10, containedIn: "p434-ov", description: "Ovarian patients with a partial response" },
        { id: "p434-resistant", n: 26, containedIn: "p434-ov", description: "Platinum-resistant or refractory disease, including unknown germline status" },
        { id: "p434-panel", n: 15, containedIn: "p434-ov", description: "Tumour panel available outside the inherited BRCA mutation group" },
        { id: "p434-somatic", n: 3, containedIn: "p434-panel", description: "Somatic BRCA mutations" },
        { id: "p434-wild", n: 12, containedIn: ["p434-panel", "p434-resistant"], description: "Platinum-resistant or refractory disease without germline or somatic BRCA mutations" },
      ],
      bindings: [
        { ...pooled, result: "30880072-dose", endpoint: "adverse-event" },
        { ...pooled, result: "30880072-stopped", endpoint: "treatment-discontinuation" },
        { ...pooled, result: "30880072-fatal", endpoint: "adverse-event" },
      ],
      claims: [
        {
          ...safety, id: "30880072-dose-claim", outcome: { endpoint: "adverse-event", timeOrigin: "start-of-treatment" },
          statement: "In the Konstantinopoulos trial of recurrent ovarian or breast cancer, 1 of 6 patients in dose escalation had dose-limiting high blood sugar at the dose selected for further testing, alpelisib 200 mg once daily with olaparib 200 mg twice daily.",
          evidence: [{ ...pooledLine, result: "30880072-dose" }],
        },
        {
          ...safety, id: "30880072-stopped-claim", outcome: { endpoint: "treatment-discontinuation", timeOrigin: "start-of-treatment" },
          statement: "In the Konstantinopoulos trial of recurrent ovarian or breast cancer, 3 of 32 people who took alpelisib with olaparib stopped because of side effects.",
          evidence: [{ ...pooledLine, result: "30880072-stopped" }],
        },
        {
          ...safety, id: "30880072-fatal-claim", outcome: { endpoint: "adverse-event", timeOrigin: "start-of-treatment" },
          statement: "In the Konstantinopoulos trial of recurrent ovarian or breast cancer, the investigators attributed no deaths to alpelisib plus olaparib among 32 treated patients.",
          evidence: [{ ...pooledLine, result: "30880072-fatal" }],
        },
      ],
      defeaters: [
        { id: "30880072-dose-claim-no-control", target: { claim: "30880072-dose-claim" }, basis: { result: "30880072-dose" }, kind: "undercutting", status: "open",
          statement: "The small dose group had no control group. The first cycle guided dose selection and cannot establish long-term safety." },
        { id: "30880072-stopped-claim-no-control", target: { claim: "30880072-stopped-claim" }, basis: { result: "30880072-stopped" }, kind: "undercutting", status: "open", statement: safetyLimit },
        { id: "30880072-fatal-claim-no-control", target: { claim: "30880072-fatal-claim" }, basis: { result: "30880072-fatal" }, kind: "undercutting", status: "open", statement: safetyLimit },
      ],
    },
    "breast-survivorship": {
      cohorts: [
        { id: "p434-simulation", n: 400000000, description: "US women simulated by Sarkar and colleagues under each treatment scenario" },
        { id: "p434-model", containedIn: "p434-simulation", description: "Simulated breast cancer survivors. The table does not give the number contributing to each scenario." },
        { id: "p434-model-30-39", containedIn: "p434-model", description: "Simulated breast cancer diagnosis at ages 30 to 39" },
        { id: "p434-model-40-49", containedIn: "p434-model", description: "Simulated breast cancer diagnosis at ages 40 to 49" },
        { id: "p434-model-50-59", containedIn: "p434-model", description: "Simulated breast cancer diagnosis at ages 50 to 59" },
        { id: "p434-model-60-69", containedIn: "p434-model", description: "Simulated breast cancer diagnosis at ages 60 to 69" },
        { id: "p434-model-70-79", containedIn: "p434-model", description: "Simulated breast cancer diagnosis at ages 70 to 79" },
        { id: "p434-validation", n: 40166, description: "Separate simulation matched to the ABC trials" },
      ],
      claims: [], bindings: [], defeaters: [],
    },
  },
  readings: [
    ["30880072-response", "ovarian", "objective-response", "response",
      "In the Konstantinopoulos trial, 10 of 28 people treated with alpelisib and olaparib for recurrent ovarian cancer had a partial response (36%)."],
    ["30880072-pfs", "ovarian", "progression-free-survival", "progression",
      "In the Konstantinopoulos trial of alpelisib plus olaparib for recurrent ovarian cancer, median progression-free survival from registration was 7.2 months (95% confidence interval 4.9 to 9.0) among 28 patients."],
    ["30880072-os", "ovarian", "overall-survival", "survival",
      "In the Konstantinopoulos trial of alpelisib plus olaparib for recurrent ovarian cancer, median overall survival was 21.3 months (95% confidence interval 11.4 to 23.7), with 11 deaths among 28 patients."],
    ["30880072-germline", "ovarian", "objective-response", "subgroup",
      "In the Konstantinopoulos trial of alpelisib plus olaparib for recurrent ovarian cancer, 3 of 10 patients with an inherited BRCA mutation and 6 of 17 without one responded (Fisher’s exact test, p = 0.42)."],
    ["30880072-resistant", "resistant", "objective-response", "subgroup",
      "In the Konstantinopoulos trial of alpelisib plus olaparib for platinum-resistant or refractory ovarian cancer, 3 of 9 patients with an inherited BRCA mutation and 5 of 16 without one responded."],
    ["30880072-wild-type", "wild", "objective-response", "subgroup",
      "In the Konstantinopoulos trial, 4 of 12 people with platinum-resistant or refractory ovarian cancer and no inherited or tumour BRCA mutation responded to alpelisib plus olaparib."],
    ["30880072-somatic", "somatic", "objective-response", "subgroup",
      "In the Konstantinopoulos trial of alpelisib plus olaparib for recurrent ovarian cancer, 1 of 3 people with an acquired BRCA mutation in the tumour had a partial response."],
    ["43007671-anthracycline-remaining-all", "anthracycline", "overall-survival", "model",
      "In Sarkar’s simulation of 400 million US women, projected life after primary breast cancer diagnosis with anthracycline chemotherapy was 25.0 years at median biological age acceleration versus 34.4 years using chronological age."],
    ["43007671-nonanthracycline-remaining-all", "nonanthracycline", "overall-survival", "model",
      "In Sarkar’s simulation of 400 million US women, projected life after primary breast cancer diagnosis with nonanthracycline chemotherapy was 29.7 years at median biological age acceleration versus 31.5 years using chronological age."],
    ["43007671-loss-gap-all", "model", "overall-survival", "gap",
      "In Sarkar’s simulation of 400 million US women, the model attributed a median of 7.6 more life-years lost to accelerated ageing after anthracycline chemotherapy than after nonanthracycline chemotherapy for primary breast cancer (interquartile range 7.0 to 8.0)."],
    ["43007671-early", "model", "overall-survival", "model",
      "In Sarkar’s simulation of 400 million US women, projected overall survival after chemotherapy for primary breast cancer was within 5% between regimens with and without anthracyclines during the first 5 to 10 years."],
    ["43007671-late", "model", "overall-survival", "model",
      "In Sarkar’s simulation of 400 million US women, projected all-cause mortality after 20 years was 10% to 25% higher with anthracycline chemotherapy than with nonanthracycline chemotherapy for primary breast cancer."],
    ["43007671-lifetime-overall", "model", "overall-survival", "model",
      "Sarkar’s model projected similar overall survival across a lifetime for women who received chemotherapy with or without anthracyclines for primary breast cancer."],
    ["43007671-lifetime-cancer", "model", "breast-cancer-mortality", "modelInput",
      "Sarkar’s model projected higher breast cancer survival with anthracycline chemotherapy than with nonanthracycline chemotherapy for primary breast cancer."],
    ["43007671-validation-breast", "model", "breast-cancer-mortality", "validationInput",
      "In Sarkar’s simulation of 40,166 breast cancer survivors matched to the ABC trials, projected breast cancer survival over 8 years was higher with anthracycline plus taxane than with cyclophosphamide plus taxane."],
    ["43007671-validation-all", "model", "overall-survival", "validation",
      "In Sarkar’s simulation of 40,166 breast cancer survivors matched to the ABC trials, projected all-cause mortality over 8 years did not differ between anthracycline plus taxane and cyclophosphamide plus taxane."],
  ],
});
