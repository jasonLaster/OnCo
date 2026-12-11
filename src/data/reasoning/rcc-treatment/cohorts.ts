import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

/**
 * The patient groups the slice's results count, and which lies inside which, so that successive data cuts of one
 * trial and its IMDC risk strata are not counted as independent confirmation. Written from each paper's own
 * description of its population. IMmotion010 and the two parts of CheckMate 914 have no trial record in the corpus, so
 * their cohorts carry no `trial`.
 */
export const cohorts: Cohort[] = registry;
