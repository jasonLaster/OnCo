import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Myelofibrosis and Polycythaemia Vera.
 * Covers JAK inhibitors and combinations in myelofibrosis alongside haematocrit targets,
 * cytoreduction, ruxolitinib, and rusfertide in polycythaemia vera.
 */
export const report: DecisionReportNarrative = {
  decisionId: "mpn-treatment-decision",
  questionTitle: "Which myelofibrosis or polycythaemia vera treatment fits your blood counts and prior therapy?",
  lede: {
    text: "In myelofibrosis, blood counts—especially haemoglobin and platelets—and prior JAK-inhibitor exposure steer choices among ruxolitinib, momelotinib, fedratinib, pacritinib, and pelabresib combinations; in polycythaemia vera, keeping haematocrit below 45% cuts major clots and deaths, while ropeginterferon, hydroxyurea, ruxolitinib, and rusfertide address cytoreduction and phlebotomy burden.",
    claims: ["mpn-comfort-spleen", "mpn-simplify1-transfusion", "mpn-cytopv-target", "mpn-response-haematocrit", "mpn-verify-response"],
  },
  optionGroups: [
    {
      id: "mf-first-line-jak",
      label: "Myelofibrosis: JAK-inhibitor-naive (platelets ≥50)",
      summary: "Ruxolitinib, investigational pelabresib plus ruxolitinib, and fedratinib for first-line spleen and symptom control.",
      options: [
        "mpn-ruxolitinib-myelofibrosis",
        "mpn-pelabresib-ruxolitinib",
        "mpn-fedratinib-first-line",
      ],
    },
    {
      id: "mf-anaemia-cytopenic-later",
      label: "Myelofibrosis: anaemia, low platelets, or after a JAK inhibitor",
      summary: "Momelotinib versus danazol for anaemic disease, pacritinib for thrombocytopenia, and fedratinib after ruxolitinib.",
      options: [
        "mpn-momelotinib",
        "mpn-danazol",
        "mpn-pacritinib",
        "mpn-fedratinib",
      ],
    },
    {
      id: "pv-targets-and-first-line",
      label: "Polycythaemia vera: haematocrit target & initial cytoreduction",
      summary: "CYTO-PV strict haematocrit target below 45% versus 45%–50%, and PROUD-PV comparing ropeginterferon against hydroxyurea.",
      options: [
        "mpn-haematocrit-below-45",
        "mpn-haematocrit-45-to-50",
        "mpn-ropeginterferon",
        "mpn-hydroxyurea",
      ],
    },
    {
      id: "pv-post-hydroxyurea-and-phlebotomy",
      label: "Polycythaemia vera: after hydroxyurea or phlebotomy-dependent",
      summary: "Ruxolitinib versus best available therapy after hydroxyurea failure, and rusfertide added to usual care for frequent phlebotomy.",
      options: [
        "mpn-ruxolitinib-polycythaemia",
        "mpn-best-available-after-hydroxyurea",
        "mpn-rusfertide",
      ],
    },
  ],
  comparabilityHeadline: "Six direct randomized comparisons anchor key myelofibrosis and PV choices, while momelotinib vs pacritinib and ropeginterferon vs ruxolitinib remain untested.",
  comparabilityNarrative: {
    text: "Direct head-to-head trials compare ruxolitinib with pelabresib plus ruxolitinib (MANIFEST-2) and momelotinib (SIMPLIFY-1), momelotinib with danazol (MOMENTUM), strict vs looser haematocrit targets (CYTO-PV), ropeginterferon with hydroxyurea (PROUD-PV/CONTINUATION-PV), and ruxolitinib with best available therapy after hydroxyurea (RESPONSE, RESPONSE-2, MAJIC-PV). However, searches found no randomized comparisons of momelotinib versus pacritinib, momelotinib versus dose-adjusted ruxolitinib in cytopenic first-line disease, or ropeginterferon versus ruxolitinib in high-risk polycythaemia vera.",
    claims: [
      "mpn-manifest-spleen",
      "mpn-simplify1-spleen",
      "mpn-momentum-symptoms",
      "mpn-cytopv-target",
      "mpn-proud-36m",
      "mpn-response-haematocrit",
      "mpn-no-momelotinib-vs-pacritinib",
      "mpn-no-momelotinib-vs-ruxolitinib-cytopenic",
      "mpn-no-ropeginterferon-vs-ruxolitinib",
    ],
  },
  options: {
    "mpn-ruxolitinib-myelofibrosis": {
      shortName: "Ruxolitinib (1L myelofibrosis, plt ≥50)",
      studyLabel: "COMFORT-I/II & SIMPLIFY-1",
      comparisonLabel: "Head-to-head vs Momelotinib & Pelabresib+Rux",
      cardSummary: {
        text: "Shrank spleens ≥35% in 41.9% vs 0.7% on placebo and halved symptoms in 45.9% vs 5.3% (COMFORT-I OS HR 0.69), and beat momelotinib on symptoms (42.2% vs 28.4%), though fewer were transfusion-free (49.3% vs 66.5%).",
        claims: ["mpn-comfort-spleen", "mpn-comfort-symptoms", "mpn-comfort-survival", "mpn-simplify1-symptoms", "mpn-simplify1-transfusion"],
      },
      detailNarrative: {
        text: "Ruxolitinib is dose-adjustable down to platelets of 50 to 100 and showed spleen and symptom benefits across COMFORT-I and COMFORT-II (28% vs 0% spleen response against best available therapy; five-year COMFORT-II survival hazard ratio was 0.67 and remained uncertain after crossover). No randomized trial compares dose-adjusted ruxolitinib with momelotinib in cytopenic first-line disease.",
        claims: ["mpn-rux-label-dose", "mpn-comfort2-spleen", "mpn-comfort2-survival", "mpn-comfort2-rpsft-5y", "mpn-no-momelotinib-vs-ruxolitinib-cytopenic"],
      },
      watchFor: {
        text: "Can cause cytopenias, shingles (3.5 vs 1.0 per 100 patient-years in COMFORT-I), and non-melanoma skin cancer requiring regular skin checks.",
        claims: ["mpn-rux-cytopenias", "mpn-comfort1-zoster", "mpn-rux-skin-cancer"],
      },
    },
    "mpn-pelabresib-ruxolitinib": {
      shortName: "Pelabresib + ruxolitinib (trial regimen)",
      studyLabel: "MANIFEST-2",
      comparisonLabel: "Head-to-head vs Ruxolitinib + placebo",
      cardSummary: {
        text: "Increased week-24 ≥35% spleen reduction (65.9% vs 35.2%) and reduced severe anaemia (23.1% vs 36.5%), while extra symptom halving was not statistically clear (52.3% vs 46.3%) and severe thrombocytopenia rose (13.2% vs 6.1%).",
        claims: ["mpn-manifest-spleen", "mpn-manifest-anaemia", "mpn-manifest-symptoms", "mpn-manifest-thrombocytopenia"],
      },
      detailNarrative: {
        text: "In JAK-naive myelofibrosis with platelets of 100 or higher, adding pelabresib to ruxolitinib nearly doubled spleen responses and lowered severe anaemia in MANIFEST-2, at the cost of more severe thrombocytopenia and an uncertain incremental symptom advantage.",
        claims: ["mpn-manifest-spleen", "mpn-manifest-anaemia", "mpn-manifest-symptoms", "mpn-manifest-thrombocytopenia"],
      },
      watchFor: {
        text: "Severe thrombocytopenia occurred in 13.2% vs 6.1% with ruxolitinib alone, and extra symptom benefit was not statistically clear.",
        claims: ["mpn-manifest-thrombocytopenia", "mpn-manifest-symptoms"],
      },
    },
    "mpn-fedratinib-first-line": {
      shortName: "Fedratinib (1L higher-risk MF)",
      studyLabel: "JAKARTA",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Achieved ≥35% spleen shrinkage in 36% (400 mg) and 40% (500 mg) vs 1% on placebo and halved symptoms in 36% and 34% vs 7%; carries a boxed warning for Wernicke encephalopathy.",
        claims: ["mpn-jakarta-spleen", "mpn-jakarta-symptoms", "mpn-fedratinib-encephalopathy"],
      },
      detailNarrative: {
        text: "In JAK-naive intermediate-2 or high-risk myelofibrosis with platelets of at least 50, JAKARTA demonstrated strong spleen and symptom responses over placebo, with thiamine testing required before starting because encephalopathy occurred in 4 patients on 500 mg.",
        claims: ["mpn-jakarta-spleen", "mpn-jakarta-symptoms", "mpn-fedratinib-encephalopathy", "mpn-jakarta-encephalopathy"],
      },
      watchFor: {
        text: "Boxed warning for serious and fatal encephalopathy including Wernicke encephalopathy; check and replete thiamine before starting.",
        claims: ["mpn-fedratinib-encephalopathy", "mpn-jakarta-encephalopathy"],
      },
    },
    "mpn-fedratinib": {
      shortName: "Fedratinib (post-JAK inhibitor MF)",
      studyLabel: "JAKARTA2",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "In single-arm JAKARTA2 after ruxolitinib, achieved ≥35% spleen reduction in 31% (30% stringent cohort) and ≥50% symptom reduction in 27%, with grade 3–4 anaemia in 38% and thrombocytopenia in 22%.",
        claims: ["mpn-jakarta2-spleen", "mpn-jakarta2-symptoms", "mpn-jakarta2-cytopenias"],
      },
      detailNarrative: {
        text: "Fedratinib provides a second-line option after ruxolitinib resistance or intolerance in higher-risk myelofibrosis with platelets of at least 50, backed by single-arm responses and requiring baseline thiamine verification.",
        claims: ["mpn-jakarta2-spleen", "mpn-jakarta2-symptoms", "mpn-fedratinib-encephalopathy", "mpn-jakarta2-cytopenias"],
      },
      watchFor: {
        text: "Boxed encephalopathy warning requiring thiamine checks, alongside grade 3–4 anaemia (38%) and thrombocytopenia (22%).",
        claims: ["mpn-fedratinib-encephalopathy", "mpn-jakarta2-cytopenias"],
      },
    },
    "mpn-momelotinib": {
      shortName: "Momelotinib (anaemic myelofibrosis)",
      studyLabel: "MOMENTUM & SIMPLIFY-1",
      comparisonLabel: "Head-to-head vs Danazol & Ruxolitinib",
      cardSummary: {
        text: "Beat danazol on symptoms (25% vs 9%) and transfusion independence (30% vs 20%) after a JAK inhibitor; in JAK-naive SIMPLIFY-1 matched ruxolitinib on spleen (26.5% vs 29.0%) with higher transfusion independence (66.5% vs 49.3%) but lower symptom response (28.4% vs 42.2%).",
        claims: ["mpn-momentum-symptoms", "mpn-momentum-transfusion", "mpn-simplify1-spleen", "mpn-simplify1-transfusion", "mpn-simplify1-symptoms"],
      },
      detailNarrative: {
        text: "Momelotinib targets myelofibrosis with anaemia both after prior JAK therapy (less severe anaemia than danazol, 61% vs 75%, though similar grade 3+ thrombocytopenia at 28% vs 26%) and first line (less grade 3–4 anaemia than ruxolitinib, 5.6% vs 23.1%). No randomized trial compares momelotinib against pacritinib or against dose-adjusted ruxolitinib in cytopenic first-line disease.",
        claims: [
          "mpn-momentum-anaemia",
          "mpn-momentum-platelets",
          "mpn-simplify1-cytopenias",
          "mpn-no-momelotinib-vs-pacritinib",
          "mpn-no-momelotinib-vs-ruxolitinib-cytopenic",
        ],
      },
      watchFor: {
        text: "Higher neuropathy (10.3% vs 4.6%) and discontinuations (13.1% vs 5.6%) than ruxolitinib in SIMPLIFY-1, and 18% fatal treatment-emergent events through week 48 in the frail MOMENTUM cohort.",
        claims: ["mpn-simplify1-neuropathy", "mpn-simplify1-discontinuation", "mpn-momentum-fatal-events"],
      },
    },
    "mpn-danazol": {
      shortName: "Danazol (post-JAK anaemic MF)",
      studyLabel: "MOMENTUM",
      comparisonLabel: "Head-to-head vs Momelotinib",
      cardSummary: {
        text: "Had fewer symptom responses (9% vs 25%) and more severe anaemia (75% vs 61%) than momelotinib after a prior JAK inhibitor in MOMENTUM.",
        claims: ["mpn-momentum-symptoms", "mpn-momentum-anaemia"],
      },
      detailNarrative: {
        text: "Danazol served as the active comparator in MOMENTUM and was outperformed by momelotinib on both symptom reduction and severe anaemia rates.",
        claims: ["mpn-momentum-symptoms", "mpn-momentum-anaemia"],
      },
    },
    "mpn-pacritinib": {
      shortName: "Pacritinib (MF with platelets <100)",
      studyLabel: "PERSIST-2",
      comparisonLabel: "vs Best available therapy",
      cardSummary: {
        text: "Shrank spleens ≥35% in 18% vs 3% on best available therapy with platelets ≤100 (US accelerated approval is for platelets below 50); pooled symptom gain was not statistically significant (25% vs 14%).",
        claims: ["mpn-persist2-spleen", "mpn-pacritinib-label", "mpn-persist2-symptoms"],
      },
      detailNarrative: {
        text: "Pacritinib addresses thrombocytopenic myelofibrosis (with twice-daily dosing reaching 32% vs 14% symptom response in PERSIST-2), but carries accelerated US approval pending confirmatory clinical benefit and has no randomized trial against momelotinib.",
        claims: ["mpn-persist2-spleen", "mpn-pacritinib-label", "mpn-persist2-symptoms", "mpn-no-momelotinib-vs-pacritinib"],
      },
      watchFor: {
        text: "With platelets below 50, serious bleeding occurred in 13% and fatal bleeding in 2%; severe thrombocytopenia (31%–32% vs 18%) and discontinuations (9%–14% vs 4%) were also higher.",
        claims: ["mpn-pacritinib-bleeding", "mpn-persist2-thrombocytopenia", "mpn-persist2-discontinuation"],
      },
    },
    "mpn-haematocrit-below-45": {
      shortName: "Strict haematocrit target (<45%)",
      studyLabel: "CYTO-PV",
      comparisonLabel: "Head-to-head vs 45%–50% target",
      cardSummary: {
        text: "Keeping haematocrit below 45% reduced cardiovascular deaths and major clots to 2.7% versus 9.8% with a 45% to 50% target.",
        claims: ["mpn-cytopv-target"],
      },
      detailNarrative: {
        text: "CYTO-PV directly proved that maintaining haematocrit below 45% lowers cardiovascular death and major thrombosis compared with a looser 45% to 50% target.",
        claims: ["mpn-cytopv-target", "mpn-cytopv-looser"],
      },
    },
    "mpn-haematocrit-45-to-50": {
      shortName: "Looser haematocrit target (45%–50%)",
      studyLabel: "CYTO-PV",
      comparisonLabel: "Head-to-head vs <45% target",
      cardSummary: {
        text: "Carried 3.91 times the hazard of cardiovascular death or major clot (9.8% vs 2.7%) compared with keeping haematocrit below 45%.",
        claims: ["mpn-cytopv-looser", "mpn-cytopv-target"],
      },
      detailNarrative: {
        text: "Allowing haematocrit between 45% and 50% nearly quadrupled the hazard of cardiovascular death or major thrombosis in CYTO-PV.",
        claims: ["mpn-cytopv-looser", "mpn-cytopv-target"],
      },
    },
    "mpn-ropeginterferon": {
      shortName: "Ropeginterferon alfa-2b (PV)",
      studyLabel: "PROUD-PV & CONTINUATION-PV",
      comparisonLabel: "Head-to-head vs Hydroxyurea",
      cardSummary: {
        text: "Did not match hydroxyurea at 12 months (21% vs 28%), but reached higher complete response by 36 months (53% vs 38%) and five-year JAK2 molecular response (69.1% vs 21.6%); five-year blood count difference was unclear (55.8% vs 44.0%).",
        claims: ["mpn-proud-12m", "mpn-proud-36m", "mpn-proud-60m-molecular", "mpn-proud-60m-counts"],
      },
      detailNarrative: {
        text: "European LeukemiaNet recommends an interferon when younger patients without an earlier clot need cytoreduction (advising cytoreduction under age 60 only for specific problems). No randomized trial compares ropeginterferon directly with ruxolitinib in high-risk PV.",
        claims: ["mpn-eln-interferon", "mpn-eln-low-risk", "mpn-proud-36m", "mpn-no-ropeginterferon-vs-ruxolitinib"],
      },
      watchFor: {
        text: "Carries the interferon boxed warning for serious neuropsychiatric, autoimmune, ischaemic, and infectious disorders.",
        claims: ["mpn-ropeginterferon-boxed"],
      },
    },
    "mpn-hydroxyurea": {
      shortName: "Hydroxyurea (PV)",
      studyLabel: "PROUD-PV & CONTINUATION-PV",
      comparisonLabel: "Head-to-head vs Ropeginterferon",
      cardSummary: {
        text: "Achieved 28% vs 21% response at 12 months, though complete response by 36 months (38% vs 53%) and five-year JAK2 molecular response (21.6% vs 69.1%) were lower than with ropeginterferon.",
        claims: ["mpn-proud-12m", "mpn-proud-36m", "mpn-proud-60m-molecular"],
      },
      detailNarrative: {
        text: "Hydroxyurea acts faster at 12 months in polycythaemia vera, while ropeginterferon produced higher 36-month complete responses and deeper five-year JAK2 reductions; under age 60 without prior clots, experts advise cytoreduction only for particular problems.",
        claims: ["mpn-proud-12m", "mpn-proud-36m", "mpn-proud-60m-molecular", "mpn-eln-low-risk"],
      },
    },
    "mpn-ruxolitinib-polycythaemia": {
      shortName: "Ruxolitinib (PV after hydroxyurea)",
      studyLabel: "RESPONSE, RESPONSE-2 & MAJIC-PV",
      comparisonLabel: "Head-to-head vs Best available therapy",
      cardSummary: {
        text: "Improved haematocrit control with (60% vs 20%) and without splenomegaly (62% vs 19%), symptoms (49% vs 5%), and event-free survival in MAJIC-PV (HR 0.58), without a clear five-year OS gap after crossover.",
        claims: ["mpn-response-haematocrit", "mpn-response2-haematocrit", "mpn-response-symptoms", "mpn-majic-event-free", "mpn-response-survival"],
      },
      detailNarrative: {
        text: "When hydroxyurea fails or is not tolerated, ruxolitinib beat best available therapy on composite haematocrit/spleen control (21% vs 1%), complete remission (24% vs 9% in RESPONSE; 43% vs 26% within a year in MAJIC-PV), and event-free survival. No randomized trial compares it against ropeginterferon.",
        claims: ["mpn-response-composite", "mpn-response-remission", "mpn-majic-complete-response", "mpn-majic-event-free", "mpn-no-ropeginterferon-vs-ruxolitinib"],
      },
      watchFor: {
        text: "Shingles occurred in 6% vs 0% on best available therapy, and regular skin checks are advised for non-melanoma skin cancer.",
        claims: ["mpn-response-zoster", "mpn-rux-skin-cancer"],
      },
    },
    "mpn-best-available-after-hydroxyurea": {
      shortName: "Best available therapy after hydroxyurea",
      studyLabel: "RESPONSE & MAJIC-PV",
      comparisonLabel: "Head-to-head vs Ruxolitinib",
      cardSummary: {
        text: "Reached far lower haematocrit control (20% vs 60% in RESPONSE) and complete responses within a year (26% vs 43% in MAJIC-PV) than ruxolitinib.",
        claims: ["mpn-response-haematocrit", "mpn-majic-complete-response"],
      },
      detailNarrative: {
        text: "Continuing alternative best available therapy after hydroxyurea resistance or intolerance yielded substantially less haematocrit and complete-response control than switching to ruxolitinib.",
        claims: ["mpn-response-haematocrit", "mpn-majic-complete-response"],
      },
    },
    "mpn-rusfertide": {
      shortName: "Rusfertide added to usual care (PV)",
      studyLabel: "VERIFY",
      comparisonLabel: "vs Placebo + usual care",
      cardSummary: {
        text: "Eliminated phlebotomy eligibility in 77% vs 33% during weeks 20 to 32 and cut average phlebotomies over 32 weeks from 1.8 to 0.5; platelet counts must be monitored.",
        claims: ["mpn-verify-response", "mpn-verify-phlebotomies", "mpn-rusfertide-platelets"],
      },
      detailNarrative: {
        text: "For patients with polycythaemia vera who remain dependent on frequent phlebotomies, adding rusfertide markedly reduced phlebotomy need over 32 weeks in VERIFY while requiring blood-count monitoring for rising platelets.",
        claims: ["mpn-verify-response", "mpn-verify-phlebotomies", "mpn-rusfertide-platelets"],
      },
      watchFor: {
        text: "Rusfertide can raise the platelet count, requiring blood-count checks after starting and after dose changes.",
        claims: ["mpn-rusfertide-platelets"],
      },
    },
  },
  visitPrompt: "“Given my blood counts, symptoms, and prior treatments, which myelofibrosis or polycythaemia vera option best matches my platelet, anaemia, or haematocrit goals—and what safety monitoring is needed?”",
  reviewedOn: "2026-12-20",
};
