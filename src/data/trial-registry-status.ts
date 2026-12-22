import type { RegistryStatusChange } from "@/lib/registry-status";

/**
 * Trial status changes read from the ClinicalTrials.gov registry by scripts/fetch-registry-status.ts. Each entry
 * records the corpus status the script saw (`from`), the status the registry's overallStatus maps to (`to`), the
 * registry token and its dates, and the trial's own asOf at the time (`sourceAsOf`). src/data/index.ts applies an
 * entry through applyRegistryStatus() only while the trial still carries `from`, so a hand edit of the data file
 * always wins. Do not edit by hand; re-run the script (cached records under /tmp/ctgov-cache make a re-run free).
 *
 * Generated 2026-12-22: 36 changes from 7114 registry records
 * (recruiting -> active 13; planned -> recruiting 13; completed -> withdrawn (hand-written) 2; active -> completed 2; planned -> withdrawn 2; planned -> recruiting (hand-written) 1; active -> recruiting 1; planned -> active 1; recruiting -> active (hand-written) 1).
 */
export const TRIAL_REGISTRY_STATUS: Record<string, RegistryStatusChange> = {
  "ea2197-ivonescimab": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-21","primaryCompletion":"2028-12-31","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct00699374": {"from":"completed","to":"withdrawn","registry":"TERMINATED","updated":"2013-01-14","primaryCompletion":"2011-12","primaryCompletionType":"ACTUAL","whyStopped":"See termination reason in detailed description.","sourceAsOf":"2026-12-20","checked":"2026-12-22"},
  "nct02788981": {"from":"active","to":"completed","registry":"COMPLETED","updated":"2026-12-17","primaryCompletion":"2026-10-23","primaryCompletionType":"ACTUAL","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct04293562": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-10","primaryCompletion":"2029-03-31","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-22","checked":"2026-12-22"},
  "nct04410796": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-18","primaryCompletion":"2027-05","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-25","checked":"2026-12-22"},
  "nct04808245": {"from":"active","to":"completed","registry":"COMPLETED","updated":"2026-12-14","primaryCompletion":"2026-09-29","primaryCompletionType":"ACTUAL","sourceAsOf":"2026-11-30","checked":"2026-12-22"},
  "nct05128734": {"from":"planned","to":"withdrawn","registry":"WITHDRAWN","updated":"2026-12-21","primaryCompletion":"2028-04-01","primaryCompletionType":"ESTIMATED","whyStopped":"Study is not operationally feasible at the site.","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct05228431": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-16","primaryCompletion":"2024-06-10","primaryCompletionType":"ACTUAL","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct05382338": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-21","primaryCompletion":"2029-12-31","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-22","checked":"2026-12-22"},
  "nct05570825": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-17","primaryCompletion":"2027-07-01","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-25","checked":"2026-12-22"},
  "nct05582538": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-17","primaryCompletion":"2027-12","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct05646511": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-16","primaryCompletion":"2029-12-31","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct05768178": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-09","primaryCompletion":"2035-11","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct05838066": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-11","primaryCompletion":"2027-12-31","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-11","checked":"2026-12-22"},
  "nct06325748": {"from":"active","to":"recruiting","registry":"RECRUITING","updated":"2026-12-15","primaryCompletion":"2027-12","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-11-03","checked":"2026-12-22"},
  "nct06523673": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-14","primaryCompletion":"2027-09","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-25","checked":"2026-12-22"},
  "nct06959589": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-14","primaryCompletion":"2028-12-31","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07026422": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-17","primaryCompletion":"2027-06-30","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07108114": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-10","primaryCompletion":"2027-05","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-11-03","checked":"2026-12-22"},
  "nct07175636": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-16","primaryCompletion":"2027-09-20","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07357220": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-17","primaryCompletion":"2027-02-28","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07477418": {"from":"planned","to":"recruiting","registry":"ENROLLING_BY_INVITATION","updated":"2026-12-08","primaryCompletion":"2032-12","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07483684": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-15","primaryCompletion":"2027-08","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07619898": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-17","primaryCompletion":"2028-12","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-22","checked":"2026-12-22"},
  "nct07715396": {"from":"planned","to":"withdrawn","registry":"WITHDRAWN","updated":"2026-12-10","primaryCompletion":"2031-10-30","primaryCompletionType":"ESTIMATED","whyStopped":"New evidence from another study changed clinical practice","sourceAsOf":"2026-09-25","checked":"2026-12-22"},
  "nct07743723": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-10","primaryCompletion":"2034-03","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07752550": {"from":"planned","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-11","primaryCompletion":"2028-07-30","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07784985": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-14","primaryCompletion":"2027-07","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-11-03","checked":"2026-12-22"},
  "nct07806773": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-14","primaryCompletion":"2028-06","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-25","checked":"2026-12-22"},
  "nct07824960": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-10","primaryCompletion":"2029-04","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-24","checked":"2026-12-22"},
  "nct07833202": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-14","primaryCompletion":"2029-04","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-09-25","checked":"2026-12-22"},
  "nct07854509": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-08","primaryCompletion":"2027-12-30","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-11-03","checked":"2026-12-22"},
  "nct07874880": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-08","primaryCompletion":"2028-12-31","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-11-03","checked":"2026-12-22"},
  "nct07910942": {"from":"planned","to":"recruiting","registry":"RECRUITING","updated":"2026-12-08","primaryCompletion":"2029-12","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-11-03","checked":"2026-12-22"},
  "sindas": {"from":"completed","to":"withdrawn","registry":"TERMINATED","updated":"2021-02-03","primaryCompletion":"2020-08-30","primaryCompletionType":"ACTUAL","whyStopped":"After interim analysis, IRB recommend termination.","sourceAsOf":"2026-12-19","checked":"2026-12-22"},
  "trak-er": {"from":"recruiting","to":"active","registry":"ACTIVE_NOT_RECRUITING","updated":"2026-12-11","primaryCompletion":"2028-09-01","primaryCompletionType":"ESTIMATED","sourceAsOf":"2026-11-04","checked":"2026-12-22"},
};
