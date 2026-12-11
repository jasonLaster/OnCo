import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

/**
 * The patient groups the slice's results count, and which lies inside which, so that two data cuts of one trial are
 * not read as two trials. Written from each paper's own description of its population.
 */
export const cohorts: Cohort[] = registry;
