import batch from "../paper-results-fulltext-pool635-trials-2026-12-20.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

const rcc = {
  slice: "rcc-treatment", population: { cancer: "rcc", rccHistology: ["clear-cell"], imdcRisk: ["intermediate", "poor"] },
  intervention: ["nivolumab", "ipilimumab"], comparator: ["sunitinib"], comparatorKind: "active",
} as const satisfies PoolDesign;
const seal = {
  slice: "soft-tissue-sarcoma", population: { cancer: "sarcoma", stsHistology: ["liposarcoma"] },
  intervention: ["selinexor"], comparator: [], comparatorKind: "placebo",
} as const satisfies PoolDesign;
const limit = "This extended follow-up concerns untreated intermediate or poor-risk disease. The original trial tested several co-primary outcomes.";
const sealLimit = "SEAL enrolled people with dedifferentiated liposarcoma after several lines of therapy. Placebo recipients could switch after progression.";
export const pool635 = definePool({
  pool: 635, results: batch,
  additions: {
    "rcc-treatment": { cohorts: [
      { id: "p635-rcc-itt", description: "CheckMate 214 randomised population", trial: "checkmate-214", n: 1096 },
      { id: "p635-rcc-ip", description: "Intermediate or poor risk at baseline", n: 847, containedIn: "p635-rcc-itt" },
      { id: "p635-rcc-fav", description: "Favourable risk at baseline", n: 249, containedIn: "p635-rcc-itt" },
      { id: "p635-rcc-safe", description: "Received study treatment", n: 1082, containedIn: "p635-rcc-itt" },
    ], bindings: [], claims: [], defeaters: [] },
    "soft-tissue-sarcoma": { cohorts: [
      { id: "p635-seal", description: "SEAL phase three randomised population", trial: "seal", n: 285 },
      { id: "p635-seal-safe", description: "Received at least one dose", containedIn: "p635-seal" },
    ], bindings: [], claims: [], defeaters: [] },
  },
  readings: [
    ["35383908-ip-os", rcc, "overall-survival", limit, "In CheckMate 214 for untreated advanced kidney cancer of intermediate or poor risk, the overall survival hazard ratio for nivolumab plus ipilimumab versus sunitinib was 0.68 (95% confidence interval 0.58 to 0.81)."],
    ["35383908-ip-pfs", rcc, "progression-free-survival", limit, "In CheckMate 214 for untreated advanced kidney cancer of intermediate or poor risk, the progression-free survival hazard ratio for nivolumab plus ipilimumab versus sunitinib was 0.73 (95% confidence interval 0.61 to 0.87)."],
    ["35383908-ip-orr", rcc, "objective-response", limit, "In CheckMate 214 for untreated advanced kidney cancer of intermediate or poor risk, objective response was 42.1% with nivolumab plus ipilimumab (95% confidence interval 37.4 to 47.0) and 26.8% with sunitinib (22.6 to 31.3)."],
    ["35394800-pfs", seal, "progression-free-survival", sealLimit, "In SEAL for previously treated advanced dedifferentiated liposarcoma, the progression-free survival hazard ratio for selinexor versus placebo was 0.70 (95% confidence interval 0.52 to 0.95)."],
    ["35394800-os", seal, "overall-survival", sealLimit + " This secondary endpoint has a confidence interval that crosses no effect.", "In SEAL for previously treated advanced dedifferentiated liposarcoma, the overall survival hazard ratio for selinexor versus placebo was 1.02 (95% confidence interval 0.73 to 1.42)."],
  ],
});
