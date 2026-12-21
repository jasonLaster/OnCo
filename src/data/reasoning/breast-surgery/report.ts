import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Local Treatment in Early Breast Cancer.
 * Covers surgical planning, reconstruction, axillary management, and postoperative radiotherapy pathways.
 */
export const report: DecisionReportNarrative = {
  decisionId: "breast-surgery-decision",
  questionTitle: "How do surgery, lymph-node management, and radiotherapy fit together in early breast cancer?",
  lede: {
    text: "Local treatment for early breast cancer unfolds across three linked decisions—breast conservation with radiotherapy versus mastectomy (and reconstruction), how to stage or treat the axillary lymph nodes, and whether postoperative radiotherapy can safely be tailored or omitted.",
    claims: ["bsurg-survival", "bsurg-stage", "bsurg-whole", "bsurg-pmrt"],
  },
  optionGroups: [
    {
      id: "breast-surgery-planning",
      label: "Planning breast surgery and reconstruction",
      summary: "Choosing between breast conservation with radiotherapy and mastectomy, plus reconstruction timing.",
      options: ["conserve-rt", "mastectomy", "reconstruction"],
    },
    {
      id: "axillary-management",
      label: "Staging and treating the armpit (axillary) nodes",
      summary: "Sentinel node biopsy when nodes look negative, and balancing clearance, axillary radiotherapy, or no further treatment when nodes are positive.",
      options: ["sentinel", "clearance", "axillary-rt", "no-further-axilla"],
    },
    {
      id: "postoperative-radiotherapy",
      label: "Postoperative radiotherapy decisions",
      summary: "Standard breast or chest-wall radiotherapy versus careful omission in very low-risk pathology.",
      options: ["whole-breast", "omit-breast", "pmrt", "omit-pmrt"],
    },
  ],
  comparabilityHeadline: "These 11 options represent sequential NICE NG101 clinical pathways and landmark local-control trials tailored to anatomy, margin status, and lymph-node pathology.",
  comparabilityNarrative: {
    text: "Long-term trials found no survival difference between mastectomy and breast conservation with radiotherapy when conservation is feasible, while AMAROS and ACOSOG Z0011 clarify axillary trade-offs after a positive sentinel node. Biomarker-guided radiotherapy omission trials (DEBRA after conservation and TAILOR RT after mastectomy) have not yet reported primary results.",
    claims: [
      "bsurg-survival",
      "bsurg-axillary-control",
      "bsurg-z0011",
      "bsurg-debra-pending",
      "bsurg-tailor-pending",
    ],
  },
  options: {
    "conserve-rt": {
      shortName: "Breast conservation + radiotherapy",
      studyLabel: "EBCTCG / NSABP B-06 / Milan I",
      comparisonLabel: "vs Mastectomy or surgery alone",
      cardSummary: {
        text: "No survival disadvantage versus mastectomy in long-term trials; adding radiotherapy cut 10-year recurrence from 35.0% to 19.3% and 15-year breast cancer death from 25.2% to 21.4%.",
        claims: ["bsurg-survival", "bsurg-rt-recurrence", "bsurg-rt-death"],
      },
      detailNarrative: {
        text: "Across 17 trials in EBCTCG, radiotherapy after conservation lowered 10-year first recurrence (35.0% to 19.3%) and 15-year breast cancer mortality (25.2% to 21.4%), and NSABP B-06 cut ipsilateral recurrence from 39.2% to 14.3%. BRCA carriers can also discuss conservation alongside bilateral risk-reducing options.",
        claims: [
          "bsurg-rt-recurrence",
          "bsurg-rt-death",
          "mst-brca-guideline",
          "bsurg-survival",
        ],
      },
      watchFor: {
        text: "Close or involved margins may require further surgery, and Milan I reported more 20-year local recurrences after conservation with radiotherapy than after radical mastectomy (8.8% vs 2.3%).",
        claims: ["bsurg-margin", "bsurg-local"],
      },
    },
    mastectomy: {
      shortName: "Mastectomy",
      studyLabel: "NICE NG101 / Macmillan",
      comparisonLabel: "Guideline surgical pathway",
      cardSummary: {
        text: "Considered when cancer spans multiple breast areas, DCIS is widespread, prior chest irradiation limits radiotherapy, or by personal preference.",
        claims: ["bsurg-extent", "bsurg-prior-rt"],
      },
      detailNarrative: {
        text: "Surgeons may recommend mastectomy when disease extent makes clear-margin conservation unsuitable or previous chest radiotherapy restricts further breast irradiation. Mastectomy does not automatically avoid postoperative radiotherapy if high-risk features appear on pathology.",
        claims: ["bsurg-extent", "bsurg-prior-rt", "bsurg-pmrt"],
      },
      watchFor: {
        text: "Post-mastectomy radiotherapy is still offered for nodal macrometastases or involved margins and considered for node-negative T3–T4 tumours.",
        claims: ["bsurg-pmrt"],
      },
    },
    reconstruction: {
      shortName: "Breast reconstruction discussion",
      studyLabel: "NICE NG101 / CRUK",
      comparisonLabel: "Guideline timing choice",
      cardSummary: {
        text: "NICE offers discussion of immediate, delayed, or no reconstruction before mastectomy; potential radiotherapy alone does not automatically rule out immediate reconstruction.",
        claims: ["bsurg-timing", "bsurg-reconstruct"],
      },
      detailNarrative: {
        text: "Both immediate and delayed reconstruction usually involve more than one operation, with similar completed satisfaction. You can also decline reconstruction and choose flat closure.",
        claims: ["bsurg-timing", "bsurg-reconstruct", "bsurg-trade"],
      },
      watchFor: {
        text: "Radiotherapy can affect an immediate implant more than a tissue flap, and surgical complications can disrupt the 6-week window for starting chemotherapy.",
        claims: ["bsurg-trade", "bsurg-delay"],
      },
    },
    sentinel: {
      shortName: "Sentinel lymph node biopsy",
      studyLabel: "NICE NG101",
      comparisonLabel: "Standard staging (negative nodes)",
      cardSummary: {
        text: "Used to stage the armpit nodes when preoperative axillary ultrasound is normal or needle sampling is negative.",
        claims: ["bsurg-stage"],
      },
      detailNarrative: {
        text: "For invasive early breast cancer with normal axillary ultrasound or negative needle biopsy, NICE uses sentinel node biopsy rather than routine full node clearance.",
        claims: ["bsurg-stage"],
      },
    },
    clearance: {
      shortName: "Axillary node clearance (dissection)",
      studyLabel: "NICE NG101 / AMAROS",
      comparisonLabel: "vs Axillary radiotherapy",
      cardSummary: {
        text: "Offered when preoperative needle biopsy confirms nodal spread, or as an option alongside axillary radiotherapy for sentinel node macrometastases.",
        claims: ["bsurg-clear", "bsurg-further"],
      },
      detailNarrative: {
        text: "NICE offers axillary clearance for preoperative needle-proven nodal metastasis, and offers either clearance or axillary radiotherapy when sentinel biopsy finds one or more macrometastases.",
        claims: ["bsurg-clear", "bsurg-further", "bsurg-needle-context"],
      },
      watchFor: {
        text: "In AMAROS after a positive sentinel node, 5-year arm lymphoedema was more frequent with dissection than with axillary radiotherapy (24.5% vs 11.9%).",
        claims: ["bsurg-arm", "bsurg-needle-context"],
      },
    },
    "axillary-rt": {
      shortName: "Axillary radiotherapy (instead of clearance)",
      studyLabel: "AMAROS",
      comparisonLabel: "vs Axillary dissection",
      cardSummary: {
        text: "Achieved low 10-year axillary recurrence (1.82% vs 0.93% with dissection) with half the 5-year lymphoedema rate (11.9% vs 24.5%) after a positive sentinel node.",
        claims: ["bsurg-axillary-control", "bsurg-arm"],
      },
      detailNarrative: {
        text: "In clinically node-negative cT1–cT2 disease with a positive sentinel node, AMAROS showed low 10-year axillary recurrence with both radiotherapy and dissection (HR 1.71) while significantly reducing arm swelling.",
        claims: ["bsurg-axillary-control", "bsurg-arm"],
      },
    },
    "no-further-axilla": {
      shortName: "No further axillary treatment",
      studyLabel: "ACOSOG Z0011 / NICE NG101",
      comparisonLabel: "vs Axillary dissection",
      cardSummary: {
        text: "Met noninferiority for 10-year overall survival (86.3% vs 83.6%, HR 0.85) in cT1–cT2 patients with 1–2 positive sentinel nodes having lumpectomy, whole-breast radiotherapy, and systemic therapy.",
        claims: ["bsurg-z0011", "bsurg-discuss"],
      },
      detailNarrative: {
        text: "NICE calls for discussing no further axillary treatment when 1 or 2 sentinel macrometastases are found after primary breast conservation and both whole-breast radiotherapy and systemic treatment are planned.",
        claims: ["bsurg-discuss", "bsurg-z0011"],
      },
    },
    "whole-breast": {
      shortName: "Whole-breast radiotherapy",
      studyLabel: "NICE NG101",
      comparisonLabel: "Guideline post-conservation standard",
      cardSummary: {
        text: "Offered after clear-margin breast conservation for invasive cancer; genomically guided omission results from DEBRA are not yet published.",
        claims: ["bsurg-whole", "bsurg-debra-pending"],
      },
      detailNarrative: {
        text: "NICE offers whole-breast radiotherapy after clear-margin conservation for invasive breast cancer. Trials testing genomic selection to omit radiation (such as DEBRA) have not yet reported primary outcomes.",
        claims: ["bsurg-whole", "bsurg-debra-pending"],
      },
    },
    "omit-breast": {
      shortName: "Omit breast radiotherapy (very low risk)",
      studyLabel: "NICE NG101",
      comparisonLabel: "Selected omission discussion",
      cardSummary: {
        text: "Discussed for age 65+, clear-margin T1N0, ER-positive, HER2-negative, grade 1–2 cancer taking 5+ years of endocrine therapy; 5-year local recurrence is ~50 vs 10 per 1,000, with similar 10-year survival.",
        claims: ["bsurg-omit", "bsurg-omit-rates"],
      },
      detailNarrative: {
        text: "In women meeting strict NICE very-low-risk criteria and committing to at least 5 years of endocrine therapy, omitting breast radiotherapy raises 5-year local recurrence (about 50 vs 10 per 1,000) while 10-year overall survival remains similar.",
        claims: ["bsurg-omit", "bsurg-omit-rates"],
      },
      watchFor: {
        text: "Higher 5-year local recurrence without radiotherapy (about 50 per 1,000 vs 10 per 1,000 with radiotherapy).",
        claims: ["bsurg-omit-rates"],
      },
    },
    pmrt: {
      shortName: "Post-mastectomy radiotherapy",
      studyLabel: "NICE NG101",
      comparisonLabel: "Guideline risk-adapted pathway",
      cardSummary: {
        text: "Offered after primary mastectomy for nodal macrometastases or involved margins, and considered for node-negative T3–T4 disease; TAILOR RT biomarker results are pending.",
        claims: ["bsurg-pmrt", "bsurg-tailor-pending"],
      },
      detailNarrative: {
        text: "NICE bases post-mastectomy chest-wall and nodal radiotherapy on final pathology. Biomarker-guided omission data from TAILOR RT have not yet been reported.",
        claims: ["bsurg-pmrt", "bsurg-tailor-pending"],
      },
    },
    "omit-pmrt": {
      shortName: "Avoid routine post-mastectomy radiotherapy",
      studyLabel: "NICE NG101",
      comparisonLabel: "Guideline low-risk pathway",
      cardSummary: {
        text: "NICE advises against routine chest-wall radiotherapy after primary mastectomy when local recurrence risk is low.",
        claims: ["bsurg-pmrt-low"],
      },
      detailNarrative: {
        text: "When final mastectomy pathology confirms low local recurrence risk, routine post-mastectomy radiotherapy is avoided under NICE NG101.",
        claims: ["bsurg-pmrt-low"],
      },
    },
  },
  visitPrompt: "“Given my imaging, margin expectations, and lymph-node ultrasound, am I a candidate for breast conservation or mastectomy, how will my armpit nodes be managed, and is radiotherapy likely to follow?”",
  reviewedOn: "2026-12-20",
};
