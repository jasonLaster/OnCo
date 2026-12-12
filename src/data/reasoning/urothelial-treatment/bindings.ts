import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SituationOrUnion } from "@/lib/reasoning/situation";
import { ambassador, carbo, cis, cm274, first, highRisk, im011, maintenance, maintenancePositive, perioperative, tumourPositive } from "./situations";

const gc = ["gemcitabine", "cisplatin"];
export const arms = {
  niagara: { intervention: ["durvalumab", ...gc], comparator: gc, regimen: "durvalumab-before-and-after-cystectomy" },
  cm274: { intervention: ["nivolumab"], comparator: [] },
  ambassador: { intervention: ["pembrolizumab"], comparator: [] },
  im010: { intervention: ["atezolizumab"], comparator: [] },
  im011: { intervention: ["atezolizumab"], comparator: [] },
  ev: { intervention: ["enfortumab-vedotin", "pembrolizumab"], comparator: [...gc, "carboplatin"], regimen: "versus-gemcitabine-with-either-platinum" },
  cm901: { intervention: ["nivolumab", ...gc], comparator: gc, regimen: "nivolumab-with-chemotherapy-then-nivolumab" },
  javelin: { intervention: ["avelumab"], comparator: [], regimen: "best-supportive-care-in-both-arms" },
};

// CheckMate 274, https://pmc.ncbi.nlm.nih.gov/articles/PMC9825712/
// JAVELIN Bladder 100, https://pmc.ncbi.nlm.nih.gov/articles/PMC8816770/
export const cm274Assay = "PD-L1 IHC 28-8 pharmDx (tumour cells ≥1%)";
export const javelinAssay = "VENTANA PD-L1 SP263 (JAVELIN tumour or immune cell criteria)";

function comparison(trial: keyof typeof arms, comparatorKind: ResultBindingInput["comparatorKind"], assay?: string) {
  return (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] =>
    ids.map(id => ({ result: "uro-" + id, population, endpoint, comparatorKind, assay, ...arms[trial] }));
}
const niagara = comparison("niagara", "active");
const nivo = comparison("cm274", "placebo");
const nivoPositive = comparison("cm274", "placebo", cm274Assay);
const pembro = comparison("ambassador", "observation");
const unselected = comparison("im010", "observation");
const selected = comparison("im011", "placebo");
const ev = comparison("ev", "active");
const combo = comparison("cm901", "active");
const switchMaintenance = comparison("javelin", "observation");
const switchPositive = comparison("javelin", "observation", javelinAssay);
const dfs = "disease-free-survival";
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const orr = "objective-response";
const baselinePositive = highRisk.map(s => ({ ...s, ctdna: ["detected" as const] }));

export const bindings: ResultBindingInput[] = [
  ...niagara(perioperative, "event-free-survival", "niagara-efs"),
  ...niagara(perioperative, os, "niagara-os"),
  ...niagara(perioperative, "pathologic-complete-response", "niagara-pcr", "niagara-pcr-reanalysis"),
  ...niagara(perioperative, ae, "niagara-safety"),
  ...nivo(cm274, dfs, "cm274-dfs-primary", "cm274-dfs-update", "cm274-dfs"),
  ...nivoPositive(cm274.map(s => ({ ...s, pdl1TumourCells: tumourPositive.pdl1TumourCells })), dfs,
    "cm274-dfs-positive-primary", "cm274-dfs-positive-update", "cm274-dfs-positive"),
  ...nivo(cm274, os, "cm274-os-interim", "cm274-os"),
  ...nivo(cm274, ae, "cm274-safety"),
  ...pembro(ambassador, dfs, "ambassador-dfs"),
  ...pembro(ambassador, os, "ambassador-os"),
  ...unselected(highRisk, dfs, "im010-dfs"),
  ...unselected(highRisk, os, "im010-os"),
  ...unselected(baselinePositive, dfs, "im010-dfs-positive"),
  ...unselected(baselinePositive, os, "im010-os-positive-initial", "im010-os-positive"),
  ...selected(im011, dfs, "im011-dfs"),
  ...selected(im011, os, "im011-os"),
  ...selected(im011, ae, "im011-safety"),
  ...ev(first, os, "ev-os-initial", "ev-os"),
  ...ev(first, pfs, "ev-pfs-initial", "ev-pfs"),
  ...ev(first, orr, "ev-orr"),
  ...ev(cis, orr, "ev-orr-eligible"),
  ...ev(carbo, orr, "ev-orr-ineligible"),
  ...ev(first, ae, "ev-safety", "ev-rash", "ev-neuropathy"),
  ...combo(cis, os, "cm901-os"),
  ...combo(cis, pfs, "cm901-pfs"),
  ...combo(cis, ae, "cm901-safety"),
  ...switchMaintenance(maintenance, os, "javelin-os-primary", "javelin-os"),
  ...switchPositive(maintenancePositive, os, "javelin-os-positive"),
  ...switchMaintenance(maintenance, ae, "javelin-safety"),
];
