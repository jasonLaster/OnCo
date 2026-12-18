import batch from "../paper-results-fulltext-pool444-w78-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

const checkedOn = "2026-12-17";
const evx: PoolDesign = {
  slice: "melanoma-io",
  population: { cancer: "melanoma", clinicalStage: ["IV"] },
  intervention: [{ kind: "strategy", id: "evx-01-with-pd1-blockade" }],
  regimen: "EVX-01 with CAF09b and pembrolizumab or nivolumab",
  comparator: [], comparatorKind: "none",
};

const adapt = (id: string, regimen: string, hr?: "positive" | "negative"): PoolDesign => ({
  slice: hr ? "her2-residual" : "tnbc-residual",
  population: {
    cancer: "breast-cancer", phase: ["neoadjuvant"], clinicalStage: ["I", "II", "III"],
    ...(hr ? { receptorStatus: ["her2-positive"], hormoneReceptor: [hr] } : { receptorStatus: ["triple-negative"] }),
  },
  intervention: [{ kind: "strategy", id }], regimen, comparator: [], comparatorKind: "none",
});

// Accuracy and discrimination describe tests, not treatment effects. Immune responses,
// production times and partial responses also lack exact endpoints in these slices.
export const pool444 = definePool({
  pool: 444, prefix: "p444-", results: batch,
  designs: {
    evx,
    tp: adapt("adapt-triple-positive", "Trastuzumab emtansine with or without endocrine therapy, or trastuzumab with endocrine therapy", "positive"),
    hrneg: adapt("adapt-dual-blockade", "Trastuzumab and pertuzumab with or without paclitaxel", "negative"),
    tn: adapt("adapt-tn", "Nab-paclitaxel with gemcitabine or carboplatin"),
  },
  additions: {
    "melanoma-io": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        {
          id: "p444-evx-enrolled", n: 8,
          description: "Advanced unresectable melanoma eligible to start or continue anti-PD-1 therapy with measurable disease and tissue for sequencing.",
          envelope: {
            ageMin: 18, ecogMax: 1, organNotes: "adequate organ function",
            sources: [
              { label: "Mørk, Methods, Patients", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8757480/", checkedOn,
                text: "Eligible patients were at least 18 years old with advanced unresectable melanoma confirmed cytologically or histologically." },
              { label: "Mørk, Methods, Patients", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8757480/", checkedOn,
                text: "Additional inclusion criteria included; at least one measurable lesion as per investigator-assessed RECIST version 1.1; an Eastern Cooperative Oncology Group (ECOG) performance status of 0 or 1; adequate organ function; and ability to provide sufficient tumor tissue for whole-exome sequencing (WES)." },
            ],
          },
        },
        { id: "p444-evx", n: 5, containedIn: "p444-evx-enrolled", description: "Evaluable first dose cohort with metastatic melanoma at the planned interim analysis." },
      ],
    },
    "her2-residual": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        {
          id: "p444-adapt", n: 520, description: "WSG ADAPT early breast cancer with ultrasound or MRI at baseline and after one cycle. The imaging groups overlap.",
          envelope: {
            ageMin: 18, ecogMax: 1, organNotes: "adequate hematologic parameters (ADAPT TN) and normal organ function",
            sources: [{ label: "Graeser, Patient eligibility and enrollment", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8048810/", checkedOn,
              text: "Eligible patients were women ≥18 years with histologically confirmed unilateral, primary invasive breast carcinoma and centrally confirmed HR (estrogen receptor‐ and/or progesterone receptor‐positive ≥1% of tumor nuclei or HR‐negative <1% of tumor nuclei) and HER2 status. Eastern Cooperative Oncology Group Performance Status ≤1 or Karnofsky Performance Status ≥80%, adequate hematologic parameters (ADAPT TN) and normal organ function were required for inclusion." }],
          },
        },
        { id: "p444-adapt-tp", n: 288, containedIn: "p444-adapt", description: "WSG ADAPT HR+/HER2+ imaging subgroup." },
        { id: "p444-adapt-hrneg", n: 77, containedIn: "p444-adapt", description: "WSG ADAPT HR‐/HER2+ imaging subgroup." },
      ],
    },
    "tnbc-residual": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [{ id: "p444-adapt-tn", trial: "nct01815242", n: 155, containedIn: "p444-adapt", description: "WSG ADAPT HR−/HER2− imaging subgroup." }],
    },
  },
  limits: {
    harms: "This small interim cohort could miss rare or delayed harms. Checkpoint treatment began before vaccination, so the study cannot isolate vaccine side effects.",
    response: "The complete responder already had a partial response before vaccination. This small interim cohort cannot show how much the vaccine added to checkpoint treatment.",
    stop: "This interim analysis covers only evaluable vaccine recipients. Someone whose cancer progressed before vaccination was excluded.",
    imaging: "The study selected women with scans after treatment started and pooled treatment arms within each subtype. These rates cannot compare regimens or show that changing treatment after a scan helps.",
  },
  rules: {
    applicability: () => ({}),
    inference: (_, c) => c.design === evx ? "single-arm" : "observational-rate",
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    uncontrolled: { when: () => true, note: "This rate has no concurrent control group. " },
  },
  readings: [
    ["evx-fatigue", "evx", "adverse-event", "harms", "In Mørk’s metastatic melanoma cohort receiving EVX-01 with checkpoint therapy, 1 of 5 patients had grade 2 fatigue. All other treatment-related side effects were grade 1."],
    ["evx-serious", "evx", "adverse-event", "harms", "In Mørk’s metastatic melanoma cohort receiving EVX-01 with checkpoint therapy, none of the five patients had a serious treatment-related adverse event."],
    ["evx-orr", "evx", "objective-response", "response", "In Mørk’s metastatic melanoma cohort receiving EVX-01 with checkpoint therapy, 3 of 5 patients had an objective response."],
    ["evx-cr", "evx", "complete-response", "response", "In Mørk’s metastatic melanoma cohort receiving EVX-01 with checkpoint therapy, 1 of 5 patients had a complete response."],
    ["evx-stop", "evx", "treatment-discontinuation", "stop", "In Mørk’s metastatic melanoma cohort receiving EVX-01 with checkpoint therapy, 1 of 5 patients stopped vaccination because the cancer progressed."],
    ["adapt-tn-pcr", "tn", "pathologic-complete-response", "imaging", "In the WSG ADAPT imaging cohort with early triple-negative breast cancer, 54 of 155 patients had a pathologic complete response after preoperative nab-paclitaxel with gemcitabine or carboplatin."],
    ["adapt-tp-pcr", "tp", "pathologic-complete-response", "imaging", "In the WSG ADAPT imaging cohort with early hormone receptor positive, HER2-positive breast cancer, 89 of 288 patients had a pathologic complete response after preoperative trastuzumab emtansine with or without endocrine therapy or trastuzumab with endocrine therapy."],
    ["adapt-hrneg-pcr", "hrneg", "pathologic-complete-response", "imaging", "In the WSG ADAPT imaging cohort with early hormone receptor negative, HER2-positive breast cancer, 40 of 77 patients had a pathologic complete response after preoperative trastuzumab and pertuzumab with or without paclitaxel."],
  ],
});
