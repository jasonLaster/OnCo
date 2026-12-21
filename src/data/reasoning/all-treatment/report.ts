import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Acute Lymphoblastic Leukaemia (ALL).
 * Covers B-cell Ph-negative consolidation, Ph-positive frontline, relapsed/refractory B-cell, and T-cell ALL.
 */
export const report: DecisionReportNarrative = {
  decisionId: "all-treatment-decision",
  questionTitle: "Which treatment pathway fits your acute lymphoblastic leukaemia subtype and phase?",
  lede: {
    text: "Evidence in acute lymphoblastic leukaemia branches sharply by lineage (B-cell vs T-cell), Philadelphia chromosome status, age, and treatment phase—combining randomized gains for blinatumomab, inotuzumab ozogamicin, ponatinib, and nelarabine with single-arm CAR T-cell cohorts and key organ-toxicity trade-offs.",
    claims: [
      "all-e1910-os",
      "all-phallcon-mrdcr",
      "all-inovate-cr",
      "all-zuma3-cr",
      "all-aall0434-dfs",
    ],
  },
  optionGroups: [
    {
      id: "b-cell-ph-negative-consolidation",
      label: "B-cell Ph-negative consolidation (MRD-negative)",
      summary: "Adding blinatumomab to consolidation chemotherapy versus chemotherapy alone in adults without measurable residual disease.",
      options: ["all-blina-consolidation", "all-chemo-consolidation"],
    },
    {
      id: "ph-positive-frontline",
      label: "Newly diagnosed Philadelphia-positive ALL",
      summary: "Tyrosine kinase inhibitors paired with reduced-intensity chemotherapy or blinatumomab.",
      options: [
        "all-ponatinib-blina",
        "all-ponatinib-chemo",
        "all-imatinib-chemo",
        "all-dasatinib-blina",
      ],
    },
    {
      id: "relapsed-refractory-b-cell",
      label: "Relapsed or refractory B-cell ALL",
      summary: "Targeted antibody therapies, salvage chemotherapy, and CAR T-cell options by age group.",
      options: [
        "all-blina-relapse",
        "all-inotuzumab",
        "all-chemo-relapse",
        "all-brexu",
        "all-tisa",
      ],
    },
    {
      id: "t-cell-frontline",
      label: "Newly diagnosed T-cell ALL",
      summary: "Adding nelarabine to frontline therapy in children and young adults versus adult trial evidence.",
      options: [
        "all-nelarabine-young",
        "all-no-nelarabine-young",
        "all-nelarabine-adult",
      ],
    },
  ],
  comparabilityHeadline: "Five randomized trials anchor specific subtype pairs, while cross-class choices in Ph-positive and relapsed ALL lack direct head-to-head trials.",
  comparabilityNarrative: {
    text: "Direct randomized trials compare blinatumomab plus consolidation versus chemotherapy alone (E1910), ponatinib versus imatinib with reduced-intensity chemotherapy (PhALLCON), blinatumomab or inotuzumab ozogamicin versus intensive salvage chemotherapy (TOWER and INO-VATE ALL), and frontline nelarabine versus no nelarabine in children and young adults with T-cell ALL (AALL0434). Registry searches found no randomized comparison of dasatinib plus blinatumomab against ponatinib regimens, no direct trial of blinatumomab versus inotuzumab ozogamicin, and no completed randomized trial comparing CAR T-cell therapy with antibody-based salvage.",
    claims: [
      "all-e1910-os",
      "all-phallcon-mrdcr",
      "all-tower-os",
      "all-inovate-cr",
      "all-aall0434-dfs",
      "all-no-dasatinib-ponatinib",
      "all-no-blina-ino",
      "all-no-cart-antibody",
    ],
  },
  options: {
    "all-blina-consolidation": {
      shortName: "Blinatumomab + consolidation chemo",
      studyLabel: "ECOG-ACRIN E1910",
      comparisonLabel: "Head-to-head vs Consolidation chemo",
      cardSummary: {
        text: "Improved three-year overall survival (85% vs 68%) and relapse-free survival (80% vs 64%) in MRD-negative adults, with higher grade 3+ neurologic or psychiatric toxicity (23% vs 5%).",
        claims: ["all-e1910-os", "all-e1910-rfs", "all-e1910-neuro"],
      },
      detailNarrative: {
        text: "In ECOG-ACRIN E1910 for adults with Ph-negative B-cell ALL and no measurable residual disease, adding blinatumomab to consolidation chemotherapy lifted three-year overall survival to 85% versus 68% and relapse-free survival to 80% versus 64%.",
        claims: ["all-e1910-os", "all-e1910-rfs"],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-related neurologic or psychiatric adverse events affected 23% with blinatumomab plus chemotherapy versus 5% with chemotherapy alone.",
        claims: ["all-e1910-neuro"],
      },
    },
    "all-chemo-consolidation": {
      shortName: "Consolidation chemo alone",
      studyLabel: "ECOG-ACRIN E1910",
      comparisonLabel: "Head-to-head vs Blinatumomab + chemo",
      cardSummary: {
        text: "Three-year overall survival was shorter than when blinatumomab was added (68% vs 85%), though grade 3+ neurologic or psychiatric events were lower (5% vs 23%).",
        claims: ["all-e1910-os", "all-e1910-neuro"],
      },
      detailNarrative: {
        text: "In ECOG-ACRIN E1910, consolidation chemotherapy without blinatumomab yielded lower three-year overall survival (68% vs 85%) and relapse-free survival (64% vs 80%) in MRD-negative Ph-negative B-cell ALL.",
        claims: ["all-e1910-os", "all-e1910-rfs"],
      },
    },
    "all-ponatinib-blina": {
      shortName: "Ponatinib + blinatumomab",
      studyLabel: "GIMEMA ALL2820",
      comparisonLabel: "vs Imatinib + chemotherapy",
      cardSummary: {
        text: "Improved two-year event-free survival (86% vs 67%) and MRD-free survival (68% vs 42%) over imatinib with chemotherapy; no randomized trial compares it against dasatinib plus blinatumomab.",
        claims: ["all-a2820-efs", "all-a2820-mrdfree", "all-no-dasatinib-ponatinib"],
      },
      detailNarrative: {
        text: "For newly diagnosed Ph-positive B-cell ALL, ponatinib combined with blinatumomab achieved higher two-year event-free survival (86% vs 67%) and survival without measurable residual disease (68% vs 42%) compared with imatinib plus chemotherapy.",
        claims: ["all-a2820-efs", "all-a2820-mrdfree", "all-no-dasatinib-ponatinib"],
      },
    },
    "all-ponatinib-chemo": {
      shortName: "Ponatinib + reduced-intensity chemo",
      studyLabel: "PhALLCON",
      comparisonLabel: "Head-to-head vs Imatinib + chemo",
      cardSummary: {
        text: "More end-of-induction MRD-negative complete remissions than imatinib (34.4% vs 16.7%), without an established overall survival gain (HR 0.76); arterial occlusive events were 2.5% vs 1.2%.",
        claims: ["all-phallcon-mrdcr", "all-phallcon-os", "all-phallcon-aoe"],
      },
      detailNarrative: {
        text: "PhALLCON showed higher end-of-induction MRD-negative complete remission with ponatinib than imatinib alongside reduced-intensity chemotherapy (34.4% vs 16.7%), while overall survival did not differ significantly (HR 0.76). No randomized trial compares this against dasatinib plus blinatumomab.",
        claims: ["all-phallcon-mrdcr", "all-phallcon-os", "all-no-dasatinib-ponatinib"],
      },
      watchFor: {
        text: "Arterial occlusive events occurred in 2.5% with ponatinib versus 1.2% with imatinib in PhALLCON, a trial that excluded people with serious heart disease.",
        claims: ["all-phallcon-aoe"],
      },
    },
    "all-dasatinib-blina": {
      shortName: "Dasatinib followed by blinatumomab",
      studyLabel: "D-ALBA (GIMEMA LAL2116)",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "Chemotherapy-free single-arm cohort showing 60% molecular response after two blinatumomab cycles and 80.7% overall survival at 53 months median follow-up, with no randomized comparison against ponatinib.",
        claims: ["all-dalba-molresp", "all-dalba-os", "all-no-dasatinib-ponatinib"],
      },
      detailNarrative: {
        text: "In the single-arm D-ALBA study, dasatinib and glucocorticoids followed by blinatumomab reached a 60% molecular response after two cycles, with 80.7% overall survival and 75.8% disease-free survival at 53 months median follow-up. No randomized trial compares it against ponatinib regimens.",
        claims: ["all-dalba-molresp", "all-dalba-os", "all-dalba-dfs", "all-no-dasatinib-ponatinib"],
      },
    },
    "all-blina-relapse": {
      shortName: "Blinatumomab (relapsed/refractory)",
      studyLabel: "TOWER",
      comparisonLabel: "Head-to-head vs Salvage chemo",
      cardSummary: {
        text: "Extended median overall survival (7.7 vs 4.0 months) and full-recovery complete remissions (34% vs 16%) over salvage chemotherapy; grade 3+ cytokine release syndrome occurred in 5%.",
        claims: ["all-tower-os", "all-tower-cr", "all-tower-crs"],
      },
      detailNarrative: {
        text: "In TOWER for heavily pretreated adults with Ph-negative B-cell ALL, blinatumomab prolonged median overall survival to 7.7 versus 4.0 months and raised complete remission with full count recovery within twelve weeks to 34% versus 16%. No randomized trial compares it directly with inotuzumab ozogamicin or CAR T-cell therapy.",
        claims: ["all-tower-os", "all-tower-cr", "all-no-blina-ino", "all-no-cart-antibody"],
      },
      watchFor: {
        text: "Grade 3 or higher cytokine release syndrome occurred in 5% of patients receiving blinatumomab in TOWER (serious adverse events in 4%).",
        claims: ["all-tower-crs"],
      },
    },
    "all-inotuzumab": {
      shortName: "Inotuzumab ozogamicin (relapsed/refractory)",
      studyLabel: "INO-VATE ALL",
      comparisonLabel: "Head-to-head vs Salvage chemo",
      cardSummary: {
        text: "Higher complete remission (80.7% vs 29.4%), transplant bridge rate (39.6% vs 10.5%), and two-year overall survival (22.8% vs 10.0%) than salvage chemo, offset by liver sinusoidal obstruction syndrome (22% vs 3% after transplant).",
        claims: ["all-inovate-cr", "all-inovate-hsct", "all-inovate-os", "all-inovate-vod-hsct"],
      },
      detailNarrative: {
        text: "In INO-VATE ALL, inotuzumab ozogamicin produced more complete remissions (80.7% vs 29.4%), deeper MRD clearance among responders (78.4% vs 28.1%), more direct bridges to stem-cell transplant (39.6% vs 10.5%), and higher two-year survival (22.8% vs 10.0%) than intensive chemotherapy, without a direct randomized comparison against blinatumomab or CAR T-cell therapy.",
        claims: [
          "all-inovate-cr",
          "all-inovate-mrd",
          "all-inovate-hsct",
          "all-inovate-os",
          "all-no-blina-ino",
          "all-no-cart-antibody",
        ],
      },
      watchFor: {
        text: "Liver veno-occlusive disease (sinusoidal obstruction syndrome) affected 23 of 164 patients overall and 22% of those proceeding to stem-cell transplant (versus 3% after chemotherapy), including fatal cases.",
        claims: ["all-inovate-vod", "all-inovate-vod-hsct"],
      },
    },
    "all-brexu": {
      shortName: "Brexucabtagene autoleucel CAR T-cell",
      studyLabel: "ZUMA-3",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In treated adults, 71% achieved remission with 18.2 months median overall survival and 40% five-year survival in pooled phases, alongside 24% grade 3+ CRS and 25% grade 3+ neurological events.",
        claims: ["all-zuma3-cr", "all-zuma3-os", "all-zuma3-os-5y", "all-zuma3-crs"],
      },
      detailNarrative: {
        text: "ZUMA-3 is a single-arm study of brexucabtagene autoleucel in adults with relapsed or refractory B-cell ALL: 71% of treated adults reached complete remission or CRi at 16.4 months median follow-up, median overall survival was 18.2 months, and pooled five-year survival was 40%. No completed randomized trial compares CAR T-cell therapy against blinatumomab or inotuzumab.",
        claims: ["all-zuma3-cr", "all-zuma3-os", "all-zuma3-os-5y", "all-no-cart-antibody"],
      },
      watchFor: {
        text: "Grade 3 or higher cytokine release syndrome occurred in 24% and grade 3 or higher neurological events in 25% of treated adults in ZUMA-3.",
        claims: ["all-zuma3-crs"],
      },
    },
    "all-tisa": {
      shortName: "Tisagenlecleucel CAR T-cell (age 3–25)",
      studyLabel: "ELIANA",
      comparisonLabel: "Single-arm cohort (no control)",
      cardSummary: {
        text: "In infused children and young adults, 81% reached remission within 3 months and 76% were alive at 12 months (5-year OS 55.0% censored for transplant, 62.4% uncensored); CRS occurred in 77%.",
        claims: ["all-eliana-orr", "all-eliana-os-12m", "all-eliana-os-5y", "all-eliana-crs"],
      },
      detailNarrative: {
        text: "In single-arm ELIANA for infused children and young adults with relapsed or refractory B-cell ALL, overall remission within 3 months was 81%, 12-month survival was 76%, and 5-year estimated overall survival was 55.0% when censoring for subsequent transplant (62.4% uncensored). No completed randomized trial compares it with antibody salvage.",
        claims: ["all-eliana-orr", "all-eliana-os-12m", "all-eliana-os-5y", "all-no-cart-antibody"],
      },
      watchFor: {
        text: "Cytokine release syndrome occurred in 77% of infused patients (48% received tocilizumab) and neurologic events occurred in 40%, with no cerebral oedema reported.",
        claims: ["all-eliana-crs", "all-eliana-neuro"],
      },
    },
    "all-nelarabine-young": {
      shortName: "Frontline nelarabine (T-cell, age ≤31)",
      studyLabel: "COG AALL0434",
      comparisonLabel: "Head-to-head vs No nelarabine",
      cardSummary: {
        text: "Raised five-year disease-free survival from 82.1% to 88.2% and lowered CNS relapse from 6.9% to 1.3% in children and young adults with intermediate/high-risk T-cell ALL, with similar overall toxicity.",
        claims: ["all-aall0434-dfs", "all-aall0434-cns", "all-aall0434-toxicity"],
      },
      detailNarrative: {
        text: "In COG AALL0434 for children and young adults with intermediate- or high-risk T-cell ALL, adding nelarabine to frontline therapy improved five-year disease-free survival (88.2% vs 82.1%) and reduced central nervous system relapse (1.3% vs 6.9%) with acceptable, similar toxicities across trial arms.",
        claims: ["all-aall0434-dfs", "all-aall0434-cns", "all-aall0434-toxicity"],
      },
    },
    "all-nelarabine-adult": {
      shortName: "Single-course nelarabine (adult T-cell)",
      studyLabel: "UKALL14",
      comparisonLabel: "vs Standard adult care",
      cardSummary: {
        text: "In adults with T-cell ALL, UKALL14 found no significant improvement in event-free survival (62.7% vs 58.2%, HR 0.86) or overall survival after 80.3 months median follow-up.",
        claims: ["all-ukall14-efs", "all-ukall14-os"],
      },
      detailNarrative: {
        text: "Unlike the paediatric and young-adult AALL0434 schedule, UKALL14 tested adding one course of nelarabine after induction in adults with T-cell ALL and found no clear improvement in event-free survival (HR 0.86) or overall survival at 80.3 months median follow-up.",
        claims: ["all-ukall14-efs", "all-ukall14-os"],
      },
    },
  },
  visitPrompt: "“Given my ALL lineage, Philadelphia chromosome status, MRD result, and age, which randomized options apply to my phase of care—and how do we balance neurologic, vascular, or liver risks against transplant plans?”",
  reviewedOn: "2026-12-20",
};
