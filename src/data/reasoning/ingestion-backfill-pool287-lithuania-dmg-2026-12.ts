import batch from "../paper-results-fulltext-pool287-lithuania-dmg-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC6327347  245bcbab2cf054ec8693dc6d031c2c4042cee21fe0062b3609eb1f9c59fe0e8f
// PMC7241441  838188a0fcaca9018508bab1333cbd1abc66cfbf5363ba17e0c649ca3c28905b

// The Lithuanian registry reports population incidence, case mix and participation.
// None estimates a comparison between women who did and did not attend screening.
// The glioma series followed an earlier trial. Its individual expanded access
// protocols were separate from that trial, so the cohorts below have no trial id.
const slice = "glioblastoma-mgmt";
const weekly = {
  slice, population: { cancer: "dipg-dmg" }, intervention: ["dordaviprone"], comparatorKind: "none" as const,
};

export const pool287 = definePool({
  pool: 287, results: batch, prefix: "p287-dmg-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p287-dmg-all", description: "Expanded access to weekly dordaviprone after radiotherapy for midline glioma", n: 18 },
        { id: "p287-dmg-children", description: "Patients under 20 at entry", n: 11, containedIn: "p287-dmg-all" },
        { id: "p287-dmg-rec", description: "Disease had recurred at entry", n: 14, containedIn: "p287-dmg-all", overlapsWith: ["p287-dmg-children"] },
        { id: "p287-dmg-adult", description: "Adults over 20 with recurrent disease", n: 7, containedIn: "p287-dmg-rec" },
        { id: "p287-dmg-child", description: "Children under 20 with recurrent disease", n: 7, containedIn: ["p287-dmg-rec", "p287-dmg-children"] },
        { id: "p287-dmg-adj", description: "Children starting after radiotherapy before recurrence", n: 4, containedIn: "p287-dmg-children" },
        { id: "p287-dmg-ongoing", description: "Patients still taking dordaviprone at the cutoff", n: 5, containedIn: "p287-dmg-all", overlapsWith: ["p287-dmg-adj", "p287-dmg-adult"] },
        { id: "p287-dmg-ongoingadult", description: "Adults still taking dordaviprone at the cutoff", n: 3, containedIn: ["p287-dmg-ongoing", "p287-dmg-adult"] },
        { id: "p287-dmg-stopped", description: "Patients who stopped for progression and died", n: 13, containedIn: "p287-dmg-all", overlapsWith: ["p287-dmg-rec", "p287-dmg-adj"] },
      ],
    },
  },
  designs: {
    all: { ...weekly, regimen: "Weekly oral dordaviprone after radiotherapy through expanded access" },
    recurrent: { ...weekly, regimen: "Weekly oral dordaviprone for recurrent disease after radiotherapy" },
    adjuvant: { ...weekly, regimen: "Weekly oral dordaviprone after radiotherapy before recurrence" },
  },
  limits: {
    progression: "Treating doctors assessed progression and used different criteria for pontine tumours. The medians cannot establish whether the drug delayed progression.",
    age: "These small groups had different treatment histories. The study did not test whether benefit differed by age.",
    survival: "The abstract gives no starting point or death count for overall survival in this group.",
    ongoing: "Follow-up varied. A count at the cutoff cannot tell us how many people would be free of progression at a fixed time.",
    adjuvant: "Recent radiotherapy complicates scan interpretation. The abstract and full text disagree about the tumour sites in the children still on treatment.",
    stops: "This series included patients starting before and after recurrence. One child continued treatment after progression.",
    safety: "Doctors reported severe events but did not collect every side effect. Uncommon harms could be missed in this small series.",
  },
  readings: [
    ["pfs-rec", "recurrent", "progression-free-survival", "progression", "In the expanded access group with recurrent disease, median time from the first dose to progression or death was 14 weeks."],
    ["pfs-adult", "recurrent", "progression-free-survival", "age", "For adults with recurrent disease, median time from the first dose to progression or death was 15 weeks."],
    ["pfs-child", "recurrent", "progression-free-survival", "age", "For children with recurrent disease, median time from the first dose to progression or death was 13 weeks."],
    ["os", "recurrent", "overall-survival", "survival", "The expanded access report gives a median overall survival of 17 weeks for patients with recurrent disease."],
    ["pfs-ongoing", "recurrent", "progression-free-survival", "ongoing", "At the cutoff, 3 of 14 patients with recurrent disease were still taking dordaviprone without progression, all adults."],
    ["adj-ongoing", "adjuvant", "progression-free-survival", "adjuvant", "Of the 4 children who started before recurrence, 2 were still taking dordaviprone without progression at the cutoff."],
    ["continuing", "all", "treatment-received", "ongoing", "At the cutoff, 5 of 18 patients were still taking weekly dordaviprone."],
    ["stopped", "all", "treatment-discontinuation", "stops", "In this expanded access series, 13 of 18 patients stopped taking dordaviprone because their disease progressed."],
    ["dlt", "all", "adverse-event", "safety", "Doctors reported no dose-limiting toxicity during weekly dordaviprone treatment in this expanded access series."],
    ["toxic-stop", "all", "treatment-discontinuation", "safety", "No patient in this expanded access series stopped dordaviprone because of drug toxicity."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "There was no comparison group. " },
  },
});
