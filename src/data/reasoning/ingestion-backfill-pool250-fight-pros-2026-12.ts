import batch from "../paper-results-fulltext-pool250-fight-pros-2026-12.json";
import { fgfr, fightAll } from "./biliary-tract-treatment/situations";
import { definePool } from "./ingestion-pool";

// SHA-256 before parsing, including the period-specific DXA measurements in Table S4.
// PMC8461541  4ea6ad43c4742f0259f1608cd0cfb6e6545a3315cd0b9143dbec4c1799eb87af
// PMC6752269  86f540e217fc0dc6ecc618bbc4b5c681483cdae82ca587f9b19e6a3877b10cfe
// 41436_2018_297_MOESM1_ESM.docx  e06559d2c783ef811f654d025da4db4b37b1e08c6d8eb6f7b2c300381239dada

const slice = "biliary-tract-treatment";
const trial = "fight-202";
const arm = { slice, intervention: ["pemigatinib"], comparator: [], comparatorKind: "none" as const };

// Keep the early estimates on the publication. The existing final report supplies
// the headline claims. The group without alterations changed from 18 to 17;
// neither common membership nor the reason for that change can be inferred here.
// PROS is a noncancer condition. Its paired scans, safety set and quality of life
// samples stay on the paper and do not enter a cancer treatment comparison.
export const pool250 = definePool({
  pool: 250, results: batch, prefix: "p250-fight-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p250-fight-all", trial, n: 146, containedIn: "btc-fight-all", description: "All treated at the primary analysis, including one person without central confirmation" },
        { id: "p250-fight-a", trial, n: 107, containedIn: ["p250-fight-all", "btc-fight"], description: "FGFR2 fusion or rearrangement at the primary analysis" },
        { id: "p250-fight-b", trial, n: 20, containedIn: "p250-fight-all", description: "Other FGF or FGFR alterations at the primary analysis" },
        { id: "p250-fight-c", trial, n: 18, containedIn: "p250-fight-all", description: "No FGF or FGFR alterations at the primary analysis" },
        { id: "p250-fight-original", trial, n: 60, containedIn: "p250-fight-a", description: "Original enrolment in the fusion or rearrangement group" },
        { id: "p250-fight-expansion", trial, n: 47, containedIn: "p250-fight-a", description: "Additional enrolment after the protocol amendment" },
        { id: "p250-fight-responders", trial, n: 38, containedIn: "p250-fight-a", description: "Confirmed responders at the primary analysis" },
        { id: "p250-fight-scans", trial, n: 103, containedIn: "p250-fight-a", description: "Participants with target lesion measurements after baseline" },
      ],
    },
  },
  designs: { fusion: { ...arm, population: fgfr }, treated: { ...arm, population: fightAll } },
  limits: {
    period: "This sensitivity analysis split the same molecular group by enrolment period. The study did not randomly assign people to periods or test whether the response rates differed.",
    safety: "The first report counted events across all molecular groups, regardless of cause. The frequency in people with a fusion alone may differ.",
    dose: "These dose changes were recorded across all molecular groups by the first analysis. The same person could have both an interruption and a reduction.",
  },
  readings: [
    ["original", "fusion", "objective-response", "period", "Among the first 60 people with an FGFR2 fusion or rearrangement to enter the study, 21 had a confirmed response to pemigatinib."],
    ["expansion", "fusion", "objective-response", "period", "Among the 47 people with an FGFR2 fusion or rearrangement who joined after the study expanded, 17 had a confirmed response to pemigatinib."],
    ["phosphate", "treated", "adverse-event", "safety", "In the first report, 88 of 146 people taking pemigatinib had high blood phosphate."],
    ["low", "treated", "adverse-event", "safety", "In the first report, 18 of 146 people taking pemigatinib had severely low blood phosphate."],
    ["nails", "treated", "adverse-event", "safety", "In the first report, 62 of 146 people taking pemigatinib had nail problems."],
    ["retinal", "treated", "adverse-event", "safety", "In the first report, 6 of 146 people taking pemigatinib had eye problems involving fluid under the retina."],
    ["reduction", "treated", "adverse-event", "dose", "In the first report, adverse events led 20 of 146 people to reduce their dose of pemigatinib."],
    ["interruption", "treated", "adverse-event", "dose", "In the first report, adverse events led 62 of 146 people to pause pemigatinib."],
  ],
  rules: {
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "Everyone received pemigatinib. " },
  },
});
