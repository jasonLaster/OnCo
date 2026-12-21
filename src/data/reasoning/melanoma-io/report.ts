import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narratives for Melanoma Immunotherapy & Targeted Therapy.
 * Exports BOTH models from the `melanoma-io` slice:
 *  1. `melanomaIoReport` (`melanoma-io-decision`): Stage IIB–IIC adjuvant & advanced first/later-line sequencing.
 *  2. `melanomaStageIiiPerioperativeReport` (`melanoma-stage-iii-perioperative-decision`): Resectable stage III neoadjuvant & adjuvant care.
 */
export const melanomaIoReport: DecisionReportNarrative = {
  decisionId: "melanoma-io-decision",
  questionTitle: "Which immunotherapy or BRAF-targeted sequence fits stage IIB–IIC or advanced melanoma?",
  lede: {
    text: "In resected stage IIB–IIC melanoma, adjuvant PD-1 therapy cuts recurrence risk without mature overall survival data yet; in advanced melanoma, direct trials anchor immunotherapy combinations against nivolumab alone and prove that starting with nivolumab plus ipilimumab before dabrafenib plus trametinib improves 2-year survival in BRAF V600-mutant disease.",
    claims: [
      "melanoma-kn716-rfs",
      "mel-ii-survival-limit",
      "mel-nivo-ipi-vs-nivo",
      "mel-relatlimab-pfs",
      "mel-dreamseq-io-first",
    ],
  },
  optionGroups: [
    {
      id: "stage-ii-adjuvant",
      label: "Stage IIB–IIC after surgery (adjuvant PD-1)",
      summary: "One year of pembrolizumab or nivolumab after complete resection of high-risk stage II skin melanoma.",
      options: ["opt-mel-ii-pembrolizumab", "opt-mel-ii-nivolumab"],
    },
    {
      id: "advanced-first-line",
      label: "First-line unresectable stage III or IV melanoma",
      summary: "Dual checkpoint blockade (nivo+ipi or nivo+relatlimab), nivolumab alone, or BRAF/MEK inhibitors first.",
      options: [
        "opt-mel-first-nivo-ipi",
        "opt-mel-first-nivo-relatlimab",
        "opt-mel-first-nivolumab",
        "opt-mel-first-braf-mek",
      ],
    },
    {
      id: "braf-mutant-later-line-sequences",
      label: "Second-line BRAF V600-mutant sequence steps",
      summary: "Planned crossover regimens after progression on first-line immunotherapy or targeted therapy.",
      options: [
        "opt-mel-second-braf-mek-after-io",
        "opt-mel-second-io-after-braf-mek",
      ],
    },
  ],
  comparabilityHeadline: "Direct trials compare each dual immunotherapy against nivolumab alone and test BRAF sequencing (DREAMseq), but no RCT directly compares nivo+relatlimab against nivo+ipilimumab.",
  comparabilityNarrative: {
    text: "CheckMate 067 compared nivolumab plus ipilimumab against nivolumab (descriptive 10-year hazard ratio for death 0.85, not powered for that pair), RELATIVITY-047 compared nivolumab plus relatlimab against nivolumab (5-year PFS HR 0.77; formal OS test missed at HR 0.80), and DREAMseq directly compared immunotherapy-first versus BRAF/MEK-first sequencing (2-year OS 71.8% vs 51.5%). No randomized trial compares nivolumab plus relatlimab directly against nivolumab plus ipilimumab, and neither stage IIB/IIC adjuvant trial had reported overall survival at ESMO's review.",
    claims: [
      "mel-nivo-ipi-vs-nivo",
      "mel-relatlimab-pfs",
      "mel-relatlimab-os",
      "mel-dreamseq-io-first",
      "mel-no-rct-relatlimab-vs-ipi-nivo",
      "mel-ii-survival-limit",
    ],
  },
  options: {
    "opt-mel-ii-pembrolizumab": {
      shortName: "Adjuvant pembrolizumab (stage IIB–IIC)",
      studyLabel: "KEYNOTE-716",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Improved 36-month recurrence-free survival (76.2% vs 63.4%, HR 0.62) over placebo; grade 3–4 treatment-related events were 17.2% vs 5.1% and OS was unavailable at ESMO's review.",
        claims: ["melanoma-kn716-rfs", "melanoma-kn716-safety", "mel-ii-survival-limit"],
      },
      detailNarrative: {
        text: "In KEYNOTE-716 after resection of stage IIB or IIC cutaneous melanoma, one year of pembrolizumab reduced recurrence or death (HR 0.62; 36-month RFS 76.2% vs 63.4%). Overall survival data were unavailable at ESMO's guideline review.",
        claims: ["melanoma-kn716-rfs", "mel-ii-survival-limit"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related events occurred in 17.2% vs 5.1% (immune-mediated 11.0% vs 1.2%), and 15.9% vs 2.5% discontinued for treatment-related toxicity.",
        claims: ["melanoma-kn716-safety"],
      },
    },
    "opt-mel-ii-nivolumab": {
      shortName: "Adjuvant nivolumab (stage IIB–IIC)",
      studyLabel: "CheckMate 76K / ESMO",
      comparisonLabel: "vs Placebo (guideline summary)",
      cardSummary: {
        text: "ESMO reports improved recurrence-free survival over placebo after resection of stage IIB or IIC skin melanoma, while overall survival data remained unavailable at guideline review.",
        claims: ["mel-ii-nivolumab-guidance", "mel-ii-survival-limit"],
      },
      detailNarrative: {
        text: "Based on CheckMate 76K, the ESMO cutaneous melanoma guideline notes better recurrence-free survival with adjuvant nivolumab than with placebo in resected stage IIB–IIC disease, with overall survival not yet reported at the time of review.",
        claims: ["mel-ii-nivolumab-guidance", "mel-ii-survival-limit"],
      },
    },
    "opt-mel-first-nivo-ipi": {
      shortName: "Nivolumab + ipilimumab first-line",
      studyLabel: "CheckMate 067 & DREAMseq",
      comparisonLabel: "Head-to-head vs Nivo & BRAF/MEK",
      cardSummary: {
        text: "10-year OS 43% vs 19% over ipilimumab (median 71.9 vs 19.9 months) and higher 2-year OS than BRAF/MEK-first in BRAF-mutant melanoma (71.8% vs 51.5%), but 55.0% grade 3–4 toxicity and unproven OS gain over nivolumab alone (descriptive hazard ratio for death 0.85).",
        claims: [
          "mel-nivo-ipi-os-vs-ipi",
          "mel-dreamseq-io-first",
          "mel-nivo-ipi-vs-nivo",
          "mel-nivo-ipi-toxicity",
        ],
      },
      detailNarrative: {
        text: "CheckMate 067 showed durable 10-year survival for nivolumab plus ipilimumab over ipilimumab (43% vs 19%, hazard ratio for death 0.53) and a descriptive 6.5-year gap over nivolumab alone in BRAF-mutant disease (57% vs 43%), while DREAMseq proved starting with nivo+ipi beat starting with dabrafenib+trametinib at 2 years (71.8% vs 51.5%). Against nivolumab alone overall, 10-year OS was descriptive and inconclusive (43% vs 37%, hazard ratio for death 0.85), and no RCT compares it with nivo+relatlimab.",
        claims: [
          "mel-nivo-ipi-os-vs-ipi",
          "mel-nivo-ipi-vs-nivo-braf-mutant",
          "mel-dreamseq-io-first",
          "mel-nivo-ipi-vs-nivo",
          "mel-no-rct-relatlimab-vs-ipi-nivo",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events affected 55.0% with nivolumab plus ipilimumab versus 16.3% with nivolumab alone in CheckMate 067.",
        claims: ["mel-nivo-ipi-toxicity"],
      },
    },
    "opt-mel-first-nivo-relatlimab": {
      shortName: "Nivolumab + relatlimab first-line",
      studyLabel: "RELATIVITY-047",
      comparisonLabel: "Head-to-head vs Nivolumab alone",
      cardSummary: {
        text: "Improved PFS over nivolumab alone (5-year HR 0.77) with 21.1% vs 11.1% grade 3–4 toxicity; formal OS test missed its threshold (HR 0.80, P=0.059) and no RCT compares it with nivo+ipilimumab.",
        claims: [
          "mel-relatlimab-pfs",
          "mel-relatlimab-toxicity",
          "mel-relatlimab-os",
          "mel-no-rct-relatlimab-vs-ipi-nivo",
        ],
      },
      detailNarrative: {
        text: "In RELATIVITY-047, nivolumab plus relatlimab lengthened progression-free survival over nivolumab alone (5-year HR 0.77) with 21.1% grade 3–4 treatment-related adverse events. The formal overall survival test missed its threshold (HR 0.80, P=0.059), later cuts are descriptive (3-year OS 54.6% vs 48.0%), and any comparison with nivo+ipilimumab is strictly cross-trial.",
        claims: [
          "mel-relatlimab-pfs",
          "mel-relatlimab-toxicity",
          "mel-relatlimab-os",
          "mel-relatlimab-vs-ipi-nivo-cross-trial",
        ],
      },
    },
    "opt-mel-first-nivolumab": {
      shortName: "Nivolumab alone first-line",
      studyLabel: "CheckMate 067 & RELATIVITY-047",
      comparisonLabel: "Head-to-head vs Dual IO",
      cardSummary: {
        text: "Lower grade 3–4 toxicity (16.3% in CheckMate 067; 11.1% in RELATIVITY-047) with no proven overall survival disadvantage versus nivo+ipi overall (10-year OS 37% vs 43%, descriptive hazard ratio for death 0.85), though dual therapy improved PFS (relatlimab) and descriptive BRAF-mutant OS (ipi).",
        claims: [
          "mel-nivo-ipi-vs-nivo",
          "mel-nivo-ipi-toxicity",
          "mel-relatlimab-toxicity",
          "mel-relatlimab-pfs",
          "mel-nivo-ipi-vs-nivo-braf-mutant",
        ],
      },
      detailNarrative: {
        text: "Single-agent nivolumab avoids the higher toxicity of dual checkpoint blockade while achieving 37% 10-year overall survival in CheckMate 067 (descriptive hazard ratio for death 0.85 vs nivo+ipi). Trade-offs include shorter PFS than nivo+relatlimab (HR 0.77) and lower descriptive 6.5-year OS than nivo+ipi in BRAF-mutant disease (43% vs 57%).",
        claims: [
          "mel-nivo-ipi-vs-nivo",
          "mel-relatlimab-pfs",
          "mel-nivo-ipi-vs-nivo-braf-mutant",
        ],
      },
    },
    "opt-mel-first-braf-mek": {
      shortName: "Dabrafenib + trametinib first (BRAF V600)",
      studyLabel: "DREAMseq",
      comparisonLabel: "Head-to-head vs Nivo+ipi first",
      cardSummary: {
        text: "Lower 2-year overall survival than starting with nivo+ipi (51.5% vs 71.8%) with similar grade 3+ toxicity (53.1% vs 59.5%); only 52% of progressing patients crossed over to second-line therapy.",
        claims: ["mel-dreamseq-io-first", "mel-dreamseq-toxicity", "mel-dreamseq-crossover"],
      },
      detailNarrative: {
        text: "In DREAMseq for BRAF V600-mutant metastatic melanoma, starting with dabrafenib plus trametinib gave lower 2-year survival than starting with nivolumab plus ipilimumab (51.5% vs 71.8%) without reducing grade 3+ toxicity (53.1% vs 59.5%). Only 73 of 265 patients reached the planned second regimen, showing that reserving immunotherapy for later may mean missing it.",
        claims: ["mel-dreamseq-io-first", "mel-dreamseq-toxicity", "mel-dreamseq-crossover"],
      },
    },
    "opt-mel-second-braf-mek-after-io": {
      shortName: "Dabrafenib + trametinib after IO (DREAMseq C)",
      studyLabel: "DREAMseq",
      comparisonLabel: "Second step of IO-first sequence",
      cardSummary: {
        text: "The second step of DREAMseq's higher-survival IO-first sequence (71.8% vs 51.5% 2-year OS), though only 27 patients reached this step, limiting standalone precision.",
        claims: ["mel-dreamseq-io-first", "mel-dreamseq-crossover"],
      },
      detailNarrative: {
        text: "Dabrafenib plus trametinib after progression on nivolumab plus ipilimumab formed the second half of DREAMseq's superior IO-first sequence (2-year OS 71.8% vs 51.5%), although only 27 patients entered arm C.",
        claims: ["mel-dreamseq-io-first", "mel-dreamseq-crossover"],
      },
    },
    "opt-mel-second-io-after-braf-mek": {
      shortName: "Nivo + ipi after BRAF/MEK (DREAMseq D)",
      studyLabel: "DREAMseq & SECOMBIT",
      comparisonLabel: "Second step of targeted-first sequence",
      cardSummary: {
        text: "Part of the lower-survival targeted-first sequence in DREAMseq (51.5% vs 71.8% 2-year OS), though every sequence in SECOMBIT (including targeted-first at 65% 2-year OS) met its prespecified survival endpoint.",
        claims: ["mel-dreamseq-io-first", "mel-secombit-sequences"],
      },
      detailNarrative: {
        text: "Giving nivolumab plus ipilimumab after progression on dabrafenib plus trametinib completed the targeted-first sequence that trailed IO-first in DREAMseq (51.5% vs 71.8% at 2 years). In SECOMBIT, all three sequences met their null-hypothesis survival endpoints (2-year OS 65% targeted-first, 73% IO-first, 69% sandwich).",
        claims: ["mel-dreamseq-io-first", "mel-secombit-sequences"],
      },
    },
  },
  visitPrompt: "“Based on my stage and BRAF V600 status, how do we weigh the toxicity of nivolumab plus ipilimumab against nivolumab plus relatlimab or single-agent PD-1—and if I have a BRAF mutation, why would we start with immunotherapy first?”",
  reviewedOn: "2026-12-20",
};

export const melanomaStageIiiPerioperativeReport: DecisionReportNarrative = {
  decisionId: "melanoma-stage-iii-perioperative-decision",
  questionTitle: "Should immunotherapy happen before surgery or after surgery for resectable stage III melanoma?",
  lede: {
    text: "For clinically detectable (macroscopic) stage III melanoma, giving immunotherapy before surgery improved event-free survival over adjuvant-only therapy in both NADINA and SWOG S1801—while standard adjuvant PD-1 or BRAF/MEK regimens remain key options after upfront resection, with phase 3 overall survival for neoadjuvant approaches still pending.",
    claims: [
      "mel-nadina-efs",
      "mel-s1801-efs",
      "mel-adjuvant-pembrolizumab-rfs",
      "mel-no-phase3-os-neoadjuvant",
    ],
  },
  optionGroups: [
    {
      id: "neoadjuvant-macroscopic-stage-iii",
      label: "Before surgery for clinically detected (macroscopic) stage III",
      summary: "Response-adapted neoadjuvant ipilimumab plus nivolumab (NADINA) or perioperative pembrolizumab (S1801).",
      options: [
        "opt-mel-neoadjuvant-ipi-nivo",
        "opt-mel-perioperative-pembrolizumab",
      ],
    },
    {
      id: "adjuvant-after-surgery",
      label: "Adjuvant therapy after surgery for stage III",
      summary: "One year of pembrolizumab, nivolumab, or (for BRAF V600-mutant disease) dabrafenib plus trametinib.",
      options: [
        "opt-mel-adjuvant-pembrolizumab",
        "opt-mel-adjuvant-nivolumab",
        "opt-mel-adjuvant-dabrafenib-trametinib",
      ],
    },
  ],
  comparabilityHeadline: "Each regimen was tested against a different control arm—no phase 3 trial directly compares NADINA vs S1801 or adjuvant BRAF/MEK vs adjuvant PD-1.",
  comparabilityNarrative: {
    text: "NADINA compared neoadjuvant ipilimumab plus nivolumab against adjuvant nivolumab, S1801 compared perioperative against adjuvant-only pembrolizumab, KEYNOTE-054 and COMBI-AD used placebo controls, and CheckMate 238 used adjuvant ipilimumab. No phase 3 trial has compared neoadjuvant ipilimumab plus nivolumab directly against preoperative PD-1 alone (SWE-NEO is planned), no randomized trial compares adjuvant dabrafenib plus trametinib with an adjuvant PD-1 antibody, and no phase 3 trial has yet reported overall survival for neoadjuvant versus adjuvant treatment.",
    claims: [
      "mel-neoadjuvant-choice-cross-trial",
      "mel-no-rct-nadina-vs-s1801",
      "mel-no-rct-adjuvant-dt-vs-pd1",
      "mel-no-phase3-os-neoadjuvant",
    ],
  },
  options: {
    "opt-mel-neoadjuvant-ipi-nivo": {
      shortName: "Neoadjuvant ipi + nivo (response-adapted)",
      studyLabel: "NADINA",
      comparisonLabel: "vs Adjuvant nivolumab",
      cardSummary: {
        text: "Improved event-free survival over adjuvant nivolumab (HR 0.32) and let 59.0% with a major pathological response skip adjuvant therapy (12-month RFS 95.1%), but doubled grade 3+ toxicity (29.7% vs 14.7%) with no phase 3 OS yet.",
        claims: [
          "mel-nadina-efs",
          "mel-nadina-response-adapted",
          "mel-nadina-toxicity",
          "mel-no-phase3-os-neoadjuvant",
        ],
      },
      detailNarrative: {
        text: "In NADINA for macroscopic resectable stage III melanoma, two preoperative cycles of ipilimumab plus nivolumab lengthened event-free survival over surgery followed by adjuvant nivolumab (HR 0.32). Exactly 59.0% achieved a major pathological response and received no further therapy (12-month RFS 95.1%). Neither phase 3 overall survival nor a direct trial against S1801 has reported.",
        claims: [
          "mel-nadina-efs",
          "mel-nadina-response-adapted",
          "mel-no-phase3-os-neoadjuvant",
          "mel-no-rct-nadina-vs-s1801",
        ],
      },
      watchFor: {
        text: "Grade 3 or higher systemic treatment-related adverse events occurred in 29.7% of NADINA's neoadjuvant group versus 14.7% with adjuvant nivolumab.",
        claims: ["mel-nadina-toxicity"],
      },
    },
    "opt-mel-perioperative-pembrolizumab": {
      shortName: "Perioperative pembrolizumab (before & after)",
      studyLabel: "SWOG S1801",
      comparisonLabel: "vs Adjuvant-only pembrolizumab",
      cardSummary: {
        text: "Improved 2-year event-free survival (72% vs 49% at 14.7 months median follow-up) over adjuvant-only pembrolizumab without adding grade 3+ toxicity (12% vs 14%), with no direct trial against NADINA.",
        claims: ["mel-s1801-efs", "mel-s1801-toxicity", "mel-no-rct-nadina-vs-s1801"],
      },
      detailNarrative: {
        text: "In SWOG S1801 for clinically detectable stage III melanoma, giving pembrolizumab before and after surgery improved 2-year event-free survival over the same drug given only after surgery (72% vs 49%) with similar grade 3+ toxicity (12% vs 14%). Comparing S1801 against NADINA is cross-trial only, and phase 3 overall survival is not yet reported.",
        claims: [
          "mel-s1801-efs",
          "mel-s1801-toxicity",
          "mel-neoadjuvant-choice-cross-trial",
          "mel-no-phase3-os-neoadjuvant",
        ],
      },
    },
    "opt-mel-adjuvant-pembrolizumab": {
      shortName: "Adjuvant pembrolizumab (1 year after surgery)",
      studyLabel: "KEYNOTE-054",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Sustained seven-year recurrence-free survival benefit over placebo (50% vs 36%, HR 0.63) with 14.5% vs 3.4% grade 3–5 toxicity; for clinically detected nodes, neoadjuvant NADINA outperformed adjuvant PD-1.",
        claims: [
          "mel-adjuvant-pembrolizumab-rfs",
          "mel-adjuvant-pembrolizumab-toxicity",
          "mel-nadina-efs",
        ],
      },
      detailNarrative: {
        text: "After resection of stage III melanoma, KEYNOTE-054 showed durable recurrence-free survival for one year of pembrolizumab over placebo at 6.9 years median follow-up (seven-year RFS 50% vs 36%, HR 0.63). When nodal disease is clinically palpable before surgery, NADINA showed longer EFS with neoadjuvant therapy than adjuvant PD-1 alone.",
        claims: ["mel-adjuvant-pembrolizumab-rfs", "mel-nadina-efs"],
      },
      watchFor: {
        text: "Grade 3 to 5 treatment-related adverse events affected 14.5% (74 of 509) on pembrolizumab versus 3.4% (17 of 502) on placebo in KEYNOTE-054.",
        claims: ["mel-adjuvant-pembrolizumab-toxicity"],
      },
    },
    "opt-mel-adjuvant-nivolumab": {
      shortName: "Adjuvant nivolumab (1 year after surgery)",
      studyLabel: "CheckMate 238",
      comparisonLabel: "vs Adjuvant ipilimumab",
      cardSummary: {
        text: "Improved 9-year recurrence-free survival (44% vs 37%, HR 0.76) with far less grade 3–4 toxicity (14.4% vs 45.9%) than adjuvant ipilimumab, while 9-year OS showed no clear difference (69% vs 65%, HR 0.88).",
        claims: [
          "mel-adjuvant-nivolumab-vs-ipilimumab-rfs",
          "mel-adjuvant-nivolumab-toxicity",
          "mel-adjuvant-nivolumab-vs-ipilimumab-os",
        ],
      },
      detailNarrative: {
        text: "In CheckMate 238 after resection of stage IIIB–IV melanoma (minimum 107 months follow-up), adjuvant nivolumab lengthened 9-year recurrence-free survival (44% vs 37%, HR 0.76) and sharply reduced grade 3–4 toxicity (14.4% vs 45.9%) compared with ipilimumab, though 9-year overall survival did not clearly differ (69% vs 65%, HR 0.88).",
        claims: [
          "mel-adjuvant-nivolumab-vs-ipilimumab-rfs",
          "mel-adjuvant-nivolumab-toxicity",
          "mel-adjuvant-nivolumab-vs-ipilimumab-os",
        ],
      },
    },
    "opt-mel-adjuvant-dabrafenib-trametinib": {
      shortName: "Adjuvant dabrafenib + trametinib (BRAF V600)",
      studyLabel: "COMBI-AD",
      comparisonLabel: "vs Placebo",
      cardSummary: {
        text: "Improved relapse-free survival over placebo in BRAF V600-mutant stage III melanoma (final HR 0.52), while final overall survival missed statistical significance (hazard ratio for death 0.80, CI 0.62 to 1.01) and no RCT compares it with adjuvant PD-1.",
        claims: [
          "mel-adjuvant-dabrafenib-trametinib-rfs",
          "mel-adjuvant-dabrafenib-trametinib-os",
          "mel-no-rct-adjuvant-dt-vs-pd1",
        ],
      },
      detailNarrative: {
        text: "In COMBI-AD for resected BRAF V600-mutant stage III melanoma, one year of dabrafenib plus trametinib improved relapse-free survival against placebo (final HR 0.52). Final overall survival did not cross significance overall (hazard ratio for death 0.80, P = 0.06; prespecified BRAF V600E subgroup 0.75), and no randomized trial compares it directly against adjuvant PD-1 therapy.",
        claims: [
          "mel-adjuvant-dabrafenib-trametinib-rfs",
          "mel-adjuvant-dabrafenib-trametinib-os",
          "mel-no-rct-adjuvant-dt-vs-pd1",
        ],
      },
    },
  },
  visitPrompt: "“Are my stage III lymph nodes clinically detectable (macroscopic) so we should consider neoadjuvant NADINA or S1801 before surgery—and if we use adjuvant therapy after surgery, how do we weigh PD-1 versus BRAF/MEK options?”",
  reviewedOn: "2026-12-20",
};
