import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { after, concurrent, egfr, five, low, planning, sequential } from "./situations";

const dose = (qualifier: string): InterventionItem[] => [
  { kind: "radiotherapy", id: "thoracic-radiotherapy", qualifier }, "carboplatin", "paclitaxel",
];
const crt = { kind: "strategy", id: "concurrent-platinum-chemoradiotherapy" } as const;
export const arms = {
  pacific: { intervention: [{ kind: "drug", id: "durvalumab", qualifier: "consolidation-after-concurrent-chemoradiotherapy" }], comparator: [] },
  early: { intervention: [{ kind: "drug", id: "durvalumab", qualifier: "concurrent-and-consolidation" }, crt], comparator: [crt] },
  dose: { intervention: dose("74-gy"), comparator: dose("60-gy") },
  gem: { intervention: ["sugemalimab"], comparator: [] },
  five: { intervention: [{ kind: "drug", id: "durvalumab", qualifier: "consolidation-after-chemoradiotherapy" }], comparator: [] },
} satisfies Record<string, { intervention: InterventionItem[]; comparator: InterventionItem[] }>;

export const os = "overall-survival", pfs = "progression-free-survival", ae = "adverse-event";
function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...results: string[]): ResultBindingInput[] {
  return results.map(id => ({ result: "siii-" + id, population, endpoint, ...arms[arm],
    // PACIFIC, retrospective tumour-cell staining: https://pmc.ncbi.nlm.nih.gov/articles/PMC8412232/
    assay: arm === "pacific" && population.pdl1TumourCells ? "VENTANA PD-L1 SP263 (tumour cells)" : undefined,
    comparatorKind: arm === "dose" ? "active" : "placebo" }));
}

export const bindings: ResultBindingInput[] = [
  ...bind("pacific", concurrent, os, "pacific-update", "pacific-os-12m", "pacific-os-36m"),
  ...bind("pacific", low, os, "low-os-intermediate", "low-os"),
  ...bind("pacific", low, pfs, "low-pfs"),
  ...bind("pacific", egfr, os, "egfr-os"),
  ...bind("pacific", egfr, pfs, "egfr-pfs"),
  ...bind("pacific", concurrent, ae, "pacific-symptomatic", "pacific-severe"),
  ...bind("early", planning, pfs, "early-pfs"),
  ...bind("early", planning, os, "early-os"),
  ...bind("early", planning, ae, "early-severe", "early-fatal"),
  ...bind("early", planning, "treatment-discontinuation", "early-stop"),
  ...bind("dose", planning, os, "dose-os", "dose-median"),
  ...bind("gem", after, pfs, "gem-pfs"),
  ...bind("gem", after, ae, "gem-severe"),
  ...bind("five", five, pfs, "five-pfs"),
  ...bind("five", five, os, "five-os"),
  ...bind("five", sequential, pfs, "five-sequential"),
  ...bind("five", after, ae, "five-severe"),
];
