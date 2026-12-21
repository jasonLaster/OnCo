import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Nasopharyngeal Carcinoma (NPC).
 * Covers curative locoregionally advanced chemoradiotherapy/induction/PD-1 trials, first-line recurrent/metastatic chemo-IO,
 * and post-platinum single-agent PD-1 therapy.
 */
export const report: DecisionReportNarrative = {
  decisionId: "nasopharyngeal-carcinoma-decision",
  questionTitle: "How do induction chemotherapy and PD-1 immunotherapy fit across nasopharyngeal carcinoma stages?",
  lede: {
    text: "Evidence in nasopharyngeal carcinoma spans three distinct stages: adding gemcitabine-cisplatin induction and PD-1 therapy to curative chemoradiotherapy in locoregionally advanced disease, combining a PD-1 antibody with gemcitabine-cisplatin first line for recurrent or metastatic disease, and weighing modest single-agent activity after platinum failure.",
    claims: ["npc-gem2012-os-hr", "npc-cont-efs-hr", "npc-jup-os-hr", "npc-kn122-os-hr"],
  },
  optionGroups: [
    {
      id: "locoregionally-advanced",
      label: "Curative-intent locoregionally advanced disease",
      summary: "Chemoradiotherapy backbones, gemcitabine-cisplatin induction, and adding sintilimab concurrently or camrelizumab afterwards.",
      options: [
        "npc-cisplatin-radiotherapy",
        "npc-gp-induction",
        "npc-sintilimab-curative",
        "npc-camrelizumab-adjuvant",
      ],
    },
    {
      id: "first-line-recurrent-metastatic",
      label: "First-line recurrent or metastatic disease",
      summary: "Gemcitabine-cisplatin alone versus adding toripalimab, camrelizumab, or tislelizumab.",
      options: [
        "npc-gp-first-line",
        "npc-toripalimab-gp",
        "npc-camrelizumab-gp",
        "npc-tislelizumab-gp",
      ],
    },
    {
      id: "after-platinum",
      label: "After progression on platinum chemotherapy",
      summary: "Single-agent PD-1 antibodies (pembrolizumab or toripalimab) when not previously exposed to PD-1 therapy.",
      options: ["npc-pembrolizumab-later", "npc-toripalimab-later"],
    },
  ],
  comparabilityHeadline: "Direct trials test adding PD-1 therapy to curative induction-CRT and first-line gemcitabine-cisplatin, without comparing PD-1 antibodies head to head.",
  comparabilityNarrative: {
    text: "CONTINUUM directly showed adding sintilimab to induction chemotherapy plus chemoradiotherapy improved 36-month event-free survival (86% vs 76%), while JUPITER-02, CAPTAIN-1st, and RATIONALE-309 each directly compared adding a PD-1 antibody against gemcitabine-cisplatin plus placebo. However, no randomised trial compares concurrent sintilimab against adjuvant camrelizumab in curative disease, or compares toripalimab, camrelizumab, and tislelizumab head to head in first-line metastatic disease.",
    claims: [
      "npc-cont-efs-hr",
      "npc-jup-pfs-hr",
      "npc-no-sintilimab-vs-adjuvant-camrelizumab",
      "npc-no-first-line-antibody-comparison",
    ],
  },
  options: {
    "npc-cisplatin-radiotherapy": {
      shortName: "Cisplatin chemoradiotherapy + adjuvant chemo",
      studyLabel: "Intergroup 0099",
      comparisonLabel: "vs Radiotherapy alone",
      cardSummary: {
        text: "Foundational trial establishing chemoradiotherapy over radiotherapy alone, lifting three-year PFS from 24% to 69% and three-year survival from 47% to 78%.",
        claims: ["npc-int0099-pfs-3y", "npc-int0099-os-3y"],
      },
      detailNarrative: {
        text: "Intergroup 0099 proved that adding concurrent cisplatin during radiotherapy followed by cisplatin-fluorouracil markedly improved both progression-free and overall survival over radiotherapy alone.",
        claims: ["npc-int0099-pfs-3y", "npc-int0099-os-3y"],
      },
    },
    "npc-gp-induction": {
      shortName: "Gemcitabine-cisplatin induction + CRT",
      studyLabel: "Gem2012 / CONTINUUM",
      comparisonLabel: "Head-to-head vs Sintilimab + induction-CRT",
      cardSummary: {
        text: "Adding induction gemcitabine-cisplatin before chemoradiotherapy raised three-year RFS (85.3% vs 76.5%) and five-year survival (87.9% vs 78.8%), with higher acute grade 3–4 toxicity (75.7% vs 55.7%).",
        claims: ["npc-gem2012-rfs-hr", "npc-gem2012-os-hr", "npc-gem2012-ae"],
      },
      detailNarrative: {
        text: "Gemcitabine-cisplatin induction followed by cisplatin chemoradiotherapy is an established curative standard for high-risk locoregionally advanced disease, and served as the control backbone in CONTINUUM.",
        claims: ["npc-gem2012-rfs-hr", "npc-gem2012-os-hr"],
      },
      watchFor: {
        text: "Acute grade 3 or 4 side effects occurred in 75.7% with induction chemotherapy versus 55.7% without it.",
        claims: ["npc-gem2012-ae"],
      },
    },
    "npc-sintilimab-curative": {
      shortName: "Sintilimab + induction + chemoradiotherapy",
      studyLabel: "CONTINUUM",
      comparisonLabel: "Head-to-head vs Induction + CRT alone",
      cardSummary: {
        text: "Raised 36-month event-free survival to 86% vs 76% in high-risk locoregionally advanced disease, with grade 3–4 adverse events in 74% vs 65% and grade 3–4 immune events in 10%.",
        claims: ["npc-cont-efs-hr", "npc-cont-ae", "npc-cont-irae"],
      },
      detailNarrative: {
        text: "CONTINUUM tested adding sintilimab throughout induction and chemoradiotherapy in N2–3 or T4N1 disease, improving event-free survival. No trial compares this continuous schedule directly against giving adjuvant camrelizumab afterwards.",
        claims: [
          "npc-cont-efs-hr",
          "npc-no-sintilimab-vs-adjuvant-camrelizumab",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 74% (vs 65% control), including grade 3 or 4 immune-related adverse events in 10%.",
        claims: ["npc-cont-ae", "npc-cont-irae"],
      },
    },
    "npc-camrelizumab-adjuvant": {
      shortName: "Adjuvant camrelizumab after induction-CRT",
      studyLabel: "DIPPER",
      comparisonLabel: "vs Observation after induction-CRT",
      cardSummary: {
        text: "Improved three-year event-free survival over observation after curative induction-CRT (86.9% vs 77.3%), with grade 3–4 adverse events in 11.2% vs 3.2%.",
        claims: ["npc-dipper-efs-hr", "npc-dipper-ae"],
      },
      detailNarrative: {
        text: "DIPPER evaluated camrelizumab given after finishing induction chemotherapy and chemoradiotherapy in high-risk disease; it has not been compared head to head against starting sintilimab during induction and radiotherapy.",
        claims: [
          "npc-dipper-efs-hr",
          "npc-no-sintilimab-vs-adjuvant-camrelizumab",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 11.2% with adjuvant camrelizumab versus 3.2% with observation.",
        claims: ["npc-dipper-ae"],
      },
    },
    "npc-gp-first-line": {
      shortName: "First-line gemcitabine + cisplatin alone",
      studyLabel: "Gem2011 / JUPITER-02 / CAPTAIN-1st",
      comparisonLabel: "Head-to-head vs PD-1 + GP combinations",
      cardSummary: {
        text: "Outperformed fluorouracil-cisplatin on PFS (7.0 vs 5.6 months) and OS (22.1 vs 18.6 months) with fewer stops (3% vs 8%), but adding toripalimab or camrelizumab further extended survival.",
        claims: [
          "npc-gem2011-pfs-hr",
          "npc-gem2011-os-hr",
          "npc-gem2011-stop",
          "npc-jup-os-hr",
        ],
      },
      detailNarrative: {
        text: "Gemcitabine plus cisplatin replaced fluorouracil plus cisplatin as the first-line chemotherapy backbone for recurrent or metastatic NPC, and now serves as the control arm improved upon by adding PD-1 blockade.",
        claims: ["npc-gem2011-os-hr", "npc-jup-os-hr", "npc-cap-os-hr"],
      },
    },
    "npc-toripalimab-gp": {
      shortName: "First-line toripalimab + gemcitabine-cisplatin",
      studyLabel: "JUPITER-02",
      comparisonLabel: "Head-to-head vs Gemcitabine-cisplatin",
      cardSummary: {
        text: "Extended median PFS to 21.4 vs 8.2 months and prolonged overall survival (median not reached vs 33.7 months), with grade 3+ immune events in 9.6% vs 1.4%.",
        claims: ["npc-jup-pfs-hr", "npc-jup-os-hr", "npc-jup-irae"],
      },
      detailNarrative: {
        text: "JUPITER-02 proved both progression-free and overall survival gains for adding toripalimab to first-line gemcitabine-cisplatin. No randomised trial compares toripalimab directly with camrelizumab or tislelizumab.",
        claims: [
          "npc-jup-pfs-hr",
          "npc-jup-os-hr",
          "npc-no-first-line-antibody-comparison",
        ],
      },
      watchFor: {
        text: "Immune-related adverse events of grade 3 or higher occurred in 9.6% with toripalimab versus 1.4% with placebo.",
        claims: ["npc-jup-irae"],
      },
    },
    "npc-camrelizumab-gp": {
      shortName: "First-line camrelizumab + gemcitabine-cisplatin",
      studyLabel: "CAPTAIN-1st",
      comparisonLabel: "Head-to-head vs Gemcitabine-cisplatin",
      cardSummary: {
        text: "Extended median PFS (9.7 vs 6.9 months) and five-year follow-up median survival (34.5 vs 26.6 months), with serious adverse events in 44% vs 37%.",
        claims: ["npc-cap-pfs-hr", "npc-cap-os-hr", "npc-cap-sae"],
      },
      detailNarrative: {
        text: "CAPTAIN-1st showed progression-free and overall survival improvements when adding camrelizumab to gemcitabine-cisplatin, though direct head-to-head data against toripalimab or tislelizumab do not exist.",
        claims: [
          "npc-cap-pfs-hr",
          "npc-cap-os-hr",
          "npc-no-first-line-antibody-comparison",
        ],
      },
      watchFor: {
        text: "Serious adverse events occurred in 44% with camrelizumab versus 37% with placebo.",
        claims: ["npc-cap-sae"],
      },
    },
    "npc-tislelizumab-gp": {
      shortName: "First-line tislelizumab + gemcitabine-cisplatin",
      studyLabel: "RATIONALE-309",
      comparisonLabel: "Head-to-head vs Gemcitabine-cisplatin",
      cardSummary: {
        text: "Extended median PFS (9.6 vs 7.4 months), while median OS (45.3 vs 31.8 months) had a confidence interval crossing no effect; immune-mediated events occurred in 53.4% vs 37.7%.",
        claims: ["npc-r309-pfs-hr", "npc-r309-os-hr", "npc-r309-imae"],
      },
      detailNarrative: {
        text: "RATIONALE-309 delayed progression with tislelizumab plus gemcitabine-cisplatin, though overall survival remained statistically uncertain and no trial compares tislelizumab directly against toripalimab or camrelizumab.",
        claims: [
          "npc-r309-pfs-hr",
          "npc-r309-os-hr",
          "npc-no-first-line-antibody-comparison",
        ],
      },
      watchFor: {
        text: "Immune-mediated adverse events occurred in 53.4% with tislelizumab versus 37.7% with placebo, and OS confidence intervals included no effect.",
        claims: ["npc-r309-imae", "npc-r309-os-hr"],
      },
    },
    "npc-pembrolizumab-later": {
      shortName: "Pembrolizumab alone (post-platinum)",
      studyLabel: "KEYNOTE-122",
      comparisonLabel: "vs Investigator's choice chemo",
      cardSummary: {
        text: "Did not significantly prolong survival over single-agent chemotherapy (median 17.2 vs 15.3 months), but had much lower grade 3–5 treatment-related toxicity (10.3% vs 43.8%).",
        claims: ["npc-kn122-os-hr", "npc-kn122-trae"],
      },
      detailNarrative: {
        text: "In KEYNOTE-122 after prior platinum chemotherapy, pembrolizumab missed statistical significance for overall survival compared with capecitabine, gemcitabine, or docetaxel while offering better tolerability.",
        claims: ["npc-kn122-os-hr", "npc-kn122-trae"],
      },
    },
    "npc-toripalimab-later": {
      shortName: "Toripalimab alone (post-platinum)",
      studyLabel: "POLARIS-02",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In a 190-patient single-arm cohort after prior chemotherapy, 20.5% responded, with median PFS 1.9 months and median OS 17.4 months.",
        claims: ["npc-polaris-orr", "npc-polaris-pfs", "npc-polaris-os"],
      },
      detailNarrative: {
        text: "POLARIS-02 tested single-agent toripalimab without a comparator arm in chemotherapy-refractory recurrent or metastatic NPC, showing a 20.5% response rate despite short median progression-free survival (1.9 months).",
        claims: ["npc-polaris-orr", "npc-polaris-pfs", "npc-polaris-os"],
      },
    },
  },
  visitPrompt: "“Given my stage, nodal risk group, and whether I have received prior platinum or PD-1 therapy, should immunotherapy be added now—and which PD-1 antibodies are approved and accessible locally?”",
  reviewedOn: "2026-12-20",
};
