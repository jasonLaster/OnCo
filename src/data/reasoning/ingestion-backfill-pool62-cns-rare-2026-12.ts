import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { firstLineMcc } from "./cutaneous-scc-merkel/situations";
import { arms } from "./thyroid-treatment/bindings";
import { hilo } from "./thyroid-treatment/situations";

// Europe PMC fullTextXML, SHA-256 before JATS text extraction.
// PMC3853623 6746667ad2d2ebfc92824b3c378784ec1fc1ea9bdcef3b7af9b38fd15108355e
// PMC6495236 6996f0c9d048c9702c8a611e18b4691b504536dafd69f715f94da8d774d55e10
// PMC6299255 be2e5e0cb320641ea08309b9e220247a59f386506838894a74cfa17173f78b9e
// PMC8061836 43f5b860d403a1298ba185558677af2558eb5b231aff541f35f7ab346fb6377b

const limits = {
  historical: "The test used a historical survival benchmark. It cannot isolate the contribution of temozolomide.",
  late: "Few participants survived two years. The estimates become less precise with longer follow-up.",
  failure: "Treatment failure included death and stopping temozolomide early for any reason. It cannot be read as progression alone.",
  scan: "Local teams assessed the scans and two children lacked assessments. Tumour size after radiation can be difficult to interpret.",
  exposure: "Progression prevented some participants from starting maintenance. Completing treatment depends on remaining well enough to continue.",
  phase: "Not everyone began maintenance. The authors give percentages without exact toxicity denominators for each phase.",
  bp: "The trial assessed use of blood pressure medicines against a prespecified confidence bound. It cannot establish tumour regression or a survival gain.",
  dose: "Dose groups formed during follow-up. Persistent marrow suppression could prevent a second dose, so comparing groups would favour those able to continue.",
  recist: "Four treated patients lacked evaluable target lesions at baseline. The counts apply to the evaluable group and include two with no assessment.",
  mibgSurvival: "Time from diagnosis to first treatment varied widely. Survival was measured from the first therapeutic dose.",
  mibgSafety: "The denominator covers therapeutic dosing. It excludes people who received only the planning dose.",
  fatal: "Investigators did not attribute these deaths during the efficacy phase to treatment. Late radiation toxicity was reported separately.",
  blood: "This composite includes serious events regardless of grade. The reported percentage uses the full treated denominator.",
  lateBlood: "Investigators attributed a fatal case of acute myeloid leukaemia and a fatal case of myelodysplastic syndrome to late radiation toxicity.",
  table: "Attribution to MIBG reflects investigator judgement. Patients can appear under several event types and severe events also count in the all-grade column.",
  best: "One patient had no assessment. Disease control includes stable disease and does not require tumour shrinkage.",
  responders: "The group was defined by response during follow-up. These outcomes cannot be applied to everyone starting pembrolizumab.",
  censor: "The analysis censored people still alive or without documented progression at their last relevant follow-up.",
  updated: "These are updated counts from the same trial. The earlier and later reports share participants.",
  stop: "Stopping early for an adverse event and stopping for an event attributed to pembrolizumab use different definitions.",
  salvage: "Subsequent treatments varied. Patients who lived long enough and remained well enough for further therapy were selected.",
  recurrence: "Recurrence was a secondary outcome. The main analysis counted four cases of persistent disease as recurrences.",
  censorDisease: "Censoring possible persistent disease changes which events count. The wide interval allows substantial differences in either direction.",
  exclude: "Excluding people treated again selects on care received after randomisation. The remaining groups may differ in prognosis.",
  possible: "Removing a possible second cancer changed the event count. The confidence interval remains wide.",
  repeat: "Centres reported that the further ablations were not for recurrence. Decisions to repeat treatment could vary by clinician.",
  second: "The investigators recorded second cancers separately from recurrence. Few events occurred and the trial cannot establish their cause.",
  subset: "These small subgroups overlap across stage, risk and histology. No interaction test establishes different treatment effects.",
  margins: "The authors chose both margins after the trial began. The proportion and hazard tests address different scales and can give different conclusions.",
  prep: "The trial had few recurrences. Similar early estimates do not establish equivalence between methods of preparation.",
};

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const dipg = addition([
  { id: "p62-dipg-treated", trial: "cns-2007-04", n: 43, description: "Children and young people with clinically and radiologically diagnosed diffuse intrinsic pontine glioma" },
  { id: "p62-dipg-maintenance", containedIn: "p62-dipg-treated", description: "Participants assessed for toxicity during maintenance temozolomide" },
]);

const mibg = addition([
  { id: "p62-mibg-treated", n: 68, description: "Patients with MIBG-avid advanced pheochromocytoma or paraganglioma who received a therapeutic dose in NCT00874614" },
  { id: "p62-mibg-evaluable", containedIn: "p62-mibg-treated", n: 64, description: "Patients with evaluable disease for central radiographic review" },
  { id: "p62-mibg-bp-1-subset", containedIn: "p62-mibg-treated", description: "Patients with MIBG-avid advanced pheochromocytoma or paraganglioma who received a therapeutic dose — Received 1 therapeutic dose", n: 18 },
  { id: "p62-mibg-bp-2-subset", containedIn: "p62-mibg-treated", description: "Patients with MIBG-avid advanced pheochromocytoma or paraganglioma who received a therapeutic dose — Received 2 therapeutic doses", n: 50 },
]);

const mcc = addition([
  { id: "p62-mcc-responders", n: 29, containedIn: "csccm-kn17", description: "People receiving first-line pembrolizumab for advanced unresectable Merkel cell carcinoma with complete or partial response" },
  { id: "p62-mcc-acquired-subset", containedIn: "csccm-kn17", description: "People receiving first-line pembrolizumab for advanced unresectable Merkel cell carcinoma — resistance after response or stable disease", n: 11 },
  { id: "p62-mcc-primary-subset", containedIn: "csccm-kn17", description: "People receiving first-line pembrolizumab for advanced unresectable Merkel cell carcinoma — primary resistance", n: 16 },
  { id: "p62-mcc-salvage-survival-subset", containedIn: "csccm-kn17", description: "People receiving first-line pembrolizumab for advanced unresectable Merkel cell carcinoma — Relapse after initial disease control followed by further treatment", n: 10 },
]);

const thyroid = addition([
  { id: "p62-hilo-repeat", containedIn: "thy-hilo-follow-up", description: "HiLo sensitivity analysis after excluding patients given further ablation" },
  { id: "p62-hilo-possible", containedIn: "thy-hilo-follow-up", description: "HiLo sensitivity analysis after excluding a possible second malignancy" },
  { id: "p62-hilo-intermediate-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — intermediate risk" },
  { id: "p62-hilo-low-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — low risk" },
  { id: "p62-hilo-papillary-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — papillary thyroid cancer" },
  { id: "p62-hilo-follicular-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — follicular or Hürthle cell cancer" },
  { id: "p62-hilo-t1-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — T1" },
  { id: "p62-hilo-t2-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — T2" },
  { id: "p62-hilo-t3-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — T3" },
  { id: "p62-hilo-n0-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — N0" },
  { id: "p62-hilo-n1-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — N1" },
  { id: "p62-hilo-nx-subset", containedIn: "thy-hilo-follow-up", description: "HiLo participants with differentiated thyroid cancer and follow-up after thyroidectomy and radioiodine ablation — Nx" },
]);

// The glioma slice hosts the paediatric trial with its own disease and regimen.
// These claims are not inputs into the adult glioblastoma decision.
const additions: Record<string, SliceAddition> = {
  "glioblastoma-mgmt": dipg,
  "neuroendocrine-treatment": mibg,
  "cutaneous-scc-merkel": mcc,
  "thyroid-treatment": thyroid,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator">;
type Reading = { timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"]; subgroup?: boolean; safety?: boolean; postHoc?: boolean };

function report(target: SliceAddition, prefix: string, situation: Situation, contrast: Contrast, noControl?: string) {
  const { intervention, comparator } = contrast;
  return (key: string, endpoint: Endpoint, statement: string, limit: keyof typeof limits, reading: Reading = {}) => {
    const result = prefix + key;
    const id = result + "-claim";
    const { timeOrigin, subgroup, safety, postHoc } = reading;
    const inference = noControl ? "single-arm" : subgroup ? "randomized-subgroup"
      : limit === "exclude" ? "observational-comparison" : "randomized-comparison";
    const applicability: Record<string, string> = {};
    if (subgroup) applicability.subgroup = limits[limit];
    if (postHoc) applicability.analysis = limits[limit];
    if (limit === "exclude") applicability.confounded = limits.exclude;
    if (key.endsWith("-hr")) applicability.imprecise = limits[limit];

    target.bindings.push({ result, endpoint, population: situation, intervention, comparator, comparatorKind: noControl ? "none" : "active" });
    target.claims.push({
      id, statement, situation, intervention, comparator, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : noControl ? "rate" : "effect",
      evidence: [{ result, inference, direction: "supports", applicability }],
    });
    target.defeaters.push({
      id: result + (noControl ? "-no-control" : "-limit"), status: "open", kind: "undercutting",
      target: { claim: id }, basis: { result }, statement: (noControl ? noControl + " " : "") + limits[limit],
    });
  };
}

const brain = report(dipg, "p62-dipg-", { cancer: "dipg-dmg" }, {
  intervention: ["temozolomide", { kind: "radiotherapy", id: "focal-radiotherapy" }], comparator: [],
}, "All participants received the combination, with no concurrent radiotherapy-only group.");
const ppgl = report(mibg, "p62-mibg-", { cancer: "metastatic-ppgl" }, {
  intervention: [{ kind: "drug", id: "i131-mibg", qualifier: "high-specific-activity" }], comparator: [],
}, "There was no control group for the MIBG study.");
const noControlMcc = "Everyone received pembrolizumab, with no concurrent control group.";
const merkel = report(mcc, "p62-mcc-", firstLineMcc, { intervention: ["pembrolizumab"], comparator: [] }, noControlMcc);
// HiLo figure 2 labels the time axis "Time since randomisation (years)".
// All event estimates are from the XML text, never read off the curves.
const activity = report(thyroid, "p62-hilo-", hilo, arms.hiloActivity);
const preparation = report(thyroid, "p62-hilo-", hilo, arms.hiloPreparation);

// Diffuse intrinsic pontine glioma treated with prolonged temozolomide and radiotherapy – Results of a United Kingdom phase II trial (CNS 2007 04). PMID 24011536.
brain("os-nine", "overall-survival",
  "At 9 months after study entry, estimated survival was 56% (95% CI 40% to 69%). The one-sided test against 50% gave P = 0.23.", "historical", { timeOrigin: "registration" });
brain("os-1", "overall-survival",
  "The estimated probability of survival one year after study entry was 0.35 (95% CI 0.21 to 0.49).", "late", { timeOrigin: "registration" });
brain("os-2", "overall-survival",
  "The estimated probability of survival two years after study entry was 0.17 (95% CI 0.07 to 0.3).", "late", { timeOrigin: "registration" });
brain("os", "overall-survival",
  "Median survival from study entry was 9.5 months with radiotherapy and prolonged temozolomide.", "late", { timeOrigin: "registration" });
brain("failure", "treatment-discontinuation",
  "Median time to treatment failure was 168 days from study entry.", "failure", { timeOrigin: "registration" });
brain("failure-year", "treatment-discontinuation",
  "By one year, 88% had died or withdrawn from treatment.", "failure", { timeOrigin: "registration" });
brain("partial", "objective-response",
  "After radiotherapy, 11 of 43 participants had a partial response by RECIST.", "scan");
brain("stable", "clinical-progression",
  "After radiotherapy, 26 of 43 participants had stable disease by RECIST.", "scan");
brain("progression", "clinical-progression",
  "After radiotherapy, 4 of 43 participants had progressive disease by RECIST.", "scan");
brain("induction", "treatment-received",
  "38 of 43 participants received the full induction course of temozolomide.", "exposure");
brain("all", "treatment-received",
  "Five of 43 participants received all 12 maintenance courses.", "exposure");
brain("never", "treatment-received",
  "Seven of 43 participants never began maintenance, six because of progression.", "exposure");
brain("withdrawal", "treatment-discontinuation",
  "Blood toxicity led 3 of 43 participants to stop study treatment.", "exposure", { safety: true });
brain("reduction", "treatment-received",
  "Ten of 43 participants had a dose reduction on at least one course.", "exposure");
brain("induction-lymphopenia", "adverse-event",
  "During induction temozolomide, 45% had grade 3 or 4 lymphopenia.", "phase", { safety: true });
brain("induction-neutropenia", "adverse-event",
  "During induction temozolomide, 12% had grade 3 or 4 neutropenia.", "phase", { safety: true });
brain("induction-thrombocytopenia", "adverse-event",
  "During induction temozolomide, 10% had grade 3 or 4 thrombocytopenia.", "phase", { safety: true });
brain("induction-infection", "adverse-event",
  "During induction temozolomide, 10% had grade 3 or 4 infection.", "phase", { safety: true });
brain("induction-leucopenia", "adverse-event",
  "During induction temozolomide, 8% had grade 3 or 4 leucopenia.", "phase", { safety: true });
brain("induction-nausea", "adverse-event",
  "During induction temozolomide, 8% had grade 3 or 4 nausea.", "phase", { safety: true });
brain("maintenance-lymphopenia", "adverse-event",
  "During maintenance temozolomide, 68% had grade 3 or 4 lymphopenia.", "phase", { safety: true });
brain("maintenance-infection", "adverse-event",
  "During maintenance temozolomide, 24% had grade 3 or 4 infection.", "phase", { safety: true });
brain("maintenance-leucopenia", "adverse-event",
  "During maintenance temozolomide, 21% had grade 3 or 4 leucopenia.", "phase", { safety: true });
brain("maintenance-neutropenia", "adverse-event",
  "During maintenance temozolomide, 15% had grade 3 or 4 neutropenia.", "phase", { safety: true });
brain("maintenance-thrombocytopenia", "adverse-event",
  "During maintenance temozolomide, 12% had grade 3 or 4 thrombocytopenia.", "phase", { safety: true });
brain("maintenance-fatigue", "adverse-event",
  "During maintenance temozolomide, 12% had grade 3 or 4 fatigue.", "phase", { safety: true });

// Efficacy and Safety of High-Specific-Activity 131I-MIBG Therapy in Patients with Advanced Pheochromocytoma or Paraganglioma. PMID 30291194.
ppgl("bp", "treatment-received",
  "In the MIBG study, 17 of 68 patients reduced their blood pressure medication by at least 50% for at least 6 months (95% CI 16% to 37%).", "bp");
ppgl("bp-any", "treatment-received",
  "In the MIBG study, 33 of 68 patients reduced their blood pressure medication by at least 50% for any length of time.", "bp");
ppgl("bp-1", "treatment-received",
  "Among patients who received 1 therapeutic dose, 1 of 18 met the sustained medication reduction endpoint.", "dose", { subgroup: true });
ppgl("bp-2", "treatment-received",
  "Among patients who received 2 therapeutic doses, 16 of 50 met the sustained medication reduction endpoint.", "dose", { subgroup: true });
ppgl("complete", "complete-response",
  "Central review recorded a complete response in 0 of 64 evaluable patients on MIBG.", "recist");
ppgl("partial", "objective-response",
  "Central review recorded a partial response in 15 of 64 evaluable patients on MIBG.", "recist");
ppgl("stable", "clinical-progression",
  "Central review recorded stable disease in 44 of 64 evaluable patients on MIBG.", "recist");
ppgl("progression", "clinical-progression",
  "Central review recorded progressive disease in 3 of 64 evaluable patients on MIBG.", "recist");
ppgl("control", "clinical-progression",
  "Of 64 evaluable patients on MIBG, 59 had a partial response or stable disease.", "recist");
ppgl("os", "overall-survival",
  "Median survival from the first therapeutic MIBG dose was 37 months (95% CI 31 to 49).", "mibgSurvival", { timeOrigin: "start-of-treatment" });
ppgl("os-1", "overall-survival",
  "Estimated survival 1 year after the first therapeutic MIBG dose was 91%.", "mibgSurvival", { timeOrigin: "start-of-treatment" });
ppgl("os-2", "overall-survival",
  "Estimated survival 2 years after the first therapeutic MIBG dose was 72%.", "mibgSurvival", { timeOrigin: "start-of-treatment" });
ppgl("os-3", "overall-survival",
  "Estimated survival 3 years after the first therapeutic MIBG dose was 52%.", "mibgSurvival", { timeOrigin: "start-of-treatment" });
ppgl("os-5", "overall-survival",
  "Estimated survival 5 years after the first therapeutic MIBG dose was 36%.", "mibgSurvival", { timeOrigin: "start-of-treatment" });
ppgl("any", "adverse-event",
  "Investigators reported a treatment-related adverse event in 67 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("serious", "adverse-event",
  "Investigators reported a serious treatment-related adverse event in 20 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("blood", "adverse-event",
  "Investigators reported a haematological adverse event in 61 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("support", "adverse-event",
  "Investigators reported a need for supportive care for blood toxicity in 17 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("blood-serious", "adverse-event",
  "Investigators reported serious treatment-related blood toxicity in 13 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("embolism", "adverse-event",
  "Investigators reported a serious treatment-related pulmonary embolism in 2 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("mds", "adverse-event",
  "Investigators reported serious treatment-related myelodysplastic syndrome in 3 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("hypertension", "adverse-event",
  "Investigators reported severe acute hypertension or a hypertensive crisis during or immediately after dosing in 0 of 68 patients treated with MIBG.", "mibgSafety", { safety: true });
ppgl("fatal", "adverse-event",
  "Investigators reported a fatal serious adverse event during the efficacy year in 3 of 68 patients treated with MIBG.", "fatal", { safety: true });
ppgl("severe-blood", "adverse-event",
  "The MIBG study reported grade 3 or 4 or serious blood toxicity in 49 of 68 treated patients.", "blood", { safety: true });
ppgl("ae-stop", "treatment-discontinuation",
  "Adverse events led 11 of 68 treated patients to leave the efficacy phase early.", "mibgSafety", { safety: true });
ppgl("aml", "second-primary",
  "The MIBG study recorded acute myeloid leukaemia in 1 of 68 treated patients.", "lateBlood", { safety: true });
ppgl("all", "second-primary",
  "The MIBG study recorded acute lymphocytic leukaemia in 1 of 68 treated patients.", "lateBlood", { safety: true });
ppgl("nausea", "adverse-event",
  "With MIBG, 52 of 68 patients had treatment-related nausea (any grade).", "table", { safety: true });
ppgl("nausea-severe", "adverse-event",
  "With MIBG, 1 of 68 patients had treatment-related nausea (grade 3 to 5).", "table", { safety: true });
ppgl("thrombocytopenia", "adverse-event",
  "With MIBG, 49 of 68 patients had treatment-related thrombocytopenia (any grade).", "table", { safety: true });
ppgl("thrombocytopenia-severe", "adverse-event",
  "With MIBG, 28 of 68 patients had treatment-related thrombocytopenia (grade 3 to 5).", "table", { safety: true });
ppgl("anaemia", "adverse-event",
  "With MIBG, 40 of 68 patients had treatment-related anaemia (any grade).", "table", { safety: true });
ppgl("anaemia-severe", "adverse-event",
  "With MIBG, 14 of 68 patients had treatment-related anaemia (grade 3 to 5).", "table", { safety: true });
ppgl("leucopenia", "adverse-event",
  "With MIBG, 41 of 68 patients had treatment-related leucopenia (any grade).", "table", { safety: true });
ppgl("leucopenia-severe", "adverse-event",
  "With MIBG, 28 of 68 patients had treatment-related leucopenia (grade 3 to 5).", "table", { safety: true });
ppgl("fatigue", "adverse-event",
  "With MIBG, 32 of 68 patients had treatment-related fatigue (any grade).", "table", { safety: true });
ppgl("fatigue-severe", "adverse-event",
  "With MIBG, 7 of 68 patients had treatment-related fatigue (grade 3 to 5).", "table", { safety: true });
ppgl("neutropenia", "adverse-event",
  "With MIBG, 39 of 68 patients had treatment-related neutropenia (any grade).", "table", { safety: true });
ppgl("neutropenia-severe", "adverse-event",
  "With MIBG, 26 of 68 patients had treatment-related neutropenia (grade 3 to 5).", "table", { safety: true });
ppgl("vomiting", "adverse-event",
  "With MIBG, 33 of 68 patients had treatment-related vomiting (any grade).", "table", { safety: true });
ppgl("vomiting-severe", "adverse-event",
  "With MIBG, 1 of 68 patients had treatment-related vomiting (grade 3 to 5).", "table", { safety: true });
ppgl("dry-mouth", "adverse-event",
  "With MIBG, 27 of 68 patients had treatment-related dry mouth (any grade).", "table", { safety: true });
ppgl("dry-mouth-severe", "adverse-event",
  "With MIBG, 0 of 68 patients had treatment-related dry mouth (grade 3 to 5).", "table", { safety: true });
ppgl("dizziness", "adverse-event",
  "With MIBG, 16 of 68 patients had treatment-related dizziness (any grade).", "table", { safety: true });
ppgl("dizziness-severe", "adverse-event",
  "With MIBG, 1 of 68 patients had treatment-related dizziness (grade 3 to 5).", "table", { safety: true });
ppgl("headache", "adverse-event",
  "With MIBG, 15 of 68 patients had treatment-related headache (any grade).", "table", { safety: true });
ppgl("headache-severe", "adverse-event",
  "With MIBG, 0 of 68 patients had treatment-related headache (grade 3 to 5).", "table", { safety: true });
ppgl("hypotension", "adverse-event",
  "With MIBG, 8 of 68 patients had treatment-related hypotension (any grade).", "table", { safety: true });
ppgl("hypotension-severe", "adverse-event",
  "With MIBG, 1 of 68 patients had treatment-related hypotension (grade 3 to 5).", "table", { safety: true });
ppgl("decreased-appetite", "adverse-event",
  "With MIBG, 14 of 68 patients had treatment-related decreased appetite (any grade).", "table", { safety: true });
ppgl("decreased-appetite-severe", "adverse-event",
  "With MIBG, 1 of 68 patients had treatment-related decreased appetite (grade 3 to 5).", "table", { safety: true });
ppgl("diarrhoea", "adverse-event",
  "With MIBG, 11 of 68 patients had treatment-related diarrhoea (any grade).", "table", { safety: true });
ppgl("diarrhoea-severe", "adverse-event",
  "With MIBG, 2 of 68 patients had treatment-related diarrhoea (grade 3 to 5).", "table", { safety: true });
ppgl("constipation", "adverse-event",
  "With MIBG, 4 of 68 patients had treatment-related constipation (any grade).", "table", { safety: true });
ppgl("constipation-severe", "adverse-event",
  "With MIBG, 1 of 68 patients had treatment-related constipation (grade 3 to 5).", "table", { safety: true });

// Recurrence after low-dose radioiodine ablation and recombinant human thyroid-stimulating hormone for differentiated thyroid cancer (HiLo): long-term results of an open-label, non-inferiority randomised controlled trial. PMID 30501974.
activity("dose-3", "time-to-recurrence",
  "At 3 years in HiLo, estimated recurrence with low and high radioiodine doses was 1.5% and 2.1%, respectively.", "recurrence", { timeOrigin: "randomization" });
activity("dose-7", "time-to-recurrence",
  "At 7 years in HiLo, estimated recurrence with low and high radioiodine doses was 5.9% and 7.3%, respectively.", "recurrence", { timeOrigin: "randomization" });
activity("censor-3", "time-to-recurrence",
  "At 3 years in HiLo, estimated recurrence with low and high doses after censoring persistent disease was 0.5% and 1.1%, respectively.", "censorDisease", { timeOrigin: "randomization" });
activity("censor-5", "time-to-recurrence",
  "At 5 years in HiLo, estimated recurrence with low and high doses after censoring persistent disease was 1.1% and 1.7%, respectively.", "censorDisease", { timeOrigin: "randomization" });
activity("censor-7", "time-to-recurrence",
  "At 7 years in HiLo, estimated recurrence with low and high doses after censoring persistent disease was 4.9% and 6.3%, respectively.", "censorDisease", { timeOrigin: "randomization" });
activity("censor-hr", "time-to-recurrence",
  "In HiLo, the hazard ratio for recurrence with low versus high activity after censoring persistent disease was 1.13 (95% CI 0.43 to 2.92).", "censorDisease", { timeOrigin: "randomization" });
activity("repeat-3", "time-to-recurrence",
  "At 3 years in HiLo, estimated recurrence with low and high doses after excluding patients given further ablation was 1.1% and 1.1%, respectively.", "exclude", { timeOrigin: "randomization" });
activity("repeat-5", "time-to-recurrence",
  "At 5 years in HiLo, estimated recurrence with low and high doses after excluding patients given further ablation was 1.1% and 1.7%, respectively.", "exclude", { timeOrigin: "randomization" });
activity("repeat-7", "time-to-recurrence",
  "At 7 years in HiLo, estimated recurrence with low and high doses after excluding patients given further ablation was 3.7% and 5.5%, respectively.", "exclude", { timeOrigin: "randomization" });
activity("repeat-hr", "time-to-recurrence",
  "In HiLo, the hazard ratio for recurrence with low versus high activity after excluding patients given further ablation was 0.92 (95% CI 0.31 to 2.73).", "exclude", { timeOrigin: "randomization" });
activity("possible-hr", "time-to-recurrence",
  "In HiLo, the hazard ratio for recurrence with low versus high activity after excluding a possible second malignancy was 0.99 (95% CI 0.41 to 2.39).", "possible", { timeOrigin: "randomization" });
activity("retreatment", "treatment-received",
  "In HiLo, 22 of 217 low-dose recipients and 9 of 217 high-dose recipients had further radioiodine ablation.", "repeat");
activity("second", "second-primary",
  "In HiLo, 3 of 217 low-dose recipients and 4 of 217 high-dose recipients developed a confirmed second malignancy.", "second", { safety: true });
activity("intermediate", "time-to-recurrence",
  "Among HiLo participants with intermediate risk, recurrence was reported in 5 of 70 with low activity and 7 of 77 with high activity.", "subset", { subgroup: true });
activity("low", "time-to-recurrence",
  "Among HiLo participants with low risk, recurrence was reported in 6 of 147 with low activity and 3 of 140 with high activity.", "subset", { subgroup: true });
activity("papillary", "time-to-recurrence",
  "Among HiLo participants with papillary thyroid cancer, recurrence was reported in 4 of 116 with low activity and 6 of 113 with high activity.", "subset", { subgroup: true });
activity("follicular", "time-to-recurrence",
  "Among HiLo participants with follicular or Hürthle cell cancer, recurrence was reported in 5 of 83 with low activity and 2 of 88 with high activity.", "subset", { subgroup: true });
activity("t1", "time-to-recurrence",
  "In the T1 subgroup in HiLo, recurrence occurred in 3 of 65 with low activity and 2 of 63 with high activity.", "subset", { subgroup: true });
activity("t2", "time-to-recurrence",
  "In the T2 subgroup in HiLo, recurrence occurred in 5 of 103 with low activity and 5 of 102 with high activity.", "subset", { subgroup: true });
activity("t3", "time-to-recurrence",
  "In the T3 subgroup in HiLo, recurrence occurred in 3 of 48 with low activity and 3 of 52 with high activity.", "subset", { subgroup: true });
activity("n0", "time-to-recurrence",
  "In the N0 subgroup in HiLo, recurrence occurred in 8 of 131 with low activity and 4 of 125 with high activity.", "subset", { subgroup: true });
activity("n1", "time-to-recurrence",
  "In the N1 subgroup in HiLo, recurrence occurred in 2 of 32 with low activity and 6 of 35 with high activity.", "subset", { subgroup: true });
activity("nx", "time-to-recurrence",
  "In the Nx subgroup in HiLo, recurrence occurred in 1 of 54 with low activity and 0 of 57 with high activity.", "subset", { subgroup: true });
activity("dose-proportions", "time-to-recurrence",
  "In HiLo, the post hoc non-inferiority test for low versus high radioiodine activity using a margin of 5 percentage points gave P = 0.01.", "margins", { postHoc: true });
activity("dose-hazard", "time-to-recurrence",
  "In HiLo, the post hoc non-inferiority test for low versus high radioiodine activity using a hazard ratio margin of 2.05 gave P = 0.08.", "margins", { postHoc: true });
preparation("prep-3", "time-to-recurrence",
  "At 3 years in HiLo, estimated recurrence after recombinant TSH and thyroid hormone withdrawal was 1.5% and 2.1%, respectively.", "prep", { timeOrigin: "randomization" });
preparation("prep-5", "time-to-recurrence",
  "At 5 years in HiLo, estimated recurrence after recombinant TSH and thyroid hormone withdrawal was 2.1% and 2.7%, respectively.", "prep", { timeOrigin: "randomization" });
preparation("prep-7", "time-to-recurrence",
  "At 7 years in HiLo, estimated recurrence after recombinant TSH and thyroid hormone withdrawal was 8.3% and 5%, respectively.", "prep", { timeOrigin: "randomization" });
preparation("prep-proportions", "time-to-recurrence",
  "In HiLo, the post hoc non-inferiority test for recombinant TSH versus hormone withdrawal using a margin of 5 percentage points gave P = 0.09.", "margins", { postHoc: true });
preparation("prep-hazard", "time-to-recurrence",
  "In HiLo, the post hoc non-inferiority test for recombinant TSH versus hormone withdrawal using a hazard ratio margin of 2.05 gave P = 0.3.", "margins", { postHoc: true });

// Three-year survival, correlates and salvage therapies in patients receiving first-line pembrolizumab for advanced Merkel cell carcinoma. PMID 33879601.
merkel("complete", "complete-response",
  "With first-line pembrolizumab for Merkel cell carcinoma, 15 of 50 patients had a complete response.", "best");
merkel("partial", "objective-response",
  "With first-line pembrolizumab for Merkel cell carcinoma, 14 of 50 patients had a partial response.", "best");
merkel("stable", "clinical-progression",
  "With first-line pembrolizumab for Merkel cell carcinoma, 4 of 50 patients had stable disease.", "best");
merkel("control", "clinical-progression",
  "With first-line pembrolizumab for Merkel cell carcinoma, 33 of 50 patients had disease control.", "best");
merkel("progression", "clinical-progression",
  "With first-line pembrolizumab for Merkel cell carcinoma, 16 of 50 patients had progressive disease.", "best");
merkel("early", "objective-response",
  "Among 29 patients who responded to pembrolizumab, 26 had a documented response by the initial assessment at about 12 weeks.", "responders", { subgroup: true });
merkel("duration", "objective-response",
  "Among 29 responders, median response duration had not been reached at the updated analysis.", "responders", { timeOrigin: "not-stated", subgroup: true });
merkel("ongoing", "objective-response",
  "At 3 years from starting pembrolizumab, an estimated 72.7% of responders remained in response.", "responders", { timeOrigin: "start-of-treatment", subgroup: true });
merkel("pfs", "progression-free-survival",
  "Three years after starting pembrolizumab, an estimated 39.1% were alive without progression.", "censor", { timeOrigin: "start-of-treatment" });
merkel("os", "overall-survival",
  "Median overall survival had not been reached at a median follow-up of 31.8 months.", "censor", { timeOrigin: "not-stated" });
merkel("os-responders", "overall-survival",
  "Estimated three-year survival was 89.5% among patients who responded to pembrolizumab.", "responders", { timeOrigin: "not-stated", subgroup: true });
merkel("any", "adverse-event",
  "At longer follow-up, 49 of 50 pembrolizumab recipients had a treatment-related adverse event.", "updated", { safety: true });
merkel("severe", "adverse-event",
  "At longer follow-up, 15 of 50 pembrolizumab recipients had a grade 3 or higher treatment-related adverse event.", "updated", { safety: true });
merkel("stop", "treatment-discontinuation",
  "At longer follow-up, 8 of 50 pembrolizumab recipients had treatment discontinuation due to treatment-related adverse events.", "stop", { safety: true });
merkel("immune", "adverse-event",
  "At longer follow-up, 16 of 50 pembrolizumab recipients had an immune-mediated treatment-related event or infusion reaction.", "updated", { safety: true });
merkel("finish", "treatment-received",
  "In the Merkel cell trial, 12 of 50 patients completed two years of pembrolizumab.", "stop");
merkel("pd-stop", "treatment-discontinuation",
  "In the Merkel cell trial, 19 of 50 patients stopped short of two years because of progression.", "stop");
merkel("ae-stop", "treatment-discontinuation",
  "In the Merkel cell trial, 13 of 50 patients stopped short of two years because of an adverse event.", "stop", { safety: true });
merkel("salvage", "treatment-received",
  "After stopping pembrolizumab, 22 of 50 participants received further treatment for Merkel cell carcinoma.", "salvage");
merkel("acquired", "treatment-received",
  "Among those with resistance after response or stable disease, 10 of 11 received further treatment.", "salvage", { subgroup: true });
merkel("primary", "treatment-received",
  "Among those with primary resistance, 7 of 16 received further treatment.", "salvage", { subgroup: true });
merkel("salvage-survival", "overall-survival",
  "After relapse following response or stable disease, 8 of 10 patients who received further therapy survived more than 12 months after progression.", "salvage", { subgroup: true });

mcc.defeaters.push({
  id: "p62-mcc-earlier-no-control", status: "open", kind: "undercutting", statement: noControlMcc,
  target: { claim: "csccm-kn17-ae" }, basis: { result: "p62-mcc-severe" },
});

export function appendPool62(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  const claims = [...slice.claims] as ClaimInput[];
  if (extra === mcc) {
    // Keep the earlier count explicitly historical and pair it with the updated cut.
    const index = claims.findIndex(c => c.id === "csccm-kn17-ae");
    if (index < 0) throw new Error("Missing earlier KEYNOTE-017 safety claim");
    const earlier = claims[index];
    claims[index] = {
      ...earlier,
      statement: earlier.statement + " With longer follow-up, 15 of 50 had grade 3 or higher treatment-related events.",
      evidence: [...(earlier.evidence ?? []).map(line => line.result === earlier.id ? {
        ...line, applicability: {
          ...line.applicability,
          superseded: "The earlier report documents the treatment-related death and the original count. Longer follow-up updates the severe event count in the same patients.",
        },
      } : line), {
        result: "p62-mcc-severe", inference: "single-arm", direction: "supports",
        overlapNote: "These reports describe the same people at different follow-up times.",
      }],
    };
  }
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
