import batch from "../paper-results-fulltext-pool416-w66-2026-12.json";
import { definePool, intervalSpansOne, type PoolDesign } from "./ingestion-pool";

// Pool 416 (wave 2026-12-w66):
// - PMID 28223062 (PMC5809128, Morris et al., Lancet Oncology 2017): NCI9673 single-arm phase 2 nivolumab in
//   previously treated unresectable metastatic anal squamous cell carcinoma (wired to anal-scc).
// - PMID 28472234 (PMC5671371, Huo et al., JAMA Oncology 2017): observational TCGA comparison of breast cancer
//   molecular features, germline heritability and breast cancer-free interval by African vs European ancestry
//   (no matching treatment-decision slice; kept unbound).

const metastaticAnal: PoolDesign = {
  slice: "anal-scc",
  population: {
    cancer: "metastatic-anal-cancer",
    analExtent: ["metastatic"],
    phase: ["metastatic-later-line"],
    analPriorPd1: ["none"],
  },
  intervention: ["nivolumab"],
  comparator: [],
  comparatorKind: "none",
};

const limits = {
  stage1: "This interim stage-one count reflects only the first enrolled patients before full accrual, and responses were investigator-assessed without central review.",
  response: "Radiographic responses were investigator-assessed without central review in a small single-arm cohort and cannot establish longer survival.",
  hivSubgroup: "Only a tiny subgroup of participants were HIV-positive, so the rate is imprecise and cannot establish outcomes in broader HIV-positive populations.",
  progression: "Progression counts and progression-free survival come from a small single-arm study with investigator-assessed scans and cannot show how nivolumab compares with chemotherapy or another immune checkpoint inhibitor.",
  survivalImmature: "Follow-up was short relative to median overall survival and fewer than half of participants had died by data cutoff, leaving upper confidence bounds wide or not estimable.",
  mortality: "Deaths attributed to progression reflect a small single-arm cohort over limited follow-up and cannot establish a survival benefit over another therapy.",
  safety: "Adverse event rates come from a small single-arm cohort with short follow-up, so rare or late immune-related toxic effects could be missed.",
  safetyHiv: "Only a tiny subgroup of HIV-positive participants with controlled infection were enrolled, so uncommon severe toxic effects cannot be ruled out.",
} as const;

export const pool416 = definePool({
  pool: 416,
  results: batch,
  prefix: "28223062-",
  designs: {
    nci: metastaticAnal,
  },
  limits,
  additions: {
    "anal-scc": {
      cohorts: [
        {
          id: "p416-nci9673-stage1",
          n: 12,
          containedIn: "anal-scc-nci",
          trial: "nci9673",
          description: "First stage of Simon optimal two-stage phase 2 NCI9673 nivolumab cohort",
        },
        {
          id: "p416-nci9673-hiv",
          n: 2,
          containedIn: "anal-scc-nci",
          trial: "nci9673",
          description: "HIV-positive subgroup with controlled infection in NCI9673 nivolumab cohort",
        },
        {
          id: "p416-nci9673-responders",
          n: 9,
          containedIn: "anal-scc-nci",
          trial: "nci9673",
          description: "Patients achieving partial or complete radiographic response to nivolumab in NCI9673",
        },
        {
          id: "p416-nci9673-cfdna",
          n: 30,
          containedIn: "anal-scc-nci",
          trial: "nci9673",
          description: "Patients with pretreatment plasma cell-free DNA sequencing in NCI9673",
        },
        {
          id: "p416-nci9673-hpv-tissue",
          n: 15,
          containedIn: "anal-scc-nci",
          trial: "nci9673",
          description: "Patients with archival pretreatment tumour tissue tested for HPV in NCI9673",
        },
        {
          id: "p416-nci9673-ihc",
          n: 13,
          containedIn: "anal-scc-nci",
          trial: "nci9673",
          description: "Patients with pretreatment tumour biopsies analysed by immunohistochemistry in NCI9673",
        },
        {
          id: "p416-nci9673-flow",
          n: 9,
          containedIn: "anal-scc-nci",
          trial: "nci9673",
          description: "Patients with fresh pretreatment tumour biopsies analysed by flow cytometry in NCI9673",
        },
      ],
      bindings: [],
      claims: [],
      defeaters: [],
    },
  },
  rules: {
    applicability(r, { result, limit }) {
      const notes: Record<string, string> = {};
      if (r.subgroup && !r.subgroup.prespecified) notes.subgroup = limit;
      if (r.analysis === "exploratory" || r.analysis === "post-hoc") notes.analysis = limit;
      if (r.analysis === "interim" || result === "28223062-os-median" || result === "28223062-os-1yr") {
        notes.immature = limit;
      }
      if (intervalSpansOne(r)) notes.imprecise = limit;
      return notes;
    },
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.endpointType === "safety" ? "rate-description" : "single-arm",
    uncontrolled: {
      when: () => true,
      note: "Everyone in this single-arm study received nivolumab without a control group. ",
    },
  },
  readings: [
    ["stage1-pr", "nci", "objective-response", "stage1",
      "In the first stage of the single-arm nivolumab study, 4 of 12 participants had a partial response."],
    ["cr", "nci", "complete-response", "response",
      "In the single-arm nivolumab study, 2 of 37 participants had a complete response."],
    ["pr", "nci", "objective-response", "response",
      "In the single-arm nivolumab study, 7 of 37 participants had a partial response."],
    ["hiv-pr", "nci", "objective-response", "hivSubgroup",
      "Among HIV-positive participants in the single-arm nivolumab study, 1 of 2 had a partial response."],
    ["progression-events", "nci", "clinical-progression", "progression",
      "By data cutoff at median follow-up of 10.1 months, 24 of 37 participants (65%) had disease progression while taking nivolumab."],
    ["pfs-median", "nci", "progression-free-survival", "progression",
      "Median progression-free survival from start of nivolumab was 4.1 months (95% confidence interval 3.0 to 7.9 months) among 37 participants."],
    ["pfs-6mo", "nci", "progression-free-survival", "progression",
      "Estimated 6-month progression-free survival from start of nivolumab was 38% (95% confidence interval 24% to 60%) among 37 participants."],
    ["os-median", "nci", "overall-survival", "survivalImmature",
      "Median overall survival from start of nivolumab was 11.5 months (95% confidence interval 7.1 months to not estimable) among 37 participants, with 16 deaths."],
    ["os-1yr", "nci", "overall-survival", "survivalImmature",
      "Estimated 1-year overall survival from start of nivolumab was 48% (95% confidence interval 32% to 74%) among 37 participants."],
    ["deaths-progression", "nci", "disease-specific-survival", "mortality",
      "By data cutoff at median follow-up of 10.1 months, 16 of 37 participants (43%) had died from disease progression."],
    ["tr-deaths", "nci", "adverse-event", "safety",
      "No treatment-related deaths occurred among 37 participants given nivolumab."],
    ["ae-grade3", "nci", "adverse-event", "safety",
      "Severe (grade 3) adverse events occurred in 5 of 37 participants given nivolumab."],
    ["sae", "nci", "adverse-event", "safety",
      "No serious adverse events were reported among 37 participants given nivolumab."],
    ["ae-discontinuation", "nci", "treatment-discontinuation", "safety",
      "No participants among 37 treated with nivolumab discontinued the study because of drug-related toxic effects."],
    ["hiv-ae-g34", "nci", "adverse-event", "safetyHiv",
      "No grade 3 or 4 adverse events occurred among the 2 HIV-positive participants given nivolumab."],
    ["ae-pneumonitis-steroids", "nci", "adverse-event", "safety",
      "Treatment-related grade 2 pneumonitis requiring corticosteroids and a temporary treatment break occurred in 1 of 37 participants given nivolumab."],
    ["ae-hypothyroidism-steroids", "nci", "adverse-event", "safety",
      "Autoimmune hypothyroidism requiring corticosteroids occurred in 1 of 37 participants given nivolumab."],
  ],
});
