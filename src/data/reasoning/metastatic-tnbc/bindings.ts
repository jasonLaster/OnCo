import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { brca, highCps, low, noIo } from "./situations";

// These trials also admitted unresectable local disease. Leave clinical stage open in their bindings.
const advanced = (population: Situation): Situation => ({ ...population, clinicalStage: undefined });
const mixed: Situation["receptorStatus"] = ["triple-negative", "hr-positive-her2-negative"];
const olympiad: Situation = { ...brca, receptorStatus: mixed };
// KEYNOTE-355 methods, https://pmc.ncbi.nlm.nih.gov/articles/PMC11393332/
export const keynoteAssay = "PD-L1 IHC 22C3 pharmDx (CPS ≥10)";
const pair = (trial: string, population: Situation, drug: string, assay?: string): ResultBindingInput[] => [
  { result: `mtnbc-${trial}-pfs`, population, assay, intervention: [drug], comparatorKind: "active", endpoint: "progression-free-survival" },
  { result: `mtnbc-${trial}-os`, population, assay, intervention: [drug], comparatorKind: "active", endpoint: "overall-survival" },
];

// The residual slice owns the ASCENT bindings as well as the results and cohorts.
export const bindings: ResultBindingInput[] = [
  ...pair("keynote-355", advanced(highCps), "pembrolizumab", keynoteAssay),
  ...pair("tropion", advanced(noIo), "datopotamab-deruxtecan"),
  ...pair("olympiad", olympiad, "olaparib"),
  { result: "mtnbc-olympiad-os-planned", population: olympiad, intervention: ["olaparib"], comparatorKind: "active", endpoint: "overall-survival" },
  ...pair("embraca", advanced(olympiad), "talazoparib"),
  ...pair("db04", advanced(low), "trastuzumab-deruxtecan"),
  { result: "mtnbc-adc-low-pfs", population: { ...low, receptorStatus: mixed }, endpoint: "progression-free-survival",
    intervention: ["trastuzumab-deruxtecan"], comparator: ["sacituzumab-govitecan"], comparatorKind: "active",
    regimen: "Sacituzumab then trastuzumab deruxtecan versus reverse order, with or without intervening chemotherapy" },
  { result: "mtnbc-adc-low-tnbc-sg-first-pfs", population: low, endpoint: "progression-free-survival",
    intervention: ["trastuzumab-deruxtecan"], comparatorKind: "none", regimen: "Trastuzumab deruxtecan after sacituzumab govitecan" },
];
