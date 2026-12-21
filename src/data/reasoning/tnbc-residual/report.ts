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

/**
 * Authored Decision Report Narrative for Neoadjuvant Chemotherapy Backbone with Pembrolizumab in Stage II–III TNBC.
 * Covers the KEYNOTE-522 anthracycline backbone alongside the single-arm anthracycline-sparing NeoPACT study.
 */
export const neoadjuvantBackboneReport: DecisionReportNarrative = {
  decisionId: "tnbc-neoadjuvant-backbone-decision",
  questionTitle: "Which chemotherapy backbone should pair with pembrolizumab before surgery for stage II–III TNBC?",
  lede: {
    text: "Before surgery for stage II or III triple-negative breast cancer, KEYNOTE-522 proved a five-year overall survival gain using pembrolizumab on an anthracycline-plus-carboplatin backbone, while the anthracycline-sparing docetaxel-carboplatin-pembrolizumab regimen comes from the single-arm NeoPACT study with a randomized comparison (SCARLET) still recruiting.",
    claims: [
      "pembrolizumab-os-5y-whole-trial",
      "neopact-anthracycline-free",
      "no-rct-anthracycline-free-pembrolizumab",
    ],
  },
  optionGroups: [
    {
      id: "anthracycline-standard",
      label: "Anthracycline-containing KEYNOTE-522 backbone",
      summary: "Randomized phase III survival-proving schedule combining paclitaxel, carboplatin, doxorubicin, cyclophosphamide, and pembrolizumab.",
      options: ["opt-tnbc-neoadjuvant-anthracycline"],
    },
    {
      id: "anthracycline-sparing-option",
      label: "Anthracycline-sparing alternative (single-arm)",
      summary: "Docetaxel, carboplatin, and pembrolizumab without an anthracycline while SCARLET remains ongoing.",
      options: ["opt-tnbc-neoadjuvant-neopact"],
    },
  ],
  comparabilityHeadline: "No randomized trial has yet compared an anthracycline-sparing pembrolizumab regimen directly against the KEYNOTE-522 backbone.",
  comparabilityNarrative: {
    text: "KEYNOTE-522 established overall survival benefit for pembrolizumab across all randomized patients (60-month OS 86.6% vs 81.7%) on a paclitaxel-carboplatin followed by doxorubicin-cyclophosphamide backbone, while earlier chemotherapy trials (CALGB-40603, BrighTNess, GeparSixto, NACATRINE) examined carboplatin without immunotherapy. NeoPACT evaluated docetaxel, carboplatin, and pembrolizumab in a single-arm cohort without a control arm, and SCARLET (NCT05929768) is recruiting to test the two backbones directly.",
    claims: [
      "pembrolizumab-os-5y-whole-trial",
      "carboplatin-raises-pcr",
      "neopact-anthracycline-free",
      "no-rct-anthracycline-free-pembrolizumab",
    ],
  },
  options: {
    "opt-tnbc-neoadjuvant-anthracycline": {
      shortName: "KEYNOTE-522 backbone (with anthracycline)",
      studyLabel: "KEYNOTE-522 · BrighTNess · CALGB-40603",
      comparisonLabel: "vs Placebo + same chemotherapy",
      cardSummary: {
        text: "Proved 60-month overall survival gain across all randomized patients (86.6% vs 81.7%, P = 0.002), building on carboplatin's pCR gains (58% vs 31% in BrighTNess; 60% vs 44% in CALGB-40603).",
        claims: ["pembrolizumab-os-5y-whole-trial", "carboplatin-raises-pcr"],
      },
      detailNarrative: {
        text: "KEYNOTE-522 paired pembrolizumab before and after surgery with paclitaxel plus carboplatin followed by doxorubicin and cyclophosphamide, raising estimated 60-month overall survival to 86.6% versus 81.7% with placebo plus chemotherapy. Earlier trials without immunotherapy showed carboplatin raised pCR (BrighTNess, CALGB-40603) and post hoc EFS in BrighTNess (hazard ratio 0.57 for carboplatin alone), while GeparSixto and NACATRINE (overall survival hazard ratio 1.14) did not establish standalone overall survival benefit from carboplatin.",
        claims: [
          "pembrolizumab-os-5y-whole-trial",
          "carboplatin-raises-pcr",
          "carboplatin-efs-brightness",
          "geparsixto-carboplatin-os",
          "p76-na-os",
        ],
      },
      watchFor: {
        text: "The pembrolizumab label records 1 of 778 patients in KEYNOTE-522 dying of sepsis with multiple organ dysfunction and a heart attack; review baseline heart health before anthracycline exposure.",
        claims: ["kn522-fatal-sepsis-with-mi"],
      },
    },
    "opt-tnbc-neoadjuvant-neopact": {
      shortName: "Anthracycline-sparing docetaxel + carboplatin + pembro",
      studyLabel: "NeoPACT (Phase II) · SCARLET recruiting",
      comparisonLabel: "Single-arm cohort (no RCT vs KEYNOTE-522)",
      cardSummary: {
        text: "Observed 58% complete response and 86% 3-year event-free survival in a single-arm trial, with 1 of 115 dying after a second heart attack and no randomized comparison yet against KEYNOTE-522.",
        claims: [
          "neopact-anthracycline-free",
          "neopact-death-after-mi",
          "no-rct-anthracycline-free-pembrolizumab",
        ],
      },
      detailNarrative: {
        text: "NeoPACT tested six cycles of docetaxel, carboplatin, and pembrolizumab without an anthracycline in a 115-patient single-arm study, reporting a 58% pathological complete response rate and 86% 3-year event-free survival. Because NeoPACT had no control group and KEYNOTE-522's survival proof used an anthracycline backbone, equivalence and cardiac safety advantages remain unproven until SCARLET reports.",
        claims: [
          "neopact-anthracycline-free",
          "neopact-death-after-mi",
          "pembrolizumab-os-5y-whole-trial",
          "no-rct-anthracycline-free-pembrolizumab",
        ],
      },
      watchFor: {
        text: "1 of 115 patients in NeoPACT died after a second heart attack 3 weeks after stopping therapy; this single-arm trial cannot prove lower cardiac risk than KEYNOTE-522.",
        claims: ["neopact-death-after-mi"],
      },
    },
  },
  visitPrompt: "“Based on my stage, heart health, and prior medical history, should I receive the full anthracycline-containing KEYNOTE-522 schedule—or are there reasons to discuss an anthracycline-sparing regimen or the SCARLET trial?”",
  reviewedOn: "2026-12-20",
};
