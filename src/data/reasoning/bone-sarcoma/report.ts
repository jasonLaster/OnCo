import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Osteosarcoma and Ewing Sarcoma.
 * Covers postoperative MAP vs MAPIE and mifamurtide in osteosarcoma, VDC/IE vs VIDE and consolidation in Ewing sarcoma, and multikinase inhibitors after progression.
 */
export const report: DecisionReportNarrative = {
  decisionId: "bone-sarcoma-decision",
  questionTitle: "Which chemotherapy, consolidation, or relapse options fit osteosarcoma and Ewing sarcoma?",
  lede: {
    text: "Randomized trials clarify where intensifying bone sarcoma chemotherapy helps and where it adds harm: in localised osteosarcoma, continuing MAP avoids extra toxicity from MAPIE without losing disease control, while in Ewing sarcoma interval-compressed VDC/IE outperformed both three-weekly cycles and VIDE induction.",
    claims: [
      "bone-sarcoma-mapie-efs",
      "bone-sarcoma-mapie-toxicity",
      "bone-sarcoma-interval-efs",
      "bone-sarcoma-euro-efs",
    ],
  },
  optionGroups: [
    {
      id: "osteosarcoma-postoperative",
      label: "Localised osteosarcoma after surgery",
      summary: "Postoperative MAP choices by histologic response in EURAMOS-1 plus mifamurtide discussion from INT-0133.",
      options: [
        "bone-sarcoma-map-poor",
        "bone-sarcoma-mapie",
        "bone-sarcoma-map-good",
        "bone-sarcoma-mtp",
      ],
    },
    {
      id: "osteosarcoma-progressive",
      label: "Progressive metastatic osteosarcoma",
      summary: "Placebo-controlled regorafenib and single-arm cabozantinib after prior chemotherapy.",
      options: ["bone-sarcoma-regorafenib", "bone-sarcoma-cabo-osteo"],
    },
    {
      id: "ewing-initial-chemotherapy",
      label: "Newly diagnosed Ewing sarcoma chemotherapy",
      summary: "Head-to-head trials comparing interval-compressed VDC/IE against three-weekly VDC/IE and European VIDE induction.",
      options: [
        "bone-sarcoma-vdc-ie",
        "bone-sarcoma-three-week",
        "bone-sarcoma-vide",
        "bone-sarcoma-metastatic-vdc-ie",
      ],
    },
    {
      id: "ewing-consolidation-and-relapse",
      label: "Ewing sarcoma consolidation & progressive disease",
      summary: "High-dose busulfan-melphalan versus VAI by metastasis pattern after VIDE, plus single-arm cabozantinib after progression.",
      options: ["bone-sarcoma-bumel", "bone-sarcoma-vai-lung", "bone-sarcoma-cabo-ewing"],
    },
  ],
  comparabilityHeadline: "Direct randomized trials anchor osteosarcoma postoperative MAP versus MAPIE and Ewing sarcoma VDC/IE schedules; relapse drugs come from separate studies.",
  comparabilityNarrative: {
    text: "EURAMOS-1 directly randomized poor-response osteosarcoma patients to MAP versus MAPIE (event-free survival hazard ratio 0.98; grade 4 non-haematological toxicity 12% vs 24%), while AEWS0031 (73% vs 65% event-free survival at 5 years) and EURO-EWING 2012 (67% vs 61% three-year event-free survival) directly tested Ewing sarcoma schedules. Consolidation trials after VIDE apply only to specific subgroups, and progressive-disease targeted agents have not been compared head to head.",
    claims: [
      "bone-sarcoma-mapie-efs",
      "bone-sarcoma-mapie-toxicity",
      "bone-sarcoma-interval-efs",
      "bone-sarcoma-euro-efs",
      "bone-sarcoma-high-risk-efs",
      "bone-sarcoma-pulmonary-efs",
    ],
  },
  options: {
    "bone-sarcoma-map-poor": {
      shortName: "Continue MAP (poor histologic response)",
      studyLabel: "EURAMOS-1",
      comparisonLabel: "Head-to-head vs MAPIE",
      cardSummary: {
        text: "Adding ifosfamide and etoposide did not improve event-free survival (hazard ratio 0.98) or early survival (hazard ratio 0.97), while continuing MAP cut grade 4 non-blood toxicity in half (12% vs 24%).",
        claims: [
          "bone-sarcoma-map-choice",
          "bone-sarcoma-mapie-efs",
          "ossafe-euramos-mapie-os-hr",
          "bone-sarcoma-mapie-toxicity",
        ],
      },
      detailNarrative: {
        text: "In EURAMOS-1 for localised osteosarcoma with a poor histologic response after preoperative MAP, continuing MAP avoided the extra severe non-blood side effects of MAPIE (12% vs 24%) without sacrificing event-free survival (hazard ratio 0.98) or early overall survival (hazard ratio 0.97).",
        claims: [
          "bone-sarcoma-map-choice",
          "bone-sarcoma-mapie-efs",
          "ossafe-euramos-mapie-os-hr",
          "bone-sarcoma-mapie-toxicity",
        ],
      },
    },
    "bone-sarcoma-mapie": {
      shortName: "MAPIE intensification (EURAMOS-1 arm)",
      studyLabel: "EURAMOS-1",
      comparisonLabel: "Head-to-head vs MAP alone",
      cardSummary: {
        text: "Did not improve event-free survival over continuing MAP (hazard ratio 0.98) and doubled grade 4 non-haematological side effects (24% vs 12%).",
        claims: ["bone-sarcoma-mapie-efs", "bone-sarcoma-mapie-toxicity"],
      },
      detailNarrative: {
        text: "EURAMOS-1 tested adding ifosfamide and etoposide to postoperative MAP after a poor histologic response and found no event-free survival gain (hazard ratio 0.98) alongside higher severe toxicity outside the blood (24% vs 12%).",
        claims: ["bone-sarcoma-mapie-efs", "bone-sarcoma-mapie-toxicity"],
      },
      watchFor: {
        text: "Grade 4 side effects outside the blood occurred in 24% on MAPIE compared with 12% on MAP.",
        claims: ["bone-sarcoma-mapie-toxicity"],
      },
    },
    "bone-sarcoma-map-good": {
      shortName: "Continue MAP without interferon (good response)",
      studyLabel: "EURAMOS-1",
      comparisonLabel: "vs MAP + pegylated interferon",
      cardSummary: {
        text: "After a good histologic response, adding maintenance pegylated interferon did not clearly improve event-free survival (hazard ratio 0.83) or early overall survival (hazard ratio 0.77).",
        claims: ["bone-sarcoma-ifn-efs", "bone-sarcoma-ifn-os-hr"],
      },
      detailNarrative: {
        text: "In EURAMOS-1 for patients with a good histologic response at surgery, adding maintenance pegylated interferon to MAP did not clearly improve event-free survival (hazard ratio 0.83) or early overall survival (hazard ratio 0.77, wide confidence interval).",
        claims: ["bone-sarcoma-ifn-efs", "bone-sarcoma-ifn-os-hr"],
      },
    },
    "bone-sarcoma-mtp": {
      shortName: "Add mifamurtide to MAP (ages 2–30)",
      studyLabel: "INT-0133",
      comparisonLabel: "vs Chemotherapy without mifamurtide",
      cardSummary: {
        text: "Six-year overall survival was 78% with mifamurtide versus 70% without it in a factorial analysis pooling two chemotherapy regimens; check local regulatory access.",
        claims: ["bone-sarcoma-mtp-os"],
      },
      detailNarrative: {
        text: "In INT-0133 after complete resection of high-grade osteosarcoma, the factorial analysis pooling chemotherapy backbones reported six-year overall survival of 78% with mifamurtide versus 70% without it.",
        claims: ["bone-sarcoma-mtp-os"],
      },
    },
    "bone-sarcoma-regorafenib": {
      shortName: "Regorafenib (progressive osteosarcoma)",
      studyLabel: "REGOBONE / SARC024",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Delayed progression versus placebo (median 3.6 months vs 1.7 months in SARC024; 65% progression-free at eight weeks in REGOBONE) without proving longer overall survival (hazard ratio 1.26).",
        claims: ["bone-sarcoma-rego-control", "bone-sarcoma-sarc-pfs", "p177-sarc-os-claim"],
      },
      detailNarrative: {
        text: "Two randomized placebo-controlled trials showed short-term disease control with regorafenib in adults with progressive osteosarcoma: 65% had no progression at eight weeks in REGOBONE (vs none on placebo) and median progression-free survival was 3.6 months versus 1.7 months in SARC024. Overall survival in SARC024 was uncertain (hazard ratio 1.26) with crossover permitted.",
        claims: [
          "bone-sarcoma-rego-control",
          "bone-sarcoma-sarc-pfs",
          "p177-sarc-os-claim",
          "bone-sarcoma-rego-serious",
        ],
      },
      watchFor: {
        text: "Serious treatment-related side effects affected 7 of 29 people on regorafenib versus none of 14 on placebo in REGOBONE.",
        claims: ["bone-sarcoma-rego-serious"],
      },
    },
    "bone-sarcoma-cabo-osteo": {
      shortName: "Cabozantinib (progressive osteosarcoma)",
      studyLabel: "CABONE",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Achieved partial responses in 12% of evaluable osteosarcoma patients by six months in a single-arm study; 9% had grade 3 or 4 pneumothorax.",
        claims: ["bone-sarcoma-cabo-osteo-orr", "bone-sarcoma-cabo-osteo-lung"],
      },
      detailNarrative: {
        text: "In the single-arm CABONE cohort for progressive osteosarcoma (ages 12 and up), 5 of 42 evaluable patients (12%) had a partial response by six months. Without a control arm, comparative progression or survival benefit is unestablished.",
        claims: ["bone-sarcoma-cabo-osteo-orr", "bone-sarcoma-cabo-osteo-lung"],
      },
      watchFor: {
        text: "Grade 3 or 4 pneumothorax (collapsed lung) occurred in 9% of the osteosarcoma cohort.",
        claims: ["bone-sarcoma-cabo-osteo-lung"],
      },
    },
    "bone-sarcoma-vdc-ie": {
      shortName: "Interval-compressed VDC/IE (localised Ewing)",
      studyLabel: "AEWS0031 / EURO-EWING 2012",
      comparisonLabel: "Head-to-head vs 3-weekly VDC/IE & VIDE",
      cardSummary: {
        text: "Improved event-free survival over three-weekly VDC/IE (73% vs 65% at 5 years) and over VIDE (67% vs 61% at three years), with less febrile neutropenia than VIDE (58% vs 74%).",
        claims: [
          "bone-sarcoma-interval-choice",
          "bone-sarcoma-interval-efs",
          "bone-sarcoma-euro-efs",
          "bone-sarcoma-euro-fever",
        ],
      },
      detailNarrative: {
        text: "Multiple randomized trials anchor interval-compressed VDC/IE for newly diagnosed localised Ewing sarcoma: INT-0091 established alternating ifosfamide and etoposide (5-year EFS 69% vs 54%; OS 72% vs 61%), AEWS0031 showed two-weekly compression outperformed three-weekly cycles (73% vs 65% at 5 years), EURO-EWING 2012 favoured VDC/IE over VIDE (67% vs 61% three-year EFS), and AEWS1031 showed adding topotecan cycles did not improve 5-year OS (88% vs 86%).",
        claims: [
          "bone-sarcoma-interval-efs",
          "bone-sarcoma-euro-efs",
          "bone-sarcoma-int-efs",
          "bone-sarcoma-int-os",
          "bone-sarcoma-vtc-efs",
          "bone-sarcoma-vtc-os",
        ],
      },
    },
    "bone-sarcoma-three-week": {
      shortName: "Three-weekly VDC/IE (conventional arm)",
      studyLabel: "AEWS0031",
      comparisonLabel: "Head-to-head vs 2-weekly VDC/IE",
      cardSummary: {
        text: "Event-free survival was lower than with two-weekly interval-compressed VDC/IE (65% vs 73% at 5 years median follow-up).",
        claims: ["bone-sarcoma-interval-efs"],
      },
      detailNarrative: {
        text: "In AEWS0031 for localised Ewing sarcoma, giving VDC/IE every three weeks yielded 65% event-free survival at 5 years median follow-up compared with 73% when cycles were compressed to every two weeks.",
        claims: ["bone-sarcoma-interval-efs"],
      },
    },
    "bone-sarcoma-vide": {
      shortName: "VIDE induction (European comparator)",
      studyLabel: "EURO-EWING 2012",
      comparisonLabel: "Head-to-head vs VDC/IE",
      cardSummary: {
        text: "Lower three-year event-free survival across stages (61% vs 67%) and more grade 3 to 5 febrile neutropenia (74% vs 58%) compared with VDC/IE.",
        claims: ["bone-sarcoma-euro-efs", "bone-sarcoma-euro-fever"],
      },
      detailNarrative: {
        text: "In EURO-EWING 2012, the VIDE induction strategy had lower three-year event-free survival across stages (61% vs 67%) and higher rates of grade 3 to 5 fever with low neutrophils (74% vs 58%) than VDC/IE.",
        claims: ["bone-sarcoma-euro-efs", "bone-sarcoma-euro-fever"],
      },
      watchFor: {
        text: "Grade 3 to 5 fever with low neutrophil count occurred in 74% on VIDE versus 58% on VDC/IE.",
        claims: ["bone-sarcoma-euro-fever"],
      },
    },
    "bone-sarcoma-metastatic-vdc-ie": {
      shortName: "VDC/IE (metastatic Ewing at diagnosis)",
      studyLabel: "EURO-EWING 2012",
      comparisonLabel: "Head-to-head vs VIDE",
      cardSummary: {
        text: "EURO-EWING 2012 included metastatic disease and favoured VDC/IE across pooled stages (three-year EFS 67% vs 61%; febrile neutropenia 58% vs 74%).",
        claims: ["bone-sarcoma-euro-efs", "bone-sarcoma-euro-fever"],
      },
      detailNarrative: {
        text: "The EURO-EWING 2012 randomized comparison included patients with metastatic Ewing sarcoma at diagnosis, showing higher pooled three-year event-free survival (67% vs 61%) and lower grade 3 to 5 febrile neutropenia (58% vs 74%) with VDC/IE than with VIDE.",
        claims: ["bone-sarcoma-euro-efs", "bone-sarcoma-euro-fever"],
      },
    },
    "bone-sarcoma-bumel": {
      shortName: "Busulfan-melphalan consolidation (high-risk localised)",
      studyLabel: "Euro-E.W.I.N.G. 99 / R2Loc",
      comparisonLabel: "vs VAI chemotherapy after VIDE",
      cardSummary: {
        text: "Improved event-free survival (HR 0.64) and overall survival (HR 0.63) over VAI in selected localised high-risk Ewing sarcoma after VIDE induction.",
        claims: ["bone-sarcoma-high-risk-efs", "bone-sarcoma-high-risk-os"],
      },
      detailNarrative: {
        text: "In the randomized trial by Whelan and colleagues for selected localised high-risk Ewing sarcoma after VIDE induction, high-dose busulfan and melphalan with autologous stem cell rescue improved both event-free survival (HR 0.64) and overall survival (HR 0.63) compared with VAI.",
        claims: ["bone-sarcoma-high-risk-efs", "bone-sarcoma-high-risk-os", "bone-sarcoma-high-risk-deaths"],
      },
      watchFor: {
        text: "Treatment-related deaths occurred in both arms (2 after busulfan-melphalan vs 1 after VAI), and this trial followed VIDE induction rather than VDC/IE.",
        claims: ["bone-sarcoma-high-risk-deaths", "bone-sarcoma-high-risk-efs"],
      },
    },
    "bone-sarcoma-vai-lung": {
      shortName: "VAI + whole-lung irradiation (lung/pleural only)",
      studyLabel: "R2Pulm",
      comparisonLabel: "vs Busulfan-melphalan after VIDE/VAI",
      cardSummary: {
        text: "Switching to high-dose busulfan-melphalan showed no clear event-free (HR 0.79) or overall survival (HR 1.00) gain, while treatment-toxicity deaths occurred only in the high-dose arm (4 vs 0).",
        claims: [
          "bone-sarcoma-pulmonary-efs",
          "bone-sarcoma-pulmonary-os",
          "bone-sarcoma-pulmonary-deaths",
        ],
      },
      detailNarrative: {
        text: "In the randomized R2Pulm trial for Ewing sarcoma with pulmonary or pleural metastases only after VIDE and initial VAI, high-dose busulfan-melphalan did not establish an event-free (HR 0.79) or overall survival (HR 1.00) advantage over VAI with whole-lung irradiation, and all 4 toxicity deaths occurred in the high-dose group.",
        claims: [
          "bone-sarcoma-pulmonary-efs",
          "bone-sarcoma-pulmonary-os",
          "bone-sarcoma-pulmonary-deaths",
        ],
      },
    },
    "bone-sarcoma-cabo-ewing": {
      shortName: "Cabozantinib (progressive Ewing sarcoma)",
      studyLabel: "CABONE",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Achieved partial responses in 26% of evaluable Ewing sarcoma patients by six months in a single-arm trial, with grade 3 or 4 pneumothorax in 2%.",
        claims: ["bone-sarcoma-cabo-ewing-orr", "bone-sarcoma-cabo-ewing-lung"],
      },
      detailNarrative: {
        text: "In the single-arm CABONE Ewing sarcoma cohort (ages 12 and up), 10 of 39 evaluable patients (26%) had a partial response by six months. Without a comparison arm, comparative survival benefit is unknown.",
        claims: ["bone-sarcoma-cabo-ewing-orr", "bone-sarcoma-cabo-ewing-lung"],
      },
      watchFor: {
        text: "Grade 3 or 4 pneumothorax (collapsed lung) occurred in 2% of the Ewing sarcoma cohort.",
        claims: ["bone-sarcoma-cabo-ewing-lung"],
      },
    },
  },
  visitPrompt: "“Based on my exact sarcoma subtype, stage, and pathology response after initial chemotherapy, which randomized schedule or relapse trial best fits my situation—and what severe toxicities do we need to watch closely?”",
  reviewedOn: "2026-12-20",
};
