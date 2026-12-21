import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Waldenström Macroglobulinaemia.
 * Spans watchful waiting, frontline and BTK-naive therapies (ASPEN, iNNOVATE, StiL NHL1, DRC), MYD88 wild-type disease, and post-covalent BTK options (BRUIN, venetoclax).
 */
export const report: DecisionReportNarrative = {
  decisionId: "waldenstrom-treatment-decision",
  questionTitle: "When to monitor Waldenström macroglobulinaemia—and which continuous or fixed-duration therapy fits?",
  lede: {
    text: "Asymptomatic Waldenström macroglobulinaemia is typically managed with watchful waiting, while symptomatic disease chooses between continuous BTK inhibitors (zanubrutinib vs ibrutinib in ASPEN, or ibrutinib-rituximab in iNNOVATE) and fixed-duration chemoimmunotherapy (BR or DRC) shaped by MYD88 mutation status and cardiac or bleeding risk.",
    claims: [
      "wm-observation",
      "wm-aspen-primary",
      "wm-aspen-af",
      "wm-innovate-pfs",
      "wm-br-practice",
    ],
  },
  optionGroups: [
    {
      id: "asymptomatic-observation",
      label: "Asymptomatic observation",
      summary: "Consensus watchful waiting when symptoms are absent, blood counts are preserved, and IgM is not critically elevated.",
      options: ["wm-watchful-waiting"],
    },
    {
      id: "symptomatic-btk-naive",
      label: "Symptomatic first-line & BTK-naive options",
      summary: "Continuous BTK inhibitors (zanubrutinib, ibrutinib, ibrutinib-rituximab) and fixed-duration chemoimmunotherapy (BR, DRC), plus MYD88 wild-type zanubrutinib.",
      options: [
        "wm-zanubrutinib",
        "wm-ibrutinib",
        "wm-ibrutinib-rituximab",
        "wm-bendamustine-rituximab",
        "wm-drc",
        "wm-zanubrutinib-wild",
      ],
    },
    {
      id: "post-covalent-btk",
      label: "Relapsed disease after a covalent BTK inhibitor",
      summary: "Single-arm non-covalent pirtobrutinib (BRUIN) and BCL2 inhibitor venetoclax without randomized head-to-head comparisons.",
      options: ["wm-pirtobrutinib", "wm-venetoclax"],
    },
  ],
  comparabilityHeadline: "ASPEN directly compares zanubrutinib against ibrutinib in MYD88 L265P disease; other continuous, fixed-duration, and post-BTK options come from separate studies.",
  comparabilityNarrative: {
    text: "In MYD88 L265P disease, ASPEN directly compared zanubrutinib with ibrutinib and did not show a statistically significant primary deep-response difference (28% vs 19%; 36.3% vs 25.3% at later follow-up), while trading lower atrial fibrillation (7.9% vs 23.5%) for higher neutropenia (34.7% vs 20.4%). Other regimens—including ibrutinib plus rituximab (tested against rituximab alone in iNNOVATE), fixed-duration bendamustine-rituximab or DRC, and post-BTK pirtobrutinib or venetoclax—have not been directly randomized against one another.",
    claims: [
      "wm-aspen-primary",
      "wm-aspen-af",
      "wm-aspen-neutropenia",
      "wm-innovate-pfs",
      "wm-stil-pfs",
      "wm-bruin-response",
      "wm-venetoclax-response",
    ],
  },
  options: {
    "wm-watchful-waiting": {
      shortName: "Watchful waiting (asymptomatic)",
      studyLabel: "IWWM consensus",
      comparisonLabel: "Consensus observation standard",
      cardSummary: {
        text: "Consensus panels favour monitoring without immediate therapy when symptoms are absent, blood cell production is preserved, and IgM is not critically high.",
        claims: ["wm-observation"],
      },
      detailNarrative: {
        text: "For asymptomatic Waldenström macroglobulinaemia with preserved blood counts and non-critical IgM levels, international consensus favours watchful waiting rather than immediate systemic therapy.",
        claims: ["wm-observation"],
      },
    },
    "wm-zanubrutinib": {
      shortName: "Zanubrutinib (MYD88 L265P)",
      studyLabel: "ASPEN cohort 1",
      comparisonLabel: "Head-to-head vs ibrutinib",
      cardSummary: {
        text: "Lower atrial fibrillation/flutter than ibrutinib (7.9% vs 23.5%) and less bleeding, with no statistically significant primary deep-response difference (28% vs 19%) and more neutropenia (34.7% vs 20.4%).",
        claims: ["wm-aspen-af", "wm-aspen-bleeding", "wm-aspen-primary", "wm-aspen-neutropenia"],
      },
      detailNarrative: {
        text: "In ASPEN cohort 1 for symptomatic MYD88 L265P disease, zanubrutinib achieved complete or very good partial responses in 28% vs 19% on ibrutinib (36.3% vs 25.3% at later follow-up; primary difference not statistically significant), with lower atrial fibrillation/flutter (7.9% vs 23.5%) and less bleeding.",
        claims: ["wm-aspen-primary", "wm-aspen-af", "wm-aspen-bleeding", "wm-aspen-neutropenia"],
      },
      watchFor: {
        text: "Any-grade neutropenia was more frequent with zanubrutinib than with ibrutinib (34.7% vs 20.4%).",
        claims: ["wm-aspen-neutropenia"],
      },
    },
    "wm-ibrutinib": {
      shortName: "Ibrutinib alone (MYD88 L265P)",
      studyLabel: "ASPEN cohort 1",
      comparisonLabel: "Head-to-head vs zanubrutinib",
      cardSummary: {
        text: "Lower neutropenia than zanubrutinib (20.4% vs 34.7%) in ASPEN, but higher atrial fibrillation/flutter (23.5% vs 7.9%) and more bleeding.",
        claims: ["wm-aspen-neutropenia", "wm-aspen-af", "wm-aspen-bleeding", "wm-aspen-primary"],
      },
      detailNarrative: {
        text: "In ASPEN cohort 1, ibrutinib had fewer neutropenia events than zanubrutinib (20.4% vs 34.7%) and deep responses in 19% initially (25.3% at later follow-up), at the cost of substantially higher atrial fibrillation/flutter (23.5% vs 7.9%) and more bleeding.",
        claims: ["wm-aspen-primary", "wm-aspen-neutropenia", "wm-aspen-af", "wm-aspen-bleeding"],
      },
      watchFor: {
        text: "Any-grade atrial fibrillation or flutter occurred in 23.5% on ibrutinib versus 7.9% on zanubrutinib, alongside more bleeding.",
        claims: ["wm-aspen-af", "wm-aspen-bleeding"],
      },
    },
    "wm-ibrutinib-rituximab": {
      shortName: "Ibrutinib + rituximab",
      studyLabel: "iNNOVATE",
      comparisonLabel: "vs Placebo + rituximab",
      cardSummary: {
        text: "Prolonged PFS over rituximab alone (30-month PFS 82% vs 28%, final hazard ratio 0.25) and lowered IgM flare (8% vs 47%), while final OS did not differ (HR 0.81) and grade 3+ AF was 12% vs 1%.",
        claims: ["wm-innovate-pfs", "wm-innovate-os", "wm-innovate-af", "wm-innovate-flare"],
      },
      detailNarrative: {
        text: "In iNNOVATE, adding ibrutinib to rituximab markedly improved progression-free survival (30-month PFS 82% vs 28%; final hazard ratio 0.25) and lowered IgM flare (8% vs 47%). At 50 months median follow-up, overall survival did not differ significantly (54-month OS 86% vs 84%, HR 0.81).",
        claims: ["wm-innovate-pfs", "wm-innovate-os", "wm-innovate-af", "wm-innovate-flare", "wm-innovate-bleeding"],
      },
      watchFor: {
        text: "Grade 3 or higher atrial fibrillation occurred in 12% vs 1%, and major bleeding occurred in 4% of both arms.",
        claims: ["wm-innovate-af", "wm-innovate-bleeding"],
      },
    },
    "wm-bendamustine-rituximab": {
      shortName: "Fixed-duration bendamustine + rituximab",
      studyLabel: "IWWM consensus / StiL NHL1",
      comparisonLabel: "vs R-CHOP (pooled indolent cohort)",
      cardSummary: {
        text: "Consensus fixed-duration first-line option with a planned end date; StiL NHL1 prolonged pooled indolent-lymphoma PFS over R-CHOP (69.5 vs 31.2 months, HR 0.58) without a separate WM abstract estimate.",
        claims: ["wm-br-practice", "wm-stil-pfs"],
      },
      detailNarrative: {
        text: "International consensus lists bendamustine plus rituximab as a fixed-duration first treatment for symptomatic Waldenström macroglobulinaemia. In pooled StiL NHL1 indolent lymphomas (45 months median follow-up), median PFS was 69.5 months vs 31.2 months with R-CHOP (HR 0.58).",
        claims: ["wm-br-practice", "wm-stil-pfs"],
      },
    },
    "wm-drc": {
      shortName: "Fixed-duration DRC chemoimmunotherapy",
      studyLabel: "Dimopoulos single-arm trial",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Fixed-duration dexamethasone, rituximab, and cyclophosphamide achieved an 83% response rate (including minor responses) with 9% grade 3–4 neutropenia in a single-arm trial.",
        claims: ["wm-drc-response", "wm-drc-neutropenia"],
      },
      detailNarrative: {
        text: "In the single-arm trial by Dimopoulos and colleagues for untreated Waldenström macroglobulinaemia, fixed-duration DRC produced an 83% response rate (including minor responses) with a relatively low rate of severe neutropenia (9%).",
        claims: ["wm-drc-response", "wm-drc-neutropenia"],
      },
      watchFor: {
        text: "Grade 3 or 4 neutropenia occurred in 9% of treated patients.",
        claims: ["wm-drc-neutropenia"],
      },
    },
    "wm-zanubrutinib-wild": {
      shortName: "Zanubrutinib (MYD88 wild-type)",
      studyLabel: "ASPEN cohort 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Recorded 30.8% complete or very good partial response at final analysis (50% major response earlier) in MYD88 wild-type disease without a comparison group; major bleeding occurred.",
        claims: ["wm-aspen-wild-deep", "wm-aspen-wild-bleeding"],
      },
      detailNarrative: {
        text: "In the separate single-arm ASPEN cohort for MYD88 wild-type (or unknown mutation) disease, zanubrutinib achieved a 30.8% complete or very good partial response rate at final analysis without a randomized comparator.",
        claims: ["wm-aspen-wild-deep", "wm-aspen-wild-bleeding"],
      },
      watchFor: {
        text: "Major bleeding occurred in this small single-arm cohort.",
        claims: ["wm-aspen-wild-bleeding"],
      },
    },
    "wm-pirtobrutinib": {
      shortName: "Pirtobrutinib (post-covalent BTKi)",
      studyLabel: "BRUIN",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Non-covalent BTK inhibitor achieving an 81% response rate after prior covalent BTK inhibition in single-arm BRUIN, with 71% grade 3+ adverse events.",
        claims: ["wm-bruin-response", "wm-bruin-toxicity"],
      },
      detailNarrative: {
        text: "In the single-arm BRUIN study for relapsed or refractory Waldenström macroglobulinaemia previously treated with a covalent BTK inhibitor, pirtobrutinib achieved an 81% response rate without a comparator arm.",
        claims: ["wm-bruin-response", "wm-bruin-toxicity"],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-emergent adverse events occurred in 71%, with 5 deaths (6%) during treatment including 1 treatment-related death from necrotising pneumonia.",
        claims: ["wm-bruin-toxicity"],
      },
    },
    "wm-venetoclax": {
      shortName: "Venetoclax (post-BTKi, MYD88 L265P)",
      studyLabel: "Castillo phase 2 trial",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Recorded an 84% overall response rate and 100% estimated 30-month OS across mixed prior-BTKi MYD88 L265P patients without a control group; grade 3+ neutropenia occurred in 45%.",
        claims: ["wm-venetoclax-response", "wm-venetoclax-neutropenia", "wm-venetoclax-os"],
      },
      detailNarrative: {
        text: "In the single-arm phase 2 study by Castillo and colleagues (32 evaluable MYD88 L265P patients, median follow-up 33 months, mixed prior BTKi exposure), venetoclax achieved an 84% response rate and 100% 30-month overall survival, though the lack of a control arm prevents proving a survival benefit.",
        claims: ["wm-venetoclax-response", "wm-venetoclax-neutropenia", "wm-venetoclax-os"],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-related neutropenia occurred in 45% of patients on venetoclax.",
        claims: ["wm-venetoclax-neutropenia"],
      },
    },
  },
  visitPrompt: "“Do my symptoms, blood counts, and IgM level require starting therapy now—and based on my MYD88 status and heart or bleeding history, how do we weigh fixed-duration chemoimmunotherapy against continuous zanubrutinib or later-line options?”",
  reviewedOn: "2026-12-20",
};
