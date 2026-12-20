import batch from "../paper-results-fulltext-pool578-tnbc-2026-12.json";
import { definePool, descriptiveAnalysis, intervalSpansOne, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const slice = "tnbc-residual";
const breast = { cancer: "breast-cancer", receptorStatus: ["triple-negative"] } as const;
const adjuvant = { ...breast, phase: ["adjuvant-after-primary-surgery"] } as const;
const ec = ["epirubicin", "cyclophosphamide"];
const chemotherapy = { kind: "strategy", id: "chemotherapy" } as const;
const designs = {
  p: { slice, population: { ...breast, phase: ["neoadjuvant"], germlineBrca: ["no-variant"] }, intervention: ["olaparib", "paclitaxel", "carboplatin", chemotherapy], comparator: ["paclitaxel", "carboplatin", chemotherapy], comparatorKind: "active" },
  b: { slice, population: adjuvant, intervention: [...ec, "docetaxel", "gemcitabine", "cisplatin"], comparator: [...ec, "docetaxel"], comparatorKind: "active" },
  c: { slice, population: adjuvant, intervention: [...ec, "paclitaxel", "carboplatin"], comparator: [...ec, "paclitaxel"], comparatorKind: "active" },
  r: { slice, population: adjuvant, intervention: [...ec, chemotherapy, "carboplatin"], comparator: [...ec, chemotherapy], comparatorKind: "active" },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  [slice]: { cohorts: [
    {"id": "p578-p-all", "trial": "partner", "n": 559, "description": "PARTNER, germline BRCA wild-type early triple-negative breast cancer, randomised"},
    {"id": "p578-p-response", "trial": "partner", "n": 543, "description": "PARTNER, germline BRCA wild-type early triple-negative breast cancer, response assessed at surgery", "containedIn": ["p578-p"]},
    {"id": "p578-p", "trial": "partner", "n": 550, "description": "PARTNER, germline BRCA wild-type early triple-negative breast cancer, modified intention to treat", "containedIn": ["p578-p-all"]},
    {"id": "p578-p-safety", "trial": "partner", "n": 551, "description": "PARTNER, germline BRCA wild-type early triple-negative breast cancer, treated", "containedIn": ["p578-p-all"]},
    {"id": "p578-b", "trial": "nct02641847", "n": 336, "description": "BCTOP-T-A01, signature-defined high-risk operable triple-negative breast cancer, randomised"},
    {"id": "p578-b-safety", "trial": "nct02641847", "n": 332, "description": "BCTOP-T-A01, signature-defined high-risk operable triple-negative breast cancer, treated", "containedIn": ["p578-b"]},
    {"id": "p578-c", "trial": "nct04296175", "n": 808, "description": "CITRINE, high-risk early triple-negative breast cancer after surgery, randomised"},
    {"id": "p578-c-safety", "trial": "nct04296175", "n": 807, "description": "CITRINE, high-risk early triple-negative breast cancer after surgery, treated", "containedIn": ["p578-c"]},
    {"id": "p578-r", "trial": "nct02455141", "n": 786, "description": "RJBC 1501, early triple-negative breast cancer after surgery, randomised"},
    {"id": "p578-r-safety", "trial": "nct02455141", "n": 774, "description": "RJBC 1501, early triple-negative breast cancer after surgery, received a taxane", "containedIn": ["p578-r"]},
    {"id": "p578-r-young", "trial": "nct02455141", "n": 390, "description": "RJBC 1501, early triple-negative breast cancer after surgery, Age ≤50 years", "containedIn": ["p578-r"]},
    {"id": "p578-r-older", "trial": "nct02455141", "n": 396, "description": "RJBC 1501, early triple-negative breast cancer after surgery, Age >50 years", "containedIn": ["p578-r"]},
    {"id": "p578-r-zero", "trial": "nct02455141", "n": 503, "description": "RJBC 1501, early triple-negative breast cancer after surgery, HER2-0", "containedIn": ["p578-r"]},
    {"id": "p578-r-low", "trial": "nct02455141", "n": 283, "description": "RJBC 1501, early triple-negative breast cancer after surgery, HER2 1+ to 2+", "containedIn": ["p578-r"]}
  ], bindings: [], claims: [], defeaters: [] },
} as const satisfies SliceAdditions;

const limits = {
  p: "PARTNER missed its primary complete response endpoint. Both arms received carboplatin and paclitaxel followed by anthracycline chemotherapy. Only patients with a response assessment contributed to the primary analysis.",
  b: "The investigators changed the primary endpoint after enrolment ended. Only high-risk patients were randomised in this Chinese trial, and overall survival was immature.",
  c: "This open-label trial at one Chinese centre compared schedules that also differed in dose timing. The disease-free survival hazard ratio changed over time.",
  r: "Some patients assigned carboplatin declined it in this open-label Chinese trial. The study tested chemotherapy after surgery.",
  sub: "This exploratory subgroup analysis in China does not establish who should receive carboplatin. Some patients assigned carboplatin declined it.",
  received: "The safety analysis grouped taxane recipients differently from randomised allocation. Some patients declined carboplatin, so these rates are descriptive.",
  discordant: "The supplementary interval excludes zero despite the text describing no significant difference. The table refers to treatment-emergent events and the text to toxicity.",
  adjusted: "This analysis adjusted for prognostic factors. The hazard ratio varied over time in this single-centre trial.",
  piecewise: "The hazards were not proportional. These interval estimates describe a changing association in one centre, with wide uncertainty later in follow-up.",
};

export const pool578 = definePool({
  pool: 578, prefix: "", results: batch, designs, additions, limits,
  readings: [
    ["38588696-pcr", "p", "pathologic-complete-response", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. At surgery, 141 of 276 versus 140 of 267 had a pathological complete response."],
    ["38588696-efs", "p", "event-free-survival", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. The hazard ratio for event-free survival was 0.9 (95% CI 0.6 to 1.4)."],
    ["38588696-efs-36", "p", "event-free-survival", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. Estimated event-free survival at 36 months was 80.2% versus 79.1%."],
    ["38588696-os", "p", "overall-survival", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. The hazard ratio for overall survival was 0.9 (95% CI 0.6 to 1.5)."],
    ["38588696-os-36", "p", "overall-survival", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. Estimated overall survival at 36 months was 90.3% versus 87.2%."],
    ["38588696-ddfs", "p", "distant-disease-free-survival", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. The hazard ratio for distant disease-free survival was 1.1 (95% CI 0.7 to 1.7)."],
    ["38588696-ddfs-36", "p", "distant-disease-free-survival", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. Estimated distant disease-free survival at 36 months was 85.5% versus 86.2%."],
    ["38588696-til", "p", "pathologic-complete-response", "p", "PARTNER found no clear difference in pathological complete response with versus without preoperative olaparib within either lymphocyte group in germline BRCA wild-type triple-negative breast cancer. Separate tests cannot establish whether the treatment effect varies between groups."],
    ["38588696-ae", "p", "adverse-event", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. The proportions with grade 3 or higher adverse events were 64.2% versus 58.7%."],
    ["38588696-stop", "p", "treatment-discontinuation", "p", "PARTNER compared preoperative chemotherapy with and without intermittent olaparib in germline BRCA wild-type triple-negative breast cancer. The proportions who stopped treatment because of toxicity were 21 of 282 versus 22 of 269."],
    ["39442958-dfs", "b", "disease-free-survival", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. The hazard ratio for disease-free survival was 0.51 (95% CI 0.28 to 0.95)."],
    ["39442958-dfs-3", "b", "disease-free-survival", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. Estimated disease-free survival at 3 years was 90.9% versus 80.6%."],
    ["39442958-rfs", "b", "recurrence-free-survival", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. The hazard ratio for recurrence-free survival was 0.5 (95% CI 0.25 to 0.98)."],
    ["39442958-rfs-3", "b", "recurrence-free-survival", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. Estimated recurrence-free survival at 3 years was 92.6% versus 83.2%."],
    ["39442958-os", "b", "overall-survival", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. The hazard ratio for overall survival was 0.58 (95% CI 0.22 to 1.54)."],
    ["39442958-os-3", "b", "overall-survival", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. Estimated overall survival at 3 years was 98.2% versus 91.3%."],
    ["39442958-consistency", "b", "disease-free-survival", "b", "He and colleagues reported that exploratory subgroup estimates for disease-free survival consistently favoured intensive over standard chemotherapy after surgery in high-risk triple-negative breast cancer. This does not establish equal effects."],
    ["39442958-ae", "b", "adverse-event", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. The proportions with grade 3 or 4 treatment-related adverse events were 105 of 163 versus 86 of 169."],
    ["39442958-stop", "b", "treatment-discontinuation", "b", "He and colleagues compared intensive with standard chemotherapy after surgery for signature-defined high-risk triple-negative breast cancer. The proportions who stopped treatment because of toxicity were 5% versus 3%."],
    ["41436191-dfs", "c", "disease-free-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The hazard ratio for disease-free survival was 0.64 (95% CI 0.43 to 0.95)."],
    ["41436191-dfs-3", "c", "disease-free-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. Estimated disease-free survival at 3 years was 92.3% versus 85.8%."],
    ["41436191-dfs-adjusted", "c", "disease-free-survival", "adjusted", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The adjusted hazard ratio for disease-free survival was 0.65 (95% CI 0.44 to 0.96)."],
    ["41436191-dfs-early", "c", "disease-free-survival", "piecewise", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The hazard ratio for disease-free survival during the first 12 months was 0.31 (95% CI 0.13 to 0.73)."],
    ["41436191-dfs-middle", "c", "disease-free-survival", "piecewise", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The hazard ratio for disease-free survival from 12 to 36 months was 0.65 (95% CI 0.39 to 1.09)."],
    ["41436191-dfs-late", "c", "disease-free-survival", "piecewise", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The hazard ratio for disease-free survival after 36 months was 1.98 (95% CI 0.69 to 5.69)."],
    ["41436191-rfs", "c", "recurrence-free-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The hazard ratio for recurrence-free survival was 0.59 (95% CI 0.37 to 0.93)."],
    ["41436191-rfs-3", "c", "recurrence-free-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. Estimated recurrence-free survival at 3 years was 93.8% versus 88.3%."],
    ["41436191-ddfs", "c", "distant-disease-free-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The hazard ratio for distant disease-free survival was 0.61 (95% CI 0.37 to 0.98)."],
    ["41436191-ddfs-3", "c", "distant-disease-free-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. Estimated distant disease-free survival at 3 years was 94.8% versus 89.8%."],
    ["41436191-os", "c", "overall-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The hazard ratio for overall survival was 0.41 (95% CI 0.2 to 0.83)."],
    ["41436191-os-3", "c", "overall-survival", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. Estimated overall survival at 3 years was 98% versus 94%."],
    ["41436191-stage", "c", "disease-free-survival", "c", "CITRINE found no clear evidence that stage modified the disease-free survival effect of adjuvant carboplatin in high-risk triple-negative breast cancer (interaction P = 0.63)."],
    ["41436191-ae", "c", "adverse-event", "c", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The proportions with grade 3 or 4 treatment-related adverse events were 269 of 403 versus 222 of 404."],
    ["41436191-stop", "c", "treatment-discontinuation", "discordant", "CITRINE compared chemotherapy with and without carboplatin after surgery for high-risk triple-negative breast cancer. The proportions who stopped treatment because of toxicity were 18 of 403 versus 2 of 404."],
    ["41365333-dfs", "r", "disease-free-survival", "r", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery. The hazard ratio for disease-free survival was 0.66 (95% CI 0.44 to 0.97)."],
    ["41365333-dfs-3", "r", "disease-free-survival", "r", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery. Estimated disease-free survival at 3 years was 93.1% versus 89.8%."],
    ["41365333-dfs-5", "r", "disease-free-survival", "r", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery. Estimated disease-free survival at 5 years was 89.5% versus 82.6%."],
    ["41365333-ddfs", "r", "distant-disease-free-survival", "r", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery. The hazard ratio for distant disease-free survival was 0.61 (95% CI 0.38 to 0.98)."],
    ["41365333-os", "r", "overall-survival", "r", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery. The hazard ratio for overall survival was 0.39 (95% CI 0.16 to 0.94)."],
    ["41365333-dfs-young", "r", "disease-free-survival", "sub", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery in the subgroup with Age ≤50 years. The hazard ratio for disease-free survival was 1.22 (95% CI 0.72 to 2.06)."],
    ["41365333-dfs-older", "r", "disease-free-survival", "sub", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery in the subgroup with Age >50 years. The hazard ratio for disease-free survival was 0.27 (95% CI 0.13 to 0.54)."],
    ["41365333-dfs-zero", "r", "disease-free-survival", "sub", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery in the subgroup with HER2-0. The hazard ratio for disease-free survival was 0.93 (95% CI 0.58 to 1.49)."],
    ["41365333-dfs-low", "r", "disease-free-survival", "sub", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery in the subgroup with HER2 1+ to 2+. The hazard ratio for disease-free survival was 0.29 (95% CI 0.13 to 0.64)."],
    ["41365333-age", "r", "disease-free-survival", "sub", "Chen and colleagues reported an exploratory interaction between adjuvant carboplatin and age for disease-free survival in early triple-negative breast cancer (interaction P = 0.001)."],
    ["41365333-her2", "r", "disease-free-survival", "sub", "Chen and colleagues reported an exploratory interaction between adjuvant carboplatin and HER2 expression for disease-free survival in early triple-negative breast cancer (interaction P = 0.01)."],
    ["41365333-ae", "r", "adverse-event", "received", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery. The proportions with grade 3 or 4 treatment-related adverse events were 176 of 353 versus 163 of 421."],
    ["41365333-stop", "r", "treatment-discontinuation", "r", "Chen and colleagues compared a taxane with and without carboplatin after epirubicin and cyclophosphamide for early triple-negative breast cancer after surgery. The proportions who stopped treatment because of toxicity were 2.3% versus 0.3%."]
  ],
  rules: {
    applicability(r, c) {
      const notes: Record<string, string> = {};
      if (r.subgroup) notes.subgroup = c.limit;
      if (r.analysis === "exploratory") notes.analysis = c.limit;
      if (intervalSpansOne(r)) notes.imprecise = "The confidence interval crosses no effect.";
      return notes;
    },
    kind: r => r.endpointType === "safety" ? "safety" : descriptiveAnalysis(r) ? "rate" : "effect",
    inference: r => r.groupBasis === "received-treatment" ? "observational-comparison" : r.subgroup || r.kind === "interaction-test" || r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison",
  },
});
