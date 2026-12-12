import type { Cohort } from "@/lib/reasoning/argument";

function cohort(id: string, description: string, extra: Partial<Cohort> = {}): Cohort {
  return { id: "thy-" + id, description, ...extra, ...(extra.containedIn ? { containedIn: "thy-" + extra.containedIn } : {}) };
}

export const cohorts: Cohort[] = [
  cohort("estimabl2", "ESTIMABL2 participants with low-risk differentiated thyroid cancer randomised after total thyroidectomy", { trial: "estimabl2", n: 776 }),
  cohort("estimabl2-3y", "ESTIMABL2 participants who could be evaluated three years after randomisation", { trial: "estimabl2", containedIn: "estimabl2", n: 730 }),
  cohort("estimabl2-5y", "ESTIMABL2 participants who could be evaluated five years after randomisation", { trial: "estimabl2", containedIn: "estimabl2", n: 698 }),
  cohort("hilo", "HiLo participants randomised to low or high radioiodine activity and to one of two preparations", { trial: "hilo", n: 438 }),
  cohort("hilo-follow-up", "HiLo participants followed for recurrence", { trial: "hilo", containedIn: "hilo", n: 434 }),
  cohort("ion", "IoN intention-to-treat population", { trial: "ion-trial", n: 504 }),
  cohort("ion-per-protocol", "IoN per-protocol population, in which safety was analysed", { trial: "ion-trial", containedIn: "ion", n: 480 }),
  cohort("select", "SELECT intention-to-treat population: progressive radioiodine-refractory differentiated thyroid cancer", { trial: "select-lenvatinib", n: 392 }),
  cohort("select-older", "SELECT participants older than 65 years", { trial: "select-lenvatinib", containedIn: "select" }),
  cohort("select-lenvatinib-deaths", "SELECT lenvatinib participants who died during the treatment period", { trial: "select-lenvatinib", containedIn: "select", n: 20 }),
  cohort("decision", "DECISION intention-to-treat population: progressive radioiodine-refractory differentiated thyroid cancer", { trial: "decision-sorafenib", n: 417 }),
  // The interim report is the first 187 of the 258 people in the extended data cut.
  cohort("cosmic-extended", "COSMIC-311 intention-to-treat population at the extended data cut", { trial: "nct03690388", n: 258 }),
  cohort("cosmic-interim", "COSMIC-311 participants randomised by the interim analysis", { trial: "nct03690388", containedIn: "cosmic-extended", n: 187 }),
  cohort("cosmic-orr-first-100", "COSMIC-311 first 100 randomised participants, the response-rate population", { trial: "nct03690388", containedIn: "cosmic-interim", n: 100 }),
  cohort("libretto531", "LIBRETTO-531 participants with RET-mutant medullary thyroid cancer and no previous kinase inhibitor", { trial: "libretto-531", n: 291 }),
  cohort("libretto531-reported", "LIBRETTO-531 patient-reported tolerability population", { trial: "libretto-531", containedIn: "libretto531", n: 242 }),
  cohort("libretto001-mtc", "LIBRETTO-001 participants with RET-mutant medullary thyroid cancer", { trial: "nct03157128" }),
  cohort("libretto001-mtc-naive", "LIBRETTO-001 medullary thyroid cancer participants without previous cabozantinib or vandetanib", { trial: "nct03157128", containedIn: "libretto001-mtc", n: 143 }),
  cohort("libretto001-mtc-pretreated", "LIBRETTO-001 medullary thyroid cancer participants previously treated with a multikinase inhibitor", { trial: "nct03157128", containedIn: "libretto001-mtc", n: 152 }),
  cohort("exam", "EXAM intention-to-treat population: progressive metastatic medullary thyroid cancer", { trial: "exam", n: 330 }),
  cohort("exam-m918t-positive", "EXAM participants whose tumours carried the RET M918T mutation", { trial: "exam", containedIn: "exam" }),
  cohort("exam-m918t-negative", "EXAM participants whose tumours did not carry the RET M918T mutation", { trial: "exam", containedIn: "exam" }),
  cohort("zeta", "ZETA intention-to-treat population: locally advanced or metastatic medullary thyroid cancer", { trial: "zeta", n: 331 }),
];
