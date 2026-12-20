import batch from "../paper-results-fulltext-pool655-oncology-2026-12-20.json";
import { definePool } from "./ingestion-pool";

const advanced = { cancer: "nsclc", driverAlteration: ["egfr-sensitizing"], phase: ["metastatic-first-line"] } as const;
const adjuvant = { cancer: "nsclc", driverAlteration: ["egfr-sensitizing"], phase: ["adjuvant-after-primary-surgery"], lungStage: ["II", "IIIA"] } as const;
const archer = "The analysis was ad hoc. The response comparison failed the earlier test, so the trial could not formally confirm a survival advantage. People with prior central nervous system metastases were excluded.";
const ctong = "The trial enrolled people in China with cancer in nearby lymph nodes. The updated comparisons did not adjust for multiple testing.";
const os = "The trial was sized for disease-free survival. The confidence interval for death crosses no effect. Later treatment was not randomly assigned.";
const safety = "The trial was open label. The safety analysis included people who received treatment.";
export const pool655 = definePool({
  pool: 655, results: batch,
  additions: {
    "metastatic-nsclc": {
      claims: [], bindings: [], defeaters: [],
      cohorts: [
        { id: "p655-archer", trial: "nct01774721", description: "ARCHER 1050 randomised population", n: 452, overlapsWith: ["p553-archer1050-daco-os-cut"] },
        ...["safety", "asian", "nonasian", "del", "l858r", "reduced"].map((key, i) => ({
          id: "p655-" + key, trial: "nct01774721", containedIn: "p655-archer",
          description: ["Treated participants", "Asian participants", "Non-Asian participants", "Exon 19 deletion", "Exon 21 L858R", "Dacomitinib dose reduction and all assigned gefitinib"][i],
        })),
      ],
    },
    "nsclc-resected": {
      claims: [], bindings: [], defeaters: [],
      cohorts: [
        { id: "p655-ctong", trial: "ctong1104", description: "ADJUVANT-CTONG1104 randomised population", n: 222 },
        { id: "p655-prog", trial: "ctong1104", description: "Participants in the subsequent treatment analysis", containedIn: "p655-ctong", n: 144 },
      ],
    },
    "gastric-gej-treatment": { claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p655-japan", trial: "rainbow", description: "RAINBOW participants enrolled in Japan", n: 140 },
    ] },
  },
  designs: {
    a: { slice: "metastatic-nsclc", population: advanced, intervention: ["dacomitinib"], comparator: ["gefitinib"], comparatorKind: "active" },
    b: { slice: "nsclc-resected", population: adjuvant, intervention: ["gefitinib"], comparator: ["vinorelbine", "cisplatin"], comparatorKind: "active" },
  },
  readings: [
    ["33331989-os", "a", "overall-survival", archer, "In the ARCHER trial reported by Mok and colleagues for previously untreated advanced EGFR-mutant lung cancer, the hazard ratio for death with dacomitinib versus gefitinib was 0.748 (95% confidence interval 0.591 to 0.947)."],
    ["33331989-median", "a", "overall-survival", archer, "In the ARCHER trial reported by Mok and colleagues for previously untreated advanced EGFR-mutant lung cancer, median survival was 34.1 months among 227 people assigned dacomitinib and 27.0 months among 225 assigned gefitinib."],
    ["33331989-serious", "a", "adverse-event", safety, "In the ARCHER trial reported by Mok and colleagues for untreated advanced EGFR-mutant lung cancer, 69 of 227 people taking dacomitinib and 53 of 224 taking gefitinib had serious adverse events."],
    ["33331989-stop", "a", "treatment-discontinuation", safety, "In the ARCHER trial reported by Mok and colleagues for untreated advanced EGFR-mutant lung cancer, drug-related adverse events led 23 of 227 people taking dacomitinib and 15 of 224 taking gefitinib to stop permanently."],
    ["33332190-dfs", "b", "disease-free-survival", ctong, "In ADJUVANT-CTONG1104 after surgery for node-positive EGFR-mutant lung cancer, the hazard ratio for recurrence or death with gefitinib versus vinorelbine and cisplatin was 0.56 (95% confidence interval 0.40 to 0.79)."],
    ["33332190-dfs-median", "b", "disease-free-survival", ctong, "In ADJUVANT-CTONG1104 after surgery for node-positive EGFR-mutant lung cancer, median disease-free survival was 30.8 months among 111 people assigned gefitinib and 19.8 months among 111 assigned vinorelbine and cisplatin."],
    ["33332190-os", "b", "overall-survival", os, "In ADJUVANT-CTONG1104 after surgery for node-positive EGFR-mutant lung cancer, the hazard ratio for death with gefitinib versus vinorelbine and cisplatin was 0.92 (95% confidence interval 0.62 to 1.36)."],
  ],
  rules: {
    applicability(r, { limit }) {
      const notes: Record<string, string> = {};
      if (r.analysis === "post-hoc") notes.analysis = limit;
      if (r.id === "33332190-os") notes.imprecise = limit;
      return notes;
    },
    kind: r => r.endpointType === "safety" ? "safety" : r.analysis === "post-hoc" ? "rate" : "effect",
    inference: r => r.endpointType === "safety" ? "rate-description" : "randomized-comparison",
  },
});
