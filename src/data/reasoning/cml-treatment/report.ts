import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Chronic Myeloid Leukaemia (Chronic Phase).
 * Covers first-line TKIs, later-line asciminib/bosutinib/ponatinib, T315I-mutated options, and monitored treatment-free remission.
 */
export const report: DecisionReportNarrative = {
  decisionId: "cml-treatment-decision",
  questionTitle: "Which BCR::ABL1 inhibitor fits newly diagnosed, resistant, or T315I chronic-phase CML—and when is stopping treatment an option?",
  lede: {
    text: "In chronic-phase CML, second-generation inhibitors and asciminib achieve faster and deeper molecular responses than imatinib, yet no randomized trial has established longer overall survival than imatinib—making cardiovascular, lung, and liver side-effect profiles, prior resistance, and T315I mutation status the decisive gates.",
    claims: [
      "cml-no-second-generation-os",
      "cml-asc4first-imatinib",
      "cml-dasision-effusion",
      "cml-enestnd-cv",
      "cml-bfore-liver",
    ],
  },
  optionGroups: [
    {
      id: "newly-diagnosed-first-line",
      label: "Newly diagnosed chronic-phase CML",
      summary: "Imatinib versus second-generation inhibitors (dasatinib, nilotinib, bosutinib) and first-line asciminib; review with a specialist first if T315I is present.",
      options: [
        "cml-imatinib",
        "cml-dasatinib",
        "cml-nilotinib",
        "cml-bosutinib",
        "cml-asciminib-first",
      ],
    },
    {
      id: "later-line-non-t315i",
      label: "After resistance or intolerance to multiple inhibitors (no T315I)",
      summary: "Head-to-head ASCEMBL evidence comparing asciminib with bosutinib, plus response-guided ponatinib dosing.",
      options: [
        "cml-asciminib-later",
        "cml-bosutinib-later",
        "cml-ponatinib-later",
      ],
    },
    {
      id: "t315i-mutated-cml",
      label: "Chronic-phase CML with a T315I mutation",
      summary: "Response-guided ponatinib and high-dose asciminib (200 mg twice daily), without a direct head-to-head trial between them.",
      options: [
        "cml-ponatinib-t315i",
        "cml-asciminib-t315i-option",
      ],
    },
    {
      id: "treatment-free-remission",
      label: "Considering monitored treatment-free remission",
      summary: "Discussing carefully monitored TKI stopping after sustained deep molecular response (STIM1 and EURO-SKI).",
      options: [
        "cml-tfr-imatinib",
        "cml-tfr",
      ],
    },
  ],
  comparabilityHeadline: "Direct randomized trials compare first-line TKIs against imatinib and later-line asciminib against bosutinib; T315I and second-line switches lack head-to-head trials.",
  comparabilityNarrative: {
    text: "Five head-to-head comparisons anchor this model: DASISION, ENESTnd, BFORE, and ASC4FIRST's imatinib stratum each directly compared a newer inhibitor against imatinib, while ASCEMBL directly compared asciminib against bosutinib after two or more prior TKIs (week 96 MMR 37.6% vs 15.8%). None of the first-line trials established an overall survival advantage over imatinib, ASC4FIRST's comparison against second-generation TKIs was inconclusive (66.0% vs 57.8%), and no randomized trial compares asciminib with ponatinib in T315I disease or asciminib with bosutinib after just one prior inhibitor.",
    claims: [
      "cml-no-second-generation-os",
      "cml-asc4first-imatinib",
      "cml-asc4first-second-generation",
      "cml-ascembl-96w",
      "cml-no-t315i-head-to-head",
      "cml-no-second-line-after-one-tki",
    ],
  },
  options: {
    "cml-imatinib": {
      shortName: "Imatinib (1L)",
      studyLabel: "IRIS / DASISION / ENESTnd / BFORE",
      comparisonLabel: "Head-to-head reference TKI",
      cardSummary: {
        text: "Provides 83.3% estimated 10-year survival in IRIS and lower rates of pleural effusion (0.8%), cardiovascular events (3.6%), and liver toxicity (15.5%) than newer TKIs, with fewer deep molecular responses.",
        claims: ["cml-iris-os", "cml-dasision-effusion", "cml-enestnd-cv", "cml-bfore-liver"],
      },
      detailNarrative: {
        text: "Imatinib had lower major and deep molecular response rates than dasatinib, nilotinib, bosutinib, and asciminib in randomized trials, yet no trial established longer overall survival for second-generation TKIs over imatinib. If T315I is present at diagnosis, review with a specialist before starting.",
        claims: [
          "cml-dasision-mmr",
          "cml-enestnd-deep-10y",
          "cml-bfore-mmr",
          "cml-no-second-generation-os",
          "cml-no-first-line-t315i",
        ],
      },
    },
    "cml-dasatinib": {
      shortName: "Dasatinib (1L)",
      studyLabel: "DASISION",
      comparisonLabel: "Head-to-head vs Imatinib",
      cardSummary: {
        text: "Higher 5-year major molecular response than imatinib (76% vs 64%) with similar 5-year survival (91% vs 90%), balanced against a 28% rate of drug-related pleural effusion.",
        claims: ["cml-dasision-mmr", "cml-dasision-os", "cml-dasision-effusion"],
      },
      detailNarrative: {
        text: "In DASISION, dasatinib achieved more major molecular responses by five years than imatinib (76% vs 64%), while estimated five-year overall survival was virtually identical (91% vs 90%).",
        claims: ["cml-dasision-mmr", "cml-dasision-os", "cml-no-second-generation-os"],
      },
      watchFor: {
        text: "Drug-related pleural effusion (fluid around the lungs) occurred in 28% on dasatinib versus 0.8% on imatinib.",
        claims: ["cml-dasision-effusion"],
      },
    },
    "cml-nilotinib": {
      shortName: "Nilotinib (1L)",
      studyLabel: "ENESTnd",
      comparisonLabel: "Head-to-head vs Imatinib",
      cardSummary: {
        text: "Higher cumulative deep molecular response (MR4.5) at 5 years (54%/52% vs 31%) and 10 years (61.0%/61.2% vs 39.2%) without a 10-year survival gain (87.6%/90.3% vs 88.3%), and substantially more cardiovascular events.",
        claims: ["cml-enestnd-deep-5y", "cml-enestnd-deep-10y", "cml-enestnd-os", "cml-enestnd-cv"],
      },
      detailNarrative: {
        text: "ENESTnd demonstrated sustained deep molecular response advantages over imatinib through 10 years at both nilotinib doses, without establishing longer 10-year overall survival.",
        claims: ["cml-enestnd-deep-5y", "cml-enestnd-deep-10y", "cml-enestnd-os"],
      },
      watchFor: {
        text: "By 10 years in ENESTnd, cumulative cardiovascular events reached 16.5% (300 mg twice daily) and 23.5% (400 mg twice daily) versus 3.6% with imatinib.",
        claims: ["cml-enestnd-cv"],
      },
    },
    "cml-bosutinib": {
      shortName: "Bosutinib (1L)",
      studyLabel: "BFORE",
      comparisonLabel: "Head-to-head vs Imatinib",
      cardSummary: {
        text: "Higher 5-year major molecular response than imatinib (73.9% vs 64.6%) with similar 60-month overall survival (94.5% vs 94.6%, HR 0.95) and more frequent liver adverse events (44.0% vs 15.5%).",
        claims: ["cml-bfore-mmr", "cml-bfore-os", "cml-bfore-liver"],
      },
      detailNarrative: {
        text: "In BFORE, bosutinib outperformed imatinib on five-year major molecular response without establishing a survival difference (60-month OS 94.5% vs 94.6%, HR 0.95).",
        claims: ["cml-bfore-mmr", "cml-bfore-os"],
      },
      watchFor: {
        text: "Treatment-emergent liver adverse events affected 44.0% on bosutinib versus 15.5% on imatinib.",
        claims: ["cml-bfore-liver"],
      },
    },
    "cml-asciminib-first": {
      shortName: "Asciminib 80 mg daily (1L)",
      studyLabel: "ASC4FIRST",
      comparisonLabel: "Head-to-head vs Investigator-selected TKI",
      cardSummary: {
        text: "Achieved higher week 48 major molecular response than pooled investigator-selected TKIs (67.7% vs 49.0%) and preselected imatinib (69.3% vs 40.2%), while the second-generation TKI stratum was inconclusive (66.0% vs 57.8%).",
        claims: ["cml-asc4first-mmr", "cml-asc4first-imatinib", "cml-asc4first-second-generation"],
      },
      detailNarrative: {
        text: "ASC4FIRST randomized newly diagnosed patients to asciminib 80 mg once daily versus investigator-selected therapy. The week 48 response gain was clear overall and against preselected imatinib, while the difference versus preselected second-generation TKIs (8.2 percentage points) crossed zero.",
        claims: ["cml-asc4first-mmr", "cml-asc4first-imatinib", "cml-asc4first-second-generation", "cml-no-first-line-t315i"],
      },
    },
    "cml-asciminib-later": {
      shortName: "Asciminib (after >=2 prior TKIs)",
      studyLabel: "ASCEMBL",
      comparisonLabel: "Head-to-head vs Bosutinib",
      cardSummary: {
        text: "More than doubled major molecular response over bosutinib at week 24 (25.5% vs 13.2%) and week 96 (37.6% vs 15.8%) with fewer adverse-event stops (13 of 156 vs 21 of 76), though 2-year OS was similar (97.3% vs 98.6%).",
        claims: ["cml-ascembl-24w", "cml-ascembl-96w", "cml-ascembl-stop", "cml-ascembl-os"],
      },
      detailNarrative: {
        text: "In chronic-phase CML without T315I after resistance or intolerance to at least two prior inhibitors, ASCEMBL showed durable molecular response and tolerability advantages over bosutinib; no direct randomized trial compares asciminib and bosutinib after only one prior TKI.",
        claims: ["cml-ascembl-24w", "cml-ascembl-96w", "cml-ascembl-stop", "cml-ascembl-os", "cml-no-second-line-after-one-tki"],
      },
    },
    "cml-bosutinib-later": {
      shortName: "Bosutinib (after >=2 prior TKIs)",
      studyLabel: "ASCEMBL",
      comparisonLabel: "Head-to-head vs Asciminib",
      cardSummary: {
        text: "Comparator arm in ASCEMBL with lower week 96 major molecular response (15.8% vs 37.6%) and higher treatment discontinuation for adverse events (21 of 76 vs 13 of 156) than asciminib.",
        claims: ["cml-ascembl-96w", "cml-ascembl-stop"],
      },
      detailNarrative: {
        text: "After two or more prior inhibitors without T315I, bosutinib achieved fewer molecular responses and more discontinuations for side effects than asciminib in ASCEMBL, while direct second-line comparisons after a single prior inhibitor are lacking.",
        claims: ["cml-ascembl-96w", "cml-ascembl-stop", "cml-no-second-line-after-one-tki"],
      },
    },
    "cml-ponatinib-later": {
      shortName: "Ponatinib (response-guided, later-line)",
      studyLabel: "OPTIC / PACE",
      comparisonLabel: "Dose-optimization & single-arm",
      cardSummary: {
        text: "In OPTIC, 12-month BCR::ABL1 <=1% was 44.1% starting at 45 mg (stepping down to 15 mg on response); PACE showed 40% MMR and 73% 5-year OS without a control arm, with 31% cumulative arterial blockages.",
        claims: ["cml-optic-response", "cml-pace-mmr", "cml-pace-os", "cml-pace-aoe"],
      },
      detailNarrative: {
        text: "OPTIC tested response-based dose reduction (stepping down to 15 mg once BCR::ABL1 reached 1% or less), yielding 44.1%, 29.0%, and 23.1% 12-month response across 45, 30, and 15 mg starts. Older PACE follow-up confirmed durable activity (40% MMR) but highlighted serious vascular risk.",
        claims: ["cml-optic-response", "cml-pace-mmr", "cml-pace-os", "cml-pace-aoe"],
      },
      watchFor: {
        text: "Cumulative arterial occlusive events reached 31% in the wider chronic-phase PACE cohort, making cardiovascular risk review essential.",
        claims: ["cml-pace-aoe"],
      },
    },
    "cml-ponatinib-t315i": {
      shortName: "Ponatinib (response-guided, T315I)",
      studyLabel: "OPTIC / PACE",
      comparisonLabel: "No RCT vs Asciminib in T315I",
      cardSummary: {
        text: "Active in T315I-mutated CML with highest 12-month response at the 45 mg response-guided starting dose in OPTIC, balanced against arterial occlusion risk seen in PACE and no direct trial against asciminib.",
        claims: ["cml-optic-t315i", "cml-optic-response", "cml-pace-aoe", "cml-no-t315i-head-to-head"],
      },
      detailNarrative: {
        text: "In OPTIC's T315I subgroup, starting at the highest dose with planned reduction to 15 mg once BCR::ABL1 fell to 1% or less achieved the highest cumulative 12-month response rate, though arterial occlusive events (31% in PACE) remain a major concern.",
        claims: ["cml-optic-t315i", "cml-optic-response", "cml-pace-aoe", "cml-no-t315i-head-to-head"],
      },
      watchFor: {
        text: "Cumulative arterial blockages reached 31% in the PACE chronic-phase cohort.",
        claims: ["cml-pace-aoe"],
      },
    },
    "cml-asciminib-t315i-option": {
      shortName: "Asciminib 200 mg twice daily (T315I)",
      studyLabel: "Single-arm T315I cohort",
      comparisonLabel: "No RCT vs Ponatinib in T315I",
      cardSummary: {
        text: "Reached major molecular response in 48.9% of 45 evaluable T315I patients (68.4% without prior ponatinib vs 34.6% after ponatinib) using 200 mg twice daily—a much higher dose than first-line ASC4FIRST.",
        claims: ["cml-asciminib-t315i", "cml-asciminib-t315i-prior-ponatinib", "cml-asciminib-t315i-dose"],
      },
      detailNarrative: {
        text: "In a single-arm T315I study using 200 mg twice daily (compared with 80 mg once daily in newly diagnosed disease), 48.9% achieved major molecular response, with higher rates in ponatinib-naive than ponatinib-pretreated patients and no head-to-head trial against ponatinib.",
        claims: [
          "cml-asciminib-t315i",
          "cml-asciminib-t315i-dose",
          "cml-asciminib-t315i-prior-ponatinib",
          "cml-no-t315i-head-to-head",
        ],
      },
    },
    "cml-tfr-imatinib": {
      shortName: "Monitored imatinib withdrawal (TFR)",
      studyLabel: "STIM1 / EURO-SKI",
      comparisonLabel: "Single-arm stopping cohorts",
      cardSummary: {
        text: "In STIM1, 38% remained in molecular remission at 60 months off imatinib, and in EURO-SKI 309 of 678 remained in major molecular response at 36 months, while roughly half experienced molecular relapse by 24 months.",
        claims: ["cml-stim1-remission", "cml-euro-ski-36m", "cml-euro-ski-24m"],
      },
      detailNarrative: {
        text: "After sustained undetectable or deep molecular response with reliable PCR monitoring, single-arm stopping cohorts show a substantial minority stay off imatinib long-term (38% at 60 months in STIM1), while molecular relapse is common (50% relapse-free at 24 months in EURO-SKI) and requires clear restart triggers.",
        claims: ["cml-stim1-remission", "cml-euro-ski-36m", "cml-euro-ski-24m"],
      },
    },
    "cml-tfr": {
      shortName: "Monitored treatment-free remission (TFR)",
      studyLabel: "EURO-SKI",
      comparisonLabel: "Single-arm stopping cohort",
      cardSummary: {
        text: "In EURO-SKI, 309 of 678 participants stayed in major molecular response at 36 months after stopping therapy, while 24-month molecular relapse-free survival was 50%, requiring reliable PCR monitoring.",
        claims: ["cml-euro-ski-36m", "cml-euro-ski-24m"],
      },
      detailNarrative: {
        text: "For patients with sustained deep molecular response and access to regular molecular monitoring, EURO-SKI documented lasting off-treatment remission in 309 of 678 people at 36 months alongside a 50% molecular relapse-free rate at 24 months.",
        claims: ["cml-euro-ski-36m", "cml-euro-ski-24m"],
      },
    },
  },
  visitPrompt: "“Given my heart, lung, and liver history, BCR::ABL1 mutation testing (including T315I), and whether treatment-free remission is a long-term goal, which inhibitor balances response depth and side effects for me?”",
  reviewedOn: "2026-12-20",
};
