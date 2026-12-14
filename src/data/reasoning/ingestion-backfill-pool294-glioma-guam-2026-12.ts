import batch from "../paper-results-fulltext-pool294-glioma-guam-2026-12.json";
import { definePool, type PoolDesign } from "./ingestion-pool";

// PMC5605460 JATS SHA-256 75cda071414e9ca845009abb39eaaa0b39aaf930f665d9742ec1628b3a6698ac
// PMC5679000 JATS SHA-256 32c08ed2f9b204650043a2dacced73977a1a13c791a6361cee6023035b1fc464
// The safety table pools both diagnoses. Neither disease alone describes that
// denominator. Keep it, the correlative assays and Guam's policy data on the
// papers. Time to progression censors deaths and has no matching endpoint here.
const trial = "nct01012609";
const slice = "glioblastoma-mgmt";
const design = (cancer: string): PoolDesign => ({
  slice, population: { cancer },
  intervention: [{ kind: "radiotherapy", id: "external-beam" }, "cetuximab", "irinotecan"],
  regimen: "Radiotherapy with cetuximab followed by cetuximab and irinotecan",
  comparator: [], comparatorKind: "none",
});

export const pool294 = definePool({
  pool: 294, results: batch, prefix: "p294-",
  additions: {
    [slice]: {
      bindings: [], claims: [], defeaters: [],
      cohorts: [
        { id: "p294-baseline", trial, description: "Baseline table with inconsistent totals across characteristics" },
        { id: "p294-assay", trial, containedIn: "p294-enrolled", description: "Patients included in tumour marker survival tests, with no test-specific sample sizes given" },
        { id: "p294-enrolled", trial, n: 48, description: "Patients enrolled according to the full trial report" },
        { id: "p294-dipg-entered", trial, n: 27, containedIn: "p294-enrolled", description: "Enrolled with diffuse intrinsic pontine glioma" },
        { id: "p294-hga-entered", trial, n: 21, containedIn: "p294-enrolled", description: "Enrolled with high-grade astrocytoma" },
        { id: "p294-treated", trial, n: 45, containedIn: "p294-enrolled", description: "Patients who began treatment, including the patient given a partial dose" },
        { id: "p294-eligible", trial, n: 44, containedIn: "p294-treated", description: "Patients eligible for the primary outcome" },
        { id: "p294-dipg", trial, n: 25, containedIn: ["p294-dipg-entered", "p294-eligible"], description: "Treated patients with newly diagnosed diffuse intrinsic pontine glioma" },
        { id: "p294-hga", trial, n: 20, containedIn: ["p294-hga-entered", "p294-treated"], description: "Treated patients with newly diagnosed high-grade astrocytoma" },
        { id: "p294-hga-eff", trial, n: 19, containedIn: ["p294-hga", "p294-eligible"], description: "High-grade astrocytoma efficacy population" },
        { id: "p294-surgery", trial, n: 23, containedIn: "p294-enrolled", description: "Patients who underwent biopsy or surgery according to the tissue analysis methods" },
        { id: "p294-tissue", trial, n: 19, containedIn: "p294-surgery", description: "Patients with paraffin tumour sections available" },
        { id: "p294-array", trial, n: 9, containedIn: "p294-surgery", description: "Patients contributing frozen tumour for the expression screen, with individual model sizes unspecified" },
        { id: "p294-clear", trial, containedIn: "p294-treated", description: "Serum measurements without rash. The table and methods disagree on sample size and timing." },
        { id: "p294-rash", trial, containedIn: "p294-treated", description: "Serum measurements before and after rash. The table does not specify a unique patient count." },
      ],
    },
  },
  designs: { dipg: design("dipg-dmg"), hga: design("paediatric-high-grade-glioma") },
  limits: {
    count: "The preset target was a patient count. The discussion gives a different percentage from the main results for the same count.",
    early: "The study closed this group early. The percentage printed beside the count fits the treated group, although a patient with a partial dose was excluded from the main analysis.",
    pfs: "These estimates account for incomplete follow-up. After withdrawal, the team counted progression within six months and otherwise stopped counting follow-up at the last dose.",
    efs: "This analysis also counted withdrawal or stopping for toxicity as an event on the last day of treatment.",
    os: "The researchers counted survival from treatment start. The paper does not report a final death count by diagnosis.",
    exposure: "These counts describe treatment received. Continuing beyond the planned course was a decision for the family and doctor.",
    stopped: "This covers withdrawals for the stated reason only. It does not include every reason for stopping treatment.",
  },
  readings: [
    ["dipg-count", "dipg", "progression-free-survival", "count", "Six of 25 patients with diffuse intrinsic pontine glioma were alive without progression one year after starting treatment, meeting the study target."],
    ["hga-count", "hga", "progression-free-survival", "early", "Five patients with high-grade astrocytoma were alive without progression one year after starting treatment, below the study target."],
    ["dipg-pfs-year", "dipg", "progression-free-survival", "pfs", "For diffuse intrinsic pontine glioma the estimated chance of being alive without progression at one year was 29.6%."],
    ["hga-pfs-year", "hga", "progression-free-survival", "pfs", "For high-grade astrocytoma the estimated chance of being alive without progression at one year was 18%."],
    ["dipg-pfs", "dipg", "progression-free-survival", "pfs", "Median progression-free survival was 7.12 months for diffuse intrinsic pontine glioma."],
    ["hga-pfs", "hga", "progression-free-survival", "pfs", "Median progression-free survival was 9.02 months for high-grade astrocytoma."],
    ["dipg-efs", "dipg", "event-free-survival", "efs", "Median event-free survival was 6.9 months for diffuse intrinsic pontine glioma."],
    ["hga-efs", "hga", "event-free-survival", "efs", "Median event-free survival was 8.9 months for high-grade astrocytoma."],
    ["dipg-os", "dipg", "overall-survival", "os", "Median survival from treatment start was 12.1 months for diffuse intrinsic pontine glioma."],
    ["hga-os", "hga", "overall-survival", "os", "Median survival from treatment start was 17.4 months for high-grade astrocytoma."],
    ["dipg-complete", "dipg", "treatment-received", "exposure", "Six of 25 patients with diffuse intrinsic pontine glioma completed the planned course of cetuximab and irinotecan."],
    ["hga-complete", "hga", "treatment-received", "exposure", "Seven of 20 patients with high-grade astrocytoma completed the planned course of cetuximab and irinotecan."],
    ["dipg-extended", "dipg", "treatment-received", "exposure", "Three patients with diffuse intrinsic pontine glioma continued therapy beyond the planned course."],
    ["hga-extended", "hga", "treatment-received", "exposure", "One patient with high-grade astrocytoma continued therapy beyond the planned course."],
    ["dipg-preference", "dipg", "treatment-discontinuation", "stopped", "Five patients with diffuse intrinsic pontine glioma withdrew before progression at their own or a parent's request."],
    ["hga-preference", "hga", "treatment-discontinuation", "stopped", "Two patients with high-grade astrocytoma withdrew before progression at their own or a parent's request."],
    ["dipg-stop", "dipg", "treatment-discontinuation", "stopped", "One patient with diffuse intrinsic pontine glioma withdrew because of side effects after two cycles of cetuximab and irinotecan."],
  ],
  rules: {
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: { when: () => true, note: "The study had no concurrent comparison group. " },
  },
});
