import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for First-Line Maintenance in Stage III–IV High-Grade Ovarian Cancer.
 * Covers SOLO1 (olaparib), PAOLA-1 (olaparib + bevacizumab vs bevacizumab), PRIMA/PRIME (niraparib),
 * ATHENA-MONO (rucaparib), and GOG-0218/ICON7 (bevacizumab alone) versus observation.
 */
export const report: DecisionReportNarrative = {
  decisionId: "ovarian-maintenance-decision",
  questionTitle: "Which first-line maintenance therapy fits after platinum response in stage III–IV high-grade ovarian cancer?",
  lede: {
    text: "After responding to first-line platinum chemotherapy for stage III or IV high-grade ovarian cancer, maintenance options hinge on two upfront facts—your BRCA and HRD test results, and whether bevacizumab was started during chemotherapy—balancing long progression-free remissions against unproven or subgroup-only overall survival gains and rare bone-marrow risks.",
    claims: [
      "ovarian-solo-pfs",
      "ovarian-paola-pfs-hrd",
      "ovarian-prima-os",
      "ovarian-athena-mono-pfs",
    ],
  },
  optionGroups: [
    {
      id: "parp-alone-no-bev",
      label: "PARP inhibitor alone or no maintenance (without upfront bevacizumab)",
      summary: "Olaparib (BRCA), niraparib (high-risk HRD), rucaparib (all-comers), or observation after platinum alone.",
      options: [
        "ovarian-olaparib",
        "ovarian-niraparib",
        "ovarian-rucaparib",
        "ovarian-observation",
      ],
    },
    {
      id: "bevacizumab-backbone",
      label: "When bevacizumab started during chemotherapy",
      summary: "Adding olaparib to continuing bevacizumab (PAOLA-1) versus continuing bevacizumab alone.",
      options: ["ovarian-combination", "ovarian-bevacizumab"],
    },
  ],
  comparabilityHeadline: "Four head-to-head comparisons test each maintenance strategy against placebo or bevacizumab alone—none compare PARP inhibitors against one another.",
  comparabilityNarrative: {
    text: "SOLO1, PRIMA, and ATHENA-MONO each randomized a PARP inhibitor directly against placebo observation after platinum without bevacizumab, while PAOLA-1 randomized adding olaparib against continuing bevacizumab alone. No reported randomized trial directly compares olaparib against niraparib, tests adding bevacizumab to olaparib versus olaparib alone in BRCA-mutated disease, or tests whether one year of olaparib matches two years.",
    claims: [
      "ovarian-solo-pfs",
      "ovarian-paola-pfs-hrd",
      "ovarian-prima-pfs",
      "ovarian-athena-mono-pfs",
      "ovarian-no-head-to-head",
      "ovarian-no-add-bev-to-ola",
      "ovarian-no-shorter-ola",
    ],
  },
  options: {
    "ovarian-olaparib": {
      shortName: "Olaparib alone (BRCA-mutated)",
      studyLabel: "SOLO1",
      comparisonLabel: "Head-to-head vs Placebo (no bevacizumab)",
      cardSummary: {
        text: "Extended median time without progression to 56.0 months vs 13.8 with placebo (HR 0.33) in BRCA-mutated disease; seven-year survival was 67.0% vs 46.5% (HR 0.55, missed prespecified threshold), with 39.6% grade 3+ adverse events.",
        claims: ["ovarian-solo-pfs", "ovarian-solo-os", "ovarian-solo-safety"],
      },
      detailNarrative: {
        text: "In BRCA-mutated stage III or IV disease after platinum without bevacizumab, SOLO1 showed a large progression-free survival gain (56.0 months vs 13.8 with placebo at five years; HR 0.33) and seven-year survival of 67.0% versus 46.5% (HR 0.55, missing its prespecified statistical threshold). No RCT compares olaparib against niraparib, against olaparib plus bevacizumab, or one year versus two years.",
        claims: [
          "ovarian-solo-pfs",
          "ovarian-solo-os",
          "ovarian-solo-safety",
          "ovarian-no-head-to-head",
          "ovarian-no-add-bev-to-ola",
          "ovarian-no-shorter-ola",
        ],
      },
      watchFor: {
        text: "Grade 3+ adverse events affected 39.6% vs 20.0% on placebo, and myelodysplastic syndrome or acute myeloid leukaemia occurred in 1.5% vs 0.8% over seven years.",
        claims: ["ovarian-solo-safety"],
      },
    },
    "ovarian-combination": {
      shortName: "Add olaparib to continuing bevacizumab",
      studyLabel: "PAOLA-1",
      comparisonLabel: "Head-to-head vs Bevacizumab alone",
      cardSummary: {
        text: "Prolonged PFS in HRD-positive disease (hazard ratio for progression or death 0.41) with exploratory five-year OS gains in BRCA (73.2% vs 53.8%) and HRD-positive groups (65.5% vs 48.4%), though whole-trial OS was not significant (HR 0.92).",
        claims: [
          "ovarian-paola-pfs-hrd",
          "ovarian-paola-os-brca",
          "ovarian-paola-os-hrd",
          "ovarian-paola-os",
        ],
      },
      detailNarrative: {
        text: "For patients already receiving bevacizumab with HRD-positive or BRCA-mutated tumours, adding olaparib in PAOLA-1 delayed progression (hazard ratio for progression or death 0.41) and favoured five-year survival in exploratory BRCA (HR 0.60) and HRD-positive (HR 0.62) subgroups—though the whole-trial OS HR was 0.92 and the BRCA-wild-type HRD-positive survival interval crossed 1 (HR 0.71, 95% CI 0.45 to 1.13).",
        claims: [
          "ovarian-paola-pfs-hrd",
          "ovarian-paola-os-brca",
          "ovarian-paola-os-hrd",
          "ovarian-paola-os",
          "ovarian-paola-os-wt",
          "ovarian-no-add-bev-to-ola",
        ],
      },
      watchFor: {
        text: "Myelodysplastic syndrome, acute myeloid leukaemia, or aplastic anaemia occurred in 1.7% with added olaparib versus 2.2% with bevacizumab alone.",
        claims: ["ovarian-paola-marrow"],
      },
    },
    "ovarian-niraparib": {
      shortName: "Niraparib alone (higher-risk HRD-positive)",
      studyLabel: "PRIMA · PRIME",
      comparisonLabel: "Head-to-head vs Placebo observation",
      cardSummary: {
        text: "Improved HRD-positive PFS in PRIMA (hazard ratio for progression or death 0.43 central and 0.51 investigator), yet final PRIMA OS showed no survival advantage overall (HR 1.01) or in HRD-positive disease (death hazard ratio 0.95), with 73.8% grade 3+ events.",
        claims: [
          "ovarian-prima-pfs-hrd",
          "ovarian-prima-os",
          "ovarian-prima-os-hrd",
          "ovarian-prima-safety",
        ],
      },
      detailNarrative: {
        text: "In PRIMA's higher-risk population, niraparib substantially delayed progression in HRD-positive disease (hazard ratio for progression or death 0.43 by central review), but final follow-up found no overall survival gain (median 46.6 vs 48.8 months; HR 1.01; HRD-positive death hazard ratio 0.95). Interim OS in PRIME also remained inconclusive (HR 0.63, 95% CI 0.38 to 1.03).",
        claims: [
          "ovarian-prima-pfs-hrd",
          "ovarian-prima-pfs-without-os",
          "ovarian-prima-os",
          "ovarian-prima-os-hrd",
          "report-prime-os",
          "ovarian-no-bev-with-niraparib",
        ],
      },
      watchFor: {
        text: "Grade 3+ treatment-emergent adverse events occurred in 73.8% on niraparib versus 23.8% on placebo, and MDS/AML occurred in 2.3% versus 1.6%.",
        claims: ["ovarian-prima-safety"],
      },
    },
    "ovarian-rucaparib": {
      shortName: "Rucaparib alone (all-comers)",
      studyLabel: "ATHENA-MONO",
      comparisonLabel: "Head-to-head vs Placebo observation",
      cardSummary: {
        text: "Extended median PFS across all randomized patients regardless of HRD status (20.2 vs 9.2 months; HR 0.52), while overall survival was too immature to test and grade 3+ events occurred in 60.5%.",
        claims: [
          "ovarian-athena-mono-pfs",
          "ovarian-athena-mono-os-immature",
          "ovarian-athena-mono-safety",
        ],
      },
      detailNarrative: {
        text: "ATHENA-MONO showed progression-free survival benefit for rucaparib over placebo across all randomized patients (median 20.2 vs 9.2 months; HR 0.52). Overall survival could not be formally tested because only 24.7% of death events had occurred at cutoff.",
        claims: [
          "ovarian-athena-mono-pfs",
          "ovarian-athena-mono-os-immature",
          "ovarian-athena-mono-safety",
          "ovarian-no-head-to-head",
        ],
      },
      watchFor: {
        text: "Grade 3+ adverse events occurred in 60.5% vs 22.7% on placebo, 11.8% vs 5.5% stopped for toxicity, and 2 patients on rucaparib developed MDS/AML.",
        claims: ["ovarian-athena-mono-safety"],
      },
    },
    "ovarian-bevacizumab": {
      shortName: "Continue bevacizumab alone",
      studyLabel: "GOG-0218 · ICON7 · PAOLA-1",
      comparisonLabel: "Head-to-head vs Olaparib + bevacizumab",
      cardSummary: {
        text: "Starting and continuing bevacizumab delayed progression in GOG-0218 (14.1 vs 10.3 months; HR 0.717) without clear overall survival gain overall (hazard ratio for death 0.96), while raising hypertension requiring treatment (22.9% vs 7.2%).",
        claims: ["ovarian-bev-pfs", "ovarian-bev-os", "ovarian-bev-safety"],
      },
      detailNarrative: {
        text: "GOG-0218 and ICON7 tested starting bevacizumab during chemotherapy and continuing it afterwards, showing progression-free survival improvement without a clear whole-trial survival advantage (GOG-0218 hazard ratio for death 0.96; ICON7 high-risk exploratory subgroup 39.3 vs 34.5 months mean survival over five years; YO40268 immature OS HR 0.47). In HRD-positive or BRCA-mutated tumours, PAOLA-1 showed longer PFS when olaparib was added.",
        claims: [
          "ovarian-bev-pfs",
          "ovarian-bev-high-risk",
          "ovarian-bev-os",
          "p546-38872480-os-hr-claim",
          "ovarian-bev-safety",
        ],
      },
      watchFor: {
        text: "Hypertension requiring treatment occurred in 22.9% with concurrent and continued bevacizumab versus 7.2% with placebo in GOG-0218.",
        claims: ["ovarian-bev-safety"],
      },
    },
    "ovarian-observation": {
      shortName: "No active maintenance (observation)",
      studyLabel: "SOLO1 · PRIMA · ATHENA-MONO comparator",
      comparisonLabel: "Head-to-head vs PARP monotherapy",
      cardSummary: {
        text: "Avoids PARP inhibitor grade 3+ toxicity (23.8% vs 73.8% in PRIMA), at the trade-off of earlier progression across high-risk and biomarker-positive trials.",
        claims: ["ovarian-prima-safety", "ovarian-prima-pfs"],
      },
      detailNarrative: {
        text: "Observation without active maintenance avoids daily PARP-inhibitor toxicity and marrow-disorder risk (23.8% vs 73.8% grade 3+ events in PRIMA), while resulting in earlier progression than active PARP maintenance (PRIMA HR 0.62 central review).",
        claims: ["ovarian-prima-safety", "ovarian-prima-pfs"],
      },
    },
  },
  visitPrompt: "“Given my germline/tumour BRCA and HRD results and whether I received bevacizumab with chemotherapy, how do we weigh progression-free survival gains against overall survival uncertainty, daily side effects, and rare marrow risks?”",
  reviewedOn: "2026-12-20",
};
