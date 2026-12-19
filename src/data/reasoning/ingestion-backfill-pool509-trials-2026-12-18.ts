import batch from "../paper-results-fulltext-pool509-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const designs = {
  pmbl: {"slice": "dlbcl-treatment", "population": {"cancer": "primary-mediastinal-b-cell-lymphoma"}, "intervention": [{"kind": "strategy", "id": "pet-guided-consolidation"}], "comparator": [], "comparatorKind": "none"},
  scans: {"slice": "dlbcl-treatment", "population": {"cancer": "primary-mediastinal-b-cell-lymphoma"}, "intervention": [{"kind": "observation", "id": "interim-pet-response"}], "comparator": [], "comparatorKind": "observation"},
  bulk: {"slice": "dlbcl-treatment", "population": {"cancer": "primary-mediastinal-b-cell-lymphoma"}, "intervention": [{"kind": "observation", "id": "bulk-pmbl"}], "comparator": [{"kind": "observation", "id": "bulk-reference"}], "comparatorKind": "observation"},
  ipi: {"slice": "dlbcl-treatment", "population": {"cancer": "primary-mediastinal-b-cell-lymphoma"}, "intervention": [{"kind": "observation", "id": "ipi-pmbl"}], "comparator": [{"kind": "observation", "id": "ipi-reference"}], "comparatorKind": "observation"},
  alk: {"slice": "neuroblastoma-treatment", "population": {"cancer": "neuroblastoma", "nblSetting": ["high"]}, "intervention": [{"kind": "observation", "id": "alk-altered"}], "comparator": [{"kind": "observation", "id": "alk-wild-type"}], "comparatorKind": "observation"},
  amp: {"slice": "neuroblastoma-treatment", "population": {"cancer": "neuroblastoma", "nblSetting": ["high"]}, "intervention": [{"kind": "observation", "id": "amp-altered"}], "comparator": [{"kind": "observation", "id": "amp-wild-type"}], "comparatorKind": "observation"},
  mut: {"slice": "neuroblastoma-treatment", "population": {"cancer": "neuroblastoma", "nblSetting": ["high"]}, "intervention": [{"kind": "observation", "id": "mut-altered"}], "comparator": [{"kind": "observation", "id": "mut-wild-type"}], "comparatorKind": "observation"},
  stage: {"slice": "neuroblastoma-treatment", "population": {"cancer": "neuroblastoma", "nblSetting": ["high"]}, "intervention": [{"kind": "observation", "id": "stage-altered"}], "comparator": [{"kind": "observation", "id": "stage-wild-type"}], "comparatorKind": "observation"},
  ras: {"slice": "neuroblastoma-treatment", "population": {"cancer": "neuroblastoma", "nblSetting": ["high"]}, "intervention": [{"kind": "observation", "id": "ras-altered"}], "comparator": [{"kind": "observation", "id": "ras-wild-type"}], "comparatorKind": "observation"},
  mycn: {"slice": "neuroblastoma-treatment", "population": {"cancer": "neuroblastoma", "nblSetting": ["high"]}, "intervention": [{"kind": "observation", "id": "mycn-altered"}], "comparator": [{"kind": "observation", "id": "mycn-wild-type"}], "comparatorKind": "observation"},
  atrx: {"slice": "neuroblastoma-treatment", "population": {"cancer": "neuroblastoma", "nblSetting": ["high"]}, "intervention": [{"kind": "observation", "id": "atrx-altered"}], "comparator": [{"kind": "observation", "id": "atrx-wild-type"}], "comparatorKind": "observation"},
  keynote: {"slice": "metastatic-prostate", "population": {"cancer": "prostate", "prostateDiseaseState": ["mcrpc"], "priorArpi": ["given"], "performanceStatus": ["0-1"]}, "intervention": ["pembrolizumab", "docetaxel", "prednisone"], "comparator": ["docetaxel", "prednisone"], "comparatorKind": "placebo"},
  gilt: {"slice": "aml-mds-treatment", "population": {"cancer": "aml", "amlSetting": ["relapsed-refractory"], "flt3Status": ["itd-positive", "tkd-only"]}, "intervention": ["gilteritinib"], "comparator": [{"kind": "strategy", "id": "salvage-chemotherapy"}], "comparatorKind": "active"}
} as const satisfies Record<string, PoolDesign>;

const limits = {
  "pmbl": "This post hoc analysis followed selected patients eligible for transplantation. The report does not specify the survival time origin.",
  "scan": "The researchers chose subsequent treatment using the scan. These post hoc groups differ in treatment and response, so the comparison cannot separate their effects.",
  "model": "This post hoc model adjusted for tumour bulk, age-adjusted prognostic index and interim scan response. The report does not give the fitted sample size or survival time origin.",
  "gene": "This comparison depends on which tumours were available for sequencing. The genetic groups were not randomised, other tumour features differed and the survival time origin was unavailable.",
  "small": "This subgroup was small and the analysis compared tumour features measured at diagnosis. It cannot establish a treatment effect or a difference between subgroups.",
  "rp": "The investigators tested this outcome at the first interim analysis. It missed the planned one-sided significance boundary and the confidence interval crosses no effect.",
  "os": "At final analysis the confidence interval crossed no effect. The trial did not establish a survival advantage.",
  "pd": "The trial lacked power to test treatment effects within biomarker groups. Classification could change between cutoffs. These estimates cannot establish a difference in benefit between groups.",
  "resp": "The investigators assessed this secondary outcome only in participants with the relevant baseline measurement.",
  "safe": "The safety analysis included participants who started treatment. Either drug could continue after the other stopped, so stopping one drug need not mean stopping both.",
  "stopped": "These figures cover all reasons for stopping treatment. They do not isolate adverse effects.",
  "china": "The China analysis was planned but exploratory. The trial stopped early and the authors made no adjustment for multiple comparisons. This does not test for differences between regions.",
  "other": "This small post hoc regional analysis used an early cutoff without adjustment for multiple comparisons. It cannot establish a difference between regions.",
  "tox": "Only treated participants contributed to safety. They generally took gilteritinib for longer than chemotherapy. The percentages do not account for exposure time or establish differences between regions."
};

// The COMMODORE rows here come from its exploratory regional analysis. Keep the randomised
// comparison within each region without claiming an effect across the trial.
const subgroupKind = (design: PoolDesign): "rate" | "effect" => design === designs.gilt ? "rate" : "effect";

// Each report gives the same overall-survival comparison in three disjoint groups.
// Show the full set together without treating the groups as independent trials or
// interpreting a difference between point estimates as a test of interaction.
function survivalByGroup(
  id: string, design: typeof designs.keynote | typeof designs.gilt, statement: string,
  groups: { result: string; limit: string; unplannedOrUnclear?: boolean; crossesNull?: boolean }[],
): Omit<SliceAdditions[string], "cohorts"> {
  const { population, comparatorKind } = design;
  const kind = subgroupKind(design);
  const arms = { intervention: [...design.intervention], comparator: [...design.comparator] };
  return {
    bindings: groups.map(({ result }) => ({ result, population, ...arms, comparatorKind, endpoint: "overall-survival" })),
    claims: [{
      id, statement, kind, situation: population, ...arms,
      outcome: { endpoint: "overall-survival", timeOrigin: "randomization" },
      evidence: groups.map(({ result, limit, unplannedOrUnclear, crossesNull }) => ({
        result, direction: "supports", inference: "randomized-subgroup",
        applicability: {
          analysis: limit,
          ...(unplannedOrUnclear ? { subgroup: limit } : {}),
          ...(kind === "effect" && crossesNull ? { imprecise: "The confidence interval includes both benefit and harm." } : {}),
        },
      })),
    }],
    defeaters: groups.map(({ result, limit }) => ({
      id: result + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    })),
  };
}

const additions = {
  "dlbcl-treatment": { cohorts: [
    {"id": "p509-review", "n": 620, "description": "GAINED participants with central pathology review", "trial": "gained"},
    {"id": "p509-pmbl", "n": 138, "description": "Newly diagnosed primary mediastinal B-cell lymphoma in GAINED", "trial": "gained", "containedIn": "p509-review"},
    {"id": "p509-scans", "n": 128, "description": "Participants with paired interim scan classifications", "trial": "gained", "containedIn": "p509-pmbl"}
  ], bindings: [], claims: [], defeaters: [] },
  "neuroblastoma-treatment": { cohorts: [
    {"id": "p509-tissue", "n": 250, "description": "Diagnostic tumour tissue available", "trial": "anbl0532", "containedIn": "nbl-eligible"},
    {"id": "p509-seq", "n": 242, "description": "High-risk neuroblastoma with a diagnostic tumour sample sequenced in ANBL0532", "trial": "anbl0532", "containedIn": "p509-tissue"},
    {"id": "p509-stage", "n": 25, "description": "Stage three tumours in the analysis", "trial": "anbl0532", "containedIn": "p509-seq"},
    {"id": "p509-mycn", "n": 122, "description": "Tumours with MYCN amplification", "trial": "anbl0532", "containedIn": "p509-seq"}
  ], bindings: [], claims: [], defeaters: [] },
  "metastatic-prostate": { cohorts: [
    {"id": "p509-itt", "n": 1030, "description": "Metastatic castration-resistant prostate cancer after an androgen receptor pathway inhibitor in KEYNOTE-921", "trial": "keynote-921"},
    {"id": "p509-safe", "n": 1028, "description": "Participants receiving at least one dose", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-meas", "n": 424, "description": "Measurable disease at baseline", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-psa", "n": 960, "description": "Baseline prostate-specific antigen measurement", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-rpfs-pos", "description": "positive PD-L1 status at interim analysis", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-rpfs-neg", "description": "negative PD-L1 status at interim analysis", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-rpfs-unk", "description": "unevaluable or unknown PD-L1 status at interim analysis", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-os-pos", "description": "positive PD-L1 status at final analysis", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-os-neg", "description": "negative PD-L1 status at final analysis", "trial": "keynote-921", "containedIn": "p509-itt"},
    {"id": "p509-os-unk", "description": "unevaluable or unknown PD-L1 status at final analysis", "trial": "keynote-921", "containedIn": "p509-itt"}
  ],
    ...survivalByGroup(
      "40043230-os-by-pdl1", designs.keynote,
      "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, the hazard ratios for death with pembrolizumab versus placebo alongside docetaxel and prednisone were 0.71 (95% confidence interval 0.51 to 0.98) for PD-L1-positive disease, 0.99 (0.81 to 1.21) for PD-L1-negative disease and 0.72 (0.38 to 1.34) for unevaluable or unknown status.",
      [
        { result: "40043230-os-pos", limit: limits.pd, unplannedOrUnclear: true },
        { result: "40043230-os-neg", limit: limits.pd, unplannedOrUnclear: true, crossesNull: true },
        { result: "40043230-os-unk", limit: limits.pd, unplannedOrUnclear: true, crossesNull: true },
      ],
    ),
  },
  "aml-mds-treatment": { cohorts: [
    {"id": "p509-all", "n": 234, "description": "Relapsed or refractory FLT3-mutated acute myeloid leukaemia after initial treatment at the COMMODORE interim cutoff", "trial": "nct03182244"},
    {"id": "p509-china", "n": 151, "description": "Participants randomised in China", "trial": "nct03182244", "containedIn": "p509-all"},
    {"id": "p509-china-safe", "n": 135, "description": "Participants treated in China", "trial": "nct03182244", "containedIn": "p509-china"},
    {"id": "p509-sea", "n": 50, "description": "Participants randomised in South-East Asia", "trial": "nct03182244", "containedIn": "p509-all"},
    {"id": "p509-sea-safe", "n": 49, "description": "Participants treated in South-East Asia", "trial": "nct03182244", "containedIn": "p509-sea"},
    {"id": "p509-russia", "n": 33, "description": "Participants randomised in Russia", "trial": "nct03182244", "containedIn": "p509-all"}
  ],
    ...survivalByGroup(
      "40063243-os-by-region", designs.gilt,
      "In COMMODORE for relapsed or refractory FLT3-mutated acute myeloid leukaemia, the hazard ratios for death with gilteritinib versus salvage chemotherapy were 0.614 (95% confidence interval 0.385 to 0.981) in China, 0.887 (0.427 to 1.843) in South-East Asia and 0.271 (0.111 to 0.662) in Russia.",
      [
        { result: "40063243-china-os", limit: limits.china },
        { result: "40063243-sea-os", limit: limits.other + " The confidence interval includes both benefit and harm.", unplannedOrUnclear: true },
        { result: "40063243-russia-os", limit: limits.other, unplannedOrUnclear: true },
      ],
    ),
  }
} as const satisfies SliceAdditions;

// PET response and tumour genotype were measured, even though the parent trials randomised treatment.
export const pool509 = definePool({
  pool: 509, results: batch, additions, designs, limits,
  rules: {
    kind: (r, { design }) => r.endpointType === "safety" ? "safety"
      : r.groupBasis === "measured-characteristic" ? "prognosis"
      : r.groupBasis === "single-group" ? "rate"
      : r.subgroup ? subgroupKind(design) : "effect",
    inference: r => r.endpointType === "safety" ? "rate-description" : r.groupBasis === "measured-characteristic" ? "prognostic-association" : r.groupBasis === "single-group" ? "observational-rate" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: { when: r => r.groupBasis === "single-group", note: "There was no comparison group for this estimate." },
  },
  readings: [
    ["40030008-pfs2", "pmbl", "progression-free-survival", "pmbl", "In GAINED, estimated progression-free survival at 2 years was 86.2% (95% confidence interval 79.2 to 91%) among 138 people with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided care."],
    ["40030008-pfs4", "pmbl", "progression-free-survival", "pmbl", "In GAINED, estimated progression-free survival at 4 years was 83.9% (95% confidence interval 76.5 to 89.1%) among 138 people with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided care."],
    ["40030008-os2", "pmbl", "overall-survival", "pmbl", "In GAINED, estimated overall survival at 2 years was 93.2% (95% confidence interval 87.3 to 96.4%) among 138 people with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided care."],
    ["40030008-os4", "pmbl", "overall-survival", "pmbl", "In GAINED, estimated overall survival at 4 years was 90.8% (95% confidence interval 84.3 to 94.7%) among 138 people with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided care."],
    ["40030008-scan-pfs", "scans", "progression-free-survival", "scan", "In GAINED, estimated 2-year progression-free survival among 128 people with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided treatment was 93.5% with two negative scans, 82.4% after a positive then negative scan and 58.8% with a positive scan after four cycles."],
    ["40030008-scan-os", "scans", "overall-survival", "scan", "In GAINED, estimated 2-year overall survival among 128 people with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided treatment was 96% with two negative scans, 90.9% after a positive then negative scan and 85.6% with a positive scan after four cycles."],
    ["40030008-bulk-3", "bulk", "progression-free-survival", "model", "Among GAINED participants with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided treatment, a mass larger than 10 cm compared with a mass of 10 cm or less carried an adjusted hazard ratio of 4.388 (95% confidence interval 1.275 to 15.106) for progression-free survival."],
    ["40030008-bulk-4", "bulk", "overall-survival", "model", "Among GAINED participants with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided treatment, a mass larger than 10 cm compared with a mass of 10 cm or less carried an adjusted hazard ratio of 1.908 (95% confidence interval 0.496 to 7.341) for overall survival."],
    ["40030008-ipi-3", "ipi", "progression-free-survival", "model", "Among GAINED participants with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided treatment, an age-adjusted prognostic index of two or three compared with a lower score carried an adjusted hazard ratio of 2.303 (95% confidence interval 0.817 to 6.495) for progression-free survival."],
    ["40030008-ipi-4", "ipi", "overall-survival", "model", "Among GAINED participants with newly diagnosed primary mediastinal B-cell lymphoma receiving scan-guided treatment, an age-adjusted prognostic index of two or three compared with a lower score carried an adjusted hazard ratio of 4.292 (95% confidence interval 0.885 to 20.809) for overall survival."],
    ["40036726-alk-efs", "alk", "event-free-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, any ALK alteration versus wild-type ALK at diagnosis gave a hazard ratio of 1.556 (95% confidence interval 1.071 to 2.261) for event-free survival."],
    ["40036726-alk-efs-five", "alk", "event-free-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, estimated 5-year event-free survival was 34.9% among 60 with any ALK alteration and 50.6% among 182 with wild-type ALK at diagnosis."],
    ["40036726-alk-os", "alk", "overall-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, any ALK alteration versus wild-type ALK at diagnosis gave a hazard ratio of 1.992 (95% confidence interval 1.337 to 2.967) for overall survival."],
    ["40036726-alk-os-five", "alk", "overall-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, estimated 5-year overall survival was 37.7% among 60 with any ALK alteration and 66.3% among 182 with wild-type ALK at diagnosis."],
    ["40036726-amp-efs", "amp", "event-free-survival", "small", "Among ANBL0532 participants with high-risk neuroblastoma, ALK amplification versus wild-type ALK at diagnosis gave a hazard ratio of 2.021 (95% confidence interval 0.884 to 4.619) for event-free survival."],
    ["40036726-amp-efs-five", "amp", "event-free-survival", "small", "Among ANBL0532 participants with high-risk neuroblastoma, estimated 5-year event-free survival was 25% among 8 with ALK amplification and 50.6% among 182 with wild-type ALK at diagnosis."],
    ["40036726-amp-os", "amp", "overall-survival", "small", "Among ANBL0532 participants with high-risk neuroblastoma, ALK amplification versus wild-type ALK at diagnosis gave a hazard ratio of 3.018 (95% confidence interval 1.31 to 6.951) for overall survival."],
    ["40036726-amp-os-five", "amp", "overall-survival", "small", "Among ANBL0532 participants with high-risk neuroblastoma, estimated 5-year overall survival was 25% among 8 with ALK amplification and 66.3% among 182 with wild-type ALK at diagnosis."],
    ["40036726-mut-efs", "mut", "event-free-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, activating ALK mutations at a variant allele frequency of at least 5% versus wild-type ALK at diagnosis gave a hazard ratio of 1.539 (95% confidence interval 0.997 to 2.377) for event-free survival."],
    ["40036726-mut-efs-five", "mut", "event-free-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, estimated 5-year event-free survival was 33.2% among 40 with activating ALK mutations at a variant allele frequency of at least 5% and 50.6% among 182 with wild-type ALK at diagnosis."],
    ["40036726-mut-os", "mut", "overall-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, activating ALK mutations at a variant allele frequency of at least 5% versus wild-type ALK at diagnosis gave a hazard ratio of 1.966 (95% confidence interval 1.24 to 3.118) for overall survival."],
    ["40036726-mut-os-five", "mut", "overall-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, estimated 5-year overall survival was 37.7% among 40 with activating ALK mutations at a variant allele frequency of at least 5% and 66.3% among 182 with wild-type ALK at diagnosis."],
    ["40036726-stage-efs", "stage", "event-free-survival", "small", "Among ANBL0532 participants with stage 3 high-risk neuroblastoma, any ALK alteration versus wild-type ALK at diagnosis gave a hazard ratio of 2.75 (95% confidence interval 0.532 to 14.216) for event-free survival."],
    ["40036726-stage-efs-five", "stage", "event-free-survival", "small", "Among ANBL0532 participants with stage 3 high-risk neuroblastoma, estimated 5-year event-free survival was 60.6% among 13 with any ALK alteration and 83.3% among 12 with wild-type ALK at diagnosis."],
    ["40036726-stage-os", "stage", "overall-survival", "small", "Among ANBL0532 participants with stage 3 high-risk neuroblastoma, any ALK alteration versus wild-type ALK at diagnosis gave a hazard ratio of 5.572 (95% confidence interval 0.649 to 47.808) for overall survival."],
    ["40036726-stage-os-five", "stage", "overall-survival", "small", "Among ANBL0532 participants with stage 3 high-risk neuroblastoma, estimated 5-year overall survival was 59.8% among 13 with any ALK alteration and 91.7% among 12 with wild-type ALK at diagnosis."],
    ["40036726-ras-efs", "ras", "event-free-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, activating RAS pathway mutations at a variant allele frequency of at least 5% versus wild-type RAS pathway at diagnosis gave a hazard ratio of 2.508 (95% confidence interval 1.023 to 6.15) for event-free survival."],
    ["40036726-ras-os", "ras", "overall-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, activating RAS pathway mutations at a variant allele frequency of at least 5% versus wild-type RAS pathway at diagnosis gave a hazard ratio of 3.021 (95% confidence interval 1.221 to 7.474) for overall survival."],
    ["40036726-mycn-efs", "mycn", "event-free-survival", "small", "Among ANBL0532 participants with MYCN-amplified high-risk neuroblastoma, ALK mutations at a variant allele frequency of at least 5% versus wild-type ALK at diagnosis gave a hazard ratio of 1.897 (95% confidence interval 1.088 to 3.306) for event-free survival."],
    ["40036726-mycn-os", "mycn", "overall-survival", "small", "Among ANBL0532 participants with MYCN-amplified high-risk neuroblastoma, ALK mutations at a variant allele frequency of at least 5% versus wild-type ALK at diagnosis gave a hazard ratio of 2.367 (95% confidence interval 1.323 to 4.236) for overall survival."],
    ["40036726-atrx-efs", "atrx", "event-free-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, ATRX alterations versus wild-type ATRX at diagnosis gave a hazard ratio of 0.844 (95% confidence interval 0.466 to 1.527) for event-free survival."],
    ["40036726-atrx-os", "atrx", "overall-survival", "gene", "Among ANBL0532 participants with high-risk neuroblastoma, ATRX alterations versus wild-type ATRX at diagnosis gave a hazard ratio of 0.403 (95% confidence interval 0.138 to 1.18) for overall survival."],
    ["40043230-rpfs", "keynote", "radiographic-progression-free-survival", "rp", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, pembrolizumab versus placebo with docetaxel and prednisone gave a hazard ratio of 0.85 (95% confidence interval 0.71 to 1.01) for radiographic progression-free survival at the first interim analysis."],
    ["40043230-rpfs-median", "keynote", "radiographic-progression-free-survival", "rp", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, median radiographic progression-free survival was 8.6 months (95% confidence interval 8.3 to 10.2) with pembrolizumab and 8.3 months with placebo, both with docetaxel and prednisone."],
    ["40043230-os", "keynote", "overall-survival", "os", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, pembrolizumab versus placebo with docetaxel and prednisone gave a hazard ratio of 0.92 (95% confidence interval 0.78 to 1.09) for overall survival at final analysis."],
    ["40043230-os-median", "keynote", "overall-survival", "os", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, median overall survival was 19.6 months (95% confidence interval 18.2 to 20.9) with pembrolizumab and 19 months with placebo, both with docetaxel and prednisone."],
    ["40043230-rpfs-pos", "keynote", "radiographic-progression-free-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with positive PD-L1 status, pembrolizumab versus placebo with docetaxel and prednisone gave a hazard ratio of 0.71 (95% confidence interval 0.5 to 1) for radiographic progression-free survival at the first interim analysis."],
    ["40043230-rpfs-pos-median", "keynote", "radiographic-progression-free-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with positive PD-L1 status, median radiographic progression-free survival was 8.3 months (95% confidence interval 8.1 to 9.9) with pembrolizumab and 7.4 months with placebo, both with docetaxel and prednisone."],
    ["40043230-rpfs-neg", "keynote", "radiographic-progression-free-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with negative PD-L1 status, pembrolizumab versus placebo with docetaxel and prednisone gave a hazard ratio of 0.85 (95% confidence interval 0.69 to 1.05) for radiographic progression-free survival at the first interim analysis."],
    ["40043230-rpfs-neg-median", "keynote", "radiographic-progression-free-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with negative PD-L1 status, median radiographic progression-free survival was 9 months (95% confidence interval 8.4 to 10.3) with pembrolizumab and 8.3 months with placebo, both with docetaxel and prednisone."],
    ["40043230-rpfs-unk", "keynote", "radiographic-progression-free-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with unevaluable or unknown PD-L1 status, pembrolizumab versus placebo with docetaxel and prednisone gave a hazard ratio of 1.05 (95% confidence interval 0.46 to 2.42) for radiographic progression-free survival at the first interim analysis."],
    ["40043230-rpfs-unk-median", "keynote", "radiographic-progression-free-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with unevaluable or unknown PD-L1 status, median radiographic progression-free survival was 7.2 months (95% confidence interval 6.2 to 10.3) with pembrolizumab and 8.5 months with placebo, both with docetaxel and prednisone."],
    ["40043230-os-pos-median", "keynote", "overall-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with positive PD-L1 status, median overall survival was 19.8 months (95% confidence interval 16.2 to 22) with pembrolizumab and 14.9 months with placebo, both with docetaxel and prednisone."],
    ["40043230-os-neg-median", "keynote", "overall-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with negative PD-L1 status, median overall survival was 19.6 months (95% confidence interval 18 to 21.2) with pembrolizumab and 20.8 months with placebo, both with docetaxel and prednisone."],
    ["40043230-os-unk-median", "keynote", "overall-survival", "pd", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, in the group with unevaluable or unknown PD-L1 status, median overall survival was 19.4 months (95% confidence interval 15.8 months to an upper limit that was not reached) with pembrolizumab and 18.7 months with placebo, both with docetaxel and prednisone."],
    ["40043230-orr", "keynote", "objective-response", "resp", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 68 of 203 receiving pembrolizumab and 78 of 221 receiving placebo had an objective response among those with measurable disease. Both groups received docetaxel and prednisone."],
    ["40043230-psa-response", "keynote", "psa-response", "resp", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 211 of 474 receiving pembrolizumab and 222 of 486 receiving placebo had a confirmed prostate-specific antigen response among those with baseline measurements. Both groups received docetaxel and prednisone."],
    ["40043230-stop", "keynote", "treatment-discontinuation", "stopped", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 94% receiving pembrolizumab and 90.9% receiving placebo stopped study treatment for any reason. Both groups received docetaxel and prednisone."],
    ["40043230-all", "keynote", "adverse-event", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 312 of 514 receiving pembrolizumab and 299 of 514 receiving placebo had severe or worse adverse events of any cause. Both groups received docetaxel and prednisone."],
    ["40043230-related", "keynote", "adverse-event", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 222 of 514 receiving pembrolizumab and 188 of 514 receiving placebo had severe or worse treatment-related adverse events. Both groups received docetaxel and prednisone."],
    ["40043230-deaths", "keynote", "adverse-event", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 28 of 514 receiving pembrolizumab and 28 of 514 receiving placebo died after an adverse event of any cause. Both groups received docetaxel and prednisone."],
    ["40043230-serious", "keynote", "adverse-event", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 20.2% receiving pembrolizumab and 15.2% receiving placebo had serious treatment-related adverse events. Both groups received docetaxel and prednisone."],
    ["40043230-immune", "keynote", "adverse-event", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 6% receiving pembrolizumab and 1.2% receiving placebo had severe or worse immune-mediated adverse events. Both groups received docetaxel and prednisone."],
    ["40043230-lung", "keynote", "adverse-event", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 7% receiving pembrolizumab and 3.1% receiving placebo developed immune-mediated pneumonitis. Both groups received docetaxel and prednisone."],
    ["40043230-pneu-stop", "keynote", "treatment-discontinuation", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 2.9% receiving pembrolizumab and 0.8% receiving placebo stopped treatment because of pneumonitis. Both groups received docetaxel and prednisone."],
    ["40043230-neuro-stop", "keynote", "treatment-discontinuation", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 2.5% receiving pembrolizumab and 3.3% receiving placebo stopped treatment because of peripheral sensory neuropathy. Both groups received docetaxel and prednisone."],
    ["40043230-diarrhoea-stop", "keynote", "treatment-discontinuation", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 1.8% receiving pembrolizumab and 1.2% receiving placebo stopped treatment because of diarrhoea. Both groups received docetaxel and prednisone."],
    ["40043230-fatigue-stop", "keynote", "treatment-discontinuation", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 1% receiving pembrolizumab and 1.8% receiving placebo stopped treatment because of fatigue. Both groups received docetaxel and prednisone."],
    ["40043230-related-deaths", "keynote", "adverse-event", "safe", "In KEYNOTE-921 for previously treated metastatic castration-resistant prostate cancer, 2 of 514 receiving pembrolizumab and 7 of 514 receiving placebo died from treatment-related adverse events. Both groups received docetaxel and prednisone."],
    ["40063243-china-os-median", "gilt", "overall-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, median overall survival was 10 months among 76 assigned gilteritinib and 5.7 months among 75 assigned salvage chemotherapy."],
    ["40063243-china-os-6", "gilt", "overall-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated overall survival at 6 months was 69.3% among 76 assigned gilteritinib and 48.4% among 75 assigned salvage chemotherapy."],
    ["40063243-china-os-12", "gilt", "overall-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated overall survival at 12 months was 38.2% among 76 assigned gilteritinib and 27.7% among 75 assigned salvage chemotherapy."],
    ["40063243-china-efs", "gilt", "event-free-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, gilteritinib versus salvage chemotherapy gave a hazard ratio of 0.645 (95% confidence interval 0.427 to 0.974) for event-free survival."],
    ["40063243-china-efs-median", "gilt", "event-free-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, median event-free survival was 2.1 months among 76 assigned gilteritinib and 0.8 months among 75 assigned salvage chemotherapy."],
    ["40063243-china-efs-6", "gilt", "event-free-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 6 months was 22.9% among 76 assigned gilteritinib and 4.4% among 75 assigned salvage chemotherapy."],
    ["40063243-china-efs-12", "gilt", "event-free-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 12 months was 16.8% among 76 assigned gilteritinib and 4.4% among 75 assigned salvage chemotherapy."],
    ["40063243-china-efs-24", "gilt", "event-free-survival", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 24 months was 8.4% among 76 assigned gilteritinib and 0% among 75 assigned salvage chemotherapy."],
    ["40063243-china-cr", "gilt", "complete-response", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 12 of 76 assigned gilteritinib and 6 of 75 assigned salvage chemotherapy reached complete remission."],
    ["40063243-china-hsct", "gilt", "treatment-received", "china", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 14 of 76 assigned gilteritinib and 6 of 75 assigned salvage chemotherapy received a stem cell transplant during the study."],
    ["40063243-china-severe", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 72 of 73 on gilteritinib and 58 of 62 on salvage chemotherapy had severe or worse adverse events."],
    ["40063243-china-related-severe", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 69 of 73 on gilteritinib and 54 of 62 on salvage chemotherapy had severe or worse adverse events attributed to treatment."],
    ["40063243-china-serious", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 50 of 73 on gilteritinib and 32 of 62 on salvage chemotherapy had serious adverse events."],
    ["40063243-china-fatal", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 13 of 73 on gilteritinib and 4 of 62 on salvage chemotherapy had fatal adverse events."],
    ["40063243-china-related-fatal", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 4 of 73 on gilteritinib and 2 of 62 on salvage chemotherapy had fatal adverse events attributed to treatment."],
    ["40063243-china-withdraw", "gilt", "treatment-discontinuation", "tox", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 5 of 73 on gilteritinib and 6 of 62 on salvage chemotherapy stopped treatment because of adverse events."],
    ["40063243-china-related-withdraw", "gilt", "treatment-discontinuation", "tox", "In the COMMODORE cohort from China for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 4 of 73 on gilteritinib and 5 of 62 on salvage chemotherapy stopped treatment because of adverse events attributed to treatment."],
    ["40063243-sea-os-median", "gilt", "overall-survival", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, median overall survival was 7.8 months among 26 assigned gilteritinib and 4.7 months among 24 assigned salvage chemotherapy."],
    ["40063243-sea-os-6", "gilt", "overall-survival", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated overall survival at 6 months was 67% among 26 assigned gilteritinib and 39.6% among 24 assigned salvage chemotherapy."],
    ["40063243-sea-os-12", "gilt", "overall-survival", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated overall survival at 12 months was 24.7% among 26 assigned gilteritinib and 29.7% among 24 assigned salvage chemotherapy."],
    ["40063243-sea-efs", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, gilteritinib versus salvage chemotherapy gave a hazard ratio of 0.415 (95% confidence interval 0.208 to 0.83) for event-free survival."],
    ["40063243-sea-efs-6", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 6 months was 28.8% among 26 assigned gilteritinib and 0% among 24 assigned salvage chemotherapy."],
    ["40063243-sea-efs-12", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 12 months was 9.6% among 26 assigned gilteritinib and 0% among 24 assigned salvage chemotherapy."],
    ["40063243-sea-efs-24", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 24 months was 0% among 26 assigned gilteritinib and 0% among 24 assigned salvage chemotherapy."],
    ["40063243-sea-cr", "gilt", "complete-response", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 4 of 26 assigned gilteritinib and 3 of 24 assigned salvage chemotherapy reached complete remission."],
    ["40063243-sea-hsct", "gilt", "treatment-received", "other", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 4 of 26 assigned gilteritinib and 0 of 24 assigned salvage chemotherapy received a stem cell transplant during the study."],
    ["40063243-sea-severe", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 25 of 26 on gilteritinib and 22 of 23 on salvage chemotherapy had severe or worse adverse events."],
    ["40063243-sea-related-severe", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 19 of 26 on gilteritinib and 13 of 23 on salvage chemotherapy had severe or worse adverse events attributed to treatment."],
    ["40063243-sea-serious", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 24 of 26 on gilteritinib and 18 of 23 on salvage chemotherapy had serious adverse events."],
    ["40063243-sea-fatal", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 7 of 26 on gilteritinib and 3 of 23 on salvage chemotherapy had fatal adverse events."],
    ["40063243-sea-related-fatal", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 5 of 26 on gilteritinib and 1 of 23 on salvage chemotherapy had fatal adverse events attributed to treatment."],
    ["40063243-sea-withdraw", "gilt", "treatment-discontinuation", "tox", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 3 of 26 on gilteritinib and 1 of 23 on salvage chemotherapy stopped treatment because of adverse events."],
    ["40063243-sea-related-withdraw", "gilt", "treatment-discontinuation", "tox", "In the COMMODORE cohort from South-East Asia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 2 of 26 on gilteritinib and 0 of 23 on salvage chemotherapy stopped treatment because of adverse events attributed to treatment."],
    ["40063243-russia-os-median", "gilt", "overall-survival", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, median overall survival was 8.8 months among 14 assigned gilteritinib and 2.6 months among 19 assigned salvage chemotherapy."],
    ["40063243-russia-os-6", "gilt", "overall-survival", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated overall survival at 6 months was 92.9% among 14 assigned gilteritinib and 28.4% among 19 assigned salvage chemotherapy."],
    ["40063243-russia-efs", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, gilteritinib versus salvage chemotherapy gave a hazard ratio of 0.221 (95% confidence interval 0.08 to 0.614) for event-free survival."],
    ["40063243-russia-efs-median", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, median event-free survival was 6.2 months among 14 assigned gilteritinib and 0.6 months among 19 assigned salvage chemotherapy."],
    ["40063243-russia-efs-6", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 6 months was 50% among 14 assigned gilteritinib and 0% among 19 assigned salvage chemotherapy."],
    ["40063243-russia-efs-12", "gilt", "event-free-survival", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, estimated event-free survival at 12 months was 25.7% among 14 assigned gilteritinib and 0% among 19 assigned salvage chemotherapy."],
    ["40063243-russia-cr", "gilt", "complete-response", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 3 of 14 assigned gilteritinib and 3 of 19 assigned salvage chemotherapy reached complete remission."],
    ["40063243-russia-hsct", "gilt", "treatment-received", "other", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 5 of 14 assigned gilteritinib and 1 of 19 assigned salvage chemotherapy received a stem cell transplant during the study."],
    ["40063243-russia-severe", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 13 of 14 on gilteritinib and 18 of 19 on salvage chemotherapy had severe or worse adverse events."],
    ["40063243-russia-related-severe", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 12 of 14 on gilteritinib and 15 of 19 on salvage chemotherapy had severe or worse adverse events attributed to treatment."],
    ["40063243-russia-serious", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 10 of 14 on gilteritinib and 14 of 19 on salvage chemotherapy had serious adverse events."],
    ["40063243-russia-fatal", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 2 of 14 on gilteritinib and 8 of 19 on salvage chemotherapy had fatal adverse events."],
    ["40063243-russia-related-fatal", "gilt", "adverse-event", "tox", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 0 of 14 on gilteritinib and 4 of 19 on salvage chemotherapy had fatal adverse events attributed to treatment."],
    ["40063243-russia-withdraw", "gilt", "treatment-discontinuation", "tox", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 1 of 14 on gilteritinib and 1 of 19 on salvage chemotherapy stopped treatment because of adverse events."],
    ["40063243-russia-related-withdraw", "gilt", "treatment-discontinuation", "tox", "In the COMMODORE cohort from Russia for relapsed or refractory FLT3-mutated acute myeloid leukaemia, 0 of 14 on gilteritinib and 1 of 19 on salvage chemotherapy stopped treatment because of adverse events attributed to treatment."]
  ],
});
