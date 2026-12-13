import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import { early } from "./breast-survivorship/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML responses, SHA-256 before parsing.
// PMC6859071 754361a8ae53e4f4e32628caefa7bdcaacd88c43310372b7f3d28677254b9eb8
// PMC7485367 86dd9eeba3a294bcd79f27be13215d3d6827a54ef86201cc37e0466ee52c3df8
// PMC7970194 788dc3b645ad21c86799c2c5960e9be8017245358f7d2f69cccccdcadf84f7b3
// PMC10566164 6898c04958f22a5d85c2900e49fa194f42b0e5667d9dbf067095dc65ce307329
// The Haiti paper starts follow-up at hospital presentation. There is no
// such timeOrigin, so the endpoint definitions preserve that distinction.
// Both SCAN-B analyses start with the same regional enrolment. The assay
// subsets overlap, but neither is known to contain the other in full.
const cohorts: SliceAddition["cohorts"] = [
  { id: "p93-scan", n: 340, description: "SCAN-B participants with triple-negative breast cancer in Skåne during the common recruitment period.", trial: "scan-b" },
  { id: "p93-hr", n: 254, description: "Patients selected for whole-genome sequencing.", containedIn: "p93-scan", trial: "scan-b" },
  { id: "p93-hr-ct", n: 153, description: "Adjuvant chemotherapy, eligible for survival analysis.", containedIn: "p93-hr", trial: "scan-b" },
  { id: "p93-hr-rel", n: 148, description: "Adjuvant chemotherapy, eligible for relapse analysis.", containedIn: "p93-hr-ct", trial: "scan-b" },
  { id: "p93-hr-no", n: 58, description: "No adjuvant treatment.", containedIn: "p93-hr", trial: "scan-b" },
  { id: "p93-hr-high", description: "High HRDetect score after selection for the treated analysis.", containedIn: "p93-hr-ct", trial: "scan-b" },
  { id: "p93-hr-ex", description: "Treated analysis excluding known BRCA loss.", containedIn: "p93-hr-ct", trial: "scan-b" },
  { id: "p93-ht", n: 341, description: "Patients presenting to the hospital with nonmetastatic disease." },
  { id: "p93-ht-sens", description: "Sensitivity analysis excluding prior surgery and incomplete covariates.", containedIn: "p93-ht" },
  { id: "p93-ht-surg", n: 278, description: "Underwent curative-intent surgery.", containedIn: "p93-ht" },
  { id: "p93-ht-no-et", description: "ER-positive patients who did not start adjuvant endocrine therapy.", containedIn: "p93-ht-er" },
  { id: "p93-ht-early", n: 93, description: "Early stage disease.", containedIn: "p93-ht" },
  { id: "p93-ht-adv", n: 188, description: "Locally advanced disease.", containedIn: "p93-ht" },
  { id: "p93-ht-unclear", n: 60, description: "Stage unclear disease.", containedIn: "p93-ht" },
  { id: "p93-ht-er", n: 165, description: "ER positive disease.", containedIn: "p93-ht" },
  { id: "p93-ht-neg", n: 92, description: "ER negative disease.", containedIn: "p93-ht" },
  { id: "p93-ht-unknown", description: "ER unknown disease.", containedIn: "p93-ht" },
  { id: "p93-ms", n: 440, description: "Patients undergoing primary surgery." },
  { id: "p93-ms-iii", n: 94, description: "Stage III at surgery.", containedIn: "p93-ms" },
  { id: "p93-ms-pcr", n: 195, description: "Tumours tested by PCR for microsatellite instability.", containedIn: "p93-ms" },
  { id: "p93-ms-sub", n: 42, description: "Stage III with PCR results.", containedIn: ["p93-ms-iii", "p93-ms-pcr"] },
  { id: "p93-pd", n: 232, description: "Patients with evaluable tissue for both PD-L1 assays.", containedIn: "p93-scan", trial: "scan-b", overlapsWith: ["p93-hr"] },
  { id: "p93-pd-ct", n: 166, description: "Received chemotherapy before or after surgery.", containedIn: "p93-pd", trial: "scan-b" },
  { id: "p93-pd-no", n: 66, description: "No chemotherapy before or after surgery.", containedIn: "p93-pd", trial: "scan-b" },
  { id: "p93-pd-ct-idfs", n: 165, description: "Chemotherapy, eligible for invasive disease-free survival.", containedIn: "p93-pd-ct", trial: "scan-b" },
  { id: "p93-pd-no-idfs", n: 65, description: "No chemotherapy, eligible for invasive disease-free survival.", containedIn: "p93-pd-no", trial: "scan-b" },
  { id: "p93-pd-ct-drfi", n: 163, description: "Chemotherapy, eligible for distant relapse-free interval.", containedIn: "p93-pd-ct", trial: "scan-b" },
  { id: "p93-pd-no-drfi", n: 63, description: "No chemotherapy, eligible for distant relapse-free interval.", containedIn: "p93-pd-no", trial: "scan-b" },
  { id: "p93-pd-no-os", n: 64, description: "No chemotherapy, eligible for overall survival.", containedIn: "p93-pd-no", trial: "scan-b" },
  { id: "p93-pd-low", description: "Chemotherapy recipients with a combined positive score below ten assessed for distant relapse.", containedIn: "p93-pd-ct-drfi", trial: "scan-b" },
];

const limits = {
  hr: "Chemotherapy was chosen in routine care. The score may mark baseline prognosis. These data cannot show how much chemotherapy helped, and follow-up was limited.",
  untreated: "Age and poor health often precluded chemotherapy. Selection and competing causes of death limit comparisons, and similar outcomes do not establish equivalence.",
  brca: "This analysis selected patients by tumour biology. Unconfirmed BRCA loss can include missed alterations, and small subgroups limit precision.",
  redefined: "The authors widened the intermediate category after examining the data. This comparison has no numerical effect estimate in the text.",
  crude: "Follow-up varied. This percentage combines local and distant events and does not estimate relapse risk at a fixed time.",
  pdUni: "This comparison leaves differences in other prognostic factors unadjusted. No patients received checkpoint inhibitors, so the association cannot identify benefit from them.",
  pdAdj: "The models use overlapping patients and fewer events after adjustment. Different assay cutoffs do not provide independent confirmation or test benefit from immunotherapy.",
  nested: "Few patients contributed to this subgroup. A nonsignificant test cannot establish that the assays provide interchangeable information.",
  pdCrude: "Age and comorbidities influenced treatment choice. These crude percentages use the full groups and ignore censoring and differences in follow-up.",
  pdNo: "Age and comorbidities often precluded chemotherapy. Few events prevented reliable multivariable adjustment. The article gives only ranges for some marker estimates.",
  msMed: "The abstract and body disagree about follow-up. The authors do not explain how they calculated these medians despite the low proportion of recorded events.",
  msEvents: "The recurrence column in the clinical characteristics table totals the death count given in the text. The event labels and the timing breakdown need clarification.",
  ms: "These univariate comparisons do not adjust for stage or other prognostic differences. Only a subset had microsatellite testing, with few low-instability tumours.",
  msStage: "This stage subgroup was small. Only a few tumours showed low instability, and these univariate analyses do not establish differences in treatment benefit.",
  msTx: "Treatment was not assigned at random. Patients who received different treatments could differ in stage, fitness or other prognostic factors.",
  msConflict: "The table labels these events as recurrences, but its total matches the deaths reported in the text. These counts cannot reliably quantify subgroup recurrence risk.",
  round: "The table rounds the probability to zero. Its exact value is unknown, and the univariate association does not account for other factors.",
  htCrude: "Follow-up was short and the hospital lacked access to a comprehensive death registry. Crude counts cannot estimate risk at a fixed time.",
  htTime: "The clock starts at presentation to this hospital. Short follow-up and incomplete ascertainment of deaths limit longer-term estimates.",
  htCI: "The upper confidence limit differs between the prose and the table. Follow-up was short relative to the estimated median.",
  htEr: "The receptor status denominator in the survival table differs from the baseline table. Its reported event percentage also warrants caution.",
  htET: "Treatment initiation occurred after presentation. The wording about the median for those who started treatment is ambiguous, and reasons for starting could affect outcomes.",
  htAdj: "Missing clinical information and incomplete death records may bias the estimate. Statistical adjustment cannot remove all differences between these groups.",
  delay: "The association changed when patients with prior surgery or incomplete data were excluded. The timing of treatment could reflect access and underlying illness.",
  htTx: "The study counted care recorded at this hospital. Categories of systemic therapy overlap, and treatment initiation does not imply completion or effectiveness.",
};

type Detail = [Endpoint, keyof typeof limits, string];
const claims: [string, ...Detail][] = [
  ["p93-hr-no-os", "overall-survival", "untreated", "Among patients who did not receive adjuvant treatment, the log-rank test for overall survival by HRDetect group gave p > 0.05."],
  ["p93-hr-ct-os", "overall-survival", "hr", "After adjuvant chemotherapy, the log-rank comparison of overall survival between high and low HRDetect groups gave p = 0.06."],
  ["p93-hr-adj-os", "overall-survival", "hr", "Among chemotherapy recipients, the adjusted hazard ratio for overall survival was 0.46 for high versus low HRDetect scores."],
  ["p93-hr-brca-os", "overall-survival", "brca", "Within the high HRDetect group, the log-rank test for overall survival by confirmation of BRCA loss gave p = 0.79."],
  ["p93-hr-no-idfs", "invasive-disease-free-survival", "untreated", "Among patients who did not receive adjuvant treatment, the log-rank test for invasive disease-free survival by HRDetect group gave p > 0.05."],
  ["p93-hr-ct-idfs", "invasive-disease-free-survival", "hr", "After adjuvant chemotherapy, the log-rank comparison of invasive disease-free survival between high and low HRDetect groups gave p = 0.009."],
  ["p93-hr-adj-idfs", "invasive-disease-free-survival", "hr", "Among chemotherapy recipients, the adjusted hazard ratio for invasive disease-free survival was 0.42 for high versus low HRDetect scores."],
  ["p93-hr-brca-idfs", "invasive-disease-free-survival", "brca", "Within the high HRDetect group, the log-rank test for invasive disease-free survival by confirmation of BRCA loss gave p = 0.51."],
  ["p93-hr-no-drfi", "distant-disease-free-survival", "untreated", "Among patients who did not receive adjuvant treatment, the log-rank test for distant relapse-free interval by HRDetect group gave p > 0.05."],
  ["p93-hr-ct-drfi", "distant-disease-free-survival", "hr", "After adjuvant chemotherapy, the log-rank comparison of distant relapse-free interval between high and low HRDetect groups gave p = 0.01."],
  ["p93-hr-adj-drfi", "distant-disease-free-survival", "hr", "Among chemotherapy recipients, the adjusted hazard ratio for distant relapse-free interval was 0.31 for high versus low HRDetect scores."],
  ["p93-hr-brca-drfi", "distant-disease-free-survival", "brca", "Within the high HRDetect group, the log-rank test for distant relapse-free interval by confirmation of BRCA loss gave p = 0.67."],
  ["p93-hr-ex-test", "invasive-disease-free-survival", "brca", "After excluding known BRCA cases, the HRDetect comparison for invasive disease-free survival gave log-rank p = 0.008."],
  ["p93-hr-ex", "invasive-disease-free-survival", "brca", "The adjusted hazard ratio for invasive disease-free survival for high versus low HRDetect scores was 0.41 after excluding known BRCA cases."],
  ["p93-hr-plus", "invasive-disease-free-survival", "brca", "The adjusted hazard ratio for invasive disease-free survival for high versus low HRDetect scores was 0.38 with BRCA status in the model."],
  ["p93-hr-low", "invasive-disease-free-survival", "untreated", "The authors described similar invasive disease-free survival in treated patients with low scores and patients without adjuvant chemotherapy."],
  ["p93-hr-intermediate", "invasive-disease-free-survival", "redefined", "The authors described poorer invasive disease-free survival in the expanded intermediate category with and without adjuvant chemotherapy."],
  ["p93-hr-relapse", "recurrence-free-survival", "crude", "Among chemotherapy recipients eligible for relapse analysis, 20% had a locoregional or distant relapse."],
  ["p93-ht-all-events", "event-free-survival", "htCrude", "In the Haiti cohort, the table lists 95 events among 341 patients (27.9%)."],
  ["p93-ht-all-med", "event-free-survival", "htTime", "For the entire cohort, median event-free survival was 49.5 months."],
  ["p93-ht-early-events", "event-free-survival", "htCrude", "For patients with early-stage disease, the table lists 15 events among 93 patients (16.1%)."],
  ["p93-ht-early-med", "event-free-survival", "htTime", "For patients with early-stage disease, median event-free survival was not reached."],
  ["p93-ht-adv-events", "event-free-survival", "htCrude", "For patients with locally advanced disease, the table lists 75 events among 188 patients (39.9%)."],
  ["p93-ht-adv-med", "event-free-survival", "htCI", "For patients with locally advanced disease, median event-free survival was 39.6 months."],
  ["p93-ht-unclear-events", "event-free-survival", "htCrude", "For patients with unclear stage, the table lists 5 events among 60 patients (8.3%)."],
  ["p93-ht-unclear-med", "event-free-survival", "htTime", "For patients with unclear stage, median event-free survival was not reached."],
  ["p93-ht-er-events", "event-free-survival", "htCrude", "For patients with ER-positive disease, the table lists 41 events among 165 patients (24.8%)."],
  ["p93-ht-er-med", "event-free-survival", "htTime", "For patients with ER-positive disease, median event-free survival was 53.3 months."],
  ["p93-ht-neg-events", "event-free-survival", "htCrude", "For patients with ER-negative disease, the table lists 35 events among 92 patients (38%)."],
  ["p93-ht-neg-med", "event-free-survival", "htTime", "For patients with ER-negative disease, median event-free survival was 36.8 months."],
  ["p93-ht-unknown-events", "event-free-survival", "htEr", "For patients with unknown ER status, the table lists 19 events among 85 patients (22.6%)."],
  ["p93-ht-unknown-med", "event-free-survival", "htEr", "For patients with unknown ER status, median event-free survival was 50.1 months."],
  ["p93-ht-log-stage", "event-free-survival", "htTime", "The log-rank test of event-free survival by stage gave p < 0.0001."],
  ["p93-ht-os-stage", "overall-survival", "htTime", "Overall survival was shorter for locally advanced versus early stage in the unadjusted comparison (p = 0.035)."],
  ["p93-ht-os-stage-med", "overall-survival", "htTime", "The authors report that median overall survival was not reached in the subgroups defined by stage."],
  ["p93-ht-log-er", "event-free-survival", "htTime", "The log-rank test of event-free survival by oestrogen receptor status gave p = 0.004."],
  ["p93-ht-os-er", "overall-survival", "htTime", "Overall survival was shorter for ER-negative versus ER-positive disease in the unadjusted comparison (p = 0.0025)."],
  ["p93-ht-os-er-med", "overall-survival", "htTime", "The authors report that median overall survival was not reached in the subgroups defined by receptor status."],
  ["p93-ht-efs-2y", "event-free-survival", "htTime", "Estimated event-free survival at 2 years from presentation was 80.9%."],
  ["p93-ht-efs-3y", "event-free-survival", "htTime", "Estimated event-free survival at 3 years from presentation was 63.4%."],
  ["p93-ht-death", "overall-survival", "htCrude", "During follow-up, 28 patients died."],
  ["p93-ht-without", "overall-survival", "htCrude", "During follow-up, 8 patients died without recorded recurrence or progression."],
  ["p93-ht-rec", "recurrence-free-survival", "htCrude", "During follow-up, 77 patients had a recurrence or a new breast cancer."],
  ["p93-ht-prog", "clinical-progression", "htCrude", "During follow-up, 10 patients had progressive disease."],
  ["p93-ht-no-et", "event-free-survival", "htET", "In ER-positive disease, patients who did not start adjuvant endocrine therapy had median event-free survival of 28.3 months."],
  ["p93-ht-adj-stage", "event-free-survival", "htAdj", "The adjusted hazard ratio for event-free survival was 3.27 for locally advanced disease versus early disease."],
  ["p93-ht-adj-er", "event-free-survival", "htAdj", "The adjusted hazard ratio for event-free survival was 1.91 for ER-negative disease versus ER-positive disease."],
  ["p93-ht-adj-age", "event-free-survival", "htAdj", "The adjusted hazard ratio for event-free survival was 1.73 for patients younger than 50 compared with older patients."],
  ["p93-ht-adj-meno", "event-free-survival", "htAdj", "The adjusted hazard ratio for event-free survival was 0.78 for premenopausal status versus postmenopausal status."],
  ["p93-ht-adj-grade", "event-free-survival", "htAdj", "The adjusted hazard ratio for event-free survival was 1.03 for poor differentiation versus well or moderate differentiation."],
  ["p93-ht-adj-home", "event-free-survival", "htAdj", "The adjusted hazard ratio for event-free survival was 0.71 for rural residence versus urban residence."],
  ["p93-ht-adj-delay", "event-free-survival", "delay", "The adjusted hazard ratio for event-free survival was 1.24 for treatment after 12 weeks versus treatment within 12 weeks."],
  ["p93-ht-adj-prior", "event-free-survival", "htAdj", "The adjusted hazard ratio for event-free survival was 0.96 for surgery before presentation versus treatment in the reference window."],
  ["p93-ht-sensitivity", "event-free-survival", "delay", "In the sensitivity analysis, the adjusted hazard ratio for event-free survival with delays beyond 12 weeks was 1.87."],
  ["p93-ht-tx-surg", "treatment-received", "htTx", "In Haiti, 278 patients (81.5%) underwent curative-intent surgery."],
  ["p93-ht-tx-neo", "treatment-received", "htTx", "In Haiti, 160 patients (46.9%) received neoadjuvant therapy."],
  ["p93-ht-tx-delayed", "treatment-received", "htTx", "In Haiti, 142 patients (41.6%) started treatment more than 12 weeks after presentation."],
  ["p93-ht-neoadjuvant-2", "treatment-received", "htTx", "In Haiti, 33.3% of patients with early disease and 61.2% with locally advanced disease received neoadjuvant therapy."],
  ["p93-ht-neoadjuvant-3", "treatment-received", "htTx", "In Haiti, 11.8% of patients with early disease and 17% with locally advanced disease received neoadjuvant endocrine therapy."],
  ["p93-ht-neoadjuvant-4", "treatment-received", "htTx", "In Haiti, 23.7% of patients with early disease and 47.8% with locally advanced disease received neoadjuvant chemotherapy."],
  ["p93-ht-neoadjuvant-5", "treatment-received", "htTx", "In Haiti, 2.2% of patients with early disease and 3.7% with locally advanced disease received neoadjuvant endocrine therapy and chemotherapy."],
  ["p93-ht-adjuvant-7", "treatment-received", "htTx", "In Haiti, 85.4% of patients with early disease and 71.9% with locally advanced disease received adjuvant therapy among those who had curative surgery."],
  ["p93-ht-adjuvant-8", "treatment-received", "htTx", "In Haiti, 68.6% of patients with early disease and 51.4% with locally advanced disease received adjuvant endocrine therapy among those who had curative surgery."],
  ["p93-ht-adjuvant-9", "treatment-received", "htTx", "In Haiti, 64.6% of patients with early disease and 54.8% with locally advanced disease received adjuvant chemotherapy among those who had curative surgery."],
  ["p93-ht-adjuvant-10", "treatment-received", "htTx", "In Haiti, 45.1% of patients with early disease and 34.2% with locally advanced disease received adjuvant endocrine therapy and chemotherapy among those who had curative surgery."],
  ["p93-ms-med-os", "overall-survival", "msMed", "The Results section describes median overall survival of 96 months."],
  ["p93-ms-events-os", "overall-survival", "msEvents", "The Results section reports 138 deaths (31.4%) during follow-up."],
  ["p93-ms-early-os", "overall-survival", "msEvents", "The authors report that 124 of 138 deaths occurred within the first 5 years."],
  ["p93-ms-med-dfs", "disease-free-survival", "msMed", "The Results section describes median disease-free survival of 88 months."],
  ["p93-ms-events-dfs", "disease-free-survival", "msEvents", "The Results section reports 91 recurrences (20.7%) during follow-up."],
  ["p93-ms-early-dfs", "disease-free-survival", "msEvents", "The authors report that 73 of 91 recurrences occurred within the first 5 years."],
  ["p93-ms-all-age-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by age at diagnosis gave p = 0.374."],
  ["p93-ms-all-age-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by age at diagnosis gave p = 0.032."],
  ["p93-ms-all-age-os-hr-1", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 0.539 for >49 versus ≤49."],
  ["p93-ms-iii-age-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by age at diagnosis gave p = 0.991."],
  ["p93-ms-iii-age-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by age at diagnosis gave p = 0.511."],
  ["p93-ms-all-menopause-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by menopausal status gave p = 0.496."],
  ["p93-ms-all-menopause-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by menopausal status gave p = 0.913."],
  ["p93-ms-iii-menopause-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by menopausal status gave p = 0.028."],
  ["p93-ms-iii-menopause-dfs-hr-1", "disease-free-survival", "msStage", "In stage III disease, the unadjusted hazard ratio for disease-free survival was 2.284 for Postmenopausal versus Premenopausal."],
  ["p93-ms-iii-menopause-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by menopausal status gave p = 0.427."],
  ["p93-ms-all-grade-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by histological grade gave p = 0.457."],
  ["p93-ms-all-grade-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by histological grade gave p = 0.945."],
  ["p93-ms-iii-grade-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by histological grade gave p = 0.996."],
  ["p93-ms-iii-grade-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by histological grade gave p = 0.6."],
  ["p93-ms-all-size-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by tumour size gave p = 0.009."],
  ["p93-ms-all-size-dfs-hr-1", "disease-free-survival", "ms", "Across stages, the unadjusted hazard ratio for disease-free survival was 1.304 for pT2 versus pT1."],
  ["p93-ms-all-size-dfs-hr-2", "disease-free-survival", "ms", "Across stages, the unadjusted hazard ratio for disease-free survival was 3.988 for pT3 versus pT1."],
  ["p93-ms-all-size-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by tumour size gave p = 0.039."],
  ["p93-ms-all-size-os-hr-1", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 1.742 for pT2 versus pT1."],
  ["p93-ms-all-size-os-hr-2", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 3.784 for pT3 versus pT1."],
  ["p93-ms-iii-size-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by tumour size gave p = 0.295."],
  ["p93-ms-iii-size-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by tumour size gave p = 0.693."],
  ["p93-ms-all-nodes-dfs", "disease-free-survival", "round", "Across stages, the univariate test of disease-free survival by nodal involvement was printed as p = 0.000 after rounding."],
  ["p93-ms-all-nodes-dfs-hr-1", "disease-free-survival", "ms", "Across stages, the unadjusted hazard ratio for disease-free survival was 1.851 for one to three nodes versus no positive nodes."],
  ["p93-ms-all-nodes-dfs-hr-2", "disease-free-survival", "ms", "Across stages, the unadjusted hazard ratio for disease-free survival was 2.183 for four to nine nodes versus no positive nodes."],
  ["p93-ms-all-nodes-dfs-hr-3", "disease-free-survival", "ms", "Across stages, the unadjusted hazard ratio for disease-free survival was 8.355 for at least ten nodes versus no positive nodes."],
  ["p93-ms-all-nodes-os", "overall-survival", "round", "Across stages, the univariate test of overall survival by nodal involvement was printed as p = 0.000 after rounding."],
  ["p93-ms-all-nodes-os-hr-1", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 1.277 for one to three nodes versus no positive nodes."],
  ["p93-ms-all-nodes-os-hr-2", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 2.625 for four to nine nodes versus no positive nodes."],
  ["p93-ms-all-nodes-os-hr-3", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 6.488 for at least ten nodes versus no positive nodes."],
  ["p93-ms-iii-nodes-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by nodal involvement gave p = 0.003."],
  ["p93-ms-iii-nodes-dfs-hr-1", "disease-free-survival", "msStage", "In stage III disease, the unadjusted hazard ratio for disease-free survival was 1.3 for four to nine nodes versus one to three nodes."],
  ["p93-ms-iii-nodes-dfs-hr-2", "disease-free-survival", "msStage", "In stage III disease, the unadjusted hazard ratio for disease-free survival was 4.808 for at least ten nodes versus one to three nodes."],
  ["p93-ms-iii-nodes-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by nodal involvement gave p = 0.155."],
  ["p93-ms-all-stage-dfs", "disease-free-survival", "round", "Across stages, the univariate test of disease-free survival by stage was printed as p = 0.000 after rounding."],
  ["p93-ms-all-stage-dfs-hr-1", "disease-free-survival", "ms", "Across stages, the unadjusted hazard ratio for disease-free survival was 1.541 for Stage II versus Stage I."],
  ["p93-ms-all-stage-dfs-hr-2", "disease-free-survival", "ms", "Across stages, the unadjusted hazard ratio for disease-free survival was 4.632 for Stage III versus Stage I."],
  ["p93-ms-all-stage-os", "overall-survival", "round", "Across stages, the univariate test of overall survival by stage was printed as p = 0.000 after rounding."],
  ["p93-ms-all-stage-os-hr-1", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 1.428 for Stage II versus Stage I."],
  ["p93-ms-all-stage-os-hr-2", "overall-survival", "ms", "Across stages, the unadjusted hazard ratio for overall survival was 4.755 for Stage III versus Stage I."],
  ["p93-ms-all-basal-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by basal-like phenotype gave p = 0.807."],
  ["p93-ms-all-basal-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by basal-like phenotype gave p = 0.169."],
  ["p93-ms-iii-basal-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by basal-like phenotype gave p = 0.986."],
  ["p93-ms-iii-basal-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by basal-like phenotype gave p = 0.616."],
  ["p93-ms-all-ki-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by proliferation index gave p = 0.589."],
  ["p93-ms-all-ki-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by proliferation index gave p = 0.535."],
  ["p93-ms-iii-ki-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by proliferation index gave p = 0.222."],
  ["p93-ms-iii-ki-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by proliferation index gave p = 0.062."],
  ["p93-ms-iii-ki-os-hr-1", "overall-survival", "msStage", "In stage III disease, the unadjusted hazard ratio for overall survival was 6.778 for a proliferation index above 14 versus 14 or below."],
  ["p93-ms-all-til-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by lymphocyte infiltration gave p = 0.156."],
  ["p93-ms-all-til-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by lymphocyte infiltration gave p = 0.198."],
  ["p93-ms-iii-til-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by lymphocyte infiltration gave p = 0.277."],
  ["p93-ms-iii-til-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by lymphocyte infiltration gave p = 0.33."],
  ["p93-ms-all-surgery-dfs", "disease-free-survival", "msTx", "Across stages, the univariate test of disease-free survival by surgery gave p = 0.265."],
  ["p93-ms-all-surgery-os", "overall-survival", "msTx", "Across stages, the univariate test of overall survival by surgery gave p = 0.459."],
  ["p93-ms-iii-surgery-dfs", "disease-free-survival", "msTx", "In stage III disease, the univariate test of disease-free survival by surgery gave p = 0.1."],
  ["p93-ms-iii-surgery-os", "overall-survival", "msTx", "In stage III disease, the univariate test of overall survival by surgery gave p = 0.059."],
  ["p93-ms-iii-surgery-os-hr-1", "overall-survival", "msTx", "In stage III disease, the unadjusted hazard ratio for overall survival was 0.293 for Radical mastectomy versus Breast-conserving surgery."],
  ["p93-ms-all-chemo-dfs", "disease-free-survival", "msTx", "Across stages, the univariate test of disease-free survival by chemotherapy gave p = 0.949."],
  ["p93-ms-all-chemo-os", "overall-survival", "msTx", "Across stages, the univariate test of overall survival by chemotherapy gave p = 0.234."],
  ["p93-ms-iii-chemo-dfs", "disease-free-survival", "msTx", "In stage III disease, the univariate test of disease-free survival by chemotherapy gave p = 0.432."],
  ["p93-ms-iii-chemo-os", "overall-survival", "msTx", "In stage III disease, the univariate test of overall survival by chemotherapy gave p = 0.143."],
  ["p93-ms-all-rt-dfs", "disease-free-survival", "msTx", "Across stages, the univariate test of disease-free survival by radiotherapy gave p = 0.58."],
  ["p93-ms-iii-rt-dfs", "disease-free-survival", "msTx", "In stage III disease, the univariate test of disease-free survival by radiotherapy gave p = 0.037."],
  ["p93-ms-iii-rt-dfs-hr-1", "disease-free-survival", "msTx", "In stage III disease, the unadjusted hazard ratio for disease-free survival was 0.435 for Radiotherapy versus No radiotherapy."],
  ["p93-ms-iii-rt-os", "overall-survival", "msTx", "In stage III disease, the univariate test of overall survival by radiotherapy gave p = 0.009."],
  ["p93-ms-iii-rt-os-hr-1", "overall-survival", "msTx", "In stage III disease, the unadjusted hazard ratio for overall survival was 0.272 for Radiotherapy versus No radiotherapy."],
  ["p93-ms-all-p53-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by tumour protein staining for p53 gave p = 0.799."],
  ["p93-ms-all-p53-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by tumour protein staining for p53 gave p = 0.88."],
  ["p93-ms-iii-p53-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by tumour protein staining for p53 gave p = 0.726."],
  ["p93-ms-iii-p53-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by tumour protein staining for p53 gave p = 0.525."],
  ["p93-ms-all-msi-dfs", "disease-free-survival", "ms", "Across stages, the univariate test of disease-free survival by microsatellite instability gave p = 0.791."],
  ["p93-ms-all-msi-os", "overall-survival", "ms", "Across stages, the univariate test of overall survival by microsatellite instability gave p = 0.916."],
  ["p93-ms-iii-msi-dfs", "disease-free-survival", "msStage", "In stage III disease, the univariate test of disease-free survival by microsatellite instability gave p = 0.073."],
  ["p93-ms-iii-msi-dfs-hr-1", "disease-free-survival", "msStage", "In stage III disease, the unadjusted hazard ratio for disease-free survival was 2.894 for Low instability versus Microsatellite stable."],
  ["p93-ms-iii-msi-os", "overall-survival", "msStage", "In stage III disease, the univariate test of overall survival by microsatellite instability gave p = 0.671."],
  ["p93-ms-iii-msi-os-hr-1", "overall-survival", "msStage", "In stage III disease, the unadjusted hazard ratio for overall survival was 1.368 for Low instability versus Microsatellite stable."],
  ["p93-ms-median-iii", "disease-free-survival", "msStage", "In stage III disease, median disease-free survival was 7 months with low instability and 35 months with stable microsatellites."],
  ["p93-ms-table-age", "disease-free-survival", "msConflict", "For age, the table lists younger (67 of 212) and older (71 of 228) groups under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-meno", "disease-free-survival", "msConflict", "For menopausal status, the table lists Premenopausal (73 of 224), Postmenopausal (65 of 216) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-grade", "disease-free-survival", "msConflict", "For grade, the table lists I (2 of 10), II (40 of 122), III (96 of 308) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-size", "disease-free-survival", "msConflict", "For tumour size, the table lists pT1 (50 of 199), pT2 (75 of 219), pT3 (12 of 18), pT4 (1 of 4) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-nodes", "disease-free-survival", "msConflict", "For nodal status, the table lists Negative (54 of 247), one to three nodes (32 of 104), four to nine nodes (16 of 38), at least ten nodes (36 of 51) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-stage", "disease-free-survival", "msConflict", "For stage, the table lists I (25 of 135), II (59 of 211), III (54 of 94) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-surg", "disease-free-survival", "msConflict", "For surgery, the table lists Mastectomy (119 of 388), Breast conservation (19 of 52) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-basal", "disease-free-survival", "msConflict", "For basal phenotype, the table lists Negative (25 of 78), Positive (113 of 362) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-ki", "disease-free-survival", "msConflict", "For proliferation, the table lists lower (24 of 54) and higher (114 of 386) groups under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-til", "disease-free-survival", "msConflict", "For lymphocyte infiltration, the table lists Low (121 of 330), High (17 of 110) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-ct", "disease-free-survival", "msConflict", "For chemotherapy, the table lists Negative (17 of 56), Positive (119 of 376), Unknown (2 of 8) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-rt", "disease-free-survival", "msConflict", "For radiotherapy, the table lists Negative (83 of 291), Positive (48 of 136), Unknown (7 of 13) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-msi", "disease-free-survival", "msConflict", "For microsatellite instability, the table lists MSI-L (6 of 14), MSS (73 of 177), Unknown (59 of 249) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-pd1", "disease-free-survival", "msConflict", "For PD-1, the table lists Negative (36 of 59), Positive (44 of 136), Unknown (58 of 245) under recurrence, but the total conflicts with the prose."],
  ["p93-ms-table-pdl", "disease-free-survival", "msConflict", "For PD-L1, the table lists Negative (74 of 182), Positive (6 of 13), Unknown (58 of 245) under recurrence, but the total conflicts with the prose."],
  ["p93-pd-nested", "distant-disease-free-survival", "nested", "In the lower combined score subgroup, the log-rank test for distant relapse-free interval by SP142 status gave p = 0.562."],
  ["p93-pd-events-os", "overall-survival", "pdCrude", "The crude percentages for death were 19.9% with chemotherapy and 31.8% without it."],
  ["p93-pd-events-rfs", "recurrence-free-survival", "pdCrude", "The crude percentages for distant or locoregional relapse were 20.5% with chemotherapy and 22.7% without it."],
  ["p93-pd-events-idfs", "invasive-disease-free-survival", "pdCrude", "The crude percentages for relapse or death were 25.3% with chemotherapy and 40.9% without it."],
  ["p93-pd-events-drfi", "distant-disease-free-survival", "pdCrude", "The crude percentages for distant relapse were 16.9% with chemotherapy and 16.7% without it."],
  ["p93-pd-no-age-os", "overall-survival", "pdNo", "Without chemotherapy, the unadjusted hazard ratio for overall survival by age was 1.07."],
  ["p93-pd-no-age-idfs", "invasive-disease-free-survival", "pdNo", "Without chemotherapy, the unadjusted hazard ratio for invasive disease-free survival by age was 1.05."],
  ["p93-pd-no-size-idfs", "invasive-disease-free-survival", "pdNo", "Without chemotherapy, the unadjusted hazard ratio for invasive disease-free survival by tumour size was 2.41."],
  ["p93-pd-no-size-os", "overall-survival", "pdNo", "Without chemotherapy, the unadjusted hazard ratio for overall survival by tumour size was 2.54."],
  ["p93-pd-no-size-drfi", "distant-disease-free-survival", "pdNo", "Without chemotherapy, the unadjusted hazard ratio for distant relapse-free interval by tumour size was 4.63."],
  ["p93-pd-no-nodes-drfi", "distant-disease-free-survival", "pdNo", "Without chemotherapy, the unadjusted hazard ratio for distant relapse-free interval by nodal status was 8.06."],
  ["p93-pd-no-til-idfs", "invasive-disease-free-survival", "pdNo", "Without chemotherapy, the authors found no significant association between stromal lymphocyte abundance and invasive disease-free survival."],
  ["p93-pd-no-pdl-idfs", "invasive-disease-free-survival", "pdNo", "Without chemotherapy, the authors found no significant association between marker status and invasive disease-free survival."],
  ["p93-pd-no-til-drfi", "distant-disease-free-survival", "pdNo", "Without chemotherapy, the authors found no significant association between stromal lymphocyte abundance and distant relapse-free interval."],
  ["p93-pd-no-pdl-drfi", "distant-disease-free-survival", "pdNo", "Without chemotherapy, the authors found no significant association between marker status and distant relapse-free interval."],
  ["p93-pd-no-til-os", "overall-survival", "pdNo", "Without chemotherapy, the authors found no significant association between stromal lymphocyte abundance and overall survival."],
];
const details = new Map<string, Detail>(claims.map(([id, ...detail]) => [id, detail]));

const tnbc: Situation = { ...early, receptorStatus: ["triple-negative"] };
function population(cohort: string): Situation {
  switch (cohort) {
    case "p93-ms-iii":
    case "p93-ms-sub": return { ...tnbc, clinicalStage: ["III"] };
    case "p93-ht-adv": return { ...early, clinicalStage: ["III"] };
    case "p93-ht-early": return { ...early, clinicalStage: ["I", "II"] };
    case "p93-ht-er":
    case "p93-ht-no-et": return { ...early, hormoneReceptor: ["positive"] };
    // ER negativity alone does not establish negativity for both receptors.
    default: return cohort.startsWith("p93-ht") ? early : tnbc;
  }
}

// Table 3 repeats the adjusted models with a different PD-L1 assay or
// threshold. Unadjusted covariates common to all panels appear only once.
function regression(r: (typeof paperResults)[string][number]): Detail {
  if (r.kind !== "relative-effect" || !r.id?.startsWith("p93-pd-") || !r.group || !r.referenceGroup) {
    throw new Error("Missing Pool 93 claim for " + r.source.location);
  }
  const endpoint = r.endpoint === "Overall survival" ? "overall-survival"
    : r.endpoint === "Invasive disease-free survival" ? "invasive-disease-free-survival" : "distant-disease-free-survival";
  const adjusted = r.adjustment === "adjusted";
  const panel = r.id.split("-")[2].toUpperCase();
  const contrasts: Record<string, string> = {
    age: "age fifty or older versus younger patients",
    size: "tumours over twenty millimetres versus smaller tumours",
    nodes: "node-positive versus node-negative disease",
    grade: "grade three versus grade two tumours",
    til: "stromal lymphocyte levels of at least thirty percent versus lower levels",
  };
  const contrast = contrasts[r.id.split("-")[3]] ?? r.group + " versus " + r.referenceGroup;
  const model = adjusted ? "adjusted hazard ratio in model " + panel : "unadjusted hazard ratio";
  return [endpoint, adjusted ? "pdAdj" : "pdUni",
    "Among chemotherapy recipients, the " + model + " for " + r.endpoint.toLowerCase() + " was " + r.estimate + " for " + contrast + "."];
}

export function appendPool93(name: string, slice: SliceAddition) {
  if (name !== "tnbc-residual" && name !== "breast-survivorship") return;
  const haiti = name === "breast-survivorship";
  slice.cohorts.push(...cohorts.filter(c => c.id.startsWith("p93-ht") === haiti));
  for (const pmid of haiti ? ["32584461"] : ["31570822", "33747906", "37817263"]) {
    for (const r of paperResults[pmid]) {
      if (!("id" in r) || !r.id?.startsWith("p93-")) continue;
      const result = r.id;
      if (!r.cohort) throw new Error("Missing Pool 93 cohort for " + result);
      const situation = population(r.cohort);
      const [endpoint, reason, statement] = details.get(result) ?? regression(r);
      const single = r.groupBasis === "single-group";
      const exposure = r.groupBasis === "received-treatment";
      const limit = limits[reason];
      const applicability: Record<string, string> = {};
      if (r.subgroup) applicability.subgroup = limit;
      if (r.analysis === "exploratory") applicability.analysis = limit;
      if (r.kind !== "relative-effect" && r.kind !== "comparison-test" && r.kind !== "reported-percentage"
        && r.kind !== "landmark-rate" && r.kind !== "observed-proportion" && r.kind !== "stated-comparison"
        && r.kind !== "event-count" && r.kind !== "median-time-to-event") throw new Error("Unexpected Pool 93 result " + result);
      const regimen = r.kind === "relative-effect" ? (r.referenceGroup === "not-stated" ? r.group : r.group + " versus " + r.referenceGroup)
        : r.kind === "comparison-test" ? r.groups.join(" versus ") : r.groups.map(g => g.group).join(" / ");
      const assay = result.startsWith("p93-hr-") ? "HRDetect, whole-genome sequencing"
        : result.includes("-msi-") || result === "p93-ms-median-iii" ? "Microsatellite instability by PCR"
        : result === "p93-pd-nested" ? "SP142 IC in 22C3 CPS below ten"
        : result.startsWith("p93-pd-") && r.kind === "relative-effect" && r.group?.match(/^(SP142|22C3)/) ? r.group : undefined;
      slice.bindings.push({ result, population: situation, endpoint, regimen, assay, comparatorKind: single ? "none" : "observation" });
      slice.claims.push({
        id: result, situation, statement, regimen, assay, outcome: { endpoint, timeOrigin: r.timeOrigin },
        kind: single || endpoint === "treatment-received" ? "rate" : "prognosis",
        evidence: [{ result, direction: "supports", applicability,
          inference: single ? "observational-rate" : exposure ? "observational-comparison" : "prognostic-association" }],
      });
      slice.defeaters.push({
        id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
        kind: "undercutting", status: single || reason === "msConflict" ? "open" : "residual",
        statement: single ? "This estimate has no control group. " + limit : limit,
      });
    }
  }
}
