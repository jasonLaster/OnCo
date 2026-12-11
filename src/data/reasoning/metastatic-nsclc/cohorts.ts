import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

// The corpus groups KEYNOTE-024 and KEYNOTE-189 under one trial id. Their randomizations are independent.
export const cohorts: Cohort[] = registry;
