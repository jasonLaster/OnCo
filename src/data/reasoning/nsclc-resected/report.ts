import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Systemic Treatment Around Surgery in Resectable NSCLC.
 * Covers EGFR/ALK targeted adjuvant therapy, neoadjuvant/perioperative chemo-immunotherapy, and postoperative chemotherapy/atezolizumab.
 */
export const report: DecisionReportNarrative = {
  decisionId: "nsclc-resected-adjuvant-decision",
  questionTitle: "Which targeted, chemotherapy, or immunotherapy plan fits around surgery for NSCLC?",
  lede: {
    text: "Systemic therapy around lung cancer surgery hinges first on EGFR and ALK testing—steering EGFR-mutated tumours to adjuvant osimertinib (with 5-year survival proof) and ALK-positive tumours to adjuvant alectinib—while tumours without EGFR/ALK alterations turn on neoadjuvant or perioperative chemo-immunotherapy versus postoperative chemotherapy and PD-L1-guided atezolizumab.",
    claims: [
      "nsclc-osimertinib-os-egfr",
      "nsclc-alectinib-dfs-alk",
      "nsclc-neoadjuvant-nivolumab-os",
      "nsclc-perioperative-pembrolizumab-os",
      "nsclc-cisplatin-adjuvant-os",
    ],
  },
  optionGroups: [
    {
      id: "targeted-adjuvant-egfr-alk",
      label: "Targeted adjuvant therapy (EGFR-mutated or ALK-positive)",
      summary: "Adjuvant osimertinib for EGFR exon 19 deletion or L858R, and adjuvant alectinib for ALK-rearranged disease.",
      options: ["opt-nsclc-osimertinib", "opt-nsclc-alectinib"],
    },
    {
      id: "neoadjuvant-and-perioperative-io",
      label: "Before surgery & perioperative chemo-immunotherapy (no EGFR/ALK)",
      summary: "Neoadjuvant-only nivolumab (CheckMate 816) versus perioperative pembrolizumab (KEYNOTE-671) or durvalumab (AEGEAN).",
      options: [
        "opt-nsclc-nivolumab",
        "opt-nsclc-pembrolizumab",
        "opt-nsclc-durvalumab",
      ],
    },
    {
      id: "adjuvant-chemo-and-io",
      label: "After upfront surgery: cisplatin chemotherapy & atezolizumab",
      summary: "Adjuvant cisplatin-based chemotherapy (LACE) and post-chemotherapy atezolizumab stratified by PD-L1 expression.",
      options: [
        "opt-nsclc-cisplatin",
        "opt-nsclc-atezolizumab-pdl1-50",
        "opt-nsclc-atezolizumab-pdl1-1",
      ],
    },
  ],
  comparabilityHeadline: "Each regimen was tested in its own biomarker, timing, or staging population against chemotherapy, placebo, or supportive care—no trial directly compares these active regimens.",
  comparabilityNarrative: {
    text: "ADAURA compared osimertinib against placebo after optional chemotherapy, ALINA compared alectinib against platinum chemotherapy without mature overall survival yet, and CheckMate 816, KEYNOTE-671, and AEGEAN each tested chemo-immunotherapy against chemotherapy alone in separate trials. Three major randomized questions remain untested in published reports: whether adjuvant osimertinib can replace chemotherapy, whether a year of postoperative immunotherapy adds benefit after neoadjuvant chemo-immunotherapy (ADOPT-lung and RICA are recruiting), and how adjuvant checkpoint blockade performs specifically in EGFR-mutated or ALK-positive disease.",
    claims: [
      "nsclc-no-rct-osimertinib-instead-of-chemotherapy",
      "nsclc-no-reported-os-benefit-adjuvant-alectinib",
      "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
      "nsclc-no-rct-adjuvant-checkpoint-in-egfr-alk",
    ],
  },
  options: {
    "opt-nsclc-osimertinib": {
      shortName: "Adjuvant osimertinib (EGFR del19 / L858R)",
      studyLabel: "ADAURA",
      comparisonLabel: "vs Placebo after optional chemo",
      cardSummary: {
        text: "Improved 5-year overall survival in stage IB–IIIA (88% vs 78%, HR 0.49) and stage II–IIIA (85% vs 73%, HR 0.49), adding to chemotherapy (DFS HR 0.16) rather than replacing it; L858R OS estimate alone remains uncertain (HR 0.72).",
        claims: [
          "nsclc-osimertinib-os-egfr",
          "nsclc-osimertinib-os-egfr-stage-ii-iiia",
          "nsclc-osimertinib-dfs-after-chemotherapy",
          "nsclc-osimertinib-os-l858r-uncertain",
        ],
      },
      detailNarrative: {
        text: "In ADAURA for resected EGFR-mutated stage IB–IIIA NSCLC, adjuvant osimertinib prolonged overall survival at 5 years (88% vs 78%, HR 0.49; post hoc 8-year OS 79% vs 64%, HR 0.52) and improved DFS after adjuvant chemotherapy (HR 0.16). No randomized trial tests replacing chemotherapy with osimertinib, and the post hoc L858R OS interval crosses no difference (HR 0.72, 95% CI 0.46 to 1.11).",
        claims: [
          "nsclc-osimertinib-os-egfr",
          "nsclc-osimertinib-dfs-after-chemotherapy",
          "nsclc-osimertinib-os-l858r-uncertain",
          "nsclc-no-rct-osimertinib-instead-of-chemotherapy",
        ],
      },
    },
    "opt-nsclc-alectinib": {
      shortName: "Adjuvant alectinib (ALK-positive)",
      studyLabel: "ALINA & NICE NG122",
      comparisonLabel: "vs Platinum chemotherapy",
      cardSummary: {
        text: "Two years of alectinib sharply improved 2-year DFS over platinum chemotherapy (93.6% vs 63.7%, HR 0.24) in stage IB (≥4 cm) to IIIA ALK-positive NSCLC; overall survival data remain immature and unreported.",
        claims: [
          "nsclc-alectinib-dfs-alk",
          "nsclc-ng122-adjuvant-alectinib",
          "nsclc-no-reported-os-benefit-adjuvant-alectinib",
        ],
      },
      detailNarrative: {
        text: "In ALINA for completely resected ALK-positive stage IB (tumours at least 4 cm) to IIIA NSCLC, two years of adjuvant alectinib improved disease-free survival over four cycles of platinum-based chemotherapy (HR 0.24; 2-year DFS 93.6% vs 63.7%), aligned with NICE coverage. Overall survival benefit has not yet been reported.",
        claims: [
          "nsclc-alectinib-dfs-alk",
          "nsclc-ng122-adjuvant-alectinib",
          "nsclc-no-reported-os-benefit-adjuvant-alectinib",
        ],
      },
    },
    "opt-nsclc-nivolumab": {
      shortName: "Neoadjuvant nivolumab + chemo (pre-op only)",
      studyLabel: "CheckMate 816",
      comparisonLabel: "vs Neoadjuvant chemo alone",
      cardSummary: {
        text: "Three preoperative cycles without postoperative immunotherapy improved 5-year OS (65.4% vs 55.0%, HR 0.72), median EFS (31.6 vs 20.8 months, HR 0.63), and pCR (24.0% vs 2.2%); whether adding adjuvant IO helps is untested.",
        claims: [
          "nsclc-neoadjuvant-nivolumab-os",
          "nsclc-neoadjuvant-nivolumab-efs",
          "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
        ],
      },
      detailNarrative: {
        text: "In CheckMate 816 for resectable stage II–IIIA NSCLC without EGFR or ALK alterations, three cycles of nivolumab plus chemotherapy before surgery improved final overall survival (5-year OS 65.4% vs 55.0%, HR 0.72), event-free survival (median 31.6 vs 20.8 months, HR 0.63), and pathological complete response (24.0% vs 2.2%). No reported RCT establishes whether adding a year of postoperative immunotherapy improves on this.",
        claims: [
          "nsclc-neoadjuvant-nivolumab-os",
          "nsclc-neoadjuvant-nivolumab-efs",
          "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
        ],
      },
    },
    "opt-nsclc-pembrolizumab": {
      shortName: "Perioperative pembrolizumab + chemo",
      studyLabel: "KEYNOTE-671",
      comparisonLabel: "vs Neoadjuvant chemo + placebo",
      cardSummary: {
        text: "Neoadjuvant pembrolizumab plus chemotherapy followed by one year after surgery improved five-year OS (64.6% vs 53.6%, HR 0.74) and five-year EFS (49.9% vs 26.5%, HR 0.58); contribution of the adjuvant year alone is untested.",
        claims: [
          "nsclc-perioperative-pembrolizumab-os",
          "nsclc-perioperative-pembrolizumab-efs",
          "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
        ],
      },
      detailNarrative: {
        text: "In KEYNOTE-671 for resectable stage II–IIIB NSCLC without EGFR/ALK alterations, perioperative pembrolizumab lengthened overall survival (five-year OS 64.6% vs 53.6%, HR 0.74) and event-free survival (five-year EFS 49.9% vs 26.5%, HR 0.58) against chemotherapy plus placebo. Trials testing whether the postoperative year adds to neoadjuvant treatment are still recruiting.",
        claims: [
          "nsclc-perioperative-pembrolizumab-os",
          "nsclc-perioperative-pembrolizumab-efs",
          "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
        ],
      },
    },
    "opt-nsclc-durvalumab": {
      shortName: "Perioperative durvalumab + chemo",
      studyLabel: "AEGEAN",
      comparisonLabel: "vs Neoadjuvant chemo + placebo",
      cardSummary: {
        text: "Improved event-free survival (HR 0.69) in stage II–IIIB disease without EGFR/ALK alterations, while interim overall survival did not establish a benefit (HR 0.89, CI 0.70 to 1.14).",
        claims: [
          "nsclc-perioperative-durvalumab-efs",
          "nsclc-perioperative-durvalumab-os",
          "nsclc-no-rct-adjuvant-phase-after-neoadjuvant-io",
        ],
      },
      detailNarrative: {
        text: "In AEGEAN (AJCC 8 stage II–IIIB without EGFR/ALK alterations), perioperative durvalumab prolonged event-free survival (HR 0.69) against chemotherapy plus placebo, but interim overall survival remained inconclusive (HR 0.89). PACIFIC's 5-year durvalumab survival figure applies to unresectable disease after chemoradiotherapy, not surgery.",
        claims: [
          "nsclc-perioperative-durvalumab-efs",
          "nsclc-perioperative-durvalumab-os",
          "wave9h-pacific-os-hr-claim",
        ],
      },
    },
    "opt-nsclc-cisplatin": {
      shortName: "Adjuvant cisplatin-based chemotherapy",
      studyLabel: "LACE pooled analysis & NICE NG122",
      comparisonLabel: "vs Observation after surgery",
      cardSummary: {
        text: "Improved overall survival in resected stage II (0.83) and stage III (0.83) NSCLC (pooled HR 0.89, 5-year absolute gain 5.4%), with no established benefit in stage IB (0.93).",
        claims: ["nsclc-cisplatin-adjuvant-os", "nsclc-ng122-adjuvant-chemotherapy"],
      },
      detailNarrative: {
        text: "In the LACE pooled analysis, adjuvant cisplatin-based chemotherapy raised 5-year overall survival by 5.4% overall (HR 0.89), driven by stages II (0.83) and III (0.83) without an established gain in stage IA or IB. NICE offers postoperative chemotherapy for performance status 0–1 with node-positive disease and considers it for node-negative tumours larger than 4 cm.",
        claims: ["nsclc-cisplatin-adjuvant-os", "nsclc-ng122-adjuvant-chemotherapy"],
      },
    },
    "opt-nsclc-atezolizumab-pdl1-50": {
      shortName: "Adjuvant atezolizumab (PD-L1 ≥50%)",
      studyLabel: "IMpower010 & NICE NG122",
      comparisonLabel: "vs Best supportive care",
      cardSummary: {
        text: "In exploratory stage II–IIIA disease with PD-L1 ≥50% and no EGFR/ALK alteration after platinum chemo, associated with longer OS (HR 0.44) and DFS (HR 0.49); matches NICE's threshold.",
        claims: [
          "nsclc-atezolizumab-os-pdl1-50",
          "nsclc-ng122-adjuvant-atezolizumab",
          "nsclc-adjuvant-checkpoint-safety",
        ],
      },
      detailNarrative: {
        text: "After resection and platinum chemotherapy for stage II–IIIA NSCLC without EGFR/ALK alterations and PD-L1 ≥50%, an exploratory IMpower010 subgroup (209 patients) showed longer overall survival (unstratified HR 0.44) and disease-free survival (HR 0.49), matching NICE's appraisal criteria.",
        claims: ["nsclc-atezolizumab-os-pdl1-50", "nsclc-ng122-adjuvant-atezolizumab"],
      },
      watchFor: {
        text: "Atezolizumab-related grade 3 or 4 adverse events occurred in 53 of 495 patients in IMpower010.",
        claims: ["nsclc-adjuvant-checkpoint-safety"],
      },
    },
    "opt-nsclc-atezolizumab-pdl1-1": {
      shortName: "Adjuvant atezolizumab (PD-L1 1–49%)",
      studyLabel: "IMpower010",
      comparisonLabel: "vs Best supportive care",
      cardSummary: {
        text: "Improved DFS in the pooled PD-L1 ≥1% group (HR 0.70, which included PD-L1 ≥50%), but interim OS was not established (HR 0.77, CI 0.56 to 1.06) and this range sits below NICE's 50% threshold.",
        claims: [
          "nsclc-atezolizumab-dfs-pdl1-1",
          "nsclc-atezolizumab-os-not-shown",
          "nsclc-ng122-adjuvant-atezolizumab",
        ],
      },
      detailNarrative: {
        text: "In IMpower010, final DFS improved across the pooled stage II–IIIA PD-L1 ≥1% group (HR 0.70), but interim overall survival did not establish benefit in that pooled population (HR 0.77, 95% CI 0.56 to 1.06), the exploratory survival signal came from PD-L1 ≥50%, and expression below 50% falls outside NICE's threshold.",
        claims: [
          "nsclc-atezolizumab-dfs-pdl1-1",
          "nsclc-atezolizumab-os-not-shown",
          "nsclc-atezolizumab-os-pdl1-50",
          "nsclc-ng122-adjuvant-atezolizumab",
        ],
      },
      watchFor: {
        text: "Atezolizumab-related grade 3 or 4 adverse events occurred in 53 of 495 patients in IMpower010.",
        claims: ["nsclc-adjuvant-checkpoint-safety"],
      },
    },
  },
  visitPrompt: "“Do we have complete EGFR, ALK, and PD-L1 results before surgery—and based on my stage and biomarkers, should we treat before surgery with chemo-immunotherapy or plan targeted or chemotherapy treatment afterward?”",
  reviewedOn: "2026-12-20",
};
