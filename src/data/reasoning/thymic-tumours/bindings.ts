import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { tet } from "./cohorts";
import * as s from "./situations";

const cap = ["cisplatin", "doxorubicin", "cyclophosphamide"];
export const arms: Record<string, InterventionItem[]> = {
  cap, adoc: [...cap, "vincristine"], doublet: ["carboplatin", "paclitaxel"],
  lenvatinib: ["lenvatinib"], sunitinib: ["sunitinib"], pembrolizumab: ["pembrolizumab"], everolimus: ["everolimus"],
  octreotide: [{ kind: "drug", id: "octreotide-lanreotide", qualifier: "octreotide" },
    { kind: "drug", id: "prednisone", qualifier: "added for stable disease" }],
  port: [{ kind: "radiotherapy", id: "postoperative-radiotherapy" }],
};

function bind(id: string, population: Situation, intervention: InterventionItem[], endpoint: Endpoint = "objective-response") {
  return { result: tet(id), population, intervention, endpoint, comparator: [], comparatorKind: "none" as const };
}

// Mixed populations stay mixed even when the decision only uses the result in one histology.
export const bindings = [
  bind("cap-response", s.thymic, arms.cap),
  bind("adoc-response", s.firstT, arms.adoc),
  bind("lemma-t-response", s.firstT, arms.doublet),
  bind("lemma-c-response", s.first, arms.doublet),
  bind("lemma-neutropenia", s.first, arms.doublet, "adverse-event"),
  bind("remora-response", s.laterC, arms.lenvatinib),
  bind("remora-hypertension", s.laterC, arms.lenvatinib, "adverse-event"),
  bind("thomas-c-response", s.laterC, arms.sunitinib),
  bind("thomas-t-response", s.laterT, arms.sunitinib),
  bind("thomas-heart", s.later, arms.sunitinib, "adverse-event"),
  bind("giaccone-response", s.carcinoma, arms.pembrolizumab),
  bind("giaccone-immune", s.carcinoma, arms.pembrolizumab, "adverse-event"),
  bind("giaccone-heart", s.carcinoma, arms.pembrolizumab, "adverse-event"),
  bind("cho-c-response", s.laterC, arms.pembrolizumab),
  bind("cho-c-immune", s.laterC, arms.pembrolizumab, "adverse-event"),
  bind("cho-t-immune", s.laterT, arms.pembrolizumab, "adverse-event"),
  bind("zucali-t-pfs", s.cisplatinT, arms.everolimus, "progression-free-survival"),
  bind("zucali-c-pfs", s.cisplatinC, arms.everolimus, "progression-free-survival"),
  bind("zucali-pneumonitis", s.cisplatin, arms.everolimus, "adverse-event"),
  bind("octreotide-cr", { ...s.thymic, thymicOctreotideScan: ["positive"] }, arms.octreotide, "complete-response"),
  { result: tet("port-os"), population: s.resected, intervention: arms.port, endpoint: "overall-survival" as const,
    comparator: [{ kind: "observation" as const, id: "no-postoperative-radiotherapy" }], comparatorKind: "observation" as const },
] satisfies ResultBindingInput[];
