import type { ModelInputInput } from "@/lib/reasoning/argument";
import { bindings } from "./bindings";
import { claims } from "./claims";
import { cohorts } from "./cohorts";
import { decisions, modelId } from "./decision";
import { defeaters } from "./defeaters";

const inputs: ModelInputInput[] = [
  { id: "pcnsl-input-consolidation", use: modelId, basis: "claim", claim: "pcnsl-ielsg43-pfs", values: [78, 51],
    label: "Three-year progression-free survival in percent after transplant and R-DeVIC, respectively" },
  { id: "pcnsl-input-cognition", use: modelId, basis: "claim", claim: "pcnsl-precis-cognition", values: [64, 13],
    label: "Cognitive decline in percent after radiation and transplant, respectively, in PRECIS" },
];

export const pcnslTreatment = { bindings, claims, cohorts, decisions, defeaters, inputs, consumers: [] };
