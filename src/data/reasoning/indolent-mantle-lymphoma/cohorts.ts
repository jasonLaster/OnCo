import type { Cohort } from "@/lib/reasoning/argument";

export const iml = (id: string) => `iml-${id}`;

function cohort(id: string, trial: string, n: number | undefined, description: string, parent?: string): Cohort {
  return { id: iml(id), trial, n, description, ...(parent ? { containedIn: iml(parent) } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("gallium", "gallium", 1202, "GALLIUM randomised follicular lymphoma population"),
  cohort("gallium-safety", "gallium", 1192, "GALLIUM treated follicular lymphoma safety population", "gallium"),
  cohort("relevance", "relevance", 1030, "RELEVANCE pooled randomised population across the two companion registrations"),
  cohort("relevance-safety", "relevance", undefined, "RELEVANCE treated safety population", "relevance"),
  cohort("augment", "augment", 358, "AUGMENT randomised follicular and marginal zone lymphoma population"),
  cohort("augment-safety", "augment", 356, "AUGMENT treated safety population", "augment"),
  cohort("zuma5-enrolled", "zuma-5", 159, "ZUMA-5 entire enrolled population at long-term follow-up"),
  cohort("zuma5-fl", "zuma-5", 127, "ZUMA-5 enrolled patients with follicular lymphoma", "zuma5-enrolled"),
  cohort("zuma5-safety", "zuma-5", 148, "ZUMA-5 infused population at the primary cut across both lymphoma histologies", "zuma5-enrolled"),
  cohort("zuma5-primary", "zuma-5", 104, "ZUMA-5 primary per-protocol efficacy population across both lymphoma histologies", "zuma5-safety"),
  cohort("elara-enrolled", "elara", 98, "ELARA enrolled population"),
  cohort("elara-safety", "elara", 97, "ELARA infused safety population", "elara-enrolled"),
  cohort("elara-efficacy", "elara", 94, "ELARA response-evaluable patients", "elara-safety"),
  cohort("mosun", "nct02500407", 90, "GO29781 pivotal follicular lymphoma expansion cohort"),
  cohort("triangle", "triangle", 870, "TRIANGLE all randomised patients across three arms"),
  cohort("triangle-ai-a", "triangle", 580, "TRIANGLE arms A+I and A", "triangle"),
  cohort("triangle-a-i", "triangle", 578, "TRIANGLE arms A and I", "triangle"),
  cohort("triangle-ai-i", "triangle", 582, "TRIANGLE arms A+I and I", "triangle"),
  cohort("triangle-ai-i-safety", "triangle", 503, "TRIANGLE arms A+I and I in the updated maintenance or follow-up safety analysis", "triangle-ai-i"),
  cohort("echo", "nct02972840", 598, "ECHO randomised population"),
  cohort("echo-safety", "nct02972840", 594, "ECHO participants who received study treatment", "echo"),
  cohort("shine", "shine", 523, "SHINE randomised population"),
  cohort("shine-safety", "shine", 519, "SHINE participants who received study treatment", "shine"),
  cohort("sympatico", "sympatico", 267, "SYMPATICO randomised relapsed or refractory cohort, excluding the nonrandomised arms"),
  cohort("sympatico-safety", "sympatico", 266, "SYMPATICO treated randomised cohort", "sympatico"),
  cohort("zuma2-enrolled", "zuma-2", 74, "ZUMA-2 pivotal cohort at enrolment"),
  cohort("zuma2-treated", "zuma-2", 68, "ZUMA-2 infused pivotal cohort, excluding separate dose and product cohorts", "zuma2-enrolled"),
  cohort("zuma2-primary", "zuma-2", 60, "ZUMA-2 primary efficacy subset with minimum follow-up", "zuma2-treated"),
  cohort("bruin-all", "nct03740529", 166, "BRUIN final mantle cell lymphoma group across prior inhibitor exposures"),
  cohort("bruin-post-btk", "nct03740529", 152, "BRUIN final covalent BTK inhibitor-exposed cohort", "bruin-all"),
  cohort("bruin-primary", "nct03740529", 90, "BRUIN first eligible covalent BTK inhibitor-exposed efficacy cohort", "bruin-post-btk"),
  cohort("bruin-safety", "nct03740529", undefined, "BRUIN mantle cell lymphoma safety cohorts across reports and prior inhibitor exposures", "bruin-all"),
];
