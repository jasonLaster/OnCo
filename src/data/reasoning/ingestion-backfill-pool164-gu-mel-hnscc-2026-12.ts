import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool164-gu-mel-hnscc-2026-12.json";
import { arms as headNeck } from "./hnscc-treatment/bindings";
import { refractory, refractoryNegative, refractoryPositive } from "./hnscc-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { FIRST_LINE_INTERMEDIATE_POOR } from "./rcc-treatment/situations";
import { arms as germCell } from "./testicular-gct/bindings";
import { slowDecline } from "./testicular-gct/situations";
import { arms as urothelial, cm274Assay } from "./urothelial-treatment/bindings";
import { cm274, resected, tumourPositive } from "./urothelial-treatment/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing. NCT03937219 confirms
// randomisation as the origin of the COSMIC-313 progression clock.
// PMC4400870 860dba3e2eac209cbbc2bf16ebdb050b02ab62e25281eed91eca16eb58ccd06a
// PMC5564292 1142ab3d520371deca1874d8e05a8124da4a2b194ec0b8a8e43f0891b886aa4f
// PMC8215888 1dbc943c26707d2a5237e886d73a6a94c8db40d3b280ccf2135e45a41cc0f42f
// PMC10257898 81751cd6fde708441ba9310b0e629eba7a89db468e19125be57edca686fe3090

// The original reports share cohorts with existing abstract and follow-up
// records. A second reading of the same analysis does not replace a data cut.
const additions: Record<string, SliceAddition> = {
  "testicular-gct": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "rcc-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "urothelial-treatment": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "hnscc-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p164-hn-evaluable", trial: "checkmate-141", containedIn: "hn-cm141", n: 260,
        description: "CheckMate 141 participants with evaluable tumour PD-L1 expression.",
        overlapsWith: ["hn-cm141-pdl1-pos", "hn-cm141-pdl1-neg"] },
      { id: "p171-hn-p16", containedIn: "hn-cm141", n: 178, description: "Participants with reported p16 status.", overlapsWith: ["p164-hn-evaluable"] },
      { id: "p171-hn-p16-pos", containedIn: "p171-hn-p16", description: "Participants with p16-positive tumours." },
      { id: "p171-hn-p16-neg", containedIn: "p171-hn-p16", description: "Participants with p16-negative tumours." },
      { id: "p164-hn-treated", trial: "checkmate-141", containedIn: "hn-cm141", n: 347,
        description: "CheckMate 141 participants who received at least one dose of assigned therapy.",
        overlapsWith: ["p164-hn-evaluable", "hn-cm141-pdl1-pos", "hn-cm141-pdl1-neg"] },
    ],
  },
};

type Design = Omit<ResultBindingInput, "result" | "endpoint"> & { slice: string; situation: Situation };
function design(pmid: string, cohort: string): Design {
  switch (pmid) {
    case "25456363":
      return { slice: "testicular-gct", situation: slowDecline, population: slowDecline, ...germCell.getug13 };
    case "27718784": {
      const situation = cohort === "hn-cm141-pdl1-pos" ? refractoryPositive
        : cohort === "hn-cm141-pdl1-neg" ? refractoryNegative : refractory;
      return { slice: "hnscc-treatment", situation, population: situation, ...headNeck.nivolumab, comparatorKind: "active",
        assay: situation.pdl1TumourCells || cohort === "p164-hn-evaluable" ? "PD-L1 IHC clone 28–8 (tumour cells)" : undefined };
    }
    case "34077643": {
      const positive = cohort === "uro-cm274-positive";
      return { slice: "urothelial-treatment", situation: positive ? tumourPositive : resected,
        population: positive ? cm274.map(s => ({ ...s, pdl1TumourCells: tumourPositive.pdl1TumourCells })) : cm274,
        ...urothelial.cm274, comparatorKind: "placebo", assay: positive ? cm274Assay : undefined };
    }
    case "37163623":
      return { slice: "rcc-treatment", situation: FIRST_LINE_INTERMEDIATE_POOR, population: FIRST_LINE_INTERMEDIATE_POOR,
        intervention: ["cabozantinib", "nivolumab", "ipilimumab"], comparator: ["nivolumab", "ipilimumab"], comparatorKind: "active" };
    default: throw new Error("Unknown Pool 164 paper " + pmid);
  }
}

const pfs = "progression-free-survival";
const os = "overall-survival";
const dfs = "disease-free-survival";
const safety = "adverse-event";
const marker = "Only patients with evaluable tissue contributed. The exploratory interaction test did not establish a difference in treatment effect by PD-L1 expression.";
const early = "This interim analysis had short follow-up. A delay in recurrence cannot establish longer overall survival.";
const outside = "This secondary endpoint excludes recurrences confined to the urothelial tract. A difference here cannot establish a benefit in overall survival.";
const supportive = "This later analysis includes additional events in the original progression cohort. The same participants contributed to the primary analysis.";
const readings: Record<string, [Endpoint, string, string]> = {
  "p164-getug-salvage": ["treatment-received",
    "In GETUG-13 for poor-risk germ cell cancer after an unfavourable marker decline, 6 of 105 patients assigned dose-dense chemotherapy and 16 of 98 assigned continued BEP needed high-dose salvage chemotherapy with stem cell rescue.",
    "This records subsequent treatment and cannot establish how much it contributed to survival."],
  "p164-getug-last": ["adverse-event",
    "In GETUG-13 for poor-risk germ cell cancer after an unfavourable marker decline, toxicity prevented the last cycle for 6% on dose-dense chemotherapy and 1% on continued BEP.",
    "Missing the last cycle captures only one consequence of toxicity."],
  "p164-cm141-p16": [os,
    "In CheckMate 141 for recurrent or metastatic head and neck cancer, the survival effect of nivolumab versus standard therapy showed no clear difference by p16 status among 178 participants (interaction P = 0.55).",
    "This post hoc comparison excluded people without reported p16 status. It had limited power to detect a difference."],
  "p164-274-dfs-median": [dfs,
    "At the first CheckMate 274 analysis after surgery for high-risk urothelial cancer, median disease-free survival was 20.8 months with nivolumab and 10.8 months with placebo.",
    "This was an interim analysis. Later follow-up updates the hazard ratio for the same comparison."],
  "p164-274-dfs-6m": [dfs,
    "In CheckMate 274 after surgery for high-risk urothelial cancer, estimated disease-free survival at 6 months was 74.9% with nivolumab and 60.3% with placebo.",
    "This early time point cannot show how long the difference lasted."],
  "p164-274-dfs-nac": [dfs,
    "In CheckMate 274 after surgery for high-risk urothelial cancer, the authors reported that disease-free survival favoured nivolumab over placebo with or without prior neoadjuvant cisplatin.",
    "The statement gives no interaction test and cannot establish equal effects in the groups."],
  "p164-getug-pfs": [pfs, "After an unfavourable marker decline, the primary hazard ratio for progression or death was 0.66 with dose-dense chemotherapy versus continued BEP.",
    "The paper prints P = 0.05 and a final threshold of 0.048. Rounding prevents a firm conclusion about whether the result crossed that boundary."],
  "p164-getug-os": [os, "In the original report, the hazard ratio for death was 0.78 with dose-dense chemotherapy versus continued BEP.",
    "The confidence interval includes both benefit and harm. The trial was designed around progression-free survival."],
  "p164-getug-os-three": [os, "Estimated overall survival at 3 years was 73% with dose-dense chemotherapy and 65% with continued BEP.",
    "The estimates describe the same patients as the survival hazard ratio. The trial did not establish a survival advantage."],
  "p164-getug-risk": [pfs, "The authors saw numerically larger effects on progression-free survival with a testicular or retroperitoneal primary or with non-pulmonary visceral metastases.",
    "The authors reported no significant interaction with the poor-risk features. The small subgroups cannot identify who benefits most."],
  "p164-getug-cr": ["objective-response", "Complete response occurred in 42 of 105 patients assigned to dose-dense chemotherapy and 29 of 98 assigned to continued BEP.",
    "Resection of residual disease could count towards complete response. Chemotherapy alone may have produced a different response rate."],
  "p164-getug-neuropathy": [safety, "Grade 3 or 4 peripheral neuropathy occurred in 7% with dose-dense chemotherapy and 1% with continued BEP.",
    "Investigators removed later oxaliplatin doses after observing excess nerve toxicity. The reported rate combines different exposures."],
  "p164-getug-dyspnoea": [safety, "Grade 3 or 4 breathlessness occurred in 9% with dose-dense chemotherapy and 11% with continued BEP.",
    "The trial monitored lung function and adjusted bleomycin exposure. Similar rates cannot establish equal pulmonary safety."],

  "p164-hn-os": [os, "At the planned interim analysis, the hazard ratio for death was 0.70 with nivolumab versus standard therapy.",
    "The survival curves separated late. This interim hazard ratio averages effects that changed over time."],
  "p164-hn-pfs": [pfs, "The hazard ratio for progression or death was 0.89 with nivolumab versus standard therapy.",
    "The curves crossed and the interval includes both benefit and harm. One hazard ratio can obscure a late difference."],
  "p164-hn-pfs-six": [pfs, "At 6 months, estimated progression-free survival was 19.7% with nivolumab and 9.9% with standard therapy.",
    "The curves crossed. A difference at a single time point cannot establish an advantage throughout follow-up."],
  "p164-hn-orr": ["objective-response", "Investigators reported objective responses in 13.3% with nivolumab and 5.8% with standard therapy.",
    "Investigators knew treatment assignments. The preceding progression-free survival comparison in the testing sequence did not reach significance."],
  "p164-hn-pos": [os, "With tumour PD-L1 expression of at least 1%, the interim hazard ratio for death was 0.55 with nivolumab versus standard therapy.", marker],
  "p164-hn-neg": [os, "With tumour PD-L1 expression below 1%, the interim hazard ratio for death was 0.89 with nivolumab versus standard therapy.",
    "The exploratory interval includes benefit and harm. The interaction test did not establish that expression predicts benefit."],
  "p164-hn-interaction": [os, "The exploratory test for interaction between treatment and tumour PD-L1 expression for overall survival gave P = 0.17.", marker],
  "p164-hn-severe": [safety, "Among treated patients, grade 3 or 4 treatment-related adverse events occurred in 13.1% with nivolumab and 35.1% with standard therapy.",
    "The trial was open label. Attribution involved clinical judgement and the control arm included several different drugs."],

  "p164-uro-dfs": [dfs, "At interim analysis after radical surgery, the hazard ratio for recurrence or death was 0.70 with nivolumab versus placebo.", early],
  "p164-uro-positive": [dfs, "With tumour PD-L1 expression of at least 1%, the interim hazard ratio for recurrence or death was 0.55 with nivolumab versus placebo.",
    "This co-primary population overlaps the overall population. Its interim estimate cannot establish that PD-L1 predicts a larger benefit."],
  "p164-uro-outside": ["recurrence-free-survival", "The hazard ratio for recurrence outside the urothelial tract or death was 0.72 with nivolumab versus placebo.", outside],
  "p164-uro-outside-positive": ["recurrence-free-survival", "With tumour PD-L1 expression of at least 1%, the hazard ratio for recurrence outside the urothelial tract or death was 0.55 with nivolumab versus placebo.", outside],
  "p164-uro-site": [dfs, "The authors described a possibly larger disease-free survival benefit from nivolumab for bladder tumours than for renal pelvis or ureter tumours.",
    "The trial was designed for the overall population. The authors considered these site differences hypothesis-generating."],
  "p164-uro-severe": [safety, "Grade 3 or higher adverse events of any cause occurred in 42.7% with nivolumab and 36.8% with placebo.",
    "The safety analysis included only treated patients and counted events regardless of whether treatment caused them."],
  "p164-uro-stop": ["treatment-discontinuation", "Treatment-related adverse events led 12.8% of nivolumab recipients and 2.0% of placebo recipients to stop treatment.",
    "Stopping treatment depends on clinical judgement. Recurrence could also end exposure before a toxicity developed."],

  "p164-rcc-pfs": [pfs, "In the primary analysis, adding cabozantinib to nivolumab and ipilimumab gave a hazard ratio of 0.73 for progression or death.",
    "Only the first patients randomised contributed to the primary analysis. Overall survival remained masked in this report."],
  "p164-rcc-risk": [pfs, "The authors saw no clear progression-free survival benefit from adding cabozantinib in the poor IMDC risk subgroup.",
    "The poor-risk group was small. The subgroup pattern cannot establish that treatment effects differ by risk."],
  "p164-rcc-support": [pfs, "At the later cutoff, central review in the original progression cohort gave a hazard ratio of 0.74 for progression or death with added cabozantinib.", supportive],
  "p164-rcc-investigator": [pfs, "At the later cutoff, investigator review in the original progression cohort gave a hazard ratio of 0.79 for progression or death with added cabozantinib.", supportive],
  "p164-rcc-itt": [pfs, "Among all randomised patients, central review gave a hazard ratio of 0.74 for progression or death with added cabozantinib.",
    "This supportive population includes the original progression cohort. Later enrollees had shorter follow-up."],
  "p164-rcc-orr": ["objective-response", "In the primary progression cohort, central review found responses in 43% with added cabozantinib and 36% with nivolumab and ipilimumab alone.",
    "The response comparison was descriptive. Its intervals do not adjust for multiple comparisons or establish a survival advantage."],
  "p164-rcc-severe": [safety, "Grade 3 or 4 treatment-related adverse events occurred in 73% with added cabozantinib and 41% with nivolumab and ipilimumab alone.",
    "Investigators judged which events were related to treatment. The all-cause rates also include events unrelated to therapy."],
  "p164-rcc-stop": ["treatment-discontinuation", "Treatment-related adverse events led to stopping at least one component in 45% with added cabozantinib and 24% in the control group.",
    "Patients could continue other components. This outcome cannot show how often patients stopped the entire regimen."],
};

for (const [pmid, rows] of Object.entries(batch)) {
  for (const { id: result, cohort } of rows) {
    // Keep the early PFS estimate for the update chain. The p16 subgroups
    // differ in evaluability at follow-up, and first-event deaths are not OS.
    if (result === "p164-hn-pfs" || result === "p164-getug-deaths" || result.startsWith("p164-hn-p16-")) continue;
    const r = paperResults[pmid].find(row => "id" in row && row.id === result);
    if (!r || !("endpointType" in r)) throw new Error("Missing Pool 164 result " + result);
    const { slice, situation, population, comparatorKind, ...arms } = design(pmid, cohort);
    const extra = additions[slice];
    const [endpoint, statement, limit] = readings[result];
    const harm = r.endpointType === "safety";
    const applicability: Record<string, string> = {};
    if (r.analysis === "exploratory" || r.analysis === "post-hoc") applicability.analysis = limit;
    if (r.maturity?.final === false) applicability.immature = limit;
    if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
      applicability.imprecise = limit;
    }
    extra.bindings.push({ result, population, endpoint, comparatorKind, ...arms });
    const id = result + "-claim";
    extra.claims.push({
      id, statement, situation, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin }, kind: harm ? "safety" : "effect",
      evidence: [{ result, direction: "supports", applicability,
        inference: harm ? "rate-description" : r.subgroup || r.kind === "interaction-test" || r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison" }],
    });
    extra.defeaters.push({
      id: result + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
  }
}

export function appendPool164(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
