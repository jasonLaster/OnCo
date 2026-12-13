import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC3853623 6746667ad2d2ebfc92824b3c378784ec1fc1ea9bdcef3b7af9b38fd15108355e
// PMC9639395 d5c42ba98f916563618f67ed9a36a1ee0ca86a65fe94a6abe23db6a9cd363830
// PMC9209747 b467092c7f616d9b7594c51bab669e85a2f5c2a4a7d8261ae4159a69548291c1
// PMC11922736 0bf7cfa3a28b722ce92f8cc433782fbd3c3d7940afa984777d4f124df760238f

// This CNS registry also holds the midline glioma reports. Keep their population
// separate from glioblastoma and do not attach them to adult treatment decisions.
const population = { cancer: "dipg-dmg" };
const additions: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p57-cns-all", trial: "cns-2007-04", n: 43, description: "CNS 2007 04, registered and treated patients with clinically and radiologically diagnosed DIPG" },
    { id: "p57-cns-growth", containedIn: "p57-cns-all", n: 7, description: "Children with increased tumour size on the post-radiotherapy scan" },
    { id: "p57-cns-induction", containedIn: "p57-cns-all", description: "Patients contributing to induction toxicity reporting during radiotherapy" },
    { id: "p57-cns-maintenance", containedIn: "p57-cns-all", overlapsWith: ["p57-cns-induction"], description: "Patients contributing to maintenance toxicity reporting after radiotherapy" },
    { id: "p57-onc-all", trial: "nct03416530", n: 22, description: "ONC014, published paediatric dose escalation and expansion cohort after radiotherapy, including nonpontine tumours" },
    { id: "p57-onc-pre", containedIn: "p57-onc-all", n: 16, description: "Started ONC201 before recurrence" },
    { id: "p57-onc-relapse", containedIn: "p57-onc-all", n: 6, description: "Recurrent disease at first ONC201 dose" },
    { id: "p57-advl-all", trial: "nct01922076", n: 46, description: "ADVL1217, eligible patients with newly diagnosed DIPG" },
    { id: "p57-advl-scan", containedIn: "p57-advl-all", n: 41, description: "Evaluable for centrally reviewed imaging response" },
    { id: "p57-advl-level-4", containedIn: "p57-advl-all", n: 6, description: "Treated at adavosertib dose level four" },
    { id: "p57-advl-level-7", containedIn: "p57-advl-all", n: 6, description: "Fully evaluable for toxicity at adavosertib dose level seven" },
  ],
};

const limits = {
  benchmark: "The trial tested survival against a fixed benchmark. It could not isolate the contribution of temozolomide to survival with radiotherapy.",
  failure: "The composite included stopping temozolomide for reasons other than progression. Completing maintenance without progression did not count as failure.",
  scan: "Scan changes after radiation can be difficult to interpret. Stable disease and tumour shrinkage are distinct outcomes and neither establishes longer survival.",
  exposure: "Progression prevented some patients from starting maintenance. The induction course was incompletely documented for two patients.",
  period: "The investigators report percentages by treatment period without the corresponding counts. Patients who reached maintenance were a selected group.",
  oncTiming: "The children started treatment at different points after radiation. Survival from diagnosis includes time before the first dose and the small recurrence groups cannot establish when to start.",
  dlt: "Rapid progression prevented one child from completing the toxicity window. The absence of reported dose-limiting events cannot exclude rare or later harms.",
  emergent: "These events occurred during follow-up regardless of cause. The text gives grade-specific rates, while the table also reports events across all grades.",
  related: "Investigators considered a link to ONC201 possible or probable. The dose changes occurred among the same children with neutropenia.",
  discrepancy: "The abstract gives the historical survival estimate for the trial. The full Results section distinguishes the groups, which were treated in different studies.",
  advl: "The study escalated doses in small groups. Patients receiving too little planned treatment could not be fully assessed for toxicity.",
};

type Clock = NonNullable<ClaimInput["outcome"]>["timeOrigin"];
function report(prefix: string, intervention: ResultBindingInput["intervention"], regimen: string) {
  return (key: string, endpoint: Endpoint, statement: string, limit: keyof typeof limits, timeOrigin?: Clock, postHoc = false) => {
    const result = `p57-${prefix}-${key}`;
    const id = result + "-claim";
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const subgroup = limit === "oncTiming" || (prefix === "cns" && key === "growth");
    const applicability = {
      ...(subgroup && { subgroup: limits[limit] }),
      ...(postHoc && { analysis: "The trial authors identified this survival analysis as post hoc." }),
    };
    additions.bindings.push({ result, endpoint, population, intervention, regimen, comparatorKind: "none" });
    additions.claims.push({
      id, statement, situation: population, intervention, regimen, kind: safety ? "safety" : "rate",
      outcome: { endpoint, timeOrigin },
      evidence: [{ result, direction: "supports", inference: "single-arm",
        applicability }],
    });
    additions.defeaters.push({
      id: result + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
      statement: "There was no concurrent control group. " + limits[limit],
    });
  };
}

const radiation = { kind: "radiotherapy" as const, id: "focal-cranial-radiotherapy" };
const cns = report("cns", ["temozolomide", radiation], "Concurrent temozolomide and radiotherapy followed by planned dose-dense maintenance temozolomide");
const onc = report("onc", ["dordaviprone"], "Weekly oral ONC201 after radiotherapy");
const advl = report("advl", ["adavosertib", radiation], "Adavosertib on days of cranial radiotherapy");

// PMC3853623
cns("os-nine", "overall-survival", "Estimated survival nine months after study entry was 56% with temozolomide and radiotherapy (one-sided p = 0.23 against the 50% benchmark).", "benchmark", "registration");
cns("os-one", "overall-survival", "The estimated proportion alive one year after study entry with temozolomide and radiotherapy was 0.35.", "benchmark", "registration");
cns("os-two", "overall-survival", "The estimated proportion alive two years after study entry with temozolomide and radiotherapy was 0.17.", "benchmark", "registration");
cns("os", "overall-survival", "Median survival from study entry with temozolomide and radiotherapy was 9.5 months.", "benchmark", "registration");
cns("failure", "event-free-survival", "Median time from study entry to death or early discontinuation of temozolomide was 168 days.", "failure", "registration");
cns("failure-year", "event-free-survival", "By one year after study entry, 88% had died or withdrawn from temozolomide treatment.", "failure", "registration");
cns("scan", "objective-response", "After radiotherapy with temozolomide, 11 children had a partial response, 26 had stable disease, 4 had progression and 2 lacked a scan assessment.", "scan");
cns("growth", "clinical-progression", "Among 7 children whose tumours grew on scans after radiotherapy with temozolomide, 4 met RECIST criteria for progression.", "scan");
cns("induction", "treatment-received", "38 of 43 received the full induction course of temozolomide.", "exposure");
cns("induction-reduce", "adverse-event", "3 of 43 had a temozolomide dose reduction during induction.", "exposure");
cns("complete", "treatment-received", "5 of 43 patients received all 12 maintenance courses of temozolomide.", "exposure");
cns("no-maintenance", "treatment-received", "7 of 43 did not start maintenance temozolomide, including 6 with progression.", "exposure");
cns("withdraw", "treatment-discontinuation", "3 of 43 stopped study treatment because of blood toxicity during the temozolomide trial.", "exposure");
cns("reduce", "adverse-event", "10 of 43 had a temozolomide dose reduction on at least one course.", "exposure");
cns("courses", "treatment-received", "Patients received a median of 3 maintenance courses of temozolomide.", "exposure");
cns("induction-lymph", "adverse-event", "During induction temozolomide, the reported rate of grade 3 or 4 lymphopenia was 45%.", "period");
cns("induction-neut", "adverse-event", "During induction temozolomide, the reported rate of grade 3 or 4 neutropenia was 12%.", "period");
cns("induction-platelets", "adverse-event", "During induction temozolomide, the reported rate of grade 3 or 4 thrombocytopenia was 10%.", "period");
cns("induction-infection", "adverse-event", "During induction temozolomide, the reported rate of grade 3 or 4 infection was 10%.", "period");
cns("induction-wbc", "adverse-event", "During induction temozolomide, the reported rate of grade 3 or 4 leukopenia was 8%.", "period");
cns("induction-nausea", "adverse-event", "During induction temozolomide, the reported rate of grade 3 or 4 nausea was 8%.", "period");
cns("maintenance-lymph", "adverse-event", "During maintenance temozolomide, the reported rate of grade 3 or 4 lymphopenia was 68%.", "period");
cns("maintenance-infection", "adverse-event", "During maintenance temozolomide, the reported rate of grade 3 or 4 infection was 24%.", "period");
cns("maintenance-wbc", "adverse-event", "During maintenance temozolomide, the reported rate of grade 3 or 4 leukopenia was 21%.", "period");
cns("maintenance-neut", "adverse-event", "During maintenance temozolomide, the reported rate of grade 3 or 4 neutropenia was 15%.", "period");
cns("maintenance-platelets", "adverse-event", "During maintenance temozolomide, the reported rate of grade 3 or 4 thrombocytopenia was 12%.", "period");
cns("maintenance-fatigue", "adverse-event", "During maintenance temozolomide, the reported rate of grade 3 or 4 fatigue was 12%.", "period");

// PMC9639395
onc("pre-pfs", "progression-free-survival", "In children who started ONC201 before recurrence, median progression-free survival from the first dose was 20.4 weeks.", "oncTiming", "start-of-treatment");
onc("pre-os", "overall-survival", "For children starting ONC201 before recurrence, median survival from diagnosis was 53.8 weeks.", "oncTiming", "diagnosis");
onc("pre-delay", "time-to-treatment", "Children starting ONC201 before recurrence began treatment a median of 22.9 weeks after diagnosis.", "oncTiming", "diagnosis");
onc("relapse-pfs", "progression-free-survival", "For children with recurrent disease, median progression-free survival from starting ONC201 was 12.6 weeks.", "oncTiming", "start-of-treatment");
onc("relapse-os", "overall-survival", "For children with recurrent disease, the reported survival from starting ONC201 was 19.6 weeks.", "oncTiming", "start-of-treatment");
onc("doses", "treatment-received", "Children received a median of 18 weekly doses of ONC201, with no reported dose-limiting toxicity or discontinuation for toxicity attributed to ONC201.", "dlt");
onc("window", "treatment-received", "One of 22 children did not complete the ONC201 toxicity observation window because of rapid progression.", "dlt");
onc("nausea", "adverse-event", "In the ONC201 trial, the reported rate of grade 1 or 2 nausea was 22.7%.", "emergent");
onc("vomit", "adverse-event", "In the ONC201 trial, the reported rate of grade 1 or 2 vomiting was 18.2%.", "emergent");
onc("headache", "adverse-event", "In the ONC201 trial, the reported rate of grade 1 or 2 headache was 13.6%.", "emergent");
onc("alt", "adverse-event", "In the ONC201 trial, the reported rate of grade 1 or 2 increased alanine aminotransferase was 13.6%.", "emergent");
onc("neut", "adverse-event", "In the ONC201 trial, the reported rate of grade 3 or 4 neutropenia was 13.6%.", "emergent");
onc("ast", "adverse-event", "In the ONC201 trial, the reported rate of grade 3 or 4 increased aspartate aminotransferase was 4.5%.", "emergent");
onc("lymph", "adverse-event", "In the ONC201 trial, the reported rate of grade 3 or 4 decreased lymphocyte count was 4.5%.", "emergent");
onc("wbc", "adverse-event", "In the ONC201 trial, the reported rate of grade 3 or 4 decreased white blood cell count was 4.5%.", "emergent");
onc("related", "adverse-event", "3 of 22 children had grade 3 neutropenia considered possibly or probably related to ONC201.", "related");
onc("held", "adverse-event", "2 of 22 children had ONC201 withheld for neutropenia.", "related");
onc("reduced", "adverse-event", "One of 22 children had the ONC201 dose reduced for neutropenia.", "related");

// PMC9209747
advl("os", "overall-survival", "The full Results section reports median survival of 11.8 months from enrolment with adavosertib and radiotherapy and 11.1 months in historical controls.", "discrepancy", "registration");
advl("response", "objective-response", "Of 41 patients evaluable for response to adavosertib with radiotherapy, 33 had stable disease as their best response and 8 had progression.", "scan");
advl("exposure", "treatment-received", "7 of 46 patients received less than 85% of planned adavosertib and could not be fully evaluated for toxicity.", "advl");
advl("alt", "adverse-event", "At adavosertib dose level 4, one of six treated patients had a persistent rise in alanine aminotransferase as a grade 3 dose-limiting toxicity.", "advl");
advl("neut", "adverse-event", "At adavosertib dose level 7, one of six evaluable patients had neutropenia as a grade 4 dose-limiting toxicity.", "advl");

export function appendPool57(name: string, slice: SliceAddition) {
  if (name !== "glioblastoma-mgmt") return;
  slice.cohorts.push(...additions.cohorts);
  slice.bindings.push(...additions.bindings);
  slice.claims.push(...additions.claims);
  slice.defeaters.push(...additions.defeaters);
}
