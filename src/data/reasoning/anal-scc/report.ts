import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Anal Squamous Cell Carcinoma & Anal HSIL Prevention.
 * Covers localised chemoradiotherapy (ACT I, RTOG 98-11, ACT II), first-line and later-line advanced disease
 * (POD1UM-303, InterAACT, NCI9673, KEYNOTE-158), and anal HSIL prevention (ANCHOR).
 */
export const report: DecisionReportNarrative = {
  decisionId: "anal-scc-decision",
  questionTitle: "How is anal squamous cell carcinoma treated across stages—and when should anal HSIL be treated?",
  lede: {
    text: "Anal squamous cell carcinoma care splits by clinical stage: definitive mitomycin and fluorouracil with radiotherapy anchors localised treatment, retifanlimab added to carboplatin and paclitaxel leads first-line metastatic evidence, single-arm PD-1 cohorts inform later lines, and treating biopsy-confirmed anal HSIL lowers cancer progression in people living with HIV aged 35 or older.",
    claims: [
      "anal-scc-local-choice",
      "anal-scc-podium-pfs",
      "anal-scc-nci-orr",
      "anal-scc-anchor-incidence",
    ],
  },
  optionGroups: [
    {
      id: "localised-definitive",
      label: "Localised anal cancer (definitive chemoradiotherapy)",
      summary: "Randomized comparisons of mitomycin plus fluorouracil, concurrent cisplatin, and radiotherapy alone.",
      options: [
        "anal-scc-mitomycin-crt",
        "anal-scc-cisplatin-crt",
        "anal-scc-rt-alone",
      ],
    },
    {
      id: "metastatic-first-line",
      label: "First-line inoperable or metastatic disease",
      summary: "Chemo-immunotherapy and chemotherapy doublets tested head to head in POD1UM-303 and InterAACT.",
      options: [
        "anal-scc-retifanlimab-cp",
        "anal-scc-carboplatin-paclitaxel",
        "anal-scc-cisplatin-fu",
      ],
    },
    {
      id: "later-line-immunotherapy",
      label: "Later-line PD-1 therapy (no prior PD-1)",
      summary: "Single-arm checkpoint inhibitor studies after standard treatment has failed.",
      options: [
        "anal-scc-nivolumab",
        "anal-scc-pembrolizumab",
      ],
    },
    {
      id: "hsil-prevention",
      label: "Preventing anal cancer from precancerous HSIL",
      summary: "Randomized evidence for treating biopsy-confirmed anal HSIL versus active monitoring in people living with HIV.",
      options: ["anal-scc-treat-hsil"],
    },
  ],
  comparabilityHeadline: "Four head-to-head randomized comparisons anchor localised and first-line metastatic choices, while later-line immunotherapy rests on single-arm cohorts.",
  comparabilityNarrative: {
    text: "In localised disease, ACT I directly compared mitomycin chemoradiotherapy against radiotherapy alone (local failure 36% vs 59%) and ACT II compared mitomycin against cisplatin during radiation (26-week complete response 90.5% vs 89.6%). In first-line advanced disease, InterAACT compared carboplatin-paclitaxel against cisplatin-fluorouracil (median survival 20 months vs 12.3 months) and POD1UM-303 tested adding retifanlimab to carboplatin-paclitaxel (HR 0.63 for progression-free survival). Later-line nivolumab and pembrolizumab come from separate uncontrolled cohorts, and ANCHOR addresses precursor prevention rather than invasive cancer.",
    claims: [
      "anal-scc-act-local",
      "anal-scc-act-ii-cr",
      "anal-scc-interaact-os",
      "anal-scc-podium-pfs",
      "anal-scc-nci-orr",
      "anal-scc-keynote-orr",
      "anal-scc-anchor-incidence",
    ],
  },
  options: {
    "anal-scc-mitomycin-crt": {
      shortName: "Definitive RT + mitomycin & fluorouracil",
      studyLabel: "ACT I · RTOG 98-11 · ACT II",
      comparisonLabel: "Head-to-head vs RT alone & cisplatin CRT",
      cardSummary: {
        text: "Cut local failure versus radiotherapy alone (36% vs 59%, ACT I) and improved five-year disease-free and overall survival over cisplatin induction (RTOG 98-11), with higher blood toxicity than concurrent cisplatin in ACT II.",
        claims: [
          "anal-scc-act-local",
          "anal-scc-rtog-dfs",
          "anal-scc-rtog-os",
          "anal-scc-act-ii-blood",
        ],
      },
      detailNarrative: {
        text: "Across ACT I, RTOG 98-11, and ACT II, concurrent mitomycin and fluorouracil with radiotherapy without routine maintenance remained the core curative standard: ACT I showed a lower hazard of anal-cancer death (HR 0.67) and 25.3 fewer local or regional relapses per 100 people at twelve years, while ACT II showed no clear benefit from extra maintenance cisplatin and fluorouracil (74% vs 73% progression-free at three years).",
        claims: [
          "anal-scc-local-choice",
          "anal-scc-act-cancer-death-claim",
          "anal-scc-act-relapse",
          "anal-scc-act-ii-maintenance",
        ],
      },
      watchFor: {
        text: "Early morbidity was higher than with radiotherapy alone, and grade 3 or 4 blood side effects occurred in 26% with mitomycin versus 16% with concurrent cisplatin in ACT II.",
        claims: ["anal-scc-act-early", "anal-scc-act-ii-blood", "anal-scc-act-fatal-5y-claim"],
      },
    },
    "anal-scc-cisplatin-crt": {
      shortName: "Definitive RT + concurrent cisplatin & 5-FU",
      studyLabel: "ACT II",
      comparisonLabel: "Head-to-head vs Mitomycin CRT",
      cardSummary: {
        text: "Achieved a similar 26-week complete response to mitomycin in ACT II (89.6% vs 90.5%) with fewer grade 3 or 4 blood side effects (16% vs 26%).",
        claims: ["anal-scc-act-ii-cr", "anal-scc-act-ii-blood"],
      },
      detailNarrative: {
        text: "ACT II directly substituted concurrent cisplatin for mitomycin during radiotherapy with fluorouracil and found comparable complete response at 26 weeks (89.6% vs 90.5%), alongside lower severe haematologic toxicity (16% vs 26%), without showing higher response than mitomycin.",
        claims: ["anal-scc-act-ii-cr", "anal-scc-act-ii-blood"],
      },
      watchFor: {
        text: "Replacing mitomycin with cisplatin did not improve complete response in ACT II, so discuss blood-count versus kidney or nerve side-effect profiles with your team.",
        claims: ["anal-scc-act-ii-cr", "anal-scc-act-ii-blood"],
      },
    },
    "anal-scc-rt-alone": {
      shortName: "Radiotherapy alone (ACT I comparator)",
      studyLabel: "UKCCCR ACT I",
      comparisonLabel: "Head-to-head vs Mitomycin CRT",
      cardSummary: {
        text: "Caused fewer early side effects than chemoradiotherapy in ACT I, but led to higher local failure (59% vs 36%) and more deaths from anal cancer.",
        claims: ["anal-scc-act-early", "anal-scc-act-local", "anal-scc-act-cancer-death-claim"],
      },
      detailNarrative: {
        text: "In UKCCCR ACT I, omitting chemotherapy reduced early morbidity, yet local failure was 59% versus 36% and anal-cancer deaths were higher compared with mitomycin chemoradiotherapy. At 13.1 years median follow-up, overall survival remained statistically uncertain (median 5.4 years vs 7.6 years).",
        claims: [
          "anal-scc-act-early",
          "anal-scc-act-local",
          "anal-scc-act-cancer-death-claim",
          "anal-scc-act-os-hr-claim",
        ],
      },
    },
    "anal-scc-retifanlimab-cp": {
      shortName: "First-line retifanlimab + carboplatin-paclitaxel",
      studyLabel: "POD1UM-303 / InterAACT-2",
      comparisonLabel: "Head-to-head vs Carboplatin-paclitaxel alone",
      cardSummary: {
        text: "Prolonged progression-free survival over placebo plus carboplatin and paclitaxel (median 9.3 vs 7.4 months; HR 0.63), with more serious adverse events (47.4% vs 38.8%).",
        claims: ["anal-scc-podium-pfs", "anal-scc-podium-sae"],
      },
      detailNarrative: {
        text: "In POD1UM-303/InterAACT-2 for untreated inoperable locally recurrent or metastatic disease without prior PD-1 therapy, adding retifanlimab to carboplatin and paclitaxel extended progression-free survival (median 9.3 vs 7.4 months; HR 0.63), balanced against higher serious adverse events.",
        claims: ["anal-scc-first-choice", "anal-scc-podium-pfs", "anal-scc-podium-sae"],
      },
      watchFor: {
        text: "Serious adverse events occurred in 47.4% with retifanlimab plus chemotherapy versus 38.8% with placebo plus chemotherapy.",
        claims: ["anal-scc-podium-sae"],
      },
    },
    "anal-scc-carboplatin-paclitaxel": {
      shortName: "First-line carboplatin + paclitaxel",
      studyLabel: "InterAACT · POD1UM-303",
      comparisonLabel: "Head-to-head vs Cisplatin-5-FU & retifanlimab combo",
      cardSummary: {
        text: "Showed similar response rates to cisplatin-fluorouracil (59% vs 57%) with fewer serious adverse events (36% vs 62%) and longer secondary median survival (20 vs 12.3 months) in InterAACT, though adding retifanlimab extended PFS in POD1UM-303.",
        claims: [
          "anal-scc-interaact-orr",
          "anal-scc-interaact-sae",
          "anal-scc-interaact-os",
          "anal-scc-podium-pfs",
        ],
      },
      detailNarrative: {
        text: "InterAACT established carboplatin plus paclitaxel over cisplatin plus fluorouracil based on fewer serious adverse events (36% vs 62%) and longer median survival (20 months vs 12.3 months) despite comparable response rates. Without retifanlimab, serious adverse events were lower than with the immunotherapy combination (38.8% vs 47.4%) but progression came sooner (median 9.3 vs 7.4 months with retifanlimab vs placebo).",
        claims: [
          "anal-scc-interaact-sae",
          "anal-scc-interaact-os",
          "anal-scc-interaact-orr",
          "anal-scc-podium-sae",
          "anal-scc-podium-pfs",
        ],
      },
    },
    "anal-scc-cisplatin-fu": {
      shortName: "First-line cisplatin + fluorouracil",
      studyLabel: "InterAACT",
      comparisonLabel: "Head-to-head vs Carboplatin-paclitaxel",
      cardSummary: {
        text: "Matched carboplatin-paclitaxel on tumour response (57% vs 59%) in InterAACT, but caused more serious adverse events (62% vs 36%) and had shorter secondary median survival (12.3 vs 20 months).",
        claims: ["anal-scc-interaact-orr", "anal-scc-interaact-sae", "anal-scc-interaact-os"],
      },
      detailNarrative: {
        text: "In InterAACT, cisplatin plus fluorouracil produced a 57% response rate compared with 59% for carboplatin plus paclitaxel, yet carried substantially higher serious toxicity (62% vs 36%) and a shorter median overall survival (12.3 months vs 20 months).",
        claims: ["anal-scc-interaact-orr", "anal-scc-interaact-sae", "anal-scc-interaact-os"],
      },
    },
    "anal-scc-nivolumab": {
      shortName: "Later-line nivolumab (no prior PD-1)",
      studyLabel: "NCI9673",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "Produced an objective response in 24% (9 of 37 participants) with refractory metastatic disease and no prior PD-1 therapy, without a control group.",
        claims: ["anal-scc-nci-orr"],
      },
      detailNarrative: {
        text: "NCI9673 tested nivolumab alone in previously treated metastatic anal cancer without a randomized comparator, observing objective responses in 9 of 37 patients (24%).",
        claims: ["anal-scc-nci-orr"],
      },
    },
    "anal-scc-pembrolizumab": {
      shortName: "Later-line pembrolizumab (no prior PD-1)",
      studyLabel: "KEYNOTE-158",
      comparisonLabel: "Single-arm cohort (no control arm)",
      cardSummary: {
        text: "Produced an objective response in 11% (12 of 112 participants) after standard treatment in an uncontrolled cohort, with serious treatment-related adverse events in 11%.",
        claims: ["anal-scc-keynote-orr", "anal-scc-keynote-sae"],
      },
      detailNarrative: {
        text: "In the KEYNOTE-158 anal cancer cohort without a comparison arm, pembrolizumab yielded objective responses in 12 of 112 participants (11%) and serious treatment-related adverse events in 11%.",
        claims: ["anal-scc-keynote-orr", "anal-scc-keynote-sae"],
      },
      watchFor: {
        text: "Serious treatment-related adverse events affected 11% of participants treated with pembrolizumab.",
        claims: ["anal-scc-keynote-sae"],
      },
    },
    "anal-scc-treat-hsil": {
      shortName: "Treat biopsy-confirmed anal HSIL",
      studyLabel: "ANCHOR",
      comparisonLabel: "Randomized vs Active monitoring",
      cardSummary: {
        text: "In people living with HIV aged 35 or older with biopsy-confirmed anal HSIL, treating lesions reduced progression to anal cancer by 57% versus active monitoring.",
        claims: ["anal-scc-anchor-incidence"],
      },
      detailNarrative: {
        text: "ANCHOR randomized people living with HIV aged 35 or older with biopsy-confirmed anal high-grade squamous intraepithelial lesions to lesion treatment (such as ablation) versus active monitoring, reducing progression to anal cancer by 57% (173 vs 402 cases per 100,000 person-years).",
        claims: ["anal-scc-anchor-incidence"],
      },
    },
  },
  visitPrompt: "“For my exact stage—precancerous HSIL, localised cancer, or advanced disease—which regimen fits my organ function and prior treatments, and how do we weigh cancer control against blood or immune side effects?”",
  reviewedOn: "2026-12-20",
};
