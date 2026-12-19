import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool437-w76-2026-12.json";
import { definePool } from "./ingestion-pool";

// Wave 2026-12-w76, pool437. Table 1 and the Results identify the three people
// without scans. The participant with oesophageal cancer received only a test dose.
// A binding can represent this union, while a claim needs one situation.
const colorectal: Situation = { cancer: "colorectal", phase: ["metastatic-later-line"], performanceStatus: ["0-1"] };
const scanned = [colorectal, { ...colorectal, cancer: "hcc" }, { ...colorectal, cancer: "pancreatic" }];
const treated = [...scanned, { ...colorectal, cancer: "metastatic-anal-cancer" }];
const exposed = [...treated, { ...colorectal, cancer: "esophageal" }];
const drug = { intervention: ["mebendazole"] };
const single = { ...drug, comparatorKind: "none" as const };
const claim = { ...drug, situation: colorectal };
const doses = { ...drug, comparator: ["mebendazole"], regimen: "Maximum daily dose compared with lower doses" };
const line = { direction: "supports" as const, inference: "single-arm" as const };
const safety = {
  ...line,
  applicability: { cancer: "Safety includes colorectal, liver, pancreatic, anal and oesophageal cancers, including one person who received only a test dose." },
};
const continuous = {
  ...line,
  applicability: { cancer: "Continuous treatment included people with colorectal, liver, pancreatic and anal cancers. The trial gives no separate colorectal estimate." },
};
const imaging = {
  ...line,
  applicability: { cancer: "Only people with colorectal, liver or pancreatic cancer had scans at week eight. The authors pooled their results." },
};
const clock = "start-of-treatment" as const;
const open = { kind: "undercutting" as const, status: "open" as const };

export const pool437 = definePool({
  pool: 437, results: batch, readings: [],
  additions: {
    // Blueprint measured staining and reader agreement. It did not test treatment outcomes.
    "sclc-treatment": {
      cohorts: [
        { id: "p437-blueprint", n: 81, description: "Lung cancer cases submitted to Blueprint for PD-L1 staining" },
        { id: "p437-small-cell", n: 10, containedIn: "p437-blueprint", description: "Small cell lung cancer specimens in Blueprint" },
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "metastatic-colorectal": {
      cohorts: [
        { id: "p437-exposed", n: 11, description: "Mansoori trial participants who received the mebendazole test dose" },
        { id: "p437-treated", n: 10, containedIn: "p437-exposed", description: "Participants who started continuous mebendazole" },
        { id: "p437-scanned", n: 8, containedIn: "p437-treated", description: "Participants assessed by CT at week eight" },
        { id: "p437-maximum", n: 5, containedIn: "p437-treated", description: "Participants prescribed the maximum daily dose" },
      ],
      bindings: [
        { ...single, population: exposed, result: "33903692-any-ae", endpoint: "adverse-event" },
        { ...single, population: exposed, result: "33903692-serious", endpoint: "adverse-event" },
        { ...doses, population: treated, comparatorKind: "active", result: "33903692-dose-safety", endpoint: "adverse-event" },
        { ...single, population: scanned, result: "33903692-response", endpoint: "objective-response" },
        // Progression alone, compared within patients against their own prior treatment.
        { ...single, population: scanned, result: "33903692-ttp", endpoint: "clinical-progression" },
        { ...single, population: scanned, result: "33903692-longer-ttp", endpoint: "clinical-progression" },
        { ...single, population: treated, result: "33903692-os", endpoint: "overall-survival" },
        { ...single, population: treated, result: "33903692-withdrawal", endpoint: "treatment-discontinuation" },
      ],
      claims: [
        {
          ...claim, id: "33903692-any-ae-claim", kind: "safety", outcome: { endpoint: "adverse-event", timeOrigin: clock },
          statement: "In the Mansoori trial of mebendazole for previously treated metastatic gastrointestinal cancers, all 11 participants reported at least one adverse event.",
          evidence: [{ ...safety, result: "33903692-any-ae" }],
        },
        {
          ...claim, id: "33903692-serious-claim", kind: "safety", outcome: { endpoint: "adverse-event", timeOrigin: clock },
          statement: "In the Mansoori trial of mebendazole for previously treated metastatic gastrointestinal cancers, 5 of 11 participants reported 9 serious events, including 3 fatal events. Investigators attributed none to mebendazole and reported no dose-limiting toxicity.",
          evidence: [{ ...safety, result: "33903692-serious" }],
        },
        {
          ...doses, situation: colorectal, id: "33903692-dose-safety-claim", kind: "safety", outcome: { endpoint: "adverse-event", timeOrigin: clock },
          statement: "In the Mansoori trial of previously treated metastatic gastrointestinal cancers, investigators reported no clear difference in safety between mebendazole at 4 g daily and lower doses.",
          evidence: [{ ...continuous, result: "33903692-dose-safety", inference: "observational-comparison" }],
        },
        {
          ...claim, id: "33903692-response-claim", kind: "rate", outcome: { endpoint: "objective-response", timeOrigin: clock },
          statement: "In the Mansoori trial of mebendazole for previously treated metastatic gastrointestinal cancers, all 8 people scanned at week 8 had progression and none had an objective tumour response.",
          evidence: [{ ...imaging, result: "33903692-response" }],
        },
        {
          ...claim, id: "33903692-ttp-claim", kind: "rate", outcome: { endpoint: "clinical-progression", timeOrigin: clock },
          statement: "For the 8 people with scans in the Mansoori trial of metastatic gastrointestinal cancers, the authors reported a median time to progression of 59 days on mebendazole and 162 days on the preceding treatment. They reported no longer time on mebendazole for any participant, but the table disagrees with the earlier treatment summary.",
          evidence: [{ ...imaging, result: "33903692-ttp" }, { ...imaging, result: "33903692-longer-ttp",
            overlapNote: "The same eight people, reported one by one. It repeats the median comparison and does not confirm it independently." }],
        },
        {
          ...claim, id: "33903692-os-claim", kind: "prognosis", outcome: { endpoint: "overall-survival", timeOrigin: clock },
          statement: "In the Mansoori trial of previously treated metastatic gastrointestinal cancers, the 10 people who started continuous mebendazole lived a median of 117 days from their first dose.",
          evidence: [{ ...continuous, result: "33903692-os" }],
        },
        {
          ...claim, id: "33903692-withdrawal-claim", kind: "rate", outcome: { endpoint: "treatment-discontinuation", timeOrigin: clock },
          statement: "In the Mansoori trial of previously treated metastatic gastrointestinal cancers, all 10 people who started continuous mebendazole stopped between 14 and 91 days after the first dose because their cancer progressed or their health worsened.",
          evidence: [{ ...continuous, result: "33903692-withdrawal" }],
        },
      ],
      defeaters: [
        { ...open, id: "33903692-any-ae-claim-no-control", target: { claim: "33903692-any-ae-claim" }, basis: { result: "33903692-any-ae" },
          statement: "The trial counted events from any cause. Without a control group, it cannot separate symptoms of advancing cancer from side effects." },
        { ...open, id: "33903692-serious-claim-no-control", target: { claim: "33903692-serious-claim" }, basis: { result: "33903692-serious" },
          statement: "The small trial had no control group and ended early. The investigators’ judgement about cause cannot rule out uncommon or delayed harms." },
        { ...open, id: "33903692-dose-safety-claim-no-control", target: { claim: "33903692-dose-safety-claim" }, basis: { result: "33903692-dose-safety" },
          statement: "Blood levels guided dose changes. The trial had no randomised dose groups and gave no event counts by dose, so it cannot establish equal safety." },
        { ...open, id: "33903692-response-claim-no-control", target: { claim: "33903692-response-claim" }, basis: { result: "33903692-response" },
          statement: "The trial had no control group and stopped early. Two people deteriorated before the first scan. Drug levels varied and the paper gives conflicting counts for reaching the target." },
        { ...open, id: "33903692-ttp-claim-no-control", target: { claim: "33903692-ttp-claim" }, basis: { result: "33903692-ttp" },
          statement: "Earlier treatment provides no concurrent control. The prior times in the table for people with scans do not reproduce the published median, so the size of the difference is uncertain." },
        { ...open, id: "33903692-os-claim-no-control", target: { claim: "33903692-os-claim" }, basis: { result: "33903692-os" },
          statement: "This small group had already received several treatments. Without a control group the study cannot show whether mebendazole changed survival." },
        { ...open, id: "33903692-withdrawal-claim-no-control", target: { claim: "33903692-withdrawal-claim" }, basis: { result: "33903692-withdrawal" },
          statement: "The trial had no control group. Stopping because health worsened does not establish that mebendazole caused the deterioration." },
      ],
    },
  },
});
