import batch from "../paper-results-fulltext-pool574-icon8-ispy2-2026-12.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const ovarian = (id: string): PoolDesign => ({
  slice: "ovarian-maintenance", population: { cancer: "ovarian", clinicalStage: ["I", "II", "III", "IV"] },
  intervention: [{ kind: "strategy", id }],
  comparator: [{ kind: "strategy", id: "three-weekly-paclitaxel-carboplatin" }], comparatorKind: "active",
});
const breast = { slice: "breast-surgery", population: { cancer: "breast-cancer" } } as const;
const designs = {
  weekly: ovarian("weekly-paclitaxel-three-weekly-carboplatin"),
  both: ovarian("weekly-paclitaxel-carboplatin"),
  schedules: ovarian("weekly-paclitaxel-with-either-carboplatin-schedule"),
  surgery: { ...breast, intervention: [{ kind: "procedure", id: "mastectomy" }], comparator: [{ kind: "procedure", id: "breast-conserving-surgery" }], comparatorKind: "active" },
  markers: { ...breast, intervention: [{ kind: "observation", id: "ispy2-biomarker-subtypes" }], comparatorKind: "none" },
} as const satisfies Record<string, PoolDesign>;

const additions = {
  "ovarian-maintenance": { cohorts: [
    { id: "p574-icon8", trial: "icon8", description: "ICON8, all women randomised to first-line chemotherapy.", n: 1566 },
    { id: "p574-safety-31791688", trial: "icon8", description: "ICON8 safety population at the initial analysis.", containedIn: "p574-icon8" },
    { id: "p574-safety-35690073", trial: "icon8", description: "ICON8 participants starting chemotherapy at the final analysis.", containedIn: "p574-icon8", overlapsWith: ["p574-safety-31791688"] },
  ], bindings: [], claims: [], defeaters: [] },
  "breast-surgery": { cohorts: [
    { id: "p574-surgery", trial: "i-spy-2", description: "I-SPY2 participants with evaluable surgery and follow-up data after neoadjuvant therapy.", n: 1462, containedIn: "ispy2-trial" },
    { id: "p574-markers", trial: "i-spy-2", description: "I-SPY2 pretreatment biomarker cohort across ten treatment arms.", n: 987, containedIn: "ispy2-trial" },
  ], bindings: [], claims: [], defeaters: [] },
} as const satisfies SliceAdditions;

const limits = {
  os: "The confidence interval includes no effect. Most women in the trial were European.",
  pfs: "Neither weekly schedule showed a clear survival advantage. The relative hazard changed over time, so the authors preferred restricted mean time without progression.",
  sub: "Neither weekly schedule showed a clear overall advantage. These surgery subgroups cannot establish that the treatment effect varies with surgery timing.",
  safety: "Neither weekly schedule showed a clear survival advantage. The weekly groups had more frequent blood counts, which could detect more low counts.",
  surgery: "Patients and surgeons chose the operation. Tumour extent and use of radiotherapy differed between groups. The comparison cannot establish equivalence.",
  markers: "These exploratory subgroups were small. Response at surgery cannot establish a survival benefit or validate a treatment selection rule.",
  model: "The authors selected the best treatment in hindsight. These are simulated response rates, and the assignment rules need prospective testing.",
};

export const pool574 = definePool({
  pool: 574, results: batch, designs, additions, limits,
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : r.id.startsWith("37325931") || descriptiveAnalysis(r) ? "rate" : "effect",
    inference: r => r.id.startsWith("37325931") ? "observational-comparison" : r.id.startsWith("35623341") ? "observational-rate" : r.endpointType === "safety" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
  },
  readings: [
    ["31791688-severe", "schedules", "adverse-event", "safety", "At the first ICON8 analysis for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, grade 3 or 4 adverse events affected 213 of 508 women given both drugs every three weeks, 320 of 513 given weekly paclitaxel and carboplatin every three weeks, and 269 of 510 given both weekly."],
    ["31791688-pfs-surgery-0", "schedules", "progression-free-survival", "sub", "In ICON8 after immediate surgery for ovarian, fallopian tube or primary peritoneal cancer, restricted mean time without progression was 32.6 months with both drugs every three weeks, 33.0 with weekly paclitaxel and carboplatin every three weeks, and 33.3 with both weekly."],
    ["31791688-pfs-surgery-1", "schedules", "progression-free-survival", "sub", "In ICON8 with delayed surgery planned for ovarian, fallopian tube or primary peritoneal cancer, restricted mean time without progression was 18.6 months with both drugs every three weeks, 19.1 with weekly paclitaxel and carboplatin every three weeks, and 19.6 with both weekly."],
    ["35690073-pfs-mean", "schedules", "progression-free-survival", "pfs", "In first-line ICON8 treatment for ovarian, fallopian tube or primary peritoneal cancer, restricted mean time without progression was 25.3 months with weekly paclitaxel and carboplatin every three weeks, 24.8 months with both weekly and 23.9 months with both every three weeks."],
    ["35690073-os-hr-2", "weekly", "overall-survival", "os", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, the hazard ratio for death with weekly paclitaxel and carboplatin every three weeks versus both drugs every three weeks was 0.87 (97.5% confidence interval 0.73 to 1.05)."],
    ["35690073-pfs-hr-2", "weekly", "progression-free-survival", "pfs", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, the hazard ratio for progression or death with weekly paclitaxel and carboplatin every three weeks versus both drugs every three weeks was 0.92 (97.5% confidence interval 0.78 to 1.09)."],
    ["35690073-os-hr-3", "both", "overall-survival", "os", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, the hazard ratio for death with weekly carboplatin and paclitaxel versus both drugs every three weeks was 0.91 (97.5% confidence interval 0.76 to 1.09)."],
    ["35690073-pfs-hr-3", "both", "progression-free-survival", "pfs", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, the hazard ratio for progression or death with weekly carboplatin and paclitaxel versus both drugs every three weeks was 0.94 (97.5% confidence interval 0.8 to 1.1)."],
    ["35690073-os-surgery-0-2", "weekly", "overall-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with immediate primary surgery, the hazard ratio for death with weekly paclitaxel and carboplatin every three weeks versus both drugs every three weeks was 0.88 (reported interval 0.63 to 1.23)."],
    ["35690073-os-surgery-0-3", "both", "overall-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with immediate primary surgery, the hazard ratio for death with weekly carboplatin and paclitaxel versus both drugs every three weeks was 0.95 (reported interval 0.68 to 1.31)."],
    ["35690073-pfs-surgery-0-2", "weekly", "progression-free-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with immediate primary surgery, the hazard ratio for progression or death with weekly paclitaxel and carboplatin every three weeks versus both drugs every three weeks was 0.83 (reported interval 0.63 to 1.09)."],
    ["35690073-pfs-surgery-0-3", "both", "progression-free-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with immediate primary surgery, the hazard ratio for progression or death with weekly carboplatin and paclitaxel versus both drugs every three weeks was 0.83 (reported interval 0.63 to 1.09)."],
    ["35690073-os-surgery-1-2", "weekly", "overall-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with delayed or no planned surgery, the hazard ratio for death with weekly paclitaxel and carboplatin every three weeks versus both drugs every three weeks was 0.87 (reported interval 0.7 to 1.08)."],
    ["35690073-os-surgery-1-3", "both", "overall-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with delayed or no planned surgery, the hazard ratio for death with weekly carboplatin and paclitaxel versus both drugs every three weeks was 0.9 (reported interval 0.72 to 1.11)."],
    ["35690073-pfs-surgery-1-2", "weekly", "progression-free-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with delayed or no planned surgery, the hazard ratio for progression or death with weekly paclitaxel and carboplatin every three weeks versus both drugs every three weeks was 0.97 (reported interval 0.79 to 1.19)."],
    ["35690073-pfs-surgery-1-3", "both", "progression-free-survival", "sub", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, among women with delayed or no planned surgery, the hazard ratio for progression or death with weekly carboplatin and paclitaxel versus both drugs every three weeks was 1 (reported interval 0.81 to 1.22)."],
    ["35690073-severe", "schedules", "adverse-event", "safety", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, grade 3 or worse adverse events occurred in 320 of 514 with weekly paclitaxel and carboplatin every three weeks, 271 of 513 with weekly carboplatin and paclitaxel, 215 of 511 with carboplatin and paclitaxel every three weeks."],
    ["35690073-neutrophils", "schedules", "adverse-event", "safety", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, grade 3 or worse decreased neutrophil count occurred in 183 of 514 with weekly paclitaxel and carboplatin every three weeks, 154 of 513 with weekly carboplatin and paclitaxel, 78 of 511 with carboplatin and paclitaxel every three weeks."],
    ["35690073-wbc", "schedules", "adverse-event", "safety", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, grade 3 or worse reduced white blood cell count occurred in 80 of 514 with weekly paclitaxel and carboplatin every three weeks, 71 of 513 with weekly carboplatin and paclitaxel, 22 of 511 with carboplatin and paclitaxel every three weeks."],
    ["35690073-anaemia", "schedules", "adverse-event", "safety", "In ICON8 for newly diagnosed ovarian, fallopian tube or primary peritoneal cancer, grade 3 or worse anaemia occurred in 66 of 514 with weekly paclitaxel and carboplatin every three weeks, 24 of 513 with weekly carboplatin and paclitaxel, 26 of 511 with carboplatin and paclitaxel every three weeks."],
    ["37325931-lrr", "surgery", "locoregional-recurrence", "surgery", "In I-SPY2 after chemotherapy for high-risk breast cancer, local or regional recurrence occurred in 58 of 829 patients after mastectomy and 34 of 633 after breast conservation."],
    ["37325931-lrfs-0", "surgery", "locoregional-recurrence-free", "surgery", "In I-SPY2 after chemotherapy for high-risk breast cancer, the adjusted hazard ratio for local or regional recurrence from treatment consent was 0.97 for mastectomy versus breast conservation (95% confidence interval 0.62 to 1.53)."],
    ["35623341-immune", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for immune-positive triple-negative breast cancer, complete response at surgery after preoperative therapy was 89% with pembrolizumab."],
    ["35623341-drd", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for DNA repair-deficient triple-negative breast cancer, complete response at surgery after preoperative therapy was 75% with veliparib and carboplatin."],
    ["35623341-both", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for immune-positive, DNA repair-deficient triple-negative breast cancer, complete response rates at surgery after preoperative therapy were 74% with veliparib and carboplatin, 92% with pembrolizumab, 21% with control chemotherapy."],
    ["35623341-immune-only", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for immune-positive, DRD-negative triple-negative breast cancer, complete response at surgery after preoperative therapy was 80% with pembrolizumab."],
    ["35623341-drd-only", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for immune-negative, DRD-positive triple-negative breast cancer, complete response rates at surgery after preoperative therapy were 80% with veliparib and carboplatin, 33% with pembrolizumab, 38% with control chemotherapy."],
    ["35623341-basal", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for HER2-positive, BluePrint HER2 or basal breast cancer, complete response rates at surgery after preoperative therapy were 78% with pertuzumab, 48% with MK2206, 39% with control chemotherapy."],
    ["35623341-luminal", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for HER2-positive, BluePrint luminal breast cancer, complete response rates at surgery after preoperative therapy were 60% with MK2206, 8% with pertuzumab, 8% with control chemotherapy."],
    ["35623341-observed", "markers", "pathologic-complete-response", "markers", "In I-SPY2 data for high-risk breast cancer, complete response rates at surgery after preoperative therapy were 19% with control chemotherapy, 35% with pooled experimental arms."],
    ["35623341-simulation", "markers", "pathologic-complete-response", "model", "In a simulation using I-SPY2 data for high-risk breast cancer, estimated complete response rates at surgery after preoperative therapy were 51% with standard receptor selection, 58% with RPS-5 selection."],
  ],
});
