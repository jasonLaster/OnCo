import type { Cohort } from "@/lib/reasoning/argument";

function cohort(id: string, trial: string, n: number, description: string, parent?: string): Cohort {
  return { id: "sclc-" + id, trial, n, description, ...(parent ? { containedIn: "sclc-" + parent } : {}) };
}

export const cohorts: Cohort[] = [
  { id: "sclc-auperin", n: 987, description: "Individual participant data from seven trials in complete remission, across stages." },
  cohort("adriatic-all", "adriatic", 730, "All three randomised ADRIATIC arms"),
  cohort("adriatic", "adriatic", 530, "ADRIATIC durvalumab and placebo arms in the first interim report", "adriatic-all"),
  cohort("adriatic-safety", "adriatic", 527, "ADRIATIC durvalumab and placebo recipients included in the safety analysis", "adriatic"),
  cohort("convert-all", "convert", 547, "All participants randomised in CONVERT"),
  cohort("convert", "convert", 543, "CONVERT modified intention-to-treat analysis", "convert-all"),
  cohort("impower", "impower133", 403, "IMpower133 intention-to-treat population from induction randomisation"),
  cohort("caspian-all", "caspian", 805, "All three CASPIAN randomised arms"),
  cohort("caspian", "caspian", 537, "CASPIAN durvalumab plus chemotherapy and chemotherapy alone", "caspian-all"),
  { ...cohort("caspian-treme", "caspian", 537, "CASPIAN durvalumab plus tremelimumab and chemotherapy versus chemotherapy alone", "caspian-all"),
    overlapsWith: ["sclc-caspian"] },
  cohort("caspian-safety", "caspian", 531, "CASPIAN treated participants in the durvalumab plus chemotherapy and chemotherapy arms", "caspian"),
  cohort("imforte-induction", "imforte", 660, "IMforte induction population before maintenance selection"),
  cohort("imforte", "imforte", 483, "IMforte participants randomised at maintenance", "imforte-induction"),
  cohort("imforte-safety", "imforte", 482, "IMforte treated maintenance population", "imforte"),
  cohort("takahashi", "takahashi-pci", 224, "Japanese PCI trial after chemotherapy response with a negative brain MRI"),
  cohort("slotman", "slotman-pci-es-sclc", 286, "EORTC PCI trial after chemotherapy response, with symptom-triggered brain imaging"),
  cohort("dellphi301-all", "nct05060016", 222, "All participants enrolled in the primary DeLLphi-301 report"),
  cohort("dellphi301-treated", "nct05060016", 220, "All tarlatamab recipients in the primary DeLLphi-301 report", "dellphi301-all"),
  cohort("dellphi301-response", "nct05060016", 100, "Lower-dose cohort enrolled for the primary antitumour activity analysis", "dellphi301-all"),
  { ...cohort("dellphi301-safety", "nct05060016", 133, "Lower-dose safety population including the monitoring substudy", "dellphi301-treated"),
    overlapsWith: ["sclc-dellphi301-response"] },
  cohort("dellphi304", "dellphi-304", 509, "DeLLphi-304 intention-to-treat population after first-line platinum"),
  cohort("dellphi304-safety", "dellphi-304", 496, "DeLLphi-304 participants receiving assigned treatment", "dellphi304"),
  cohort("dellphi304-tarlatamab-safety", "dellphi-304", 252, "DeLLphi-304 participants receiving tarlatamab", "dellphi304-safety"),
  cohort("basket", "lurbinectedin-basket-sclc", 105, "Trigo basket trial participants in the treated SCLC cohort"),
  cohort("atlantis", "atlantis", 613, "ATLANTIS intention-to-treat population after platinum"),
  cohort("atlantis-safety", "atlantis", 592, "ATLANTIS participants receiving at least a partial infusion", "atlantis"),
];
