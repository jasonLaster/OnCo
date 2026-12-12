import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { vul } from "./cohorts";
import * as s from "./situations";

export const pdl1Assay22c3 = "PD-L1 IHC 22C3 pharmDx (CPS)";

const radiotherapy = (id: string): InterventionItem => ({ kind: "radiotherapy", id });
const procedure = (id: string): InterventionItem => ({ kind: "procedure", id });

export const arms: Record<string, InterventionItem[]> = {
  sentinel: [procedure("sentinel-node-biopsy")],
  groinDissection: [procedure("inguinofemoral-lymphadenectomy")],
  groinRadiotherapy: [radiotherapy("inguinofemoral-and-distal-pelvic-radiotherapy")],
  adjuvant: [radiotherapy("adjuvant-groin-and-pelvic-radiotherapy")],
  pelvicNodeResection: [procedure("pelvic-lymph-node-resection")],
  cisplatinChemoradiation: ["cisplatin", radiotherapy("vulvar-and-pelvic-radiotherapy")],
  splitCourse: ["cisplatin", "fluorouracil", radiotherapy("vulvar-and-pelvic-radiotherapy")],
  gemcitabineChemoradiation: ["cisplatin", "gemcitabine", radiotherapy("vulvar-and-pelvic-radiotherapy")],
  pembrolizumab: ["pembrolizumab"],
  nivolumab: ["nivolumab"],
  paclitaxel: ["paclitaxel"],
  cisplatinVinorelbine: ["cisplatin", "vinorelbine"],
  weeklyCarboplatin: ["carboplatin", "paclitaxel"],
  cisplatin: ["cisplatin"],
};

function single(id: string, population: Situation, intervention: InterventionItem[], endpoint: Endpoint = "objective-response") {
  return { result: vul(id), population, intervention, endpoint, comparator: [], comparatorKind: "none" as const };
}
function compared(id: string, population: Situation, intervention: InterventionItem[], comparator: InterventionItem[],
  comparatorKind: "active" | "observation", endpoint: Endpoint) {
  return { result: vul(id), population, intervention, comparator, comparatorKind, endpoint };
}

export const bindings = [
  single("groinss-v-groin", s.sentinelNegative, arms.sentinel, "locoregional-recurrence"),
  compared("groinss-v-lymphoedema", s.beforeSentinelAnswer, arms.sentinel, arms.groinDissection, "active", "adverse-event"),
  single("v1-dss", s.early, arms.sentinel, "disease-specific-survival"),
  single("v1-groin-long", s.early, arms.sentinel, "locoregional-recurrence"),
  single("v1-local", s.early, arms.sentinel, "local-recurrence"),
  single("v2-micro", s.sentinelMicro, arms.groinRadiotherapy, "locoregional-recurrence"),
  compared("v2-macro", s.sentinelMacro, arms.groinDissection, arms.groinRadiotherapy, "active", "locoregional-recurrence"),
  compared("v2-lymphoedema", s.sentinelPositive, arms.groinRadiotherapy, arms.groinDissection, "active", "adverse-event"),
  compared("gog37-two-year", s.nodePositive, arms.adjuvant, arms.pelvicNodeResection, "active", "overall-survival"),
  compared("gog37-six-year", s.nodePositive, arms.adjuvant, arms.pelvicNodeResection, "active", "overall-survival"),
  compared("gog37-cancer-death", s.nodePositive, arms.adjuvant, arms.pelvicNodeResection, "active", "disease-specific-survival"),
  compared("ago-pfs", s.nodePositive, arms.adjuvant, [{ kind: "observation" as const, id: "no-adjuvant-treatment" }],
    "observation", "progression-free-survival"),
  compared("ago-os", s.nodePositive, arms.adjuvant, [{ kind: "observation" as const, id: "no-adjuvant-treatment" }],
    "observation", "overall-survival"),
  single("gog205-ccr", s.advanced, arms.cisplatinChemoradiation, "clinical-complete-response"),
  single("gog205-pcr", s.advanced, arms.cisplatinChemoradiation, "pathologic-complete-response"),
  single("gog205-stopped", s.advanced, arms.cisplatinChemoradiation, "treatment-discontinuation"),
  single("gog101-clear", s.advanced, arms.splitCourse, "clinical-complete-response"),
  single("gog279-pcr", s.advanced, arms.gemcitabineChemoradiation, "pathologic-complete-response"),
  single("kn158-orr", s.spreadTreated, arms.pembrolizumab),
  { ...single("kn158-pdl1", s.spreadTreated, arms.pembrolizumab), assay: pdl1Assay22c3 },
  single("kn158-survival", s.spreadTreated, arms.pembrolizumab, "overall-survival"),
  single("kn158-toxicity", s.spreadTreated, arms.pembrolizumab, "adverse-event"),
  // The one pooled cohort: vaginal and vulvar tumours are reported together and cannot be separated.
  { ...single("cm358-orr", s.spread, arms.nivolumab), population: [s.spread, { cancer: "vaginal" }] },
  single("paclitaxel-response", s.advancedOrSpread, arms.paclitaxel),
  single("paclitaxel-neutropenia", s.advancedOrSpread, arms.paclitaxel, "adverse-event"),
  single("cormio-response", s.spreadUntreated, arms.cisplatinVinorelbine),
  single("han-response", s.advancedOrSpread, arms.weeklyCarboplatin),
] satisfies ResultBindingInput[];
