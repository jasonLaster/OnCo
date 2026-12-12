import type { DecisionModelInput, DecisionOptionInput } from "@/lib/reasoning/decision";
import { AFTER_CAR_T, EARLY_FAILURE, EARLY_FAILURE_ELIGIBLE, FIRST_LINE, INELIGIBLE_RELAPSED, POLARIX_POP, THIRD_LINE_PLUS } from "./situations";

// Evidence for discussion, not a prescribing rule. Each option names the situation its trial enrolled; a reader outside
// it (for example, relapse after 12 months, or a first-line stage the trial excluded) is outside the evidence.
const options: DecisionOptionInput[] = [
  {
    id: "dlbcl-pola-r-chp", label: "Polatuzumab vedotin with R-CHP in place of R-CHOP",
    appliesTo: POLARIX_POP, intervention: ["polatuzumab-vedotin", "rituximab", "cyclophosphamide", "doxorubicin", "prednisone"],
    argumentsFor: [
      { claim: "dlbcl-polarix-pfs", summary: "Longer progression-free survival at 2 and 5 years against R-CHOP." },
      { claim: "dlbcl-polarix-abc-subgroup", summary: "A larger exploratory effect in the activated B-cell subtype, by a test few laboratories run." },
    ],
    argumentsAgainst: [
      { claim: "dlbcl-polarix-os", summary: "No significant difference in overall survival at 2 or 5 years." },
      { claim: "dlbcl-polarix-double-hit-unresolved", summary: "Double-hit and triple-hit disease is unresolved, with intervals that include no effect." },
    ],
    uncertainties: ["dlbcl-no-polatuzumab-cell-of-origin-trial"],
  },
  {
    id: "dlbcl-r-chop", label: "R-CHOP with vincristine",
    appliesTo: POLARIX_POP, intervention: ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"],
    argumentsFor: [{ claim: "dlbcl-polarix-os", summary: "Overall survival did not differ significantly from the polatuzumab regimen." }],
    argumentsAgainst: [{ claim: "dlbcl-polarix-pfs", summary: "Earlier progression than with polatuzumab vedotin in POLARIX." }],
  },
  {
    id: "dlbcl-axi-cel-second-line", label: "Axicabtagene ciloleucel as second-line treatment",
    appliesTo: EARLY_FAILURE, intervention: ["axicabtagene-ciloleucel"],
    argumentsFor: [
      { claim: "dlbcl-zuma7-efs", summary: "Longer event-free survival than salvage chemoimmunotherapy with transplant." },
      { claim: "dlbcl-zuma7-os", summary: "Longer overall survival at 4 years, despite later CAR T-cell therapy in the control arm." },
    ],
    argumentsAgainst: [{ claim: "dlbcl-car-t-second-line-toxicity", summary: "Severe cytokine release and neurologic events, higher than with lisocabtagene maraleucel in an indirect view." }],
    uncertainties: ["dlbcl-no-axi-cel-vs-liso-cel-randomized"],
  },
  {
    id: "dlbcl-liso-cel-second-line", label: "Lisocabtagene maraleucel as second-line treatment for transplant candidates",
    appliesTo: EARLY_FAILURE_ELIGIBLE, intervention: ["lisocabtagene-maraleucel"],
    argumentsFor: [{ claim: "dlbcl-transform-efs", summary: "Longer event-free survival than salvage chemoimmunotherapy with transplant." }],
    argumentsAgainst: [{ claim: "dlbcl-transform-os", summary: "Overall survival not significantly longer, with most of the control arm crossing over." }],
    uncertainties: ["dlbcl-no-axi-cel-vs-liso-cel-randomized"],
  },
  {
    id: "dlbcl-tisa-cel-second-line", label: "Tisagenlecleucel as second-line treatment",
    appliesTo: EARLY_FAILURE, intervention: ["tisagenlecleucel"],
    argumentsAgainst: [
      { claim: "dlbcl-belinda-efs", summary: "No gain in event-free survival against salvage chemotherapy then transplant." },
      { claim: "dlbcl-belinda-early-progression", summary: "More progression at week 6 on tisagenlecleucel, after a long wait for the product." },
    ],
    uncertainties: ["dlbcl-no-axi-cel-vs-liso-cel-randomized"],
  },
  {
    id: "dlbcl-salvage-transplant", label: "Salvage chemoimmunotherapy then autologous transplant",
    appliesTo: EARLY_FAILURE_ELIGIBLE, intervention: ["cytarabine", "cisplatin", "rituximab"],
    argumentsFor: [{ claim: "dlbcl-belinda-efs", summary: "Matched tisagenlecleucel on event-free survival in BELINDA." }],
    argumentsAgainst: [
      { claim: "dlbcl-second-line-car-t-class-efs", summary: "Shorter event-free survival than two CAR T-cell products in randomized comparisons." },
    ],
  },
  {
    id: "dlbcl-glofit-gemox", label: "Glofitamab with gemcitabine and oxaliplatin when a transplant is not an option",
    appliesTo: INELIGIBLE_RELAPSED, intervention: ["glofitamab", "gemcitabine", "oxaliplatin"],
    argumentsFor: [
      { claim: "dlbcl-starglo-os", summary: "Longer survival than rituximab with the same chemotherapy." },
      { claim: "dlbcl-starglo-early-failure-second-line", summary: "Survival also favoured glofitamab in the exploratory second-line subgroup with refractory disease or early relapse." },
      { claim: "dlbcl-starglo-progression-response", summary: "Longer progression-free survival and more complete responses." },
    ],
    argumentsAgainst: [
      { claim: "dlbcl-starglo-safety", summary: "Cytokine release in a large share of patients and more fatal adverse events." },
      { claim: "dlbcl-starglo-by-line", summary: "A smaller difference in the third line than the second, in exploratory subgroups." },
    ],
    uncertainties: ["dlbcl-no-car-t-vs-bispecific-randomized"],
  },
  {
    id: "dlbcl-epcoritamab-third-line", label: "Epcoritamab after two or more lines",
    appliesTo: THIRD_LINE_PLUS, intervention: ["epcoritamab"],
    argumentsFor: [{ claim: "dlbcl-epcoritamab-single-arm", summary: "Complete response in about two in five patients, in a single-arm trial." }],
    argumentsAgainst: [{ claim: "dlbcl-bispecific-cytokine-release", summary: "Cytokine release in about half of patients." }],
    uncertainties: ["dlbcl-no-car-t-vs-bispecific-randomized", "dlbcl-no-randomized-trial-after-car-t-failure"],
  },
  {
    id: "dlbcl-glofitamab-third-line", label: "Glofitamab alone after two or more lines",
    appliesTo: THIRD_LINE_PLUS, intervention: ["glofitamab"],
    argumentsFor: [{ claim: "dlbcl-glofitamab-single-arm", summary: "Complete response in about two in five patients, in a single-arm trial." }],
    argumentsAgainst: [{ claim: "dlbcl-bispecific-cytokine-release", summary: "Cytokine release in most patients, mostly low grade." }],
    uncertainties: ["dlbcl-no-car-t-vs-bispecific-randomized", "dlbcl-no-randomized-trial-after-car-t-failure"],
  },
  {
    id: "dlbcl-bispecific-after-car-t-failure", label: "A CD20xCD3 bispecific antibody after CAR T-cell therapy has failed",
    appliesTo: AFTER_CAR_T, intervention: ["epcoritamab", "glofitamab"],
    argumentsFor: [{ claim: "dlbcl-bispecific-after-car-t", summary: "A complete response in about a third of patients in subgroups of two single-arm trials." }],
    argumentsAgainst: [{ claim: "dlbcl-bispecific-versus-car-t-indirect", summary: "No comparison with any alternative after CAR T-cell failure." }],
    uncertainties: ["dlbcl-no-randomized-trial-after-car-t-failure"],
  },
];

export const decisions: DecisionModelInput[] = [{
  id: "dlbcl-treatment-decision",
  title: "Treatment of diffuse large B-cell lymphoma by line: first line, second-line CAR T-cell therapy, and bispecific antibodies later",
  situation: { cancer: "dlbcl" },
  options: options.map(option => ({ ...option, conflictsWith: [] })),
}];
