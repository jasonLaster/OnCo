import type { ModelInputInput } from "@/lib/reasoning/argument";
import { net } from "./cohorts";
import { decisionId } from "./decision";

function estimate(id: string, label: string, value: number): ModelInputInput {
  return { id: net("input-" + id), basis: "claim", claim: net(id), label,
    values: [value], use: decisionId };
}

export const inputs: ModelInputInput[] = [
  estimate("clarinet-pfs", "Progression-free survival hazard ratio for lanreotide versus placebo", 0.47),
  estimate("promid-ttp", "Time to tumour progression hazard ratio for octreotide versus placebo", 0.34),
  estimate("netter2-pfs", "First-line progression-free survival hazard ratio for dotatate with octreotide", 0.276),
  estimate("netter1-pfs", "Progression-free survival hazard ratio for dotatate after fixed-dose octreotide", 0.21),
  estimate("radiant3-pfs", "Pancreatic progression-free survival hazard ratio for everolimus versus placebo", 0.35),
  estimate("radiant4-pfs", "Gastrointestinal and lung progression-free survival hazard ratio for everolimus versus placebo", 0.48),
  estimate("cabinet-p-pfs", "Pancreatic progression-free survival hazard ratio for cabozantinib versus placebo", 0.23),
  estimate("cabinet-ep-pfs", "Extrapancreatic progression-free survival hazard ratio for cabozantinib versus placebo", 0.38),
  estimate("sun-investigator-pfs", "Investigator-assessed progression-free survival hazard ratio for sunitinib versus placebo", 0.42),
];
