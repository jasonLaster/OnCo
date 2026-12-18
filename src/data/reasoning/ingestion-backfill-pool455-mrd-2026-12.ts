import batch from "../paper-results-fulltext-pool455-mrd-2026-12.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

// Accuracy, analytical limits, discrimination, agreement, lead times and crude
// recurrence counts stay at paper level. None is a survival estimate.
const additions = {
  "colon-adjuvant": {
    cohorts: [
      { id: "p455-dd", description: "Widman, stage III colorectal cancer before surgery, paired plasma assays", n: 48 },
      { id: "p455-dd-neg", description: "Low tumour fraction and negative droplet digital PCR", n: 18, containedIn: "p455-dd" },
      { id: "p455-w-mss", description: "Widman, pooled microsatellite-stable HiSeq and NovaSeq colorectal cohorts", n: 28 },
      { id: "p455-w-crc", description: "Widman, stage III colorectal cancer after adjuvant chemotherapy", n: 15, containedIn: "p455-w-mss" },
      { id: "p455-w-crc-pos", description: "Positive MRD-EDGE test after chemotherapy", n: 9, containedIn: "p455-w-crc" },
      { id: "p455-w-crc-lead", description: "Confirmed recurrence after a positive test", n: 5, containedIn: "p455-w-crc-pos" },
      { id: "p455-w-hi", description: "Widman, colorectal cancer HiSeq reanalysis after surgery", n: 19 },
      { id: "p455-w-hi-mss", description: "Microsatellite-stable HiSeq cases", n: 13, containedIn: ["p455-w-hi", "p455-w-mss"] },
      { id: "p455-w-hi-msi", description: "HiSeq cases with microsatellite instability", n: 6, containedIn: "p455-w-hi" },
      { id: "p455-w-screen", description: "Widman, colorectal lesions found through screening", n: 30 },
      { id: "p455-w-pt1", description: "Screen-detected pT1 carcinomas", n: 10, containedIn: "p455-w-screen" },
      { id: "p455-w-ad", description: "Screen-detected adenomas", n: 20, containedIn: "p455-w-screen" },
      { id: "p455-l-crc", description: "Li, colorectal cancer treated with radical surgery", n: 32 },
      { id: "p455-l-crc-pre", description: "Preoperative plasma available", n: 26, containedIn: "p455-l-crc" },
      { id: "p455-l-crc-landmark", description: "Plasma taken within six weeks of surgery", n: 28, containedIn: "p455-l-crc" },
      { id: "p455-l-crc-pos", description: "AccuScan positive in a postoperative sample", n: 11, containedIn: "p455-l-crc" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "nsclc-resected": {
    cohorts: [
      { id: "p455-w-lung", description: "Widman, early non-small cell lung cancer on neoadjuvant durvalumab with or without stereotactic radiotherapy", n: 22 },
      { id: "p455-w-ns", description: "Resected patients with postoperative plasma", n: 14, containedIn: "p455-w-lung" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "tnbc-residual": {
    cohorts: [{ id: "p455-w-tn", description: "Widman, triple-negative breast cancer selected for recurrence after surgery and chemotherapy", n: 18 }],
    bindings: [], claims: [], defeaters: [],
  },
  "melanoma-io": {
    cohorts: [
      { id: "p455-w-mel", description: "Widman, conventional and adaptive immunotherapy cohorts in advanced melanoma", n: 37 },
      { id: "p455-w-adapt", description: "Adaptive dosing cohort", n: 26, containedIn: "p455-w-mel" },
      { id: "p455-w-mel-week", description: "Week three analysis after excluding undetectable baseline ctDNA", n: 34, containedIn: "p455-w-mel" },
      { id: "p455-w-mel-img", description: "Adaptive dosing cohort with week six imaging", n: 24, containedIn: "p455-w-adapt" },
      { id: "p455-w-mel-six", description: "Adaptive dosing cohort with baseline detection and week six plasma", n: 22, containedIn: "p455-w-adapt" },
      { id: "p455-l-mel", description: "Li, advanced melanoma immunotherapy monitoring cohort", n: 8 },
      { id: "p455-l-mel-pre", description: "Pretreatment plasma available", n: 6, containedIn: "p455-l-mel" },
    ], bindings: [], claims: [], defeaters: [],
  },
  "sclc-treatment": {
    cohorts: [{ id: "p455-w-sclc", description: "Widman, advanced small cell lung cancer with week three plasma trends on combination immunotherapy", n: 10 }],
    bindings: [], claims: [], defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      { id: "p455-l-escc", description: "Li, oesophageal squamous cell carcinoma treated with curative-intent surgery", n: 17 },
      { id: "p455-l-escc-pos", description: "Positive AccuScan within a week of surgery", n: 6, containedIn: "p455-l-escc" },
      { id: "p455-l-escc-neg", description: "Negative AccuScan within a week of surgery", n: 11, containedIn: "p455-l-escc" },
    ], bindings: [], claims: [], defeaters: [],
  },
} satisfies SliceAdditions;

const edge = { kind: "observation", id: "mrd-edge" } as const;
const accu = { kind: "observation", id: "accuscan" } as const;
const crc = { slice: "colon-adjuvant", population: { cancer: "colorectal" }, comparatorKind: "none" } as const;
const mel = { slice: "melanoma-io", population: { cancer: "melanoma" }, comparatorKind: "none" } as const;
const designs = {
  edgeCrc: { ...crc, intervention: [edge] },
  edgeStage: { ...crc, population: { cancer: "colorectal", clinicalStage: ["III"] }, intervention: [edge] },
  lung: { slice: "nsclc-resected", population: { cancer: "nsclc", phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"] }, intervention: [edge], comparatorKind: "none" },
  breast: { slice: "tnbc-residual", population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"] }, intervention: [edge], comparatorKind: "none" },
  edgeMel: { ...mel, intervention: [edge] },
  scan: { ...mel, intervention: [{ kind: "observation", id: "recist-response" }] },
  small: { slice: "sclc-treatment", population: { cancer: "sclc" }, intervention: [edge], comparatorKind: "none" },
  accuCrc: { ...crc, intervention: [accu] },
  accuPos: { ...crc, population: { cancer: "colorectal", ctdna: ["detected"] }, intervention: [accu] },
  accuMel: { ...mel, intervention: [accu] },
  oes: { slice: "oesophageal-treatment", population: { cancer: "esophageal", oesophagealHistology: ["squamous"] }, intervention: [accu], comparatorKind: "none" },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  paired: "Only samples negative by droplet digital PCR were counted here. The study did not establish whether these extra detections predict relapse.",
  crc: "Some people with positive tests had no recorded recurrence. Later recurrence and false positives remain possible.",
  hi: "This was a reanalysis of earlier samples. False positives in tumours with microsatellite instability affected the overall result.",
  stable: "The analysis selected microsatellite-stable tumours and reused patients from the same report.",
  lung: "Only people who had surgery and available plasma were included. Adjuvant treatment was still underway and could change the risk of recurrence.",
  breast: "Everyone in this cohort had a recurrence. It cannot tell us how often the test would be positive in people who stay free of cancer.",
  lesion: "The test needed tissue from the known lesion. This study cannot establish how well a screening blood test would work.",
  trend: "The analysis excluded people with undetectable tumour DNA before treatment. A fall in tumour DNA did not always mean a lasting response.",
  steroids: "The test compared all groups together. Steroid use depended on side effects and the study cannot separate their effects.",
  imaging: "This small analysis required available scans. It cannot rule out an association with survival.",
  small: "Only a small subset had measurements for this comparison. The paper gives no estimate of the size of the association in the caption.",
  pre: "These samples came from people already known to have cancer. Detection before treatment does not establish sensitivity for residual disease.",
  post: "The analysis was retrospective and the analysts knew the outcomes. Sampling times varied and a later sample could change the test result.",
  oes: "The cohort was small and the analysts knew the outcomes. Some people with negative tests later had a recurrence.",
};

export const pool455 = definePool({
  pool: 455, results: batch, additions, designs, limits,
  rules: {
    kind: (r) => r.endpointType === "biomarker" ? "rate" : "prognosis",
    inference: (r) => r.endpointType === "biomarker" || r.kind === "median-time-to-event" ? "observational-rate" : "prognostic-association",
    applicability: () => ({}),
    uncontrolled: { when: () => true, note: "No control group tested whether acting on the result improves outcomes." },
  },
  readings: [
    ["38877116-ddpcr-negative", "edgeStage", "ctdna-detection", "paired", "In Widman’s stage III colorectal cancer cohort, MRD-EDGE detected tumour DNA before surgery in 16 of 18 samples that were negative by droplet digital PCR."],
    ["38877116-crc-after-act", "edgeStage", "ctdna-detection", "crc", "In Widman’s stage III colorectal cancer cohort, MRD-EDGE detected tumour DNA in 9 of 15 people after surgery and adjuvant chemotherapy."],
    ["38877116-crc-dfs", "edgeStage", "disease-free-survival", "crc", "After surgery and adjuvant chemotherapy for stage III colorectal cancer in Widman’s study, disease-free survival was shorter with a positive MRD-EDGE test. Cancer returned in 5 of 9 people with a positive test and in none of the 6 with a negative test."],
    ["38877116-hiseq-dfs", "edgeCrc", "disease-free-survival", "hi", "In Widman’s HiSeq colorectal cancer cohort after surgery, the difference in disease-free survival between the 11 people with a positive MRD-EDGE test and the 8 with a negative test was not statistically significant (p = 0.0546)."],
    ["38877116-hiseq-mss", "edgeCrc", "disease-free-survival", "stable", "Among 13 people with microsatellite-stable colorectal cancer in Widman’s HiSeq cohort, disease-free survival after surgery was shorter in the 5 with a positive MRD-EDGE test than in the 8 with a negative test."],
    ["38877116-hiseq-msi", "edgeCrc", "ctdna-detection", "hi", "In Widman’s HiSeq colorectal cancer cohort, the MRD-EDGE single nucleotide test was positive after surgery in 6 of 6 samples from people whose tumours had microsatellite instability. The authors describe false positives among these samples."],
    ["38877116-mss-pooled", "edgeCrc", "disease-free-survival", "stable", "In Widman’s pooled cohorts with microsatellite-stable colorectal cancer, disease-free survival was shorter in the 14 people with a positive postoperative MRD-EDGE test than in the 14 with a negative test."],
    ["38877116-pt1", "edgeCrc", "ctdna-detection", "lesion", "Before removal of screen-detected pT1 colorectal cancers in Widman’s study, MRD-EDGE detected tumour DNA in 6 of 10 people."],
    ["38877116-ns-postop", "lung", "ctdna-detection", "lung", "In Widman’s early non-small cell lung cancer cohort treated with durvalumab with or without radiotherapy, MRD-EDGE detected tumour DNA after surgery in 8 of 14 people."],
    ["38877116-ns-dfs", "lung", "disease-free-survival", "lung", "After durvalumab with or without radiotherapy and surgery for early non-small cell lung cancer in Widman’s study, disease-free survival was shorter with a positive MRD-EDGE test. Cancer returned in 5 of 8 people with a positive test and in none of the 6 with a negative test."],
    ["38877116-tn-detection", "breast", "ctdna-detection", "breast", "Among people in Widman’s study whose triple-negative breast cancer returned after surgery and chemotherapy, MRD-EDGE copy number analysis detected tumour DNA in 17 of 18 after treatment began and before recurrence."],
    ["38877116-mel-pfs", "edgeMel", "progression-free-survival", "trend", "In Widman’s advanced melanoma cohorts on immunotherapy, progression-free survival was longer in the 27 people whose tumour DNA fell by week 3 on MRD-EDGE than in the 7 whose levels rose (p = 0.01)."],
    ["38877116-mel-os", "edgeMel", "overall-survival", "trend", "In Widman’s advanced melanoma cohorts on immunotherapy, overall survival was longer in the 27 people whose tumour DNA fell by week 3 on MRD-EDGE than in the 7 whose levels rose (p = 0.03)."],
    ["38877116-mel-steroids-pfs", "edgeMel", "progression-free-survival", "steroids", "In Widman’s advanced melanoma cohorts on immunotherapy, progression-free survival differed across 7 people without a tumour DNA response and those with a response who received early steroids (9) or did not (18)."],
    ["38877116-mel-steroids-os", "edgeMel", "overall-survival", "steroids", "In Widman’s advanced melanoma cohorts on immunotherapy, overall survival differed across 7 people without a tumour DNA response and those with a response who received early steroids (9) or did not (18)."],
    ["38877116-mel-imaging", "scan", "overall-survival", "imaging", "In Widman’s advanced melanoma cohort on adaptive immunotherapy, week 6 scan response showed no significant association with overall survival (p = 0.40). The analysis included 10 people with a partial response, 8 with stable disease and 6 with progression."],
    ["38877116-mel-week-six", "edgeMel", "overall-survival", "trend", "In Widman’s advanced melanoma cohort on adaptive immunotherapy, overall survival was shorter in the 5 people whose tumour DNA rose by week 6 on MRD-EDGE than in the 17 whose levels fell."],
    ["38877116-sclc-pfs", "small", "progression-free-survival", "small", "In Widman’s advanced small cell lung cancer cohort on combination immunotherapy, progression-free survival was shorter in the 3 people whose tumour DNA rose by week 3 on MRD-EDGE than in the 7 whose levels fell."],
    ["39164471-crc-pre", "accuCrc", "ctdna-detection", "pre", "In Li’s colorectal cancer cohort, AccuScan detected tumour DNA in all 26 plasma samples taken before surgery."],
    ["39164471-crc-post", "accuCrc", "ctdna-detection", "post", "In Li’s colorectal cancer cohort, AccuScan detected tumour DNA in at least one sample after surgery in 11 of 32 people."],
    ["39164471-crc-dfs", "accuCrc", "disease-free-survival", "post", "In Li’s colorectal cancer cohort, disease-free survival was shorter in people with a positive AccuScan test within six weeks of surgery than in those with a negative test then (hazard ratio 39.24, 95% confidence interval 8.00 to 192.61). The comparison covered the 28 people with a sample in that window."],
    ["39164471-crc-median", "accuPos", "disease-free-survival", "post", "In Li’s colorectal cancer cohort, median disease-free survival after surgery was 10.8 months among the 11 people with a positive postoperative AccuScan test."],
    ["39164471-escc-pre", "oes", "ctdna-detection", "pre", "In Li’s oesophageal squamous cell carcinoma cohort, AccuScan detected tumour DNA in all 17 plasma samples taken before surgery."],
    ["39164471-escc-post", "oes", "ctdna-detection", "oes", "In Li’s oesophageal squamous cell carcinoma cohort, AccuScan detected tumour DNA in 6 of 17 people within a week of surgery."],
    ["39164471-escc-dfs", "oes", "disease-free-survival", "oes", "In Li’s oesophageal squamous cell carcinoma cohort, disease-free survival was shorter in people with a positive AccuScan test within a week of surgery than in those with a negative test (hazard ratio 8.68, 95% confidence interval 1.63 to 46.31)."],
    ["39164471-mel-pre", "accuMel", "ctdna-detection", "pre", "In Li’s advanced melanoma pilot, AccuScan detected tumour DNA in all 6 plasma samples taken before treatment."],
  ],
});
