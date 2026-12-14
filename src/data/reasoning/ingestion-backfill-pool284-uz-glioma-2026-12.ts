import batch from "../paper-results-fulltext-pool284-uz-glioma-2026-12.json";
import { definePool } from "./ingestion-pool";

// JATS SHA-256 before parsing
// PMC7771931  821155004efe585c47fe49da547a76dbe15c2347feda302f634b5b5778da7f42
// PMC7690216  1f816ced6af4e09d9adfb8ad911f2aedff893ba55126eaa77b53b775c6c60109

const slice = "glioblastoma-mgmt";
const trial = "nct01222754";
const treatment = {
  slice, intervention: ["lenalidomide", { kind: "radiotherapy" as const, id: "brain-radiotherapy" }],
  comparatorKind: "none" as const, regimen: "Daily lenalidomide during radiotherapy for newly diagnosed glioma, followed by planned maintenance",
};
// Toxicity was pooled across both diagnoses. Only survival was reported separately.
// Registry case mix, treatment profiles, exposure and drug levels have no matching
// decision endpoint. The two exceptional cases do not establish a response rate.
const pooled = { ...treatment, population: { cancer: "brain-tumours" } };

export const pool284 = definePool({
  pool: 284, results: batch, prefix: "p284-",
  additions: {
    "oesophageal-treatment": {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p284-uz", description: "Population of Uzbekistan during national oesophageal cancer surveillance" },
        { id: "p284-cases", description: "Registered oesophageal cancer cases in Uzbekistan", n: 17144, containedIn: "p284-uz" },
        { id: "p284-typed", description: "Cases classified as squamous cell carcinoma or adenocarcinoma", n: 16664, containedIn: "p284-cases" },
        { id: "p284-centre", description: "Patients treated at the national oncology centre in Tashkent", n: 8007, containedIn: "p284-cases" },
        { id: "p284-surgery", description: "Surgical series at the national centre", n: 1127, containedIn: "p284-centre" },
      ],
    },
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p284-trial", trial, description: "Enrolled with newly diagnosed pontine or high-grade glioma", n: 29 },
        { id: "p284-treated", trial, description: "Received lenalidomide", n: 28, containedIn: "p284-trial" },
        { id: "p284-rt", trial, description: "Received radiotherapy", containedIn: "p284-trial" },
        // The dose rows exceed the evaluable total in the prose. Nest in treated patients only.
        { id: "p284-dose-32", trial, description: "First dose level, evaluable as tabulated", n: 3, containedIn: "p284-treated" },
        { id: "p284-dose-52", trial, description: "Second dose level, evaluable as tabulated", n: 3, containedIn: "p284-treated" },
        { id: "p284-dose-88", trial, description: "Third dose level, evaluable as tabulated", n: 8, containedIn: "p284-treated" },
        { id: "p284-highest", trial, description: "Treated at the highest dose during radiotherapy", n: 14, containedIn: "p284-treated" },
        { id: "p284-top", trial, description: "Evaluable at the highest dose", n: 12, containedIn: "p284-highest" },
        { id: "p284-maintenance", trial, description: "Started maintenance lenalidomide", containedIn: "p284-treated" },
        { id: "p284-dipg", trial, description: "Pontine glioma survival analysis, any therapy", n: 14, containedIn: "p284-trial" },
        { id: "p284-hgg", trial, description: "High-grade glioma survival analysis", n: 11, containedIn: "p284-trial" },
        { id: "p284-pk", trial, description: "Analysable steady-state plasma samples", n: 20, containedIn: "p284-treated" },
      ],
    },
  },
  designs: {
    registry: { slice: "oesophageal-treatment", population: { cancer: "esophageal" }, comparatorKind: "none" },
    dipg: { ...treatment, population: { cancer: "dipg-dmg" } },
    hgg: { ...treatment, population: { cancer: "paediatric-high-grade-glioma" } },
    pooled,
    maintenance: { ...pooled, intervention: ["lenalidomide"], regimen: "Maintenance lenalidomide after radiotherapy" },
  },
  limits: {
    registry: "The report gives no clear starting date or stage-specific denominator for survival. The figures cannot establish survival for stage III alone.",
    survival: "The small groups were defined by diagnosis. The authors measured time from diagnosis and did not compare treatment options.",
    dose: "This is the table count for a small dose group across both diagnoses. The dose groups add up to more patients than the text says were evaluable.",
    discrepancy: "The text reports no initial dose-limiting toxicity at this level. The table gives a different count and its group sizes exceed the stated evaluable total.",
    top: "The denominator excludes patients who missed doses. The trial assessed dose-limiting toxicity from the first dose through two weeks after radiotherapy.",
    maintenance: "These counts cover patients who reached maintenance. The paper attributes the reductions to low neutrophil or platelet counts.",
    reductions: "The text and the table disagree about how many people had a second reduction. The table lists two reduction cycles for more people than the text reports.",
    people: "The trial pooled both diagnoses and all doses. Each patient counts once for this side effect, which investigators judged at least possibly related to lenalidomide.",
    incidents: "The trial pooled both diagnoses and all doses. A patient could have repeated episodes. These counts cannot give the proportion of patients affected.",
  },
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: (_, c) => c.result === "p284-survival" ? "rate-description" : "single-arm",
    uncontrolled: { when: (_, c) => c.result !== "p284-survival", note: "The trial had no comparison group. " },
  },
  readings: [
    ["survival", "registry", "overall-survival", "registry", "In the Uzbekistan oesophageal cancer report, five-year survival rose from about 15% to about 25%."],
    ["dipg-pfs", "dipg", "progression-free-survival", "survival", "In the lenalidomide trial, median time from diagnosis to progression was 6.5 months for the 14 patients with diffuse intrinsic pontine glioma who received any therapy."],
    ["dipg-os", "dipg", "overall-survival", "survival", "In the lenalidomide trial, median survival from diagnosis was 11.1 months for the 14 patients with diffuse intrinsic pontine glioma who received any therapy."],
    ["hgg-pfs", "hgg", "progression-free-survival", "survival", "In the lenalidomide trial, median time from diagnosis to progression was 11 months for the 11 patients in the high-grade glioma analysis."],
    ["hgg-os", "hgg", "overall-survival", "survival", "In the lenalidomide trial, median survival from diagnosis was 26.7 months for the 11 patients in the high-grade glioma analysis."],
    ["dlt-32", "pooled", "adverse-event", "dose", "The childhood glioma trial reported no dose-limiting toxicity in 3 patients at 32 mg per square metre daily during radiotherapy."],
    ["dlt-52", "pooled", "adverse-event", "dose", "The childhood glioma trial reported no dose-limiting toxicity in 3 patients at 52 mg per square metre daily during radiotherapy."],
    ["dlt-88", "pooled", "adverse-event", "discrepancy", "The childhood glioma trial table lists dose-limiting toxicity in 2 of 8 patients at 88 mg per square metre daily, a count the text does not explain."],
    ["dlt-116", "pooled", "adverse-event", "top", "In the childhood glioma trial, 2 of 12 evaluable patients had dose-limiting toxicity at 116 mg per square metre daily during radiotherapy."],
    ["stop-rt", "pooled", "treatment-discontinuation", "top", "At the highest dose, 2 of 12 evaluable patients stopped lenalidomide during radiotherapy because of toxicity."],
    ["maintenance-any", "maintenance", "adverse-event", "maintenance", "In the childhood glioma trial, 9 patients needed a lower maintenance dose of lenalidomide because of low blood counts."],
    ["maintenance-one", "maintenance", "adverse-event", "reductions", "The childhood glioma trial text reports that 6 patients needed a single reduction in the maintenance dose of lenalidomide."],
    ["maintenance-two", "maintenance", "adverse-event", "reductions", "The childhood glioma trial text reports that 3 patients needed two reductions in the maintenance dose of lenalidomide."],
    ["maintenance-stop", "maintenance", "treatment-discontinuation", "maintenance", "In the childhood glioma trial, 2 patients stopped protocol treatment because blood counts remained low after two dose reductions."],
    ["delirium-patients", "pooled", "adverse-event", "people", "In the childhood glioma trial, 1 of 28 patients given lenalidomide had delirium during the study."],
    ["delirium-g3", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 1 grade 3 episode of delirium during the study."],
    ["insomnia-patients", "pooled", "adverse-event", "people", "In the childhood glioma trial, 1 of 28 patients given lenalidomide had insomnia during the study."],
    ["insomnia-g3", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 1 grade 3 episode of insomnia during the study."],
    ["lymphocytes-patients", "pooled", "adverse-event", "people", "In the childhood glioma trial, 15 of 28 patients given lenalidomide had a low lymphocyte count during the study."],
    ["lymphocytes-g3", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 12 grade 3 episodes of a low lymphocyte count during the study."],
    ["lymphocytes-g4", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 2 grade 4 episodes of a low lymphocyte count during the study."],
    ["neutrophils-patients", "pooled", "adverse-event", "people", "In the childhood glioma trial, 8 of 28 patients given lenalidomide had a low neutrophil count during the study."],
    ["neutrophils-g3", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 6 grade 3 episodes of a low neutrophil count during the study."],
    ["neutrophils-g4", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 1 grade 4 episode of a low neutrophil count during the study."],
    ["platelets-patients", "pooled", "adverse-event", "people", "In the childhood glioma trial, 17 of 28 patients given lenalidomide had a low platelet count during the study."],
    ["platelets-g3", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 9 grade 3 episodes of a low platelet count during the study."],
    ["platelets-g4", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 2 grade 4 episodes of a low platelet count during the study."],
    ["leukocytes-patients", "pooled", "adverse-event", "people", "In the childhood glioma trial, 14 of 28 patients given lenalidomide had a low white blood cell count during the study."],
    ["leukocytes-g3", "pooled", "adverse-event", "incidents", "The childhood glioma trial recorded 1 grade 3 episode of a low white blood cell count during the study."],
  ],
});
