import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Gallbladder Polyp Management.
 * Summarizes the joint European guideline thresholds (10 mm, 6–9 mm with risk factors, symptoms, and 2-year stopping rules) alongside cohort performance data.
 */
export const report: DecisionReportNarrative = {
  decisionId: "gallbladder-polyp-decision",
  questionTitle: "Should a gallbladder polyp be removed surgically, monitored by ultrasound, or discharged?",
  lede: {
    text: "Under the joint European guideline, gallbladder polyp management depends on the largest confirmed ultrasound measurement, clinical risk factors, gallbladder symptoms, and surgical fitness—balancing low absolute cancer rates against imperfect size discrimination and the burden of routine ultrasound monitoring.",
    claims: [
      "gbpolyp-ultrasound",
      "gbpolyp-operate",
      "gbpolyp-operate-risk",
      "gbpolyp-pathology",
      "gbpolyp-yield",
    ],
  },
  optionGroups: [
    {
      id: "initial-assessment",
      label: "Initial ultrasound confirmation",
      summary: "Confirm a true polyp rather than a pseudo-polyp and base decisions on the largest lesion.",
      options: ["ultrasound"],
    },
    {
      id: "surgical-thresholds",
      label: "Gallbladder removal & growth triggers",
      summary: "Immediate surgery criteria (10 mm or more, 6–9 mm with risk factors, or unexplained biliary symptoms) and reassessment after follow-up growth.",
      options: ["cholecystectomy", "reached", "review-growth"],
    },
    {
      id: "monitoring-and-discharge",
      label: "Ultrasound surveillance & stopping rules",
      summary: "Scheduled ultrasound monitoring at 6 months, 1 year, and 2 years when surgery remains feasible, or discharging stable and small low-risk polyps.",
      options: ["surveillance", "discharge"],
    },
  ],
  comparabilityHeadline: "These pathways reflect joint European consensus thresholds and observational cohorts rather than randomized surgery-versus-surveillance trials.",
  comparabilityNarrative: {
    text: "Searches found no randomized trial comparing immediate cholecystectomy with ultrasound surveillance for intermediate-sized gallbladder polyps. Observational data highlight the trade-off: the 1 cm surgical threshold had 68.1% sensitivity and 70.2% specificity for neoplasia in a Dutch pathology cohort, while population modelling below 10 mm estimated 95,624 annual ultrasounds per cancer detected after the first year.",
    claims: ["gbpolyp-no-trial", "gbpolyp-pathology", "gbpolyp-yield", "gbpolyp-bridge"],
  },
  options: {
    ultrasound: {
      shortName: "Confirm ultrasound & largest measurement",
      studyLabel: "Joint European guideline",
      comparisonLabel: "Initial diagnostic step",
      cardSummary: {
        text: "Abdominal ultrasound is the first-line test (100% panel agreement); confirm a true polyp and use the largest measurement to enter the pathway.",
        claims: ["gbpolyp-ultrasound", "gbpolyp-largest", "gbpolyp-scope"],
      },
      detailNarrative: {
        text: "The joint European panel recommends abdominal ultrasound first (with specialist imaging reserved for difficult cases), checking mobility, shadowing, and pseudo-polyp features and using the largest polyp to guide next steps. Confirm local policy before applying these thresholds.",
        claims: ["gbpolyp-ultrasound", "gbpolyp-largest", "gbpolyp-scope"],
      },
    },
    cholecystectomy: {
      shortName: "Gallbladder removal (cholecystectomy)",
      studyLabel: "Joint European guideline",
      comparisonLabel: "Guideline surgical threshold",
      cardSummary: {
        text: "Recommended if fit and willing for polyps 10 mm or more, 6–9 mm with a risk factor, or unexplained biliary symptoms (100% panel agreement); no RCT compares surgery vs surveillance.",
        claims: ["gbpolyp-operate", "gbpolyp-operate-risk", "gbpolyp-symptoms", "gbpolyp-no-trial"],
      },
      detailNarrative: {
        text: "The European panel recommends cholecystectomy when fit and willing at 10 mm or more, at 6–9 mm with age over 60 years, primary sclerosing cholangitis, Asian ethnicity, or sessile/thickened wall morphology, or for unexplained gallbladder-related symptoms.",
        claims: ["gbpolyp-operate", "gbpolyp-operate-risk", "gbpolyp-symptoms"],
      },
      watchFor: {
        text: "Size discriminates neoplasia imperfectly (68.1% sensitivity and 70.2% specificity at 1 cm in a Dutch pathology cohort), and ongoing pain persisted in 60.7% of symptomatic patients after surgery in one cited series.",
        claims: ["gbpolyp-pathology", "gbpolyp-pain"],
      },
    },
    reached: {
      shortName: "Reassess surgery on reaching 10 mm",
      studyLabel: "Joint European guideline",
      comparisonLabel: "Growth threshold trigger",
      cardSummary: {
        text: "Panel advises surgery when a monitored polyp reaches 10 mm (78% agreement), though one cohort of 507 people reaching 10 mm saw no cancers over 1,549 person-years.",
        claims: ["gbpolyp-reached", "gbpolyp-after-growth"],
      },
      detailNarrative: {
        text: "When a polyp grows to 10 mm during follow-up, the European panel advises cholecystectomy (78% agreement). In a cohort of 507 adults whose smaller polyps reached 10 mm or more (163 operated), no cancer was diagnosed over 1,549 person-years of follow-up.",
        claims: ["gbpolyp-reached", "gbpolyp-after-growth"],
      },
    },
    "review-growth": {
      shortName: "Review size & risk factors after 2 mm growth",
      studyLabel: "Joint European guideline / Kaiser cohort",
      comparisonLabel: "Follow-up growth checkpoint",
      cardSummary: {
        text: "Growth of at least 2 mm within 2 years triggers risk-factor and optional multidisciplinary review (78% agreement), noting that 2 mm growth is common over 10 years (52.9%–66.2%).",
        claims: ["gbpolyp-review", "gbpolyp-growth"],
      },
      detailNarrative: {
        text: "Because polyp growth of at least 2 mm is common over long follow-up (estimated 10-year probability 66.2% below 6 mm and 52.9% at 6 to below 10 mm in the Szpakowski cohort), growth of 2 mm within 2 years prompts rechecking current size and risk factors rather than automatic surgery.",
        claims: ["gbpolyp-review", "gbpolyp-growth"],
      },
    },
    surveillance: {
      shortName: "Ultrasound surveillance (6 mo, 1 yr, 2 yr)",
      studyLabel: "Joint European guideline",
      comparisonLabel: "Guideline monitoring schedule",
      cardSummary: {
        text: "Recommended at 6 months, 1 year, and 2 years for 6–9 mm without risk factors or 5 mm or less with risk factors (89% agreement), only if surgery remains feasible.",
        claims: ["gbpolyp-watch-mid", "gbpolyp-watch-small", "gbpolyp-fit"],
      },
      detailNarrative: {
        text: "The panel reserves ultrasound surveillance (at 6 months, 1 year, and 2 years, stopping after 2 years without growth) for people who could undergo surgery if findings change, without a direct randomized estimate of surveillance benefit.",
        claims: ["gbpolyp-watch-mid", "gbpolyp-watch-small", "gbpolyp-fit", "gbpolyp-bridge", "gbpolyp-no-trial"],
      },
      watchFor: {
        text: "For initial sizes below 10 mm, authors estimated 95,624 annual ultrasounds per cancer detected after the first year, and no randomized trial establishes surveillance benefit.",
        claims: ["gbpolyp-yield", "gbpolyp-no-trial"],
      },
    },
    discharge: {
      shortName: "No surveillance or stop after stability",
      studyLabel: "Joint European guideline",
      comparisonLabel: "Guideline stopping rule",
      cardSummary: {
        text: "No follow-up is needed for polyps 5 mm or less without risk factors (100% agreement), and monitoring ends if a polyp disappears or stays stable for 2 years (89% agreement).",
        claims: ["gbpolyp-discharge", "gbpolyp-gone", "gbpolyp-watch-mid", "gbpolyp-watch-small"],
      },
      detailNarrative: {
        text: "The European panel requires no follow-up for polyps of 5 mm or less without risk factors and advises ending surveillance when a polyp disappears on ultrasound or remains stable across the 2-year monitoring schedule.",
        claims: ["gbpolyp-discharge", "gbpolyp-gone", "gbpolyp-watch-mid", "gbpolyp-watch-small"],
      },
    },
  },
  visitPrompt: "“What is the exact size and shape of my largest confirmed polyp, do I have any risk factors that change the surgical threshold, and if we monitor it, when can surveillance stop?”",
  reviewedOn: "2026-12-20",
};
