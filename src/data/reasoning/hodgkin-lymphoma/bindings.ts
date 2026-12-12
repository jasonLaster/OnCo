import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { chl } from "./cohorts";
import * as s from "./situations";

const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const radiation = (id: string): InterventionItem => ({ kind: "radiotherapy", id });
const avd = ["doxorubicin", "vinblastine", "dacarbazine"];
const abvd = [...avd, "bleomycin"];
const bv = "brentuximab-vedotin";
const short = [strategy("two-cycles-abvd")];
const long = [strategy("four-cycles-abvd")];
const low = [radiation("involved-field-twenty-gy")];
const high = [radiation("involved-field-thirty-gy")];
const combined = [...short, ...low];
const inrt = radiation("involved-node");
const eortc = [...abvd, inrt];

function contrast(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[],
  comparatorKind: ResultBindingInput["comparatorKind"] = "active") {
  return { population, intervention, comparator, comparatorKind };
}
export const arms = {
  duration: contrast(s.hd10, short, long),
  dose: contrast(s.hd10, low, high),
  hd10: contrast(s.hd10, combined, [...long, ...high]),
  hd16: contrast(s.hd16, short, combined),
  h10F: contrast(s.h10F, abvd, eortc),
  h10U: contrast(s.h10U, abvd, eortc),
  h10Positive: contrast(s.h10Positive, [strategy("switch-to-escalated-beacopp"), inrt], eortc),
  swog: contrast(s.swog, ["nivolumab", ...avd], [bv, ...avd]),
  hd21: contrast({ ...s.hd21, clinicalStage: ["II", "III", "IV"] }, [strategy("pet-guided-brecadd")], [strategy("pet-guided-escalated-beacopp")]),
  echelon: contrast(s.echelon, [bv, ...avd], abvd),
  // The published difference is continued ABVD minus AVD.
  rathl: contrast({ ...s.rathl, clinicalStage: ["II", "III", "IV"] }, abvd, avd),
  aethera: contrast(s.aethera, [bv], [], "placebo"),
  keynote: contrast(s.keynote, ["pembrolizumab"], [bv]),
};

const pfs = "progression-free-survival";
const os = "overall-survival";
const failure = "event-free-survival";
const ae = "adverse-event";
function bind(key: keyof typeof arms, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  return ids.map(id => ({ result: chl(id), ...arms[key], endpoint }));
}
export const bindings = [
  ...bind("duration", failure, "hd10-cycles"),
  ...bind("duration", os, "hd10-os"),
  ...bind("dose", failure, "hd10-dose"),
  ...bind("hd10", failure, "hd10-regimens"),
  ...bind("hd10", ae, "hd10-toxicity"),
  ...bind("hd16", pfs, "hd16-pfs", "hd16-rates"),
  ...bind("hd16", os, "hd16-os"),
  ...bind("h10F", pfs, "h10-f", "h10-f-rates"),
  ...bind("h10U", pfs, "h10-u", "h10-u-rates"),
  ...bind("h10Positive", pfs, "h10-pos", "h10-pos-rates"),
  ...bind("swog", pfs, "swog-pfs", "swog-rates"),
  ...bind("swog", os, "swog-os"),
  ...bind("swog", ae, "swog-neutropenia", "swog-neuropathy"),
  ...bind("swog", "treatment-discontinuation", "swog-stop"),
  ...bind("hd21", pfs, "hd21-pfs", "hd21-rates"),
  ...bind("hd21", os, "hd21-os"),
  ...bind("hd21", ae, "hd21-morbidity", "hd21-harms"),
  ...bind("echelon", pfs, "echelon-pfs"),
  ...bind("echelon", failure, "echelon-modified"),
  ...bind("echelon", os, "echelon-interim", "echelon-os", "echelon-rates"),
  ...bind("echelon", ae, "echelon-neuropathy", "echelon-fever", "echelon-severe"),
  ...bind("echelon", "treatment-discontinuation", "echelon-stop"),
  ...bind("rathl", pfs, "rathl-pfs"),
  ...bind("rathl", os, "rathl-os"),
  ...bind("rathl", ae, "rathl-lung"),
  ...bind("aethera", pfs, "aethera-review", "aethera-median", "aethera-pfs", "aethera-rates"),
  ...bind("aethera", ae, "aethera-neuropathy", "aethera-neutropenia"),
  ...bind("keynote", pfs, "keynote-pfs", "keynote-median"),
  ...bind("keynote", ae, "keynote-lung", "keynote-neutropenia", "keynote-neuropathy", "keynote-serious"),
];
