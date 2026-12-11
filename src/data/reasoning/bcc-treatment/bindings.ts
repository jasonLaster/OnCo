import type { ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { BCC, FACE, HEAD_NODULAR, PRIMARY, RECURRENT, SINS, SUPERFICIAL } from "./situations";

// The id arrays hold drugs only. For two procedures both are empty, with the actual arms
// preserved on the result. Pairwise comparisons have their own bindings.
const imi = ["imiquimod"], pdt = ["methyl-aminolevulinate"], fu = ["fluorouracil"];
const bind = (population: Situation, endpoint: ResultBindingInput["endpoint"], ids: string[], intervention: string[] = [], comparator: string[] = []): ResultBindingInput[] =>
  ids.map(id => ({ result: "bcc-" + id, population, endpoint, intervention, comparator, comparatorKind: "active" }));

export const bindings: ResultBindingInput[] = [
  ...bind(SINS, "local-treatment-success", ["sins-success-3y", "sins-rr-3y", "sins-success-5y", "sins-rr-5y"], imi),
  ...bind(SINS, "adverse-event", ["sins-itching", "sins-weeping"], imi),
  ...bind(SINS, "treatment-discontinuation", ["sins-withdrawal"], imi),
  // These are parallel arms, in publication order. The hazard ratios below encode pairwise comparisons.
  ...bind(SUPERFICIAL, "local-treatment-success", ["dutch-1y", "dutch-3y", "dutch-5y"], [...pdt, ...imi, ...fu]),
  ...bind(SUPERFICIAL, "local-treatment-failure", ["dutch-imi-pdt"], imi, pdt),
  ...bind(SUPERFICIAL, "local-treatment-failure", ["dutch-fu-pdt"], fu, pdt),
  ...bind(SUPERFICIAL, "local-treatment-failure", ["dutch-imi-fu"], imi, fu),
  ...bind(PRIMARY, "local-recurrence", ["mohs-primary-5y", "mohs-primary-10y", "review-mohs-3y-rates", "review-mohs-5y-rates", "review-mohs-3y-rr", "review-mohs-5y-rr"]),
  ...bind(RECURRENT, "local-recurrence", ["mohs-recurrent-5y", "mohs-recurrent-10y"]),
  ...bind(HEAD_NODULAR, "local-recurrence", ["review-nodular-rates", "review-nodular-rr"], pdt),
  ...bind(FACE, "local-recurrence", ["review-rt-rates", "review-rt-rr"]),
  ...bind(SINS, "cosmetic-outcome", ["cosmetic-imi-participant", "cosmetic-imi-observer"], imi),
  ...bind(SINS, "cosmetic-outcome", ["cosmetic-pdt-participant", "cosmetic-pdt-observer"], pdt),
  ...bind(FACE, "cosmetic-outcome", ["cosmetic-rt-participant", "cosmetic-rt-observer"]),
  { result: "bcc-second-primary-3y", population: BCC, endpoint: "second-primary", comparatorKind: "none" },
];
