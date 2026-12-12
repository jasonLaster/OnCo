import type { Cohort } from "@/lib/reasoning/argument";

function cohort(id: string, description: string, extra: Partial<Cohort> = {}): Cohort {
  return { id: "mpn-" + id, description, ...extra, ...(extra.containedIn ? { containedIn: "mpn-" + extra.containedIn } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("comfort-pooled", "People randomised in COMFORT-I and COMFORT-II, pooled", { n: 528 }),
  cohort("comfort-1-itt", "COMFORT-I, everyone randomised", { trial: "comfort-i", n: 309, containedIn: "comfort-pooled" }),
  cohort("comfort-1-responders", "COMFORT-I, people on ruxolitinib whose spleen responded", { trial: "comfort-i", containedIn: "comfort-1-itt" }),
  cohort("comfort-2-itt", "COMFORT-II, everyone randomised", { trial: "comfort-ii", n: 219, containedIn: "comfort-pooled" }),
  cohort("manifest-2-itt", "MANIFEST-2, everyone randomised", { trial: "manifest-2", n: 430 }),
  cohort("momentum-itt", "MOMENTUM, everyone randomised", { trial: "momentum", n: 195 }),
  cohort("momentum-momelotinib-treated", "MOMENTUM, everyone given momelotinib at any time", { trial: "momentum", n: 171, containedIn: "momentum-itt" }),
  cohort("persist-2-safety", "PERSIST-2, safety population", { trial: "persist-2" }),
  cohort("persist-2-efficacy", "PERSIST-2, randomised early enough to have week 24 data", { trial: "persist-2", n: 221, containedIn: "persist-2-safety" }),
  cohort("jakarta-itt", "JAKARTA, everyone randomised", { trial: "jakarta", n: 289 }),
  cohort("jakarta2-itt", "JAKARTA2, every treated patient", { trial: "jakarta2", n: 97 }),
  cohort("cyto-pv-itt", "CYTO-PV, everyone randomised", { trial: "cyto-pv", n: 365 }),
  cohort("proud-pv-12m", "PROUD-PV, the 12-month analysis population", { trial: "proud-pv", n: 257 }),
  cohort("continuation-pv", "CONTINUATION-PV, people who entered the extension", { trial: "proud-pv", n: 171, containedIn: "proud-pv-12m" }),
  cohort("response-itt", "RESPONSE, everyone randomised", { trial: "response", n: 222 }),
  cohort("response-2-itt", "RESPONSE-2, everyone randomised", { trial: "response-2", n: 149 }),
  cohort("majic-pv-itt", "MAJIC-PV, everyone randomised", { trial: "majic-pv", n: 180 }),
  cohort("verify-itt", "VERIFY, everyone randomised", { trial: "verify", n: 293 }),
];
