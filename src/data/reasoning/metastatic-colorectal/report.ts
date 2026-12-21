import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Metastatic Colorectal Cancer (mCRC).
 * Covers dMMR immunotherapy, pMMR sidedness & RAS/BRAF first-line therapy, targeted second-line pathways, and refractory salvage.
 */
export const report: DecisionReportNarrative = {
  decisionId: "metastatic-colorectal-decision",
  questionTitle: "Which systemic therapy fits your metastatic colorectal cancer biomarkers, tumour side, and line of care?",
  lede: {
    text: "Systemic therapy for metastatic colorectal cancer depends first on mismatch-repair (dMMR/MSI-H), RAS, BRAF V600E, and HER2 testing, next on whether the primary tumour started on the left or right side of the colon, and finally on what prior chemotherapy and targeted drugs you have already received.",
    claims: ["mcrc-kn-pfs", "mcrc-left-os", "mcrc-breakwater-pfs", "mcrc-sunlight-os"],
  },
  optionGroups: [
    {
      id: "dmmr-immunotherapy",
      label: "Deficient mismatch repair (dMMR / MSI-H) immunotherapy",
      summary: "Single-agent pembrolizumab or dual nivolumab plus ipilimumab for checkpoint-eligible dMMR disease.",
      options: ["mcrc-pembrolizumab", "mcrc-nivo-ipi", "mcrc-nivo-ipi-later"],
    },
    {
      id: "pmmr-first-line",
      label: "First-line therapy for proficient mismatch repair (pMMR)",
      summary: "Sidedness-guided anti-EGFR vs bevacizumab doublets, intensive triplet therapy, and first-line BRAF V600E combination.",
      options: [
        "mcrc-panitumumab",
        "mcrc-bevacizumab",
        "mcrc-doublet-bev",
        "mcrc-triplet",
        "mcrc-breakwater",
      ],
    },
    {
      id: "second-line-and-biomarkers",
      label: "Second-line & biomarker-targeted therapies",
      summary: "Ramucirumab plus FOLFIRI, post-targeted chemo, and BRAF V600E, KRAS G12C, or HER2-directed regimens.",
      options: [
        "mcrc-raise",
        "mcrc-beacon",
        "mcrc-post-raf-chemo",
        "mcrc-sotorasib",
        "mcrc-tucatinib",
      ],
    },
    {
      id: "refractory-salvage",
      label: "Later-line chemorefractory therapies",
      summary: "Trifluridine-tipiracil plus bevacizumab and fruquintinib after standard chemotherapy.",
      options: ["mcrc-sunlight", "mcrc-fruquintinib"],
    },
  ],
  comparabilityHeadline: "These 15 regimens were evaluated in distinct biomarker-defined and line-specific trials rather than across a single shared comparison.",
  comparabilityNarrative: {
    text: "No randomised first-line trial directly compares pembrolizumab against nivolumab plus ipilimumab in dMMR metastatic colorectal cancer—CheckMate 8HW compared dual therapy against chemotherapy and against nivolumab alone, while KEYNOTE-177 compared pembrolizumab against chemotherapy. In pMMR disease, trials stratify separately by RAS, BRAF V600E, HER2, KRAS G12C, primary tumour sidedness, and treatment line, and no randomised first-line HER2 progression-free survival result for tucatinib plus trastuzumab with mFOLFOX has been reported.",
    claims: [
      "mcrc-no-direct-io",
      "mcrc-io-choice",
      "mcrc-side-interaction",
      "mcrc-no-first-line-her2-result",
    ],
  },
  options: {
    "mcrc-pembrolizumab": {
      shortName: "First-line pembrolizumab (dMMR)",
      studyLabel: "KEYNOTE-177",
      comparisonLabel: "vs Chemotherapy ± biologic",
      cardSummary: {
        text: "Longer average time progression-free over the first 24 months (13.7 vs 10.8 months) with far fewer severe events (33 of 153 vs 95 of 143); planned survival test missed threshold amid 62% crossover.",
        claims: ["mcrc-kn-pfs", "mcrc-kn-safety", "mcrc-kn-os", "mcrc-kn-switch"],
      },
      detailNarrative: {
        text: "KEYNOTE-177 showed five-year survival of 54.8% vs 44.2% with pembrolizumab over chemotherapy (with 62% of control patients later receiving checkpoint therapy), though progression curves crossed early and no trial directly compares pembrolizumab with nivolumab plus ipilimumab.",
        claims: ["mcrc-kn-pfs", "mcrc-kn-os", "mcrc-kn-switch", "mcrc-no-direct-io"],
      },
      watchFor: {
        text: "Early progression curves crossed against chemotherapy, and 15 patients stopped pembrolizumab for treatment-related events versus 10 on chemotherapy.",
        claims: ["mcrc-kn-pfs", "mcrc-kn-stop"],
      },
    },
    "mcrc-nivo-ipi": {
      shortName: "First-line nivolumab + ipilimumab (dMMR)",
      studyLabel: "CheckMate 8HW",
      comparisonLabel: "vs Chemotherapy and vs Nivolumab",
      cardSummary: {
        text: "24-month progression-free survival was 72% vs 14% against chemotherapy with fewer severe events (23% vs 48%), and dual therapy also beat nivolumab alone across lines (hazard ratio of 0.62).",
        claims: ["mcrc-cm-first-pfs", "mcrc-cm-first-safety", "mcrc-cm-all-pfs"],
      },
      detailNarrative: {
        text: "CheckMate 8HW demonstrated strong progression-free survival gains for nivolumab plus ipilimumab against chemotherapy in first line and against nivolumab alone across lines, without a direct trial against pembrolizumab.",
        claims: ["mcrc-cm-first-pfs", "mcrc-cm-all-pfs", "mcrc-no-direct-io"],
      },
      watchFor: {
        text: "Across lines, severe treatment-related adverse events were higher with dual immunotherapy than with nivolumab alone (22% vs 14%).",
        claims: ["mcrc-cm-all-safety"],
      },
    },
    "mcrc-nivo-ipi-later": {
      shortName: "Later-line nivolumab + ipilimumab (dMMR)",
      studyLabel: "CheckMate 8HW",
      comparisonLabel: "vs Nivolumab alone",
      cardSummary: {
        text: "In checkpoint-naive patients across lines, adding ipilimumab prolonged progression-free survival over nivolumab alone (hazard ratio of 0.62) with more severe events (22% vs 14%).",
        claims: ["mcrc-cm-all-pfs", "mcrc-cm-all-safety"],
      },
      detailNarrative: {
        text: "For dMMR disease previously treated with chemotherapy but new to checkpoint therapy, CheckMate 8HW showed longer progression-free survival with dual immunotherapy than nivolumab alone.",
        claims: ["mcrc-cm-all-pfs", "mcrc-cm-all-safety"],
      },
    },
    "mcrc-doublet-bev": {
      shortName: "FOLFOX or FOLFIRI + bevacizumab (RAS-mutant)",
      studyLabel: "ASCO guideline / FDA label",
      comparisonLabel: "Guideline first-line pathway",
      cardSummary: {
        text: "ASCO recommends doublet chemotherapy (commonly paired with anti-VEGF bevacizumab) for unresectable pMMR RAS-mutant metastatic disease.",
        claims: ["mcrc-first-doublet", "mcrc-us-label-bevacizumab"],
      },
      detailNarrative: {
        text: "For proficient mismatch repair, RAS-mutant, BRAF wild-type disease, doublet fluorouracil-based chemotherapy with bevacizumab is a standard first-line option.",
        claims: ["mcrc-first-doublet", "mcrc-us-label-bevacizumab"],
      },
      watchFor: {
        text: "US labelling warns of severe and sometimes fatal bleeding with bevacizumab.",
        claims: ["mcrc-bev-bleeding"],
      },
    },
    "mcrc-post-raf-chemo": {
      shortName: "Second-line chemo + bevacizumab (post-BRAF)",
      studyLabel: "FDA label",
      comparisonLabel: "Guideline second-line pathway",
      cardSummary: {
        text: "US labelling includes bevacizumab with intravenous fluorouracil-based chemotherapy as a second-line option after prior targeted therapy.",
        claims: ["mcrc-us-label-bevacizumab"],
      },
      detailNarrative: {
        text: "After progression on first-line BRAF-targeted therapy, fluorouracil-based chemotherapy plus bevacizumab is an established second-line systemic backbone.",
        claims: ["mcrc-us-label-bevacizumab", "mcrc-bev-bleeding"],
      },
      watchFor: {
        text: "Bevacizumab carries a warning for severe and sometimes fatal bleeding.",
        claims: ["mcrc-bev-bleeding"],
      },
    },
    "mcrc-panitumumab": {
      shortName: "Panitumumab + mFOLFOX6 (left-sided RAS/BRAF-WT)",
      studyLabel: "PARADIGM",
      comparisonLabel: "vs Bevacizumab + mFOLFOX6",
      cardSummary: {
        text: "Prolonged overall survival in left-sided RAS wild-type disease (HR 0.82; 5-year OS 32% vs 21%) despite similar PFS (13.1 vs 11.9 months, HR 1.00).",
        claims: ["mcrc-left-os", "mcrc-left-pfs"],
      },
      detailNarrative: {
        text: "PARADIGM and pooled EGFR-antibody analyses (interaction P < 0.001; left-sided HR 0.75) show overall survival benefit for anti-EGFR therapy specifically in left-sided RAS/BRAF wild-type tumours.",
        claims: ["mcrc-left-os", "mcrc-side-interaction", "mcrc-left-pfs"],
      },
      watchFor: {
        text: "Across tumour locations, severe adverse events occurred in 71.8% with panitumumab versus 64.9% with bevacizumab.",
        claims: ["mcrc-paradigm-safety"],
      },
    },
    "mcrc-bevacizumab": {
      shortName: "Bevacizumab + mFOLFOX6 (right-sided RAS/BRAF-WT)",
      studyLabel: "PARADIGM",
      comparisonLabel: "vs Panitumumab + mFOLFOX6",
      cardSummary: {
        text: "In right-sided RAS wild-type disease, progression-free survival favoured bevacizumab over panitumumab (9.4 vs 7.2 months) with no clear OS benefit for panitumumab (23.2 vs 20.2 months).",
        claims: ["mcrc-right-pfs", "mcrc-right-os", "mcrc-side-interaction"],
      },
      detailNarrative: {
        text: "Pooled analyses and PARADIGM show anti-EGFR benefit does not extend to right-sided primaries, making bevacizumab with mFOLFOX6 the standard biologic partner for right-sided RAS/BRAF wild-type disease.",
        claims: ["mcrc-right-pfs", "mcrc-right-os", "mcrc-side-interaction"],
      },
    },
    "mcrc-triplet": {
      shortName: "FOLFOXIRI + bevacizumab (triplet)",
      studyLabel: "TRIBE2",
      comparisonLabel: "vs Sequential FOLFOX then FOLFIRI + bev",
      cardSummary: {
        text: "Upfront triplet chemotherapy with planned reintroduction prolonged PFS2 over sequential doublets (19.2 vs 16.4 months, HR 0.74), with more grade 3–4 diarrhoea (17% vs 5%).",
        claims: ["mcrc-tribe-pfs", "mcrc-tribe-safety"],
      },
      detailNarrative: {
        text: "For fit patients meeting TRIBE2 criteria, upfront FOLFOXIRI plus bevacizumab prolonged second progression-free survival compared with starting mFOLFOX6 followed by FOLFIRI.",
        claims: ["mcrc-tribe-pfs", "mcrc-tribe-safety"],
      },
      watchFor: {
        text: "Grade 3 to 4 diarrhoea during first-line treatment occurred in 17% on FOLFOXIRI plus bevacizumab versus 5% on doublet therapy.",
        claims: ["mcrc-tribe-safety"],
      },
    },
    "mcrc-breakwater": {
      shortName: "First-line encorafenib + cetuximab + mFOLFOX6 (BRAF V600E)",
      studyLabel: "BREAKWATER",
      comparisonLabel: "vs Standard chemotherapy ± biologic",
      cardSummary: {
        text: "Prolonged PFS (12.8 vs 7.1 months, HR 0.53) and interim OS (30.3 vs 15.1 months, HR 0.49) in first-line BRAF V600E disease, with 81.5% vs 66.8% severe adverse events.",
        claims: ["mcrc-breakwater-pfs", "mcrc-breakwater-os", "mcrc-breakwater-safety"],
      },
      detailNarrative: {
        text: "BREAKWATER tested first-line encorafenib plus cetuximab and mFOLFOX6 in BRAF V600E-mutant mCRC (excluding checkpoint-eligible dMMR patients), showing large progression-free and interim overall survival improvements.",
        claims: ["mcrc-breakwater-pfs", "mcrc-breakwater-os"],
      },
      watchFor: {
        text: "Severe adverse events occurred in 81.5% on the targeted-chemotherapy combination versus 66.8% on standard care.",
        claims: ["mcrc-breakwater-safety"],
      },
    },
    "mcrc-raise": {
      shortName: "Second-line ramucirumab + FOLFIRI",
      studyLabel: "RAISE",
      comparisonLabel: "vs Placebo + FOLFIRI",
      cardSummary: {
        text: "Improved median overall survival after oxaliplatin and bevacizumab progression (13.3 vs 11.7 months, HR 0.844), with more severe neutropenia (38% vs 23%).",
        claims: ["mcrc-raise-os", "mcrc-raise-safety"],
      },
      detailNarrative: {
        text: "In RAISE for second-line progression after first-line bevacizumab, oxaliplatin, and fluoropyrimidine therapy, adding ramucirumab to FOLFIRI modestly lengthened overall survival.",
        claims: ["mcrc-raise-os", "mcrc-raise-safety"],
      },
      watchFor: {
        text: "Severe neutropenia occurred in 38% with ramucirumab plus FOLFIRI versus 23% with placebo plus FOLFIRI.",
        claims: ["mcrc-raise-safety"],
      },
    },
    "mcrc-beacon": {
      shortName: "Encorafenib + cetuximab (later-line BRAF V600E)",
      studyLabel: "BEACON CRC",
      comparisonLabel: "vs Irinotecan/FOLFIRI + cetuximab",
      cardSummary: {
        text: "Prolonged overall survival (HR 0.61) and progression-free survival (4.3 vs 1.5 months, HR 0.44) in previously treated BRAF V600E disease, with fewer severe events (57% vs 64%).",
        claims: ["mcrc-beacon-os", "mcrc-beacon-pfs", "mcrc-beacon-safety"],
      },
      detailNarrative: {
        text: "For BRAF V600E-mutant mCRC after 1 or 2 prior regimens without prior BRAF/EGFR targeting, BEACON CRC established chemotherapy-free encorafenib plus cetuximab over irinotecan-based control therapy.",
        claims: ["mcrc-beacon-os", "mcrc-beacon-pfs", "mcrc-beacon-safety"],
      },
    },
    "mcrc-sotorasib": {
      shortName: "Sotorasib 960 mg + panitumumab (KRAS G12C)",
      studyLabel: "CodeBreaK 300",
      comparisonLabel: "vs Trifluridine-tipiracil or regorafenib",
      cardSummary: {
        text: "Prolonged progression-free survival in chemorefractory KRAS G12C disease (HR 0.49) with 35.8% vs 43.1% grade 3+ treatment-related events; OS was not established (HR 0.70).",
        claims: ["mcrc-code-pfs", "mcrc-code-os", "mcrc-code-safety"],
      },
      detailNarrative: {
        text: "CodeBreaK 300 demonstrated progression-free survival benefit for higher-dose sotorasib plus panitumumab over standard salvage therapy in KRAS G12C-mutant chemorefractory mCRC, though the underpowered secondary OS analysis was not statistically significant.",
        claims: ["mcrc-code-pfs", "mcrc-code-os", "mcrc-code-safety"],
      },
    },
    "mcrc-tucatinib": {
      shortName: "Tucatinib + trastuzumab (HER2-amplified)",
      studyLabel: "MOUNTAINEER",
      comparisonLabel: "Single-arm cohorts (no control)",
      cardSummary: {
        text: "Achieved 39.3% confirmed response (38.1% primary) and 23.9 months median survival in single-arm cohorts of RAS wild-type, HER2-amplified chemorefractory disease.",
        claims: ["mcrc-mount-orr", "mcrc-mount-os"],
      },
      detailNarrative: {
        text: "MOUNTAINEER evaluated tucatinib plus trastuzumab without a control group in RAS wild-type HER2-amplified mCRC after prior chemotherapy, so survival benefit is unmeasured; first-line randomised PFS results are not yet reported.",
        claims: ["mcrc-mount-orr", "mcrc-mount-os", "mcrc-no-first-line-her2-result"],
      },
      watchFor: {
        text: "Grade 3+ hypertension occurred in 7% and 5.8% discontinued tucatinib due to adverse events.",
        claims: ["mcrc-mount-safety", "mcrc-mount-stop"],
      },
    },
    "mcrc-sunlight": {
      shortName: "Trifluridine-tipiracil + bevacizumab",
      studyLabel: "SUNLIGHT",
      comparisonLabel: "vs Trifluridine-tipiracil alone",
      cardSummary: {
        text: "Improved median overall survival (10.8 vs 7.5 months, HR 0.61) and PFS (5.6 vs 2.4 months, HR 0.44) in refractory mCRC, with higher grade 3–4 neutropenia (43.1% vs 32.1%).",
        claims: ["mcrc-sunlight-os", "mcrc-sunlight-pfs", "mcrc-sunlight-neutropenia"],
      },
      detailNarrative: {
        text: "SUNLIGHT showed adding bevacizumab to trifluridine-tipiracil substantially improved both progression-free and overall survival in patients with chemorefractory metastatic colorectal cancer.",
        claims: ["mcrc-sunlight-os", "mcrc-sunlight-pfs"],
      },
      watchFor: {
        text: "Grade 3 or 4 neutropenia occurred in 43.1% with the combination versus 32.1% with trifluridine-tipiracil alone.",
        claims: ["mcrc-sunlight-neutropenia"],
      },
    },
    "mcrc-fruquintinib": {
      shortName: "Fruquintinib (later salvage)",
      studyLabel: "FRESCO-2",
      comparisonLabel: "vs Placebo + supportive care",
      cardSummary: {
        text: "Improved median overall survival after prior trifluridine-tipiracil or regorafenib (7.4 vs 4.8 months, HR 0.66), with severe adverse events in 63% vs 50%.",
        claims: ["mcrc-fresco-os", "mcrc-fresco-safety"],
      },
      detailNarrative: {
        text: "In FRESCO-2 for heavily pretreated metastatic colorectal cancer after standard and prior salvage therapies, oral fruquintinib extended overall survival compared with placebo plus supportive care.",
        claims: ["mcrc-fresco-os", "mcrc-fresco-safety"],
      },
      watchFor: {
        text: "Severe adverse events occurred in 63% receiving fruquintinib versus 50% receiving placebo.",
        claims: ["mcrc-fresco-safety"],
      },
    },
  },
  visitPrompt: "“Do we have full results for mismatch repair (dMMR/MSI-H), RAS, BRAF V600E, and HER2—and how do my primary tumour side and fitness shape our first- and next-line choices?”",
  reviewedOn: "2026-12-20",
};
