import results from "../paper-results-fulltext-pool84-heme-2026-12.json";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as cllArms } from "./cll-treatment/bindings";
import { relapsedBtkNaive } from "./cll-treatment/situations";
import { arms as lymphomaArms } from "./indolent-mantle-lymphoma/bindings";
import { mclEcho } from "./indolent-mantle-lymphoma/situations";
import { mag } from "./myeloma-treatment/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of the Europe PMC fullTextXML responses.
// PMC11269363 1e8c18d9410b189315009f0199a70db5b93d6372227a40a3491076dbbc4fb8f6
// PMC8547923 88cd040ac64177723f315b57968ad6e39ada631de3677be391545b84743ff221
// PMC11738031 70ccb59344cc9b1c3b71262e0bdf1495ef568429185fcdf60f6ef03d32881281
// PMC12225732 8011bed29b4c4b71a512859d3a6fbf4ce23191d301a58ed9769c9fe3cb2dd354

const addition = (cohorts: SliceAddition["cohorts"]): SliceAddition => ({ cohorts, claims: [], bindings: [], defeaters: [] });
const cll = addition([
  { id: "p84-rr-ibrutinib", containedIn: "p84-rr-treated", description: "ELEVATE-RR recipients of ibrutinib" },
  { id: "p84-rr-acalabrutinib", containedIn: "p84-rr-treated", description: "ELEVATE-RR recipients of acalabrutinib" },
  { id: "p84-rr-treated", containedIn: "cll-elevate-rr", description: "ELEVATE-RR participants who received at least one dose" },
  { id: "p84-rr-first-af", containedIn: "p84-rr-treated", n: 492, description: "No previous atrial fibrillation or flutter" },
  { id: "p84-rr-af", containedIn: "p84-rr-treated", n: 67, description: "Patients with atrial fibrillation or flutter during follow-up", overlapsWith: ["p84-rr-first-af"] },
  { id: "p84-rr-richter", containedIn: "p84-rr-treated", n: 23, description: "Patients with Richter transformation" },
  { id: "p84-al-intact", containedIn: "cll-alpine", description: "ALPINE participants without del(17p) or TP53 mutation" },
  { id: "p84-al-active", containedIn: "cll-alpine", description: "ALPINE risk set while still on allocated treatment", overlapsWith: ["cll-alpine-tp53", "p84-al-intact"] },
  { id: "p84-al-treated", containedIn: "cll-alpine", description: "ALPINE participants followed for treatment-emergent adverse events", overlapsWith: ["cll-alpine-tp53", "p84-al-intact", "p84-al-active"] },
  { id: "p84-al-fatal", containedIn: "p84-al-treated", n: 84, description: "Participants with fatal adverse events in ALPINE" },
  { id: "p84-al-control", containedIn: "cll-alpine", n: 325, description: "ALPINE ibrutinib arm" },
]);
const myeloma = addition([
  { id: "p84-mm-responders", containedIn: "mm-magnetismm-a", description: "Responders to elranatamab in MagnetisMM-3 cohort A" },
]);
const mantle = addition([
  { id: "p84-e-control-pfs-events", containedIn: "p84-e-control", n: 137, description: "Placebo recipients with progression or death" },
  { id: "p84-e-control-deaths", containedIn: "p84-e-control", n: 106, description: "Deaths in the placebo arm", overlapsWith: ["p84-e-control-pfs-events"] },
  { id: "p84-e-control-pd-deaths", containedIn: "p84-e-control-deaths", n: 43, description: "Deaths from progression in the placebo arm" },
  { id: "p84-e-ventricular-acalabrutinib", containedIn: "iml-echo-safety", n: 7, description: "Patients with ventricular tachyarrhythmias in the acalabrutinib arm" },
  { id: "p84-e-ventricular-placebo", containedIn: "iml-echo-safety", n: 7, description: "Patients with ventricular tachyarrhythmias in the placebo arm", overlapsWith: ["p84-e-control"] },
  { id: "p84-e-maintenance", containedIn: "iml-echo-safety", n: 507, description: "ECHO safety analysis during cycles 7 to 30" },
  { id: "p84-e-late", containedIn: "p84-e-maintenance", n: 297, description: "ECHO safety analysis from cycle 31 onwards" },
  { id: "p84-e-responders", containedIn: "iml-echo", description: "ECHO patients with a response by independent review", overlapsWith: ["iml-echo-safety"] },
  { id: "p84-e-mrd", containedIn: "iml-echo", n: 518, description: "Patients assessed for residual disease at the end of induction", overlapsWith: ["iml-echo-safety", "p84-e-responders"] },
  { id: "p84-e-negative", containedIn: "p84-e-mrd", n: 359, description: "Negative for residual disease after induction" },
  { id: "p84-e-positive", containedIn: "p84-e-mrd", n: 23, description: "Positive after induction and assessed for conversion during maintenance" },
  { id: "p84-e-next", containedIn: "iml-echo", n: 118, description: "Patients who received subsequent anticancer therapy", overlapsWith: ["iml-echo-safety"] },
  { id: "p84-e-control", containedIn: "iml-echo", n: 299, description: "ECHO placebo arm including crossover", overlapsWith: ["iml-echo-safety", "p84-e-next"] },
  { id: "p84-e-progressed", containedIn: "p84-e-control-pfs-events", n: 99, description: "Placebo arm with progression by independent review" },
  { id: "p84-e-salvage", containedIn: "p84-e-progressed", n: 75, description: "Placebo arm treated after progression", overlapsWith: ["p84-e-next"] },
]);

const additions: Record<string, SliceAddition> = {
  "cll-treatment": cll,
  "myeloma-treatment": myeloma,
  "indolent-mantle-lymphoma": mantle,
};

export function appendPool84(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const limits = {
  atrial: "No patient stopped acalabrutinib for atrial fibrillation. The small event count limits precision.",
  subsequent: "The reported percentages do not match the counts divided by all randomised patients. The paper gives no separate denominator in this passage.",
  disposition: "Patient disposition and the safety analysis give slightly different discontinuation percentages. The latter counts treatment-emergent events in people who started therapy.",
  vaccination: "Vaccination was reported by patients. Differences in vaccination and exposure complicate comparisons of COVID-19 outcomes.",
  mm: "This update covers heavily pretreated patients without prior BCMA-directed therapy. It cannot establish a survival benefit over another therapy.",
  response: "Only patients who responded could enter this analysis. Duration among responders cannot predict the chance of responding.",
  mmSafety: "These events occurred in a heavily pretreated group. The underlying myeloma and prior therapies may also contribute.",
  rr: "ELEVATE-RR enrolled patients with del(17p) or del(11q). The primary test addressed noninferiority for progression-free survival.",
  rrSafety: "Only patients who started treatment entered this analysis. Treatment was open label and median exposure differed between arms.",
  cardiac: "These estimates concern events during treatment and the short safety follow-up window. Time on treatment differed between arms.",
  prior: "Patients with previous atrial fibrillation or flutter were excluded from this analysis. It cannot describe the risk of a recurrence.",
  selected: "This subgroup was defined by an event after treatment started. It cannot establish a difference in risk among all patients.",
  strata: "The authors describe consistency across subgroups. No interaction test is reported here to establish whether benefit differs between groups.",
  al: "The final ALPINE comparison was an ad hoc analysis after prespecified testing had ended. The investigators knew the treatment assignments.",
  alSafety: "Median exposure was longer with zanubrutinib. These safety rates describe events during follow-up and cannot isolate the effect of the drug.",
  alIntact: "The interval includes no difference. This subgroup estimate cannot show that TP53 status changes the treatment effect.",
  active: "Stopping therapy can depend on toxicity and disease course. Restricting events to time on treatment may select patients who tolerate it.",
  covid: "Censoring deaths attributed to COVID-19 changes the survival question. Other causes of death can share risk factors with COVID-19.",
  echo: "ECHO enrolled older adults with previously untreated mantle cell lymphoma who were not planning a transplant. Both groups received bendamustine and rituximab.",
  echoSafety: "The safety analysis includes only patients who started treatment. Longer exposure in the acalabrutinib arm gave more time for events to occur.",
  echoPhase: "The patients still on treatment differed between periods. Patients can appear in several periods and event categories, so the counts cannot be added.",
  exposure: "Rates account for exposure time. They do not give a patient's probability of having an event.",
  scale: "The table labels these values per 100 person-years. Its scale appears inconsistent with the overall safety table. Verify the units before comparing rates.",
  grouped: "These categories group events of clinical interest. Their definitions can differ from individual adverse event terms, and exposure differed between arms.",
  fatal: "The analysis counts fatal events in a specified time window. The timing alone cannot establish whether treatment caused a death.",
  discontinuation: "The table includes only events leading to discontinuation in more than one patient. Several events can contribute to one decision to stop.",
  mrd: "Testing was available in a subset. A change in measurable residual disease does not itself show that survival changed.",
  conversion: "The analysis selects patients by a test after induction. Small groups and missing follow-up tests limit comparisons.",
  os: "Patients assigned placebo could cross over to acalabrutinib at progression. This comparison includes the effects of subsequent treatments.",
  next: "Progression and the choice of subsequent therapy occurred after randomisation. These groups cannot establish which later treatment works better.",
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
type Mode = "rate" | "effect" | "treated" | "single" | "subgroup";
function report(slice: SliceAddition, population: Situation, arms: Arms) {
  return (id: string, endpoint: Endpoint, statement: string, limit: keyof typeof limits, mode: Mode, subgroup = false) => {
    const note = limits[limit];
    const single = mode === "single";
    const effect = mode === "effect" || mode === "subgroup";
    const safety = ["adverse-event", "cardiac-event", "second-primary", "treatment-discontinuation"].includes(endpoint);
    const applicability: Record<string, string> = {};
    if (mode === "treated") applicability.confounded = note;
    if (subgroup) applicability.subgroup = note;
    if (mode === "subgroup" || (limit === "covid" && endpoint === "overall-survival")) applicability.imprecise = note;
    if (slice === cll && id.startsWith("p84-al-")) applicability.analysis = limits.al;
    slice.bindings.push({ result: id, population, endpoint, ...arms });
    slice.claims.push({
      id, situation: population, statement, intervention: arms.intervention, comparator: arms.comparator, outcome: { endpoint },
      kind: safety ? "safety" : effect ? "effect" : "rate",
      evidence: [{ result: id, direction: "supports", applicability,
        inference: single ? "single-arm" : mode === "subgroup" ? "randomized-subgroup" : effect ? "randomized-comparison" : "rate-description" }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: "open", statement: single ? (slice === myeloma ? "This study has no control group. " : "This result describes one arm without a control comparison. ") + note : note,
    });
  };
}

const mm = report(myeloma, mag.situation, { intervention: mag.intervention, comparator: [], comparatorKind: "none" });
const rr = report(cll, relapsedBtkNaive, { ...cllArms.rr, comparatorKind: "active" });
const alpine = report(cll, relapsedBtkNaive, { ...cllArms.alpine, comparatorKind: "active" });
const intact = report(cll, { ...relapsedBtkNaive, cllTp53Status: ["intact"] }, { ...cllArms.alpine, comparatorKind: "active" });
const ibrutinib = report(cll, relapsedBtkNaive, { intervention: cllArms.alpine.comparator, comparator: [], comparatorKind: "none" });
const acalabrutinib = report(cll, relapsedBtkNaive, { intervention: cllArms.rr.intervention, comparator: [], comparatorKind: "none" });
const echo = report(mantle, mclEcho, lymphomaArms.echo);
const echoAca = report(mantle, mclEcho, { intervention: lymphomaArms.echo.intervention, comparator: [], comparatorKind: "none" });
const control = report(mantle, mclEcho, { intervention: lymphomaArms.echo.comparator, comparator: [], comparatorKind: "none" });


// MagnetisMM-3, PMID 39055646
mm("p84-mm-cr", "complete-response-or-better",
  "In MagnetisMM-3 cohort A, 37.4% achieved a complete response or better with elranatamab.", "mm", "single");
mm("p84-mm-dor", "objective-response",
  "Median duration of response had not been reached among elranatamab responders in MagnetisMM-3 cohort A.", "response", "single", true);
mm("p84-mm-dor-24m", "objective-response",
  "Among elranatamab responders in MagnetisMM-3 cohort A, the estimated probability of maintaining response at 24 months was 66.9%.", "response", "single", true);
mm("p84-mm-neutropenia-any", "adverse-event",
  "In MagnetisMM-3 cohort A, 49.6% had any grade of neutropenia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-neutropenia-grade34", "adverse-event",
  "In MagnetisMM-3 cohort A, 49.6% had maximum grade 3 or 4 neutropenia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-anaemia-any", "adverse-event",
  "In MagnetisMM-3 cohort A, 48.8% had any grade of anaemia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-anaemia-grade34", "adverse-event",
  "In MagnetisMM-3 cohort A, 37.4% had maximum grade 3 or 4 anaemia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-platelets-any", "adverse-event",
  "In MagnetisMM-3 cohort A, 31.7% had any grade of thrombocytopenia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-platelets-grade34", "adverse-event",
  "In MagnetisMM-3 cohort A, 23.6% had maximum grade 3 or 4 thrombocytopenia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-lymphopenia-any", "adverse-event",
  "In MagnetisMM-3 cohort A, 26.8% had any grade of lymphopenia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-lymphopenia-grade34", "adverse-event",
  "In MagnetisMM-3 cohort A, 25.2% had maximum grade 3 or 4 lymphopenia during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-infection", "adverse-event",
  "In MagnetisMM-3 cohort A, 70.7% had infection of any grade during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-infection-fatal", "adverse-event",
  "In MagnetisMM-3 cohort A, 6.5% had grade 5 infection during elranatamab treatment.", "mmSafety", "single");
mm("p84-mm-icans", "adverse-event",
  "In MagnetisMM-3 cohort A, 4.9% had immune effector cell-associated neurotoxicity during elranatamab treatment. All cases were grade 2 or lower.", "mmSafety", "single");

// The existing progression claim already has an open no-control defeater.
for (const [claim, result] of [
  ["mm-magnetismm-response", "mm-magnetismm-orr-updated"],
  ["mm-magnetismm-survival", "mm-magnetismm-os"],
  ["mm-magnetismm-harms", "mm-magnetismm-infection-updated"],
  ["mm-magnetismm-harms", "mm-magnetismm-crs-updated"],
]) {
  myeloma.defeaters.push({
    id: "p84-" + result + "-no-control", kind: "undercutting", status: "open",
    target: { claim }, basis: { result },
    statement: "Cohort A had no control group. Its outcomes cannot establish how elranatamab compares with another treatment.",
  });
}

// ELEVATE-RR, PMID 34310172
rr("p84-rr-ongoing", "treatment-received",
  "In ELEVATE-RR, 46.3% remained on acalabrutinib and 41.1% on ibrutinib at the final analysis.", "rr", "rate");
rr("p84-rr-pfs-consistency", "progression-free-survival",
  "ELEVATE-RR reported generally comparable progression-free survival across prespecified subgroups, including patients with del(17p) or del(11q).", "strata", "rate");
rr("p84-rr-os", "overall-survival",
  "Median overall survival was not reached in either ELEVATE-RR arm.", "rr", "rate");
rr("p84-rr-deaths", "overall-survival",
  "ELEVATE-RR recorded deaths in 23.5% with acalabrutinib and 27.5% with ibrutinib.", "rr", "rate");
rr("p84-rr-response", "objective-response",
  "In ELEVATE-RR, 217 of 268 patients responded to acalabrutinib and 204 of 265 to ibrutinib by independent review. The investigators also reported similar response, progression-free survival and event-free survival between arms.", "rr", "effect");
rr("p84-rr-next", "treatment-received",
  "ELEVATE-RR reported further CLL treatment in 23.3% with acalabrutinib and 22.2% with ibrutinib. Median time to next treatment was similar.", "subsequent", "rate");
rr("p84-rr-severe", "adverse-event",
  "In ELEVATE-RR, grade 3 or higher adverse events occurred in 68.8% with acalabrutinib and 74.9% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-pneumonia", "adverse-event",
  "In ELEVATE-RR, serious pneumonia occurred in 10.2% with acalabrutinib and 9.9% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-anaemia", "adverse-event",
  "In ELEVATE-RR, serious anaemia occurred in 5.3% with acalabrutinib and 4.9% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-af-serious", "cardiac-event",
  "In ELEVATE-RR, serious atrial fibrillation occurred in 2.3% with acalabrutinib and 5.3% with ibrutinib.", "cardiac", "treated");
rr("p84-rr-cardiac", "cardiac-event",
  "In ELEVATE-RR, cardiac events occurred in 24.1% with acalabrutinib and 30% with ibrutinib.", "cardiac", "treated");
rr("p84-rr-htn", "adverse-event",
  "In ELEVATE-RR, hypertension occurred in 9.4% with acalabrutinib and 23.2% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-htn-severe", "adverse-event",
  "In ELEVATE-RR, grade 3 or higher hypertension occurred in 4.1% with acalabrutinib and 9.1% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-cardiac-stop", "treatment-discontinuation",
  "In ELEVATE-RR, treatment discontinuation for cardiac events occurred in 0.8% with acalabrutinib and 4.2% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-infection", "adverse-event",
  "In ELEVATE-RR, grade 3 or higher infection occurred in 30.8% with acalabrutinib and 30% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-fungal", "adverse-event",
  "In ELEVATE-RR, opportunistic fungal infection occurred in 3.8% with acalabrutinib and 1.9% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-richter", "clinical-progression",
  "In ELEVATE-RR, Richter transformation occurred in 3.8% with acalabrutinib and 4.9% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-bleeding", "adverse-event",
  "In ELEVATE-RR, bleeding occurred in 38% with acalabrutinib and 51.3% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-major", "adverse-event",
  "In ELEVATE-RR, major bleeding occurred in 4.5% with acalabrutinib and 5.3% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-second", "second-primary",
  "In ELEVATE-RR, second primary malignancies other than nonmelanoma skin cancer occurred in 9% with acalabrutinib and 7.6% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-death-ae", "adverse-event",
  "In ELEVATE-RR, death from adverse events during the treatment-emergent period occurred in 6.4% with acalabrutinib and 9.5% with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-af-time", "cardiac-event",
  "In ELEVATE-RR, median time to atrial fibrillation or flutter was 28.8 months with acalabrutinib and 16 months with ibrutinib.", "cardiac", "treated");
rr("p84-rr-severe-af-time", "cardiac-event",
  "In ELEVATE-RR, median time to grade 3 or higher atrial fibrillation or flutter was 22.3 months with acalabrutinib and 4.8 months with ibrutinib.", "cardiac", "treated");
rr("p84-rr-new-af", "cardiac-event",
  "In ELEVATE-RR patients without prior atrial fibrillation or flutter, it occurred in 15 of 243 with acalabrutinib and 37 of 249 with ibrutinib.", "prior", "treated", true);
rr("p84-rr-af-age", "cardiac-event",
  "Among ELEVATE-RR patients with atrial fibrillation or flutter, 32% on acalabrutinib and 26.2% on ibrutinib were 75 or older.", "selected", "treated", true);
rr("p84-rr-af-history", "cardiac-event",
  "Among ELEVATE-RR patients with atrial fibrillation or flutter, 40% on acalabrutinib and 11.9% on ibrutinib had a history of atrial fibrillation.", "selected", "treated", true);
rr("p84-rr-af-htn", "cardiac-event",
  "Among ELEVATE-RR patients with atrial fibrillation or flutter, 60% on acalabrutinib and 54.8% on ibrutinib had a history of hypertension.", "selected", "treated", true);
rr("p84-rr-af-hr", "cardiac-event",
  "In ELEVATE-RR, the hazard ratio for atrial fibrillation or flutter was 0.52 for acalabrutinib versus ibrutinib.", "cardiac", "treated");
rr("p84-rr-htn-hr", "adverse-event",
  "In ELEVATE-RR, the hazard ratio for hypertension was 0.34 for acalabrutinib versus ibrutinib.", "cardiac", "treated");
rr("p84-rr-cardiac-hr", "cardiac-event",
  "In ELEVATE-RR, the hazard ratio for cardiac events was 0.72 for acalabrutinib versus ibrutinib.", "cardiac", "treated");
rr("p84-rr-aspergillus", "adverse-event",
  "ELEVATE-RR reported 5 Aspergillus infections with acalabrutinib and 2 with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-richter-del", "clinical-progression",
  "Among ELEVATE-RR patients who developed Richter transformation, 6 in each arm had del(17p).", "selected", "treated", true);
rr("p84-rr-exposure", "treatment-received",
  "Median treatment exposure in ELEVATE-RR was 38.3 months with acalabrutinib and 35.5 months with ibrutinib.", "rrSafety", "treated");
rr("p84-rr-richter-time", "clinical-progression",
  "In ELEVATE-RR, median time to Richter transformation was 7.1 months with acalabrutinib and 11.5 months with ibrutinib among those affected.", "selected", "treated", true);
ibrutinib("p84-rr-af-stop", "treatment-discontinuation",
  "ELEVATE-RR recorded 7 discontinuations for atrial fibrillation with ibrutinib.", "atrial", "single");
ibrutinib("p84-rr-vf", "cardiac-event",
  "ELEVATE-RR reported one case of grade 4 ventricular fibrillation on ibrutinib.", "cardiac", "single");
ibrutinib("p84-rr-sudden", "cardiac-event",
  "ELEVATE-RR reported one sudden cardiac death on ibrutinib.", "cardiac", "single");
acalabrutinib("p84-rr-pjp", "adverse-event",
  "ELEVATE-RR reported 5 cases of Pneumocystis jirovecii pneumonia on acalabrutinib.", "rrSafety", "single");

// ALPINE, PMID 39316666
alpine("p84-al-pfs", "progression-free-survival",
  "At 36 months in ALPINE, progression-free survival was 65.4% with zanubrutinib and 54.4% with ibrutinib.", "al", "effect");
intact("p84-al-intact", "progression-free-survival",
  "In ALPINE participants without del(17p) or TP53 mutation, the progression-free survival hazard ratio was 0.79 for zanubrutinib versus ibrutinib.", "alIntact", "subgroup", true);
alpine("p84-al-pfs-consistency", "progression-free-survival",
  "ALPINE reported sustained progression-free survival benefit in most major subgroups, including across prior lines of therapy.", "strata", "rate");
alpine("p84-al-active-hr", "progression-free-survival",
  "In ALPINE, counting only events on treatment gave a progression-free survival hazard ratio of 0.72 for zanubrutinib versus ibrutinib.", "active", "rate", true);
alpine("p84-al-active-36m", "progression-free-survival",
  "In ALPINE, counting only events on treatment gave 36-month progression-free survival of 78.7% with zanubrutinib and 71.5% with ibrutinib.", "active", "rate", true);
alpine("p84-al-covid-hr", "progression-free-survival",
  "In ALPINE, censoring deaths attributed to COVID-19 gave a progression-free survival hazard ratio of 0.66 for zanubrutinib versus ibrutinib.", "covid", "effect");
alpine("p84-al-covid-36m", "progression-free-survival",
  "In ALPINE, censoring deaths attributed to COVID-19 gave 36-month progression-free survival of 69.4% with zanubrutinib and 57.8% with ibrutinib.", "covid", "rate");
alpine("p84-al-response-ratio", "objective-response",
  "The ALPINE overall response ratio was 1.13 for zanubrutinib versus ibrutinib.", "al", "effect");
alpine("p84-al-lymphocytosis", "objective-response",
  "In ALPINE, 90.2% on zanubrutinib and 82.8% on ibrutinib achieved partial response with lymphocytosis or better.", "al", "effect");
alpine("p84-al-cr", "complete-response",
  "ALPINE reported complete response including incomplete marrow recovery in 11.6% with zanubrutinib and 7.7% with ibrutinib.", "al", "effect");
alpine("p84-al-os", "overall-survival",
  "Median overall survival was not reached in either ALPINE arm.", "al", "rate");
alpine("p84-al-death", "overall-survival",
  "ALPINE recorded 69 deaths with zanubrutinib and 83 with ibrutinib.", "al", "rate");
alpine("p84-al-stop-ae", "treatment-discontinuation",
  "In ALPINE, discontinuation for adverse events occurred in 21.4% with zanubrutinib and 28.3% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-stop-pd", "treatment-discontinuation",
  "In ALPINE, discontinuation for progression occurred in 18% with zanubrutinib and 22.5% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-interrupt", "adverse-event",
  "In ALPINE, dose interruption for adverse events occurred in 59.3% with zanubrutinib and 62% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-reduce", "adverse-event",
  "In ALPINE, dose reduction for adverse events occurred in 14.8% with zanubrutinib and 18.2% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-hospital", "adverse-event",
  "In ALPINE, hospitalisation for adverse events occurred in 48.5% with zanubrutinib and 57.1% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-covid-death", "adverse-event",
  "In ALPINE, death from COVID-19 occurred in 6.4% with zanubrutinib and 6.8% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-covid", "adverse-event",
  "In ALPINE, COVID-19-related infection occurred in 46% with zanubrutinib and 33.3% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-urti", "adverse-event",
  "In ALPINE, upper respiratory tract infection occurred in 29.3% with zanubrutinib and 19.8% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-diarrhoea", "adverse-event",
  "In ALPINE, diarrhoea occurred in 18.8% with zanubrutinib and 25.6% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-htn", "adverse-event",
  "In ALPINE, hypertension occurred in 27.2% with zanubrutinib and 25.3% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-severe-htn", "adverse-event",
  "In ALPINE, grade 3 or higher hypertension occurred in 17% with zanubrutinib and 16% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-severe-covid", "adverse-event",
  "In ALPINE, grade 3 or higher COVID-19-related infection occurred in 17.9% with zanubrutinib and 12% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-severe-pneumonia", "adverse-event",
  "In ALPINE, grade 3 or higher pneumonia occurred in 7.7% with zanubrutinib and 10.5% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-neutropenia", "adverse-event",
  "In ALPINE, neutropenia occurred in 31.5% with zanubrutinib and 29.6% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-severe-neutropenia", "adverse-event",
  "In ALPINE, grade 3 or higher neutropenia occurred in 22.8% with zanubrutinib and 22.8% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-febrile", "adverse-event",
  "In ALPINE, febrile neutropenia occurred in 1.2% with zanubrutinib and 1.2% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-opportunistic", "adverse-event",
  "In ALPINE, opportunistic infection occurred in 2.8% with zanubrutinib and 4.3% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-severe-opportunistic", "adverse-event",
  "In ALPINE, grade 3 or higher opportunistic infection occurred in 1.9% with zanubrutinib and 1.9% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-severe-joint", "adverse-event",
  "In ALPINE, grade 3 or higher neutropenia with grade 3 or higher infection occurred in 8.3% with zanubrutinib and 12.6% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-stop-cardiac", "treatment-discontinuation",
  "In ALPINE, discontinuation for cardiac events occurred in 0.9% with zanubrutinib and 4.9% with ibrutinib.", "alSafety", "treated");
alpine("p84-al-fatal", "adverse-event",
  "ALPINE recorded 43 fatal adverse events with zanubrutinib and 41 with ibrutinib.", "alSafety", "treated");
alpine("p84-al-fatal-infection", "adverse-event",
  "In ALPINE, infections accounted for 27 of 43 fatal adverse events with zanubrutinib and 24 of 41 with ibrutinib.", "selected", "treated", true);
alpine("p84-al-haemolysis", "adverse-event",
  "ALPINE recorded one autoimmune haemolytic anaemia case with zanubrutinib and two haemolytic anaemia cases with ibrutinib.", "alSafety", "treated");
alpine("p84-al-covid-rate", "adverse-event",
  "ALPINE reported 1.51 COVID-19-related infections per 100 person-months with zanubrutinib and 1.21 with ibrutinib.", "exposure", "treated");
alpine("p84-al-duration", "treatment-received",
  "Median exposure in ALPINE was 41.2 months with zanubrutinib and 37.8 months with ibrutinib.", "alSafety", "treated");
ibrutinib("p84-al-standard-18m", "progression-free-survival",
  "In the ALPINE ibrutinib arm, 18-month progression-free survival was 75% without COVID-19 adjustment.", "al", "single");
ibrutinib("p84-al-adjusted-18m", "progression-free-survival",
  "In the ALPINE ibrutinib arm, 18-month progression-free survival was 77% with COVID-19 adjustment.", "al", "single");
alpine("p84-al-vaccination", "treatment-received",
  "COVID-19 vaccination was reported by 46.9% on zanubrutinib and 38.6% on ibrutinib in ALPINE.", "vaccination", "rate");

// ECHO, PMID 40311141
echo("p84-e-induction", "treatment-received",
  "ECHO reported induction completion in 74.2% with acalabrutinib and 75.3% with placebo.", "echo", "rate");
echo("p84-e-maintenance", "treatment-received",
  "ECHO reported rituximab maintenance completion in 51.5% with acalabrutinib and 45.8% with placebo.", "echo", "rate");
echo("p84-e-stop", "treatment-discontinuation",
  "ECHO reported study drug discontinuation in 67.6% with acalabrutinib and 73.2% with placebo.", "echo", "rate");
echo("p84-e-stop-ae", "treatment-discontinuation",
  "In the ECHO patient disposition analysis, 43.1% stopped acalabrutinib and 31.4% stopped placebo because of adverse events.", "disposition", "rate");
echo("p84-e-stop-pd", "treatment-discontinuation",
  "ECHO reported discontinuation for progression in 12.4% with acalabrutinib and 28.8% with placebo.", "echo", "rate");
echo("p84-e-duration", "treatment-received",
  "Median treatment duration in ECHO was 28.6 months with acalabrutinib and 24.6 months with placebo.", "echoSafety", "treated");
echo("p84-e-intensity", "treatment-received",
  "Median relative dose intensity in ECHO was 96.3% with acalabrutinib and 97.3% with placebo.", "echoSafety", "treated");
echo("p84-e-pfs-events", "progression-free-survival",
  "In ECHO, 36.8% on acalabrutinib and 45.8% on placebo had progression or died.", "echo", "rate");
echo("p84-e-concordance", "progression-free-survival",
  "ECHO reported agreement with investigator assessment of progression-free survival in 94.3% with acalabrutinib and 95.7% with placebo.", "echo", "rate");
echo("p84-e-pfs-consistency", "progression-free-survival",
  "ECHO reported generally consistent progression-free survival benefit across subgroups. The authors discussed patients with high MIPI scores or Ki-67 of at least 30%.", "strata", "rate");
echo("p84-e-covid-pfs", "progression-free-survival",
  "Censoring COVID-19 deaths in ECHO gave a progression-free survival hazard ratio of 0.64 for acalabrutinib versus placebo.", "covid", "effect");
echo("p84-e-covid-pfs-median", "progression-free-survival",
  "After censoring COVID-19 deaths in ECHO, median progression-free survival was not reached with acalabrutinib and was 61.6 months with placebo.", "covid", "rate");
echo("p84-e-orr", "objective-response",
  "In ECHO, 91% responded with acalabrutinib and 88% with placebo by independent review.", "echo", "effect");
echo("p84-e-cr", "complete-response",
  "In ECHO, 66.6% achieved complete response with acalabrutinib and 53.5% with placebo.", "echo", "effect");
echo("p84-e-dor", "objective-response",
  "Among ECHO responders, median response duration was 63.5 months with acalabrutinib and 53.8 months with placebo.", "response", "rate", true);
echo("p84-e-mrd", "mrd-negativity",
  "At the end of induction in ECHO, 188 of 266 on acalabrutinib and 171 of 252 on placebo tested negative for residual disease.", "mrd", "rate", true);
echo("p84-e-negative", "mrd-negativity",
  "Among ECHO patients testing negative after induction, 11 of 188 on acalabrutinib and 26 of 171 on placebo tested positive during maintenance.", "conversion", "rate", true);
echo("p84-e-positive", "mrd-negativity",
  "Among ECHO patients testing positive after induction and assessed for conversion, 3 of 8 on acalabrutinib and 3 of 15 on placebo tested negative during maintenance.", "conversion", "rate", true);
echo("p84-e-os-median", "overall-survival",
  "In ECHO, median overall survival was not reached with either acalabrutinib or placebo.", "os", "rate");
echo("p84-e-covid-os", "overall-survival",
  "Censoring COVID-19 deaths in ECHO gave an overall survival hazard ratio of 0.75 for acalabrutinib versus placebo. The interval included no difference.", "covid", "effect");
echo("p84-e-deaths", "overall-survival",
  "ECHO recorded 97 deaths from any cause in the acalabrutinib arm and 106 in the placebo arm including crossover.", "os", "rate");
echo("p84-e-pd-deaths", "disease-specific-survival",
  "ECHO recorded 30 deaths from progression in the acalabrutinib arm and 43 in the placebo arm including crossover.", "os", "rate");
echo("p84-e-early-deaths", "adverse-event",
  "ECHO recorded 27 deaths from adverse events within 30 days after the last dose in the acalabrutinib arm and 27 in the placebo arm including crossover.", "os", "rate");
echo("p84-e-late-deaths", "adverse-event",
  "ECHO recorded 19 deaths from adverse events more than 30 days after the last dose in the acalabrutinib arm and 14 in the placebo arm including crossover.", "os", "rate");
echo("p84-e-other-deaths", "overall-survival",
  "ECHO recorded 14 deaths from other causes in the acalabrutinib arm and 16 in the placebo arm including crossover.", "os", "rate");
echo("p84-e-unknown", "overall-survival",
  "ECHO recorded 7 deaths with unknown cause in the acalabrutinib arm and 6 in the placebo arm including crossover.", "os", "rate");
echo("p84-e-ae-deaths", "adverse-event",
  "In ECHO, 15.4% assigned acalabrutinib and 13.7% assigned placebo died from adverse events.", "os", "rate");
echo("p84-e-covid-deaths", "adverse-event",
  "In ECHO, 33 patients assigned acalabrutinib and 26 assigned placebo died from COVID-19.", "os", "rate");
echo("p84-e-next", "treatment-received",
  "In ECHO, 30 of 299 assigned acalabrutinib and 88 of 299 assigned placebo received subsequent anticancer treatment.", "os", "rate");
echo("p84-e-btk", "treatment-received",
  "Among ECHO patients receiving further treatment, 13 of 30 assigned acalabrutinib and 76 of 88 assigned placebo received a BTK inhibitor.", "next", "rate", true);
control("p84-e-progressed", "treatment-received",
  "Of 99 ECHO placebo recipients with confirmed progression, 75 received further anticancer therapy.", "next", "single", true);
control("p84-e-salvage", "treatment-received",
  "Of 75 ECHO placebo recipients treated after confirmed progression, 68 received a BTK inhibitor.", "next", "single", true);
control("p84-e-crossover", "treatment-received",
  "In ECHO, 51 patients assigned placebo crossed over to acalabrutinib.", "next", "single");
control("p84-e-outside", "treatment-received",
  "In ECHO, 25 patients assigned placebo switched to a BTK inhibitor outside the study.", "next", "single");
echo("p84-e-infections-eair", "adverse-event",
  "In ECHO, grade 3 or higher infection rates were 17.4 per 100 patient-years with acalabrutinib and 16.0 with placebo.", "exposure", "treated");
echo("p84-e-early-covid", "adverse-event",
  "In ECHO, fatal COVID-19 within 30 days of the last dose occurred in 8.1% with acalabrutinib and 5.4% with placebo.", "fatal", "treated");
echo("p84-e-late-covid", "adverse-event",
  "ECHO reported four fatal COVID-19 events in each arm beyond 30 days after the last dose.", "fatal", "treated");
control("p84-e-control-pd", "clinical-progression",
  "In the ECHO placebo arm, 99 of 137 progression-free survival events were confirmed progressions.", "selected", "single", true);
control("p84-e-control-early", "disease-specific-survival",
  "In the ECHO placebo arm, 11 of 43 deaths from progression occurred within the first 6 months.", "selected", "single", true);
control("p84-e-control-second", "treatment-received",
  "Of 106 patients who died in the ECHO placebo arm, 38 received a BTK inhibitor as second-line therapy and 68 did not.", "selected", "single", true);
echo("p84-e-subsequent-btk", "treatment-received",
  "In ECHO, 13 of 299 assigned acalabrutinib and 76 of 299 assigned placebo subsequently received a BTK inhibitor.", "next", "rate");
echo("p84-e-subsequent-chemo", "treatment-received",
  "In ECHO, 12 of 299 assigned acalabrutinib and 29 of 299 assigned placebo subsequently received chemotherapy-based treatment.", "next", "rate");
echo("p84-e-subsequent-targeted", "treatment-received",
  "In ECHO, 12 of 299 assigned acalabrutinib and 17 of 299 assigned placebo subsequently received targeted or immune therapy.", "next", "rate");
echo("p84-e-subsequent-other", "treatment-received",
  "In ECHO, 1 of 299 assigned acalabrutinib and 3 of 299 assigned placebo subsequently received other therapies.", "next", "rate");
echo("p84-e-next-acalabrutinib", "treatment-received",
  "Among ECHO patients receiving further treatment, 1 of 30 assigned acalabrutinib and 55 of 88 assigned placebo received acalabrutinib.", "next", "rate", true);
echo("p84-e-next-ibrutinib", "treatment-received",
  "Among ECHO patients receiving further treatment, 7 of 30 assigned acalabrutinib and 17 of 88 assigned placebo received ibrutinib.", "next", "rate", true);
echo("p84-e-next-nemtabrutinib", "treatment-received",
  "Among ECHO patients receiving further treatment, 1 of 30 assigned acalabrutinib and 0 of 88 assigned placebo received nemtabrutinib.", "next", "rate", true);
echo("p84-e-next-pirtobrutinib", "treatment-received",
  "Among ECHO patients receiving further treatment, 2 of 30 assigned acalabrutinib and 4 of 88 assigned placebo received pirtobrutinib.", "next", "rate", true);
echo("p84-e-next-zanubrutinib", "treatment-received",
  "Among ECHO patients receiving further treatment, 2 of 30 assigned acalabrutinib and 5 of 88 assigned placebo received zanubrutinib.", "next", "rate", true);
echoAca("p84-e-ventricular-acalabrutinib-arrhythmia-1", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the acalabrutinib arm, 2 had grade 1 ventricular arrhythmia.", "selected", "single", true);
echoAca("p84-e-ventricular-acalabrutinib-extrasystoles-1", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the acalabrutinib arm, 2 had grade 1 ventricular extrasystoles.", "selected", "single", true);
echoAca("p84-e-ventricular-acalabrutinib-extrasystoles-2", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the acalabrutinib arm, 2 had grade 2 ventricular extrasystoles.", "selected", "single", true);
echoAca("p84-e-ventricular-acalabrutinib-tachycardia-1", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the acalabrutinib arm, 1 had grade 1 ventricular tachycardia.", "selected", "single", true);
control("p84-e-ventricular-placebo-arrhythmia-1", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the placebo arm, 1 had grade 1 ventricular arrhythmia.", "selected", "single", true);
control("p84-e-ventricular-placebo-arrhythmia-2", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the placebo arm, 1 had grade 2 ventricular arrhythmia.", "selected", "single", true);
control("p84-e-ventricular-placebo-extrasystoles-1", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the placebo arm, 3 had grade 1 ventricular extrasystoles.", "selected", "single", true);
control("p84-e-ventricular-placebo-extrasystoles-2", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the placebo arm, 1 had grade 2 ventricular extrasystoles.", "selected", "single", true);
control("p84-e-ventricular-placebo-tachycardia-2", "cardiac-event",
  "Among 7 ECHO patients with ventricular tachyarrhythmias in the placebo arm, 1 had grade 2 ventricular tachycardia.", "selected", "single", true);

// Each row retains its complete XML cell sequence. Read only the extracted pair
// for this period and grade, so the claim cannot drift from its numerators.
for (const row of results["40311141"]) {
  if (!row.id.startsWith("p84-e-table-")) continue;
  const { id, endpoint, cohort, source } = row;
  const bindingEndpoint: Endpoint = endpoint.includes("discontinuation") ? "treatment-discontinuation"
    : endpoint.startsWith("second primary") ? "second-primary"
    : /^(cardiac events|atrial fibrillation|ventricular tachyarrhythmias)\b/.test(endpoint) ? "cardiac-event"
    : "adverse-event";
  if (!row.groups || row.groups.length !== 2) throw new Error(`Expected two ECHO arms for ${id}`);
  const [a, b] = row.groups;
  if ("rate" in a && "rate" in b) {
    echo(id, bindingEndpoint,
      `For ${endpoint}, ECHO reported rates per 100 person-years of ${a.rate} with acalabrutinib and ${b.rate} with placebo.`,
      source.location.includes("A6") ? "scale" : "exposure", "treated");
    continue;
  }
  if (!("numerator" in a && "numerator" in b && "denominator" in a && "denominator" in b)) {
    throw new Error(`Expected paired ECHO safety counts for ${id}`);
  }
  const period = row.assessment === "Treatment-emergent period" ? "" : ` (${row.assessment})`;
  const limit = source.location.includes("A8") ? "fatal" : source.location.includes("A7") ? "discontinuation"
    : source.location.includes("A5") ? "grouped" : period ? "echoPhase" : "echoSafety";
  echo(id, bindingEndpoint,
    `ECHO recorded ${endpoint} in ${a.numerator} of ${a.denominator} patients on acalabrutinib and ${b.numerator} of ${b.denominator} on placebo${period}.`,
    limit, "treated", cohort !== "iml-echo-safety");
}
