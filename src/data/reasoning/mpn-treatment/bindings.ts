import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import {
  afterHydroxyurea, comfort1, comfort2, jakarta, jakarta2, manifest, momentum, persist2, proud, pv, response,
  response2, simplify1, verify,
} from "./situations";

export const bestAvailable = { kind: "strategy", id: "best-available-therapy" } as const;
const placeboOrBest = { kind: "strategy", id: "placebo-or-best-available-therapy" } as const;
export const haematocritBelow45 = { kind: "strategy", id: "haematocrit-target-below-45" } as const;
export const haematocrit45to50 = { kind: "strategy", id: "haematocrit-target-45-to-50" } as const;

type Arms = { intervention: InterventionItem[]; comparator: InterventionItem[] };
export const arms = {
  comfort1: { intervention: ["ruxolitinib"], comparator: [] },
  comfortResponders: { intervention: ["ruxolitinib"], comparator: [] },
  comfort2: { intervention: ["ruxolitinib"], comparator: [bestAvailable] },
  pooled: { intervention: ["ruxolitinib"], comparator: [placeboOrBest] },
  manifest: { intervention: ["pelabresib", "ruxolitinib"], comparator: ["ruxolitinib"] },
  momentum: { intervention: ["momelotinib"], comparator: ["danazol"] },
  momentumOpen: { intervention: ["momelotinib"], comparator: [] },
  persist2: { intervention: ["pacritinib"], comparator: [bestAvailable] },
  jakarta: { intervention: ["fedratinib"], comparator: [] },
  jakarta2: { intervention: ["fedratinib"], comparator: [] },
  jakartaSafety: { intervention: ["fedratinib"], comparator: [] },
  simplify1: { intervention: ["momelotinib"], comparator: ["ruxolitinib"] },
  cytoLow: { intervention: [haematocritBelow45], comparator: [haematocrit45to50] },
  cytoHigh: { intervention: [haematocrit45to50], comparator: [haematocritBelow45] },
  proud: { intervention: ["ropeginterferon-alfa-2b"], comparator: ["hydroxyurea"] },
  response: { intervention: ["ruxolitinib"], comparator: [bestAvailable] },
  verify: { intervention: ["rusfertide"], comparator: [] },
} satisfies Record<string, Arms>;

export const os = "overall-survival";
export const efs = "event-free-survival";
export const response35 = "objective-response";
export const complete = "complete-response";
export const symptoms = "quality-of-life";
export const ae = "adverse-event";
export const stop = "treatment-discontinuation";
export const phlebotomy = "treatment-received";

const comparatorKinds: Partial<Record<keyof typeof arms, ResultBindingInput["comparatorKind"]>> = {
  comfort1: "placebo", comfortResponders: "none", manifest: "placebo", momentumOpen: "none", jakarta: "placebo", jakarta2: "none", jakartaSafety: "none", verify: "placebo",
};

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]): ResultBindingInput[] {
  const comparatorKind = comparatorKinds[arm] ?? "active";
  return ids.map(id => ({ result: "mpn-" + id, population, endpoint, comparatorKind, ...arms[arm] }));
}

export const bindings: ResultBindingInput[] = [
  ...bind("comfort1", comfort1, response35, "comfort1-svr35-24w"),
  ...bind("comfortResponders", comfort1, response35, "comfort1-svr-durability-48w"),
  ...bind("comfort1", comfort1, symptoms, "comfort1-tss50-24w"),
  ...bind("comfort1", comfort1, os, "comfort1-os-primary", "comfort1-os-5y"),
  ...bind("comfort1", comfort1, stop, "comfort1-ae-discontinuation"),
  ...bind("comfort2", comfort2, response35, "comfort2-svr35-48w"),
  ...bind("comfort2", comfort2, os, "comfort2-os-5y"),
  ...bind("pooled", comfort1, os, "comfort-pooled-os"),
  ...bind("comfort1", comfort1, ae, "comfort1-zoster-5y"),
  ...bind("simplify1", simplify1, response35, "simplify1-svr35-24w"),
  ...bind("simplify1", simplify1, symptoms, "simplify1-tss50-24w"),
  ...bind("simplify1", simplify1, phlebotomy, "simplify1-transfusion-independence-24w"),
  ...bind("simplify1", simplify1, ae, "simplify1-anaemia-grade3", "simplify1-thrombocytopenia-grade3", "simplify1-neuropathy-24w"),
  ...bind("simplify1", simplify1, stop, "simplify1-ae-discontinuation"),
  ...bind("manifest", manifest, response35, "manifest2-svr35-24w"),
  ...bind("manifest", manifest, symptoms, "manifest2-tss50-24w", "manifest2-tss-change-24w"),
  ...bind("manifest", manifest, ae, "manifest2-thrombocytopenia-grade3", "manifest2-anaemia-grade3"),
  ...bind("momentum", momentum, symptoms, "momentum-tss50-24w"),
  ...bind("momentum", momentum, ae, "momentum-anaemia-grade3", "momentum-thrombocytopenia-grade3"),
  ...bind("momentumOpen", momentum, ae, "momentum-fatal-teae-48w"),
  ...bind("persist2", persist2, response35, "persist2-svr35-24w", "persist2-bid-svr35-24w"),
  ...bind("persist2", persist2, symptoms, "persist2-tss50-24w", "persist2-bid-tss50-24w"),
  ...bind("persist2", persist2, ae, "persist2-thrombocytopenia-grade3"),
  ...bind("persist2", persist2, stop, "persist2-ae-discontinuation"),
  ...bind("jakarta", jakarta, response35, "jakarta-svr35-24w"),
  ...bind("jakarta", jakarta, symptoms, "jakarta-tss50-24w"),
  ...bind("jakartaSafety", jakarta, ae, "jakarta-encephalopathy"),
  ...bind("jakarta2", jakarta2, response35, "jakarta2-svr35-itt"),
  ...bind("jakarta2", jakarta2, symptoms, "jakarta2-tss50-itt"),
  ...bind("jakarta2", jakarta2, ae, "jakarta2-anaemia-grade3", "jakarta2-thrombocytopenia-grade3"),
  ...bind("cytoLow", pv, efs, "cytopv-primary-rate"),
  ...bind("cytoHigh", pv, efs, "cytopv-primary-hr", "cytopv-superficial-hr"),
  ...bind("proud", proud, complete, "proud-chr-spleen-12m", "proud-chr-12m", "continuation-chr-burden-36m", "continuation-chr-36m", "continuation-chr-60m"),
  ...bind("proud", proud, response35, "continuation-molecular-60m"),
  ...bind("response", response, response35, "response-composite-32w", "response-hct-32w", "response-svr35-32w"),
  ...bind("response", response, complete, "response-chr-32w"),
  ...bind("response", response, symptoms, "response-tss50-32w"),
  ...bind("response", response, ae, "response-zoster-32w"),
  ...bind("response", response, os, "response-os-5y"),
  ...bind("response", response2, response35, "response2-hct-28w"),
  ...bind("response", response2, os, "response2-os-5y"),
  ...bind("response", afterHydroxyurea, complete, "majic-cr-1y", "majic-cr-duration"),
  ...bind("response", afterHydroxyurea, efs, "majic-efs"),
  ...bind("verify", verify, response35, "verify-response-20-32w", "verify-hct-below45-32w"),
  ...bind("verify", verify, phlebotomy, "verify-phlebotomies-32w"),
];
