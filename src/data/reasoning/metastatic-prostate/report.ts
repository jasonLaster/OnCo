import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Metastatic Prostate Cancer (mHSPC & mCRPC).
 * Covers mHSPC doublet/triplet intensification and mCRPC sequencing (cabazitaxel, olaparib, Lu-PSMA-617 vs ARPI switch).
 */
export const report: DecisionReportNarrative = {
  decisionId: "metastatic-prostate-decision",
  questionTitle: "How should treatment be intensified in hormone-sensitive metastatic prostate cancer and sequenced once castration-resistant?",
  lede: {
    text: "In hormone-sensitive metastatic prostate cancer, adding an androgen-receptor pathway drug—or adding it alongside docetaxel in high-volume or de novo disease—extends survival far beyond ADT alone; once castration-resistant, switching to a second hormone-pathway drug consistently underperforms cabazitaxel, olaparib (with BRCA1/BRCA2/ATM alterations), and Lu-PSMA-617 on progression.",
    claims: [
      "mprost-titan-os",
      "mprost-arasens-os",
      "mprost-cross-resistance",
      "mprost-card-os",
      "mprost-profound-os",
    ],
  },
  optionGroups: [
    {
      id: "mhspc-adt-and-doublets",
      label: "Hormone-sensitive (mHSPC): ADT & doublet intensification",
      summary: "ADT alone (outperformed by doublets), ADT plus docetaxel in high-volume disease, and ADT plus abiraterone, enzalutamide, or apalutamide.",
      options: [
        "mprost-adt-alone",
        "mprost-adt-docetaxel",
        "mprost-adt-abiraterone",
        "mprost-adt-enzalutamide",
        "mprost-adt-apalutamide",
      ],
    },
    {
      id: "mhspc-triplets",
      label: "Hormone-sensitive (mHSPC): triplet regimens",
      summary: "Adding darolutamide (ARASENS) or abiraterone (PEACE-1, de novo) to ADT plus docetaxel, with the open question of whether docetaxel adds over an ARPI doublet.",
      options: [
        "mprost-triplet-darolutamide",
        "mprost-triplet-abiraterone",
      ],
    },
    {
      id: "mcrpc-after-arpi",
      label: "Castration-resistant (mCRPC) after a hormone-pathway drug",
      summary: "Hormone-pathway switch versus cabazitaxel (CARD), olaparib for BRCA1/BRCA2/ATM (PROfound), and Lu-PSMA-617 before or after a taxane (PSMAfore, VISION, TheraP).",
      options: [
        "mprost-arpi-switch",
        "mprost-cabazitaxel",
        "mprost-olaparib",
        "mprost-lu-psma-after-taxane",
        "mprost-lu-psma-before-taxane",
      ],
    },
  ],
  comparabilityHeadline: "Ten direct randomized comparisons anchor mHSPC doublets/triplets and mCRPC switches, but triplet vs ARPI doublet and Lu-PSMA-617 vs cabazitaxel OS lack phase 3 trials.",
  comparabilityNarrative: {
    text: "Direct phase 3 trials prove ADT doublets beat ADT alone (ARCHES HR 0.70, TITAN HR 0.65, STAMPEDE HR 0.63, CHAARTED high-volume HR 0.67), triplets beat ADT plus docetaxel (ARASENS HR 0.68, PEACE-1 HR 0.75), and cabazitaxel (CARD HR 0.64), olaparib (PROfound HR 0.69), and pre-taxane Lu-PSMA-617 (PSMAfore rPFS HR 0.49) beat switching ARPI. Two key gaps remain: no reported RCT compares a triplet directly against ADT plus the same hormone-pathway drug without docetaxel, and no phase 3 trial compares Lu-PSMA-617 against cabazitaxel for overall survival (TheraP was phase 2 with PSA response as primary endpoint).",
    claims: [
      "mprost-arches-os",
      "mprost-titan-os",
      "mprost-stampede-abiraterone-os",
      "mprost-chaarted-high-volume",
      "mprost-arasens-os",
      "mprost-peace1-os",
      "mprost-card-os",
      "mprost-profound-os",
      "mprost-psmafore-rpfs",
      "mprost-no-triplet-vs-arpi-doublet",
      "mprost-no-lu-vs-cabazitaxel-os-rct",
    ],
  },
  options: {
    "mprost-adt-alone": {
      shortName: "ADT alone (mHSPC)",
      studyLabel: "ARCHES / TITAN / STAMPEDE",
      comparisonLabel: "Head-to-head control arm",
      cardSummary: {
        text: "Outperformed on overall survival by adding enzalutamide (HR 0.70), apalutamide (HR 0.65), or abiraterone (HR 0.63) in hormone-sensitive metastatic disease.",
        claims: ["mprost-arches-os", "mprost-titan-os", "mprost-stampede-abiraterone-os"],
      },
      detailNarrative: {
        text: "Multiple randomized phase 3 trials demonstrated substantial survival reductions when adding an androgen-receptor pathway inhibitor to ADT compared with ADT alone.",
        claims: ["mprost-arches-os", "mprost-titan-os", "mprost-stampede-abiraterone-os"],
      },
    },
    "mprost-adt-docetaxel": {
      shortName: "ADT + docetaxel (high-volume mHSPC)",
      studyLabel: "CHAARTED / ARASENS",
      comparisonLabel: "Head-to-head vs ADT & vs Triplets",
      cardSummary: {
        text: "Extended ten-year survival over ADT alone in high-volume disease (20.9% vs 11.4%, HR 0.67) with no benefit in low-volume disease (HR 1.04), and was itself outperformed by adding darolutamide (HR 0.69).",
        claims: ["mprost-chaarted-high-volume", "mprost-chaarted-low-volume", "mprost-arasens-high-volume"],
      },
      detailNarrative: {
        text: "CHAARTED established durable survival gains from docetaxel only in high-volume mHSPC, not low-volume disease (HR 1.04). ARASENS and PEACE-1 subsequently showed that adding darolutamide or abiraterone to ADT plus docetaxel further extends survival.",
        claims: ["mprost-chaarted-high-volume", "mprost-chaarted-low-volume", "mprost-arasens-high-volume", "mprost-peace1-os"],
      },
    },
    "mprost-adt-abiraterone": {
      shortName: "ADT + abiraterone + prednisone (mHSPC)",
      studyLabel: "LATITUDE / STAMPEDE",
      comparisonLabel: "Head-to-head vs ADT alone",
      cardSummary: {
        text: "Extended survival over ADT alone in high-risk newly diagnosed disease (LATITUDE median 53.3 vs 36.5 months, HR 0.66) and broadly in STAMPEDE (HR 0.63; hazard ratio of 0.61 in metastatic disease); not tested head to head against triplets.",
        claims: ["mprost-latitude-os", "mprost-stampede-abiraterone-os", "mprost-no-triplet-vs-arpi-doublet"],
      },
      detailNarrative: {
        text: "Both LATITUDE and STAMPEDE proved large overall survival gains from adding abiraterone to ADT, while no reported RCT tests whether adding docetaxel improves survival over ADT plus abiraterone.",
        claims: ["mprost-latitude-os", "mprost-stampede-abiraterone-os", "mprost-no-triplet-vs-arpi-doublet"],
      },
    },
    "mprost-adt-enzalutamide": {
      shortName: "ADT + enzalutamide (mHSPC)",
      studyLabel: "ARCHES / ENZAMET",
      comparisonLabel: "Head-to-head vs ADT / older antiandrogen",
      cardSummary: {
        text: "Improved survival in ARCHES (5-year 66% vs 53%, HR 0.70) and ENZAMET (median 7.9 vs 5.8 years; 8-year 50% vs 40%, HR 0.73), without a direct trial against an ARPI-docetaxel triplet.",
        claims: ["mprost-arches-os", "mprost-enzamet-os", "mprost-no-triplet-vs-arpi-doublet"],
      },
      detailNarrative: {
        text: "Two large randomized trials confirmed durable survival gains for adding enzalutamide to ADT across mHSPC subgroups, with long-term follow-up through 8 years in ENZAMET.",
        claims: ["mprost-arches-os", "mprost-enzamet-os", "mprost-no-triplet-vs-arpi-doublet"],
      },
    },
    "mprost-adt-apalutamide": {
      shortName: "ADT + apalutamide (mHSPC)",
      studyLabel: "TITAN",
      comparisonLabel: "Head-to-head vs ADT + placebo",
      cardSummary: {
        text: "Prolonged final overall survival over ADT plus placebo (HR 0.65; 0.52 after adjustment for crossover), without a head-to-head comparison against triplet therapy.",
        claims: ["mprost-titan-os", "mprost-no-triplet-vs-arpi-doublet"],
      },
      detailNarrative: {
        text: "TITAN's final analysis confirmed a robust survival benefit for adding apalutamide to ADT in mHSPC, even with crossover from placebo.",
        claims: ["mprost-titan-os", "mprost-no-triplet-vs-arpi-doublet"],
      },
    },
    "mprost-triplet-darolutamide": {
      shortName: "ADT + docetaxel + darolutamide (mHSPC triplet)",
      studyLabel: "ARASENS",
      comparisonLabel: "Head-to-head vs ADT + docetaxel",
      cardSummary: {
        text: "Extended OS over ADT plus docetaxel overall (HR 0.68) and in high-volume disease (HR 0.69), while low-volume disease crossed no effect (HR 0.68, CI 0.41–1.13) and it was not tested against ADT plus darolutamide without docetaxel.",
        claims: ["mprost-arasens-os", "mprost-arasens-high-volume", "mprost-arasens-low-volume", "mprost-triplet-bridge"],
      },
      detailNarrative: {
        text: "ARASENS proved that adding darolutamide improves survival when docetaxel is given, especially in high-volume mHSPC, but neither ARASENS nor PEACE-1 proves that adding docetaxel improves survival over an ARPI doublet alone.",
        claims: [
          "mprost-arasens-os",
          "mprost-arasens-high-volume",
          "mprost-arasens-low-volume",
          "mprost-triplet-bridge",
          "mprost-no-triplet-vs-arpi-doublet",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 66.1% with darolutamide and 63.5% with placebo alongside docetaxel, led by neutropenia (33.7% and 34.2%).",
        claims: ["mprost-arasens-harms"],
      },
    },
    "mprost-triplet-abiraterone": {
      shortName: "ADT + docetaxel + abiraterone (de novo triplet)",
      studyLabel: "PEACE-1",
      comparisonLabel: "Head-to-head vs ADT + docetaxel",
      cardSummary: {
        text: "In de novo mHSPC treated with ADT and docetaxel, adding abiraterone prolonged OS (HR 0.75) and radiographic PFS (HR 0.50), with more grade 3+ adverse events (63% vs 52%, notably hypertension 22% vs 13%).",
        claims: ["mprost-peace1-os", "mprost-peace1-rpfs", "mprost-peace1-harms"],
      },
      detailNarrative: {
        text: "PEACE-1 showed clear radiographic progression-free and overall survival advantages from adding abiraterone to ADT plus docetaxel in de novo metastatic disease, though it did not test docetaxel against ADT plus abiraterone alone.",
        claims: ["mprost-peace1-os", "mprost-peace1-rpfs", "mprost-triplet-bridge", "mprost-no-triplet-vs-arpi-doublet"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events increased from 52% to 63%, driven largely by hypertension (22% vs 13%).",
        claims: ["mprost-peace1-harms"],
      },
    },
    "mprost-arpi-switch": {
      shortName: "Switch to other hormone-pathway drug (mCRPC)",
      studyLabel: "CARD / PROfound / PSMAfore",
      comparisonLabel: "Head-to-head control arm",
      cardSummary: {
        text: "Delayed progression less than the active alternative in all three trials (CARD, PROfound, PSMAfore) and had shorter survival than cabazitaxel (11.0 vs 13.6 months) and olaparib in BRCA1/2/ATM (14.7 vs 19.1 months).",
        claims: ["mprost-cross-resistance", "mprost-card-os", "mprost-profound-os", "mprost-psmafore-os"],
      },
      detailNarrative: {
        text: "Because of cross-resistance between abiraterone and enzalutamide, switching to the alternate ARPI lost on radiographic progression across CARD, PROfound, and PSMAfore, and lost on survival in CARD and PROfound; in PSMAfore, high crossover obscured intention-to-treat OS (HR 0.91 vs 0.59 crossover-adjusted).",
        claims: ["mprost-cross-resistance", "mprost-card-os", "mprost-profound-os", "mprost-psmafore-os"],
      },
    },
    "mprost-cabazitaxel": {
      shortName: "Cabazitaxel (post-docetaxel, early ARPI prog.)",
      studyLabel: "CARD / TheraP",
      comparisonLabel: "Head-to-head vs ARPI switch & Lu-PSMA-617",
      cardSummary: {
        text: "Extended OS (13.6 vs 11.0 months, HR 0.64) and imaging PFS (HR 0.54) over an ARPI switch in CARD, with similar 36-month restricted mean survival to Lu-PSMA-617 in phase 2 TheraP (19.6 vs 19.1 months) but more grade 3–4 events (53% vs 33%).",
        claims: ["mprost-card-os", "mprost-card-rpfs", "mprost-therap-os", "mprost-therap-harms"],
      },
      detailNarrative: {
        text: "After docetaxel and progression within 12 months on abiraterone or enzalutamide, CARD proved clear survival and progression gains for cabazitaxel over switching ARPI. No phase 3 trial compares cabazitaxel against Lu-PSMA-617 for overall survival.",
        claims: ["mprost-card-os", "mprost-card-rpfs", "mprost-no-lu-vs-cabazitaxel-os-rct"],
      },
      watchFor: {
        text: "Grade 3+ adverse events occurred in 56.3% in CARD (vs 52.4% on ARPI switch) and grade 3–4 events in 53% vs 33% on Lu-PSMA-617 in TheraP.",
        claims: ["mprost-card-harms", "mprost-therap-harms"],
      },
    },
    "mprost-olaparib": {
      shortName: "Olaparib (BRCA1 / BRCA2 / ATM mCRPC)",
      studyLabel: "PROfound",
      comparisonLabel: "Head-to-head vs ARPI switch",
      cardSummary: {
        text: "With a BRCA1, BRCA2, or ATM alteration after an ARPI, prolonged imaging PFS (7.4 vs 3.6 months, HR 0.34) and overall survival (19.1 vs 14.7 months, HR 0.69) despite control-arm crossover.",
        claims: ["mprost-profound-rpfs", "mprost-profound-os"],
      },
      detailNarrative: {
        text: "In PROfound's BRCA1, BRCA2, or ATM cohort progressing after a hormone-pathway drug, olaparib more than doubled median radiographic progression-free survival and significantly lengthened overall survival over switching ARPI.",
        claims: ["mprost-profound-rpfs", "mprost-profound-os"],
      },
    },
    "mprost-lu-psma-after-taxane": {
      shortName: "Lu-PSMA-617 (post-taxane, PSMA+ mCRPC)",
      studyLabel: "VISION / TheraP",
      comparisonLabel: "vs Standard care (no chemo) & vs Cabazitaxel",
      cardSummary: {
        text: "Extended OS over non-chemotherapy standard care in VISION (15.3 vs 11.3 months, HR 0.62) and raised PSA responses over cabazitaxel in phase 2 TheraP (66% vs 37%) with fewer grade 3–4 events (33% vs 53%), while 36-month survival was similar (19.1 months vs 19.6).",
        claims: ["mprost-vision-os", "mprost-therap-psa", "mprost-therap-harms", "mprost-therap-os"],
      },
      detailNarrative: {
        text: "For PSMA-PET-positive mCRPC after an ARPI and taxane, VISION proved overall survival benefit against standard care excluding chemotherapy, while phase 2 TheraP showed higher PSA response and lower grade 3–4 toxicity than cabazitaxel without a survival difference or phase 3 survival trial.",
        claims: ["mprost-vision-os", "mprost-therap-psa", "mprost-therap-os", "mprost-lu-or-cabazitaxel", "mprost-no-lu-vs-cabazitaxel-os-rct"],
      },
      watchFor: {
        text: "Grade 3 or higher adverse events occurred in 52.7% vs 38.0% with standard care in VISION (though lower than cabazitaxel in TheraP: 33% vs 53%).",
        claims: ["mprost-vision-harms", "mprost-therap-harms"],
      },
    },
    "mprost-lu-psma-before-taxane": {
      shortName: "Lu-PSMA-617 (pre-taxane, PSMA+ mCRPC)",
      studyLabel: "PSMAfore",
      comparisonLabel: "Head-to-head vs ARPI switch",
      cardSummary: {
        text: "Before any taxane in PSMA-positive mCRPC, delayed radiographic progression over an ARPI switch (median 11.60 vs 5.59 months, HR 0.49), with no significant intention-to-treat OS difference (24.48 vs 23.13 months, HR 0.91; crossover-adjusted hazard ratio 0.59).",
        claims: ["mprost-psmafore-rpfs", "mprost-psmafore-os"],
      },
      detailNarrative: {
        text: "PSMAfore showed strong radiographic progression-free survival gains for Lu-PSMA-617 before chemotherapy compared with switching hormone-pathway drug, while final intention-to-treat overall survival did not differ significantly after high control-arm crossover.",
        claims: ["mprost-psmafore-rpfs", "mprost-psmafore-os"],
      },
    },
  },
  visitPrompt: "“Given my disease volume and timing (or prior ARPI/taxane history, BRCA/HRR genetics, and PSMA PET scan), how do we weigh doublet versus triplet intensification—or cabazitaxel, olaparib, and Lu-PSMA-617?”",
  reviewedOn: "2026-12-20",
};
