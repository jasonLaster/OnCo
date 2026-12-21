import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Adjuvant Treatment After Surgery for Stage II or III Colon Cancer.
 * Covers IDEA/SCOT oxaliplatin duration, ATOMIC dMMR chemo-immunotherapy, QUASAR/MOSAIC fluoropyrimidine, and DYNAMIC ctDNA.
 */
export const report: DecisionReportNarrative = {
  decisionId: "colon-adjuvant-decision",
  questionTitle: "Which adjuvant chemotherapy, duration, or ctDNA strategy fits resected stage II or III colon cancer?",
  lede: {
    text: "After colon cancer surgery, adjuvant decisions pivot on stage, mismatch repair (MMR) status, T/N risk group, and age—balancing oxaliplatin's survival gain in stage III against cumulative nerve damage, adding atezolizumab for stage III dMMR disease, and using ctDNA or single-agent therapy to avoid overtreatment in stage II.",
    claims: [
      "colon-oxaliplatin-os-stage3",
      "colon-duration-neurotoxicity",
      "colon-dmmr-stage3-atomic-dfs",
      "colon-stage2-dynamic-chemo-reduction",
    ],
  },
  optionGroups: [
    {
      id: "stage-iii-pmmr-oxaliplatin",
      label: "Stage III pMMR: oxaliplatin doublet duration (3 vs 6 months)",
      summary: "Balancing disease-free survival and nerve-damage risk by T/N risk group and CAPOX versus FOLFOX choice.",
      options: ["opt-colon-capox-3m", "opt-colon-doublet-6m"],
    },
    {
      id: "stage-iii-dmmr",
      label: "Stage III dMMR: adding adjuvant immunotherapy",
      summary: "Chemo-immunotherapy with atezolizumab plus mFOLFOX6 from the ATOMIC trial.",
      options: ["opt-colon-atomic"],
    },
    {
      id: "stage-ii-and-older-deescalation",
      label: "Stage II & older adults: single-agent or ctDNA-guided care",
      summary: "Fluoropyrimidine without oxaliplatin for stage II or adults aged 70+, and postoperative ctDNA guidance in stage II.",
      options: ["opt-colon-fluoropyrimidine", "opt-colon-dynamic"],
    },
  ],
  comparabilityHeadline: "Direct trials compare oxaliplatin doublets vs fluoropyrimidine and 3 vs 6 months, while dMMR immunotherapy and stage II ctDNA answer distinct subgroup questions.",
  comparabilityNarrative: {
    text: "Direct randomized evidence compares oxaliplatin doublets against single-agent fluoropyrimidine (MOSAIC and ACCENT) and single-agent fluorouracil against observation (QUASAR), while IDEA and SCOT randomized 3 versus 6 months after regimen choice, ATOMIC added atezolizumab to mFOLFOX6 in stage III dMMR, and DYNAMIC randomized ctDNA-guided versus standard stage II management. Three key randomized gaps remain: no trial has reported adjuvant checkpoint blockade without chemotherapy in stage III dMMR, no dedicated RCT in older adults aged 70+ tests adding oxaliplatin in stage III, and CIRCULATE-US has not yet reported.",
    claims: [
      "colon-oxaliplatin-os-stage3",
      "colon-stage2-quasar-fluorouracil",
      "colon-duration-stage3-os",
      "colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr",
      "colon-no-reported-rct-oxaliplatin-dedicated-older-stage3",
      "colon-no-reported-circulate-us-result",
    ],
  },
  options: {
    "opt-colon-capox-3m": {
      shortName: "3 months of CAPOX (low-risk stage III)",
      studyLabel: "IDEA & SCOT",
      comparisonLabel: "vs 6 months of adjuvant chemo",
      cardSummary: {
        text: "In T1–3 N1 disease, 3 months of CAPOX matched 6 months for DFS in IDEA (3-year DFS 85.2% vs 83.2%, HR 0.87) and met OS non-inferiority in SCOT (5-year OS 82.5% vs 81.4%, HR 0.90), with far less grade 2+ neurotoxicity.",
        claims: [
          "colon-duration-low-risk-capox",
          "pool82-claim-p82-scot-low-capox",
          "pool82-claim-p82-scot-capox-os",
          "colon-duration-neurotoxicity",
        ],
      },
      detailNarrative: {
        text: "For low-risk (T1–3 N1) stage III pMMR colon cancer, 3 months of CAPOX gave similar disease-free survival to 6 months in IDEA (HR 0.87; 3-year DFS 85.2% vs 83.2%) and met non-inferiority for overall survival in SCOT (5-year OS 82.5% vs 81.4%, HR 0.90), while substantially cutting grade 2 or worse nerve damage.",
        claims: [
          "colon-duration-low-risk-capox",
          "pool82-claim-p82-scot-low-capox",
          "pool82-claim-p82-scot-capox-os",
          "colon-duration-neurotoxicity",
        ],
      },
      watchFor: {
        text: "Grade 3 or worse diarrhoea on CAPOX was more common in adults aged 70 or older than in younger patients (14.2% vs 11.2% in ACCENT and IDEA).",
        claims: ["colon-capox-diarrhoea-older"],
      },
    },
    "opt-colon-doublet-6m": {
      shortName: "6 months of CAPOX or FOLFOX",
      studyLabel: "IDEA, SCOT & MOSAIC",
      comparisonLabel: "Head-to-head vs Fluoropyrimidine / 3m",
      cardSummary: {
        text: "For T4 or N2 disease across both regimens, 6 months beat 3 months for DFS in IDEA (3m vs 6m HR 1.13; 5-year OS 72% vs 74.1%), especially with FOLFOX (1.16), at the cost of much more grade 2+ neurotoxicity.",
        claims: [
          "colon-duration-high-risk",
          "colon-duration-depends-on-regimen",
          "colon-duration-neurotoxicity",
        ],
      },
      detailNarrative: {
        text: "In high-risk (T4 or N2) stage III disease, 6 months of oxaliplatin-based chemotherapy improved disease-free survival over 3 months across FOLFOX and CAPOX combined (3m vs 6m HR 1.13), with the largest penalty for shorter treatment seen in FOLFOX (1.16) rather than CAPOX (HR 1.05 in T4/N2). Across all stage III disease, 5-year overall survival did not differ by duration (82.4% vs 82.8%, HR 1.02).",
        claims: [
          "colon-duration-high-risk",
          "colon-duration-depends-on-regimen",
          "colon-duration-high-risk-capox",
          "colon-duration-stage3-os",
        ],
      },
      watchFor: {
        text: "Grade 2 or worse neurotoxicity occurred far more often with 6 months than with 3 months of oxaliplatin (2,063 of 4,637 vs 752 of 4,696 in IDEA).",
        claims: ["colon-duration-neurotoxicity"],
      },
    },
    "opt-colon-atomic": {
      shortName: "Atezolizumab + mFOLFOX6 (stage III dMMR)",
      studyLabel: "ATOMIC",
      comparisonLabel: "vs mFOLFOX6 alone",
      cardSummary: {
        text: "Halved recurrence or death in resected stage III dMMR colon cancer (HR 0.50; 3-year DFS 86.3% vs 76.2%); grade 3–4 adverse events rose (84.1% vs 71.9%) and OS is not yet mature (5-year OS 89.7% vs 87.9%, HR 0.90).",
        claims: [
          "colon-dmmr-stage3-atomic-dfs",
          "colon-dmmr-stage3-atomic-safety",
          "colon-dmmr-stage3-atomic-os-immature",
        ],
      },
      detailNarrative: {
        text: "In ATOMIC for resected stage III dMMR colon cancer, adding atezolizumab to mFOLFOX6 followed by atezolizumab alone improved 3-year disease-free survival from 76.2% to 86.3% (HR 0.50). Overall survival remains immature at 45.8 months median follow-up (HR 0.90), and no randomized trial has yet reported adjuvant immunotherapy without chemotherapy in this setting.",
        claims: [
          "colon-dmmr-stage3-atomic-dfs",
          "colon-dmmr-stage3-atomic-os-immature",
          "colon-no-reported-rct-adjuvant-immunotherapy-alone-stage3-dmmr",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 84.1% of patients receiving atezolizumab plus mFOLFOX6 versus 71.9% receiving mFOLFOX6 alone.",
        claims: ["colon-dmmr-stage3-atomic-safety"],
      },
    },
    "opt-colon-fluoropyrimidine": {
      shortName: "Single-agent fluoropyrimidine (no oxaliplatin)",
      studyLabel: "QUASAR, MOSAIC & ACCENT",
      comparisonLabel: "Head-to-head vs Doublet / Observation",
      cardSummary: {
        text: "Lowered mortality (RR 0.82) and recurrence (RR 0.78) in QUASAR without oxaliplatin neurotoxicity; adding oxaliplatin showed no clear OS gain in stage II (MOSAIC HR 1.00) or adults aged 70+ (ACCENT OS HR 1.04), though it improved stage III OS overall (HR 0.80–0.82).",
        claims: [
          "colon-stage2-quasar-fluorouracil",
          "colon-oxaliplatin-no-os-stage2",
          "colon-oxaliplatin-older",
          "colon-oxaliplatin-os-stage3",
        ],
      },
      detailNarrative: {
        text: "Single-agent fluoropyrimidine reduced mortality and recurrence in QUASAR (mostly stage II disease), and adding oxaliplatin did not improve overall survival in stage II (10-year OS 78.4% vs 79.5%, HR 1.00). In adults aged 70 or older, ACCENT pooled analyses showed little oxaliplatin benefit (OS HR 1.04), though age interaction was inconclusive, no dedicated older-adult stage III RCT has reported survival, and across all ages oxaliplatin improved stage III overall survival (including stage III dMMR, adjusted HR 0.52).",
        claims: [
          "colon-stage2-quasar-fluorouracil",
          "colon-oxaliplatin-no-os-stage2",
          "colon-oxaliplatin-older",
          "colon-oxaliplatin-os-stage3",
          "colon-dmmr-stage3-oxaliplatin-benefit",
          "colon-no-reported-rct-oxaliplatin-dedicated-older-stage3",
        ],
      },
    },
    "opt-colon-dynamic": {
      shortName: "Postoperative ctDNA-guided care (stage II)",
      studyLabel: "DYNAMIC",
      comparisonLabel: "vs Standard management",
      cardSummary: {
        text: "Nearly halved stage II adjuvant chemotherapy use (15% vs 28%) while matching 2-year (93.5% vs 92.4%, HR 0.96) and 5-year recurrence-free survival (88.3% vs 87.2%, HR 1.01); CIRCULATE-US has not yet reported.",
        claims: [
          "colon-stage2-dynamic-chemo-reduction",
          "colon-stage2-dynamic-rfs-os",
          "colon-no-reported-circulate-us-result",
        ],
      },
      detailNarrative: {
        text: "In DYNAMIC for resected stage II colon cancer, using postoperative ctDNA to decide who receives chemotherapy cut chemotherapy exposure from 28% to 15% while maintaining non-inferior 2-year RFS (93.5% vs 92.4%) and similar 5-year RFS (88.3% vs 87.2%). Stage II dMMR data come from a small exploratory subgroup (5-year RFS 93.2% vs 96.2%), and CIRCULATE-US results are still awaited.",
        claims: [
          "colon-stage2-dynamic-chemo-reduction",
          "colon-stage2-dynamic-rfs-os",
          "colon-stage2-dmmr-dynamic-rfs",
          "colon-no-reported-circulate-us-result",
        ],
      },
    },
  },
  visitPrompt: "“Based on my exact T and N stage, MMR status, and age, should we consider 3 versus 6 months of CAPOX/FOLFOX, atezolizumab for stage III dMMR, or ctDNA-guided de-escalation—and how do we limit lasting nerve damage?”",
  reviewedOn: "2026-12-20",
};
