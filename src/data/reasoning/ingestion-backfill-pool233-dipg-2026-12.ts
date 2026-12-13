import batch from "../paper-results-fulltext-pool233-dipg-2026-12.json";
import { definePool } from "./ingestion-pool";

// SHA-256 of cached PMC JATS before parsing.
// PMC6343830  38e75cd11cd89a7d1d569cd69787a44dfbd83ef4237577931d53c3b97c40e6e7
// PMC5378734  34ce6c4b6cedb5166b70d599d2e80135c7be8ace73e1098bc836906278315a9b

const slice = "glioblastoma-mgmt";

// The collaborating registries do not establish patient-level overlap or independence.
// Keep separate roots and never combine their counts. Equal denominators within SIOPE
// (e.g. radiation and overall survival) do not identify the same people either.
// Inventory, diagnostic review, symptoms, pathology and genetic frequencies have no
// matching clinical endpoint here. The International report gives no survival estimate.
export const pool233 = definePool({
  pool: 233,
  results: batch,
  prefix: "p233-siope-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p233-idipgr", n: 670, description: "International DIPG Registry enrolment through December 2016, open to all ages with a local diagnosis of diffuse intrinsic pontine glioma" },
        { id: "p233-siope", n: 694, description: "SIOPE DIPG Registry retrospective submissions from six countries by April 2016, including national registries, hospitals and a trial" },
        { id: "p233-idipgr-review", n: 438, description: "International DIPG Registry cases with central imaging review", containedIn: "p233-idipgr" },
        { id: "p233-idipgr-seq", n: 66, description: "International DIPG Registry patients with molecular data", containedIn: "p233-idipgr" },
        { id: "p233-siope-os", n: 691, description: "SIOPE DIPG Registry patients in the overall survival analysis from diagnosis", containedIn: "p233-siope" },
        { id: "p233-siope-pfs", n: 684, description: "SIOPE DIPG Registry patients assessed for clinical or MRI progression from diagnosis", containedIn: "p233-siope" },
        { id: "p233-siope-short-assessed", n: 627, description: "SIOPE DIPG Registry patients with symptom duration recorded", containedIn: "p233-siope" },
        { id: "p233-siope-cranial-assessed", n: 568, description: "SIOPE DIPG Registry patients with cranial nerve findings recorded", containedIn: "p233-siope" },
        { id: "p233-siope-pyramidal-assessed", n: 562, description: "SIOPE DIPG Registry patients with pyramidal signs recorded", containedIn: "p233-siope" },
        { id: "p233-siope-cerebellar-assessed", n: 562, description: "SIOPE DIPG Registry patients with cerebellar signs recorded", containedIn: "p233-siope" },
        { id: "p233-siope-t1-assessed", n: 439, description: "SIOPE DIPG Registry patients with T1 signal recorded", containedIn: "p233-siope" },
        { id: "p233-siope-pons-assessed", n: 550, description: "SIOPE DIPG Registry patients with pontine involvement recorded", containedIn: "p233-siope" },
        { id: "p233-siope-enhancement-assessed", n: 516, description: "SIOPE DIPG Registry patients with contrast enhancement recorded", containedIn: "p233-siope" },
        { id: "p233-siope-ring-assessed", n: 491, description: "SIOPE DIPG Registry patients with ring enhancement recorded", containedIn: "p233-siope" },
        { id: "p233-siope-margin-assessed", n: 481, description: "SIOPE DIPG Registry patients with tumour margin recorded", containedIn: "p233-siope" },
        { id: "p233-siope-extension-assessed", n: 549, description: "SIOPE DIPG Registry patients with tumour extension recorded", containedIn: "p233-siope" },
        { id: "p233-siope-brain-assessed", n: 547, description: "SIOPE DIPG Registry patients with brain metastasis status recorded", containedIn: "p233-siope" },
        { id: "p233-siope-spine-assessed", n: 420, description: "SIOPE DIPG Registry patients with spinal metastasis status recorded", containedIn: "p233-siope" },
        { id: "p233-siope-bleeding-assessed", n: 458, description: "SIOPE DIPG Registry patients with haemorrhage status recorded", containedIn: "p233-siope" },
        { id: "p233-siope-necrosis-assessed", n: 473, description: "SIOPE DIPG Registry patients with necrosis status recorded", containedIn: "p233-siope" },
        { id: "p233-siope-hydro-assessed", n: 505, description: "SIOPE DIPG Registry patients with hydrocephalus status recorded", containedIn: "p233-siope" },
        { id: "p233-siope-t2-assessed", n: 465, description: "SIOPE DIPG Registry patients with T2 signal recorded", containedIn: "p233-siope" },
        { id: "p233-siope-radiation-assessed", n: 691, description: "SIOPE DIPG Registry patients with radiation treatment status recorded", containedIn: "p233-siope" },
        { id: "p233-siope-chemo-assessed", n: 689, description: "SIOPE DIPG Registry patients with chemotherapy status at diagnosis recorded", containedIn: "p233-siope" },
        { id: "p233-siope-chemo-progression-assessed", n: 684, description: "SIOPE DIPG Registry patients with chemotherapy status at progression recorded", containedIn: "p233-siope" },
        { id: "p233-siope-autopsy-assessed", n: 380, description: "SIOPE DIPG Registry patients with autopsy status recorded", containedIn: "p233-siope" },
        { id: "p233-siope-chemo-details", n: 495, description: "SIOPE DIPG Registry patients with details of chemotherapy at diagnosis recorded", containedIn: "p233-siope-chemo-assessed" },
        { id: "p233-siope-biopsied", n: 260, description: "SIOPE DIPG Registry patients who had a biopsy", containedIn: "p233-siope" },
        { id: "p233-siope-genetic", n: 94, description: "SIOPE DIPG Registry patients with tumour material available for genetic analysis", containedIn: "p233-siope" },
        { id: "p233-siope-tp53-assessed", n: 29, description: "SIOPE DIPG Registry patients with a tumour test result for TP53 recorded", containedIn: "p233-siope-genetic" },
        { id: "p233-siope-atm-assessed", n: 16, description: "SIOPE DIPG Registry patients with a tumour test result for ATM recorded", containedIn: "p233-siope-genetic" },
        { id: "p233-siope-pik3ca-assessed", n: 30, description: "SIOPE DIPG Registry patients with a tumour test result for PIK3CA recorded", containedIn: "p233-siope-genetic" },
        { id: "p233-siope-pik3r1-assessed", n: 15, description: "SIOPE DIPG Registry patients with a tumour test result for PIK3R1 recorded", containedIn: "p233-siope-genetic" },
        { id: "p233-siope-met-assessed", n: 15, description: "SIOPE DIPG Registry patients with a tumour test result for MET recorded", containedIn: "p233-siope-genetic" },
      ],
    },
  },
  designs: { registry: { slice, population: { cancer: "dipg-dmg" }, intervention: [] } },
  limits: {
    survival: "The registry combined earlier records from several sources. The authors give no median length of follow-up. This group estimate cannot predict how long one person will live.",
    progression: "The registry counted worsening or new symptoms as well as changes on a scan. How often patients were examined could affect when progression was recorded.",
    imaging: "Only patients with an assessment of this site contributed. The records cannot tell us how often spread occurred in those without that assessment.",
    treatment: "These records describe care that patients received. They cannot show whether a treatment prolonged survival.",
    detail: "Some records of chemotherapy at diagnosis lacked treatment details. These figures describe only the records with those details.",
    hydro: "The treatment history and the imaging finding came from different assessments. The paper does not say that everyone treated had fluid build-up on the first scan.",
  },
  readings: [
    ["os", "registry", "overall-survival", "survival", "In the SIOPE registry of pontine glioma, median survival was 11 months from diagnosis."],
    ["os-2y", "registry", "overall-survival", "survival", "The SIOPE registry estimated that 10 per cent of patients with pontine glioma were alive two years after diagnosis."],
    ["os-5y", "registry", "overall-survival", "survival", "The SIOPE registry estimated that 2 per cent of patients with pontine glioma were alive five years after diagnosis."],
    ["pfs", "registry", "progression-free-survival", "progression", "In the SIOPE registry of pontine glioma, the median time from diagnosis to new or worsening symptoms or tumour growth on a scan was 6 months."],
    ["brain", "registry", "distant-metastasis", "imaging", "In the SIOPE registry of pontine glioma, 7 of 547 patients assessed for spread within the brain had evidence of it."],
    ["spine", "registry", "distant-metastasis", "imaging", "In the SIOPE registry of pontine glioma, 8 of 420 patients assessed for spread to the spine had evidence of it."],
    ["radiation", "registry", "treatment-received", "treatment", "In the SIOPE registry of pontine glioma, 650 of 691 patients with radiation records received radiation."],
    ["chemo", "registry", "treatment-received", "treatment", "In the SIOPE registry of pontine glioma, 498 of 689 patients with information on chemotherapy at diagnosis received it."],
    ["chemo-progression", "registry", "treatment-received", "treatment", "In the SIOPE registry of pontine glioma, 370 of 684 patients with information on chemotherapy at progression received it."],
    ["repeat", "registry", "treatment-received", "treatment", "In the SIOPE registry of pontine glioma, 61 of 694 patients received a further course of radiation."],
    ["hydro-treatment", "registry", "treatment-received", "hydro", "In the SIOPE registry of pontine glioma, 158 of 694 patients received treatment for fluid build-up in the brain."],
    ["chemo-oral", "registry", "treatment-received", "detail", "Of 495 patients with chemotherapy details at diagnosis in the SIOPE registry, 252 received chemotherapy only by mouth."],
    ["chemo-iv", "registry", "treatment-received", "detail", "Of 495 patients with chemotherapy details at diagnosis in the SIOPE registry, 230 received chemotherapy only through a vein."],
    ["chemo-routes", "registry", "treatment-received", "detail", "Of 495 patients with chemotherapy details at diagnosis in the SIOPE registry, 13 received chemotherapy both by mouth and through a vein."],
    ["chemo-cytotoxic", "registry", "treatment-received", "detail", "Of 495 patients with chemotherapy details at diagnosis in the SIOPE registry, 323 received cytotoxic chemotherapy without targeted treatment."],
    ["chemo-targeted", "registry", "treatment-received", "detail", "Of 495 patients with chemotherapy details at diagnosis in the SIOPE registry, 129 received targeted treatment without cytotoxic chemotherapy."],
    ["chemo-classes", "registry", "treatment-received", "detail", "Of 495 patients with chemotherapy details at diagnosis in the SIOPE registry, 43 received both cytotoxic chemotherapy and targeted treatment."],
  ],
  rules: {
    kind: r => r.kind === "median-time-to-event" ? "prognosis" : "rate",
    inference: () => "observational-rate",
  },
});
