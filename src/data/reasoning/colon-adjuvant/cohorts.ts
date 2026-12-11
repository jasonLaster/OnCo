import type { Cohort } from "@/lib/reasoning/argument";
import registry from "./cohorts.json";

/**
 * The patient groups the slice's results count, and which lies inside which. Written from each paper's own description
 * of its population. A cohort has one parent, so the pooled analyses (IDEA takes in SCOT and TOSCA; ACCENT takes in
 * MOSAIC and NSABP C-07) are registered as separate roots and the sharing is said in the description and in each
 * claim's overlap note rather than computed.
 */
export const cohorts: Cohort[] = registry;
