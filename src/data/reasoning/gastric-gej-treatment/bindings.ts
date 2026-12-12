import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { belowOne, claudin, cpsFive, cpsOne, cpsTen, deficient, doublePositive, matterhorn, negative, peri, positive, toga } from "./situations";

// Lists include the allowed alternatives. The regimen identifies the choice of backbone.
const cis = ["cisplatin", "fluorouracil", "capecitabine"];
const fpOrCapox = ["cisplatin", "fluorouracil", "capox"];
const ox = ["folfox", "capox"];
const surgery = { kind: "procedure", id: "resection" } as const;
function add(drug: string, comparator: string[], regimen: string) {
  return { intervention: [drug, ...comparator], comparator, regimen };
}
export const arms = {
  flot: { intervention: ["flot"], comparator: ["epirubicin", ...cis], regimen: "flot-versus-ecf-or-ecx" },
  mh: add("durvalumab", ["flot"], "perioperative-then-durvalumab"),
  k585: add("pembrolizumab", cis, "perioperative-fp-or-xp-then-pembrolizumab"),
  msi: { intervention: [{ kind: "strategy" as const, id: "perioperative-or-adjuvant-chemotherapy" }, surgery], comparator: [surgery] },
  neo: { intervention: ["nivolumab", "ipilimumab"], comparator: [] },
  inf: { intervention: ["tremelimumab", "durvalumab"], comparator: [] },
  cm: add("nivolumab", ox, "folfox-or-capox"),
  k859: add("pembrolizumab", fpOrCapox, "fp-or-capox"),
  spot: add("zolbetuximab", ["folfox"], "modified-folfox-six"),
  glow: add("zolbetuximab", ["capox"], "capox"),
  zol: add("zolbetuximab", ox, "modified-folfox-six-or-capox"),
  toga: add("trastuzumab", cis, "fp-or-xp"),
  k811: add("pembrolizumab", ["trastuzumab", ...fpOrCapox], "trastuzumab-with-fp-or-capox"),
};

function bind(trial: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const comparatorKind = trial === "neo" || trial === "inf" ? "none"
    : ["flot", "msi", "cm", "toga"].includes(trial) ? "active" : "placebo";
  // CheckMate 649 (CPS): https://pmc.ncbi.nlm.nih.gov/articles/PMC8436782/
  // KEYNOTE-811 and -859 (CPS): https://www.merck.com/product/usa/pi_circulars/k/keytruda/keytruda_pi.pdf
  const assay = !population.gastricCps ? undefined
    : trial === "cm" ? "PD-L1 IHC 28-8 pharmDx (CPS)"
    : trial === "k811" || trial === "k859" ? "PD-L1 IHC 22C3 pharmDx (CPS)" : undefined;
  return ids.map(id => ({ result: "gge-" + id, population, endpoint, comparatorKind, assay, ...arms[trial] }));
}
const os = "overall-survival";
const efs = "event-free-survival";
const pfs = "progression-free-survival";
const pcr = "pathologic-complete-response";
const ae = "adverse-event";

export const bindings: ResultBindingInput[] = [
  ...bind("flot", peri, os, "flot-os"),
  ...bind("mh", matterhorn, efs, "mh-efs"),
  ...bind("mh", matterhorn, os, "mh-os"),
  ...bind("mh", matterhorn, pcr, "mh-pcr"),
  ...bind("mh", matterhorn, ae, "mh-ae"),
  ...bind("k585", peri, pcr, "k585-pcr"),
  ...bind("k585", peri, efs, "k585-efs-test", "k585-efs"),
  ...bind("k585", peri, os, "k585-os-interim", "k585-os"),
  ...bind("msi", deficient, os, "msi-os"),
  ...bind("neo", deficient, pcr, "neo-pcr"),
  ...bind("inf", deficient, pcr, "inf-pcr"),
  ...bind("cm", cpsFive, os, "cm-os-primary", "cm-os-three", "cm-os"),
  ...bind("cm", cpsFive, pfs, "cm-pfs-primary", "cm-pfs-three", "cm-pfs"),
  ...bind("cm", cpsOne, os, "cm-one-os-initial"),
  ...bind("cm", negative, os, "cm-os-initial"),
  ...bind("cm", negative, ae, "cm-ae"),
  ...bind("k859", negative, os, "k859-os-initial", "k859-os"),
  ...bind("k859", cpsOne, os, "k859-one-os-initial", "k859-one-os"),
  ...bind("k859", cpsTen, os, "k859-high-os-initial", "k859-high-os"),
  ...bind("k859", negative, ae, "k859-ae"),
  ...bind("spot", claudin, pfs, "spot-pfs"),
  ...bind("spot", claudin, os, "spot-os-interim", "spot-os"),
  ...bind("glow", claudin, pfs, "glow-pfs"),
  ...bind("glow", claudin, os, "glow-os-interim", "glow-os"),
  ...bind("zol", claudin, os, "zol-os"),
  ...bind("zol", claudin, ae, "zol-nausea", "zol-vomiting"),
  ...bind("toga", toga, os, "toga-os"),
  ...bind("toga", positive, os, "toga-high-os"),
  ...bind("k811", positive, pfs, "k811-pfs-interim", "k811-pfs"),
  ...bind("k811", positive, os, "k811-os-interim", "k811-os"),
  ...bind("k811", doublePositive, pfs, "k811-one-pfs"),
  ...bind("k811", doublePositive, os, "k811-one-os"),
  ...bind("k811", belowOne, os, "k811-low-os"),
  ...bind("k811", positive, ae, "k811-ae"),
];
