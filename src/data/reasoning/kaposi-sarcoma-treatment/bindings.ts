import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { ksId } from "./cohorts";
import * as s from "./situations";

/** Antiretroviral therapy is the backbone of every AIDS-related arm; it is named as an arm only where it was one. */
export const art: InterventionItem = { kind: "strategy", id: "antiretroviral-therapy" };
export const pld = "pegylated-liposomal-doxorubicin";
export const abv: InterventionItem[] = ["doxorubicin", "bleomycin", "vincristine"];
export const bv: InterventionItem[] = ["bleomycin", "vincristine"];

type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
const versus = (intervention: InterventionItem[], comparator: InterventionItem[]): Arm => ({ intervention, comparator, comparatorKind: "active" });
const none = (intervention: InterventionItem[]): Arm => ({ intervention, comparator: [], comparatorKind: "none" });

export const arms = {
  northfelt: versus([pld], abv),
  stewart: versus([pld], bv),
  gill: versus(["liposomal-daunorubicin"], abv),
  cianfrocca: versus(["paclitaxel"], [pld]),
  a5263Etoposide: versus(["paclitaxel"], ["etoposide"]),
  a5263Bv: versus(["paclitaxel"], bv),
  a5264: versus(["etoposide"], [art]),
  kaart: versus(abv, [art]),
  martin: versus([pld], [art]),
  pom: none(["pomalidomide"]),
  delyon: none(["pembrolizumab"]),
  zer: none(["nivolumab", "ipilimumab"]),
  stallone: none(["sirolimus"]),
};

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]) {
  return ids.map(id => ({ result: ksId(id), population, endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("northfelt", s.hivT1, "objective-response", "northfelt-orr"),
  ...bind("stewart", s.hiv, "objective-response", "stewart-orr"),
  ...bind("stewart", s.hiv, "treatment-discontinuation", "stewart-discontinuation"),
  ...bind("gill", s.hivT1, "objective-response", "gill-orr"),
  ...bind("gill", s.hivT1, "overall-survival", "gill-os"),
  ...bind("cianfrocca", s.hivT1, "objective-response", "cianfrocca-orr"),
  ...bind("cianfrocca", s.hivT1, "progression-free-survival", "cianfrocca-pfs"),
  ...bind("cianfrocca", s.hivT1, "overall-survival", "cianfrocca-os"),
  ...bind("cianfrocca", s.hivT1, "adverse-event", "cianfrocca-toxicity"),
  ...bind("a5263Etoposide", s.hivT1, "progression-free-survival", "a5263-etop-pfs"),
  ...bind("a5263Bv", s.hivT1, "progression-free-survival", "a5263-bv-pfs"),
  ...bind("a5264", s.hivStarting, "objective-response", "a5264-response"),
  ...bind("a5264", s.hivStarting, "clinical-progression", "a5264-progression"),
  ...bind("kaart", s.hivStarting, "objective-response", "kaart-response"),
  ...bind("kaart", s.hivStarting, "overall-survival", "kaart-os"),
  ...bind("martin", s.hiv, "objective-response", "martin-response"),
  ...bind("pom", s.ks, "objective-response", "pom-orr", "pom-orr-hivneg"),
  ...bind("pom", s.hiv, "objective-response", "pom-orr-hiv"),
  ...bind("pom", s.ks, "progression-free-survival", "pom-pfs"),
  ...bind("pom", s.ks, "adverse-event", "pom-neutropenia"),
  ...bind("delyon", s.extensive, "objective-response", "delyon-orr"),
  ...bind("delyon", s.extensive, "adverse-event", "delyon-ae"),
  ...bind("zer", s.classicTreated, "objective-response", "zer-orr"),
  ...bind("zer", s.classicTreated, "progression-free-survival", "zer-pfs6"),
  ...bind("zer", s.classicTreated, "adverse-event", "zer-ae"),
  ...bind("stallone", s.kidneyGraft, "complete-response", "stallone-remission"),
];
