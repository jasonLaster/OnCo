import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Newly Diagnosed IDH-Wildtype Glioblastoma.
 * Covers initial chemoradiation, older/less-fit MGMT-guided single-modality pathways, maintenance TTFields, CeTeG, and negative additions.
 */
export const report: DecisionReportNarrative = {
  decisionId: "glioblastoma-1l-decision",
  questionTitle: "Which initial and maintenance plan fits newly diagnosed IDH-wildtype glioblastoma?",
  lede: {
    text: "Initial and maintenance decisions for IDH-wildtype glioblastoma turn on treatment fitness, age, and MGMT promoter methylation—anchoring fit patients on radiation plus temozolomide (and optional maintenance tumour treating fields), tailoring shorter or single-modality plans for older or less-fit patients, and ruling out routine first-line bevacizumab or nivolumab.",
    claims: ["gbm-stupp", "gbm-short-course", "gbm-ef-os", "gbm-bev-os", "gbm-cm498-os"],
  },
  optionGroups: [
    {
      id: "initial-chemoradiation",
      label: "Standard & short-course chemoradiation",
      summary: "Conventional chemoradiation for fit adults, or short-course radiation plus temozolomide for older patients when conventional schedules are too burdensome.",
      options: ["standard", "short"],
    },
    {
      id: "older-or-less-fit-single-modality",
      label: "Single-modality or supportive care (older / less fit)",
      summary: "MGMT-guided temozolomide alone, radiation alone, or supportive care when combined chemoradiation is unsuitable.",
      options: ["tmz-alone", "rt-alone", "supportive"],
    },
    {
      id: "maintenance-and-intensification",
      label: "Maintenance device & investigational intensification",
      summary: "Tumour treating fields added to maintenance temozolomide (EF-14), and investigational lomustine plus temozolomide (CeTeG) for methylated disease.",
      options: ["fields", "lomustine"],
    },
    {
      id: "evidence-against-additions-or-substitutions",
      label: "First-line additions & substitutions not supported by trials",
      summary: "Randomized evidence against routine first-line bevacizumab, replacing temozolomide with nivolumab, or adding nivolumab to chemoradiation.",
      options: ["bevacizumab", "retain-tmz", "omit-nivolumab"],
    },
  ],
  comparabilityHeadline: "Randomized trials anchor each fitness and MGMT group against radiation or standard chemoradiation, while confirmatory phase III survival data for CeTeG remain pending.",
  comparabilityNarrative: {
    text: "Stupp (EORTC 26981) and CE.6 established adding temozolomide to conventional or short-course radiation over radiation alone, while NOA-08 and the Nordic trial directly compared temozolomide alone against radiation alone in older adults—showing event-free survival favouring temozolomide in methylated tumours and radiation in unmethylated tumours. EF-14 proved a maintenance survival gain for tumour treating fields, whereas CheckMate-498, CheckMate-548, AVAglio, and RTOG-0825 argued against routine nivolumab or bevacizumab; confirmatory phase III overall survival reports for CeTeG lomustine and first-line niraparib have not yet appeared.",
    claims: [
      "gbm-stupp",
      "gbm-perry-os",
      "gbm-noa-m",
      "gbm-noa-u",
      "gbm-ef-os",
      "gbm-cm498-os",
      "gbm-lomustine-pending",
      "gbm-niraparib-pending",
    ],
  },
  options: {
    standard: {
      shortName: "Conventional radiation + temozolomide",
      studyLabel: "Stupp (EORTC 26981) & ASCO-SNO",
      comparisonLabel: "vs Radiotherapy alone",
      cardSummary: {
        text: "ASCO-SNO standard for fit adults: extended median survival from 12.1 to 14.6 months and five-year survival from 1.9% to 9.8% (HR 0.60); an unmethylated MGMT result does not prove zero benefit.",
        claims: ["gbm-standard", "gbm-stupp", "gbm-mgmt"],
      },
      detailNarrative: {
        text: "ASCO and SNO recommend conventional radiation with concurrent and adjuvant temozolomide for newly diagnosed IDH-wildtype glioblastoma. In the Stupp trial, median survival rose from 12.1 to 14.6 months and five-year survival from 1.9% to 9.8% (updated HR 0.60); interaction tests do not establish absence of benefit in unmethylated tumours.",
        claims: ["gbm-standard", "gbm-stupp", "gbm-mgmt"],
      },
    },
    short: {
      shortName: "Short-course radiation + temozolomide (age ≥65)",
      studyLabel: "CE.6 & ASCO-SNO",
      comparisonLabel: "vs Short-course RT alone",
      cardSummary: {
        text: "For older adults when conventional chemoradiation is too burdensome: CE.6 extended median survival from 7.6 to 9.3 months (HR 0.67), with benefit size by MGMT status statistically uncertain (interaction P=0.08).",
        claims: ["gbm-short-course", "gbm-perry-os", "gbm-perry-interaction"],
      },
      detailNarrative: {
        text: "When conventional chemoradiation is too burdensome for patients aged 65 or older (ECOG 0–2), ASCO-SNO allows short-course radiation (40 Gy in 15 fractions) plus temozolomide. CE.6 improved median survival from 7.6 to 9.3 months (HR 0.67), though the interaction test by MGMT status was inconclusive.",
        claims: ["gbm-short-course", "gbm-perry-os", "gbm-perry-interaction"],
      },
    },
    "tmz-alone": {
      shortName: "Temozolomide alone (older, MGMT-methylated)",
      studyLabel: "NOA-08 & Nordic",
      comparisonLabel: "vs Radiation alone / Supportive care",
      cardSummary: {
        text: "Guideline option when combined treatment is too burdensome in methylated tumours: NOA-08 median EFS was 8.4 vs 4.6 months over radiation alone, though combined chemoradiation has not been directly compared against temozolomide alone.",
        claims: ["gbm-single", "gbm-noa-m", "gbm-noa-os", "gbm-perry-m"],
      },
      detailNarrative: {
        text: "For older or less-fit patients with MGMT-methylated tumours where combined chemoradiation is too burdensome, NOA-08 showed longer event-free survival with temozolomide alone than radiation alone (8.4 vs 4.6 months) and met overall survival noninferiority (HR 1.09), consistent with the Nordic trial (HR 0.82). Neither Stupp nor CE.6 compared combined chemoradiation directly against temozolomide alone.",
        claims: ["gbm-single", "gbm-noa-m", "gbm-noa-os", "gbm-nordic-os", "gbm-perry-m"],
      },
    },
    "rt-alone": {
      shortName: "Radiation alone (older, MGMT-unmethylated)",
      studyLabel: "NOA-08 & Nordic",
      comparisonLabel: "vs Temozolomide alone",
      cardSummary: {
        text: "Guideline option for older or less-fit adults with unmethylated tumours: NOA-08 event-free survival favoured radiation over temozolomide alone (4.6 vs 3.3 months), though adding temozolomide in CE.6 left room for benefit (HR 0.75).",
        claims: ["gbm-single", "gbm-noa-u", "gbm-perry-u"],
      },
      detailNarrative: {
        text: "When combined chemoradiation is too burdensome in MGMT-unmethylated glioblastoma, guidelines include radiation alone; in NOA-08's unmethylated subgroup, median event-free survival was 4.6 months with radiation versus 3.3 months with temozolomide alone, while CE.6's unmethylated subgroup (10.0 vs 7.9 months, HR 0.75) could not rule out benefit from adding temozolomide.",
        claims: ["gbm-single", "gbm-noa-u", "gbm-nordic-os", "gbm-perry-u"],
      },
    },
    supportive: {
      shortName: "Supportive care alone",
      studyLabel: "ASCO-SNO guideline",
      comparisonLabel: "Guideline option when frail",
      cardSummary: {
        text: "Explicitly included by ASCO-SNO for older adults with poor function or significant concerns about treatment toxicity or prognosis.",
        claims: ["gbm-single"],
      },
      detailNarrative: {
        text: "When poor functional status, treatment burden, or prognosis makes active tumour-directed therapy unsuitable, ASCO-SNO includes supportive care alone focused on symptom control and quality of life.",
        claims: ["gbm-single"],
      },
    },
    fields: {
      shortName: "Tumour treating fields + maintenance TMZ",
      studyLabel: "EF-14",
      comparisonLabel: "vs Maintenance temozolomide alone",
      cardSummary: {
        text: "For KPS ≥70 without progression after chemoradiation: extended median OS from 16.0 to 20.9 months (HR 0.63) and PFS from 4.0 to 6.7 months (HR 0.63); requires at least 18 hours daily wear and caused scalp skin irritation in 52%.",
        claims: ["gbm-ef-os", "gbm-ef-pfs", "gbm-ef-eligibility", "gbm-ef-skin"],
      },
      detailNarrative: {
        text: "In EF-14 for patients with Karnofsky score of at least 70 who completed chemoradiation without progression, adding tumour treating fields to maintenance temozolomide improved median overall survival (20.9 vs 16.0 months, HR 0.63) and progression-free survival (6.7 vs 4.0 months, HR 0.63).",
        claims: ["gbm-ef-os", "gbm-ef-pfs", "gbm-ef-eligibility"],
      },
      watchFor: {
        text: "EF-14 specified at least 18 hours of daily scalp-array wear, and 52% experienced mild to moderate skin toxicity under the arrays.",
        claims: ["gbm-ef-skin"],
      },
    },
    lomustine: {
      shortName: "Investigational lomustine + temozolomide (CeTeG)",
      studyLabel: "CeTeG/NOA-09",
      comparisonLabel: "vs Standard temozolomide + RT",
      cardSummary: {
        text: "Small trial in MGMT-methylated adults aged 18–70 (KPS ≥70) suggested longer median OS (48.1 months vs 31.4, HR 0.60, CI crossing 1.03), with 59% vs 51% grade 3+ toxicity and no phase III OS confirmation yet.",
        claims: ["gbm-ceteg-os", "gbm-ceteg-eligibility", "gbm-ceteg-tox", "gbm-lomustine-pending"],
      },
      detailNarrative: {
        text: "In CeTeG/NOA-09 (129 patients aged 18 to 70 with MGMT-methylated glioblastoma and KPS ≥70), lomustine plus temozolomide gave a median survival of 48.1 months versus 31.4 (HR 0.60, 95% CI 0.35 to 1.03). Neither confirmatory phase III trial has yet reported overall survival.",
        claims: ["gbm-ceteg-os", "gbm-ceteg-eligibility", "gbm-lomustine-pending"],
      },
      watchFor: {
        text: "Grade 3 or higher adverse events occurred in 59% (39 of 66) with lomustine plus temozolomide versus 51% (32 of 63) with standard temozolomide.",
        claims: ["gbm-ceteg-tox"],
      },
    },
    bevacizumab: {
      shortName: "Avoid routine first-line bevacizumab",
      studyLabel: "AVAglio & RTOG-0825",
      comparisonLabel: "vs Placebo + chemoradiation",
      cardSummary: {
        text: "Neither AVAglio nor RTOG-0825 improved overall survival when adding bevacizumab to first-line chemoradiation (death hazard ratios 0.88 and 1.13), despite longer PFS in AVAglio (10.6 vs 6.2 months).",
        claims: ["gbm-bev-os", "gbm-rtog-pfs", "gbm-ava-pfs"],
      },
      detailNarrative: {
        text: "Adding bevacizumab to first-line chemoradiation did not prolong overall survival in either AVAglio or RTOG-0825 (death hazard ratios 0.88 and 1.13). While AVAglio lengthened progression-free survival (10.6 vs 6.2 months, HR 0.64), RTOG-0825 missed its prespecified PFS threshold.",
        claims: ["gbm-bev-os", "gbm-rtog-pfs", "gbm-ava-pfs"],
      },
    },
    "retain-tmz": {
      shortName: "Keep temozolomide (do not substitute nivolumab)",
      studyLabel: "CheckMate 498",
      comparisonLabel: "vs Radiotherapy + temozolomide",
      cardSummary: {
        text: "In MGMT-unmethylated disease, replacing temozolomide with nivolumab worsened median OS (13.4 vs 14.9 months, HR 1.31) and PFS (HR 1.38), with 3 treatment-related deaths vs none.",
        claims: ["gbm-cm498-os", "gbm-cm498-pfs", "gbm-cm498-fatal"],
      },
      detailNarrative: {
        text: "In CheckMate 498 for unmethylated glioblastoma, substituting nivolumab for temozolomide during radiation led to shorter survival (13.4 vs 14.9 months, HR 1.31) and worse progression-free survival (HR 1.38), consistently across complete and partial resection, with 3 treatment-related deaths on nivolumab versus none on temozolomide. Phase III niraparib substitution survival results remain unreported.",
        claims: ["gbm-cm498-os", "gbm-cm498-pfs", "gbm-cm498-resection", "gbm-cm498-fatal", "gbm-niraparib-pending"],
      },
    },
    "omit-nivolumab": {
      shortName: "Avoid adding nivolumab to chemoradiation",
      studyLabel: "CheckMate 548",
      comparisonLabel: "vs Placebo + chemoradiation",
      cardSummary: {
        text: "In methylated or indeterminate tumours, adding nivolumab did not improve OS (28.9 vs 32.1 months, HR 1.1) or PFS (10.6 vs 10.3 months, HR 1.1) and raised grade 3–4 treatment-related events (52.4% vs 33.6%).",
        claims: ["gbm-cm548-os", "gbm-cm548-pfs", "gbm-cm548-severe"],
      },
      detailNarrative: {
        text: "CheckMate 548 found no overall survival gain (median 28.9 vs 32.1 months, HR 1.1), no blinded progression-free survival gain (10.6 vs 10.3 months, HR 1.1), and no established PD-L1 subgroup benefit when adding nivolumab to chemoradiation, while increasing severe treatment-related adverse events from 33.6% to 52.4%.",
        claims: ["gbm-cm548-os", "gbm-cm548-pfs", "gbm-cm548-pdl1", "gbm-cm548-severe"],
      },
    },
  },
  visitPrompt: "“Given my age, functional score, and MGMT methylation result, does standard or short-course chemoradiation fit best—and after radiation, should we plan maintenance tumour treating fields?”",
  reviewedOn: "2026-12-20",
};
