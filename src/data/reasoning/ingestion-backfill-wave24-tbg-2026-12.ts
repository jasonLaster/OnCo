import type { ClaimInput, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { LOCAL } from "./breast-radiotherapy/situations";
import { NODE_POSITIVE, RESIDUAL_AFTER_NAC, STAGE_II_III } from "./hr-positive-cdk46/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { EGFR_RESECTED } from "./nsclc-resected/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Endpoint = ResultBindingInput["endpoint"];
const ae = "adverse-event";
const idfs = "invasive-disease-free-survival";
const os = "overall-survival";
const breast: SliceAddition = {
  cohorts: [{
    id: "tbg-penelope-safety", n: 615, trial: "penelope-b", containedIn: "penelope-b-premenopausal",
    description: "PENELOPE-B Table 3 counts 301 on palbociclib and 314 on placebo for safety. Table 1 counts 300 and 316 by random assignment.",
  }],
  bindings: [], claims: [], defeaters: [],
};
const lung: SliceAddition = {
  cohorts: [{
    id: "tbg-adaura-safety", n: 680, trial: "adaura", containedIn: "adaura-itt",
    description: "ADAURA safety analysis at the final disease-free survival analysis, 337 on osimertinib and 343 on placebo.",
  }],
  bindings: [], claims: [], defeaters: [],
};
const radiation: SliceAddition = {
  cohorts: [{
    id: "tbg-fast-assessed", n: 3975, trial: "fast-forward", containedIn: "brt-fast",
    description: "FAST-Forward participants with at least one annual clinical assessment of late tissue effects in the five-year report.",
  }],
  bindings: [], claims: [], defeaters: [],
};

function comparison(slice: SliceAddition, population: Situation, arms: Arms) {
  const bind = (result: string, endpoint: Endpoint) => slice.bindings.push({ result, population, endpoint, ...arms });
  function report(key: string, endpoint: Endpoint, statement: string, limit: string,
    inference: Line["inference"] = "rate-description", applicability: Line["applicability"] = {}) {
    const result = "tbg-" + key;
    bind(result, endpoint);
    const id = result + "-claim";
    const safety = endpoint === ae || endpoint === "treatment-discontinuation" || endpoint === "late-normal-tissue-effect";
    slice.claims.push({
      id, statement, situation: population, kind: safety ? "safety" : "effect",
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen,
      outcome: endpoint === os || endpoint === idfs || endpoint === "disease-free-survival" ? { endpoint, timeOrigin: "randomization" } : { endpoint },
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: result + "-limit", target: { claim: id }, basis: { result }, statement: limit,
      kind: "undercutting", status: "residual",
    });
  }
  return { bind, report };
}

// Each schedule has its own comparison with the same control arm.
for (const [dose, hazard, odds] of [[26, "0.96", "1.47"], [27, "1.12", "2.18"]] as const) {
  const { report } = comparison(radiation, LOCAL, {
    regimen: `${dose} Gy in five fractions versus 40 Gy in 15`, comparatorKind: "active",
  });
  report("fast-os-" + dose, os,
    `At the five-year analysis of FAST-Forward, the hazard ratio for death was ${hazard} with ${dose} Gy compared with 40 Gy. The trial did not establish a survival difference.`,
    "The trial tested local control as its primary outcome. The two shorter schedules shared a comparison group.",
    "randomized-comparison", { imprecise: "The confidence interval includes both benefit and harm." });
  report("fast-oedema-" + dose, "late-normal-tissue-effect",
    `Across annual checks in FAST-Forward, clinicians recorded moderate or marked breast or chest wall swelling more often with ${dose} Gy than with 40 Gy (odds ratio ${odds}).`,
    "A participant could contribute several assessments. The odds ratio describes findings across visits.");
}

const monarch = comparison(breast, NODE_POSITIVE, { intervention: ["abemaciclib"], comparator: [], comparatorKind: "observation" });
// The later safety and survival reports already support the current claims.
// Keep these early cuts in their history without counting them again.
monarch.bind("tbg-monarche-grade3", ae);
monarch.bind("tbg-monarche-deaths", os);
monarch.report("monarche-fatal", ae,
  "In the first monarchE report, adverse events accounted for 11 deaths with abemaciclib plus endocrine therapy and 7 with endocrine therapy alone during treatment or shortly afterwards.",
  "Investigators considered two of the deaths on abemaciclib possibly related to treatment. The safety window ended thirty days after stopping.");

const adaura = comparison(lung, EGFR_RESECTED, { intervention: ["osimertinib"], comparator: [], comparatorKind: "placebo" });
adaura.report("adaura-grade3", ae,
  "In ADAURA, 23% of people taking osimertinib and 14% taking placebo had a grade 3 or higher adverse event.",
  "The safety analysis included people who started treatment and counted events regardless of cause.");
adaura.report("adaura-stop", "treatment-discontinuation",
  "In ADAURA, adverse events led 13% to stop osimertinib and 3% to stop placebo.",
  "The investigators counted temporary interruptions and dose reductions separately.");
adaura.report("adaura-fatal", ae,
  "ADAURA recorded one fatal adverse event with osimertinib and two with placebo.",
  "Investigators attributed none of these deaths to the study drug.");
adaura.report("adaura-ild", ae,
  "In ADAURA, investigators reported interstitial lung disease in 11 people taking osimertinib and none taking placebo.",
  "All cases in this analysis were mild or moderate. The trial cannot rule out rarer, more serious cases.");
adaura.report("adaura-chemo", "disease-free-survival",
  "ADAURA investigators reported a disease-free survival benefit from osimertinib both with and without prior chemotherapy.",
  "The authors describe an interaction model but give no interaction P value in the figure. The trial did not randomly assign chemotherapy.",
  "randomized-subgroup", { analysis: "The updated disease-free survival analysis was exploratory." });

const penelope = comparison(breast, { ...RESIDUAL_AFTER_NAC, menopausalStatus: ["premenopausal"] },
  { intervention: ["palbociclib"], comparator: [], comparatorKind: "placebo" });
const treated = "The safety table groups premenopausal participants by treatment received. Its arm counts differ from the randomized groups.";
penelope.report("penelope-grade34", ae,
  "Among premenopausal participants in PENELOPE-B, 81.1% on palbociclib and 18.5% on placebo had grade 3 or 4 adverse events.", treated);
penelope.report("penelope-neutropenia", ae,
  "In the premenopausal PENELOPE-B safety group, grade 3 or 4 neutropenia affected 72.4% on palbociclib and 1.6% on placebo.", treated);
penelope.report("penelope-nonhaem", ae,
  "In premenopausal participants in PENELOPE-B, grade 3 or 4 adverse events outside the blood system occurred in 18.9% on palbociclib and 16.6% on placebo.",
  "This comparison excludes blood count changes, including neutropenia.");
penelope.report("penelope-interaction", idfs,
  "Among premenopausal participants in PENELOPE-B, the trial did not establish that the effect of palbociclib on invasive disease-free survival varied by endocrine therapy (interaction P = 0.124).",
  "Participants were randomized to palbociclib or placebo. Their endocrine treatment was chosen separately. A favourable estimate in the tamoxifen and ovarian suppression group alone cannot establish a different effect.",
  "randomized-subgroup", {
    analysis: "The authors describe the analysis as exploratory and did not adjust for multiple testing.",
    subgroup: "The report does not establish that this comparison by endocrine treatment was prespecified.",
  });

const natalee = comparison(breast, STAGE_II_III, { intervention: ["ribociclib"], comparator: [], comparatorKind: "observation" });
natalee.report("natalee-qt", ae,
  "In NATALEE, grade 3 or higher QT interval prolongation affected 1.0% with ribociclib plus an aromatase inhibitor and 0.7% with the aromatase inhibitor alone.",
  "The QT interval is measured on a heart tracing. This comparison cannot tell us how often people felt symptoms.");
natalee.report("natalee-serious", ae,
  "At the four-year NATALEE analysis, serious adverse events affected 14.8% with ribociclib plus an aromatase inhibitor and 10.9% with the aromatase inhibitor alone.",
  "These events include serious illnesses regardless of whether investigators attributed them to treatment.");
natalee.report("natalee-fatal", ae,
  "NATALEE recorded fatal adverse events in 11 people on ribociclib plus an aromatase inhibitor and 4 on the aromatase inhibitor alone.",
  "The table counts events that arose during treatment. It cannot establish that treatment caused the deaths.");
natalee.report("natalee-nodes", idfs,
  "At four years, NATALEE investigators reported higher invasive disease-free survival with ribociclib in both node-negative and node-positive disease.",
  "Node-negative participants had additional risk factors. The report gives no interaction P value for nodal status, so the size of any difference remains uncertain.",
  "randomized-subgroup", { analysis: "The four-year analysis was exploratory." });

export const wave24TbgBackfill: Record<string, SliceAddition> = {
  "breast-radiotherapy": radiation,
  "hr-positive-cdk46": breast,
  "nsclc-resected": lung,
};
