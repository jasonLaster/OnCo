import type { ModelInputInput } from "@/lib/reasoning/argument";
import { iml } from "./cohorts";

function input(use: string, id: string, label: string, ...values: number[]): ModelInputInput {
  return { id: iml("input-" + id), use, label, values, basis: "claim", claim: iml(id) };
}
const fl = "follicular-lymphoma-decision";
const mcl = "mantle-cell-lymphoma-decision";

export const inputs: ModelInputInput[] = [
  input(fl, "gallium-pfs", "Final progression-free survival hazard ratio for obinutuzumab versus rituximab", 0.77),
  input(fl, "relevance-pfs", "Final registry progression-free survival hazard ratio for lenalidomide with rituximab versus rituximab with chemotherapy", 0.92),
  input(fl, "augment-pfs", "Independently reviewed progression-free survival hazard ratio in the pooled indolent lymphoma population", 0.46),
  input(mcl, "triangle-ai-i", "Failure-free survival hazard ratio for adding transplant to the ibrutinib-containing regimen", 0.86),
  input(mcl, "echo-pfs", "Progression-free survival hazard ratio for adding acalabrutinib to bendamustine and rituximab", 0.73),
  input(mcl, "sympatico-pfs", "Final progression-free survival hazard ratio for adding venetoclax to ibrutinib", 0.63),
];
