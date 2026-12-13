import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import * as s from "./situations";

const asct: InterventionItem = { kind: "procedure", id: "autologous-stem-cell-transplant" };
const transplant = ["carmustine", "thiotepa", asct];
const radiation = (qualifier: string): InterventionItem[] => [{ kind: "radiotherapy", id: "whole-brain-radiotherapy", qualifier }];
const doublet = ["methotrexate", "cytarabine"];
const triplet = [...doublet, "rituximab"];
const matrix = [...triplet, "thiotepa"];
const mbvp = ["methotrexate", "carmustine", "teniposide", "prednisone"];
const mpva = ["methotrexate", "procarbazine", "vincristine", "cytarabine"];
export const rmpva = ["rituximab", ...mpva];

function contrast(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = []) {
  const comparatorKind: ResultBindingInput["comparatorKind"] = comparator.length ? "active" : "none";
  return { population, intervention, comparator, comparatorKind };
}

export const arms = {
  cytarabine: contrast(s.ielsg20, doublet, ["methotrexate"]),
  doublet: contrast(s.induction, matrix, doublet),
  triplet: contrast(s.induction, matrix, triplet),
  hovon: contrast(s.induction, ["rituximab", ...mbvp], mbvp),
  ielsg32: contrast(s.ielsg32, transplant, radiation("36 Gy")),
  ielsg43: contrast(s.ielsg43, transplant, ["rituximab", "dexamethasone", "etoposide", "ifosfamide", "carboplatin"]),
  german: contrast(s.german, radiation("45 Gy"), [{ kind: "strategy", id: "omit-wbrt-cytarabine-if-incomplete-response" }]),
  precis: contrast(s.precis, ["thiotepa", "busulfan", "cyclophosphamide", asct], radiation("40 Gy")),
  alliance: contrast(s.alliance, transplant, ["etoposide", "cytarabine"]),
  rtog: contrast(s.rtog, radiation("low dose"), [{ kind: "strategy", id: "omit-low-dose-wbrt" }]),
  anocef: contrast(s.older, mpva, ["methotrexate", "temozolomide"]),
  marta: contrast(s.marta, [...triplet, "busulfan", "thiotepa", asct]),
  iloc: contrast(s.relapse, ["ibrutinib"]),
};

function bind(arm: keyof typeof arms, endpoint: Endpoint, ...keys: string[]) {
  return keys.map(key => ({ result: "pcnsl-" + key, endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("cytarabine", "complete-response", "cytarabine-cr"),
  ...bind("cytarabine", "adverse-event", "cytarabine-toxicity"),
  ...bind("doublet", "complete-response", "matrix-doublet"),
  ...bind("doublet", "overall-survival", "matrix-doublet-os"),
  ...bind("triplet", "complete-response", "matrix-triplet"),
  ...bind("triplet", "overall-survival", "matrix-triplet-os"),
  ...bind("hovon", "event-free-survival", "hovon-efs"),
  ...bind("ielsg32", "progression-free-survival", "ielsg32-pfs"),
  ...bind("ielsg43", "progression-free-survival", "ielsg43-pfs"),
  ...bind("german", "overall-survival", "g-os", "g-final-os"),
  ...bind("precis", "progression-free-survival", "precis-pfs"),
  ...bind("precis", "overall-survival", "precis-os"),
  ...bind("precis", "adverse-event", "precis-cognition", "precis-deaths"),
  ...bind("alliance", "progression-free-survival", "alliance-pfs", "alliance-landmark"),
  ...bind("rtog", "progression-free-survival", "rtog-pfs"),
  ...bind("rtog", "overall-survival", "rtog-os"),
  ...bind("anocef", "progression-free-survival", "anocef-pfs"),
  ...bind("marta", "progression-free-survival", "marta-pfs"),
  ...bind("marta", "adverse-event", "marta-deaths"),
  ...bind("iloc", "complete-response", "iloc-cr"),
] satisfies ResultBindingInput[];
