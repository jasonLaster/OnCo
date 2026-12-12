import type { ModelInputInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions, modelId } from "./decision";
import { defeaters } from "./defeaters";

const inputs: ModelInputInput[] = [
  { id: "wm-input-aspen-af", use: modelId, basis: "claim", claim: "wm-aspen-af", values: [7.9, 23.5],
    label: "Any-grade atrial fibrillation or flutter with zanubrutinib and ibrutinib, respectively, in percent" },
  { id: "wm-input-innovate-pfs", use: modelId, basis: "claim", claim: "wm-innovate-pfs", values: [0.25],
    label: "Final hazard ratio for progression or death with ibrutinib versus placebo alongside rituximab" },
];

export const waldenstromTreatment = { bindings, claims, cohorts, decisions, defeaters, inputs, consumers: [] };
