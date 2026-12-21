import batch from "../paper-results-fulltext-pool694-melanoma-2026-12-20.json";
import { definePool } from "./ingestion-pool";

const trial = "radvax-melanoma";
const containedIn = "p694-radvax";

export const pool694 = definePool({
  pool: 694, results: batch,
  additions: {
    "melanoma-io": {
      cohorts: [
        { id: containedIn, trial, n: 22, description: "RADVAX phase I, adults with stage IV melanoma treated with radiotherapy to one metastasis followed by ipilimumab." },
        { id: "p694-pet", trial, containedIn, n: 12, description: "Patients with PET assessment of the irradiated lesion." },
        { id: "p694-blood", trial, containedIn, n: 10, description: "Patients with blood samples before and after treatment." },
        { id: "p694-high", trial, containedIn, n: 4, description: "Patients with high PD-L1 on melanoma cells in optional biopsies, counted in Extended Data Table 4." },
      ], bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    treated: { slice: "melanoma-io", population: { cancer: "melanoma", clinicalStage: ["IV"] },
      intervention: [{ kind: "radiotherapy", id: "sbrt" }, "ipilimumab"], comparator: [], comparatorKind: "none" },
  },
  rules: {
    applicability: () => ({}),
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: () => "single-arm",
    uncontrolled: { when: () => true, note: "RADVAX had no comparison arm." },
  },
  readings: [
    ["25754329-dlt", "treated", "adverse-event", "The protocol counted only specified toxicities during treatment and shortly afterwards.", "In RADVAX, none of 22 patients with metastatic melanoma had a dose-limiting toxicity with radiotherapy followed by ipilimumab."],
    ["25754329-pfs", "treated", "progression-free-survival", "The small dose groups were pooled and the survival starting point is unclear.", "In RADVAX, median progression-free survival was 3.8 months among 22 patients with metastatic melanoma given radiotherapy followed by ipilimumab."],
    ["25754329-os", "treated", "overall-survival", "The small dose groups were pooled and the survival starting point is unclear.", "In RADVAX, median overall survival was 10.7 months among 22 patients with metastatic melanoma given radiotherapy followed by ipilimumab."],
  ],
});
