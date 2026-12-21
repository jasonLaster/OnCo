import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Stage IV Non-Small-Cell Lung Cancer (First-Line & Post-Lorlatinib).
 * Covers EGFR intensification vs osimertinib alone, ALK inhibitors & post-lorlatinib chemo, and PD-L1/histology immunotherapy options.
 */
export const report: DecisionReportNarrative = {
  decisionId: "metastatic-nsclc-1l-decision",
  questionTitle: "Which first-line targeted or immunotherapy strategy fits stage IV NSCLC by driver mutation, PD-L1, and histology?",
  lede: {
    text: "First-line stage IV non-small-cell lung cancer treatment branches first by molecular testing: in EGFR-mutated disease, both FLAURA2 and MARIPOSA beat osimertinib alone on overall survival at the cost of much higher grade 3+ toxicity; in ALK-positive disease, alectinib and lorlatinib each beat crizotinib without a direct trial between them; and without an EGFR or ALK driver, PD-L1 level and histology guide immunotherapy alone versus chemo-immunotherapy or dual immunotherapy.",
    claims: [
      "mnsclc-flaura2-os",
      "mnsclc-mariposa-os",
      "mnsclc-no-alk-head-to-head",
      "mnsclc-keynote-024-os",
      "mnsclc-keynote-189-os",
    ],
  },
  optionGroups: [
    {
      id: "egfr-first-line",
      label: "EGFR-mutated first-line (exon 19 del / L858R)",
      summary: "Osimertinib alone versus two intensified regimens that directly beat osimertinib on overall survival (FLAURA2 and MARIPOSA).",
      options: [
        "opt-mnsclc-osimertinib",
        "opt-mnsclc-flaura2",
        "opt-mnsclc-mariposa",
      ],
    },
    {
      id: "alk-first-line-and-later",
      label: "ALK-rearranged first-line & post-lorlatinib",
      summary: "First-line alectinib and lorlatinib (each tested against crizotinib), plus platinum-pemetrexed after progression on lorlatinib.",
      options: [
        "opt-mnsclc-alectinib",
        "opt-mnsclc-lorlatinib",
        "opt-mnsclc-platinum-after-lorlatinib",
      ],
    },
    {
      id: "no-driver-pembrolizumab",
      label: "No EGFR/ALK driver: pembrolizumab-based first-line",
      summary: "Pembrolizumab alone at PD-L1 >=50%, or combined with histology-matched platinum chemotherapy across PD-L1 levels.",
      options: [
        "opt-mnsclc-pembrolizumab",
        "opt-mnsclc-keynote-189",
        "opt-mnsclc-keynote-407",
      ],
    },
    {
      id: "no-driver-nivo-ipi",
      label: "No EGFR/ALK driver: nivolumab + ipilimumab first-line",
      summary: "Chemotherapy-free dual immunotherapy (CheckMate 227) or dual immunotherapy with two cycles of chemotherapy (CheckMate 9LA).",
      options: [
        "opt-mnsclc-227-positive",
        "opt-mnsclc-227-negative",
        "opt-mnsclc-9la",
      ],
    },
  ],
  comparabilityHeadline: "Direct trials compare FLAURA2 and MARIPOSA against osimertinib alone, while FLAURA2 vs MARIPOSA, alectinib vs lorlatinib, and immunotherapy pairs lack head-to-head trials.",
  comparabilityNarrative: {
    text: "In EGFR-mutated NSCLC, FLAURA2 (HR 0.77) and MARIPOSA (HR 0.75) each directly improved overall survival over osimertinib alone, yet no randomized trial compares FLAURA2 against MARIPOSA. In ALK-positive disease, ALEX and CROWN both used crizotinib as control with no head-to-head comparison of alectinib versus lorlatinib and no final CROWN survival analysis. In driver-negative disease, INSIGNA survival results comparing immediate chemo-immunotherapy with sequential pembrolizumab then chemotherapy remain awaited.",
    claims: [
      "mnsclc-flaura2-os",
      "mnsclc-mariposa-os",
      "mnsclc-no-egfr-head-to-head",
      "mnsclc-no-alk-head-to-head",
      "mnsclc-await-crown-os",
      "mnsclc-await-insigna",
    ],
  },
  options: {
    "opt-mnsclc-osimertinib": {
      shortName: "Osimertinib alone (EGFR 1L)",
      studyLabel: "FLAURA / FLAURA2 / MARIPOSA",
      comparisonLabel: "Head-to-head vs FLAURA2 & MARIPOSA",
      cardSummary: {
        text: "Beat earlier EGFR inhibitors on PFS (18.9 vs 10.2 months) and OS (38.6 vs 31.8 months) with far fewer grade 3+ adverse events than FLAURA2 (34% vs 70%) or MARIPOSA (52% vs 80%), though both combinations beat it on survival.",
        claims: [
          "mnsclc-flaura-pfs",
          "mnsclc-flaura-os",
          "mnsclc-flaura2-harm",
          "mnsclc-mariposa-harm",
          "mnsclc-flaura2-os",
          "mnsclc-mariposa-os",
        ],
      },
      detailNarrative: {
        text: "Single-agent oral osimertinib remains the lower-toxicity benchmark in EGFR-mutated NSCLC (grade 3+ adverse events 34% in FLAURA2, 52% in MARIPOSA), while direct trials now show longer overall survival from adding platinum-pemetrexed (HR 0.77) or switching to amivantamab-lazertinib (HR 0.75).",
        claims: [
          "mnsclc-flaura-os",
          "mnsclc-flaura2-os",
          "mnsclc-mariposa-os",
          "mnsclc-flaura2-harm",
          "mnsclc-mariposa-harm",
        ],
      },
    },
    "opt-mnsclc-flaura2": {
      shortName: "Osimertinib + platinum/pemetrexed (EGFR 1L)",
      studyLabel: "FLAURA2",
      comparisonLabel: "Head-to-head vs Osimertinib alone",
      cardSummary: {
        text: "Extended median OS to 47.5 vs 37.6 months (HR 0.77) and PFS (HR 0.62) over osimertinib alone in non-squamous disease, with grade 3+ any-cause events in 70% vs 34%.",
        claims: ["mnsclc-flaura2-os", "mnsclc-flaura2-pfs", "mnsclc-flaura2-harm"],
      },
      detailNarrative: {
        text: "Adding platinum and pemetrexed to osimertinib improved both progression-free and overall survival in FLAURA2 (median OS 47.5 vs 37.6 months, HR 0.77). No randomized trial compares FLAURA2 against MARIPOSA.",
        claims: ["mnsclc-flaura2-os", "mnsclc-flaura2-pfs", "mnsclc-egfr-comparison", "mnsclc-no-egfr-head-to-head"],
      },
      watchFor: {
        text: "Grade 3 or higher any-cause adverse events occurred in 70% vs 34% with osimertinib alone, with new severe treatment-related events clustered most during induction chemotherapy.",
        claims: ["mnsclc-flaura2-harm", "wave9h-flaura2-induction-grade3-claim"],
      },
    },
    "opt-mnsclc-mariposa": {
      shortName: "Amivantamab + lazertinib (EGFR 1L)",
      studyLabel: "MARIPOSA",
      comparisonLabel: "Head-to-head vs Osimertinib alone",
      cardSummary: {
        text: "Improved PFS (23.7 vs 16.6 months, HR 0.70) and final OS (HR 0.75; 3-year OS 60% vs 51%) against osimertinib alone, with grade 3+ adverse events in 80% vs 52%.",
        claims: ["mnsclc-mariposa-pfs", "mnsclc-mariposa-os", "mnsclc-mariposa-harm"],
      },
      detailNarrative: {
        text: "MARIPOSA established longer progression-free survival and final overall survival (HR 0.75) for amivantamab plus lazertinib over osimertinib alone. Its relative survival benefit compared with FLAURA2 has not been tested head to head.",
        claims: ["mnsclc-mariposa-pfs", "mnsclc-mariposa-os", "mnsclc-egfr-comparison", "mnsclc-no-egfr-head-to-head"],
      },
      watchFor: {
        text: "Grade 3 or higher adverse events occurred in 80% with amivantamab plus lazertinib versus 52% with osimertinib alone.",
        claims: ["mnsclc-mariposa-harm"],
      },
    },
    "opt-mnsclc-alectinib": {
      shortName: "Alectinib (ALK 1L)",
      studyLabel: "ALEX",
      comparisonLabel: "vs Crizotinib (no RCT vs Lorlatinib)",
      cardSummary: {
        text: "Extended median PFS to 34.8 vs 10.9 months (HR 0.43) with fewer grade 3–5 events than crizotinib (41% vs 50%), while final OS remained uncertain (HR 0.78).",
        claims: ["mnsclc-alex-pfs", "mnsclc-alex-harm", "mnsclc-alex-os"],
      },
      detailNarrative: {
        text: "In ALEX, alectinib markedly prolonged disease control over crizotinib with a favourable toxicity profile, though final overall survival crossed no difference (HR 0.78) and no randomized trial compares alectinib with lorlatinib.",
        claims: ["mnsclc-alex-pfs", "mnsclc-alex-harm", "mnsclc-alex-os", "mnsclc-alk-comparison", "mnsclc-no-alk-head-to-head"],
      },
    },
    "opt-mnsclc-lorlatinib": {
      shortName: "Lorlatinib (ALK 1L)",
      studyLabel: "CROWN",
      comparisonLabel: "vs Crizotinib (no RCT vs Alectinib)",
      cardSummary: {
        text: "Estimated 7-year PFS was 55% vs 3% against crizotinib (HR 0.19), balanced against 72% grade 3–4 adverse events (vs 56%), 42% CNS adverse events in the five-year report, and no final OS analysis yet.",
        claims: ["mnsclc-crown-pfs", "mnsclc-alk-comparison", "mnsclc-crown-harm", "mnsclc-crown-cns-safety", "mnsclc-await-crown-os"],
      },
      detailNarrative: {
        text: "CROWN showed durable long-term disease control with lorlatinib over crizotinib (55% vs 3% progression-free at seven years), but final overall survival has not been reported and no direct comparison against alectinib exists.",
        claims: ["mnsclc-crown-pfs", "mnsclc-no-alk-head-to-head", "mnsclc-await-crown-os"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 72% vs 56% on crizotinib, and 42% had any-cause central nervous system adverse events in the five-year CROWN report.",
        claims: ["mnsclc-crown-harm", "mnsclc-crown-cns-safety"],
      },
    },
    "opt-mnsclc-platinum-after-lorlatinib": {
      shortName: "Platinum + pemetrexed (post-lorlatinib ALK)",
      studyLabel: "Pan-Asian ESMO guideline",
      comparisonLabel: "Guideline pathway (no trial effect size)",
      cardSummary: {
        text: "Recommended by the Pan-Asian adapted ESMO guideline for ALK-positive non-squamous NSCLC progressing on lorlatinib, without a quantified randomized benefit estimate.",
        claims: ["mnsclc-platinum-after-lorlatinib"],
      },
      detailNarrative: {
        text: "After progression on lorlatinib in ALK-positive non-squamous disease, the Pan-Asian adapted ESMO guideline recommends switching to pemetrexed plus a platinum drug.",
        claims: ["mnsclc-platinum-after-lorlatinib"],
      },
    },
    "opt-mnsclc-pembrolizumab": {
      shortName: "Pembrolizumab alone (PD-L1 >=50%)",
      studyLabel: "KEYNOTE-024 / PERSEE",
      comparisonLabel: "vs Chemo & vs Pembro + chemo",
      cardSummary: {
        text: "Delivered 31.9% vs 16.3% 5-year survival over chemotherapy (HR 0.62) in KEYNOTE-024; in PERSEE, omitting chemotherapy cut grade 3+ treatment-related events (19% vs 54%) with uncertain OS difference (HR 0.77) but shorter PFS (6.9 vs 16.1 months).",
        claims: ["mnsclc-keynote-024-os", "mnsclc-persee-harm", "mnsclc-persee-os", "mnsclc-persee-pfs"],
      },
      detailNarrative: {
        text: "For high PD-L1 disease without EGFR or ALK drivers, pembrolizumab alone beat chemotherapy on PFS (HR 0.50) and five-year OS (31.9% vs 16.3%). In PERSEE, adding chemotherapy lengthened median PFS (16.1 vs 6.9 months) with much more toxicity (54% vs 19%) and an uncertain survival advantage (HR 0.77).",
        claims: [
          "mnsclc-keynote-024-pfs",
          "mnsclc-keynote-024-os",
          "mnsclc-persee-pfs",
          "mnsclc-persee-os",
          "mnsclc-persee-harm",
        ],
      },
    },
    "opt-mnsclc-keynote-189": {
      shortName: "Pembrolizumab + platinum/pemetrexed (non-sq)",
      studyLabel: "KEYNOTE-189",
      comparisonLabel: "vs Chemotherapy alone",
      cardSummary: {
        text: "Improved five-year overall survival across PD-L1 groups in non-squamous NSCLC (19.4% vs 11.3%, HR 0.60); INSIGNA sequencing survival results remain awaited.",
        claims: ["mnsclc-keynote-189-os", "mnsclc-await-insigna"],
      },
      detailNarrative: {
        text: "KEYNOTE-189 established a durable five-year survival advantage for adding pembrolizumab to platinum and pemetrexed across PD-L1 subgroups in non-squamous disease, though INSIGNA has not yet reported whether immediate chemo-immunotherapy beats sequential therapy at PD-L1 >=1%.",
        claims: ["mnsclc-keynote-189-os", "mnsclc-await-insigna"],
      },
    },
    "opt-mnsclc-keynote-407": {
      shortName: "Pembrolizumab + carboplatin/taxane (squamous)",
      studyLabel: "KEYNOTE-407",
      comparisonLabel: "vs Chemotherapy alone",
      cardSummary: {
        text: "Improved five-year overall survival in squamous NSCLC over chemotherapy alone (18.4% vs 9.7%, HR 0.71).",
        claims: ["mnsclc-keynote-407-os"],
      },
      detailNarrative: {
        text: "In first-line squamous stage IV NSCLC without EGFR or ALK alterations, KEYNOTE-407 demonstrated longer five-year survival with pembrolizumab plus carboplatin and paclitaxel or nab-paclitaxel than with chemotherapy alone (18.4% vs 9.7%, HR 0.71).",
        claims: ["mnsclc-keynote-407-os"],
      },
    },
    "opt-mnsclc-227-positive": {
      shortName: "Nivolumab + ipilimumab (PD-L1 >=1%)",
      studyLabel: "CheckMate 227",
      comparisonLabel: "vs Chemotherapy alone",
      cardSummary: {
        text: "Chemotherapy-free dual immunotherapy improved seven-year survival to 19% vs 10% against chemotherapy alone (HR 0.78) in the primary PD-L1 >=1% population.",
        claims: ["mnsclc-checkmate-227-positive"],
      },
      detailNarrative: {
        text: "CheckMate 227 showed durable long-term survival for nivolumab plus ipilimumab over chemotherapy alone in PD-L1 >=1% disease (seven-year survival 19% vs 10%, HR 0.78).",
        claims: ["mnsclc-checkmate-227-positive"],
      },
    },
    "opt-mnsclc-227-negative": {
      shortName: "Nivolumab + ipilimumab (PD-L1 <1%)",
      studyLabel: "CheckMate 227 (separate stratum)",
      comparisonLabel: "vs Chemotherapy alone (non-primary)",
      cardSummary: {
        text: "In the separate, non-primary PD-L1 <1% stratum, seven-year survival was 14% with nivolumab plus ipilimumab versus 4% with chemotherapy alone (HR 0.64).",
        claims: ["mnsclc-checkmate-227-negative"],
      },
      detailNarrative: {
        text: "In patients with PD-L1 below 1%, CheckMate 227 reported seven-year overall survival of 14% vs 4% favouring nivolumab plus ipilimumab in a separate, non-primary trial analysis.",
        claims: ["mnsclc-checkmate-227-negative"],
      },
    },
    "opt-mnsclc-9la": {
      shortName: "Nivolumab + ipilimumab + 2 chemo cycles",
      studyLabel: "CheckMate 9LA",
      comparisonLabel: "vs 4 cycles chemotherapy alone",
      cardSummary: {
        text: "Improved six-year survival across PD-L1 levels to 16% vs 10% compared with four cycles of chemotherapy alone (HR 0.74).",
        claims: ["mnsclc-checkmate-9la-os"],
      },
      detailNarrative: {
        text: "Combining dual checkpoint blockade with two cycles of histology-specific platinum chemotherapy extended six-year overall survival over four cycles of chemotherapy alone (16% vs 10%, HR 0.74) across PD-L1 subgroups.",
        claims: ["mnsclc-checkmate-9la-os"],
      },
    },
  },
  visitPrompt: "“Based on my EGFR/ALK testing, histology, and PD-L1 score, how do we weigh the extra survival from intensified regimens against their higher side-effect burden—and what comes next if my cancer progresses?”",
  reviewedOn: "2026-12-20",
};
