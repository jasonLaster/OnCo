import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Childhood Neuroblastoma.
 * Covers infant observation, low-risk surgery, intermediate-risk response-adapted therapy, high-risk multi-phase sequence, and relapse.
 */
export const report: DecisionReportNarrative = {
  decisionId: "neuroblastoma-treatment-decision",
  questionTitle: "Which treatment phase and intensity fit your child's neuroblastoma risk group?",
  lede: {
    text: "Childhood neuroblastoma care ranges from careful observation or surgery alone in low-risk infants to a multi-phase high-risk sequence—combining induction chemotherapy, tandem autologous transplant, anti-GD2 immunotherapy (dinutuximab), and oral eflornithine—each anchored by distinct risk-group studies and safety monitoring.",
    claims: [
      "nbl-observation",
      "nbl-surgery",
      "nbl-tandem",
      "nbl-antibody",
      "nbl-dfmo",
    ],
  },
  optionGroups: [
    {
      id: "low-and-intermediate-risk",
      label: "Low-risk & intermediate-risk neuroblastoma",
      summary: "Expectant observation for selected infants, surgery for localised low-risk tumours, and response-adapted chemotherapy for intermediate risk.",
      options: ["nbl-observation", "nbl-surgery", "nbl-intermediate"],
    },
    {
      id: "high-risk-sequence",
      label: "High-risk neuroblastoma (sequential phases)",
      summary: "Step-by-step induction chemotherapy, tandem transplant consolidation, post-consolidation dinutuximab, and optional eflornithine maintenance.",
      options: [
        "nbl-induction",
        "nbl-tandem",
        "nbl-immunotherapy",
        "nbl-dfmo",
      ],
    },
    {
      id: "relapsed-or-refractory",
      label: "Relapsed or refractory neuroblastoma",
      summary: "Chemo-immunotherapy with irinotecan, temozolomide, dinutuximab, and GM-CSF from ANBL1221.",
      options: ["nbl-relapse"],
    },
  ],
  comparabilityHeadline: "These eight entries represent distinct risk groups and sequential phases of care rather than competing treatments for the same child.",
  comparabilityNarrative: {
    text: "Low-risk observation (ANBL00P2), localised surgery (P9641), intermediate-risk chemotherapy (ANBL0531), and relapsed chemo-immunotherapy (ANBL1221) come from single-arm Children's Oncology Group cohorts tailored to specific risk groups. Within high-risk disease, randomized phase trials tested tandem versus single transplant (ANBL0532) and adding anti-GD2 immunotherapy to isotretinoin (ANBL0032), whereas post-immunotherapy eflornithine (DFMO) rests on matched external-control comparisons with residual confounding risk.",
    claims: [
      "nbl-observation",
      "nbl-intermediate",
      "nbl-tandem",
      "nbl-antibody",
      "nbl-dfmo",
      "nbl-relapse",
    ],
  },
  options: {
    "nbl-observation": {
      shortName: "Expectant observation (infant adrenal mass)",
      studyLabel: "COG ANBL00P2",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "For selected young infants with a small isolated adrenal mass: only 16 of 83 families who chose observation ultimately needed surgery in ANBL00P2, guided by scheduled ultrasounds and urine tests.",
        claims: ["nbl-watch", "nbl-observation"],
      },
      detailNarrative: {
        text: "Selected young infants with a small isolated adrenal neuroblastoma can be followed closely without immediate operation; in COG ANBL00P2, 16 of 83 observed infants eventually underwent surgery.",
        claims: ["nbl-watch", "nbl-observation"],
      },
    },
    "nbl-surgery": {
      shortName: "Surgery for localised low-risk tumour",
      studyLabel: "COG P9641",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "For localised low-risk tumours outside infant observation, surgery with an experienced surgeon is standard; across P9641 (including children who also needed chemotherapy), five-year overall survival was 97%.",
        claims: ["nbl-resection", "nbl-surgery"],
      },
      detailNarrative: {
        text: "For localised low-risk neuroblastoma outside the infant observation group, surgical resection is discussed first. Across the P9641 low-risk cohort—which included children who required chemotherapy—five-year overall survival was 97%.",
        claims: ["nbl-resection", "nbl-surgery"],
      },
    },
    "nbl-intermediate": {
      shortName: "Response-adapted chemo (intermediate risk)",
      studyLabel: "COG ANBL0531",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Tumour biology and scan response guide chemotherapy length and surgery timing; in single-arm ANBL0531 (excluding MYCN amplification), 3-year overall survival was 94.9%.",
        claims: ["nbl-response", "nbl-intermediate"],
      },
      detailNarrative: {
        text: "In intermediate-risk neuroblastoma without MYCN amplification, ANBL0531 adjusted chemotherapy duration using tumour features and response, achieving 94.9% 3-year overall survival in a single-arm cohort.",
        claims: ["nbl-response", "nbl-intermediate"],
      },
    },
    "nbl-induction": {
      shortName: "High-risk induction chemotherapy",
      studyLabel: "NCI PDQ pathway",
      comparisonLabel: "First phase of high-risk sequence",
      cardSummary: {
        text: "Alternating multi-agent chemotherapy cycles designed to shrink disease before stem-cell collection and surgery.",
        claims: ["nbl-induction"],
      },
      detailNarrative: {
        text: "High-risk neuroblastoma treatment begins with alternating induction chemotherapy combinations, followed by surgical resection once the tumour responds and stem-cell collection for later transplant consolidation.",
        claims: ["nbl-induction"],
      },
    },
    "nbl-tandem": {
      shortName: "Tandem autologous transplant + radiotherapy",
      studyLabel: "COG ANBL0532",
      comparisonLabel: "vs Single autologous transplant",
      cardSummary: {
        text: "Improved 3-year event-free survival over single transplant (61.6% vs 48.4%, P = 0.006), while 3-year overall survival did not differ significantly (74.1% vs 69.1%, P = 0.25).",
        claims: ["nbl-consolidation", "nbl-tandem", "nbl-tandem-os"],
      },
      detailNarrative: {
        text: "In COG ANBL0532 (355 randomised children with high-risk neuroblastoma), tandem autologous stem-cell transplant raised 3-year event-free survival from 48.4% to 61.6% compared with a single transplant, though 3-year overall survival (74.1% vs 69.1%) was not statistically different.",
        claims: ["nbl-consolidation", "nbl-tandem", "nbl-tandem-os"],
      },
    },
    "nbl-immunotherapy": {
      shortName: "Dinutuximab + GM-CSF + isotretinoin",
      studyLabel: "COG ANBL0032",
      comparisonLabel: "vs Isotretinoin alone",
      cardSummary: {
        text: "Improved 2-year EFS (66% vs 46%) and estimated 2-year OS (86% vs 75%, unadjusted for interim looks) after consolidation; 52% had grade 3–4 pain in the original study and COG has since removed IL-2.",
        claims: ["nbl-antibody", "ossafe-anbl0032-os-test", "nbl-current", "nbl-pain"],
      },
      detailNarrative: {
        text: "In COG ANBL0032 for high-risk responders after consolidation, adding anti-GD2 antibody and cytokines to isotretinoin raised 2-year event-free survival from 46% to 66% and 2-year overall survival from 75% to 86% (stopped early without interim-analysis OS adjustment). Current COG protocols use dinutuximab with GM-CSF and isotretinoin without interleukin-2.",
        claims: ["nbl-antibody", "ossafe-anbl0032-os-test", "nbl-current"],
      },
      watchFor: {
        text: "Grade 3 or 4 pain occurred in 52% in the original immunotherapy group; dinutuximab can also cause nerve damage and capillary leak, and isotretinoin is contraindicated in pregnancy.",
        claims: ["nbl-pain", "nbl-nerve", "nbl-pregnancy"],
      },
    },
    "nbl-dfmo": {
      shortName: "Oral eflornithine (DFMO) after anti-GD2",
      studyLabel: "NMTRC003B / FDA external-control review",
      comparisonLabel: "vs External ANBL0032 controls",
      cardSummary: {
        text: "For children with at least a partial response after multimodal therapy including anti-GD2: associated with lower relapse (event-free survival hazard ratio of 0.48) and mortality (FDA primary overall survival hazard ratio of 0.32; overall HR 0.38) against external controls, with confounding risk.",
        claims: [
          "nbl-indication",
          "nbl-dfmo",
          "38917371-os-primary-claim",
          "37883734-os-overall-hr-claim",
        ],
      },
      detailNarrative: {
        text: "US approval for oral eflornithine covers relapse prevention after at least a partial response to prior multimodal high-risk therapy including anti-GD2 immunotherapy. Both event-free survival (hazard ratio of 0.48) and overall survival (FDA matched primary hazard ratio of 0.32; unmatched HR 0.38) favoured eflornithine against external COG ANBL0032 controls, though non-randomized external comparisons leave confounding possible.",
        claims: [
          "nbl-indication",
          "nbl-dfmo",
          "38917371-os-primary-claim",
          "37883734-os-overall-hr-claim",
        ],
      },
      watchFor: {
        text: "Check hearing, liver function, and blood counts before and during eflornithine therapy.",
        claims: ["nbl-monitor"],
      },
    },
    "nbl-relapse": {
      shortName: "Irinotecan + temozolomide + dinutuximab",
      studyLabel: "COG ANBL1221",
      comparisonLabel: "Single-arm relapse cohort",
      cardSummary: {
        text: "In relapsed or refractory neuroblastoma, 22 of 53 children had a complete or partial response in ANBL1221 without a control arm; grade 3+ pain occurred in 29.4% (15 of 51 treated children).",
        claims: ["nbl-relapse", "nbl-relapse-pain"],
      },
      detailNarrative: {
        text: "In COG ANBL1221 for relapsed or refractory neuroblastoma, irinotecan and temozolomide paired with dinutuximab and GM-CSF produced complete or partial responses in 22 of 53 children, though the non-randomized design cannot establish a survival gain.",
        claims: ["nbl-relapse"],
      },
      watchFor: {
        text: "Grade 3 or higher pain affected 29.4% (15 of 51 treated children) in ANBL1221, alongside dinutuximab risks of severe nerve pain, peripheral neuropathy, and capillary leak.",
        claims: ["nbl-relapse-pain", "nbl-nerve"],
      },
    },
  },
  visitPrompt: "“What is my child's exact risk group and MYCN status, which phase of the protocol are we deciding on right now, and what pain, hearing, or organ-recovery monitoring will we use at each step?”",
  reviewedOn: "2026-12-20",
};
