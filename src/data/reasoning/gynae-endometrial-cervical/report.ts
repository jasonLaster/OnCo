import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Advanced or Recurrent Endometrial Cancer.
 * Covers first-line chemo-immunotherapy (RUBY, NRG-GY018, DUO-E) stratified by MMR status and post-platinum options.
 */
export const gynEndometrialReport: DecisionReportNarrative = {
  decisionId: "gyn-endometrial-decision",
  questionTitle: "Which immunotherapy combination fits advanced or recurrent endometrial cancer by MMR status and treatment history?",
  lede: {
    text: "In advanced or recurrent endometrial cancer, mismatch repair status (dMMR vs pMMR) and prior platinum exposure shape both the size of trial benefit and regulatory access—with RUBY, NRG-GY018, and DUO-E all showing strong progression delays in dMMR disease and more nuanced, trial-specific results in pMMR disease.",
    claims: [
      "gyn-ruby-d-pfs",
      "gyn-gy018-d-pfs",
      "gyn-ruby-p-os",
      "gyn-duo-ola-p-pfs",
      "gyn-k775-p-os",
    ],
  },
  optionGroups: [
    {
      id: "first-line-dmmr",
      label: "First-line mismatch repair deficient (dMMR / MSI-H)",
      summary: "Dostarlimab, pembrolizumab, or durvalumab (with or without maintenance olaparib) added to carboplatin and paclitaxel.",
      options: [
        "gyn-ruby-d",
        "gyn-gy018-d",
        "gyn-duo-d",
        "gyn-ola-d",
      ],
    },
    {
      id: "first-line-pmmr",
      label: "First-line mismatch repair proficient (pMMR / MSS)",
      summary: "Chemo-immunotherapy options from RUBY, NRG-GY018, and DUO-E (including durvalumab plus olaparib maintenance) where survival maturity and labels diverge.",
      options: [
        "gyn-ruby-p",
        "gyn-gy018-p",
        "gyn-duo-p",
        "gyn-ola-p",
      ],
    },
    {
      id: "after-prior-platinum",
      label: "After progression on prior platinum chemotherapy",
      summary: "Lenvatinib plus pembrolizumab for pMMR disease (KEYNOTE-775) and single-agent dostarlimab for dMMR disease.",
      options: [
        "gyn-lenvatinib-pembrolizumab",
        "gyn-dostarlimab-later",
      ],
    },
  ],
  comparabilityHeadline: "No randomized trial compares first-line dostarlimab, pembrolizumab, and durvalumab regimens against one another; each was tested only against chemotherapy control.",
  comparabilityNarrative: {
    text: "RUBY, NRG-GY018, and DUO-E each added a checkpoint inhibitor to carboplatin and paclitaxel against a chemotherapy-based control arm, with no head-to-head trial between them. Overall survival maturity also differs: RUBY reported an interim overall survival benefit across the full trial (HR 0.69) and in dMMR (HR 0.32) but remained uncertain in pMMR (HR 0.79), whereas mature overall survival results are still pending for NRG-GY018 and DUO-E.",
    claims: [
      "gyn-no-head-to-head",
      "gyn-ruby-os",
      "gyn-ruby-d-os",
      "gyn-ruby-p-os",
      "gyn-gy018-os-pending",
      "gyn-duo-os-pending",
    ],
  },
  options: {
    "gyn-ruby-d": {
      shortName: "Dostarlimab + carboplatin/paclitaxel (dMMR)",
      studyLabel: "RUBY Part 1",
      comparisonLabel: "vs Chemotherapy + placebo",
      cardSummary: {
        text: "Raised 24-month PFS to 61.4% vs 15.7% (HR 0.28) and improved interim OS (HR 0.32 in dMMR; HR 0.69 overall); US and EU labels allow first-line use, with more severe adverse events than chemotherapy alone.",
        claims: ["gyn-ruby-d-pfs", "gyn-ruby-d-os", "gyn-ruby-os", "gyn-us-label-first-line", "gyn-ruby-pfs"],
      },
      detailNarrative: {
        text: "In RUBY Part 1, adding dostarlimab to carboplatin and paclitaxel substantially delayed progression in dMMR/MSI-H disease (24-month PFS 61.4% vs 15.7%, HR 0.28) and showed an interim survival signal (HR 0.32), with US and EU first-line authorisation. No head-to-head trial compares it with pembrolizumab or durvalumab.",
        claims: [
          "gyn-ruby-d-pfs",
          "gyn-ruby-d-os",
          "gyn-ruby-os",
          "gyn-us-label-first-line",
          "gyn-eu-label-first-line",
          "gyn-no-head-to-head",
        ],
      },
      watchFor: {
        text: "Across RUBY Part 1, progression delay came with more severe and serious adverse events than chemotherapy plus placebo.",
        claims: ["gyn-ruby-pfs"],
      },
    },
    "gyn-gy018-d": {
      shortName: "Pembrolizumab + carboplatin/paclitaxel (dMMR)",
      studyLabel: "NRG-GY018",
      comparisonLabel: "vs Chemotherapy + placebo",
      cardSummary: {
        text: "Increased 12-month PFS in the dMMR cohort to 74% vs 38% (HR 0.30) with US and EU first-line approval, though mature overall survival has not yet been reported.",
        claims: ["gyn-gy018-d-pfs", "gyn-us-label-first-line", "gyn-eu-label-first-line", "gyn-gy018-os-pending"],
      },
      detailNarrative: {
        text: "NRG-GY018 demonstrated a large progression-free survival gain in the dedicated dMMR cohort (12-month PFS 74% vs 38%, HR 0.30). Overall survival remains immature and no head-to-head trial compares pembrolizumab with dostarlimab or durvalumab.",
        claims: ["gyn-gy018-d-pfs", "gyn-gy018-os-pending", "gyn-no-head-to-head"],
      },
    },
    "gyn-duo-d": {
      shortName: "Durvalumab + chemo -> durvalumab (dMMR)",
      studyLabel: "DUO-E",
      comparisonLabel: "vs Chemotherapy + placebo",
      cardSummary: {
        text: "Improved overall PFS (HR 0.71) and exploratory dMMR PFS (hazard ratio 0.42) with US and EU dMMR authorisation, while interim overall survival (HR 0.77 at 28% maturity) crossed no difference.",
        claims: ["gyn-duo-pfs", "gyn-duo-d-pfs", "gyn-duo-os", "gyn-us-label-duo", "gyn-eu-label-duo"],
      },
      detailNarrative: {
        text: "DUO-E showed progression-free survival gains overall and in exploratory dMMR analyses (hazard ratio 0.42), supporting US and EU approval for dMMR disease. Mature overall survival is still pending.",
        claims: ["gyn-duo-pfs", "gyn-duo-d-pfs", "gyn-duo-os", "gyn-duo-os-pending", "gyn-no-head-to-head"],
      },
    },
    "gyn-ola-d": {
      shortName: "Durvalumab + chemo -> durvalumab + olaparib (dMMR)",
      studyLabel: "DUO-E",
      comparisonLabel: "vs Chemotherapy + placebo (off-label dMMR)",
      cardSummary: {
        text: "Showed overall PFS (HR 0.55), exploratory dMMR PFS (HR 0.41), and interim OS (HR 0.59) gains over control, but neither the US nor EU label authorises maintenance olaparib in dMMR disease.",
        claims: ["gyn-duo-ola-pfs", "gyn-duo-ola-d-pfs", "gyn-duo-ola-os", "gyn-us-label-duo", "gyn-eu-label-duo"],
      },
      detailNarrative: {
        text: "In DUO-E, adding maintenance olaparib to durvalumab yielded an exploratory dMMR PFS hazard ratio of 0.41—similar to durvalumab alone (hazard ratio 0.42)—and neither US nor EU authorisations cover adding olaparib in the dMMR group.",
        claims: ["gyn-duo-ola-d-pfs", "gyn-duo-d-pfs", "gyn-us-label-duo", "gyn-eu-label-duo", "gyn-duo-os-pending"],
      },
      watchFor: {
        text: "Both US and EU labels restrict dMMR durvalumab maintenance to durvalumab alone without olaparib, and mature OS is pending.",
        claims: ["gyn-us-label-duo", "gyn-eu-label-duo", "gyn-duo-os-pending"],
      },
    },
    "gyn-ruby-p": {
      shortName: "Dostarlimab + carboplatin/paclitaxel (pMMR)",
      studyLabel: "RUBY Part 1",
      comparisonLabel: "vs Chemotherapy + placebo",
      cardSummary: {
        text: "Approved in the US and EU without an MMR restriction based on full-trial OS (HR 0.69), but the pMMR survival benefit remains uncertain (HR 0.79) and the US label notes a smaller pMMR progression delay.",
        claims: ["gyn-ruby-os", "gyn-ruby-p-os", "gyn-ruby-p-label", "gyn-us-label-first-line", "gyn-eu-label-first-line"],
      },
      detailNarrative: {
        text: "While RUBY Part 1 improved overall survival in the all-comer trial (HR 0.69), the pMMR/MSS subgroup survival interval included no effect (HR 0.79) and the strong dMMR survival result (HR 0.32) cannot establish benefit in pMMR tumours.",
        claims: ["gyn-ruby-os", "gyn-ruby-p-os", "gyn-ruby-d-os", "gyn-ruby-p-label", "gyn-no-head-to-head"],
      },
      watchFor: {
        text: "In pMMR/MSS disease, both progression and survival confidence intervals in the US label reach or cross no difference.",
        claims: ["gyn-ruby-p-label", "gyn-ruby-p-os"],
      },
    },
    "gyn-gy018-p": {
      shortName: "Pembrolizumab + carboplatin/paclitaxel (pMMR)",
      studyLabel: "NRG-GY018",
      comparisonLabel: "vs Chemotherapy + placebo",
      cardSummary: {
        text: "Extended median PFS in the dedicated pMMR cohort from 8.7 to 13.1 months (HR 0.54) with US and EU approval, while mature overall survival is still pending.",
        claims: ["gyn-gy018-p-pfs", "gyn-us-label-first-line", "gyn-eu-label-first-line", "gyn-gy018-os-pending"],
      },
      detailNarrative: {
        text: "NRG-GY018 evaluated pMMR disease in its own primary cohort, showing longer progression-free survival with pembrolizumab plus chemotherapy (13.1 vs 8.7 months, HR 0.54), though mature overall survival has not yet been reported.",
        claims: ["gyn-gy018-p-pfs", "gyn-gy018-os-pending", "gyn-no-head-to-head"],
      },
    },
    "gyn-duo-p": {
      shortName: "Durvalumab + chemo -> durvalumab (pMMR)",
      studyLabel: "DUO-E",
      comparisonLabel: "vs Chemotherapy + placebo (not labelled pMMR)",
      cardSummary: {
        text: "Showed overall PFS benefit (HR 0.71) and exploratory pMMR PFS HR 0.77 with immature OS (HR 0.77), but neither the US nor EU label authorises durvalumab-alone maintenance in pMMR disease.",
        claims: ["gyn-duo-pfs", "gyn-duo-p-pfs", "gyn-duo-os", "gyn-us-label-duo", "gyn-eu-label-duo"],
      },
      detailNarrative: {
        text: "In DUO-E's exploratory pMMR analysis, durvalumab without olaparib had a modest PFS hazard ratio (0.77), and both US and EU authorisations exclude durvalumab-only maintenance for pMMR disease.",
        claims: ["gyn-duo-p-pfs", "gyn-us-label-duo", "gyn-eu-label-duo", "gyn-duo-os-pending"],
      },
      watchFor: {
        text: "Not authorised by the US FDA or EU for pMMR maintenance without olaparib; mature OS is pending.",
        claims: ["gyn-us-label-duo", "gyn-eu-label-duo", "gyn-duo-os-pending"],
      },
    },
    "gyn-ola-p": {
      shortName: "Durvalumab + chemo -> durvalumab + olaparib (pMMR)",
      studyLabel: "DUO-E",
      comparisonLabel: "vs Chemotherapy + placebo (EU labelled)",
      cardSummary: {
        text: "Improved overall PFS (HR 0.55), exploratory pMMR PFS (HR 0.57), and interim OS (HR 0.59) versus control; authorised in the EU for pMMR disease, whereas the US label covers durvalumab only in dMMR without olaparib.",
        claims: ["gyn-duo-ola-pfs", "gyn-duo-ola-p-pfs", "gyn-duo-ola-os", "gyn-eu-label-duo", "gyn-us-label-duo"],
      },
      detailNarrative: {
        text: "In DUO-E, adding maintenance olaparib to durvalumab yielded an exploratory pMMR PFS HR of 0.57 and an early interim OS HR of 0.59 overall. EU authorisation covers this combination for pMMR disease, while the US label does not and mature OS is still awaited.",
        claims: [
          "gyn-duo-ola-pfs",
          "gyn-duo-ola-p-pfs",
          "gyn-duo-ola-os",
          "gyn-eu-label-duo",
          "gyn-us-label-duo",
          "gyn-duo-os-pending",
        ],
      },
      watchFor: {
        text: "Not covered on the US durvalumab label, and mature overall survival from DUO-E is not yet reported.",
        claims: ["gyn-us-label-duo", "gyn-duo-os-pending"],
      },
    },
    "gyn-lenvatinib-pembrolizumab": {
      shortName: "Lenvatinib + pembrolizumab (post-platinum pMMR)",
      studyLabel: "KEYNOTE-775",
      comparisonLabel: "vs Chemotherapy (doxorubicin/paclitaxel)",
      cardSummary: {
        text: "Extended final OS (HR 0.70 in pMMR; HR 0.65 overall) and PFS (HR 0.60 in pMMR) over chemotherapy after platinum, with high grade 3+ toxicity (88.9% vs 72.7%).",
        claims: ["gyn-k775-p-os", "gyn-k775-os", "gyn-k775-p-pfs", "gyn-k775-safety"],
      },
      detailNarrative: {
        text: "For pMMR endometrial cancer progressing after platinum chemotherapy without prior PD-1/PD-L1 or VEGF therapy, KEYNOTE-775 proved both progression-free and overall survival gains over chemotherapy, supported by US (pMMR) and EU authorisations.",
        claims: ["gyn-k775-p-os", "gyn-k775-p-pfs", "gyn-us-label-k775", "gyn-eu-label-k775"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 88.9% on lenvatinib plus pembrolizumab versus 72.7% on chemotherapy.",
        claims: ["gyn-k775-safety"],
      },
    },
    "gyn-dostarlimab-later": {
      shortName: "Dostarlimab alone (post-platinum dMMR)",
      studyLabel: "US & EU regulatory labels",
      comparisonLabel: "Labelled post-platinum pathway",
      cardSummary: {
        text: "Authorised by both US and EU labels as single-agent immunotherapy after platinum progression in dMMR advanced or recurrent endometrial cancer without prior checkpoint exposure.",
        claims: ["gyn-label-dmmr-later"],
      },
      detailNarrative: {
        text: "For patients with mismatch repair deficient disease who have progressed on or after platinum chemotherapy without prior PD-1/PD-L1 blockade, US and EU labels allow single-agent dostarlimab.",
        claims: ["gyn-label-dmmr-later"],
      },
    },
  },
  visitPrompt: "“Given my tumour's mismatch repair status (dMMR vs pMMR) and any prior adjuvant or platinum therapy, which immunotherapy regimen is authorised here and how mature is its survival evidence?”",
  reviewedOn: "2026-12-20",
};

/**
 * Authored Decision Report Narrative for Cervical Cancer.
 * Covers high-risk locally advanced chemoradiotherapy intensification (KEYNOTE-A18 and INTERLACE) and first-line recurrent/metastatic PD-L1+ KEYNOTE-826.
 */
export const gynCervicalReport: DecisionReportNarrative = {
  decisionId: "gyn-cervical-decision",
  questionTitle: "How do induction chemotherapy and pembrolizumab fit locally advanced or metastatic cervical cancer?",
  lede: {
    text: "Two separate randomized strategies have extended survival when added to definitive cisplatin chemoradiotherapy in locally advanced cervical cancer—pembrolizumab during and after chemoradiotherapy (KEYNOTE-A18) and weekly induction carboplatin-paclitaxel before chemoradiotherapy (INTERLACE)—while pembrolizumab with platinum-paclitaxel extends survival in first-line PD-L1-positive metastatic or recurrent disease (KEYNOTE-826).",
    claims: [
      "gyn-a18-os",
      "gyn-interlace-os",
      "gyn-k826-positive-os",
    ],
  },
  optionGroups: [
    {
      id: "locally-advanced-definitive",
      label: "Locally advanced cervical cancer (definitive chemoradiotherapy)",
      summary: "Adding pembrolizumab during and after chemoradiotherapy (KEYNOTE-A18) or weekly induction chemotherapy before chemoradiotherapy (INTERLACE).",
      options: ["gyn-a18", "gyn-interlace"],
    },
    {
      id: "recurrent-metastatic-first-line",
      label: "Recurrent or metastatic PD-L1-positive first-line",
      summary: "Adding pembrolizumab to paclitaxel and platinum chemotherapy, with or without bevacizumab (KEYNOTE-826).",
      options: ["gyn-cervical-pembrolizumab"],
    },
  ],
  comparabilityHeadline: "No randomized trial compares KEYNOTE-A18 pembrolizumab directly against INTERLACE induction chemotherapy; the trials used different FIGO staging editions and eligibility groups.",
  comparabilityNarrative: {
    text: "In locally advanced disease, KEYNOTE-A18 and INTERLACE each compared their addition against cisplatin chemoradiotherapy alone rather than against each other, and they enrolled overlapping but distinct staging definitions (FIGO 2014 vs FIGO 2008). KEYNOTE-826 studied a separate clinical setting altogether—first-line persistent, recurrent, or metastatic cervical cancer when cure is no longer possible.",
    claims: [
      "gyn-a18-os",
      "gyn-label-a18-stage",
      "gyn-interlace-os",
      "gyn-k826-positive-os",
    ],
  },
  options: {
    "gyn-a18": {
      shortName: "Pembrolizumab + chemoradiotherapy",
      studyLabel: "KEYNOTE-A18",
      comparisonLabel: "vs Chemoradiotherapy + placebo",
      cardSummary: {
        text: "Improved PFS (HR 0.70) and 36-month interim OS (82.6% vs 74.8%, HR 0.67) in high-risk locally advanced disease, with more grade 3+ events (78% vs 70%) and US/EU approval limited to FIGO 2014 stage III–IVA.",
        claims: ["gyn-a18-pfs", "gyn-a18-os", "gyn-a18-safety", "gyn-label-a18-stage"],
      },
      detailNarrative: {
        text: "KEYNOTE-A18 added pembrolizumab during and after definitive cisplatin chemoradiotherapy for high-risk locally advanced cervical cancer, extending PFS (HR 0.70) and 36-month survival (82.6% vs 74.8%, HR 0.67). Note that US and EU authorisations cover FIGO 2014 stages III to IVA only, narrower than the full enrolled trial population.",
        claims: ["gyn-a18-pfs", "gyn-a18-os", "gyn-label-a18-stage"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 78% with pembrolizumab versus 70% with placebo alongside chemoradiotherapy, and stage III–IVA labelling excludes node-positive stage IB2–IIB.",
        claims: ["gyn-a18-safety", "gyn-label-a18-stage"],
      },
    },
    "gyn-interlace": {
      shortName: "Induction chemo -> chemoradiotherapy",
      studyLabel: "INTERLACE",
      comparisonLabel: "vs Chemoradiotherapy alone",
      cardSummary: {
        text: "Weekly induction carboplatin and paclitaxel before cisplatin chemoradiotherapy improved 5-year PFS (72% vs 64%, HR 0.65) and 5-year OS (80% vs 72%, HR 0.60), with grade 3+ adverse events in 59% vs 48%.",
        claims: ["gyn-interlace-pfs", "gyn-interlace-os", "gyn-interlace-safety"],
      },
      detailNarrative: {
        text: "In INTERLACE, short-course weekly induction carboplatin and paclitaxel followed by standard cisplatin chemoradiotherapy achieved durable 5-year progression-free (72% vs 64%) and overall survival (80% vs 72%, HR 0.60) improvements over chemoradiotherapy alone.",
        claims: ["gyn-interlace-pfs", "gyn-interlace-os"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 59% with induction chemotherapy versus 48% with chemoradiotherapy alone.",
        claims: ["gyn-interlace-safety"],
      },
    },
    "gyn-cervical-pembrolizumab": {
      shortName: "Pembrolizumab + chemo (+/- bevacizumab, 1L)",
      studyLabel: "KEYNOTE-826",
      comparisonLabel: "vs Chemotherapy + placebo",
      cardSummary: {
        text: "In PD-L1 CPS >=1 recurrent or metastatic disease, extended median OS to 28.6 vs 16.5 months (HR 0.60) and median PFS to 10.4 vs 8.2 months (HR 0.62), with benefits seen with and without bevacizumab.",
        claims: [
          "gyn-k826-positive-os",
          "gyn-k826-positive-pfs",
          "gyn-k826-with-bev-os",
          "gyn-k826-without-bev-os",
        ],
      },
      detailNarrative: {
        text: "KEYNOTE-826 demonstrated substantial survival gains for adding pembrolizumab to platinum-paclitaxel chemotherapy in PD-L1 CPS >=1 disease (HR 0.60) and overall (HR 0.63), with consistent exploratory survival estimates whether bevacizumab was given (HR 0.62) or omitted (HR 0.67).",
        claims: [
          "gyn-k826-positive-os",
          "gyn-k826-os",
          "gyn-k826-positive-pfs",
          "gyn-k826-with-bev-os",
          "gyn-k826-without-bev-os",
        ],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 82.4% with pembrolizumab versus 75.4% with placebo alongside chemotherapy.",
        claims: ["gyn-k826-safety"],
      },
    },
  },
  visitPrompt: "“Based on my exact FIGO stage, nodal status, and PD-L1 CPS score, do I fit KEYNOTE-A18 pembrolizumab, INTERLACE induction chemotherapy, or KEYNOTE-826—and what are the added side effects?”",
  reviewedOn: "2026-12-20",
};
