import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Recurrent and Platinum-Resistant Ovarian Cancer.
 * Covers platinum-resistant targeted/ADC/chemo options and platinum-sensitive surgery, bevacizumab, and PARP maintenance/retreatment.
 */
export const report: DecisionReportNarrative = {
  decisionId: "ovarian-recurrent-decision",
  questionTitle: "Which options fit recurrent or platinum-resistant ovarian cancer by platinum sensitivity, biomarkers, and prior PARP or bevacizumab?",
  lede: {
    text: "Choices in recurrent ovarian cancer branch first by platinum sensitivity and biomarker testing: in platinum-resistant disease, mirvetuximab soravtansine (FRalpha-high) and relacorilant plus nab-paclitaxel (post-bevacizumab) both extended survival over chemotherapy in separate trials, while in platinum-sensitive relapse, surgery trials disagree on survival and PARP maintenance extends progression-free survival far more reliably than overall survival.",
    claims: [
      "ovrec-mirasol-os",
      "ovrec-rosella-os",
      "ovrec-surgery-conflict",
      "ovrec-parp-progression-vs-survival",
    ],
  },
  optionGroups: [
    {
      id: "platinum-resistant-options",
      label: "Platinum-resistant ovarian cancer",
      summary: "Mirvetuximab soravtansine for FRalpha-high disease, relacorilant plus nab-paclitaxel after bevacizumab, bevacizumab plus chemotherapy, and HER2 IHC 3+ T-DXd.",
      options: [
        "ovrec-mirvetuximab-soravtansine",
        "ovrec-relacorilant-nab-paclitaxel",
        "ovrec-bevacizumab-with-chemotherapy",
        "ovrec-trastuzumab-deruxtecan",
      ],
    },
    {
      id: "platinum-sensitive-surgery-and-bev",
      label: "Platinum-sensitive relapse: surgery & bevacizumab",
      summary: "Secondary cytoreductive surgery before chemotherapy (where DESKTOP III, GOG-213, and SOC-1 disagree on survival) and adding bevacizumab to platinum.",
      options: [
        "ovrec-secondary-cytoreductive-surgery",
        "ovrec-bevacizumab-with-platinum",
      ],
    },
    {
      id: "parp-maintenance-and-relapse",
      label: "PARP inhibitor maintenance, retreatment & BRCA relapse",
      summary: "First-time PARP maintenance after platinum response, olaparib retreatment (OReO), and rucaparib versus chemotherapy in BRCA-mutated relapse (ARIEL4).",
      options: [
        "ovrec-parp-maintenance",
        "ovrec-olaparib-retreatment",
        "ovrec-rucaparib-brca-relapse",
      ],
    },
  ],
  comparabilityHeadline: "No randomized trial compares these recurrent ovarian cancer strategies directly against one another; each was evaluated against its own chemotherapy or placebo control.",
  comparabilityNarrative: {
    text: "In platinum-resistant disease, mirvetuximab soravtansine (MIRASOL), relacorilant plus nab-paclitaxel (ROSELLA), and bevacizumab plus chemotherapy (AURELIA) were tested in separate trials with different eligibility requirements, and T-DXd rests on a single-arm cohort—with no randomized trial comparing mirvetuximab against relacorilant or sequencing ADCs. In platinum-sensitive relapse, three secondary surgery trials reached conflicting survival conclusions, and PARP retreatment (OReO) measured only progression-free survival with no randomized overall survival result.",
    claims: [
      "ovrec-no-mirv-vs-relacorilant",
      "ovrec-no-adc-sequencing",
      "ovrec-indirect-resistant-folate",
      "ovrec-dpt02-ovarian-orr",
      "ovrec-surgery-conflict",
      "ovrec-no-parp-rechallenge-os",
    ],
  },
  options: {
    "ovrec-mirvetuximab-soravtansine": {
      shortName: "Mirvetuximab soravtansine (FRalpha-high, PR)",
      studyLabel: "MIRASOL",
      comparisonLabel: "vs Investigator-choice chemotherapy",
      cardSummary: {
        text: "In FRalpha-high platinum-resistant high-grade serous disease, prolonged OS (16.46 vs 12.75 months) and PFS (5.62 vs 3.98 months, HR 0.65) with fewer grade 3+ events (41.7% vs 54.1%), while ocular events affected 56.0%.",
        claims: ["ovrec-mirasol-os", "ovrec-mirasol-pfs", "ovrec-mirasol-grade3", "ovrec-mirasol-ocular"],
      },
      detailNarrative: {
        text: "MIRASOL showed overall and progression-free survival gains over single-agent chemotherapy in FRalpha-high platinum-resistant disease, though the exploratory prior-bevacizumab subgroup left OS benefit more uncertain (hazard ratio 0.74) and no RCT compares it with relacorilant or T-DXd.",
        claims: [
          "ovrec-mirasol-os",
          "ovrec-mirasol-prior-bev-os",
          "ovrec-no-mirv-vs-relacorilant",
          "ovrec-no-adc-sequencing",
        ],
      },
      watchFor: {
        text: "Any-grade ocular adverse events occurred in 56.0% (122 participants) on mirvetuximab soravtansine, requiring proactive eye monitoring and drop protocols.",
        claims: ["ovrec-mirasol-ocular"],
      },
    },
    "ovrec-relacorilant-nab-paclitaxel": {
      shortName: "Relacorilant + nab-paclitaxel (post-bev, PR)",
      studyLabel: "ROSELLA (GOG-3073)",
      comparisonLabel: "vs Nab-paclitaxel alone",
      cardSummary: {
        text: "After prior bevacizumab in platinum-resistant disease, extended final OS (16.0 vs 11.9 months; 18-month 46% vs 27%, HR 0.65) and central PFS (6.54 vs 5.52 months, HR 0.70), with neutropenia in 64%.",
        claims: ["ovrec-rosella-os", "ovrec-rosella-pfs", "ovrec-rosella-neutropenia"],
      },
      detailNarrative: {
        text: "ROSELLA proved both progression-free and overall survival advantages over nab-paclitaxel alone in bevacizumab-pretreated platinum-resistant ovarian cancer; separate trials cannot settle choice versus mirvetuximab when a patient is eligible for both.",
        claims: ["ovrec-rosella-os", "ovrec-rosella-pfs", "ovrec-indirect-resistant-folate", "ovrec-no-mirv-vs-relacorilant"],
      },
      watchFor: {
        text: "Any-grade neutropenia occurred in 64% (121 participants) receiving relacorilant plus nab-paclitaxel.",
        claims: ["ovrec-rosella-neutropenia"],
      },
    },
    "ovrec-bevacizumab-with-chemotherapy": {
      shortName: "Bevacizumab + single-agent chemo (PR)",
      studyLabel: "AURELIA",
      comparisonLabel: "vs Single-agent chemotherapy",
      cardSummary: {
        text: "Doubled median PFS (6.7 vs 3.4 months) and raised objective responses (27.3% vs 11.8%), while the OS difference (16.6 vs 13.3 months) did not reach statistical significance and GI perforation occurred in 2.2%.",
        claims: ["ovrec-aurelia-pfs", "ovrec-aurelia-orr", "ovrec-aurelia-os", "ovrec-aurelia-gi-perforation"],
      },
      detailNarrative: {
        text: "In platinum-resistant disease, AURELIA demonstrated strong progression-free survival and tumour-shrinkage gains from adding bevacizumab to single-agent chemotherapy without a statistically significant overall survival gain.",
        claims: ["ovrec-aurelia-pfs", "ovrec-aurelia-orr", "ovrec-aurelia-os"],
      },
      watchFor: {
        text: "Gastrointestinal perforation occurred in 2.2% of patients receiving bevacizumab plus chemotherapy in AURELIA.",
        claims: ["ovrec-aurelia-gi-perforation"],
      },
    },
    "ovrec-trastuzumab-deruxtecan": {
      shortName: "Trastuzumab deruxtecan (HER2 IHC 3+)",
      studyLabel: "DESTINY-PanTumor02",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Confirmed responses occurred in 63.6% (7 of 11) of centrally tested HER2 IHC 3+ ovarian tumours and 45.0% (18 of 40) overall without a control arm; interstitial lung disease occurred in 10.8% across gynaecologic cohorts, including a fatal event.",
        claims: ["ovrec-dpt02-ovarian-ihc3-orr", "ovrec-dpt02-ovarian-orr", "ovrec-dpt02-gyn-ild"],
      },
      detailNarrative: {
        text: "In a small single-arm tumour-agnostic study, T-DXd produced confirmed responses in HER2-expressing ovarian cancer, especially central IHC 3+ disease, without a randomized comparator or sequencing data against mirvetuximab.",
        claims: ["ovrec-dpt02-ovarian-ihc3-orr", "ovrec-dpt02-ovarian-orr", "ovrec-no-adc-sequencing"],
      },
      watchFor: {
        text: "Adjudicated interstitial lung disease/pneumonitis affected 10.5% overall and 10.8% across gynaecologic cohorts, including one grade 5 fatal event.",
        claims: ["ovrec-dpt02-ild", "ovrec-dpt02-gyn-ild"],
      },
    },
    "ovrec-secondary-cytoreductive-surgery": {
      shortName: "Secondary cytoreductive surgery (PS relapse)",
      studyLabel: "DESKTOP III / GOG-213 / SOC-1",
      comparisonLabel: "Conflicting surgery RCTs",
      cardSummary: {
        text: "Trials conflict on survival: DESKTOP III extended median OS (53.7 vs 46.0 months) in AGO-score-positive first relapse, whereas GOG-213 showed no benefit (50.6 vs 64.7 months, hazard ratio of 1.29) and SOC-1 extended PFS (17.4 vs 11.9 months) with an interim OS hazard ratio of 0.82.",
        claims: ["ovrec-desktop3-os", "ovrec-gog213-surgery-os", "ovrec-soc1-pfs", "ovrec-soc1-os", "ovrec-surgery-conflict"],
      },
      detailNarrative: {
        text: "Three randomized trials of secondary debulking before chemotherapy in platinum-sensitive relapse reached divergent survival conclusions, making careful surgical selection criteria (such as a positive AGO score) essential.",
        claims: ["ovrec-desktop3-os", "ovrec-gog213-surgery-os", "ovrec-soc1-pfs", "ovrec-surgery-conflict"],
      },
    },
    "ovrec-bevacizumab-with-platinum": {
      shortName: "Bevacizumab + platinum chemo (PS relapse)",
      studyLabel: "OCEANS / GOG-213",
      comparisonLabel: "vs Platinum chemotherapy",
      cardSummary: {
        text: "Lengthened median PFS from 8.4 to 12.4 months (HR 0.484) and raised response rate (78.5% vs 57.4%) in OCEANS, but did not prove OS benefit in OCEANS (33.6 vs 32.9 months) or GOG-213 (hazard ratio of 0.829), with more grade 3+ hypertension (12% vs 1%).",
        claims: ["ovrec-oceans-pfs", "ovrec-oceans-orr", "ovrec-oceans-os", "ovrec-gog213-bev-os", "ovrec-gog213-bev-hypertension"],
      },
      detailNarrative: {
        text: "Adding bevacizumab to platinum-based chemotherapy for platinum-sensitive relapse improved disease control and tumour shrinkage without establishing a clear overall survival gain.",
        claims: ["ovrec-oceans-pfs", "ovrec-oceans-os", "ovrec-gog213-bev-os"],
      },
      watchFor: {
        text: "Grade 3 or worse hypertension occurred in 12% with bevacizumab plus chemotherapy versus 1% with chemotherapy alone in GOG-213.",
        claims: ["ovrec-gog213-bev-hypertension"],
      },
    },
    "ovrec-parp-maintenance": {
      shortName: "PARP inhibitor maintenance (PARP-naive, PS)",
      studyLabel: "SOLO2 / ARIEL3 / NOVA",
      comparisonLabel: "vs Placebo maintenance",
      cardSummary: {
        text: "Large PFS gains after platinum response (SOLO2 germline BRCA from 5.5 to 19.1 months; ARIEL3 ITT from 5.4 to 10.8 months, HR 0.36), while survival gains were statistically non-significant (SOLO2) or absent in non-gBRCA (NOVA hazard ratio 1.06).",
        claims: ["ovrec-solo2-pfs", "ovrec-ariel3-pfs", "ovrec-solo2-os", "ovrec-nova-os-nongbrca", "ovrec-parp-progression-vs-survival"],
      },
      detailNarrative: {
        text: "For PARP-naive platinum-sensitive relapse, maintenance PARP inhibitors markedly delay progression across biomarker groups, though overall survival advantages are smaller or unestablished—particularly outside germline BRCA mutations.",
        claims: ["ovrec-solo2-pfs", "ovrec-ariel3-pfs", "ovrec-solo2-os", "ovrec-nova-os-nongbrca", "ovrec-parp-progression-vs-survival"],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-emergent adverse events occurred in 56% with rucaparib versus 15% with placebo in ARIEL3.",
        claims: ["ovrec-ariel3-grade3"],
      },
    },
    "ovrec-olaparib-retreatment": {
      shortName: "Olaparib retreatment (post-PARP, PS)",
      studyLabel: "OReO",
      comparisonLabel: "vs Placebo maintenance",
      cardSummary: {
        text: "After an earlier PARP inhibitor, modestly lengthened median PFS in both BRCA-mutated (4.3 vs 2.8 months) and non-BRCA-mutated cohorts (5.3 vs 2.8 months), with no randomized overall survival result reported.",
        claims: ["ovrec-oreo-pfs-brca", "ovrec-oreo-pfs-nonbrca", "ovrec-no-parp-rechallenge-os"],
      },
      detailNarrative: {
        text: "OReO is the only randomized placebo-controlled trial of PARP inhibitor rechallenge after prior PARP exposure, showing modest progression-free survival gains without reported randomized overall survival data.",
        claims: ["ovrec-oreo-pfs-brca", "ovrec-oreo-pfs-nonbrca", "ovrec-no-parp-rechallenge-os"],
      },
    },
    "ovrec-rucaparib-brca-relapse": {
      shortName: "Rucaparib monotherapy (BRCA relapse)",
      studyLabel: "ARIEL4",
      comparisonLabel: "vs Chemotherapy",
      cardSummary: {
        text: "Extended median PFS over chemotherapy in heavily pretreated BRCA-mutated relapse (from 5.7 to 7.4 months), but overall survival was shorter than with chemotherapy (19.4 vs 25.4 months, hazard ratio of 1.3) in the presence of crossover.",
        claims: ["ovrec-ariel4-pfs", "ovrec-ariel4-os"],
      },
      detailNarrative: {
        text: "In BRCA-mutated ovarian cancer after at least two prior chemotherapy lines, ARIEL4 showed longer progression-free survival with rucaparib than chemotherapy, yet median overall survival favoured chemotherapy (25.4 vs 19.4 months, hazard ratio of 1.3).",
        claims: ["ovrec-ariel4-pfs", "ovrec-ariel4-os"],
      },
      watchFor: {
        text: "Overall survival did not favour rucaparib over chemotherapy in ARIEL4 (19.4 vs 25.4 months, hazard ratio of 1.3).",
        claims: ["ovrec-ariel4-os"],
      },
    },
  },
  visitPrompt: "“Based on my platinum-free interval, BRCA/FRalpha/HER2 testing, and prior bevacizumab or PARP inhibitor use, which treatment has survival versus progression-only evidence—and what eye, lung, blood-pressure, or surgery trade-offs apply?”",
  reviewedOn: "2026-12-20",
};
