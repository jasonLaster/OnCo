import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";
import { perioperativeCohorts } from "./cohorts-perioperative";

/**
 * The patient groups the slice's results count, and which lies inside which, so two results drawn from the same
 * people are not counted as independent confirmation. Written by the extraction rounds from each paper's own
 * description of its population; src/lib/reasoning/gates.test.ts checks every parent and trial id resolves.
 */
export const cohorts: Cohort[] = [...registry, ...perioperativeCohorts];
