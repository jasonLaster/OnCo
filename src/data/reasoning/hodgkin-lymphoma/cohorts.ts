import type { Cohort } from "@/lib/reasoning/argument";

export const chl = (id: string) => "chl-" + id;

function cohort(id: string, trial: string, n: number | undefined, description: string, parent?: string): Cohort {
  return { id: chl(id), trial, n, description, ...(parent ? { containedIn: chl(parent) } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("hd10", "hd10", 1370, "Randomised factorial trial of two chemotherapy durations and two radiation doses"),
  cohort("hd10-extremes", "hd10", undefined, "Shorter course with lower dose versus longer course with higher dose", "hd10"),
  cohort("hd16", "hd16", 1150, "Early favourable disease at enrolment"),
  cohort("hd16-negative", "hd16", 628, "Negative interim PET, per-protocol analysis", "hd16"),
  cohort("h10", "eortc-h10", 1950, "Randomised stage I or II population"),
  cohort("h10-pet", "eortc-h10", 1925, "Patients with early PET", "h10"),
  cohort("h10-f", "eortc-h10", undefined, "PET-negative favourable group", "h10-pet"),
  cohort("h10-u", "eortc-h10", undefined, "PET-negative unfavourable group", "h10-pet"),
  cohort("h10-pos", "eortc-h10", 361, "Positive early PET across both risk groups", "h10-pet"),
  cohort("swog", "swog-s1826", 994, "Randomised adolescents and adults"),
  cohort("swog-itt", "swog-s1826", 970, "Eligible patients in the efficacy analysis", "swog"),
  cohort("swog-safety", "swog-s1826", 958, "Patients in the adverse event table", "swog-itt"),
  cohort("hd21", "hd21", 1500, "Enrolled patients"),
  cohort("hd21-itt", "hd21", 1482, "Intention-to-treat population", "hd21"),
  cohort("hd21-safety", "hd21", 1470, "At least one cycle documented", "hd21-itt"),
  cohort("echelon", "echelon-1", 1334, "Randomised patients with previously untreated advanced disease"),
  cohort("echelon-safety", "echelon-1", 1321, "Treated population in the safety table", "echelon"),
  cohort("rathl", "rathl", 1214, "Registered patients"),
  cohort("rathl-negative", "rathl", 935, "Negative interim PET and randomised in the original report", "rathl"),
  cohort("rathl-safety", "rathl", 925, "Patients starting their assigned treatment after negative PET", "rathl-negative"),
  cohort("aethera", "aethera", 329, "Randomised after autologous transplant"),
  cohort("aethera-safety", "aethera", 327, "Consolidation safety population by treatment received", "aethera"),
  cohort("keynote", "keynote-204", 304, "Randomised adults with measurable relapsed or refractory disease"),
  cohort("keynote-safety", "keynote-204", 300, "Patients receiving at least one dose", "keynote"),
];
