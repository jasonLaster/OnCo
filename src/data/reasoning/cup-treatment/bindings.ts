import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { cup } from "./cohorts";
import * as s from "./situations";

const strategy = (id: string) => [{ kind: "strategy" as const, id: cup(id) }];
export const arms = {
  workup: strategy("diagnostic-review"), breast: strategy("breast-review"), ovary: strategy("ovarian-review"),
  neck: strategy("head-neck-review"), colon: strategy("colorectal-review"), local: strategy("local-treatment"),
  midline: strategy("germ-cell-workup"), net: strategy("net-review"), nec: ["carboplatin", "etoposide"],
  support: strategy("supportive-care"), profiling: strategy("genomic-profiling"), protocol: strategy("molecular-board"),
  pc: ["carboplatin", "paclitaxel"], gc: ["cisplatin", "gemcitabine"], gv: ["gemcitabine", "vinorelbine"],
  classifier: strategy("predicted-site-treatment"), empirical: strategy("empirical-doublet"),
  guided: strategy("molecularly-guided-treatment"), continued: strategy("continue-platinum"),
  nivo: ["nivolumab"], pembro: ["pembrolizumab"], laro: ["larotrectinib"], entre: ["entrectinib"],
  ret: ["selpercatinib"], braf: ["dabrafenib", "trametinib"], her2: ["trastuzumab-deruxtecan"],
} satisfies Record<string, InterventionItem[]>;

function bind(id: string, population: Situation, arm: keyof typeof arms, endpoint: Endpoint, control?: keyof typeof arms) {
  return { result: cup(id), population, intervention: arms[arm], endpoint,
    comparator: control ? arms[control] : [], comparatorKind: control ? "active" : "none" } satisfies ResultBindingInput;
}

const pfs = "progression-free-survival";
const os = "overall-survival";
export const bindings = [
  bind("huebner", s.first, "pc", os, "gv"),
  bind("hayashi", s.first, "classifier", os, "pc"),
  bind("fudan", s.first, "classifier", pfs, "empirical"),
  bind("primary", s.controlled, "guided", pfs, "continued"),
  bind("updated", s.controlled, "guided", pfs, "continued"),
  bind("survival", s.controlled, "guided", os, "continued"),
  bind("toxicity", s.controlled, "guided", "adverse-event", "continued"),
  bind("nivo", s.progressed, "nivo", "objective-response"),
  bind("nivo-pfs", s.progressed, "nivo", pfs),
  bind("her2", { cancer: s.cancer, disease: ["solid-tumours"] }, "her2", "objective-response"),
  bind("nivo-os", s.progressed, "nivo", os),
];
