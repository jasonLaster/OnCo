import type { DecisionModelInput } from "@/lib/reasoning/decision";
import {
  RESIDUAL_HER2,
  RESIDUAL_HER2_HR_POSITIVE_AFTER_TDM1,
  RESIDUAL_HER2_HR_POSITIVE_AFTER_TRASTUZUMAB,
  RESIDUAL_HER2_NODE_POSITIVE,
} from "./situations";

/**
 * Structured decision model for residual HER2-positive early breast cancer after neoadjuvant chemotherapy plus
 * HER2-directed therapy. Demonstrates disjunctive eligibility (`appliesTo` array for DESTINY-Breast05:
 * node-positive at surgery OR locally advanced / inoperable at diagnosis), claim-backed arguments for and against,
 * explicit absence claims under `uncertainties`, and prior-therapy sequencing (`requiresPrior`).
 */
export const decisions: DecisionModelInput[] = [
  {
    id: "her2-residual-adjuvant-decision",
    title: "Adjuvant therapy for residual invasive HER2-positive early breast cancer",
    situation: RESIDUAL_HER2,
    options: [
      {
        id: "opt-her2-tdxd",
        label: "Adjuvant trastuzumab deruxtecan (T-DXd)",
        // Disjunctive eligibility matching DESTINY-Breast05: ypN+ at surgery OR clinical stage III (inoperable proxy).
        appliesTo: [
          RESIDUAL_HER2_NODE_POSITIVE,
          { ...RESIDUAL_HER2, clinicalStage: ["III"] },
        ],
        intervention: ["trastuzumab-deruxtecan"],
        argumentsFor: [
          { claim: "her2-tdxd-idfs-vs-tdm1", summary: "Substantial 3-year IDFS advantage over T-DM1 in high-risk residual disease (DESTINY-Breast05)." },
          { claim: "her2-tdxd-after-dual-blockade", summary: "Enrolled mostly after modern dual HER2 neoadjuvant blockade (79% pertuzumab)." },
        ],
        argumentsAgainst: [
          { claim: "her2-tdxd-toxicity", summary: "Adjudicated ILD/pneumonitis rate (9.6% vs 1.6%) and 18% discontinuation." },
        ],
        uncertainties: ["her2-no-reported-os-benefit-tdxd"],
        conflictsWith: ["opt-her2-tdm1", "opt-her2-hp-continuation"],
      },
      {
        id: "opt-her2-tdm1",
        label: "Adjuvant trastuzumab emtansine (T-DM1)",
        appliesTo: RESIDUAL_HER2,
        intervention: ["trastuzumab-emtansine"],
        argumentsFor: [
          { claim: "her2-tdm1-idfs-residual", summary: "Proven 7-year IDFS benefit over trastuzumab across all residual HER2+ disease (KATHERINE)." },
          { claim: "her2-tdm1-os-residual", summary: "Proven 7-year overall survival benefit over trastuzumab (KATHERINE)." },
          { claim: "her2-tdm1-effect-after-dual-blockade", summary: "Consistent benefit after dual neoadjuvant blockade." },
        ],
        argumentsAgainst: [
          { claim: "her2-tdm1-toxicity", summary: "Higher grade 3+ adverse events (26.1% vs 15.7%) and discontinuation (18% vs 2.1%) than trastuzumab." },
          { claim: "her2-tdm1-cns-first-site", summary: "Does not reduce CNS as first site of recurrence." },
        ],
        uncertainties: ["her2-no-rct-tdm1-vs-dual-adjuvant-blockade"],
        conflictsWith: ["opt-her2-tdxd", "opt-her2-hp-continuation"],
      },
      {
        id: "opt-her2-neratinib",
        label: "Extended-adjuvant neratinib (HR-positive only)",
        appliesTo: [RESIDUAL_HER2_HR_POSITIVE_AFTER_TRASTUZUMAB, RESIDUAL_HER2_HR_POSITIVE_AFTER_TDM1],
        intervention: ["neratinib"],
        argumentsFor: [
          { claim: "her2-neratinib-after-trastuzumab", summary: "5-year IDFS and 8-year OS benefit in HR+ residual disease after adjuvant trastuzumab (ExteNET)." },
          { claim: "her2-neratinib-after-tdm1", summary: "Translation claim bridging ExteNET to patients who completed T-DM1." },
        ],
        argumentsAgainst: [
          { claim: "her2-neratinib-diarrhoea", summary: "40% grade 3 diarrhoea without mandated prophylaxis." },
        ],
        uncertainties: ["her2-no-rct-neratinib-after-adc"],
        requiresPrior: ["trastuzumab"],
      },
      {
        id: "opt-her2-hp-continuation",
        label: "Continue adjuvant trastuzumab plus pertuzumab",
        appliesTo: RESIDUAL_HER2,
        intervention: ["trastuzumab", "pertuzumab"],
        argumentsFor: [
          { claim: "her2-pertuzumab-node-positive-not-residual", summary: "Node-positive IDFS benefit in primary-surgery APHINITY." },
        ],
        argumentsAgainst: [
          { claim: "her2-tdm1-idfs-residual", summary: "KATHERINE established switching to T-DM1 over continuing trastuzumab for residual disease." },
        ],
        uncertainties: ["her2-no-rct-tdm1-vs-dual-adjuvant-blockade"],
        conflictsWith: ["opt-her2-tdxd", "opt-her2-tdm1"],
      },
    ],
  },
];
