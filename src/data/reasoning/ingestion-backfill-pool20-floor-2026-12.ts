// Pool 20. Reuse the original cohorts and nest the subsets reported in the full texts.
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { scans } from "./breast-survivorship/bindings";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { bct, studies } from "./mastectomy-type/bindings";
import { arms } from "./vulvar-cancer/bindings";
import { early, nodePositive, sentinelMacro, sentinelMicro, sentinelNegative, sentinelPositive } from "./vulvar-cancer/situations";

type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & { population: Situation };
const groin = { kind: "radiotherapy", id: "adjuvant-groin-radiotherapy" } as const;
const treatments = {
  mx: studies.sweden,
  mxrt: {
    population: studies.sweden.population, intervention: [...studies.sweden.intervention, { kind: "radiotherapy", id: "post-mastectomy-radiotherapy" }],
    comparator: bct, comparatorKind: "active",
  },
  review: {
    population: scans.situation, intervention: scans.intervention, comparator: scans.comparator, comparatorKind: "active",
    regimen: "More versus less intensive follow-up, varying by trial in testing or visit frequency",
  },
  ago: {
    population: nodePositive, intervention: [groin], comparator: [{ kind: "observation", id: "no-adjuvant-treatment" }],
    comparatorKind: "observation", regimen: "Groin radiotherapy with or without other fields versus no adjuvant treatment",
  },
  agoAll: { population: nodePositive, intervention: [{ kind: "procedure", id: "surgical-groin-staging" }], comparatorKind: "none" },
  safety: { population: sentinelPositive, intervention: arms.groinRadiotherapy, comparatorKind: "none" },
  negative: { population: sentinelNegative, intervention: arms.sentinel, comparatorKind: "none" },
  micro: { population: sentinelMicro, intervention: arms.sentinel, comparatorKind: "none" },
  macro: { population: sentinelMacro, intervention: arms.sentinel, comparatorKind: "none" },
  relapse: { population: early, intervention: arms.sentinel, comparatorKind: "none", regimen: "Patients who subsequently developed groin recurrence" },
  status: {
    population: early, intervention: arms.sentinel, comparator: arms.sentinel, comparatorKind: "active",
    regimen: "Sentinel node status at biopsy, negative versus micrometastases versus macrometastases",
  },
  dissection: {
    population: sentinelMacro, intervention: arms.groinDissection, comparator: arms.groinRadiotherapy, comparatorKind: "active",
    regimen: "Groin dissection with or without radiotherapy versus radiotherapy without dissection",
  },
  adjuvant: {
    population: sentinelMacro, intervention: [...arms.groinDissection, groin], comparator: arms.groinDissection, comparatorKind: "active",
  },
  observe: {
    population: sentinelMicro, intervention: [{ kind: "observation", id: "no-adjuvant-treatment" }],
    comparator: arms.groinRadiotherapy, comparatorKind: "active",
  },
} satisfies Record<string, Arm>;

type Row = [result: string, endpoint: Endpoint, kind: ClaimInput["kind"], arm: keyof typeof treatments, statement: string, limit: string];

function compile(cohorts: SliceAddition["cohorts"], rows: Row[]): SliceAddition {
  const slice: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  for (const [result, endpoint, kind, arm, statement, limit] of rows) {
    const { population, intervention, comparator, comparatorKind, regimen }: Arm = treatments[arm];
    const single = comparatorKind === "none";
    const inference = arm === "review" ? "systematic-review" : arm === "status" ? "prognostic-association"
      : arm === "agoAll" ? "observational-rate" : single ? "single-arm" : "observational-comparison";
    const id = result + "-claim";
    slice.bindings.push({ result, population, intervention, comparator, comparatorKind, regimen, endpoint });
    slice.claims.push({
      id, kind, statement, situation: population, intervention, comparator, regimen, outcome: { endpoint },
      evidence: [{ result, direction: "supports", inference,
        applicability: kind === "effect" && inference === "observational-comparison" ? { confounded: limit } : {} }],
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "There is no control group for this estimate. " + limit : limit,
    });
  }
  return slice;
}

const selection = "Women differed in tumour characteristics and health before surgery. Adjustment cannot remove all differences in who received each treatment.";
const byStage = "Treatment selection may reflect other risk factors. Separate estimates within stages cannot establish a treatment interaction.";
const detection = "More frequent testing can change when a recurrence is detected. The trials did not blind outcome assessment.";
const pooledDetection = "The pooled counts do not account for trial weights. More frequent testing can change when a recurrence is detected. The trials did not blind outcome assessment.";
const fitness = "Younger, fitter patients more often received radiation. Differences in baseline risk and missing clinical data may affect the comparison.";
const byNode = "Treatment selection may bias these estimates. The interaction test did not establish that the association differed by node count.";
const interaction = "The study may have missed differences between subgroups. Treatment choice was observational.";
const sites = "Sites can overlap and the counts combine different adjuvant treatments.";
const earlyToxicity = "The assessment covers early symptoms among patients with available toxicity data.";
const mixedCare = "This estimate combines care received within a sentinel node category and cannot isolate the effect of treatment.";
const prognosis = "Sentinel node status also influenced treatment. These groups describe prognosis and cannot establish a treatment effect.";

const stages = ["T1N0", "T1N1", "T1N2", "T2N0", "T2N1", "T2N2"];
const mastectomy = compile(stages.map(stage => ({
  id: "p20-fl-sweden-" + stage.toLowerCase(), containedIn: "mst-sweden",
  description: "Swedish national cohort, prognostic group " + stage,
})), [
  ["p20-fl-sweden-mxrt-os", "overall-survival", "effect", "mxrt", "In Sweden, the adjusted hazard ratio for death from any cause after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.24 (95% CI 1.13 to 1.37).", selection],
  ["p20-fl-sweden-mx-bcss", "breast-cancer-mortality", "effect", "mx", "In Sweden, the adjusted hazard ratio for death from breast cancer after mastectomy without radiotherapy versus breast conservation with radiotherapy was 1.66 (95% CI 1.45 to 1.90).", selection],
  ["p20-fl-sweden-mxrt-bcss", "breast-cancer-mortality", "effect", "mxrt", "In Sweden, the adjusted hazard ratio for death from breast cancer after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.26 (95% CI 1.08 to 1.46).", selection],
  ["p20-fl-sweden-t1n0-mx-os", "overall-survival", "effect", "mx", "In Sweden, among women with T1N0 disease, the adjusted hazard ratio for death from any cause after mastectomy without radiotherapy versus breast conservation with radiotherapy was 1.56 (95% CI 1.40 to 1.74).", byStage],
  ["p20-fl-sweden-t1n0-mx-bcss", "breast-cancer-mortality", "effect", "mx", "In Sweden, among women with T1N0 disease, the adjusted hazard ratio for death from breast cancer after mastectomy without radiotherapy versus breast conservation with radiotherapy was 1.68 (95% CI 1.31 to 2.15).", byStage],
  ["p20-fl-sweden-t1n0-mxrt-os", "overall-survival", "effect", "mxrt", "In Sweden, among women with T1N0 disease, the adjusted hazard ratio for death from any cause after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.37 (95% CI 1.03 to 1.84).", byStage],
  ["p20-fl-sweden-t1n0-mxrt-bcss", "breast-cancer-mortality", "effect", "mxrt", "In Sweden, among women with T1N0 disease, the adjusted hazard ratio for death from breast cancer after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.79 (95% CI 1.08 to 2.99).", byStage],
  ["p20-fl-sweden-t1n1-mx-os", "overall-survival", "effect", "mx", "In Sweden, among women with T1N1 disease, the adjusted hazard ratio for death from any cause after mastectomy without radiotherapy versus breast conservation with radiotherapy was 2.02 (95% CI 1.61 to 2.53).", byStage],
  ["p20-fl-sweden-t1n1-mx-bcss", "breast-cancer-mortality", "effect", "mx", "In Sweden, among women with T1N1 disease, the adjusted hazard ratio for death from breast cancer after mastectomy without radiotherapy versus breast conservation with radiotherapy was 0.99 (95% CI 0.60 to 1.64).", byStage],
  ["p20-fl-sweden-t1n1-mxrt-os", "overall-survival", "effect", "mxrt", "In Sweden, among women with T1N1 disease, the adjusted hazard ratio for death from any cause after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.43 (95% CI 1.13 to 1.81).", byStage],
  ["p20-fl-sweden-t1n1-mxrt-bcss", "breast-cancer-mortality", "effect", "mxrt", "In Sweden, among women with T1N1 disease, the adjusted hazard ratio for death from breast cancer after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.51 (95% CI 1.02 to 2.25).", byStage],
  ["p20-fl-sweden-t1n2-mx-os", "overall-survival", "effect", "mx", "In Sweden, among women with T1N2 disease, the adjusted hazard ratio for death from any cause after mastectomy without radiotherapy versus breast conservation with radiotherapy was 3.79 (95% CI 2.10 to 6.83).", byStage],
  ["p20-fl-sweden-t1n2-mx-bcss", "breast-cancer-mortality", "effect", "mx", "In Sweden, among women with T1N2 disease, the adjusted hazard ratio for death from breast cancer after mastectomy without radiotherapy versus breast conservation with radiotherapy was 5.05 (95% CI 2.32 to 10.95).", byStage],
  ["p20-fl-sweden-t1n2-mxrt-os", "overall-survival", "effect", "mxrt", "In Sweden, among women with T1N2 disease, the adjusted hazard ratio for death from any cause after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.31 (95% CI 0.88 to 1.96).", byStage],
  ["p20-fl-sweden-t1n2-mxrt-bcss", "breast-cancer-mortality", "effect", "mxrt", "In Sweden, among women with T1N2 disease, the adjusted hazard ratio for death from breast cancer after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.29 (95% CI 0.77 to 2.15).", byStage],
  ["p20-fl-sweden-t2n0-mx-os", "overall-survival", "effect", "mx", "In Sweden, among women with T2N0 disease, the adjusted hazard ratio for death from any cause after mastectomy without radiotherapy versus breast conservation with radiotherapy was 1.70 (95% CI 1.46 to 1.98).", byStage],
  ["p20-fl-sweden-t2n0-mx-bcss", "breast-cancer-mortality", "effect", "mx", "In Sweden, among women with T2N0 disease, the adjusted hazard ratio for death from breast cancer after mastectomy without radiotherapy versus breast conservation with radiotherapy was 1.66 (95% CI 1.29 to 2.13).", byStage],
  ["p20-fl-sweden-t2n0-mxrt-os", "overall-survival", "effect", "mxrt", "In Sweden, among women with T2N0 disease, the adjusted hazard ratio for death from any cause after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.53 (95% CI 1.17 to 2.00).", byStage],
  ["p20-fl-sweden-t2n0-mxrt-bcss", "breast-cancer-mortality", "effect", "mxrt", "In Sweden, among women with T2N0 disease, the adjusted hazard ratio for death from breast cancer after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.64 (95% CI 1.07 to 2.51).", byStage],
  ["p20-fl-sweden-t2n1-mx-os", "overall-survival", "effect", "mx", "In Sweden, among women with T2N1 disease, the adjusted hazard ratio for death from any cause after mastectomy without radiotherapy versus breast conservation with radiotherapy was 2.08 (95% CI 1.70 to 2.55).", byStage],
  ["p20-fl-sweden-t2n1-mx-bcss", "breast-cancer-mortality", "effect", "mx", "In Sweden, among women with T2N1 disease, the adjusted hazard ratio for death from breast cancer after mastectomy without radiotherapy versus breast conservation with radiotherapy was 1.53 (95% CI 1.13 to 2.08).", byStage],
  ["p20-fl-sweden-t2n1-mxrt-os", "overall-survival", "effect", "mxrt", "In Sweden, among women with T2N1 disease, the adjusted hazard ratio for death from any cause after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.32 (95% CI 1.08 to 1.60).", byStage],
  ["p20-fl-sweden-t2n1-mxrt-bcss", "breast-cancer-mortality", "effect", "mxrt", "In Sweden, among women with T2N1 disease, the adjusted hazard ratio for death from breast cancer after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.21 (95% CI 0.93 to 1.59).", byStage],
  ["p20-fl-sweden-t2n2-mx-os", "overall-survival", "effect", "mx", "In Sweden, among women with T2N2 disease, the adjusted hazard ratio for death from any cause after mastectomy without radiotherapy versus breast conservation with radiotherapy was 2.77 (95% CI 1.92 to 3.98).", byStage],
  ["p20-fl-sweden-t2n2-mx-bcss", "breast-cancer-mortality", "effect", "mx", "In Sweden, among women with T2N2 disease, the adjusted hazard ratio for death from breast cancer after mastectomy without radiotherapy versus breast conservation with radiotherapy was 2.37 (95% CI 1.47 to 3.82).", byStage],
  ["p20-fl-sweden-t2n2-mxrt-os", "overall-survival", "effect", "mxrt", "In Sweden, among women with T2N2 disease, the adjusted hazard ratio for death from any cause after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.29 (95% CI 0.95 to 1.74).", byStage],
  ["p20-fl-sweden-t2n2-mxrt-bcss", "breast-cancer-mortality", "effect", "mxrt", "In Sweden, among women with T2N2 disease, the adjusted hazard ratio for death from breast cancer after mastectomy with radiotherapy versus breast conservation with radiotherapy was 1.26 (95% CI 0.87 to 1.82).", byStage],
]);

// The review pools GIVIO and the Italian trial with other trials. Its ten-year count is from the Italian trial alone.
const survivorship = compile([
  { id: "p20-fl-review-any", n: 3217, description: "Breast follow-up review, trials contributing recurrence at any follow-up", overlapsWith: ["bsurv-follow-up", "bsurv-givio", "bsurv-del-turco"] },
  { id: "p20-fl-review-five", n: 3035, description: "GIVIO, Rosselli del Turco and Kokko at five years", containedIn: "p20-fl-review-any", overlapsWith: ["bsurv-follow-up", "bsurv-givio", "bsurv-del-turco"] },
], [
  ["p20-fl-review-death-10y-counts", "overall-survival", "rate", "review", "In the Italian follow-up trial, all-cause mortality at ten years was recorded in 222 of 622 women with intensive follow-up and 212 of 621 with less intensive follow-up.", "This is the extended follow-up of the same Italian trial."],
  ["p20-fl-review-death-5y-rr", "overall-survival", "effect", "review", "In randomised breast cancer follow-up trials, the risk ratio for all-cause mortality at five years with more versus less intensive follow-up was 1.00 (95% CI 0.86 to 1.16).", "The trials used different follow-up schedules. These estimates do not address testing for new symptoms."],
  ["p20-fl-review-death-5y-counts", "overall-survival", "rate", "review", "Across the follow-up trials, all-cause mortality at five years was recorded in 277 of 1520 women with intensive follow-up and 277 of 1515 with less intensive follow-up.", "The pooled counts do not account for trial weights. The trials used different follow-up schedules. These estimates do not address testing for new symptoms."],
  ["p20-fl-review-recurrence-5y-rr", "time-to-recurrence", "effect", "review", "In randomised breast cancer follow-up trials, the risk ratio for breast cancer recurrence at five years with more versus less intensive follow-up was 1.08 (95% CI 0.89 to 1.30).", detection],
  ["p20-fl-review-recurrence-5y-counts", "time-to-recurrence", "rate", "review", "Across the follow-up trials, breast cancer recurrence at five years was recorded in 460 of 1520 women with intensive follow-up and 414 of 1515 with less intensive follow-up.", pooledDetection],
  ["p20-fl-review-recurrence-any-rr", "time-to-recurrence", "effect", "review", "In randomised breast cancer follow-up trials, the risk ratio for breast cancer recurrence at any reported follow-up with more versus less intensive follow-up was 1.10 (95% CI 0.95 to 1.27).", detection],
  ["p20-fl-review-recurrence-any-counts", "time-to-recurrence", "rate", "review", "Across the follow-up trials, breast cancer recurrence at any reported follow-up was recorded in 475 of 1609 women with intensive follow-up and 427 of 1608 with less intensive follow-up.", pooledDetection],
]);

const vulvar = compile([
  { id: "p20-fl-ago-rt", containedIn: "vul-ago", description: "AGO-CaRE-1 adjuvant comparison restricted by age and radiation fields" },
  { id: "p20-fl-ago-nodes-one", containedIn: "p20-fl-ago-rt", description: "AGO-CaRE-1 adjuvant comparison with one positive node" },
  { id: "p20-fl-ago-nodes-two", containedIn: "p20-fl-ago-rt", description: "AGO-CaRE-1 adjuvant comparison with two positive nodes" },
  { id: "p20-fl-ago-nodes-three", containedIn: "p20-fl-ago-rt", description: "AGO-CaRE-1 adjuvant comparison with three positive nodes" },
  { id: "p20-fl-ago-nodes-over-three", containedIn: "p20-fl-ago-rt", description: "AGO-CaRE-1 adjuvant comparison with more than three positive nodes" },
  { id: "p20-fl-groin-negative", n: 1213, containedIn: "vul-groinss-v2", description: "GROINSS-V II, negative sentinel nodes" },
  { id: "p20-fl-groin-micro", n: 160, containedIn: "vul-groinss-v2-positive", overlapsWith: ["vul-groinss-v2-micro-rt"], description: "GROINSS-V II, all patients with sentinel node micrometastases" },
  { id: "p20-fl-groin-ifl", n: 105, containedIn: "vul-groinss-v2-macro", description: "GROINSS-V II, patients with macrometastases who underwent groin dissection" },
  { id: "p20-fl-groin-relapse", n: 56, containedIn: "vul-groinss-v2", overlapsWith: ["p20-fl-groin-negative", "p20-fl-groin-micro", "vul-groinss-v2-macro"], description: "GROINSS-V II, patients with a groin recurrence" },
  { id: "p20-fl-groin-diarrhoea", n: 171, containedIn: "vul-groinss-v2-positive", overlapsWith: ["vul-groinss-v2-micro-rt", "vul-groinss-v2-macro"], description: "GROINSS-V II, early diarrhoea assessment after radiotherapy" },
], [
  ["p20-fl-ago-os-3y", "overall-survival", "effect", "ago", "Among patients with node-positive vulvar cancer in the German cohort, estimated overall survival at 3 years was 57.7% with adjuvant groin radiotherapy and 51.4% without adjuvant treatment.", fitness],
  ["p20-fl-ago-os-crude", "overall-survival", "effect", "ago", "In the German cohort with node-positive vulvar cancer, the unadjusted hazard ratio for death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.79 (95% CI 0.56 to 1.11).", fitness],
  ["p20-fl-ago-pfs-crude", "progression-free-survival", "effect", "ago", "In the German cohort with node-positive vulvar cancer, the unadjusted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.67 (95% CI 0.51 to 0.88).", fitness],
  ["p20-fl-ago-pfs-adjusted", "progression-free-survival", "effect", "ago", "In the German cohort with node-positive vulvar cancer, the adjusted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.58 (95% CI 0.43 to 0.78).", fitness],
  ["p20-fl-ago-pfs-weighted", "progression-free-survival", "effect", "ago", "In the German cohort with node-positive vulvar cancer, the adjusted and propensity-weighted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.58 (95% CI 0.42 to 0.79).", fitness],
  ["p20-fl-ago-os-weighted", "overall-survival", "effect", "ago", "In the German cohort with node-positive vulvar cancer, the adjusted and propensity-weighted hazard ratio for death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.67 (95% CI 0.44 to 1.00).", fitness],
  ["p20-fl-ago-pfs-nodes-one", "progression-free-survival", "effect", "ago", "In the German cohort with one positive node, the adjusted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.88 (95% CI 0.50 to 1.56).", byNode],
  ["p20-fl-ago-pfs-nodes-one-weighted", "progression-free-survival", "effect", "ago", "In the German cohort with one positive node, the adjusted and propensity-weighted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.93 (95% CI 0.51 to 1.67).", byNode],
  ["p20-fl-ago-pfs-nodes-two", "progression-free-survival", "effect", "ago", "In the German cohort with two positive nodes, the adjusted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.31 (95% CI 0.14 to 0.71).", byNode],
  ["p20-fl-ago-pfs-nodes-two-weighted", "progression-free-survival", "effect", "ago", "In the German cohort with two positive nodes, the adjusted and propensity-weighted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.24 (95% CI 0.11 to 0.56).", byNode],
  ["p20-fl-ago-pfs-nodes-three", "progression-free-survival", "effect", "ago", "In the German cohort with three positive nodes, the adjusted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.40 (95% CI 0.16 to 0.98).", byNode],
  ["p20-fl-ago-pfs-nodes-three-weighted", "progression-free-survival", "effect", "ago", "In the German cohort with three positive nodes, the adjusted and propensity-weighted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.32 (95% CI 0.13 to 0.79).", byNode],
  ["p20-fl-ago-pfs-nodes-over-three", "progression-free-survival", "effect", "ago", "In the German cohort with more than three positive nodes, the adjusted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.52 (95% CI 0.24 to 1.10).", byNode],
  ["p20-fl-ago-pfs-nodes-over-three-weighted", "progression-free-survival", "effect", "ago", "In the German cohort with more than three positive nodes, the adjusted and propensity-weighted hazard ratio for progression or death with adjuvant groin radiotherapy versus no adjuvant treatment was 0.44 (95% CI 0.17 to 1.17).", byNode],
  ["p20-fl-ago-pfs-interaction-nodes", "progression-free-survival", "effect", "ago", "In the German vulvar cancer cohort, the association between adjuvant radiotherapy and progression or death did not clearly vary by node count (interaction P = 0.16).", interaction],
  ["p20-fl-ago-os-interaction-nodes", "overall-survival", "effect", "ago", "In the German vulvar cancer cohort, the association between adjuvant radiotherapy and death did not clearly vary by node count (interaction P = 0.29).", interaction],
  ["p20-fl-ago-pfs-interaction-age", "progression-free-survival", "effect", "ago", "In the German vulvar cancer cohort, the association between adjuvant radiotherapy and progression or death did not clearly vary by age (interaction P = 0.94).", interaction],
  ["p20-fl-ago-os-interaction-age", "overall-survival", "effect", "ago", "In the German vulvar cancer cohort, the association between adjuvant radiotherapy and death did not clearly vary by age (interaction P = 0.23).", interaction],
  ["p20-fl-ago-recurrence-vulva", "local-recurrence", "rate", "agoAll", "In the German cohort, 134 of 447 patients with positive nodes had a recurrence involving the vulva.", sites],
  ["p20-fl-ago-recurrence-groin", "locoregional-recurrence", "rate", "agoAll", "In the German cohort, 64 of 447 patients with positive nodes had a recurrence involving the groin.", sites],
  ["p20-fl-ago-recurrence-distant", "distant-metastasis", "rate", "agoAll", "In the German cohort, 52 of 447 patients with positive nodes had a recurrence involving distant sites.", sites],
  ["p20-fl-groin-diarrhoea-g1", "adverse-event", "safety", "safety", "In GROINSS-V II, 21 of 171 patients assessed 4 to 6 weeks after groin radiotherapy reported grade 1 diarrhoea.", earlyToxicity],
  ["p20-fl-groin-diarrhoea-g2", "adverse-event", "safety", "safety", "In GROINSS-V II, 4 of 171 patients assessed 4 to 6 weeks after groin radiotherapy reported grade 2 diarrhoea.", earlyToxicity],
  ["p20-fl-groin-diarrhoea-g3", "adverse-event", "safety", "safety", "In GROINSS-V II, 1 of 171 patients assessed 4 to 6 weeks after groin radiotherapy reported grade 3 diarrhoea.", earlyToxicity],
  ["p20-fl-groin-negative-recurrence", "locoregional-recurrence", "rate", "negative", "In GROINSS-V II, the estimated risk of isolated groin recurrence by 2 years was 2.7% (95% CI 1.7 to 3.6) among patients with a negative sentinel node.", mixedCare],
  ["p20-fl-groin-micro-recurrence", "locoregional-recurrence", "rate", "micro", "In GROINSS-V II, the estimated risk of isolated groin recurrence by 2 years was 3.8% (95% CI 0.8 to 6.8) among patients with sentinel node micrometastases.", mixedCare],
  ["p20-fl-groin-macro-recurrence", "locoregional-recurrence", "rate", "macro", "In GROINSS-V II, the estimated risk of isolated groin recurrence by 2 years was 12.2% (95% CI 7.1 to 17.4) among patients with sentinel node macrometastases.", mixedCare],
  ["p20-fl-groin-os", "overall-survival", "prognosis", "status", "In GROINSS-V II, estimated overall survival at 2 years was 95.2% with negative sentinel nodes, 88.3% with micrometastases and 69.3% with macrometastases.", prognosis],
  ["p20-fl-groin-death", "disease-specific-survival", "prognosis", "status", "In GROINSS-V II, estimated vulvar cancer mortality at 2 years was 2.1% with negative sentinel nodes, 6.5% with micrometastases and 25.5% with macrometastases.", prognosis],
  ["p20-fl-groin-macro-death", "disease-specific-survival", "effect", "dissection", "In GROINSS-V II with macrometastases, estimated vulvar cancer mortality at 2 years was 24.2% after groin dissection with or without radiation and 24.4% after radiation without dissection (P = 0.88).", "The protocol changed during enrolment. The treatment groups were not randomised and some patients also received chemotherapy. Similar estimates do not establish equivalence."],
  ["p20-fl-groin-macro-deaths", "disease-specific-survival", "rate", "dissection", "In GROINSS-V II with macrometastases, 24 of 105 patients who had groin dissection and 13 of 51 who had radiation without dissection died of vulvar cancer.", "The protocol changed during enrolment. The treatment groups were not randomised and some patients also received chemotherapy."],
  ["p20-fl-groin-macro-adjuvant", "locoregional-recurrence", "effect", "adjuvant", "In GROINSS-V II with macrometastases, groin recurrence after dissection did not clearly differ by use of adjuvant radiotherapy (P = 0.43).", "Radiotherapy after dissection depended on nodal findings. This comparison cannot establish equivalence."],
  ["p20-fl-groin-micro-ipsilateral", "locoregional-recurrence", "effect", "observe", "In GROINSS-V II with micrometastases, isolated recurrence in the same groin by 2 years was estimated at 11.8% without further treatment versus 1.6% with radiotherapy (P = 0.006).", "Few patients went without further therapy. Age, illness and patient preference influenced treatment."],
  ["p20-fl-groin-relapse-deaths", "disease-specific-survival", "rate", "relapse", "In GROINSS-V II, 31 of 56 patients with a groin recurrence died of vulvar cancer during follow-up.", "This group was defined by a later event and cannot estimate risk for everyone at surgery."],
]);

export const pool20FloorBackfill: Partial<Record<string, SliceAddition>> = {
  "mastectomy-type": mastectomy,
  "breast-survivorship": survivorship,
  "vulvar-cancer": vulvar,
};
