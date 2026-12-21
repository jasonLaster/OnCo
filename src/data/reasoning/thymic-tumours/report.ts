import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Thymoma and Thymic Carcinoma.
 * Covers resected thymoma PORT registry data, single-arm first-line/later-line chemotherapy and targeted studies, and the critical checkpoint-inhibitor toxicity warning in thymoma.
 */
export const report: DecisionReportNarrative = {
  decisionId: "thymic-tumours-decision",
  questionTitle: "How do histology (thymoma vs thymic carcinoma) and prior platinum therapy guide systemic and radiotherapy choices in thymic tumours?",
  lede: {
    text: "Because thymoma and thymic carcinoma are rare, virtually all systemic evidence comes from small single-arm studies rather than randomized trials—making accurate pathology review crucial, especially because checkpoint immunotherapy (pembrolizumab) causes severe and potentially fatal autoimmune overlap in most patients with thymoma.",
    claims: [
      "tet-cap-response",
      "tet-remora-response",
      "tet-cho-t-immune",
      "tet-immune-overlap",
    ],
  },
  optionGroups: [
    {
      id: "resected-and-first-line",
      label: "Resected thymoma & first-line advanced chemotherapy",
      summary: "Post-operative radiotherapy registry data in resected stage II–III thymoma, plus single-arm first-line CAP, ADOC, and carboplatin-paclitaxel studies.",
      options: [
        "tet-port",
        "tet-cap",
        "tet-adoc",
        "tet-doublet-t",
        "tet-doublet-c",
      ],
    },
    {
      id: "later-line-thymoma-and-warning",
      label: "Previously treated thymoma & checkpoint safety warning",
      summary: "Everolimus, octreotide (if scan-positive), limited sunitinib activity, and why pembrolizumab is hazardous in thymoma.",
      options: [
        "tet-everolimus-t",
        "tet-octreotide",
        "tet-sunitinib-t",
        "tet-checkpoint-warning",
      ],
    },
    {
      id: "later-line-thymic-carcinoma",
      label: "Previously treated thymic carcinoma",
      summary: "Single-arm phase 2 evidence for lenvatinib (REMORA), sunitinib, everolimus, and pembrolizumab (excluding autoimmune disease).",
      options: [
        "tet-lenvatinib",
        "tet-sunitinib-c",
        "tet-everolimus-c",
        "tet-pembrolizumab",
      ],
    },
  ],
  comparabilityHeadline: "No randomized trial compares these thymoma or thymic carcinoma options; evidence comes from single-arm studies, a registry analysis, and histology-specific safety limits.",
  comparabilityNarrative: {
    text: "Every systemic treatment option in this model—first-line CAP, ADOC, and carboplatin-paclitaxel, as well as later-line lenvatinib, sunitinib, everolimus, octreotide, and pembrolizumab—was studied in uncontrolled single-arm cohorts, while adjuvant radiotherapy after complete resection of stage II–III thymoma rests on retrospective registry comparisons (10-year OS 86% vs 79%). Careful pathology separation between thymoma and thymic carcinoma is essential because sunitinib showed minimal activity in thymoma (1 of 16) and pembrolizumab triggered severe immune reactions in 5 of 7 thymoma patients.",
    claims: [
      "tet-port-os",
      "tet-cap-response",
      "tet-remora-response",
      "tet-thomas-t-response",
      "tet-cho-t-immune",
    ],
  },
  options: {
    "tet-port": {
      shortName: "Adjuvant radiotherapy (resected stage II–III thymoma)",
      studyLabel: "Retrospective registry",
      comparisonLabel: "Observational comparison (no RCT)",
      cardSummary: {
        text: "Estimated 10-year survival was 86% with radiotherapy versus 79% with surgery alone in a registry, but baseline group differences mean the registry cannot establish causation.",
        claims: ["tet-port-os"],
      },
      detailNarrative: {
        text: "After complete removal of stage II or III thymoma, registry data showed higher 10-year survival among patients who received post-operative radiotherapy (86% vs 79%), without randomized proof of cause and effect.",
        claims: ["tet-port-os"],
      },
    },
    "tet-cap": {
      shortName: "CAP chemotherapy (1L advanced thymoma)",
      studyLabel: "Loehrer single-arm phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Cisplatin, doxorubicin, and cyclophosphamide achieved a 50% objective response rate (3 complete, 12 partial responses) in 29 thymomas and 1 carcinoma, with mainly mild blood-count effects and one febrile neutropenia event.",
        claims: ["tet-cap-response", "tet-cap-toxicity"],
      },
      detailNarrative: {
        text: "In a small single-arm trial predominantly enrolling advanced thymoma, CAP produced responses in half of participants with mainly haematologic side effects.",
        claims: ["tet-cap-response", "tet-cap-toxicity"],
      },
    },
    "tet-adoc": {
      shortName: "ADOC chemotherapy (1L invasive thymoma)",
      studyLabel: "Uncontrolled clinical series",
      comparisonLabel: "Single-arm historical series",
      cardSummary: {
        text: "An older uncontrolled series reported a 91.8% clinical response rate in invasive thymoma, without a control group to establish whether adding vincristine improved outcomes over CAP.",
        claims: ["tet-adoc-response"],
      },
      detailNarrative: {
        text: "Cisplatin, doxorubicin, vincristine, and cyclophosphamide showed frequent responses in an older single-group invasive thymoma series, with very low certainty regarding added benefit from vincristine.",
        claims: ["tet-adoc-response"],
      },
    },
    "tet-doublet-t": {
      shortName: "Carboplatin + paclitaxel (1L thymoma)",
      studyLabel: "ECOG E1C99",
      comparisonLabel: "Single-arm (excluded type B3)",
      cardSummary: {
        text: "Achieved a 42.9% objective response rate (3 complete, 6 partial responses in 21 patients, excluding B3 thymoma), with grade 4 neutropenia in 24.4% across the full study.",
        claims: ["tet-lemma-t-response", "tet-lemma-neutropenia"],
      },
      detailNarrative: {
        text: "In ECOG E1C99's non-B3 thymoma cohort, carboplatin plus paclitaxel shrank tumours in 42.9% without a comparison arm.",
        claims: ["tet-lemma-t-response"],
      },
      watchFor: {
        text: "Grade 4 drops in infection-fighting white blood cells occurred in 24.4% across the ECOG E1C99 cohorts.",
        claims: ["tet-lemma-neutropenia"],
      },
    },
    "tet-doublet-c": {
      shortName: "Carboplatin + paclitaxel (1L thymic carcinoma)",
      studyLabel: "ECOG E1C99",
      comparisonLabel: "Single-arm (included type B3)",
      cardSummary: {
        text: "Achieved a 21.7% objective response rate (5 partial responses in 23 patients) in a historical cohort that grouped type B3 thymoma with thymic carcinoma, with 24.4% grade 4 neutropenia overall.",
        claims: ["tet-lemma-c-response", "tet-lemma-neutropenia"],
      },
      detailNarrative: {
        text: "ECOG E1C99 reported partial responses in 21.7% on carboplatin plus paclitaxel, though inclusion of type B3 thymoma means the figure does not isolate pure thymic carcinoma.",
        claims: ["tet-lemma-c-response"],
      },
      watchFor: {
        text: "Grade 4 neutropenia affected 24.4% across the study.",
        claims: ["tet-lemma-neutropenia"],
      },
    },
    "tet-everolimus-t": {
      shortName: "Everolimus (thymoma post-cisplatin)",
      studyLabel: "Zucali phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Reported a median progression-free survival of 16.6 months in post-cisplatin thymoma without a control arm; 3 patients across both tumour types died of pneumonitis during the study.",
        claims: ["tet-zucali-t-pfs", "tet-zucali-pneumonitis"],
      },
      detailNarrative: {
        text: "In Zucali and colleagues' single-arm trial after cisplatin, everolimus yielded a median time without progression of 16.6 months in thymoma.",
        claims: ["tet-zucali-t-pfs"],
      },
      watchFor: {
        text: "Three patients across the thymoma and thymic carcinoma cohorts died of pneumonitis (lung inflammation) during the trial.",
        claims: ["tet-zucali-pneumonitis"],
      },
    },
    "tet-octreotide": {
      shortName: "Octreotide +/- prednisone (scan-positive thymoma)",
      studyLabel: "Single-arm phase 2",
      comparisonLabel: "Single-arm (pure thymoma only)",
      cardSummary: {
        text: "Complete responses occurred in 5.3% of octreotide-scan-positive patients—all in pure thymoma—with adding prednisone raising response rate at the cost of extra side effects and no control arm.",
        claims: ["tet-octreotide-cr", "tet-octreotide-toxicity"],
      },
      detailNarrative: {
        text: "Among patients with a positive octreotide scan, responses were confined to pure thymoma (5.3% complete response); because there was no comparison group, the exact contribution of adding prednisone remains unclear.",
        claims: ["tet-octreotide-cr", "tet-octreotide-toxicity"],
      },
      watchFor: {
        text: "Adding prednisone increased side effects alongside response rate.",
        claims: ["tet-octreotide-toxicity"],
      },
    },
    "tet-sunitinib-t": {
      shortName: "Sunitinib (limited activity in thymoma)",
      studyLabel: "Thomas phase 2",
      comparisonLabel: "Closed early (1 of 16 responded)",
      cardSummary: {
        text: "Only 1 of 16 patients with thymoma had a partial response, leading researchers to close the thymoma cohort early, alongside a 13% rate of reduced cardiac pumping function across the study.",
        claims: ["tet-thomas-t-response", "tet-thomas-heart"],
      },
      detailNarrative: {
        text: "In contrast to thymic carcinoma, sunitinib showed minimal single-arm activity in thymoma (1 of 16 partial response) and carried cardiac ejection fraction risk.",
        claims: ["tet-thomas-t-response", "tet-thomas-heart"],
      },
      watchFor: {
        text: "A decline in heart pumping ability occurred in 13% across the sunitinib study.",
        claims: ["tet-thomas-heart"],
      },
    },
    "tet-checkpoint-warning": {
      shortName: "Pembrolizumab hazard warning (thymoma)",
      studyLabel: "Cho phase 2 & safety literature",
      comparisonLabel: "High severe-autoimmune risk",
      cardSummary: {
        text: "Five of 7 people with thymoma developed grade 3 or worse immune reactions on pembrolizumab, including myocarditis and myasthenia gravis; overlapping myositis, myocarditis, and myasthenia gravis can be fatal.",
        claims: ["tet-cho-t-immune", "tet-immune-overlap"],
      },
      detailNarrative: {
        text: "Checkpoint blockade carries severe autoimmune danger in thymoma: 5 of 7 thymoma patients in Cho's study had grade 3+ immune toxicity, and concurrent myocarditis, myositis, and myasthenia gravis can be life-threatening.",
        claims: ["tet-cho-t-immune", "tet-immune-overlap"],
      },
      watchFor: {
        text: "Myositis, myocarditis, and myasthenia gravis can occur together after checkpoint immunotherapy and can be fatal.",
        claims: ["tet-immune-overlap"],
      },
    },
    "tet-lenvatinib": {
      shortName: "Lenvatinib (thymic carcinoma post-platinum)",
      studyLabel: "REMORA",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Partial responses occurred in 16 of 42 patients with previously treated thymic carcinoma without a comparator, accompanied by 64% grade 3 hypertension.",
        claims: ["tet-remora-response", "tet-remora-hypertension"],
      },
      detailNarrative: {
        text: "REMORA documented partial tumour shrinkage in 16 of 42 patients with platinum-pretreated thymic carcinoma on single-agent lenvatinib.",
        claims: ["tet-remora-response"],
      },
      watchFor: {
        text: "Grade 3 high blood pressure affected 64% of participants in REMORA.",
        claims: ["tet-remora-hypertension"],
      },
    },
    "tet-sunitinib-c": {
      shortName: "Sunitinib (thymic carcinoma post-platinum)",
      studyLabel: "Thomas phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Partial responses occurred in 26% of assessed patients with thymic carcinoma without a control group, with 13% across the trial experiencing reduced cardiac pumping function.",
        claims: ["tet-thomas-c-response", "tet-thomas-heart"],
      },
      detailNarrative: {
        text: "In Thomas and colleagues' single-arm study, sunitinib shrank tumours in 26% of evaluable thymic carcinoma patients after prior platinum therapy.",
        claims: ["tet-thomas-c-response"],
      },
      watchFor: {
        text: "Reduced heart pumping ability occurred in 13% across the study.",
        claims: ["tet-thomas-heart"],
      },
    },
    "tet-everolimus-c": {
      shortName: "Everolimus (thymic carcinoma post-cisplatin)",
      studyLabel: "Zucali phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Median progression-free survival after cisplatin was 5.6 months in thymic carcinoma without a control arm; 3 patients across the study died of pneumonitis.",
        claims: ["tet-zucali-c-pfs", "tet-zucali-pneumonitis"],
      },
      detailNarrative: {
        text: "Zucali and colleagues reported a median progression-free survival of 5.6 months with everolimus in cisplatin-pretreated thymic carcinoma in a single-arm trial.",
        claims: ["tet-zucali-c-pfs"],
      },
      watchFor: {
        text: "Three patients died of pneumonitis during the study across the thymoma and thymic carcinoma groups.",
        claims: ["tet-zucali-pneumonitis"],
      },
    },
    "tet-pembrolizumab": {
      shortName: "Pembrolizumab (thymic carcinoma, no autoimmunity)",
      studyLabel: "Giaccone & Cho phase 2",
      comparisonLabel: "Single-arm (strict autoimmune exclusion)",
      cardSummary: {
        text: "Responded in 22.5% (Giaccone) and 19.2% (Cho) of previously treated thymic carcinoma without a control arm, but severe immune reactions occurred in 15% (including 2 pacemaker-requiring myocarditis/myositis cases) and 4 of 26 in Cho.",
        claims: [
          "tet-giaccone-response",
          "tet-cho-c-response",
          "tet-giaccone-immune",
          "tet-giaccone-heart",
          "tet-cho-c-immune",
        ],
      },
      detailNarrative: {
        text: "Two single-arm trials showed responses around 19.2% to 22.5% in platinum-pretreated thymic carcinoma, even after excluding patients with autoimmune history, while underscoring serious cardiac and neuromuscular autoimmune risks.",
        claims: ["tet-giaccone-response", "tet-cho-c-response", "tet-giaccone-immune"],
      },
      watchFor: {
        text: "Severe immune reactions affected 15% in Giaccone (including 2 patients developing concurrent polymyositis and myocarditis requiring pacemakers after 2 cycles) and 4 of 26 in Cho.",
        claims: ["tet-giaccone-immune", "tet-giaccone-heart", "tet-cho-c-immune"],
      },
    },
  },
  visitPrompt: "“Has expert pathology confirmed whether my tumour is thymoma (and which WHO type) or thymic carcinoma, have we screened for autoimmune history and myasthenia gravis, and which single-arm option fits my prior therapy and heart/lung health?”",
  reviewedOn: "2026-12-20",
};
