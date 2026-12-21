import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Radiotherapy after Breast Surgery.
 * Covers fractionation schedules (FAST-Forward, START-B, HypoG-01, PMRT, FABREC, RT CHARM),
 * boost and omission trials (EORTC 22881, IMPORT HIGH, RTOG 1005, PRIME II, CALGB-9343, LUMINA, EUROPA),
 * and systemic therapy timing gaps in residual TNBC.
 */
export const report: DecisionReportNarrative = {
  decisionId: "breast-radiotherapy-decision",
  questionTitle: "Which radiotherapy schedule, boost, or omission pathway fits after breast surgery?",
  lede: {
    text: "Postoperative breast radiotherapy choices depend on the operation performed, whether regional lymph nodes or reconstruction are involved, and whether very low-risk hormone-receptor-positive disease allows discussing omission—while overlapping systemic drugs after triple-negative breast cancer carry specific skin-toxicity uncertainties.",
    claims: ["brt-fast-10y", "brt-hypog", "bsurg-omit", "brt-no-randomized-timing-olaparib"],
  },
  optionGroups: [
    {
      id: "whole-breast-and-nodal",
      label: "Whole-breast and regional nodal schedules",
      summary: "One-week (5-fraction) and three-week (15-fraction) courses for whole-breast or nodal fields.",
      options: ["wbi-5f", "wbi-15f", "nodal-15f"],
    },
    {
      id: "post-mastectomy-and-reconstruction",
      label: "Post-mastectomy chest wall & reconstruction",
      summary: "Moderately hypofractionated 15- and 16-fraction evidence for high-risk chest wall and reconstructed breasts.",
      options: ["pmrt-15f", "implant-15f", "pmrt-reconstruction"],
    },
    {
      id: "boost-and-omission",
      label: "Tumour-bed boost & radiotherapy omission",
      summary: "Sequential or integrated boosts after conservation, and omitting radiation in selected low-risk ER-positive disease.",
      options: ["boost", "integrated-boost", "omit-rt"],
    },
    {
      id: "systemic-timing-tnbc",
      label: "Timing with systemic drugs in residual TNBC",
      summary: "Observational and safety evidence on giving pembrolizumab, capecitabine, or olaparib alongside radiation.",
      options: [
        "concurrent-pembrolizumab",
        "concurrent-capecitabine",
        "concurrent-olaparib",
      ],
    },
  ],
  comparabilityHeadline: "Each trial tested a specific surgical field, dose schedule, or risk group rather than comparing all twelve pathways directly.",
  comparabilityNarrative: {
    text: "Modern randomized trials compared shorter schedules against longer standards within distinct fields—such as 5 versus 15 fractions in FAST-Forward, 15 versus 25 fractions in START-B, HypoG-01, and high-risk PMRT, and 16 versus 25 fractions after reconstruction in FABREC and RT CHARM. Omission trials apply strictly to older, small, node-negative ER-positive disease, and no randomized trial has compared concurrent versus sequential pembrolizumab, capecitabine, or olaparib with adjuvant breast radiotherapy.",
    claims: [
      "brt-fast-10y",
      "brt-start",
      "brt-hypog",
      "brt-charm",
      "brt-prime-local",
      "brt-no-randomized-timing-pembrolizumab",
      "brt-no-randomized-timing-capecitabine",
      "brt-no-randomized-timing-olaparib",
    ],
  },
  options: {
    "wbi-5f": {
      shortName: "26 Gy in 5 fractions (whole breast)",
      studyLabel: "FAST-Forward",
      comparisonLabel: "vs 40 Gy in 15 fractions",
      cardSummary: {
        text: "Ten-year ipsilateral breast recurrence was 2.1% after 26 Gy in five fractions versus 3.6% after 40 Gy in 15 fractions, with similar clinician-assessed late tissue changes (14.4% vs 13.1%).",
        claims: ["brt-fast-10y", "brt-fast-late"],
      },
      detailNarrative: {
        text: "FAST-Forward established the one-week 26 Gy schedule for whole-breast treatment without nodal irradiation: ten-year ipsilateral breast recurrence was 2.1% versus 3.6% after 40 Gy in 15 fractions. Moderate or marked late breast or chest wall changes at ten years were 14.4% after 26 Gy and 13.1% after 40 Gy, compared with 19.3% after the higher 27 Gy dose.",
        claims: ["brt-fast-10y", "brt-fast-late", "brt-heart"],
      },
      watchFor: {
        text: "Confirm the planned mean heart dose and your baseline coronary risk, and verify the 26 Gy (not 27 Gy) prescription.",
        claims: ["brt-fast-late", "brt-heart"],
      },
    },
    "wbi-15f": {
      shortName: "40 Gy in 15 fractions (whole breast)",
      studyLabel: "START-B",
      comparisonLabel: "vs 50 Gy in 25 fractions",
      cardSummary: {
        text: "START-B found no significant difference in ten-year locoregional relapse between 40 Gy in 15 fractions and 50 Gy in 25 fractions (4.3% vs 5.5%).",
        claims: ["brt-start"],
      },
      detailNarrative: {
        text: "START-B anchored three-week moderate hypofractionation (40 Gy in 15 treatments) against 50 Gy in 25 treatments, showing comparable ten-year locoregional relapse (4.3% vs 5.5%).",
        claims: ["brt-start", "brt-heart"],
      },
      watchFor: {
        text: "Review planned heart dose alongside baseline coronary risk—historical data linked each gray of mean heart dose to a 7.4% relative rise in major coronary events.",
        claims: ["brt-heart"],
      },
    },
    "nodal-15f": {
      shortName: "40 Gy in 15 fractions (regional nodes)",
      studyLabel: "HypoG-01",
      comparisonLabel: "vs 50 Gy in 25 fractions",
      cardSummary: {
        text: "When treating regional lymph nodes, HypoG-01 met non-inferiority for three-year arm lymphoedema (23.4% vs 22.2% with 50 Gy in 25 fractions).",
        claims: ["brt-hypog"],
      },
      detailNarrative: {
        text: "HypoG-01 tested moderately hypofractionated regional nodal radiotherapy (40 Gy in 15 fractions) against 50 Gy in 25 fractions and met its non-inferiority threshold for arm lymphoedema at three years (23.4% vs 22.2%).",
        claims: ["brt-hypog", "brt-heart"],
      },
    },
    "pmrt-15f": {
      shortName: "43.5 Gy in 15 fractions (high-risk PMRT)",
      studyLabel: "High-risk PMRT RCT",
      comparisonLabel: "vs 50 Gy in 25 fractions",
      cardSummary: {
        text: "In high-risk post-mastectomy disease (T3–4 or ≥4 positive nodes), 43.5 Gy in 15 fractions to chest wall and nodes met non-inferiority for five-year locoregional recurrence (8.3% vs 8.1%).",
        claims: ["brt-pmrt"],
      },
      detailNarrative: {
        text: "After mastectomy for high-risk disease, 43.5 Gy in 15 fractions to the chest wall and regional nodes was non-inferior to 50 Gy in 25 fractions for five-year locoregional recurrence (8.3% vs 8.1%). Note that this trial specifically used 43.5 Gy rather than 40 Gy.",
        claims: ["brt-pmrt", "brt-heart"],
      },
    },
    "implant-15f": {
      shortName: "40 Gy in 15 fractions (implant, no nodes)",
      studyLabel: "NICE NG101 · FABREC",
      comparisonLabel: "Guideline pathway (note 16f trial)",
      cardSummary: {
        text: "NICE NG101 lists implant reconstruction without nodal irradiation as a reason to consider 40 Gy in 15 fractions, whereas the FABREC implant trial tested 16 fractions.",
        claims: ["bsurg-implant", "brt-fabrec"],
      },
      detailNarrative: {
        text: "Without nodal irradiation, NICE identifies implant reconstruction as a reason to consider 40 Gy in 15 fractions over 3 weeks. Separately, FABREC compared 16 against 25 treatments after immediate implant reconstruction and found no significant difference in six-month physical well-being.",
        claims: ["bsurg-implant", "brt-fabrec", "brt-heart"],
      },
    },
    "pmrt-reconstruction": {
      shortName: "16-fraction chest wall RT (reconstructed)",
      studyLabel: "RT CHARM",
      comparisonLabel: "vs 25 fractions after reconstruction",
      cardSummary: {
        text: "Across implant and autologous reconstructions, RT CHARM reported 24-month reconstruction complications of 12.3% after 16 fractions versus 10.2% after 25 fractions, within its non-inferiority margin.",
        claims: ["brt-charm"],
      },
      detailNarrative: {
        text: "RT CHARM evaluated 16-fraction post-mastectomy radiotherapy in both implant and autologous reconstruction, showing 24-month reconstruction complications of 12.3% versus 10.2% after 25 fractions—meeting its non-inferiority criterion.",
        claims: ["brt-charm", "brt-heart"],
      },
    },
    boost: {
      shortName: "Sequential tumour-bed boost (25f backbone)",
      studyLabel: "EORTC 22881",
      comparisonLabel: "vs Whole-breast RT without boost",
      cardSummary: {
        text: "Lowered 20-year local recurrence from 16.4% to 12.0%, but raised severe fibrosis (5.2% vs 1.8%) with no 20-year overall survival gain (59.7% vs 61.1%; HR 1.05).",
        claims: ["brt-boost-20y", "brt-fibrosis", "brt-boost-os"],
      },
      detailNarrative: {
        text: "In the EORTC breast-conserving boost trial, adding a 16 Gy boost after conventional whole-breast radiotherapy lowered 20-year in-breast recurrence from 16.4% to 12.0%, without improving 20-year overall survival (HR 1.05) and while raising severe fibrosis from 1.8% to 5.2%.",
        claims: ["brt-boost-20y", "brt-fibrosis", "brt-boost-os"],
      },
      watchFor: {
        text: "Severe breast fibrosis at 20 years rose from 1.8% without a boost to 5.2% with a sequential 16 Gy boost.",
        claims: ["brt-fibrosis"],
      },
    },
    "integrated-boost": {
      shortName: "Integrated boost during 15 fractions",
      studyLabel: "IMPORT HIGH · RTOG 1005",
      comparisonLabel: "vs Sequential boost",
      cardSummary: {
        text: "Delivered the boost concurrently within 15 fractions without losing local control in IMPORT HIGH (five-year recurrence 2.0% vs 1.9%) and RTOG 1005 (seven-year recurrence 2.6% vs 2.2%).",
        claims: ["brt-import", "brt-rtog"],
      },
      detailNarrative: {
        text: "When a tumour-bed boost is indicated, simultaneous integrated delivery within 15 treatments met non-inferiority against sequential boosts in both IMPORT HIGH (48 Gy arm, five-year recurrence 2.0% vs 1.9%) and RTOG 1005 (seven-year recurrence 2.6% vs 2.2%), shortening total treatment visits.",
        claims: ["brt-import", "brt-rtog"],
      },
    },
    "omit-rt": {
      shortName: "Omit radiotherapy (very low-risk ER+)",
      studyLabel: "PRIME II · CALGB-9343 · LUMINA · EUROPA",
      comparisonLabel: "vs Whole-breast RT + endocrine therapy",
      cardSummary: {
        text: "In older patients with small node-negative ER-positive disease taking endocrine therapy, PRIME II showed similar ten-year survival (80.8% vs 80.7%) alongside more ten-year local recurrences (9.5% vs 0.9%).",
        claims: ["bsurg-omit", "brt-prime-os", "brt-prime-local"],
      },
      detailNarrative: {
        text: "NICE restricts discussing omission to women aged 65 or older with clear-margin T1N0, ER-positive, HER2-negative, grade 1–2 disease willing to take at least 5 years of endocrine therapy. Both PRIME II (ten-year local recurrence 9.5% vs 0.9%, survival 80.8% vs 80.7%) and CALGB-9343 (ten-year freedom from locoregional recurrence 90% vs 98%) show higher local recurrence without a survival gap; LUMINA reported 2.3% five-year local recurrence in a single-arm luminal A cohort, while EUROPA has reported interim 24-month quality-of-life data favouring radiation alone over endocrine therapy alone without recurrence results yet.",
        claims: [
          "bsurg-omit",
          "brt-prime-os",
          "brt-prime-local",
          "brt-calgb",
          "brt-lumina",
          "brt-europa",
          "brt-no-europa-recurrence-result",
        ],
      },
      watchFor: {
        text: "Omission increases local recurrence in the breast (9.5% vs 0.9% at ten years in PRIME II) and relies on sustained endocrine therapy; EUROPA tumour-recurrence outcomes remain unreported.",
        claims: ["brt-prime-local", "brt-no-europa-recurrence-result"],
      },
    },
    "concurrent-pembrolizumab": {
      shortName: "Pembrolizumab timing with RT (TNBC)",
      studyLabel: "Institut Curie cohort",
      comparisonLabel: "No randomized timing RCT",
      cardSummary: {
        text: "No randomized trial compares concurrent versus sequential pembrolizumab with breast radiotherapy; a retrospective series of 89 patients saw higher grade 1 dermatitis (83.3% vs 43.9% with RT alone).",
        claims: ["brt-pembro", "brt-no-randomized-timing-pembrolizumab"],
      },
      detailNarrative: {
        text: "Whether to give adjuvant pembrolizumab during or after postoperative radiotherapy has not been tested in a randomized trial. The Institut Curie retrospective series of 89 locally advanced triple-negative patients reported more grade 1 dermatitis with concurrent pembrolizumab than with radiotherapy alone (83.3% vs 43.9%), leaving late safety uncertain.",
        claims: ["brt-pembro", "brt-pembrolizumab-timing", "brt-no-randomized-timing-pembrolizumab"],
      },
    },
    "concurrent-capecitabine": {
      shortName: "Capecitabine timing with RT (residual TNBC)",
      studyLabel: "TROD · KROG cohorts",
      comparisonLabel: "No randomized timing RCT",
      cardSummary: {
        text: "No randomized trial compares concurrent versus sequential capecitabine with radiotherapy; observational cohorts reported grade 3 dermatitis in 8 of 95 patients and cannot establish survival gain.",
        claims: [
          "capecitabine-with-radiotherapy",
          "brt-capecitabine-timing",
          "brt-no-randomized-timing-capecitabine",
        ],
      },
      detailNarrative: {
        text: "Evidence on overlapping capecitabine with breast radiotherapy is observational: the Turkish TROD cohort recorded grade 3 radiation dermatitis in 8 of 95 patients, and the retrospective Korean KROG cohort's 4-year disease-free survival difference (74.6% vs 63.7%) cannot prove causality without a randomized trial.",
        claims: [
          "capecitabine-with-radiotherapy",
          "brt-capecitabine-timing",
          "brt-no-randomized-timing-capecitabine",
        ],
      },
    },
    "concurrent-olaparib": {
      shortName: "Olaparib timing with RT (gBRCA TNBC)",
      studyLabel: "SWOG S1706 · RadioPARP",
      comparisonLabel: "No randomized timing RCT",
      cardSummary: {
        text: "No randomized trial compares concurrent versus sequential olaparib with adjuvant breast radiotherapy, and concurrent olaparib increased grade 3 radiation dermatitis in SWOG S1706 (18 of 73 vs 4 of 73).",
        claims: [
          "olaparib-with-radiotherapy-skin",
          "brt-olaparib-timing",
          "brt-no-randomized-timing-olaparib",
        ],
      },
      detailNarrative: {
        text: "No randomized timing trial exists for olaparib with postoperative breast radiotherapy. Adding olaparib during radiotherapy raised grade 3 radiation dermatitis in SWOG S1706 (18 of 73 vs 4 of 73 in inflammatory breast cancer), and the RadioPARP dose-finding study in residual triple-negative disease saw acute grade 3 radiodermatitis in 2 of 24 patients.",
        claims: [
          "olaparib-with-radiotherapy-skin",
          "brt-olaparib-timing",
          "brt-no-randomized-timing-olaparib",
        ],
      },
      watchFor: {
        text: "Overlapping olaparib and breast radiotherapy increased severe radiation dermatitis in SWOG S1706; ask your radiation and medical oncologists about sequencing.",
        claims: ["olaparib-with-radiotherapy-skin"],
      },
    },
  },
  visitPrompt: "“Given my surgery, nodal status, reconstruction plan, heart dose, and any planned systemic drugs, which radiotherapy schedule—or omission—fits my pathology, and how should systemic therapy be timed around it?”",
  reviewedOn: "2026-12-20",
};
