import type { Cohort } from "@/lib/reasoning/argument";

export const idhgId = (id: string) => `idhg-${id}`;

function cohort(id: string, description: string, n?: number, trial?: string, parent?: string): Cohort {
  return { id: idhgId(id), description, ...(n && { n }), ...(trial && { trial }), ...(parent && { containedIn: idhgId(parent) }) };
}

export const cohorts: Cohort[] = [
  cohort("indigo-itt", "INDIGO randomised patients", 331, "indigo"),
  cohort("r9802-all", "RTOG 9802 eligible patients", 251, "rtog-9802"),
  cohort("r9802-profiled", "RTOG 9802 patients profiled for molecular group", 106, "rtog-9802", "r9802-all"),
  cohort("r9802-noncodel", "RTOG 9802 IDH-mutant, 1p/19q non-codeleted patients", 43, "rtog-9802", "r9802-profiled"),
  cohort("r9802-codel", "RTOG 9802 IDH-mutant, 1p/19q codeleted patients", 37, "rtog-9802", "r9802-profiled"),
  cohort("e22033-itt", "EORTC 22033-26033 randomised patients", 477, "eortc-22033"),
  cohort("e22033-noncodel", "EORTC 22033-26033 IDH-mutant, 1p/19q non-codeleted patients", undefined, "eortc-22033", "e22033-itt"),
  cohort("catnon-itt", "CATNON randomised patients", 751, "catnon"),
  cohort("catnon-interim", "CATNON patients enrolled at the first interim analysis", 745, "catnon", "catnon-itt"),
  cohort("r9402-codel", "RTOG 9402 patients with 1p/19q codeletion", 125, "rtog-9402"),
  cohort("e26951-codel", "EORTC 26951 patients with 1p/19q codeletion", 80, "eortc-26951"),
  cohort("codel-initial", "CODEL initial-design patients", 36, "codel"),
];
