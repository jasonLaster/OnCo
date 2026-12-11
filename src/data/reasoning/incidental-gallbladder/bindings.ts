import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { IGBC, T1B } from "./situations";

const t1b: Situation = { cancer: "gallbladder", gallbladderT: ["t1b"] };
const biliary: Situation = { cancer: "biliary-tract-cancer", phase: ["adjuvant-after-primary-surgery"] };
const bilcap: Situation = { ...biliary, performanceStatus: ["0-1"] };
const os = "overall-survival";
const dfs = "disease-free-survival";
const bind = (result: string, population: Situation, endpoint: ResultBindingInput["endpoint"],
  comparatorKind: ResultBindingInput["comparatorKind"] = "none", regimen?: string): ResultBindingInput =>
  ({ result: `igbc-${result}`, population, endpoint, comparatorKind, regimen });

export const bindings: ResultBindingInput[] = [
  bind("ports", IGBC, "port-site-metastasis"),
  bind("kim-dss", t1b, "disease-specific-survival", "active", "simple-vs-extended"),
  bind("cho-dss", t1b, "disease-specific-survival", "active", "extended-vs-simple"),
  bind("cho-os", t1b, os, "active", "extended-vs-simple"),
  bind("dutch-t1b", T1B, os, "observation", "re-resection-vs-none"),
  bind("dutch-t2", { ...IGBC, gallbladderT: ["t2"] }, os, "observation", "re-resection-vs-none"),
  bind("dutch-t3", { ...IGBC, gallbladderT: ["t3", "tx"] }, os, "observation", "re-resection-vs-none"),
  bind("ethun-os", IGBC, os, "active", "under-four-vs-four-to-eight-vs-over-eight"),
  bind("timing-hr", IGBC, os, "active", "through-four-vs-after-four"),
  bind("liver-rate", IGBC, "treatment-received"),
  bind("segment-rate", IGBC, "treatment-received"),
  bind("liver-dfs", IGBC, dfs, "observation", "liver-resection-vs-none"),
  bind("liver-os", IGBC, os, "observation", "liver-resection-vs-none"),
  bind("completion-dfs", IGBC, dfs, "active", "completion-vs-noncompletion"),
  bind("completion-os", IGBC, os, "active", "completion-vs-noncompletion"),
  bind("nodes-dfs", IGBC, dfs),
  bind("nodes-os", IGBC, os),
  bind("stage-os", IGBC, os),
  ...["bilcap-primary", "bilcap-pp", "bilcap-update", "bilcap-sensitivity"].map(id =>
    ({ ...bind(id, bilcap, os, "observation"), intervention: ["capecitabine"] })),
  { ...bind("bilcap-toxicity", bilcap, "adverse-event"), intervention: ["capecitabine"] },
  { ...bind("acticca-ae", biliary, "adverse-event", "active"), intervention: ["cisplatin", "gemcitabine"], comparator: ["capecitabine"] },
  ...["acticca-dfs", "acticca-rmst", "acticca-os"].map(id =>
    ({ ...bind(id, biliary, id === "acticca-os" ? os : dfs, "active"),
      intervention: ["cisplatin", "gemcitabine"], comparator: ["capecitabine"] })),
];
