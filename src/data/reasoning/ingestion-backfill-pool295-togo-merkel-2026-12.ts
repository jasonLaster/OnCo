import batch from "../paper-results-fulltext-pool295-togo-merkel-2026-12.json";
import { firstLineMcc } from "./cutaneous-scc-merkel/situations";
import { definePool } from "./ingestion-pool";

// PMC5980902 JATS SHA-256 b11eedf3f2e7ed9ed937f4ce0f18a09ac80b2da8bc2db6f8ac3d779b0837baf5
// PMC4927341 JATS SHA-256 c2b459c3561b3b57fc8d35bfebd3b37b037138c732b99bc7ffbe1487f90d02b1
// PMC4927341 figure captions hold values printed nowhere in the prose: median progression-free survival and its
// event count, tumour PD-L1 expression and its patterns, the test of response by tumour PD-L1 with its sample and
// exclusions, and ongoing initial responses. A figure location is a lead to the span verifier, so they are not
// typed. They were checked against the XML and saved in research/paper-archive/review/27093365.json.
// The Lomé register counts cancers. It supplies no treatment comparison.
// Keep baseline and laboratory findings at paper level. The early trial
// cohort is nested in the later report, which retains the overall response claim.
const slice = "cutaneous-scc-merkel";
const trial = "keynote-017";
const treated = "csccm-p295-treated";
const evaluable = "csccm-p295-evaluable";

export const pool295 = definePool({
  pool: 295, results: batch, prefix: "p295-mcc-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: treated, trial, n: 26, description: "Early pembrolizumab cohort", containedIn: "csccm-kn17" },
        { id: evaluable, trial, n: 25, description: "Assessed for response during treatment", containedIn: treated },
        { id: "csccm-p295-responders", trial, n: 14, description: "Confirmed responders at the early analysis", containedIn: evaluable },
        { id: "csccm-p295-progression", trial, n: 9, description: "Progression as best response", containedIn: evaluable },
        { id: "csccm-p295-grade-four", trial, n: 2, description: "Patients with grade four toxicities", containedIn: treated },
        { id: "csccm-p295-staining", trial, n: 25, description: "Evaluable pretreatment tumour staining", containedIn: treated },
        { id: "csccm-p295-correlates", trial, description: "Laboratory analyses with test-specific exclusions", containedIn: treated },
      ],
    },
  },
  designs: { early: { slice, population: firstLineMcc, intervention: ["pembrolizumab"], comparator: [], comparatorKind: "none" } },
  limits: {
    response: "This early analysis excluded a person still waiting for a scan. Later reports include more people from the same trial.",
    virus: "The virus groups were small. Comparing their response rates cannot establish whether viral status changes treatment benefit.",
    survival: "Follow-up was short. This estimate includes the early group from the same trial that later reported longer follow-up.",
    safety: "These events occurred in the early treatment group. Later reports include more people and longer observation.",
    stopped: "This describes only the people with the most severe events reported here. It does not give the overall chance of stopping treatment.",
  },
  readings: [
    ["cr", "early", "complete-response", "response", "In the early pembrolizumab report, 4 of 25 people assessed had a confirmed complete response."],
    ["viral-orr", "early", "objective-response", "virus", "In the early pembrolizumab report, 10 of 16 people with virus-positive tumours and 4 of 9 with virus-negative tumours had a confirmed response."],
    ["pfs", "early", "progression-free-survival", "survival", "In the early pembrolizumab report, an estimated 67% were alive without progression at 6 months."],
    ["ae", "early", "adverse-event", "safety", "In the early pembrolizumab report, 77% had a side effect linked to treatment."],
    ["severe", "early", "adverse-event", "safety", "In the early pembrolizumab report, 4 of 26 people had grade 3 or 4 side effects linked to treatment."],
    ["grade-four", "early", "adverse-event", "safety", "In the early pembrolizumab report, 2 of 26 people had a grade 4 side effect."],
    ["myocarditis", "early", "adverse-event", "safety", "One person developed severe inflammation of the heart muscle after the first dose of pembrolizumab."],
    ["enzymes", "early", "adverse-event", "safety", "One person had a severe rise in liver enzymes after two doses of pembrolizumab."],
    ["stopped", "early", "treatment-discontinuation", "stopped", "Both people with the most severe side effects described in the early report stopped pembrolizumab and received steroids."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "Everyone received pembrolizumab. " },
  },
});
