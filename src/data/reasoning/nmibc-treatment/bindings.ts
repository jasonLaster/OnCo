import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import { nm } from "./cohorts";
import * as s from "./situations";

const bcg = "bcg-intravesical";
export const arms = {
  resection: [{ kind: "procedure", id: "turbt" }],
  surgery: [{ kind: "procedure", id: "radical-cystectomy" }],
  gem: ["gemcitabine"], mmc: ["mitomycin"], bcg: [bcg],
  durva: ["durvalumab", bcg], crest: ["sasanlimab", bcg],
  pembro: ["pembrolizumab"], nado: ["nadofaragene-firadenovec"],
  quilt: ["nogapendekin-alfa", bcg], device: ["tar-200"], bond: ["cretostimogene"],
  sequential: ["gemcitabine", "docetaxel"],
} satisfies Record<string, InterventionItem[]>;

function bind(id: string, population: Situation, intervention: InterventionItem[], endpoint: Endpoint,
  comparator: InterventionItem[] = [], regimen?: string) {
  return { result: nm(id), population, intervention, endpoint, comparator, regimen,
    comparatorKind: id === "immediate" ? "placebo" : comparator.length ? "active" : "none" } satisfies ResultBindingInput;
}

// The maintenance studies predate current risk groups. The retrospective series included patients without CIS.
export const bindings = [
  bind("immediate", s.all, arms.gem, "time-to-recurrence", [], "Immediate instillation versus saline after resection"),
  bind("maintenance", s.all, arms.bcg, "recurrence-free-survival", arms.bcg, "Induction with maintenance versus induction alone"),
  bind("duration", { cancer: s.cancer, nmibcRisk: ["high"] }, arms.bcg, "time-to-recurrence", arms.bcg, "Three years versus one year of full-dose maintenance"),
  bind("potomac", s.high, arms.durva, "disease-free-survival", arms.bcg),
  bind("toxicity", s.high, arms.durva, "adverse-event", arms.bcg),
  bind("crest", s.high, arms.crest, "event-free-survival", arms.bcg),
  bind("pembro", s.preserveCis, arms.pembro, "complete-response"),
  bind("nado", s.cis, arms.nado, "complete-response"),
  bind("quilt", s.cis, arms.quilt, "complete-response"),
  bind("bond", s.cis, arms.bond, "complete-response"),
  bind("sequential", s.unresponsive, arms.sequential, "recurrence-free-survival"),
];
