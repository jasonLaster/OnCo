import batch from "../paper-results-fulltext-pool505-trials-2026-12-18.json";
import { DEFAULT_RULES, definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "rcc-treatment": {
    cohorts: [
      { id: "p505-east", description: "KEYNOTE-426 participants enrolled in Japan, South Korea or Taiwan", n: 130, trial: "keynote-426", containedIn: "kn426-itt" },
      { id: "p505-east-safe", description: "Treated participants in East Asia", n: 129, trial: "keynote-426", containedIn: "p505-east" },
      { id: "p505-east-responders", description: "Confirmed responders in East Asia", trial: "keynote-426", containedIn: "p505-east" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      { id: "p505-leo", description: "All randomised LEONARDA-1 participants, also the safety population", trial: "leonarda-1", n: 275 },
      { id: "p505-leo-primary", description: "Primary endocrine resistance", trial: "leonarda-1", n: 70, containedIn: "p505-leo" },
      { id: "p505-leo-liver", description: "Liver metastasis", trial: "leonarda-1", n: 104, containedIn: "p505-leo" },
      { id: "p505-leo-chemo", description: "Previous chemotherapy for recurrent or metastatic disease", trial: "leonarda-1", n: 80, containedIn: "p505-leo" },
      { id: "p505-leo-sites", description: "At least four metastatic sites", trial: "leonarda-1", n: 68, containedIn: "p505-leo" },
      { id: "p505-leo-meno", description: "Pre- or perimenopausal women or men", trial: "leonarda-1", n: 119, containedIn: "p505-leo" },
      { id: "p505-leo-sensitivity", description: "Sensitivity analysis with compliance and imaging exclusions", trial: "leonarda-1", containedIn: "p505-leo" },
      { id: "p505-leo-meas", description: "Measurable disease at baseline", trial: "leonarda-1", n: 240, containedIn: "p505-leo" },
      { id: "p505-leo-responders", description: "Investigator-confirmed responders", trial: "leonarda-1", n: 44, containedIn: "p505-leo" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "hr-positive-cdk46": {
    cohorts: [
      { id: "p505-cm-random", description: "All CheckMate 7FL participants randomised before surgery", trial: "checkmate-7fl", n: 521 },
      { id: "p505-cm", description: "Modified intention-to-treat population after site closures", trial: "checkmate-7fl", n: 510, containedIn: "p505-cm-random" },
      { id: "p505-cm-positive", description: "SP142 staining on at least 1% of immune cells", trial: "checkmate-7fl", n: 172, containedIn: "p505-cm" },
      { id: "p505-cm-negative", description: "SP142 staining on less than 1% of immune cells", trial: "checkmate-7fl", n: 338, containedIn: "p505-cm" },
      { id: "p505-cm-safe", description: "Treated patients in the safety analysis", trial: "checkmate-7fl", n: 517, containedIn: "p505-cm-random", overlapsWith: ["p505-cm"] },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const chemotherapy = { kind: "strategy", id: "chemotherapy", qualifier: "Paclitaxel followed by an anthracycline and cyclophosphamide" } as const;

const designs = {
  east: {
    slice: "rcc-treatment", population: { cancer: "rcc", rccHistology: ["clear-cell"], phase: ["metastatic-first-line"] },
    intervention: ["pembrolizumab", "axitinib"], comparator: ["sunitinib"], comparatorKind: "active",
  },
  leo: {
    slice: "metastatic-hrpos", population: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["III", "IV"] },
    intervention: ["lerociclib", "fulvestrant"], comparator: ["fulvestrant"], comparatorKind: "active",
  },
  cm: {
    slice: "hr-positive-cdk46", population: { cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], phase: ["neoadjuvant"], histologicGrade: ["2", "3"] },
    intervention: ["nivolumab", chemotherapy], comparator: [chemotherapy], comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  east: "The trial did not plan this small regional analysis in advance or adjust for multiple comparisons. Baseline differences could affect the estimate.",
  eastOs: "The regional analysis was unplanned and had few deaths. The confidence interval crosses no effect. Subsequent treatments differed between groups.",
  eastSafe: "The unplanned regional analysis counted treated patients. One person assigned to sunitinib did not start it.",
  leo: "All centres were in China. People previously treated with fulvestrant or a CDK4/6 inhibitor were excluded. Follow-up was short.",
  leoOs: "Survival was immature at the primary analysis. The update was unplanned and its confidence interval crosses no effect.",
  leoSub: "This subgroup comes from the same trial. No interaction test establishes that benefit differed between subgroups.",
  leoSens: "This analysis excluded people after randomisation for treatment adherence or imaging reasons, which may affect comparability.",
  leoSafe: "Treatment lasted longer in the lerociclib arm, leaving more time to observe adverse events. Counts alone cannot show what caused each event.",
  cm: "The trial stopped enrolment early and excluded patients after sites closed. A complete response at surgery cannot establish a survival benefit.",
  pd: "This subgroup comparison was descriptive, without adjustment for multiple testing. No interaction test established a difference in benefit between groups.",
  efs: "Early closure left few events and short follow-up. Event-free survival became exploratory and the estimates cannot establish equivalence.",
  cmSafe: "These findings cover treated patients in the neoadjuvant phase. Rare events give imprecise estimates and late toxicity may be missed.",
  surgery: "The surgery analysis included everyone randomised. Site closures and withdrawals also affected whether surgery occurred.",
};

export const pool505 = definePool({
  pool: 505, results: batch, additions, designs, limits,
  rules: {
    inference(row, context) {
      if (row.kind === "effect-modification-claim") return "randomized-subgroup";
      if (row.id === "39815637-stop-all" || row.analysisSet === "per-protocol") return "rate-description";
      return DEFAULT_RULES.inference(row, context);
    },
    kind(row) {
      if (row.endpointType === "safety") return "safety";
      return row.subgroup || row.kind === "effect-modification-claim" || row.analysisSet === "per-protocol" ? "rate" : "effect";
    },
  },
  readings: [
    ["39815637-os", "east", "overall-survival", "eastOs", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, the hazard ratio for death was 0.85 (95% confidence interval 0.5 to 1.44)."],
    ["39815637-os-median", "east", "overall-survival", "eastOs", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, median overall survival was 47.2 months versus 44.2 months among 62 and 68 people respectively."],
    ["39815637-os-36", "east", "overall-survival", "eastOs", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, estimated overall survival at 36 months was 62.9% versus 58.8% in groups of 62 and 68 people."],
    ["39815637-os-events", "east", "overall-survival", "eastOs", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 27 of 62 versus 32 of 68 died by the analysis date."],
    ["39815637-pfs", "east", "progression-free-survival", "east", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, the hazard ratio for progression or death was 0.59 (95% confidence interval 0.38 to 0.92)."],
    ["39815637-pfs-median", "east", "progression-free-survival", "east", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, median progression-free survival was 20.6 months versus 10 months among 62 and 68 people respectively."],
    ["39815637-pfs-36", "east", "progression-free-survival", "east", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, estimated progression-free survival at 36 months was 29% versus 12% in groups of 62 and 68 people."],
    ["39815637-pfs-events", "east", "progression-free-survival", "east", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 33 of 62 versus 45 of 68 had progression or died by the analysis date."],
    ["39815637-orr", "east", "objective-response", "east", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, confirmed response rates were 64.5% of 62 versus 44.1% of 68."],
    ["39815637-cr", "east", "complete-response", "east", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 10 of 62 versus 4 of 68 had a complete response by blinded central review."],
    ["39815637-trae", "east", "adverse-event", "eastSafe", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 61 of 62 versus 67 of 67 had a treatment-related adverse event."],
    ["39815637-trae-severe", "east", "adverse-event", "eastSafe", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 43 of 62 versus 50 of 67 had a grade 3 or 4 treatment-related adverse event."],
    ["39815637-interest", "east", "adverse-event", "eastSafe", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 38 of 62 versus 34 of 67 had an adverse event of interest."],
    ["39815637-interest-severe", "east", "adverse-event", "eastSafe", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 10 of 62 versus 1 of 67 had a grade 3 or 4 adverse event of interest."],
    ["39815637-stop", "east", "treatment-discontinuation", "eastSafe", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 16 of 62 versus 17 of 67 stopped treatment because of an adverse event."],
    ["39815637-stop-all", "east", "treatment-discontinuation", "east", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 50 of 62 versus 62 of 67 stopped treatment for any reason."],
    ["39815637-deaths", "east", "adverse-event", "eastSafe", "In the East Asian subgroup of KEYNOTE-426 for untreated metastatic clear cell kidney cancer, with pembrolizumab plus axitinib versus sunitinib, 3 of 62 versus 2 of 67 died in the safety analysis, with no deaths attributed to treatment."],
    ["39820749-pfs", "leo", "progression-free-survival", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by investigator assessment was 0.451 (95% confidence interval 0.311 to 0.656)."],
    ["39820749-pfs-median", "leo", "progression-free-survival", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, median progression-free survival was 11.07 months versus 5.49 months among 137 and 138 people respectively."],
    ["39820749-pfs-events", "leo", "progression-free-survival", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 48 of 137 versus 77 of 138 had progression or died by the analysis date."],
    ["39820749-bicr", "leo", "progression-free-survival", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by blinded central review was 0.353 (95% confidence interval 0.228 to 0.547)."],
    ["39820749-pfs-primary", "leo", "progression-free-survival", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer among people with primary endocrine resistance, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by investigator assessment was 0.374 (95% confidence interval 0.182 to 0.769)."],
    ["39820749-pfs-liver", "leo", "progression-free-survival", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer among people with liver metastasis, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by investigator assessment was 0.487 (95% confidence interval 0.297 to 0.796)."],
    ["39820749-pfs-chemo", "leo", "progression-free-survival", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer among people with previous chemotherapy for recurrent or metastatic disease, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by investigator assessment was 0.286 (95% confidence interval 0.138 to 0.593)."],
    ["39820749-pfs-sites", "leo", "progression-free-survival", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer among people with at least four metastatic sites, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by investigator assessment was 0.326 (95% confidence interval 0.16 to 0.665)."],
    ["39820749-pfs-meno", "leo", "progression-free-survival", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer among pre- or perimenopausal women or men, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by investigator assessment was 0.471 (95% confidence interval 0.258 to 0.86)."],
    ["39820749-sensitivity", "leo", "progression-free-survival", "leoSens", "In LEONARDA-1 for endocrine-resistant advanced breast cancer in the sensitivity analysis, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for progression or death by investigator assessment was 0.462 (95% confidence interval 0.316 to 0.676)."],
    ["39820749-consistency", "leo", "progression-free-survival", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, the authors described consistent effects on progression-free survival across subgroups without reporting an interaction test."],
    ["39820749-os-update", "leo", "overall-survival", "leoOs", "In LEONARDA-1 for endocrine-resistant advanced breast cancer at the unplanned survival update, with lerociclib versus placebo alongside fulvestrant, the hazard ratio for death was 0.649 (95% confidence interval 0.41 to 1.028)."],
    ["39820749-os-update-deaths", "leo", "overall-survival", "leoOs", "In LEONARDA-1 for endocrine-resistant advanced breast cancer at the unplanned survival update, with lerociclib versus placebo alongside fulvestrant, 32 of 137 versus 43 of 138 died by the analysis date."],
    ["39820749-cr", "leo", "complete-response", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 3 of 137 versus 0 of 138 had a complete response by investigator assessment."],
    ["39820749-orr", "leo", "objective-response", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 32 of 137 versus 12 of 138 had an objective response by investigator assessment."],
    ["39820749-meas-orr", "leo", "objective-response", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer among people with measurable disease at baseline, with lerociclib versus placebo alongside fulvestrant, 32 of 119 versus 12 of 121 had an objective response by investigator assessment."],
    ["39820749-bicr-cr", "leo", "complete-response", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 0 of 137 versus 1 of 138 had a complete response by blinded central review."],
    ["39820749-bicr-orr", "leo", "objective-response", "leo", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 30 of 137 versus 14 of 138 had an objective response by blinded central review."],
    ["39820749-bicr-meas-orr", "leo", "objective-response", "leoSub", "In LEONARDA-1 for endocrine-resistant advanced breast cancer among people with measurable disease at baseline, with lerociclib versus placebo alongside fulvestrant, 30 of 119 versus 14 of 121 had an objective response by blinded central review."],
    ["39820749-ae", "leo", "adverse-event", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 135 of 137 versus 111 of 138 had an adverse event."],
    ["39820749-severe", "leo", "adverse-event", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 79 of 137 versus 21 of 138 had a grade 3 or higher adverse event."],
    ["39820749-serious", "leo", "adverse-event", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 8 of 137 versus 11 of 138 had a serious adverse event."],
    ["39820749-stop", "leo", "treatment-discontinuation", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 1 of 137 versus 0 of 138 stopped treatment because of an adverse event."],
    ["39820749-fatal", "leo", "adverse-event", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 1 of 137 versus 0 of 138 had a fatal adverse event, judged unrelated to treatment."],
    ["39820749-reduce", "leo", "adverse-event", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, adverse events led to a dose reduction in 52 of 137 people taking lerociclib and 3 of 138 taking placebo, both alongside fulvestrant."],
    ["39820749-pneumonitis", "leo", "adverse-event", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 2 of 137 versus 3 of 138 developed pneumonitis."],
    ["39820749-pneumonitis-severe", "leo", "adverse-event", "leoSafe", "In LEONARDA-1 for endocrine-resistant advanced breast cancer, with lerociclib versus placebo alongside fulvestrant, 1 of 137 versus 1 of 138 developed grade 3 pneumonitis."],
    ["39838118-pcr", "cm", "pathologic-complete-response", "cm", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, the full text reports 521 randomised and 510 analysed for response, although the abstract calls 510 randomised. With nivolumab versus placebo alongside chemotherapy before surgery, 63 of 257 versus 35 of 253 had no invasive cancer left in the breast or nodes at surgery."],
    ["39838118-pcr-odds", "cm", "pathologic-complete-response", "cm", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, the full text reports 521 randomised and 510 analysed for response, although the abstract calls 510 randomised. With nivolumab versus placebo alongside chemotherapy before surgery, the adjusted odds ratio for a pathological complete response was 2.05 (95% confidence interval 1.29 to 3.27)."],
    ["39838118-pcr-positive", "cm", "pathologic-complete-response", "pd", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer with positive PD-L1 staining on immune cells, with nivolumab versus placebo alongside chemotherapy before surgery, the difference in pathological complete response was 24.1 percentage points (95% confidence interval 10.1 to 36.7)."],
    ["39838118-pcr-negative", "cm", "pathologic-complete-response", "pd", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer with negative PD-L1 staining on immune cells, with nivolumab versus placebo alongside chemotherapy before surgery, the difference in pathological complete response was 3.6 percentage points (95% confidence interval -3.6 to 10.7)."],
    ["39838118-marker", "cm", "pathologic-complete-response", "pd", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, the authors described a larger difference in pathological complete response with positive PD-L1 staining on immune cells. They reported no interaction test."],
    ["39838118-efs", "cm", "event-free-survival", "efs", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, estimated event-free survival at 18 months was 89.1% versus 91.7% in groups of 257 and 253 people."],
    ["39838118-surgery", "cm", "treatment-received", "surgery", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, 233 of 263 people assigned to nivolumab and 236 of 258 assigned to placebo alongside chemotherapy underwent surgery."],
    ["39838118-conserve", "cm", "treatment-received", "surgery", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, 99 of 263 people assigned to nivolumab and 101 of 258 assigned to placebo alongside chemotherapy underwent breast-conserving surgery."],
    ["39838118-mastectomy", "cm", "treatment-received", "surgery", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, 134 of 263 people assigned to nivolumab and 135 of 258 assigned to placebo alongside chemotherapy underwent mastectomy."],
    ["39838118-delay-ae", "cm", "adverse-event", "surgery", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 24 of 263 versus 6 of 258 had surgery delayed by an adverse event."],
    ["39838118-ae", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 258 of 262 versus 251 of 255 had an adverse event."],
    ["39838118-ae-severe", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 110 of 262 versus 98 of 255 had a grade 3 or 4 adverse event."],
    ["39838118-trae", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 249 of 262 versus 234 of 255 had a treatment-related adverse event."],
    ["39838118-trae-severe", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 92 of 262 versus 83 of 255 had a grade 3 or 4 treatment-related adverse event."],
    ["39838118-sae", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 60 of 262 versus 33 of 255 had a serious adverse event."],
    ["39838118-sae-severe", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 43 of 262 versus 28 of 255 had a grade 3 or 4 serious adverse event."],
    ["39838118-trsae", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 38 of 262 versus 21 of 255 had a serious treatment-related adverse event."],
    ["39838118-trsae-severe", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 34 of 262 versus 20 of 255 had a grade 3 or 4 serious treatment-related adverse event."],
    ["39838118-stop", "cm", "treatment-discontinuation", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 30 of 262 versus 7 of 255 stopped treatment because of an adverse event."],
    ["39838118-stop-severe", "cm", "treatment-discontinuation", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 18 of 262 versus 6 of 255 stopped treatment because of a grade 3 or 4 adverse event."],
    ["39838118-stop-related", "cm", "treatment-discontinuation", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 28 of 262 versus 7 of 255 stopped treatment because of a treatment-related adverse event."],
    ["39838118-stop-related-severe", "cm", "treatment-discontinuation", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 17 of 262 versus 6 of 255 stopped treatment because of a grade 3 or 4 treatment-related adverse event."],
    ["39838118-unrelated-deaths", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 3 of 262 versus 0 of 255 had a fatal event judged unrelated to treatment."],
    ["39838118-related-deaths", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 2 of 262 versus 0 of 255 died from toxicity attributed to study treatment."],
    ["39838118-immune", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 135 of 262 versus 87 of 255 needed immune-modulating medication for an adverse event."],
    ["39838118-special", "cm", "adverse-event", "cmSafe", "In CheckMate 7FL for high-risk early oestrogen receptor-positive breast cancer, with nivolumab versus placebo alongside chemotherapy before surgery, 3 of 262 versus 0 of 255 had an adverse event of special interest."],
  ],
});
