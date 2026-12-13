import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool186-pre2020-2026-12.json";
import { arms as all } from "./all-treatment/bindings";
import { arms as hodgkin } from "./hodgkin-lymphoma/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as thyroid } from "./thyroid-treatment/bindings";
import { refractoryTkiNaive } from "./thyroid-treatment/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC5881572 68f088a3476f4997b162888c69d653791118de745a6c53e24e893b34a3cc86f0
// PMC4366116 3fefcb79a43122b4b60496c9ed5e947796e4dec1610b72789fedc1478d1119e2
// PMC5819601 bb27ad178ca61555c15710b4f765a023165be7c0372f0d4538a9e4cf41365ce4
// PMC5082599 27d13264f5d535ffcd4add8dfda21852fc7c11fafd4563709cb06c11d2ac6968
// NCT00984282 and NCT01712490 specify randomisation as the progression clock.
// The ECHELON-1 manuscript predates the journal correction. Retain the corrected
// primary and interim ratios and follow-up already on file. The investigator
// landmark rates agree across versions. No new row replaces a later analysis.

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  population: Situation;
  slice: string;
};

const tower: Design = { ...all.tower, slice: "all-treatment" };
const decision: Design = {
  ...thyroid.decision, population: refractoryTkiNaive, comparatorKind: "placebo", slice: "thyroid-treatment",
};
const echelon: Design = { ...hodgkin.echelon, slice: "hodgkin-lymphoma" };
const quartz: Design = {
  slice: "metastatic-nsclc", population: { cancer: "nsclc", phase: ["metastatic-first-line", "metastatic-later-line"] },
  intervention: [{ kind: "radiotherapy", id: "whole-brain-with-supportive-care" }],
  comparator: [{ kind: "strategy", id: "supportive-care" }], comparatorKind: "active",
};

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const additions: Record<string, SliceAddition> = {
  "all-treatment": addition([
    { id: "p186-tower-remission", trial: "tower", containedIn: "all-tower", description: "Patients in complete remission with full, partial or incomplete blood count recovery after treatment." },
  ]),
  "thyroid-treatment": addition([
    { id: "p186-decision-genetics", trial: "decision-sorafenib", containedIn: "thy-decision", n: 256, description: "Tumour mutation data available for 126 patients assigned sorafenib and 130 assigned placebo." },
    { id: "p186-decision-braf", trial: "decision-sorafenib", containedIn: "p186-decision-genetics", description: "DECISION participants with a BRAF mutation." },
    { id: "p186-decision-ras", trial: "decision-sorafenib", containedIn: "p186-decision-genetics", description: "DECISION participants with a RAS mutation." },
    { id: "p186-decision-ras-wt", trial: "decision-sorafenib", containedIn: "p186-decision-genetics", description: "DECISION participants with wild-type RAS." },
    { id: "p186-decision-treated", trial: "decision-sorafenib", containedIn: "thy-decision", description: "Participants who took sorafenib or placebo during double-blind treatment." },
  ]),
  "hodgkin-lymphoma": addition([]),
  "metastatic-nsclc": addition([
    { id: "p186-quartz-symptoms", trial: "quartz", containedIn: "quartz-brain-cohort", description: "Participants with drowsiness data at four weeks." },
    { id: "p186-quartz-steroids", trial: "quartz", containedIn: "quartz-brain-cohort", description: "Participants with dexamethasone dose data during the first four weeks." },
  ]),
};

const pending = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p186-") && "endpointType" in r ? [[r.id, r] as const] : []));

function cite(result: string, design: Design, endpoint: Endpoint, statement: string, limit: string) {
  const row = pending.get(result);
  if (!row) throw new Error("Missing or repeated Pool 186 result " + result);
  pending.delete(result);
  const { slice, population, comparatorKind, ...contrast } = design;
  const extra = additions[slice];
  const id = result + "-claim";
  const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
  const rate = row.kind === "reported-percentage" || row.kind === "observed-proportion" || row.kind === "landmark-rate";
  const subgroup = row.subgroup || row.kind === "interaction-test" || row.kind === "effect-modification-claim";
  const applicability: Record<string, string> = {};
  if (row.subgroup) applicability.subgroup = limit;
  if (row.analysis === "exploratory") applicability.analysis = limit;
  if (row.maturity?.final === false) applicability.immature = limit;
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  extra.claims.push({
    id, statement, situation: population, ...contrast, kind: safety ? "safety" : rate ? "rate" : "effect",
    outcome: { endpoint, timeOrigin: row.timeOrigin },
    evidence: [{
      result, direction: "supports", applicability,
      inference: rate ? "rate-description" : subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  extra.defeaters.push({
    id: id + "-limit", target: { claim: id }, basis: { result },
    kind: "undercutting", status: "residual", statement: limit,
  });
}

cite("p186-tower-os", tower, "overall-survival",
  "In TOWER, estimated survival at 6 months was 54% with blinatumomab and 39% with chemotherapy.",
  "The trial stopped early for benefit. These estimates describe one time point and the survival curves came together later.");
cite("p186-tower-censored", tower, "overall-survival",
  "When follow-up stopped at transplant, the hazard ratio for death with blinatumomab versus chemotherapy was 0.66 (95% CI 0.50 to 0.88).",
  "Median follow-up was 11.7 months with blinatumomab and 11.8 months with chemotherapy. Transplant selection can depend on response, so censoring at transplant can bias the estimate.");
cite("p186-tower-censored-median", tower, "overall-survival",
  "With follow-up censored at transplant, median survival was 6.9 months on blinatumomab and 3.9 months on chemotherapy.",
  "This sensitivity analysis stops counting each patient at transplant. It uses the same trial population as the primary survival comparison.");
cite("p186-tower-efs", tower, "event-free-survival",
  "Estimated event-free survival at 6 months in TOWER was 31% with blinatumomab and 12% with chemotherapy.",
  "The endpoint combines relapse and death. These estimates cannot separate their contributions.");
cite("p186-tower-mrd", tower, "mrd-negativity",
  "Among patients in remission, 76% on blinatumomab and 48% on chemotherapy tested negative for residual disease.",
  "Treatment affected who reached remission. Comparing responders alone loses the protection of randomisation.");
cite("p186-tower-serious", tower, "adverse-event",
  "Serious adverse events affected 62% of treated patients on blinatumomab and 45% on chemotherapy.",
  "More patients assigned chemotherapy never started treatment. These percentages also leave differences in exposure time unadjusted.");
cite("p186-tower-stop", tower, "treatment-discontinuation",
  "Adverse events led 12% of patients receiving blinatumomab and 8% receiving chemotherapy to stop treatment.",
  "This comparison includes only patients who started their assigned treatment. Protocol rules for interrupting therapy differed between arms.");

cite("p186-decision-braf", decision, "progression-free-survival",
  "In DECISION participants whose tumours carried a BRAF mutation, the hazard ratio for progression or death with sorafenib versus placebo was 0.46 (95% CI 0.24 to 0.90).",
  "Only patients with tumour mutation data contributed. The interaction test did not establish that mutation status changed the treatment effect.");
cite("p186-decision-ras", decision, "progression-free-survival",
  "For patients with a RAS mutation, the hazard ratio for progression or death with sorafenib versus placebo was 0.49 (95% CI 0.24 to 1.00).",
  "Only patients with tumour mutation data contributed. The interaction test did not establish that mutation status changed the treatment effect.");
cite("p186-decision-ras-wt", decision, "progression-free-survival",
  "For patients with wild-type RAS, the hazard ratio for progression or death with sorafenib versus placebo was 0.60 (95% CI 0.42 to 0.85).",
  "Only patients with tumour mutation data contributed. The interaction test did not establish that mutation status changed the treatment effect.");
cite("p186-decision-braf-interaction", decision, "progression-free-survival",
  "DECISION found no clear interaction between BRAF mutation status and sorafenib for progression-free survival (P = 0.653).",
  "This exploratory test used the subset with mutation data. It cannot establish equal benefit across mutation groups.");
cite("p186-decision-ras-interaction", decision, "progression-free-survival",
  "DECISION found no clear interaction between RAS mutation status and sorafenib for progression-free survival (P = 0.422).",
  "This exploratory test used the subset with mutation data. It cannot establish equal benefit across mutation groups.");
cite("p186-decision-ttp", decision, "clinical-progression",
  "Median time to progression in DECISION was 11.1 months with sorafenib and 5.7 months with placebo.",
  "This secondary endpoint tracked progression. It cannot show whether patients lived longer, and patients could cross over to sorafenib after progression.");
cite("p186-decision-stop", decision, "treatment-discontinuation",
  "Adverse events led to withdrawal in 39 of 207 patients taking sorafenib and 8 of 209 taking placebo.",
  "These counts cover treated patients. Median treatment duration was longer with sorafenib, giving more time for adverse events to occur.");
cite("p186-decision-serious", decision, "adverse-event",
  "DECISION reported serious adverse events in 37.2% of patients on sorafenib and 26.3% on placebo.",
  "The safety population excludes a patient assigned placebo who did not receive treatment. Serious events can include complications of the cancer itself.");

cite("p186-echelon-events", echelon, "event-free-survival",
  "Independent review counted 117 modified progression-free survival events among 664 patients assigned brentuximab plus AVD and 146 among 670 assigned ABVD.",
  "The endpoint included further treatment after an incomplete response. These counts ignore differences in follow-up time.");
cite("p186-echelon-investigator", echelon, "event-free-survival",
  "At 2 years, investigators estimated modified progression-free survival of 81.0% with brentuximab plus AVD and 74.4% with ABVD.",
  "Investigators knew which treatment patients received. The primary analysis used independent review of these same patients.");
cite("p186-echelon-additional", echelon, "treatment-received",
  "After frontline treatment, 36 of 664 patients assigned brentuximab plus AVD and 54 of 670 assigned ABVD received high-dose chemotherapy plus transplantation.",
  "Later treatment depended on response and clinical decisions. These counts cannot establish whether transplantation improved survival.");
cite("p186-echelon-stage", echelon, "event-free-survival",
  "The authors suggested that patients with stage IV disease might benefit more from brentuximab plus AVD.",
  "This observation came from several subgroup comparisons. The passage gives no interaction test showing that stage changed the effect.");
cite("p186-echelon-infection", echelon, "adverse-event",
  "Grade 3 or higher infections occurred in 116 of 662 patients on brentuximab plus AVD and 66 of 659 on ABVD.",
  "The safety analysis included treated patients. The recommendation for preventive growth factor support changed during enrolment.");
cite("p186-echelon-neuropathy", echelon, "adverse-event",
  "Grade 3 or higher peripheral neuropathy affected 70 of 662 patients on brentuximab plus AVD and 11 of 659 on ABVD.",
  "These counts describe severity among treated patients. They do not show how long symptoms persisted.");
cite("p186-echelon-lung", echelon, "adverse-event",
  "Grade 3 or higher pulmonary toxicity occurred in 5 of 662 patients on brentuximab plus AVD and 21 of 659 on ABVD.",
  "The authors counted events related to interstitial lung disease. The comparison changes both bleomycin and brentuximab exposure.");

cite("p186-quartz-qaly", quartz, "quality-of-life",
  "In QUARTZ, patients averaged 46.4 quality-adjusted days with whole-brain radiotherapy plus supportive care and 41.7 with supportive care alone.",
  "The confidence interval for omitting radiotherapy included losses beyond the prespecified margin. The trial could not establish non-inferiority.");
cite("p186-quartz-median", quartz, "overall-survival",
  "Median survival in QUARTZ was 9.2 weeks with whole-brain radiotherapy plus supportive care and 8.5 weeks with supportive care alone.",
  "The trial enrolled patients unsuitable for surgery or stereotactic radiotherapy. These model-based medians cannot establish a survival benefit.");
cite("p186-quartz-sleep", quartz, "adverse-event",
  "In QUARTZ, 67 of 159 respondents assigned radiotherapy and 39 of 139 assigned supportive care alone reported moderate or severe drowsiness.",
  "Only patients who could report symptoms contributed. They knew their treatment, and the trial assessed several symptoms.");
cite("p186-quartz-kps", quartz, "overall-survival",
  "QUARTZ found no clear interaction between radiotherapy and performance status for survival (P = 0.0964).",
  "These exploratory subgroup comparisons had limited power. They cannot rule out differences in benefit.");
cite("p186-quartz-primary", quartz, "overall-survival",
  "QUARTZ found no clear interaction between radiotherapy and control of the primary tumour for survival (P = 0.0941).",
  "These exploratory subgroup comparisons had limited power. They cannot rule out differences in benefit.");
cite("p186-quartz-steroid", quartz, "treatment-received",
  "During the first four weeks, 143 of 245 patients assigned radiotherapy and 142 of 233 assigned supportive care alone reduced their dexamethasone dose.",
  "The analysis counted patients with dosing data. A reduction does not show that patients could stop taking dexamethasone.");

if (pending.size) throw new Error("Uncited Pool 186 results " + [...pending.keys()].join(", "));

export function appendPool186(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
