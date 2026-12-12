import type { Cohort } from "@/lib/reasoning/argument";

export const cohorts: Cohort[] = [
  { id: "siii-low", trial: "pacific", n: 148, containedIn: "wave9h-pacific-itt", description: "Pre-treatment tumour PD-L1 below one percent" },
  { id: "siii-egfr", trial: "pacific", n: 35, containedIn: "wave9h-pacific-itt", description: "Locally confirmed EGFR mutation" },
  { id: "siii-pacific-treated", trial: "pacific", n: 709, containedIn: "wave9h-pacific-itt", description: "PACIFIC pneumonitis analysis by treatment received" },
  { id: "siii-initial", trial: "pacific-2", n: 328, description: "Randomised at the start of concurrent chemoradiotherapy" },
  { id: "siii-initial-treated", trial: "pacific-2", n: 327, containedIn: "siii-initial", description: "Safety population by treatment received" },
  { id: "siii-dose", trial: "rtog-0617", n: 419, description: "Analysable patients in the radiation dose comparison, pooled across cetuximab allocation" },
  { id: "siii-gem", trial: "gemstone-301", n: 381, description: "All randomised patients in China, all treated" },
  { id: "siii-five-all", trial: "nct03706690", n: 407, description: "All randomised participants after concurrent or sequential treatment" },
  { id: "siii-five-treated", trial: "nct03706690", n: 405, containedIn: "siii-five-all", description: "Received study treatment" },
  { id: "siii-five", trial: "nct03706690", n: 381, containedIn: "siii-five-all", description: "Modified intention to treat, excluding documented EGFR or ALK alterations" },
  { id: "siii-five-sequential", trial: "nct03706690", n: 123, containedIn: "siii-five", description: "Prior sequential chemoradiotherapy in the modified population" },
];
