import batch from "../paper-results-fulltext-pool286-screening-biomarkers-2026-12.json";
import { definePool } from "./ingestion-pool";
import { MET, OPERABLE } from "./pancreatic-first/situations";

// JATS SHA-256
// PMC7760278 19162595a15725528e1627dd80f4a7cbda02e1db63dacffe34717c9bdf44a193
// Table S1, PDF page 1 6b81b83fe018788f7a123647174f792a7e90c4b2272ec3b07cd0f8c534c9e81c
// PMC6434712 cd97fb9ef7428e651927a60210a84f968b5e6df089fdbdc0489ade7ad424dc47

// Screening rounds and registration routes do not describe treatment of
// localised prostate cancer. Keep those observations at paper level.
// The pancreatic study did not assign treatment. Its baseline comparisons
// address prognosis. The numbers below describe cohorts, not fitted models.
const slice = "pancreatic-first";
const os = "overall-survival";
const pfs = "progression-free-survival";
const baseline = { slice, population: MET, intervention: [], comparator: [], comparatorKind: "none" as const };

export const pool286 = definePool({
  pool: 286, results: batch, prefix: "p286-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p286-pdac", description: "Pancreatic adenocarcinoma at MD Anderson", n: 194 },
        { id: "p286-met", description: "Metastatic disease", n: 123, containedIn: "p286-pdac" },
        { id: "p286-base", description: "Metastatic disease before first-line therapy", n: 104, containedIn: "p286-met" },
        { id: "p286-serial", description: "Metastatic disease with repeated blood draws and restaging scans on the same regimen", n: 34, containedIn: "p286-met" },
        { id: "p286-serial-progressed", description: "Progression during monitoring", n: 20, containedIn: "p286-serial" },
        { id: "p286-stable", description: "No progression recorded before censoring", n: 14, containedIn: "p286-serial" },
        { id: "p286-local", description: "Localised disease", n: 71, containedIn: "p286-pdac" },
        { id: "p286-neo", description: "Paired blood draws before and after preoperative therapy", n: 34, containedIn: "p286-local" },
        { id: "p286-neo-surgery", description: "Subsequently had surgery", n: 17, containedIn: "p286-neo" },
        { id: "p286-neo-nosurgery", description: "Did not proceed to surgery", n: 17, containedIn: "p286-neo" },
        { id: "p286-neo-ca", description: "Paired samples after excluding people classified as marker nonexpressors", containedIn: "p286-neo" },
        { id: "p286-tissue", description: "Localised disease with matched tissue and blood", n: 34, containedIn: "p286-local" },
        { id: "p286-resected", description: "Matched resection specimens", containedIn: "p286-tissue" },
        { id: "p286-fna", description: "Matched fine needle aspirates", containedIn: "p286-tissue" },
        // The three comparisons have no published assay-specific sample sizes.
        { id: "p286-met-local", description: "Metastatic and localised cancer compared at presentation" },
        { id: "p286-met-cyst", description: "Metastatic cancer and pancreatic cysts compared at presentation" },
        { id: "p286-local-cyst", description: "Localised cancer and pancreatic cysts compared at presentation" },
        { id: "p286-controls", description: "People with other pancreatic conditions", n: 37 },
        { id: "p286-cysts", description: "Pancreatic cysts", n: 25, containedIn: "p286-controls" },
        { id: "p286-benign", description: "Nonneoplastic pancreatic disease", n: 12, containedIn: "p286-controls" },
      ],
    },
  },
  designs: {
    baseline,
    preoperative: { ...baseline, population: OPERABLE },
  },
  limits: {
    crude: "These groups came from the same centre and may differ in the extent of disease. The analysis did not adjust for other factors or test a treatment decision.",
    clock: "The paper does not specify when the overall survival clock started. These groups may also differ in tumour burden.",
    threshold: "The authors selected the cut point in this cohort. They did not test whether choosing treatment by this marker improves outcomes.",
    adjusted: "The supplementary tables were unavailable to check model size and adjustment factors. The paper does not give the starting point for overall survival.",
    paired: "Only people with blood samples before and after preoperative treatment entered this analysis. The wide interval leaves the size of the association uncertain.",
    pairedNull: "This was a small group with paired blood draws. The text gives no effect estimate or test value for circulating tumour DNA.",
    selection: "The researchers excluded people with low marker levels. The number remaining and exact comparison were unavailable.",
  },
  readings: [
    ["ct-pfs-median", "baseline", pfs, "crude", "With metastatic pancreatic cancer, median time from starting treatment to progression on scans was 118 days with detectable circulating tumour DNA at baseline and 321 days without it."],
    ["ct-os-median", "baseline", os, "clock", "In metastatic pancreatic cancer, median overall survival was 258 days with detectable circulating tumour DNA before treatment and 440 days without it."],
    ["ct-km-pfs", "baseline", pfs, "crude", "In the survival curves for metastatic pancreatic cancer, detectable circulating tumour DNA before treatment was associated with earlier progression."],
    ["ct-km-os", "baseline", os, "clock", "The survival curves showed shorter overall survival with detectable circulating tumour DNA before treatment for metastatic pancreatic cancer."],
    ["ct-cox-pfs", "baseline", pfs, "crude", "In an unadjusted model for metastatic pancreatic cancer, people with detectable circulating tumour DNA before treatment had a higher hazard of progression on scans."],
    ["ct-cox-os", "baseline", os, "crude", "Before adjustment, detectable circulating tumour DNA was associated with shorter overall survival in metastatic pancreatic cancer."],
    ["ct-adjusted", "baseline", os, "adjusted", "After adjustment, the study found no statistically significant association between circulating tumour DNA alone and overall survival in metastatic pancreatic cancer."],
    ["exo-cox-pfs", "baseline", pfs, "crude", "In an unadjusted model for metastatic pancreatic cancer, a higher fraction of altered KRAS in exosome DNA before therapy was associated with earlier progression."],
    ["exo-cox-os", "baseline", os, "crude", "In an unadjusted model for metastatic pancreatic cancer, a higher fraction of altered KRAS in exosome DNA before therapy was associated with shorter survival."],
    ["exo-adjusted-pfs", "baseline", pfs, "threshold", "In metastatic pancreatic cancer, a baseline exosome KRAS mutant fraction of at least 5% was associated with earlier progression after adjustment (hazard ratio 2.28, 95% confidence interval 1.18 to 4.40)."],
    ["exo-adjusted-os", "baseline", os, "adjusted", "In metastatic pancreatic cancer, a baseline exosome KRAS mutant fraction of at least 5% was associated with shorter survival after adjustment (hazard ratio 3.46, 95% confidence interval 1.40 to 8.50)."],
    ["ca-pfs", "baseline", pfs, "crude", "In metastatic pancreatic cancer the association between higher baseline CA 19-9 and progression-free survival did not reach statistical significance."],
    ["ca-os", "baseline", os, "clock", "In metastatic pancreatic cancer, higher CA 19-9 before treatment was associated with shorter overall survival."],
    ["ca-cox-os", "baseline", os, "crude", "The unadjusted survival model linked higher baseline CA 19-9 to a higher hazard of death in metastatic pancreatic cancer."],
    ["neo-odds", "preoperative", "treatment-received", "paired", "People whose exosome KRAS mutant fraction fell during preoperative treatment for localised pancreatic cancer were more likely to go on to surgery."],
    ["neo-ca", "preoperative", "treatment-received", "selection", "Among people classified as CA 19-9 producers, changes in this marker during preoperative therapy for localised pancreatic cancer were associated with going on to surgery."],
    ["neo-ct", "preoperative", "treatment-received", "pairedNull", "In localised pancreatic cancer, the authors found no clear link between a change in circulating tumour DNA during preoperative treatment and going on to surgery."],
  ],
  rules: { kind: () => "prognosis", inference: () => "prognostic-association" },
});
