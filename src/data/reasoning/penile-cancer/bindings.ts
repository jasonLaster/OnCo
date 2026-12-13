import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { pscc } from "./cohorts";
import * as s from "./situations";

const procedure = (id: string): InterventionItem => ({ kind: "procedure", id });
export const arms: Record<string, InterventionItem[]> = {
  preserve: [procedure("penile-preservation")],
  penectomy: [procedure("partial-or-total-penectomy")],
  watch: [{ kind: "observation", id: "groin-surveillance" }],
  sentinel: [procedure("dynamic-sentinel-node-biopsy")],
  modified: [procedure("modified-inguinal-lymphadenectomy")],
  dissection: [procedure("inguinal-lymphadenectomy")],
  tip: ["paclitaxel", "ifosfamide", "cisplatin"],
  pf: ["cisplatin", "fluorouracil"],
  // The choice of platinum is declared in coAdministered on the option.
  hercules: ["pembrolizumab", "fluorouracil"],
  pembrolizumab: ["pembrolizumab"],
  orpheus: ["retifanlimab"],
  pericles: ["atezolizumab", { kind: "strategy", id: "selective-radiotherapy" }],
  trial: [{ kind: "strategy", id: "clinical-trial-referral" }],
};

function single(id: string, population: Situation, intervention: InterventionItem[], endpoint: Endpoint = "objective-response") {
  return { result: pscc(id), population, intervention, endpoint, comparator: [], comparatorKind: "none" as const };
}

export const bindings = [
  { result: pscc("local"), population: s.primary, intervention: arms.preserve, comparator: arms.penectomy,
    comparatorKind: "active", endpoint: "local-recurrence" },
  single("missed", s.staging, arms.sentinel, "false-negative-rate"),
  single("complications", s.staging, arms.sentinel, "adverse-event"),
  single("tip-response", s.bulky, arms.tip),
  single("tip-pcr", s.bulky, arms.tip, "pathologic-complete-response"),
  single("tip-os", s.bulky, arms.tip, "overall-survival"),
  single("tip-toxicity", s.bulky, arms.tip, "adverse-event"),
  single("pf-response", s.distantFirst, arms.pf),
  single("pf-toxicity", s.distantFirst, arms.pf, "adverse-event"),
  single("hercules-response", s.first, arms.hercules),
  single("hercules-pfs", s.first, arms.hercules, "progression-free-survival"),
  single("hercules-os", s.first, arms.hercules, "overall-survival"),
  single("hercules-toxicity", s.first, arms.hercules, "adverse-event"),
  single("basket", s.msi, arms.pembrolizumab),
  single("orpheus-response", s.checkpointNaive, arms.orpheus),
  single("pericles-response", s.checkpointNaive, arms.pericles),
  single("pericles-pfs", s.checkpointNaive, arms.pericles, "progression-free-survival"),
] satisfies ResultBindingInput[];
