import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

/**
 * The patient groups the slice's results count, and which lies inside which, so two data cuts or two subgroups of one
 * trial are not counted as independent confirmation. Written from each paper's own description of its population;
 * src/lib/reasoning/gates.test.ts checks every parent and trial id resolves.
 */
export const cohorts: Cohort[] = registry;
