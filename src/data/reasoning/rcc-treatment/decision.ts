import type { DecisionModelInput } from "@/lib/reasoning/decision";
import { ADJUVANT, FIRST_LINE, RCC_CLEAR_CELL } from "./situations";

const firstLineUncertainties = ["rcc-no-checkpoint-tki-versus-checkpoint-pair-head-to-head", "rcc-no-favorable-risk-only-survival-trial"];

// Trial populations, not prescribing criteria. IMDC risk is left open on every first-line option because each trial
// enrolled every risk group; the risk-specific claims carry the split.
export const decisions: DecisionModelInput[] = [
  {
    id: "rcc-treatment-decision",
    title: "Immunotherapy after nephrectomy and as first-line treatment for clear-cell renal cell carcinoma",
    situation: RCC_CLEAR_CELL,
    options: [
      {
        id: "opt-rcc-adj-pembrolizumab",
        label: "Adjuvant pembrolizumab for about a year (KEYNOTE-564)",
        appliesTo: ADJUVANT,
        intervention: ["pembrolizumab"],
        argumentsFor: [
          { claim: "rcc-adj-pembrolizumab-dfs", summary: "Disease-free survival was longer with pembrolizumab than with placebo at five years." },
          { claim: "rcc-adj-pembrolizumab-os", summary: "Overall survival was longer too, in an interim analysis in which median survival was not reached." },
        ],
        argumentsAgainst: [
          { claim: "rcc-adj-pembrolizumab-toxicity", summary: "Serious and grade 3 or 4 treatment-related adverse events were more frequent than with placebo." },
        ],
        conflictsWith: ["opt-rcc-adj-atezolizumab", "opt-rcc-adj-nivolumab-ipilimumab", "opt-rcc-adj-surveillance"],
      },
      {
        id: "opt-rcc-adj-atezolizumab",
        label: "Adjuvant atezolizumab (no demonstrated benefit)",
        appliesTo: ADJUVANT,
        intervention: ["atezolizumab"],
        argumentsAgainst: [
          { claim: "rcc-adj-atezolizumab-no-dfs-benefit", summary: "IMmotion010 found no improvement in disease-free survival over placebo." },
          { claim: "rcc-adj-checkpoint-class-dfs", summary: "Adjuvant benefit is not a property of the PD-1 and PD-L1 class: one of four comparisons found one." },
        ],
        conflictsWith: ["opt-rcc-adj-pembrolizumab", "opt-rcc-adj-nivolumab-ipilimumab", "opt-rcc-adj-surveillance"],
      },
      {
        id: "opt-rcc-adj-nivolumab-ipilimumab",
        label: "Adjuvant nivolumab with or without ipilimumab (no demonstrated benefit)",
        appliesTo: ADJUVANT,
        intervention: ["nivolumab", "ipilimumab"],
        argumentsAgainst: [
          { claim: "rcc-adj-nivolumab-ipilimumab-no-dfs-benefit", summary: "CheckMate 914 part A found no improvement in disease-free survival over placebo." },
          { claim: "rcc-adj-nivolumab-no-dfs-benefit", summary: "Part B found none for nivolumab alone." },
          { claim: "rcc-adj-nivolumab-ipilimumab-toxicity", summary: "Grade 3 to 5 adverse events were far more frequent than with placebo." },
        ],
        conflictsWith: ["opt-rcc-adj-pembrolizumab", "opt-rcc-adj-atezolizumab", "opt-rcc-adj-surveillance"],
      },
      {
        id: "opt-rcc-adj-surveillance",
        label: "Surveillance after nephrectomy",
        appliesTo: ADJUVANT,
        intervention: [],
        argumentsFor: [
          { claim: "rcc-adj-pembrolizumab-toxicity", summary: "Serious adverse events were less frequent with placebo in KEYNOTE-564." },
        ],
        argumentsAgainst: [
          { claim: "rcc-adj-pembrolizumab-dfs", summary: "Recurrence or death was more frequent without pembrolizumab in KEYNOTE-564." },
        ],
        conflictsWith: ["opt-rcc-adj-pembrolizumab", "opt-rcc-adj-atezolizumab", "opt-rcc-adj-nivolumab-ipilimumab"],
      },
      {
        id: "opt-rcc-1l-nivolumab-ipilimumab",
        label: "Nivolumab plus ipilimumab (CheckMate 214)",
        appliesTo: FIRST_LINE,
        intervention: ["nivolumab", "ipilimumab"],
        argumentsFor: [
          { claim: "rcc-1l-nivolumab-ipilimumab-os-intermediate-poor", summary: "In intermediate- or poor-risk disease survival was longer than with sunitinib, and the benefit lasted beyond nine years." },
          { claim: "rcc-1l-nivolumab-ipilimumab-lower-grade34-trae", summary: "Grade 3 or 4 treatment-related adverse events were less frequent than with sunitinib." },
        ],
        argumentsAgainst: [
          { claim: "rcc-1l-nivolumab-ipilimumab-os-favorable", summary: "In favourable-risk disease a survival advantage has not been shown." },
          { claim: "rcc-1l-nivolumab-ipilimumab-pfs-favorable", summary: "In favourable-risk disease progression-free survival was no better than with sunitinib." },
        ],
        uncertainties: firstLineUncertainties,
        conflictsWith: ["opt-rcc-1l-nivolumab-cabozantinib", "opt-rcc-1l-pembrolizumab-axitinib", "opt-rcc-1l-lenvatinib-pembrolizumab"],
      },
      {
        id: "opt-rcc-1l-nivolumab-cabozantinib",
        label: "Nivolumab plus cabozantinib (CheckMate 9ER)",
        appliesTo: FIRST_LINE,
        intervention: ["nivolumab", "cabozantinib"],
        argumentsFor: [
          { claim: "rcc-1l-nivolumab-cabozantinib-os-intermediate-poor", summary: "In intermediate- or poor-risk disease survival was longer than with sunitinib at 44 months." },
          { claim: "rcc-1l-nivolumab-cabozantinib-os-narrowing", summary: "Survival stayed longer than with sunitinib after a median follow-up of 67.6 months, by a narrower margin." },
        ],
        argumentsAgainst: [
          { claim: "rcc-1l-nivolumab-cabozantinib-os-favorable", summary: "In favourable-risk disease no survival advantage was seen." },
          { claim: "rcc-1l-nivolumab-cabozantinib-higher-grade34-trae", summary: "Grade 3 or 4 treatment-related adverse events were more frequent than with sunitinib." },
        ],
        uncertainties: firstLineUncertainties,
        conflictsWith: ["opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-pembrolizumab-axitinib", "opt-rcc-1l-lenvatinib-pembrolizumab"],
      },
      {
        id: "opt-rcc-1l-pembrolizumab-axitinib",
        label: "Pembrolizumab plus axitinib (KEYNOTE-426)",
        appliesTo: FIRST_LINE,
        intervention: ["pembrolizumab", "axitinib"],
        argumentsFor: [
          { claim: "rcc-1l-pembrolizumab-axitinib-os-trend", summary: "Survival was longer than with sunitinib across all risk groups, with the margin narrowing over five years." },
        ],
        argumentsAgainst: [
          { claim: "rcc-1l-favorable-risk-os-benefit-not-shown", summary: "The trial's favourable-risk estimate is stated as a consistent benefit with no number in the text checked, while other trials show none." },
        ],
        uncertainties: firstLineUncertainties,
        conflictsWith: ["opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-nivolumab-cabozantinib", "opt-rcc-1l-lenvatinib-pembrolizumab"],
      },
      {
        id: "opt-rcc-1l-lenvatinib-pembrolizumab",
        label: "Lenvatinib plus pembrolizumab (CLEAR)",
        appliesTo: FIRST_LINE,
        intervention: ["lenvatinib", "pembrolizumab"],
        argumentsFor: [
          { claim: "rcc-1l-lenvatinib-pembrolizumab-os", summary: "Survival was longer than with sunitinib at the final analysis, though median survival was similar." },
          { claim: "rcc-1l-lenvatinib-pembrolizumab-os-intermediate-poor", summary: "In intermediate- plus poor-risk disease survival was longer than with sunitinib." },
        ],
        argumentsAgainst: [
          { claim: "rcc-1l-favorable-risk-os-benefit-not-shown", summary: "In favourable-risk disease survival was described as similar, from a subgroup with few events." },
        ],
        uncertainties: firstLineUncertainties,
        conflictsWith: ["opt-rcc-1l-nivolumab-ipilimumab", "opt-rcc-1l-nivolumab-cabozantinib", "opt-rcc-1l-pembrolizumab-axitinib"],
      },
    ],
  },
];
