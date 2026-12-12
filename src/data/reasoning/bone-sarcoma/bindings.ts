import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { id } from "./cohorts";
import * as s from "./situations";

const map = ["methotrexate", "doxorubicin", "cisplatin"];
const ie = ["ifosfamide", "etoposide"];
const vdc = ["vincristine", "doxorubicin", "cyclophosphamide"];
const historical = [...vdc, "dactinomycin"];
const compressed = [...vdc, ...ie];
const vai = ["vincristine", "dactinomycin", "ifosfamide"];
const buMel: InterventionItem[] = ["busulfan", "melphalan", { kind: "procedure", id: "autologous-stem-cell-rescue" }];
// INT-0133 pooled both chemotherapy assignments in its factorial comparison of mifamurtide.
const factorial: InterventionItem[] = [...map, { kind: "strategy", id: "with-or-without-ifosfamide" }];

function contrast(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = [],
  comparatorKind: ResultBindingInput["comparatorKind"] = comparator.length ? "active" : "none") {
  return { population, intervention, comparator, comparatorKind };
}

export const arms = {
  poor: contrast(s.poor, [...map, ...ie], map),
  good: contrast(s.good, [...map, "peginterferon-alfa-2b"], map),
  mtp: contrast(s.postoperative, [...factorial, "mifamurtide"], factorial),
  rego: contrast(s.regorafenib, ["regorafenib"], [], "placebo"),
  caboOsteo: contrast(s.caboOsteo, ["cabozantinib"]),
  caboEwing: contrast(s.caboEwing, ["cabozantinib"]),
  int: contrast(s.local, [...historical, ...ie], historical),
  interval: contrast(s.local, compressed, [...compressed, { kind: "strategy", id: "three-week-interval" }]),
  euro: contrast(s.newlyDiagnosed, compressed, ["vincristine", "ifosfamide", "doxorubicin", "etoposide"]),
  vtc: contrast(s.local, [...compressed, "topotecan"], compressed),
  highRisk: contrast(s.highRisk, buMel, vai),
  pulmonary: contrast(s.pulmonary, buMel, [...vai, { kind: "radiotherapy", id: "whole-lung-irradiation" }]),
};

function bind(arm: keyof typeof arms, endpoint: Endpoint, ...keys: string[]) {
  return keys.map(key => ({ result: id(key), endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("poor", "event-free-survival", "mapie-efs"),
  ...bind("poor", "adverse-event", "mapie-toxicity"),
  ...bind("good", "event-free-survival", "ifn-efs"),
  ...bind("mtp", "overall-survival", "mtp-os", "mtp-hr"),
  ...bind("rego", "clinical-progression", "rego-control"),
  ...bind("rego", "adverse-event", "rego-serious"),
  ...bind("rego", "progression-free-survival", "sarc-pfs", "sarc-hr"),
  ...bind("caboOsteo", "objective-response", "cabo-osteo-orr"),
  ...bind("caboOsteo", "adverse-event", "cabo-osteo-lung"),
  ...bind("caboEwing", "objective-response", "cabo-ewing-orr"),
  ...bind("caboEwing", "adverse-event", "cabo-ewing-lung"),
  ...bind("int", "event-free-survival", "int-efs"),
  ...bind("int", "overall-survival", "int-os"),
  ...bind("interval", "event-free-survival", "interval-efs"),
  ...bind("euro", "event-free-survival", "euro-efs"),
  ...bind("euro", "adverse-event", "euro-fever"),
  ...bind("vtc", "event-free-survival", "vtc-efs"),
  ...bind("vtc", "overall-survival", "vtc-os"),
  ...bind("highRisk", "event-free-survival", "high-risk-efs"),
  ...bind("highRisk", "overall-survival", "high-risk-os"),
  ...bind("highRisk", "adverse-event", "high-risk-deaths"),
  ...bind("pulmonary", "event-free-survival", "pulmonary-efs"),
  ...bind("pulmonary", "overall-survival", "pulmonary-os"),
  ...bind("pulmonary", "adverse-event", "pulmonary-deaths"),
] satisfies ResultBindingInput[];
