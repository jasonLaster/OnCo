import type { Cohort } from "@/lib/reasoning/argument";

function cohort(id: string, trial: string | undefined, n: number | undefined, description: string, parent?: string, overlap?: string): Cohort {
  return { id: "mcrc-" + id, trial, n, description, containedIn: parent && "mcrc-" + parent, overlapsWith: overlap ? ["mcrc-" + overlap] : undefined };
}

export const cohorts: Cohort[] = [
  cohort("kn", "keynote-177", 307, "KEYNOTE-177 randomised population across all reports"),
  cohort("kn-control", "keynote-177", 154, "Assigned chemotherapy", "kn", "kn-treated"),
  cohort("kn-treated", "keynote-177", 296, "Received study treatment", "kn"),
  cohort("cm", "checkmate-8hw", 839, "CheckMate 8HW registered enrolment, all arms"),
  cohort("cm-first-randomised", "checkmate-8hw", 303, "First-line combination and chemotherapy arms", "cm", "cm-randomised"),
  cohort("cm-first-treated", "checkmate-8hw", undefined, "First-line safety comparison, denominator absent from the abstract", "cm-first-randomised", "cm-treated"),
  cohort("cm-first", "checkmate-8hw", 255, "First-line comparison with central confirmation", "cm-first-randomised", "cm-all"),
  cohort("cm-randomised", "checkmate-8hw", 707, "Immunotherapy arms across all lines", "cm"),
  cohort("cm-all", "checkmate-8hw", 582, "Immunotherapy arms with central confirmation across lines", "cm-randomised", "cm-treated"),
  cohort("cm-treated", "checkmate-8hw", 703, "Received combination or nivolumab across lines", "cm-randomised"),
  cohort("paradigm", "paradigm", 823, "PARADIGM randomised population"),
  cohort("paradigm-treated", "paradigm", 811, "PARADIGM safety population", "paradigm"),
  cohort("left", "paradigm", 604, "Left-sided primary in the efficacy analysis", "paradigm-treated"),
  cohort("right", "paradigm", 187, "Right-sided primary in the exploratory analysis", "paradigm-treated"),
  cohort("pooled", undefined, 2159, "Arnold and colleagues, RAS wild-type disease with known primary side across six trials including FIRE-3 and CALGB 80405"),
  cohort("tribe", "tribe2", 679, "TRIBE2 randomised and treated population"),
  cohort("raise", "raise", 1072, "RAISE randomised population after first-line progression"),
  cohort("raise-treated", "raise", 1057, "RAISE safety population", "raise"),
  cohort("breakwater", "breakwater", 479, "Randomised to combination with chemotherapy or standard care"),
  cohort("breakwater-treated", "breakwater", 461, "Treated in the two comparison arms", "breakwater"),
  cohort("beacon", "beacon-crc", 441, "BEACON CRC doublet and control arms only, excluding the triplet"),
  // Safety denominators from the ClinicalTrials.gov adverse event groups of the respective trials.
  cohort("beacon-treated", "beacon-crc", 409, "Treated doublet and control participants with a safety assessment", "beacon"),
  cohort("code", "codebreak-300", 107, "CodeBreaK 300 higher-dose combination and control arms only"),
  cohort("code-treated", "codebreak-300", 104, "CodeBreaK 300 higher-dose combination and control safety populations", "code"),
  cohort("mount-treated", "mountaineer", 86, "MOUNTAINEER treated combination cohorts A and B"),
  cohort("mount", "mountaineer", 84, "Locally HER2-positive combination cohorts A and B", "mount-treated"),
  cohort("sunlight", "sunlight", 492, "SUNLIGHT randomised population"),
  cohort("fresco", "fresco-2", 691, "FRESCO-2 randomised population"),
  cohort("fresco-treated", "fresco-2", 686, "FRESCO-2 treated population", "fresco"),
];
