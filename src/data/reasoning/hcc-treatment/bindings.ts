import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { adjuvant, first, himalaya, im150, leap, reflect, taceEligible } from "./situations";

const sorafenib = ["sorafenib"];
const atezoBev = ["atezolizumab", "bevacizumab"];
const tace = { kind: "procedure" as const, id: "tace" };
export const arms = {
  im150: { intervention: atezoBev, comparator: sorafenib },
  stride: { intervention: ["tremelimumab", "durvalumab"], comparator: sorafenib, regimen: "single-tremelimumab-dose-with-regular-durvalumab" },
  durva: { intervention: ["durvalumab"], comparator: sorafenib },
  cm9dw: { intervention: ["nivolumab", "ipilimumab"], comparator: ["lenvatinib", "sorafenib"], regimen: "versus-investigator-choice-of-either-kinase-inhibitor" },
  reflect: { intervention: ["lenvatinib"], comparator: sorafenib },
  leap: { intervention: ["lenvatinib", "pembrolizumab"], comparator: ["lenvatinib"], regimen: "placebo-controlled-addition-of-pembrolizumab" },
  im050: { intervention: atezoBev, comparator: [{ kind: "observation" as const, id: "active-surveillance" }] },
  emerald: { intervention: [tace, "durvalumab", "bevacizumab"], comparator: [tace] },
  emeraldDurva: { intervention: [tace, "durvalumab"], comparator: [tace] },
};

function bind(trial: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  return ids.map(id => ({
    result: "hcc-" + id, population, endpoint, ...arms[trial],
    comparatorKind: trial === "im050" ? "observation" : "active",
  }));
}
const os = "overall-survival";
const pfs = "progression-free-survival";
export const bindings: ResultBindingInput[] = [
  ...bind("im150", im150, os, "im150-os-primary", "im150-os"),
  ...bind("im150", im150, pfs, "im150-pfs-primary", "im150-pfs"),
  ...bind("im150", im150, "adverse-event", "im150-safety"),
  ...bind("stride", himalaya, "adverse-event", "stride-safety"),
  ...bind("stride", himalaya, os, "stride-os-primary", "stride-os-four-year", "stride-os", "stride-os-landmark"),
  ...bind("durva", himalaya, "adverse-event", "durva-safety"),
  ...bind("durva", himalaya, os, "durva-os"),
  ...bind("cm9dw", first, os, "cm9dw-os", "cm9dw-early", "cm9dw-os-landmark"),
  ...bind("cm9dw", first, "adverse-event", "cm9dw-safety"),
  ...bind("reflect", reflect, "adverse-event", "reflect-safety"),
  ...bind("reflect", reflect, os, "reflect-os"),
  ...bind("leap", leap, "adverse-event", "leap-safety"),
  ...bind("leap", leap, os, "leap-os"),
  ...bind("leap", leap, pfs, "leap-pfs"),
  ...bind("im050", adjuvant, "recurrence-free-survival", "im050-rfs-interim", "im050-rfs"),
  ...bind("im050", adjuvant, os, "im050-os"),
  ...bind("im050", adjuvant, "adverse-event", "im050-safety"),
  ...bind("emerald", taceEligible, pfs, "emerald-pfs"),
  ...bind("emeraldDurva", taceEligible, pfs, "emerald-durva-pfs"),
];
