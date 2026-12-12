import type { DecisionModelInput } from "@/lib/reasoning/decision";
import {
  ALK_RESECTED,
  EGFR_RESECTED,
  NO_DRIVER_II_IIIA_PDL1_1,
  NO_DRIVER_II_IIIA_PDL1_50,
  RESECTABLE_BEFORE_TREATMENT,
  RESECTED_II_IIIA,
} from "./situations";

// IMpower010's thresholds overlap. Show the more specific analysis at 50% or above
// and make the broader source population explicit for the remaining patients.
const afterPlatinum = {
  intervention: ["atezolizumab"],
  requiresPrior: ["cisplatin"],
  conflictsWith: ["opt-nsclc-osimertinib", "opt-nsclc-alectinib", "opt-nsclc-nivolumab", "opt-nsclc-pembrolizumab", "opt-nsclc-durvalumab"],
};
const atezolizumabSafety = {
  claim: "nsclc-adjuvant-checkpoint-safety",
  summary: "IMpower010 reported grade 3 or 4 events attributed to atezolizumab.",
};

// These are alternative courses starting before surgery. None isolates the effect
// of continuing the antibody after surgery.
const beforeSurgery = {
  uncertainties: ["nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io"],
};
const adjuvantCheckpoint = ["opt-nsclc-atezolizumab-pdl1-50", "opt-nsclc-atezolizumab-pdl1-1"];

export const decisions: DecisionModelInput[] = [
  {
    id: "nsclc-resected-adjuvant-decision",
    title: "Systemic treatment around surgery for non-small-cell lung cancer",
    situation: {
      cancer: "nsclc",
      phase: ["neoadjuvant", "adjuvant-after-primary-surgery"],
      lungStage: ["IB", "II", "IIIA", "IIIB"],
    },
    options: [
      {
        id: "opt-nsclc-osimertinib",
        label: "Adjuvant osimertinib for EGFR exon 19 deletion or L858R",
        appliesTo: EGFR_RESECTED,
        intervention: ["osimertinib"],
        argumentsFor: [
          { claim: "nsclc-osimertinib-os-egfr", summary: "Overall survival data were immature in the first ADAURA report. The planned final analysis showed longer survival with osimertinib than with placebo." },
          { claim: "nsclc-osimertinib-os-egfr-stage-ii-iiia", summary: "Survival also improved in the stage II to IIIA population within ADAURA." },
          { claim: "nsclc-osimertinib-dfs-after-chemotherapy", summary: "Disease-free survival also improved in patients who had already received chemotherapy." },
        ],
        argumentsAgainst: [
          { claim: "wave9h-laura-os-hr-claim", summary: "LAURA studied unresectable disease after chemoradiotherapy. Its interim survival result cannot answer the surgical question." },
          { claim: "nsclc-osimertinib-os-l858r-uncertain", summary: "The exploratory survival estimate for L858R includes the possibility of no benefit." },
        ],
        uncertainties: ["nsclc-no-rct-osimertinib-instead-of-chemotherapy", "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk"],
        conflictsWith: ["opt-nsclc-alectinib", ...adjuvantCheckpoint],
      },
      {
        id: "opt-nsclc-alectinib",
        label: "Adjuvant alectinib for ALK-positive disease (stage IB tumours at least 4 cm)",
        appliesTo: { ...ALK_RESECTED, adjuvantChemotherapy: ["not-given"] },
        intervention: ["alectinib"],
        argumentsFor: [
          { claim: "nsclc-alectinib-dfs-alk", summary: "ALINA showed longer disease-free survival with alectinib than with platinum chemotherapy." },
          { claim: "nsclc-ng122-adjuvant-alectinib", summary: "NICE covers completely removed ALK-positive tumours at stages II to IIIA. For stage IB, check the size on the report. The tumour must be at least 4 cm.",
            // The coarse stage parser sees II alone. The lung stage and the size requirement are both essential.
            scopeNote: { record: "nice-ng122-2024-03", branch: 0, dimension: "clinicalStage", option: "any", detected: ["II"] } },
        ],
        uncertainties: ["nsclc-no-reported-os-benefit-adjuvant-alectinib", "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk"],
        conflictsWith: ["opt-nsclc-osimertinib", "opt-nsclc-cisplatin", ...adjuvantCheckpoint],
      },
      {
        ...afterPlatinum,
        id: "opt-nsclc-atezolizumab-pdl1-50",
        label: "Atezolizumab after platinum chemotherapy for PD-L1 of 50% or more",
        appliesTo: NO_DRIVER_II_IIIA_PDL1_50,
        argumentsFor: [
          { claim: "nsclc-atezolizumab-os-pdl1-50", summary: "The exploratory IMpower010 subgroup without EGFR or ALK alterations had longer overall and disease-free survival." },
          { claim: "nsclc-ng122-adjuvant-atezolizumab", summary: "NICE uses this PD-L1 threshold after platinum chemotherapy in high-risk disease." },
        ],
        argumentsAgainst: [atezolizumabSafety],
      },
      {
        ...afterPlatinum,
        id: "opt-nsclc-atezolizumab-pdl1-1",
        label: "Atezolizumab after platinum chemotherapy for PD-L1 of 1% to 49% (evidence for 1% or more)",
        appliesTo: { ...NO_DRIVER_II_IIIA_PDL1_1, pdl1TumourCells: ["1-to-49"] },
        argumentsFor: [
          { claim: "nsclc-atezolizumab-dfs-pdl1-1", summary: "Disease-free survival improved in the pooled group with PD-L1 of 1% or more, which included high expressers and patients with EGFR or ALK alterations." },
        ],
        argumentsAgainst: [
          { claim: "nsclc-atezolizumab-os-pdl1-50", summary: "The exploratory survival signal at PD-L1 of 50% or more cannot establish benefit below that threshold." },
          { claim: "nsclc-atezolizumab-os-not-shown", summary: "The interim analysis did not establish an overall survival benefit in the pooled group." },
          { claim: "nsclc-ng122-adjuvant-atezolizumab", summary: "This range falls below the NICE threshold of 50%." },
          atezolizumabSafety,
        ],
      },
      {
        ...beforeSurgery,
        id: "opt-nsclc-nivolumab",
        label: "Nivolumab with chemotherapy before surgery only (CheckMate 816)",
        appliesTo: { ...RESECTABLE_BEFORE_TREATMENT, lungStage: ["II", "IIIA"] },
        intervention: ["nivolumab"],
        // Opdivo US label 14.3 (DailyMed, read 2026-12-12): "Platinum-doublet chemotherapy consisted of paclitaxel ...
        // and carboplatin ... (any histology); pemetrexed ... and cisplatin ... (non-squamous histology); or gemcitabine
        // ... and cisplatin ... (squamous histology)."
        coAdministered: [["paclitaxel", "carboplatin"], ["pemetrexed", "cisplatin"], ["gemcitabine", "cisplatin"]],
        argumentsFor: [
          { claim: "nsclc-neoadjuvant-nivolumab-os", summary: "Overall survival improved at the final analysis with three cycles before surgery." },
          { claim: "nsclc-neoadjuvant-nivolumab-efs", summary: "Event-free survival improved compared with chemotherapy alone." },
        ],
        conflictsWith: ["opt-nsclc-pembrolizumab", "opt-nsclc-durvalumab", ...adjuvantCheckpoint],
      },
      {
        ...beforeSurgery,
        id: "opt-nsclc-pembrolizumab",
        label: "Pembrolizumab with chemotherapy before surgery, then pembrolizumab after surgery (KEYNOTE-671)",
        appliesTo: RESECTABLE_BEFORE_TREATMENT,
        intervention: ["pembrolizumab"],
        // KEYNOTE-671 (NCT03425643, ClinicalTrials.gov arms, read 2026-12-12): "platinum doublet neoadjuvant
        // chemotherapy (NAC), consisting of cisplatin ... and either Gemcitabine ... or Pemetrexed".
        coAdministered: [["cisplatin", "gemcitabine"], ["cisplatin", "pemetrexed"]],
        argumentsFor: [
          { claim: "nsclc-perioperative-pembrolizumab-os", summary: "Overall survival improved with the full perioperative course." },
          { claim: "nsclc-perioperative-pembrolizumab-efs", summary: "The event-free survival advantage persisted at five years." },
        ],
        conflictsWith: ["opt-nsclc-nivolumab", "opt-nsclc-durvalumab", ...adjuvantCheckpoint],
      },
      {
        ...beforeSurgery,
        id: "opt-nsclc-durvalumab",
        label: "Durvalumab with chemotherapy before surgery, then durvalumab after surgery (AEGEAN)",
        appliesTo: { ...RESECTABLE_BEFORE_TREATMENT, stagingEdition: ["ajcc-8"] },
        intervention: ["durvalumab"],
        // AEGEAN (NCT03800134, ClinicalTrials.gov arms, read 2026-12-12): "cisplatin with pemetrexed; carboplatin with
        // pemetrexed; carboplatin with paclitaxel; cisplatin with gemcitabine (or carboplatin with gemcitabine for
        // patients who have comorbidities or who are unable to tolerate cisplatin ...)".
        coAdministered: [
          ["cisplatin", "pemetrexed"], ["carboplatin", "pemetrexed"], ["carboplatin", "paclitaxel"], ["cisplatin", "gemcitabine"], ["carboplatin", "gemcitabine"],
        ],
        argumentsFor: [
          { claim: "nsclc-perioperative-durvalumab-efs", summary: "Event-free survival improved in the efficacy population without documented EGFR or ALK alterations." },
        ],
        argumentsAgainst: [
          { claim: "nsclc-perioperative-durvalumab-os", summary: "AEGEAN had yet to establish longer overall survival at interim analysis." },
          { claim: "wave9h-pacific-os-hr-claim", summary: "PACIFIC measured survival after chemoradiotherapy for unresectable disease, a different setting from surgery." },
        ],
        conflictsWith: ["opt-nsclc-nivolumab", "opt-nsclc-pembrolizumab", ...adjuvantCheckpoint],
      },
      {
        id: "opt-nsclc-cisplatin",
        label: "Cisplatin-based chemotherapy after primary surgery",
        appliesTo: { ...RESECTED_II_IIIA, adjuvantChemotherapy: ["not-given"] },
        intervention: ["cisplatin"],
        argumentsFor: [
          { claim: "nsclc-cisplatin-adjuvant-os", summary: "LACE showed a survival benefit in stages II and III. No benefit was established in stage IB." },
          { claim: "nsclc-ng122-adjuvant-chemotherapy", summary: "NICE considers performance status, lymph node involvement and tumour size when assessing postoperative treatment." },
        ],
        conflictsWith: ["opt-nsclc-alectinib"],
      },
    ],
  },
];
