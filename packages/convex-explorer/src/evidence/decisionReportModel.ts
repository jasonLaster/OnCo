import type {
  BenefitVerdict,
  ClaimRow,
  DecisionCardClaim,
  DecisionCardQuote,
  DecisionCardRow,
  DecisionComparatorEntry,
  DecisionReportGroup,
  DecisionReportParagraph,
  DecisionReportRow,
  DecisionSituationQuestion,
  DoubtScopeAtom,
  DoubtScopeCriterion,
  DoubtScopeRule,
  DoubtScopeSource,
  Json,
  Row,
  SafetyProfileCategory,
  SetAsideDoubtRow,
  TolerabilityAssessmentRow,
  TolerabilityClaimSummaryRow,
  TolerabilityPricedInBenefit,
  TolerabilityStanding,
  TrialCaveatRow,
} from "../api";
import { humanize, isDesignDefeater } from "../claimView";
import { object, text } from "../format";
import { formatInterventionItem, parseDecisionModel } from "./Cards";
import { cancerParents as FACET_CANCER_CHILDREN } from "./facetGroupsData";

/**
 * Authored narrative overlays for the 5 flagship pilot decisions, matching
 * `src/data/reasoning/<slice>/report.ts`. When Convex `explorerDecisions` is synced,
 * live Convex rows take precedence; until then, these verified overlays enrich the
 * live Convex `decision-model` + `claim` synthesis with zero `src/data` imports.
 */
interface FlagshipNarrativeOverlay {
  questionTitle: string;
  lede: DecisionReportParagraph;
  optionGroups: DecisionReportGroup[];
  comparabilityMode?: DecisionReportRow["comparabilityMode"];
  comparabilityHeadline: string;
  comparabilityNarrative: DecisionReportParagraph;
  visitPrompt: string;
  reviewedOn: string;
  options?: Record<
    string,
    {
      shortName: string;
      studyLabel: string;
      comparisonLabel: string;
      comparisonMode?: DecisionComparatorEntry["mode"];
      cardSummary: DecisionReportParagraph;
      detailNarrative: DecisionReportParagraph;
      watchFor?: DecisionReportParagraph;
    }
  >;
}

const FLAGSHIP_NARRATIVES: Record<string, FlagshipNarrativeOverlay> = {
  "tnbc-residual-adjuvant-decision": {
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
        options: ["opt-tnbc-adjuvant-radiotherapy", "opt-tnbc-ctdna-detected"],
      },
    ],
    comparabilityMode: "incomparable",
    comparabilityHeadline:
      "Key adjuvant trials ran before neoadjuvant immunotherapy—no randomized trial compares these options head to head after pembrolizumab.",
    comparabilityNarrative: {
      text: "CREATE-X established capecitabine and OlympiA established olaparib after chemotherapy alone, before KEYNOTE-522 made neoadjuvant pembrolizumab standard. No reported randomized trial directly compares capecitabine versus olaparib in germline BRCA1/2 carriers, tests adding either drug after neoadjuvant pembrolizumab, or tests stopping pembrolizumab after surgery.",
      claims: [
        "no-reported-rct-capecitabine-after-neoadjuvant-pembrolizumab",
        "no-rct-olaparib-vs-capecitabine-gbrca",
        "no-rct-olaparib-after-neoadjuvant-io",
        "no-rct-stopping-pembrolizumab-after-pcr",
      ],
    },
    options: {
      "opt-tnbc-adjuvant-capecitabine": {
        shortName: "Adjuvant capecitabine",
        studyLabel: "CREATE-X · SYSUCC-001 · GEICAM/CIBOMA",
        comparisonLabel: "vs No capecitabine (pre-IO era)",
        comparisonMode: "controlled",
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
        comparisonMode: "controlled",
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
        comparisonMode: "controlled",
        cardSummary: {
          text: "Follows the KEYNOTE-522 schedule with exploratory EFS advantage in RCB-II residual disease, but no separation in RCB-III and ongoing risk of immune-related adverse events.",
          claims: ["pembrolizumab-efs-rcb2", "pembrolizumab-no-signal-rcb3", "irae-rates-real-world"],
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
        comparisonMode: "controlled",
        cardSummary: {
          text: "Matches the regimen that proved whole-trial overall survival benefit in KEYNOTE-522, while exploratory pCR outcomes were high in both arms and immune side effects can persist.",
          claims: ["pembrolizumab-os-5y-whole-trial", "pembrolizumab-efs-after-pcr", "irae-rates-real-world"],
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
        comparisonMode: "single-arm",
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
    visitPrompt:
      "“Given my pathology response (pCR or RCB class), germline BRCA result, and whether I received pembrolizumab before surgery, which postoperative options apply to me—and how do we balance their evidence gaps and side effects?”",
    reviewedOn: "2026-12-20",
  },
  "myeloma-treatment-decision": {
    questionTitle: "Which first-line or BCMA-directed relapse option fits multiple myeloma?",
    lede: {
      text: "This model spans 13 regimens across two distinct clinical moments: initial therapy (transplant-eligible vs. transplant-ineligible) and BCMA-directed therapies after relapse. Filter by clinical situation below to narrow to the eligible choices.",
      claims: ["mm-perseus-pfs", "mm-maia-os", "mm-cartitude-pfs", "mm-no-bcma-head-to-head"],
    },
    optionGroups: [
      {
        id: "first-line",
        label: "First treatment (newly diagnosed)",
        summary: "Anti-CD38 quadruplets (PERSEUS, IMROZ, CEPHEUS) and the MAIA triplet for transplant-ineligible disease.",
        options: ["mm-d-vrd-transplant", "mm-isa-vrd", "mm-d-vrd-no-transplant", "mm-d-rd"],
      },
      {
        id: "relapse-randomized",
        label: "At relapse — randomized trials vs. standard care",
        summary:
          "BCMA CAR-T (cilta-cel, ide-cel), bispecifics (teclistamab, elranatamab), and belantamab combinations tested against standard regimens.",
        options: [
          "mm-cilta-cel",
          "mm-ide-cel",
          "mm-teclistamab-daratumumab",
          "mm-teclistamab-early",
          "mm-elranatamab-early",
          "mm-belantamab-pd",
        ],
      },
      {
        id: "relapse-single-arm",
        label: "Later relapse — single-arm cohorts",
        summary: "Uncontrolled BCMA bispecific cohorts in heavily pretreated disease or after prior BCMA therapy.",
        options: ["mm-teclistamab", "mm-elranatamab", "mm-teclistamab-after-bcma"],
      },
    ],
    comparabilityMode: "incomparable",
    comparabilityHeadline:
      "No reported randomized trial compares the BCMA therapies or the non-transplant quadruplets head to head.",
    comparabilityNarrative: {
      text: "At relapse, the CAR-T trials (CARTITUDE-4, KarMMa-3), bispecific trials (MajesTEC-3, MajesTEC-9, MagnetisMM-32), and DREAMM-8 each compared against different standard-care controls with differing prior-line requirements, crossover rules, and manufacturing wait times—while MajesTEC-1 and MagnetisMM-3 had no control arm. Separate trials cannot establish a winner.",
      claims: ["mm-no-bcma-head-to-head", "mm-bcma-choice", "mm-no-quadruplet-comparison", "mm-quadruplet-choice"],
    },
    options: {
      "mm-cilta-cel": {
        shortName: "Cilta-cel (CAR-T)",
        studyLabel: "CARTITUDE-4",
        comparisonLabel: "vs PVd or DPd",
        comparisonMode: "controlled",
        cardSummary: {
          text: "Extended progression-free survival and interim overall survival versus PVd or DPd after 1–3 prior lines including lenalidomide; requires manufacturing wait and neurotoxicity monitoring.",
          claims: ["mm-cartitude-pfs", "mm-cartitude-os", "mm-cartitude-neurology"],
        },
        detailNarrative: {
          text: "CARTITUDE-4 randomized lenalidomide-refractory patients after one to three prior lines to cilta-cel versus PVd or DPd, showing longer progression-free survival and an interim overall survival advantage. Ask about bridging therapy during manufacturing, cytokine release syndrome, ICANS, and delayed cranial nerve palsies.",
          claims: ["mm-cartitude-pfs", "mm-cartitude-os", "mm-cartitude-harms", "mm-cartitude-neurology"],
        },
        watchFor: {
          text: "Cytokine release syndrome, ICANS, and delayed neurological events including cranial nerve palsy.",
          claims: ["mm-cartitude-harms", "mm-cartitude-neurology"],
        },
      },
      "mm-ide-cel": {
        shortName: "Ide-cel (CAR-T)",
        studyLabel: "KarMMa-3",
        comparisonLabel: "vs Standard regimens",
        comparisonMode: "controlled",
        cardSummary: {
          text: "Longer progression-free survival than standard regimens after 2–4 lines including daratumumab, while interim overall survival was inconclusive with extensive control-arm crossover.",
          claims: ["mm-karmma-pfs", "mm-karmma-os", "mm-karmma-harms"],
        },
        detailNarrative: {
          text: "KarMMa-3 enrolled patients with two to four prior regimens including daratumumab and showed longer progression-free survival with ide-cel versus standard regimens. Many patients in the control arm later crossed over to ide-cel, making interim overall survival difficult to interpret.",
          claims: ["mm-karmma-pfs", "mm-karmma-os", "mm-karmma-harms"],
        },
      },
      "mm-elranatamab": {
        shortName: "Elranatamab (later-line)",
        studyLabel: "MagnetisMM-3",
        comparisonLabel: "Single-arm cohort",
        comparisonMode: "single-arm",
        cardSummary: {
          text: "Off-the-shelf BCMA bispecific studied in a single-arm cohort without a control group; severe infections and cytokine release syndrome were common.",
          claims: ["mm-magnetismm-response", "mm-magnetismm-harms", "mm-no-bcma-head-to-head"],
        },
        detailNarrative: {
          text: "MagnetisMM-3 evaluated ready-to-start subcutaneous elranatamab in triple-class-refractory myeloma without a randomized comparison arm. Responses and progression-free follow-up were measured from first dose, alongside notable severe infection and CRS risks.",
          claims: ["mm-magnetismm-response", "mm-magnetismm-duration", "mm-magnetismm-harms"],
        },
      },
      "mm-teclistamab-daratumumab": {
        shortName: "Teclistamab + daratumumab",
        studyLabel: "MajesTEC-3",
        comparisonLabel: "vs DPd or DVd",
        comparisonMode: "controlled",
        cardSummary: {
          text: "Longer progression-free survival and higher 36-month overall survival than DPd or DVd after 1–3 prior lines without anti-CD38 refractoriness, with early infectious risk.",
          claims: ["mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-3-harms"],
        },
        detailNarrative: {
          text: "MajesTEC-3 compared teclistamab plus daratumumab against DPd or DVd in patients with one to three prior lines who were not refractory to anti-CD38 antibodies, showing substantial PFS and 36-month survival gains alongside serious adverse events and early infectious deaths.",
          claims: ["mm-majestec-3-pfs", "mm-majestec-3-os", "mm-majestec-3-harms"],
        },
      },
    },
    visitPrompt:
      "“Given my exact prior drug exposures (including whether I have truly received a BCMA agent), how fast my myeloma is growing, and travel or monitoring needs, which options fit my history and can start safely in time?”",
    reviewedOn: "2026-12-20",
  },
  "her2-residual-adjuvant-decision": {
    questionTitle: "Which adjuvant therapy fits residual invasive HER2-positive breast cancer?",
    lede: {
      text: "When invasive HER2-positive cancer remains at surgery after neoadjuvant therapy, direct randomized trials anchor the escalation choices—balancing T-DXd's early recurrence reduction against its interstitial lung disease risk and T-DM1's mature 7-year survival data.",
      claims: ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-toxicity", "her2-tdm1-os-residual"],
    },
    optionGroups: [
      {
        id: "adjuvant-adc",
        label: "Primary adjuvant antibody-drug conjugates",
        summary: "Head-to-head randomized escalation options for residual invasive HER2-positive disease.",
        options: ["opt-her2-tdxd", "opt-her2-tdm1"],
      },
      {
        id: "extended-and-alternative",
        label: "Extended-adjuvant & continuation options",
        summary: "Extended neratinib for hormone-receptor-positive disease, and continuing trastuzumab plus pertuzumab.",
        options: ["opt-her2-neratinib", "opt-her2-hp-continuation"],
      },
    ],
    comparabilityMode: "mixed",
    comparabilityHeadline:
      "Direct randomized trials compare T-DXd versus T-DM1 in high-risk residual disease, and T-DM1 versus trastuzumab across all residual disease.",
    comparabilityNarrative: {
      text: "DESTINY-Breast05 directly randomized T-DXd against T-DM1 in node-positive or initially inoperable residual disease (HR 0.47 for invasive disease-free survival at 30 months median follow-up; 3-year IDFS 92.4% vs 83.7%), while KATHERINE proved 7-year overall survival benefit for T-DM1 over trastuzumab (89.1% vs 84.4%). Overall survival for T-DXd is not yet reported, and no RCT directly compares T-DM1 against continuing trastuzumab plus pertuzumab.",
      claims: [
        "her2-tdxd-idfs-vs-tdm1",
        "her2-tdm1-os-residual",
        "her2-no-reported-os-benefit-tdxd",
        "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
      ],
    },
    options: {
      "opt-her2-tdxd": {
        shortName: "Adjuvant T-DXd",
        studyLabel: "DESTINY-Breast05",
        comparisonLabel: "Head-to-head vs T-DM1",
        comparisonMode: "head-to-head",
        cardSummary: {
          text: "3-year IDFS 92.4% vs 83.7% against T-DM1 (HR 0.47) in node-positive or stage III residual disease; adjudicated ILD occurred in 9.6% vs 1.6% and overall survival is not yet reported.",
          claims: ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-toxicity", "her2-no-reported-os-benefit-tdxd"],
        },
        detailNarrative: {
          text: "DESTINY-Breast05 enrolled high-risk residual HER2-positive patients (node-positive at surgery or clinical stage III; 79% after dual neoadjuvant HER2 blockade) and lowered the hazard of invasive disease or death against T-DM1 (HR 0.47). Overall survival has not yet been reported at 30 months median follow-up.",
          claims: ["her2-tdxd-idfs-vs-tdm1", "her2-tdxd-after-dual-blockade", "her2-no-reported-os-benefit-tdxd"],
        },
        watchFor: {
          text: "Adjudicated drug-related interstitial lung disease was 9.6% on T-DXd versus 1.6% on T-DM1 (including two fatal events), and 18% discontinued T-DXd for an adverse reaction.",
          claims: ["her2-tdxd-toxicity"],
        },
      },
      "opt-her2-tdm1": {
        shortName: "Adjuvant T-DM1",
        studyLabel: "KATHERINE",
        comparisonLabel: "Head-to-head vs Trastuzumab",
        comparisonMode: "head-to-head",
        cardSummary: {
          text: "Mature 7-year IDFS (80.8% vs 67.1%, HR 0.54) and 7-year overall survival gain (89.1% vs 84.4%, HR 0.66) across all residual HER2-positive disease.",
          claims: ["her2-tdm1-idfs-residual", "her2-tdm1-os-residual"],
        },
        detailNarrative: {
          text: "KATHERINE established switching from trastuzumab to T-DM1 across all residual invasive HER2-positive disease regardless of nodal status, with 8.4 years median follow-up proving both invasive disease-free survival and overall survival benefits.",
          claims: ["her2-tdm1-idfs-residual", "her2-tdm1-os-residual", "her2-tdm1-effect-after-dual-blockade"],
        },
        watchFor: {
          text: "Higher grade 3+ adverse events (26.1% vs 15.7%), 18% discontinuation, thrombocytopenia after neoadjuvant platinum, and no reduction in CNS as first recurrence site.",
          claims: ["her2-tdm1-toxicity", "her2-tdm1-cns-first-site"],
        },
      },
      "opt-her2-neratinib": {
        shortName: "Extended-adjuvant neratinib (HR+)",
        studyLabel: "ExteNET",
        comparisonLabel: "vs Placebo after trastuzumab",
        comparisonMode: "controlled",
        cardSummary: {
          text: "For HR-positive residual disease after completing trastuzumab (ExteNET); carries 40% grade 3 diarrhoea without mandated prophylaxis and has no randomized trial after T-DM1 or T-DXd.",
          claims: ["her2-neratinib-after-trastuzumab", "her2-neratinib-diarrhoea", "her2-no-rct-neratinib-after-adc"],
        },
        detailNarrative: {
          text: "ExteNET showed 5-year IDFS and 8-year OS benefit for one year of extended neratinib in HR-positive residual disease following adjuvant trastuzumab. Because ExteNET predated adjuvant ADCs, using neratinib after T-DM1 or T-DXd relies on a translation claim with no direct randomized trial.",
          claims: ["her2-neratinib-after-trastuzumab", "her2-neratinib-after-tdm1", "her2-no-rct-neratinib-after-adc"],
        },
      },
      "opt-her2-hp-continuation": {
        shortName: "Continue trastuzumab + pertuzumab",
        studyLabel: "APHINITY (primary surgery)",
        comparisonLabel: "No residual-disease RCT vs T-DM1",
        comparisonMode: "single-arm",
        cardSummary: {
          text: "APHINITY studied node-positive disease after primary surgery rather than residual disease; KATHERINE established switching to T-DM1 over continuing trastuzumab.",
          claims: [
            "her2-pertuzumab-node-positive-not-residual",
            "her2-tdm1-idfs-residual",
            "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
          ],
        },
        detailNarrative: {
          text: "While APHINITY demonstrated node-positive IDFS benefit for adding pertuzumab after primary surgery, no randomized trial compares continuing trastuzumab plus pertuzumab directly against switching to T-DM1 in residual post-neoadjuvant disease.",
          claims: [
            "her2-pertuzumab-node-positive-not-residual",
            "her2-tdm1-idfs-residual",
            "her2-no-rct-tdm1-vs-dual-adjuvant-blockade",
          ],
        },
      },
    },
    visitPrompt:
      "“Based on my nodal status at surgery, hormone-receptor status, and baseline lung health, how do we weigh T-DXd's 3-year IDFS gain and ILD risk against T-DM1's mature 7-year survival data?”",
    reviewedOn: "2026-12-20",
  },
  "prostate-localised-decision": {
    questionTitle: "How do surveillance, surgery, and radiotherapy compare for localised prostate cancer?",
    lede: {
      text: "Initial options depend on Cambridge Prognostic Group (CPG 1 to 5) and whether curative treatment fits your goals. In lower-risk groups, the central trade-off is between avoiding treatment side effects now versus lowering the chance of later spread.",
      claims: ["prostate-cpg1", "prostate-cpg2", "prostate-protect-deaths", "prostate-protect-spread"],
    },
    optionGroups: [
      {
        id: "monitoring",
        label: "Monitoring strategies",
        summary: "Active surveillance (preserving curative options) versus watchful waiting when curative treatment is unsuitable or unwanted.",
        options: ["opt-prostate-surveillance", "opt-prostate-waiting"],
      },
      {
        id: "curative-local",
        label: "Curative local treatment",
        summary: "Radical prostatectomy and external beam radiotherapy—with hormone-therapy duration scaled by risk group.",
        options: [
          "opt-prostate-surgery",
          "opt-prostate-ebrt",
          "opt-prostate-ebrt-adt",
          "opt-prostate-ebrt-high",
          "opt-prostate-ebrt-extended",
        ],
      },
    ],
    comparabilityMode: "incomparable",
    comparabilityHeadline:
      "ProtecT found no clear difference in prostate-cancer deaths across active monitoring, surgery, and radiotherapy—so side-effect profiles and risk group drive the choice.",
    comparabilityNarrative: {
      text: "Across ProtecT's pooled localised population, radical treatment lowered clinical progression and metastases compared with active monitoring, but prostate cancer mortality did not clearly differ. Surgery carried the largest early impact on erections and persistent urinary leakage, whereas radiotherapy with hormones carried more late bowel leakage; hormone duration turns on intermediate versus high-risk (CPG 4–5) disease.",
      claims: [
        "prostate-protect-deaths",
        "prostate-protect-spread",
        "prostate-erections",
        "prostate-late-pads",
        "prostate-leakage",
        "prostate-long-adt",
      ],
    },
    visitPrompt:
      "“Which Cambridge Prognostic Group am I in, and how do my personal priorities around urinary control, sexual function, bowel symptoms, and avoiding hormone therapy shape our choice?”",
    reviewedOn: "2026-12-20",
  },
  "nsclc-early-local-decision": {
    questionTitle: "Surgery, SABR, or chemoradiotherapy aimed at curing early or locally advanced NSCLC?",
    lede: {
      text: "Choosing curative local treatment for stage I–IIIB non-small-cell lung cancer turns on three practical gates: stage and resectability, lung function and operative fitness, and whether you prefer surgery or radiation—with interstitial lung disease acting as a critical radiotherapy safety check.",
      claims: ["nsclc-ng122-lobectomy", "nsclc-ng122-lung-assessment", "nsclc-ild-pneumonitis"],
    },
    optionGroups: [
      {
        id: "workup-first",
        label: "Required assessment before choosing",
        summary: "Staging scans, breathing tests, and joint surgical + oncology review.",
        options: ["nsclc-early-lung-function-tests"],
      },
      {
        id: "operable-early",
        label: "Stage I–IIA & operable stage II (surgery or SABR)",
        summary: "Lobectomy when fit, or sublobar resection / stereotactic radiotherapy (SABR) when lung function is reduced or surgery is declined.",
        options: [
          "nsclc-early-lobectomy",
          "nsclc-stage-ii-surgery",
          "nsclc-early-sublobar-or-sabr",
          "nsclc-early-sabr-declining-surgery",
        ],
      },
      {
        id: "inoperable-or-declining",
        label: "Stage II–IIIB without surgery (chemoradiotherapy or radical RT)",
        summary: "Curative-intent chemoradiotherapy when combined treatment is tolerated, or radical radiotherapy alone.",
        options: ["nsclc-early-radical-crt", "nsclc-stage-ii-rt-review", "nsclc-early-radical-rt"],
      },
    ],
    comparabilityMode: "guideline",
    comparabilityHeadline:
      "These pathways reflect NICE NG122 suitability criteria rather than head-to-head trial rankings—and lung function plus ILD history gate every option.",
    comparabilityNarrative: {
      text: "NICE NG122 offers lobectomy when fit for curative surgery, notes uncertainty between sublobar resection and SABR when lobectomy is unsuitable or declined, and considers curative chemoradiotherapy over radiotherapy alone when surgery is not performed. Before any chest radiotherapy, prior interstitial lung disease must be reviewed because it elevates the risk of severe or fatal pneumonitis.",
      claims: [
        "nsclc-ng122-lobectomy",
        "nsclc-ng122-sublobar-or-sabr",
        "nsclc-ng122-chemoradiotherapy",
        "nsclc-ild-pneumonitis",
      ],
    },
    visitPrompt:
      "“Have both a thoracic surgeon and a thoracic oncologist reviewed my PET-CT, breathing tests, and any history of interstitial lung disease—and what are my personal risks with surgery versus SABR or chemoradiotherapy?”",
    reviewedOn: "2026-12-20",
  },
};

const CLINICAL_PHRASES: [RegExp, string | ((m: string) => string)][] = [
  [/\bpi[\s-]+imid[\s-]+only\b/gi, "PI + IMiD only"],
  [/\bcar[\s-]+t[\s-]+and[\s-]+adc\b/gi, "CAR-T & ADC"],
  [/\bcar[\s-]+t\b/gi, "CAR-T"],
  [/\brcb[\s-]+iii\b/gi, "RCB-III"],
  [/\brcb[\s-]+ii\b/gi, "RCB-II"],
  [/\brcb[\s-]+i\b/gi, "RCB-I"],
  [/\brcb[\s-]+0\b/gi, "RCB-0"],
  [/\bpcr\b/gi, "pCR"],
  [/\bctdna\b/gi, "ctDNA"],
  [/\bgbrca1?\/?2?\b/gi, m => m.replace(/^g/i, "g").replace(/brca/i, "BRCA")],
  [/\bbrca1?\/?2?\b/gi, m => m.toUpperCase()],
  [/\bher2\b/gi, "HER2"],
  [/\btnbc\b/gi, "TNBC"],
  [/\bnsclc\b/gi, "NSCLC"],
  [/\bsclc\b/gi, "SCLC"],
  [/\bbcma\b/gi, "BCMA"],
  [/\badc\b/gi, "ADC"],
  [/\bimid\b/gi, "IMiD"],
  [/\bcd38\b/gi, "CD38"],
  [/\bpd[\s-]*l1\b/gi, "PD-L1"],
  [/\bpd[\s-]*1\b/gi, "PD-1"],
  [/\begfr\b/gi, "EGFR"],
  [/\balk\b/gi, "ALK"],
  [/\bkras\b/gi, "KRAS"],
  [/\bbraf\b/gi, "BRAF"],
  [/\bmrd\b/gi, "MRD"],
  [/\brct\b/gi, "RCT"],
  [/\bidfs\b/gi, "IDFS"],
  [/\bdfs\b/gi, "DFS"],
  [/\befs\b/gi, "EFS"],
  [/\bpfs\b/gi, "PFS"],
  [/\borr\b/gi, "ORR"],
  [/\bos\b/gi, "OS"],
  [/\bio\b/gi, "IO"],
  [/\bcrt\b/gi, "CRT"],
  [/\bsabr\b/gi, "SABR"],
  [/\bsbrt\b/gi, "SBRT"],
  [/\bild\b/gi, "ILD"],
  [/\bcpg\b/gi, "CPG"],
  [/\brt\b/gi, "RT"],
  [/\bpi\b/gi, "PI"],
  [/\bng122\b/gi, "NG122"],
  [/\bt[\s-]*dm1\b/gi, "T-DM1"],
  [/\bt[\s-]*dxd\b/gi, "T-DXd"],
  [/\bypn[\s-]+positive\b/gi, "ypN+"],
  [/\bypn[\s-]*0\b/gi, "ypN0"],
  [/\b(iia|iib|iiia|iiib|iiic|iv|iii|ii)\b/gi, m => m.toUpperCase()],
];

export function formatClinicalLabel(raw: string, capitalize = true): string {
  let out = humanize(raw, capitalize);
  for (const [re, rep] of CLINICAL_PHRASES) {
    out = typeof rep === "function" ? out.replace(re, rep) : out.replace(re, rep);
  }
  return out;
}

export function formatClaimCiteLabel(claimId: string): string {
  const stripped = claimId.replace(/^(?:mm|her2|tnbc|prostate|nsclc|sclc|crc|rcc|hcc|dlbcl|cll|aml|report)-/i, "");
  return clip(formatClinicalLabel(stripped || claimId, true), 56);
}

function clip(s: string, max: number): string {
  const clean = s.replace(/\s+/g, " ").trim();
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
}

function shortOptionTitle(label: string): string {
  const clean = label.replace(/\s*\([^)]*\)\s*$/g, "").trim();
  return clip(clean || label, 52);
}

function normalizeBranches(raw: Json | undefined): Record<string, string | string[]>[] {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .map(item => {
      const obj = object(item);
      const out: Record<string, string | string[]> = {};
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === "string") out[k] = v;
        else if (Array.isArray(v)) out[k] = v.map(x => text(x)).filter(Boolean);
      }
      return out;
    })
    .filter(b => Object.keys(b).length > 0);
}

function formatApplicabilityDimension(dim: string): string {
  const known = DOUBT_DIMENSION_LABELS[dim];
  if (known) return known.charAt(0).toUpperCase() + known.slice(1);
  return formatClinicalLabel(dim);
}

function describeBranch(b: Record<string, string | string[]>): string {
  const dims = Object.entries(b)
    .filter(([k]) => k !== "cancer")
    .map(
      ([k, v]) =>
        `${formatApplicabilityDimension(k)}: ${Array.isArray(v) ? v.map(x => formatClinicalLabel(x, false)).join(", ") : formatClinicalLabel(v, false)}`,
    );
  if (dims.length > 0) return dims.join(" · ");
  const cancer = b.cancer;
  if (typeof cancer === "string" && cancer.trim()) return formatClinicalLabel(cancer);
  if (Array.isArray(cancer) && cancer.length > 0) {
    return cancer.map(x => formatClinicalLabel(x, false)).join(", ");
  }
  return "";
}

const RAW_APPLICABILITY_CODE_RE = /[a-zA-Z0-9_-]+=[a-zA-Z0-9_-]+|[a-z0-9-]+\|[a-z0-9-]+/;
const RAW_APPLICABILITY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;

/**
 * Detects raw internal rule strings (e.g. `breast-cancer; receptorStatus=her2-positive; ...`
 * or bare kebab-case slugs like `breast-cancer`) that must never be shown verbatim to patients.
 */
export function isRawApplicabilityCode(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (RAW_APPLICABILITY_CODE_RE.test(trimmed)) return true;
  if (RAW_APPLICABILITY_SLUG_RE.test(trimmed)) return true;
  return false;
}

/**
 * Returns plain-language applicability lines for an option card, used identically by both the
 * single option card drill-down and the side-by-side comparison view (screen & print).
 * Prefers clean human-written `appliesTo` lines when none contain raw internal rule syntax;
 * otherwise formats `card.branches` into plain clinical language and omits any unformattable
 * raw rule string.
 */
export function formatCardApplicability(
  card: Pick<DecisionCardRow, "appliesTo" | "branches">,
): string[] {
  const rawAppliesTo = (card.appliesTo ?? []).map(s => s.trim()).filter(Boolean);
  if (rawAppliesTo.length > 0 && rawAppliesTo.every(line => !isRawApplicabilityCode(line))) {
    return [...new Set(rawAppliesTo)];
  }
  const fromBranches = (card.branches ?? [])
    .map(describeBranch)
    .map(s => s.trim())
    .filter(s => Boolean(s) && !RAW_APPLICABILITY_CODE_RE.test(s));
  if (fromBranches.length > 0) {
    return [...new Set(fromBranches)];
  }
  return [...new Set(rawAppliesTo.filter(line => !isRawApplicabilityCode(line)))];
}

function deriveDistinguishingQuestions(
  situation: Record<string, string | string[]>,
  cards: DecisionCardRow[],
): DecisionSituationQuestion[] {
  const dimValues = new Map<string, Set<string>>();
  for (const card of cards) {
    for (const b of card.branches) {
      for (const [dim, val] of Object.entries(b)) {
        if (dim === "cancer" || !Array.isArray(val)) continue;
        const base = situation[dim];
        const sameAsBase =
          Array.isArray(base) && base.length === val.length && val.every(x => base.includes(x));
        if (sameAsBase) continue;
        let set = dimValues.get(dim);
        if (!set) {
          set = new Set();
          dimValues.set(dim, set);
        }
        for (const v of val) set.add(v);
      }
    }
  }

  // Pick up to 3 most discriminative dimensions (those with 2–5 distinct values that actually partition the cards).
  const scored: { dim: string; values: string[]; spread: number }[] = [];
  for (const [dim, set] of dimValues) {
    const values = [...set];
    if (values.length < 2 || values.length > 6) continue;
    const mentioning = cards.filter(c => c.branches.some(b => Array.isArray(b[dim]))).length;
    if (mentioning < 2) continue;
    scored.push({ dim, values, spread: mentioning });
  }
  scored.sort((a, b) => b.spread - a.spread || a.values.length - b.values.length);

  return scored.slice(0, 3).map(({ dim, values }) => ({
    id: dim,
    label: formatClinicalLabel(dim),
    options: values.map(v => ({
      value: v,
      label: formatClinicalLabel(v),
      set: { [dim]: [v] },
    })),
  }));
}

function buildDefaultCancerParents(): ReadonlyMap<string, string> {
  const map = new Map<string, string>();
  for (const [parent, children] of Object.entries(FACET_CANCER_CHILDREN)) {
    for (const child of children.split(/\s+/)) {
      if (child) map.set(child, parent);
    }
  }
  return map;
}

const DEFAULT_CANCER_PARENTS = buildDefaultCancerParents();

function hasCancerAncestor(
  id: string,
  ancestor: string,
  overrideParents?: Record<string, string>,
): boolean {
  if (!id || !ancestor || id === ancestor) return false;
  const seen = new Set<string>([id]);
  let cur = overrideParents?.[id] ?? DEFAULT_CANCER_PARENTS.get(id);
  while (cur && !seen.has(cur)) {
    if (cur === ancestor) return true;
    seen.add(cur);
    cur = overrideParents?.[cur] ?? DEFAULT_CANCER_PARENTS.get(cur);
  }
  return false;
}

/**
 * Evaluate whether a compiled option card matches the reader's active situation filter answers.
 * Returns `"applies"`, `"undetermined"` (open/not contradicted), or `"ineligible"` (contradicted).
 */
export function evaluateCardAgainstFilters(
  card: DecisionCardRow,
  questions: DecisionSituationQuestion[],
  answers: Record<string, string>,
  reportSituation?: Record<string, string | string[]>,
  cancerParents?: Record<string, string>,
): "applies" | "undetermined" | "ineligible" {
  const activeDims: Record<string, string[]> = {};
  let answeredCancer: string | undefined;
  let hasAny = false;
  const questionCancers = new Set<string>();
  for (const q of questions) {
    for (const opt of q.options) {
      if (opt.cancer) questionCancers.add(opt.cancer);
    }
    const val = answers[q.id];
    if (!val || val === q.unknownValue) continue;
    const opt = q.options.find(o => o.value === val);
    if (!opt) continue;
    if (opt.cancer) {
      answeredCancer = opt.cancer;
      hasAny = true;
    }
    if (opt.set) {
      for (const [dim, vals] of Object.entries(opt.set)) {
        activeDims[dim] = vals;
        hasAny = true;
      }
    }
  }
  if (!hasAny || !card.branches.length) return "applies";

  const reportCancer =
    typeof reportSituation?.cancer === "string" && reportSituation.cancer.trim()
      ? reportSituation.cancer.trim()
      : undefined;
  const patientCancer = answeredCancer ?? reportCancer;

  let matchedAnyBranch = false;
  let exactMatch = false;
  for (const branch of card.branches) {
    let contradicted = false;
    let open = false;
    const branchCancer =
      typeof branch.cancer === "string" && branch.cancer.trim()
        ? branch.cancer.trim()
        : undefined;
    if (branchCancer) {
      if (patientCancer) {
        if (patientCancer !== branchCancer) {
          if (hasCancerAncestor(patientCancer, branchCancer, cancerParents)) {
            // Patient cancer is a subtype of the branch cancer: branch applies.
          } else if (hasCancerAncestor(branchCancer, patientCancer, cancerParents)) {
            // Branch requires a subtype of the patient's broader cancer: undetermined unless contradicted below.
            open = true;
          } else {
            contradicted = true;
          }
        }
      } else if (
        questionCancers.size > 0 &&
        (questionCancers.has(branchCancer) ||
          [...questionCancers].some(qc => hasCancerAncestor(branchCancer, qc, cancerParents)))
      ) {
        open = true;
      }
    }
    if (!contradicted) {
      for (const [dim, allowed] of Object.entries(branch)) {
        if (dim === "cancer" || !Array.isArray(allowed)) continue;
        const chosen = activeDims[dim];
        if (!chosen) {
          open = true;
          continue;
        }
        if (!chosen.some(v => allowed.includes(v))) {
          contradicted = true;
          break;
        }
        if (!chosen.every(v => allowed.includes(v))) open = true;
      }
    }
    if (!contradicted) {
      matchedAnyBranch = true;
      if (!open) exactMatch = true;
    }
  }
  if (exactMatch) return "applies";
  return matchedAnyBranch ? "undetermined" : "ineligible";
}

const DOUBT_DIMENSION_LABELS: Record<string, string> = {
  adjuvantImmunotherapy: "adjuvant immunotherapy",
  axillaryNodes: "axillary lymph nodes",
  baselineNodalStatus: "baseline nodal status",
  boneSarcomaSetting: "bone sarcoma setting",
  childPugh: "Child-Pugh liver function",
  clinicalStage: "clinical stage",
  cllLine: "CLL treatment line",
  cllPriorTargeted: "prior targeted therapy",
  cupCourse: "disease course",
  gallbladderT: "gallbladder tumour stage",
  gtnSetting: "gestational trophoblastic neoplasia risk group",
  hccGiBleeding: "GI bleeding history",
  hccSetting: "HCC treatment setting",
  hccVarices: "esophageal varices status",
  mesoCheckpointHistory: "prior checkpoint therapy",
  neoadjuvantHer2Therapy: "neoadjuvant HER2 therapy",
  neoadjuvantImmunotherapy: "neoadjuvant immunotherapy",
  osteosarcomaMtpGroup: "osteosarcoma treatment group",
  penileSetting: "penile cancer setting",
  performanceStatus: "performance status",
  phase: "treatment phase",
  residualNodes: "residual lymph nodes",
  thymicHistology: "thymic tumour histology",
  varicesBleedingRisk: "variceal bleeding risk",
};

const QUANTITY_LABELS: Record<string, string> = {
  age: "age",
  ageYears: "age",
  ecogScore: "ECOG performance status",
  karnofsky: "Karnofsky performance status",
  whoPerformanceStatus: "WHO performance status",
};

const KNOWN_TRIAL_LABELS: Record<string, string> = {
  aphinity: "APHINITY",
  alex: "ALEX",
  crown: "CROWN",
  flaura: "FLAURA",
  flaura2: "FLAURA2",
  katherine: "KATHERINE",
  mariposa: "MARIPOSA",
  olympia: "OlympiA",
  "checkmate-9la": "CheckMate 9LA",
  "checkmate-227": "CheckMate 227",
  "destiny-breast05": "DESTINY-Breast05",
  himalaya: "HIMALAYA",
  imbrave150: "IMbrave150",
  "keynote-024": "KEYNOTE-024",
  "keynote-024-189": "KEYNOTE-024 / KEYNOTE-189",
  "keynote-189": "KEYNOTE-189",
  "keynote-407": "KEYNOTE-407",
  reflect: "REFLECT",
};

const PERFORMANCE_STATUS_TO_ECOG: Record<string, readonly [number, number]> = {
  "0-1": [0, 1],
  "2": [2, 2],
  "3-4": [3, 4],
};

function formatTrialLabel(trialId: string): string {
  const known = KNOWN_TRIAL_LABELS[trialId];
  if (known) return known;
  if (/^nct\d+$/i.test(trialId)) return trialId.toUpperCase();
  if (/^[a-z]+$/.test(trialId) && trialId.length <= 12) return trialId.toUpperCase();
  return trialId
    .split("-")
    .map(w => (/^(nct\d+|\d+|[ivx]+|\d+[a-z]+)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

function formatDoubtDimension(dim: string): string {
  return DOUBT_DIMENSION_LABELS[dim] ?? formatClinicalLabel(dim, false);
}

function formatQuantityLabel(quantity: string): string {
  return QUANTITY_LABELS[quantity] ?? formatClinicalLabel(quantity, false);
}

function formatDoubtValues(values: readonly string[]): string {
  const items = values.map(v => formatClinicalLabel(v, false));
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} or ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}

type NumericFact = { min?: number; max?: number };
type ClientFacts = {
  dimensions: Record<string, string[]>;
  numbers: Record<string, NumericFact>;
  findings: Record<string, string[]>;
  treatments: Record<string, string[]>;
  reach?: Partial<Record<string, string>>;
};

function normalizeClientSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
}

function clientTreatmentKey(agentOrClass: string, settings?: readonly string[]): string {
  return JSON.stringify([normalizeClientSlug(agentOrClass), settings?.slice().sort()]);
}

const CLIENT_DIMENSION_FINDINGS: readonly { dimension: string; values: readonly string[]; findings: readonly string[] }[] = [
  { dimension: "priorIld", values: ["history-of-ild"], findings: ["pre-existing-ild"] },
  { dimension: "immuneHistory", values: ["solid-organ-transplant"], findings: ["solid-organ-transplant-recipient"] },
  { dimension: "ksGraft", values: ["kidney", "liver", "lung", "other-organ"], findings: ["solid-organ-transplant-recipient"] },
  { dimension: "pregnancyStatus", values: ["pregnant"], findings: ["pregnant", "pregnancy"] },
  { dimension: "clinicalStage", values: ["IV"], findings: ["stage-iv-disease"] },
  { dimension: "thymicHistology", values: ["thymoma"], findings: ["thymoma"] },
];

function buildClientFacts(
  questions: DecisionSituationQuestion[],
  answers: Record<string, string>,
  reportSituation?: Record<string, string | string[]>,
): ClientFacts {
  const dimensions: Record<string, string[]> = {};
  if (reportSituation) {
    for (const [dim, val] of Object.entries(reportSituation)) {
      if (dim === "cancer") continue;
      if (Array.isArray(val) && val.length > 0) dimensions[dim] = [...val];
      else if (typeof val === "string" && val) dimensions[dim] = [val];
    }
  }
  for (const q of questions) {
    const val = answers[q.id];
    if (!val || val === q.unknownValue) continue;
    const opt = q.options.find(o => o.value === val);
    if (!opt?.set) continue;
    for (const [dim, vals] of Object.entries(opt.set)) {
      if (vals.length > 0) dimensions[dim] = [...vals];
    }
  }

  const numbers: Record<string, NumericFact> = {};
  if (dimensions.performanceStatus?.length) {
    const intervals = dimensions.performanceStatus
      .map(v => PERFORMANCE_STATUS_TO_ECOG[v])
      .filter((r): r is readonly [number, number] => r !== undefined);
    if (intervals.length === dimensions.performanceStatus.length && intervals.length > 0) {
      const min = Math.min(...intervals.map(r => r[0]));
      const max = Math.max(...intervals.map(r => r[1]));
      numbers[JSON.stringify(["ecogScore", "score"])] = { min, max };
      numbers[JSON.stringify(["whoPerformanceStatus", "score"])] = { min, max };
    }
  }

  if (dimensions.ageBand?.length === 1) {
    if (dimensions.ageBand[0] === "70-or-older") {
      numbers[JSON.stringify(["ageYears", "years"])] = { min: 70 };
      numbers[JSON.stringify(["age", "years"])] = { min: 70 };
    } else if (dimensions.ageBand[0] === "under-70") {
      numbers[JSON.stringify(["ageYears", "years"])] = { max: 69 };
      numbers[JSON.stringify(["age", "years"])] = { max: 69 };
    }
  }

  const findings: Record<string, string[]> = {};
  for (const e of CLIENT_DIMENSION_FINDINGS) {
    const stated = dimensions[e.dimension];
    if (stated?.length && stated.every(v => e.values.includes(v))) {
      for (const f of e.findings) findings[f] ??= ["yes"];
    }
  }

  const treatments: Record<string, string[]> = {};
  if (dimensions.neoadjuvantPlatinum?.length === 1) {
    if (dimensions.neoadjuvantPlatinum[0] === "given") {
      treatments[clientTreatmentKey("platinum", ["prior", "neoadjuvant"])] = ["yes"];
    } else if (dimensions.neoadjuvantPlatinum[0] === "not-given") {
      treatments[clientTreatmentKey("platinum", ["prior", "neoadjuvant"])] = ["no"];
    }
  }
  const concurrentAgent = dimensions.concurrentSystemicRt?.length === 1 ? dimensions.concurrentSystemicRt[0] : undefined;
  if (concurrentAgent && concurrentAgent !== "none") {
    treatments[clientTreatmentKey(concurrentAgent, ["concurrent"])] = ["yes"];
    treatments[clientTreatmentKey("radiotherapy", ["concurrent"])] = ["yes"];
  }
  if (dimensions.cyp3a4Comedication?.length === 1 && dimensions.cyp3a4Comedication[0] === "strong-inducer") {
    treatments[clientTreatmentKey("strong or moderate cyp3a4 inducers", ["concurrent"])] = ["yes"];
  }

  // Post-neoadjuvant `residualNodes` (ypN0 / ypN+) is intentionally not collapsed into primary-surgery
  // `axillaryNodes`: a baseline node-positive tumor clearing to ypN0 is not node-negative at diagnosis.

  return { dimensions, numbers, findings, treatments };
}

type ScopeVerdict = "met" | "not-met" | "unknown";
type ScopeEval = { verdict: ScopeVerdict; atoms: DoubtScopeAtom[] };

function compareNumericAtom(
  bounds: { min?: number; max?: number; minExclusive?: boolean; maxExclusive?: boolean },
  fact: NumericFact | undefined,
): ScopeVerdict {
  if (!fact || (fact.min === undefined && fact.max === undefined)) return "unknown";
  const below = (x: number) =>
    bounds.min !== undefined && (x < bounds.min || (x === bounds.min && Boolean(bounds.minExclusive)));
  const above = (x: number) =>
    bounds.max !== undefined && (x > bounds.max || (x === bounds.max && Boolean(bounds.maxExclusive)));
  const lo = fact.min ?? -Infinity;
  const hi = fact.max ?? Infinity;
  return below(hi) || above(lo) ? "not-met" : below(lo) || above(hi) ? "unknown" : "met";
}

function evaluateScopeCriterion(c: DoubtScopeCriterion, facts: ClientFacts): ScopeEval {
  if ("atom" in c) {
    if (c.atom === "text") return { verdict: "unknown", atoms: [] };
    if (c.atom === "dimension") {
      const vals = facts.dimensions[c.dimension];
      if (!vals?.length) return { verdict: "unknown", atoms: [] };
      const matches = vals.filter(v => c.values.includes(v));
      if (!matches.length) return { verdict: "not-met", atoms: [c] };
      if (matches.length === vals.length) return { verdict: "met", atoms: [c] };
      return { verdict: "unknown", atoms: [] };
    }
    if (c.atom === "number") {
      const fact = facts.numbers[JSON.stringify([c.quantity, c.unit])];
      const verdict = compareNumericAtom(c, fact);
      return verdict === "unknown" ? { verdict: "unknown", atoms: [] } : { verdict, atoms: [c] };
    }
    if (c.atom === "finding") {
      const vals = facts.findings[normalizeClientSlug(c.finding)];
      if (!vals?.length) return { verdict: "unknown", atoms: [] };
      const matches = vals.filter(v => c.values.includes(v));
      if (!matches.length) return { verdict: "not-met", atoms: [c] };
      if (matches.length === vals.length) return { verdict: "met", atoms: [c] };
      return { verdict: "unknown", atoms: [] };
    }
    if (c.atom === "treatment" && !c.count && !c.outcome && !c.combinedWith && !c.window) {
      const vals = facts.treatments[clientTreatmentKey(c.agentOrClass, c.settings)];
      if (!vals?.length) return { verdict: "unknown", atoms: [] };
      const matches = vals.filter(v => v === "yes");
      if (!matches.length) return { verdict: "not-met", atoms: [c] };
      if (matches.length === vals.length) return { verdict: "met", atoms: [c] };
      return { verdict: "unknown", atoms: [] };
    }
    return { verdict: "unknown", atoms: [] };
  }
  if ("not" in c) {
    const r = evaluateScopeCriterion(c.not, facts);
    return {
      verdict: r.verdict === "unknown" ? "unknown" : r.verdict === "met" ? "not-met" : "met",
      atoms: r.atoms,
    };
  }
  const children = "all" in c ? c.all : "any" in c ? c.any : [c.unless.rule, c.unless.except];
  const parts = children.map(child => evaluateScopeCriterion(child, facts));
  const decisive = parts.find(p => p.verdict === ("all" in c ? "not-met" : "met"));
  if (decisive) return decisive;
  if (parts.some(p => p.verdict === "unknown")) return { verdict: "unknown", atoms: [] };
  return {
    verdict: "all" in c ? "met" : "not-met",
    atoms: parts.flatMap(p => p.atoms),
  };
}

function evaluateDoubtScopeRule(rule: DoubtScopeRule, facts: ClientFacts): ScopeEval {
  if (rule.statedAs === "permitted") return { verdict: "unknown", atoms: [] };
  if (rule.trust !== "checked" || rule.lost.length > 0) return { verdict: "unknown", atoms: [] };
  if (rule.reach.kind !== "all" && facts.reach?.[rule.reach.kind] !== rule.reach.text) {
    return { verdict: "unknown", atoms: [] };
  }
  return evaluateScopeCriterion(rule.criterion, facts);
}

function formatNumericRangeText(
  bounds: { min?: number; max?: number; minExclusive?: boolean; maxExclusive?: boolean },
  unit: string,
): string {
  const unitSuffix = unit && unit !== "score" ? ` ${unit}` : "";
  if (bounds.min !== undefined && bounds.max !== undefined) {
    if (bounds.min === bounds.max) return `${bounds.min}${unitSuffix}`;
    if (bounds.minExclusive && bounds.maxExclusive) {
      return `above ${bounds.min} to below ${bounds.max}${unitSuffix}`;
    }
    if (bounds.minExclusive) {
      return `above ${bounds.min} up to ${bounds.max}${unitSuffix}`;
    }
    if (bounds.maxExclusive) {
      return `${bounds.min} to below ${bounds.max}${unitSuffix}`;
    }
    return `${bounds.min} to ${bounds.max}${unitSuffix}`;
  }
  if (bounds.min !== undefined) {
    return `${bounds.minExclusive ? "above" : "at least"} ${bounds.min}${unitSuffix}`;
  }
  if (bounds.max !== undefined) {
    return `${bounds.maxExclusive ? "below" : "at most"} ${bounds.max}${unitSuffix}`;
  }
  return "";
}

function formatNumericFactText(fact: NumericFact, unit: string): string {
  const unitSuffix = unit && unit !== "score" ? ` ${unit}` : "";
  if (fact.min !== undefined && fact.max !== undefined) {
    return fact.min === fact.max ? `${fact.min}${unitSuffix}` : `${fact.min} to ${fact.max}${unitSuffix}`;
  }
  if (fact.min !== undefined) return `at least ${fact.min}${unitSuffix}`;
  if (fact.max !== undefined) return `at most ${fact.max}${unitSuffix}`;
  return "";
}

function formatSetAsideExplanation(atoms: readonly DoubtScopeAtom[], facts: ClientFacts): string {
  const parts: string[] = [];
  for (const atom of atoms) {
    if (atom.atom !== "dimension") continue;
    const vals = facts.dimensions[atom.dimension];
    if (!vals?.length) continue;
    const dim = formatDoubtDimension(atom.dimension);
    const stated = formatDoubtValues(vals);
    const overlaps = vals.some(v => atom.values.includes(v));
    if (overlaps) {
      parts.push(`Set aside when ${dim} is ${stated}.`);
    } else {
      parts.push(`Applies when ${dim} is ${formatDoubtValues(atom.values)}; the stated situation is ${stated}.`);
    }
  }
  if (parts.length > 0) return [...new Set(parts)].join(" ");
  return "Set aside because the stated situation falls outside the scope of this concern.";
}

function formatTrialCaveatExplanation(
  rule: DoubtScopeRule,
  atoms: readonly DoubtScopeAtom[],
  facts: ClientFacts,
): string {
  const parts: string[] = [];
  const hasPrimaryNodeNegWitness = atoms.some(
    a => a.atom === "dimension" && a.dimension === "axillaryNodes" && a.values.length === 1 && a.values[0] === "none",
  );
  // As in describeTrialCaveatReason (src/lib/reasoning/trial-eligibility.ts): a matched atom was ruled out by the trial,
  // an unmatched one was required, or is the exception to a matched exclusion. `statedAs` alone cannot decide this.
  const matched = (a: DoubtScopeAtom) => evaluateScopeCriterion(a, facts).verdict === "met";
  const failedException = rule.statedAs === "excluded" && atoms.some(matched);
  for (const atom of atoms) {
    if (atom.atom === "dimension") {
      const vals = facts.dimensions[atom.dimension];
      if (!vals?.length) continue;
      if (atom.dimension === "axillaryNodes" && atom.values.length === 1 && atom.values[0] === "none" && vals.includes("none")) {
        parts.push("Trial excluded node-negative disease; the stated situation is node-negative.");
        continue;
      }
      if (atom.dimension === "baselineNodalStatus" && atom.values.length === 1 && atom.values[0] === "cN0" && vals.includes("cN0")) {
        parts.push("Trial excluded node-negative disease at diagnosis; the stated baseline nodal status is cN0.");
        continue;
      }
      if (hasPrimaryNodeNegWitness && atom.dimension === "phase" && atom.values.includes("post-neoadjuvant") && !vals.includes("post-neoadjuvant")) {
        continue;
      }
      const dim = formatDoubtDimension(atom.dimension);
      const stated = formatDoubtValues(vals);
      const overlaps = vals.some(v => atom.values.includes(v));
      if (overlaps) {
        parts.push(`Trial excluded patients when ${dim} is ${stated}; the stated situation is ${stated}.`);
      } else if (failedException) {
        parts.push(`Trial made an exception when ${dim} is ${formatDoubtValues(atom.values)}; the stated situation is ${stated}.`);
      } else {
        parts.push(`Trial required ${dim} to be ${formatDoubtValues(atom.values)}; the stated situation is ${stated}.`);
      }
    } else if (atom.atom === "number") {
      const fact = facts.numbers[JSON.stringify([atom.quantity, atom.unit])];
      if (!fact) continue;
      const qty = formatQuantityLabel(atom.quantity);
      const range = formatNumericRangeText(atom, atom.unit);
      const stated = formatNumericFactText(fact, atom.unit);
      if (range && stated) {
        const verb = matched(atom) ? "excluded" : failedException ? "made an exception for" : "required";
        parts.push(`Trial ${verb} ${qty} ${range}; the stated situation is ${stated}.`);
      }
    }
  }
  if (parts.length > 0) return [...new Set(parts)].join(" ");
  return "The stated clinical situation falls outside a checked entry criterion for this trial.";
}

/**
 * Q3 doubt-scope evaluation for a decision card under the active situation filters.
 * A doubt moves from `openDefeaters` to `setAsideDoubts` ONLY when its `appliesWhen` rule has
 * `trust === "checked"`, empty `lost`, and positively evaluates to `"not-met"` against checked facts.
 */
export function evaluateCardDoubts(
  card: DecisionCardRow,
  questions: DecisionSituationQuestion[],
  answers: Record<string, string>,
  reportSituation?: Record<string, string | string[]>,
): { openDefeaters: DecisionCardRow["openDefeaters"]; setAsideDoubts: SetAsideDoubtRow[] } {
  const facts = buildClientFacts(questions, answers, reportSituation);

  const setAsideById = new Map<string, SetAsideDoubtRow>();
  for (const d of card.setAsideDoubts ?? []) {
    setAsideById.set(d.id, d);
  }

  const openDefeaters: DecisionCardRow["openDefeaters"] = [];
  for (const d of card.openDefeaters) {
    if (setAsideById.has(d.id)) continue;
    if (d.appliesWhen) {
      const res = evaluateDoubtScopeRule(d.appliesWhen, facts);
      if (res.verdict === "not-met") {
        setAsideById.set(d.id, {
          id: d.id,
          kind: d.kind,
          statement: d.statement,
          ruleId: d.appliesWhen.id,
          reason: formatSetAsideExplanation(res.atoms, facts),
          witness: { ruleIds: [d.appliesWhen.id], atoms: res.atoms },
          source: d.appliesWhen.source,
        });
        continue;
      }
    }
    openDefeaters.push(d);
  }

  return { openDefeaters, setAsideDoubts: [...setAsideById.values()] };
}

/**
 * Q2 trial entry-rule caveat evaluation for a decision card under the active situation filters.
 * Only `checked` rules with empty `lost`, `statedAs !== "permitted"`, and matching `reach` may fire
 * when positively `"not-met"`. Caveats are strictly advisory and never remove the option.
 */
export function evaluateCardTrialCaveats(
  card: DecisionCardRow,
  questions: DecisionSituationQuestion[],
  answers: Record<string, string>,
  reportSituation?: Record<string, string | string[]>,
): TrialCaveatRow[] {
  const facts = buildClientFacts(questions, answers, reportSituation);
  const byRuleId = new Map<string, TrialCaveatRow>();

  for (const existing of card.trialCaveats ?? []) {
    if (existing.trust === "checked" && existing.statedAs !== "permitted") {
      byRuleId.set(existing.ruleId, existing);
    }
  }

  for (const rule of card.trialRules ?? []) {
    if (byRuleId.has(rule.id)) continue;
    const res = evaluateDoubtScopeRule(rule, facts);
    if (res.verdict === "not-met") {
      const trialId = rule.subject.id;
      byRuleId.set(rule.id, {
        ruleId: rule.id,
        trialId,
        trialLabel: formatTrialLabel(trialId),
        statedAs: rule.statedAs,
        trust: rule.trust,
        reason: formatTrialCaveatExplanation(rule, res.atoms, facts),
        atoms: res.atoms,
        missing: [],
        source: rule.source,
      });
    }
  }

  return [...byRuleId.values()];
}

export type CardIneligibilityReason = {
  kind: "situation-mismatch" | "trial-entry-rule";
  reason: string;
  trialLabel?: string;
  quote?: string;
};

/**
 * Explain why an option card was ruled out (`ineligible`) under the active situation filters,
 * surfacing the minimum set of contradicting situation dimensions plus any failing checked trial caveats.
 */
export function explainCardIneligibility(
  card: DecisionCardRow,
  questions: DecisionSituationQuestion[],
  answers: Record<string, string>,
  reportSituation?: Record<string, string | string[]>,
  cancerParents?: Record<string, string>,
): CardIneligibilityReason[] {
  const activeDims: Record<string, string[]> = {};
  let answeredCancer: string | undefined;
  for (const q of questions) {
    const val = answers[q.id];
    if (!val || val === q.unknownValue) continue;
    const opt = q.options.find(o => o.value === val);
    if (!opt) continue;
    if (opt.cancer) answeredCancer = opt.cancer;
    if (opt.set) {
      for (const [dim, vals] of Object.entries(opt.set)) {
        activeDims[dim] = vals;
      }
    }
  }

  const reportCancer =
    typeof reportSituation?.cancer === "string" && reportSituation.cancer.trim()
      ? reportSituation.cancer.trim()
      : undefined;
  const patientCancer = answeredCancer ?? reportCancer;

  let bestMismatches: Array<{ dim: string; allowed: string[]; chosen: string[] }> | null = null;
  for (const branch of card.branches) {
    const mismatches: Array<{ dim: string; allowed: string[]; chosen: string[] }> = [];
    const branchCancer =
      typeof branch.cancer === "string" && branch.cancer.trim()
        ? branch.cancer.trim()
        : undefined;
    if (
      patientCancer &&
      branchCancer &&
      patientCancer !== branchCancer &&
      !hasCancerAncestor(patientCancer, branchCancer, cancerParents) &&
      !hasCancerAncestor(branchCancer, patientCancer, cancerParents)
    ) {
      mismatches.push({ dim: "cancer", allowed: [branchCancer], chosen: [patientCancer] });
    }
    for (const [dim, allowed] of Object.entries(branch)) {
      if (dim === "cancer" || !Array.isArray(allowed)) continue;
      const chosen = activeDims[dim];
      if (!chosen?.length) continue;
      if (!chosen.some(v => allowed.includes(v))) {
        mismatches.push({ dim, allowed, chosen });
      }
    }
    if (mismatches.length === 0) return [];
    if (!bestMismatches || mismatches.length < bestMismatches.length) {
      bestMismatches = mismatches;
    }
  }

  const reasons: CardIneligibilityReason[] = [];
  for (const m of bestMismatches ?? []) {
    const dimLabel = formatDoubtDimension(m.dim);
    reasons.push({
      kind: "situation-mismatch",
      reason: `Option requires ${dimLabel} to be ${formatDoubtValues(m.allowed)}; the stated situation is ${formatDoubtValues(m.chosen)}.`,
    });
  }

  for (const caveat of evaluateCardTrialCaveats(card, questions, answers, reportSituation)) {
    reasons.push({
      kind: "trial-entry-rule",
      reason: caveat.reason,
      trialLabel: caveat.trialLabel,
      ...("quote" in caveat.source ? { quote: caveat.source.quote } : {}),
    });
  }

  return reasons;
}

export const OPTION_EXCLUSIONS_HEADING = "Would this trial have included you?";
export const OPTION_EXCLUSIONS_NOTE =
  "This is who the trial studied. It does not decide whether the treatment is right for you.";
export const MAX_OPTION_DECIDING_EXCLUSIONS = 5;

export type OptionExclusionItem = {
  ruleId: string;
  trialId: string;
  trialLabel: string;
  /** Exact verbatim source sentence from the checked registry/paper rule (never modified). */
  quote: string;
  reachLabel?: string;
  source: DoubtScopeSource;
};

export type OptionExclusionsSummary = {
  items: OptionExclusionItem[];
  totalCheckedExclusions: number;
};

const BOILERPLATE_EXCLUSION_RE =
  /\b(?:currently participating in|interventional clinical (?:study|trial)|investigational (?:compound|agent|drug|device|product)|hypersensitivity to|live vaccine|informed consent|unable to comply|willing to comply)\b/i;

function hasStructuredClinicalAtom(criterion: DoubtScopeCriterion): boolean {
  if ("atom" in criterion) {
    return criterion.atom === "treatment" || criterion.atom === "number" || criterion.atom === "dimension";
  }
  if ("not" in criterion) return hasStructuredClinicalAtom(criterion.not);
  if ("all" in criterion) return criterion.all.some(hasStructuredClinicalAtom);
  if ("any" in criterion) return criterion.any.some(hasStructuredClinicalAtom);
  return hasStructuredClinicalAtom(criterion.unless.rule) || hasStructuredClinicalAtom(criterion.unless.except);
}

/**
 * Selects up to 5 deciding trial exclusions for an option card strictly from `checked` rules.
 * Non-checked rules (`quoted`, `inferred`, `rejected`), rules with non-empty `lost`, non-exclusion
 * rules (`required`, `permitted`), and rules lacking a verbatim source quote are strictly excluded.
 * Source sentences are preserved character-for-character verbatim.
 */
export function selectCardDecidingExclusions(
  card: DecisionCardRow,
  maxItems: number = MAX_OPTION_DECIDING_EXCLUSIONS,
): OptionExclusionsSummary {
  const seenRuleIds = new Set<string>();
  const seenQuotes = new Set<string>();
  const candidates: Array<{ item: OptionExclusionItem; score: number; index: number }> = [];

  for (const [index, rule] of (card.trialRules ?? []).entries()) {
    if (rule.trust !== "checked") continue;
    if (rule.lost && rule.lost.length > 0) continue;
    if (rule.statedAs !== "excluded") continue;
    if (!("quote" in rule.source) || typeof rule.source.quote !== "string" || !rule.source.quote.trim()) {
      continue;
    }
    if (seenRuleIds.has(rule.id) || seenQuotes.has(rule.source.quote)) continue;
    seenRuleIds.add(rule.id);
    seenQuotes.add(rule.source.quote);

    let score = 0;
    if (rule.reach.kind !== "all") score += 20;
    if (BOILERPLATE_EXCLUSION_RE.test(rule.source.quote)) score += 10;
    if (hasStructuredClinicalAtom(rule.criterion)) score -= 2;

    const trialId = rule.subject.id;
    candidates.push({
      score,
      index,
      item: {
        ruleId: rule.id,
        trialId,
        trialLabel: formatTrialLabel(trialId),
        quote: rule.source.quote,
        ...(rule.reach.kind !== "all" ? { reachLabel: rule.reach.text } : {}),
        source: rule.source,
      },
    });
  }

  candidates.sort((a, b) => a.score - b.score || a.index - b.index);
  const limit = Math.max(0, Math.min(maxItems, MAX_OPTION_DECIDING_EXCLUSIONS));

  return {
    items: candidates.slice(0, limit).map(c => c.item),
    totalCheckedExclusions: candidates.length,
  };
}

const CLIENT_TOLERABILITY_RANK: Record<TolerabilityStanding, number> = {
  "elevated-patient-risk": 0,
  "severe-organ-risk": 1,
  "burden-limiting": 2,
  manageable: 3,
  favorable: 4,
  unmeasured: 5,
};

const CLIENT_PRICED_IN_RANK: Record<TolerabilityPricedInBenefit, number> = {
  "not-priced-patient-risk": 0,
  "not-priced-late-or-fatal-vs-surrogate": 1,
  "not-priced-per-protocol": 2,
  "priced-in-itt": 3,
  "not-applicable": 4,
};

function clientStandingForCategory(
  category: SafetyProfileCategory,
): Exclude<TolerabilityStanding, "elevated-patient-risk" | "unmeasured"> {
  switch (category) {
    case "favorable-comparable":
      return "favorable";
    case "uncomfortable-manageable":
      return "manageable";
    case "burden-limiting":
      return "burden-limiting";
    case "severe-organ-risk":
      return "severe-organ-risk";
  }
}

export const BENEFIT_VERDICT_LABELS: Record<BenefitVerdict, string> = {
  supported: "Supported",
  uncertain: "Uncertain",
  contested: "Contested",
  "not-supported": "Not supported",
  undetermined: "Undetermined",
  ineligible: "Not applicable",
};

/**
 * Mandatory disclosure on any Explorer UI surface displaying Release 1 outcome-split ratings.
 * No clinician has reviewed these automated ratings.
 */
export const CLINICIAN_REVIEW_NOTICE =
  "Not clinician-reviewed: These outcome-split certainty labels are generated automatically by OnCo's evidence rules and have not been reviewed by a clinician or oncologist.";

export const EVIDENCE_FOUNDATION_HEADING = "What this answer rests on";

export type FormattedEvidenceFoundation = {
  kind: "single-study" | "joint-studies" | "multi-study";
  /** Compact tag shown on the option list row (e.g. "Rests on one study · N = 524"). */
  rowTag: string;
  /** Primary headline badge inside the card detail box (e.g. "Rests on one study"). */
  headline: string;
  /** Study design, trial name, sample size (when known), and GRADE certainty grade. */
  studyMeta: string;
  /** Plain-language clarification so "one study" is never misread as "weak" or "avoid this treatment". */
  contextNote: string;
  /** Specific finding whose removal would change the verdict (or confirm multi-study resilience). */
  whatWouldChange: string;
};

const CERTAINTY_WORD: Record<string, string> = {
  high: "High certainty",
  moderate: "Moderate certainty",
  low: "Low certainty",
  "very-low": "Very low certainty",
};

/**
 * Formats leave-one-study-out evidence foundation metadata for a supported option card.
 * Always pairs "Rests on one study" with trial size (when known), certainty grade, and
 * explicit context so a single well-conducted trial is never misread as "avoid this treatment".
 */
export function formatEvidenceFoundation(card: DecisionCardRow): FormattedEvidenceFoundation | null {
  const f = card.evidenceFoundation;
  if (!f) return null;
  const p = f.primaryStudy;
  const certLabel = CERTAINTY_WORD[p.certainty] ?? CERTAINTY_WORD[card.tier] ?? "Graded evidence";
  const sizePart = p.sampleSize && p.sampleSize > 0 ? `N = ${p.sampleSize.toLocaleString("en-US")}` : null;
  const patientsPart = p.sampleSize && p.sampleSize > 0 ? `${p.sampleSize.toLocaleString("en-US")} patients` : null;

  if (f.kind === "single-study") {
    const studyType = p.randomized ? "randomised trial" : "study";
    const rowTag = sizePart ? `${f.label} · ${sizePart}` : f.label;
    const studyMetaParts = [
      `${p.studyLabel} (${studyType}${patientsPart ? `, ${patientsPart}` : ""})`,
      certLabel,
    ];
    const contextNote = p.randomized
      ? "One well-conducted randomised trial can provide solid evidence for a supported option — relying on one study does not make this option weak or unsafe. It means no second independent trial has yet confirmed the same result."
      : "This supported option currently rests on one study — relying on one study does not make this option weak or unsafe, but no second independent study has yet confirmed the same result.";
    return {
      kind: f.kind,
      rowTag,
      headline: f.label,
      studyMeta: studyMetaParts.join(" · "),
      contextNote,
      whatWouldChange: f.whatWouldChange,
    };
  }

  if (f.kind === "joint-studies") {
    const names = f.criticalStudies
      .map(s => (s.sampleSize ? `${s.studyLabel} (N = ${s.sampleSize.toLocaleString("en-US")})` : s.studyLabel))
      .join(" and ");
    return {
      kind: f.kind,
      rowTag: f.label,
      headline: f.label,
      studyMeta: `${names} · ${certLabel}`,
      contextNote:
        "This supported option relies on both studies together — relying on both studies does not make this option weak or unsafe, but losing either study would change the verdict.",
      whatWouldChange: f.whatWouldChange,
    };
  }

  const names = f.studies
    .map(s => (s.sampleSize ? `${s.studyLabel} (N = ${s.sampleSize.toLocaleString("en-US")})` : s.studyLabel))
    .join(", ");
  return {
    kind: f.kind,
    rowTag: `${f.studyCount} independent studies`,
    headline: f.label,
    studyMeta: `${names} · ${certLabel}`,
    contextNote: "Multiple independent studies back this supported option.",
    whatWouldChange: f.whatWouldChange,
  };
}

export const TOLERABILITY_STANDING_LABELS: Record<TolerabilityStanding, string> = {
  "elevated-patient-risk": "Elevated patient risk",
  "severe-organ-risk": "Severe organ risk",
  "burden-limiting": "Burden-limiting",
  manageable: "Manageable",
  favorable: "Favorable",
  unmeasured: "Unmeasured",
};

export function formatPricedInBenefitNote(pricedIn: TolerabilityPricedInBenefit): string | null {
  switch (pricedIn) {
    case "priced-in-itt":
      return "Trial efficacy already includes participants who reduced dose or stopped early.";
    case "not-priced-patient-risk":
      return "Patient-specific risk is not priced into trial-average benefit.";
    case "not-priced-per-protocol":
      return "Trial efficacy assumes treatment delivery and may not fully capture early stopping.";
    case "not-priced-late-or-fatal-vs-surrogate":
      return "Late or fatal organ risk is not captured in a surrogate benefit endpoint.";
    case "not-applicable":
      return null;
  }
}

/**
 * Q4 orthogonal tolerability evaluation for a decision card under the active situation filters.
 * Strictly respects the `checked`-only rule: only `trust === "checked"` with empty `lost` drives
 * `standing` and `elevatedRiskWhen` checks. `quoted` profiles are returned separately for display
 * with a `quoted` trust pill and never alter benefit verdicts or `checked` standing.
 */
export function evaluateCardTolerability(
  card: DecisionCardRow,
  questions: DecisionSituationQuestion[],
  answers: Record<string, string>,
  reportSituation?: Record<string, string | string[]>,
): TolerabilityAssessmentRow | null {
  const facts = buildClientFacts(questions, answers, reportSituation);

  const base = card.tolerability;
  const allChecked: TolerabilityClaimSummaryRow[] = base
    ? [
        ...base.claims.severeHarm,
        ...base.claims.tolerability,
        ...base.claims.manageable,
        ...base.claims.favorable,
      ]
    : [];
  const quotedClaims: TolerabilityClaimSummaryRow[] = base ? [...base.quotedClaims] : [];

  if (!base) {
    for (const c of card.claims) {
      if (c.role !== "against" || c.kind !== "safety" || !c.safetyProfile) continue;
      const p = c.safetyProfile;
      const standing = p.tolerabilityStanding ?? clientStandingForCategory(p.category);
      const item: TolerabilityClaimSummaryRow = {
        claimId: c.id,
        statement: c.statement,
        summary: c.summary,
        tier: c.tier,
        category: p.category,
        standing,
        pricedInBenefit: p.pricedInBenefit,
        trust: p.trust,
        ...(p.discontinuationRate !== undefined ? { discontinuationRate: p.discontinuationRate } : {}),
        ...(p.doseReductionRate !== undefined ? { doseReductionRate: p.doseReductionRate } : {}),
        ...(p.elevatedRiskWhen !== undefined ? { elevatedRiskWhen: p.elevatedRiskWhen } : {}),
        ...(p.source ? { source: p.source } : {}),
      };
      if (p.trust === "quoted") {
        quotedClaims.push(item);
      } else if (p.trust === "checked" && !(p.lost && p.lost.length > 0)) {
        allChecked.push(item);
      }
    }
  }

  if (!allChecked.length && !quotedClaims.length) return null;

  const claims: TolerabilityAssessmentRow["claims"] = {
    favorable: [],
    manageable: [],
    tolerability: [],
    severeHarm: [],
  };
  const patientRiskWitnesses = new Set<string>(base?.patientRiskWitnesses ?? []);
  let standing: TolerabilityStanding = "unmeasured";
  let pricedInBenefit: TolerabilityPricedInBenefit = "not-applicable";

  for (const item of allChecked) {
    let met = Boolean(item.patientRiskMet);
    if (!met && item.trust === "checked" && item.elevatedRiskWhen) {
      const res = evaluateScopeCriterion(item.elevatedRiskWhen, facts);
      if (res.verdict === "met") met = true;
    }
    const nextItem: TolerabilityClaimSummaryRow = met ? { ...item, patientRiskMet: true } : item;
    if (nextItem.standing === "favorable") claims.favorable.push(nextItem);
    else if (nextItem.standing === "manageable") claims.manageable.push(nextItem);
    else if (nextItem.standing === "burden-limiting") claims.tolerability.push(nextItem);
    else claims.severeHarm.push(nextItem);

    if (CLIENT_TOLERABILITY_RANK[nextItem.standing] < CLIENT_TOLERABILITY_RANK[standing]) {
      standing = nextItem.standing;
    }
    if (CLIENT_PRICED_IN_RANK[nextItem.pricedInBenefit] < CLIENT_PRICED_IN_RANK[pricedInBenefit]) {
      pricedInBenefit = nextItem.pricedInBenefit;
    }
    if (met) {
      patientRiskWitnesses.add(nextItem.claimId);
      standing = "elevated-patient-risk";
      pricedInBenefit = "not-priced-patient-risk";
    }
  }

  if (patientRiskWitnesses.size > 0) {
    standing = "elevated-patient-risk";
    pricedInBenefit = "not-priced-patient-risk";
  }

  return {
    standing,
    pricedInBenefit,
    claims,
    quotedClaims,
    patientRiskWitnesses: [...patientRiskWitnesses],
  };
}

function inferClaimTierDisplay(claim: ClaimRow | undefined): DecisionCardClaim["tierDisplay"] {
  if (!claim) return "untested";
  if (claim.claimKind === "absence") return "untested";
  const items = claim.evidenceItems ?? [];
  const allQuotes = items.length > 0 && items.every(ev => Boolean(ev.quoteText) && !ev.body);
  // Release 1 Change 4: always prefer canonical kernel `gradeTier` from `reasoner.gradeClaim`
  // so the Explorer fallback path never diverges from the core engine.
  if (claim.gradeTier) {
    if (claim.gradeTier === "untested" && allQuotes) return "guideline";
    return claim.gradeTier;
  }
  if (!items.length) return "untested";
  if (allQuotes) return "guideline";
  const hasRandomized = items.some(
    ev => ev.inference === "randomized-comparison" && !claim.isSingleArmDesign,
  );
  const openSubs = (claim.defeaters ?? []).filter(d => d.status === "open" && !isDesignDefeater(d)).length;
  if (claim.isSingleArmDesign) return "low";
  if (hasRandomized) {
    if (claim.hasConflict || openSubs >= 2) return "low";
    if (openSubs === 1 || claim.isExtrapolated || claim.hasTypedAssumptions) return "moderate";
    return "high";
  }
  return claim.isExtrapolated ? "very-low" : "low";
}

const TIER_RANK: Record<DecisionCardClaim["tierDisplay"], number> = {
  high: 0,
  moderate: 1,
  low: 2,
  "very-low": 3,
  guideline: 4,
  untested: 5,
};

/**
 * Client-side deterministic synthesizer: builds a complete `DecisionReportRow` directly from a live
 * Convex `decision-model` row + its slice's `ClaimRow[]`, enriched with flagship narrative overlays
 * when available. Guarantees instant zero-downtime rendering even before `explorerDecisions` is synced.
 */
export function buildClientDecisionReport(
  decisionRow: Row,
  sliceId: string,
  sliceClaims: ClaimRow[],
): DecisionReportRow | null {
  const model = parseDecisionModel(decisionRow);
  if (!model) return null;

  const claimById = new Map(sliceClaims.map(c => [c.claimId, c]));
  const overlay = FLAGSHIP_NARRATIVES[model.id];
  const situationObj = object(model.situation);
  const cancer = text(situationObj.cancer) || sliceId;
  const situation: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(situationObj)) {
    if (typeof v === "string") situation[k] = v;
    else if (Array.isArray(v)) situation[k] = v.map(x => text(x)).filter(Boolean);
  }

  const rawOptions = Array.isArray(decisionRow.body?.options) ? decisionRow.body.options.map(object) : [];
  const rawOptionById = new Map(rawOptions.map(o => [text(o.id), o]));

  const cards: DecisionCardRow[] = model.options.map(opt => {
    const rawOpt = rawOptionById.get(opt.id);
    const branches = normalizeBranches(rawOpt?.appliesTo);
    const optOverlay = overlay?.options?.[opt.id];

    const buildClaim = (
      claimId: string,
      role: "for" | "against" | "uncertain",
      summary: string,
    ): DecisionCardClaim => {
      const row = claimById.get(claimId);
      const td = inferClaimTierDisplay(row);
      const pmids = new Set<string>();
      if (row?.pmid) pmids.add(row.pmid);
      for (const ev of row?.evidenceItems ?? []) {
        if (ev.pmid) pmids.add(ev.pmid);
      }
      return {
        id: claimId,
        role,
        summary: summary || row?.statement || humanize(claimId),
        statement: row?.statement || summary || humanize(claimId),
        kind: row?.claimKind || (role === "uncertain" ? "absence" : "effect"),
        tier: td === "guideline" ? "untested" : td,
        tierDisplay: td,
        downgrades: [],
        openDoubts: (row?.defeaters ?? []).filter(d => d.status === "open" && !isDesignDefeater(d)).length,
        citedPmids: [...pmids],
        ongoingTrials: [],
      };
    };

    const claims: DecisionCardClaim[] = [
      ...opt.argumentsFor.map(a => buildClaim(a.claim, "for", a.summary)),
      ...opt.argumentsAgainst.map(a => buildClaim(a.claim, "against", a.summary)),
      ...opt.uncertainties.map(u => buildClaim(u, "uncertain", "")),
    ];

    const forClaims = claims.filter(c => c.role === "for");
    const bestFor = forClaims.reduce<DecisionCardClaim["tierDisplay"]>(
      (best, c) => (TIER_RANK[c.tierDisplay] < TIER_RANK[best] ? c.tierDisplay : best),
      "untested",
    );

    let studyLabel = "";
    let refGroup = "";
    let hasRandomized = false;
    let hasSingleArm = false;
    let hasQuoteOnly = false;
    const papersMap = new Map<string, { pmid: string; url: string }>();
    const quotes: DecisionCardQuote[] = [];
    const seenQuotes = new Set<string>();
    const defeatersMap = new Map<string, DecisionCardRow["openDefeaters"][number]>();

    for (const c of claims) {
      const row = claimById.get(c.id);
      if (!row) continue;
      for (const d of row.defeaters ?? []) {
        if (d.status === "open" && !isDesignDefeater(d) && !defeatersMap.has(d.id)) {
          defeatersMap.set(d.id, {
            id: d.id,
            kind: d.kind,
            statement: d.statement,
            ...(d.appliesWhen ? { appliesWhen: d.appliesWhen } : {}),
          });
        }
      }
      for (const ev of row.evidenceItems ?? []) {
        if (ev.pmid && !papersMap.has(ev.pmid)) {
          papersMap.set(ev.pmid, { pmid: ev.pmid, url: `https://pubmed.ncbi.nlm.nih.gov/${ev.pmid}/` });
        }
        if (c.role === "for") {
          const b = ev.body ?? {};
          const tn = text(b.trialName) || text(b.study);
          if (tn && !studyLabel) studyLabel = tn;
          if (ev.quoteLabel && !studyLabel && !ev.body) studyLabel = clip(ev.quoteLabel.split(",")[0] || ev.quoteLabel, 40);
          if (ev.inference === "single-arm" || text(b.groupBasis) === "single-group" || row.isSingleArmDesign) {
            hasSingleArm = true;
          } else if (ev.inference === "randomized-comparison" || ev.inference === "randomized-subgroup") {
            hasRandomized = true;
            if (!refGroup && text(b.referenceGroup)) refGroup = text(b.referenceGroup);
          } else if (ev.quoteText && !ev.body) {
            hasQuoteOnly = true;
          }
        }
        if (quotes.length < 3 && (c.role === "for" || c.role === "against")) {
          const qText = ev.quoteText || text(object(ev.body?.source).text);
          if (qText && qText.length > 24 && qText.length <= 600 && !seenQuotes.has(qText)) {
            seenQuotes.add(qText);
            quotes.push({
              text: qText,
              sourceLabel: ev.quoteLabel || (ev.pmid ? `PubMed ${ev.pmid}` : "Source excerpt"),
              sourceUrl: ev.quoteUrl || (ev.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${ev.pmid}/` : ""),
              claimId: c.id,
              role: c.role,
            });
          }
        }
      }
    }

    const comparisonMode: DecisionComparatorEntry["mode"] =
      optOverlay?.comparisonMode ??
      (hasRandomized ? "controlled" : hasSingleArm ? "single-arm" : hasQuoteOnly || bestFor === "guideline" ? "guideline" : "single-arm");
    const comparisonLabel =
      optOverlay?.comparisonLabel ??
      (hasRandomized
        ? refGroup
          ? `vs ${clip(refGroup, 34)}`
          : "vs standard / control"
        : comparisonMode === "guideline"
          ? "Guideline pathway"
          : "No randomized control arm");
    const finalStudy =
      optOverlay?.studyLabel ??
      (studyLabel ||
        (comparisonMode === "guideline"
          ? "Clinical guideline"
          : hasRandomized
            ? "Randomized trial"
            : "Cohort / observational"));

    const forSummary = opt.argumentsFor.map(a => a.summary).filter(Boolean).slice(0, 2).join(" ");
    const againstSummary = opt.argumentsAgainst.map(a => a.summary).filter(Boolean).slice(0, 1).join(" ");
    const defaultSummary = clip([forSummary, againstSummary].filter(Boolean).join(" ") || opt.label, 240);
    const defaultDetail = [
      opt.argumentsFor.map(a => a.summary).filter(Boolean).join(" "),
      opt.argumentsAgainst.length
        ? `Trade-offs & caveats: ${opt.argumentsAgainst.map(a => a.summary).filter(Boolean).join(" ")}`
        : "",
      opt.requiresPrior.length ? `Requires prior ${opt.requiresPrior.join(", ")}.` : "",
    ]
      .filter(Boolean)
      .join(" ");

    return {
      cardKey: `${model.id}/${opt.id}`,
      decisionId: model.id,
      optionId: opt.id,
      sliceId,
      label: opt.label,
      shortName: optOverlay?.shortName ?? shortOptionTitle(opt.label),
      studyLabel: finalStudy,
      comparisonLabel,
      comparisonMode,
      tier: bestFor === "guideline" ? "untested" : bestFor,
      tierDisplay: bestFor,
      tierRule: "strongest-argument-for",
      cardSummary: optOverlay?.cardSummary ?? {
        text: defaultSummary,
        claims: (opt.argumentsFor.map(a => a.claim).length ? opt.argumentsFor.map(a => a.claim) : claims.map(c => c.id)).slice(0, 4),
      },
      detailNarrative: optOverlay?.detailNarrative ?? {
        text: defaultDetail || opt.label,
        claims: claims.map(c => c.id).slice(0, 6),
      },
      ...(optOverlay?.watchFor
        ? { watchFor: optOverlay.watchFor }
        : opt.argumentsAgainst.length
          ? {
              watchFor: {
                text: opt.argumentsAgainst.map(a => a.summary).filter(Boolean).slice(0, 2).join(" "),
                claims: opt.argumentsAgainst.map(a => a.claim).slice(0, 3),
              },
            }
          : {}),
      branches,
      appliesTo: [...new Set(branches.map(describeBranch).filter(Boolean))],
      intervention: (Array.isArray(rawOpt?.intervention) ? rawOpt.intervention : [])
        .map(formatInterventionItem)
        .filter(Boolean),
      requiresPrior: opt.requiresPrior,
      conflictsWith: opt.conflictsWith,
      claims,
      openDefeaters: [...defeatersMap.values()],
      papers: [...papersMap.values()].sort((a, b) => a.pmid.localeCompare(b.pmid)),
      trials: [],
      quotes,
      hasAuthoredNarrative: Boolean(optOverlay),
    };
  });

  const allGuideline = cards.length > 0 && cards.every(c => c.comparisonMode === "guideline");
  const h2hCards = cards.filter(c => c.comparisonMode === "head-to-head");
  const comparabilityMode: DecisionReportRow["comparabilityMode"] =
    overlay?.comparabilityMode ??
    (allGuideline ? "guideline" : h2hCards.length > 0 ? "mixed" : "incomparable");

  const absenceClaims = [...new Set(cards.flatMap(c => c.claims.filter(x => x.role === "uncertain").map(x => x.id)))];
  const fallbackClaims = model.citedClaimIds.slice(0, 5);
  const singleArmCount = cards.filter(c => c.comparisonMode === "single-arm").length;

  const comparators: DecisionComparatorEntry[] = cards.map(c => ({
    optionId: c.optionId,
    leftLabel: c.shortName,
    rightLabel: c.comparisonLabel,
    studyLabel: c.studyLabel,
    mode: c.comparisonMode,
    peerOptionIds: [],
    claimIds: c.claims.slice(0, 2).map(x => x.id),
  }));

  const questions = deriveDistinguishingQuestions(situation, cards);
  const optionGroups: DecisionReportGroup[] =
    overlay?.optionGroups?.length
      ? overlay.optionGroups
      : [{ id: "all-options", label: "Modelled options", options: cards.map(c => c.optionId) }];

  const keyClaimIds = [
    ...new Set([
      ...(overlay?.comparabilityNarrative.claims ?? absenceClaims),
      ...(overlay?.lede.claims ?? []),
      ...fallbackClaims,
    ]),
  ];

  return {
    decisionId: model.id,
    sliceId,
    cancer,
    title: model.title,
    questionTitle: overlay?.questionTitle ?? model.title,
    situation,
    situationText: describeBranch(situation) || humanize(cancer),
    cancerParents: {},
    narrativeStatus: overlay ? "authored" : "compiled",
    reviewedOn: overlay?.reviewedOn,
    lede: overlay?.lede ?? {
      text: `Structured synthesis across ${cards.length} modelled ${cards.length === 1 ? "option" : "options"} and ${model.citedClaimIds.length} cited claims for ${humanize(cancer).toLowerCase()}. Filter by clinical situation below to narrow applicable choices.`,
      claims: fallbackClaims,
    },
    comparabilityMode,
    comparabilityHeadline:
      overlay?.comparabilityHeadline ??
      (allGuideline
        ? "Options follow published guideline pathways and clinical suitability rather than a single ranking."
        : "No reported randomized trial compares every option in this decision head to head."),
    comparabilityNarrative: overlay?.comparabilityNarrative ?? {
      text: allGuideline
        ? `The ${cards.length} options in this decision reflect published guideline pathways and patient-specific assessment criteria. Select any option card below to inspect its supporting passages and safety checks.`
        : `The ${cards.length} options in this model draw from separate studies${singleArmCount > 0 ? ` (including ${singleArmCount} without a randomized control arm)` : ""} with differing populations and comparators. Cross-trial figures cannot establish a ranking—open any compiled card below to inspect what its study actually compared.`,
      claims: absenceClaims.length ? absenceClaims.slice(0, 5) : fallbackClaims,
    },
    comparators,
    headToHeadCount: h2hCards.length,
    incomparableCount: Math.max(0, (cards.length * (cards.length - 1)) / 2 - h2hCards.length),
    optionGroups,
    questions,
    visitPrompt:
      overlay?.visitPrompt ??
      "“Which of these modelled options fit my exact stage, test results, and prior treatments—and how do their proven benefits compare against the side effects and open uncertainties that matter most to me?”",
    toolQuestions: [],
    notes: [],
    keyClaimIds,
    optionCount: cards.length,
    cards,
  };
}

/**
 * Display-only endpoint caveats for options rated "Benefit: Supported" where
 * whole-population overall survival was shorter, conflicting, or uncertain.
 * Does not alter engine rules, verdicts, or certainty grades.
 */
export const BENEFIT_OUTCOME_CAVEATS: Readonly<Record<string, string>> = {
  "ovarian-recurrent-decision/ovrec-rucaparib-brca-relapse":
    "Supported for progression only; overall survival was shorter",
  "ovarian-recurrent-decision/ovrec-secondary-cytoreductive-surgery":
    "Supported for delaying progression; overall survival was longer in one trial and uncertain in two others",
  "sclc-treatment-decision/sclc-extensive-pci-with-mri":
    "Supported for fewer symptomatic brain metastases and longer survival without scheduled MRI; survival with it was uncertain",
  "breast-axilla-nodal-rt-decision/intermediate-pmrt":
    "Supported for fewer chest-wall recurrences only; overall survival effect was uncertain",
  "breast-axilla-nodal-rt-decision/primary-node-positive-pmrt":
    "Supported for lower breast cancer mortality in older trials; survival was uncertain in a newer trial of chest-wall radiation alone",
  "ovarian-maintenance-decision/ovarian-niraparib":
    "Supported for delaying progression only; overall survival effect was uncertain",
  "breast-survivorship-decision/bsurv-goserelin":
    "Supported for ovarian function and pregnancy; overall survival effect was uncertain",
};

export function formatBenefitOutcomeCaveat(
  card: Pick<DecisionCardRow, "cardKey" | "decisionId" | "optionId" | "benefitVerdict">,
): string | null {
  if (card.benefitVerdict !== "supported") return null;
  const key = card.cardKey || `${card.decisionId}/${card.optionId}`;
  return BENEFIT_OUTCOME_CAVEATS[key] ?? null;
}

/**
 * Maximum number of treatment options pinned simultaneously in the side-by-side comparator.
 * Capped at 2 options because OnCo's three-pane desktop layout (sidebar + decision list + detail pane)
 * allocates ~425–764px inner width across 1024px–1440px viewports; 3 columns drops below readable width
 * for verbatim trial exclusion quotes and clinical badges.
 */
export const MAX_COMPARE_OPTIONS = 2;

export const COMPARE_VISIT_DISCLAIMER =
  "This summary is for discussion with your oncology team. It does not decide whether a treatment is right for you.";

/**
 * Parse a `?compare=optA,optB` query value against the valid option IDs for a decision.
 * Silently ignores invalid/unknown option IDs, deduplicates preserving order, and caps at `maxOptions`.
 */
export function parseCompareOptionIds(
  raw: string | null | undefined,
  validOptionIds: readonly string[],
  maxOptions: number = MAX_COMPARE_OPTIONS,
): string[] {
  if (!raw || !validOptionIds.length || maxOptions <= 0) return [];
  const valid = new Set(validOptionIds);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim();
    if (!id || !valid.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= maxOptions) break;
  }
  return out;
}

/**
 * Serialize pinned option IDs into a `?compare=...` query value.
 * Returns `undefined` when fewer than 2 distinct option IDs are present so the URL stays clean.
 */
export function serializeCompareOptionIds(
  optionIds: readonly string[],
  maxOptions: number = MAX_COMPARE_OPTIONS,
): string | undefined {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of optionIds) {
    const id = raw.trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    clean.push(id);
    if (clean.length >= maxOptions) break;
  }
  return clean.length >= 2 ? clean.join(",") : undefined;
}
