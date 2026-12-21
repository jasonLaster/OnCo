import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Hepatocellular Carcinoma (HCC).
 * Covers first-line unresectable systemic therapy, post-resection/ablation surveillance vs adjuvant therapy, and TACE-eligible combinations.
 */
export const report: DecisionReportNarrative = {
  decisionId: "hcc-treatment-decision",
  questionTitle: "Which systemic, adjuvant, or TACE-based plan fits your stage of hepatocellular carcinoma?",
  lede: {
    text: "Evidence in hepatocellular carcinoma separates cleanly by clinical setting: three first-line immunotherapy combinations each beat older kinase inhibitors in separate trials (with bleeding and early-mortality trade-offs), active surveillance outperformed expectations after resection or ablation when IMbrave050's early RFS gain faded, and EMERALD-1 added PFS—without final OS yet—to chemoembolisation.",
    claims: ["hcc-im150-os", "hcc-stride-os", "hcc-cm9dw-os", "hcc-im050-rfs", "hcc-emerald-pfs"],
  },
  optionGroups: [
    {
      id: "first-line-io-combinations",
      label: "First-line immunotherapy combinations (unresectable HCC)",
      summary: "Three regimens that improved overall survival over sorafenib or lenvatinib/sorafenib, with distinct bleeding and early-risk profiles.",
      options: ["hcc-atezo-bev", "hcc-stride", "hcc-nivo-ipi"],
    },
    {
      id: "first-line-single-agent-and-negative",
      label: "First-line single-agent options & negative TKI-IO trial",
      summary: "Single-agent durvalumab or lenvatinib when combinations are unsuitable, plus the negative LEAP-002 trial.",
      options: ["hcc-durvalumab", "hcc-lenvatinib", "hcc-lenvatinib-pembro"],
    },
    {
      id: "after-resection-or-ablation",
      label: "After resection or ablation (high-risk HCC)",
      summary: "Direct IMbrave050 comparison of active surveillance against adjuvant atezolizumab plus bevacizumab.",
      options: ["hcc-surveillance", "hcc-adjuvant-atezo-bev"],
    },
    {
      id: "tace-eligible",
      label: "Chemoembolisation (TACE)-eligible HCC",
      summary: "EMERALD-1 comparisons adding durvalumab with or without bevacizumab to TACE.",
      options: ["hcc-tace-durva-bev", "hcc-tace-durva"],
    },
  ],
  comparabilityHeadline: "Direct trials settle adjuvant surveillance (IMbrave050) and lenvatinib alone (LEAP-002), while no RCT compares the three first-line IO combinations head to head.",
  comparabilityNarrative: {
    text: "Head-to-head randomized trials showed that adding pembrolizumab to lenvatinib missed survival superiority (LEAP-002, HR 0.84) and that adjuvant atezolizumab plus bevacizumab lost its early RFS edge over surveillance after resection or ablation (IMbrave050 updated hazard ratio shifting from 0.72 to 0.90). In first-line unresectable HCC, atezolizumab plus bevacizumab (IMbrave150), STRIDE (HIMALAYA), and nivolumab plus ipilimumab (CheckMate 9DW) were each tested in separate trials against sorafenib or investigator-choice TKI—so no randomized comparison ranks them by survival, and EMERALD-1 has not yet reported final overall survival.",
    claims: [
      "hcc-leap-os",
      "hcc-im050-rfs",
      "hcc-indirect-choice",
      "hcc-no-im150-vs-stride",
      "hcc-no-im150-vs-cm9dw",
      "hcc-no-stride-vs-cm9dw",
      "hcc-emerald-os-pending",
    ],
  },
  options: {
    "hcc-atezo-bev": {
      shortName: "Atezolizumab + bevacizumab (first-line)",
      studyLabel: "IMbrave150",
      comparisonLabel: "vs Sorafenib",
      cardSummary: {
        text: "Improved median OS (19.2 vs 13.4 months, HR 0.66) and PFS (6.9 vs 4.3 months, HR 0.65) over sorafenib in Child-Pugh A disease after variceal screening; grade 3–4 treatment-related events occurred in 43% vs 46%.",
        claims: ["hcc-im150-os", "hcc-im150-pfs", "hcc-im150-safety"],
      },
      detailNarrative: {
        text: "In IMbrave150 for untreated Child-Pugh A unresectable HCC after endoscopic variceal assessment and management, atezolizumab plus bevacizumab prolonged overall survival (19.2 vs 13.4 months, updated HR 0.66) and progression-free survival (6.9 vs 4.3 months, HR 0.65) over sorafenib. No randomized trial compares it directly with STRIDE or nivolumab plus ipilimumab.",
        claims: ["hcc-im150-os", "hcc-im150-pfs", "hcc-no-im150-vs-stride", "hcc-no-im150-vs-cm9dw"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events affected 43% (143 of 329) even after pre-treatment screening and management of oesophageal varices.",
        claims: ["hcc-im150-safety"],
      },
    },
    "hcc-stride": {
      shortName: "STRIDE (tremelimumab + durvalumab)",
      studyLabel: "HIMALAYA",
      comparisonLabel: "vs Sorafenib",
      cardSummary: {
        text: "Single priming dose of tremelimumab plus regular durvalumab improved OS over sorafenib (updated HR 0.76; 60-month survival 19.6% vs 9.4%) without anti-VEGF therapy; grade 3–4 events occurred in 50.5% vs 52.4%.",
        claims: ["hcc-stride-os", "hcc-stride-safety"],
      },
      detailNarrative: {
        text: "In HIMALAYA (Child-Pugh A, no GI bleeding within a year), STRIDE maintained an overall survival benefit over sorafenib at 60 months (19.6% vs 9.4% alive; updated HR 0.76). Separate trials cannot rank STRIDE against atezolizumab plus bevacizumab or nivolumab plus ipilimumab.",
        claims: ["hcc-stride-os", "hcc-indirect-choice", "hcc-no-im150-vs-stride", "hcc-no-stride-vs-cm9dw"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-emergent adverse events occurred in 50.5% with STRIDE versus 52.4% with sorafenib.",
        claims: ["hcc-stride-safety"],
      },
    },
    "hcc-nivo-ipi": {
      shortName: "Nivolumab + ipilimumab (first-line)",
      studyLabel: "CheckMate 9DW",
      comparisonLabel: "vs Lenvatinib or sorafenib",
      cardSummary: {
        text: "Extended median OS (23.7 vs 20.6 months, HR 0.79; 36-month OS 38% vs 24%) over lenvatinib or sorafenib, but had more deaths in the first 6 months (HR 1.65) and more treatment-related deaths.",
        claims: ["hcc-cm9dw-os", "hcc-cm9dw-early", "hcc-cm9dw-safety"],
      },
      detailNarrative: {
        text: "In CheckMate 9DW (35.2 months median follow-up), nivolumab plus ipilimumab improved overall survival over investigator-choice lenvatinib or sorafenib (23.7 vs 20.6 months, HR 0.79; 36-month survival 38% vs 24%). No randomized trial compares it directly against IMbrave150 or STRIDE.",
        claims: ["hcc-cm9dw-os", "hcc-indirect-choice", "hcc-no-im150-vs-cm9dw", "hcc-no-stride-vs-cm9dw"],
      },
      watchFor: {
        text: "Deaths during the first 6 months were higher with nivolumab plus ipilimumab (HR 1.65), and more deaths were attributed to immunotherapy despite similar overall grade 3–4 rates (41% vs 42%).",
        claims: ["hcc-cm9dw-early", "hcc-cm9dw-safety"],
      },
    },
    "hcc-durvalumab": {
      shortName: "Durvalumab alone (first-line)",
      studyLabel: "HIMALAYA",
      comparisonLabel: "vs Sorafenib (non-inferiority)",
      cardSummary: {
        text: "Met non-inferiority for overall survival against sorafenib (HR 0.86) with lower grade 3–4 adverse events (37.1% vs 52.4%).",
        claims: ["hcc-durva-os", "hcc-durva-safety"],
      },
      detailNarrative: {
        text: "For patients in the HIMALAYA population where combination therapy is unsuitable, single-agent durvalumab met its secondary non-inferiority test for overall survival versus sorafenib (HR 0.86) with fewer grade 3–4 treatment-emergent events (37.1% vs 52.4%).",
        claims: ["hcc-durva-os", "hcc-durva-safety"],
      },
    },
    "hcc-lenvatinib": {
      shortName: "Lenvatinib alone (first-line)",
      studyLabel: "REFLECT & LEAP-002",
      comparisonLabel: "Head-to-head vs Lenvatinib + pembro",
      cardSummary: {
        text: "Met survival non-inferiority against sorafenib (HR 0.92) and was not beaten by adding pembrolizumab in LEAP-002; any-grade hypertension affected 42% vs 30% on sorafenib.",
        claims: ["hcc-reflect-os", "hcc-leap-os", "hcc-reflect-safety"],
      },
      detailNarrative: {
        text: "Single-agent lenvatinib met overall survival non-inferiority versus sorafenib in REFLECT (HR 0.92), and adding pembrolizumab in LEAP-002 failed to cross superiority thresholds for OS or PFS.",
        claims: ["hcc-reflect-os", "hcc-leap-os", "hcc-leap-pfs"],
      },
      watchFor: {
        text: "Any-grade hypertension occurred in 42% (201 patients) on lenvatinib versus 30% (144 patients) on sorafenib in REFLECT.",
        claims: ["hcc-reflect-safety"],
      },
    },
    "hcc-lenvatinib-pembro": {
      shortName: "Lenvatinib + pembrolizumab (negative trial)",
      studyLabel: "LEAP-002",
      comparisonLabel: "Head-to-head vs Lenvatinib alone",
      cardSummary: {
        text: "Missed prespecified superiority thresholds for both overall survival (HR 0.84) and progression-free survival (HR 0.87) over lenvatinib alone, with more grade 3–4 AST elevations (7% vs 4%).",
        claims: ["hcc-leap-os", "hcc-leap-pfs", "hcc-leap-safety"],
      },
      detailNarrative: {
        text: "In LEAP-002, adding pembrolizumab to lenvatinib did not achieve statistical superiority over lenvatinib plus placebo for either overall survival (HR 0.84) or progression-free survival (HR 0.87), while increasing grade 3–4 aspartate aminotransferase elevations (7% vs 4%).",
        claims: ["hcc-leap-os", "hcc-leap-pfs", "hcc-leap-safety"],
      },
    },
    "hcc-surveillance": {
      shortName: "Active surveillance after resection/ablation",
      studyLabel: "IMbrave050",
      comparisonLabel: "Head-to-head vs Adjuvant atezo + bev",
      cardSummary: {
        text: "With longer IMbrave050 follow-up, adjuvant atezolizumab plus bevacizumab lost its early RFS benefit (hazard ratio moving from 0.72 to 0.90), OS remained uncertain (HR 1.26), and surveillance had far fewer grade 3–4 events (13% vs 41%).",
        claims: ["hcc-im050-rfs", "hcc-im050-os", "hcc-im050-safety"],
      },
      detailNarrative: {
        text: "After resection or ablation of high-risk HCC, active surveillance avoids the added toxicity of adjuvant therapy (13% vs 41% grade 3–4 adverse events) after IMbrave050's initial recurrence-free survival gap faded with longer follow-up (hazard ratio shifting from 0.72 to 0.90) and interim overall survival showed no advantage (HR 1.26).",
        claims: ["hcc-im050-rfs", "hcc-im050-os", "hcc-im050-safety"],
      },
    },
    "hcc-adjuvant-atezo-bev": {
      shortName: "Adjuvant atezolizumab + bevacizumab (argued against)",
      studyLabel: "IMbrave050",
      comparisonLabel: "Head-to-head vs Active surveillance",
      cardSummary: {
        text: "Early RFS advantage did not persist (hazard ratio shifting from 0.72 to 0.90), interim OS did not favour treatment (HR 1.26), grade 3–4 events were 41% vs 13%, and the US label does not cover post-resection/ablation use.",
        claims: ["hcc-im050-rfs", "hcc-im050-os", "hcc-im050-safety", "hcc-us-label-atezo-bev"],
      },
      detailNarrative: {
        text: "In IMbrave050, adjuvant atezolizumab plus bevacizumab lost its early RFS advantage over active surveillance (HR moving from 0.72 to 0.90), left overall survival uncertain with a point estimate against treatment (HR 1.26), increased grade 3–4 adverse events (41% vs 13%), and falls outside the US unresectable/metastatic label.",
        claims: ["hcc-im050-rfs", "hcc-im050-os", "hcc-im050-safety", "hcc-us-label-atezo-bev"],
      },
    },
    "hcc-tace-durva-bev": {
      shortName: "TACE + durvalumab + bevacizumab",
      studyLabel: "EMERALD-1",
      comparisonLabel: "vs TACE + placebo",
      cardSummary: {
        text: "Extended median progression-free survival from 8.2 to 15.0 months over TACE plus placebo (HR 0.77); final overall survival has not yet been reported.",
        claims: ["hcc-emerald-pfs", "hcc-emerald-os-pending"],
      },
      detailNarrative: {
        text: "For TACE-eligible HCC (Child-Pugh A or B7, no recent GI bleeding), EMERALD-1 showed longer progression-free survival when adding durvalumab and bevacizumab to chemoembolisation (median 15.0 months vs 8.2 with placebo, HR 0.77), while final overall survival results remain pending.",
        claims: ["hcc-emerald-pfs", "hcc-emerald-os-pending"],
      },
    },
    "hcc-tace-durva": {
      shortName: "TACE + durvalumab alone",
      studyLabel: "EMERALD-1",
      comparisonLabel: "vs TACE + placebo",
      cardSummary: {
        text: "Showed no clear progression-free survival gain over TACE plus placebo (HR 0.94), and final overall survival has not been reported.",
        claims: ["hcc-emerald-durva-pfs", "hcc-emerald-durva-os-pending"],
      },
      detailNarrative: {
        text: "In EMERALD-1, adding durvalumab without bevacizumab to chemoembolisation did not clearly improve progression-free survival versus placebo (HR 0.94), and final overall survival remains unreported.",
        claims: ["hcc-emerald-durva-pfs", "hcc-emerald-durva-os-pending"],
      },
    },
  },
  visitPrompt: "“Given my liver function (Child-Pugh score), variceal endoscopy status, and bleeding history, which first-line or TACE-based regimen fits safely—and how do we weigh early risks against long-term survival?”",
  reviewedOn: "2026-12-20",
};
