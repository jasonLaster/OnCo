import type { Cohort } from "@/lib/reasoning/argument";

export const id = (key: string) => "tcl-" + key;

function cohort(key: string, trial: string, n: number, description: string, parent?: string): Cohort {
  return { id: id(key), trial, n, description, ...(parent ? { containedIn: id(parent) } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("echelon", "echelon-2", 452, "ECHELON-2 randomised population shared by the primary and five-year reports"),
  cohort("ro", "ro-chop", 421, "Ro-CHOP participants"),
  cohort("act", "act-2", 116, "ACT-2 randomised participants"),
  // The PubMed accession points to an unrelated trial. See the paper's EudraCT link.
  { id: id("aatt"), description: "AATT randomised population, EudraCT 2007-001052-39" },
  cohort("nlg-enrolled", "nlg-t-01", 166, "NLG-T-01 participants enrolled"),
  cohort("nlg", "nlg-t-01", 160, "Confirmed peripheral T-cell lymphoma, including those who never reached transplant", "nlg-enrolled"),
  cohort("lumiere", "lumiere", 271, "LUMIERE randomised population"),
  cohort("oracle", "oracle-tfhl", 86, "ORACLE combined analysis across both registrations"),
  cohort("propel-enrolled", "propel-pralatrexate", 115, "PROPEL participants enrolled"),
  cohort("propel-treated", "propel-pralatrexate", 111, "Received pralatrexate", "propel-enrolled"),
  cohort("propel", "propel-pralatrexate", 109, "Evaluable for response to pralatrexate", "propel-treated"),
  cohort("romidepsin-enrolled", "romidepsin-ptcl", 131, "Enrolled for romidepsin alone"),
  cohort("romidepsin", "romidepsin-ptcl", 130, "Central review confirmed the diagnosis", "romidepsin-enrolled"),
  cohort("belief-enrolled", "belief", 129, "BELIEF participants enrolled"),
  cohort("belief", "belief", 120, "Evaluable for response to belinostat", "belief-enrolled"),
  cohort("alcanza-enrolled", "alcanza", 131, "ALCANZA randomised population"),
  cohort("alcanza", "alcanza", 128, "ALCANZA intention-to-treat analysis", "alcanza-enrolled"),
  { ...cohort("alcanza-safety", "alcanza", 128, "Treated participants, 66 and 62 by arm", "alcanza-enrolled"), overlapsWith: [id("alcanza")] },
  cohort("mavoric", "mavoric", 372, "MAVORIC intention-to-treat population"),
  cohort("vorinostat", "vorinostat-ctcl", 74, "Vorinostat phase IIb participants across all enrolled stages"),
];
