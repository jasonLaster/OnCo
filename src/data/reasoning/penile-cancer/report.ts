import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Penile Squamous Cell Cancer.
 * Guideline- and single-arm-anchored pathways spanning primary surgery, groin staging, nodal disease,
 * and advanced systemic or biomarker-selected options.
 */
export const report: DecisionReportNarrative = {
  decisionId: "penile-cancer-decision",
  questionTitle: "Which surgical, nodal-staging, or systemic pathway fits your stage of penile squamous cell cancer?",
  lede: {
    text: "Because penile squamous cell cancer is rare, treatment decisions rely heavily on EAU–ASCO guideline pathways and single-arm phase 2 studies—balancing organ preservation against local recurrence at the primary site, risk-stratified groin staging, neoadjuvant TIP for bulky or fixed nodes, and clinical trials or biomarker-guided immunotherapy in advanced disease.",
    claims: ["pscc-preserve", "pscc-local", "pscc-stage", "pscc-tip-response", "pscc-trial"],
  },
  optionGroups: [
    {
      id: "primary-tumour-surgery",
      label: "Primary tumour surgery (preservation vs partial/total removal)",
      summary: "Matching surgical extent to invasion depth while weighing local recurrence against appearance and sexual function.",
      options: ["pscc-local-therapy", "pscc-glansectomy", "pscc-penectomy"],
    },
    {
      id: "clinically-negative-groins",
      label: "Clinically negative groins (cN0): surveillance vs staging",
      summary: "Risk-stratified surveillance for low-risk tumours versus dynamic sentinel node biopsy or modified dissection for higher risk.",
      options: [
        "pscc-surveillance",
        "pscc-discuss-surveillance",
        "pscc-dsnb",
        "pscc-modified-ilnd",
      ],
    },
    {
      id: "positive-groin-pelvic-nodes",
      label: "Confirmed groin or pelvic lymph node disease",
      summary: "Inguinal node dissection for mobile nodes and neoadjuvant TIP chemotherapy before possible surgery for bulky or fixed/pelvic nodes.",
      options: ["pscc-ilnd", "pscc-neoadjuvant-tip"],
    },
    {
      id: "unresectable-metastatic-systemic",
      label: "Unresectable or metastatic disease: chemotherapy, immunotherapy & trials",
      summary: "Platinum combinations, single-arm checkpoint studies (HERCULES, ORPHEUS, PERICLES), clinical trials, and tumour-agnostic MSI-H/TMB-high options.",
      options: [
        "pscc-metastatic-tip",
        "pscc-pf",
        "pscc-hercules",
        "pscc-orpheus",
        "pscc-pericles",
        "pscc-research",
        "pscc-pembro-msi",
        "pscc-pembro-tmb",
      ],
    },
  ],
  comparabilityHeadline: "No randomized head-to-head trials compare these penile cancer options; pathways come from EAU–ASCO/ESMO guidelines, retrospective centre series, and single-arm phase 2 cohorts.",
  comparabilityNarrative: {
    text: "Local recurrence figures for organ preservation versus amputation come from a retrospective two-centre series (27.7% vs 5.3%), groin staging accuracy rests on specialist-centre sentinel cohorts (7% false-negative rate), and systemic options—including neoadjuvant TIP, PF, HERCULES, ORPHEUS, and PERICLES—come from uncontrolled single-arm studies or record reviews without comparison arms. After platinum progression, EAU–ASCO guidelines prioritize clinical trials and tumour-agnostic biomarker checks.",
    claims: [
      "pscc-local",
      "pscc-missed",
      "pscc-tip-os",
      "pscc-hercules-os",
      "pscc-trial",
    ],
  },
  options: {
    "pscc-local-therapy": {
      shortName: "Organ-preserving local therapy",
      studyLabel: "EAU–ASCO guideline & Leijte series",
      comparisonLabel: "Guideline pathway (observational series)",
      cardSummary: {
        text: "Appropriate for tumours confined to the glans or foreskin when close follow-up is feasible; retrospective series showed higher local recurrence (27.7% vs 5.3% after amputation) but fewer appearance concerns.",
        claims: ["pscc-preserve", "pscc-local", "pscc-function"],
      },
      detailNarrative: {
        text: "When pathology confirms superficial disease confined to the glans or foreskin, organ-preserving excision or glans resurfacing avoids amputation-related appearance concerns, provided reliable follow-up is in place to catch local recurrence early.",
        claims: ["pscc-preserve", "pscc-local", "pscc-function"],
      },
      watchFor: {
        text: "Retrospective specialist-centre records showed 27.7% local recurrence after preservation versus 5.3% after amputation, though case mix differences may explain part of that gap.",
        claims: ["pscc-local"],
      },
    },
    "pscc-glansectomy": {
      shortName: "Glansectomy with reconstruction",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "An option for invasive glans tumours where local excision or resurfacing cannot clear the tumour, preserving the shaft while requiring close margin and local-recurrence follow-up.",
        claims: ["pscc-glans", "pscc-function", "pscc-local"],
      },
      detailNarrative: {
        text: "Partial or complete glansectomy with reconstruction sits between local excision and partial penectomy for glans-confined invasive tumours, balancing sexual function and appearance against local recurrence monitoring.",
        claims: ["pscc-glans", "pscc-function", "pscc-local"],
      },
    },
    "pscc-penectomy": {
      shortName: "Partial or total penectomy",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "Recommended as partial removal when the tumour invades the main erectile bodies, or total removal with a perineal urethrostomy when larger invasive tumours cannot be cleared partially.",
        claims: ["pscc-partial", "pscc-total", "pscc-function"],
      },
      detailNarrative: {
        text: "For deeply invasive or extensive primary tumours, partial or total penectomy provides definitive local clearance, though patients who underwent amputation reported more concerns about appearance alongside sexual-function impacts.",
        claims: ["pscc-partial", "pscc-total", "pscc-function"],
      },
    },
    "pscc-surveillance": {
      shortName: "Groin surveillance (low-risk cN0)",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "Low-risk primary tumours with clinically clear groins generally avoid surgical lymph node staging in favour of regular clinical follow-up.",
        claims: ["pscc-observe"],
      },
      detailNarrative: {
        text: "When the probability of occult groin metastasis is low, structured surveillance avoids surgical morbidity from unnecessary groin procedures.",
        claims: ["pscc-observe"],
      },
    },
    "pscc-discuss-surveillance": {
      shortName: "Close groin surveillance (intermediate cN0)",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "In intermediate-risk cN0 disease—especially with frailty—close, reliable groin surveillance is an alternative to discuss alongside surgical staging.",
        claims: ["pscc-intermediate"],
      },
      detailNarrative: {
        text: "For intermediate-risk tumours with clinically negative groins, weighing individual frailty and reliability of follow-up helps decide between surveillance and dynamic sentinel node biopsy.",
        claims: ["pscc-intermediate"],
      },
    },
    "pscc-dsnb": {
      shortName: "Dynamic sentinel node biopsy (DSNB)",
      studyLabel: "EAU–ASCO guideline & 2-centre cohort",
      comparisonLabel: "Guideline staging standard",
      cardSummary: {
        text: "Favoured by guidelines when surgical staging is needed for high-risk (or selected intermediate-risk) cN0 groins; two-centre data showed a 7% false-negative rate and complications in 4.7% of explored groins.",
        claims: ["pscc-high-risk", "pscc-stage", "pscc-missed", "pscc-complications"],
      },
      detailNarrative: {
        text: "Dynamic sentinel node biopsy at an experienced centre checks the first draining groin nodes with lower complication rates than full dissection, while carrying a 7% miss rate that still calls for follow-up.",
        claims: ["pscc-high-risk", "pscc-stage", "pscc-missed", "pscc-complications"],
      },
      watchFor: {
        text: "The two-centre false-negative rate was 7%, and complications occurred in 4.7% of explored groins (counted per groin rather than per patient).",
        claims: ["pscc-missed", "pscc-complications"],
      },
    },
    "pscc-modified-ilnd": {
      shortName: "Modified inguinal node dissection (staging)",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline fallback pathway",
      cardSummary: {
        text: "Discussed when surgical staging is needed and specialist sentinel biopsy or referral is unavailable, or if a patient prefers dissection, accepting a higher complication risk.",
        claims: ["pscc-fallback"],
      },
      detailNarrative: {
        text: "Modified inguinal lymph node dissection removes more nodal tissue than sentinel biopsy and serves as a guideline staging alternative where specialist DSNB is inaccessible.",
        claims: ["pscc-fallback"],
      },
    },
    "pscc-ilnd": {
      shortName: "Inguinal node dissection (mobile nodes)",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "Standard treatment for confirmed mobile groin node metastases after biopsy and staging scans, with preoperative chemotherapy as an alternative for selected bulky mobile or bilateral nodes.",
        claims: ["pscc-mobile", "pscc-bulky-mobile"],
      },
      detailNarrative: {
        text: "Once biopsy confirms cancer in mobile inguinal nodes, therapeutic groin node dissection is the standard surgical pathway, while bulky mobile or bilateral disease warrants discussing neoadjuvant chemotherapy first.",
        claims: ["pscc-mobile", "pscc-bulky-mobile"],
      },
    },
    "pscc-neoadjuvant-tip": {
      shortName: "Neoadjuvant TIP before possible surgery",
      studyLabel: "Pagliaro Phase 2 (TIP)",
      comparisonLabel: "Single-arm phase 2 (no control arm)",
      cardSummary: {
        text: "Favoured by guidelines for fixed or pelvic nodes (and an option for bulky mobile/bilateral nodes); in the 30-patient TIP study, 50% responded, 10% achieved complete pathologic response, and median OS was 17.1 months.",
        claims: ["pscc-fixed", "pscc-bulky-mobile", "pscc-tip-response", "pscc-tip-pcr", "pscc-tip-os"],
      },
      detailNarrative: {
        text: "In non-metastatic nodal disease (Pagliaro et al.), 15 of 30 patients responded to paclitaxel, ifosfamide, and cisplatin and 22 proceeded to consolidative surgery, with no upfront-surgery comparison arm.",
        claims: ["pscc-tip-response", "pscc-consolidate", "pscc-tip-pcr", "pscc-tip-os", "pscc-tip-toxicity"],
      },
      watchFor: {
        text: "Severe neutropenia occurred during treatment (counted by course rather than per patient), and no randomized control group compared TIP against upfront surgery.",
        claims: ["pscc-tip-toxicity", "pscc-tip-os"],
      },
    },
    "pscc-metastatic-tip": {
      shortName: "TIP chemotherapy (distant metastases)",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "A guideline platinum combination used for distant metastatic penile cancer where direct comparative evidence is limited; kidney function and neuropathy can limit eligibility.",
        claims: ["pscc-palliative-tip"],
      },
      detailNarrative: {
        text: "Paclitaxel, ifosfamide, and cisplatin is commonly considered for fit patients with untreated metastatic penile cancer, recognizing limited randomized evidence in distant spread and renal or neurotoxicity constraints.",
        claims: ["pscc-palliative-tip"],
      },
    },
    "pscc-pf": {
      shortName: "Cisplatin + fluorouracil (PF)",
      studyLabel: "Retrospective cohort",
      comparisonLabel: "Retrospective records (no control arm)",
      cardSummary: {
        text: "Retrospective records reported a 32% partial response rate without a comparator group, with severe neutropenia affecting 20%.",
        claims: ["pscc-pf-response", "pscc-pf-toxicity"],
      },
      detailNarrative: {
        text: "Cisplatin plus fluorouracil has retrospective response evidence for metastatic penile cancer without a randomized comparison group and carries a 20% risk of severe neutropenia.",
        claims: ["pscc-pf-response", "pscc-pf-toxicity"],
      },
    },
    "pscc-hercules": {
      shortName: "Pembrolizumab + 5-FU + platinum (HERCULES)",
      studyLabel: "HERCULES Phase 2",
      comparisonLabel: "Single-arm (no chemo-only control)",
      cardSummary: {
        text: "Single-arm phase 2 study showed a 39.4% objective response rate, median PFS of 5.4 months, and median OS of 9.6 months, with grade 3–4 treatment-related events in 51.4%.",
        claims: ["pscc-hercules-response", "pscc-hercules-pfs", "pscc-hercules-os", "pscc-hercules-toxicity"],
      },
      detailNarrative: {
        text: "HERCULES combined pembrolizumab with fluorouracil and cisplatin or carboplatin in untreated unresectable or metastatic disease, but without a chemotherapy-only control arm it cannot isolate what pembrolizumab added.",
        claims: ["pscc-hercules-response", "pscc-hercules-pfs", "pscc-hercules-os", "pscc-hercules-toxicity"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events affected 51.4% of all treated participants.",
        claims: ["pscc-hercules-toxicity"],
      },
    },
    "pscc-orpheus": {
      shortName: "Retifanlimab (ORPHEUS study)",
      studyLabel: "ORPHEUS Phase 2",
      comparisonLabel: "Single-arm (no control arm)",
      cardSummary: {
        text: "In checkpoint-naive unresectable or metastatic penile cancer, 16.7% had a partial response to retifanlimab in a small single-arm study.",
        claims: ["pscc-orpheus-response"],
      },
      detailNarrative: {
        text: "ORPHEUS provides early single-arm checkpoint-inhibitor response data (16.7% partial response) in patients without prior checkpoint therapy, with no control group.",
        claims: ["pscc-orpheus-response"],
      },
    },
    "pscc-pericles": {
      shortName: "Atezolizumab ± radiotherapy (PERICLES)",
      studyLabel: "PERICLES Phase 2",
      comparisonLabel: "Single-arm (missed primary endpoint)",
      cardSummary: {
        text: "Produced a 16.7% response rate and 12.5% one-year progression-free survival, missing its primary endpoint; radiotherapy was non-randomly selected.",
        claims: ["pscc-pericles-response", "pscc-pericles-pfs"],
      },
      detailNarrative: {
        text: "PERICLES tested atezolizumab with or without clinician-selected radiotherapy in advanced penile cancer and missed its primary progression-free survival goal.",
        claims: ["pscc-pericles-response", "pscc-pericles-pfs"],
      },
    },
    "pscc-research": {
      shortName: "Clinical trials after platinum progression",
      studyLabel: "EAU–ASCO guideline",
      comparisonLabel: "Guideline pathway",
      cardSummary: {
        text: "EAU–ASCO guidelines recommend discussing clinical trials—including multi-tumour basket studies—when penile cancer progresses on platinum therapy.",
        claims: ["pscc-trial"],
      },
      detailNarrative: {
        text: "Because no standard randomized second-line regimen is established after platinum failure in penile cancer, specialist referral for clinical trials is prioritized.",
        claims: ["pscc-trial"],
      },
    },
    "pscc-pembro-msi": {
      shortName: "Pembrolizumab for MSI-H / dMMR",
      studyLabel: "ESMO guideline & rare-tumour cohort",
      comparisonLabel: "Tumour-agnostic single-arm evidence",
      cardSummary: {
        text: "ESMO discusses tumour-agnostic pembrolizumab for unresectable or metastatic MSI-H/dMMR tumours; one reported MSI-H penile cancer patient achieved a durable response remaining disease-free at 38.7 months.",
        claims: ["pscc-msi", "pscc-basket"],
      },
      detailNarrative: {
        text: "Tumour-agnostic pembrolizumab depends on confirmed MSI-H or mismatch repair deficiency testing and local access criteria, recognizing that an individual case report cannot predict personal response probability.",
        claims: ["pscc-msi", "pscc-basket"],
      },
    },
    "pscc-pembro-tmb": {
      shortName: "Pembrolizumab for TMB-high disease",
      studyLabel: "EAU–ASCO / tumour-agnostic guidance",
      comparisonLabel: "Guideline biomarker pathway",
      cardSummary: {
        text: "Guidelines discuss tumour-agnostic pembrolizumab or clinical trials for high tumour mutational burden, while noting pan-tumour evidence cannot give a penile-cancer-specific response rate.",
        claims: ["pscc-tmb"],
      },
      detailNarrative: {
        text: "When molecular profiling identifies high tumour mutational burden after platinum therapy, ask about local access to pembrolizumab and relevant clinical trials.",
        claims: ["pscc-tmb"],
      },
    },
  },
  visitPrompt: "“At my tumour depth and groin-node stage, is organ preservation or specialist sentinel node biopsy feasible—and if disease is advanced, have we checked MSI/dMMR, TMB, and open clinical trials?”",
  reviewedOn: "2026-12-20",
};
