import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import results from "../paper-results-fulltext-pool68-cns-rare-2026-12.json";
import { afterChemo, metastaticFirst } from "./cutaneous-scc-merkel/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of Europe PMC fullTextXML before reading JATS text.
// PMC9338780 d84b9ede5671f39415c1c42643009f4f2416c61ec3f7a991d5bf7ca7ac6e5ff5
// PMC5663796 62a506a96234a9e49cee7b46a5facd00ce08b7eb6fb87d43dfbe370a9b86e001
// PMC8564559 978fc93d091792e4d64d85422ffc96dd8d7104ddf7b82b5d29a45279b441dcf1
// PMC11108812 c52ca3e6ec0c3fadd3007af3cc14ce3045ba548c1bac2fb76f7baa75c3d12dcc

const limits = {
  recist: "The investigators and independent reviewers assessed the same scans. These are overlapping readings of the same cohort.",
  mutation: "Local testing determined eligibility. Central confirmation narrowed the group, and these patients also contribute to the full cohort.",
  responders: "The clock started at the first documented response. Duration applies only to people who responded.",
  clock: "Survival was measured from the first dose. The cohort included an expansion after the initial group closed early for efficacy.",
  atcSafety: "Serious events and events attributed to treatment were recorded separately. A person could have several events or dose changes.",
  grades: "This table reports events regardless of cause. Grade 3 and 4 events also count towards the all-grade totals.",
  dose: "Dose changes include reasons other than adverse events. Counts for the two drugs overlap.",
  lab: "This dose-escalation study excluded asymptomatic laboratory abnormalities from the definition of dose-limiting toxicity.",
  symptoms: "Children received radiation at the same time, and some also took dexamethasone. The contribution of gemcitabine is uncertain.",
  scan: "One child died before the scheduled scan. Follow-up helped distinguish progression from possible treatment-related scan changes.",
  dipgTime: "The study used historical comparisons. The authors give time from diagnosis to treatment but do not explicitly define the origin of the survival estimates.",
  risk: "The risk groups were small and defined by baseline characteristics. These estimates cannot show whether treatment worked differently by risk.",
  qol: "Higher scores indicate better quality of life. The study compared multiple domains before and after therapy, with no separate group receiving radiation alone.",
  jTime: "This follow-up updated survival. The authors did not explicitly define when the survival clock started. They included historical chemotherapy cohorts for illustration.",
  marker: "Only patients with assessable tumours contributed. The study cannot show whether PD-L1 status predicts a benefit from avelumab.",
  death: "These are counts at the cutoff. Cause of death was unknown for some patients, and stopping treatment because of death was recorded separately.",
  disposition: "Stopping a study drug and leaving the study were separate events. Some patients continued follow-up after stopping treatment.",
  subsequent: "Some people received several drugs or lines of therapy. The denominator includes everyone treated in this cohort.",
  salvage: "Later regimens varied. Only people who received another treatment contributed, and some responses were missing or unevaluable.",
};

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const thyroid = addition([
  { id: "p68-roar-atc", n: 36, trial: "roar", description: "ROAR, NCT02034110, anaplastic thyroid cancer cohort including expansion" },
  { id: "p68-atc-central", n: 33, trial: "roar", containedIn: "p68-roar-atc", description: "Central confirmation of BRAF V600E" },
  { id: "p68-atc-responders", n: 20, trial: "roar", containedIn: "p68-atc-central", description: "Investigator-confirmed responders, all with central confirmation of BRAF V600E" },
]);

const brain = addition([
  { id: "p68-dipg", n: 9, description: "NTR2391, EudraCT 2009-016080-11, children with untreated diffuse intrinsic pontine glioma" },
  { id: "p68-dipg-intermediate", n: 4, containedIn: "p68-dipg", description: "Intermediate risk at diagnosis" },
  { id: "p68-dipg-high", n: 5, containedIn: "p68-dipg", description: "High risk at diagnosis" },
]);

const merkel = addition([
  { id: "p73-a-ongoing", description: "Individual with ongoing response", containedIn: "csccm-jav-a", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-a-retreated", description: "Individual with response before restarting avelumab", containedIn: "csccm-jav-a", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-post-carboplatin-etoposide", description: "first subsequent treatment with Carboplatin + etoposide", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 14 },
  { id: "p73-b-post-avelumab", description: "first subsequent treatment with Avelumab", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 10 },
  { id: "p73-b-post-pembrolizumab", description: "first subsequent treatment with Pembrolizumab", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 6 },
  { id: "p73-b-post-cisplatin-etoposide", description: "first subsequent treatment with Cisplatin + etoposide", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 4 },
  { id: "p73-b-post-carboplatin", description: "first subsequent treatment with Carboplatin", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 2 },
  { id: "p73-b-post-etoposide", description: "first subsequent treatment with Etoposide", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 2 },
  { id: "p73-b-post-ipilimumab", description: "first subsequent treatment with Ipilimumab", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 2 },
  { id: "p73-b-post-nivolumab-ipilimumab", description: "first subsequent treatment with Nivolumab + ipilimumab", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 2 },
  { id: "p73-b-post-alrn-6924", description: "first subsequent treatment with ALRN-6924", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-post-carboplatin-paclitaxel", description: "first subsequent treatment with Carboplatin + paclitaxel", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-post-folfox", description: "first subsequent treatment with FOLFOX", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-post-pegylated-liposomal-doxorubicin-hydrochloride", description: "first subsequent treatment with Pegylated liposomal doxorubicin hydrochloride", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-post-paclitaxel", description: "first subsequent treatment with Paclitaxel", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-post-sabatolimab", description: "first subsequent treatment with Sabatolimab", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-post-pd", description: "patients who stopped avelumab for progression and received further therapy", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 32 },
  { id: "p73-b-post-rt", description: "patients also receiving radiotherapy before or during the next regimen", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 12 },
  { id: "p73-b-next-chemotherapy-rt", description: "chemotherapy as the first subsequent treatment with prior or concurrent radiotherapy", containedIn: "p73-b-post-rt", trial: "javelin-merkel-200" },
  { id: "p73-b-next-immunotherapy-rt", description: "immunotherapy as the first subsequent treatment with prior or concurrent radiotherapy", containedIn: "p73-b-post-rt", trial: "javelin-merkel-200" },
  { id: "p73-b-next-chemotherapy", description: "chemotherapy as the first subsequent treatment", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 26 },
  { id: "p73-b-next-immunotherapy", description: "immunotherapy as the first subsequent treatment", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 20 },
  { id: "p73-b-commercial", description: "Received subsequent commercial avelumab in any line", containedIn: "p68-jb-next", trial: "javelin-merkel-200", n: 14 },
  { id: "p73-b-commercial-responders", description: "with subsequent avelumab after initial response", containedIn: "p73-b-commercial", trial: "javelin-merkel-200", n: 7 },
  { id: "p73-b-commercial-progression", description: "with subsequent avelumab after initial progression", containedIn: "p73-b-commercial", trial: "javelin-merkel-200", n: 6 },
  { id: "p73-b-commercial-unevaluable", description: "with subsequent avelumab after an unevaluable response", containedIn: "p73-b-commercial", trial: "javelin-merkel-200", n: 1 },
  { id: "p73-b-ongoing", description: "Part B still on study treatment at cut-off", containedIn: "csccm-jav-b", trial: "javelin-merkel-200", n: 7 },
  { id: "p68-ja-assayed", containedIn: "csccm-jav-a", trial: "javelin-merkel-200", description: "Part A with assessable tumour PD-L1 expression" },
  { id: "p68-ja-pd-pos", n: 57, containedIn: "p68-ja-assayed", trial: "javelin-merkel-200", description: "Part A, PD-L1-positive tumours" },
  { id: "p68-ja-pd-neg", n: 16, containedIn: "p68-ja-assayed", trial: "javelin-merkel-200", description: "Part A, PD-L1-negative tumours" },
  { id: "p68-jb-next", n: 48, containedIn: "csccm-jav-b", trial: "javelin-merkel-200", description: "Part B, received further systemic therapy after avelumab" },
]);

const additions: Record<string, SliceAddition> = {
  "thyroid-treatment": thyroid,
  "glioblastoma-mgmt": brain,
  "cutaneous-scc-merkel": merkel,
};

const studies: Record<string, [SliceAddition, Situation, ResultBindingInput["intervention"]]> = {
  "35026411": [thyroid, { cancer: "anaplastic-thyroid-cancer" }, ["dabrafenib", "trametinib"]],
  "28748343": [brain, { cancer: "dipg-dmg" }, ["gemcitabine", { kind: "radiotherapy", id: "focal-radiotherapy" }]],
  "34715570": [merkel, afterChemo, ["avelumab"]],
  "38744102": [merkel, metastaticFirst, ["avelumab"]],
};

const readings: Record<string, [Endpoint, string, keyof typeof limits]> = {
  "p68-a-stop-response": ["treatment-discontinuation", "In JAVELIN Merkel for metastatic Merkel cell cancer after chemotherapy, 5 of 88 patients stopped avelumab under the protocol after a sustained complete response.", "disposition"],
  "p68-atc-investigator-orr": ["objective-response", "Investigators confirmed a response in 20 of 36 patients in the full ROAR thyroid cohort (95% CI 38.1% to 72.1%).", "recist"],
  "p68-atc-investigator-cr": ["complete-response", "Investigators recorded a complete response in 3 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-investigator-pr": ["objective-response", "Investigators recorded a partial response in 17 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-investigator-sd": ["clinical-progression", "Investigators recorded stable disease in 11 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-investigator-pd": ["clinical-progression", "Investigators recorded progressive disease in 4 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-investigator-na": ["objective-response", "Investigators recorded an unassessable response in 1 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-investigator-central-orr": ["objective-response", "Investigators confirmed a response in 20 of 33 patients with central confirmation of BRAF V600E in ROAR (95% CI 42.1% to 77.1%).", "mutation"],
  "p68-atc-investigator-central-cr": ["complete-response", "Investigators recorded a complete response in 3 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-investigator-central-pr": ["objective-response", "Investigators recorded a partial response in 17 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-investigator-central-sd": ["clinical-progression", "Investigators recorded stable disease in 8 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-investigator-central-pd": ["clinical-progression", "Investigators recorded progressive disease in 4 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-investigator-central-na": ["objective-response", "Investigators recorded an unassessable response in 1 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-independent-orr": ["objective-response", "Independent reviewers confirmed a response in 19 of 36 patients in the full ROAR thyroid cohort (95% CI 35.5% to 69.6%).", "recist"],
  "p68-atc-independent-cr": ["complete-response", "Independent reviewers recorded a complete response in 2 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-independent-pr": ["objective-response", "Independent reviewers recorded a partial response in 17 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-independent-sd": ["clinical-progression", "Independent reviewers recorded stable disease in 8 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-independent-pd": ["clinical-progression", "Independent reviewers recorded progressive disease in 8 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-independent-na": ["objective-response", "Independent reviewers recorded an unassessable response in 1 of 36 patients in the full ROAR thyroid cohort.", "recist"],
  "p68-atc-independent-central-orr": ["objective-response", "Independent reviewers confirmed a response in 19 of 33 patients with central confirmation of BRAF V600E in ROAR (95% CI 39.2% to 74.5%).", "mutation"],
  "p68-atc-independent-central-cr": ["complete-response", "Independent reviewers recorded a complete response in 2 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-independent-central-pr": ["objective-response", "Independent reviewers recorded a partial response in 17 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-independent-central-sd": ["clinical-progression", "Independent reviewers recorded stable disease in 6 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-independent-central-pd": ["clinical-progression", "Independent reviewers recorded progressive disease in 7 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-independent-central-na": ["objective-response", "Independent reviewers recorded an unassessable response in 1 of 33 patients with central confirmation of BRAF V600E in ROAR.", "mutation"],
  "p68-atc-dor-median": ["objective-response", "In the ROAR thyroid cohort, median duration of response was 14.4 months (95% CI 7.4 to 43.6).", "responders"],
  "p68-atc-dor-12": ["objective-response", "Among ROAR thyroid responders, the estimated proportion still responding at 12 months was 50%.", "responders"],
  "p68-atc-dor-24": ["objective-response", "Among ROAR thyroid responders, the estimated proportion still responding at 24 months was 43.7%.", "responders"],
  "p68-atc-pfs-median": ["progression-free-survival", "In the ROAR thyroid cohort, median progression-free survival by investigator assessment was 6.7 months (95% CI 4.7 to 13.8).", "clock"],
  "p68-atc-pfs-independent-median": ["progression-free-survival", "In the ROAR thyroid cohort, median progression-free survival by independent review was 5.5 months (95% CI 3.7 to 12.9).", "clock"],
  "p68-atc-pfs-12": ["progression-free-survival", "In the ROAR thyroid cohort, progression-free survival by investigator assessment at 12 months was 43.2% (95% CI 26.6% to 58.8%).", "clock"],
  "p68-atc-pfs-24": ["progression-free-survival", "In the ROAR thyroid cohort, progression-free survival by investigator assessment at 24 months was 27% (95% CI 13.2% to 42.9%).", "clock"],
  "p68-atc-os-median": ["overall-survival", "In the ROAR thyroid cohort, median overall survival was 14.5 months (95% CI 6.8 to 23.2).", "clock"],
  "p68-atc-os-12": ["overall-survival", "In the ROAR thyroid cohort, overall survival at 12 months was 51.7% (95% CI 33.6% to 67.1%).", "clock"],
  "p68-atc-os-24": ["overall-survival", "In the ROAR thyroid cohort, overall survival at 24 months was 31.5% (95% CI 16.3% to 47.9%).", "clock"],
  "p68-atc-events": ["progression-free-survival", "By the ROAR cutoff, 27 of 36 patients in the thyroid cohort had progressed or died.", "clock"],
  "p68-atc-progression": ["clinical-progression", "By the ROAR cutoff, 21 of 36 patients in the thyroid cohort had documented progression.", "clock"],
  "p68-atc-death-first": ["overall-survival", "By the ROAR cutoff, 6 of 36 patients in the thyroid cohort died before documented progression.", "clock"],
  "p68-atc-deaths": ["overall-survival", "By the ROAR cutoff, 24 of 36 patients in the thyroid cohort had died.", "clock"],
  "p68-atc-atc-deaths": ["disease-specific-survival", "By the ROAR cutoff, 20 of 36 patients in the thyroid cohort died of anaplastic thyroid cancer.", "clock"],
  "p68-atc-any": ["adverse-event", "In the ROAR thyroid cohort, 36 of 36 patients had an adverse event.", "atcSafety"],
  "p68-atc-related": ["adverse-event", "In the ROAR thyroid cohort, 27 of 36 patients had an event attributed to treatment.", "atcSafety"],
  "p68-atc-stop": ["treatment-discontinuation", "In the ROAR thyroid cohort, 6 of 36 patients stopped a study drug because of an adverse event.", "atcSafety"],
  "p68-atc-reduce": ["adverse-event", "In the ROAR thyroid cohort, 17 of 36 patients had a dose reduction because of an adverse event.", "atcSafety"],
  "p68-atc-interrupt": ["adverse-event", "In the ROAR thyroid cohort, 18 of 36 patients had treatment interrupted because of an adverse event.", "atcSafety"],
  "p68-atc-serious": ["adverse-event", "In the ROAR thyroid cohort, 20 of 36 patients had a serious adverse event.", "atcSafety"],
  "p68-atc-serious-related": ["adverse-event", "In the ROAR thyroid cohort, 7 of 36 patients had a serious event attributed to treatment.", "atcSafety"],
  "p68-atc-fatal": ["adverse-event", "In the ROAR thyroid cohort, 3 of 36 patients had a fatal serious adverse event.", "atcSafety"],
  "p68-atc-fatal-related": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had a fatal serious event attributed to treatment.", "atcSafety"],
  "p68-atc-any-severe": ["adverse-event", "In the ROAR thyroid cohort, 21 of 36 patients had an adverse event of grade 3 or 4.", "grades"],
  "p68-atc-pyrexia-all": ["adverse-event", "In the ROAR thyroid cohort, 17 of 36 patients had fever of any grade.", "grades"],
  "p68-atc-pyrexia-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 fever.", "grades"],
  "p68-atc-anemia-all": ["adverse-event", "In the ROAR thyroid cohort, 13 of 36 patients had anaemia of any grade.", "grades"],
  "p68-atc-anemia-severe": ["adverse-event", "In the ROAR thyroid cohort, 7 of 36 patients had grade 3 or 4 anaemia.", "grades"],
  "p68-atc-decreased-appetite-all": ["adverse-event", "In the ROAR thyroid cohort, 12 of 36 patients had decreased appetite of any grade.", "grades"],
  "p68-atc-decreased-appetite-severe": ["adverse-event", "In the ROAR thyroid cohort, 1 of 36 patients had grade 3 or 4 decreased appetite.", "grades"],
  "p68-atc-fatigue-all": ["adverse-event", "In the ROAR thyroid cohort, 12 of 36 patients had fatigue of any grade.", "grades"],
  "p68-atc-fatigue-severe": ["adverse-event", "In the ROAR thyroid cohort, 3 of 36 patients had grade 3 or 4 fatigue.", "grades"],
  "p68-atc-nausea-all": ["adverse-event", "In the ROAR thyroid cohort, 12 of 36 patients had nausea of any grade.", "grades"],
  "p68-atc-nausea-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 nausea.", "grades"],
  "p68-atc-rash-all": ["adverse-event", "In the ROAR thyroid cohort, 10 of 36 patients had rash of any grade.", "grades"],
  "p68-atc-rash-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 rash.", "grades"],
  "p68-atc-dyspnea-all": ["adverse-event", "In the ROAR thyroid cohort, 9 of 36 patients had breathlessness of any grade.", "grades"],
  "p68-atc-dyspnea-severe": ["adverse-event", "In the ROAR thyroid cohort, 1 of 36 patients had grade 3 or 4 breathlessness.", "grades"],
  "p68-atc-pneumonia-all": ["adverse-event", "In the ROAR thyroid cohort, 9 of 36 patients had pneumonia of any grade.", "grades"],
  "p68-atc-pneumonia-severe": ["adverse-event", "In the ROAR thyroid cohort, 7 of 36 patients had grade 3 or 4 pneumonia.", "grades"],
  "p68-atc-chills-all": ["adverse-event", "In the ROAR thyroid cohort, 8 of 36 patients had chills of any grade.", "grades"],
  "p68-atc-chills-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 chills.", "grades"],
  "p68-atc-constipation-all": ["adverse-event", "In the ROAR thyroid cohort, 8 of 36 patients had constipation of any grade.", "grades"],
  "p68-atc-constipation-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 constipation.", "grades"],
  "p68-atc-dizziness-all": ["adverse-event", "In the ROAR thyroid cohort, 8 of 36 patients had dizziness of any grade.", "grades"],
  "p68-atc-dizziness-severe": ["adverse-event", "In the ROAR thyroid cohort, 1 of 36 patients had grade 3 or 4 dizziness.", "grades"],
  "p68-atc-hyponatremia-all": ["adverse-event", "In the ROAR thyroid cohort, 8 of 36 patients had low blood sodium of any grade.", "grades"],
  "p68-atc-hyponatremia-severe": ["adverse-event", "In the ROAR thyroid cohort, 6 of 36 patients had grade 3 or 4 low blood sodium.", "grades"],
  "p68-atc-diarrhea-all": ["adverse-event", "In the ROAR thyroid cohort, 7 of 36 patients had diarrhoea of any grade.", "grades"],
  "p68-atc-diarrhea-severe": ["adverse-event", "In the ROAR thyroid cohort, 1 of 36 patients had grade 3 or 4 diarrhoea.", "grades"],
  "p68-atc-headache-all": ["adverse-event", "In the ROAR thyroid cohort, 7 of 36 patients had headache of any grade.", "grades"],
  "p68-atc-headache-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 headache.", "grades"],
  "p68-atc-hypoalbuminemia-all": ["adverse-event", "In the ROAR thyroid cohort, 7 of 36 patients had low blood albumin of any grade.", "grades"],
  "p68-atc-hypoalbuminemia-severe": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had grade 3 or 4 low blood albumin.", "grades"],
  "p68-atc-blood-ap-increased-all": ["adverse-event", "In the ROAR thyroid cohort, 6 of 36 patients had raised blood alkaline phosphatase of any grade.", "grades"],
  "p68-atc-blood-ap-increased-severe": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had grade 3 or 4 raised blood alkaline phosphatase.", "grades"],
  "p68-atc-dysphagia-all": ["adverse-event", "In the ROAR thyroid cohort, 6 of 36 patients had difficulty swallowing of any grade.", "grades"],
  "p68-atc-dysphagia-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 difficulty swallowing.", "grades"],
  "p68-atc-hypotension-all": ["adverse-event", "In the ROAR thyroid cohort, 6 of 36 patients had low blood pressure of any grade.", "grades"],
  "p68-atc-hypotension-severe": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had grade 3 or 4 low blood pressure.", "grades"],
  "p68-atc-vomiting-all": ["adverse-event", "In the ROAR thyroid cohort, 6 of 36 patients had vomiting of any grade.", "grades"],
  "p68-atc-vomiting-severe": ["adverse-event", "In the ROAR thyroid cohort, 0 of 36 patients had grade 3 or 4 vomiting.", "grades"],
  "p68-atc-progression-stop": ["treatment-discontinuation", "At the ROAR cutoff, 22 of 36 patients in the thyroid cohort stopped treatment because of progression.", "disposition"],
  "p68-atc-withdrawal-stop": ["treatment-discontinuation", "At the ROAR cutoff, 6 of 36 patients in the thyroid cohort stopped treatment at their own request.", "disposition"],
  "p68-atc-ongoing": ["treatment-received", "At the ROAR cutoff, 2 of 36 patients in the thyroid cohort were still taking study treatment.", "disposition"],
  "p68-atc-lost": ["treatment-received", "At the ROAR cutoff, 1 of 36 patients in the thyroid cohort was lost to follow-up.", "disposition"],
  "p68-atc-fever-reduce": ["adverse-event", "Fever led to a dose reduction for 6 of 36 patients in the ROAR thyroid cohort.", "atcSafety"],
  "p68-atc-fever-interrupt": ["adverse-event", "Fever led to a dose interruption for 5 of 36 patients in the ROAR thyroid cohort.", "atcSafety"],
  "p68-atc-serious-pneumonia": ["adverse-event", "In the ROAR thyroid cohort, 8 of 36 patients had pneumonia recorded as a serious adverse event.", "atcSafety"],
  "p68-atc-serious-effusion": ["adverse-event", "In the ROAR thyroid cohort, 3 of 36 patients had pleural effusion recorded as a serious adverse event.", "atcSafety"],
  "p68-atc-serious-uti": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had a urinary tract infection recorded as a serious adverse event.", "atcSafety"],
  "p68-atc-serious-kidney": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had acute kidney injury recorded as a serious adverse event.", "atcSafety"],
  "p68-atc-serious-neutrophils": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had a decreased neutrophil count recorded as a serious adverse event.", "atcSafety"],
  "p68-atc-serious-haematochezia": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had blood in the stool recorded as a serious adverse event.", "atcSafety"],
  "p68-atc-serious-white-cells": ["adverse-event", "In the ROAR thyroid cohort, 2 of 36 patients had a low white blood cell count recorded as a serious adverse event.", "atcSafety"],
  "p68-atc-dabrafenib-reduction": ["treatment-received", "In the ROAR thyroid cohort, 28 of 36 patients had at least one dose reduction of dabrafenib.", "dose"],
  "p68-atc-dabrafenib-interruption": ["treatment-received", "In the ROAR thyroid cohort, 28 of 36 patients had at least one dose interruption of dabrafenib.", "dose"],
  "p68-atc-trametinib-reduction": ["treatment-received", "In the ROAR thyroid cohort, 11 of 36 patients had at least one dose reduction of trametinib.", "dose"],
  "p68-atc-trametinib-interruption": ["treatment-received", "In the ROAR thyroid cohort, 27 of 36 patients had at least one dose interruption of trametinib.", "dose"],
  "p68-dipg-dlt-free": ["adverse-event", "All 9 children in the DIPG trial received gemcitabine and radiotherapy without dose-limiting toxicity.", "lab"],
  "p68-dipg-liver": ["adverse-event", "During gemcitabine and radiotherapy for DIPG, 2 of 9 children had grade 3 liver abnormalities on blood tests.", "lab"],
  "p68-dipg-neutropenia": ["adverse-event", "During gemcitabine and radiotherapy for DIPG, 2 of 9 children had grade 2 or 3 neutropenia.", "lab"],
  "p68-dipg-nausea": ["adverse-event", "During gemcitabine and radiotherapy for DIPG, 9 of 9 children had grade 2 nausea and vomiting.", "lab"],
  "p68-dipg-hair": ["adverse-event", "During gemcitabine and radiotherapy for DIPG, 9 of 9 children lost hair in the area that received radiation.", "lab"],
  "p68-dipg-taste": ["adverse-event", "During gemcitabine and radiotherapy for DIPG, 5 of 9 children reported a stronger sense of smell and a change in taste.", "lab"],
  "p68-dipg-symptoms": ["persistent-symptoms", "During gemcitabine and radiotherapy for DIPG, symptoms improved in all 9 children.", "symptoms"],
  "p68-dipg-ambiguous": ["clinical-progression", "In the DIPG trial, 4 of 9 children had scans that could have shown pseudoprogression. Follow-up confirmed progression in those children.", "scan"],
  "p68-dipg-metastases": ["distant-metastasis", "At the scheduled scan after DIPG treatment, 2 of 9 enrolled children had progression on the basis of metastases.", "scan"],
  "p68-dipg-pfs-all": ["progression-free-survival", "In the DIPG trial, median progression-free survival was 4.8 months among all 9 children.", "dipgTime"],
  "p68-dipg-os-all": ["overall-survival", "In the DIPG trial, median overall survival was 8.7 months among all 9 children.", "dipgTime"],
  "p68-dipg-pfs-intermediate": ["progression-free-survival", "In the DIPG trial, median progression-free survival was 6.4 months among 4 children classified as intermediate risk.", "risk"],
  "p68-dipg-os-intermediate": ["overall-survival", "In the DIPG trial, median overall survival was 12.4 months among 4 children classified as intermediate risk.", "risk"],
  "p68-dipg-pfs-high": ["progression-free-survival", "In the DIPG trial, median progression-free survival was 4.5 months among 5 children classified as high risk.", "risk"],
  "p68-dipg-os-high": ["overall-survival", "In the DIPG trial, median overall survival was 8.1 months among 5 children classified as high risk.", "risk"],
  "p68-dipg-qol-generic": ["quality-of-life", "In the DIPG trial, the median child-reported score for general quality of life was 82.61 at baseline and 84.78 at week 19 (P = 0.715).", "qol"],
  "p68-dipg-qol-generic-parent": ["quality-of-life", "In the DIPG trial, the median parent-reported score for general quality of life was 44.57 at baseline and 48.91 at week 19 (P = 0.144).", "qol"],
  "p68-dipg-qol-fatigue": ["quality-of-life", "In the DIPG trial, the median child-reported score for fatigue was 81.94 at baseline and 81.94 at week 19 (P = 0.5).", "qol"],
  "p68-dipg-qol-fatigue-parent": ["quality-of-life", "In the DIPG trial, the median parent-reported score for fatigue was 81.94 at baseline and 86.11 at week 19 (P = 0.08).", "qol"],
  "p68-dipg-qol-nausea": ["quality-of-life", "In the DIPG trial, the median child-reported score for nausea was 100 at baseline and 80 at week 19 (P = 0.042).", "qol"],
  "p68-dipg-qol-fear": ["quality-of-life", "In the DIPG trial, the median child-reported score for fear of procedures was 100 at baseline and 16.67 at week 19 (P = 0.042).", "qol"],
  "p68-dipg-qol-cancer": ["quality-of-life", "In the DIPG trial, the median child-reported score on the cancer module was 100 at baseline and 77.78 at week 19 (P = 0.042).", "qol"],
  "p68-dipg-qol-nausea-parent": ["quality-of-life", "In the DIPG trial, the median parent-reported score for nausea was 95 at baseline and 65 at week 19 (P = 0.104).", "qol"],
  "p68-dipg-qol-cancer-parent": ["quality-of-life", "In the DIPG trial, the median parent-reported score on the cancer module was 94.23 at baseline and 72.22 at week 19 (P = 0.043).", "qol"],
  "p68-ja-os-3": ["overall-survival", "In JAVELIN Merkel after chemotherapy, estimated survival at 3 years was 32% (95% CI 23% to 42%).", "jTime"],
  "p68-ja-os-4": ["overall-survival", "In JAVELIN Merkel after chemotherapy, estimated survival at 4 years was 30% (95% CI 20% to 40%).", "jTime"],
  "p68-ja-pd-pos-os": ["overall-survival", "Among 57 patients with PD-L1-positive tumours given avelumab after chemotherapy, median survival was 12.9 months.", "marker"],
  "p68-ja-pd-pos-os-4": ["overall-survival", "Among 57 patients with PD-L1-positive tumours given avelumab after chemotherapy, estimated survival at 4 years was 32% (95% CI 20% to 45%).", "marker"],
  "p68-ja-pd-pos-os-5": ["overall-survival", "Among 57 patients with PD-L1-positive tumours given avelumab after chemotherapy, estimated survival at 5 years was 28% (95% CI 17% to 40%).", "marker"],
  "p68-ja-pd-neg-os": ["overall-survival", "Among 16 patients with PD-L1-negative tumours given avelumab after chemotherapy, median survival was 7.3 months.", "marker"],
  "p68-ja-pd-neg-os-4": ["overall-survival", "Among 16 patients with PD-L1-negative tumours given avelumab after chemotherapy, estimated survival at 4 years was 25% (95% CI 8% to 47%).", "marker"],
  "p68-ja-pd-neg-os-5": ["overall-survival", "Among 16 patients with PD-L1-negative tumours given avelumab after chemotherapy, estimated survival at 5 years was 19% (95% CI 5% to 40%).", "marker"],
  "p68-ja-pd-hr": ["overall-survival", "Among patients given avelumab after chemotherapy, the hazard ratio for death with PD-L1-positive versus PD-L1-negative tumours was 0.67 (95% CI 0.36 to 1.25).", "marker"],
  "p68-ja-died": ["overall-survival", "In JAVELIN Merkel after chemotherapy, 63 of 88 patients died by the cutoff.", "death"],
  "p68-ja-progression-death": ["disease-specific-survival", "In JAVELIN Merkel after chemotherapy, 49 of 88 patients died from disease progression by the cutoff.", "death"],
  "p68-ja-unknown-death": ["overall-survival", "In JAVELIN Merkel after chemotherapy, 9 of 88 patients died of unknown causes by the cutoff.", "death"],
  "p68-ja-unrelated-death": ["adverse-event", "In JAVELIN Merkel after chemotherapy, 3 of 88 patients died from adverse events judged unrelated to avelumab and investigators reported no treatment-related deaths.", "death"],
  "p68-ja-other-death": ["overall-survival", "In JAVELIN Merkel after chemotherapy, 2 of 88 patients died from other reported causes by the cutoff.", "death"],
  "p68-ja-ongoing": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 1 of 88 patients remained on study treatment.", "disposition"],
  "p68-ja-off": ["treatment-discontinuation", "In JAVELIN Merkel after chemotherapy, 87 of 88 patients had stopped study treatment.", "disposition"],
  "p68-ja-ae-stop": ["treatment-discontinuation", "In JAVELIN Merkel after chemotherapy, 11 of 88 patients stopped avelumab because of an adverse event.", "disposition"],
  "p68-ja-pd-stop": ["treatment-discontinuation", "In JAVELIN Merkel after chemotherapy, 45 of 88 patients stopped avelumab because of progression.", "disposition"],
  "p68-ja-death-stop": ["treatment-discontinuation", "In JAVELIN Merkel after chemotherapy, 10 of 88 patients had death recorded as the reason for stopping treatment.", "disposition"],
  "p68-ja-withdrawal": ["treatment-discontinuation", "In JAVELIN Merkel after chemotherapy, 9 of 88 patients stopped treatment after withdrawing consent.", "disposition"],
  "p68-ja-follow": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 19 of 88 patients had stopped treatment but remained in follow-up.", "disposition"],
  "p68-ja-restarted": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 1 of 88 patients restarted study treatment with avelumab.", "disposition"],
  "p68-ja-lost": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 3 of 88 patients were lost to study follow-up.", "disposition"],
  "p68-ja-next-any": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 26 of 88 patients received subsequent anticancer therapy after stopping study treatment.", "subsequent"],
  "p68-ja-next-avelumab": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 4 of 88 patients received avelumab after stopping study treatment.", "subsequent"],
  "p68-ja-next-carbo": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 4 of 88 patients received carboplatin plus etoposide after stopping study treatment.", "subsequent"],
  "p68-ja-next-pembro": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 4 of 88 patients received pembrolizumab after stopping study treatment.", "subsequent"],
  "p68-ja-next-everolimus": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 3 of 88 patients received everolimus after stopping study treatment.", "subsequent"],
  "p68-ja-next-nivo": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 3 of 88 patients received nivolumab after stopping study treatment.", "subsequent"],
  "p68-ja-next-pazopanib": ["treatment-received", "In JAVELIN Merkel after chemotherapy, 3 of 88 patients received pazopanib after stopping study treatment.", "subsequent"],
  "p68-jb-os-2": ["overall-survival", "In first-line JAVELIN Merkel, estimated survival at 2 years was 49% (95% CI 40% to 58%).", "jTime"],
  "p68-jb-os-3": ["overall-survival", "In first-line JAVELIN Merkel, estimated survival at 3 years was 44% (95% CI 34% to 53%).", "jTime"],
  "p68-jb-pd-pos-os": ["overall-survival", "Among 21 patients with PD-L1-positive tumours given avelumab as first-line treatment, median survival was 38.7 months.", "marker"],
  "p68-jb-pd-pos-os-3": ["overall-survival", "Among 21 patients with PD-L1-positive tumours given avelumab as first-line treatment, estimated survival at 3 years was 52% (95% CI 30% to 71%).", "marker"],
  "p68-jb-pd-pos-os-4": ["overall-survival", "Among 21 patients with PD-L1-positive tumours given avelumab as first-line treatment, estimated survival at 4 years was 48% (95% CI 26% to 67%).", "marker"],
  "p68-jb-pd-neg-os": ["overall-survival", "Among 87 patients with PD-L1-negative tumours given avelumab as first-line treatment, median survival was 16.1 months.", "marker"],
  "p68-jb-pd-neg-os-3": ["overall-survival", "Among 87 patients with PD-L1-negative tumours given avelumab as first-line treatment, estimated survival at 3 years was 42% (95% CI 31% to 52%).", "marker"],
  "p68-jb-pd-neg-os-4": ["overall-survival", "Among 87 patients with PD-L1-negative tumours given avelumab as first-line treatment, estimated survival at 4 years was 35% (95% CI 25% to 45%).", "marker"],
  "p68-jb-died": ["overall-survival", "In first-line JAVELIN Merkel, 72 of 116 patients died by the cutoff.", "death"],
  "p68-jb-progression-death": ["disease-specific-survival", "In first-line JAVELIN Merkel, 57 of 116 patients died from disease progression by the cutoff.", "death"],
  "p68-jb-unknown-death": ["overall-survival", "In first-line JAVELIN Merkel, 7 of 116 patients died of unknown causes by the cutoff.", "death"],
  "p68-jb-unrelated-death": ["adverse-event", "In first-line JAVELIN Merkel, 3 of 116 patients died from adverse events judged unrelated to avelumab and investigators reported no treatment-related deaths.", "death"],
  "p68-jb-other-death": ["overall-survival", "In first-line JAVELIN Merkel, 5 of 116 patients died from other reported causes by the cutoff.", "death"],
  "p68-jb-ongoing": ["treatment-received", "In first-line JAVELIN Merkel, 7 of 116 patients remained on study treatment.", "disposition"],
  "p68-jb-off": ["treatment-discontinuation", "In first-line JAVELIN Merkel, 109 of 116 patients had stopped study treatment.", "disposition"],
  "p68-jb-ae-stop": ["treatment-discontinuation", "In first-line JAVELIN Merkel, 27 of 116 patients stopped avelumab because of an adverse event.", "disposition"],
  "p68-jb-pd-stop": ["treatment-discontinuation", "In first-line JAVELIN Merkel, 54 of 116 patients stopped avelumab because of progression.", "disposition"],
  "p68-jb-death-stop": ["treatment-discontinuation", "In first-line JAVELIN Merkel, 5 of 116 patients had death recorded as the reason for stopping treatment.", "disposition"],
  "p68-jb-withdrawal": ["treatment-discontinuation", "In first-line JAVELIN Merkel, 6 of 116 patients stopped treatment after withdrawing consent.", "disposition"],
  "p68-jb-follow": ["treatment-received", "In first-line JAVELIN Merkel, 21 of 116 patients had stopped treatment but remained in follow-up.", "disposition"],
  "p68-jb-restarted": ["treatment-received", "In first-line JAVELIN Merkel, 2 of 116 patients restarted study treatment with avelumab.", "disposition"],
  "p68-jb-lost": ["treatment-received", "In first-line JAVELIN Merkel, 4 of 116 patients were lost to study follow-up.", "disposition"],
  "p68-jb-next-any": ["treatment-received", "In first-line JAVELIN Merkel, 48 of 116 patients received subsequent systemic anticancer therapy after stopping study treatment.", "subsequent"],
  "p68-jb-next-chemo": ["treatment-received", "In first-line JAVELIN Merkel, 31 of 116 patients received chemotherapy after stopping study treatment.", "subsequent"],
  "p68-jb-next-avelumab": ["treatment-received", "In first-line JAVELIN Merkel, 14 of 116 patients received avelumab after stopping study treatment.", "subsequent"],
  "p68-jb-next-pembro": ["treatment-received", "In first-line JAVELIN Merkel, 9 of 116 patients received pembrolizumab after stopping study treatment.", "subsequent"],
  "p68-jb-next-ipi": ["treatment-received", "In first-line JAVELIN Merkel, 6 of 116 patients received ipilimumab after stopping study treatment.", "subsequent"],
  "p68-jb-next-nivo": ["treatment-received", "In first-line JAVELIN Merkel, 4 of 116 patients received nivolumab after stopping study treatment.", "subsequent"],
  "p68-jb-next-etoposide": ["treatment-received", "In first-line JAVELIN Merkel, 24 of 116 patients received etoposide after stopping study treatment.", "subsequent"],
  "p68-jb-next-carboplatin": ["treatment-received", "In first-line JAVELIN Merkel, 22 of 116 patients received carboplatin after stopping study treatment.", "subsequent"],
  "p68-jb-next-doublet": ["treatment-received", "In first-line JAVELIN Merkel, 14 of 116 patients received carboplatin plus etoposide after stopping study treatment.", "subsequent"],
  "p68-jb-salvage-cr": ["complete-response", "Among 48 patients who received further therapy after first-line avelumab, 6 had a complete response on their first subsequent regimen.", "salvage"],
  "p68-jb-salvage-pr": ["objective-response", "Among 48 patients who received further therapy after first-line avelumab, 10 had a partial response on their first subsequent regimen.", "salvage"],
  "p68-jb-salvage-stable": ["clinical-progression", "Among 48 patients who received further therapy after first-line avelumab, 3 had stable disease on their first subsequent regimen.", "salvage"],
  "p68-jb-salvage-pd": ["clinical-progression", "Among 48 patients who received further therapy after first-line avelumab, 13 had progressive disease on their first subsequent regimen.", "salvage"],
  "p68-jb-salvage-missing": ["objective-response", "Among 48 patients who received further therapy after first-line avelumab, 16 had no reported or evaluable response on their first subsequent regimen.", "salvage"],
};

const updates = new Map<string, ClaimInput>();
for (const [pmid, rows] of Object.entries(results)) {
  const [target, situation, studyTreatment] = studies[pmid];
  for (const row of rows) {
    const result = row.id;
    // Individual response durations and post-study regimens are paper-level
    // observations. The trial's avelumab binding cannot describe those treatments.
    if (result.startsWith("p68-b-") || result === "p68-a-ongoing" || result === "p68-a-retreated") continue;
    const [endpoint, statement, limit] = readings[result];
    const intervention = limit === "salvage"
      ? [{ kind: "strategy" as const, id: "first-systemic-regimen-after-avelumab" }]
      : studyTreatment;
    const assay = limit === "marker"
      ? "Dako PD-L1 73-10 IHC, " + (row.cohort.endsWith("-pos") ? "at least 1% of tumour cells"
        : row.cohort.endsWith("-neg") ? "below 1% of tumour cells" : "positive versus negative at 1% of tumour cells")
      : undefined;
    const applicability: Record<string, string> = {};
    if ("subgroup" in row) applicability.subgroup = limits[limit];
    const markerComparison = row.kind === "relative-effect";
    const id = result + "-claim";
    const claim: ClaimInput = {
      id, statement, situation, intervention, comparator: [], assay,
      outcome: { endpoint, timeOrigin: "timeOrigin" in row && row.timeOrigin === "start-of-treatment" ? "start-of-treatment" : undefined },
      kind: markerComparison ? "prognosis" : row.endpointType === "safety" ? "safety" : "rate",
      evidence: [{ result, direction: "supports", inference: markerComparison ? "prognostic-association" : "single-arm", applicability }],
    };
    target.bindings.push({ result, population: situation, intervention, comparator: [], comparatorKind: "none", endpoint, assay });
    target.claims.push(claim);
    target.defeaters.push({
      id: result + "-no-control", target: { claim: id }, basis: { result }, kind: "undercutting", status: "open",
      statement: "There was no concurrent control group. " + limits[limit],
    });
    if ("supersedes" in row && row.supersedes) updates.set(row.supersedes, claim);
  }
}

// Part B re-estimated survival within the same two PD-L1 groups. Part A enrolled different people.
function includeFollowUp(claim: ClaimInput): ClaimInput {
  const prior = claim.evidence?.[0];
  const update = prior?.result ? updates.get(prior.result) : undefined;
  if (!prior || !update?.evidence?.[0]) return claim;
  return {
    ...claim,
    statement: "At the primary analysis, " + claim.statement[0].toLowerCase() + claim.statement.slice(1) +
      " " + update.statement.replace("median survival was", "updated median survival was"),
    evidence: [
      { ...prior, applicability: { ...prior.applicability, superseded: "The first estimate is historical. Longer follow-up updates the median in this same group." } },
      { ...update.evidence[0], overlapNote: "Both estimates describe the same patients in Part B." },
    ],
  };
}

export function appendPool68(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  const claims = extra === merkel ? (slice.claims as readonly ClaimInput[]).map(includeFollowUp) : slice.claims;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
