import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Pleural Mesothelioma.
 * Covers first-line immunotherapy and chemotherapy options stratified by epithelioid vs non-epithelioid histology,
 * the MARS-2 surgical question, and relapsed immunotherapy.
 */
export const report: DecisionReportNarrative = {
  decisionId: "pleural-mesothelioma-decision",
  questionTitle: "How do cell type and surgical trials shape treatment for pleural mesothelioma?",
  lede: {
    text: "Two pivotal findings anchor pleural mesothelioma care: cell type (non-epithelioid versus epithelioid) sharply changes the magnitude of benefit from first-line immunotherapy, and the randomised MARS-2 trial showed adding extended pleurectomy decortication after induction chemotherapy worsened survival and quality of life compared with chemotherapy alone.",
    claims: ["meso-cm-histology", "meso-kn-os", "meso-mars-os", "meso-mars-qol"],
  },
  optionGroups: [
    {
      id: "first-line-immunotherapy",
      label: "First-line immunotherapy & chemo-immunotherapy",
      summary: "Dual nivolumab-ipilimumab, pembrolizumab plus chemotherapy, and trial regimens (atezolizumab-bevacizumab-chemo, durvalumab) stratified by histology.",
      options: [
        "meso-dual-non",
        "meso-dual-epi",
        "meso-pembro-non",
        "meso-pembro-epi",
        "meso-atezo-non",
        "meso-atezo-epi",
        "meso-durvalumab",
      ],
    },
    {
      id: "first-line-chemotherapy",
      label: "First-line platinum-pemetrexed & bevacizumab",
      summary: "Cisplatin or carboplatin with pemetrexed, and adding bevacizumab for eligible patients.",
      options: [
        "meso-cisplatin-pemetrexed",
        "meso-carboplatin-pemetrexed",
        "meso-bevacizumab",
      ],
    },
    {
      id: "resectable-after-induction",
      label: "Radical surgery vs continuing chemotherapy after induction",
      summary: "Direct randomised MARS-2 evidence comparing extended pleurectomy decortication with chemotherapy alone.",
      options: ["meso-no-surgery", "meso-surgery"],
    },
    {
      id: "relapsed-after-platinum",
      label: "Relapsed disease after platinum chemotherapy",
      summary: "Single-agent nivolumab in checkpoint-naive patients progressing after platinum chemotherapy.",
      options: ["meso-salvage"],
    },
  ],
  comparabilityHeadline: "Direct trials compare chemo with vs without bevacizumab (MAPS) and with vs without surgery (MARS-2), while first-line immunotherapy trials did not compare each other.",
  comparabilityNarrative: {
    text: "MAPS directly proved adding bevacizumab to cisplatin-pemetrexed lengthened survival (18.8 vs 16.1 months, HR 0.77), and MARS-2 directly showed adding radical pleurectomy decortication after induction chemotherapy shortened survival through two years and worsened quality of life. Both nivolumab plus ipilimumab (CheckMate 743) and pembrolizumab plus chemotherapy (KEYNOTE-483) beat platinum-pemetrexed separately—especially in non-epithelioid disease—but no randomised trial compares the two first-line immunotherapy approaches directly.",
    claims: [
      "meso-maps-os",
      "meso-mars-os",
      "meso-mars-qol",
      "meso-no-direct-comparison",
      "meso-first-line-choice",
    ],
  },
  options: {
    "meso-dual-non": {
      shortName: "Nivolumab + ipilimumab (non-epithelioid)",
      studyLabel: "CheckMate 743",
      comparisonLabel: "vs Platinum + pemetrexed",
      cardSummary: {
        text: "Substantial 5-year overall survival gain in non-epithelioid disease (12% vs 1%, HR 0.48) without chemotherapy, alongside 23% permanent discontinuation for adverse reactions.",
        claims: ["meso-cm-non", "meso-cm-stop"],
      },
      detailNarrative: {
        text: "At 66.8 months median follow-up in CheckMate 743, dual immunotherapy showed a much larger survival gain in non-epithelioid than epithelioid mesothelioma (overall HR 0.74). No trial compares it head to head against pembrolizumab plus chemotherapy.",
        claims: [
          "meso-cm-non",
          "meso-cm-histology",
          "meso-cm-os",
          "meso-no-direct-comparison",
        ],
      },
      watchFor: {
        text: "23% permanently discontinued both drugs due to adverse reactions and 52% had at least one dose withheld.",
        claims: ["meso-cm-stop"],
      },
    },
    "meso-dual-epi": {
      shortName: "Nivolumab + ipilimumab (epithelioid)",
      studyLabel: "CheckMate 743",
      comparisonLabel: "vs Platinum + pemetrexed",
      cardSummary: {
        text: "Overall trial showed survival benefit (HR 0.74), but in epithelioid disease 5-year OS was 14% vs 8% with a confidence interval crossing no difference (HR 0.85, 95% CI 0.69–1.03).",
        claims: ["meso-cm-os", "meso-cm-epi"],
      },
      detailNarrative: {
        text: "In epithelioid mesothelioma, the CheckMate 743 subgroup gain over platinum-pemetrexed was smaller and less certain than in non-epithelioid disease, with similar grade 3–4 treatment-related events (30% vs 32%).",
        claims: ["meso-cm-epi", "meso-cm-ae", "meso-no-direct-comparison"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events occurred in 30% versus 32% with chemotherapy.",
        claims: ["meso-cm-ae"],
      },
    },
    "meso-pembro-non": {
      shortName: "Pembrolizumab + platinum/pemetrexed (non-epithelioid)",
      studyLabel: "KEYNOTE-483 (IND.227)",
      comparisonLabel: "vs Platinum + pemetrexed",
      cardSummary: {
        text: "Prolonged median overall survival overall (17.3 vs 16.1 months, HR 0.79) and in the exploratory non-epithelioid subgroup (12.3 vs 8.2 months, HR 0.57).",
        claims: ["meso-kn-os", "meso-kn-non"],
      },
      detailNarrative: {
        text: "KEYNOTE-483 showed adding pembrolizumab to platinum-pemetrexed improved survival overall with a pronounced exploratory benefit in non-epithelioid mesothelioma. No trial compares it directly against nivolumab plus ipilimumab.",
        claims: ["meso-kn-os", "meso-kn-non", "meso-no-direct-comparison"],
      },
      watchFor: {
        text: "Grade 3 or 4 treatment-related adverse events were higher than with chemotherapy alone (27% vs 15%).",
        claims: ["meso-kn-ae"],
      },
    },
    "meso-pembro-epi": {
      shortName: "Pembrolizumab + platinum/pemetrexed (epithelioid)",
      studyLabel: "KEYNOTE-483 (IND.227)",
      comparisonLabel: "vs Platinum + pemetrexed",
      cardSummary: {
        text: "Trial met its overall OS goal (HR 0.79), but in the exploratory epithelioid subgroup OS was uncertain (19.8 vs 18.2 months, HR 0.89), and EU approval excludes epithelioid disease.",
        claims: ["meso-kn-os", "meso-kn-epi", "meso-reg-eu-pembrolizumab"],
      },
      detailNarrative: {
        text: "In epithelioid mesothelioma, adding pembrolizumab to platinum-pemetrexed did not show a statistically clear subgroup OS gain and increased serious drug-related hospital admissions (18% vs 6%).",
        claims: ["meso-kn-epi", "meso-kn-admit", "meso-reg-eu-pembrolizumab"],
      },
      watchFor: {
        text: "Hospital admissions for serious drug-related adverse events occurred in 18% vs 6% on chemotherapy alone, and EU approval is restricted to non-epithelioid disease.",
        claims: ["meso-kn-admit", "meso-reg-eu-pembrolizumab"],
      },
    },
    "meso-cisplatin-pemetrexed": {
      shortName: "First-line cisplatin + pemetrexed",
      studyLabel: "Vogelzang / MAPS",
      comparisonLabel: "Head-to-head vs + Bevacizumab",
      cardSummary: {
        text: "Foundational chemotherapy doublet beating cisplatin alone (12.1 vs 9.3 months, HR 0.77); outperformed by adding bevacizumab in MAPS or immunotherapy in CheckMate 743 and KEYNOTE-483.",
        claims: ["meso-vog-os", "meso-vog-ttp", "meso-cm-os", "meso-kn-os"],
      },
      detailNarrative: {
        text: "Cisplatin plus pemetrexed remains the reference chemotherapy backbone when immunotherapy or bevacizumab is unsuitable or unavailable.",
        claims: ["meso-vog-os", "meso-vog-ttp"],
      },
    },
    "meso-carboplatin-pemetrexed": {
      shortName: "Carboplatin + pemetrexed (cisplatin-unsuitable)",
      studyLabel: "ASCO guideline",
      comparisonLabel: "Guideline cisplatin substitute",
      cardSummary: {
        text: "ASCO permits substituting carboplatin for cisplatin with pemetrexed when cisplatin toxicity is a concern.",
        claims: ["meso-carboplatin-substitution"],
      },
      detailNarrative: {
        text: "Carboplatin plus pemetrexed is a guideline-supported chemotherapy alternative for patients unable to tolerate cisplatin, though immunotherapy combinations beat platinum-pemetrexed in trial populations.",
        claims: ["meso-carboplatin-substitution", "meso-cm-os", "meso-kn-os"],
      },
    },
    "meso-bevacizumab": {
      shortName: "Cisplatin + pemetrexed + bevacizumab",
      studyLabel: "MAPS",
      comparisonLabel: "Head-to-head vs Cisplatin + pemetrexed",
      cardSummary: {
        text: "Extended median overall survival over cisplatin-pemetrexed alone (18.8 vs 16.1 months, HR 0.77) in eligible patients, with more grade 3+ hypertension (23% vs 0%) and clots (6% vs 1%).",
        claims: ["meso-maps-os", "meso-maps-bp", "meso-maps-clot"],
      },
      detailNarrative: {
        text: "For bevacizumab-eligible patients receiving first-line cisplatin and pemetrexed, MAPS showed a clinically meaningful overall survival gain alongside manageable blood pressure and clotting risks.",
        claims: ["meso-maps-os", "meso-maps-bp", "meso-maps-clot"],
      },
      watchFor: {
        text: "Grade 3 or higher hypertension occurred in 23% vs 0% and thrombotic events in 6% vs 1%.",
        claims: ["meso-maps-bp", "meso-maps-clot"],
      },
    },
    "meso-surgery": {
      shortName: "Extended pleurectomy decortication + chemo",
      studyLabel: "MARS-2",
      comparisonLabel: "Head-to-head vs Chemotherapy alone",
      cardSummary: {
        text: "Shortened survival through two years (and raised mortality risk in the first 42 months), caused 9% 90-day surgical mortality, more serious adverse events, and worse quality of life.",
        claims: ["meso-mars-os", "meso-mars-early", "meso-mars-events", "meso-mars-qol"],
      },
      detailNarrative: {
        text: "In MARS-2, adding extended pleurectomy decortication after induction chemotherapy harmed survival and global health status compared with chemotherapy alone, with especially marked harm in non-epithelioid subtypes (hazard ratio 2.66 versus 1.12 in pure epithelioid).",
        claims: [
          "meso-mars-os",
          "meso-mars-interaction",
          "meso-mars-early",
          "meso-mars-qol",
        ],
      },
      watchFor: {
        text: "90-day surgical mortality was 9%, serious grade 3+ events were much more frequent (318 vs 169 events), and global quality of life was worse.",
        claims: ["meso-mars-early", "meso-mars-events", "meso-mars-qol"],
      },
    },
    "meso-no-surgery": {
      shortName: "Continue chemotherapy without radical surgery",
      studyLabel: "MARS-2",
      comparisonLabel: "Head-to-head vs Radical surgery + chemo",
      cardSummary: {
        text: "Avoided surgical harm and preserved better survival through two years and better global quality of life compared with adding extended pleurectomy decortication.",
        claims: ["meso-mars-os", "meso-mars-qol"],
      },
      detailNarrative: {
        text: "MARS-2 supports continuing systemic chemotherapy without extended pleurectomy decortication across surgical candidates, avoiding higher early mortality, serious complications, and quality-of-life decline.",
        claims: ["meso-mars-os", "meso-mars-interaction", "meso-mars-qol"],
      },
    },
    "meso-atezo-non": {
      shortName: "Atezolizumab + bevacizumab + chemo (non-epithelioid)",
      studyLabel: "BEAT-meso",
      comparisonLabel: "vs Bevacizumab + carboplatin/pemetrexed",
      cardSummary: {
        text: "Trial missed overall OS (HR 0.84), but the prespecified non-epithelioid subgroup showed a significant survival interaction (HR 0.51; interaction P = 0.012).",
        claims: ["meso-beat-os", "meso-beat-non", "meso-beat-interaction"],
      },
      detailNarrative: {
        text: "BEAT-meso did not meet its primary overall survival endpoint across all patients (20.5 vs 18.1 months), though prespecified subgroup analysis showed strong OS benefit confined to non-epithelioid tumours.",
        claims: ["meso-beat-os", "meso-beat-non", "meso-beat-interaction"],
      },
      watchFor: {
        text: "Grade 3 or higher treatment-related adverse events occurred in 55% vs 47% without atezolizumab.",
        claims: ["meso-beat-ae"],
      },
    },
    "meso-atezo-epi": {
      shortName: "Atezolizumab + bevacizumab + chemo (epithelioid)",
      studyLabel: "BEAT-meso",
      comparisonLabel: "vs Bevacizumab + carboplatin/pemetrexed",
      cardSummary: {
        text: "Improved overall PFS (9.2 vs 7.6 months, HR 0.72), but showed no overall survival benefit in the overall trial (HR 0.84) or epithelioid subgroup (HR 1.01).",
        claims: ["meso-beat-pfs", "meso-beat-os", "meso-beat-epi"],
      },
      detailNarrative: {
        text: "In epithelioid pleural mesothelioma, BEAT-meso showed no overall survival gain from adding atezolizumab to bevacizumab, carboplatin, and pemetrexed (HR 1.01), with a statistically significant histology interaction favouring non-epithelioid disease.",
        claims: ["meso-beat-epi", "meso-beat-interaction", "meso-beat-os"],
      },
    },
    "meso-durvalumab": {
      shortName: "Durvalumab + platinum/pemetrexed (single-arm)",
      studyLabel: "PrE0505",
      comparisonLabel: "Single-arm phase II (no control)",
      cardSummary: {
        text: "Single-arm phase II study reported 20.4 months median survival without a control arm and 65.5% grade 3+ treatment-emergent adverse events.",
        claims: ["meso-pre-os", "meso-pre-ae"],
      },
      detailNarrative: {
        text: "PrE0505 evaluated durvalumab plus platinum-pemetrexed in a single group without randomisation, so it cannot establish comparative benefit over standard regimens.",
        claims: ["meso-pre-os", "meso-pre-ae"],
      },
    },
    "meso-salvage": {
      shortName: "Relapsed nivolumab (checkpoint-naive)",
      studyLabel: "CONFIRM",
      comparisonLabel: "vs Placebo after platinum chemo",
      cardSummary: {
        text: "Prolonged investigator-assessed PFS over placebo (2.89 vs 1.64 months, HR 0.65); at 37.2 months follow-up, OS did not reach statistical significance (9.49 vs 6.77 months, HR 0.81).",
        claims: ["meso-confirm-pfs", "meso-confirm-os"],
      },
      detailNarrative: {
        text: "CONFIRM evaluated single-agent nivolumab in checkpoint-naive patients progressing after platinum chemotherapy, delaying progression with an inconclusive final overall survival result.",
        claims: ["meso-confirm-pfs", "meso-confirm-os"],
      },
      watchFor: {
        text: "Grade 3+ treatment-related adverse events occurred in 20.4% vs 7.2%, and 14% discontinued nivolumab for adverse events versus 3% on placebo.",
        claims: ["meso-confirm-ae", "meso-confirm-stop"],
      },
    },
  },
  visitPrompt: "“Is my mesothelioma epithelioid or non-epithelioid, which first-line immunotherapy or chemotherapy regimen fits my cell type and fitness, and given MARS-2, why would or wouldn't surgery be considered?”",
  reviewedOn: "2026-12-20",
};
