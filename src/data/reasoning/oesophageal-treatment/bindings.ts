import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { adeno, escc, first, high, highSq, lowSq, peri, positiveSq, residual, squamous, stained, tap } from "./situations";

const surgery = { kind: "procedure", id: "resection" } as const;
const cross = ["carboplatin", "paclitaxel", { kind: "radiotherapy", id: "preoperative-radiotherapy" } as const, surgery];
const chemo = ["cisplatin", "fluorouracil"];
// One platinum with a fluoropyrimidine or paclitaxel, selected by the investigator.
const doublet = { kind: "strategy", id: "platinum-doublet" } as const;
export const arms = {
  cross: { intervention: cross, comparator: [surgery] },
  treated: { intervention: cross, comparator: [] },
  eso: { intervention: ["flot", surgery], comparator: cross },
  neo: { intervention: [{ kind: "strategy" as const, id: "modified-magic-or-flot" }, surgery], comparator: cross },
  adj: { intervention: ["nivolumab"], comparator: [] },
  key: { intervention: ["pembrolizumab", ...chemo], comparator: chemo },
  nc: { intervention: ["nivolumab", ...chemo], comparator: chemo },
  ni: { intervention: ["nivolumab", "ipilimumab"], comparator: chemo },
  rat: { intervention: ["tislelizumab", doublet], comparator: [doublet] },
};

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const comparatorKind = arm === "treated" ? "none" : ["key", "rat", "adj"].includes(arm) ? "placebo" : "active";
  // KEYNOTE-590: https://www.merck.com/product/usa/pi_circulars/k/keytruda/keytruda_pi.pdf
  // CheckMate 648 used tumour cells for these analyses: https://pmc.ncbi.nlm.nih.gov/articles/PMC11077338/
  // RATIONALE-306 (BGB-A317-306), retrospective TAP: https://pmc.ncbi.nlm.nih.gov/articles/PMC13546845/
  const assay = arm === "key" && population.oesophagealCps ? "PD-L1 IHC 22C3 pharmDx (CPS)"
    : (arm === "nc" || arm === "ni") && population.pdl1TumourCells ? "PD-L1 IHC 28-8 pharmDx (tumour cells)"
    : arm === "rat" && population.oesophagealTap ? "VENTANA PD-L1 SP263 (TAP)" : undefined;
  return ids.map(id => ({ result: "oes-" + id, population, endpoint, comparatorKind, assay, ...arms[arm] }));
}
const os = "overall-survival";
const pfs = "progression-free-survival";
const dfs = "disease-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

export const bindings: ResultBindingInput[] = [
  ...bind("cross", peri, os, "cross-initial", "cross-long", "cross-os", "cross-ten", "cross-consistency"),
  ...bind("treated", peri, ae, "cross-ae"),
  ...bind("treated", peri, "pathologic-complete-response", "cross-pcr", "cross-pcr-type"),
  ...bind("eso", adeno, "pathologic-complete-response", "eso-pcr"),
  ...bind("cross", squamous, os, "cross-sq"),
  ...bind("cross", adeno, os, "cross-ad"),
  ...bind("eso", adeno, os, "eso-os", "eso-three"),
  ...bind("eso", adeno, pfs, "eso-pfs"),
  ...bind("eso", adeno, ae, "eso-ae"),
  ...bind("neo", adeno, os, "neo-os"),
  ...bind("neo", adeno, dfs, "neo-dfs"),
  ...bind("neo", adeno, ae, "neo-ae"),
  ...bind("adj", residual, dfs, "adj-dfs"),
  ...bind("adj", residual, ae, "adj-ae"),
  ...bind("adj", residual, stop, "adj-stop"),
  ...bind("key", first, os, "key-initial", "key-os", "key-five"),
  ...bind("key", first, pfs, "key-pfs-initial", "key-pfs"),
  ...bind("key", first, ae, "key-ae-initial", "key-ae"),
  ...bind("key", first, stop, "key-stop"),
  ...bind("key", escc, os, "key-sq-os"),
  ...bind("key", escc, pfs, "key-sq-pfs"),
  ...bind("key", high, os, "key-high-os"),
  ...bind("key", high, pfs, "key-high-pfs"),
  ...bind("key", highSq, os, "key-sq-high-initial", "key-sq-high-os"),
  ...bind("key", lowSq, os, "key-low-os"),
  ...bind("key", positiveSq, os, "key-positive-os"),
  ...bind("nc", escc, os, "nc-all-initial", "nc-all-mid", "nc-all"),
  ...bind("ni", escc, os, "ni-all-initial", "ni-all-mid", "ni-all"),
  ...bind("nc", stained, os, "nc-pos-initial", "nc-pos-mid", "nc-pos"),
  ...bind("ni", stained, os, "ni-pos-initial", "ni-pos-mid", "ni-pos"),
  ...bind("nc", stained, pfs, "nc-pfs-initial", "nc-pfs-mid", "nc-pfs"),
  ...bind("ni", stained, pfs, "ni-pfs-mid", "ni-pfs"),
  ...bind("nc", escc, ae, "nc-ae-initial", "nc-ae-mid", "nc-ae"),
  ...bind("ni", escc, ae, "ni-ae-initial", "ni-ae-mid", "ni-ae"),
  ...bind("nc", escc, stop, "nc-stop"),
  ...bind("ni", escc, stop, "ni-stop"),
  ...bind("rat", tap, os, "rat-tap-os"),
  ...bind("rat", tap, pfs, "rat-tap-pfs"),
  ...bind("rat", tap, ae, "rat-tap-ae"),
  ...bind("rat", escc, os, "rat-initial", "rat-os"),
  ...bind("rat", escc, pfs, "rat-pfs"),
  ...bind("rat", escc, ae, "rat-neut", "rat-ae"),
  ...bind("rat", escc, stop, "rat-stop"),
];
