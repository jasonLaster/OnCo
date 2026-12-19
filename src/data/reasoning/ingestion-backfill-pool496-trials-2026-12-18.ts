import batch from "../paper-results-fulltext-pool496-trials-2026-12-18.json";
import { definePool, type PoolDesign, type PoolRow, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "rcc-treatment": {
    cohorts: [
      { id: "p496-renal", trial: "nct04523272", description: "ETER100 participants who received study treatment", n: 527 },
      { id: "p496-combo", containedIn: "p496-renal", description: "Benmelstobart plus anlotinib recipients", n: 264 },
      { id: "p496-creatinine", containedIn: "p496-combo", description: "Raised serum creatinine on combination therapy", n: 100 },
      { id: "p496-protein", containedIn: "p496-combo", description: "Proteinuria on combination therapy", n: 169 },
      { id: "p496-ckd-mild", containedIn: "p496-renal", description: "Mild kidney disease before and after treatment", n: 376 },
      { id: "p496-ckd-worse", containedIn: "p496-renal", description: "Mild kidney disease becoming moderate or worse", n: 32 },
      { id: "p496-ckd-improved", containedIn: "p496-renal", description: "Moderate or worse kidney disease becoming mild", n: 40 },
      { id: "p496-ckd-persistent", containedIn: "p496-renal", description: "Moderate or worse kidney disease before and after treatment", n: 79 },
    ], bindings: [], claims: [], defeaters: [],
  },
  "cll-treatment": {
    cohorts: [
      { id: "p496-cll", trial: "nct04578613", description: "Li and colleagues, first-line orelabrutinib trial, all randomised patients", n: 192 },
      { id: "p496-cll-safe", containedIn: "p496-cll", description: "Participants who started treatment", n: 189 },
      { id: "p496-responders", containedIn: "p496-cll", description: "Participants with a response by independent review" },
      { id: "p496-qol", containedIn: "p496-cll", description: "Participants with baseline and follow-up questionnaires" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "metastatic-prostate": {
    cohorts: [
      { id: "p496-chai", trial: "enzamet", containedIn: "enzamet-itt", description: "ENZAMET external validation with usable diagnostic slides and clinical data", n: 684 },
      { id: "p496-intensification", containedIn: "p496-chai", description: "Enzalutamide recipients with or without docetaxel in the weighted analysis" },
      { id: "p496-chai-favourable", containedIn: "p496-intensification", description: "Favourable CHAI group in the docetaxel comparison" },
      { id: "p496-chai-unfavourable", containedIn: "p496-intensification", description: "Unfavourable CHAI group in the docetaxel comparison" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "nasopharyngeal-carcinoma": {
    cohorts: [
      { id: "p496-npc", trial: "nct03015727", description: "Jin and colleagues, patients randomised after a complete or partial response to induction chemotherapy", n: 220 },
    ], bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const kidney = { slice: "rcc-treatment", population: { cancer: "rcc", rccHistology: ["clear-cell"], phase: ["metastatic-first-line"] } } as const;
const prostate = { slice: "metastatic-prostate", population: { cancer: "prostate", prostateDiseaseState: ["mhspc"] } } as const;
const observed = (id: string) => ({ kind: "observation", id } as const);
const exposure = (id: string, ref: string) => ({
  ...kidney, intervention: [observed(id)], comparator: [observed(ref)], comparatorKind: "observation",
} as const);
const combination = { ...kidney, intervention: ["benmelstobart", "anlotinib"], comparator: [], comparatorKind: "none" } as const;
const rt = { kind: "radiotherapy", id: "definitive-radiotherapy" } as const;
const hormone = { kind: "strategy", id: "androgen-deprivation" } as const;

const designs = {
  renal: { ...combination, comparator: ["sunitinib"], comparatorKind: "active" },
  creatinine: combination,
  protein: combination,
  nephrectomy: exposure("prior-nephrectomy", "no-prior-nephrectomy"),
  egfr: exposure("egfr-at-least-90", "egfr-below-90"),
  creatinineRisk: exposure("raised-creatinine", "no-creatinine-rise"),
  proteinRisk: exposure("proteinuria", "no-proteinuria"),
  cll: {
    slice: "cll-treatment", population: { cancer: "cll", cllLine: ["first-line"], cllFitness: ["older-or-comorbid"], cllTp53Status: ["intact"] },
    intervention: ["orelabrutinib"], comparator: ["chlorambucil", "rituximab"], comparatorKind: "active",
  },
  chai: { ...prostate, intervention: [observed("chai-unfavourable")], comparator: [observed("chai-favourable")], comparatorKind: "observation" },
  intensification: { ...prostate, intervention: [hormone, "enzalutamide", "docetaxel"], comparator: [hormone, "enzalutamide"], comparatorKind: "active" },
  npc: { slice: "nasopharyngeal-carcinoma", population: { cancer: "nasopharyngeal", npcSetting: ["other"] }, intervention: [rt], comparator: [rt, "cisplatin"], comparatorKind: "active" },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  renal: "This post hoc analysis included only treated participants. A non-significant test cannot establish equal kidney risks.",
  factor: "This post hoc comparison within the combination arm cannot show that the baseline feature caused the kidney change.",
  case: "These proportions concern only people who developed the kidney change on combination treatment.",
  renalPrognosis: "Kidney changes arose during treatment. Longer survival could give more time for a change to appear. The report does not state when follow-up began.",
  cll: "This planned interim analysis included both chronic lymphocytic leukaemia and small lymphocytic lymphoma in older adults or those with other illnesses. The trial excluded people with specified high-risk genetic changes.",
  immature: "Only a small number of deaths had occurred at this interim analysis. Longer follow-up is needed to assess overall survival.",
  response: "Response was a secondary outcome. The orelabrutinib response counts and percentages in the table disagree, and the protocol counted partial responses with lymphocytosis in that arm.",
  cllSafety: "Only treated patients entered the safety analysis. Orelabrutinib continued while the comparison treatment had a fixed duration.",
  qol: "This exploratory comparison was one of many visits. The groups had similar changes at most other visits.",
  chai: "This post hoc analysis required suitable slides. The score separated risk groups, but initially overestimated absolute risk in the validation cohort.",
  intensification: "This post hoc comparison was exploratory. Patients and doctors chose whether to add docetaxel, so differences between groups could account for the association even after weighting.",
  npc: "The trial stopped at half its planned enrolment. The exploratory comparison cannot establish non-inferiority. Only people who responded to induction entered the trial.",
  npcSafety: "This open-label trial closed early. The authors compared many side effects among patients whose cancer had responded to induction chemotherapy.",
};

const claimKind = (r: PoolRow): "safety" | "prognosis" | "rate" | "effect" => {
  if (r.endpointType === "safety") return "safety";
  if (r.groupBasis === "measured-characteristic" || r.groupBasis === "observed-outcome") return "prognosis";
  // ENZAMET randomised the hormone treatment. Docetaxel use was a separate choice.
  if (r.groupBasis === "received-treatment" || r.cohort === "p496-qol") return "rate";
  return "effect";
};

export const pool496 = definePool({
  pool: 496, results: batch, additions, designs, limits,
  rules: {
    kind: claimKind,
    inference: r => {
      if (r.groupBasis === "single-group") return "rate-description";
      if (r.groupBasis === "received-treatment") return "observational-comparison";
      if (r.groupBasis === "measured-characteristic" || r.groupBasis === "observed-outcome") return "prognostic-association";
      return r.endpointType === "safety" ? "rate-description" : "randomized-comparison";
    },
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no control group for this analysis." },
    applicability(r) {
      const notes: Record<string, string> = {};
      if (r.analysis === "post-hoc" || r.analysis === "exploratory") {
        if (r.id.startsWith("42387482-")) notes.analysis = "Post hoc kidney analysis of treated participants with locally advanced or metastatic disease.";
        if (r.id.startsWith("42402625-")) notes.analysis = "Exploratory comparison at one of many questionnaire visits.";
        if (r.id.startsWith("42418739-")) notes.analysis = "Post hoc study of participants with evaluable slides.";
        if (r.id.startsWith("42436536-")) notes.analysis = "Early closure made the comparison exploratory. All participants had responded to induction.";
      }
      if (r.analysis === "interim" || r.maturity?.final === false) {
        notes.immature = r.id.startsWith("42402625-os") ? "Few deaths had occurred." : "These are interim estimates.";
      }
      if (r.subgroup) notes.subgroup = "Exploratory comparison within a biomarker group.";
      if (claimKind(r) === "effect" && r.kind === "relative-effect" && r.confidenceInterval
          && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
        notes.imprecise = "The interval crosses no effect.";
      }
      return notes;
    },
  },
  readings: [
    ["42387482-creatinine", "renal", "adverse-event", "renal", "In ETER100 for advanced kidney cancer, serum creatinine elevation occurred in 100 of 264 people receiving first-line benmelstobart plus anlotinib and 120 of 263 receiving sunitinib."],
    ["42387482-protein", "renal", "adverse-event", "renal", "In ETER100 for advanced kidney cancer, proteinuria occurred in 169 of 264 people receiving first-line benmelstobart plus anlotinib and 156 of 263 receiving sunitinib."],
    ["42387482-clearance-relative", "renal", "adverse-event", "renal", "In ETER100 for advanced kidney cancer, the percentage decline in creatinine clearance showed no clear difference between first-line benmelstobart plus anlotinib and sunitinib (p = 0.2546)."],
    ["42387482-clearance-absolute", "renal", "adverse-event", "renal", "In ETER100 for advanced kidney cancer, the absolute decline in creatinine clearance showed no clear difference between first-line benmelstobart plus anlotinib and sunitinib (p = 0.7343)."],
    ["42387482-creatinine-nephrectomy-adjusted", "nephrectomy", "adverse-event", "factor", "In ETER100 for advanced kidney cancer on first-line benmelstobart plus anlotinib, the adjusted odds ratio for serum creatinine elevation with prior kidney removal versus no removal was 2.22 (95% CI 1.15 to 4.29)."],
    ["42387482-creatinine-egfr-adjusted", "egfr", "adverse-event", "factor", "In ETER100 for advanced kidney cancer on first-line benmelstobart plus anlotinib, the adjusted odds ratio for serum creatinine elevation with baseline estimated filtration rate at least 90 versus below 90 mL/min/1.73 m² was 0.41 (95% CI 0.2 to 0.85)."],
    ["42387482-protein-nephrectomy-adjusted", "nephrectomy", "adverse-event", "factor", "In ETER100 for advanced kidney cancer on first-line benmelstobart plus anlotinib, the adjusted odds ratio for proteinuria with prior kidney removal versus no removal was 0.99 (95% CI 0.53 to 1.86)."],
    ["42387482-protein-egfr-adjusted", "egfr", "adverse-event", "factor", "In ETER100 for advanced kidney cancer on first-line benmelstobart plus anlotinib, the adjusted odds ratio for proteinuria with baseline estimated filtration rate at least 90 versus below 90 mL/min/1.73 m² was 0.74 (95% CI 0.39 to 1.41)."],
    ["42387482-creatinine-severe", "creatinine", "adverse-event", "case", "In ETER100 for advanced kidney cancer, 5 of 100 patients who developed serum creatinine elevation on benmelstobart plus anlotinib had grade three changes."],
    ["42387482-creatinine-normal", "creatinine", "adverse-event", "case", "In ETER100 for advanced kidney cancer, 64 of 100 people with serum creatinine elevation on benmelstobart plus anlotinib returned to normal by January 2024."],
    ["42387482-creatinine-stop", "creatinine", "treatment-discontinuation", "case", "In ETER100 for advanced kidney cancer, none of the 100 patients with a creatinine rise on benmelstobart plus anlotinib stopped treatment permanently because of it."],
    ["42387482-protein-severe", "protein", "adverse-event", "case", "In ETER100 for advanced kidney cancer, 23 of 169 patients who developed proteinuria on benmelstobart plus anlotinib had grade three changes."],
    ["42387482-protein-normal", "protein", "adverse-event", "case", "In ETER100 for advanced kidney cancer, 77 of 169 people with proteinuria on benmelstobart plus anlotinib returned to normal by January 2024."],
    ["42387482-protein-benmelstobart-stop", "protein", "treatment-discontinuation", "case", "In ETER100 for advanced kidney cancer, 3 of 169 patients who developed proteinuria on benmelstobart plus anlotinib stopped benmelstobart permanently because of it."],
    ["42387482-protein-anlotinib-stop", "protein", "treatment-discontinuation", "case", "In ETER100 for advanced kidney cancer, 4 of 169 patients who developed proteinuria on benmelstobart plus anlotinib stopped anlotinib permanently because of it."],
    ["42387482-creatinine-adjusted-pfs", "creatinineRisk", "progression-free-survival", "renalPrognosis", "In ETER100 for advanced kidney cancer on benmelstobart plus anlotinib, the adjusted hazard ratio for progression or death with versus without serum creatinine elevation was 0.84 (95% CI 0.58 to 1.22)."],
    ["42387482-creatinine-adjusted-os", "creatinineRisk", "overall-survival", "renalPrognosis", "In ETER100 for advanced kidney cancer on benmelstobart plus anlotinib, the adjusted hazard ratio for death with versus without serum creatinine elevation was 0.57 (95% CI 0.33 to 1)."],
    ["42387482-protein-adjusted-pfs", "proteinRisk", "progression-free-survival", "renalPrognosis", "In ETER100 for advanced kidney cancer on benmelstobart plus anlotinib, the adjusted hazard ratio for progression or death with versus without proteinuria was 0.9 (95% CI 0.62 to 1.31)."],
    ["42387482-protein-adjusted-os", "proteinRisk", "overall-survival", "renalPrognosis", "In ETER100 for advanced kidney cancer on benmelstobart plus anlotinib, the adjusted hazard ratio for death with versus without proteinuria was 0.67 (95% CI 0.4 to 1.11)."],
    ["42402625-pfs", "cll", "progression-free-survival", "cll", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, the hazard ratio for progression or death was 0.32 (95% CI 0.18 to 0.58) after 55 events."],
    ["42402625-pfs-median", "cll", "progression-free-survival", "cll", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, median progression-free survival was not reached with orelabrutinib and was 19.4 months with the combination among 192 participants."],
    ["42402625-os", "cll", "overall-survival", "immature", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, the hazard ratio for death was 0.45 (95% CI 0.16 to 1.31) after 16 events."],
    ["42402625-os-median", "cll", "overall-survival", "immature", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, neither arm reached median overall survival after 16 deaths among 192 participants."],
    ["42402625-pfs-12", "cll", "progression-free-survival", "cll", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, independently assessed progression-free survival at 12 months was 93.1% of 91 versus 76.1% of 101 by Kaplan-Meier estimation."],
    ["42402625-pfs-24", "cll", "progression-free-survival", "cll", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, independently assessed progression-free survival at 24 months was 81.6% of 91 versus 48.4% of 101 by Kaplan-Meier estimation."],
    ["42402625-os-1", "cll", "overall-survival", "immature", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, overall survival at 1 year was 96.7% of 91 versus 96.9% of 101 by Kaplan-Meier estimation."],
    ["42402625-os-2", "cll", "overall-survival", "immature", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, overall survival at 2 years was 95.1% of 91 versus 83.3% of 101 by Kaplan-Meier estimation."],
    ["42402625-os-3", "cll", "overall-survival", "immature", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, overall survival at 3 years was 92.1% of 91 versus 78.7% of 101 by Kaplan-Meier estimation."],
    ["42402625-response", "cll", "objective-response", "response", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, independent reviewers reported responses in 90.1% of 91 versus 79.2% of 101 participants."],
    ["42402625-response-or", "cll", "objective-response", "response", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, the odds ratio for response by independent review was 2.41 (95% CI 1.03 to 5.65)."],
    ["42402625-complete0", "cll", "complete-response", "response", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, independent review assessment found complete responses in 2 of 91 versus 4 of 101 participants."],
    ["42402625-complete1", "cll", "complete-response", "response", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, investigator assessment found complete responses in 3 of 91 versus 4 of 101 participants."],
    ["42402625-all-emergent", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-emergent adverse events occurred in 90 of 91 versus 96 of 98 treated participants."],
    ["42402625-all-related", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-related adverse events occurred in 82 of 91 versus 89 of 98 treated participants."],
    ["42402625-severe-emergent", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-emergent grade 3 or worse adverse events by CTCAE occurred in 53 of 91 versus 68 of 98 treated participants."],
    ["42402625-severe-related", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-related grade 3 or worse adverse events by CTCAE occurred in 32 of 91 versus 59 of 98 treated participants."],
    ["42402625-iwcll-emergent", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-emergent grade 3 or worse adverse events by iwCLL criteria occurred in 14 of 91 versus 33 of 98 treated participants."],
    ["42402625-iwcll-related", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-related grade 3 or worse adverse events by iwCLL criteria occurred in 13 of 91 versus 33 of 98 treated participants."],
    ["42402625-serious-emergent", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-emergent serious adverse events occurred in 43 of 91 versus 23 of 98 treated participants."],
    ["42402625-serious-related", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-related serious adverse events occurred in 17 of 91 versus 13 of 98 treated participants."],
    ["42402625-interest-emergent", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-emergent events of special interest occurred in 32 of 91 versus 21 of 98 treated participants."],
    ["42402625-interest-related", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-related events of special interest occurred in 17 of 91 versus 10 of 98 treated participants."],
    ["42402625-stopped-emergent", "cll", "treatment-discontinuation", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-emergent adverse events leading to treatment discontinuation occurred in 5 of 91 versus 7 of 98 treated participants."],
    ["42402625-stopped-related", "cll", "treatment-discontinuation", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-related adverse events leading to treatment discontinuation occurred in 1 of 91 versus 6 of 98 treated participants."],
    ["42402625-fatal-emergent", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-emergent adverse events leading to death occurred in 5 of 91 versus 1 of 98 treated participants."],
    ["42402625-fatal-related", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, treatment-related adverse events leading to death occurred in 1 of 91 versus 0 of 98 treated participants."],
    ["42402625-infection", "cll", "adverse-event", "cllSafety", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, grade 3 or worse infections affected 34.1% of 91 versus 21.4% of 98 treated patients."],
    ["42402625-global", "cll", "quality-of-life", "qol", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, the difference in change from baseline on the EORTC QLQ-C30 global health status score at cycle 37 was 15.4 points (95% CI 0.4 to 30.4)."],
    ["42402625-vas", "cll", "quality-of-life", "qol", "In Li and colleagues’ trial of first-line orelabrutinib versus chlorambucil and rituximab for CLL or small lymphocytic lymphoma, the difference in change from baseline on the EQ-5D-3L visual analogue scale at cycle 37 was 11.3 points (95% CI 1.5 to 21.1)."],
    ["42418739-os", "chai", "overall-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the hazard ratio for death for unfavourable versus favourable CHAI scores was 2.6 (95% CI 2 to 3.4)."],
    ["42418739-os-five", "chai", "overall-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, five-year overall survival was 39% among 125 people with unfavourable CHAI scores and 69% among 559 with favourable scores."],
    ["42418739-adjusted-os", "chai", "overall-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the adjusted hazard ratio for death from randomisation for unfavourable versus favourable CHAI scores was 2.34 (95% CI 1.7 to 3.23)."],
    ["42418739-sensitivity-os", "chai", "overall-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the adjusted hazard ratio for death from sample collection for unfavourable versus favourable CHAI scores was 2.61 (95% CI 1.84 to 3.7)."],
    ["42418739-pfs", "chai", "progression-free-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the hazard ratio for progression or death for unfavourable versus favourable CHAI scores was 2.2 (95% CI 1.7 to 2.7)."],
    ["42418739-pfs-five", "chai", "progression-free-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, five-year progression-free survival was 24% among 125 people with unfavourable CHAI scores and 49% among 559 with favourable scores."],
    ["42418739-adjusted-pfs", "chai", "progression-free-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the adjusted hazard ratio for progression or death from randomisation for unfavourable versus favourable CHAI scores was 2.17 (95% CI 1.64 to 2.86)."],
    ["42418739-sensitivity-pfs", "chai", "progression-free-survival", "chai", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the adjusted hazard ratio for progression or death from sample collection for unfavourable versus favourable CHAI scores was 2.31 (95% CI 1.72 to 3.1)."],
    ["42418739-docetaxel-all-os", "intensification", "overall-survival", "intensification", "In the non-randomised docetaxel comparison in the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the overall hazard ratio for death was 1.11 (95% CI 0.7 to 1.7) with versus without docetaxel alongside enzalutamide and hormone therapy."],
    ["42418739-docetaxel-favourable-os", "intensification", "overall-survival", "intensification", "In the non-randomised docetaxel comparison in the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the hazard ratio for death with favourable CHAI scores was 1.51 (95% CI 0.9 to 2.6) with versus without docetaxel alongside enzalutamide and hormone therapy."],
    ["42418739-docetaxel-unfavourable-os", "intensification", "overall-survival", "intensification", "In the non-randomised docetaxel comparison in the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the hazard ratio for death with unfavourable CHAI scores was 0.45 (95% CI 0.2 to 1) with versus without docetaxel alongside enzalutamide and hormone therapy."],
    ["42418739-interaction-os-complete", "intensification", "overall-survival", "intensification", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the association between adding docetaxel to enzalutamide and hormone therapy and overall survival varied by CHAI group (complete cases, interaction p = 0.003)."],
    ["42418739-interaction-os-imputed", "intensification", "overall-survival", "intensification", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the association between adding docetaxel to enzalutamide and hormone therapy and overall survival varied by CHAI group (multiple imputation, interaction p = 0.04)."],
    ["42418739-docetaxel-all-pfs", "intensification", "progression-free-survival", "intensification", "In the non-randomised docetaxel comparison in the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the overall hazard ratio for progression or death was 1.12 (95% CI 0.7 to 1.7) with versus without docetaxel alongside enzalutamide and hormone therapy."],
    ["42418739-docetaxel-favourable-pfs", "intensification", "progression-free-survival", "intensification", "In the non-randomised docetaxel comparison in the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the hazard ratio for progression or death with favourable CHAI scores was 1.53 (95% CI 0.9 to 2.5) with versus without docetaxel alongside enzalutamide and hormone therapy."],
    ["42418739-docetaxel-unfavourable-pfs", "intensification", "progression-free-survival", "intensification", "In the non-randomised docetaxel comparison in the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the hazard ratio for progression or death with unfavourable CHAI scores was 0.42 (95% CI 0.2 to 0.8) with versus without docetaxel alongside enzalutamide and hormone therapy."],
    ["42418739-interaction-pfs-complete", "intensification", "progression-free-survival", "intensification", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the association between adding docetaxel to enzalutamide and hormone therapy and progression-free survival varied by CHAI group (complete cases, interaction p < 0.001)."],
    ["42418739-interaction-pfs-imputed", "intensification", "progression-free-survival", "intensification", "In the ENZAMET tissue study of metastatic hormone-sensitive prostate cancer, the association between adding docetaxel to enzalutamide and hormone therapy and progression-free survival varied by CHAI group (multiple imputation, interaction p = 0.01)."],
    ["42436536-pfs", "npc", "progression-free-survival", "npc", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, five-year progression-free survival was 87% among 109 people assigned radiotherapy alone and 80.7% among 111 assigned radiotherapy with cisplatin."],
    ["42436536-os", "npc", "overall-survival", "npc", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, five-year overall survival was 93.7% among 109 people assigned radiotherapy alone and 88.1% among 111 assigned radiotherapy with cisplatin."],
    ["42436536-locoregional", "npc", "locoregional-recurrence-free", "npc", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, five-year locoregional relapse-free survival was 93% among 109 people assigned radiotherapy alone and 89.7% among 111 assigned radiotherapy with cisplatin."],
    ["42436536-pfs-curves", "npc", "progression-free-survival", "npc", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, the progression-free survival curves for radiotherapy alone and radiotherapy with cisplatin showed no clear difference among 220 people (log-rank p = 0.21)."],
    ["42436536-t2-3", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 anemia occurred in 4 of 109 people on radiotherapy alone and 12 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-4", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 thrombocytopenia occurred in 4 of 109 people on radiotherapy alone and 13 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-5", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 neutropenia occurred in 7 of 109 people on radiotherapy alone and 26 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-6", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 leukopenia occurred in 8 of 109 people on radiotherapy alone and 28 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-8", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 stomatitis (mucositis) occurred in 16 of 109 people on radiotherapy alone and 33 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-9", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 nausea occurred in 2 of 109 people on radiotherapy alone and 24 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-10", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 vomiting occurred in 1 of 109 people on radiotherapy alone and 22 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-11", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 diarrhea occurred in 1 of 109 people on radiotherapy alone and 3 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-12", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 3 or 4 dry mouth occurred in 5 of 109 people on radiotherapy alone and 8 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-13", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 1 or 2 deafness or otitis occurred in 55 of 109 people on radiotherapy alone and 73 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-14", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 1 or 2 liver dysfunction occurred in 10 of 109 people on radiotherapy alone and 26 of 111 on radiotherapy with cisplatin."],
    ["42436536-t2-15", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, grade 1 or 2 kidney dysfunction occurred in 6 of 109 people on radiotherapy alone and 13 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-2", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 symptomatic temporal lobe necrosis occurred in 2 of 109 people on radiotherapy alone and 2 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-3", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 cranial neuropathy occurred in 1 of 109 people on radiotherapy alone and 2 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-4", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 eye damage occurred in 1 of 109 people on radiotherapy alone and 1 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-5", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 ear (deafness/otitis) occurred in 4 of 109 people on radiotherapy alone and 6 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-6", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 bone necrosis occurred in 1 of 109 people on radiotherapy alone and 1 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-7", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 trismus occurred in 1 of 109 people on radiotherapy alone and 1 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-8", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 dry mouth occurred in 4 of 109 people on radiotherapy alone and 5 of 111 on radiotherapy with cisplatin."],
    ["42436536-t3-9", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 neck tissue damage occurred in 2 of 109 people on radiotherapy alone and 3 of 111 on radiotherapy with cisplatin."],
    ["42436536-late", "npc", "adverse-event", "npcSafety", "In Jin and colleagues’ trial for nasopharyngeal cancer that responded to induction chemotherapy, late grade 3 or 4 side effects affected 16 of 109 people on radiotherapy alone and 21 of 111 on radiotherapy with cisplatin."],
  ],
});
