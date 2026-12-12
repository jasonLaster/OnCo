import type { Cohort } from "@/lib/reasoning/argument";

export const id = (key: string) => "um-" + key;

function cohort(key: string, trial: string, n: number | undefined, description: string, parent?: string): Cohort {
  return { id: id(key), trial, ...(n ? { n } : {}), description, ...(parent ? { containedIn: id(parent) } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("coms", "coms-medium-tumour", 1317, "Randomised between iodine-125 brachytherapy and enucleation"),
  cohort("coms-brachy", "coms-medium-tumour", 623, "Brachytherapy group followed for vision for at least one year", "coms"),
  // The abstract gives no denominator for the eyes that started better than 20/200.
  cohort("coms-vision", "coms-medium-tumour", undefined, "Brachytherapy group with baseline vision better than 20/200", "coms-brachy"),
  cohort("202", "imcgp100-202", 378, "Randomised to tebentafusp or investigator's choice"),
  cohort("202-teb", "imcgp100-202", undefined, "Tebentafusp group, for side effects", "202"),
  cohort("scandium", "scandium", 87, "Intention-to-treat analysis of 87 of the 93 people randomised to isolated hepatic perfusion or best alternative care"),
  cohort("focus", "nct02678572", 91, "Treated population of the single-arm FOCUS report"),
  { ...cohort("focus-safety", "nct02678572", undefined, "FOCUS serious adverse events, denominator unspecified in the abstract"), overlapsWith: [id("focus")] },
  cohort("focus-responders", "nct02678572", undefined, "Responders in FOCUS", "focus"),
  cohort("gem", "gem-1402", 52, "Enrolled in GEM-1402"),
  cohort("chopin", "chopin", 76, "Randomised to perfusion with or without ipilimumab and nivolumab"),
  cohort("chopin-safety", "chopin", 75, "Treated population for side effects", "chopin"),
];
