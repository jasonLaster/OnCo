import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Residual HER2-Positive Early Breast Cancer.
 * Demonstrates a direct head-to-head RCT evidence ladder (DESTINY-Breast05 and KATHERINE) alongside maturity and ILD trade-offs.
 */
export const report: DecisionReportNarrative = {
  decisionId: "her2-residual-adjuvant-decision",
  questionTitle: "Which adjuvant therapy fits residual invasive HER2-positive breast cancer?",
  lede: {
    text: "When invasive HER2-positive cancer remains at surgery after neoadjuvant therapy, direct randomized trials anchor the escalation choices—balancing T-DXd's early recurrence reduction against its interstitial lung disease risk and T-DM1's mature 7-year survival data.",
    claims: ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-toxicity", "her2-tdm1-os-residual"],
  },
  optionGroups: [
    {
      id: "adjuvant-adc",
      label: "Primary adjuvant antibody-drug conjugates",
      summary: "Head-to-head randomized escalation options for residual invasive HER2-positive disease.",
      options: ["opt-her2-tdxd", "opt-her2-tdm1"],
    },
    {
      id: "extended-and-alternative",
      label: "Extended-adjuvant & continuation options",
      summary: "Extended neratinib for hormone-receptor-positive disease, and continuing trastuzumab plus pertuzumab.",
      options: ["opt-her2-neratinib", "opt-her2-hp-continuation"],
    },
  ],
  comparabilityHeadline: "Direct randomized trials compare T-DXd versus T-DM1 in high-risk residual disease, and T-DM1 versus trastuzumab across all residual disease.",
  comparabilityNarrative: {
    text: "DESTINY-Breast05 directly randomized T-DXd against T-DM1 in node-positive or initially inoperable residual disease (HR 0.47 for invasive disease-free survival at 30 months median follow-up; 3-year IDFS 92.4% vs 83.7%), while KATHERINE proved 7-year overall survival benefit for T-DM1 over trastuzumab (89.1% vs 84.4%). Overall survival for T-DXd is not yet reported, and no RCT directly compares T-DM1 against continuing trastuzumab plus pertuzumab.",
    claims: [
      "her2-tdxd-idfs-vs-tdm1",
      "her2-tdm1-os-residual",
      "her2-no-reported-os-benefit-tdxd",
      "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
    ],
  },
  options: {
    "opt-her2-tdxd": {
      shortName: "Adjuvant T-DXd",
      studyLabel: "DESTINY-Breast05",
      comparisonLabel: "Head-to-head vs T-DM1",
      cardSummary: {
        text: "3-year IDFS 92.4% vs 83.7% against T-DM1 (HR 0.47) in node-positive or stage III residual disease; adjudicated ILD occurred in 9.6% vs 1.6% and overall survival is not yet reported.",
        claims: ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-toxicity", "her2-no-reported-os-benefit-tdxd"],
      },
      detailNarrative: {
        text: "DESTINY-Breast05 enrolled high-risk residual HER2-positive patients (node-positive at surgery or clinical stage III; 79% after dual neoadjuvant HER2 blockade) and lowered the hazard of invasive disease or death against T-DM1 (HR 0.47). Overall survival has not yet been reported at 30 months median follow-up.",
        claims: ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-after-dual-blockade", "her2-no-reported-os-benefit-tdxd"],
      },
      watchFor: {
        text: "Adjudicated drug-related interstitial lung disease was 9.6% on T-DXd versus 1.6% on T-DM1 (including two fatal events), and 18% discontinued T-DXd for an adverse reaction.",
        claims: ["her2-tdxd-toxicity"],
      },
    },
    "opt-her2-tdm1": {
      shortName: "Adjuvant T-DM1",
      studyLabel: "KATHERINE",
      comparisonLabel: "Head-to-head vs Trastuzumab",
      cardSummary: {
        text: "Mature 7-year IDFS (80.8% vs 67.1%, HR 0.54) and 7-year overall survival gain (89.1% vs 84.4%, HR 0.66) across all residual HER2-positive disease.",
        claims: ["her2-tdm1-idfs-residual", "her2-tdm1-os-residual"],
      },
      detailNarrative: {
        text: "KATHERINE established switching from trastuzumab to T-DM1 across all residual invasive HER2-positive disease regardless of nodal status, with 8.4 years median follow-up proving both invasive disease-free survival and overall survival benefits.",
        claims: ["her2-tdm1-idfs-residual", "her2-tdm1-os-residual", "her2-tdm1-effect-after-dual-blockade"],
      },
      watchFor: {
        text: "Higher grade 3+ adverse events (26.1% vs 15.7%), 18% discontinuation, thrombocytopenia after neoadjuvant platinum, and no reduction in CNS as first recurrence site.",
        claims: ["her2-tdm1-toxicity", "her2-tdm1-cns-first-site"],
      },
    },
    "opt-her2-neratinib": {
      shortName: "Extended-adjuvant neratinib (HR+)",
      studyLabel: "ExteNET",
      comparisonLabel: "vs Placebo after trastuzumab",
      cardSummary: {
        text: "For HR-positive residual disease after completing trastuzumab (ExteNET); carries 40% grade 3 diarrhoea without mandated prophylaxis and has no randomized trial after T-DM1 or T-DXd.",
        claims: ["her2-neratinib-after-trastuzumab", "her2-neratinib-diarrhoea", "her2-no-rct-neratinib-after-adc"],
      },
      detailNarrative: {
        text: "ExteNET showed 5-year IDFS and 8-year OS benefit for one year of extended neratinib in HR-positive residual disease following adjuvant trastuzumab. Because ExteNET predated adjuvant ADCs, using neratinib after T-DM1 or T-DXd relies on a translation claim with no direct randomized trial.",
        claims: ["her2-neratinib-after-trastuzumab", "her2-neratinib-after-tdm1", "her2-no-rct-neratinib-after-adc"],
      },
    },
    "opt-her2-hp-continuation": {
      shortName: "Continue trastuzumab + pertuzumab",
      studyLabel: "APHINITY (primary surgery)",
      comparisonLabel: "No residual-disease RCT vs T-DM1",
      cardSummary: {
        text: "APHINITY studied node-positive disease after primary surgery rather than residual disease; KATHERINE established switching to T-DM1 over continuing trastuzumab.",
        claims: ["her2-pertuzumab-node-positive-not-residual", "her2-tdm1-idfs-residual", "her2-no-rct-tdm1-vs-dual-adjuvant-blockade"],
      },
      detailNarrative: {
        text: "While APHINITY demonstrated node-positive IDFS benefit for adding pertuzumab after primary surgery, no randomized trial compares continuing trastuzumab plus pertuzumab directly against switching to T-DM1 in residual post-neoadjuvant disease.",
        claims: ["her2-pertuzumab-node-positive-not-residual", "her2-tdm1-idfs-residual", "her2-no-rct-tdm1-vs-dual-adjuvant-blockade"],
      },
    },
  },
  visitPrompt: "“Based on my nodal status at surgery, hormone-receptor status, and baseline lung health, how do we weigh T-DXd's 3-year IDFS gain and ILD risk against T-DM1's mature 7-year survival data?”",
  reviewedOn: "2026-12-20",
};
