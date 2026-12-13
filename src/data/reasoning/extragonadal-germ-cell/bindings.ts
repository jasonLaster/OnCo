import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { bep, ep, nodeDissection, tip } from "../testicular-gct/bindings";
import { egct } from "./cohorts";
import * as s from "./situations";

export const arms = {
  ultrasound: [{ kind: "procedure", id: "scrotal-ultrasound" }],
  bep, ep, vip: ["etoposide", "ifosfamide", "cisplatin"],
  radiation: [{ kind: "radiotherapy", id: "retroperitoneal-radiotherapy" }],
  observe: [{ kind: "observation", id: "seminoma-residual-mass" }],
  nodes: [nodeDissection], thoracic: [{ kind: "procedure", id: "mediastinal-mass-resection" }],
  bleomycin: ["bleomycin"], without: [{ kind: "strategy", id: "without-bleomycin" }],
  tip, veip: ["vinblastine", "ifosfamide", "cisplatin"],
  transplant: ["carboplatin", "etoposide", { kind: "procedure", id: "autologous-stem-cell-transplant" }],
  risk: [{ kind: "strategy", id: "igcccg-risk-assessment" }],
  follow: [{ kind: "observation", id: "haematological-follow-up" }],
} satisfies Record<string, InterventionItem[]>;

function bind(id: string, population: Situation, arm: keyof typeof arms, endpoint: Endpoint, control?: keyof typeof arms) {
  return { result: egct(id), population, intervention: arms[arm], endpoint, comparator: control ? arms[control] : [],
    comparatorKind: control ? "active" : "none" } satisfies ResultBindingInput;
}

export const bindings = [
  bind("vip-os", s.first, "vip", "overall-survival", "bep"),
  bind("respiratory", s.mediastinal, "bleomycin", "adverse-event", "without"),
  bind("blood", s.mediastinal, "follow", "second-primary"),
  bind("salvage-os", s.chestSalvage, "transplant", "overall-survival"),
];
