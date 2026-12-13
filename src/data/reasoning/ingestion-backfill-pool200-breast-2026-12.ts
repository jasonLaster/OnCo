import batch from "../paper-results-fulltext-pool200-breast-2026-12.json";
import { early } from "./breast-survivorship/situations";
import { definePool, type PoolDesign, type PoolReading } from "./ingestion-pool";
import { laterInactive, stable } from "./metastatic-her2/situations";

// Cached PMC JATS SHA-256 before parsing.
// PMC7458671 088252ff8a7f16bcb9f472bfd67781c52702326117a262c27655027664ac8218
// PMC5734609 06d89df9d2e27ba3e48a34ee0b09d1995cc1af07c0a412a2e4c8f1c08182c36d

const db: PoolDesign = {
  slice: "metastatic-her2", population: laterInactive, intervention: ["trastuzumab-deruxtecan"],
  comparatorKind: "none", regimen: "Trastuzumab deruxtecan at the recommended dose after trastuzumab emtansine",
};

// The year-five landmark is the scheduled end of endocrine therapy, irrespective of adherence.
// The two EBCTCG analyses overlap. Some women first entered a trial after diagnosis.
const initial: PoolDesign = {
  slice: "breast-survivorship", population: { ...early, hormoneReceptor: ["positive"] },
  comparatorKind: "none", regimen: "Five years of endocrine therapy planned at diagnosis",
};
const late: PoolDesign = {
  ...initial, regimen: "Event-free at the scheduled end of five years of endocrine therapy",
};
const n0: PoolDesign = { ...late, population: { ...late.population, axillaryNodes: ["none"] } };
const designs = {
  db, brain: { ...db, population: stable },
  positive: { ...db, population: { ...laterInactive, hormoneReceptor: ["positive"] } },
  negative: { ...db, population: { ...laterInactive, hormoneReceptor: ["negative"] } },
  initial, late, n0,
  n1: { ...late, population: { ...late.population, axillaryNodes: ["1-3"] } },
  n4: { ...late, population: { ...late.population, axillaryNodes: ["4-or-more"] } },
  low: { ...n0, population: { ...n0.population, histologicGrade: ["1"] } },
  moderate: { ...n0, population: { ...n0.population, histologicGrade: ["2"] } },
  high: { ...n0, population: { ...n0.population, histologicGrade: ["3"] } },
} satisfies Record<string, PoolDesign>;

const limits = {
  primary: "The primary analysis required progression during or after trastuzumab emtansine. The broader dose group also included patients outside that definition.",
  response: "Imaging showed how many tumours responded. It cannot establish how long a response lasted or whether treatment prolonged life.",
  control: "Disease control includes stable disease. Some tumours counted here did not shrink enough to qualify as a response.",
  benefit: "The definition includes stable disease lasting at least six months. The study did not measure symptom relief with this endpoint.",
  subgroup: "These prespecified groups can overlap. The report gives no interaction test showing that the benefit of treatment varies between them.",
  duration: "Only people whose cancer responded contribute to response duration. The article does not specify the exact starting date for this interval.",
  onset: "The first scan largely determined when a response could be detected. The report gives no precise starting date for this exploratory measure.",
  pfs: "This estimate includes progression or death. The upper confidence limit was not reached and the article does not specify the starting date.",
  brain: "This small group had treated, asymptomatic brain metastases. Progression anywhere counted, so this cannot measure control in the brain alone.",
  os: "Follow-up was still short and median survival had not been reached. The report does not state the exact starting date for survival.",
  events: "Investigators recorded events during treatment regardless of whether the drug caused them. A patient could have several different events.",
  change: "A patient could have more than one dose change. Interruptions, reductions and permanent stops can overlap.",
  lung: "An independent committee assessed lung disease. The study excluded people with current or suspected interstitial lung disease or pneumonitis.",
  early: "This analysis began at diagnosis and includes early events. Its risks cannot be applied directly to someone who has already remained free of cancer for five years.",
  mortality: "The authors estimated deaths due to breast cancer indirectly by subtracting deaths without recurrence from other causes. This outcome excludes other causes of death.",
  late: "These historical estimates apply to women free of recurrence and second cancers at the planned stop. Adherence varied and the analysis cannot measure the benefit of extending therapy.",
  nodes: "The highest group stopped at nine involved nodes. The risks describe women free of recurrence and second cancers at the planned stop, regardless of actual adherence.",
  grade: "This analysis required a known tumour grade and small node-negative disease. It cannot tell whether longer endocrine therapy would change risk.",
  event: "This combined outcome includes local or distant recurrence and a new cancer in the opposite breast. The distant recurrence risk alone was lower.",
};

const readings: PoolReading<keyof typeof designs, keyof typeof limits>[] = [
  ["db-progression", "db", "objective-response", "primary", "Among 180 patients whose cancer progressed during or after trastuzumab emtansine, 61.1% had a confirmed response to trastuzumab deruxtecan."],
  ["db-overall", "db", "objective-response", "response", "Independent reviewers confirmed a response in 60.9% of all 184 patients given the recommended dose of trastuzumab deruxtecan."],
  ["db-complete", "db", "complete-response", "response", "At the recommended dose, 6% of patients had a complete response on imaging."],
  ["db-partial", "db", "objective-response", "response", "At the recommended dose, 54.9% of patients had a partial response on imaging."],
  ["db-control", "db", "objective-response", "control", "Cancer shrank enough to count as a response or remained stable in 97.3% of patients."],
  ["db-benefit", "db", "objective-response", "benefit", "The study reported clinical benefit in 76.1% of patients, counting responses and prolonged stable disease."],
  ["db-pert", "db", "objective-response", "subgroup", "Among patients previously treated with pertuzumab, 78 of 121 responded to trastuzumab deruxtecan."],
  ["db-hrpos", "positive", "objective-response", "subgroup", "Among patients with hormone receptor-positive tumours, 56 of 97 responded to trastuzumab deruxtecan."],
  ["db-hrneg", "negative", "objective-response", "subgroup", "Among patients with hormone receptor-negative tumours, 55 of 83 responded to trastuzumab deruxtecan."],
  ["db-next", "db", "objective-response", "subgroup", "Among patients who received trastuzumab deruxtecan immediately after initial trastuzumab emtansine therapy, 36 of 56 responded."],
  ["db-duration", "db", "objective-response", "duration", "For patients who responded to trastuzumab deruxtecan, the response lasted a median of 14.8 months."],
  ["db-onset", "db", "objective-response", "onset", "The median time until a response was seen was 1.6 months, around the time of the first follow-up scan."],
  ["db-pfs", "db", "progression-free-survival", "pfs", "At the recommended dose of trastuzumab deruxtecan, median progression-free survival was 16.4 months."],
  ["db-brain", "brain", "progression-free-survival", "brain", "Among patients with treated brain metastases causing no symptoms, median progression-free survival was 18.1 months."],
  ["db-os", "db", "overall-survival", "os", "After a median follow-up of 11.1 months, the study had yet to reach median overall survival."],
  ["db-os-6", "db", "overall-survival", "os", "Estimated overall survival at 6 months was 93.9% with trastuzumab deruxtecan."],
  ["db-os-12", "db", "overall-survival", "os", "Estimated overall survival at 12 months was 86.2% with trastuzumab deruxtecan."],
  ["db-any", "db", "adverse-event", "events", "At the recommended dose, 99.5% of patients had an adverse event during treatment."],
  ["db-severe", "db", "adverse-event", "events", "The study reported grade 3 or higher adverse events in 57.1% of patients."],
  ["db-neutrophils", "db", "adverse-event", "events", "A grade 3 or higher drop in neutrophils occurred in 20.7% of patients."],
  ["db-anemia", "db", "adverse-event", "events", "Grade 3 or higher anaemia occurred in 8.7% of patients."],
  ["db-nausea", "db", "adverse-event", "events", "Grade 3 or higher nausea occurred in 7.6% of patients."],
  ["db-white", "db", "adverse-event", "events", "A grade 3 or higher drop in white blood cells occurred in 6.5% of patients."],
  ["db-lymph", "db", "adverse-event", "events", "A grade 3 or higher drop in lymphocytes occurred in 6.5% of patients."],
  ["db-fatigue", "db", "adverse-event", "events", "Grade 3 or higher fatigue occurred in 6% of patients."],
  ["db-febrile", "db", "adverse-event", "events", "Fever with a low neutrophil count occurred in 3 of 184 patients."],
  ["db-pause", "db", "adverse-event", "change", "Adverse events led 65 of 184 patients to pause trastuzumab deruxtecan."],
  ["db-reduce", "db", "adverse-event", "change", "Adverse events led to a lower dose of trastuzumab deruxtecan for 43 of 184 patients."],
  ["db-stop", "db", "treatment-discontinuation", "change", "Adverse events led 28 of 184 patients to stop trastuzumab deruxtecan."],
  ["db-ild", "db", "adverse-event", "lung", "Independent reviewers linked interstitial lung disease to trastuzumab deruxtecan in 25 of 184 patients."],
  ["db-ild-severe", "db", "adverse-event", "lung", "Grade 3 interstitial lung disease occurred in 0.5% of patients."],
  ["db-ild-fatal", "db", "adverse-event", "lung", "Independent reviewers attributed 4 deaths among 184 patients to interstitial lung disease."],

  ["pan-distant", "initial", "distant-metastasis", "early", "Over 20 years from diagnosis, distant recurrence risk was 22% with no involved nodes, 31% with one to three and 52% with four to nine."],
  ["pan-mortality", "initial", "breast-cancer-mortality", "mortality", "Over 20 years from diagnosis, the risk of death from breast cancer was 15% with no involved nodes, 28% with one to three and 49% with four to nine."],
  ["pan-n0", "n0", "distant-metastasis", "late", "For women with no involved nodes who were event-free at the planned end of endocrine therapy, distant recurrence risk over the next 15 years was 15%."],
  ["pan-n1", "n1", "distant-metastasis", "late", "With one to three involved nodes and no event by the planned end of endocrine therapy, distant recurrence risk over the next 15 years was 23%."],
  ["pan-n4", "n4", "distant-metastasis", "nodes", "With four to nine involved nodes and no event by the planned end of endocrine therapy, distant recurrence risk over the next 15 years was 38%."],
  ["pan-small", "n0", "distant-metastasis", "late", "For node-negative tumours up to 1 cm, distant recurrence risk in the 15 years after the planned end of endocrine therapy was 10%."],
  ["pan-t1c", "n0", "distant-metastasis", "late", "For node-negative tumours measuring 1.1 to 2 cm, distant recurrence risk in the 15 years after the planned end of endocrine therapy was 14%."],
  ["pan-t2a", "n0", "distant-metastasis", "late", "For node-negative tumours measuring 2.1 to 3 cm, distant recurrence risk in the 15 years after the planned end of endocrine therapy was 19%."],
  ["pan-t2b", "n0", "distant-metastasis", "late", "For node-negative tumours measuring 3.1 to 5 cm, distant recurrence risk in the 15 years after the planned end of endocrine therapy was 20%."],
  ["pan-low", "low", "distant-metastasis", "grade", "With low-grade T1N0 disease, distant recurrence risk in the 15 years after the planned end of endocrine therapy was 10%."],
  ["pan-moderate", "moderate", "distant-metastasis", "grade", "With moderate-grade T1N0 disease, distant recurrence risk in the 15 years after the planned end of endocrine therapy was 13%."],
  ["pan-high", "high", "distant-metastasis", "grade", "With high-grade T1N0 disease, distant recurrence risk in the 15 years after the planned end of endocrine therapy was 17%."],
  ["pan-tn", "late", "distant-metastasis", "late", "In the 15 years after the planned end of endocrine therapy, distant recurrence risk ranged from 13% for T1N0 disease to 41% for T2 disease with four to nine involved nodes."],
  ["pan-event", "low", "breast-cancer-free-interval", "event", "With low-grade T1N0 disease, the risk of any breast-cancer event in the 15 years after the planned end of endocrine therapy was 17%."],
];

export const pool200 = definePool({
  pool: 200, results: batch, prefix: "p200-", designs, limits, readings, complete: true,
  additions: {
    "metastatic-her2": { claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p200-db-all", n: 253, description: "DESTINY-Breast01 patients treated at any dose." },
      { id: "p200-db", n: 184, containedIn: "p200-db-all", description: "Patients who received the recommended dose across both parts of DESTINY-Breast01." },
      { id: "p200-db-progression", n: 180, containedIn: "p200-db", description: "Primary response population with progression during or after trastuzumab emtansine." },
      { id: "p200-db-duration", containedIn: "p200-db", description: "Patients who responded at the recommended dose." },
      { id: "p200-db-brain", n: 24, containedIn: "p200-db", description: "Patients with treated, asymptomatic brain metastases at entry." },
      { id: "p200-db-pert", n: 121, containedIn: "p200-db", description: "Patients previously treated with pertuzumab." },
      { id: "p200-db-hrpos", n: 97, containedIn: "p200-db", description: "Patients with hormone receptor-positive tumours." },
      { id: "p200-db-hrneg", n: 83, containedIn: "p200-db", description: "Patients with hormone receptor-negative tumours." },
      { id: "p200-db-next", n: 56, containedIn: "p200-db", description: "Patients given trastuzumab deruxtecan immediately after initial trastuzumab emtansine therapy." },
    ] },
    "breast-survivorship": { claims: [], bindings: [], defeaters: [], cohorts: [
      { id: "p200-pan-initial", n: 74194, description: "Women with early ER-positive breast cancer in the EBCTCG analysis starting at diagnosis." },
      { id: "p200-pan-late", n: 62923, overlapsWith: ["p200-pan-initial"], description: "Women followed without recurrence or second cancer at year five, including women who entered after diagnosis." },
      { id: "p200-pan-n0", n: 28847, containedIn: "p200-pan-late", description: "No involved nodes at diagnosis." },
      { id: "p200-pan-n1", n: 25292, containedIn: "p200-pan-late", description: "One to three involved nodes at diagnosis." },
      { id: "p200-pan-n4", n: 8784, containedIn: "p200-pan-late", description: "Four to nine involved nodes at diagnosis." },
      { id: "p200-pan-small", n: 5527, containedIn: "p200-pan-n0", description: "Node-negative tumours up to 1 cm." },
      { id: "p200-pan-t1c", n: 13875, containedIn: "p200-pan-n0", description: "Node-negative tumours measuring 1.1 to 2 cm." },
      { id: "p200-pan-t2a", n: 6700, containedIn: "p200-pan-n0", description: "Node-negative tumours measuring 2.1 to 3 cm." },
      { id: "p200-pan-t2b", n: 2745, containedIn: "p200-pan-n0", description: "Node-negative tumours measuring 3.1 to 5 cm." },
      { id: "p200-pan-low", n: 3524, containedIn: "p200-pan-n0", description: "Low-grade T1N0 disease." },
      { id: "p200-pan-moderate", n: 7363, containedIn: "p200-pan-n0", description: "Moderate-grade T1N0 disease." },
      { id: "p200-pan-high", n: 3054, containedIn: "p200-pan-n0", description: "High-grade T1N0 disease." },
    ] },
  },
  rules: {
    kind: r => r.groupBasis === "measured-characteristic" ? "prognosis" : r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "measured-characteristic" ? "prognostic-association" : "single-arm",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "The recommended dose had no concurrent control group. " },
  },
});
