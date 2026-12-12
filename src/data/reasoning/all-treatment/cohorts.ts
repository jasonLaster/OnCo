import type { Cohort } from "@/lib/reasoning/argument";

export const all = (id: string) => "all-" + id;

function cohort(id: string, trial: string, n: number | undefined, description: string, parent?: string): Cohort {
  return { id: all(id), trial, n, description, ...(parent ? { containedIn: all(parent) } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("e1910", "e1910", 488, "Enrolled adults with BCR::ABL1-negative B-cell precursor disease"),
  cohort("e1910-mrdneg", "e1910", 224, "Residual-disease-negative patients randomised to consolidation", "e1910"),
  cohort("e1910-safety", "e1910", 223, "Randomised patients who started their assigned consolidation", "e1910-mrdneg"),
  cohort("phallcon", "phallcon", 245, "Randomised adults with newly diagnosed Philadelphia-positive disease"),
  cohort("phallcon-itt", "phallcon", 232, "Patients with a centrally verified fusion transcript analysed for the primary end point", "phallcon"),
  cohort("dalba", "d-alba", 63, "Single-group frontline cohort"),
  cohort("a2820", "gimema-all2820", 236, "Randomised adults with newly diagnosed Philadelphia-positive disease"),
  cohort("tower", "tower", 405, "Randomised heavily pretreated adults"),
  cohort("tower-safety", "tower", 376, "Patients who received the assigned trial treatment", "tower"),
  cohort("inovate", "ino-vate", 326, "All randomised patients"),
  cohort("inovate-remission", "ino-vate", 218, "First patients randomised, analysed for remission", "inovate"),
  cohort("inovate-safety", "ino-vate", 307, "Treated patients in the final safety report", "inovate"),
  cohort("inovate-hsct", "ino-vate", 109, "Patients who went on to a stem-cell transplant", "inovate"),
  cohort("zuma3-pooled", "zuma-3", 78, "Pooled phase one and two adults given the pivotal dose"),
  cohort("zuma3", "zuma-3", 55, "Phase two patients who received the infusion", "zuma3-pooled"),
  cohort("eliana-79", "eliana", 79, "Patients infused in the trial at longer follow-up"),
  cohort("eliana", "eliana", 75, "Patients infused at the first published analysis", "eliana-79"),
  cohort("aall0434", "aall0434", 1562, "Evaluable children and young adults with T-cell disease"),
  cohort("aall0434-nelarabine", "aall0434", 659, "Intermediate and high risk patients randomised to nelarabine or not", "aall0434"),
  cohort("ukall14", "ukall14", 143, "Adults with T-cell precursor disease randomised to nelarabine or not"),
];
