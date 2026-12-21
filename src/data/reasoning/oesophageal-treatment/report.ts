import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Oesophageal and Gastro-Oesophageal Junction Cancer.
 * Covers resectable perioperative FLOT vs CROSS + adjuvant nivolumab, and first-line advanced squamous/adenocarcinoma regimens.
 */
export const report: DecisionReportNarrative = {
  decisionId: "oesophageal-treatment-decision",
  questionTitle: "Which perioperative or first-line regimen fits locally advanced or advanced oesophageal cancer?",
  lede: {
    text: "Choices in oesophageal and junction cancer divide by histology and resectability: ESOPEC directly favoured perioperative FLOT over CROSS chemoradiation in resectable adenocarcinoma, CROSS plus adjuvant nivolumab anchors squamous and residual-disease pathways, and PD-L1-guided immunotherapy combinations outperform platinum-fluorouracil alone in advanced squamous disease.",
    claims: ["oes-eso-os", "oes-cross-sq", "oes-adj-dfs", "oes-key-sq-os", "oes-nc-pos"],
  },
  optionGroups: [
    {
      id: "resectable-perioperative-neoadjuvant",
      label: "Resectable locally advanced disease around surgery",
      summary: "Perioperative FLOT versus preoperative CROSS chemoradiation in adenocarcinoma, CROSS in squamous cancer, and adjuvant nivolumab for residual disease after chemoradiation.",
      options: ["oes-flot", "oes-cross-ad", "oes-cross-sq", "oes-adjuvant"],
    },
    {
      id: "advanced-squamous-first-line",
      label: "Advanced first-line squamous oesophageal cancer",
      summary: "Checkpoint immunotherapy combinations (pembrolizumab, nivolumab, tislelizumab, or nivolumab plus ipilimumab) compared against cisplatin and fluorouracil.",
      options: ["oes-pembro", "oes-nivo-chemo", "oes-dual", "oes-tisle", "oes-chemo"],
    },
    {
      id: "advanced-adenocarcinoma-first-line",
      label: "Advanced first-line oesophageal adenocarcinoma (CPS ≥10)",
      summary: "KEYNOTE-590 pembrolizumab plus platinum-fluorouracil for high-CPS tumours.",
      options: ["oes-pembro-adeno"],
    },
  ],
  comparabilityHeadline: "Direct trials compare FLOT vs CROSS and squamous checkpoint regimens vs chemo, while FLOT vs CROSS-plus-nivolumab and cross-immunotherapy choices lack trials.",
  comparabilityNarrative: {
    text: "ESOPEC directly randomized perioperative FLOT against preoperative CROSS chemoradiation in resectable adenocarcinoma (three-year survival 57.4% vs 50.7%, hazard ratio for death 0.70), while KEYNOTE-590 and CheckMate 648 directly compared pembrolizumab plus chemo, nivolumab plus chemo, and nivolumab plus ipilimumab against cisplatin and fluorouracil. However, no randomized trial compares perioperative FLOT against CROSS followed by planned adjuvant nivolumab for residual disease, nor pembrolizumab plus chemotherapy directly against nivolumab plus ipilimumab.",
    claims: [
      "oes-eso-os",
      "oes-key-sq-os",
      "oes-nc-pos",
      "oes-ni-pos",
      "oes-no-sequence",
      "oes-no-pembro-vs-dual",
    ],
  },
  options: {
    "oes-flot": {
      shortName: "Perioperative FLOT (adenocarcinoma)",
      studyLabel: "ESOPEC",
      comparisonLabel: "Head-to-head vs CROSS chemoradiation",
      cardSummary: {
        text: "Improved three-year survival (57.4% vs 50.7%, hazard ratio for death 0.70) and progression-free survival (HR 0.66) over CROSS in ESOPEC, with more grade 3+ events (58% vs 50%); no trial compares FLOT against CROSS plus planned adjuvant nivolumab.",
        claims: ["oes-eso-os", "oes-eso-pfs", "oes-eso-ae", "oes-no-sequence"],
      },
      detailNarrative: {
        text: "In locally advanced resectable oesophageal or junction adenocarcinoma, ESOPEC showed longer survival and delayed progression with perioperative FLOT versus preoperative chemoradiation, whereas the earlier Neo-AEGIS trial (mostly using non-FLOT chemotherapy) was inconclusive (hazard ratio for death 1.03).",
        claims: ["oes-eso-os", "oes-eso-pfs", "oes-neo-os", "oes-no-sequence"],
      },
      watchFor: {
        text: "Grade 3 or higher adverse events occurred in 58% starting FLOT versus 50% starting chemoradiation.",
        claims: ["oes-eso-ae"],
      },
    },
    "oes-cross-ad": {
      shortName: "Preoperative CROSS chemoradiation (adeno)",
      studyLabel: "CROSS & ESOPEC",
      comparisonLabel: "Head-to-head vs Perioperative FLOT",
      cardSummary: {
        text: "Extended median survival over surgery alone in CROSS adenocarcinoma (43.2 vs 27.1 months, HR 0.73), though ESOPEC directly favoured perioperative FLOT (three-year OS 50.7% vs 57.4%).",
        claims: ["oes-cross-ad", "oes-eso-os"],
      },
      detailNarrative: {
        text: "Preoperative chemoradiation remains an established pathway that permits adjuvant nivolumab if residual cancer remains after R0 resection, though no randomized trial compares CROSS plus planned adjuvant nivolumab directly against perioperative FLOT.",
        claims: ["oes-cross-ad", "oes-eso-os", "oes-cross-ae", "oes-no-sequence"],
      },
      watchFor: {
        text: "Grade 3 haematological toxicity occurred in 7% of patients starting preoperative chemoradiation in CROSS.",
        claims: ["oes-cross-ae"],
      },
    },
    "oes-cross-sq": {
      shortName: "Preoperative CROSS chemoradiation (squamous)",
      studyLabel: "CROSS",
      comparisonLabel: "vs Surgery alone",
      cardSummary: {
        text: "Extended median survival in resectable squamous cancer from 21.1 to 81.6 months (HR 0.48), with durable 10-year survival across histologies (38% vs 25%, HR 0.70).",
        claims: ["oes-cross-sq", "oes-cross-os"],
      },
      detailNarrative: {
        text: "CROSS established preoperative chemoradiation followed by surgery for locally advanced resectable squamous oesophageal cancer, delivering durable 10-year survival gains alongside 7% grade 3 blood toxicity.",
        claims: ["oes-cross-sq", "oes-cross-os", "oes-cross-ae"],
      },
    },
    "oes-adjuvant": {
      shortName: "Adjuvant nivolumab (residual R0 after CRT)",
      studyLabel: "CheckMate 577",
      comparisonLabel: "vs Placebo after CRT + R0 surgery",
      cardSummary: {
        text: "Doubled median disease-free survival (22.4 vs 11.0 months) in completely resected residual disease after chemoradiation and is approved by US, EU, and NICE; overall survival benefit remains uncertain.",
        claims: [
          "oes-adj-dfs",
          "oes-us-label-nivolumab-adjuvant",
          "oes-eu-label-nivolumab-adjuvant",
          "oes-nice-ta746",
        ],
      },
      detailNarrative: {
        text: "CheckMate 577 applies specifically to residual pathologic disease with clear margins after neoadjuvant chemoradiotherapy, delaying recurrence or death with regulatory and NICE backing while carrying higher severe side effects and treatment discontinuations.",
        claims: ["oes-adj-dfs", "oes-adj-ae", "oes-adj-stop"],
      },
      watchFor: {
        text: "Grade 3–4 treatment-related events occurred in 13% vs 6% and discontinuations in 9% vs 3% compared with placebo.",
        claims: ["oes-adj-ae", "oes-adj-stop"],
      },
    },
    "oes-pembro": {
      shortName: "Pembrolizumab + cisplatin/5-FU (squamous)",
      studyLabel: "KEYNOTE-590",
      comparisonLabel: "Head-to-head vs Cisplatin/5-FU",
      cardSummary: {
        text: "Improved squamous survival overall (HR 0.72), in CPS ≥1 (HR 0.69), and in CPS ≥10 (HR 0.60), plus five-year OS across histologies (10.6% vs 3.0%); US allows CPS ≥1 while EU and NICE restrict to CPS ≥10.",
        claims: [
          "oes-key-sq-os",
          "oes-key-positive-os",
          "oes-key-sq-high-os",
          "oes-key-os",
          "oes-us-label-pembrolizumab",
          "oes-eu-label-pembrolizumab",
          "oes-nice-ta737",
        ],
      },
      detailNarrative: {
        text: "KEYNOTE-590 delayed progression (HR 0.65) and improved survival in advanced squamous cancer with positive PD-L1 CPS, while benefit below CPS 1 was uncertain (HR 1.05). No randomized trial compares pembrolizumab plus chemo directly with nivolumab plus ipilimumab.",
        claims: ["oes-key-sq-pfs", "oes-key-low-os", "oes-no-pembro-vs-dual"],
      },
      watchFor: {
        text: "Severe treatment-related events occurred in 71.9% vs 67.6% and discontinuations in 21.1% vs 12.4% across tumour types.",
        claims: ["oes-key-ae", "oes-key-stop"],
      },
    },
    "oes-pembro-adeno": {
      shortName: "Pembrolizumab + cisplatin/5-FU (adeno CPS ≥10)",
      studyLabel: "KEYNOTE-590",
      comparisonLabel: "vs Placebo + chemotherapy",
      cardSummary: {
        text: "In CPS ≥10 across tumour types, improved overall survival (HR 0.62) and progression-free survival (HR 0.51), covered by US, EU, and NICE; note that squamous-specific subgroup estimates cannot isolate adenocarcinoma alone.",
        claims: [
          "oes-key-high-os",
          "oes-key-high-pfs",
          "oes-us-label-pembrolizumab",
          "oes-eu-label-pembrolizumab",
          "oes-nice-ta737",
        ],
      },
      detailNarrative: {
        text: "For advanced oesophageal adenocarcinoma with PD-L1 CPS ≥10, KEYNOTE-590 showed pooled high-CPS survival and PFS gains alongside five-year full-trial survival of 10.6% vs 3.0%, though separate squamous analyses do not isolate the adenocarcinoma effect.",
        claims: ["oes-key-high-os", "oes-key-os", "oes-key-sq-os", "oes-key-ae", "oes-key-stop"],
      },
    },
    "oes-nivo-chemo": {
      shortName: "Nivolumab + cisplatin/5-FU (squamous, PD-L1 ≥1%)",
      studyLabel: "CheckMate 648",
      comparisonLabel: "Head-to-head vs Cisplatin/5-FU",
      cardSummary: {
        text: "Prolonged survival in tumour-cell PD-L1 ≥1% (HR 0.62) and overall (HR 0.77) plus PFS (HR 0.67); approved in the US and EU for PD-L1 ≥1%, and recommended by NICE only if pembrolizumab plus chemo is unsuitable.",
        claims: [
          "oes-nc-pos",
          "oes-nc-all",
          "oes-nc-pfs",
          "oes-us-label-nivolumab-chemo",
          "oes-eu-label-nivolumab-chemo",
          "oes-nice-ta865",
        ],
      },
      detailNarrative: {
        text: "CheckMate 648 established both progression-free and overall survival gains for adding nivolumab to cisplatin and fluorouracil in PD-L1 tumour-cell-positive squamous oesophageal cancer, with higher toxicity than chemotherapy alone.",
        claims: ["oes-nc-pos", "oes-nc-pfs", "oes-nc-ae", "oes-nc-stop"],
      },
      watchFor: {
        text: "Grade 3–4 treatment-related events occurred in 49% vs 37% and drug discontinuations in 35% vs 21% compared with chemotherapy alone.",
        claims: ["oes-nc-ae", "oes-nc-stop"],
      },
    },
    "oes-dual": {
      shortName: "Nivolumab + ipilimumab (chemo-free, PD-L1 ≥1%)",
      studyLabel: "CheckMate 648",
      comparisonLabel: "Head-to-head vs Cisplatin/5-FU",
      cardSummary: {
        text: "Prolonged survival in tumour-cell PD-L1 ≥1% (HR 0.62) and overall (HR 0.77) without chemotherapy, with no clear PFS advantage (HR 1.03) and 33% grade 3–4 events.",
        claims: ["oes-ni-pos", "oes-ni-all", "oes-ni-pfs", "oes-ni-ae"],
      },
      detailNarrative: {
        text: "Approved in both the US and EU for PD-L1 ≥1% advanced squamous cancer, dual checkpoint blockade avoids cytotoxic chemotherapy while extending survival, though progression-free survival did not clearly improve and no trial compares it directly with pembrolizumab plus chemotherapy.",
        claims: [
          "oes-ni-pos",
          "oes-ni-pfs",
          "oes-us-label-nivolumab-ipilimumab",
          "oes-eu-label-nivolumab-ipilimumab",
          "oes-no-pembro-vs-dual",
        ],
      },
      watchFor: {
        text: "No clear progression-free survival delay over chemotherapy (HR 1.03), and grade 3–4 treatment-related events still occurred in 33%.",
        claims: ["oes-ni-pfs", "oes-ni-ae"],
      },
    },
    "oes-tisle": {
      shortName: "Tislelizumab + platinum chemo (squamous)",
      studyLabel: "RATIONALE-306",
      comparisonLabel: "vs Placebo + platinum chemo",
      cardSummary: {
        text: "Prolonged survival overall (HR 0.70) and in TAP ≥5% (HR 0.61) alongside PFS (HR 0.60); US covers PD-L1 ≥1 while EU covers TAP ≥5%.",
        claims: [
          "oes-rat-os",
          "oes-rat-tap-os",
          "oes-rat-pfs",
          "oes-us-label-tislelizumab",
          "oes-eu-label-tislelizumab",
        ],
      },
      detailNarrative: {
        text: "RATIONALE-306 demonstrated survival and progression-free survival benefits for adding tislelizumab to platinum-based chemotherapy in advanced squamous oesophageal cancer, with regulatory biomarker thresholds differing between the US and EU.",
        claims: ["oes-rat-os", "oes-rat-tap-os", "oes-rat-tap-ae", "oes-rat-stop"],
      },
      watchFor: {
        text: "Severe treatment-related events occurred in 70.2% vs 66.5% and discontinuations in 13.3% vs 6.5% compared with placebo.",
        claims: ["oes-rat-tap-ae", "oes-rat-stop"],
      },
    },
    "oes-chemo": {
      shortName: "Cisplatin + 5-FU alone (squamous)",
      studyLabel: "KEYNOTE-590 & CheckMate 648",
      comparisonLabel: "Head-to-head vs Checkpoint regimens",
      cardSummary: {
        text: "Had shorter survival than pembrolizumab plus chemo (HR 0.72), nivolumab plus chemo (HR 0.77), and nivolumab plus ipilimumab (HR 0.77), though benefit of adding pembrolizumab below CPS 1 was uncertain (HR 1.05).",
        claims: ["oes-key-sq-os", "oes-nc-all", "oes-ni-all", "oes-key-low-os"],
      },
      detailNarrative: {
        text: "Chemotherapy alone causes fewer severe treatment-related events than nivolumab plus chemotherapy (37% vs 49%) and remains relevant when PD-L1 expression is negative or checkpoint immunotherapy is unsuitable.",
        claims: ["oes-nc-ae", "oes-key-low-os", "oes-nc-all"],
      },
    },
  },
  visitPrompt: "“Is my oesophageal cancer squamous or adenocarcinoma, what are my exact PD-L1 CPS/TPS/TAP scores, and if resectable, how do we weigh FLOT versus CROSS plus adjuvant nivolumab?”",
  reviewedOn: "2026-12-20",
};
