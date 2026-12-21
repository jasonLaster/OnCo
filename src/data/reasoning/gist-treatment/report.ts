import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Gastrointestinal Stromal Tumour (GIST).
 * Covers adjuvant imatinib duration, first-line genotype-guided therapy, and second- to fourth-line kinase inhibitors.
 */
export const report: DecisionReportNarrative = {
  decisionId: "gist-treatment-decision",
  questionTitle: "Which targeted therapy and duration fit your GIST mutation and line of treatment?",
  lede: {
    text: "GIST treatment is anchored by tumour mutation testing—specifically KIT exon 11, KIT exon 9, and PDGFRA D842V—alongside whether you are preventing recurrence after high-risk surgery or choosing first-, second-, third-, or fourth-line kinase inhibition for advanced disease.",
    claims: ["gist-ssg-os", "gist-standard-dose", "gist-d842v-first", "gist-intrigue-pfs"],
  },
  optionGroups: [
    {
      id: "adjuvant-after-surgery",
      label: "Adjuvant imatinib after high-risk surgery",
      summary: "Comparing 3 years versus 1 year of imatinib, and whether to continue to 6 years after completing 3.",
      options: ["gist-adjuvant-three", "gist-adjuvant-one", "gist-adjuvant-six"],
    },
    {
      id: "advanced-first-line",
      label: "First-line targeted therapy for advanced GIST",
      summary: "Imatinib dosing by KIT exon 11 vs exon 9 status, and avapritinib for imatinib-resistant PDGFRA D842V.",
      options: ["gist-imatinib-standard", "gist-imatinib-high", "gist-avapritinib"],
    },
    {
      id: "second-line-after-imatinib",
      label: "Second-line options after imatinib",
      summary: "Direct head-to-head trial evidence comparing sunitinib and ripretinib, plus exploratory ctDNA mutation patterns.",
      options: ["gist-sunitinib", "gist-ripretinib-second"],
    },
    {
      id: "later-lines",
      label: "Third- and fourth-line kinase inhibitors",
      summary: "Regorafenib after imatinib and sunitinib, followed by ripretinib in fourth line.",
      options: ["gist-regorafenib", "gist-ripretinib-fourth"],
    },
  ],
  comparabilityHeadline: "Direct trials compare 3 vs 1 year of adjuvant imatinib (SSGXVIII/AIO) and second-line sunitinib vs ripretinib (INTRIGUE); other lines are placebo-controlled or single-arm.",
  comparabilityNarrative: {
    text: "SSGXVIII/AIO directly proved 36 months of adjuvant imatinib improved 10-year overall survival over 12 months (79.0% vs 65.3%, HR 0.55). After imatinib failure in advanced GIST, INTRIGUE directly compared ripretinib against sunitinib and showed no overall progression-free (8.0 vs 8.3 months) or overall survival (HR 0.86) superiority, though exploratory blood DNA subgroups diverged sharply by secondary KIT resistance mutation; prospective confirmation for activation-loop selection is still pending.",
    claims: [
      "gist-ssg-os",
      "gist-intrigue-pfs",
      "gist-intrigue-os",
      "gist-insight-pending",
    ],
  },
  options: {
    "gist-adjuvant-three": {
      shortName: "3 years of adjuvant imatinib",
      studyLabel: "SSGXVIII/AIO",
      comparisonLabel: "Head-to-head vs 1 year imatinib",
      cardSummary: {
        text: "Improved 10-year overall survival (79.0% vs 65.3%, HR 0.55) and 10-year recurrence-free survival (52.5% vs 41.8%, HR 0.66) over 1 year in high-risk resected GIST.",
        claims: ["gist-ssg-os", "gist-ssg-rfs"],
      },
      detailNarrative: {
        text: "At 119 months median follow-up in SSGXVIII/AIO, 36 months of adjuvant imatinib improved both recurrence-free and overall survival compared with 12 months. Guidelines exclude PDGFRA D842V and KIT/PDGFRA wild-type tumours from adjuvant imatinib.",
        claims: ["gist-ssg-os", "gist-ssg-rfs", "gist-adjuvant-resistance"],
      },
      watchFor: {
        text: "Discontinuation for reasons other than recurrence was higher with 36 months than 12 months (25.8% vs 12.6%).",
        claims: ["gist-ssg-stop"],
      },
    },
    "gist-adjuvant-one": {
      shortName: "1 year of adjuvant imatinib",
      studyLabel: "ACOSOG Z9001 / SSGXVIII",
      comparisonLabel: "Head-to-head vs 3 years imatinib",
      cardSummary: {
        text: "Improved 1-year recurrence-free survival over placebo (98% vs 83%, HR 0.35), but 36 months proved longer 10-year survival in SSGXVIII/AIO.",
        claims: ["gist-z9001-rfs", "gist-ssg-os"],
      },
      detailNarrative: {
        text: "ACOSOG Z9001 established adjuvant imatinib over placebo for recurrence-free survival (with similar interim 1-year OS, 99.2% vs 99.7%), before SSGXVIII/AIO showed 36 months extended 10-year overall survival over 12 months.",
        claims: ["gist-z9001-rfs", "gist-z9001-os", "gist-ssg-os"],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 30.9% on adjuvant imatinib versus 18.3% on placebo in ACOSOG Z9001.",
        claims: ["gist-z9001-ae"],
      },
    },
    "gist-adjuvant-six": {
      shortName: "Continue adjuvant imatinib to 6 years",
      studyLabel: "IMADGIST",
      comparisonLabel: "vs Stopping at 3 years",
      cardSummary: {
        text: "Improved disease-free survival (HR 0.40 at 55 months median follow-up) after tolerating three years of adjuvant imatinib, without an overall survival difference.",
        claims: ["gist-imadgist-dfs", "gist-imadgist-os"],
      },
      detailNarrative: {
        text: "In IMADGIST, extending adjuvant imatinib from 3 to 6 years reduced recurrence risk (HR 0.40), though overall survival did not differ between continuing and stopping.",
        claims: ["gist-imadgist-dfs", "gist-imadgist-os"],
      },
    },
    "gist-imatinib-standard": {
      shortName: "First-line imatinib 400 mg daily",
      studyLabel: "MetaGIST / SWOG S0033",
      comparisonLabel: "vs 400 mg twice daily",
      cardSummary: {
        text: "Standard first-line dose for KIT exon 11 advanced GIST; twice-daily dosing did not improve overall survival (HR 1.00) and caused more severe toxicity.",
        claims: ["gist-standard-dose", "gist-meta-os", "gist-s0033-ae"],
      },
      detailNarrative: {
        text: "In MetaGIST (EORTC 62005 and SWOG S0033), once-daily 400 mg achieved the same overall survival as 800 mg daily with fewer severe toxicities; dose effect on progression-free survival depended on KIT exon 9 status, and benefit in wild-type GIST remains uncertain.",
        claims: ["gist-meta-os", "gist-meta-interaction", "gist-wild-type"],
      },
    },
    "gist-imatinib-high": {
      shortName: "First-line imatinib 400 mg twice daily (KIT exon 9)",
      studyLabel: "MetaGIST / EORTC 62005",
      comparisonLabel: "vs 400 mg once daily",
      cardSummary: {
        text: "Recommended for KIT exon 9 disease; prolonged progression-free survival in MetaGIST (HR 0.58), without an overall survival gain (HR 1.00) and with more dose reductions (60% vs 16%).",
        claims: ["gist-high-dose", "gist-meta-exon9", "gist-meta-os", "gist-eortc-reduce"],
      },
      detailNarrative: {
        text: "For advanced KIT exon 9 GIST, 800 mg daily lengthened progression-free survival over 400 mg daily in MetaGIST (HR 0.58), though SWOG S0033 (median 51 vs 55 months) and MetaGIST showed no overall survival difference.",
        claims: ["gist-high-dose", "gist-meta-exon9", "gist-s0033-os"],
      },
      watchFor: {
        text: "In EORTC 62005, 60% on twice-daily imatinib required dose reductions versus 16% on once-daily dosing.",
        claims: ["gist-eortc-reduce"],
      },
    },
    "gist-avapritinib": {
      shortName: "Avapritinib (PDGFRA D842V)",
      studyLabel: "NAVIGATOR",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Recommended from first line for PDGFRA D842V disease; 51 of 56 responded with 34 months median progression-free survival, alongside cognitive effects (57%) and intracranial bleeding (5%).",
        claims: [
          "gist-d842v-first",
          "gist-navigator-response",
          "gist-navigator-pfs",
          "gist-navigator-cognitive",
          "gist-navigator-bleeding",
        ],
      },
      detailNarrative: {
        text: "SEOM-GEIS recommends avapritinib for advanced PDGFRA D842V GIST regardless of prior therapy based on NAVIGATOR's single-arm outcomes (median OS not reached; median PFS 34 months).",
        claims: [
          "gist-d842v-any-line",
          "gist-navigator-response",
          "gist-navigator-pfs",
          "gist-navigator-os",
        ],
      },
      watchFor: {
        text: "Cognitive effects occurred in 57%, intracranial bleeding in 5%, and 23% stopped avapritinib for treatment-related adverse events.",
        claims: [
          "gist-navigator-cognitive",
          "gist-navigator-bleeding",
          "gist-navigator-stop",
        ],
      },
    },
    "gist-sunitinib": {
      shortName: "Second-line sunitinib",
      studyLabel: "Demetri Phase 3 / INTRIGUE",
      comparisonLabel: "Head-to-head vs Ripretinib (and vs Placebo)",
      cardSummary: {
        text: "Extended time to progression over placebo (26.6 vs 6.4 weeks) and matched ripretinib overall in INTRIGUE (8.3 vs 8.0 months), with longer PFS in KIT exon 9 and exon 13/14 subgroups.",
        claims: [
          "gist-sunitinib-ttp",
          "gist-intrigue-pfs",
          "gist-intrigue-exon9",
          "gist-intrigue-pocket",
        ],
      },
      detailNarrative: {
        text: "Sunitinib remains the established second-line standard after imatinib. In INTRIGUE it outperformed ripretinib in KIT exon 9 (13.8 vs 5.5 months) and exploratory ctDNA KIT exon 11 plus 13/14 mutations (15.0 vs 4.0 months), though ripretinib led in exon 11 plus 17/18 mutations (14.2 vs 1.5 months). PEAK (bezuclastinib + sunitinib) results were not posted on ClinicalTrials.gov at last check.",
        claims: [
          "gist-intrigue-exon9",
          "gist-intrigue-pocket",
          "gist-intrigue-loop",
          "gist-peak-registry",
        ],
      },
      watchFor: {
        text: "Carries a boxed warning for serious liver injury requiring liver tests; grade 3–4 adverse events were 67% vs 43% with ripretinib in INTRIGUE, and grade 3–4 fatigue was 10% in the pivotal trial.",
        claims: [
          "gist-sunitinib-hepatotoxicity",
          "gist-intrigue-ae",
          "gist-sunitinib-fatigue",
        ],
      },
    },
    "gist-ripretinib-second": {
      shortName: "Second-line ripretinib (exploratory ctDNA context)",
      studyLabel: "INTRIGUE",
      comparisonLabel: "Head-to-head vs Sunitinib",
      cardSummary: {
        text: "Did not beat sunitinib overall on PFS (8.0 vs 8.3 months) or OS (35.5 vs 31.5 months, HR 0.86), but had fewer grade 3–4 events (43% vs 67%) and longer exploratory PFS in KIT exon 11 + 17/18 ctDNA (14.2 vs 1.5 months).",
        claims: [
          "gist-intrigue-pfs",
          "gist-intrigue-os",
          "gist-intrigue-ae",
          "gist-intrigue-loop",
        ],
      },
      detailNarrative: {
        text: "INTRIGUE missed its overall superiority goal against sunitinib, and sunitinib had longer PFS in KIT exon 9 and ATP-binding pocket (exon 13/14) mutations. Exploratory ctDNA selection for activation-loop (exon 17/18) mutations favoured ripretinib (HR 0.22), but no completed prospective trial has yet confirmed this.",
        claims: [
          "gist-intrigue-pfs",
          "gist-intrigue-exon9",
          "gist-intrigue-pocket",
          "gist-intrigue-loop",
          "gist-insight-pending",
        ],
      },
      watchFor: {
        text: "Shorter PFS than sunitinib in KIT exon 9 (5.5 vs 13.8 months) and exon 11 + 13/14 (sunitinib 15.0 vs ripretinib 4.0 months) subgroups; prospective ctDNA confirmation is pending.",
        claims: ["gist-intrigue-exon9", "gist-intrigue-pocket", "gist-insight-pending"],
      },
    },
    "gist-regorafenib": {
      shortName: "Third-line regorafenib",
      studyLabel: "GRID / VOYAGER",
      comparisonLabel: "vs Placebo (and vs Avapritinib)",
      cardSummary: {
        text: "Prolonged PFS over placebo after imatinib and sunitinib (4.8 vs 0.9 months, HR 0.27) and was not beaten by avapritinib in VOYAGER (avapritinib 4.2 vs regorafenib 5.6 months).",
        claims: ["gist-grid-pfs", "gist-voyager-pfs"],
      },
      detailNarrative: {
        text: "GRID established third-line regorafenib for progression-free survival against placebo (interim OS HR 0.77 was not statistically significant), and VOYAGER showed similar 12-month survival versus avapritinib (67.4% vs 68.2%).",
        claims: ["gist-grid-pfs", "gist-grid-os", "gist-voyager-pfs", "gist-voyager-os"],
      },
      watchFor: {
        text: "Boxed warning for serious liver injury requiring liver monitoring; grade 3+ drug-related adverse events occurred in 61.4% vs 13.6% on placebo.",
        claims: ["gist-regorafenib-hepatotoxicity", "gist-grid-ae"],
      },
    },
    "gist-ripretinib-fourth": {
      shortName: "Fourth-line ripretinib",
      studyLabel: "INVICTUS",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged PFS over placebo after three or more kinase inhibitors (6.3 vs 1.0 months, HR 0.15), with median OS 15.1 vs 6.6 months (HR 0.36, not formally tested).",
        claims: ["gist-invictus-pfs", "gist-invictus-os"],
      },
      detailNarrative: {
        text: "In INVICTUS for fourth-line or later advanced GIST, ripretinib markedly extended progression-free survival against placebo with low serious treatment-related adverse events (9% vs 7%).",
        claims: ["gist-invictus-pfs", "gist-invictus-os", "gist-invictus-ae"],
      },
      watchFor: {
        text: "Serious treatment-related adverse events occurred in 9% with ripretinib versus 7% with placebo; OS was not formally tested under the trial hierarchy.",
        claims: ["gist-invictus-ae", "gist-invictus-os"],
      },
    },
  },
  visitPrompt: "“What is my exact KIT or PDGFRA mutation (including exon 9, exon 11, or D842V), and if disease has progressed on imatinib, should we check secondary resistance mutations before choosing the next kinase inhibitor?”",
  reviewedOn: "2026-12-20",
};
