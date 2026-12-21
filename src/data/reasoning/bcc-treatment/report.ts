import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Local Treatment of Basal Cell Carcinoma.
 * Covers standard excision, Mohs micrographic surgery, topical/photodynamic options, and observation.
 */
export const report: DecisionReportNarrative = {
  decisionId: "bcc-treatment-decision",
  questionTitle: "Which local treatment fits low-risk or high-risk basal cell carcinoma?",
  lede: {
    text: "Standard surgical excision offers the highest reported local control for low-risk basal cell carcinoma, while Mohs surgery lowers long-term recurrence for recurrent facial tumours and topical imiquimod, fluorouracil, photodynamic therapy, or observation serve selected low-risk lesions when surgery is unsuitable or declined.",
    claims: ["bcc-excision", "bcc-sins-control", "bcc-mohs-recurrent", "bcc-alternatives", "bcc-observation"],
  },
  optionGroups: [
    {
      id: "surgical-options",
      label: "Surgical removal (low-risk and high-risk BCC)",
      summary: "Standard excision with risk-adapted clinical margins, or Mohs micrographic surgery for high-risk and recurrent facial disease.",
      options: ["bcc-excision", "bcc-mohs"],
    },
    {
      id: "superficial-nonsurgical",
      label: "Nonsurgical options for superficial low-risk BCC",
      summary: "Direct three-arm trial evidence compares topical imiquimod, topical fluorouracil, and MAL-PDT when excision is unsuitable or declined.",
      options: ["bcc-imiquimod", "bcc-fluorouracil", "bcc-pdt"],
    },
    {
      id: "selected-nodular-and-observation",
      label: "Selected low-risk nodular BCC and observation",
      summary: "Discussing topical imiquimod for selected primary nodular lesions, or structured monitoring for slow-growing non-critical lesions.",
      options: ["bcc-nodular-imiquimod", "bcc-watch"],
    },
  ],
  comparabilityHeadline: "Direct trials compare imiquimod, fluorouracil, and MAL-PDT in superficial BCC, plus surgery against imiquimod, MAL-PDT, and Mohs in distinct groups.",
  comparabilityNarrative: {
    text: "In the Dutch three-arm trial for superficial BCC, imiquimod reduced 5-year treatment failure compared with both fluorouracil (HR 0.65) and MAL-PDT (HR 0.48), while fluorouracil and MAL-PDT did not differ significantly (HR 0.74). Separate randomized trials compared excision with imiquimod in mixed low-risk disease (SINS: 97.7% vs 82.5% clinical success at five years), MAL-PDT with excision for appearance, and Mohs with excision for facial tumours; no randomized trial compares surveillance satisfaction with usual treatment.",
    claims: [
      "bcc-imi-fu",
      "bcc-imi-pdt",
      "bcc-fu-pdt",
      "bcc-sins-control",
      "bcc-pdt-appearance",
      "bcc-mohs-recurrent",
      "bcc-watch-satisfaction",
    ],
  },
  options: {
    "bcc-excision": {
      shortName: "Standard surgical excision",
      studyLabel: "SINS & BAD guidance",
      comparisonLabel: "Head-to-head vs Imiquimod & Mohs",
      cardSummary: {
        text: "First-line option recommended by BAD with a 4 mm margin for low-risk BCC and at least 5 mm for high-risk primary tumours; SINS showed 97.7% vs 82.5% five-year clinical success against imiquimod.",
        claims: ["bcc-excision", "bcc-margin", "bcc-sins-control"],
      },
      detailNarrative: {
        text: "Standard excision with margin assessment is BAD's first-line recommendation for low-risk BCC and outperformed imiquimod on clinical success in SINS (98% vs 84% at three years; 97.7% vs 82.5% at five years). Trade-offs include higher 10-year recurrence than Mohs in recurrent facial BCC and lower cosmetic ratings than MAL-PDT in low-risk disease.",
        claims: ["bcc-excision", "bcc-sins-control", "bcc-mohs-recurrent", "bcc-pdt-appearance"],
      },
      watchFor: {
        text: "In recurrent facial tumours, standard excision had higher 10-year recurrence than Mohs (13.5% vs 3.9%), and 1-year good or excellent cosmetic ratings favoured MAL-PDT over excision.",
        claims: ["bcc-mohs-recurrent", "bcc-pdt-appearance"],
      },
    },
    "bcc-mohs": {
      shortName: "Mohs micrographic surgery",
      studyLabel: "Maastricht facial BCC trial",
      comparisonLabel: "vs Standard surgical excision",
      cardSummary: {
        text: "Reduced 10-year recurrence in recurrent facial BCC (3.9% vs 13.5% with excision) and advised first line by BAD for recurrent high-risk disease; primary facial benefit was statistically uncertain.",
        claims: ["bcc-mohs-recurrent", "bcc-mohs-selection", "bcc-mohs-primary"],
      },
      detailNarrative: {
        text: "In the Maastricht trial of recurrent facial BCC, Mohs lowered both 5-year (2.4% vs 12.1%) and 10-year recurrence (3.9% vs 13.5%) compared with standard excision. For high-risk primary facial BCC, ten-year recurrence was 4.4% vs 12.2%, a statistically uncertain difference, so BAD advises considering Mohs when tissue preservation or border definition is critical.",
        claims: ["bcc-mohs-recurrent", "bcc-mohs-primary", "bcc-mohs-selection"],
      },
      watchFor: {
        text: "Staged margin checking typically takes half a day and sometimes a full day, with most tumours removed in one or two stages.",
        claims: ["bcc-mohs-time"],
      },
    },
    "bcc-imiquimod": {
      shortName: "Topical imiquimod (superficial)",
      studyLabel: "Dutch 3-arm trial & SINS",
      comparisonLabel: "Head-to-head vs Fluorouracil & MAL-PDT",
      cardSummary: {
        text: "Reduced 5-year treatment failure in superficial BCC compared with both fluorouracil (HR 0.65) and MAL-PDT (HR 0.48), though SINS showed lower five-year clinical success than excision (82.5% vs 97.7%).",
        claims: ["bcc-imi-fu", "bcc-imi-pdt", "bcc-sins-control"],
      },
      detailNarrative: {
        text: "When excision is unsuitable or declined for superficial low-risk BCC, topical imiquimod delivered lower 5-year treatment failure than fluorouracil or MAL-PDT in the Dutch three-arm trial (applied once daily five days per week for six weeks). Against surgical excision in SINS, imiquimod had lower clinical success and more local skin reactions.",
        claims: ["bcc-alternatives", "bcc-imi-fu", "bcc-imi-pdt", "bcc-dutch-schedule", "bcc-sins-control"],
      },
      watchFor: {
        text: "Local skin symptoms were more frequent than after surgery in SINS, with itching, weeping, and withdrawal for adverse events in 5% vs 2%.",
        claims: ["bcc-sins-harms"],
      },
    },
    "bcc-fluorouracil": {
      shortName: "Topical fluorouracil (superficial)",
      studyLabel: "Dutch 3-arm trial",
      comparisonLabel: "Head-to-head vs Imiquimod & MAL-PDT",
      cardSummary: {
        text: "Uses a shorter four-week twice-daily course than imiquimod, but had higher 5-year failure than imiquimod (HR 0.65 favouring imiquimod) and no clear difference from MAL-PDT (HR 0.74).",
        claims: ["bcc-dutch-schedule", "bcc-imi-fu", "bcc-fu-pdt"],
      },
      detailNarrative: {
        text: "Topical fluorouracil is a BAD nonsurgical option for superficial low-risk BCC when excision is unsuitable or declined, given twice daily for four weeks in the Dutch trial. Five-year failure was higher than with imiquimod and statistically uncertain compared with MAL-PDT, and no randomized three-year clearance trial was found for short-course fluorouracil plus calcipotriene.",
        claims: ["bcc-alternatives", "bcc-dutch-schedule", "bcc-imi-fu", "bcc-fu-pdt", "bcc-short-course-clearance"],
      },
    },
    "bcc-pdt": {
      shortName: "MAL photodynamic therapy",
      studyLabel: "Dutch 3-arm trial & Cochrane review",
      comparisonLabel: "Head-to-head vs Imiquimod & Excision",
      cardSummary: {
        text: "Improved 1-year good or excellent cosmetic outcomes over excision (97.3% vs 82.5% participant-rated), but had more 5-year failures than imiquimod for superficial BCC (HR 0.48 favouring imiquimod).",
        claims: ["bcc-pdt-appearance", "bcc-imi-pdt"],
      },
      detailNarrative: {
        text: "Methyl aminolevulinate photodynamic therapy (two sessions a week apart in the Dutch trial) is a clinic-delivered nonsurgical alternative with higher 1-year participant-rated (97.3% vs 82.5%) and observer-rated (87.1% vs 46.6%) cosmetic outcomes than excision in low-risk disease, balanced against higher 5-year treatment failure than imiquimod.",
        claims: ["bcc-alternatives", "bcc-dutch-schedule", "bcc-pdt-appearance", "bcc-imi-pdt"],
      },
    },
    "bcc-nodular-imiquimod": {
      shortName: "Topical imiquimod (selected nodular)",
      studyLabel: "BAD guidance & SINS",
      comparisonLabel: "vs Excision (mixed-subtype trial)",
      cardSummary: {
        text: "Considered by BAD when excision is unsuitable or declined for low-risk disease, though SINS found lower pooled clinical success than excision (82.5% vs 97.7% at five years) and cannot isolate a nodular-only rate.",
        claims: ["bcc-alternatives", "bcc-sins-control"],
      },
      detailNarrative: {
        text: "For selected low-risk primary nodular BCC when surgery is declined or unsuitable, imiquimod can be discussed under BAD guidance, but SINS pooled superficial and nodular lesions and showed lower five-year clinical success and more itching, weeping, and adverse-event withdrawals (5% vs 2%) than excision.",
        claims: ["bcc-alternatives", "bcc-sins-control", "bcc-sins-harms"],
      },
      watchFor: {
        text: "SINS cannot provide a nodular-only clearance rate and recorded more itching, weeping, and treatment withdrawals (5% vs 2%) with imiquimod than surgery.",
        claims: ["bcc-sins-control", "bcc-sins-harms"],
      },
    },
    "bcc-watch": {
      shortName: "Structured observation",
      studyLabel: "BAD guidance",
      comparisonLabel: "Guideline discussion option",
      cardSummary: {
        text: "Can be discussed for slow-growing low-risk lesions at non-critical sites or when treatment tolerance is poor; no randomized trial compares one-year satisfaction against usual treatment.",
        claims: ["bcc-observation", "bcc-watch-satisfaction"],
      },
      detailNarrative: {
        text: "Observation with a clear monitoring plan may be reasonable when a low-risk BCC is growing slowly away from critical facial structures or when active treatment poses disproportionate burden, though randomized satisfaction evidence comparing surveillance with usual treatment is absent.",
        claims: ["bcc-observation", "bcc-watch-satisfaction"],
      },
    },
  },
  visitPrompt: "“Is my basal cell carcinoma low-risk or high-risk by site and subtype, and how do we weigh surgical clearance against cosmetic outcome, staged Mohs time, or a nonsurgical cream or monitoring plan?”",
  reviewedOn: "2026-12-20",
};
