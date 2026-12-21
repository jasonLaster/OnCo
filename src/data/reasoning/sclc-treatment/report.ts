import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Small-Cell Lung Cancer (SCLC).
 * Covers limited-stage chemoradiotherapy/consolidation/brain monitoring, extensive-stage first-line & maintenance, and relapsed SCLC.
 */
export const report: DecisionReportNarrative = {
  decisionId: "sclc-treatment-decision",
  questionTitle: "Which treatment plan fits your stage and treatment point in small-cell lung cancer?",
  lede: {
    text: "Small-cell lung cancer decisions divide sharply by stage and treatment point—pairing durvalumab consolidation after chemoradiotherapy in limited-stage disease, first-line chemoimmunotherapy plus optional lurbinectedin maintenance and MRI-guided brain monitoring in extensive-stage disease, and tarlatamab after first-line platinum progression.",
    claims: [
      "sclc-adriatic-os",
      "sclc-impower-os",
      "sclc-imforte-os",
      "sclc-takahashi-os",
      "sclc-dellphi304-os",
    ],
  },
  optionGroups: [
    {
      id: "limited-stage-treatment",
      label: "Limited-stage SCLC: chemoradiation, consolidation & brain monitoring",
      summary: "Twice-daily vs once-daily thoracic radiotherapy, durvalumab consolidation (ADRIATIC), and PCI vs MRI surveillance.",
      options: [
        "sclc-thoracic-twice-daily",
        "sclc-thoracic-once-daily",
        "sclc-durvalumab-consolidation",
        "sclc-limited-pci-with-mri",
        "sclc-limited-mri",
      ],
    },
    {
      id: "extensive-stage-first-line",
      label: "Extensive-stage SCLC: first-line chemoimmunotherapy",
      summary: "Atezolizumab (IMpower133) or durvalumab (CASPIAN) added to platinum and etoposide.",
      options: ["sclc-atezolizumab-induction", "sclc-durvalumab-induction"],
    },
    {
      id: "extensive-stage-maintenance-and-brain",
      label: "Extensive-stage SCLC: maintenance & brain MRI vs PCI",
      summary: "Adding lurbinectedin to atezolizumab maintenance (IMforte), and scheduled brain MRI alone vs adding PCI (Takahashi).",
      options: [
        "sclc-lurbinectedin-maintenance",
        "sclc-atezolizumab-maintenance",
        "sclc-extensive-mri",
        "sclc-extensive-pci-with-mri",
      ],
    },
    {
      id: "relapsed-sclc",
      label: "Relapsed or progressive SCLC",
      summary: "Second-line tarlatamab versus chemotherapy (DeLLphi-304), later-line tarlatamab (DeLLphi-301), and withdrawn single-agent lurbinectedin history.",
      options: [
        "sclc-tarlatamab",
        "sclc-investigator-choice-chemotherapy",
        "sclc-tarlatamab-later-line-evidence",
        "sclc-lurbinectedin-relapse-evidence",
      ],
    },
  ],
  comparabilityHeadline: "Four head-to-head trials anchor thoracic RT, IMforte maintenance, extensive-stage brain MRI, and second-line tarlatamab; first-line IO and limited-stage MRI lack RCTs.",
  comparabilityNarrative: {
    text: "Direct randomized comparisons exist for twice-daily versus once-daily thoracic radiotherapy (CONVERT), lurbinectedin plus atezolizumab versus atezolizumab maintenance (IMforte), scheduled brain MRI alone versus MRI plus prophylactic cranial irradiation in extensive-stage SCLC (Takahashi), and tarlatamab versus investigator-choice chemotherapy after platinum progression (DeLLphi-304). Two notable gaps remain: no randomized trial compares first-line atezolizumab against durvalumab chemoimmunotherapy, and no final peer-reviewed RCT has reported overall survival for MRI surveillance alone versus PCI in limited-stage SCLC.",
    claims: [
      "sclc-convert-os",
      "sclc-imforte-os",
      "sclc-takahashi-os",
      "sclc-dellphi304-os",
      "sclc-no-head-to-head",
      "sclc-limited-pci-survival-gap",
    ],
  },
  options: {
    "sclc-thoracic-twice-daily": {
      shortName: "Twice-daily thoracic RT + cisplatin/etoposide",
      studyLabel: "CONVERT",
      comparisonLabel: "Head-to-head vs Once-daily RT",
      cardSummary: {
        text: "Remains the benchmark schedule in limited-stage SCLC: once-daily radiotherapy failed to show superior survival in CONVERT (median 25 vs 30 months).",
        claims: ["sclc-convert-os"],
      },
      detailNarrative: {
        text: "In CONVERT for limited-stage SCLC with concurrent cisplatin and etoposide, once-daily thoracic radiotherapy did not beat twice-daily radiotherapy for overall survival (median 25 vs 30 months), keeping twice-daily radiotherapy as the standard benchmark.",
        claims: ["sclc-convert-os"],
      },
    },
    "sclc-thoracic-once-daily": {
      shortName: "Once-daily thoracic RT + cisplatin/etoposide",
      studyLabel: "CONVERT",
      comparisonLabel: "Head-to-head vs Twice-daily RT",
      cardSummary: {
        text: "Failed to demonstrate superiority over twice-daily radiotherapy in CONVERT (median survival 25 vs 30 months), leaving true equivalence uncertain in a superiority design.",
        claims: ["sclc-convert-os"],
      },
      detailNarrative: {
        text: "Because CONVERT was designed to test superiority and once-daily radiotherapy did not outperform twice-daily radiotherapy (median 25 vs 30 months), equivalence between the schedules remains unproven.",
        claims: ["sclc-convert-os"],
      },
    },
    "sclc-durvalumab-consolidation": {
      shortName: "Durvalumab consolidation (limited-stage)",
      studyLabel: "ADRIATIC",
      comparisonLabel: "vs Placebo after chemoradiotherapy",
      cardSummary: {
        text: "Extended median overall survival (55.9 vs 33.4 months) and PFS (16.6 vs 9.2 months) after concurrent chemoradiotherapy; severe pneumonitis was 3.1% vs 2.6% and discontinuations were 16.4% vs 10.6%.",
        claims: [
          "sclc-adriatic-os",
          "sclc-adriatic-pfs",
          "sclc-adriatic-pneumonitis",
          "sclc-adriatic-stop",
        ],
      },
      detailNarrative: {
        text: "In ADRIATIC for limited-stage SCLC without progression after concurrent chemoradiotherapy, consolidation durvalumab prolonged median overall survival to 55.9 versus 33.4 months and progression-free survival to 16.6 versus 9.2 months.",
        claims: ["sclc-adriatic-os", "sclc-adriatic-pfs"],
      },
      watchFor: {
        text: "Severe pneumonitis or radiation pneumonitis affected 3.1% vs 2.6%, and adverse events led 16.4% vs 10.6% to stop durvalumab.",
        claims: ["sclc-adriatic-pneumonitis", "sclc-adriatic-stop"],
      },
    },
    "sclc-atezolizumab-induction": {
      shortName: "Atezolizumab + carboplatin/etoposide (1L)",
      studyLabel: "IMpower133",
      comparisonLabel: "vs Placebo + chemo",
      cardSummary: {
        text: "Improved median OS (12.3 vs 10.3 months; hazard ratio for death 0.76) and PFS (5.2 vs 4.3 months) in extensive-stage SCLC; no head-to-head trial compares it against durvalumab plus platinum/etoposide.",
        claims: ["sclc-impower-os", "sclc-impower-pfs", "sclc-no-head-to-head"],
      },
      detailNarrative: {
        text: "In IMpower133 for first-line extensive-stage SCLC, adding atezolizumab to carboplatin and etoposide improved overall survival (median 12.3 vs 10.3 months; hazard ratio for death 0.76) and PFS (5.2 vs 4.3 months). Separate trials cannot rank atezolizumab against durvalumab.",
        claims: ["sclc-impower-os", "sclc-impower-pfs", "sclc-indirect-first-line", "sclc-no-head-to-head"],
      },
    },
    "sclc-durvalumab-induction": {
      shortName: "Durvalumab + platinum/etoposide (1L)",
      studyLabel: "CASPIAN",
      comparisonLabel: "vs Platinum-etoposide alone",
      cardSummary: {
        text: "Improved overall survival (36-month survival 17.6% vs 5.8%) with equal severe adverse-event rates (62% in both arms); no head-to-head trial compares it against IMpower133.",
        claims: ["sclc-caspian-os", "sclc-caspian-severe-ae", "sclc-no-head-to-head"],
      },
      detailNarrative: {
        text: "In CASPIAN for first-line extensive-stage SCLC, durvalumab plus platinum and etoposide tripled 36-month estimated survival over chemotherapy alone (17.6% vs 5.8%) with 62% severe adverse events in each arm. No direct trial compares it with atezolizumab.",
        claims: ["sclc-caspian-os", "sclc-caspian-severe-ae", "sclc-indirect-first-line", "sclc-no-head-to-head"],
      },
    },
    "sclc-lurbinectedin-maintenance": {
      shortName: "Lurbinectedin + atezolizumab maintenance",
      studyLabel: "IMforte",
      comparisonLabel: "Head-to-head vs Atezolizumab alone",
      cardSummary: {
        text: "After atezolizumab-based induction without progression, improved OS (HR 0.73) and PFS (HR 0.54) from maintenance randomization, with more grade 3–4 adverse events (38% vs 22%).",
        claims: ["sclc-imforte-os", "sclc-imforte-pfs", "sclc-imforte-severe-ae"],
      },
      detailNarrative: {
        text: "In IMforte for extensive-stage SCLC without progression after atezolizumab, carboplatin, and etoposide induction, adding lurbinectedin to maintenance atezolizumab prolonged both overall survival (HR 0.73) and progression-free survival (HR 0.54).",
        claims: ["sclc-imforte-os", "sclc-imforte-pfs"],
      },
      watchFor: {
        text: "Grade 3 to 4 adverse events occurred in 38% (92 of 242) with lurbinectedin plus atezolizumab versus 22% (53 of 240) with atezolizumab alone.",
        claims: ["sclc-imforte-severe-ae"],
      },
    },
    "sclc-atezolizumab-maintenance": {
      shortName: "Atezolizumab maintenance alone",
      studyLabel: "IMforte",
      comparisonLabel: "Head-to-head vs Lurbinectedin + atezo",
      cardSummary: {
        text: "Lower grade 3–4 adverse events (22% vs 38%) than adding lurbinectedin, at the trade-off of shorter survival (combination vs atezolizumab HR 0.73) in IMforte.",
        claims: ["sclc-imforte-severe-ae", "sclc-imforte-os"],
      },
      detailNarrative: {
        text: "Continuing atezolizumab alone after induction produced fewer grade 3–4 adverse events (22% vs 38%) than adding lurbinectedin in IMforte, though overall and progression-free survival favoured the combination.",
        claims: ["sclc-imforte-severe-ae", "sclc-imforte-os", "sclc-imforte-pfs"],
      },
    },
    "sclc-extensive-mri": {
      shortName: "Scheduled brain MRI alone (extensive-stage)",
      studyLabel: "Takahashi et al.",
      comparisonLabel: "Head-to-head vs PCI + scheduled MRI",
      cardSummary: {
        text: "With a negative baseline MRI and scheduled MRI follow-up, adding PCI failed to improve survival (median 11.6 vs 13.7 months, HR 1.27), letting patients avoid cranial irradiation's uncertain memory risks.",
        claims: ["sclc-takahashi-os", "sclc-slotman-cognition"],
      },
      detailNarrative: {
        text: "When baseline brain MRI is negative and scheduled MRI surveillance is performed after extensive-stage response, Takahashi et al. found no survival benefit from adding prophylactic cranial irradiation (median 11.6 vs 13.7 months, HR 1.27), whereas earlier Slotman survival gains occurred without scheduled MRI.",
        claims: ["sclc-takahashi-os", "sclc-mri-context", "sclc-slotman-cognition"],
      },
    },
    "sclc-extensive-pci-with-mri": {
      shortName: "PCI + scheduled brain MRI (extensive-stage)",
      studyLabel: "Takahashi et al. & EORTC 08993",
      comparisonLabel: "Head-to-head vs Scheduled MRI alone",
      cardSummary: {
        text: "Did not prolong survival when added to scheduled brain MRI in Takahashi et al. (median 11.6 vs 13.7 months, HR 1.27); Slotman's earlier 1-year survival (27.1% vs 13.3%) and brain-metastasis reduction (14.6% vs 40.4%) used symptom-triggered scans only.",
        claims: ["sclc-takahashi-os", "sclc-slotman-os", "sclc-slotman-brain", "sclc-mri-context"],
      },
      detailNarrative: {
        text: "Although EORTC 08993 (Slotman) lowered symptomatic brain metastases (14.6% vs 40.4% at 1 year) and improved survival when scans were only done for symptoms, that survival benefit did not recur in Takahashi et al. when both arms received baseline and scheduled MRI surveillance.",
        claims: ["sclc-slotman-brain", "sclc-slotman-os", "sclc-takahashi-os", "sclc-mri-context"],
      },
    },
    "sclc-limited-pci-with-mri": {
      shortName: "PCI + brain MRI (limited-stage)",
      studyLabel: "Aupérin meta-analysis",
      comparisonLabel: "No final RCT vs MRI alone",
      cardSummary: {
        text: "Older trials in complete remission improved 3-year survival by 5.4% (RR 0.84) without scheduled MRI; no final peer-reviewed RCT has yet reported survival for MRI surveillance alone versus PCI in limited-stage SCLC.",
        claims: ["sclc-auperin-os", "sclc-limited-pci-survival-gap"],
      },
      detailNarrative: {
        text: "The Aupérin meta-analysis found a survival benefit from prophylactic cranial irradiation in complete remission (death RR 0.84, 5.4% higher 3-year survival), but predated routine MRI surveillance—leaving limited-stage PCI versus MRI-only surveillance an open randomized question.",
        claims: ["sclc-auperin-os", "sclc-limited-pci-survival-gap"],
      },
    },
    "sclc-limited-mri": {
      shortName: "Scheduled brain MRI alone (limited-stage)",
      studyLabel: "Evidence gap (no final RCT)",
      comparisonLabel: "No final RCT vs PCI",
      cardSummary: {
        text: "No final peer-reviewed RCT has reported overall survival for MRI surveillance alone versus PCI in limited-stage SCLC; omitting PCI may forgo the older Aupérin survival benefit (RR 0.84).",
        claims: ["sclc-limited-pci-survival-gap", "sclc-auperin-os"],
      },
      detailNarrative: {
        text: "Whether scheduled brain MRI surveillance alone preserves the survival gain seen with PCI in Aupérin's complete-remission meta-analysis remains unproven in limited-stage SCLC until dedicated randomized survival trials report.",
        claims: ["sclc-limited-pci-survival-gap", "sclc-auperin-os"],
      },
    },
    "sclc-tarlatamab": {
      shortName: "Tarlatamab (second-line after platinum)",
      studyLabel: "DeLLphi-304",
      comparisonLabel: "Head-to-head vs Chemotherapy",
      cardSummary: {
        text: "Extended median overall survival (13.6 vs 8.4 months) with fewer overall grade 3+ adverse events (54% vs 80%) and discontinuations (5% vs 12%) than chemotherapy, balanced against 56% CRS and 6% ICANS (one fatal event).",
        claims: [
          "sclc-dellphi304-os",
          "sclc-dellphi304-severe-ae",
          "sclc-dellphi304-stop",
          "sclc-dellphi304-crs",
          "sclc-dellphi304-icans",
        ],
      },
      detailNarrative: {
        text: "In DeLLphi-304 after progression during or after first-line platinum therapy, tarlatamab improved median overall survival to 13.6 versus 8.4 months compared with investigator-choice chemotherapy, with fewer grade 3+ adverse events overall (54% vs 80%).",
        claims: ["sclc-dellphi304-os", "sclc-dellphi304-severe-ae"],
      },
      watchFor: {
        text: "Cytokine release syndrome occurred in 56% (142 of 252) and ICANS in 6% (15 of 252, including one grade 5 fatal event) on tarlatamab in DeLLphi-304.",
        claims: ["sclc-dellphi304-crs", "sclc-dellphi304-icans"],
      },
    },
    "sclc-tarlatamab-later-line-evidence": {
      shortName: "Tarlatamab (third-line or later)",
      studyLabel: "DeLLphi-301",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "After at least two prior lines, the 10-mg cohort showed a 40% objective response rate without a control arm, with 51% CRS and 10% ICANS or related neurological events.",
        claims: ["sclc-dellphi301-response", "sclc-dellphi301-crs", "sclc-dellphi301-icans"],
      },
      detailNarrative: {
        text: "In DeLLphi-301 for SCLC after two or more prior regimens, the 10-mg tarlatamab cohort achieved a 40% objective response rate without a chemotherapy comparator, alongside 51% cytokine release syndrome and 10% ICANS/neurological events.",
        claims: ["sclc-dellphi301-response", "sclc-dellphi301-crs", "sclc-dellphi301-icans"],
      },
    },
    "sclc-lurbinectedin-relapse-evidence": {
      shortName: "Single-agent lurbinectedin (FDA-withdrawn)",
      studyLabel: "Basket phase 2 / FDA withdrawal",
      comparisonLabel: "Single-arm historical cohort",
      cardSummary: {
        text: "Showed a 35.2% response rate and 46% grade 3–4 neutropenia in a single-arm cohort, but the FDA withdrew its accelerated approval for single-agent relapsed SCLC (distinct from IMforte maintenance with atezolizumab).",
        claims: ["sclc-basket-response", "sclc-basket-neutropenia", "sclc-us-relapse-withdrawn"],
      },
      detailNarrative: {
        text: "Single-agent lurbinectedin produced a 35.2% response rate in a non-randomized basket cohort (with 46% grade 3–4 neutropenia), but the FDA subsequently withdrew that relapsed single-agent accelerated approval; maintenance lurbinectedin plus atezolizumab from IMforte is a separate use.",
        claims: ["sclc-basket-response", "sclc-basket-neutropenia", "sclc-us-relapse-withdrawn"],
      },
    },
  },
  visitPrompt: "“For my exact SCLC stage and treatment point, do I qualify for durvalumab consolidation, IMforte maintenance, or second-line tarlatamab—and should we monitor my brain with scheduled MRI or consider cranial irradiation?”",
  reviewedOn: "2026-12-20",
};
