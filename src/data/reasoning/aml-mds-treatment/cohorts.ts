import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

export const cohorts: Cohort[] = [
  ...registry,
  { id: "mds-aza-001", trial: "aza-001", n: 358, description: "Randomised higher-risk MDS population, including participants who did not start treatment." },
];
