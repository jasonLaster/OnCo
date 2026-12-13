import type { Cohort } from "@/lib/reasoning/argument";
import batch from "../paper-results-fulltext-pool234-pet-ros1-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// SHA-256 before parsing
// PMC11684813  c6800e76062bd54ed7a080e7afee28fd7f582d27c98a92ecbaff5f3785064167
// PMC11702311  2c10ae2a99bf78eda4f00d0031a9f409bedbc9214ce4a8852be8f5e3bf7c70a3
// PMC11684813 jci-135-185408-s052.pdf  436bcd12f42d79a7fcdd0907a386a84a0d0b59f0600a93110681c8a98d0eb46b

// https://clinicaltrials.gov/study/NCT06188468 lists the biopsy to uptake
// correlation as primary. The paper reports both the comparison across
// staining groups and a linear regression. Neither predicts treatment benefit.
// Supplementary Table S1, PDF page 14. Five people had two synchronous cancers.
// These are enrolment counts. They are not denominators for lesion detection.
// Results and Methods use different H score boundaries, so retain the authors'
// category counts without deriving a cutoff. The 21 specimens do not give a patient count.
const pet = (key: string, description: string, n?: number, parent = "p234-pet"): Cohort => ({
  id: "p234-pet-" + key, trial: "nct06188468", description, n, containedIn: parent,
});
const imaging: Cohort[] = [
  { id: "p234-pet", trial: "nct06188468", description: "Participants in the MY6349 imaging study across fifteen cancer types", n: 90 },
  pet("hnc", "Head and neck cancer", 3),
  pet("npc", "Nasopharyngeal carcinoma", 7),
  pet("ptc", "Papillary thyroid carcinoma", 13),
  pet("ftc", "Follicular thyroid carcinoma", 3),
  pet("mtc", "Medullary thyroid carcinoma", 3),
  { ...pet("hr", "Hormone receptor-positive breast cancer", 11), overlapsWith: ["p234-pet-gynaecological"] },
  { ...pet("her2", "HER2-positive breast cancer", 5), overlapsWith: ["p234-pet-lung"] },
  pet("tnbc", "Triple-negative breast cancer", 12),
  pet("oesophageal", "Oesophageal cancer", 4),
  pet("lung", "Non-small-cell lung cancer", 7),
  pet("pancreatic", "Pancreatic cancer", 2),
  pet("colorectal", "Colorectal cancer", 2),
  pet("gynaecological", "Gynaecological tumours", 4),
  { ...pet("prostate", "Prostate cancer", 16), overlapsWith: ["p234-pet-npc", "p234-pet-lung"] },
  pet("urothelial", "Urothelial cancer", 3),
  pet("fdg", "Participants with paired MY6349 and FDG scans", 78),
  pet("psma", "Prostate cancer with paired MY6349 and PSMA scans", 12, "p234-pet-prostate"),
  pet("many", "Participants with more than ten lesions in the analysis of variation within a person", 38),
  pet("ihc", "Participants contributing eligible biopsy specimens for Trop2 immunohistochemistry"),
  pet("sg", "Participants scanned before and one day after sacituzumab govitecan", 2),
];

const ros = (key: string, description: string, n?: number, parent = "all"): Cohort => ({
  id: "p234-ros-" + key, trial: "nct03093116", description, n, containedIn: "p234-ros-" + parent,
});
// The time-to-event definitions are in an inaccessible appendix. Keep the
// reported follow-up and landmark times without assuming the start of each clock.
// Questionnaire cohort sizes count people with any follow-up, not cycle-specific returns.
const trident: Cohort[] = [
  { id: "p234-ros-all", trial: "nct03093116", description: "All participants who received repotrectinib at any dose", n: 519 },
  ros("phase-one", "Phase one participants across dose levels", 103),
  ros("safety", "All tumour and fusion types treated at the recommended phase two dose", 426),
  ros("treated", "All treated participants with ROS1 fusion-positive non-small-cell lung cancer", 352),
  ros("efficacy", "Participants with measurable ROS1 fusion-positive lung cancer and at least fourteen months of follow-up", 171, "treated"),
  ros("naive", "No prior ROS1 inhibitor, including people with prior chemotherapy", 71, "efficacy"),
  ros("one", "One prior ROS1 inhibitor without chemotherapy", 56, "efficacy"),
  ros("platinum", "One prior ROS1 inhibitor and platinum chemotherapy", 26, "efficacy"),
  ros("two", "Two prior ROS1 inhibitors without chemotherapy", 18, "efficacy"),
  ros("untreated", "No prior ROS1 inhibitor or chemotherapy", 51, "naive"),
  ros("criz", "Prior crizotinib without chemotherapy", 46, "one"),
  ros("ent", "Prior entrectinib without chemotherapy", 9, "one"),
  ros("g2032r", "Baseline ROS1 G2032R across the three cohorts with prior ROS1 inhibition", 17, "efficacy"),
  ros("naive-responders", "Responders with no prior ROS1 inhibitor", 56, "naive"),
  ros("one-responders", "Responders after one inhibitor without chemotherapy", 21, "one"),
  ros("platinum-responders", "Responders after one inhibitor and platinum chemotherapy", undefined, "platinum"),
  ros("two-responders", "Responders after two inhibitors without chemotherapy", undefined, "two"),
  { ...ros("naive-dose", "Recommended dose without prior ROS1 inhibition", 63), containedIn: ["p234-ros-naive", "p234-ros-safety"] },
  { ...ros("one-dose", "Recommended dose after one inhibitor without chemotherapy", 53), containedIn: ["p234-ros-one", "p234-ros-safety"] },
  ros("one-dose-responders", "Responders at the recommended dose after one inhibitor without chemotherapy", undefined, "one-dose"),
  ros("naive-ic", "Measurable brain metastases at baseline in phase two without prior ROS1 inhibition", 9, "naive"),
  ros("one-ic", "Measurable brain metastases at baseline in phase two after one inhibitor without chemotherapy", 13, "one"),
  ros("naive-ic-responders", "Intracranial responders without prior ROS1 inhibition", 8, "naive-ic"),
  ros("one-ic-responders", "Intracranial responders after one inhibitor without chemotherapy", 5, "one-ic"),
  ros("naive-no-brain", "No baseline brain metastasis or prior ROS1 inhibitor", 54, "naive"),
  ros("one-no-brain", "No baseline brain metastasis after one inhibitor without chemotherapy", 30, "one"),
  ros("naive-ctdna", "Paired blood samples at baseline and after progression without prior ROS1 inhibition", 14, "treated"),
  ros("pre-ctdna", "Paired blood samples at baseline and after progression with prior ROS1 inhibition", 43, "treated"),
  ros("naive-qol", "Baseline and subsequent questionnaires without prior ROS1 inhibition", 63, "treated"),
  ros("pre-qol", "Baseline and subsequent questionnaires across prior ROS1 inhibitor cohorts", 93, "treated"),
];

// The study included locally advanced disease. Prior chemotherapy was allowed
// in the inhibitor-naive cohort, so a first-line-only situation would be wrong.
const design = (regimen: string): PoolDesign => ({
  slice: "metastatic-nsclc",
  population: { cancer: "nsclc", driverAlteration: ["ros1-rearranged"], resectability: ["locally-advanced", "metastatic"] },
  intervention: ["repotrectinib"], comparator: [], comparatorKind: "none", regimen,
});

// Keep lesion counts, tissue assays and pooled safety descriptive. Neither
// breast screening nor lung treatment effects describe these populations.
// Intracranial outcomes and duration among responders have distinct risk sets.
export const pool234 = definePool({
  pool: 234, results: batch, prefix: "p234-ros-",
  additions: {
    "metastatic-tnbc": { cohorts: imaging, bindings: [], claims: [], defeaters: [] },
    "metastatic-nsclc": { cohorts: trident, bindings: [], claims: [], defeaters: [] },
  },
  designs: {
    naive: design("repotrectinib-without-prior-ros1-inhibition"),
    one: design("repotrectinib-after-one-ros1-inhibitor-without-chemotherapy"),
    platinum: design("repotrectinib-after-one-ros1-inhibitor-and-platinum"),
    two: design("repotrectinib-after-two-ros1-inhibitors-without-chemotherapy"),
  },
  limits: {
    naive: "Some people had already received chemotherapy. The response rate includes them.",
    one: "Most people in this group had taken crizotinib. The estimate pools several prior inhibitors and excludes prior chemotherapy.",
    additional: "This small group was outside the main efficacy analysis. Differences between treatment histories could reflect who enrolled.",
    survival: "Follow-up was continuing. The main article leaves the starting point for measuring survival to a separate appendix.",
    median: "Follow-up was continuing and the upper confidence limit could not be estimated.",
  },
  readings: [
    ["naive-orr", "naive", "objective-response", "naive", "Among people with ROS1 fusion-positive lung cancer who had never taken a ROS1 inhibitor, 56 of 71 had a confirmed response to repotrectinib."],
    ["one-orr", "one", "objective-response", "one", "After one ROS1 inhibitor and no chemotherapy, 21 of 56 people with ROS1 fusion-positive lung cancer had a confirmed response to repotrectinib."],
    ["platinum-orr", "platinum", "objective-response", "additional", "After one ROS1 inhibitor and platinum chemotherapy, 42% of 26 people with ROS1 fusion-positive lung cancer responded to repotrectinib."],
    ["two-orr", "two", "objective-response", "additional", "After two ROS1 inhibitors and no chemotherapy, 28% of 18 people with ROS1 fusion-positive lung cancer responded to repotrectinib."],
    ["naive-pfs", "naive", "progression-free-survival", "median", "With repotrectinib for ROS1 fusion-positive lung cancer and no prior ROS1 inhibitor, median progression-free survival was 35.7 months."],
    ["one-pfs", "one", "progression-free-survival", "survival", "With repotrectinib after one ROS1 inhibitor and no chemotherapy, median progression-free survival was 9 months."],
    ["naive-os-landmark", "naive", "overall-survival", "survival", "Among people taking repotrectinib without prior ROS1 inhibition, estimated overall survival at 18 months was 88%."],
    ["one-os-landmark", "one", "overall-survival", "survival", "Among people taking repotrectinib after one ROS1 inhibitor and no chemotherapy, estimated overall survival at 12 months was 69%."],
    ["naive-os", "naive", "overall-survival", "survival", "Median overall survival could not yet be estimated for people taking repotrectinib without prior ROS1 inhibition."],
    ["one-os", "one", "overall-survival", "median", "Among people taking repotrectinib after one ROS1 inhibitor and no chemotherapy, median overall survival was 25.1 months."],
  ],
  rules: {
    kind: () => "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "Everyone received repotrectinib, so the study cannot show how it compares with other treatments. " },
  },
});
