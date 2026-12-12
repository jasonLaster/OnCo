import type { Cohort } from "@/lib/reasoning/argument";

export const accId = (id: string) => `acc-${id}`;

function cohort(id: string, n: number, description: string, trial?: string, parent?: string): Cohort {
  return { id: accId(id), description, n, ...(trial && { trial }), ...(parent && { containedIn: accId(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("firmact-itt", 304, "FIRM-ACT randomised patients", "firm-act"),
  cohort("adiuvo-itt", 91, "ADIUVO randomised patients", "adiuvo"),
  cohort("adiuvo-treated", 42, "ADIUVO patients who took mitotane", "adiuvo", "adiuvo-itt"),
  cohort("terzolo", 177, "Italian and German series of radically resected patients, 1985 to 2005"),
  cohort("berruti", 162, "The same series, patients free of recurrence and alive three months after surgery", undefined, "terzolo"),
  cohort("calabrese", 152, "San Luigi Gonzaga Hospital non-metastatic patients after complete resection"),
  cohort("galacctic-itt", 139, "GALACCTIC randomised patients", "galacctic"),
  cohort("cabo", 18, "Cabozantinib phase 2 patients"),
  cohort("pembro", 16, "Pembrolizumab phase 2 adrenocortical carcinoma cohort"),
  cohort("nivo", 10, "Nivolumab phase 2 patients"),
  cohort("avelumab", 50, "JAVELIN Solid Tumor adrenocortical carcinoma expansion cohort"),
  cohort("henning", 145, "Retrospective multicentre gemcitabine-based chemotherapy series"),
  cohort("sperone", 28, "Phase 2 gemcitabine and fluoropyrimidine patients"),
];
