import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { accId } from "./cohorts";
import * as s from "./situations";

export const surveillance: InterventionItem = { kind: "observation", id: "active-surveillance" };
export const edpMitotane: InterventionItem[] = ["etoposide", "doxorubicin", "cisplatin", "mitotane"];
export const streptozocinMitotane: InterventionItem[] = ["streptozocin", "mitotane"];
export const gemcitabine: InterventionItem[] = ["gemcitabine", "capecitabine", "mitotane"];

type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
const none = (intervention: InterventionItem[]): Arm => ({ intervention, comparator: [], comparatorKind: "none" });
const observed = (intervention: InterventionItem[]): Arm => ({ intervention, comparator: [surveillance], comparatorKind: "observation" });

export const arms = {
  adjuvant: observed(["mitotane"]),
  // ADIUVO assigned active surveillance after R0 resection with Ki-67 ≤10% (PMID 37619579).
  // The retrospective controls simply received no adjuvant treatment (PMIDs 17554118, 28324035,
  // 30991359). Keep their recurrence and survival outcomes together, separate from the trial arm.
  retrospective: { intervention: ["mitotane"], comparator: [{ kind: "observation" as const, id: "no-adjuvant-treatment" }], comparatorKind: "observation" as const },
  mitotaneAlone: none(["mitotane"]),
  firmact: { intervention: edpMitotane, comparator: streptozocinMitotane, comparatorKind: "active" as const },
  galacctic: { intervention: ["linsitinib"], comparator: [], comparatorKind: "placebo" as const },
  cabo: none(["cabozantinib"]),
  pembro: none(["pembrolizumab"]),
  nivo: none(["nivolumab"]),
  avelumab: none(["avelumab"]),
  henning: none(["gemcitabine", "capecitabine"]),
  sperone: none(gemcitabine),
};

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]) {
  return ids.map(id => ({ result: accId(id), population, endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("adjuvant", s.lowRisk, "recurrence-free-survival", "adiuvo-rfs-hr", "adiuvo-rfs-5y"),
  ...bind("adjuvant", s.lowRisk, "overall-survival", "adiuvo-os-5y"),
  ...bind("mitotaneAlone", s.lowRisk, "treatment-discontinuation", "adiuvo-discontinued"),
  ...bind("retrospective", s.completelyResected, "recurrence-free-survival", "terzolo-hr-italy", "terzolo-hr-germany", "terzolo-rfs",
    "berruti-rfs-italy", "berruti-rfs-germany", "calabrese-recurrence"),
  ...bind("retrospective", s.completelyResected, "overall-survival", "berruti-os-italy", "berruti-os-germany", "calabrese-os",
    "calabrese-os-ki67", "calabrese-os-stage-iii"),
  ...bind("firmact", s.advanced, "progression-free-survival", "firmact-pfs-hr", "firmact-pfs"),
  ...bind("firmact", s.advanced, "objective-response", "firmact-orr"),
  ...bind("firmact", s.advanced, "overall-survival", "firmact-os-hr", "firmact-os"),
  ...bind("firmact", s.advanced, "adverse-event", "firmact-sae"),
  ...bind("galacctic", s.treated, "overall-survival", "galacctic-os-hr", "galacctic-os"),
  ...bind("cabo", s.advancedAny, "progression-free-survival", "cabo-pfs-4m", "cabo-mpfs"),
  ...bind("cabo", s.advancedAny, "adverse-event", "cabo-trae"),
  ...bind("pembro", s.treated, "progression-free-survival", "pembro-npr-27w"),
  ...bind("pembro", s.treated, "objective-response", "pembro-orr"),
  ...bind("pembro", s.treated, "adverse-event", "pembro-trae"),
  ...bind("nivo", s.advancedAny, "progression-free-survival", "nivo-mpfs"),
  ...bind("avelumab", s.treatedPlatinum, "objective-response", "avel-orr"),
  ...bind("avelumab", s.treatedPlatinum, "progression-free-survival", "avel-mpfs"),
  ...bind("avelumab", s.treatedPlatinum, "overall-survival", "avel-mos"),
  ...bind("henning", s.treated, "progression-free-survival", "henning-mpfs"),
  ...bind("henning", s.treated, "objective-response", "henning-pr", "henning-sd"),
  ...bind("henning", s.treated, "adverse-event", "henning-toxicity"),
  ...bind("sperone", s.treated, "progression-free-survival", "sperone-nonprogression-4m", "sperone-ttp"),
  ...bind("sperone", s.treated, "complete-response", "sperone-cr"),
  ...bind("sperone", s.treated, "overall-survival", "sperone-os"),
] satisfies ResultBindingInput[];
