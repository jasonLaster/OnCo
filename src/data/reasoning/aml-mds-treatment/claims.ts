import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./bindings";
import { regulatoryClaims } from "./claims-regulatory";
import { absenceClaims } from "./claims-absence";
import {
  fitFlt3, fitFlt3Itd, fitFlt3WildType, fitHighRisk, relapsedFlt3, relapsedKmt2a, relapsedNpm1, remissionNoTransplant, unfit, unfitIdh1,
} from "./situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Record<string, string>;
const line = (id: string, applicability: Notes = {}, overlapNote?: string, inference: Line["inference"] = "randomized-comparison"): Line =>
  ({ result: "aml-" + id, direction: "supports", inference, applicability, overlapNote });
const subgroup = (id: string, notes: Notes = {}) => line(id, notes, undefined, "randomized-subgroup");
const earlier = (id: string, superseded: string, notes: Notes = {}, inference: Line["inference"] = "randomized-comparison") =>
  line(id, { ...notes, superseded }, "Earlier follow-up of the same participants.", inference);
const os = "overall-survival";
const efs = "event-free-survival";
const rfs = "recurrence-free-survival";
const cr = "complete-response";
const ae = "adverse-event";
const timedEndpoints: readonly Endpoint[] = [os, efs, rfs];
const safetyEndpoints: readonly Endpoint[] = [ae, "cardiac-event", "treatment-discontinuation"];
function claim(arm: keyof typeof arms, situation: Situation, endpoint: Endpoint, id: string, statement: string, ...evidence: Line[]): ClaimInput {
  const { comparatorKind: _kind, ...armFields } = arms[arm] as typeof arms[keyof typeof arms] & { comparatorKind?: string };
  return {
    id: "aml-" + id, situation, kind: safetyEndpoints.includes(endpoint) ? "safety" : "effect", statement, ...armFields,
    outcome: timedEndpoints.includes(endpoint) ? { endpoint, timeOrigin: "randomization" } : { endpoint },
    evidence: evidence.length ? evidence : [line(id, {}, undefined, "rate-description")],
  };
}

const imprecise = "The confidence interval includes no difference and allows benefit or harm.";
const sameAnalysis = "A different expression of the same participants' outcome at the same data cut.";
const later = (what: string) => `The ${what} report updates this estimate.`;
// QUAZAR's medians come from the abstract. The registry reports the hazard ratios separately.
const quazarRatio = (endpoint: string, text: string): Line => ({
  direction: "supports", inference: "randomized-comparison",
  quote: { label: "QUAZAR AML-001, ClinicalTrials.gov results, " + endpoint, url: "https://clinicaltrials.gov/api/v2/studies/NCT01757535",
    checkedOn: "2026-12-11", text },
});

export const claims: ClaimInput[] = [
  {
    id: "aml-standard-induction", kind: "practice", situation: { ...fitFlt3WildType, amlOrigin: ["de-novo"] },
    intervention: ["cytarabine-7-3"],
    statement: "The conventional induction arm in PARADIGM used cytarabine with idarubicin or daunorubicin. The protocol also allowed liposomal treatment for secondary or therapy-related disease.",
    evidence: [{ direction: "supports", inference: "rate-description", quote: { label: "PARADIGM, conventional induction arm", checkedOn: "2026-12-11",
      url: "https://clinicaltrials.gov/study/NCT04801797", text: "Induction: cytarabine on days 1-7 and idarubicin (or daunorubicin) on days 1-3 of induction." } }],
  },
  {
    id: "aml-paradigm-limits", kind: "practice", situation: fitFlt3WildType, intervention: arms.paradigm.intervention,
    statement: "The phase II comparison excluded core binding factor fusions, FLT3 mutations and NPM1 mutations in people younger than 60. It does not settle treatment for those groups.",
    evidence: [{ direction: "supports", inference: "rate-description", quote: { label: "PARADIGM, eligibility", checkedOn: "2026-12-11",
      url: "https://pubmed.ncbi.nlm.nih.gov/42685316/", text: "In this multicenter, phase 2 trial, we randomly assigned, in a 1:1 ratio, previously untreated adults with AML who were eligible for induction chemotherapy to receive either azacitidine plus venetoclax or induction chemotherapy. Patients with core binding factor fusions, mutations in the gene encoding FMS-like tyrosine kinase 3 ( FLT3 ), or mutations in the gene encoding nucleophosmin-1 ( NPM1 ; unless the patient was ≥60 years of age) were excluded." } }],
  },
  // ---- VIALE-A: azacitidine with venetoclax for people ineligible for intensive chemotherapy
  claim("vialeA", unfit, os, "viale-a-os",
    "In people with newly diagnosed AML ineligible for intensive chemotherapy, adding venetoclax to azacitidine prolonged overall survival at 43.2 months of follow-up (median 14.7 versus 9.6 months; hazard ratio 0.58, 95% CI 0.47 to 0.72), and the estimated 24-month survival was 37.5% versus 16.9%.",
    line("viale-a-os-hr-2024"), line("viale-a-os-median-2024", {}, sameAnalysis), line("viale-a-os-24m-2024", {}, sameAnalysis),
    earlier("viale-a-os-hr-2020", later("final")), earlier("viale-a-os-median-2020", later("final"))),
  claim("vialeA", unfit, cr, "viale-a-remission",
    "Complete remission occurred in 36.7% with azacitidine and venetoclax and 17.9% with the control regimen, and the composite of complete remission with or without incomplete haematologic recovery in 66.4% and 28.3%.",
    line("viale-a-crc-2020"), line("viale-a-cr-2020", {}, sameAnalysis)),
  claim("vialeA", unfit, ae, "viale-a-safety",
    "Grade 3 or higher febrile neutropenia occurred in 42% with azacitidine and venetoclax and 19% with the control regimen.",
    line("viale-a-febrile-neutropenia-2020", {}, undefined, "rate-description")),

  // ---- AGILE: ivosidenib with azacitidine in IDH1-mutated disease
  claim("agile", unfitIdh1, os, "agile-os",
    "In IDH1-mutated AML ineligible for intensive chemotherapy, ivosidenib with azacitidine prolonged overall survival: median 29.3 versus 7.9 months (hazard ratio 0.42, 95% CI 0.27 to 0.65) in a post hoc long-term analysis, against 24.0 versus 7.9 months (hazard ratio 0.44, 95% CI 0.27 to 0.73) at the primary report.",
    line("agile-os-hr-2025", { analysis: "The long-term analysis was post hoc and counts a slightly different group of randomised patients from the primary report." }),
    line("agile-os-median-2025", { analysis: "The long-term analysis was post hoc." }, sameAnalysis),
    earlier("agile-os-hr-2022", later("long-term")), earlier("agile-os-median-2022", later("long-term"))),
  claim("agile", unfitIdh1, efs, "agile-efs",
    "Event-free survival, the primary endpoint, was longer with ivosidenib and azacitidine than with placebo and azacitidine (hazard ratio 0.33, 95% CI 0.16 to 0.69), and the estimated probability of remaining event-free at 12 months was 37% versus 12%.",
    line("agile-efs-hr-2022"), line("agile-efs-12m-2022", {}, sameAnalysis)),
  claim("agile", unfitIdh1, ae, "agile-safety",
    "Grade 3 or higher febrile neutropenia occurred in 28% with ivosidenib and azacitidine and 34% with placebo and azacitidine, and neutropenia in 27% and 16%; differentiation syndrome of any grade occurred in 14% and 8%.",
    line("agile-neutropenia-2022", {}, undefined, "rate-description"), line("agile-febrile-neutropenia-2022", {}, sameAnalysis, "rate-description"),
    line("agile-differentiation-syndrome-2022", {}, sameAnalysis, "rate-description")),

  // ---- VIALE-C: venetoclax with low-dose cytarabine. The planned primary analysis did not reach significance.
  claim("vialeC", unfit, os, "viale-c-os",
    "In the planned primary analysis, adding venetoclax to low-dose cytarabine did not significantly prolong overall survival (hazard ratio 0.75, 95% CI 0.52 to 1.07; median 7.2 versus 4.1 months). An analysis with 6 more months of follow-up, reported as unplanned, found a hazard ratio of 0.70 with a 95% CI of 0.50 to 0.99.",
    line("viale-c-os-hr-2020", { imprecise }), line("viale-c-os-median-2020", {}, sameAnalysis),
    line("viale-c-os-hr-2021", { analysis: "This is the additional follow-up analysis, which the primary report calls unplanned." }, "The longer follow-up of the same participants; its abstract states that the primary analysis did not meet its primary endpoint."),
    line("viale-c-os-hr-2020-unplanned", { analysis: "The primary report calls this analysis unplanned." }, "The same additional follow-up as the later report, which prints the upper limit of the interval differently.")),
  claim("vialeC", unfit, efs, "viale-c-efs",
    "At the additional follow-up analysis, median event-free survival was 4.9 versus 2.1 months with venetoclax plus low-dose cytarabine against low-dose cytarabine (hazard ratio 0.61, 95% CI 0.44 to 0.84).",
    line("viale-c-efs-hr-2021", { analysis: "A secondary endpoint at the additional follow-up analysis, which the primary report calls unplanned." })),
  claim("vialeC", unfit, cr, "viale-c-remission",
    "Complete remission with or without incomplete blood count recovery occurred in 48.3% with venetoclax plus low-dose cytarabine and 13.2% with low-dose cytarabine at the additional follow-up analysis, against 48% and 13% at the primary analysis.",
    line("viale-c-crc-2021"), line("viale-c-crc-2020", {}, "The primary analysis of the same participants, printed to the nearest whole per cent.")),
  claim("vialeC", unfit, ae, "viale-c-safety",
    "In VIALE-C, grade 3 or higher neutropenia occurred in 47% with venetoclax plus low-dose cytarabine versus 16% with low-dose cytarabine alone, and febrile neutropenia in 32% versus 29%.",
    line("viale-c-neutropenia-2020", {}, undefined, "rate-description")),

  // ---- RATIFY: midostaurin with chemotherapy in FLT3-mutated disease
  claim("ratify", fitFlt3, os, "ratify-os",
    "Adding midostaurin to standard chemotherapy prolonged overall survival in newly diagnosed FLT3-mutated AML (hazard ratio for death 0.78; one-sided P = 0.009).",
    line("ratify-os-hr-2017")),
  claim("ratify", fitFlt3, efs, "ratify-efs",
    "In RATIFY (CALGB 10603) for newly diagnosed FLT3-mutated AML, adding midostaurin to chemotherapy prolonged event-free survival versus placebo (hazard ratio 0.78, one-sided P = 0.002).",
    line("ratify-efs-hr-2017", {}, sameAnalysis)),
  claim("ratify", fitFlt3, os, "ratify-subtypes",
    "The benefit of midostaurin was consistent across all FLT3 subtypes, in the primary analysis and in one that censored transplanted patients.",
    subgroup("ratify-flt3-subtypes-2017")),
  claim("ratify", fitFlt3, ae, "ratify-safety",
    "In RATIFY (CALGB 10603) for newly diagnosed FLT3-mutated AML, the rate of severe adverse events was similar between midostaurin plus chemotherapy and placebo plus chemotherapy; exact rates were not printed.",
    line("ratify-severe-ae-2017", {}, undefined, "rate-description")),

  // ---- QuANTUM-First: quizartinib with chemotherapy in FLT3-ITD disease
  claim("quantum", fitFlt3Itd, os, "quantum-first-os",
    "Adding quizartinib to chemotherapy prolonged overall survival in newly diagnosed FLT3-ITD-positive AML (median 31.9 versus 15.1 months; hazard ratio 0.78, 95% CI 0.62 to 0.98).",
    line("quantum-first-os-hr-2023"), line("quantum-first-os-median-2023", {}, sameAnalysis)),
  claim("quantum", fitFlt3Itd, ae, "quantum-first-safety",
    "Grade 3 or higher adverse events occurred in 244 of 265 patients (92%) given quizartinib and 240 of 268 (90%) given placebo.",
    line("quantum-first-grade3-ae-2023", {}, undefined, "rate-description")),

  // ---- CPX-351 Study 301: liposomal daunorubicin and cytarabine in high-risk or secondary disease
  claim("cpx", fitHighRisk, os, "cpx-351-os",
    "In newly diagnosed high-risk or secondary AML, CPX-351 prolonged overall survival compared with 7+3 after five years of follow-up (median 9.33 versus 5.95 months; hazard ratio 0.70, 95% CI 0.55 to 0.91), and 5-year survival was 18% versus 8%.",
    line("cpx-351-os-hr-2021"), line("cpx-351-os-median-2021", {}, sameAnalysis), line("cpx-351-os-5y-2021", {}, sameAnalysis),
    earlier("cpx-351-os-hr-2018", later("five-year")), earlier("cpx-351-os-median-2018", later("five-year"))),
  claim("cpx", fitHighRisk, cr, "cpx-351-remission",
    "The overall remission rate was higher with CPX-351 than with 7+3 (47.7% versus 33.3%).",
    line("cpx-351-remission-2018")),
  claim("cpx", fitHighRisk, ae, "cpx-351-safety",
    "Early mortality with CPX-351 and 7+3 was 5.9% and 10.6% through day 30, and 13.7% and 21.2% through day 60, differences that were not statistically significant.",
    line("cpx-351-early-mortality-30d-2018", {}, undefined, "rate-description"), line("cpx-351-early-mortality-60d-2018", {}, sameAnalysis, "rate-description")),

  // ---- QUAZAR AML-001: oral azacitidine maintenance in first remission
  claim("quazar", remissionNoTransplant, os, "quazar-os",
    "In first remission after intensive chemotherapy, in people who were not candidates for transplantation, oral azacitidine maintenance prolonged median overall survival from randomisation to 24.7 months, against 14.8 months with placebo. The registry reports a hazard ratio of 0.69 (95% confidence interval 0.55 to 0.86).",
    line("quazar-os-median-2020"), quazarRatio("overall survival", '"paramType":"Hazard Ratio (HR)","paramValue":"0.69","ciPctValue":"95","ciNumSides":"TWO_SIDED","ciLowerLimit":"0.55","ciUpperLimit":"0.86"')),
  claim("quazar", remissionNoTransplant, rfs, "quazar-rfs",
    "Median relapse-free survival was 10.2 months with oral azacitidine maintenance and 4.8 months with placebo. The registry reports a hazard ratio of 0.65 (95% confidence interval 0.52 to 0.80).",
    line("quazar-rfs-median-2020", {}, sameAnalysis), quazarRatio("relapse-free survival", '"paramType":"Hazard Ratio (HR)","paramValue":"0.65","ciPctValue":"95","ciNumSides":"TWO_SIDED","ciLowerLimit":"0.52","ciUpperLimit":"0.80"')),
  claim("quazar", remissionNoTransplant, ae, "quazar-safety",
    "Grade 3 or 4 neutropenia occurred in 41% with oral azacitidine maintenance and 24% with placebo.",
    line("quazar-neutropenia-2020", {}, undefined, "rate-description")),

  // ---- ADMIRAL: gilteritinib in relapsed or refractory FLT3-mutated disease
  claim("admiral", relapsedFlt3, os, "admiral-os",
    "In relapsed or refractory FLT3-mutated AML, gilteritinib prolonged overall survival compared with salvage chemotherapy (median 9.3 versus 5.6 months; hazard ratio for death 0.64, 95% CI 0.49 to 0.83).",
    line("admiral-os-hr-2019"), line("admiral-os-median-2019", {}, sameAnalysis)),
  claim("admiral", relapsedFlt3, cr, "admiral-remission",
    "Complete remission with full or partial haematologic recovery occurred in 34.0% with gilteritinib and 15.3% with salvage chemotherapy.",
    line("admiral-crh-2019")),
  claim("admiral", relapsedFlt3, efs, "admiral-efs",
    "Median event-free survival was 2.8 months with gilteritinib and 0.7 months with salvage chemotherapy, and the hazard ratio of 0.79 had a 95% CI of 0.58 to 1.09, which includes no difference.",
    line("admiral-efs-hr-2019", { imprecise })),
  claim("admiral", relapsedFlt3, ae, "admiral-safety",
    "In an analysis adjusted for therapy duration, adverse events of grade 3 or higher were less frequent with gilteritinib than with salvage chemotherapy, and the most common in the gilteritinib group was febrile neutropenia (45.9%).",
    line("admiral-grade3-ae-adjusted-2019", {}, undefined, "rate-description"), line("admiral-febrile-neutropenia-2019", {}, sameAnalysis, "rate-description")),

  // ---- AUGMENT-101: revumenib, single arm
  {
    id: "aml-augment-kmt2ar", kind: "rate", situation: relapsedKmt2a, intervention: arms.revumenib.intervention, comparator: [],
    statement: "In 57 evaluable patients with relapsed or refractory KMT2A-rearranged acute leukaemia given revumenib, the rate of complete remission or complete remission with partial haematologic recovery was 22.8% (95% CI 12.7 to 35.8), above the null hypothesis of 10%, and the overall response rate was 63.2%, in a group with no comparator.",
    outcome: { endpoint: cr },
    evidence: [
      line("augment-kmt2ar-crh-2025", {}, undefined, "single-arm"),
      line("augment-kmt2ar-orr-2025", { endpoint: "Overall response is a broader endpoint, reported with the same group." }, sameAnalysis, "single-arm"),
      line("augment-kmt2ar-mrd-2025", { endpoint: "Absence of detectable residual disease among responders is a different endpoint, reported with the same group." }, sameAnalysis, "single-arm"),
    ],
  },
  {
    id: "aml-augment-kmt2ar-safety", kind: "safety", situation: relapsedKmt2a, intervention: arms.revumenib.intervention, comparator: [],
    statement: "Among patients with KMT2A-rearranged acute leukaemia treated with revumenib, grade 3 or higher differentiation syndrome occurred in 16.0% and grade 3 or higher QTc prolongation in 13.8%.",
    outcome: { endpoint: ae },
    evidence: [
      line("augment-kmt2ar-differentiation-syndrome-2025", {}, undefined, "rate-description"),
      line("augment-kmt2ar-qtc-2025", { endpoint: "QTc prolongation is a cardiac event within the adverse events, reported with the same group." }, sameAnalysis, "rate-description"),
    ],
  },
  {
    id: "aml-augment-npm1", kind: "rate", situation: relapsedNpm1, intervention: arms.revumenib.intervention, comparator: [],
    statement: "In adults with relapsed or refractory NPM1-mutated AML given revumenib, the rate of complete remission or complete remission with partial haematologic recovery was 23.4% (1-sided P = .0014) and the overall response rate was 46.9%, with a median duration of complete remission or complete remission with partial haematologic recovery of 4.7 months, in a group with no comparator.",
    outcome: { endpoint: cr },
    evidence: [
      line("augment-npm1-crh-2025", {}, undefined, "single-arm"),
      line("augment-npm1-orr-2025", { endpoint: "Overall response is a broader endpoint, reported with the same group." }, sameAnalysis, "single-arm"),
      line("augment-npm1-duration-2025", {}, sameAnalysis, "single-arm"),
    ],
  },
  {
    id: "aml-augment-npm1-safety", kind: "safety", situation: relapsedNpm1, intervention: arms.revumenib.intervention, comparator: [],
    statement: "Treatment-related adverse events led to discontinuation of revumenib in 4 patients (4.8%) with relapsed or refractory NPM1-mutated AML.",
    outcome: { endpoint: "treatment-discontinuation" },
    evidence: [line("augment-npm1-discontinuation-2025", {}, undefined, "rate-description")],
  },

  // ---- PARADIGM: azacitidine with venetoclax against induction chemotherapy in fit adults
  claim("paradigm", fitFlt3WildType, efs, "paradigm-efs",
    "In adults eligible for induction chemotherapy and without FLT3 mutations, azacitidine with venetoclax prolonged event-free survival compared with induction chemotherapy (median 14.5 versus 6.2 months; hazard ratio 0.57, 95% CI 0.39 to 0.84).",
    line("paradigm-efs-hr-2026"), line("paradigm-efs-median-2026", {}, sameAnalysis)),
  claim("paradigm", fitFlt3WildType, ae, "paradigm-safety",
    "Grade 3 or higher infection occurred in 28% with azacitidine and venetoclax and 41% with induction chemotherapy, and grade 3 or higher haemorrhage in 2% and 12%.",
    line("paradigm-infection-2026", {}, undefined, "rate-description"), line("paradigm-hemorrhage-2026", {}, sameAnalysis, "rate-description")),

  ...absenceClaims,
  ...regulatoryClaims,
];
