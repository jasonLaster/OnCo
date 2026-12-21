import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Gestational Trophoblastic Neoplasia (GTN).
 * Covers low-risk single-agent schedules, resistance switches/escalation, high-risk EMA-CO and EP induction, and PSTT/ETT pathways.
 */
export const report: DecisionReportNarrative = {
  decisionId: "gtn-treatment-decision",
  questionTitle: "How do risk score, hCG course, and tumour type guide treatment for gestational trophoblastic neoplasia?",
  lede: {
    text: "Treatment for gestational trophoblastic neoplasia depends first on tumour subtype and FIGO risk score: low-risk disease usually begins with single-agent methotrexate or dactinomycin (with escalation to EMA-CO if resistance occurs or risk features cluster at the upper low-risk boundary), high-risk disease uses combination chemotherapy—often after gentle EP induction when disease is extensive—and placental site or epithelioid tumours centre on surgery.",
    claims: [
      "gtn-mtx",
      "gtn-act",
      "gtn-combination",
      "gtn-induction",
      "gtn-surgery",
    ],
  },
  optionGroups: [
    {
      id: "low-risk-first-line",
      label: "Untreated low-risk GTN (single-agent vs upfront escalation)",
      summary: "Eight-day methotrexate with folinic acid, weekly methotrexate, pulsed dactinomycin, schedule trial evidence, and upfront combination review for adverse low-risk scores.",
      options: [
        "gtn-mtx-folinic",
        "gtn-weekly-mtx",
        "gtn-dactinomycin",
        "gtn-schedule-comparison",
        "gtn-upfront-review",
      ],
    },
    {
      id: "low-risk-after-resistance",
      label: "After resistance to first single-agent therapy",
      summary: "Switching single agents when hCG remains low, escalating to EMA-CO after primary or persistent resistance, and research-only avelumab data.",
      options: [
        "gtn-switch-act",
        "gtn-switch-mtx",
        "gtn-primary-ema-co",
        "gtn-escalation",
        "gtn-avelumab",
      ],
    },
    {
      id: "high-risk-and-drug-resistant",
      label: "High-risk & multi-drug-resistant GTN",
      summary: "Upfront EMA-CO, selective low-dose EP induction for very extensive disease, EP-EMA salvage after EMA-CO, and specialist checkpoint immunotherapy review.",
      options: [
        "gtn-ema-co",
        "gtn-ep-induction",
        "gtn-ep-ema",
        "gtn-pembrolizumab",
      ],
    },
    {
      id: "pstt-and-ett",
      label: "Placental site & epithelioid trophoblastic tumours (PSTT/ETT)",
      summary: "Hysterectomy for uterus-confined tumours, specialist review when the pregnancy interval is at least 48 months, and EP-EMA with surgical review for spread.",
      options: [
        "gtn-hysterectomy",
        "gtn-interval-review",
        "gtn-advanced-pstt",
      ],
    },
  ],
  comparabilityHeadline: "These pathways come from separate schedule trials, specialist centre cohorts, and FIGO guidance rather than a single cross-model randomized comparison.",
  comparabilityNarrative: {
    text: "While individual low-risk trials compared specific methotrexate and dactinomycin schedules (for example GOG weekly methotrexate 53% vs pulsed dactinomycin 70%, Jiang eight-day methotrexate-folinic acid 54.4% vs dactinomycin 72.8%, and an early-closed multi-day trial at 88% vs 79%), high-risk EMA-CO, selective EP induction, salvage EP-EMA, immunotherapy, and PSTT/ETT pathways rest on retrospective specialist cohorts and single-arm studies rather than randomized head-to-head trials across options.",
    claims: [
      "gtn-weekly",
      "gtn-folinic",
      "gtn-multiday",
      "gtn-bower",
      "gtn-salvage",
      "gtn-pembro",
      "gtn-schmid",
    ],
  },
  options: {
    "gtn-mtx-folinic": {
      shortName: "8-day methotrexate + folinic acid",
      studyLabel: "Multi-day trial / Cochrane review",
      comparisonLabel: "Low-risk single-agent schedule",
      cardSummary: {
        text: "Established low-risk schedule alternating methotrexate with folinic acid; an early-closed multi-day trial reported 88% vs 79% complete response against dactinomycin, while Cochrane pooling across schedules showed higher first-line failure with methotrexate (RR 3.55).",
        claims: ["gtn-mtx", "gtn-multiday", "gtn-review"],
      },
      detailNarrative: {
        text: "Eight-day methotrexate with folinic acid is a widely used low-risk schedule. Pooled Cochrane data (which include weekly schedules) showed a risk ratio of 3.55 for first-treatment failure compared with dactinomycin, whereas a multi-day comparison closed early before settling the question.",
        claims: ["gtn-mtx", "gtn-multiday", "gtn-review"],
      },
    },
    "gtn-weekly-mtx": {
      shortName: "Weekly intramuscular methotrexate",
      studyLabel: "GOG / Yarandi trials",
      comparisonLabel: "Lower remission vs pulsed dactinomycin",
      cardSummary: {
        text: "Produced remissions in low-risk GTN but fewer than pulsed dactinomycin in both the GOG trial (53% vs 70% complete response) and Yarandi trial (48.14% vs 90%).",
        claims: ["gtn-weekly", "gtn-yarandi"],
      },
      detailNarrative: {
        text: "Two randomized schedule trials showed lower first-line complete response with weekly intramuscular methotrexate than with biweekly pulsed dactinomycin (53% vs 70% in GOG; 48.14% vs 90% in Yarandi).",
        claims: ["gtn-weekly", "gtn-yarandi"],
      },
    },
    "gtn-dactinomycin": {
      shortName: "Biweekly pulsed dactinomycin",
      studyLabel: "GOG / multi-day trials",
      comparisonLabel: "Low-risk single-agent schedule",
      cardSummary: {
        text: "Achieved higher complete response than weekly methotrexate in GOG (70% vs 53%), while a multi-day methotrexate comparison closed early (79% vs 88%); can cause hair thinning, nausea, and vomiting.",
        claims: ["gtn-act", "gtn-weekly", "gtn-multiday", "gtn-act-harms"],
      },
      detailNarrative: {
        text: "Intravenous dactinomycin every two weeks is a standard single-agent low-risk option with higher primary remission than weekly methotrexate in GOG, balanced against nausea, vomiting, and hair thinning.",
        claims: ["gtn-act", "gtn-weekly", "gtn-act-harms"],
      },
      watchFor: {
        text: "Dactinomycin can cause hair thinning, nausea, and vomiting.",
        claims: ["gtn-act-harms"],
      },
    },
    "gtn-schedule-comparison": {
      shortName: "8-day MTX-FA vs pulsed dactinomycin data",
      studyLabel: "Jiang randomized trial",
      comparisonLabel: "First-drug schedule evidence",
      cardSummary: {
        text: "In a randomized trial in lower-score low-risk GTN, single-agent complete remission was 72.8% with biweekly pulsed dactinomycin versus 54.4% with eight-day methotrexate and folinic acid.",
        claims: ["gtn-folinic"],
      },
      detailNarrative: {
        text: "Jiang and colleagues directly compared biweekly pulsed dactinomycin against eight-day methotrexate with folinic acid in low-risk GTN and reported higher first-drug complete remission with dactinomycin (72.8% vs 54.4%).",
        claims: ["gtn-folinic"],
      },
    },
    "gtn-upfront-review": {
      shortName: "Upfront combination review (adverse low-risk)",
      studyLabel: "Braga multicentre cohort & guidance",
      comparisonLabel: "Upper low-risk score pathway",
      cardSummary: {
        text: "In FIGO score 5 or 6 disease, 40% (141 of 351) developed resistance to single-agent therapy and needed multiagent chemotherapy; teams weigh pretreatment hCG, tumour type, and spread.",
        claims: ["gtn-resistance", "gtn-adverse", "gtn-adverse-factors"],
      },
      detailNarrative: {
        text: "Near the upper boundary of the low-risk score range, single-agent resistance is common (40% in Braga et al.), so specialist teams evaluate pretreatment hCG, histology, and metastatic sites when deciding whether to start directly with multiagent therapy.",
        claims: ["gtn-adverse", "gtn-adverse-factors", "gtn-resistance"],
      },
    },
    "gtn-switch-act": {
      shortName: "Switch from methotrexate to dactinomycin",
      studyLabel: "Clinical pathway guidance",
      comparisonLabel: "Low-hCG resistance switch",
      cardSummary: {
        text: "When methotrexate stops working while hCG remains low, switching to dactinomycin may be an option with close hCG monitoring.",
        claims: ["gtn-switch-act"],
      },
      detailNarrative: {
        text: "If hCG initially responded and remains low after methotrexate resistance, specialist guidance includes switching to single-agent dactinomycin with close hCG follow-up.",
        claims: ["gtn-switch-act"],
      },
    },
    "gtn-switch-mtx": {
      shortName: "Switch from dactinomycin to methotrexate",
      studyLabel: "Clinical pathway guidance",
      comparisonLabel: "Low-hCG resistance switch",
      cardSummary: {
        text: "When dactinomycin stops working and a further single agent remains appropriate, switching to methotrexate may be considered with prompt hCG review.",
        claims: ["gtn-switch-mtx"],
      },
      detailNarrative: {
        text: "After dactinomycin resistance in low-risk disease, switching to methotrexate may remain feasible when hCG criteria still allow single-agent therapy.",
        claims: ["gtn-switch-mtx"],
      },
    },
    "gtn-primary-ema-co": {
      shortName: "EMA-CO after primary MTX resistance",
      studyLabel: "Retrospective cohort",
      comparisonLabel: "Non-randomized comparison",
      cardSummary: {
        text: "In a small review of primary methotrexate resistance, sustained remission was recorded in 91.3% on EMA-CO versus 28.6% on dactinomycin, though baseline group differences limit certainty.",
        claims: ["gtn-primary"],
      },
      detailNarrative: {
        text: "When methotrexate never lowered hCG, retrospective data recorded higher sustained remission with EMA-CO (91.3%) than with switching to dactinomycin (28.6%), though non-randomized baseline differences leave the comparison uncertain.",
        claims: ["gtn-primary"],
      },
    },
    "gtn-escalation": {
      shortName: "Escalate to combination chemo (EMA-CO)",
      studyLabel: "Clinical pathway guidance",
      comparisonLabel: "After single-agent failure",
      cardSummary: {
        text: "When hCG is too high for a single-agent switch or single drugs fail, specialist guidance moves to multiagent chemotherapy such as EMA-CO.",
        claims: ["gtn-escalate"],
      },
      detailNarrative: {
        text: "Once single-agent therapy is unlikely to succeed—based on local hCG thresholds or resistance—specialist teams discuss escalating to combination chemotherapy.",
        claims: ["gtn-escalate"],
      },
    },
    "gtn-avelumab": {
      shortName: "Avelumab research (post-MTX resistance)",
      studyLabel: "TROPHIMMUN cohort A",
      comparisonLabel: "Single-arm (not FIGO standard)",
      cardSummary: {
        text: "Normalised hCG in 53.3% of participants in single-arm TROPHIMMUN cohort A, but FIGO does not recommend avelumab as routine treatment after methotrexate failure in low-risk GTN.",
        claims: ["gtn-trophimmun", "gtn-avelumab-limit"],
      },
      detailNarrative: {
        text: "Single-arm trial evidence showed hCG normalisation in 53.3% with avelumab after methotrexate failure, without a comparator arm; FIGO does not endorse it as standard routine care.",
        claims: ["gtn-trophimmun", "gtn-avelumab-limit"],
      },
      watchFor: {
        text: "Not recommended by FIGO as standard treatment after methotrexate failure in low-risk disease.",
        claims: ["gtn-avelumab-limit"],
      },
    },
    "gtn-ema-co": {
      shortName: "EMA-CO (high-risk GTN)",
      studyLabel: "Charing Cross series / guidance",
      comparisonLabel: "Non-randomized standard series",
      cardSummary: {
        text: "Most commonly used combination for high-risk GTN, with estimated 5-year overall survival of 86.2% in the Bower and Newlands series (without a randomized comparator).",
        claims: ["gtn-combination", "gtn-bower"],
      },
      detailNarrative: {
        text: "EMA-CO alternates etoposide, methotrexate, and dactinomycin with cyclophosphamide and vincristine and is the most widely used high-risk regimen, backed by 86.2% 5-year survival in the Charing Cross series.",
        claims: ["gtn-combination", "gtn-bower"],
      },
    },
    "gtn-ep-induction": {
      shortName: "Low-dose EP induction (extensive high-risk)",
      studyLabel: "Charing Cross cohort / guidance",
      comparisonLabel: "Historical-era cohort comparison",
      cardSummary: {
        text: "Gentle etoposide-cisplatin start for very extensive disease aims to cut early bleeding deaths; early deaths across all high-risk GTN fell from 7.2% to 0.7% in the selective-induction era.",
        claims: ["gtn-induction", "gtn-early", "gtn-intensive"],
      },
      detailNarrative: {
        text: "For ultra-high-risk or very bulky disease, low-dose EP induction before full-dose chemotherapy aims to prevent catastrophic tumour haemorrhage. Liver spread or a very high score may also prompt considering EP-EMA after induction.",
        claims: ["gtn-induction", "gtn-early", "gtn-intensive"],
      },
    },
    "gtn-ep-ema": {
      shortName: "EP-EMA after EMA-CO resistance",
      studyLabel: "Retrospective salvage series",
      comparisonLabel: "Single-arm salvage cohort",
      cardSummary: {
        text: "Replaces cyclophosphamide and vincristine with etoposide and cisplatin after EMA-CO failure; 12 of 18 patients reached complete remission in a retrospective series.",
        claims: ["gtn-ep-ema", "gtn-salvage"],
      },
      detailNarrative: {
        text: "EP-EMA is used after EMA-CO resistance or relapse, achieving complete remission in 12 of 18 patients in a small retrospective salvage series.",
        claims: ["gtn-ep-ema", "gtn-salvage"],
      },
    },
    "gtn-pembrolizumab": {
      shortName: "Pembrolizumab (multi-drug resistant)",
      studyLabel: "International retrospective review",
      comparisonLabel: "Single-arm specialist series",
      cardSummary: {
        text: "In an international review of measurable drug-resistant GTN, 43 of 60 people achieved a complete response with pembrolizumab; discuss with a specialist centre.",
        claims: ["gtn-checkpoint", "gtn-pembro"],
      },
      detailNarrative: {
        text: "After further chemotherapy resistance, specialist guidance recommends discussing checkpoint immunotherapy; an uncontrolled international review reported complete responses in 43 of 60 people with measurable drug-resistant disease.",
        claims: ["gtn-checkpoint", "gtn-pembro"],
      },
    },
    "gtn-hysterectomy": {
      shortName: "Hysterectomy (uterus-confined PSTT/ETT)",
      studyLabel: "UK PSTT series / guidance",
      comparisonLabel: "Primary surgical standard",
      cardSummary: {
        text: "Main treatment for uterus-confined placental site or epithelioid trophoblastic tumours (which are less sensitive to chemotherapy), with 90% estimated 10-year survival in the UK PSTT series.",
        claims: ["gtn-surgery", "gtn-schmid"],
      },
      detailNarrative: {
        text: "Because PSTT and ETT respond poorly to standard chemotherapy compared with choriocarcinoma, hysterectomy is the primary treatment when confined to the uterus, with 90% estimated 10-year survival reported in UK PSTT records.",
        claims: ["gtn-surgery", "gtn-schmid"],
      },
    },
    "gtn-interval-review": {
      shortName: "Specialist review for >=48-month interval (PSTT/ETT)",
      studyLabel: "Froeling UK cohort",
      comparisonLabel: "Prognostic cohort gate",
      cardSummary: {
        text: "An interval of at least 48 months since the antecedent pregnancy is an adverse prognostic factor (adjusted HR 14.57 for shorter survival in UK records), prompting specialist review of whether surgery alone suffices.",
        claims: ["gtn-long", "gtn-interval"],
      },
      detailNarrative: {
        text: "Even when PSTT or ETT is confined to the uterus, UK cohort data linked an interval of at least 48 months since pregnancy to shorter overall survival (adjusted HR 14.57), warranting specialist discussion of additional therapy.",
        claims: ["gtn-long", "gtn-interval"],
      },
    },
    "gtn-advanced-pstt": {
      shortName: "EP-EMA & surgical review (spread PSTT/ETT)",
      studyLabel: "Specialist pathway & UK cohort",
      comparisonLabel: "Multimodal specialist pathway",
      cardSummary: {
        text: "Combines platinum-based chemotherapy such as EP-EMA with surgical review for residual disease in spread PSTT or ETT, taking pregnancy interval (HR 14.57 at >=48 months) into account.",
        claims: ["gtn-advanced", "gtn-interval"],
      },
      detailNarrative: {
        text: "When placental site or epithelioid trophoblastic tumours have spread beyond the uterus, specialist centres consider combinations such as EP-EMA alongside surgical assessment to remove remaining disease.",
        claims: ["gtn-advanced", "gtn-interval"],
      },
    },
  },
  visitPrompt: "“What is my exact FIGO risk score, tumour subtype, and interval since pregnancy—and which first-line schedule or specialist referral pathway matches my current hCG and scan results?”",
  reviewedOn: "2026-12-20",
};
