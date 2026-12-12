import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { id } from "./cohorts";
import * as s from "./situations";

export const brachytherapy: InterventionItem = { kind: "radiotherapy", id: "iodine-125-plaque-brachytherapy" };
export const enucleation: InterventionItem = { kind: "procedure", id: "enucleation" };
export const investigatorsChoice: InterventionItem = { kind: "strategy", id: "investigators-choice" };
const bestAlternative: InterventionItem = { kind: "strategy", id: "best-alternative-care" };
const isolatedPerfusion: InterventionItem = { kind: "procedure", id: "isolated-hepatic-perfusion" };
const percutaneousPerfusion: InterventionItem = { kind: "procedure", id: "percutaneous-hepatic-perfusion" };
const php = ["melphalan", percutaneousPerfusion];

function contrast(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = [],
  comparatorKind: ResultBindingInput["comparatorKind"] = comparator.length ? "active" : "none") {
  return { population, intervention, comparator, comparatorKind };
}

export const arms = {
  coms: contrast(s.localMedium, [brachytherapy], [enucleation]),
  comsBrachy: contrast(s.localMedium, [brachytherapy]),
  teb: contrast(s.a02FirstLine, ["tebentafusp"], [investigatorsChoice]),
  tebAlone: contrast(s.a02FirstLine, ["tebentafusp"]),
  scandium: contrast(s.liverOnlyFirst, ["melphalan", isolatedPerfusion], [bestAlternative]),
  focus: contrast(s.perfusionEligible, php),
  gem: contrast(s.checkpointFirst, ["nivolumab", "ipilimumab"]),
  chopin: contrast(s.liverMainlyFirst, [...php, "ipilimumab", "nivolumab"], php),
};

function bind(arm: keyof typeof arms, endpoint: Endpoint, ...keys: string[]) {
  return keys.map(key => ({ result: id(key), ...arms[arm], endpoint }));
}

export const bindings = [
  ...bind("coms", "overall-survival", "coms-5y-rate", "coms-5y-rr", "coms-12y-mortality"),
  ...bind("coms", "disease-specific-survival", "coms-12y-melanoma-death"),
  ...bind("comsBrachy", "late-normal-tissue-effect", "coms-vision-20-200", "coms-vision-six-lines"),
  ...bind("teb", "overall-survival", "202-os-1y", "202-os-hr-primary", "202-os-median-3y", "202-os-hr-3y",
    "202-os-median-5y", "202-os-hr-5y", "202-os-5y"),
  ...bind("teb", "progression-free-survival", "202-pfs-6m", "202-pfs-hr"),
  ...bind("tebAlone", "adverse-event", "202-rash", "202-fever", "202-hypotension"),
  ...bind("tebAlone", "treatment-discontinuation", "202-stopped"),
  ...bind("scandium", "objective-response", "scandium-orr"),
  ...bind("scandium", "progression-free-survival", "scandium-pfs-median", "scandium-pfs-hr"),
  ...bind("scandium", "overall-survival", "scandium-os-24m", "scandium-os-median", "scandium-os-hr"),
  ...bind("focus", "objective-response", "focus-orr", "focus-dor"),
  ...bind("focus", "adverse-event", "focus-thrombocytopenia", "focus-neutropenia"),
  ...bind("gem", "overall-survival", "gem-os-12m", "gem-os-median"),
  ...bind("gem", "progression-free-survival", "gem-pfs-median"),
  ...bind("chopin", "progression-free-survival", "chopin-pfs-1y", "chopin-pfs-hr"),
  ...bind("chopin", "adverse-event", "chopin-g34"),
] satisfies ResultBindingInput[];
