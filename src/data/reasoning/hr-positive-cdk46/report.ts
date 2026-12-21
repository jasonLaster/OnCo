import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Adjuvant CDK4/6 Inhibitors in HR-Positive, HER2-Negative Early Breast Cancer.
 * Contrasts monarchE (abemaciclib), NATALEE (ribociclib), and PALLAS/PENELOPE-B (palbociclib) against endocrine therapy alone.
 */
export const report: DecisionReportNarrative = {
  decisionId: "hr-positive-cdk46-adjuvant-decision",
  questionTitle: "Should an adjuvant CDK4/6 inhibitor be added to endocrine therapy for HR-positive, HER2-negative early breast cancer?",
  lede: {
    text: "Adding abemaciclib for two years (monarchE) or ribociclib for three years (NATALEE) to adjuvant endocrine therapy reduced invasive recurrence in distinct high-risk stage II–III populations, whereas palbociclib showed no benefit in PALLAS or PENELOPE-B—and no randomized trial compares abemaciclib directly with ribociclib.",
    claims: [
      "hrpos-abemaciclib-idfs-node-positive",
      "hrpos-ribociclib-idfs-stage-ii-iii",
      "hrpos-palbociclib-no-idfs-benefit-pallas",
      "hrpos-no-cdk46-head-to-head",
    ],
  },
  optionGroups: [
    {
      id: "active-cdk46-escalation",
      label: "CDK4/6 inhibitors with demonstrated IDFS benefit",
      summary: "Adjuvant abemaciclib (2 years, high-risk node-positive) and ribociclib (3 years, stage II–III including selected node-negative).",
      options: ["opt-hrpos-abemaciclib", "opt-hrpos-ribociclib"],
    },
    {
      id: "baseline-and-null",
      label: "Endocrine therapy alone & null-trial comparator",
      summary: "Standard endocrine therapy alone and palbociclib, which failed to improve outcomes in two randomized adjuvant trials.",
      options: ["opt-hrpos-endocrine-alone", "opt-hrpos-palbociclib"],
    },
  ],
  comparabilityHeadline: "Each CDK4/6 inhibitor was tested directly against endocrine therapy alone, but no trial compares abemaciclib directly with ribociclib.",
  comparabilityNarrative: {
    text: "monarchE directly compared abemaciclib plus endocrine therapy against endocrine therapy alone (7-year IDFS 77.4% vs 70.9%, HR 0.734; 7-year OS 86.8% vs 85.0%, HR 0.842), NATALEE compared ribociclib plus an aromatase inhibitor against an aromatase inhibitor alone (6-year IDFS HR 0.741; descriptive OS HR 0.809), and PALLAS and PENELOPE-B found no benefit for palbociclib. Because eligibility, treatment duration, and endocrine partners differed, no trial compares abemaciclib and ribociclib head to head, and no randomized trial tests CDK4/6 inhibition with or after olaparib in germline BRCA carriers.",
    claims: [
      "hrpos-abemaciclib-idfs-node-positive",
      "hrpos-abemaciclib-os-node-positive",
      "hrpos-ribociclib-idfs-stage-ii-iii",
      "hrpos-ribociclib-os-stage-ii-iii",
      "hrpos-palbociclib-no-idfs-benefit-pallas",
      "hrpos-no-cdk46-head-to-head",
      "hrpos-no-cdk46-after-olaparib-gbrca",
    ],
  },
  options: {
    "opt-hrpos-abemaciclib": {
      shortName: "Abemaciclib + endocrine therapy (2 years)",
      studyLabel: "monarchE",
      comparisonLabel: "Head-to-head vs endocrine alone",
      cardSummary: {
        text: "Improved 7-year IDFS (77.4% vs 70.9%, HR 0.734) and 7-year overall survival (86.8% vs 85.0%, HR 0.842) in high-risk node-positive disease; raised grade 3+ adverse events to 49.7% vs 16.3%.",
        claims: [
          "hrpos-abemaciclib-idfs-node-positive",
          "hrpos-abemaciclib-os-node-positive",
          "hrpos-abemaciclib-toxicity",
        ],
      },
      detailNarrative: {
        text: "In monarchE for high-risk node-positive HR-positive, HER2-negative early breast cancer, two years of abemaciclib lowered invasive recurrence or death (HR 0.734) and improved primary overall survival at 76.2 months median follow-up (HR 0.842). In cohort 2 (1–3 positive nodes with Ki-67 20% or higher as the sole extra feature), the IDFS estimate remained imprecise (hazard ratio 0.827).",
        claims: [
          "hrpos-abemaciclib-idfs-node-positive",
          "hrpos-abemaciclib-os-node-positive",
          "hrpos-abemaciclib-cohort-2",
          "hrpos-no-cdk46-head-to-head",
        ],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events rose from 16.3% to 49.7%, venous thromboembolism occurred in 2.5% versus 0.6%, and 18.5% stopped abemaciclib for adverse events.",
        claims: ["hrpos-abemaciclib-toxicity"],
      },
    },
    "opt-hrpos-ribociclib": {
      shortName: "Ribociclib + aromatase inhibitor (3 years)",
      studyLabel: "NATALEE",
      comparisonLabel: "Head-to-head vs aromatase inhibitor alone",
      cardSummary: {
        text: "Improved IDFS across stage II–III disease (6-year HR 0.741; 4-year IDFS 88.5% vs 83.6%), including high-risk node-negative disease (HR 0.606), with a descriptive 6-year OS HR of 0.809.",
        claims: [
          "hrpos-ribociclib-idfs-stage-ii-iii",
          "hrpos-ribociclib-idfs-node-negative",
          "hrpos-ribociclib-os-stage-ii-iii",
        ],
      },
      detailNarrative: {
        text: "In NATALEE across broader stage II and III disease (including selected node-negative tumours), three years of ribociclib added to a nonsteroidal aromatase inhibitor lowered invasive recurrence or death (HR 0.741; 3-year IDFS 90.8% vs 88.1%, 4-year IDFS 88.5% vs 83.6%) and showed a descriptive 6-year overall survival HR of 0.809.",
        claims: [
          "hrpos-ribociclib-idfs-stage-ii-iii",
          "hrpos-ribociclib-idfs-node-negative",
          "hrpos-ribociclib-os-stage-ii-iii",
          "hrpos-no-cdk46-head-to-head",
        ],
      },
      watchFor: {
        text: "Grade 3 or worse liver-related events rose from 1.7% to 8.6% (leading 9.0% to stop vs 0.1%), and grade 3 or worse neutropenia affected 44.4% versus 0.9%.",
        claims: ["hrpos-ribociclib-liver-toxicity"],
      },
    },
    "opt-hrpos-palbociclib": {
      shortName: "Palbociclib + endocrine therapy (no benefit)",
      studyLabel: "PALLAS / PENELOPE-B",
      comparisonLabel: "Head-to-head vs endocrine alone",
      cardSummary: {
        text: "No significant IDFS improvement in PALLAS (5-year IDFS 84.2% vs 82.4%, HR 0.88) or in residual post-neoadjuvant disease in PENELOPE-B (HR 0.93).",
        claims: [
          "hrpos-palbociclib-no-idfs-benefit-pallas",
          "hrpos-palbociclib-no-benefit-residual-penelope-b",
        ],
      },
      detailNarrative: {
        text: "Two large randomized trials found no significant adjuvant benefit for palbociclib: PALLAS in stage II–III disease (HR 0.88 at 5 years) and PENELOPE-B in high-risk residual disease (HR 0.93). A weighted per-protocol analysis in PALLAS still found no clear benefit (HR 0.89), indicating early discontinuation did not explain the null result.",
        claims: [
          "hrpos-palbociclib-no-idfs-benefit-pallas",
          "hrpos-palbociclib-no-benefit-residual-penelope-b",
          "hrpos-palbociclib-discontinuation-does-not-explain-null",
        ],
      },
    },
    "opt-hrpos-endocrine-alone": {
      shortName: "Endocrine therapy alone",
      studyLabel: "monarchE / NATALEE control",
      comparisonLabel: "Control arm vs CDK4/6 escalation",
      cardSummary: {
        text: "Avoids CDK4/6 adverse events (grade 3+ events 16.3% vs 49.7% in monarchE; grade 3+ liver events 1.7% vs 8.6% in NATALEE), with higher recurrence risk in eligible high-risk groups.",
        claims: [
          "hrpos-abemaciclib-toxicity",
          "hrpos-ribociclib-liver-toxicity",
          "hrpos-abemaciclib-idfs-node-positive",
          "hrpos-ribociclib-idfs-stage-ii-iii",
        ],
      },
      detailNarrative: {
        text: "Endocrine therapy alone remains the baseline standard and carried substantially lower rates of severe diarrhoea, clots, neutropenia, and liver toxicity than adding a CDK4/6 inhibitor, at the cost of lower invasive disease-free survival in high-risk monarchE and NATALEE populations.",
        claims: [
          "hrpos-abemaciclib-toxicity",
          "hrpos-ribociclib-liver-toxicity",
          "hrpos-abemaciclib-idfs-node-positive",
          "hrpos-ribociclib-idfs-stage-ii-iii",
        ],
      },
    },
  },
  visitPrompt: "“Given my stage, nodal count, tumour grade, and any germline BRCA result, do I fit monarchE, NATALEE, or both—and how do we weigh 2 years of abemaciclib against 3 years of ribociclib or endocrine therapy alone?”",
  reviewedOn: "2026-12-20",
};
