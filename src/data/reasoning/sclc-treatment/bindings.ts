import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { basket, consolidation, first, historicalPci, maintenance, mriPci, later, sclc, second, secondFit, thoracic } from "./situations";

const ce = ["carboplatin", "etoposide"];
const ep: InterventionItem[] = [{ kind: "strategy", id: "cisplatin-or-carboplatin" }, "etoposide"];
const cisplatinEtoposide = ["cisplatin", "etoposide"];
const thoracicOnce = { kind: "radiotherapy", id: "thoracic-radiotherapy", qualifier: "once-daily" } as const;
const thoracicTwice = { kind: "radiotherapy", id: "thoracic-radiotherapy", qualifier: "twice-daily" } as const;
const pci = { kind: "radiotherapy", id: "prophylactic-cranial-irradiation" } as const;
const mri = { kind: "observation", id: "scheduled-brain-mri" } as const;
const chemo = { kind: "strategy", id: "investigator-choice-sclc-chemotherapy" } as const;

type Arms = { intervention: InterventionItem[]; comparator: InterventionItem[] };
export const arms = {
  adriatic: { intervention: ["durvalumab"], comparator: [] },
  convert: { intervention: [thoracicOnce, ...cisplatinEtoposide], comparator: [thoracicTwice, ...cisplatinEtoposide] },
  impower: { intervention: ["atezolizumab", ...ce], comparator: ce },
  caspian: { intervention: ["durvalumab", ...ep], comparator: ep },
  caspianTreme: { intervention: ["durvalumab", "tremelimumab", ...ep], comparator: ep },
  imforte: { intervention: ["lurbinectedin", "atezolizumab"], comparator: ["atezolizumab"] },
  takahashi: { intervention: [pci, mri], comparator: [mri] },
  slotman: { intervention: [pci], comparator: [] },
  dellphi301: { intervention: ["tarlatamab"], comparator: [] },
  dellphi304: { intervention: ["tarlatamab"], comparator: [chemo] },
  dellphi304Safety: { intervention: ["tarlatamab"], comparator: [] },
  basket: { intervention: ["lurbinectedin"], comparator: [] },
  atlantis: { intervention: ["lurbinectedin", "doxorubicin"],
    comparator: [{ kind: "strategy", id: "topotecan-or-cav" }] },
} satisfies Record<string, Arms>;

export const os = "overall-survival";
export const pfs = "progression-free-survival";
export const ae = "adverse-event";
export const stop = "treatment-discontinuation";
export const orr = "objective-response";
export const brain = "cns-recurrence";

const comparatorKinds: Partial<Record<keyof typeof arms, ResultBindingInput["comparatorKind"]>> = {
  adriatic: "placebo", impower: "placebo", slotman: "observation", takahashi: "observation",
  dellphi301: "none", dellphi304Safety: "none", basket: "none",
};

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const comparatorKind = comparatorKinds[arm] ?? "active";
  return ids.map(id => ({ result: "sclc-" + id, population, endpoint, comparatorKind, ...arms[arm] }));
}

export const bindings: ResultBindingInput[] = [
  ...bind("adriatic", consolidation, os, "adriatic-os", "adriatic-os-median"),
  ...bind("adriatic", consolidation, pfs, "adriatic-pfs", "adriatic-pfs-median"),
  ...bind("adriatic", consolidation, ae, "adriatic-pneumonitis", "adriatic-severe-ae"),
  ...bind("adriatic", consolidation, stop, "adriatic-stop"),
  ...bind("convert", thoracic, os, "convert-os", "convert-os-median"),
  ...bind("impower", first, os, "impower-os", "impower-update-os", "impower-os-median", "impower-os-landmark"),
  ...bind("impower", first, pfs, "impower-pfs", "impower-pfs-median"),
  ...bind("caspian", first, os, "caspian-os", "caspian-intermediate-os", "caspian-update-os", "caspian-os-median", "caspian-os-landmark"),
  ...bind("caspian", first, ae, "caspian-severe-ae"),
  ...bind("caspianTreme", first, os, "caspian-treme-os", "caspian-treme-update-os"),
  ...bind("imforte", maintenance, os, "imforte-os"),
  ...bind("imforte", maintenance, pfs, "imforte-pfs"),
  ...bind("imforte", maintenance, ae, "imforte-severe-ae"),
  ...bind("takahashi", mriPci, os, "takahashi-os", "takahashi-os-median"),
  ...bind("slotman", sclc, os, "auperin-os"),
  ...bind("slotman", historicalPci, os, "slotman-os"),
  ...bind("slotman", historicalPci, brain, "slotman-brain", "slotman-brain-1y"),
  ...bind("slotman", historicalPci, ae, "slotman-cognition"),
  ...bind("dellphi301", later, orr, "dellphi301-response"),
  ...bind("dellphi301", later, ae, "dellphi301-crs", "dellphi301-severe-crs", "dellphi301-icans", "dellphi301-icans-primary"),
  ...bind("dellphi304", secondFit, os, "dellphi304-os", "dellphi304-os-median", "dellphi304-update-os-median", "dellphi304-os-landmark"),
  ...bind("dellphi304", secondFit, ae, "dellphi304-severe-ae"),
  ...bind("dellphi304", secondFit, stop, "dellphi304-stop"),
  ...bind("dellphi304", secondFit, pfs, "dellphi304-pfs"),
  ...bind("dellphi304Safety", secondFit, ae, "dellphi304-crs", "dellphi304-icans"),
  ...bind("basket", basket, orr, "basket-response"),
  ...bind("basket", basket, ae, "basket-neutropenia"),
  ...bind("atlantis", second, os, "atlantis-os", "atlantis-os-median"),
  ...bind("atlantis", second, ae, "atlantis-fatal-ae"),
];
