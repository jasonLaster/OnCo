import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { all } from "./cohorts";
import * as s from "./situations";

const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const consolidation = strategy("consolidation-chemotherapy");
const reducedIntensity = strategy("reduced-intensity-chemotherapy");
const imatinibChemo = strategy("frontline-chemotherapy");
const salvage = strategy("salvage-chemotherapy");
const abfm = strategy("augmented-bfm-chemotherapy");
const standardT = strategy("adult-frontline-chemotherapy");
const procedure = (id: string): InterventionItem => ({ kind: "procedure", id });

function contrast(population: Situation, intervention: InterventionItem[], comparator: InterventionItem[],
  comparatorKind: ResultBindingInput["comparatorKind"] = "active") {
  return { population, intervention, comparator, comparatorKind };
}
export const arms = {
  e1910: contrast(s.e1910, ["blinatumomab", consolidation], [consolidation]),
  phallcon: contrast(s.phFirst, ["ponatinib", reducedIntensity], ["imatinib", reducedIntensity]),
  a2820: contrast(s.phFirstB, ["ponatinib", "blinatumomab"], ["imatinib", imatinibChemo]),
  dalba: contrast(s.phFirstB, ["dasatinib", "blinatumomab"], [], "none"),
  tower: contrast(s.relapsedPhNegative, ["blinatumomab"], [salvage]),
  inovate: contrast(s.relapsed, ["inotuzumab-ozogamicin"], [salvage]),
  zuma3: contrast(s.relapsed, ["brexucabtagene-autoleucel"], [], "none"),
  eliana: contrast(s.eliana, ["tisagenlecleucel"], [], "none"),
  aall0434: contrast(s.tYoung, ["nelarabine", abfm], [abfm]),
  ukall14: contrast(s.tAdult, ["nelarabine", standardT], [standardT]),
};
export const transplant = procedure("stem-cell-transplant");

export const os = "overall-survival";
export const efs = "event-free-survival";
export const dfs = "disease-free-survival";
export const rfs = "recurrence-free-survival";
export const cr = "complete-response";
export const orr = "objective-response";
export const mrd = "mrd-negativity";
export const mrdcr = "mrd-negative-complete-response";
export const ae = "adverse-event";
export const sct = "treatment-received";
export const cns = "cns-recurrence";

function bind(key: keyof typeof arms, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  return ids.map(id => ({ result: all(id), ...arms[key], endpoint }));
}
export const bindings = [
  ...bind("e1910", os, "e1910-os", "e1910-os-rates"),
  ...bind("e1910", rfs, "e1910-rfs", "e1910-rfs-rates"),
  ...bind("e1910", ae, "e1910-neuro"),
  ...bind("phallcon", mrdcr, "phallcon-mrdcr"),
  ...bind("phallcon", efs, "phallcon-efs"),
  ...bind("phallcon", os, "phallcon-os"),
  ...bind("phallcon", ae, "phallcon-aoe"),
  ...bind("a2820", efs, "a2820-efs"),
  ...bind("a2820", mrd, "a2820-mrdfree"),
  ...bind("a2820", os, "a2820-os"),
  ...bind("a2820", sct, "a2820-sct"),
  ...bind("dalba", mrd, "dalba-molresp"),
  ...bind("dalba", os, "dalba-os-early", "dalba-os"),
  ...bind("dalba", dfs, "dalba-dfs-early", "dalba-dfs"),
  ...bind("dalba", efs, "dalba-efs"),
  ...bind("tower", os, "tower-os", "tower-os-median"),
  ...bind("tower", cr, "tower-cr"),
  ...bind("tower", ae, "tower-grade3", "tower-crs", "tower-neuro"),
  ...bind("inovate", cr, "inovate-cr"),
  ...bind("inovate", mrd, "inovate-mrd"),
  ...bind("inovate", "progression-free-survival", "inovate-pfs"),
  ...bind("inovate", os, "inovate-os-early", "inovate-os", "inovate-os-rates"),
  ...bind("inovate", ae, "inovate-vod-early", "inovate-vod", "inovate-vod-hsct"),
  ...bind("inovate", sct, "inovate-hsct"),
  ...bind("zuma3", cr, "zuma3-cr"),
  ...bind("zuma3", os, "zuma3-os", "zuma3-os-5y"),
  ...bind("zuma3", ae, "zuma3-crs", "zuma3-neuro"),
  ...bind("eliana", orr, "eliana-orr"),
  ...bind("eliana", os, "eliana-os-12m", "eliana-os-3y", "eliana-os-5y", "eliana-os-5y-uncensored"),
  ...bind("eliana", efs, "eliana-efs-3y"),
  ...bind("eliana", ae, "eliana-crs", "eliana-neuro", "eliana-grade34"),
  ...bind("aall0434", dfs, "aall0434-dfs"),
  ...bind("aall0434", cns, "aall0434-cns"),
  ...bind("aall0434", ae, "aall0434-toxicity"),
  ...bind("ukall14", efs, "ukall14-efs"),
  ...bind("ukall14", ae, "ukall14-toxicity"),
];
