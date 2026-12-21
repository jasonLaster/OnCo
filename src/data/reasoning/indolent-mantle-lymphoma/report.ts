import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Follicular Lymphoma.
 * Pairs frontline head-to-head RCTs (GALLIUM, RELEVANCE) and relapse RCT (AUGMENT) with single-arm CAR T-cell and bispecific antibody cohorts.
 */
export const follicularLymphomaReport: DecisionReportNarrative = {
  decisionId: "follicular-lymphoma-decision",
  questionTitle: "Which first-line or relapsed therapy fits follicular lymphoma?",
  lede: {
    text: "In untreated advanced follicular lymphoma needing therapy, head-to-head trials contrast obinutuzumab versus rituximab immunochemotherapy (GALLIUM) and lenalidomide plus rituximab (RELEVANCE) with similar long-term survival but distinct toxicity profiles, while later relapses weigh AUGMENT lenalidomide-rituximab against single-arm CAR T-cell and bispecific antibody options.",
    claims: [
      "iml-gallium-pfs",
      "iml-gallium-os",
      "iml-relevance-os",
      "iml-augment-pfs",
      "iml-fl-no-car-t-bispecific-comparison",
    ],
  },
  optionGroups: [
    {
      id: "first-line-advanced",
      label: "First-line treatment for advanced follicular lymphoma",
      summary: "Head-to-head randomized trials of anti-CD20 immunochemotherapy and chemotherapy-free lenalidomide plus rituximab.",
      options: ["fl-obinutuzumab-chemo", "fl-rituximab-chemo", "fl-lenalidomide-first"],
    },
    {
      id: "relapsed-rituximab-sensitive",
      label: "Relapsed disease not refractory to rituximab",
      summary: "Randomized AUGMENT comparison of adding lenalidomide to rituximab versus rituximab alone.",
      options: ["fl-lenalidomide-relapse", "fl-rituximab-relapse"],
    },
    {
      id: "third-line-cellular-and-bispecific",
      label: "CAR T-cell & bispecific options (2+ prior lines)",
      summary: "Single-arm studies of axi-cel, tisa-cel, and fixed-duration mosunetuzumab without randomized head-to-head comparisons.",
      options: ["fl-axi-cel", "fl-tisa-cel", "fl-mosunetuzumab"],
    },
  ],
  comparabilityHeadline: "Direct randomized trials compare frontline regimens and rituximab-sensitive relapse therapy, but no trial directly compares CAR T-cells with bispecific antibodies.",
  comparabilityNarrative: {
    text: "GALLIUM directly compared obinutuzumab against rituximab with chemotherapy and maintenance (seven-year PFS 63.4% vs 55.7%; 7-year OS 88.5% vs 87.2%, HR 0.86), RELEVANCE compared lenalidomide plus rituximab against rituximab plus chemotherapy (6-year OS 89% in both arms), and AUGMENT compared lenalidomide plus rituximab against rituximab alone at relapse (PFS HR 0.46; OS HR 0.59). After two or more prior lines, axi-cel, tisa-cel, and mosunetuzumab come from separate single-arm cohorts with no randomized CAR T-cell versus bispecific trial.",
    claims: [
      "iml-gallium-pfs",
      "iml-gallium-os",
      "iml-relevance-os",
      "iml-augment-pfs",
      "iml-augment-os",
      "iml-fl-no-car-t-bispecific-comparison",
    ],
  },
  options: {
    "fl-obinutuzumab-chemo": {
      shortName: "Obinutuzumab + chemo & maintenance",
      studyLabel: "GALLIUM",
      comparisonLabel: "Head-to-head vs rituximab + chemo",
      cardSummary: {
        text: "Extended seven-year PFS over rituximab-based therapy (63.4% vs 55.7%) without an overall survival difference (7-year OS 88.5% vs 87.2%, HR 0.86), with more serious adverse events (48.9% vs 43.4%).",
        claims: ["iml-gallium-pfs", "iml-gallium-os", "iml-gallium-serious"],
      },
      detailNarrative: {
        text: "At final GALLIUM follow-up, obinutuzumab immunochemotherapy and maintenance prolonged progression-free survival compared with rituximab-based therapy (63.4% vs 55.7%), while 7-year overall survival did not differ significantly (88.5% vs 87.2%, HR 0.86).",
        claims: ["iml-gallium-pfs", "iml-gallium-os", "iml-gallium-serious"],
      },
      watchFor: {
        text: "Serious adverse events were more frequent with obinutuzumab than rituximab (48.9% vs 43.4%; fatal adverse events 4.4% vs 4.5%).",
        claims: ["iml-gallium-serious"],
      },
    },
    "fl-rituximab-chemo": {
      shortName: "Rituximab + chemo & maintenance",
      studyLabel: "GALLIUM / RELEVANCE",
      comparisonLabel: "Head-to-head vs obinutuzumab & R2",
      cardSummary: {
        text: "Fewer serious adverse events than obinutuzumab in GALLIUM (43.4% vs 48.9%) and similar 7-year overall survival (87.2% vs 88.5%), with shorter seven-year PFS (55.7% vs 63.4%).",
        claims: ["iml-gallium-serious", "iml-gallium-os", "iml-gallium-pfs"],
      },
      detailNarrative: {
        text: "Rituximab plus chemotherapy and maintenance serves as the established comparator across both GALLIUM and RELEVANCE, trading shorter PFS against obinutuzumab (55.7% vs 63.4%) for fewer serious adverse events (43.4% vs 48.9%) and equivalent long-term survival.",
        claims: ["iml-gallium-serious", "iml-gallium-pfs", "iml-gallium-os"],
      },
    },
    "fl-lenalidomide-first": {
      shortName: "Lenalidomide + rituximab (first-line)",
      studyLabel: "RELEVANCE",
      comparisonLabel: "Head-to-head vs rituximab + chemo",
      cardSummary: {
        text: "Chemotherapy-free option with similar 6-year OS (89% in both arms) and lower grade 3–4 neutropenia (32% vs 50%), though it did not prove superiority and caused more severe skin reactions (7% vs 1%).",
        claims: [
          "iml-relevance-os",
          "iml-relevance-neutropenia",
          "iml-relevance-pfs",
          "iml-relevance-skin",
        ],
      },
      detailNarrative: {
        text: "RELEVANCE tested lenalidomide plus rituximab against rituximab plus chemotherapy and did not establish superiority (ten-year median PFS 110.6 months vs 102.8 months; 6-year OS 89% in both arms). Its safety profile shifted away from neutropenia toward cutaneous reactions.",
        claims: [
          "iml-relevance-pfs",
          "iml-relevance-os",
          "iml-relevance-neutropenia",
          "iml-relevance-skin",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 cutaneous reactions occurred in 7% with lenalidomide plus rituximab versus 1% with rituximab plus chemotherapy.",
        claims: ["iml-relevance-skin"],
      },
    },
    "fl-lenalidomide-relapse": {
      shortName: "Lenalidomide + rituximab (relapsed)",
      studyLabel: "AUGMENT",
      comparisonLabel: "Head-to-head vs rituximab alone",
      cardSummary: {
        text: "Prolonged PFS (HR 0.46) and favoured overall survival (HR 0.59) over rituximab alone in rituximab-sensitive relapsed indolent lymphoma, with more grade 3–4 neutropenia (50% vs 13%).",
        claims: ["iml-augment-pfs", "iml-augment-os", "iml-augment-neutropenia"],
      },
      detailNarrative: {
        text: "In AUGMENT for relapsed or refractory follicular and marginal zone lymphoma not refractory to rituximab, adding lenalidomide prolonged independent-review PFS (HR 0.46) and favoured long-term overall survival (HR 0.59) over placebo plus rituximab.",
        claims: ["iml-augment-pfs", "iml-augment-os", "iml-augment-neutropenia"],
      },
      watchFor: {
        text: "Grade 3 or 4 neutropenia occurred in 50% with lenalidomide plus rituximab versus 13% with rituximab alone.",
        claims: ["iml-augment-neutropenia"],
      },
    },
    "fl-rituximab-relapse": {
      shortName: "Rituximab alone (relapsed)",
      studyLabel: "AUGMENT",
      comparisonLabel: "Head-to-head vs lenalidomide + rituximab",
      cardSummary: {
        text: "Lower grade 3–4 neutropenia (13% vs 50%) than adding lenalidomide, but shorter progression-free survival (HR 0.46 favouring the combination).",
        claims: ["iml-augment-neutropenia", "iml-augment-pfs"],
      },
      detailNarrative: {
        text: "In AUGMENT, rituximab monotherapy had a lower rate of grade 3 or 4 neutropenia (13% vs 50%) than lenalidomide plus rituximab, at the expense of shorter progression-free survival.",
        claims: ["iml-augment-neutropenia", "iml-augment-pfs"],
      },
    },
    "fl-axi-cel": {
      shortName: "Axi-cel CAR T-cell therapy (2+ prior lines)",
      studyLabel: "ZUMA-5",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Recorded 92% objective response and 74% complete response (n = 104 pooled indolent cohort; 60-month lymphoma-specific PFS 64.0% in follicular lymphoma), with 7% grade 3+ CRS and 19% grade 3–4 neurotoxicity.",
        claims: [
          "iml-zuma5-orr",
          "iml-zuma5-fl-lymphoma-pfs",
          "iml-zuma5-crs",
          "iml-zuma5-neuro",
        ],
      },
      detailNarrative: {
        text: "In the single-arm ZUMA-5 study after two or more prior lines, axicabtagene ciloleucel achieved a 92% objective response rate (74% complete response) in the pooled indolent cohort and 64.0% estimated 60-month lymphoma-specific PFS in follicular lymphoma. No randomized trial compares CAR T-cell therapy with bispecific antibodies.",
        claims: [
          "iml-zuma5-orr",
          "iml-zuma5-fl-lymphoma-pfs",
          "iml-fl-no-car-t-bispecific-comparison",
        ],
      },
      watchFor: {
        text: "Grade 3 or worse cytokine release syndrome occurred in 7% and grade 3 or 4 neurological events in 19%.",
        claims: ["iml-zuma5-crs", "iml-zuma5-neuro"],
      },
    },
    "fl-tisa-cel": {
      shortName: "Tisa-cel CAR T-cell therapy (2+ prior lines)",
      studyLabel: "ELARA",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Achieved 68.1% complete response (86.2% overall response) in single-arm ELARA, with 48.5% any-grade CRS (0% grade 3+) and 4.1% ICANS (1% grade 3+).",
        claims: ["iml-elara-cr", "iml-elara-crs", "iml-elara-icans"],
      },
      detailNarrative: {
        text: "In the single-arm ELARA trial for relapsed or refractory follicular lymphoma, tisagenlecleucel produced a 68.1% complete response rate and 86.2% overall response rate without a comparator arm.",
        claims: ["iml-elara-cr", "iml-elara-crs", "iml-elara-icans", "iml-fl-no-car-t-bispecific-comparison"],
      },
      watchFor: {
        text: "Within 8 weeks of infusion (n = 97), CRS occurred in 48.5% (0% grade 3 or higher) and ICANS in 4.1% (1% grade 3 or higher).",
        claims: ["iml-elara-crs", "iml-elara-icans"],
      },
    },
    "fl-mosunetuzumab": {
      shortName: "Mosunetuzumab bispecific (2+ prior lines)",
      studyLabel: "GO29781",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Fixed-duration off-the-shelf bispecific antibody with 60.0% complete response on independent review; CRS occurred in 44% (mostly grade 1–2 in cycle 1).",
        claims: ["iml-mosun-cr", "iml-mosun-crs"],
      },
      detailNarrative: {
        text: "In the single-arm GO29781 follicular lymphoma cohort, fixed-duration mosunetuzumab achieved a 60.0% complete response rate without a randomized comparator against CAR T-cell therapy.",
        claims: ["iml-mosun-cr", "iml-mosun-crs", "iml-fl-no-car-t-bispecific-comparison"],
      },
      watchFor: {
        text: "Cytokine release syndrome occurred in 44% of patients (26% grade 1 and 17% grade 2, mostly in cycle 1).",
        claims: ["iml-mosun-crs"],
      },
    },
  },
  visitPrompt: "“Given my treatment history and whether my lymphoma responded to rituximab, how do we balance longer remission, infection or CRS risks, and practical access across antibody, lenalidomide, CAR T-cell, or bispecific options?”",
  reviewedOn: "2026-12-20",
};

/**
 * Authored Decision Report Narrative for Mantle Cell Lymphoma.
 * Covers frontline younger (TRIANGLE) and older (ECHO, SHINE) RCTs, relapsed BTK-naive options (SYMPATICO and single-agent BTKis), and post-covalent BTK options (ZUMA-2, BRUIN).
 */
export const mantleCellLymphomaReport: DecisionReportNarrative = {
  decisionId: "mantle-cell-lymphoma-decision",
  questionTitle: "Which frontline or relapsed therapy fits mantle cell lymphoma?",
  lede: {
    text: "Frontline mantle cell lymphoma is stratified by age and transplant fitness—with TRIANGLE showing that adding ibrutinib without autologous transplant improved survival over transplant alone in younger patients, and ECHO showing that adding acalabrutinib to bendamustine-rituximab extended progression-free survival in older patients—while relapse choices hinge on prior covalent BTK inhibitor exposure.",
    claims: [
      "iml-triangle-i-a-os",
      "iml-triangle-ai-i",
      "iml-echo-pfs",
      "iml-sympatico-pfs",
      "iml-mcl-no-post-btk-sequence",
    ],
  },
  optionGroups: [
    {
      id: "frontline-younger-fit",
      label: "First-line for younger transplant-fit patients (TRIANGLE)",
      summary: "Three-arm randomized evaluation of adding ibrutinib with or without autologous stem cell transplant.",
      options: [
        "mcl-triangle-ibrutinib-no-transplant",
        "mcl-triangle-ibrutinib-transplant",
        "mcl-triangle-transplant-control",
      ],
    },
    {
      id: "frontline-older-non-transplant",
      label: "First-line for older patients without planned transplant",
      summary: "Bendamustine-rituximab alone or combined with acalabrutinib (ECHO) or ibrutinib (SHINE).",
      options: ["mcl-acalabrutinib-br", "mcl-br", "mcl-shine-ibrutinib-br"],
    },
    {
      id: "relapsed-btk-naive",
      label: "Relapsed disease without prior BTK or BCL2 inhibitor",
      summary: "Ibrutinib plus venetoclax (SYMPATICO) and single-agent covalent BTK inhibitors.",
      options: ["mcl-ibrutinib-venetoclax", "mcl-acalabrutinib", "mcl-zanubrutinib", "mcl-ibrutinib"],
    },
    {
      id: "post-covalent-btk",
      label: "After a covalent BTK inhibitor",
      summary: "Single-arm brexucabtagene autoleucel CAR T-cell therapy (ZUMA-2) and non-covalent pirtobrutinib (BRUIN).",
      options: ["mcl-brexu-cel", "mcl-pirtobrutinib"],
    },
  ],
  comparabilityHeadline: "Direct randomized trials anchor frontline TRIANGLE, ECHO, SHINE, and relapsed SYMPATICO, while post-BTK sequencing has no randomized head-to-head trial.",
  comparabilityNarrative: {
    text: "In younger patients, TRIANGLE directly showed longer 4-year overall survival with ibrutinib without transplant versus transplant without ibrutinib (90% vs 81%, HR 0.57), while adding transplant to ibrutinib did not establish superior 4-year failure-free survival (82% vs 81%, HR 0.86). In older patients, ECHO (acalabrutinib) and SHINE (ibrutinib) each extended PFS over bendamustine-rituximab without proving longer survival. After covalent BTK inhibition, no randomized trial compares CAR T-cell therapy first against pirtobrutinib first.",
    claims: [
      "iml-triangle-i-a-os",
      "iml-triangle-ai-i",
      "iml-echo-pfs",
      "iml-echo-os",
      "iml-shine-pfs",
      "iml-mcl-no-post-btk-sequence",
    ],
  },
  options: {
    "mcl-triangle-ibrutinib-no-transplant": {
      shortName: "Ibrutinib + chemoimmunotherapy (no transplant)",
      studyLabel: "TRIANGLE",
      comparisonLabel: "Head-to-head vs transplant arms",
      cardSummary: {
        text: "Improved 4-year OS over transplant without ibrutinib (90% vs 81%, HR 0.57), matched 4-year failure-free survival of transplant + ibrutinib (81% vs 82%), and lowered severe infections (26% vs 34%).",
        claims: [
          "iml-triangle-i-a-os",
          "iml-triangle-ai-i",
          "iml-triangle-ai-i-infections",
        ],
      },
      detailNarrative: {
        text: "In TRIANGLE for younger patients (ages 18–65), adding ibrutinib to intensive immunochemotherapy and maintenance without autologous transplant delivered longer 4-year overall survival than transplant alone (90% vs 81%, HR 0.57), while omitting transplant reduced maintenance/follow-up grade 3–5 infections (26% vs 34%) without inferior 4-year failure-free survival (81% vs 82%). Note that ibrutinib's US relapsed MCL label was voluntarily withdrawn.",
        claims: [
          "iml-triangle-i-a-os",
          "iml-triangle-ai-i",
          "iml-triangle-ai-i-infections",
          "iml-ibrutinib-us-withdrawal",
        ],
      },
      watchFor: {
        text: "Check local regulatory and funding access: Pharmacyclics voluntarily asked the FDA to withdraw the US mantle cell lymphoma indication for ibrutinib.",
        claims: ["iml-ibrutinib-us-withdrawal"],
      },
    },
    "mcl-triangle-ibrutinib-transplant": {
      shortName: "Ibrutinib + chemoimmunotherapy + transplant",
      studyLabel: "TRIANGLE",
      comparisonLabel: "Head-to-head vs no-transplant & control",
      cardSummary: {
        text: "Improved failure-free survival (82% vs 70%, HR 0.63) and 4-year OS (88% vs 81%, HR 0.59) over transplant alone, but adding transplant to ibrutinib raised grade 3–5 blood toxicity (54% vs 28%).",
        claims: [
          "iml-triangle-ai-a",
          "iml-triangle-ai-a-os",
          "iml-triangle-ai-i",
          "iml-triangle-ai-i-haem",
        ],
      },
      detailNarrative: {
        text: "Adding ibrutinib to intensive immunochemotherapy plus autologous transplant outperformed transplant without ibrutinib on both failure-free survival (82% vs 70%) and 4-year overall survival (88% vs 81%), yet did not prove superior failure-free survival over ibrutinib without transplant (82% vs 81%, HR 0.86).",
        claims: [
          "iml-triangle-ai-a",
          "iml-triangle-ai-a-os",
          "iml-triangle-ai-i",
          "iml-triangle-ai-i-haem",
        ],
      },
      watchFor: {
        text: "During maintenance or follow-up, grade 3–5 haematological toxicity occurred in 54% with transplant plus ibrutinib versus 28% without transplant, and US ibrutinib MCL approval was withdrawn.",
        claims: ["iml-triangle-ai-i-haem", "iml-ibrutinib-us-withdrawal"],
      },
    },
    "mcl-triangle-transplant-control": {
      shortName: "Chemoimmunotherapy + transplant (no ibrutinib)",
      studyLabel: "TRIANGLE",
      comparisonLabel: "Head-to-head vs ibrutinib arms",
      cardSummary: {
        text: "Historical transplant-alone control had shorter 4-year overall survival than the ibrutinib-without-transplant arm (81% vs 90%, HR 0.57).",
        claims: ["iml-triangle-i-a-os"],
      },
      detailNarrative: {
        text: "In TRIANGLE extended follow-up, intensive immunochemotherapy and autologous transplant without ibrutinib had lower 4-year overall survival (81% vs 90%) than the ibrutinib-containing arm without transplant.",
        claims: ["iml-triangle-i-a-os"],
      },
    },
    "mcl-acalabrutinib-br": {
      shortName: "Acalabrutinib + bendamustine/rituximab",
      studyLabel: "ECHO",
      comparisonLabel: "Head-to-head vs BR + placebo",
      cardSummary: {
        text: "Prolonged median PFS in older untreated patients (66.4 vs 49.6 months, HR 0.73), while overall survival was not established (HR 0.86) and crude grade 3+ infections were 41.1% vs 34.0%.",
        claims: ["iml-echo-pfs", "iml-echo-os", "iml-echo-infections"],
      },
      detailNarrative: {
        text: "In ECHO for older untreated mantle cell lymphoma without planned transplant, adding acalabrutinib to bendamustine and rituximab extended median progression-free survival from 49.6 to 66.4 months (HR 0.73), without establishing a statistically significant overall survival gain (HR 0.86).",
        claims: ["iml-echo-pfs", "iml-echo-os", "iml-echo-infections"],
      },
      watchFor: {
        text: "Grade 3 or higher infections occurred in 41.1% versus 34.0% by crude incidence (smaller gap after exposure adjustment).",
        claims: ["iml-echo-infections"],
      },
    },
    "mcl-br": {
      shortName: "Bendamustine + rituximab alone",
      studyLabel: "ECHO / SHINE control",
      comparisonLabel: "Head-to-head vs + acalabrutinib / ibrutinib",
      cardSummary: {
        text: "Lower crude severe infections than adding acalabrutinib in ECHO (34.0% vs 41.1%), with shorter median PFS (49.6 vs 66.4 months) and no proven OS disadvantage.",
        claims: ["iml-echo-infections", "iml-echo-pfs", "iml-echo-os"],
      },
      detailNarrative: {
        text: "Bendamustine and rituximab alone had shorter progression-free survival than adding acalabrutinib in ECHO (median 49.6 vs 66.4 months) but a lower crude rate of grade 3 or higher infections (34.0% vs 41.1%).",
        claims: ["iml-echo-infections", "iml-echo-pfs"],
      },
    },
    "mcl-shine-ibrutinib-br": {
      shortName: "Ibrutinib + bendamustine/rituximab (historical)",
      studyLabel: "SHINE",
      comparisonLabel: "Head-to-head vs BR + placebo",
      cardSummary: {
        text: "Prolonged median PFS (80.6 vs 52.9 months, HR 0.75) without an overall survival gain, with higher grade 3–4 toxicity (81.5% vs 77.3%) and US label withdrawal.",
        claims: [
          "iml-shine-pfs",
          "iml-shine-survival-limit",
          "iml-shine-high-grade",
          "iml-ibrutinib-us-withdrawal",
        ],
      },
      detailNarrative: {
        text: "In SHINE for older untreated mantle cell lymphoma, adding ibrutinib to bendamustine and rituximab extended median PFS (80.6 vs 52.9 months, HR 0.75) but did not show longer survival, increased grade 3–4 adverse events (81.5% vs 77.3%), and preceded voluntary US MCL label withdrawal.",
        claims: [
          "iml-shine-pfs",
          "iml-shine-survival-limit",
          "iml-shine-high-grade",
          "iml-ibrutinib-us-withdrawal",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 81.5% versus 77.3%, no survival advantage was shown, and the US MCL indication for ibrutinib was voluntarily withdrawn.",
        claims: ["iml-shine-high-grade", "iml-shine-survival-limit", "iml-ibrutinib-us-withdrawal"],
      },
    },
    "mcl-ibrutinib-venetoclax": {
      shortName: "Ibrutinib + venetoclax (relapsed)",
      studyLabel: "SYMPATICO",
      comparisonLabel: "Head-to-head vs ibrutinib alone",
      cardSummary: {
        text: "Prolonged median PFS over ibrutinib alone (31.9 vs 22.1 months, HR 0.63) without proving overall survival benefit (HR 0.83); raised grade 3–4 neutropenia (31% vs 11%).",
        claims: ["iml-sympatico-pfs", "iml-sympatico-os", "iml-sympatico-neutropenia"],
      },
      detailNarrative: {
        text: "In SYMPATICO for relapsed mantle cell lymphoma without prior BTK or BCL2 inhibition, adding venetoclax to ibrutinib extended median PFS (31.9 vs 22.1 months, HR 0.63), while final overall survival did not establish a benefit (HR 0.83).",
        claims: [
          "iml-sympatico-pfs",
          "iml-sympatico-os",
          "iml-sympatico-neutropenia",
          "iml-ibrutinib-us-withdrawal",
        ],
      },
      watchFor: {
        text: "Grade 3–4 neutropenia affected 31% versus 11%, and ibrutinib's US relapsed MCL approval was voluntarily withdrawn.",
        claims: ["iml-sympatico-neutropenia", "iml-ibrutinib-us-withdrawal"],
      },
    },
    "mcl-acalabrutinib": {
      shortName: "Acalabrutinib alone (relapsed)",
      studyLabel: "ACE-LY-004",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Single-arm response rate 81% (40% complete response) in previously treated mantle cell lymphoma; severe neutropenia occurred in 10%, anaemia in 9%, and pneumonia in 5%.",
        claims: ["iml-mcl-acalabrutinib-response", "iml-mcl-acalabrutinib-safety"],
      },
      detailNarrative: {
        text: "In the single-arm ACE-LY-004 trial, 81% of patients with previously treated mantle cell lymphoma responded to acalabrutinib and 40% achieved a complete response.",
        claims: ["iml-mcl-acalabrutinib-response", "iml-mcl-acalabrutinib-safety"],
      },
      watchFor: {
        text: "Severe neutropenia (10%), anaemia (9%), and pneumonia (5%) were the most common severe adverse events.",
        claims: ["iml-mcl-acalabrutinib-safety"],
      },
    },
    "mcl-zanubrutinib": {
      shortName: "Zanubrutinib alone (relapsed)",
      studyLabel: "Phase II single-arm",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Single-arm response rate 84% (68.6% complete response) in relapsed or refractory disease; severe neutropenia occurred in 19.8% and lung infection or pneumonia in 9.3%.",
        claims: ["iml-mcl-zanubrutinib-response", "iml-mcl-zanubrutinib-safety"],
      },
      detailNarrative: {
        text: "In a single-arm phase II trial for relapsed or refractory mantle cell lymphoma, zanubrutinib achieved an 84% response rate and 68.6% complete response rate.",
        claims: ["iml-mcl-zanubrutinib-response", "iml-mcl-zanubrutinib-safety"],
      },
      watchFor: {
        text: "Severe neutropenia occurred in 19.8% and lung infection or pneumonia in 9.3%.",
        claims: ["iml-mcl-zanubrutinib-safety"],
      },
    },
    "mcl-ibrutinib": {
      shortName: "Ibrutinib alone (relapsed)",
      studyLabel: "RAY / SYMPATICO",
      comparisonLabel: "Head-to-head vs temsirolimus & +venetoclax",
      cardSummary: {
        text: "Outperformed temsirolimus on PFS (14.6 months vs 6.2 months, hazard ratio 0.43; severe AEs 68% vs 87%), had shorter PFS than adding venetoclax in SYMPATICO, and was withdrawn from the US MCL label.",
        claims: [
          "iml-mcl-ibrutinib-pfs",
          "iml-mcl-ibrutinib-safety",
          "iml-sympatico-pfs",
          "iml-ibrutinib-us-withdrawal",
        ],
      },
      detailNarrative: {
        text: "Single-agent ibrutinib delayed progression over temsirolimus (median PFS 14.6 months vs 6.2 months, hazard ratio 0.43) with fewer severe treatment-emergent events (68% vs 87%), but had shorter PFS than ibrutinib plus venetoclax in SYMPATICO (31.9 vs 22.1 months) and its US MCL approval was voluntarily withdrawn.",
        claims: [
          "iml-mcl-ibrutinib-pfs",
          "iml-mcl-ibrutinib-safety",
          "iml-sympatico-pfs",
          "iml-ibrutinib-us-withdrawal",
        ],
      },
      watchFor: {
        text: "Pharmacyclics voluntarily asked the FDA to withdraw the US relapsed mantle cell lymphoma indication for ibrutinib.",
        claims: ["iml-ibrutinib-us-withdrawal"],
      },
    },
    "mcl-brexu-cel": {
      shortName: "Brexu-cel CAR T-cell therapy (post-BTKi)",
      studyLabel: "ZUMA-2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Achieved 91% objective response (68% complete response, n = 68) after prior BTK inhibition in single-arm ZUMA-2, with 15% grade 3+ CRS and 31% grade 3+ neurotoxicity.",
        claims: ["iml-zuma2-orr", "iml-zuma2-crs", "iml-zuma2-neuro"],
      },
      detailNarrative: {
        text: "In the pivotal single-arm ZUMA-2 cohort (n = 68) after covalent BTK inhibition, brexucabtagene autoleucel achieved a 91% objective response rate and 68% complete response rate. No randomized trial compares giving CAR T-cell therapy before pirtobrutinib.",
        claims: ["iml-zuma2-orr", "iml-zuma2-crs", "iml-zuma2-neuro", "iml-mcl-no-post-btk-sequence"],
      },
      watchFor: {
        text: "Grade 3 or higher CRS occurred in 15% and grade 3 or higher neurological events in 31% (no fatal events in either category).",
        claims: ["iml-zuma2-crs", "iml-zuma2-neuro"],
      },
    },
    "mcl-pirtobrutinib": {
      shortName: "Pirtobrutinib (post-covalent BTKi)",
      studyLabel: "BRUIN",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Non-covalent BTK inhibitor with 49.3% objective response after covalent BTK inhibition in single-arm BRUIN and 21.1% grade 3+ infections.",
        claims: ["iml-bruin-orr", "iml-bruin-infections"],
      },
      detailNarrative: {
        text: "In the expanded single-arm BRUIN cohort after prior covalent BTK inhibition, pirtobrutinib achieved a 49.3% objective response rate. No randomized trial establishes sequencing between pirtobrutinib and CAR T-cell therapy.",
        claims: ["iml-bruin-orr", "iml-bruin-infections", "iml-mcl-no-post-btk-sequence"],
      },
      watchFor: {
        text: "Grade 3 or higher infections occurred in 21.1% of the BRUIN mantle cell lymphoma safety population.",
        claims: ["iml-bruin-infections"],
      },
    },
  },
  visitPrompt: "“Given my age, transplant fitness, and whether I have already had a covalent BTK inhibitor, which frontline or post-BTK option is accessible locally—and how do we balance infection, blood-count, and CAR T-cell risks?”",
  reviewedOn: "2026-12-20",
};
