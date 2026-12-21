import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Breast Cancer Survivorship:
 * Ovarian function, fertility/pregnancy, premenopausal endocrine suppression, and follow-up surveillance.
 */
export const report: DecisionReportNarrative = {
  decisionId: "breast-survivorship-decision",
  questionTitle: "How do ovarian protection, pregnancy plans, and follow-up scans fit after early breast cancer?",
  lede: {
    text: "Survivorship decisions after stage I–III breast cancer span three distinct questions: protecting fertility or pausing endocrine therapy for pregnancy, choosing tamoxifen versus exemestane with ovarian suppression, and deciding whether routine intensive scans add value beyond clinical follow-up and mammography.",
    claims: [
      "bsurv-preservation",
      "bsurv-combined-dfs",
      "bsurv-pooled-survival",
    ],
  },
  optionGroups: [
    {
      id: "fertility-and-pregnancy",
      label: "Fertility preservation, ovarian protection & pregnancy",
      summary: "Pre-treatment egg or embryo freezing, GnRH agonists during chemotherapy, endocrine-therapy pause criteria, and BRCA carrier pregnancy data.",
      options: [
        "bsurv-cryopreservation",
        "bsurv-goserelin",
        "bsurv-pause",
        "bsurv-carrier-counselling",
      ],
    },
    {
      id: "ovarian-suppression-endocrine",
      label: "Premenopausal ovarian suppression with endocrine therapy",
      summary: "Head-to-head SOFT and TEXT comparison of exemestane versus tamoxifen alongside ovarian suppression.",
      options: ["bsurv-exemestane", "bsurv-tamoxifen"],
    },
    {
      id: "post-treatment-surveillance",
      label: "Follow-up & imaging surveillance after curative treatment",
      summary: "Clinical exams and mammography versus routine systemic scans, plus separate observational data on breast MRI.",
      options: ["bsurv-standard", "bsurv-intensive", "bsurv-breast-mri"],
    },
  ],
  comparabilityHeadline: "Direct trials compare exemestane vs tamoxifen with ovarian suppression and standard vs intensive follow-up, while pregnancy pause and MRI rely on non-randomized data.",
  comparabilityNarrative: {
    text: "SOFT and TEXT directly randomized premenopausal women receiving ovarian suppression to exemestane versus tamoxifen (improving 12-year disease-free survival with HR 0.79, while overall survival remained inconclusive at HR 0.93), and randomized follow-up trials pooled by Cochrane found no clear survival gain from routine intensive imaging over clinical visits and mammography (HR 0.98). By contrast, no randomized trial compares pausing endocrine therapy for pregnancy against continuing it, and no randomized evidence shows that routine ctDNA, tumour-marker, or PET/CT surveillance prolongs life without symptoms.",
    claims: [
      "bsurv-combined-dfs",
      "bsurv-combined-os",
      "bsurv-pooled-survival",
      "bsurv-no-randomized-pause",
      "bsurv-modern-surveillance",
    ],
  },
  options: {
    "bsurv-cryopreservation": {
      shortName: "Egg or embryo freezing before treatment",
      studyLabel: "ASCO fertility guideline",
      comparisonLabel: "Established preservation pathway",
      cardSummary: {
        text: "ASCO recommends early fertility-specialist referral before treatment for established egg or embryo freezing; a GnRH agonist may be discussed as an additional measure, not a replacement.",
        claims: ["bsurv-preservation"],
      },
      detailNarrative: {
        text: "ASCO recommends discussing fertility before starting cancer treatment and offering established preservation options such as egg or embryo freezing, with a GnRH agonist during chemotherapy considered only as a possible additional measure in breast cancer.",
        claims: ["bsurv-preservation"],
      },
    },
    "bsurv-goserelin": {
      shortName: "Goserelin during chemotherapy (HR-negative)",
      studyLabel: "POEMS & pooled meta-analysis",
      comparisonLabel: "vs Chemotherapy alone",
      cardSummary: {
        text: "Lowered two-year ovarian failure (8% vs 22% in POEMS; pooled adjusted OR 0.38) and raised pregnancies, with more grade 2+ toxic effects (48% vs 24%) and no proven overall survival gain.",
        claims: [
          "bsurv-ovarian-protection",
          "bsurv-pooled-ovarian",
          "bsurv-poems-toxicity",
          "bsurv-pooled-os",
        ],
      },
      detailNarrative: {
        text: "In POEMS for hormone receptor-negative disease, adding goserelin during chemotherapy lowered two-year ovarian failure (8% vs 22%) and raised five-year pregnancy incidence (23.1% vs 12.2%), consistent with pooled meta-analysis data (adjusted OR 0.38 for premature ovarian insufficiency). Final survival comparisons in POEMS and the pooled analysis (adjusted HR 0.67) did not establish an overall survival benefit, and goserelin does not replace egg or embryo freezing.",
        claims: [
          "bsurv-ovarian-protection",
          "bsurv-poems-pregnancy",
          "bsurv-pooled-ovarian",
          "bsurv-pooled-os",
          "bsurv-preservation",
        ],
      },
      watchFor: {
        text: "Grade 2 or higher toxic effects occurred in 48% with goserelin versus 24% with chemotherapy alone in POEMS, and returning periods do not guarantee pregnancy.",
        claims: ["bsurv-poems-toxicity", "bsurv-promise-pregnancy"],
      },
    },
    "bsurv-pause": {
      shortName: "Pregnancy pause during endocrine therapy",
      studyLabel: "POSITIVE",
      comparisonLabel: "Single-arm vs external controls",
      cardSummary: {
        text: "After 18 to 30 months of endocrine therapy (age 42 or younger), five-year breast cancer events were 12.3% vs 13.2% in matched SOFT/TEXT controls, and 69% had a live birth; no randomized trial exists.",
        claims: [
          "bsurv-positive-protocol",
          "bsurv-positive-events",
          "bsurv-positive-birth",
          "bsurv-no-randomized-pause",
        ],
      },
      detailNarrative: {
        text: "POSITIVE enrolled women aged 42 or younger with HR-positive early breast cancer after 18 to 30 months of endocrine therapy and permitted a pause of up to 2 years to try for pregnancy. Five-year breast cancer event rates were 12.3% versus 13.2% in matched external controls, and 69% had at least one live birth, though POSITIVE is a single-group study with longer follow-up ongoing.",
        claims: [
          "bsurv-positive-protocol",
          "bsurv-positive-events",
          "bsurv-positive-birth",
          "bsurv-no-randomized-pause",
        ],
      },
    },
    "bsurv-carrier-counselling": {
      shortName: "Pregnancy after treatment (BRCA carrier)",
      studyLabel: "Retrospective BRCA cohort",
      comparisonLabel: "Observational (no RCT)",
      cardSummary: {
        text: "In a retrospective cohort of young germline BRCA carriers, subsequent pregnancy showed no clear overall association with disease-free survival (adjusted HR 0.99).",
        claims: ["bsurv-brca-pregnancy"],
      },
      detailNarrative: {
        text: "For young germline BRCA carriers considering pregnancy after breast cancer treatment, retrospective observational data showed no clear overall difference in disease-free survival (adjusted HR 0.99), though certainty is very low without randomized evidence.",
        claims: ["bsurv-brca-pregnancy"],
      },
    },
    "bsurv-exemestane": {
      shortName: "Exemestane + ovarian suppression",
      studyLabel: "SOFT & TEXT combined",
      comparisonLabel: "Head-to-head vs Tamoxifen + OFS",
      cardSummary: {
        text: "Improved 12-year disease-free survival over tamoxifen plus ovarian suppression (HR 0.79; 4.6% absolute gain), with inconclusive overall survival (HR 0.93) and 32.3% vs 31.0% grade 3+ adverse events.",
        claims: ["bsurv-combined-dfs", "bsurv-combined-os", "bsurv-combined-toxicity"],
      },
      detailNarrative: {
        text: "In combined SOFT and TEXT with ovarian suppression in both arms, exemestane improved 12-year disease-free survival over tamoxifen (HR 0.79, 4.6% absolute improvement), while overall survival remained inconclusive (HR 0.93).",
        claims: ["bsurv-combined-dfs", "bsurv-combined-os"],
      },
      watchFor: {
        text: "Targeted grade 3 or higher adverse events occurred in 32.3% on exemestane plus ovarian suppression and 31.0% on tamoxifen plus ovarian suppression.",
        claims: ["bsurv-combined-toxicity"],
      },
    },
    "bsurv-tamoxifen": {
      shortName: "Tamoxifen + ovarian suppression",
      studyLabel: "SOFT & TEXT",
      comparisonLabel: "Head-to-head vs Exemestane + OFS",
      cardSummary: {
        text: "Improved 12-year DFS (76.1% vs 71.9%) and 15-year breast cancer-free interval (75.7% vs 72.1%, HR 0.82) over tamoxifen alone in SOFT, with lower DFS than exemestane plus suppression (HR 0.79).",
        claims: ["bsurv-soft-dfs", "bsurv-soft-recurrence", "bsurv-combined-dfs"],
      },
      detailNarrative: {
        text: "In SOFT, adding ovarian suppression to tamoxifen improved 12-year disease-free survival (76.1% vs 71.9%) and 15-year breast cancer-free interval (75.7% vs 72.1%), while 12-year overall survival was 89.0% versus 86.8% (HR 0.78, confidence interval crossing no difference). Against exemestane plus suppression, tamoxifen had lower 12-year DFS.",
        claims: ["bsurv-soft-dfs", "bsurv-soft-recurrence", "bsurv-soft-os", "bsurv-combined-dfs"],
      },
      watchFor: {
        text: "Targeted grade 3 or higher adverse events affected 31.0% on tamoxifen with ovarian suppression versus 32.3% on exemestane with ovarian suppression.",
        claims: ["bsurv-combined-toxicity"],
      },
    },
    "bsurv-standard": {
      shortName: "Clinical follow-up + mammography",
      studyLabel: "ASCO & Cochrane / GIVIO",
      comparisonLabel: "Head-to-head vs Intensive scans",
      cardSummary: {
        text: "ASCO-recommended baseline follow-up; randomized trials (Cochrane HR 0.98; GIVIO 20% vs 18% deaths) found no clear survival gain from routine asymptomatic systemic scans, with testing reserved for new symptoms.",
        claims: ["bsurv-follow-up", "bsurv-pooled-survival", "bsurv-givio"],
      },
      detailNarrative: {
        text: "ASCO recommends tailored clinical follow-up and mammography, with prompt investigation of new symptoms. Pooled randomized trials (Cochrane HR 0.98) and GIVIO (median 71 months follow-up) showed no clear survival gain from scheduled routine systemic scans, and no randomized evidence proves routine ctDNA, tumour markers, or PET/CT prolong life without symptoms.",
        claims: ["bsurv-follow-up", "bsurv-pooled-survival", "bsurv-givio", "bsurv-modern-surveillance"],
      },
    },
    "bsurv-intensive": {
      shortName: "Routine intensive systemic surveillance",
      studyLabel: "GIVIO & Italian RCTs",
      comparisonLabel: "Head-to-head vs Clinical follow-up",
      cardSummary: {
        text: "Discouraged without symptoms: GIVIO (20% vs 18% deaths), the Italian trial (10-year mortality RR 1.05), and Cochrane pooling (HR 0.98) found no survival benefit from scheduled systemic imaging.",
        claims: ["bsurv-givio", "bsurv-italian", "bsurv-pooled-survival"],
      },
      detailNarrative: {
        text: "Randomized trials comparing scheduled chest X-rays, bone scans, liver imaging, or laboratory panels against clinical follow-up and mammography did not establish a mortality reduction (Cochrane HR 0.98; Italian ten-year RR 1.05). Routine asymptomatic ctDNA, tumour-marker, or PET/CT surveillance also lacks randomized survival evidence.",
        claims: ["bsurv-givio", "bsurv-italian", "bsurv-pooled-survival", "bsurv-modern-surveillance"],
      },
    },
    "bsurv-breast-mri": {
      shortName: "Local breast MRI surveillance",
      studyLabel: "Wernli et al. cohort",
      comparisonLabel: "Observational vs mammography",
      cardSummary: {
        text: "Separate from systemic scans: observational data found more cancers detected per exam (adjusted OR 1.7) alongside more biopsies (adjusted OR 2.2), with no clear sensitivity gain (OR 1.1) and no survival test.",
        claims: ["bsurv-mri-detection", "bsurv-mri-sensitivity", "bsurv-mri-biopsy"],
      },
      detailNarrative: {
        text: "In an observational surveillance cohort comparing breast MRI with mammography alone, MRI was associated with higher cancer detection per examination (adjusted OR 1.7) but also more than twice the odds of biopsy (adjusted OR 2.2), with no clear sensitivity difference (OR 1.1) and no survival endpoint.",
        claims: ["bsurv-mri-detection", "bsurv-mri-sensitivity", "bsurv-mri-biopsy"],
      },
      watchFor: {
        text: "Breast MRI led to more biopsies per examination than mammography alone (adjusted OR 2.2) without an established survival advantage.",
        claims: ["bsurv-mri-biopsy", "bsurv-mri-sensitivity"],
      },
    },
  },
  visitPrompt: "“Given my receptor status, age, and personal goals, should we involve a fertility specialist before treatment, how do we choose between exemestane and tamoxifen with ovarian suppression, and what follow-up schedule matches my risk?”",
  reviewedOn: "2026-12-20",
};
