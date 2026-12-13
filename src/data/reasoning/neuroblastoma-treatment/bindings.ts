import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { nbl } from "./cohorts";
import * as s from "./situations";

const cem = ["carboplatin", "etoposide", "melphalan"];
const current = ["dinutuximab", "sargramostim", "isotretinoin"];
export const arms = {
  observation: [{ kind: "observation", id: "infant-adrenal-mass" }],
  surgery: [{ kind: "procedure", id: "maximally-safe-resection" }],
  intermediate: ["carboplatin", "cyclophosphamide", "doxorubicin", "etoposide"],
  induction: ["topotecan", "cyclophosphamide", "cisplatin", "etoposide", "doxorubicin", "vincristine"],
  tandem: ["thiotepa", "cyclophosphamide", ...cem, { kind: "procedure", id: "tandem-transplant" }],
  single: [...cem, { kind: "procedure", id: "single-autologous-transplant" }],
  dinutuximab: ["dinutuximab"], current, historical: [...current, "aldesleukin"], retinoid: ["isotretinoin"],
  dfmo: ["eflornithine"], relapse: ["irinotecan", "temozolomide", "dinutuximab", "sargramostim"],
} satisfies Record<string, InterventionItem[]>;

function bind(id: string, population: Situation, arm: keyof typeof arms, endpoint: Endpoint, control?: keyof typeof arms) {
  return { result: nbl(id), population, intervention: arms[arm], endpoint, comparator: control ? arms[control] : [],
    comparatorKind: control ? "active" : arm === "dfmo" ? "observation" : "none" } satisfies ResultBindingInput;
}

export const bindings = [
  bind("observation", s.infant, "observation", "treatment-received"),
  bind("surgery", s.local, "surgery", "overall-survival"),
  bind("intermediate", s.intermediate, "intermediate", "overall-survival"),
  bind("tandem", s.consolidation, "tandem", "event-free-survival", "single"),
  bind("tandem-os", s.consolidation, "tandem", "overall-survival", "single"),
  bind("antibody", s.immunotherapy, "historical", "event-free-survival", "retinoid"),
  bind("pain", s.immunotherapy, "historical", "adverse-event"),
  bind("dfmo", s.maintenance, "dfmo", "event-free-survival"),
  bind("relapse", s.relapse, "relapse", "objective-response"),
  bind("relapse-pain", s.relapse, "relapse", "adverse-event"),
];
