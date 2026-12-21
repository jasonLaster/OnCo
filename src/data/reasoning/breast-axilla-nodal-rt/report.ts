import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Axillary Surgery and Regional / Chest-Wall Radiation in Breast Cancer.
 * Covers post-neoadjuvant axillary staging, dissection vs radiation pathways, and post-mastectomy radiation.
 */
export const report: DecisionReportNarrative = {
  decisionId: "breast-axilla-nodal-rt-decision",
  questionTitle: "Which axillary surgery and regional or chest-wall radiation pathway fits your nodal status?",
  lede: {
    text: "Axillary surgery and regional or chest-wall radiation depend on whether systemic therapy came before surgery, how extensive the lymph nodes were initially, and whether pathology shows complete nodal clearance or residual metastases.",
    claims: ["axrt-omit-alnd", "axrt-alnd", "axrt-b51", "axrt-supremo"],
  },
  optionGroups: [
    {
      id: "post-neoadjuvant-axillary-surgery",
      label: "Axillary staging & surgery after neoadjuvant chemotherapy",
      summary: "Targeted axillary dissection and omission of completion dissection after complete nodal response, versus completion dissection for persistent, residual, or initial cN2–3 disease.",
      options: [
        "stage-response",
        "omit-alnd",
        "review-itc",
        "alnd",
        "axillary-rt",
        "advanced-alnd",
        "persistent-alnd",
      ],
    },
    {
      id: "post-neoadjuvant-radiation",
      label: "Regional & chest-wall radiation after neoadjuvant chemotherapy",
      summary: "Weighing NSABP B-51 omission discussions for complete nodal response (cN1 to ypN0) against regional and postmastectomy radiation for residual or initial cN2–3 disease.",
      options: [
        "omit-rni",
        "omit-pmrt",
        "high-risk-pmrt",
        "advanced-rni",
        "residual-rni",
      ],
    },
    {
      id: "primary-mastectomy-radiation",
      label: "Chest-wall & regional radiation after primary mastectomy",
      summary: "Balancing contemporary SUPREMO chest-wall control without survival gain against older EBCTCG combined-field trials in node-positive disease.",
      options: ["intermediate-pmrt", "primary-node-positive-pmrt"],
    },
  ],
  comparabilityHeadline: "No randomized trial compares these axillary or radiation pathways head to head; evidence comes from staging cohorts, guidelines, and setting-specific trials.",
  comparabilityNarrative: {
    text: "Post-neoadjuvant staging accuracy comes from single-arm cohorts (Z1071, SENTINA, MD Anderson TAD, OMA, and retrospective ICARO), while omission of regional radiation rests on NSABP B-51 (HR 0.88 at 59.5 months median follow-up, with a confidence interval allowing benefit or harm) and primary mastectomy radiation draws on SUPREMO and older EBCTCG trials. Primary randomized outcomes from ATNEC, Alliance A011202, and TAXIS are still awaited.",
    claims: [
      "axrt-tad",
      "axrt-oma",
      "axrt-b51",
      "axrt-response-pending",
      "axrt-residual-pending",
      "axrt-supremo",
      "axrt-pmrt",
    ],
  },
  options: {
    "stage-response": {
      shortName: "Targeted axillary dissection (TAD)",
      studyLabel: "MD Anderson TAD & Z1071",
      comparisonLabel: "Single-arm staging validation",
      cardSummary: {
        text: "Combines sentinel biopsy with retrieval of the pre-chemotherapy marked node, reducing the observed false-negative rate from 10.1% to 1.4% in paired analysis (2.0% in prospective validation).",
        claims: ["axrt-clip", "axrt-tad"],
      },
      detailNarrative: {
        text: "For initially cN1 disease that becomes clinically node-negative after chemotherapy, targeted axillary dissection checks both sentinel nodes and the clipped node. While Z1071 reported a 12.6% false-negative rate for sentinel biopsy alone with at least two nodes examined, false-negative rates measure staging accuracy rather than randomized survival.",
        claims: ["axrt-clip", "axrt-tad", "axrt-z1071"],
      },
      watchFor: {
        text: "Sentinel biopsy alone missed 12.6% of residual nodal cases in Z1071; confirming retrieval of the marked node is essential before relying on a negative result.",
        claims: ["axrt-z1071", "axrt-clip"],
      },
    },
    "omit-alnd": {
      shortName: "Omit completion ALND (ypN0)",
      studyLabel: "OMA cohort & SEOM guidance",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "Allowed by SEOM when the marked node and sentinel nodes are negative or at least three dual-mapped sentinel nodes are negative; OMA observed a 1.0% five-year axillary recurrence risk, mostly with nodal irradiation.",
        claims: ["axrt-omit-alnd", "axrt-oma"],
      },
      detailNarrative: {
        text: "In the retrospective OMA cohort of patients achieving nodal clearance after chemotherapy, five-year axillary recurrence without completion dissection was 1.0%, though most patients received regional nodal irradiation. SENTINA arm C showed a 14.2% false-negative rate for sentinel biopsy after clinical response, and no primary ATNEC outcome yet establishes omitting both dissection and axillary radiotherapy.",
        claims: ["axrt-omit-alnd", "axrt-oma", "axrt-sentina", "axrt-response-pending"],
      },
      watchFor: {
        text: "No primary ATNEC result yet establishes omitting both completion dissection and axillary radiotherapy after negative staging.",
        claims: ["axrt-response-pending", "axrt-sentina"],
      },
    },
    "review-itc": {
      shortName: "MDT review for isolated tumour cells",
      studyLabel: "ICARO retrospective cohort",
      comparisonLabel: "Retrospective pooled cohort",
      cardSummary: {
        text: "ICARO reported a 2% three-year risk of any axillary recurrence across patients with isolated tumour cells treated with or without completion dissection, so the pooled rate cannot settle the surgical choice.",
        claims: ["axrt-icaro"],
      },
      detailNarrative: {
        text: "Isolated tumour cells after neoadjuvant chemotherapy are explicitly separated from micro- and macrometastases in SEOM guidance and require individual multidisciplinary review, as retrospective ICARO pooled both surgical strategies.",
        claims: ["axrt-icaro", "axrt-alnd"],
      },
    },
    "alnd": {
      shortName: "Completion ALND (residual ypN+)",
      studyLabel: "SEOM-GEICAM-SOLTI guidance",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "Generally advised by SEOM for residual sentinel nodal micro- or macrometastases after chemotherapy while Alliance A011202 and TAXIS randomized outcomes remain pending.",
        claims: ["axrt-alnd", "axrt-residual-pending"],
      },
      detailNarrative: {
        text: "When pathology shows residual micro- or macrometastases in sentinel nodes after preoperative therapy, SEOM generally advises completion axillary lymph node dissection, noting that primary randomized results testing whether irradiation can replace dissection are not yet reported.",
        claims: ["axrt-alnd", "axrt-residual-pending"],
      },
    },
    "axillary-rt": {
      shortName: "Axillary RT instead of ALND (investigational)",
      studyLabel: "Alliance A011202 / TAXIS (pending)",
      comparisonLabel: "No primary RCT outcome reported",
      cardSummary: {
        text: "No primary randomized outcome from Alliance A011202 or TAXIS yet establishes that axillary irradiation can replace completion dissection for residual nodal metastases after chemotherapy.",
        claims: ["axrt-residual-pending", "axrt-alnd"],
      },
      detailNarrative: {
        text: "Replacing completion dissection with axillary irradiation for residual nodal metastases remains investigational outside clinical trials, as guideline care continues to advise completion dissection pending primary randomized trial results.",
        claims: ["axrt-alnd", "axrt-residual-pending"],
      },
    },
    "advanced-alnd": {
      shortName: "ALND for initial cN2–3 disease",
      studyLabel: "SEOM-GEICAM-SOLTI guidance",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "SEOM advises axillary lymph node dissection for initial cN2 or cN3 disease regardless of clinical response to preoperative therapy.",
        claims: ["axrt-advanced"],
      },
      detailNarrative: {
        text: "Because initial extensive nodal involvement carries higher residual risk even after clinical response, SEOM advises proceeding directly to axillary dissection rather than relying on sentinel staging alone.",
        claims: ["axrt-advanced"],
      },
    },
    "persistent-alnd": {
      shortName: "ALND for clinically persistent nodes",
      studyLabel: "SEOM-GEICAM-SOLTI guidance",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "SEOM advises axillary dissection when lymph nodes remain clinically positive after preoperative therapy, as the clinically negative staging pathway does not apply.",
        claims: ["axrt-persistent"],
      },
      detailNarrative: {
        text: "When palpable or imaging-confirmed nodal disease persists after neoadjuvant chemotherapy, sentinel or targeted omission pathways are not applicable and SEOM advises axillary dissection.",
        claims: ["axrt-persistent"],
      },
    },
    "omit-rni": {
      shortName: "Whole-breast RT alone (cN1 → ypN0)",
      studyLabel: "NSABP B-51",
      comparisonLabel: "vs Regional nodal irradiation",
      cardSummary: {
        text: "In NSABP B-51 across all operations and subtypes, regional nodal irradiation did not significantly improve invasive recurrence-free interval (HR 0.88 at 59.5 months median follow-up), though the confidence interval allows benefit or harm.",
        claims: ["axrt-b51", "axrt-b51-application"],
      },
      detailNarrative: {
        text: "For initially cN1 disease achieving complete nodal clearance (ypN0) within B-51 eligibility criteria after breast conservation, whole-breast irradiation alone can be discussed, recognizing that B-51's pooled result cannot establish identical safety across every tumour subtype or operation and did not report isolated tumour cells separately.",
        claims: ["axrt-b51", "axrt-b51-application"],
      },
      watchFor: {
        text: "B-51's confidence interval spans 0.60 to 1.28 (allowing benefit or harm), and pooled results cannot confirm equal safety across every subtype or isolated tumour cells.",
        claims: ["axrt-b51", "axrt-b51-application"],
      },
    },
    "omit-pmrt": {
      shortName: "Omit chest-wall & nodal RT (cN1 → ypN0)",
      studyLabel: "NSABP B-51 & ASTRO/ASCO/SSO",
      comparisonLabel: "vs Postmastectomy & regional RT",
      cardSummary: {
        text: "NSABP B-51 found no statistically significant invasive recurrence benefit from regional irradiation (HR 0.88), while the joint ASTRO/ASCO/SSO guideline still gives a conditional recommendation for postmastectomy radiation.",
        claims: ["axrt-b51", "axrt-conditional"],
      },
      detailNarrative: {
        text: "After mastectomy for initially cN1 disease within B-51 criteria that converts to ypN0, omitting chest-wall and regional radiation is a shared decision: B-51 found no clear pooled benefit (HR 0.88 at 59.5 months median follow-up), yet the joint guideline maintains a conditional recommendation for postmastectomy radiation and pooled results cannot prove equal safety by surgery type or subtype.",
        claims: ["axrt-b51", "axrt-b51-application", "axrt-conditional"],
      },
      watchFor: {
        text: "Joint ASTRO/ASCO/SSO guidance still conditionally recommends postmastectomy radiation even after nodal clearance, so initial disease extent and subtype matter.",
        claims: ["axrt-conditional", "axrt-b51-application"],
      },
    },
    "high-risk-pmrt": {
      shortName: "Chest-wall & nodal RT after mastectomy",
      studyLabel: "ASTRO / ASCO / SSO guidance",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "Recommended by ASTRO, ASCO, and SSO for locally advanced disease at presentation (such as initial cN2–3) or persistent residual nodal disease after preoperative therapy.",
        claims: ["axrt-high-pmrt"],
      },
      detailNarrative: {
        text: "When disease presented as locally advanced or residual nodal metastases remain after neoadjuvant therapy, joint ASTRO, ASCO, and SSO guidelines recommend both chest-wall and regional nodal irradiation after mastectomy.",
        claims: ["axrt-high-pmrt"],
      },
    },
    "advanced-rni": {
      shortName: "Regional RT after conservation (cN2–3 ypN0)",
      studyLabel: "St Gallen consensus summary",
      comparisonLabel: "Consensus pathway",
      cardSummary: {
        text: "Consensus guidance places initial cN2 or cN3 disease in the group for regional nodal irradiation after breast conservation even after complete nodal response, outside the B-51 trial population.",
        claims: ["axrt-advanced-rni"],
      },
      detailNarrative: {
        text: "Initial cN2–3 disease falls outside the NSABP B-51 cN1 trial population; a published summary of the St Gallen consensus continues to support regional nodal irradiation despite ypN0 status.",
        claims: ["axrt-advanced-rni"],
      },
    },
    "residual-rni": {
      shortName: "Regional RT with breast RT (residual ypN+)",
      studyLabel: "SEOM-GEICAM-SOLTI guidance",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "SEOM recommends regional nodal irradiation alongside breast irradiation when residual nodal metastases remain after preoperative therapy.",
        claims: ["axrt-residual-rni"],
      },
      detailNarrative: {
        text: "Persistent micro- or macrometastatic nodal disease after neoadjuvant chemotherapy indicates higher regional risk, and SEOM recommends adding regional nodal irradiation after either breast conservation or mastectomy.",
        claims: ["axrt-residual-rni"],
      },
    },
    "intermediate-pmrt": {
      shortName: "Chest-wall RT (intermediate-risk mastectomy)",
      studyLabel: "SUPREMO",
      comparisonLabel: "vs No chest-wall irradiation",
      cardSummary: {
        text: "SUPREMO recorded fewer chest-wall recurrences with irradiation (1.1% vs 2.5%), with no clear ten-year overall survival gain (81.4% vs 81.9%).",
        claims: ["axrt-supremo-local", "axrt-supremo"],
      },
      detailNarrative: {
        text: "In intermediate-risk breast cancer after primary mastectomy, the contemporary SUPREMO trial showed lower chest-wall recurrence (1.1% vs 2.5%) without a clear ten-year survival difference (81.4% vs 81.9%), framing the choice around local control versus radiation burden.",
        claims: ["axrt-supremo-local", "axrt-supremo"],
      },
    },
    "primary-node-positive-pmrt": {
      shortName: "Chest-wall & nodal RT (1–3 positive nodes)",
      studyLabel: "EBCTCG overview & SUPREMO",
      comparisonLabel: "vs No radiation (historical trials)",
      cardSummary: {
        text: "Older EBCTCG trials of combined chest-wall and regional radiation after mastectomy and dissection with one to three positive nodes reduced breast cancer mortality (rate ratio 0.80), whereas SUPREMO found no clear survival gain with chest-wall irradiation alone.",
        claims: ["axrt-pmrt", "axrt-supremo"],
      },
      detailNarrative: {
        text: "With one to three positive nodes after primary mastectomy and axillary dissection, historical EBCTCG trials showed lower breast cancer mortality with combined chest-wall and regional fields (rate ratio 0.80), while modern systemic therapy and SUPREMO's ten-year survival result (81.4% vs 81.9%) mean current absolute benefit may differ.",
        claims: ["axrt-pmrt", "axrt-supremo"],
      },
    },
  },
  visitPrompt: "“Based on my initial nodal stage, whether a pre-chemotherapy clip was retrieved, and my exact final pathology, which surgical and regional radiation steps are backed by trials versus guidelines in my situation?”",
  reviewedOn: "2026-12-20",
};
