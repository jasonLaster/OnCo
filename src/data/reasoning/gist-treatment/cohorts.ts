import type { Cohort } from "@/lib/reasoning/argument";

export const id = (key: string) => "gist-" + key;

function cohort(key: string, trial: string | undefined, n: number, description: string, parent?: string): Cohort {
  return { id: id(key), trial, n, description, ...(parent ? { containedIn: id(parent) } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("z9001", "acosog-z9001", 713, "Resected primary KIT-positive tumours at least three centimetres across, across risk groups"),
  cohort("z9001-safety", "acosog-z9001", 682, "Patients who took at least one dose", "z9001"),
  cohort("ssg", "ssgxviii", 397, "High-risk intention-to-treat population after surgery"),
  cohort("imadgist", "imadgist", 136, "Randomised after three years of adjuvant imatinib with acceptable tolerance"),
  cohort("b2222", "b2222", 147, "Both imatinib dose groups combined"),
  // MetaGIST pooled individual data from both trials. The published enrolment totals exceed the pooled set.
  { ...cohort("meta", undefined, 1640, "Participants included in MetaGIST"), overlapsWith: [id("eortc"), id("s0033")] },
  cohort("eortc", "eortc-62005", 946, "Randomised between two imatinib doses"),
  cohort("s0033", "swog-s0033", 746, "Patients enrolled in the North American dose comparison"),
  cohort("meta-typed", undefined, 772, "Participants with mutation data", "meta"),
  cohort("meta-exon9", undefined, 91, "Participants with KIT exon 9 mutations", "meta-typed"),
  cohort("navigator-early-safety", "navigator", 82, "Initial dose escalation across genotypes and D842V expansion"),
  cohort("navigator", "navigator", 56, "PDGFRA D842V subgroup across doses and previous treatment histories", "navigator-early-safety"),
  cohort("voyager", "voyager", 476, "Randomised without selection for a particular mutation"),
  cohort("sunitinib", "gist-sunitinib", 361, "Final randomised population after imatinib failure"),
  cohort("sunitinib-treated", "gist-sunitinib", 241, "Assigned to sunitinib and treated in the blinded or open-label phase", "sunitinib"),
  cohort("sunitinib-interim", "gist-sunitinib", 312, "Randomised at the interim analysis", "sunitinib"),
  cohort("intrigue", "nct03673501", 453, "All participants randomised after imatinib"),
  cohort("intrigue-eleven", "nct03673501", 327, "KIT exon 11 intention-to-treat population", "intrigue"),
  cohort("intrigue-safety", "nct03673501", 444, "Treated participants in the safety analyses", "intrigue"),
  cohort("intrigue-ctdna", "nct03673501", 362, "Patients with a baseline blood sample analysed", "intrigue"),
  cohort("intrigue-loop", "nct03673501", 52, "KIT exon 11 plus activation loop mutations only in blood", "intrigue-ctdna"),
  cohort("intrigue-pocket", "nct03673501", 41, "KIT exon 11 plus binding pocket mutations only in blood", "intrigue-ctdna"),
  cohort("grid", "grid", 199, "Randomised after at least imatinib and sunitinib"),
  cohort("grid-safety", "grid", 198, "Participants treated in the blinded phase", "grid"),
  cohort("invictus", "invictus", 129, "Randomised after at least three kinase inhibitors"),
  cohort("invictus-safety", "invictus", 128, "Participants who received a study drug", "invictus"),
];
