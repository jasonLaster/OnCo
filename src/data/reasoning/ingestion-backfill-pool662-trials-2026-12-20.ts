import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool662-trials-2026-12-20.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolRow, type PoolRules, type SliceAdditions } from "./ingestion-pool";

const myelomaIneligible = {
  cancer: "multiple-myeloma",
  myelomaSetting: ["newly-diagnosed"],
  myelomaTransplant: ["ineligible"],
} as const satisfies Situation;

const hrposAdvanced = {
  cancer: "breast-cancer",
  receptorStatus: ["hr-positive-her2-negative"],
  phase: ["metastatic-first-line", "metastatic-later-line"],
} as const satisfies Situation;

const nsclcLaterLine = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-later-line"],
} as const satisfies Situation;

const nsclcSquamousFirst = {
  cancer: "nsclc",
  clinicalStage: ["III", "IV"],
  phase: ["metastatic-first-line"],
  nsclcHistology: ["squamous"],
} as const satisfies Situation;

const designs = {
  tmm2: {
    slice: "myeloma-treatment",
    population: myelomaIneligible,
    intervention: ["ixazomib", "lenalidomide", "dexamethasone"],
    comparator: ["lenalidomide", "dexamethasone"],
    comparatorKind: "placebo",
  },
  monaleesaPam50: {
    slice: "metastatic-hrpos",
    population: hrposAdvanced,
    intervention: ["ribociclib", { kind: "strategy", id: "endocrine-therapy" }],
    comparator: [{ kind: "strategy", id: "endocrine-therapy" }],
    comparatorKind: "placebo",
  },
  imscinSc: {
    slice: "metastatic-nsclc",
    population: nsclcLaterLine,
    intervention: [{ kind: "drug", id: "atezolizumab", qualifier: "subcutaneous-then-iv" }],
    comparator: [],
    comparatorKind: "none",
  },
  r307AC: {
    slice: "metastatic-nsclc",
    population: nsclcSquamousFirst,
    intervention: ["tislelizumab", "paclitaxel", "carboplatin"],
    comparator: ["paclitaxel", "carboplatin"],
    comparatorKind: "active",
  },
  r307BC: {
    slice: "metastatic-nsclc",
    population: nsclcSquamousFirst,
    intervention: ["tislelizumab", "nab-paclitaxel", "carboplatin"],
    comparator: ["paclitaxel", "carboplatin"],
    comparatorKind: "active",
  },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  tmm2Primary:
    "The primary progression-free survival endpoint in TOURMALINE-MM2 did not reach statistical significance at the prespecified two-sided alpha threshold, with the 95% CI crossing no effect.",
  tmm2Secondary:
    "TOURMALINE-MM2 did not meet its primary progression-free survival endpoint, so formal sequential testing stopped and secondary efficacy comparisons are descriptive without multiplicity control.",
  tmm2Os:
    "TOURMALINE-MM2 did not meet its primary progression-free survival endpoint, and overall survival remained immature with median not reached in either arm at approximately 58 months of follow-up.",
  tmm2Subgroup:
    "TOURMALINE-MM2 did not meet its primary progression-free survival endpoint; none of the prespecified parallel subgroups met the Hochberg multiplicity threshold and subgroup arm sizes were not printed in the main text.",
  tmm2Safety:
    "TOURMALINE-MM2 did not meet its primary progression-free survival endpoint; safety was analysed in treated patients (354 ixazomib-Rd versus 349 placebo-Rd) rather than the randomised intention-to-treat set.",
  mlExploratory:
    "Retrospective exploratory PAM50 analysis pooled across MONALEESA-2, MONALEESA-3, and MONALEESA-7 with descriptive unadjusted P values; two JCO errata updated the published report and could not be verified from PMC XML.",
  mlBasal:
    "Retrospective exploratory PAM50 analysis pooled across MONALEESA-2, MONALEESA-3, and MONALEESA-7 with only 30 basal-like tumours and a wide 95% CI crossing no effect; two JCO errata could not be verified from PMC XML.",
  imscinSingleArm:
    "Small open-label non-comparative phase 1b dose-finding study; all patients switched to intravenous atezolizumab after initial subcutaneous dosing cycles, so safety reflects combined subcutaneous and intravenous exposure.",
  r307Primary:
    "RATIONALE-307 was open label, conducted only in China, used one-sided log-rank testing, and had immature overall survival at 8.6 months median follow-up.",
  r307Secondary:
    "RATIONALE-307 was open label and conducted only in China with short median follow-up; secondary response and subgroup estimates were not adjusted for multiplicity.",
  r307Safety:
    "RATIONALE-307 was open label and conducted only in China; safety was analysed in treated patients (120 arm A, 118 arm B, 117 arm C) rather than all randomised patients.",
} as const;

const additions = {
  "myeloma-treatment": {
    cohorts: [
      {
        id: "p662-tmm2-itt",
        description:
          "TOURMALINE-MM2 intention-to-treat population: transplant-ineligible newly diagnosed multiple myeloma (ixazomib-Rd n = 351 vs placebo-Rd n = 354)",
        n: 705,
      },
      {
        id: "p662-tmm2-safety",
        description:
          "TOURMALINE-MM2 safety population: patients receiving at least one dose of study treatment (ixazomib-Rd n = 354 vs placebo-Rd n = 349)",
        n: 703,
      },
      {
        id: "p662-tmm2-resp",
        description:
          "TOURMALINE-MM2 evaluable responding patients for duration of response (ixazomib-Rd n = 287 vs placebo-Rd n = 281)",
        n: 568,
      },
      {
        id: "p662-tmm2-pain",
        description:
          "TOURMALINE-MM2 patients with baseline BPI-SF worst pain score >= 4 (ixazomib-Rd n = 190 vs placebo-Rd n = 195)",
        n: 385,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-hrpos": {
    cohorts: [
      {
        id: "p662-ml-pam50",
        description:
          "Pooled MONALEESA-2, -3, and -7 PAM50 biomarker cohort: HR-positive, HER2-negative advanced breast cancer with profiled tumours (ribociclib n = 672, placebo n = 488)",
        n: 1160,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {
        id: "p662-imscin-pk",
        description:
          "IMscin001 Part 1 noncompartmental PK-evaluable population: platinum-pretreated, immunotherapy-naive advanced or metastatic NSCLC (N = 57)",
        n: 57,
      },
      {
        id: "p662-imscin-safety",
        description:
          "IMscin001 Part 1 safety-evaluable population: platinum-pretreated, immunotherapy-naive advanced or metastatic NSCLC (N = 67 across 3 SC dosing cohorts)",
        n: 67,
      },
      {
        id: "p662-r307-itt",
        description:
          "RATIONALE 307 intention-to-treat population: untreated stage IIIB or IV squamous NSCLC (arm A n = 120, arm B n = 119, arm C n = 121)",
        n: 360,
      },
      {
        id: "p662-r307-safety",
        description:
          "RATIONALE 307 safety analysis set: patients receiving at least one dose of study treatment (arm A n = 120, arm B n = 118, arm C n = 117)",
        n: 355,
      },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const rules: PoolRules = {
  applicability(r) {
    const a: Record<string, string> = {};
    if (r.id.startsWith("p662-tmm2-pfs-hr") || r.id === "p662-tmm2-os-hr" || r.id === "p662-ml-pfs-basal") {
      a.imprecise = "Confidence interval crosses no effect.";
    }
    if (r.subgroup && r.subgroup.prespecified !== true) {
      a.subgroup = r.subgroup.definition;
    }
    if (r.analysis === "exploratory" || r.analysis === "post-hoc" || r.id.startsWith("p662-ml-")) {
      a.analysis = "Retrospective exploratory analysis without multiplicity adjustment.";
    }
    return a;
  },
  kind(r: PoolRow) {
    if (r.endpointType === "safety") return "safety";
    if (r.subgroup || r.analysis === "exploratory" || r.id === "p662-tmm2-mrd-itt" || r.id === "p662-r307-pfs-9m" || r.id === "p662-r307-pfs-med" || r.id === "p662-tmm2-pfs-med") {
      return "rate";
    }
    return r.kind === "relative-effect" ? "effect" : "rate";
  },
  inference(r: PoolRow, { design }) {
    if (design.comparatorKind === "none") return "single-arm";
    if (r.subgroup) return "randomized-subgroup";
    return descriptiveAnalysis(r) ? "rate-description" : "randomized-comparison";
  },
  uncontrolled: {
    when: (_r, { design }) => design.comparatorKind === "none",
    note: "No concurrent control arm.",
  },
};

export const pool662 = definePool({
  pool: 662,
  results: batch,
  designs,
  limits,
  additions,
  rules,
  readings: [
    // TOURMALINE-MM2 (33763699)
    [
      "p662-tmm2-pfs-hr",
      "tmm2",
      "progression-free-survival",
      "tmm2Primary",
      "In TOURMALINE-MM2 in transplant-ineligible newly diagnosed multiple myeloma (n = 705), adding ixazomib to lenalidomide and dexamethasone gave an independent review committee-assessed progression-free survival hazard ratio of 0.830 (95% CI 0.676 to 1.018; P = 0.073; 169 versus 209 events), crossing no effect.",
    ],
    [
      "p662-tmm2-pfs-med",
      "tmm2",
      "progression-free-survival",
      "tmm2Primary",
      "In TOURMALINE-MM2 in transplant-ineligible newly diagnosed multiple myeloma, median independent review committee-assessed progression-free survival was 35.3 months with ixazomib-Rd (n = 351; 169 events) versus 21.8 months with placebo-Rd (n = 354; 209 events) after 53.3 and 55.8 months median follow-up.",
    ],
    [
      "p662-tmm2-os-hr",
      "tmm2",
      "overall-survival",
      "tmm2Os",
      "In TOURMALINE-MM2 in transplant-ineligible newly diagnosed multiple myeloma (n = 705), overall survival showed a hazard ratio of 0.998 (95% CI 0.790 to 1.261; 136 versus 148 deaths) after approximately 58 months median follow-up, crossing no effect.",
    ],
    [
      "p662-tmm2-cr",
      "tmm2",
      "complete-response-or-better",
      "tmm2Secondary",
      "In TOURMALINE-MM2 in transplant-ineligible newly diagnosed multiple myeloma, confirmed complete response including stringent complete response occurred in 90 of 351 patients (25.6%, 95% CI 21.2 to 30.5) with ixazomib-Rd versus 50 of 354 (14.1%, 95% CI 10.7 to 18.2) with placebo-Rd (nominal P < 0.001).",
    ],
    [
      "p662-tmm2-orr",
      "tmm2",
      "objective-response",
      "tmm2Secondary",
      "In TOURMALINE-MM2 in transplant-ineligible newly diagnosed multiple myeloma, confirmed overall response occurred in 288 of 351 patients (82.1%, 95% CI 77.6 to 85.9) with ixazomib-Rd versus 282 of 354 (79.7%, 95% CI 75.1 to 83.7) with placebo-Rd (P = 0.436).",
    ],
    [
      "p662-tmm2-mrd-itt",
      "tmm2",
      "mrd-negativity",
      "tmm2Secondary",
      "In TOURMALINE-MM2 in transplant-ineligible newly diagnosed multiple myeloma, overall minimal residual disease-negative rates by flow cytometry in the intention-to-treat population were 15.1% with ixazomib-Rd (n = 351) versus 6.8% with placebo-Rd (n = 354).",
    ],
    [
      "p662-tmm2-pfs-hrcyto",
      "tmm2",
      "progression-free-survival",
      "tmm2Subgroup",
      "In the prespecified expanded high-risk cytogenetics subgroup of TOURMALINE-MM2, progression-free survival hazard ratio was 0.690 (95% CI 0.506 to 0.941; P = 0.019; median 23.8 versus 18.0 months) with ixazomib-Rd versus placebo-Rd.",
    ],
    [
      "p662-tmm2-pfs-age75",
      "tmm2",
      "progression-free-survival",
      "tmm2Subgroup",
      "In the prespecified subgroup aged under 75 years in TOURMALINE-MM2, progression-free survival hazard ratio was 0.799 (95% CI 0.608 to 1.049; P = 0.106; median 41.4 versus 26.2 months) with ixazomib-Rd versus placebo-Rd, crossing no effect.",
    ],
    [
      "p662-tmm2-pfs-crcl60",
      "tmm2",
      "progression-free-survival",
      "tmm2Subgroup",
      "In the prespecified subgroup with baseline creatinine clearance above 60 mL/min in TOURMALINE-MM2, progression-free survival hazard ratio was 0.992 (95% CI 0.754 to 1.305; P = 0.955; median 31.8 versus 30.8 months) with ixazomib-Rd versus placebo-Rd, crossing no effect.",
    ],
    [
      "p662-tmm2-ae-g3",
      "tmm2",
      "adverse-event",
      "tmm2Safety",
      "In the TOURMALINE-MM2 safety population, grade 3 or higher treatment-emergent adverse events occurred in 312 of 354 patients (88.1%) with ixazomib-Rd versus 284 of 349 (81.4%) with placebo-Rd.",
    ],
    [
      "p662-tmm2-ae-sae",
      "tmm2",
      "adverse-event",
      "tmm2Safety",
      "In the TOURMALINE-MM2 safety population, serious treatment-emergent adverse events occurred in 233 of 354 patients (65.8%) with ixazomib-Rd versus 218 of 349 (62.5%) with placebo-Rd.",
    ],
    [
      "p662-tmm2-ae-disc-full",
      "tmm2",
      "treatment-discontinuation",
      "tmm2Safety",
      "In the TOURMALINE-MM2 safety population, treatment-emergent adverse events resulted in discontinuation of the full study drug regimen in 124 of 354 patients (35.0%) with ixazomib-Rd versus 94 of 349 (26.9%) with placebo-Rd.",
    ],
    [
      "p662-tmm2-ae-death",
      "tmm2",
      "adverse-event",
      "tmm2Safety",
      "In the TOURMALINE-MM2 safety population, on-study deaths occurred in 27 of 354 patients (7.6%) with ixazomib-Rd versus 22 of 349 (6.3%) with placebo-Rd.",
    ],
    // MONALEESA PAM50 (33769862)
    [
      "p662-ml-pfs-her2e",
      "monaleesaPam50",
      "progression-free-survival",
      "mlExploratory",
      "In the pooled MONALEESA-2, MONALEESA-3, and MONALEESA-7 PAM50 HER2-enriched subgroup (n = 147) of HR-positive, HER2-negative advanced breast cancer, ribociclib plus endocrine therapy had a progression-free survival hazard ratio of 0.39 (95% CI 0.25 to 0.60; P < 0.001) versus placebo plus endocrine therapy.",
    ],
    [
      "p662-ml-pfs-lumb",
      "monaleesaPam50",
      "progression-free-survival",
      "mlExploratory",
      "In the pooled MONALEESA-2, MONALEESA-3, and MONALEESA-7 PAM50 luminal B subgroup (n = 278) of HR-positive, HER2-negative advanced breast cancer, ribociclib plus endocrine therapy had a progression-free survival hazard ratio of 0.52 (95% CI 0.38 to 0.72; P < 0.001) versus placebo plus endocrine therapy.",
    ],
    [
      "p662-ml-pfs-luma",
      "monaleesaPam50",
      "progression-free-survival",
      "mlExploratory",
      "In the pooled MONALEESA-2, MONALEESA-3, and MONALEESA-7 PAM50 luminal A subgroup (n = 542) of HR-positive, HER2-negative advanced breast cancer, ribociclib plus endocrine therapy had a progression-free survival hazard ratio of 0.63 (95% CI 0.49 to 0.83; P < 0.001) versus placebo plus endocrine therapy.",
    ],
    [
      "p662-ml-pfs-normal",
      "monaleesaPam50",
      "progression-free-survival",
      "mlExploratory",
      "In the pooled MONALEESA-2, MONALEESA-3, and MONALEESA-7 PAM50 normal-like subgroup (n = 163) of HR-positive, HER2-negative advanced breast cancer, ribociclib plus endocrine therapy had a progression-free survival hazard ratio of 0.47 (95% CI 0.30 to 0.72; P < 0.001) versus placebo plus endocrine therapy.",
    ],
    [
      "p662-ml-pfs-basal",
      "monaleesaPam50",
      "progression-free-survival",
      "mlBasal",
      "In the pooled MONALEESA-2, MONALEESA-3, and MONALEESA-7 PAM50 basal-like subgroup (n = 30) of HR-positive, HER2-negative advanced breast cancer, ribociclib plus endocrine therapy had a progression-free survival hazard ratio of 1.15 (95% CI 0.46 to 2.83; P = 0.77) versus placebo plus endocrine therapy, crossing no effect.",
    ],
    [
      "p662-ml-orr-her2e",
      "monaleesaPam50",
      "objective-response",
      "mlExploratory",
      "In the pooled MONALEESA-2, MONALEESA-3, and MONALEESA-7 PAM50 HER2-enriched subgroup of HR-positive, HER2-negative advanced breast cancer, objective response rate was 40.0% with ribociclib versus 9.6% with placebo (P < 0.001).",
    ],
    [
      "p662-ml-orr-lumb",
      "monaleesaPam50",
      "objective-response",
      "mlExploratory",
      "In the pooled MONALEESA-2, MONALEESA-3, and MONALEESA-7 PAM50 luminal B subgroup of HR-positive, HER2-negative advanced breast cancer, objective response rate was 51.9% with ribociclib versus 29.8% with placebo (P < 0.001).",
    ],
    // IMscin001 Part 1 (33788415)
    [
      "p662-imscin-ae-g34-all",
      "imscinSc",
      "adverse-event",
      "imscinSingleArm",
      "In IMscin001 Part 1 in platinum-pretreated advanced non-small-cell lung cancer, grade 3 or 4 adverse events occurred in 14 of 67 patients (20.9%) receiving subcutaneous followed by intravenous atezolizumab.",
    ],
    [
      "p662-imscin-trae-g34-all",
      "imscinSc",
      "adverse-event",
      "imscinSingleArm",
      "In IMscin001 Part 1 in platinum-pretreated advanced non-small-cell lung cancer, treatment-related grade 3 or 4 adverse events occurred in 8 of 67 patients (11.9%) receiving subcutaneous followed by intravenous atezolizumab.",
    ],
    [
      "p662-imscin-ae-g5-all",
      "imscinSc",
      "adverse-event",
      "imscinSingleArm",
      "In IMscin001 Part 1 in platinum-pretreated advanced non-small-cell lung cancer, grade 5 adverse events occurred in 4 of 67 patients (6.0%) receiving subcutaneous followed by intravenous atezolizumab.",
    ],
    [
      "p662-imscin-ae-disc",
      "imscinSc",
      "treatment-discontinuation",
      "imscinSingleArm",
      "In IMscin001 Part 1 in platinum-pretreated advanced non-small-cell lung cancer, adverse events leading to atezolizumab discontinuation occurred in 0 of 13 patients in cohort 1, 1 of 15 (6.7%) in cohort 2, and 2 of 39 (5.1%) in cohort 3.",
    ],
    // RATIONALE-307 (33792623)
    [
      "p662-r307-pfs-ac",
      "r307AC",
      "progression-free-survival",
      "r307Primary",
      "In RATIONALE-307 in untreated stage IIIB or IV squamous non-small-cell lung cancer, tislelizumab plus paclitaxel and carboplatin (arm A, n = 120) prolonged independent review committee-assessed progression-free survival versus paclitaxel and carboplatin alone (arm C, n = 121; hazard ratio 0.524, 95% CI 0.370 to 0.742; one-sided P < 0.001).",
    ],
    [
      "p662-r307-pfs-bc",
      "r307BC",
      "progression-free-survival",
      "r307Primary",
      "In RATIONALE-307 in untreated stage IIIB or IV squamous non-small-cell lung cancer, tislelizumab plus nab-paclitaxel and carboplatin (arm B, n = 119) prolonged independent review committee-assessed progression-free survival versus paclitaxel and carboplatin alone (arm C, n = 121; hazard ratio 0.478, 95% CI 0.336 to 0.679; one-sided P < 0.001).",
    ],
    [
      "p662-r307-pfs-med",
      "r307AC",
      "progression-free-survival",
      "r307Primary",
      "In RATIONALE-307 in untreated stage IIIB or IV squamous non-small-cell lung cancer, median independent review committee-assessed progression-free survival was 7.6 months in arm A (95% CI 6.0 to 9.8; n = 120) and 7.6 months in arm B (95% CI 5.8 to 11.0; n = 119) versus 5.5 months in arm C (95% CI 4.2 to 5.7; n = 121).",
    ],
    [
      "p662-r307-pfs-9m",
      "r307AC",
      "progression-free-survival",
      "r307Secondary",
      "In RATIONALE-307 in untreated stage IIIB or IV squamous non-small-cell lung cancer, 9-month independent review committee-assessed progression-free survival rates were 41.7% (95% CI 30.9 to 52.1) in arm A and 47.2% (95% CI 36.5 to 57.2) in arm B versus 17.5% (95% CI 9.8 to 26.9) in arm C.",
    ],
    [
      "p662-r307-orr",
      "r307AC",
      "objective-response",
      "r307Secondary",
      "In RATIONALE-307 in untreated stage IIIB or IV squamous non-small-cell lung cancer, confirmed objective response rates by independent review committee were 73% (95% CI 63.6 to 80.3; n = 120) in arm A and 75% (95% CI 66.0 to 82.3; n = 119) in arm B versus 50% (95% CI 40.4 to 58.8; n = 121) in arm C.",
    ],
    [
      "p662-r307-trae-g3",
      "r307AC",
      "adverse-event",
      "r307Safety",
      "In the RATIONALE-307 safety analysis set, grade 3 or higher treatment-related adverse events occurred in 103 of 120 patients (85.8%) in arm A, 99 of 118 (83.9%) in arm B, and 94 of 117 (80.3%) in arm C.",
    ],
    [
      "p662-r307-sae",
      "r307AC",
      "adverse-event",
      "r307Safety",
      "In the RATIONALE-307 safety analysis set, serious treatment-emergent adverse events occurred in 44 of 120 patients (36.7%) in arm A, 45 of 118 (38.1%) in arm B, and 29 of 117 (24.8%) in arm C.",
    ],
    [
      "p662-r307-ae-disc",
      "r307AC",
      "treatment-discontinuation",
      "r307Safety",
      "In the RATIONALE-307 safety analysis set, discontinuation of any treatment component due to treatment-emergent adverse events occurred in 15 of 120 patients (12.5%) in arm A, 35 of 118 (29.7%) in arm B, and 18 of 117 (15.4%) in arm C.",
    ],
    [
      "p662-r307-ae-death",
      "r307AC",
      "adverse-event",
      "r307Safety",
      "In the RATIONALE-307 safety analysis set, treatment-emergent adverse events leading to death occurred in 4 of 120 patients (3.3%) in arm A, 5 of 118 (4.2%) in arm B, and 5 of 117 (4.3%) in arm C.",
    ],
  ],
});
