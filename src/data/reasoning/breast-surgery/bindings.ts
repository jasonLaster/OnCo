import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { BCS, BREAST, SENTINEL } from "./situations";

// Drug fields stay empty. The publication groups name the operations and radiation fields.
// Time to recurrence covers first recurrence anywhere and regional events, neither is breast-only.
const bind = (result: string, population: Situation, endpoint: ResultBindingInput["endpoint"],
  comparatorKind: ResultBindingInput["comparatorKind"] = "active"): ResultBindingInput =>
  ({ result: `bsurg-${result}`, population, endpoint, comparatorKind });

const z0011: Situation = {
  ...BCS, phase: ["adjuvant-after-primary-surgery"], wholeBreastRtWithSystemic: ["planned"],
  axillaryFinding: ["sentinel-micro", "sentinel-1-2-macro"],
};

export const bindings: ResultBindingInput[] = [
  bind("b06-death-rt", BREAST, "overall-survival"),
  bind("b06-death-alone", BREAST, "overall-survival"),
  bind("b06-ipsilateral", BCS, "local-recurrence", "observation"),
  bind("milan-all", BREAST, "overall-survival"),
  bind("milan-breast", BREAST, "breast-cancer-mortality"),
  bind("milan-local", BREAST, "local-recurrence"),
  bind("ebct-first", BCS, "time-to-recurrence", "observation"),
  bind("ebct-death", BCS, "breast-cancer-mortality", "observation"),
  bind("z0011-os", z0011, "overall-survival"),
  bind("z0011-hr", z0011, "overall-survival"),
  bind("amaros-recurrence", SENTINEL, "time-to-recurrence"),
  bind("amaros-hr", SENTINEL, "time-to-recurrence"),
  bind("amaros-arm", SENTINEL, "adverse-event"),
  bind("disipio-all", BREAST, "adverse-event", "none"),
  bind("disipio-prospective", BREAST, "adverse-event", "none"),
];
