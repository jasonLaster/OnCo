import type { Cohort } from "@/lib/reasoning/argument";

export const csccm = (id: string) => `csccm-${id}`;

function cohort(id: string, trial: string | undefined, n: number | undefined, description: string, parent?: string): Cohort {
  return { id: csccm(id), description, ...(trial && { trial }), ...(n && { n }), ...(parent && { containedIn: csccm(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("cpost-itt", "c-post", 415, "C-POST randomised patients"),
  cohort("cpost-safety", "c-post", undefined, "C-POST treated patients", "cpost-itt"),
  cohort("emp-advanced", "empower-cscc-1", 193, "EMPOWER-CSCC-1 treatment groups one to three, pooled"),
  cohort("emp-mets", "empower-cscc-1", 59, "EMPOWER-CSCC-1 metastatic group", "emp-advanced"),
  cohort("emp-la", "empower-cscc-1", 78, "EMPOWER-CSCC-1 locally advanced group", "emp-advanced"),
  cohort("kn629-all", "keynote-629", 159, "KEYNOTE-629 treated patients"),
  cohort("kn629-la", "keynote-629", 54, "KEYNOTE-629 locally advanced cohort", "kn629-all"),
  cohort("kn629-rm", "keynote-629", 105, "KEYNOTE-629 recurrent or metastatic cohort", "kn629-all"),
  cohort("neo", "neoadjuvant-cemiplimab-cscc", 79, "Neoadjuvant cemiplimab phase two enrolled patients"),
  cohort("sot", undefined, 343, "Pooled solid organ transplant recipients given checkpoint inhibitors"),
  cohort("sot-cscc", undefined, undefined, "Pooled transplant recipients with skin squamous cell carcinoma", "sot"),
  cohort("ktr", "cemiplimab-kidney-transplant-cscc", 12, "Kidney transplant recipients treated with cemiplimab"),
  cohort("jav-a", "javelin-merkel-200", 88, "JAVELIN Merkel 200 Part A, after chemotherapy"),
  cohort("jav-b", "javelin-merkel-200", 116, "JAVELIN Merkel 200 Part B, first systemic treatment"),
  cohort("kn17", "keynote-017", 50, "KEYNOTE-017 treated patients"),
  cohort("pod", "pod1um-201", 101, "POD1UM-201 enrolled patients"),
  cohort("admec", "admec-o", 179, "ADMEC-O randomised patients"),
  cohort("admec-safety", "admec-o", undefined, "ADMEC-O patients included in the safety analysis", "admec"),
];
