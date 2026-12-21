import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for IDH-Mutant Astrocytoma and Oligodendroglioma.
 * Covers grade 2 watch-and-wait vs vorasidenib (INDIGO), high-risk grade 2 RT+PCV vs RT vs TMZ (RTOG 9802, EORTC 22033),
 * grade 3 astrocytoma RT+adjuvant TMZ (CATNON), and grade 3 oligodendroglioma RT+PCV vs RT vs TMZ (RTOG 9402, EORTC 26951, CODEL).
 */
export const report: DecisionReportNarrative = {
  decisionId: "idh-mutant-glioma-decision",
  questionTitle: "How do grade, 1p/19q codeletion, and treatment urgency shape IDH-mutant glioma therapy?",
  lede: {
    text: "After surgery for an IDH-mutant glioma, three pathology and clinical gates separate the randomized trials: whether the tumour is an astrocytoma or a 1p/19q-codeleted oligodendroglioma, whether it is grade 2 or grade 3, and—for grade 2—whether radiation and chemotherapy can safely wait.",
    claims: [
      "idhg-indigo-pfs-astrocytoma",
      "idhg-r9802-os-oligodendroglioma",
      "idhg-catnon-adjuvant-os",
      "idhg-pcv-codeleted-os",
    ],
  },
  optionGroups: [
    {
      id: "grade-2-astrocytoma",
      label: "Grade 2 IDH-mutant astrocytoma",
      summary: "Vorasidenib versus active surveillance when treatment can wait, or radiotherapy plus PCV versus single-modality options when high-risk.",
      options: [
        "idhg-vorasidenib-astrocytoma",
        "idhg-surveillance-astrocytoma",
        "idhg-rt-pcv-astrocytoma",
        "idhg-rt-alone-astrocytoma",
        "idhg-tmz-alone-astrocytoma",
      ],
    },
    {
      id: "grade-2-oligodendroglioma",
      label: "Grade 2 oligodendroglioma (1p/19q-codeleted)",
      summary: "Vorasidenib versus surveillance when radiation can wait, or radiotherapy plus PCV versus radiotherapy or temozolomide alone.",
      options: [
        "idhg-vorasidenib-oligodendroglioma",
        "idhg-surveillance-oligodendroglioma",
        "idhg-rt-pcv-oligodendroglioma",
        "idhg-rt-alone-oligodendroglioma",
        "idhg-tmz-alone-oligodendroglioma",
      ],
    },
    {
      id: "grade-3-astrocytoma",
      label: "Grade 3 IDH-mutant astrocytoma",
      summary: "CATNON randomized evidence for adjuvant temozolomide after radiotherapy versus radiotherapy alone.",
      options: [
        "idhg-rt-adjuvant-tmz-grade3-astrocytoma",
        "idhg-rt-alone-grade3-astrocytoma",
      ],
    },
    {
      id: "grade-3-oligodendroglioma",
      label: "Grade 3 oligodendroglioma (1p/19q-codeleted)",
      summary: "Long-term survival evidence for radiotherapy plus PCV versus radiotherapy alone or temozolomide alone.",
      options: [
        "idhg-rt-pcv-grade3-oligodendroglioma",
        "idhg-rt-alone-grade3-oligodendroglioma",
        "idhg-tmz-alone-grade3-oligodendroglioma",
      ],
    },
  ],
  comparabilityHeadline: "Nine head-to-head randomized comparisons operate within specific grade and molecular strata—not across urgency groups.",
  comparabilityNarrative: {
    text: "INDIGO compared vorasidenib directly against placebo surveillance when immediate radiation and chemotherapy were not needed (median PFS 27.7 vs 11.1 months across pooled grade 2 tumours). When immediate therapy is needed, RTOG 9802 showed longer overall survival with radiotherapy plus PCV over radiotherapy alone in high-risk grade 2 astrocytoma (HR 0.38) and oligodendroglioma (HR 0.21); CATNON showed survival gain from adjuvant temozolomide after radiotherapy in grade 3 non-codeleted glioma (HR 0.64); and RTOG 9402 and EORTC 26951 showed survival gains for radiotherapy plus PCV in grade 3 codeleted oligodendroglioma. No trial in this model compares vorasidenib directly against radiotherapy plus chemotherapy.",
    claims: [
      "idhg-indigo-pfs-astrocytoma",
      "idhg-r9802-os-astrocytoma",
      "idhg-r9802-os-oligodendroglioma",
      "idhg-catnon-adjuvant-os",
      "idhg-pcv-codeleted-os",
    ],
  },
  options: {
    "idhg-vorasidenib-astrocytoma": {
      shortName: "Vorasidenib (grade 2 astrocytoma, can wait)",
      studyLabel: "INDIGO",
      comparisonLabel: "Head-to-head vs Active surveillance",
      cardSummary: {
        text: "In pooled grade 2 IDH-mutant glioma where radiation could wait, vorasidenib prolonged median PFS (27.7 vs 11.1 months) and delayed next intervention, with more grade 3+ adverse events (22.8% vs 13.5%).",
        claims: [
          "idhg-indigo-pfs-astrocytoma",
          "idhg-indigo-ttni-astrocytoma",
          "idhg-indigo-adverse-events-astrocytoma",
        ],
      },
      detailNarrative: {
        text: "INDIGO enrolled residual or recurrent grade 2 IDH-mutant astrocytomas and oligodendrogliomas after surgery alone when immediate radiation or chemotherapy was not needed, extending median progression-free survival to 27.7 months versus 11.1 months on placebo and delaying the next anticancer therapy.",
        claims: ["idhg-indigo-pfs-astrocytoma", "idhg-indigo-ttni-astrocytoma"],
      },
      watchFor: {
        text: "Grade 3 or higher side effects occurred in 22.8% versus 13.5% on placebo, including marked ALT liver-enzyme elevation in 9.6% on vorasidenib.",
        claims: ["idhg-indigo-adverse-events-astrocytoma"],
      },
    },
    "idhg-surveillance-astrocytoma": {
      shortName: "Active surveillance (grade 2 astrocytoma)",
      studyLabel: "INDIGO",
      comparisonLabel: "Head-to-head vs Vorasidenib",
      cardSummary: {
        text: "Avoided drug-related liver toxicity (grade 3+ events 13.5% vs 22.8%), though tumours grew sooner on scans (median PFS 11.1 vs 27.7 months).",
        claims: ["idhg-indigo-adverse-events-astrocytoma", "idhg-indigo-pfs-astrocytoma"],
      },
      detailNarrative: {
        text: "In INDIGO, surveillance with placebo had fewer grade 3+ adverse events (13.5% vs 22.8%) and avoided drug-induced ALT elevations, while progression occurred earlier than on vorasidenib (11.1 vs 27.7 months).",
        claims: ["idhg-indigo-adverse-events-astrocytoma", "idhg-indigo-pfs-astrocytoma"],
      },
    },
    "idhg-rt-pcv-astrocytoma": {
      shortName: "Radiotherapy then PCV (high-risk grade 2 astrocytoma)",
      studyLabel: "RTOG 9802",
      comparisonLabel: "Head-to-head vs Radiotherapy alone",
      cardSummary: {
        text: "Molecular re-analysis of RTOG 9802 showed longer overall survival with radiotherapy followed by PCV than with radiotherapy alone in high-risk grade 2 IDH-mutant astrocytoma (HR 0.38).",
        claims: ["idhg-r9802-os-astrocytoma"],
      },
      detailNarrative: {
        text: "When immediate treatment is indicated for high-risk grade 2 IDH-mutant astrocytoma, adding PCV chemotherapy after radiotherapy substantially improved overall survival versus radiotherapy alone (HR 0.38) in RTOG 9802.",
        claims: ["idhg-r9802-os-astrocytoma"],
      },
    },
    "idhg-rt-alone-astrocytoma": {
      shortName: "Radiotherapy alone (high-risk grade 2 astrocytoma)",
      studyLabel: "RTOG 9802 · EORTC 22033",
      comparisonLabel: "Head-to-head vs RT + PCV & TMZ alone",
      cardSummary: {
        text: "Delayed progression longer than temozolomide alone in exploratory EORTC 22033 molecular analysis, but resulted in shorter survival than radiotherapy followed by PCV in RTOG 9802 (HR 0.38).",
        claims: ["idhg-e22033-pfs-astrocytoma", "idhg-r9802-os-astrocytoma"],
      },
      detailNarrative: {
        text: "Radiotherapy alone outperformed single-agent temozolomide on progression-free survival in exploratory EORTC 22033 molecular data for grade 2 IDH-mutant astrocytoma, yet RTOG 9802 demonstrated longer overall survival when PCV followed radiotherapy (HR 0.38).",
        claims: ["idhg-e22033-pfs-astrocytoma", "idhg-r9802-os-astrocytoma"],
      },
    },
    "idhg-tmz-alone-astrocytoma": {
      shortName: "Temozolomide alone (high-risk grade 2 astrocytoma)",
      studyLabel: "EORTC 22033",
      comparisonLabel: "Head-to-head vs Radiotherapy alone",
      cardSummary: {
        text: "In exploratory molecular analysis of EORTC 22033, progression occurred sooner with temozolomide alone than with radiotherapy in grade 2 IDH-mutant astrocytoma.",
        claims: ["idhg-e22033-pfs-astrocytoma"],
      },
      detailNarrative: {
        text: "Exploratory molecular subgroup analysis of EORTC 22033 found shorter progression-free survival with initial temozolomide alone compared with radiotherapy alone in grade 2 IDH-mutant astrocytoma.",
        claims: ["idhg-e22033-pfs-astrocytoma"],
      },
    },
    "idhg-vorasidenib-oligodendroglioma": {
      shortName: "Vorasidenib (grade 2 oligo, can wait)",
      studyLabel: "INDIGO",
      comparisonLabel: "Head-to-head vs Active surveillance",
      cardSummary: {
        text: "Delayed progression (median PFS 27.7 vs 11.1 months in the pooled grade 2 INDIGO trial) and next intervention, with grade 3+ adverse events in 22.8% vs 13.5%.",
        claims: [
          "idhg-indigo-pfs-oligodendroglioma",
          "idhg-indigo-ttni-oligodendroglioma",
          "idhg-indigo-adverse-events-oligodendroglioma",
        ],
      },
      detailNarrative: {
        text: "In INDIGO's pooled grade 2 IDH-mutant population (including oligodendroglioma), vorasidenib prolonged median progression-free survival from 11.1 months to 27.7 months and postponed subsequent radiotherapy or chemotherapy.",
        claims: ["idhg-indigo-pfs-oligodendroglioma", "idhg-indigo-ttni-oligodendroglioma"],
      },
      watchFor: {
        text: "Grade 3+ adverse events occurred in 22.8% on vorasidenib versus 13.5% on placebo, led by marked ALT elevation in 9.6%.",
        claims: ["idhg-indigo-adverse-events-oligodendroglioma"],
      },
    },
    "idhg-surveillance-oligodendroglioma": {
      shortName: "Active surveillance (grade 2 oligo)",
      studyLabel: "INDIGO",
      comparisonLabel: "Head-to-head vs Vorasidenib",
      cardSummary: {
        text: "Fewer grade 3+ adverse events without drug therapy (13.5% vs 22.8%), at the cost of earlier tumour growth on scans (median 11.1 vs 27.7 months).",
        claims: ["idhg-indigo-adverse-events-oligodendroglioma", "idhg-indigo-pfs-oligodendroglioma"],
      },
      detailNarrative: {
        text: "Active surveillance in INDIGO carried lower grade 3+ toxicity (13.5% vs 22.8%), while tumours progressed sooner than with vorasidenib (median 11.1 vs 27.7 months).",
        claims: ["idhg-indigo-adverse-events-oligodendroglioma", "idhg-indigo-pfs-oligodendroglioma"],
      },
    },
    "idhg-rt-pcv-oligodendroglioma": {
      shortName: "Radiotherapy then PCV (high-risk grade 2 oligo)",
      studyLabel: "RTOG 9802",
      comparisonLabel: "Head-to-head vs Radiotherapy alone",
      cardSummary: {
        text: "Associated with substantially longer overall survival than radiotherapy alone in high-risk grade 2 oligodendroglioma (HR 0.21) in RTOG 9802 molecular analysis.",
        claims: ["idhg-r9802-os-oligodendroglioma"],
      },
      detailNarrative: {
        text: "In RTOG 9802's molecular re-analysis for high-risk grade 2 1p/19q-codeleted oligodendroglioma, adding PCV after radiotherapy strongly prolonged overall survival compared with radiotherapy alone (HR 0.21).",
        claims: ["idhg-r9802-os-oligodendroglioma"],
      },
    },
    "idhg-rt-alone-oligodendroglioma": {
      shortName: "Radiotherapy alone (high-risk grade 2 oligo)",
      studyLabel: "RTOG 9802",
      comparisonLabel: "Head-to-head vs RT + PCV",
      cardSummary: {
        text: "Inferior overall survival compared with adding PCV after radiotherapy in high-risk grade 2 oligodendroglioma (HR 0.21 in RTOG 9802).",
        claims: ["idhg-r9802-os-oligodendroglioma"],
      },
      detailNarrative: {
        text: "In high-risk grade 2 oligodendroglioma, radiotherapy alone resulted in shorter overall survival than radiotherapy followed by PCV in RTOG 9802 (HR 0.21).",
        claims: ["idhg-r9802-os-oligodendroglioma"],
      },
    },
    "idhg-tmz-alone-oligodendroglioma": {
      shortName: "Temozolomide alone (high-risk grade 2 oligo)",
      studyLabel: "EORTC 22033",
      comparisonLabel: "Head-to-head vs Radiotherapy alone",
      cardSummary: {
        text: "Across high-risk grade 2 glioma in EORTC 22033, temozolomide alone did not significantly differ from radiotherapy alone (median PFS 39 vs 46 months) and has not been shown equivalent to radiotherapy plus PCV.",
        claims: ["idhg-e22033-pfs-oligodendroglioma"],
      },
      detailNarrative: {
        text: "In EORTC 22033 (477 patients, 48 months median follow-up), initial temozolomide alone yielded a median progression-free survival of 39 months versus 46 months with radiotherapy alone, without proving equivalence to modern combined chemoradiotherapy.",
        claims: ["idhg-e22033-pfs-oligodendroglioma"],
      },
    },
    "idhg-rt-adjuvant-tmz-grade3-astrocytoma": {
      shortName: "RT then adjuvant temozolomide (grade 3 astrocytoma)",
      studyLabel: "CATNON",
      comparisonLabel: "Head-to-head vs Radiotherapy alone",
      cardSummary: {
        text: "Adjuvant temozolomide after radiotherapy lengthened median survival in CATNON (82.3 vs 46.9 months; HR 0.64) with stronger benefit in IDH-mutant tumours, whereas concurrent temozolomide during RT showed no clear OS gain (HR 0.97).",
        claims: [
          "idhg-catnon-adjuvant-os",
          "idhg-catnon-adj-idh",
          "idhg-catnon-concurrent-os",
        ],
      },
      detailNarrative: {
        text: "CATNON tested temozolomide during and/or after radiotherapy for non-codeleted grade 3 glioma: adjuvant temozolomide after radiotherapy lengthened median overall survival from 46.9 months to 82.3 months (HR 0.64, with IDH interaction P = 0.001), whereas concurrent temozolomide during radiation showed no clear overall survival gain (HR 0.97) and no established IDH interaction.",
        claims: [
          "idhg-catnon-adjuvant-os",
          "idhg-catnon-adj-idh",
          "idhg-catnon-concurrent-os",
          "idhg-catnon-concurrent-idh",
        ],
      },
      watchFor: {
        text: "Grade 3 or 4 blood-count toxicity occurred in 15% (55 of 368) of patients receiving adjuvant temozolomide in CATNON.",
        claims: ["idhg-catnon-adjuvant-toxicity"],
      },
    },
    "idhg-rt-alone-grade3-astrocytoma": {
      shortName: "Radiotherapy alone (grade 3 astrocytoma)",
      studyLabel: "CATNON",
      comparisonLabel: "Head-to-head vs RT + adjuvant TMZ",
      cardSummary: {
        text: "Median survival was shorter without adjuvant temozolomide in CATNON (46.9 vs 82.3 months; HR 0.64).",
        claims: ["idhg-catnon-adjuvant-os"],
      },
      detailNarrative: {
        text: "In CATNON's second interim analysis for non-codeleted grade 3 gliomas, radiotherapy without adjuvant temozolomide resulted in shorter median overall survival (46.9 months vs 82.3 months; HR 0.64).",
        claims: ["idhg-catnon-adjuvant-os"],
      },
    },
    "idhg-rt-pcv-grade3-oligodendroglioma": {
      shortName: "Radiotherapy + PCV (grade 3 oligo)",
      studyLabel: "RTOG 9402 · EORTC 26951",
      comparisonLabel: "Head-to-head vs Radiotherapy alone",
      cardSummary: {
        text: "Two randomized trials showed longer overall survival in 1p/19q-codeleted grade 3 oligodendroglioma: median 13.2 vs 7.3 years (RTOG 9402) and 14.2 vs 9.3 years (EORTC 26951).",
        claims: ["idhg-pcv-codeleted-os"],
      },
      detailNarrative: {
        text: "Both RTOG 9402 (median survival 13.2 vs 7.3 years) and EORTC 26951 (14.2 vs 9.3 years) demonstrated substantial long-term overall survival gains from adding PCV chemotherapy to radiotherapy in 1p/19q-codeleted grade 3 oligodendroglioma.",
        claims: ["idhg-pcv-codeleted-os"],
      },
    },
    "idhg-rt-alone-grade3-oligodendroglioma": {
      shortName: "Radiotherapy alone (grade 3 oligo)",
      studyLabel: "RTOG 9402 · EORTC 26951",
      comparisonLabel: "Head-to-head vs RT + PCV",
      cardSummary: {
        text: "Shorter median survival than radiotherapy plus PCV in both RTOG 9402 (7.3 vs 13.2 years) and EORTC 26951 (9.3 vs 14.2 years).",
        claims: ["idhg-pcv-codeleted-os"],
      },
      detailNarrative: {
        text: "Omitting PCV chemotherapy after radiotherapy led to shorter median overall survival in 1p/19q-codeleted grade 3 oligodendroglioma across both RTOG 9402 (7.3 vs 13.2 years) and EORTC 26951 (9.3 vs 14.2 years).",
        claims: ["idhg-pcv-codeleted-os"],
      },
    },
    "idhg-tmz-alone-grade3-oligodendroglioma": {
      shortName: "Temozolomide alone (grade 3 oligo)",
      studyLabel: "CODEL",
      comparisonLabel: "Head-to-head vs RT-containing arms",
      cardSummary: {
        text: "Produced shorter progression-free survival than radiotherapy-containing treatment in 1p/19q-codeleted grade 3 oligodendroglioma in CODEL.",
        claims: ["idhg-codel-tmz-alone-pfs"],
      },
      detailNarrative: {
        text: "In CODEL for codeleted grade 3 oligodendroglioma, omitting radiotherapy and giving temozolomide alone led to shorter progression-free survival than regimens that included radiotherapy.",
        claims: ["idhg-codel-tmz-alone-pfs"],
      },
    },
  },
  visitPrompt: "“Based on my exact IDH mutation, 1p/19q codeletion status, WHO grade, and residual tumour on MRI, can radiation and chemotherapy safely wait—or which combined regimen gives me the strongest survival evidence?”",
  reviewedOn: "2026-12-20",
};
