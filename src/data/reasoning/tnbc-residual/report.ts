import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";

/**
 * Authored Decision Report Narrative for Triple-Negative Breast Cancer after Neoadjuvant Therapy.
 * Covers the flagship capecitabine / olaparib / pembrolizumab post-surgery choices with strict claim bindings.
 */
export const report: DecisionReportNarrative = {
  decisionId: "tnbc-residual-adjuvant-decision",
  questionTitle: "What treatment after surgery for triple-negative breast cancer?",
  lede: {
    text: "After preoperative chemotherapy (with or without pembrolizumab), the pathology report splits the path: whether cancer remains at surgery and whether a germline BRCA1/2 variant is present shape which options apply—and where modern trials still leave gaps.",
    claims: [
      "capecitabine-dfs-residual-tnbc-without-io",
      "olaparib-idfs-gbrca-residual-without-io",
      "pembrolizumab-os-5y-whole-trial",
    ],
  },
  optionGroups: [
    {
      id: "residual-systemic",
      label: "When cancer remains at surgery (residual disease)",
      summary: "Systemic escalation choices—capecitabine, olaparib (germline BRCA1/2), and continuing or stopping pembrolizumab.",
      options: [
        "opt-tnbc-adjuvant-capecitabine",
        "opt-tnbc-adjuvant-olaparib",
        "opt-tnbc-adjuvant-pembrolizumab",
        "opt-tnbc-residual-stop-pembrolizumab",
      ],
    },
    {
      id: "complete-response",
      label: "After a pathologic complete response (pCR)",
      summary: "Whether to complete the KEYNOTE-522 adjuvant pembrolizumab course or discuss stopping after surgery.",
      options: [
        "opt-tnbc-pcr-continue-adjuvant-pembrolizumab",
        "opt-tnbc-pcr-observe-after-neoadjuvant-chemo-immunotherapy",
      ],
    },
    {
      id: "local-and-monitoring",
      label: "Radiotherapy timing & ctDNA surveillance",
      summary: "Coordinating postoperative radiation with systemic therapy, and what ctDNA detection does and does not establish.",
      options: [
        "opt-tnbc-adjuvant-radiotherapy",
        "opt-tnbc-ctdna-detected",
      ],
    },
  ],
  comparabilityHeadline: "Key adjuvant trials ran before neoadjuvant immunotherapy—no randomized trial compares these options head to head after pembrolizumab.",
  comparabilityNarrative: {
    text: "CREATE-X established capecitabine and OlympiA established olaparib after chemotherapy alone, before KEYNOTE-522 made neoadjuvant pembrolizumab standard. No reported randomized trial directly compares capecitabine versus olaparib in germline BRCA1/2 carriers, tests adding either drug after neoadjuvant pembrolizumab, or tests stopping pembrolizumab after surgery.",
    claims: [
      "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
      "no-rct-olaparib-vs-capecitabine-gbrca",
      "no-rct-olaparib-after-neoadjuvant-io",
      "no-rct-stopping-pembrolizumab-after-pcr",
      "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
    ],
  },
  options: {
    "opt-tnbc-adjuvant-capecitabine": {
      shortName: "Adjuvant capecitabine",
      studyLabel: "CREATE-X · SYSUCC-001 · GEICAM/CIBOMA",
      comparisonLabel: "vs No capecitabine (pre-IO era)",
      cardSummary: {
        text: "Improved disease-free and overall survival in residual TNBC after chemotherapy alone (CREATE-X); carrying that benefit forward after pembrolizumab rests on a translation claim without a dedicated post-immunotherapy RCT.",
        claims: [
          "capecitabine-dfs-residual-tnbc-without-io",
          "capecitabine-os-residual-tnbc-without-io",
          "capecitabine-effect-carries-over-after-io",
          "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
        ],
      },
      detailNarrative: {
        text: "CREATE-X showed fewer recurrences and longer overall survival when oral capecitabine was added for residual triple-negative breast cancer after chemotherapy without immunotherapy. Earlier adjuvant trials gave mixed signals (SYSUCC-001 and CBCSG010 positive; GEICAM/CIBOMA not significant), and retrospective cohorts after immunotherapy cannot isolate causal survival gain.",
        claims: [
          "capecitabine-dfs-residual-tnbc-without-io",
          "capecitabine-os-residual-tnbc-without-io",
          "capecitabine-dfs-early-tnbc",
          "report-tavares-2026-os-hr-capecitabine",
        ],
      },
      watchFor: {
        text: "Watch for hand-foot syndrome, neutropenia, overlapping toxicity if combined with pembrolizumab, and severe skin reactions if given concurrently with radiotherapy.",
        claims: [
          "capecitabine-toxicity-cbcsg010",
          "capecitabine-plus-pembrolizumab-toxicity",
          "capecitabine-with-radiotherapy",
        ],
      },
    },
    "opt-tnbc-adjuvant-olaparib": {
      shortName: "Adjuvant olaparib (gBRCA1/2)",
      studyLabel: "OlympiA",
      comparisonLabel: "vs Placebo (pre-IO era)",
      cardSummary: {
        text: "For pathogenic germline BRCA1/2 variants with residual disease, OlympiA improved invasive disease-free survival and whole-trial overall survival (HR 0.72), though no RCT tested it after or alongside pembrolizumab.",
        claims: [
          "olaparib-idfs-gbrca-residual-without-io",
          "olaparib-os-gbrca-residual-without-io",
          "no-rct-olaparib-after-neoadjuvant-io",
        ],
      },
      detailNarrative: {
        text: "OlympiA randomized patients with pathogenic or likely pathogenic germline BRCA1/2 variants to one year of olaparib versus placebo after chemotherapy without immunotherapy, showing strong invasive disease-free survival benefit and whole-trial overall survival benefit (HR 0.72; post-neoadjuvant subgroup interval crossed 1). Combining or sequencing olaparib with pembrolizumab and comparing it against capecitabine remain untested in randomized trials.",
        claims: [
          "olaparib-idfs-gbrca-residual-without-io",
          "olaparib-os-gbrca-residual-without-io",
          "olaparib-effect-carries-over-after-io",
          "no-rct-olaparib-vs-capecitabine-gbrca",
          "no-rct-olaparib-with-pembrolizumab",
        ],
      },
      watchFor: {
        text: "Coordinate timing with postoperative radiotherapy—concurrent olaparib increased severe dermatitis in inflammatory breast cancer.",
        claims: ["olaparib-with-radiotherapy-skin"],
      },
    },
    "opt-tnbc-adjuvant-pembrolizumab": {
      shortName: "Continue adjuvant pembrolizumab",
      studyLabel: "KEYNOTE-522",
      comparisonLabel: "Part of peri-op regimen (no re-randomization)",
      cardSummary: {
        text: "Follows the KEYNOTE-522 schedule with exploratory EFS advantage in RCB-II residual disease, but no separation in RCB-III and ongoing risk of immune-related adverse events.",
        claims: [
          "pembrolizumab-efs-rcb2",
          "pembrolizumab-no-signal-rcb3",
          "irae-rates-real-world",
        ],
      },
      detailNarrative: {
        text: "KEYNOTE-522 gave pembrolizumab both before and after surgery without re-randomizing patients at surgery, so the contribution of the postoperative phase alone is not directly isolated. Exploratory RCB analyses suggested an event-free survival advantage in RCB-II but no clear separation in RCB-III, while real-world series document immune-related events in 31% to 57.5% of patients.",
        claims: [
          "pembrolizumab-efs-rcb2",
          "pembrolizumab-no-signal-rcb3",
          "irae-rates-real-world",
          "no-reported-rct-adjuvant-pembrolizumab-in-residual-disease-after-io",
        ],
      },
      watchFor: {
        text: "Immune-related side effects can emerge or become chronic during adjuvant anti-PD-1 treatment; discuss early symptom reporting and thyroid/adrenal monitoring.",
        claims: ["irae-rates-real-world", "chronic-irae-melanoma"],
      },
    },
    "opt-tnbc-pcr-continue-adjuvant-pembrolizumab": {
      shortName: "Continue pembrolizumab after pCR",
      studyLabel: "KEYNOTE-522",
      comparisonLabel: "Whole-trial OS vs exploratory pCR EFS",
      cardSummary: {
        text: "Matches the regimen that proved whole-trial overall survival benefit in KEYNOTE-522, while exploratory pCR outcomes were high in both arms and immune side effects can persist.",
        claims: [
          "pembrolizumab-os-5y-whole-trial",
          "pembrolizumab-efs-after-pcr",
          "irae-rates-real-world",
        ],
      },
      detailNarrative: {
        text: "KEYNOTE-522's overall survival gain reflects the complete neoadjuvant-plus-adjuvant schedule across all randomized patients. After a pathologic complete response, exploratory event-free survival was high in both arms without a clear gap, leaving an open trial question on whether adjuvant continuation is needed after pCR.",
        claims: [
          "pembrolizumab-os-5y-whole-trial",
          "pembrolizumab-efs-after-pcr",
          "no-rct-stopping-pembrolizumab-after-pcr",
        ],
      },
    },
    "opt-tnbc-pcr-observe-after-neoadjuvant-chemo-immunotherapy": {
      shortName: "Stop pembrolizumab & observe after pCR",
      studyLabel: "GeparNuevo (phase II) · KEYNOTE-522",
      comparisonLabel: "No randomized de-escalation trial yet",
      cardSummary: {
        text: "GeparNuevo observed high 3-year IDFS with neoadjuvant-only durvalumab after pCR, but no randomized trial has yet proved stopping KEYNOTE-522 pembrolizumab at surgery is equivalent.",
        claims: [
          "geparnuevo-neoadjuvant-only-after-pcr",
          "pembrolizumab-os-5y-whole-trial",
          "no-rct-stopping-pembrolizumab-after-pcr",
        ],
      },
      detailNarrative: {
        text: "In the smaller phase II GeparNuevo trial, patients with a complete response who received durvalumab only before surgery achieved high 3-year invasive disease-free survival and longer overall survival. However, KEYNOTE-522 included postoperative pembrolizumab in its survival-proving schedule and did not test stopping at surgery.",
        claims: [
          "geparnuevo-neoadjuvant-only-after-pcr",
          "geparnuevo-neoadjuvant-only-survival",
          "pembrolizumab-os-5y-whole-trial",
          "no-rct-stopping-pembrolizumab-after-pcr",
        ],
      },
    },
  },
  visitPrompt: "“Given my pathology response (pCR or RCB class), germline BRCA result, and whether I received pembrolizumab before surgery, which postoperative options apply to me—and how do we balance their evidence gaps and side effects?”",
  reviewedOn: "2026-12-20",
};
