import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { csccm } from "./cohorts";
import * as s from "./situations";

function single(intervention: InterventionItem[]) {
  return { intervention, comparator: [] as InterventionItem[], comparatorKind: "none" as const };
}

const observation: InterventionItem[] = [{ kind: "observation", id: "observation" }];

export const arms = {
  cpost: { intervention: ["cemiplimab"], comparator: [] as InterventionItem[], comparatorKind: "placebo" as const },
  cemiplimab: single(["cemiplimab"]),
  pembrolizumab: single(["pembrolizumab"]),
  avelumab: single(["avelumab"]),
  retifanlimab: single(["retifanlimab"]),
  admec: { intervention: ["nivolumab"], comparator: observation, comparatorKind: "observation" as const },
  transplantAny: single([{ kind: "strategy", id: "immune-checkpoint-inhibitor" }]),
  kidney: single(["cemiplimab", { kind: "strategy", id: "mtor-inhibitor-with-corticosteroid-pulses" }]),
};

const orr: Endpoint = "objective-response";
const os: Endpoint = "overall-survival";
const pfs: Endpoint = "progression-free-survival";
const ae: Endpoint = "adverse-event";
const dfs: Endpoint = "disease-free-survival";

function bind(arm: keyof typeof arms, population: Situation, endpoint: Endpoint, ...ids: string[]) {
  return ids.map(id => ({ result: csccm(id), population, endpoint, ...arms[arm] }));
}

export const bindings = [
  ...bind("cpost", s.adjuvant, dfs, "cpost-dfs", "cpost-dfs-24m"),
  ...bind("cpost", s.adjuvant, "locoregional-recurrence", "cpost-locoregional"),
  ...bind("cpost", s.adjuvant, "distant-metastasis", "cpost-distant"),
  ...bind("cpost", s.adjuvant, ae, "cpost-ae"),
  ...bind("cpost", s.adjuvant, "treatment-discontinuation", "cpost-stop"),
  ...bind("cemiplimab", s.spread, orr, "emp-mets-orr"),
  ...bind("cemiplimab", s.locallyAdvanced, orr, "emp-la-orr"),
  ...bind("cemiplimab", s.locallyAdvanced, ae, "emp-la-ae"),
  ...bind("cemiplimab", s.advanced, orr, "emp-final-orr"),
  ...bind("cemiplimab", s.advanced, ae, "emp-final-sae"),
  ...bind("pembrolizumab", s.spread, orr, "kn629-rm-orr-interim", "kn629-rm-orr"),
  ...bind("pembrolizumab", s.spread, pfs, "kn629-rm-pfs"),
  ...bind("pembrolizumab", s.locallyAdvanced, orr, "kn629-la-orr"),
  ...bind("pembrolizumab", s.advanced, ae, "kn629-ae"),
  ...bind("cemiplimab", s.neoadjuvant, "pathologic-complete-response", "neo-pcr"),
  ...bind("cemiplimab", s.neoadjuvant, "major-pathologic-response", "neo-mpr"),
  ...bind("cemiplimab", s.neoadjuvant, orr, "neo-orr"),
  ...bind("cemiplimab", s.neoadjuvant, ae, "neo-ae"),
  ...bind("cemiplimab", s.neoadjuvant, "event-free-survival", "neo-efs-12m", "neo-efs-54m"),
  ...bind("cemiplimab", s.neoadjuvant, os, "neo-os-12m", "neo-os-54m"),
  ...bind("transplantAny", s.transplant, ae, "sot-rejection", "sot-graft-loss"),
  ...bind("transplantAny", s.transplant, orr, "sot-cscc-orr"),
  ...bind("kidney", s.transplant, orr, "ktr-orr"),
  ...bind("kidney", s.transplant, ae, "ktr-ae"),
  ...bind("avelumab", s.afterChemo, orr, "jav-a-orr"),
  ...bind("avelumab", s.afterChemo, ae, "jav-a-ae"),
  ...bind("avelumab", s.afterChemo, os, "jav-a-os", "jav-a-os-5y"),
  ...bind("avelumab", s.metastaticFirst, orr, "jav-b-orr", "jav-b-drr"),
  ...bind("avelumab", s.metastaticFirst, pfs, "jav-b-pfs"),
  ...bind("avelumab", s.metastaticFirst, ae, "jav-b-ae"),
  ...bind("avelumab", s.metastaticFirst, os, "jav-b-os", "jav-b-os-4y"),
  ...bind("pembrolizumab", s.firstLineMcc, orr, "kn17-orr"),
  ...bind("pembrolizumab", s.firstLineMcc, pfs, "kn17-pfs"),
  ...bind("pembrolizumab", s.firstLineMcc, os, "kn17-os-3y"),
  ...bind("pembrolizumab", s.firstLineMcc, ae, "kn17-ae"),
  ...bind("retifanlimab", s.firstLineMcc, orr, "pod-orr"),
  ...bind("retifanlimab", s.firstLineMcc, pfs, "pod-pfs"),
  ...bind("retifanlimab", s.firstLineMcc, os, "pod-os-3y"),
  ...bind("retifanlimab", s.firstLineMcc, ae, "pod-ae"),
  ...bind("admec", s.resectedMcc, dfs, "admec-dfs", "admec-dfs-24m"),
  ...bind("admec", s.resectedMcc, ae, "admec-ae"),
] satisfies ResultBindingInput[];
