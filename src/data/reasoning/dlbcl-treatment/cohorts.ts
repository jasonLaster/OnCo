import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

/**
 * The patient groups the slice's results count, and which lies inside which, so that successive data cuts of one
 * trial and its subgroups are not counted as independent confirmation. Written from each paper's own description of its
 * population. The five randomized trials are separate cohorts that share no patients with each other.
 */
export const cohorts: Cohort[] = registry;
