import batch from "../paper-results-fulltext-pool206-access-prostate-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { PROSTATE } from "./metastatic-prostate/situations";

// SHA-256 of the cached PMC JATS before parsing.
// PMC6410951 03a4efe03f423ee3d53a02a5d95d6198ca2cc8446cc4212384a9d65beac555b8
// PMC5941614 04c6ea71c2588b31a300cc15cbf1b3f109c8e53cb497809c4696001de70937bf
// Unger's pooled access estimates belong to the cross-cancer paper. The treatment graph has
// no trial-enrolment endpoint. Drug concentrations and hormone levels also stay on the paper.
// Only rows with an endpointType enter definePool's completeness check.

// https://clinicaltrials.gov/study/NCT01543776 lists PMID 29590007 and both schedules.
// Patient Selection required progressive castration-resistant disease and permitted
// PSA progression alone. These are eligibility bounds, not separate subgroup estimates.
const population = {
  ...PROSTATE, prostateDiseaseState: ["mcrpc", "nmcrpc"], priorArpi: ["not-given"],
} satisfies PoolDesign["population"];
const slice = "metastatic-prostate";
const additions: Record<string, SliceAddition> = {
  [slice]: { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p206-abi-randomised", n: 72, description: "Szmulewitz and colleagues randomised patients with progressive castration-resistant prostate cancer who had not received abiraterone, enzalutamide or similar drugs." },
    { id: "p206-abi-treated", n: 68, containedIn: "p206-abi-randomised", description: "Two patients in each arm withdrew before treatment. The remaining patients received abiraterone with prednisone." },
    { id: "p206-abi-standard", n: 34, containedIn: "p206-abi-treated", description: "Patients who started standard-dose abiraterone fasting with prednisone." },
  ] },
};

const designs = {
  doses: { slice, population, intervention: ["abiraterone", "prednisone"], comparator: ["abiraterone", "prednisone"], comparatorKind: "active",
    regimen: "low-dose-with-low-fat-breakfast-vs-standard-dose-fasting-with-prednisone" },
  standard: { slice, population, intervention: ["abiraterone", "prednisone"], comparator: [], comparatorKind: "none",
    regimen: "standard-dose-fasting-with-prednisone" },
} satisfies Record<string, PoolDesign>;

const limits = {
  primary: "This small open-label study tested a blood marker in castration-resistant disease. It cannot establish equal survival. The appendix detailing the noninferiority margin was unavailable for verification.",
  psa: "A change in prostate-specific antigen (PSA) does not establish how long people live or how they feel. Only patients who started treatment contributed.",
  progression: "The first rise meeting PSA progression criteria or progression on scans counted. Scans were not tracked after PSA progression. The report does not specify the clock start or establish equivalent survival.",
  safety: "The study was small and open label. These counts include events regardless of cause and cannot establish that one schedule was safer.",
  pressure: "The table’s fasting group count and percentage disagree. The counts are shown as printed, without recalculating the percentages.",
  fatal: "The investigators attributed neither death to abiraterone. These events cannot establish a difference in mortality between schedules.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["log", "doses", "psa-response", "primary",
    "In castration-resistant prostate cancer, low-dose abiraterone with a low-fat breakfast met the study’s noninferiority criterion for the change in PSA at 12 weeks. Mean log changes were −1.59 with breakfast and −1.19 with standard dosing while fasting."],
  ["response", "doses", "psa-response", "psa",
    "After 12 weeks, PSA had fallen by at least half in 58% taking low-dose abiraterone with breakfast and 50% taking the standard dose fasting."],
  ["nadir", "doses", "psa-response", "psa",
    "Using each patient’s lowest PSA during treatment, 69% responded on low-dose abiraterone with breakfast and 61% on the standard dose fasting."],
  ["rise", "doses", "psa-response", "psa",
    "At 12 weeks, PSA had risen even at best response in 1 of 34 patients on low-dose abiraterone with breakfast and 3 of 34 on the standard dose fasting."],
  ["pfs", "doses", "progression-free-survival", "progression",
    "Median time to progression by PSA or scans was 8.6 months with both low-dose abiraterone with breakfast and standard-dose abiraterone fasting."],
  ["severe", "doses", "adverse-event", "safety",
    "Grade 3 or higher events occurred in 32.4% on low-dose abiraterone with breakfast and 17.6% on the standard dose fasting. The difference was statistically uncertain."],
  ["fatal", "standard", "adverse-event", "fatal",
    "Two patients taking standard-dose abiraterone fasting died, one from sepsis and one from a small bowel obstruction. Investigators attributed neither death to abiraterone."],
  ["edema", "doses", "adverse-event", "safety", "Neither abiraterone group reported severe fluid retention or swelling."],
  ["potassium", "doses", "adverse-event", "safety", "Severely low potassium occurred in one patient on standard-dose abiraterone fasting and none on low-dose abiraterone with breakfast."],
  ["pressure", "doses", "adverse-event", "safety", "Severe high blood pressure occurred in two patients on low-dose abiraterone with breakfast and none on the standard dose fasting."],
  ["alt", "doses", "adverse-event", "safety", "Neither abiraterone group reported a severe rise in the liver enzyme ALT."],
  ["ast", "doses", "adverse-event", "safety", "Neither abiraterone group reported a severe rise in the liver enzyme AST."],
  ["appetite", "doses", "adverse-event", "safety", "Neither abiraterone group reported severe appetite loss."],
  ["diarrhoea", "doses", "adverse-event", "safety", "Severe diarrhoea occurred in one patient on low-dose abiraterone with breakfast and none on the standard dose fasting."],
  ["fatigue", "doses", "adverse-event", "safety", "Fatigue affected 16 of 34 patients in each abiraterone group."],
  ["pain", "doses", "adverse-event", "safety", "Pain affected 15 of 34 patients on low-dose abiraterone with breakfast and 9 of 34 on the standard dose fasting."],
  ["anaemia", "doses", "adverse-event", "safety", "Anaemia affected 3 of 34 patients on low-dose abiraterone with breakfast and 7 of 34 on the standard dose fasting."],
  ["calcium", "doses", "adverse-event", "safety", "Low calcium affected 5 of 34 patients on low-dose abiraterone with breakfast and 6 of 34 on the standard dose fasting."],
  ["flushes", "doses", "adverse-event", "safety", "Hot flushes affected 2 of 34 patients on low-dose abiraterone with breakfast and 6 of 34 on the standard dose fasting."],
  ["potassium-all", "doses", "adverse-event", "safety", "Low potassium affected 7 of 34 patients on low-dose abiraterone with breakfast and 5 of 34 on the standard dose fasting."],
  ["pressure-all", "doses", "adverse-event", "pressure", "The table lists high blood pressure in 8 of 34 patients on low-dose abiraterone with breakfast and 10 of 34 on the standard dose fasting."],
  ["edema-all", "doses", "adverse-event", "safety", "Fluid retention or swelling affected 4 of 34 patients on low-dose abiraterone with breakfast and 5 of 34 on the standard dose fasting."],
];

export const pool206 = definePool({
  pool: 206, results: batch, additions, designs, limits, readings, prefix: "p206-abi-", complete: true,
});
