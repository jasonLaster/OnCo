import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { GB, REACHED } from "./situations";

// Baseline size is a stratifier within the cohort results. No baseline band is assigned to a later scan.
const bind = (id: string, endpoint: Endpoint, population: Situation = GB): ResultBindingInput =>
  ({ result: `gbpolyp-${id}`, endpoint, population, comparatorKind: "none" });

export const bindings: ResultBindingInput[] = [
  bind("crude", "gallbladder-cancer-detection"),
  bind("by-size", "gallbladder-cancer-detection"),
  bind("after-year", "gallbladder-cancer-detection"),
  bind("growth", "polyp-growth"),
  bind("reached", "gallbladder-cancer-detection", REACHED),
  bind("pathology", "polyp-size"),
  bind("pain", "persistent-symptoms"),
  bind("elmasry", "polyp-malignancy"),
  bind("bhatt", "polyp-malignancy"),
  bind("babu", "polyp-malignancy"),
];
