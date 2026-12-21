import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Gastric and Gastro-Oesophageal Junction Adenocarcinoma.
 * Covers perioperative FLOT ± durvalumab and first-line biomarker-guided systemic options (HER2, PD-L1 CPS, CLDN18.2).
 */
export const report: DecisionReportNarrative = {
  decisionId: "gastric-gej-treatment-decision",
  questionTitle: "Which perioperative or first-line regimen fits gastric or gastro-oesophageal junction adenocarcinoma?",
  lede: {
    text: "In resectable locally advanced gastric or junction adenocarcinoma, MATTERHORN directly tested adding durvalumab to perioperative FLOT; in advanced first-line disease, treatment splits by HER2, PD-L1 combined positive score, and CLDN18.2 status, with separate placebo- or chemotherapy-controlled trials for each targeted or immune addition.",
    claims: ["gge-mh-os", "gge-cm-os", "gge-spot-os", "gge-k811-os"],
  },
  optionGroups: [
    {
      id: "perioperative-resectable",
      label: "Resectable locally advanced disease (perioperative)",
      summary: "Direct randomized comparison of adding durvalumab to perioperative FLOT versus FLOT alone, with MSI-high uncertainty.",
      options: ["gge-durvalumab", "gge-flot"],
    },
    {
      id: "first-line-her2-negative",
      label: "First-line advanced HER2-negative disease (PD-L1 & CLDN18.2)",
      summary: "Checkpoint inhibitors (nivolumab or pembrolizumab) guided by PD-L1 CPS, and zolbetuximab for CLDN18.2-positive tumours.",
      options: ["gge-nivolumab", "gge-pembrolizumab", "gge-zolbetuximab"],
    },
    {
      id: "first-line-her2-positive",
      label: "First-line advanced HER2-positive disease",
      summary: "Trastuzumab plus chemotherapy, with pembrolizumab added when PD-L1 CPS is 1 or higher.",
      options: ["gge-trastuzumab-pembrolizumab", "gge-trastuzumab"],
    },
  ],
  comparabilityHeadline: "MATTERHORN directly compares durvalumab plus FLOT against FLOT alone; first-line HER2-negative immune and CLDN18.2 regimens were never compared head to head.",
  comparabilityNarrative: {
    text: "In resectable disease, MATTERHORN randomized durvalumab plus perioperative FLOT directly against placebo plus FLOT (event-free survival HR 0.71; overall survival HR 0.78), whereas KEYNOTE-585 with pembrolizumab and a cisplatin doublet missed its thresholds. In advanced HER2-negative disease, CheckMate 649, KEYNOTE-859, SPOTLIGHT, and GLOW each tested an antibody against chemotherapy alone, so no randomized trial compares zolbetuximab directly against nivolumab or pembrolizumab when both PD-L1 and CLDN18.2 are positive.",
    claims: [
      "gge-mh-efs",
      "gge-mh-os",
      "gge-k585-efs",
      "gge-k585-os",
      "gge-overlap",
      "gge-no-zol-vs-cm",
      "gge-no-zol-vs-k859",
    ],
  },
  options: {
    "gge-durvalumab": {
      shortName: "Durvalumab + perioperative FLOT",
      studyLabel: "MATTERHORN",
      comparisonLabel: "Head-to-head vs Perioperative FLOT",
      cardSummary: {
        text: "Improved event-free survival (HR 0.71) and overall survival (HR 0.78) over placebo plus perioperative FLOT, with grade 3–4 adverse events in 71.6% vs 71.2%.",
        claims: ["gge-mh-efs", "gge-mh-os", "gge-mh-ae"],
      },
      detailNarrative: {
        text: "MATTERHORN established both event-free survival and final overall survival gains for adding durvalumab before and after surgery alongside FLOT. Results are not interchangeable with KEYNOTE-585 (where pembrolizumab plus a cisplatin doublet missed its EFS threshold and showed no clear survival gain, HR 0.86), and the role of perioperative chemotherapy in MSI-high disease remains uncertain.",
        claims: ["gge-mh-efs", "gge-mh-os", "gge-k585-efs", "gge-k585-os", "gge-msi-os"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 71.6% with durvalumab and 71.2% with placebo alongside FLOT, and chemotherapy benefit in MSI-high tumours is uncertain (HR 1.50).",
        claims: ["gge-mh-ae", "gge-msi-os"],
      },
    },
    "gge-flot": {
      shortName: "Perioperative FLOT alone",
      studyLabel: "FLOT4 & MATTERHORN",
      comparisonLabel: "Head-to-head vs Durvalumab + FLOT",
      cardSummary: {
        text: "Improved median survival over ECF/ECX (50 vs 35 months, HR 0.77), though adding durvalumab further improved overall survival in MATTERHORN (HR 0.78).",
        claims: ["gge-flot-os", "gge-mh-os"],
      },
      detailNarrative: {
        text: "Perioperative FLOT became the chemotherapy backbone after outperforming epirubicin-based triplets in FLOT4, and remains relevant when checkpoint immunotherapy is unsuitable; for MSI-high tumours, the benefit of adding chemotherapy to surgery remains uncertain.",
        claims: ["gge-flot-os", "gge-mh-os", "gge-msi-os"],
      },
    },
    "gge-nivolumab": {
      shortName: "Nivolumab + FOLFOX or CAPOX",
      studyLabel: "CheckMate 649",
      comparisonLabel: "vs Chemotherapy alone",
      cardSummary: {
        text: "Improved five-year survival in PD-L1 CPS ≥5 (16% vs 6%, HR 0.71) and four-year survival in CPS ≥1 (HR 0.75); EU and NICE restrict use to CPS ≥5 while the US label allows CPS ≥1.",
        claims: ["gge-cm-os", "gge-cm-one-os", "gge-us-label-nivolumab", "gge-eu-label-nivolumab", "gge-nice-ta857"],
      },
      detailNarrative: {
        text: "CheckMate 649 improved survival and progression-free survival (HR 0.71 at five years) in the primary PD-L1 CPS ≥5 population, with a statistically significant interaction across the CPS 5 cutoff (P = 0.0107) and no clear benefit below CPS 1. When tumours are also CLDN18.2-positive, no randomized trial compares nivolumab directly against zolbetuximab.",
        claims: [
          "gge-cm-os",
          "gge-cm-pfs",
          "gge-cm-os-interaction-5-claim",
          "gge-cm-cps0-label",
          "gge-no-zol-vs-cm",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related events occurred in 60% with nivolumab plus chemotherapy versus 45% with chemotherapy alone.",
        claims: ["gge-cm-ae"],
      },
    },
    "gge-pembrolizumab": {
      shortName: "Pembrolizumab + chemotherapy (HER2-)",
      studyLabel: "KEYNOTE-859",
      comparisonLabel: "vs Placebo + chemotherapy",
      cardSummary: {
        text: "Prolonged survival overall (median 12.9 vs 11.5 months, HR 0.78), in PD-L1 CPS ≥1 (HR 0.74), and in CPS ≥10 (15.8 vs 11.8 months, HR 0.64), with both US and EU labels covering CPS ≥1.",
        claims: [
          "gge-k859-os",
          "gge-k859-one-os",
          "gge-k859-high-os",
          "gge-us-label-pembrolizumab",
          "gge-eu-label-pembrolizumab",
        ],
      },
      detailNarrative: {
        text: "In HER2-negative advanced gastric or junction adenocarcinoma, KEYNOTE-859 demonstrated survival gains that increased with PD-L1 expression, while exploratory analysis below CPS 1 included no difference. No randomized trial directly compares pembrolizumab against zolbetuximab in dual-positive tumours.",
        claims: ["gge-k859-os", "gge-k859-one-os", "gge-k859-cps0-label", "gge-no-zol-vs-k859"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related events occurred in 58.3% with pembrolizumab plus chemotherapy versus 49.3% with placebo plus chemotherapy.",
        claims: ["gge-k859-ae"],
      },
    },
    "gge-zolbetuximab": {
      shortName: "Zolbetuximab + mFOLFOX6 or CAPOX",
      studyLabel: "SPOTLIGHT & GLOW",
      comparisonLabel: "vs Placebo + chemotherapy",
      cardSummary: {
        text: "In CLDN18.2-positive, HER2-negative disease, prolonged survival with both mFOLFOX6 (SPOTLIGHT HR 0.784) and CAPOX (GLOW HR 0.763), with nausea in 76.0% and vomiting in 66.8%.",
        claims: ["gge-spot-os", "gge-glow-os", "gge-zol-ae"],
      },
      detailNarrative: {
        text: "Two phase 3 trials confirmed both progression-free survival (SPOTLIGHT HR 0.75; GLOW median 8.21 vs 6.80 months, HR 0.687) and overall survival benefits for adding zolbetuximab to oxaliplatin-based chemotherapy in CLDN18.2-positive disease. No randomized trial directly compares zolbetuximab against nivolumab or pembrolizumab when PD-L1 is also positive.",
        claims: ["gge-spot-os", "gge-glow-os", "gge-spot-pfs", "gge-glow-pfs", "gge-no-zol-vs-cm", "gge-no-zol-vs-k859"],
      },
      watchFor: {
        text: "Nausea (76.0% vs 56.2%) and vomiting (66.8% vs 34.2%) were substantially higher with zolbetuximab than placebo alongside chemotherapy.",
        claims: ["gge-zol-ae"],
      },
    },
    "gge-trastuzumab": {
      shortName: "Trastuzumab + chemotherapy (HER2+)",
      studyLabel: "ToGA & KEYNOTE-811 (CPS <1)",
      comparisonLabel: "vs Chemotherapy alone",
      cardSummary: {
        text: "Extended median survival in HER2-positive disease (13.8 vs 11.1 months, HR 0.74 in ToGA); when PD-L1 CPS is below 1, adding pembrolizumab showed no clear survival gain (HR 1.10).",
        claims: ["gge-toga-os", "gge-k811-low-os"],
      },
      detailNarrative: {
        text: "ToGA established trastuzumab plus platinum-fluoropyrimidine chemotherapy as the backbone for HER2-positive advanced disease (post hoc high-expression HR 0.65). When PD-L1 CPS is below 1, KEYNOTE-811 showed no clear survival advantage from adding pembrolizumab, whereas CPS ≥1 favoured adding pembrolizumab.",
        claims: ["gge-toga-os", "gge-toga-high-os", "gge-k811-low-os", "gge-k811-one-os"],
      },
    },
    "gge-trastuzumab-pembrolizumab": {
      shortName: "Pembrolizumab + trastuzumab + chemo",
      studyLabel: "KEYNOTE-811",
      comparisonLabel: "vs Placebo + trastuzumab + chemo",
      cardSummary: {
        text: "For HER2-positive disease with PD-L1 CPS ≥1, delayed progression (HR 0.72) and favoured survival (HR 0.79; global cohort 20.0 vs 16.8 months, HR 0.80).",
        claims: ["gge-k811-os", "gge-k811-one-os", "gge-k811-one-pfs"],
      },
      detailNarrative: {
        text: "KEYNOTE-811 demonstrated longer overall survival in the global cohort and favoured adding pembrolizumab to trastuzumab plus chemotherapy in PD-L1 CPS ≥1 disease on both progression-free and overall survival, with no clear survival benefit when CPS was below 1.",
        claims: ["gge-k811-os", "gge-k811-one-os", "gge-k811-one-pfs", "gge-k811-low-os"],
      },
      watchFor: {
        text: "Grade 3 or worse treatment-related adverse events occurred in 58% with pembrolizumab versus 51% with placebo alongside trastuzumab and chemotherapy.",
        claims: ["gge-k811-ae"],
      },
    },
  },
  visitPrompt: "“What are my exact MSI/MMR, HER2, PD-L1 CPS, and CLDN18.2 results—and if my tumour is resectable or positive for both PD-L1 and CLDN18.2, how do we choose between these regimens?”",
  reviewedOn: "2026-12-20",
};
