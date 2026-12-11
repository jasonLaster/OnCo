import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

/**
 * The patient groups the slice's results count, and which lies inside which, so that successive data cuts of one
 * trial, and its subgroups, are not counted as independent confirmation. Written from each paper's own description of
 * its population; src/lib/reasoning/gates.test.ts checks every parent and trial id resolves. The Symmans and Yau
 * subsets sit inside cohorts the triple-negative slice registers.
 */
export const cohorts: Cohort[] = registry;
