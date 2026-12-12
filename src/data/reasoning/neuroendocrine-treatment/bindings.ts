import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import { net } from "./cohorts";
import {
  cabinetExtrapancreatic, cabinetPancreatic, clarinet, compete, netter1, netter2, oclurandom, promid,
  radiant3, radiant4,
} from "./situations";

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
type Population = ResultBindingInput["population"];

const octreotide: InterventionItem = { kind: "drug", id: "octreotide-lanreotide", qualifier: "octreotide LAR" };
const highDoseOctreotide: InterventionItem = { kind: "drug", id: "octreotide-lanreotide", qualifier: "high-dose octreotide LAR" };
const lanreotide: InterventionItem = { kind: "drug", id: "octreotide-lanreotide", qualifier: "lanreotide Autogel or Depot" };

function placebo(...intervention: InterventionItem[]): Arms {
  return { intervention, comparator: [], comparatorKind: "placebo" };
}

export const arms = {
  clarinet: placebo(lanreotide),
  promid: placebo(octreotide),
  netter: { intervention: ["lutathera", octreotide], comparator: [highDoseOctreotide], comparatorKind: "active" },
  dotatate: { intervention: ["lutathera"], comparator: [], comparatorKind: "none" },
  netterSafety: { intervention: ["lutathera", octreotide], comparator: [], comparatorKind: "none" },
  everolimus: placebo("everolimus"),
  cabozantinib: placebo("cabozantinib"),
  sunitinib: placebo("sunitinib"),
  compete: { intervention: ["itm-11"], comparator: ["everolimus"], comparatorKind: "active" },
} satisfies Record<string, Arms>;

export const pfs = "progression-free-survival";
export const os = "overall-survival";
export const ttp = "clinical-progression"; // PROMID measured tumour progression, with its own endpoint definition.
export const ae = "adverse-event";
export const discontinue = "treatment-discontinuation";
export const response = "objective-response";

function bind(arm: keyof typeof arms, population: Population, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  return ids.map(id => ({ result: net(id), population, endpoint, ...arms[arm] }));
}

export const bindings: ResultBindingInput[] = [
  ...bind("clarinet", clarinet, pfs, "clarinet-pfs", "clarinet-median", "clarinet-landmark"),
  ...bind("clarinet", clarinet, ae, "clarinet-diarrhoea"),
  ...bind("promid", promid, ttp, "promid-ttp", "promid-median"),
  ...bind("promid", promid, os, "promid-os-initial", "promid-os", "promid-os-median"),
  ...bind("netter", netter2, pfs, "netter2-pfs", "netter2-median"),
  ...bind("netter", netter2, ae, "netter2-ae", "netter2-high-grade"),
  ...bind("netter", netter2, os, "netter2-os"),
  ...bind("netter", netter1, pfs, "netter1-pfs", "netter1-median", "netter1-landmark"),
  ...bind("netter", netter1, os, "netter1-os-initial", "netter1-os", "netter1-os-median"),
  ...bind("netter", netter1, response, "netter1-response"),
  ...bind("netter", netter1, ae, "netter1-lymphopenia"),
  ...bind("netterSafety", netter1, ae, "netter1-mds"),
  ...bind("everolimus", radiant3, pfs, "radiant3-pfs", "radiant3-median"),
  ...bind("everolimus", radiant3, os, "radiant3-os", "radiant3-os-median"),
  ...bind("everolimus", radiant3, ae, "radiant3-stomatitis", "radiant3-pneumonitis"),
  ...bind("everolimus", radiant3, discontinue, "radiant3-discontinuation"),
  ...bind("everolimus", radiant4, pfs, "radiant4-pfs", "radiant4-median"),
  ...bind("everolimus", radiant4, os, "radiant4-os-interim"),
  ...bind("everolimus", radiant4, ae, "radiant4-stomatitis"),
  ...bind("cabozantinib", cabinetExtrapancreatic, pfs, "cabinet-ep-pfs", "cabinet-ep-median"),
  ...bind("cabozantinib", cabinetExtrapancreatic, os, "cabinet-ep-os", "cabinet-ep-os-median"),
  ...bind("cabozantinib", cabinetExtrapancreatic, ae, "cabinet-ep-high-grade"),
  ...bind("cabozantinib", cabinetExtrapancreatic, discontinue, "cabinet-ep-discontinue"),
  ...bind("cabozantinib", cabinetPancreatic, pfs, "cabinet-p-pfs", "cabinet-p-median"),
  ...bind("cabozantinib", cabinetPancreatic, os, "cabinet-p-os", "cabinet-p-os-median"),
  ...bind("cabozantinib", cabinetPancreatic, ae, "cabinet-p-high-grade"),
  ...bind("cabozantinib", cabinetPancreatic, discontinue, "cabinet-p-discontinue"),
  ...bind("sunitinib", radiant3, pfs, "sun-investigator-pfs", "sun-investigator-median", "sun-central-pfs", "sun-central-median"),
  ...bind("sunitinib", radiant3, os, "sun-os-initial", "sun-os", "sun-os-median"),
  ...bind("compete", compete, pfs, "compete-pfs", "compete-median"),
  ...bind("compete", compete, ae, "compete-high-grade"),
  ...bind("dotatate", oclurandom, pfs, "oclurandom-dotatate-pfs"),
  ...bind("dotatate", oclurandom, ae, "oclurandom-dotatate-high-grade"),
];
