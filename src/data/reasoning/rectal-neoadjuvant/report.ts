import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Locally Advanced and Early Rectal Cancer.
 * Covers stage I local excision vs TME, preoperative CRT and total neoadjuvant strategies (RAPIDO, PRODIGE-23, OPRA, PROSPECT), dMMR dostarlimab, watch-and-wait, and postoperative adjuvant boundaries.
 */
export const report: DecisionReportNarrative = {
  decisionId: "rectal-neoadjuvant-decision",
  questionTitle: "Which preoperative sequence, organ-preservation path, or postoperative plan fits rectal cancer?",
  lede: {
    text: "Rectal cancer treatment spans early local excision to intensive total neoadjuvant therapy, selective omission of pelvic radiation (PROSPECT), mismatch repair-deficient immunotherapy (dostarlimab), and watch-and-wait—balancing distant control, pelvic recurrence, stoma risk, and long-term bowel function.",
    claims: [
      "rectal-preoperative-offer",
      "rectal-rapido-failure",
      "rectal-prodige-os",
      "rectal-opra-preservation",
      "rectal-prospect-dfs",
      "rectal-dmmr-response",
    ],
  },
  optionGroups: [
    {
      id: "early-stage-i",
      label: "Early node-negative rectal cancer (stage I)",
      summary: "Shared surgical choice between local excision, endoscopic dissection, and total mesorectal excision without routine radiation.",
      options: ["rectal-early"],
    },
    {
      id: "neoadjuvant-tnt-and-crt",
      label: "Preoperative radiation, TNT & selective omission",
      summary: "Standard chemoradiotherapy, RAPIDO short-course TNT, PRODIGE-23 mFOLFIRINOX induction, OPRA sequencing, and PROSPECT selective chemoradiotherapy.",
      options: [
        "rectal-standard",
        "rectal-short-course",
        "rectal-induction",
        "rectal-opra-induction",
        "rectal-consolidation",
        "rectal-selective",
      ],
    },
    {
      id: "dmmr-and-organ-preservation",
      label: "Mismatch repair-deficient therapy & watch-and-wait",
      summary: "Single-arm dostarlimab for dMMR rectal cancer and structured watch-and-wait surveillance after a complete response.",
      options: ["rectal-dostarlimab", "rectal-surveillance"],
    },
    {
      id: "postoperative-adjuvant",
      label: "Postoperative adjuvant chemotherapy decisions",
      summary: "NICE NG151 adjuvant CAPOX/FOLFOX offer for pathological stage III without long-course CRT, and individualized review after long-course CRT.",
      options: ["rectal-adjuvant", "rectal-after-crt"],
    },
  ],
  comparabilityHeadline: "Separate trials compared each neoadjuvant strategy against chemoradiotherapy, with no direct trial of RAPIDO versus PRODIGE-23 or dostarlimab versus CRT.",
  comparabilityNarrative: {
    text: "RAPIDO (short-course radiation then chemotherapy), PRODIGE-23 (induction mFOLFIRINOX before chemoradiotherapy), and PROSPECT (FOLFOX with selective chemoradiotherapy) each used standard chemoradiotherapy as their comparator in different MRI and surgical-eligibility groups, while OPRA compared induction versus consolidation chemotherapy around chemoradiotherapy. Searches found no randomized trial directly comparing RAPIDO with PRODIGE-23, and no phase III trial comparing dostarlimab alone with chemoradiotherapy in dMMR rectal cancer.",
    claims: [
      "rectal-no-rapido-vs-prodige",
      "rectal-no-dostarlimab-vs-crt",
      "rectal-rapido-failure",
      "rectal-prodige-dfs",
      "rectal-opra-preservation",
      "rectal-prospect-dfs",
    ],
  },
  options: {
    "rectal-early": {
      shortName: "Local excision, ESD, or TME (stage I)",
      studyLabel: "NICE NG151",
      comparisonLabel: "Shared early-stage surgical choice",
      cardSummary: {
        text: "For early node-negative rectal cancer, NICE recommends a shared choice among transanal excision, endoscopic submucosal dissection, and TME, keeping preoperative radiotherapy for trials.",
        claims: ["rectal-early-options"],
      },
      detailNarrative: {
        text: "For early node-negative rectal cancer, NICE NG151 outlines a shared choice between transanal excision, endoscopic submucosal dissection, and total mesorectal excision, reserving preoperative radiotherapy for clinical trials.",
        claims: ["rectal-early-options"],
      },
    },
    "rectal-standard": {
      shortName: "Preoperative radiation/CRT, then surgery",
      studyLabel: "NICE NG151",
      comparisonLabel: "Conventional guideline baseline",
      cardSummary: {
        text: "Conventional preoperative radiotherapy or chemoradiotherapy followed by surgery, with upfront counselling on stoma likelihood and low anterior resection syndrome.",
        claims: ["rectal-preoperative-offer", "rectal-rapido-failure"],
      },
      detailNarrative: {
        text: "For node-positive or locally advanced nonmetastatic rectal cancer, NICE recommends preoperative radiotherapy or chemoradiotherapy and surgery when resectable, with explicit discussion of stoma risk and bowel dysfunction beforehand. In MRI high-risk disease, RAPIDO recorded higher five-year disease-related failure with standard CRT (34.0% vs 27.8%).",
        claims: ["rectal-preoperative-offer", "rectal-rapido-failure"],
      },
    },
    "rectal-short-course": {
      shortName: "Short-course RT + consolidation CAPOX/FOLFOX",
      studyLabel: "RAPIDO",
      comparisonLabel: "vs Long-course chemoradiotherapy",
      cardSummary: {
        text: "Reduced five-year disease-related failure in MRI high-risk disease (27.8% vs 34.0%) without an overall survival gain (hazard ratio 0.91), while pelvic recurrence was higher (44 of 431 vs 26 of 428).",
        claims: ["rectal-rapido-failure", "ossafe-rapido-regimen-os", "rectal-rapido-recurrence"],
      },
      detailNarrative: {
        text: "In MRI high-risk rectal cancer, RAPIDO reduced composite disease-related treatment failure at three years (23.7% vs 30.4%) and five years (27.8% vs 34.0%), with no clear overall survival difference (hazard ratio 0.91) and no randomized trial comparing this schedule directly against PRODIGE-23.",
        claims: [
          "rectal-rapido-failure",
          "ossafe-rapido-regimen-os",
          "rectal-no-rapido-vs-prodige",
        ],
      },
      watchFor: {
        text: "Preoperative grade 3+ diarrhoea was more common (81 of 460 vs 41 of 441), and pelvic recurrence was higher at 5.6 years median follow-up (44 of 431 vs 26 of 428; locoregional failure 54 of 460 vs 36 of 446).",
        claims: ["rectal-rapido-safety", "rectal-rapido-lrf", "rectal-rapido-recurrence"],
      },
    },
    "rectal-induction": {
      shortName: "Induction mFOLFIRINOX + CRT + surgery + adjuvant",
      studyLabel: "PRODIGE-23",
      comparisonLabel: "vs Chemoradiotherapy first",
      cardSummary: {
        text: "Improved seven-year disease-free survival (67.6% vs 62.5%) and seven-year overall survival (81.9% vs 76.1%) over chemoradiotherapy first, with numerically more serious adverse events.",
        claims: ["rectal-prodige-dfs", "rectal-prodige-os", "rectal-prodige-safety"],
      },
      detailNarrative: {
        text: "In PRODIGE-23 for eligible locally advanced rectal cancer, induction mFOLFIRINOX before chemoradiotherapy improved disease-free survival at three years (76% vs 69%) and seven years (67.6% vs 62.5%) and seven-year overall survival (81.9% vs 76.1%, secondary outcome), without a direct trial against RAPIDO.",
        claims: [
          "rectal-prodige-dfs",
          "rectal-prodige-os",
          "rectal-prodige-safety",
          "rectal-no-rapido-vs-prodige",
        ],
      },
      watchFor: {
        text: "Serious adverse events across the full treatment period affected 63 of 231 patients versus 50 of 230 with chemoradiotherapy first.",
        claims: ["rectal-prodige-safety"],
      },
    },
    "rectal-opra-induction": {
      shortName: "Induction FOLFOX/CAPOX -> CRT -> reassess",
      studyLabel: "OPRA",
      comparisonLabel: "vs Consolidation TNT order",
      cardSummary: {
        text: "Achieved similar five-year disease-free survival to consolidation (71% vs 69%), but lower five-year TME-free organ preservation (39% vs 54%).",
        claims: ["rectal-opra-dfs", "rectal-opra-preservation", "rectal-opra-safety"],
      },
      detailNarrative: {
        text: "In OPRA, giving systemic FOLFOX or CAPOX before chemoradiotherapy yielded similar disease-free survival (76% at three years; 71% vs 69% at five years) but fewer patients avoided rectal excision at five years (39% vs 54%) than consolidation chemotherapy after chemoradiotherapy.",
        claims: ["rectal-opra-dfs", "rectal-opra-preservation", "rectal-opra-safety"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events affected 41% with induction versus 34% with consolidation (not statistically significant).",
        claims: ["rectal-opra-safety"],
      },
    },
    "rectal-consolidation": {
      shortName: "CRT -> consolidation FOLFOX/CAPOX -> reassess",
      studyLabel: "OPRA",
      comparisonLabel: "vs Induction TNT order",
      cardSummary: {
        text: "Achieved higher five-year TME-free organ preservation than induction-first TNT (54% vs 39%) with similar five-year disease-free survival (69% vs 71%).",
        claims: ["rectal-opra-preservation", "rectal-opra-dfs", "rectal-opra-safety"],
      },
      detailNarrative: {
        text: "In OPRA, delivering chemoradiotherapy first followed by consolidation FOLFOX or CAPOX raised five-year survival without total mesorectal excision to 54% versus 39% with induction chemotherapy first, without establishing a disease-free survival difference (69% vs 71%).",
        claims: ["rectal-opra-preservation", "rectal-opra-dfs", "rectal-opra-safety"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 34% with consolidation versus 41% with induction (not statistically significant).",
        claims: ["rectal-opra-safety"],
      },
    },
    "rectal-selective": {
      shortName: "FOLFOX with selective chemoradiotherapy",
      studyLabel: "PROSPECT",
      comparisonLabel: "vs Routine chemoradiotherapy",
      cardSummary: {
        text: "Met noninferiority for disease-free survival in selected sphincter-sparing candidates (five-year DFS 80.8% vs 78.6%, HR 0.92), avoiding pelvic radiation in most patients.",
        claims: ["rectal-prospect-dfs", "rectal-prospect-radiation"],
      },
      detailNarrative: {
        text: "In PROSPECT for selected candidates for sphincter-sparing surgery, neoadjuvant FOLFOX with chemoradiotherapy reserved for inadequate tumour shrinkage or intolerance met its DFS noninferiority criterion (HR 0.92; five-year DFS 80.8% vs 78.6%).",
        claims: ["rectal-prospect-dfs", "rectal-prospect-radiation"],
      },
      watchFor: {
        text: "In the FOLFOX group, 53 of 585 patients still needed chemoradiotherapy before surgery and 61 of 585 received it at some point.",
        claims: ["rectal-prospect-radiation"],
      },
    },
    "rectal-dostarlimab": {
      shortName: "Dostarlimab alone (dMMR rectal cancer)",
      studyLabel: "Cercek et al. cohort",
      comparisonLabel: "Single-arm (no phase III CRT RCT)",
      cardSummary: {
        text: "All 49 patients completing dostarlimab had a clinical complete response and chose nonoperative management (37 sustained at least 12 months); no phase III RCT vs CRT exists.",
        claims: ["rectal-dmmr-response", "rectal-dmmr-sustained", "rectal-no-dostarlimab-vs-crt"],
      },
      detailNarrative: {
        text: "In the updated single-arm cohort by Cercek and colleagues for mismatch repair-deficient rectal cancer, all 49 completers achieved a clinical complete response and avoided surgery, with 37 documented responses lasting at least 12 months. No randomized phase III trial directly compares dostarlimab alone against chemoradiotherapy.",
        claims: ["rectal-dmmr-response", "rectal-dmmr-sustained", "rectal-no-dostarlimab-vs-crt"],
      },
    },
    "rectal-surveillance": {
      shortName: "Watch-and-wait after complete response",
      studyLabel: "NICE NG151 / OPRA",
      comparisonLabel: "Structured organ-preservation protocol",
      cardSummary: {
        text: "NICE recommends discussing recurrence risk, trial enrolment, and national registry tracking when deferring surgery; local regrowth occurred in 81 OPRA watch-and-wait patients (76 within two years).",
        claims: ["rectal-defer-surgery", "rectal-opra-regrowth"],
      },
      detailNarrative: {
        text: "After a complete clinical and radiological response, NICE advises a structured discussion of watch-and-wait alongside trial participation and registry follow-up. In OPRA, local regrowth occurred in 46 of 105 induction patients and 35 of 120 consolidation patients entering observation, mostly within two years.",
        claims: ["rectal-defer-surgery", "rectal-opra-regrowth"],
      },
      watchFor: {
        text: "Local tumour regrowth occurred in 46 of 105 (induction) and 35 of 120 (consolidation) watch-and-wait patients in OPRA, with 76 of 81 regrowths happening within two years of restaging.",
        claims: ["rectal-opra-regrowth"],
      },
    },
    "rectal-adjuvant": {
      shortName: "Adjuvant CAPOX / FOLFOX (pathological stage III)",
      studyLabel: "NICE NG151",
      comparisonLabel: "After no preop RT or short-course RT",
      cardSummary: {
        text: "For pathological stage III after no preoperative therapy or short-course RT alone, NICE offers 3 months of CAPOX (or 3–6 months of FOLFOX or 6 months of a single fluoropyrimidine).",
        claims: ["rectal-adjuvant-offer"],
      },
      detailNarrative: {
        text: "When surgical pathology confirms stage III rectal cancer after short-course radiotherapy or no preoperative treatment, NICE NG151 offers 3 months of CAPOX—or, if unsuitable, 3 to 6 months of FOLFOX or 6 months of a single fluoropyrimidine.",
        claims: ["rectal-adjuvant-offer"],
      },
    },
    "rectal-after-crt": {
      shortName: "Individual review after long-course CRT",
      studyLabel: "NICE NG151",
      comparisonLabel: "Outside standard NICE adjuvant offer",
      cardSummary: {
        text: "NICE limits its standard stage III adjuvant chemotherapy offer to patients who did not receive long-course chemoradiotherapy, leaving postoperative chemotherapy after CRT to individual review.",
        claims: ["rectal-after-crt-boundary"],
      },
      detailNarrative: {
        text: "Because NICE restricts its routine stage III rectal adjuvant chemotherapy recommendation to short-course radiotherapy or upfront surgery, deciding on postoperative chemotherapy after long-course chemoradiotherapy requires individual multidisciplinary discussion.",
        claims: ["rectal-after-crt-boundary"],
      },
    },
  },
  visitPrompt: "“What do my pelvic MRI risk features and mismatch-repair (dMMR) test show—and how do we balance organ preservation, pelvic recurrence risk, stoma likelihood, and bowel function across these preoperative sequences?”",
  reviewedOn: "2026-12-20",
};
