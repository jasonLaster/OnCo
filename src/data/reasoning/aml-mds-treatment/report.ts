import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Targeted Therapy and Chemotherapy in Acute Myeloid Leukaemia.
 * Spans newly diagnosed unfit, newly diagnosed fit, first-remission maintenance, and relapsed/refractory settings.
 */
export const report: DecisionReportNarrative = {
  decisionId: "aml-mds-treatment-decision",
  questionTitle: "Which chemotherapy or targeted regimen fits your AML stage, fitness, and mutations?",
  lede: {
    text: "Treatment choices in acute myeloid leukaemia depend on three immediate clinical gates—whether you are fit for intensive induction chemotherapy, your disease phase (newly diagnosed, first remission, or relapsed/refractory), and key molecular results including FLT3, IDH1, KMT2A, and NPM1.",
    claims: ["aml-viale-a-os", "aml-ratify-os", "aml-quazar-os", "aml-admiral-os"],
  },
  optionGroups: [
    {
      id: "newly-diagnosed-unfit",
      label: "Newly diagnosed, not fit for intensive chemotherapy",
      summary: "Lower-intensity combinations built on azacitidine or low-dose cytarabine, including IDH1-targeted therapy.",
      options: [
        "aml-venetoclax-azacitidine-unfit",
        "aml-ivosidenib-azacitidine",
        "aml-venetoclax-low-dose-cytarabine",
      ],
    },
    {
      id: "newly-diagnosed-fit",
      label: "Newly diagnosed, fit for intensive induction",
      summary: "Standard or liposomal induction, FLT3 inhibitors added to chemotherapy, and phase II venetoclax plus azacitidine.",
      options: [
        "aml-midostaurin-chemotherapy",
        "aml-quizartinib-chemotherapy",
        "aml-liposomal-chemotherapy",
        "aml-intensive-induction",
        "aml-venetoclax-azacitidine-fit",
      ],
    },
    {
      id: "first-remission-maintenance",
      label: "Maintenance in first remission (no transplant planned)",
      summary: "Oral maintenance after intensive induction when stem cell transplantation is not planned.",
      options: ["aml-oral-azacitidine-maintenance"],
    },
    {
      id: "relapsed-refractory",
      label: "Relapsed or refractory disease",
      summary: "Targeted oral therapies guided by FLT3, KMT2A, or NPM1 alterations.",
      options: [
        "aml-gilteritinib",
        "aml-revumenib-kmt2a",
        "aml-revumenib-npm1",
      ],
    },
  ],
  comparabilityHeadline: "Separate trials tested each regimen against placebo, standard chemotherapy, or in single-arm cohorts—without direct trials between overlapping targeted drugs.",
  comparabilityNarrative: {
    text: "No published randomised trial directly compares ivosidenib plus azacitidine against venetoclax plus azacitidine in IDH1-mutated AML, midostaurin against quizartinib in FLT3-mutated disease, or gilteritinib against revumenib when FLT3 and NPM1 mutations co-occur. Likewise, no phase III trial has compared venetoclax plus azacitidine against intensive induction in fit adults; each card below shows what its own study tested.",
    claims: [
      "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine",
      "aml-no-midostaurin-vs-quizartinib",
      "aml-no-phase-iii-venetoclax-azacitidine-vs-induction",
      "aml-no-gilteritinib-vs-revumenib",
    ],
  },
  options: {
    "aml-venetoclax-azacitidine-unfit": {
      shortName: "Venetoclax + azacitidine (unfit)",
      studyLabel: "VIALE-A",
      comparisonLabel: "vs Azacitidine + placebo",
      cardSummary: {
        text: "Prolonged median overall survival to 14.7 vs 9.6 months (HR 0.58) and doubled complete remission (36.7% vs 17.9%), with higher febrile neutropenia (42% vs 19%).",
        claims: ["aml-viale-a-os", "aml-viale-a-remission", "aml-viale-a-safety"],
      },
      detailNarrative: {
        text: "In VIALE-A for newly diagnosed AML ineligible for intensive chemotherapy, adding venetoclax to azacitidine raised 24-month estimated survival to 37.5% versus 16.9% at 43.2 months follow-up and composite remission to 66.4% versus 28.3%. No randomised trial compares it directly with ivosidenib plus azacitidine in IDH1-mutated disease.",
        claims: [
          "aml-viale-a-os",
          "aml-viale-a-remission",
          "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine",
        ],
      },
      watchFor: {
        text: "Grade 3 or higher febrile neutropenia occurred in 42% with venetoclax plus azacitidine versus 19% with azacitidine and placebo.",
        claims: ["aml-viale-a-safety"],
      },
    },
    "aml-ivosidenib-azacitidine": {
      shortName: "Ivosidenib + azacitidine (IDH1-mutated)",
      studyLabel: "AGILE",
      comparisonLabel: "vs Azacitidine + placebo",
      cardSummary: {
        text: "In IDH1-mutated AML ineligible for intensive chemo, prolonged event-free survival (HR 0.33) and median overall survival (29.3 vs 7.9 months post hoc; 24.0 vs 7.9 primary).",
        claims: ["aml-agile-efs", "aml-agile-os"],
      },
      detailNarrative: {
        text: "AGILE tested ivosidenib plus azacitidine in newly diagnosed IDH1-mutated AML, lifting 12-month event-free probability to 37% versus 12% and overall survival to 24.0 versus 7.9 months (HR 0.44) at primary report (29.3 versus 7.9 months, HR 0.42 post hoc). It has not been randomised directly against venetoclax plus azacitidine.",
        claims: [
          "aml-agile-efs",
          "aml-agile-os",
          "aml-no-ivosidenib-azacitidine-vs-venetoclax-azacitidine",
        ],
      },
      watchFor: {
        text: "Grade 3 or higher neutropenia occurred in 27% vs 16% (febrile neutropenia 28% vs 34%), and differentiation syndrome of any grade occurred in 14% vs 8%.",
        claims: ["aml-agile-safety"],
      },
    },
    "aml-venetoclax-low-dose-cytarabine": {
      shortName: "Venetoclax + low-dose cytarabine",
      studyLabel: "VIALE-C",
      comparisonLabel: "vs Low-dose cytarabine + placebo",
      cardSummary: {
        text: "Increased composite remission (48.3% vs 13.2%) and event-free survival (4.9 vs 2.1 months, HR 0.61), but missed statistical significance on the planned primary survival analysis (HR 0.75).",
        claims: ["aml-viale-c-remission", "aml-viale-c-efs", "aml-viale-c-os"],
      },
      detailNarrative: {
        text: "In VIALE-C, adding venetoclax to low-dose cytarabine did not significantly prolong overall survival at the planned primary analysis (median 7.2 vs 4.1 months; HR 0.75), though an unplanned analysis with 6 more months of follow-up reported HR 0.70 and consistent direction across intermediate and poor risk groups.",
        claims: ["aml-viale-c-os", "aml-viale-c-os-risk-2021", "aml-viale-c-remission"],
      },
      watchFor: {
        text: "Grade 3 or higher neutropenia occurred in 47% vs 16% and febrile neutropenia in 32% vs 29%.",
        claims: ["aml-viale-c-safety"],
      },
    },
    "aml-midostaurin-chemotherapy": {
      shortName: "Midostaurin + intensive chemo (FLT3)",
      studyLabel: "RATIFY",
      comparisonLabel: "vs Placebo + intensive chemo",
      cardSummary: {
        text: "Prolonged overall survival (HR 0.78) and event-free survival (HR 0.78) across all FLT3 subtypes (ITD and TKD) when added to standard chemotherapy.",
        claims: ["aml-ratify-os", "aml-ratify-efs", "aml-ratify-subtypes"],
      },
      detailNarrative: {
        text: "In RATIFY (CALGB 10603), adding midostaurin to intensive chemotherapy improved overall and event-free survival consistently across FLT3-ITD and FLT3-TKD subtypes, with similar severe adverse event rates to placebo. No trial directly compares midostaurin against quizartinib.",
        claims: [
          "aml-ratify-os",
          "aml-ratify-subtypes",
          "aml-ratify-safety",
          "aml-no-midostaurin-vs-quizartinib",
        ],
      },
    },
    "aml-quizartinib-chemotherapy": {
      shortName: "Quizartinib + intensive chemo (FLT3-ITD)",
      studyLabel: "QuANTUM-First",
      comparisonLabel: "vs Placebo + intensive chemo",
      cardSummary: {
        text: "Prolonged median overall survival to 31.9 vs 15.1 months (HR 0.78) in newly diagnosed FLT3-ITD-positive AML; severe adverse events were common in both arms (92% vs 90%).",
        claims: ["aml-quantum-first-os", "aml-quantum-first-safety"],
      },
      detailNarrative: {
        text: "QuANTUM-First tested quizartinib specifically in newly diagnosed FLT3-ITD-positive AML alongside intensive chemotherapy, extending overall survival against placebo (HR 0.78). Quizartinib and midostaurin have not been compared head to head.",
        claims: ["aml-quantum-first-os", "aml-no-midostaurin-vs-quizartinib"],
      },
      watchFor: {
        text: "Grade 3 or higher adverse events occurred in 92% with quizartinib versus 90% with placebo.",
        claims: ["aml-quantum-first-safety"],
      },
    },
    "aml-liposomal-chemotherapy": {
      shortName: "CPX-351 liposomal chemo (high-risk/secondary)",
      studyLabel: "CPX-351 Study 301",
      comparisonLabel: "vs Standard 7+3 chemotherapy",
      cardSummary: {
        text: "Prolonged overall survival over 7+3 at 5 years (median 9.33 vs 5.95 months, HR 0.70; 5-year survival 18% vs 8%) with higher remission (47.7% vs 33.3%).",
        claims: ["aml-cpx-351-os", "aml-cpx-351-remission"],
      },
      detailNarrative: {
        text: "In newly diagnosed high-risk or secondary AML, liposomal daunorubicin and cytarabine (CPX-351) improved both remission rate and 5-year survival compared with conventional 7+3, with lower day-30 (5.9% vs 10.6%) and day-60 (13.7% vs 21.2%) mortality that did not reach statistical significance.",
        claims: ["aml-cpx-351-os", "aml-cpx-351-remission", "aml-cpx-351-safety"],
      },
    },
    "aml-intensive-induction": {
      shortName: "Standard 7+3 intensive induction",
      studyLabel: "PARADIGM control arm",
      comparisonLabel: "Conventional induction standard",
      cardSummary: {
        text: "Conventional cytarabine plus anthracycline induction for fit de novo wild-type AML; in phase II PARADIGM, event-free survival and severe infection/bleeding favoured venetoclax plus azacitidine.",
        claims: ["aml-standard-induction", "aml-paradigm-efs", "aml-paradigm-safety"],
      },
      detailNarrative: {
        text: "Cytarabine with daunorubicin or idarubicin remains the conventional induction backbone tested in PARADIGM, and no phase III trial has yet compared it against venetoclax plus azacitidine in fit adults.",
        claims: [
          "aml-standard-induction",
          "aml-no-phase-iii-venetoclax-azacitidine-vs-induction",
        ],
      },
      watchFor: {
        text: "In PARADIGM, grade 3 or higher infection occurred in 41% (vs 28%) and haemorrhage in 12% (vs 2%) on intensive induction.",
        claims: ["aml-paradigm-safety"],
      },
    },
    "aml-venetoclax-azacitidine-fit": {
      shortName: "Venetoclax + azacitidine (fit, FLT3-WT)",
      studyLabel: "PARADIGM (phase II)",
      comparisonLabel: "vs Intensive induction chemo",
      cardSummary: {
        text: "Prolonged event-free survival in a phase II trial (14.5 vs 6.2 months, HR 0.57) with fewer severe infections (28% vs 41%), but excluded FLT3, core-binding factor, and younger NPM1 cases.",
        claims: ["aml-paradigm-efs", "aml-paradigm-safety", "aml-paradigm-limits"],
      },
      detailNarrative: {
        text: "PARADIGM is a phase II randomised trial in induction-eligible adults without FLT3 mutations; it improved event-free survival and reduced severe haemorrhage (2% vs 12%) versus induction chemotherapy, but excluded core binding factor fusions and NPM1 mutations under age 60, and no phase III trial is yet published.",
        claims: [
          "aml-paradigm-efs",
          "aml-paradigm-safety",
          "aml-paradigm-limits",
          "aml-no-phase-iii-venetoclax-azacitidine-vs-induction",
        ],
      },
      watchFor: {
        text: "Phase II evidence only, with event-free survival as primary endpoint; does not settle treatment for FLT3-mutated, core binding factor, or younger NPM1-mutated AML.",
        claims: ["aml-paradigm-limits", "aml-no-phase-iii-venetoclax-azacitidine-vs-induction"],
      },
    },
    "aml-oral-azacitidine-maintenance": {
      shortName: "Oral azacitidine maintenance",
      studyLabel: "QUAZAR AML-001",
      comparisonLabel: "vs Placebo in first remission",
      cardSummary: {
        text: "In first remission without planned transplant, extended median overall survival (24.7 vs 14.8 months, hazard ratio of 0.69) and relapse-free survival (10.2 vs 4.8 months, hazard ratio of 0.65).",
        claims: ["aml-quazar-os", "aml-quazar-rfs"],
      },
      detailNarrative: {
        text: "QUAZAR AML-001 studied oral azacitidine maintenance after intensive chemotherapy in adults who were not candidates for stem cell transplantation, improving both relapse-free and overall survival against placebo.",
        claims: ["aml-quazar-os", "aml-quazar-rfs", "aml-quazar-safety"],
      },
      watchFor: {
        text: "Grade 3 or 4 neutropenia occurred in 41% with oral azacitidine versus 24% with placebo.",
        claims: ["aml-quazar-safety"],
      },
    },
    "aml-gilteritinib": {
      shortName: "Gilteritinib (relapsed/refractory FLT3)",
      studyLabel: "ADMIRAL",
      comparisonLabel: "vs Salvage chemotherapy",
      cardSummary: {
        text: "Prolonged median overall survival (9.3 vs 5.6 months, hazard ratio for death 0.64) and complete remission with full/partial recovery (34.0% vs 15.3%) against salvage chemotherapy.",
        claims: ["aml-admiral-os", "aml-admiral-remission"],
      },
      detailNarrative: {
        text: "In ADMIRAL for relapsed or refractory FLT3-mutated AML, oral gilteritinib improved overall survival and remission over salvage chemotherapy, though event-free survival did not clearly separate (median 2.8 vs 0.7 months, hazard ratio of 0.79). No trial compares gilteritinib directly against revumenib when FLT3 and NPM1 co-occur.",
        claims: [
          "aml-admiral-os",
          "aml-admiral-efs",
          "aml-no-gilteritinib-vs-revumenib",
        ],
      },
      watchFor: {
        text: "Duration-adjusted grade 3+ adverse events were lower than with salvage chemotherapy, with febrile neutropenia (45.9%) most common on gilteritinib.",
        claims: ["aml-admiral-safety"],
      },
    },
    "aml-revumenib-kmt2a": {
      shortName: "Revumenib (KMT2A-rearranged)",
      studyLabel: "AUGMENT-101",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Complete remission or CRh in 22.8% (overall response 63.2%) in a single-arm cohort of relapsed/refractory KMT2A-rearranged acute leukaemia.",
        claims: ["aml-augment-kmt2ar"],
      },
      detailNarrative: {
        text: "AUGMENT-101 evaluated revumenib without a control arm in 57 evaluable patients with relapsed or refractory KMT2A-rearranged acute leukaemia, exceeding its 10% null threshold for CR/CRh (22.8%).",
        claims: ["aml-augment-kmt2ar", "aml-augment-kmt2ar-safety"],
      },
      watchFor: {
        text: "Grade 3 or higher differentiation syndrome occurred in 16.0% and grade 3 or higher QTc prolongation in 13.8%.",
        claims: ["aml-augment-kmt2ar-safety"],
      },
    },
    "aml-revumenib-npm1": {
      shortName: "Revumenib (NPM1-mutated)",
      studyLabel: "AUGMENT-101",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "CR/CRh rate of 23.4% (overall response 46.9%) with median duration 4.7 months in a single-arm cohort of relapsed/refractory NPM1-mutated AML.",
        claims: ["aml-augment-npm1"],
      },
      detailNarrative: {
        text: "In AUGMENT-101's single-arm NPM1-mutated AML cohort, revumenib achieved CR/CRh in 23.4% with a median duration of 4.7 months. It has not been randomised against gilteritinib in patients carrying both FLT3 and NPM1 mutations.",
        claims: ["aml-augment-npm1", "aml-no-gilteritinib-vs-revumenib"],
      },
      watchFor: {
        text: "Treatment-related adverse events led 4.8% of patients to discontinue revumenib.",
        claims: ["aml-augment-npm1-safety"],
      },
    },
  },
  visitPrompt: "“Given my age, overall fitness, and mutation results (FLT3, IDH1, KMT2A, NPM1), which induction, maintenance, or targeted options apply—and what infection or heart-rhythm risks should we plan for?”",
  reviewedOn: "2026-12-20",
};
