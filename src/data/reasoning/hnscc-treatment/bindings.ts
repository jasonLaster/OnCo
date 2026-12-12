import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { SituationOrUnion } from "@/lib/reasoning/situation";
import {
  cps0, cps1, cps119, cps20, first, hpv, lowRiskHpv, perioperative, perioperativeCps1, perioperativeCps10, refractory,
  refractoryNegative, refractoryPositive,
} from "./situations";

const platinum = ["cisplatin", "carboplatin"];
const chemotherapy = [...platinum, "fluorouracil"];
const radiotherapy: InterventionItem = { kind: "radiotherapy", id: "definitive-radiotherapy", qualifier: "70 Gy in 35 fractions" };
const surgeryPath: InterventionItem = { kind: "strategy", id: "surgery-with-adjuvant-radiotherapy" };
const standard = ["methotrexate", "docetaxel", "cetuximab"];
const cetuximabChemotherapy = ["cetuximab", ...chemotherapy];

// Platinum is cisplatin or carboplatin in every regimen here, so both are listed, as in the urothelial slice.
export const arms = {
  mono: { intervention: ["pembrolizumab"], comparator: cetuximabChemotherapy },
  combo: { intervention: ["pembrolizumab", ...chemotherapy], comparator: cetuximabChemotherapy },
  cross: { intervention: ["pembrolizumab", ...chemotherapy], comparator: ["pembrolizumab"] },
  extreme: { intervention: cetuximabChemotherapy, comparator: chemotherapy },
  nivolumab: { intervention: ["nivolumab"], comparator: standard },
  k040: { intervention: ["pembrolizumab"], comparator: standard },
  cetuximabRt: { intervention: ["cetuximab", radiotherapy], comparator: ["cisplatin", radiotherapy] },
  perioperative: { intervention: ["pembrolizumab", surgeryPath], comparator: [surgeryPath] },
};

function comparison(arm: keyof typeof arms) {
  // KEYNOTE-048 and -689: https://www.merck.com/product/usa/pi_circulars/k/keytruda/keytruda_pi.pdf
  // CheckMate 141: https://pmc.ncbi.nlm.nih.gov/articles/PMC6563923/
  return (population: SituationOrUnion, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] => {
    const keynote = arm === "mono" || arm === "combo" || arm === "cross" || arm === "perioperative";
    const assay = Array.isArray(population) ? undefined
      : keynote && population.hnsccCps ? "PD-L1 IHC 22C3 pharmDx (CPS)"
      : arm === "nivolumab" && population.pdl1TumourCells ? "PD-L1 IHC 28-8 pharmDx (tumour cells)" : undefined;
    return ids.map(id => ({ result: "hn-" + id, population, endpoint, assay, comparatorKind: "active", ...arms[arm] }));
  };
}
const mono = comparison("mono");
const combo = comparison("combo");
const cross = comparison("cross");
const extreme = comparison("extreme");
const nivolumab = comparison("nivolumab");
const k040 = comparison("k040");
const rt = comparison("cetuximabRt");
const periop = comparison("perioperative");
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";

export const bindings: ResultBindingInput[] = [
  ...mono(cps20, os, "k048-mono-os-cps20-2019", "k048-mono-os-cps20-2023", "k048-mono-os-cps20-2025", "k048-mono-os-cps20-median"),
  ...mono(cps1, os, "k048-mono-os-cps1-2019", "k048-mono-os-cps1-2023", "k048-mono-os-cps1-2025"),
  ...mono(first, os, "k048-mono-os-total-2019", "k048-mono-os-total-2023", "k048-mono-os-total-2025", "k048-mono-os-5y"),
  ...mono(first, pfs, "k048-mono-pfs-2019", "k048-pfs-2025"),
  ...mono(first, ae, "k048-safety"),
  ...mono(cps119, os, "k048-mono-os-cps119"),
  ...mono(cps0, os, "k048-mono-os-cps0"),
  ...combo(first, os, "k048-combo-os-total-2019", "k048-combo-os-total-2023", "k048-combo-os-total-2025", "k048-combo-os-total-median", "k048-combo-os-5y"),
  ...combo(cps20, os, "k048-combo-os-cps20-2019", "k048-combo-os-cps20-2023", "k048-combo-os-cps20-2025"),
  ...combo(cps1, os, "k048-combo-os-cps1-2019", "k048-combo-os-cps1-2023", "k048-combo-os-cps1-2025"),
  ...combo(first, pfs, "k048-combo-pfs-2019"),
  ...combo(cps119, os, "k048-combo-os-cps119"),
  ...combo(cps0, os, "k048-combo-os-cps0"),
  ...cross(cps119, os, "k048-cross-os-cps119"),
  ...cross(cps20, os, "k048-cross-os-cps20-median"),
  ...extreme(first, os, "extreme-os", "extreme-os-median"),
  ...extreme(first, pfs, "extreme-pfs"),
  ...extreme(first, ae, "extreme-sepsis"),
  ...nivolumab(refractory, os, "cm141-os-2016", "cm141-os-2018", "cm141-os-1y", "cm141-os-24m", "cm141-os-median"),
  ...nivolumab(refractoryPositive, os, "cm141-os-pdl1-pos"),
  ...nivolumab(refractoryNegative, os, "cm141-os-pdl1-neg"),
  ...nivolumab(refractory, pfs, "cm141-pfs"),
  ...nivolumab(refractory, ae, "cm141-safety-2016", "cm141-safety-2018"),
  ...k040(refractory, os, "k040-os", "k040-os-median"),
  ...k040(refractory, ae, "k040-safety"),
  ...rt(hpv, os, "rtog-os", "rtog-os-5y"),
  ...rt(hpv, pfs, "rtog-pfs"),
  ...rt(hpv, "locoregional-recurrence", "rtog-lrf"),
  ...rt(hpv, ae, "rtog-acute"),
  ...rt(hpv, "late-normal-tissue-effect", "rtog-late"),
  ...rt(lowRiskHpv, ae, "escalate-toxicity"),
  ...rt(lowRiskHpv, os, "escalate-os", "escalate-os-2y"),
  ...periop(perioperativeCps10, "event-free-survival", "k689-efs-cps10", "k689-efs-cps10-36m"),
  ...periop(perioperativeCps1, "event-free-survival", "k689-efs-cps1", "k689-efs-cps1-36m"),
  ...periop(perioperative, "event-free-survival", "k689-efs-total", "k689-efs-total-36m"),
  ...periop(perioperative, ae, "k689-safety", "k689-immune"),
];
