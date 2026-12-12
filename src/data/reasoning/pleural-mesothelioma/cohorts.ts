import type { Cohort } from "@/lib/reasoning/argument";

export const meso = (id: string) => `meso-${id}`;

function cohort(id: string, trial: string, n: number, description: string, parent?: string): Cohort {
  return { id: meso(id), trial, n, description, ...(parent && { containedIn: meso(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("cm", "checkmate-743", 605, "CheckMate 743 randomised patients across all follow-up reports"),
  cohort("cm-safety", "checkmate-743", 584, "CheckMate 743 treated patients", "cm"),
  cohort("cm-io", "checkmate-743", 300, "CheckMate 743 treated immunotherapy arm", "cm-safety"),
  cohort("cm-epi", "checkmate-743", 455, "CheckMate 743 epithelioid stratum", "cm"),
  cohort("cm-non", "checkmate-743", 150, "CheckMate 743 non-epithelioid stratum", "cm"),
  cohort("kn", "keynote-483", 440, "IND.227 randomised phase three population"),
  cohort("kn-safety", "keynote-483", 433, "IND.227 phase three treated patients", "kn"),
  cohort("kn-epi", "keynote-483", 345, "IND.227 epithelioid stratum", "kn"),
  cohort("kn-non", "keynote-483", 95, "IND.227 non-epithelioid stratum", "kn"),
  cohort("maps", "maps", 448, "MAPS randomised patients"),
  cohort("maps-safety", "maps", 446, "MAPS treated patients", "maps"),
  cohort("mars", "mars-2", 335, "MARS 2 randomised patients after induction chemotherapy"),
  cohort("operated", "mars-2", 157, "MARS 2 patients who underwent surgery", "mars"),
  cohort("beat", "beat-meso", 400, "BEAT-meso randomised patients"),
  // NCT03762018 participant flow reports two untreated patients and one crossover in safety analyses.
  cohort("beat-safety", "beat-meso", 398, "BEAT-meso treated safety population", "beat"),
  // ClinicalTrials.gov NCT03762018, baseline characteristics, Histology.
  cohort("beat-epi", "beat-meso", 311, "BEAT-meso epithelioid stratum", "beat"),
  cohort("beat-non", "beat-meso", 89, "BEAT-meso non-epithelioid stratum", "beat"),
  cohort("confirm", "nct03063450", 332, "CONFIRM randomised pleural and peritoneal population"),
  cohort("confirm-treated", "nct03063450", 327, "CONFIRM treated population in the first report", "confirm"),
  cohort("pre", "nct02899195", 55, "PrE0505 single arm"),
  cohort("vog", "nct00005636", 456, "Patients assigned to cisplatin with or without pemetrexed"),
];
