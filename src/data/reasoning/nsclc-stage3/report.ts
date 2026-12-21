import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Stage III Unresectable NSCLC Chemoradiotherapy & Consolidation.
 * Covers thoracic radiation dose (RTOG 0617), concurrent vs consolidation durvalumab (PACIFIC, PACIFIC-2, PACIFIC-5),
 * sugemalimab (GEMSTONE-301), EGFR-targeted osimertinib (LAURA), and investigational ALK consolidation.
 */
export const report: DecisionReportNarrative = {
  decisionId: "nsclc-stage3-decision",
  questionTitle: "How do radiation dose and consolidation therapy fit unresectable stage III NSCLC?",
  lede: {
    text: "For unresectable stage III non-small-cell lung cancer treated with definitive chemoradiotherapy, standard 60 Gy radiation outperforms dose escalation, starting durvalumab after—not during—concurrent chemoradiotherapy improves five-year survival in driver-negative disease, and EGFR mutation testing directs patients to osimertinib consolidation instead of immunotherapy.",
    claims: [
      "siii-dose-os",
      "wave9h-pacific-os-hr-claim",
      "siii-early-os",
      "wave9h-laura-pfs-hr-claim",
    ],
  },
  optionGroups: [
    {
      id: "planning-chemoradiotherapy",
      label: "Planning concurrent chemoradiotherapy",
      summary: "Standard 60 Gy vs escalated 74 Gy thoracic radiation, and whether to start durvalumab alongside chemoradiotherapy.",
      options: ["siii-standard", "siii-high", "siii-early"],
    },
    {
      id: "post-crt-biomarker-review",
      label: "Post-chemoradiotherapy biomarker pathway review",
      summary: "Confirming EGFR status and PD-L1 expression before choosing consolidation immunotherapy or targeted therapy.",
      options: ["siii-review-pathway", "siii-review-egfr"],
    },
    {
      id: "driver-negative-consolidation",
      label: "Consolidation immunotherapy (no EGFR or ALK alteration)",
      summary: "Durvalumab after concurrent or sequential chemoradiotherapy across PD-L1 thresholds, plus sugemalimab.",
      options: ["siii-pacific", "siii-low", "siii-sequential", "siii-gem"],
    },
    {
      id: "driver-targeted-consolidation",
      label: "Consolidation targeted therapy (EGFR or ALK alteration)",
      summary: "Osimertinib for sensitising EGFR mutations and retrospective alectinib evidence for ALK-rearranged disease.",
      options: ["siii-laura", "siii-alk"],
    },
  ],
  comparabilityHeadline: "RTOG 0617 directly compares 60 Gy against 74 Gy radiation, while consolidation drugs were each tested against placebo in separate biomarker or schedule populations.",
  comparabilityNarrative: {
    text: "In RTOG 0617, escalating thoracic radiation to 74 Gy shortened median survival compared with 60 Gy (20.3 vs 28.7 months). After chemoradiotherapy, PACIFIC, LAURA, PACIFIC-5, and GEMSTONE-301 each tested consolidation therapy against placebo in distinct settings; no dedicated randomised survival trial isolates durvalumab after sequential chemoradiotherapy alone, and no randomised trial compares alectinib against durvalumab in ALK-positive disease.",
    claims: [
      "siii-dose-os",
      "wave9h-pacific-os-hr-claim",
      "wave9h-laura-pfs-hr-claim",
      "siii-sequential-gap",
      "siii-alk-gap",
    ],
  },
  options: {
    "siii-review-pathway": {
      shortName: "Review consolidation durvalumab suitability",
      studyLabel: "PACIFIC",
      comparisonLabel: "vs Placebo after concurrent CRT",
      cardSummary: {
        text: "Exploratory five-year overall survival in PACIFIC was 42.9% vs 33.4%, but the small EGFR-mutant subgroup showed no survival advantage (HR 1.02), making molecular review essential.",
        claims: ["wave9h-pacific-os-hr-claim", "siii-egfr-os"],
      },
      detailNarrative: {
        text: "Before starting consolidation durvalumab after definitive chemoradiotherapy, teams confirm disease stability, absence of actionable EGFR mutations, and local PD-L1 eligibility rules.",
        claims: ["wave9h-pacific-os-hr-claim", "siii-egfr-os"],
      },
    },
    "siii-review-egfr": {
      shortName: "Confirm EGFR variant & review osimertinib",
      studyLabel: "LAURA",
      comparisonLabel: "vs Placebo after definitive CRT",
      cardSummary: {
        text: "In qualifying EGFR-mutated stage III disease, LAURA extended median progression-free survival to 39.1 vs 5.6 months, while interim overall survival (20% maturity) was not yet established (HR 0.81).",
        claims: ["wave9h-laura-pfs-hr-claim", "wave9h-laura-os-hr-claim"],
      },
      detailNarrative: {
        text: "Confirming a sensitising EGFR mutation shifts consolidation planning away from immunotherapy toward osimertinib based on LAURA's marked progression-free survival benefit.",
        claims: ["wave9h-laura-pfs-hr-claim", "wave9h-laura-os-hr-claim"],
      },
    },
    "siii-pacific": {
      shortName: "Durvalumab after concurrent CRT (PD-L1 ≥ 1%)",
      studyLabel: "PACIFIC / NICE NG122",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Recommended by NICE for PD-L1 ≥ 1% without progression after concurrent platinum CRT; exploratory five-year OS was 42.9% vs 33.4% and five-year PFS 33.1% vs 19.0%.",
        claims: [
          "nsclc-ng122-durvalumab-after-chemoradiotherapy",
          "wave9h-pacific-os-hr-claim",
          "wave9h-pacific-pfs-hr-claim",
        ],
      },
      detailNarrative: {
        text: "PACIFIC established consolidation durvalumab after concurrent platinum chemoradiotherapy in unresectable driver-negative stage III NSCLC, with sustained five-year progression-free and overall survival gains.",
        claims: [
          "wave9h-pacific-os-hr-claim",
          "wave9h-pacific-pfs-hr-claim",
          "nsclc-ng122-durvalumab-after-chemoradiotherapy",
        ],
      },
      watchFor: {
        text: "Symptomatic pneumonitis (including radiation pneumonitis) occurred in 19.8% on durvalumab vs 14.1% on placebo (severe events 4.6% vs 4.7%).",
        claims: ["siii-pacific-symptomatic"],
      },
    },
    "siii-low": {
      shortName: "Durvalumab after concurrent CRT (PD-L1 < 1%)",
      studyLabel: "PACIFIC post hoc / ESMO-FDA",
      comparisonLabel: "Jurisdictional threshold difference",
      cardSummary: {
        text: "FDA approval has no PD-L1 cutoff whereas European approval requires PD-L1 ≥ 1%; in PACIFIC's post hoc PD-L1 < 1% subgroup, OS did not favour durvalumab (HR 1.15) and PFS was uncertain (HR 0.80).",
        claims: ["siii-us-practice", "siii-low-os", "siii-low-pfs"],
      },
      detailNarrative: {
        text: "Guidelines note differing regulatory boundaries: the FDA permits durvalumab regardless of PD-L1 expression, while European agencies restrict it to PD-L1 ≥ 1% because post hoc PACIFIC analyses in PD-L1 < 1% showed uncertain PFS and no OS gain.",
        claims: ["siii-us-practice", "siii-low-os", "siii-low-pfs"],
      },
      watchFor: {
        text: "Symptomatic pneumonitis occurred in 19.8% vs 14.1% across PACIFIC without demonstrated survival benefit in the post hoc PD-L1 < 1% subgroup.",
        claims: ["siii-pacific-symptomatic", "siii-low-os"],
      },
    },
    "siii-laura": {
      shortName: "Consolidation osimertinib (EGFR-mutated)",
      studyLabel: "LAURA",
      comparisonLabel: "vs Placebo after concurrent or sequential CRT",
      cardSummary: {
        text: "Prolonged median PFS to 39.1 vs 5.6 months after definitive platinum CRT in sensitising EGFR-mutated disease; interim 36-month OS was 84% vs 74% (HR 0.81, immature).",
        claims: ["wave9h-laura-pfs-hr-claim", "wave9h-laura-os-hr-claim"],
      },
      detailNarrative: {
        text: "LAURA enrolled patients with unresectable stage III sensitising EGFR-mutated NSCLC who had not progressed after concurrent or sequential platinum chemoradiotherapy, delivering a major PFS gain with immature interim overall survival.",
        claims: ["wave9h-laura-pfs-hr-claim", "wave9h-laura-os-hr-claim"],
      },
      watchFor: {
        text: "Grade 3 or higher adverse events (35% vs 12%) and radiation pneumonitis (48% vs 38%) were more frequent with osimertinib than with placebo.",
        claims: ["wave9h-laura-grade3-claim"],
      },
    },
    "siii-early": {
      shortName: "Concurrent durvalumab during CRT (PACIFIC-2)",
      studyLabel: "PACIFIC-2",
      comparisonLabel: "vs Placebo during & after CRT",
      cardSummary: {
        text: "Starting durvalumab during concurrent chemoradiotherapy failed to improve PFS (HR 0.85) or OS (HR 1.03), while doubling adverse-event discontinuations (25.6% vs 12.0%).",
        claims: ["siii-early-pfs", "siii-early-os", "siii-early-stop"],
      },
      detailNarrative: {
        text: "PACIFIC-2 tested bringing durvalumab forward to start alongside chemoradiotherapy rather than waiting until completion, showing no progression-free or overall survival benefit and more treatment stops and fatal events (13.7% vs 10.2%).",
        claims: [
          "siii-early-pfs",
          "siii-early-os",
          "siii-early-stop",
          "siii-early-severe",
        ],
      },
      watchFor: {
        text: "Higher discontinuation (25.6% vs 12.0%) and fatal events (13.7% vs 10.2%) with no efficacy gain over starting after chemoradiotherapy.",
        claims: ["siii-early-stop", "siii-early-severe"],
      },
    },
    "siii-standard": {
      shortName: "Standard-dose 60 Gy thoracic chemoradiotherapy",
      studyLabel: "RTOG 0617",
      comparisonLabel: "Head-to-head vs 74 Gy dose escalation",
      cardSummary: {
        text: "Delivered longer median survival than escalated 74 Gy radiation with concurrent carboplatin and paclitaxel (74 Gy 20.3 vs 60 Gy 28.7 months).",
        claims: ["siii-dose-os"],
      },
      detailNarrative: {
        text: "RTOG 0617 established 60 Gy as the standard definitive thoracic radiation dose with concurrent chemotherapy after higher-dose escalation shortened survival.",
        claims: ["siii-dose-os"],
      },
    },
    "siii-high": {
      shortName: "Escalated 74 Gy thoracic chemoradiotherapy",
      studyLabel: "RTOG 0617",
      comparisonLabel: "Head-to-head vs Standard 60 Gy",
      cardSummary: {
        text: "Shortened median overall survival compared with standard 60 Gy chemoradiotherapy (20.3 vs 28.7 months) in RTOG 0617.",
        claims: ["siii-dose-os"],
      },
      detailNarrative: {
        text: "Dose escalation to 74 Gy with concurrent carboplatin and paclitaxel worsened survival relative to 60 Gy in RTOG 0617 and is avoided as standard practice.",
        claims: ["siii-dose-os"],
      },
      watchFor: {
        text: "Significantly shorter median survival (20.3 vs 28.7 months) than standard 60 Gy.",
        claims: ["siii-dose-os"],
      },
    },
    "siii-sequential": {
      shortName: "Durvalumab after sequential CRT",
      studyLabel: "PACIFIC-5",
      comparisonLabel: "vs Placebo (mixed CRT schedules)",
      cardSummary: {
        text: "PACIFIC-5 improved overall PFS across concurrent and sequential CRT (14.0 vs 6.5 months), but the sequential-only subgroup CI crossed no effect (HR 0.75) and interim OS was not established (HR 0.87).",
        claims: ["siii-five-pfs", "siii-five-sequential", "siii-five-os"],
      },
      detailNarrative: {
        text: "While PACIFIC-5 demonstrated PFS benefit across combined concurrent and sequential schedules, no dedicated randomised survival trial confined solely to sequential chemoradiotherapy has established an OS gain.",
        claims: [
          "siii-five-pfs",
          "siii-five-sequential",
          "siii-five-os",
          "siii-sequential-gap",
        ],
      },
      watchFor: {
        text: "Maximum grade three or four adverse events occurred in 26.9% with durvalumab versus 23.9% with placebo.",
        claims: ["siii-five-severe"],
      },
    },
    "siii-gem": {
      shortName: "Consolidation sugemalimab (Chinese trial)",
      studyLabel: "GEMSTONE-301",
      comparisonLabel: "vs Placebo after concurrent or sequential CRT",
      cardSummary: {
        text: "Improved median PFS over placebo after concurrent or sequential CRT in China (9.0 vs 5.8 months, HR 0.64), with grade three or four treatment-related events in 9% vs 6%.",
        claims: ["siii-gem-pfs", "siii-gem-severe"],
      },
      detailNarrative: {
        text: "GEMSTONE-301 tested consolidation sugemalimab in unresectable stage III NSCLC without EGFR or ALK alterations in China after either concurrent or sequential chemoradiotherapy.",
        claims: ["siii-gem-pfs", "siii-gem-severe"],
      },
    },
    "siii-alk": {
      shortName: "Investigational alectinib consolidation (ALK+)",
      studyLabel: "Retrospective multicentre cohort",
      comparisonLabel: "Observational vs Durvalumab (no RCT)",
      cardSummary: {
        text: "Retrospective 17-centre data linked ALK inhibitors (mostly alectinib) to longer real-world PFS than durvalumab (hazard ratio 0.12; median not reached vs 11.3 months), with no randomised trial reported.",
        claims: ["siii-alk-tki-rwpfs", "siii-alk-gap"],
      },
      detailNarrative: {
        text: "For ALK-rearranged unresectable stage III NSCLC, consolidation alectinib remains investigational—supported only by retrospective real-world comparisons rather than a completed randomised trial against durvalumab.",
        claims: ["siii-alk-tki-rwpfs", "siii-alk-gap"],
      },
      watchFor: {
        text: "In the retrospective cohort, grade three or higher treatment-related adverse events occurred in 27% on ALK inhibitors versus 6.7% on durvalumab.",
        claims: ["siii-alk-tki-toxicity"],
      },
    },
  },
  visitPrompt: "“Have we tested my tumour for EGFR, ALK, and PD-L1—and based on whether I can receive concurrent or sequential 60 Gy chemoradiotherapy, which consolidation option fits best?”",
  reviewedOn: "2026-12-20",
};
