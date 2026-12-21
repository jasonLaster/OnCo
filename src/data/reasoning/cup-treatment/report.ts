import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Cancer of Unknown Primary (CUP).
 * Separates diagnostic workup, favourable clinical syndromes, first-line chemotherapy vs site-classifier trials,
 * CUPISCO molecularly guided consolidation, and tumour-agnostic biomarker options.
 */
export const report: DecisionReportNarrative = {
  decisionId: "cup-treatment-decision",
  questionTitle: "How is cancer of unknown primary treated across clinical patterns and tumour testing?",
  lede: {
    text: "Care for cancer of unknown primary starts by checking whether pathology and scan patterns match a recognisable favourable syndrome treated like its likely organ of origin, while unfavourable disease relies on platinum chemotherapy, early genomic profiling, and molecularly guided options tested in CUPISCO and tumour-agnostic pathways.",
    claims: ["cup-workup", "cup-profiling", "cup-pc", "cup-updated"],
  },
  optionGroups: [
    {
      id: "workup-and-support",
      label: "Initial CUP team review, genomic profiling, and supportive care",
      summary: "Confirming the diagnosis, preserving tissue for genomic testing, or focusing on comfort when systemic therapy is unsuitable.",
      options: ["cup-workup", "cup-profiling", "cup-support"],
    },
    {
      id: "favourable-and-neuroendocrine",
      label: "Recognisable favourable & neuroendocrine patterns",
      summary: "Specific clinicopathologic patterns managed under organ-specific or neuroendocrine pathways rather than generic CUP chemotherapy.",
      options: [
        "cup-breast",
        "cup-ovary",
        "cup-neck",
        "cup-colon",
        "cup-local",
        "cup-midline",
        "cup-nec",
        "cup-net",
      ],
    },
    {
      id: "first-line-unfavourable",
      label: "First-line systemic therapy & primary-site classifiers",
      summary: "Empirical platinum doublets compared with gene-expression site-prediction strategies.",
      options: ["cup-pc", "cup-gc", "cup-classifier"],
    },
    {
      id: "molecularly-guided-consolidation",
      label: "Molecularly guided therapy after initial disease control",
      summary: "Switching from platinum induction to matched targeted or immune therapy in non-squamous CUP.",
      options: ["cup-guided", "cup-protocol"],
    },
    {
      id: "later-line-and-biomarkers",
      label: "After progression & tumour-agnostic biomarker targets",
      summary: "Immunotherapy and targeted drugs matched to MSI-H/dMMR, high TMB, NTRK, RET, BRAF V600E, or HER2 IHC 3+.",
      options: [
        "cup-nivo",
        "cup-msi",
        "cup-tmb",
        "cup-laro",
        "cup-entre",
        "cup-ret",
        "cup-braf",
        "cup-her2",
      ],
    },
  ],
  comparabilityHeadline: "One direct trial pair tests site-predicted therapy against carboplatin plus paclitaxel, while CUPISCO tests molecularly guided consolidation against continued chemotherapy.",
  comparabilityNarrative: {
    text: "Across unfavourable CUP, the Hayashi trial found no survival gain from site-predicted therapy over empirical carboplatin plus paclitaxel (1-year survival 44.0% vs 54.9%) and GEFCAPI found no progression-free survival gain, whereas the single-centre Fudan trial reported longer progression-free survival (9.6 vs 6.6 months). After initial platinum disease control, CUPISCO improved progression-free survival (6.1 vs 4.4 months, HR 0.75) without a statistically significant overall survival gain (HR 0.79); most favourable-pattern and biomarker pathways come from guidelines or single-arm cohorts.",
    claims: [
      "cup-hayashi",
      "cup-gefcapi",
      "cup-fudan",
      "cup-updated",
      "cup-survival",
    ],
  },
  options: {
    "cup-workup": {
      shortName: "Specialist CUP diagnostic review",
      studyLabel: "SEOM-GECOD guideline",
      comparisonLabel: "Required diagnostic gate",
      cardSummary: {
        text: "Review biopsy pathology, special immunohistochemistry stains, and imaging with a dedicated CUP team before assigning treatment.",
        claims: ["cup-workup"],
      },
      detailNarrative: {
        text: "Before treating a cancer as unfavourable CUP, the multidisciplinary team reviews pathology, stains, and scans to rule out a treatable primary or recognisable favourable clinical syndrome.",
        claims: ["cup-workup"],
      },
    },
    "cup-profiling": {
      shortName: "Genomic profiling at diagnosis",
      studyLabel: "SEOM-GECOD guideline",
      comparisonLabel: "Diagnostic planning step",
      cardSummary: {
        text: "Discuss comprehensive genomic testing at diagnosis and preserve sufficient biopsy tissue early.",
        claims: ["cup-profiling"],
      },
      detailNarrative: {
        text: "Early tissue preservation enables molecular profiling for actionable alterations (such as NTRK, RET, BRAF V600E, MSI-H, high TMB, or CUPISCO-matched pathways).",
        claims: ["cup-profiling"],
      },
    },
    "cup-pc": {
      shortName: "Carboplatin + paclitaxel",
      studyLabel: "Huebner / Hayashi / SEOM-GECOD",
      comparisonLabel: "Head-to-head vs site-predicted therapy",
      cardSummary: {
        text: "Standard empirical platinum doublet; median survival was 11 vs 7 months against gemcitabine plus vinorelbine in Huebner, and 1-year survival was 54.9% vs 44.0% against site-predicted therapy in Hayashi.",
        claims: ["cup-pc", "cup-huebner", "cup-hayashi"],
      },
      detailNarrative: {
        text: "Carboplatin with paclitaxel is an established empirical platinum combination for unfavourable CUP, with 1-year survival of 38% vs 29% over gemcitabine plus vinorelbine in a randomised phase 2 trial.",
        claims: ["cup-pc", "cup-huebner"],
      },
    },
    "cup-gc": {
      shortName: "Cisplatin + gemcitabine",
      studyLabel: "SEOM-GECOD guideline",
      comparisonLabel: "Alternative empirical platinum doublet",
      cardSummary: {
        text: "Recognised alternative empirical platinum combination for first-line unfavourable CUP.",
        claims: ["cup-gc"],
      },
      detailNarrative: {
        text: "SEOM-GECOD lists cisplatin with gemcitabine alongside carboplatin with paclitaxel as an empirical first-line platinum backbone.",
        claims: ["cup-gc"],
      },
    },
    "cup-classifier": {
      shortName: "Site-classifier-guided therapy",
      studyLabel: "FUDAN-CUP-001 / Hayashi / GEFCAPI",
      comparisonLabel: "Head-to-head vs empirical chemo",
      cardSummary: {
        text: "Mixed trial evidence: single-centre Fudan extended PFS (9.6 vs 6.6 months), but Hayashi (1-year OS 44.0% vs 54.9%) and GEFCAPI showed no significant benefit over empirical chemotherapy.",
        claims: ["cup-fudan", "cup-hayashi", "cup-gefcapi"],
      },
      detailNarrative: {
        text: "While the single-centre Fudan trial reported longer progression-free survival with site-predicted treatment, two earlier multicentre trials (Hayashi and GEFCAPI) found no significant improvement over empirical platinum chemotherapy.",
        claims: ["cup-fudan", "cup-hayashi", "cup-gefcapi"],
      },
      watchFor: {
        text: "Neither Hayashi nor GEFCAPI confirmed a survival or progression-free survival advantage over standard empirical chemotherapy.",
        claims: ["cup-hayashi", "cup-gefcapi"],
      },
    },
    "cup-guided": {
      shortName: "Molecularly guided consolidation",
      studyLabel: "CUPISCO",
      comparisonLabel: "vs Continued platinum chemo",
      cardSummary: {
        text: "Extended progression-free survival after platinum disease control (6.1 vs 4.4 months, HR 0.75); overall survival did not differ significantly (15.2 vs 12.8 months, HR 0.79).",
        claims: ["cup-updated", "cup-survival"],
      },
      detailNarrative: {
        text: "In CUPISCO for unfavourable non-squamous CUP controlled on platinum induction, switching to molecularly guided therapy prolonged progression-free survival at both primary (hazard ratio 0.72) and updated (HR 0.75) analyses, without proving an overall survival difference.",
        claims: ["cup-primary", "cup-updated", "cup-survival"],
      },
      watchFor: {
        text: "Grade 3 to 5 treatment-related adverse events affected 49% with guided therapy versus 36.3% with continued chemotherapy.",
        claims: ["cup-toxicity"],
      },
    },
    "cup-nivo": {
      shortName: "Nivolumab after chemotherapy",
      studyLabel: "NivoCUP (single-arm)",
      comparisonLabel: "No control arm",
      cardSummary: {
        text: "Produced an independently reviewed response in 22.2% of 45 previously treated patients in a single-arm study.",
        claims: ["cup-nivo"],
      },
      detailNarrative: {
        text: "Nivolumab showed activity after prior chemotherapy in a 45-patient single-arm cohort without a randomised comparator.",
        claims: ["cup-nivo"],
      },
    },
    "cup-her2": {
      shortName: "Trastuzumab deruxtecan (HER2 IHC 3+)",
      studyLabel: "DESTINY-PanTumor02",
      comparisonLabel: "Single-arm basket trial",
      cardSummary: {
        text: "Across tumour types with central HER2 IHC 3+ expression, 61.3% responded in a single-arm study, with 10.5% drug-related interstitial lung disease.",
        claims: ["cup-her2", "cup-lung"],
      },
      detailNarrative: {
        text: "DESTINY-PanTumor02 evaluated trastuzumab deruxtecan across solid tumours with central HER2 IHC 3+ staining without a control arm, showing a 61.3% response rate.",
        claims: ["cup-her2"],
      },
      watchFor: {
        text: "Drug-related interstitial lung disease occurred in 10.5% of treated patients across tumour types.",
        claims: ["cup-lung"],
      },
    },
  },
  visitPrompt: "“Has a CUP team confirmed whether my biopsy matches a favourable treatable pattern—and have we saved enough tissue for full genomic testing (including MSI-H, TMB, NTRK, RET, BRAF, and HER2)?”",
  reviewedOn: "2026-12-20",
};
