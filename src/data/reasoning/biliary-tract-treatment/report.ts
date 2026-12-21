import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Unresectable or Metastatic Biliary Tract Cancer.
 * Pairs first-line chemoimmunotherapy RCTs (TOPAZ-1 and KEYNOTE-966) with second-line FOLFOX and biomarker-directed targeted therapies.
 */
export const report: DecisionReportNarrative = {
  decisionId: "biliary-tract-treatment-decision",
  questionTitle: "Which systemic therapy fits unresectable or metastatic biliary tract cancer?",
  lede: {
    text: "In advanced biliary tract cancer, adding either durvalumab or pembrolizumab to first-line gemcitabine and cisplatin improved overall survival over chemotherapy alone, while later-line choices split between FOLFOX chemotherapy and biomarker-directed therapies for IDH1 mutations, FGFR2 fusions, or HER2 IHC 3+ disease.",
    claims: [
      "btc-topaz-os",
      "btc-keynote-os",
      "btc-abc06-os",
      "btc-claridhy-pfs",
      "btc-fight-orr",
      "btc-herizon-high-orr",
    ],
  },
  optionGroups: [
    {
      id: "first-line-systemic",
      label: "First-line chemoimmunotherapy & chemotherapy",
      summary: "Gemcitabine plus cisplatin alone or combined with a PD-L1 or PD-1 checkpoint inhibitor.",
      options: ["btc-durvalumab-gemcis", "btc-pembrolizumab-gemcis", "btc-gemcis"],
    },
    {
      id: "later-line-randomized",
      label: "Later-line chemotherapy & randomized targeted therapy",
      summary: "Randomized second-line FOLFOX after gemcitabine-cisplatin and placebo-controlled ivosidenib for IDH1-mutant cholangiocarcinoma.",
      options: ["btc-folfox", "btc-ivosidenib"],
    },
    {
      id: "later-line-single-arm-targeted",
      label: "Biomarker-selected single-arm targeted options",
      summary: "Accelerated-approval targeted therapies for FGFR2 fusions or HER2 IHC 3+ disease evaluated without randomized control arms.",
      options: ["btc-pemigatinib", "btc-zanidatamab"],
    },
  ],
  comparabilityHeadline: "Direct randomized trials compare each checkpoint inhibitor against gemcitabine-cisplatin, but no trial compares durvalumab directly with pembrolizumab.",
  comparabilityNarrative: {
    text: "TOPAZ-1 and KEYNOTE-966 each showed an overall survival gain when adding durvalumab (14.6% vs 6.9% at 36 months) or pembrolizumab (13% vs 11% at 36 months) to gemcitabine and cisplatin, yet no randomized trial compares the two checkpoint inhibitors head to head. After progression, FOLFOX and ivosidenib have randomized controls in distinct populations, whereas pemigatinib and zanidatamab rest on single-arm response cohorts.",
    claims: [
      "btc-topaz-os",
      "btc-keynote-os",
      "btc-no-head-to-head",
      "btc-indirect-choice",
      "btc-abc06-os",
      "btc-claridhy-pfs",
      "btc-fight-orr",
      "btc-herizon-high-orr",
    ],
  },
  options: {
    "btc-durvalumab-gemcis": {
      shortName: "Durvalumab + gemcitabine/cisplatin",
      studyLabel: "TOPAZ-1",
      comparisonLabel: "Head-to-head vs gemcitabine/cisplatin",
      cardSummary: {
        text: "Improved overall survival over gemcitabine and cisplatin alone (36-month survival 14.6% vs 6.9%); severe adverse events occurred at similar rates in both arms (74% vs 75%).",
        claims: ["btc-topaz-os", "btc-topaz-safety"],
      },
      detailNarrative: {
        text: "In TOPAZ-1 for advanced bile duct or gallbladder cancer, adding durvalumab to gemcitabine and cisplatin and continuing durvalumab maintenance increased estimated survival at 36 months from 6.9% to 14.6%. Separate trials cannot establish whether durvalumab or pembrolizumab works better.",
        claims: ["btc-topaz-os", "btc-indirect-choice", "btc-no-head-to-head"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events were common in both arms (74% on durvalumab vs 75% on placebo), largely reflecting the shared chemotherapy backbone.",
        claims: ["btc-topaz-safety"],
      },
    },
    "btc-pembrolizumab-gemcis": {
      shortName: "Pembrolizumab + gemcitabine/cisplatin",
      studyLabel: "KEYNOTE-966",
      comparisonLabel: "Head-to-head vs gemcitabine/cisplatin",
      cardSummary: {
        text: "Improved overall survival over gemcitabine and cisplatin alone (36-month survival 13% vs 11%); grade 3 or 4 treatment-related events were 70% vs 69%.",
        claims: ["btc-keynote-os", "btc-keynote-safety"],
      },
      detailNarrative: {
        text: "In KEYNOTE-966 for advanced bile duct or gallbladder cancer, adding pembrolizumab to gemcitabine and cisplatin improved survival with estimated 36-month survival of 13% versus 11% with placebo. No randomized trial directly compares pembrolizumab with durvalumab in this setting.",
        claims: ["btc-keynote-os", "btc-indirect-choice", "btc-no-head-to-head"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events affected 70% on pembrolizumab and 69% on placebo.",
        claims: ["btc-keynote-safety"],
      },
    },
    "btc-gemcis": {
      shortName: "Gemcitabine + cisplatin alone",
      studyLabel: "ABC-02 / TOPAZ-1 / KEYNOTE-966",
      comparisonLabel: "Chemo backbone (vs chemoimmunotherapy)",
      cardSummary: {
        text: "Established first-line chemotherapy backbone (median survival 11.7 months vs 8.1 months with gemcitabine alone in ABC-02) when checkpoint inhibitors are unsuitable.",
        claims: ["btc-abc02-os"],
      },
      detailNarrative: {
        text: "ABC-02 established cisplatin plus gemcitabine over gemcitabine alone in advanced biliary tract cancer (median survival 11.7 months vs 8.1 months). In patients eligible for checkpoint inhibition, TOPAZ-1 and KEYNOTE-966 both improved survival by adding immunotherapy to this backbone.",
        claims: ["btc-abc02-os", "btc-topaz-os", "btc-keynote-os"],
      },
    },
    "btc-folfox": {
      shortName: "Second-line mFOLFOX + symptom control",
      studyLabel: "ABC-06",
      comparisonLabel: "vs Active symptom control alone",
      cardSummary: {
        text: "Modestly lengthened median survival after cisplatin and gemcitabine (6.2 months vs 5.3 months) alongside higher grade 3 to 5 adverse events (69% vs 52%).",
        claims: ["btc-abc06-os", "btc-abc06-safety"],
      },
      detailNarrative: {
        text: "In ABC-06 for patients progressing after cisplatin and gemcitabine, modified FOLFOX plus active symptom control extended median survival to 6.2 months versus 5.3 months with active symptom control alone.",
        claims: ["btc-abc06-os", "btc-abc06-safety"],
      },
      watchFor: {
        text: "Grade 3 to 5 adverse events rose to 69% with FOLFOX versus 52% with active symptom control alone, including chemotherapy-related deaths in the FOLFOX arm.",
        claims: ["btc-abc06-safety"],
      },
    },
    "btc-ivosidenib": {
      shortName: "Ivosidenib (IDH1-mutant)",
      studyLabel: "ClarIDHy",
      comparisonLabel: "vs Placebo (crossover permitted)",
      cardSummary: {
        text: "Extended median progression-free survival in previously treated IDH1-mutant cholangiocarcinoma (2.7 months vs 1.4 months), while overall survival remained uncertain.",
        claims: ["btc-claridhy-pfs", "btc-claridhy-os"],
      },
      detailNarrative: {
        text: "In ClarIDHy, ivosidenib improved median progression-free survival to 2.7 months versus 1.4 months with placebo in IDH1-mutant cholangiocarcinoma. Overall survival remained uncertain both by original assignment (HR 0.79) and in the crossover-corrected model (HR 0.49).",
        claims: ["btc-claridhy-pfs", "btc-claridhy-os", "btc-claridhy-safety"],
      },
      watchFor: {
        text: "Serious adverse events occurred in 30% on ivosidenib versus 22% on placebo at the progression analysis.",
        claims: ["btc-claridhy-safety"],
      },
    },
    "btc-pemigatinib": {
      shortName: "Pemigatinib (FGFR2 fusion)",
      studyLabel: "FIGHT-202",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Produced a 37% response rate in previously treated FGFR2-fusion cholangiocarcinoma without a comparator arm; US approval is accelerated pending confirmatory data.",
        claims: ["btc-fight-orr", "btc-fight-os", "btc-us-label-pemigatinib"],
      },
      detailNarrative: {
        text: "In the single-arm FIGHT-202 study, 37% of patients with FGFR2 fusions or rearrangements responded to pemigatinib and median survival from starting treatment was 17.5 months. Without a chemotherapy comparator, survival gain cannot be measured, and US approval remains accelerated.",
        claims: ["btc-fight-orr", "btc-fight-os", "btc-fight-stop", "btc-us-label-pemigatinib"],
      },
      watchFor: {
        text: "Adverse events during treatment led 10.2% of patients across all molecular groups to stop pemigatinib.",
        claims: ["btc-fight-stop"],
      },
    },
    "btc-zanidatamab": {
      shortName: "Zanidatamab (HER2 IHC 3+)",
      studyLabel: "HERIZON-BTC-01",
      comparisonLabel: "Single-arm (no control)",
      cardSummary: {
        text: "Confirmed responses occurred in 51.6% of the HER2-amplified IHC 3+ subgroup without a control group (41.3% across IHC 2+/3+); US approval is accelerated.",
        claims: ["btc-herizon-high-orr", "btc-herizon-orr", "btc-us-label-zanidatamab"],
      },
      detailNarrative: {
        text: "In the single-arm HERIZON-BTC-01 study, 51.6% of 62 patients with HER2-amplified IHC 3+ tumours had a confirmed response and post hoc median survival was 18.1 months. Because there was no control group, comparative survival benefit is unestablished and US approval is accelerated.",
        claims: ["btc-herizon-high-orr", "btc-herizon-orr", "btc-herizon-high-os", "btc-us-label-zanidatamab"],
      },
      watchFor: {
        text: "Treatment-related adverse events occurred in 76% of patients across the combined staining groups.",
        claims: ["btc-herizon-safety"],
      },
    },
  },
  visitPrompt: "“Has full molecular profiling checked for IDH1, FGFR2, and HER2 IHC 3+ changes, and am I eligible for gemcitabine-cisplatin plus durvalumab or pembrolizumab—or a specific later-line option?”",
  reviewedOn: "2026-12-20",
};
