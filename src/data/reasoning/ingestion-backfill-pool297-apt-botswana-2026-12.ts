import batch from "../paper-results-fulltext-pool297-apt-botswana-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC4313867  9a0d9ac6fad226c7be3c8004bf1d5e9e30b010433a54ac640c1a5c7372366ad8
// PMC4534370  d6892e3735d2db1b2bd0428a3849a770e60a968b5feaba84c514eec6ab8839d0

// APT had one group and no control, so every claim describes what was observed in it.
// The Botswana registry study reports population trends. No treatment situation describes them.
const slice = "her2-residual";
const apt = {
  slice, population: { cancer: "breast-cancer" as const, receptorStatus: ["her2-positive" as const], phase: ["adjuvant-after-primary-surgery" as const] },
  intervention: ["paclitaxel", "trastuzumab"], comparatorKind: "none" as const,
};

export const pool297 = definePool({
  pool: 297, results: batch, prefix: "p297-apt-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p297-apt", trial: "apt-trial", description: "APT, patients who began paclitaxel and trastuzumab for small HER2-positive breast cancer", n: 406 },
        { id: "p297-apt-ef-decline", trial: "apt-trial", description: "APT patients whose trastuzumab was interrupted for a fall in ejection fraction without symptoms", n: 13, containedIn: "p297-apt" },
        { id: "p297-apt-allergy", trial: "apt-trial", description: "APT patients with a grade 3 or 4 allergic reaction", n: 7, containedIn: "p297-apt" },
      ],
    },
  },
  designs: { apt },
  limits: {
    efficacy: "The study had one group, so it cannot show how much of this outcome the treatment caused. Most tumours were small and follow-up was short.",
    events: "These are event counts from one group with no comparison, and they are too few to divide into subgroups.",
    safety: "These rates come from one group with no comparison, and cannot show how much of the harm this regimen added.",
    course: "This describes how treatment went in one group of trial participants. Other patients may differ.",
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "rate-description",
    uncontrolled: { when: () => true, note: "There was no control group. " },
  },
  readings: [
    ["idfs-3y", "apt", "invasive-disease-free-survival", "efficacy", "In APT, an estimated 98.7% of patients were alive without invasive disease at three years on paclitaxel and trastuzumab."],
    ["rfi-3y", "apt", "recurrence-free-survival", "efficacy", "In APT, the estimated three-year rate without recurrence or death from breast cancer was 99.2%, an exploratory measure."],
    ["events-any", "apt", "invasive-disease-free-survival", "events", "In APT, 12 of 406 patients had an invasive disease event or died."],
    ["distant", "apt", "invasive-disease-free-survival", "events", "In APT, 2 of 406 patients had distant metastases, one of them from a HER2-negative cancer."],
    ["neuropathy-g3-12w", "apt", "adverse-event", "safety", "In APT, 13 of 406 patients had grade 3 neuropathy while paclitaxel and trastuzumab were given together."],
    ["lvsd-g3", "apt", "cardiac-event", "safety", "In APT, 2 of 406 patients had symptomatic heart failure, and both recovered after trastuzumab was stopped."],
    ["ef-decline", "apt", "cardiac-event", "safety", "In APT, 13 of 406 patients had trastuzumab interrupted for a fall in heart pumping function without symptoms."],
    ["ef-not-normalised", "apt", "cardiac-event", "safety", "Of 13 APT patients with that fall in heart pumping function, 2 did not return to normal and could not finish trastuzumab."],
    ["allergy-g3-4", "apt", "adverse-event", "safety", "In APT, 7 of 406 patients had a grade 3 or 4 allergic reaction."],
    ["stopped-protocol-toxicity", "apt", "treatment-discontinuation", "safety", "In APT, 24 of 406 patients stopped therapy because of side effects the protocol specified."],
    ["completed", "apt", "treatment-received", "course", "In APT, 356 of 406 patients completed all 52 weeks of therapy."],
  ],
});
