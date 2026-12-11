import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

// ICON7 and GOG-0218 share a corpus trial page but no cohort parent.
export const cohorts: Cohort[] = registry;
