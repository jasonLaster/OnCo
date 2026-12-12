import type { Cohort } from "@/lib/reasoning/argument";

export const cohorts: Cohort[] = [
  { id: "pcnsl-ielsg20", trial: "ielsg20", n: 79, description: "IELSG20 randomised population" },
  { id: "pcnsl-ielsg32", trial: "ielsg32", n: 219, description: "IELSG32 assessable induction population and long-term follow-up" },
  { id: "pcnsl-ielsg32-consolidation", trial: "ielsg32", n: 118, containedIn: "pcnsl-ielsg32", description: "Second randomisation after response or stable disease and adequate stem cell collection" },
  { id: "pcnsl-ielsg43", trial: "ielsg43", n: 229, description: "IELSG43 full analysis set after response to MATRix" },
  { id: "pcnsl-hovon", trial: "hovon-105", description: "HOVON modified intention-to-treat analysis after exclusion of an incorrect diagnosis" },
  { id: "pcnsl-g-first", trial: "g-pcnsl-sg-1", n: 318, description: "Initial per-protocol analysis of the German study" },
  { id: "pcnsl-g-final", trial: "g-pcnsl-sg-1", n: 320, overlapsWith: ["pcnsl-g-first"], description: "Final per-protocol analysis of the German study" },
  { id: "pcnsl-precis", trial: "precis", n: 140, description: "Participants recruited to PRECIS" },
  { id: "pcnsl-precis-treated", trial: "precis", containedIn: "pcnsl-precis", description: "PRECIS participants receiving consolidation at long-term follow-up" },
  { id: "pcnsl-precis-cognition", trial: "precis", containedIn: "pcnsl-precis-treated", description: "PRECIS cognitive follow-up, denominator unspecified in the abstract" },
  { id: "pcnsl-alliance", trial: "alliance-51101", n: 108, description: "Alliance evaluable population assigned before induction" },
  { id: "pcnsl-alliance-completed", trial: "alliance-51101", containedIn: "pcnsl-alliance", description: "Alliance participants who completed consolidation" },
  { id: "pcnsl-rtog", trial: "rtog-1114", n: 91, description: "RTOG randomised population, of whom 44 and 46 were analysed" },
  { id: "pcnsl-anocef", trial: "anocef-goelams", n: 95, description: "Older adults randomised and analysed in the French trial" },
  { id: "pcnsl-marta-safety", trial: "marta", n: 54, description: "All participants starting MARTA induction" },
  { id: "pcnsl-marta", trial: "marta", n: 51, containedIn: "pcnsl-marta-safety", description: "MARTA full analysis set" },
  { id: "pcnsl-iloc", trial: "iloc", n: 52, description: "iLOC intention-to-treat group including primary vitreoretinal lymphoma" },
];
