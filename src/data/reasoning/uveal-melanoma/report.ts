import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Uveal Melanoma.
 * Covers medium primary choroidal melanoma (COMS plaque vs enucleation), HLA-A*02:01-selected tebentafusp,
 * liver-directed hepatic perfusion trials (SCANDIUM, CHOPIN, FOCUS), and HLA-negative systemic immunotherapy (GEM-1402).
 */
export const report: DecisionReportNarrative = {
  decisionId: "uveal-melanoma-decision",
  questionTitle: "How do eye-sparing radiation, tebentafusp, and liver perfusion compare in uveal melanoma?",
  lede: {
    text: "Uveal melanoma decisions hinge on two clinical gates: for a medium-sized primary eye tumour, plaque brachytherapy matches eye removal on survival while keeping the eye at the cost of frequent vision loss; after spread, HLA-A*02:01 blood typing and liver disease extent govern access to tebentafusp, liver-directed melphalan perfusion, or dual checkpoint immunotherapy.",
    claims: ["um-coms-5y-os", "um-coms-vision", "um-202-os", "um-chopin-pfs"],
  },
  optionGroups: [
    {
      id: "primary-eye-tumour",
      label: "Primary medium-sized eye tumour",
      summary: "Direct COMS randomised comparison of iodine-125 plaque brachytherapy versus surgical eye removal (enucleation).",
      options: ["um-plaque-brachytherapy", "um-enucleation"],
    },
    {
      id: "metastatic-hla-positive",
      label: "Metastatic HLA-A*02:01-positive systemic therapy",
      summary: "Tebentafusp compared directly against investigator's choice first line, and bridged discussion after prior therapy.",
      options: [
        "um-tebentafusp",
        "um-investigators-choice",
        "um-tebentafusp-later",
      ],
    },
    {
      id: "liver-directed-perfusion",
      label: "Liver-directed melphalan perfusion (≤ 50% liver burden)",
      summary: "Isolated or percutaneous hepatic perfusion alone or combined with ipilimumab and nivolumab.",
      options: [
        "um-isolated-perfusion",
        "um-perfusion-ipilimumab-nivolumab",
        "um-perfusion-alone",
        "um-perfusion-after-treatment",
      ],
    },
    {
      id: "metastatic-hla-negative",
      label: "Metastatic HLA-A*02:01-negative systemic therapy",
      summary: "Dual checkpoint immunotherapy (nivolumab plus ipilimumab) when tebentafusp is not suitable by HLA type.",
      options: ["um-nivolumab-ipilimumab"],
    },
  ],
  comparabilityHeadline: "Three direct randomised pairs anchor eye preservation (COMS), first-line tebentafusp (IMCgp100-202), and adding immunotherapy to liver perfusion (CHOPIN).",
  comparabilityNarrative: {
    text: "COMS directly showed equivalent five-year (82% vs 81%) and 12-year mortality between iodine-125 plaque brachytherapy and enucleation. In untreated metastatic HLA-A*02:01-positive disease, IMCgp100-202 directly proved tebentafusp prolonged overall survival over single-agent investigator's choice (hazard ratio 0.51 primary; 0.68 after at least 36 months), and CHOPIN directly showed adding ipilimumab and nivolumab to percutaneous hepatic perfusion lifted one-year PFS (54.7% vs 15.8%, HR 0.34) with double the severe toxicity. FOCUS and GEM-1402 are single-arm cohorts without randomised comparators.",
    claims: [
      "um-coms-5y-os",
      "um-coms-12y-os",
      "um-202-os",
      "um-chopin-pfs",
      "um-chopin-safety",
      "um-focus-orr",
      "um-gem-os",
    ],
  },
  options: {
    "um-plaque-brachytherapy": {
      shortName: "Iodine-125 plaque brachytherapy",
      studyLabel: "COMS Medium Tumour Trial",
      comparisonLabel: "Head-to-head vs Enucleation",
      cardSummary: {
        text: "Preserves the eye with survival equivalent to enucleation at five years (82% vs 81%, RR 0.99) and 12 years (43% vs 41% died), though vision frequently declines.",
        claims: ["um-local-choice", "um-coms-5y-os", "um-coms-12y-os"],
      },
      detailNarrative: {
        text: "For medium-sized choroidal melanoma suitable for either approach, COMS established that iodine-125 plaque brachytherapy avoids eye removal without a demonstrated survival penalty.",
        claims: ["um-local-choice", "um-coms-5y-os", "um-coms-12y-os"],
      },
      watchFor: {
        text: "By three years after brachytherapy, an estimated 43% of eyes starting better than 20/200 dropped to 20/200 or worse, and 49% lost six or more lines of vision.",
        claims: ["um-coms-vision"],
      },
    },
    "um-enucleation": {
      shortName: "Eye removal (enucleation)",
      studyLabel: "COMS Medium Tumour Trial",
      comparisonLabel: "Head-to-head vs Plaque brachytherapy",
      cardSummary: {
        text: "Matched plaque brachytherapy on five-year survival (81% vs 82%) and 12-year all-cause mortality (41% vs 43%) in COMS.",
        claims: ["um-coms-5y-os", "um-coms-12y-os"],
      },
      detailNarrative: {
        text: "Surgical removal of the eye offers the same long-term survival as plaque brachytherapy for medium-sized tumours and remains an option when eye preservation is unsuitable or not preferred.",
        claims: ["um-coms-5y-os", "um-coms-12y-os"],
      },
    },
    "um-tebentafusp": {
      shortName: "First-line tebentafusp (HLA-A*02:01+)",
      studyLabel: "IMCgp100-202",
      comparisonLabel: "Head-to-head vs Investigator's choice",
      cardSummary: {
        text: "Prolonged overall survival (1-year OS 73% vs 59%, hazard ratio 0.51; 0.68 after at least 36 months) and 6-month PFS (31% vs 19%, HR 0.73), with low discontinuation (2% vs 5%).",
        claims: ["um-202-os", "um-202-pfs", "um-202-safety"],
      },
      detailNarrative: {
        text: "IMCgp100-202 established tebentafusp as the first systemic therapy proven to extend overall survival in untreated metastatic HLA-A*02:01-positive uveal melanoma compared with single-agent pembrolizumab, ipilimumab, or dacarbazine.",
        claims: ["um-202-os", "um-202-pfs"],
      },
      watchFor: {
        text: "Treatment-related rash (83%), fever (76%), and low blood pressure (38%) were common, though only 2% discontinued for side effects at three years.",
        claims: ["um-202-safety"],
      },
    },
    "um-investigators-choice": {
      shortName: "Single-agent pembrolizumab, ipilimumab, or dacarbazine",
      studyLabel: "IMCgp100-202 control arm",
      comparisonLabel: "Head-to-head vs Tebentafusp",
      cardSummary: {
        text: "Achieved lower 1-year survival (59% vs 73%) and shorter overall survival than tebentafusp in HLA-A*02:01-positive untreated metastatic uveal melanoma.",
        claims: ["um-202-os"],
      },
      detailNarrative: {
        text: "Single-agent checkpoint therapy or dacarbazine was directly outperformed on overall survival by tebentafusp in IMCgp100-202 for HLA-A*02:01-positive disease.",
        claims: ["um-202-os"],
      },
    },
    "um-tebentafusp-later": {
      shortName: "Later-line tebentafusp (HLA-A*02:01+)",
      studyLabel: "Bridged from IMCgp100-202",
      comparisonLabel: "Extrapolated from first-line RCT",
      cardSummary: {
        text: "Option to discuss in previously treated HLA-A*02:01-positive metastatic disease based on evidence carried over from untreated patients.",
        claims: ["um-later-tebentafusp", "um-202-safety"],
      },
      detailNarrative: {
        text: "Although IMCgp100-202 enrolled untreated patients, tebentafusp remains an option to discuss for previously treated HLA-A*02:01-positive metastatic uveal melanoma with the same rash, fever, and hypotension profile.",
        claims: ["um-later-tebentafusp", "um-202-safety"],
      },
    },
    "um-isolated-perfusion": {
      shortName: "Isolated hepatic perfusion (melphalan)",
      studyLabel: "SCANDIUM",
      comparisonLabel: "vs Best alternative care",
      cardSummary: {
        text: "Lifted tumour response (40% vs 4.5%) and median PFS (7.4 vs 3.3 months, HR 0.21) in liver-only disease, but missed its primary 24-month OS endpoint (46.5% vs 29.5%, P = 0.12).",
        claims: ["um-scandium-orr", "um-scandium-pfs", "um-scandium-os"],
      },
      detailNarrative: {
        text: "SCANDIUM tested surgical isolated hepatic perfusion with melphalan against best alternative care in untreated liver-only metastatic uveal melanoma with half or less liver involvement, improving liver disease control without proving a 24-month survival gain (median 21.7 vs 17.6 months, HR 0.64).",
        claims: ["um-scandium-orr", "um-scandium-pfs", "um-scandium-os"],
      },
      watchFor: {
        text: "SCANDIUM reported 11 treatment-related serious adverse events vs 7 in control, and one treatment-related death after perfusion.",
        claims: ["um-scandium-safety"],
      },
    },
    "um-perfusion-ipilimumab-nivolumab": {
      shortName: "Percutaneous hepatic perfusion + ipi/nivo",
      studyLabel: "CHOPIN",
      comparisonLabel: "Head-to-head vs Perfusion alone",
      cardSummary: {
        text: "Raised one-year progression-free survival from 15.8% to 54.7% (HR 0.34), at the cost of doubling grade 3–4 treatment-related toxicity (82% vs 41%) and one fatal triple M syndrome event.",
        claims: ["um-chopin-pfs", "um-chopin-safety"],
      },
      detailNarrative: {
        text: "In CHOPIN for untreated liver-only or liver-predominant metastatic uveal melanoma involving half or less of the liver, adding ipilimumab and nivolumab to percutaneous melphalan hepatic perfusion substantially delayed progression but markedly increased severe toxicity.",
        claims: ["um-chopin-pfs", "um-chopin-safety"],
      },
      watchFor: {
        text: "Grade 3 to 4 treatment-related side effects occurred in 82% (vs 41% with perfusion alone), including one death from treatment-related triple M syndrome.",
        claims: ["um-chopin-safety"],
      },
    },
    "um-perfusion-alone": {
      shortName: "First-line percutaneous hepatic perfusion alone",
      studyLabel: "CHOPIN",
      comparisonLabel: "Head-to-head vs Perfusion + ipi/nivo",
      cardSummary: {
        text: "Halved grade 3–4 treatment-related toxicity compared with adding ipilimumab-nivolumab (41% vs 82%), with lower one-year progression-free survival (15.8% vs 54.7%).",
        claims: ["um-chopin-safety", "um-chopin-pfs"],
      },
      detailNarrative: {
        text: "Percutaneous hepatic perfusion with melphalan alone serves as the lower-toxicity regional comparator in CHOPIN when avoiding severe combined immune toxicity is prioritized.",
        claims: ["um-chopin-safety", "um-chopin-pfs"],
      },
    },
    "um-perfusion-after-treatment": {
      shortName: "Percutaneous hepatic perfusion (previously treated)",
      studyLabel: "FOCUS",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In a single-arm cohort of 91 patients with liver-predominant spread involving half or less of the liver, 36.3% had tumour shrinkage lasting a median of 14 months.",
        claims: ["um-focus-orr"],
      },
      detailNarrative: {
        text: "FOCUS evaluated melphalan percutaneous hepatic perfusion without a control group, showing durable responses in liver-only or liver-predominant metastatic uveal melanoma.",
        claims: ["um-focus-orr", "um-focus-safety"],
      },
      watchFor: {
        text: "Serious thrombocytopenia occurred in 15.8% and serious neutropenia in 10.5% in FOCUS.",
        claims: ["um-focus-safety"],
      },
    },
    "um-nivolumab-ipilimumab": {
      shortName: "Nivolumab + ipilimumab (HLA-A*02:01-negative)",
      studyLabel: "GEM-1402",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Single-arm first-line cohort reported 51.9% 12-month survival, 12.7 months median OS, and 3.0 months median PFS, with forty percent grade 3–4 treatment-related toxicity in a separate study.",
        claims: ["um-gem-os", "um-gem-pfs", "um-nivo-ipi-safety"],
      },
      detailNarrative: {
        text: "When HLA-A*02:01 testing rules out tebentafusp, dual nivolumab plus ipilimumab is supported by single-arm phase II data (GEM-1402) rather than a randomised comparison.",
        claims: ["um-gem-os", "um-gem-pfs", "um-nivo-ipi-safety"],
      },
      watchFor: {
        text: "Median progression-free survival was short (3.0 months), and a separate single-arm study reported forty percent grade 3 or 4 treatment-related adverse events.",
        claims: ["um-gem-pfs", "um-nivo-ipi-safety"],
      },
    },
  },
  visitPrompt: "“If my melanoma is confined to the eye, how do my vision outlook and tumour size guide plaque radiation versus enucleation—and if it has spread, what is my HLA-A*02:01 status and liver burden?”",
  reviewedOn: "2026-12-20",
};
