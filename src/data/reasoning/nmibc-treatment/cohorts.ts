import type { Cohort } from "@/lib/reasoning/argument";

export const nm = (id: string) => "nmibc-" + id;

function cohort(id: string, description: string, n?: number, trial?: string, parent?: string): Cohort {
  return { id: nm(id), description, n, trial, ...(parent && { containedIn: nm(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("swog", "SWOG S0337 eligible participants randomised at resection", 406, "swog-s0337"),
  cohort("lamm", "SWOG 8507 participants randomised after BCG induction", 550),
  cohort("disease-free", "Eligible participants free of disease at randomisation", 384, undefined, "lamm"),
  cohort("eortc", "EORTC maintenance study intention-to-treat population", 1355, "eortc-30962"),
  cohort("full", "High-risk subgroup receiving full-dose BCG", undefined, undefined, "eortc"),
  cohort("potomac", "POTOMAC randomised population across all treatment groups", 1018, "potomac"),
  cohort("comparison", "Participants assigned to either maintenance group in the primary comparison", undefined, undefined, "potomac"),
  cohort("treated", "Participants who started treatment in the two maintenance groups", undefined, undefined, "comparison"),
  cohort("crest", "CREST participants assigned to sasanlimab and BCG or BCG alone with maintenance", undefined, "nct04165317"),
  cohort("keynote", "KEYNOTE-057 cohort A meeting the efficacy definition", 96, "keynote-057"),
  { ...cohort("gene", "Carcinoma in situ meeting the protocol definition in CS-003", 103, "nadofaragene-cs-003"), containedIn: ["p245-pp", "p245-treated-cis"] },
  cohort("quilt", "QUILT-3.032 cohort A in the published analysis", 82, "quilt-3-032"),
  cohort("bond", "BOND-003 cohort C evaluable after the first assessment", 110, "bond-003"),
  cohort("yim", "Retrospective series of sequential bladder chemotherapy after BCG", 102),
];
