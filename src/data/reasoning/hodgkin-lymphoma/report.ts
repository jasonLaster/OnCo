import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Classical Hodgkin Lymphoma.
 * Covers early-stage combined vs PET-adapted radiotherapy, advanced-stage first-line regimens,
 * post-transplant consolidation, and relapsed/refractory therapy.
 */
export const report: DecisionReportNarrative = {
  decisionId: "hodgkin-lymphoma-decision",
  questionTitle: "Which classical Hodgkin lymphoma regimen fits your stage, PET scan, and line of therapy?",
  lede: {
    text: "Classical Hodgkin lymphoma treatment balances high cure rates against long-term organ and nerve toxicity: in early stages, omitting radiotherapy after a negative PET lowers disease control; in advanced disease, nivolumab plus AVD and PET-guided BrECADD each beat their respective randomized comparators; and pembrolizumab outperformed brentuximab vedotin in relapsed disease.",
    claims: ["chl-hd16-pfs", "chl-swog-pfs", "chl-hd21-pfs", "chl-keynote-pfs"],
  },
  optionGroups: [
    {
      id: "early-stage-pet-negative",
      label: "Early stage I–II: combined modality vs omitting radiotherapy",
      summary: "HD10 established two cycles of ABVD plus 20 Gy for GHSG favourable disease, while HD16 and EORTC H10 tested omitting radiotherapy after a negative PET.",
      options: [
        "chl-short-combined",
        "chl-omit-field",
        "chl-inrt-f",
        "chl-omit-node-f",
        "chl-inrt",
        "chl-omit-node-u",
      ],
    },
    {
      id: "early-stage-pet-positive",
      label: "Early stage I–II: positive interim PET after ABVD",
      summary: "EORTC H10 compared escalating to BEACOPP versus continuing ABVD alongside involved-node radiotherapy.",
      options: ["chl-escalate", "chl-pet-positive-abvd"],
    },
    {
      id: "advanced-first-line",
      label: "Advanced stage III–IV: first-line and PET-adapted therapy",
      summary: "Direct trials compare nivolumab plus AVD vs BV-AVD, BrECADD vs escalated BEACOPP, BV-AVD vs ABVD, and dropping bleomycin after a negative PET.",
      options: [
        "chl-nivo-avd",
        "chl-brecadd",
        "chl-beacopp",
        "chl-bv-avd",
        "chl-abvd",
        "chl-drop-bleomycin",
        "chl-continue-bleomycin",
      ],
    },
    {
      id: "post-transplant-and-relapsed",
      label: "Post-transplant consolidation and relapsed/refractory disease",
      summary: "AETHERA brentuximab vedotin consolidation after autologous transplant, and KEYNOTE-204 pembrolizumab versus brentuximab vedotin in relapse.",
      options: ["chl-consolidation", "chl-pembro", "chl-bv-relapse"],
    },
  ],
  comparabilityHeadline: "Nine direct randomized comparisons anchor each setting, while nivolumab plus AVD and PET-guided BrECADD have not been compared head to head.",
  comparabilityNarrative: {
    text: "Head-to-head trials directly compare combined modality against omitting radiation in early disease (HD16, H10), nivolumab plus AVD against BV-AVD (SWOG S1826: 2-year PFS 92% vs 83%, HR 0.45), BrECADD against escalated BEACOPP (HD21: four-year PFS 94.3% vs 90.9%), BV-AVD against ABVD (ECHELON-1: 6-year OS 93.9% vs 89.4%), dropping bleomycin in RATHL, and pembrolizumab against brentuximab vedotin in relapse (KEYNOTE-204). However, no randomized trial directly compares nivolumab plus AVD with PET-guided BrECADD in untreated advanced disease.",
    claims: [
      "chl-hd16-pfs",
      "chl-h10-f",
      "chl-swog-pfs",
      "chl-hd21-pfs",
      "chl-echelon-os",
      "chl-rathl-os",
      "chl-keynote-pfs",
      "chl-no-direct",
    ],
  },
  options: {
    "chl-short-combined": {
      shortName: "2× ABVD + 20 Gy IFRT (GHSG favourable)",
      studyLabel: "GHSG HD10 & HD16",
      comparisonLabel: "Head-to-head vs Omitting IFRT",
      cardSummary: {
        text: "As effective as four cycles and 30 Gy with lower acute toxicity in HD10 (five-year FFTF 91.1% vs 93.0%, no OS difference) and higher five-year PFS than omitting radiation in HD16 (93.4% vs 86.1%).",
        claims: ["chl-hd10-regimens", "chl-hd10-cycles", "chl-hd10-os", "chl-hd16-pfs"],
      },
      detailNarrative: {
        text: "GHSG HD10 established two cycles of ABVD plus 20 Gy involved-field radiotherapy as matching longer chemotherapy and 30 Gy radiation with fewer acute side effects, and HD16 showed that keeping radiotherapy after a negative PET preserved higher five-year progression-free survival.",
        claims: ["chl-hd10-regimens", "chl-hd10-toxicity", "chl-hd10-dose", "chl-hd16-pfs"],
      },
    },
    "chl-omit-field": {
      shortName: "Omit IFRT after negative PET (GHSG)",
      studyLabel: "GHSG HD16",
      comparisonLabel: "Head-to-head vs 2× ABVD + 20 Gy IFRT",
      cardSummary: {
        text: "Even after a negative interim PET in GHSG favourable disease, omitting involved-field radiotherapy reduced five-year progression-free survival from 93.4% to 86.1%.",
        claims: ["chl-hd16-pfs"],
      },
      detailNarrative: {
        text: "In GHSG HD16, skipping radiotherapy after two cycles of ABVD and a negative PET traded away seven percentage points of five-year disease control compared with combined modality therapy.",
        claims: ["chl-hd16-pfs"],
      },
    },
    "chl-inrt-f": {
      shortName: "ABVD + INRT (EORTC favourable, PET-)",
      studyLabel: "EORTC H10",
      comparisonLabel: "Head-to-head vs ABVD alone",
      cardSummary: {
        text: "Delivered 99.0% five-year progression-free survival compared with 87.1% for ABVD alone in favourable PET-negative early disease.",
        claims: ["chl-h10-f"],
      },
      detailNarrative: {
        text: "In EORTC/LYSA/FIL H10, adding involved-node radiotherapy after a negative interim PET maintained near-complete five-year disease control in favourable stage I–II disease.",
        claims: ["chl-h10-f"],
      },
    },
    "chl-omit-node-f": {
      shortName: "ABVD alone (EORTC favourable, PET-)",
      studyLabel: "EORTC H10",
      comparisonLabel: "Head-to-head vs ABVD + INRT",
      cardSummary: {
        text: "Omitting involved-node radiotherapy in favourable PET-negative disease reduced five-year progression-free survival to 87.1% versus 99.0% with combined treatment.",
        claims: ["chl-h10-f"],
      },
      detailNarrative: {
        text: "EORTC H10 showed a substantial drop in five-year progression-free survival when involved-node radiotherapy was omitted after a negative PET in favourable disease.",
        claims: ["chl-h10-f"],
      },
    },
    "chl-inrt": {
      shortName: "ABVD + INRT (EORTC unfavourable, PET-)",
      studyLabel: "EORTC H10",
      comparisonLabel: "Head-to-head vs ABVD alone",
      cardSummary: {
        text: "Numerically favoured combined treatment over ABVD alone (5-year PFS 92.1% vs 89.6%), though the confidence interval left the exact size of benefit uncertain (HR 1.45 for omission).",
        claims: ["chl-h10-u"],
      },
      detailNarrative: {
        text: "In EORTC unfavourable PET-negative early disease, continuing to involved-node radiotherapy gave higher 5-year progression-free survival than ABVD alone, while ABVD alone failed to establish non-inferiority.",
        claims: ["chl-h10-u"],
      },
    },
    "chl-omit-node-u": {
      shortName: "ABVD alone (EORTC unfavourable, PET-)",
      studyLabel: "EORTC H10",
      comparisonLabel: "Head-to-head vs ABVD + INRT",
      cardSummary: {
        text: "Did not establish non-inferiority against combined treatment in unfavourable PET-negative disease (5-year PFS 89.6% vs 92.1%, HR 1.45).",
        claims: ["chl-h10-u"],
      },
      detailNarrative: {
        text: "In EORTC H10 unfavourable early disease after a negative PET, ABVD alone could not rule out a clinically important loss of disease control compared with adding involved-node radiotherapy.",
        claims: ["chl-h10-u"],
      },
    },
    "chl-escalate": {
      shortName: "Escalate to BEACOPP + INRT (PET+)",
      studyLabel: "EORTC H10",
      comparisonLabel: "Head-to-head vs Continuing ABVD + INRT",
      cardSummary: {
        text: "After a positive interim PET in early disease, switching to escalated BEACOPP plus INRT raised five-year progression-free survival from 77.4% to 90.6%.",
        claims: ["chl-h10-pos"],
      },
      detailNarrative: {
        text: "Across favourable and unfavourable early stages with a positive interim PET after two cycles of ABVD, escalating to BEACOPP improved five-year disease control compared with continuing ABVD plus involved-node radiotherapy.",
        claims: ["chl-h10-pos"],
      },
    },
    "chl-pet-positive-abvd": {
      shortName: "Continue ABVD + INRT (PET+)",
      studyLabel: "EORTC H10",
      comparisonLabel: "Head-to-head vs Escalating to BEACOPP",
      cardSummary: {
        text: "Had lower five-year progression-free survival (77.4% vs 90.6%) than switching to escalated BEACOPP after a positive interim PET.",
        claims: ["chl-h10-pos"],
      },
      detailNarrative: {
        text: "Continuing ABVD plus involved-node radiotherapy after a positive interim PET produced lower five-year disease control in EORTC H10 than escalating chemotherapy.",
        claims: ["chl-h10-pos"],
      },
    },
    "chl-nivo-avd": {
      shortName: "Nivolumab + AVD (advanced)",
      studyLabel: "SWOG S1826",
      comparisonLabel: "Head-to-head vs BV-AVD",
      cardSummary: {
        text: "Improved 2-year progression-free survival over BV-AVD (92% vs 83%, HR 0.45) with less sensory neuropathy (29% vs 56%) and fewer full discontinuations (7.6% vs 12.0%), though grade 3+ neutropenia was higher (48% vs 26%).",
        claims: ["chl-swog-pfs", "chl-swog-neuropathy", "chl-swog-stop", "chl-swog-neutropenia"],
      },
      detailNarrative: {
        text: "In SWOG S1826 across ages 12 and older with stage III–IV disease, nivolumab plus AVD beat brentuximab vedotin plus AVD on 2-year progression-free survival while 2-year overall survival was 99% vs 98% at 2.1 years median follow-up. No randomized trial directly compares nivolumab plus AVD with PET-guided BrECADD.",
        claims: ["chl-swog-pfs", "chl-swog-os", "chl-swog-neuropathy", "chl-no-direct"],
      },
      watchFor: {
        text: "Grade 3 or higher neutropenia occurred in 48% on nivolumab plus AVD versus 26% on BV-AVD, and follow-up remains early at 2.1 years.",
        claims: ["chl-swog-neutropenia", "chl-swog-os"],
      },
    },
    "chl-brecadd": {
      shortName: "PET-guided BrECADD (advanced, age 18–60)",
      studyLabel: "GHSG HD21",
      comparisonLabel: "Head-to-head vs Escalated BEACOPP",
      cardSummary: {
        text: "Improved four-year progression-free survival (94.3% vs 90.9%) and lowered treatment-related morbidity (42% vs 59%) versus escalated BEACOPP, with four-year overall survival 98.6% vs 98.2%.",
        claims: ["chl-hd21-pfs", "chl-hd21-morbidity", "chl-hd21-os"],
      },
      detailNarrative: {
        text: "For adults aged 18 to 60 with untreated advanced classical Hodgkin lymphoma, GHSG HD21 showed PET-guided BrECADD improved both disease control and tolerability over escalated BEACOPP. No direct randomized trial compares BrECADD with nivolumab plus AVD.",
        claims: ["chl-hd21-pfs", "chl-hd21-morbidity", "chl-hd21-os", "chl-no-direct"],
      },
    },
    "chl-beacopp": {
      shortName: "PET-guided escalated BEACOPP",
      studyLabel: "GHSG HD21",
      comparisonLabel: "Head-to-head vs PET-guided BrECADD",
      cardSummary: {
        text: "Had lower four-year progression-free survival (90.9% vs 94.3%) and higher treatment-related morbidity (59% vs 42%) than BrECADD in HD21.",
        claims: ["chl-hd21-pfs", "chl-hd21-morbidity"],
      },
      detailNarrative: {
        text: "Escalated BEACOPP was outperformed on both progression-free survival and treatment-related morbidity by PET-guided BrECADD in GHSG HD21, with similar four-year survival.",
        claims: ["chl-hd21-pfs", "chl-hd21-morbidity", "chl-hd21-os"],
      },
    },
    "chl-bv-avd": {
      shortName: "Brentuximab vedotin + AVD",
      studyLabel: "ECHELON-1 & SWOG S1826",
      comparisonLabel: "Head-to-head vs ABVD & Nivo-AVD",
      cardSummary: {
        text: "Improved 6-year overall survival over ABVD in ECHELON-1 (93.9% vs 89.4%, HR 0.59), but had shorter 2-year PFS (83% vs 92%) and more neuropathy (56% vs 29%) than nivolumab plus AVD in SWOG S1826.",
        claims: ["chl-echelon-os", "chl-swog-pfs", "chl-swog-neuropathy"],
      },
      detailNarrative: {
        text: "BV-AVD demonstrated mature 6-year overall survival and progression-free survival gains (HR 0.68) over ABVD in ECHELON-1, but was subsequently beaten on 2-year progression-free survival and tolerability by nivolumab plus AVD in SWOG S1826.",
        claims: ["chl-echelon-os", "chl-echelon-pfs", "chl-swog-pfs", "chl-echelon-neuropathy"],
      },
      watchFor: {
        text: "Peripheral neuropathy occurred in 67% vs 43% and febrile neutropenia in 19% vs 8% compared with ABVD in ECHELON-1.",
        claims: ["chl-echelon-neuropathy", "chl-echelon-fever"],
      },
    },
    "chl-abvd": {
      shortName: "Start ABVD (advanced)",
      studyLabel: "ECHELON-1",
      comparisonLabel: "Head-to-head vs BV-AVD",
      cardSummary: {
        text: "Caused fewer grade 3 or higher adverse events than BV-AVD (66% vs 83%) but had lower 6-year overall survival (89.4% vs 93.9%, HR 0.59 favouring BV-AVD).",
        claims: ["chl-echelon-severe", "chl-echelon-os"],
      },
      detailNarrative: {
        text: "Starting ABVD avoids brentuximab vedotin's higher acute grade 3+ toxicity and neuropathy, but ECHELON-1 showed superior 6-year overall survival for BV-AVD.",
        claims: ["chl-echelon-severe", "chl-echelon-os"],
      },
    },
    "chl-drop-bleomycin": {
      shortName: "De-escalate to AVD after negative PET",
      studyLabel: "RATHL",
      comparisonLabel: "Head-to-head vs Continuing ABVD",
      cardSummary: {
        text: "Matched continuing ABVD on 7-year overall survival (93.5% vs 93.2%) and met non-inferiority on 3-year PFS (84.3% vs 85.5%) while reducing severe lung events (1% vs 3%).",
        claims: ["chl-rathl-os", "chl-rathl-pfs", "chl-rathl-lung"],
      },
      detailNarrative: {
        text: "In RATHL after two cycles of ABVD and a negative interim PET, omitting bleomycin preserved 7-year overall survival and 3-year progression-free survival within the 5% non-inferiority margin while lowering severe pulmonary toxicity.",
        claims: ["chl-rathl-os", "chl-rathl-pfs", "chl-rathl-lung"],
      },
    },
    "chl-continue-bleomycin": {
      shortName: "Continue ABVD after negative PET",
      studyLabel: "RATHL",
      comparisonLabel: "Head-to-head vs Dropping bleomycin",
      cardSummary: {
        text: "Carried more severe pulmonary or upper respiratory events (3% vs 1%) without improving 7-year overall survival (93.2% vs 93.5%) after a negative interim PET.",
        claims: ["chl-rathl-lung", "chl-rathl-os"],
      },
      detailNarrative: {
        text: "Continuing bleomycin after a negative interim PET in RATHL added severe lung toxicity without a survival advantage over switching to AVD.",
        claims: ["chl-rathl-lung", "chl-rathl-os"],
      },
    },
    "chl-consolidation": {
      shortName: "BV consolidation after transplant",
      studyLabel: "AETHERA",
      comparisonLabel: "vs Placebo after autologous transplant",
      cardSummary: {
        text: "Increased five-year progression-free survival after high-risk autologous transplant (59% vs 41% with placebo), with peripheral sensory neuropathy in 56% vs 16% and neutropenia in 35% vs 12%.",
        claims: ["chl-aethera-pfs", "chl-aethera-neuropathy", "chl-aethera-neutropenia"],
      },
      detailNarrative: {
        text: "In brentuximab-naive patients at high risk of relapse after autologous stem-cell transplant, AETHERA showed durable five-year progression-free survival benefit for BV consolidation, balanced against substantial neuropathy and neutropenia.",
        claims: ["chl-aethera-pfs", "chl-aethera-neuropathy", "chl-aethera-neutropenia"],
      },
      watchFor: {
        text: "Peripheral sensory neuropathy affected 56% (vs 16% on placebo) and neutropenia affected 35% (vs 12%).",
        claims: ["chl-aethera-neuropathy", "chl-aethera-neutropenia"],
      },
    },
    "chl-pembro": {
      shortName: "Pembrolizumab (relapsed / refractory)",
      studyLabel: "KEYNOTE-204",
      comparisonLabel: "Head-to-head vs Brentuximab vedotin",
      cardSummary: {
        text: "Lengthened median progression-free survival over brentuximab vedotin (13.2 vs 8.3 months) with less grade 3–5 neuropathy (1% vs 3%), but more grade 3–5 pneumonitis (4% vs 1%) and serious adverse events (16% vs 11%).",
        claims: ["chl-keynote-pfs", "chl-keynote-neuropathy", "chl-keynote-lung", "chl-keynote-serious"],
      },
      detailNarrative: {
        text: "For patients with relapsed or refractory classical Hodgkin lymphoma after transplant or ineligible for transplant, KEYNOTE-204 directly favoured pembrolizumab over brentuximab vedotin on progression-free survival while shifting toxicity toward immune pneumonitis rather than neuropathy or neutropenia.",
        claims: ["chl-keynote-pfs", "chl-keynote-neuropathy", "chl-keynote-lung", "chl-keynote-serious"],
      },
      watchFor: {
        text: "Grade 3–5 treatment-related pneumonitis occurred in 4% vs 1% and serious treatment-related adverse events in 16% vs 11%.",
        claims: ["chl-keynote-lung", "chl-keynote-serious"],
      },
    },
    "chl-bv-relapse": {
      shortName: "Brentuximab vedotin (relapsed / refractory)",
      studyLabel: "KEYNOTE-204",
      comparisonLabel: "Head-to-head vs Pembrolizumab",
      cardSummary: {
        text: "Had shorter median progression-free survival than pembrolizumab (8.3 vs 13.2 months) and more grade 3–5 neutropenia (7% vs 2%), though grade 3–5 pneumonitis was lower (1% vs 4%).",
        claims: ["chl-keynote-pfs", "chl-keynote-neutropenia", "chl-keynote-lung"],
      },
      detailNarrative: {
        text: "Brentuximab vedotin remains an active option in relapsed classical Hodgkin lymphoma with lower pneumonitis risk than pembrolizumab, though KEYNOTE-204 favoured pembrolizumab for progression-free survival.",
        claims: ["chl-keynote-pfs", "chl-keynote-lung", "chl-keynote-neutropenia"],
      },
    },
  },
  visitPrompt: "“Given my exact stage, age, interim PET plan, and prior therapies, how do we balance disease control against nerve, lung, and long-term radiation risks across these regimens?”",
  reviewedOn: "2026-12-20",
};
