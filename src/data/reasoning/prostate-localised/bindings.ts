import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import { PROSTATE } from "./situations";

// Procedures and ADT as a class have no single drug id. The results retain the assigned strategies.
const bind = (endpoint: Endpoint, comparatorKind: "active" | "observation", ...ids: string[]): ResultBindingInput[] =>
  ids.map(result => ({ result, population: PROSTATE, endpoint, comparatorKind }));

export const bindings: ResultBindingInput[] = [
  ...bind("prostate-cancer-mortality", "observation", "protect-pc-deaths-10y", "protect-pc-deaths-15y", "pivot-pc-deaths-2017", "spcg4-pc-deaths-2018"),
  ...bind("overall-survival", "observation", "pivot-os-2017", "pivot-os-2020"),
  ...bind("distant-metastasis", "observation", "protect-metastases-10y", "protect-metastases-15y"),
  ...bind("clinical-progression", "observation", "protect-progression-10y", "protect-progression-15y"),
  ...bind("urinary-incontinence", "observation", "protect-pads-6m", "protect-pads-6y", "protect-pads-7-12y"),
  ...bind("erectile-function", "observation", "protect-erections-6m", "protect-erections-7y"),
  ...bind("faecal-leakage", "observation", "protect-faecal-leakage-12y"),
  ...bind("biochemical-or-clinical-failure", "active", "chhip-failure-60-vs-74", "chhip-failure-free-5y"),
  ...bind("overall-survival", "active", "rtog0815-os", "eortc22961-os"),
  ...bind("distant-metastasis", "active", "rtog0815-dm"),
  ...bind("adverse-event", "active", "rtog0815-acute-ae"),
  { result: "stampede-m0-docetaxel-os", regimen: "docetaxel-for-nonmetastatic-disease", population: PROSTATE, endpoint: "overall-survival", comparatorKind: "active", intervention: ["docetaxel"] },
];
