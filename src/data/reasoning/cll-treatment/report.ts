import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Chronic Lymphocytic Leukaemia (CLL).
 * Covers first-line fixed-duration vs continuous targeted therapies and relapsed/refractory BTK and venetoclax pathways.
 */
export const report: DecisionReportNarrative = {
  decisionId: "cll-treatment-decision",
  questionTitle: "Fixed-duration or continuous targeted therapy for first-line and relapsed CLL?",
  lede: {
    text: "Modern chronic lymphocytic leukaemia treatment turns on line of therapy, fitness, TP53 or del(17p) status, and whether you want time-limited venetoclax-based therapy or a continuous BTK inhibitor—balancing infection, neutropenia, and cardiac risks against direct head-to-head trial comparisons.",
    claims: [
      "cll-cll17-vo",
      "cll-alpine-pfs",
      "cll-alpine-cardiac",
      "cll-cll14-safety",
    ],
  },
  optionGroups: [
    {
      id: "first-line-time-limited",
      label: "First-line fixed-duration & MRD-guided combinations",
      summary: "Time-limited venetoclax with obinutuzumab, fixed-duration or MRD-guided ibrutinib plus venetoclax, and the GAIA/CLL13 triplet.",
      options: [
        "cll-venetoclax-obinutuzumab",
        "cll-venetoclax-obinutuzumab-ibrutinib",
        "cll-ibrutinib-venetoclax",
        "cll-ibrutinib-venetoclax-mrd-guided",
      ],
    },
    {
      id: "first-line-continuous-and-cit",
      label: "First-line continuous BTK inhibitors & chemoimmunotherapy",
      summary: "Continuous acalabrutinib (with or without obinutuzumab), zanubrutinib, or ibrutinib, alongside chemoimmunotherapy comparator evidence.",
      options: [
        "cll-acalabrutinib-obinutuzumab",
        "cll-acalabrutinib-alone",
        "cll-zanubrutinib-first-line",
        "cll-ibrutinib-continuous",
        "cll-chemoimmunotherapy",
      ],
    },
    {
      id: "relapsed-btk-inhibitors",
      label: "Relapsed/refractory continuous BTK inhibitors",
      summary: "Head-to-head comparisons of zanubrutinib and acalabrutinib against ibrutinib when no prior BTK inhibitor has been given.",
      options: [
        "cll-zanubrutinib-relapsed",
        "cll-acalabrutinib-relapsed",
        "cll-ibrutinib-relapsed",
      ],
    },
    {
      id: "relapsed-venetoclax-regimens",
      label: "Relapsed/refractory venetoclax combinations",
      summary: "Fixed-duration venetoclax with rituximab and adding pirtobrutinib to venetoclax plus rituximab.",
      options: [
        "cll-venetoclax-rituximab",
        "cll-pirtobrutinib-venetoclax-rituximab",
      ],
    },
  ],
  comparabilityHeadline: "Eight direct randomized comparisons anchor key first-line and relapsed forks, while zanubrutinib vs acalabrutinib and double-exposed CLL lack head-to-head trials.",
  comparabilityNarrative: {
    text: "Eight direct randomized comparisons anchor specific forks: CLL17 compared fixed-duration venetoclax regimens against continuous ibrutinib (interim 3-year PFS 81.1% and 79.4% vs 81.0%), ELEVATE-TN compared acalabrutinib with versus without obinutuzumab (HR 0.58), ALPINE and ELEVATE-RR compared zanubrutinib and acalabrutinib against ibrutinib in relapsed CLL, and BRUIN CLL-322 tested adding pirtobrutinib to venetoclax-rituximab (HR 0.547). However, no randomized trial compares zanubrutinib directly against acalabrutinib, either second-generation BTK inhibitor against fixed-duration venetoclax-obinutuzumab, fixed-duration venetoclax-rituximab against a continuous BTK inhibitor, or treatments after both drug classes.",
    claims: [
      "cll-cll17-vo",
      "cll-cll17-vi",
      "cll-elevate-tn-ao-vs-a",
      "cll-alpine-pfs",
      "cll-elevate-rr-pfs",
      "cll-bruin-322-pfs",
      "cll-no-zanubrutinib-vs-acalabrutinib",
      "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab",
      "cll-no-venetoclax-rituximab-vs-btk-inhibitor",
      "cll-no-randomised-double-exposed",
    ],
  },
  options: {
    "cll-venetoclax-obinutuzumab": {
      shortName: "Venetoclax + obinutuzumab (1 yr, 1L)",
      studyLabel: "CLL14 / GAIA-CLL13 / CLL17",
      comparisonLabel: "Head-to-head vs Ibrutinib & triplet",
      cardSummary: {
        text: "One-year fixed-duration regimen with durable PFS over chemoimmunotherapy (CLL14 median 76.2 vs 36.4 months, HR 0.40; GAIA 5-year PFS 69.8% vs 50.7%) and interim non-inferior 3-year PFS vs continuous ibrutinib (81.1% vs 81.0%).",
        claims: ["cll-cll14-pfs", "cll-cll13-gv-pfs", "cll-cll17-vo"],
      },
      detailNarrative: {
        text: "Approved in the US, EU, and by NICE, venetoclax plus obinutuzumab prolonged progression-free survival over chlorambucil-obinutuzumab in CLL14 and chemoimmunotherapy in fit patients without TP53 aberrations in GAIA/CLL13, and met interim non-inferiority against continuous ibrutinib in CLL17. Six-year OS in CLL14 (78.7% vs 69.2%, HR 0.69) did not exclude no difference, and CLL17 OS (91.5% vs 95.7% at 3 years) is an untested interim secondary endpoint.",
        claims: [
          "cll-cll14-pfs",
          "cll-cll14-os",
          "cll-cll13-gv-pfs",
          "cll-cll13-gv-os",
          "cll-cll17-vo",
          "cll-cll17-vo-os",
          "cll-nice-ta1119",
        ],
      },
      watchFor: {
        text: "Grade 3–4 neutropenia occurred in 52.8% and grade 3–4 infections in 17.5% in CLL14; del(17p), unmutated IGHV, and nodes of 5 cm or larger were linked to shorter PFS.",
        claims: ["cll-cll14-safety", "cll-cll14-prognosis"],
      },
    },
    "cll-venetoclax-obinutuzumab-ibrutinib": {
      shortName: "Venetoclax + obinutuzumab + ibrutinib (1L fit)",
      studyLabel: "GAIA / CLL13",
      comparisonLabel: "Head-to-head vs Venetoclax + obinutuzumab",
      cardSummary: {
        text: "In fit patients without TP53 aberrations, adding ibrutinib raised 5-year PFS over venetoclax-obinutuzumab (81.3% vs 69.8%) without a 5-year overall survival difference (94.3% vs 93.6%), at the cost of more severe infections.",
        claims: ["cll-cll13-giv-vs-gv", "cll-cll13-giv-vs-gv-os", "cll-cll13-infection"],
      },
      detailNarrative: {
        text: "GAIA/CLL13 showed longer 5-year progression-free survival with the triplet versus both chemoimmunotherapy (81.3% vs 50.7%) and venetoclax-obinutuzumab (81.3% vs 69.8%), while 5-year overall survival was virtually identical (94.3% vs 93.6%).",
        claims: ["cll-cll13-giv-pfs", "cll-cll13-giv-vs-gv", "cll-cll13-giv-vs-gv-os"],
      },
      watchFor: {
        text: "Grade 3 and 4 infections were more frequent with the triplet (21.2%) than with venetoclax plus obinutuzumab (13.2%).",
        claims: ["cll-cll13-infection"],
      },
    },
    "cll-ibrutinib-venetoclax": {
      shortName: "Ibrutinib + venetoclax (fixed duration, 1L)",
      studyLabel: "GLOW / CLL17",
      comparisonLabel: "Head-to-head vs Continuous ibrutinib",
      cardSummary: {
        text: "All-oral fixed-duration therapy prolonged PFS (66-month 51.7% vs 18.1%) and OS (79.0% vs 60.8%) over chlorambucil-obinutuzumab in GLOW and met interim non-inferiority vs continuous ibrutinib in CLL17 (3-year PFS 79.4% vs 81.0%).",
        claims: ["cll-glow-pfs", "cll-glow-os", "cll-cll17-vi"],
      },
      detailNarrative: {
        text: "Authorised in the EU and recommended by NICE (though not a US labelled combination on the US ibrutinib label), fixed-duration ibrutinib plus venetoclax outperformed chlorambucil-obinutuzumab in older/comorbid patients without TP53 aberrations in GLOW and matched continuous ibrutinib on interim 3-year PFS and OS (96.0% vs 95.7%) in CLL17.",
        claims: [
          "cll-glow-pfs",
          "cll-glow-os",
          "cll-cll17-vi",
          "cll-cll17-vi-os",
          "cll-eu-label-ibrutinib-venetoclax",
          "cll-nice-ta891",
          "cll-us-label-ibrutinib",
        ],
      },
      watchFor: {
        text: "Grade 3+ adverse events occurred in 75.5% in GLOW, including a treatment-related death from cardiac failure, pneumonia, and sinus node dysfunction; not US-labelled as a combination.",
        claims: ["cll-glow-safety", "cll-us-label-ibrutinib"],
      },
    },
    "cll-ibrutinib-venetoclax-mrd-guided": {
      shortName: "Ibrutinib + venetoclax (MRD-guided, 1L fit)",
      studyLabel: "FLAIR",
      comparisonLabel: "Head-to-head vs FCR",
      cardSummary: {
        text: "In fit patients, MRD-guided ibrutinib plus venetoclax sharply extended PFS (HR 0.13) and reduced deaths (HR 0.31) compared with FCR, but caused far more cardiac serious adverse events (10.7% vs 0.4%).",
        claims: ["cll-flair-pfs", "cll-flair-os", "cll-flair-cardiac"],
      },
      detailNarrative: {
        text: "FLAIR personalized treatment length by measurable residual disease and outperformed fludarabine, cyclophosphamide, and rituximab for both progression-free survival (HR 0.13 at 43.7 months) and overall survival (9 vs 25 deaths, HR 0.31).",
        claims: ["cll-flair-pfs", "cll-flair-os"],
      },
      watchFor: {
        text: "Cardiac serious adverse events occurred in 10.7% with ibrutinib plus venetoclax versus 0.4% with FCR.",
        claims: ["cll-flair-cardiac"],
      },
    },
    "cll-acalabrutinib-obinutuzumab": {
      shortName: "Acalabrutinib + obinutuzumab (continuous, 1L)",
      studyLabel: "ELEVATE-TN",
      comparisonLabel: "Head-to-head vs Acalabrutinib alone",
      cardSummary: {
        text: "Extended 72-month PFS (78.0% vs 17.2%) and OS (83.9% vs 74.7%, HR 0.62) over obinutuzumab-chlorambucil and prolonged PFS over acalabrutinib alone (HR 0.58), though OS over monotherapy was uncertain (hazard ratio of 0.69).",
        claims: ["cll-elevate-tn-ao-pfs", "cll-elevate-tn-ao-os", "cll-elevate-tn-ao-vs-a", "p91-et-os-combo"],
      },
      detailNarrative: {
        text: "Approved in the US and EU (with no NICE recommendation because no company submission was made), continuous acalabrutinib plus obinutuzumab outperformed both chlorambucil-obinutuzumab and acalabrutinib monotherapy on progression-free survival at 74.5 months follow-up.",
        claims: [
          "cll-elevate-tn-ao-pfs",
          "cll-elevate-tn-ao-vs-a",
          "cll-elevate-tn-ao-os",
          "p91-et-os-combo",
          "cll-nice-ta689-obinutuzumab",
        ],
      },
      watchFor: {
        text: "Grade 3 or higher neutropenia occurred in 30% with acalabrutinib plus obinutuzumab versus 9% with acalabrutinib alone.",
        claims: ["cll-elevate-tn-safety"],
      },
    },
    "cll-acalabrutinib-alone": {
      shortName: "Acalabrutinib alone (continuous, 1L)",
      studyLabel: "ELEVATE-TN",
      comparisonLabel: "Head-to-head vs Acalabrutinib + obinutuzumab",
      cardSummary: {
        text: "Achieved 72-month PFS of 61.5% vs 17.2% against obinutuzumab-chlorambucil—including in unmutated IGHV and del(17p)/TP53—with less neutropenia (9%) than adding obinutuzumab (30%) but shorter PFS than the doublet.",
        claims: [
          "cll-elevate-tn-a-pfs",
          "cll-elevate-tn-uighv",
          "cll-elevate-tn-tp53",
          "cll-elevate-tn-safety",
          "cll-elevate-tn-ao-vs-a",
        ],
      },
      detailNarrative: {
        text: "Single-agent continuous acalabrutinib is approved in the US and EU and recommended by NICE for TP53-aberrant disease or when chemoimmunotherapy is unsuitable. In ELEVATE-TN, 6-year OS did not clearly differ from obinutuzumab-chlorambucil (hazard ratio of 0.89), and no RCT compares it directly to zanubrutinib or venetoclax-obinutuzumab.",
        claims: [
          "cll-elevate-tn-a-pfs",
          "p91-et-os-mono",
          "cll-nice-ta689-monotherapy",
          "cll-no-zanubrutinib-vs-acalabrutinib",
          "cll-no-acalabrutinib-vs-venetoclax-obinutuzumab",
        ],
      },
    },
    "cll-zanubrutinib-first-line": {
      shortName: "Zanubrutinib (continuous, 1L)",
      studyLabel: "SEQUOIA",
      comparisonLabel: "vs Bendamustine + rituximab",
      cardSummary: {
        text: "Extended PFS over bendamustine-rituximab at 61.2 months (HR 0.29; HR 0.21 in unmutated IGHV) and achieved 70.7% 60-month PFS in a single-arm del(17p)/TP53 cohort, with no 60-month OS difference (85.8% vs 85.0%).",
        claims: ["cll-sequoia-pfs", "cll-sequoia-unmutated", "cll-sequoia-tp53", "cll-sequoia-os"],
      },
      detailNarrative: {
        text: "Approved in the US and EU and recommended by NICE for TP53-aberrant or chemoimmunotherapy-unsuitable untreated CLL, continuous zanubrutinib markedly delayed progression in SEQUOIA. No randomized trial compares it directly with acalabrutinib or fixed-duration venetoclax-obinutuzumab.",
        claims: [
          "cll-sequoia-pfs",
          "cll-sequoia-os",
          "cll-nice-ta931",
          "cll-no-zanubrutinib-vs-acalabrutinib",
          "cll-no-zanubrutinib-vs-venetoclax-obinutuzumab",
        ],
      },
      watchFor: {
        text: "Atrial fibrillation occurred in 7.1% of zanubrutinib-treated patients by 61.2 months of follow-up in SEQUOIA.",
        claims: ["cll-sequoia-af"],
      },
    },
    "cll-ibrutinib-continuous": {
      shortName: "Ibrutinib (continuous, 1L)",
      studyLabel: "CLL17",
      comparisonLabel: "Head-to-head vs Fixed-duration venetoclax",
      cardSummary: {
        text: "Continuous ibrutinib delivered 81.0% 3-year PFS and 95.7% 3-year interim OS in CLL17, matching fixed-duration venetoclax regimens on interim PFS, though relapsed trials showed higher cardiac toxicity than newer BTK inhibitors.",
        claims: ["cll-cll17-vo", "cll-cll17-vo-os", "cll-alpine-cardiac", "cll-elevate-rr-af"],
      },
      detailNarrative: {
        text: "CLL17 is the sole randomized comparison of continuous BTK inhibition against fixed-duration venetoclax regimens, showing high 3-year PFS (81.0%) and interim OS (95.7%) with continuous ibrutinib. Cardiac and atrial fibrillation disadvantages against zanubrutinib and acalabrutinib come from relapsed-setting trials.",
        claims: ["cll-cll17-vo", "cll-cll17-vo-os", "cll-alpine-cardiac", "cll-elevate-rr-af"],
      },
      watchFor: {
        text: "In relapsed trials, ibrutinib caused more atrial fibrillation/flutter than zanubrutinib (17.0% vs 7.1%) and acalabrutinib (16.0% vs 9.4%), plus 6 vs 0 cardiac deaths in ALPINE.",
        claims: ["cll-alpine-cardiac", "cll-elevate-rr-af"],
      },
    },
    "cll-chemoimmunotherapy": {
      shortName: "Chemoimmunotherapy / FCR (1L fit)",
      studyLabel: "GAIA-CLL13 / FLAIR",
      comparisonLabel: "Head-to-head vs Targeted regimens",
      cardSummary: {
        text: "Showed shorter PFS than venetoclax-obinutuzumab (5-year 50.7% vs 69.8%), the GAIA triplet (50.7% vs 81.3%), and MRD-guided ibrutinib-venetoclax (HR 0.13), though 5-year OS matched venetoclax-obinutuzumab (90.7% vs 93.6%).",
        claims: ["cll-cll13-gv-pfs", "cll-cll13-giv-pfs", "cll-flair-pfs", "cll-cll13-gv-os"],
      },
      detailNarrative: {
        text: "In fit patients without TP53 aberrations, fludarabine, cyclophosphamide, and rituximab (FCR) was outperformed on progression-free survival by targeted combinations across GAIA/CLL13 and FLAIR, and had more deaths than MRD-guided ibrutinib-venetoclax in FLAIR.",
        claims: ["cll-cll13-gv-pfs", "cll-cll13-gv-os", "cll-flair-pfs", "cll-flair-os"],
      },
    },
    "cll-zanubrutinib-relapsed": {
      shortName: "Zanubrutinib (relapsed, BTK-naive)",
      studyLabel: "ALPINE",
      comparisonLabel: "Head-to-head vs Ibrutinib",
      cardSummary: {
        text: "Prolonged PFS over ibrutinib (HR 0.68 overall; HR 0.51 in del(17p)/TP53) with higher response rate (85.6% vs 75.4%) and fewer cardiac events (25.9% vs 35.5%), while OS did not clearly differ (HR 0.77).",
        claims: ["cll-alpine-pfs", "cll-alpine-tp53", "cll-alpine-orr", "cll-alpine-cardiac", "cll-alpine-os"],
      },
      detailNarrative: {
        text: "Directly randomized against ibrutinib in relapsed/refractory CLL, zanubrutinib improved progression-free survival including in del(17p)/TP53 disease (36-month PFS 59.2% vs 38.5%) and lowered atrial fibrillation/flutter (7.1% vs 17.0%) with zero versus six cardiac deaths. No RCT compares zanubrutinib directly with acalabrutinib or venetoclax-rituximab.",
        claims: [
          "cll-alpine-pfs",
          "cll-alpine-tp53",
          "cll-alpine-cardiac",
          "cll-alpine-os",
          "cll-no-zanubrutinib-vs-acalabrutinib",
          "cll-no-venetoclax-rituximab-vs-btk-inhibitor",
        ],
      },
    },
    "cll-acalabrutinib-relapsed": {
      shortName: "Acalabrutinib (relapsed, BTK-naive)",
      studyLabel: "ELEVATE-RR",
      comparisonLabel: "Head-to-head vs Ibrutinib",
      cardSummary: {
        text: "Met non-inferiority to ibrutinib for PFS in del(17p)/del(11q) disease (median 38.4 months in both arms, HR 1.00) with less atrial fibrillation/flutter (9.4% vs 16.0%) and fewer adverse-event discontinuations (14.7% vs 21.3%).",
        claims: ["cll-elevate-rr-pfs", "cll-elevate-rr-af", "cll-elevate-rr-discontinuation"],
      },
      detailNarrative: {
        text: "In previously treated CLL with del(17p) or del(11q), ELEVATE-RR established non-inferior progression-free survival and improved cardiac tolerability over ibrutinib, without a clear overall survival difference (HR 0.82). Direct head-to-head comparisons against zanubrutinib and venetoclax-rituximab are absent.",
        claims: [
          "cll-elevate-rr-pfs",
          "cll-elevate-rr-os",
          "cll-elevate-rr-af",
          "cll-no-zanubrutinib-vs-acalabrutinib",
          "cll-no-venetoclax-rituximab-vs-btk-inhibitor",
        ],
      },
    },
    "cll-ibrutinib-relapsed": {
      shortName: "Ibrutinib (relapsed, BTK-naive)",
      studyLabel: "ALPINE / ELEVATE-RR",
      comparisonLabel: "Head-to-head vs Zanubrutinib & Acalabrutinib",
      cardSummary: {
        text: "Matched acalabrutinib on PFS (median 38.4 months) in ELEVATE-RR but had shorter PFS than zanubrutinib in ALPINE (HR 0.68) and higher atrial fibrillation rates than both newer BTK inhibitors.",
        claims: ["cll-elevate-rr-pfs", "cll-alpine-pfs", "cll-alpine-cardiac", "cll-elevate-rr-af"],
      },
      detailNarrative: {
        text: "Head-to-head relapsed trials showed overall survival did not clearly differ from acalabrutinib (HR 0.82) or zanubrutinib (HR 0.77), but ibrutinib carried higher cardiac and atrial fibrillation toxicity and shorter PFS than zanubrutinib.",
        claims: ["cll-elevate-rr-os", "cll-alpine-os", "cll-alpine-pfs", "cll-alpine-cardiac", "cll-elevate-rr-af"],
      },
      watchFor: {
        text: "Higher rates of atrial fibrillation/flutter (17.0% in ALPINE; 16.0% in ELEVATE-RR) and 6 cardiac deaths in ALPINE versus none on zanubrutinib.",
        claims: ["cll-alpine-cardiac", "cll-elevate-rr-af"],
      },
    },
    "cll-venetoclax-rituximab": {
      shortName: "Venetoclax + rituximab (2 yrs, relapsed)",
      studyLabel: "MURANO",
      comparisonLabel: "vs Bendamustine + rituximab",
      cardSummary: {
        text: "Two-year fixed-duration therapy prolonged PFS (median 54.7 vs 17.0 months, HR 0.17) and 7-year overall survival (69.6% vs 51.0%) over bendamustine-rituximab, including in del(17p) disease.",
        claims: ["cll-murano-pfs", "cll-murano-os", "cll-murano-17p"],
      },
      detailNarrative: {
        text: "MURANO proved durable progression-free and 7-year overall survival gains over bendamustine-rituximab in relapsed/refractory CLL, including with 17p deletion (2-year PFS 81.5% vs 27.8%). It has not been directly compared against a continuous BTK inhibitor, and no completed RCT covers double-exposed CLL.",
        claims: [
          "cll-murano-pfs",
          "cll-murano-os",
          "cll-murano-17p",
          "cll-no-venetoclax-rituximab-vs-btk-inhibitor",
          "cll-no-randomised-double-exposed",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 tumour lysis syndrome occurred in 3.1% (6 of 194 patients) in MURANO, requiring ramp-up monitoring.",
        claims: ["cll-murano-tls"],
      },
    },
    "cll-pirtobrutinib-venetoclax-rituximab": {
      shortName: "Pirtobrutinib + venetoclax + rituximab (relapsed)",
      studyLabel: "BRUIN CLL-322",
      comparisonLabel: "Head-to-head vs Venetoclax + rituximab",
      cardSummary: {
        text: "Adding pirtobrutinib to venetoclax-rituximab prolonged PFS (24-month 87% vs 72%, HR 0.547), including after prior covalent BTK therapy, while overall survival remains immature (HR 0.891).",
        claims: ["cll-bruin-322-pfs", "cll-bruin-322-prior-btk", "p196-bruin-os-claim"],
      },
      detailNarrative: {
        text: "In BRUIN CLL-322, adding the non-covalent BTK inhibitor pirtobrutinib extended median progression-free survival (not reached vs 39.7 months) consistently across covalent BTK-pretreated patients. Overall survival follow-up is still too early to tell, and double-exposed patients are not covered by a completed RCT.",
        claims: [
          "cll-bruin-322-pfs",
          "cll-bruin-322-prior-btk",
          "p196-bruin-os-claim",
          "cll-no-randomised-double-exposed",
        ],
      },
      watchFor: {
        text: "Grade 3 or higher adverse events occurred in 79% vs 73% with venetoclax-rituximab alone, with grade 3+ tumour lysis syndrome in 1% vs 4% and atrial fibrillation/flutter in 3% in each group.",
        claims: ["cll-bruin-322-safety"],
      },
    },
  },
  visitPrompt: "“Given my TP53/del(17p) and IGHV results, heart history, and prior therapies, how should we weigh fixed-duration venetoclax therapy against a continuous BTK inhibitor—and which options are available and funded here?”",
  reviewedOn: "2026-12-20",
};
