import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Advanced Well-Differentiated Neuroendocrine Tumours.
 * Covers frontline somatostatin analogues (CLARINET, PROMID), higher-grade PRRT (NETTER-2), progressive midgut/pancreatic PRRT (NETTER-1, OCLURANDOM), and oral targeted therapies (RADIANT-3/4, CABINET, sunitinib).
 */
export const report: DecisionReportNarrative = {
  decisionId: "neuroendocrine-treatment-decision",
  questionTitle: "Which systemic or radioligand therapy fits advanced well-differentiated neuroendocrine tumours?",
  lede: {
    text: "Systemic therapy for advanced well-differentiated neuroendocrine tumours depends on primary site, tumour grade and Ki-67 index, somatostatin receptor expression, and prior progression—with multiple trials proving progression-free survival gains over placebo or octreotide, while overall survival benefits remain unestablished across randomized studies.",
    claims: [
      "net-clarinet-pfs",
      "net-netter2-pfs",
      "net-netter1-pfs",
      "net-radiant3-pfs",
      "net-cabinet-p-pfs",
      "net-netter1-os",
    ],
  },
  optionGroups: [
    {
      id: "first-line-low-proliferation",
      label: "First-line somatostatin analogues (lower-proliferation)",
      summary: "Placebo-controlled lanreotide and octreotide LAR for indolent grade 1–2 disease with Ki-67 below 10%.",
      options: ["net-lanreotide", "net-octreotide"],
    },
    {
      id: "first-line-higher-grade",
      label: "First-line higher-grade GEP-NETs (NETTER-2)",
      summary: "Head-to-head comparison of first-line lutetium-177 dotatate plus octreotide LAR versus high-dose octreotide LAR.",
      options: ["net-first-line-dotatate", "net-first-line-high-dose-octreotide"],
    },
    {
      id: "progressive-prrt",
      label: "Radioligand therapy after progression (PRRT)",
      summary: "Lutetium-177 dotatate for progressive receptor-positive midgut (NETTER-1) and pancreatic (OCLURANDOM) tumours.",
      options: ["net-midgut-dotatate", "net-pancreatic-dotatate"],
    },
    {
      id: "progressive-targeted-oral",
      label: "Oral targeted therapies after progression",
      summary: "Placebo-controlled everolimus (RADIANT-3/4), cabozantinib (CABINET), and sunitinib across pancreatic and extrapancreatic sites.",
      options: [
        "net-pancreatic-everolimus",
        "net-gi-lung-everolimus",
        "net-pancreatic-cabozantinib",
        "net-extrapancreatic-cabozantinib",
        "net-pancreatic-sunitinib",
      ],
    },
  ],
  comparabilityHeadline: "NETTER-2 directly compares first-line lutetium-177 dotatate against high-dose octreotide in higher-grade GEP-NETs; later-line drugs were mostly tested against placebo.",
  comparabilityNarrative: {
    text: "In first-line higher-grade receptor-positive GEP-NETs, NETTER-2 directly proved longer progression-free survival with lutetium-177 dotatate plus octreotide LAR versus high-dose octreotide LAR (median 22.8 vs 8.5 months, HR 0.276; overall survival immature). In progressive pancreatic tumours, everolimus, cabozantinib, and sunitinib each improved PFS against placebo, while no dedicated randomized trial directly compares initial lutetium dotatate against everolimus alone or cabozantinib alone.",
    claims: [
      "net-netter2-pfs",
      "net-netter2-os",
      "net-radiant3-pfs",
      "net-cabinet-p-pfs",
      "net-sun-investigator-pfs",
      "net-no-initial-dotatate-vs-everolimus",
      "net-no-initial-dotatate-vs-cabozantinib",
    ],
  },
  options: {
    "net-lanreotide": {
      shortName: "Lanreotide (first-line, Ki-67 < 10%)",
      studyLabel: "CLARINET",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged PFS over placebo in nonfunctioning receptor-positive enteropancreatic NETs (24-month PFS 65.1% vs 33.0%, HR 0.47); treatment-related diarrhoea occurred in 26% vs 9%.",
        claims: ["net-clarinet-pfs", "net-clarinet-diarrhoea"],
      },
      detailNarrative: {
        text: "In CLARINET for advanced nonfunctioning, somatostatin receptor-positive enteropancreatic NETs, lanreotide delayed progression versus placebo (median not reached vs 18.0 months, HR 0.47; 24-month PFS 65.1% vs 33.0%).",
        claims: ["net-clarinet-pfs", "net-clarinet-diarrhoea"],
      },
      watchFor: {
        text: "Treatment-related diarrhoea occurred in 26% with lanreotide versus 9% with placebo.",
        claims: ["net-clarinet-diarrhoea"],
      },
    },
    "net-octreotide": {
      shortName: "Octreotide LAR (first-line midgut)",
      studyLabel: "PROMID",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Delayed tumour progression in treatment-naive metastatic midgut NETs (median 14.3 vs 6 months, HR 0.34), without establishing longer overall survival (84.7 vs 83.7 months, HR 0.83).",
        claims: ["net-promid-ttp", "net-promid-os"],
      },
      detailNarrative: {
        text: "In PROMID for metastatic midgut neuroendocrine tumours, octreotide LAR extended median time to tumour progression over placebo (14.3 vs 6 months, HR 0.34). Long-term follow-up showed no statistically significant overall survival gain (HR 0.83).",
        claims: ["net-promid-ttp", "net-promid-os"],
      },
    },
    "net-first-line-dotatate": {
      shortName: "First-line Lu-177 dotatate + octreotide (G2/G3)",
      studyLabel: "NETTER-2",
      comparisonLabel: "Head-to-head vs high-dose octreotide",
      cardSummary: {
        text: "Extended median PFS over high-dose octreotide in higher-grade GEP-NETs (22.8 vs 8.5 months, HR 0.276); grade 3+ adverse events were 35% vs 27% and OS remains immature.",
        claims: ["net-netter2-pfs", "net-netter2-high-grade", "net-netter2-os"],
      },
      detailNarrative: {
        text: "In NETTER-2 for first-line higher-grade somatostatin receptor-positive GEP-NETs, lutetium-177 dotatate plus octreotide LAR lengthened median PFS over high-dose octreotide LAR (22.8 vs 8.5 months, HR 0.276). Overall survival was immature at the primary analysis.",
        claims: ["net-netter2-pfs", "net-netter2-high-grade", "net-netter2-os"],
      },
      watchFor: {
        text: "Grade 3 or worse adverse events occurred in 35% with lutetium-177 dotatate plus octreotide versus 27% with high-dose octreotide alone.",
        claims: ["net-netter2-high-grade"],
      },
    },
    "net-first-line-high-dose-octreotide": {
      shortName: "First-line high-dose octreotide (NETTER-2 control)",
      studyLabel: "NETTER-2",
      comparisonLabel: "Head-to-head vs Lu-177 dotatate",
      cardSummary: {
        text: "Control arm in NETTER-2 with shorter median PFS (8.5 months vs 22.8) than first-line lutetium-177 dotatate plus octreotide LAR.",
        claims: ["net-netter2-pfs"],
      },
      detailNarrative: {
        text: "In NETTER-2, high-dose octreotide LAR alone achieved a median progression-free survival of 8.5 months compared with 22.8 when lutetium-177 dotatate was added.",
        claims: ["net-netter2-pfs"],
      },
    },
    "net-midgut-dotatate": {
      shortName: "Lu-177 dotatate + octreotide (progressive midgut)",
      studyLabel: "NETTER-1",
      comparisonLabel: "vs High-dose octreotide LAR",
      cardSummary: {
        text: "Markedly prolonged PFS (20-month PFS 65.2% vs 10.8%, HR 0.21) and response rate (18% vs 3%) after octreotide progression; final OS was not statistically significant (HR 0.84).",
        claims: ["net-netter1-pfs", "net-netter1-response", "net-netter1-os"],
      },
      detailNarrative: {
        text: "In NETTER-1 for progressive receptor-positive midgut NETs, lutetium-177 dotatate plus octreotide LAR improved PFS (HR 0.21; median not reached vs 8.4 months) and response rate (18% vs 3%) over high-dose octreotide LAR. Final overall survival did not reach statistical significance (median 48.0 vs 36.3 months, HR 0.84).",
        claims: ["net-netter1-pfs", "net-netter1-response", "net-netter1-os"],
      },
      watchFor: {
        text: "Grade 3 or 4 lymphopenia occurred in 9% vs 0%, and myelodysplastic syndrome occurred in 2% (including 1 treatment-related death at 33 months).",
        claims: ["net-netter1-lymphopenia", "net-netter1-mds"],
      },
    },
    "net-pancreatic-dotatate": {
      shortName: "Lu-177 dotatate (progressive pancreatic)",
      studyLabel: "OCLURANDOM",
      comparisonLabel: "Non-comparative phase 2 arm",
      cardSummary: {
        text: "Achieved 80.5% 12-month PFS in progressive receptor-positive pancreatic NETs (44% grade 3–4 AEs); no dedicated RCT compares initial PRRT vs everolimus or cabozantinib.",
        claims: [
          "net-oclurandom-dotatate-pfs",
          "net-oclurandom-dotatate-high-grade",
          "net-no-initial-dotatate-vs-everolimus",
          "net-no-initial-dotatate-vs-cabozantinib",
        ],
      },
      detailNarrative: {
        text: "In OCLURANDOM for pretreated receptor-positive pancreatic NETs, 12-month progression-free survival with lutetium-177 dotatate was 80.5% (33 of 41 patients). No dedicated randomized trial compares initial lutetium dotatate directly against everolimus alone or cabozantinib alone.",
        claims: [
          "net-oclurandom-dotatate-pfs",
          "net-oclurandom-dotatate-high-grade",
          "net-no-initial-dotatate-vs-everolimus",
          "net-no-initial-dotatate-vs-cabozantinib",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 adverse events occurred in 44% of patients receiving lutetium-177 dotatate in OCLURANDOM.",
        claims: ["net-oclurandom-dotatate-high-grade"],
      },
    },
    "net-pancreatic-everolimus": {
      shortName: "Everolimus (progressive pancreatic)",
      studyLabel: "RADIANT-3",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged median PFS over placebo (11.0 vs 4.6 months, HR 0.35) without establishing longer OS (44.0 vs 37.7 months, HR 0.94); 13% discontinued for adverse events.",
        claims: ["net-radiant3-pfs", "net-radiant3-os", "net-radiant3-discontinuation"],
      },
      detailNarrative: {
        text: "In RADIANT-3 for progressive grade 1–2 pancreatic NETs, everolimus extended investigator-assessed median PFS to 11.0 months versus 4.6 months with placebo (HR 0.35), while final overall survival did not differ significantly (HR 0.94).",
        claims: ["net-radiant3-pfs", "net-radiant3-os", "net-no-initial-dotatate-vs-everolimus"],
      },
      watchFor: {
        text: "Grade 3–4 stomatitis occurred in 7% vs 0%, grade 3–4 pneumonitis in 2% vs 0%, and treatment-related discontinuation in 13% vs 2%.",
        claims: ["net-radiant3-stomatitis", "net-radiant3-pneumonitis", "net-radiant3-discontinuation"],
      },
    },
    "net-gi-lung-everolimus": {
      shortName: "Everolimus (progressive GI or lung)",
      studyLabel: "RADIANT-4",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged median PFS over placebo in nonfunctioning GI or lung NETs (11.0 vs 3.9 months, HR 0.48), while OS remained unestablished and grade 3–4 stomatitis occurred in 9% vs 0%.",
        claims: ["net-radiant4-pfs", "net-radiant4-os", "net-radiant4-stomatitis"],
      },
      detailNarrative: {
        text: "In RADIANT-4 for progressive nonfunctioning lung or gastrointestinal NETs, everolimus extended central median PFS over placebo (11.0 vs 3.9 months, HR 0.48). Neither interim (hazard ratio 0.64) nor final analyses established a statistically significant overall survival gain.",
        claims: ["net-radiant4-pfs", "net-radiant4-os", "report-net-radiant4-os-interim", "net-radiant4-stomatitis"],
      },
      watchFor: {
        text: "Grade 3 or 4 drug-related stomatitis affected 9% with everolimus versus 0% with placebo.",
        claims: ["net-radiant4-stomatitis"],
      },
    },
    "net-pancreatic-cabozantinib": {
      shortName: "Cabozantinib (progressive pancreatic)",
      studyLabel: "CABINET (pancreatic cohort)",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged median PFS over placebo after prior therapy (13.8 vs 4.4 months, HR 0.23; immature OS HR 0.95), with 65% vs 23% grade 3–4 treatment-related events.",
        claims: ["net-cabinet-p-pfs", "net-cabinet-p-os", "net-cabinet-p-high-grade"],
      },
      detailNarrative: {
        text: "In the CABINET pancreatic cohort (95 previously treated patients), cabozantinib lengthened median PFS to 13.8 months versus 4.4 months with placebo (HR 0.23), while immature overall survival did not show an advantage (HR 0.95).",
        claims: [
          "net-cabinet-p-pfs",
          "net-cabinet-p-os",
          "net-cabinet-p-high-grade",
          "net-cabinet-p-discontinue",
          "net-no-initial-dotatate-vs-cabozantinib",
        ],
      },
      watchFor: {
        text: "Grade 3–4 treatment-related adverse events affected 65% vs 23%, and 20% stopped cabozantinib for adverse events versus 0% on placebo.",
        claims: ["net-cabinet-p-high-grade", "net-cabinet-p-discontinue"],
      },
    },
    "net-extrapancreatic-cabozantinib": {
      shortName: "Cabozantinib (progressive extrapancreatic)",
      studyLabel: "CABINET (extrapancreatic cohort)",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged median PFS over placebo after prior therapy (8.4 vs 3.9 months, HR 0.38; immature OS HR 0.86), with 62% vs 27% grade 3+ treatment-related events and 31% discontinuation.",
        claims: [
          "net-cabinet-ep-pfs",
          "net-cabinet-ep-os",
          "net-cabinet-ep-high-grade",
          "net-cabinet-ep-discontinue",
        ],
      },
      detailNarrative: {
        text: "In the CABINET extrapancreatic cohort (203 previously treated patients across GI, lung, and other sites), cabozantinib extended median PFS to 8.4 months versus 3.9 months with placebo (HR 0.38), with immature overall survival (HR 0.86).",
        claims: [
          "net-cabinet-ep-pfs",
          "net-cabinet-ep-os",
          "net-cabinet-ep-high-grade",
          "net-cabinet-ep-discontinue",
        ],
      },
      watchFor: {
        text: "Grade 3+ treatment-related adverse events affected 62% vs 27%, and adverse events led 31% on cabozantinib to discontinue versus 15% on placebo.",
        claims: ["net-cabinet-ep-high-grade", "net-cabinet-ep-discontinue"],
      },
    },
    "net-pancreatic-sunitinib": {
      shortName: "Sunitinib (progressive pancreatic)",
      studyLabel: "Phase 3 trial (Raymond / Faivre)",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Prolonged investigator-assessed median PFS over placebo (11.4 vs 5.5 months, HR 0.42); final 5-year survival update with 69% crossover did not establish longer OS (HR 0.73).",
        claims: ["net-sun-investigator-pfs", "net-sun-os"],
      },
      detailNarrative: {
        text: "In progressive pancreatic NETs, sunitinib prolonged median PFS over placebo (11.4 vs 5.5 months, HR 0.42) in a trial that stopped early. At final 5-year follow-up with 69% placebo crossover, overall survival did not reach statistical significance (median 38.6 vs 29.1 months, HR 0.73).",
        claims: ["net-sun-investigator-pfs", "net-sun-os"],
      },
    },
  },
  visitPrompt: "“Given my primary site, tumour grade, Ki-67 index, and somatostatin receptor scan, how should we sequence somatostatin analogues, lutetium-177 dotatate, and oral targeted agents—and what side effects would change our choice?”",
  reviewedOn: "2026-12-20",
};
