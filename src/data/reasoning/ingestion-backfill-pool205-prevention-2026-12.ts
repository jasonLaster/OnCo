import batch from "../paper-results-fulltext-pool205-prevention-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";

const additions: Record<string, SliceAddition> = {
  "gynae-endometrial-cervical": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p205-cvt", n: 7466, description: "Women randomised in the original Costa Rica Vaccine Trial." },
    { id: "p205-cvt-early", containedIn: "p205-cvt", n: 5312, description: "Efficacy cohort during the blinded phase, with 2,635 vaccine and 2,677 control participants." },
    { id: "p205-cvt-follow", overlapsWith: ["p205-cvt"], n: 5471, description: "Open follow-up of 2,635 vaccinated women and 2,836 newly recruited unvaccinated women." },
    { id: "p205-cvt-late", containedIn: "p205-cvt-follow", n: 4603, description: "Long-term efficacy cohort with 2,073 vaccine and 2,530 new control participants. Denominators vary by visit and lesion grade." },
    { id: "p205-cvt-combined", description: "Cumulative efficacy analysis across both phases. The control group changed after the blinded phase." },
    { id: "p205-cvt-inclusive", containedIn: "p205-cvt-follow", description: "Sensitivity analysis including vaccinated women with HPV at baseline." },
  ] },
  "colon-adjuvant": { bindings: [], claims: [], defeaters: [], cohorts: [
    { id: "p205-d-randomised", n: 42, description: "People with operable colon cancer randomly assigned to vitamin D or placebo before surgery." },
    { id: "p205-d-safety", containedIn: "p205-d-randomised", n: 33, description: "Participants who took at least one dose." },
    { id: "p205-d-tissue", containedIn: "p205-d-safety", n: 24, description: "Participants who completed treatment and provided tissue at resection. The number of usable specimens varied by test and visit." },
    { id: "p205-d-paired", containedIn: "p205-d-tissue", description: "Participants with cytotoxic T cell measurements both before treatment and at surgery." },
    { id: "p205-d-plasma", containedIn: "p205-d-randomised", description: "Participants with available plasma vitamin D measurements." },
  ] },
};

const vaccine: PoolDesign = {
  slice: "gynae-endometrial-cervical", population: { cancer: "cervical", phase: ["primary-prevention"] },
  intervention: ["hpv-bivalent-vaccine"], comparator: [], comparatorKind: "observation",
  regimen: "Prevention of cervical precancer in Costa Rica, vaccinated women and newly enrolled unvaccinated controls",
};
const supplement = { kind: "strategy", id: "preoperative-vitamin-d-supplementation" } as const;
const study: PoolDesign = {
  slice: "colon-adjuvant",
  population: { cancer: "colorectal", primarySite: ["colon"], clinicalStage: ["I", "II", "III"], phase: ["neoadjuvant"] },
  intervention: [supplement], comparator: [], comparatorKind: "placebo", regimen: "Vitamin D or placebo before colon surgery",
};
const combined: PoolDesign = {
  ...study, intervention: [{ kind: "strategy", id: "preoperative-vitamin-d-or-placebo" }],
  comparatorKind: "none", regimen: "Vitamin D and placebo arms pooled before colon surgery",
};

const limits = {
  follow: "The original controls were replaced. These counts come from observational follow-up and cannot establish that vaccination caused an event.",
  events: "The manuscript counts events. A person could contribute more than one event, so the totals cannot be read as numbers of women affected.",
  conflict: "The published abstract and archived manuscript give different totals. The available text does not explain the difference or support a comparison of death rates.",
  short: "Safety follow-up covered a small group taking study treatment briefly before surgery. It cannot rule out rare harms or establish the safety of longer use.",
  pooled: "The two arms are combined here. The result cannot show whether vitamin D changed the risk compared with placebo.",
  case: "This report describes one participant. The paper gives no arm-specific safety denominators in the main text.",
  start: "Taking a first dose does not establish that someone finished treatment or had tissue available for testing.",
};

// CIN incidence and vaccine efficacy have no matching endpoint in the treatment graph.
// Likewise, immune assays and plasma concentrations do not measure clinical response.
// Keep these results on the papers and bind only safety and treatment receipt.
const readings: PoolReading<never, keyof typeof limits>[] = [
  ["cvt-related", vaccine, "adverse-event", "follow", "During follow-up of the Costa Rica prevention study, investigators attributed no serious event to the HPV vaccine."],
  ["cvt-grade-three", vaccine, "adverse-event", "events", "The archived Costa Rica vaccine manuscript lists 452 grade three serious events in vaccinated women and 438 in unvaccinated women."],
  ["cvt-life-threatening", vaccine, "adverse-event", "follow", "The Costa Rica prevention study recorded 5 life-threatening events in vaccinated women and 1 in unvaccinated women during follow-up."],
  ["cvt-fatal", vaccine, "adverse-event", "conflict", "The two reports of deaths during follow-up of the Costa Rica prevention study disagree. The published abstract attributes none to HPV vaccination."],
  ["d-start", combined, "treatment-received", "start", "Of 42 people assigned to vitamin D or placebo before colon surgery, 33 took at least one dose."],
  ["d-any", combined, "adverse-event", "pooled", "Across both arms, 5 of 33 people who took vitamin D or placebo before colon surgery reported an adverse event."],
  ["d-calcium", study, "adverse-event", "short", "No participant assessed for safety reported high blood calcium while taking vitamin D or placebo before colon surgery."],
  ["d-stones", study, "adverse-event", "short", "No participant assessed for safety reported urinary stones while taking vitamin D or placebo before colon surgery."],
  ["d-nausea", study, "adverse-event", "case", "One participant reported mild nausea that investigators considered possibly related to vitamin D before colon surgery."],
  ["d-vomiting", study, "adverse-event", "case", "One participant taking placebo before colon surgery reported vomiting that investigators considered unlikely to be related to study treatment."],
  ["d-diarrhoea", study, "adverse-event", "case", "The participant who reported vomiting on placebo before colon surgery also reported diarrhoea. Investigators considered a link to study treatment unlikely."],
];

export const pool205 = definePool({
  pool: 205, prefix: "p205-", results: batch, additions, limits, readings,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "received-treatment" ? "observational-rate" : "rate-description",
  },
});
