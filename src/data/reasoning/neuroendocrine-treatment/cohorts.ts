import type { Cohort } from "@/lib/reasoning/argument";

export const net = (id: string) => `net-${id}`;

function cohort(id: string, trial: string, n: number, description: string, parent?: string): Cohort {
  return { id: net(id), trial, n, description, ...(parent && { containedIn: net(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("clarinet", "clarinet", 204, "CLARINET randomised population"),
  cohort("clarinet-safety", "clarinet", 204, "CLARINET treatment safety population", "clarinet"),
  cohort("promid", "promid", 85, "PROMID randomised population"),
  cohort("netter2", "nct03972488", 226, "NETTER-2 randomised population"),
  cohort("netter2-safety", "nct03972488", 220, "NETTER-2 treated safety population", "netter2"),
  cohort("netter1", "netter-1", 231, "NETTER-1 randomised population at final follow-up"),
  cohort("netter1-primary", "netter-1", 229, "NETTER-1 primary publication population", "netter1"),
  cohort("netter1-response", "netter-1", 201, "NETTER-1 evaluable for response", "netter1-primary"),
  cohort("netter1-safety", "netter-1", 221, "NETTER-1 primary treatment safety population", "netter1-primary"),
  cohort("netter1-long-term-safety", "netter-1", 111, "NETTER-1 radioligand arm assessed for long-term safety", "netter1"),
  cohort("radiant3", "radiant-3-4", 410, "RADIANT-3 randomised pancreatic population"),
  cohort("radiant3-safety", "radiant-3-4", 407, "RADIANT-3 treatment safety population", "radiant3"),
  cohort("radiant4", "nct01524783", 302, "RADIANT-4 randomised gastrointestinal and lung population"),
  // One patient assigned to everolimus received placebo. The treated counts differ from the assigned counts.
  cohort("radiant4-safety", "nct01524783", 300, "RADIANT-4 treatment safety population", "radiant4"),
  cohort("cabinet", "cabinet", 298, "CABINET total enrolment across independent cohorts"),
  cohort("cabinet-ep", "cabinet", 203, "CABINET randomised extrapancreatic cohort", "cabinet"),
  cohort("cabinet-ep-safety", "cabinet", 199, "CABINET treated extrapancreatic cohort", "cabinet-ep"),
  cohort("cabinet-p", "cabinet", 95, "CABINET randomised pancreatic cohort", "cabinet"),
  cohort("cabinet-p-safety", "cabinet", 94, "CABINET treated pancreatic cohort", "cabinet-p"),
  cohort("sun", "nct00428597", 171, "Sunitinib phase three randomised population"),
  cohort("compete-enrolled", "compete", 324, "COMPETE enrolled population"),
  cohort("compete", "compete", 309, "COMPETE randomised efficacy population", "compete-enrolled"),
  cohort("compete-safety", "compete", 316, "COMPETE safety population as reported, with separate treated denominators", "compete-enrolled"),
  cohort("oclurandom-all", "nct02230176", 84, "OCLURANDOM randomised population"),
  cohort("oclurandom", "nct02230176", 41, "OCLURANDOM dotatate arm", "oclurandom-all"),
  cohort("oclurandom-safety", "nct02230176", 41, "OCLURANDOM dotatate treatment safety population", "oclurandom-all"),
];
