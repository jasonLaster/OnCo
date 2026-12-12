import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { id } from "./cohorts";
import * as s from "./situations";

function contrast(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = []) {
  const comparatorKind: ResultBindingInput["comparatorKind"] = comparator.length ? "active" : "none";
  return { population, intervention, comparator, comparatorKind };
}

const chp = ["cyclophosphamide", "doxorubicin", "prednisone"];
export const chop = [...chp, "vincristine"];
const auto: InterventionItem = { kind: "procedure", id: "autologous-stem-cell-transplant" };
const choice = (id: string): InterventionItem => ({ kind: "strategy", id });

export const arms = {
  echelon: contrast(s.echelon, ["brentuximab-vedotin", ...chp], chop),
  ro: contrast(s.ro, ["romidepsin", ...chop], chop),
  act: contrast(s.act, ["alemtuzumab", ...chop], chop),
  aatt: contrast(s.aatt, [{ kind: "procedure", id: "allogeneic-hsct" }], [auto]),
  nlg: contrast(s.nlg, [choice("age-adapted-choep"), { ...auto, qualifier: "in-responders" }]),
  lumiere: contrast(s.lumiere, ["alisertib"], [choice("pralatrexate-or-gemcitabine-or-romidepsin")]),
  oracle: contrast(s.oracle, [{ kind: "drug", id: "azacitidine", qualifier: "oral" }], [choice("gemcitabine-or-bendamustine-or-romidepsin")]),
  propel: contrast(s.relapse, ["pralatrexate"]),
  romidepsin: contrast(s.relapse, ["romidepsin"]),
  belief: contrast(s.relapse, ["belinostat"]),
  alcanza: contrast(s.alcanza, ["brentuximab-vedotin"], [choice("methotrexate-or-bexarotene")]),
  mavoric: contrast(s.mavoric, ["mogamulizumab"], ["vorinostat"]),
  vorinostat: contrast(s.vorinostat, ["vorinostat"]),
};

function bind(arm: keyof typeof arms, endpoint: Endpoint, ...keys: string[]) {
  return keys.map(key => ({ result: id(key), ...arms[arm], endpoint }));
}

export const bindings = [
  ...bind("echelon", "progression-free-survival", "echelon-pfs-median", "echelon-pfs-hr"),
  ...bind("echelon", "overall-survival", "echelon-os", "echelon-os-hr"),
  ...bind("ro", "progression-free-survival", "ro-pfs-median", "ro-pfs-hr"),
  ...bind("ro", "adverse-event", "ro-platelets"),
  ...bind("act", "event-free-survival", "act-efs"),
  ...bind("act", "overall-survival", "act-os"),
  ...bind("act", "adverse-event", "act-infection"),
  ...bind("aatt", "overall-survival", "aatt-os"),
  ...bind("nlg", "overall-survival", "nlg-os"),
  ...bind("lumiere", "progression-free-survival", "lumiere-pfs-median", "lumiere-pfs-hr"),
  ...bind("lumiere", "objective-response", "lumiere-orr"),
  ...bind("oracle", "progression-free-survival", "oracle-pfs-median", "oracle-pfs-hr"),
  ...bind("propel", "objective-response", "propel-orr"),
  ...bind("romidepsin", "objective-response", "romidepsin-orr"),
  ...bind("belief", "objective-response", "belief-orr"),
  ...bind("alcanza", "objective-response", "alcanza-orr4"),
  ...bind("alcanza", "adverse-event", "alcanza-neuropathy"),
  ...bind("mavoric", "progression-free-survival", "mavoric-pfs-median", "mavoric-pfs-hr"),
  ...bind("vorinostat", "objective-response", "vorinostat-orr"),
] satisfies ResultBindingInput[];
