import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Salivary Gland Carcinoma.
 * Organizes surgery and postoperative radiotherapy (ESMO-EURACAN / ASCO), molecular testing, AR/HER2/NTRK targeted cohorts, and metastatic adenoid cystic carcinoma management.
 */
export const report: DecisionReportNarrative = {
  decisionId: "salivary-gland-decision",
  questionTitle: "How do histology, surgical pathology, and molecular tests guide salivary gland carcinoma care?",
  lede: {
    text: "Salivary gland carcinoma spans distinct tumour types: localised disease centres on complete surgery with risk-adapted postoperative radiotherapy, while recurrent or metastatic care starts with pathology review and biomarker testing for androgen receptor, HER2, and NTRK fusions—or active surveillance versus TKIs for adenoid cystic carcinoma.",
    claims: [
      "sgc-resection",
      "sgc-port",
      "sgc-markers",
      "sgc-fusion",
      "sgc-watch",
      "sgc-kang",
    ],
  },
  optionGroups: [
    {
      id: "localised-surgery-and-port",
      label: "Surgery & postoperative radiotherapy",
      summary: "Complete surgical removal with facial nerve preservation when uninvolved, plus risk-based postoperative radiotherapy without proven chemotherapy benefit.",
      options: ["sgc-surgery", "sgc-port", "sgc-close", "sgc-acc-port"],
    },
    {
      id: "molecular-testing",
      label: "Pathology & molecular biomarker testing",
      summary: "Tumour sequencing plus androgen receptor, HER2, and NTRK fusion testing to unlock subtype-specific targeted options.",
      options: ["sgc-testing"],
    },
    {
      id: "ar-and-her2-targeted",
      label: "Androgen receptor & HER2-targeted options",
      summary: "Single-arm evidence for combined androgen blockade, enzalutamide, trastuzumab plus docetaxel, T-DM1, and T-DXd.",
      options: ["sgc-cab", "sgc-enza", "sgc-doc", "sgc-tdm", "sgc-dxd"],
    },
    {
      id: "ntrk-fusion-targeted",
      label: "NTRK fusion-directed TRK inhibitors",
      summary: "Single-arm basket-trial cohorts for larotrectinib and entrectinib in fusion-positive salivary and secretory carcinoma.",
      options: ["sgc-laro", "sgc-entre"],
    },
    {
      id: "adenoid-cystic-metastatic",
      label: "Metastatic adenoid cystic carcinoma (surveillance & TKIs)",
      summary: "Active surveillance for slow lung-only spread versus lenvatinib or axitinib after documented progression or symptoms.",
      options: ["sgc-watch", "sgc-len", "sgc-axi", "sgc-comparison"],
    },
  ],
  comparabilityHeadline: "Evidence relies on clinical guidelines, observational radiotherapy data, and single-arm targeted cohorts rather than head-to-head systemic trials.",
  comparabilityNarrative: {
    text: "Because salivary gland carcinomas are rare and histologically diverse, no randomized trial directly compares targeted regimens against one another, and the trial testing cisplatin added to postoperative radiotherapy has no posted registry results. Most systemic options rest on single-arm response cohorts (such as 70.2% with trastuzumab-docetaxel, 92% with larotrectinib, and 83.3% with entrectinib), alongside one randomized phase 2 trial showing higher 6-month progression-free survival with axitinib versus observation after recent progression of adenoid cystic carcinoma (73.0% vs 23.0%).",
    claims: [
      "sgc-rtog",
      "sgc-doc",
      "sgc-laro",
      "sgc-entre",
      "sgc-kang",
    ],
  },
  options: {
    "sgc-surgery": {
      shortName: "Complete surgical resection",
      studyLabel: "ESMO–EURACAN guideline",
      comparisonLabel: "Primary curative local standard",
      cardSummary: {
        text: "Aims for complete removal with clear margins, preserving the facial nerve in parotid tumours when uninvaded and addressing nearby lymph nodes in submandibular tumours.",
        claims: ["sgc-resection", "sgc-nerve", "sgc-submandibular"],
      },
      detailNarrative: {
        text: "ESMO–EURACAN guidelines set complete surgical excision with clear margins as the goal for resectable disease, preserving the facial nerve when it is not invaded or surrounded and removing nearby lymph nodes for submandibular gland tumours.",
        claims: ["sgc-resection", "sgc-nerve", "sgc-submandibular"],
      },
    },
    "sgc-port": {
      shortName: "Postoperative radiotherapy (high-risk)",
      studyLabel: "ESMO–EURACAN / Dutch cohort",
      comparisonLabel: "Adjuvant local control (no proven chemo gain)",
      cardSummary: {
        text: "Recommended for high grade, advanced T stage, positive margins, nerve spread, or involved nodes (10-year T3–4 local control 84% vs 18% in observational Dutch data); adding cisplatin has no posted trial results.",
        claims: ["sgc-port", "sgc-nodes", "sgc-local", "sgc-chemo", "sgc-rtog"],
      },
      detailNarrative: {
        text: "High grade, locally advanced stage, positive margins, perineural spread, and nodal involvement favour postoperative radiotherapy (with observational Dutch T3–4 10-year local control of 84% vs 18% after surgery alone). Adding chemotherapy to radiation has no established benefit, and the RTOG cisplatin trial has no posted registry results.",
        claims: ["sgc-port", "sgc-nodes", "sgc-local", "sgc-chemo", "sgc-rtog"],
      },
    },
    "sgc-close": {
      shortName: "Weigh radiotherapy (close margin / intermediate grade)",
      studyLabel: "ASCO guideline",
      comparisonLabel: "Individualized adjuvant option",
      cardSummary: {
        text: "ASCO treats postoperative radiation as an individualized choice when a close margin or intermediate grade is the sole concern, without routine chemotherapy.",
        claims: ["sgc-close", "sgc-chemo", "sgc-rtog"],
      },
      detailNarrative: {
        text: "When the only adverse feature after surgery is a close margin or intermediate-grade histology, ASCO recommends weighing the individual local-control benefit of radiation alone, noting that adding cisplatin lacks posted randomized results.",
        claims: ["sgc-close", "sgc-chemo", "sgc-rtog"],
      },
    },
    "sgc-acc-port": {
      shortName: "Postoperative radiotherapy (adenoid cystic)",
      studyLabel: "ASCO guideline",
      comparisonLabel: "Adjuvant ACC standard",
      cardSummary: {
        text: "ASCO advises offering radiotherapy after surgical removal of adenoid cystic carcinoma even with clear margins, without routine concurrent chemotherapy.",
        claims: ["sgc-acc-port", "sgc-chemo", "sgc-rtog"],
      },
      detailNarrative: {
        text: "Because adenoid cystic carcinoma tends to track along nerves and recur locally, ASCO advises offering postoperative radiotherapy after resection; adding cisplatin lacks established benefit or posted trial results.",
        claims: ["sgc-acc-port", "sgc-chemo", "sgc-rtog"],
      },
    },
    "sgc-testing": {
      shortName: "Pathology & molecular biomarker testing",
      studyLabel: "ESMO–EURACAN guideline",
      comparisonLabel: "Essential systemic workup",
      cardSummary: {
        text: "Test androgen receptor and HER2 in metastatic duct carcinoma or adenocarcinoma, confirm NTRK fusions in suspected secretory carcinoma, and consider broader sequencing.",
        claims: ["sgc-profile", "sgc-markers", "sgc-fusion"],
      },
      detailNarrative: {
        text: "Before choosing systemic treatment for recurrent or metastatic salivary gland carcinoma, ESMO–EURACAN guidelines recommend tumour sequencing, androgen receptor and HER2 testing for duct carcinoma or adenocarcinoma NOS, and NTRK fusion testing to identify secretory carcinoma.",
        claims: ["sgc-profile", "sgc-markers", "sgc-fusion"],
      },
    },
    "sgc-cab": {
      shortName: "Leuprorelin + bicalutamide (AR-positive)",
      studyLabel: "Fushimi phase 2 cohort",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Combined androgen blockade achieved a 41.7% response rate in the single-arm Fushimi study for AR-positive salivary cancer.",
        claims: ["sgc-cab"],
      },
      detailNarrative: {
        text: "In the single-arm Fushimi study of androgen receptor-positive salivary gland carcinoma (mostly duct carcinoma), combined androgen blockade with leuprorelin and bicalutamide produced a 41.7% objective response rate.",
        claims: ["sgc-cab"],
      },
    },
    "sgc-enza": {
      shortName: "Enzalutamide alone (limited evidence)",
      studyLabel: "Alliance A091404",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Confirmed response rate was only 4.3% in the single-arm Alliance A091404 study for AR-positive salivary cancer.",
        claims: ["sgc-enza"],
      },
      detailNarrative: {
        text: "Enzalutamide monotherapy achieved a 4.3% confirmed response rate in Alliance A091404, missing its primary efficacy target.",
        claims: ["sgc-enza"],
      },
    },
    "sgc-doc": {
      shortName: "Trastuzumab + docetaxel (HER2+ duct)",
      studyLabel: "Single-arm phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Achieved a 70.2% response rate in HER2-positive salivary duct carcinoma in a single-arm trial without a control group.",
        claims: ["sgc-doc"],
      },
      detailNarrative: {
        text: "In a single-arm phase 2 study of HER2-positive salivary duct carcinoma, combining trastuzumab with docetaxel produced responses in 70.2% of patients.",
        claims: ["sgc-doc"],
      },
    },
    "sgc-tdm": {
      shortName: "T-DM1 (HER2-amplified)",
      studyLabel: "Li basket trial",
      comparisonLabel: "Single-arm basket cohort",
      cardSummary: {
        text: "Recorded responses in 9 of 10 patients with HER2-amplified salivary gland cancer in a small single-arm basket cohort.",
        claims: ["sgc-tdm"],
      },
      detailNarrative: {
        text: "In the Li basket trial across HER2-amplified solid tumours, 9 of 10 patients with salivary gland carcinoma responded to trastuzumab emtansine (T-DM1).",
        claims: ["sgc-tdm"],
      },
    },
    "sgc-dxd": {
      shortName: "T-DXd (HER2-expressing after prior therapy)",
      studyLabel: "Pooled early-phase studies",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Confirmed response rate of 58.8% in pooled early studies of HER2-expressing salivary cancers, with 29.4% adjudicated drug-related ILD (5 of 17 patients).",
        claims: ["sgc-dxd", "sgc-lung"],
      },
      detailNarrative: {
        text: "In pooled early-phase analyses of HER2-expressing salivary gland carcinomas, trastuzumab deruxtecan (T-DXd) produced a 58.8% confirmed response rate without a comparator arm.",
        claims: ["sgc-dxd", "sgc-lung"],
      },
      watchFor: {
        text: "In the pooled phase 1 analysis by Takahashi et al., 5 of 17 patients (29.4%) developed adjudicated drug-related interstitial lung disease (3 grade 1, 1 grade 2, 1 grade 3).",
        claims: ["sgc-lung"],
      },
    },
    "sgc-laro": {
      shortName: "Larotrectinib (NTRK fusion)",
      studyLabel: "Pooled TRK-fusion cohort",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Achieved a 92% response rate in the pooled salivary gland carcinoma cohort with a confirmed NTRK gene fusion.",
        claims: ["sgc-laro"],
      },
      detailNarrative: {
        text: "Across pooled single-arm trials of salivary gland carcinomas harbouring confirmed NTRK fusions, 92% of patients responded to larotrectinib.",
        claims: ["sgc-laro"],
      },
    },
    "sgc-entre": {
      shortName: "Entrectinib (NTRK-fusion secretory)",
      studyLabel: "STARTRK-1 integrated analysis",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Blinded independent review recorded responses in 20 of 24 patients (83.3%) with NTRK fusion-positive salivary secretory carcinoma.",
        claims: ["sgc-entre"],
      },
      detailNarrative: {
        text: "In the STARTRK-1 integrated analysis, 20 of 24 patients (83.3%) with NTRK fusion-positive salivary secretory carcinoma responded to entrectinib without a direct comparison against larotrectinib.",
        claims: ["sgc-entre"],
      },
    },
    "sgc-watch": {
      shortName: "Active surveillance (slow lung-only ACC)",
      studyLabel: "ESMO–EURACAN guideline",
      comparisonLabel: "Guideline surveillance option",
      cardSummary: {
        text: "Appropriate for asymptomatic, slow-growing lung-only adenoid cystic carcinoma spread without local recurrence, using scheduled imaging.",
        claims: ["sgc-watch"],
      },
      detailNarrative: {
        text: "When metastatic adenoid cystic carcinoma is limited to slow-growing lung nodules without symptoms or local recurrence, ESMO–EURACAN guidelines support active surveillance with regular scans.",
        claims: ["sgc-watch"],
      },
    },
    "sgc-len": {
      shortName: "Lenvatinib (progressive ACC)",
      studyLabel: "Single-arm phase 2",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Produced a 15.6% confirmed partial response rate in progressive adenoid cystic carcinoma in a single-arm trial.",
        claims: ["sgc-len"],
      },
      detailNarrative: {
        text: "In a single-arm phase 2 study of progressive adenoid cystic carcinoma, lenvatinib achieved confirmed partial responses in 15.6% of evaluable patients.",
        claims: ["sgc-len"],
      },
    },
    "sgc-axi": {
      shortName: "Axitinib (single-arm ACC cohort)",
      studyLabel: "Ho phase 2 cohort",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Produced a 9.1% confirmed partial response rate in progressing or symptomatic adenoid cystic carcinoma in the Ho single-arm study.",
        claims: ["sgc-axi"],
      },
      detailNarrative: {
        text: "In the single-arm phase 2 study by Ho and colleagues, axitinib yielded confirmed partial responses in 9.1% of patients with progressive or symptomatic adenoid cystic carcinoma.",
        claims: ["sgc-axi"],
      },
    },
    "sgc-comparison": {
      shortName: "Axitinib vs observation (recently progressing ACC)",
      studyLabel: "Kang randomized phase 2",
      comparisonLabel: "vs Observation after recent growth",
      cardSummary: {
        text: "Higher 6-month progression-free survival than observation after recent ACC progression (73.0% vs 23.0% at 25.4 months median follow-up).",
        claims: ["sgc-kang"],
      },
      detailNarrative: {
        text: "In the randomized phase 2 trial by Kang and colleagues for recently progressing adenoid cystic carcinoma (median follow-up 25.4 months), 6-month progression-free survival was 73.0% with axitinib versus 23.0% with observation.",
        claims: ["sgc-kang"],
      },
    },
  },
  visitPrompt: "“What is my exact salivary gland subtype, do my surgical margins or nerves require radiotherapy, and if my cancer has spread, have we tested for androgen receptor, HER2, and NTRK fusions?”",
  reviewedOn: "2026-12-20",
};
