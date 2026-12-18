import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

// JSON widens an envelope's `cns` to string; CohortSchema checks the enum when the graph is assembled.
export const cohorts: Cohort[] = registry as Cohort[];
