import batch from "../paper-results-fulltext-pool580-breast-2026-12.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const slice = "breast-survivorship";
const breast = { cancer: "breast-cancer" };
const tnbc = { ...breast, receptorStatus: ["triple-negative"] } as const;
const base = { slice, comparatorKind: "none", intervention: [], comparator: [] } as const;
const additions = {
  [slice]: {
    cohorts: [
      { id: "p580-eblis", n: 156, description: "EBLIS postoperative ctDNA cohort" },
      { id: "p580-eblis-relapse", n: 34, containedIn: "p580-eblis", description: "EBLIS clinical recurrences" },
      { id: "p580-paradigm", n: 441, description: "PARADIGM participants with stromal lymphocyte scores" },
      { id: "p580-paradigm-model", n: 437, containedIn: "p580-paradigm", description: "PARADIGM survival models" },
      { id: "p580-li", n: 130, description: "Li and colleagues, neoadjuvant chemotherapy and surgery" },
      {"id": "p580-li-baseline", "n": 122, "containedIn": "p580-li", "description": "Li and colleagues, baseline blood samples"},
      {"id": "p580-li-preop", "n": 113, "containedIn": "p580-li", "description": "Li and colleagues, before surgery after chemotherapy"},
      {"id": "p580-li-postop", "n": 118, "containedIn": "p580-li", "description": "Li and colleagues, postoperative testing"},
      {"id": "p580-li-serial", "n": 82, "containedIn": "p580-li", "description": "Li and colleagues, longitudinal testing"},
      {"id": "p580-li-burden", "n": 119, "containedIn": "p580-li", "description": "Li and colleagues, systemic tumour burden model"},
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

export const pool580 = definePool({
  pool: 580, results: batch, additions,
  designs: {
    shaw: { ...base, population: breast },
    li: { ...base, population: { ...tnbc, clinicalStage: ["II", "III"] } },
    dutch: { ...base, population: { ...tnbc, axillaryNodes: ["none"] } },
  },
  rules: {
    kind: () => "rate",
    inference: () => "prognostic-association",
    uncontrolled: { when: () => true, note: "These groups were defined by biomarkers." },
  },
  limits: {
    stored: "Researchers tested stored samples retrospectively. The study did not test earlier treatment based on blood results.",
    short: "Follow-up was short and few recurrences occurred. The study did not test treatment changes based on the marker.",
    nullBaseline: "The interval crosses no effect. Follow-up was short and few recurrences occurred.",
    historical: "This historical cohort included only young women without involved nodes. It cannot show whether chemotherapy can safely be omitted.",
  },
  readings: [
    ["38691816-any-rfs", "shaw", "recurrence-free-survival", "stored", "In EBLIS after breast cancer surgery, the unadjusted hazard ratio for relapse-free survival was 52.98 (95% CI 18.32 to 153.2) for ctDNA detected in any postoperative sample versus no ctDNA detected in any postoperative sample."],
    ["38691816-any-os", "shaw", "overall-survival", "stored", "In EBLIS after breast cancer surgery, the unadjusted hazard ratio for overall survival was 53.69 (95% CI 7.01 to 411.49) for ctDNA detected in any postoperative sample versus no ctDNA detected in any postoperative sample."],
    ["38691816-first-rfs", "shaw", "recurrence-free-survival", "stored", "In EBLIS after breast cancer surgery, the unadjusted hazard ratio for relapse-free survival was 30.15 (95% CI 13.76 to 66.05) for ctDNA detected in the first postoperative sample versus no ctDNA detected in the first postoperative sample."],
    ["38691816-first-os", "shaw", "overall-survival", "stored", "In EBLIS after breast cancer surgery, the unadjusted hazard ratio for overall survival was 19.32 (95% CI 6.66 to 56.01) for ctDNA detected in the first postoperative sample versus no ctDNA detected in the first postoperative sample."],
    ["40118933-3a", "li", "event-free-survival", "nullBaseline", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for event-free survival was 3.39 (95% CI 0.44 to 26.3) for detectable baseline ctDNA versus undetectable baseline ctDNA."],
    ["40118933-3c", "li", "event-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for event-free survival was 4.34 (95% CI 1.51 to 12.44) for detectable ctDNA after chemotherapy before surgery versus undetectable ctDNA after chemotherapy before surgery."],
    ["40118933-3d", "li", "distant-disease-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for distant relapse-free survival was 6.18 (95% CI 1.95 to 19.58) for detectable ctDNA after chemotherapy before surgery versus undetectable ctDNA after chemotherapy before surgery."],
    ["40118933-3e", "li", "event-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for event-free survival was 4.63 (95% CI 1.6 to 13.38) for detectable ctDNA after surgery versus undetectable ctDNA after surgery."],
    ["40118933-3f", "li", "distant-disease-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for distant relapse-free survival was 6.25 (95% CI 2.01 to 19.42) for detectable ctDNA after surgery versus undetectable ctDNA after surgery."],
    ["40118933-4b", "li", "event-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for event-free survival was 4.49 (95% CI 1.21 to 16.6) for baseline maximum variant allele frequency above 1.1% versus baseline maximum variant allele frequency below 1.1%."],
    ["40118933-4c", "li", "distant-disease-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for distant relapse-free survival was 13.02 (95% CI 1.65 to 102.8) for baseline maximum variant allele frequency above 1.1% versus baseline maximum variant allele frequency below 1.1%."],
    ["40118933-4e", "li", "event-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for event-free survival was 3.76 (95% CI 1.05 to 13.49) for high systemic tumour burden versus low systemic tumour burden."],
    ["40118933-4f", "li", "distant-disease-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for distant relapse-free survival was 11.05 (95% CI 1.43 to 85.63) for high systemic tumour burden versus low systemic tumour burden."],
    ["40118933-5a", "li", "event-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the hazard ratio for event-free survival was 7.7 (95% CI 1.71 to 34.83) for positive longitudinal molecular residual disease versus negative longitudinal molecular residual disease."],
    ["40118933-s4", "li", "distant-disease-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the adjusted hazard ratio for distant relapse-free survival was 11.51 (95% CI 1.48 to 89.22) for high systemic tumour burden versus low systemic tumour burden."],
    ["40118933-s5", "li", "event-free-survival", "short", "In Li’s cohort with triple-negative breast cancer treated with chemotherapy before surgery, the adjusted hazard ratio for event-free survival was 7.99 (95% CI 1.73 to 36.85) for positive longitudinal molecular residual disease versus negative longitudinal molecular residual disease."],
    ["35353548-os-crude", "dutch", "overall-survival", "historical", "In the Dutch PARADIGM cohort of young women with node-negative triple-negative breast cancer who received no systemic therapy, the unadjusted hazard ratio for overall survival was 0.82 (95% CI 0.77 to 0.88) per ten percentage points more stromal tumour-infiltrating lymphocytes."],
    ["35353548-os-adjusted", "dutch", "overall-survival", "historical", "In the Dutch PARADIGM cohort of young women with node-negative triple-negative breast cancer who received no systemic therapy, the adjusted hazard ratio for overall survival was 0.81 (95% CI 0.76 to 0.87) per ten percentage points more stromal tumour-infiltrating lymphocytes."],
  ],
});
