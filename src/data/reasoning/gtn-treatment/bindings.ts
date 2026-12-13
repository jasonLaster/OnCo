import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { gtn } from "./cohorts";
import * as s from "./situations";

const ema = ["etoposide", "methotrexate", "dactinomycin"];
const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
export const arms = {
  mtx: ["methotrexate"], folinic: ["methotrexate", "leucovorin"], act: ["dactinomycin"],
  emaCo: [...ema, "cyclophosphamide", "vincristine"], ep: ["etoposide", "cisplatin"], epEma: [...ema, "cisplatin"],
  avelumab: ["avelumab"], pembro: ["pembrolizumab"],
  surgery: [{ kind: "procedure", id: "hysterectomy" }],
  review: [strategy("specialist-treatment-review")],
  single: [strategy("sequential-single-agents")],
  selective: [strategy("selective-ep-before-ema-co")],
  historical: [strategy("earlier-ema-co-era")],
  long: [strategy("long-pregnancy-interval")], short: [strategy("short-pregnancy-interval")],
} satisfies Record<string, InterventionItem[]>;

function bind(id: string, population: Situation, intervention: InterventionItem[], endpoint: Endpoint,
  comparator: InterventionItem[] = [], regimen?: string) {
  return { result: gtn(id), population, intervention, comparator, endpoint, regimen,
    comparatorKind: comparator.length ? "active" as const : "none" as const };
}

export const bindings = [
  bind("weekly", s.first, arms.act, "complete-response", arms.mtx, "pulse versus weekly"),
  bind("yarandi", s.first, arms.mtx, "complete-response", arms.act, "weekly versus pulse"),
  bind("multiday", s.first, arms.mtx, "complete-response", arms.act, "multi-day versus pulse"),
  bind("folinic", s.lower, arms.act, "complete-response", arms.folinic, "pulse versus eight-day"),
  bind("review", s.first, arms.mtx, "disease-related-treatment-failure", arms.act, "mixed schedules"),
  bind("resistance", s.upper, arms.single, "disease-related-treatment-failure"),
  bind("primary", s.primary, arms.act, "hcg-normalisation", arms.emaCo),
  bind("bower", s.highRisk, arms.emaCo, "overall-survival"),
  bind("early", s.highRisk, arms.selective, "early-death", arms.historical),
  bind("salvage", s.salvage, arms.epEma, "complete-response"),
  bind("trophimmun", { cancer: s.cancer }, arms.avelumab, "hcg-normalisation"),
  bind("pembro", { cancer: s.cancer }, arms.pembro, "complete-response"),
  bind("schmid", s.local, [], "overall-survival"),
  bind("interval", s.intermediate, arms.long, "overall-survival", arms.short),
] satisfies ResultBindingInput[];
