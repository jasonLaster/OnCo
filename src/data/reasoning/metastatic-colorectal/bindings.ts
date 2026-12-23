import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import * as s from "./situations";

const strategy = (id: string) => ({ kind: "strategy" as const, id });
const chemo = [strategy("chemotherapy-with-or-without-targeted-therapy")];
const dual = ["nivolumab", "ipilimumab"];
const paradigm = { intervention: ["panitumumab", "folfox"], comparator: ["bevacizumab", "folfox"], regimen: "modified-folfox" };
const braf = ["encorafenib", "cetuximab"];
const ftd = "trifluridine-tipiracil";
export const comparisons = {
  kn: { population: s.io, intervention: ["pembrolizumab"], comparator: chemo },
  switch: { population: s.io, intervention: chemo, comparator: [] },
  cm: { population: s.io, intervention: dual, comparator: chemo },
  mono: { population: s.allLines, intervention: dual, comparator: ["nivolumab"] },
  left: { population: s.left, ...paradigm },
  right: { population: s.right, ...paradigm },
  paradigm: { population: s.paradigm, ...paradigm },
  pooled: { population: s.pooled, intervention: [strategy("chemotherapy-plus-egfr-antibody")], comparator: [strategy("chemotherapy-with-or-without-bevacizumab")] },
  tribe: { population: s.tribe, intervention: ["folfoxiri", "bevacizumab"], comparator: ["folfox", "folfiri", "bevacizumab"],
    regimen: "folfoxiri-reintroduction-vs-modified-folfox-then-folfiri" },
  breakwater: { population: s.breakwaterEligible, intervention: [...braf, "folfox"], comparator: [strategy("chemotherapy-with-or-without-bevacizumab")], regimen: "encorafenib-cetuximab-modified-folfox" },
  raise: { population: s.raise, intervention: ["ramucirumab", "folfiri"], comparator: ["folfiri"] },
  beacon: { population: s.beacon, intervention: braf, comparator: [strategy("irinotecan-or-folfiri"), "cetuximab"] },
  code: { population: s.code, intervention: ["sotorasib", "panitumumab"], comparator: [strategy("trifluridine-tipiracil-or-regorafenib")], regimen: "higher-dose-sotorasib" },
  mount: { population: s.mount, intervention: ["tucatinib", "trastuzumab"], comparator: [] },
  sunlight: { population: s.sunlight, intervention: [ftd, "bevacizumab"], comparator: [ftd] },
  fresco: { population: s.fresco, intervention: ["fruquintinib"], comparator: [], regimen: "supportive-care-in-both-arms" },
};

export type Comparison = keyof typeof comparisons;
const os = "overall-survival", pfs = "progression-free-survival", ae = "adverse-event";
function bind(key: Comparison, endpoint: Endpoint, ...results: string[]): ResultBindingInput[] {
  const arms = comparisons[key];
  return results.map(id => ({ ...arms, result: "mcrc-" + id, endpoint,
    comparatorKind: arms.comparator.length ? "active" : key === "fresco" ? "placebo" : "none" }));
}
export const bindings: ResultBindingInput[] = [
  ...bind("kn", pfs, "kn-pfs", "kn-pfs-median-interim", "kn-pfs-mean"),
  ...bind("kn", os, "kn-os", "kn-five-year", "kn-os-final", "kn-rmst"),
  ...bind("kn", ae, "kn-safety"), ...bind("kn", "treatment-discontinuation", "kn-stop"),
  ...bind("switch", "treatment-received", "kn-switch"),
  ...bind("cm", pfs, "cm-first-pfs"), ...bind("cm", ae, "cm-first-safety"),
  ...bind("mono", pfs, "cm-all-pfs"), ...bind("mono", ae, "cm-all-safety"),
  ...bind("left", os, "left-os", "left-landmark"), ...bind("left", pfs, "left-pfs"),
  ...bind("right", os, "right-os"), ...bind("right", pfs, "right-pfs"),
  ...bind("paradigm", ae, "paradigm-safety"), ...bind("pooled", os, "side-interaction"),
  ...bind("tribe", pfs, "tribe-pfs"), ...bind("tribe", ae, "tribe-safety"),
  ...bind("breakwater", pfs, "breakwater-pfs"), ...bind("breakwater", os, "breakwater-os"), ...bind("breakwater", ae, "breakwater-safety"),
  ...bind("raise", os, "raise-os"), ...bind("raise", ae, "raise-safety"),
  ...bind("beacon", os, "beacon-os"), ...bind("beacon", pfs, "beacon-pfs"), ...bind("beacon", ae, "beacon-safety"),
  ...bind("code", os, "code-os"), ...bind("code", pfs, "code-pfs"), ...bind("code", ae, "code-safety"),
  ...bind("mount", "objective-response", "mount-orr", "mount-initial"), ...bind("mount", os, "mount-os"),
  ...bind("mount", ae, "mount-safety"), ...bind("mount", "treatment-discontinuation", "mount-stop"),
  ...bind("sunlight", ae, "sunlight-neutropenia"), ...bind("sunlight", os, "sunlight-os"), ...bind("sunlight", pfs, "sunlight-pfs"),
  ...bind("fresco", os, "fresco-os"), ...bind("fresco", ae, "fresco-safety"),
];
