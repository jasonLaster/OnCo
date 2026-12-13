import type { Cohort } from "@/lib/reasoning/argument";

export const pscc = (id: string) => `pscc-${id}`;

function cohort(id: string, n: number, description: string, trial?: string, parent?: string): Cohort {
  return { id: pscc(id), description, n, ...(trial && { trial }), ...(parent && { containedIn: pscc(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("recurrence", 700, "Two referral centres, recurrence after primary treatment"),
  cohort("sentinel", 323, "People scheduled for dynamic sentinel node biopsy, outcomes counted by groin"),
  cohort("tip", 30, "Pagliaro, all enrolled with bulky regional nodes and no distant metastases", "penile-tip"),
  cohort("pf", 25, "Di Lorenzo, first-line cisplatin and fluorouracil"),
  {
    ...cohort("hercules", 37, "HERCULES, all treated", "hercules-penile"),
    envelope: {
      ecogMax: 1,
      sources: [{
        label: "HERCULES, inclusion criterion 9", url: "https://clinicaltrials.gov/study/NCT04224740", checkedOn: "2026-12-12",
        text: "Have an Eastern Cooperative Oncology Group (ECOG) performance status of 0 to 1.",
      }],
    },
  },
  cohort("hercules-efficacy", 33, "HERCULES, eligible for efficacy analysis", "hercules-penile", "hercules"),
  cohort("basket", 3, "Penile cancer cases after a platinum triplet", "pembrolizumab-rare-tumours"),
  cohort("basket-msi", 1, "The case with an MSI-H tumour", "pembrolizumab-rare-tumours", "basket"),
  cohort("orpheus", 18, "ORPHEUS, all treated", "orpheus-penile"),
  cohort("pericles", 32, "PERICLES, both treatment groups pooled", "pericles-penile"),
  cohort("pericles-evaluable", 30, "PERICLES, assessable for response", "pericles-penile", "pericles"),
];
