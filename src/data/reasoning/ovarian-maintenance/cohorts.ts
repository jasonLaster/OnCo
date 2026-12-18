import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

// ICON7 and GOG-0218 share a corpus trial page but no cohort parent.
// JSON widens an envelope's `cns` to string; CohortSchema checks the enum when the graph is assembled.
export const cohorts: Cohort[] = registry as Cohort[];
