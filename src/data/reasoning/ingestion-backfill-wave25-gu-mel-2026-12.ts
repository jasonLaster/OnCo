import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { MEL_II_RESECTED } from "./melanoma-io/situations";
import { FIRST_LINE } from "./rcc-treatment/situations";
import { arms } from "./urothelial-treatment/bindings";
import { carbo, cis, first, maintenance } from "./urothelial-treatment/situations";

const melanoma: SliceAddition = {
  cohorts: [
    { id: "cm76k-itt", trial: "nct04099251", n: 790, description: "CheckMate 76K randomised patients after complete resection of stage IIB or IIC cutaneous melanoma." },
    { id: "cm76k-safety", trial: "nct04099251", containedIn: "cm76k-itt", n: 788, description: "Patients who received at least one dose of nivolumab or placebo. Two assigned nivolumab never started." },
    { id: "cm76k-iib", trial: "nct04099251", containedIn: "cm76k-itt", n: 479, description: "Stage IIB at the cutoff. One placebo recipient was reclassified after the cutoff." },
    { id: "cm76k-iic", trial: "nct04099251", containedIn: "cm76k-itt", n: 311, description: "Stage IIC at the cutoff." },
    { id: "cm76k-mutant", trial: "nct04099251", containedIn: "cm76k-itt", n: 229, description: "CheckMate 76K participants with a BRAF V600 mutation." },
    { id: "cm76k-wild", trial: "nct04099251", containedIn: "cm76k-itt", n: 429, description: "CheckMate 76K participants with BRAF V600 wild-type melanoma." },
    { id: "cm76k-unknown", trial: "nct04099251", containedIn: "cm76k-itt", n: 132, description: "BRAF V600 status could not be assessed or was not reported." },
    { id: "rel098-itt", trial: "relativity-098", n: 1093, description: "RELATIVITY-098 randomised patients after complete resection of stage III or IV melanoma." },
    { id: "rel098-dmfs-subset", trial: "relativity-098", containedIn: "rel098-itt", description: "Figure 2b restricts distant metastasis-free survival to resected stage III cutaneous and stage IVA or IVB mucosal melanoma without baseline metastasis before surgery." },
    { id: "rel098-safety", trial: "relativity-098", containedIn: "rel098-itt", n: 1088, description: "RELATIVITY-098 participants given at least one dose of combination treatment or nivolumab alone." },
  ],
  claims: [], bindings: [], defeaters: [],
};

const kidney: SliceAddition = {
  cohorts: [
    { id: "clear-pembro-sunitinib-treated", trial: "clear", containedIn: "clear-itt", n: 692, description: "CLEAR participants treated with lenvatinib plus pembrolizumab or sunitinib. The third arm is outside this comparison." },
  ],
  claims: [], bindings: [], defeaters: [],
};

const urothelial: SliceAddition = {
  cohorts: [
    { id: "jav100-avelumab-treated", trial: "javelin-bladder-100", containedIn: "uro-javelin-safety", n: 344, description: "Patients treated with maintenance avelumab in JAVELIN Bladder 100." },
    { id: "jav100-avelumab-year", trial: "javelin-bladder-100", containedIn: "jav100-avelumab-treated", n: 118, description: "Patients who received avelumab for at least a year, assessed for events after that point." },
    { id: "ev302-liver", trial: "ev-302", containedIn: "uro-ev", n: 199, description: "EV-302 participants with liver metastases at baseline." },
    { id: "ev302-no-liver", trial: "ev-302", containedIn: "uro-ev", n: 687, description: "EV-302 participants without liver metastases at baseline." },
    { id: "ev302-cis-safety", trial: "ev-302", containedIn: "uro-ev-safety", n: 471, description: "EV-302 patients eligible for cisplatin who received at least one dose." },
    { id: "ev302-carbo-safety", trial: "ev-302", containedIn: "uro-ev-safety", n: 402, description: "EV-302 patients ineligible for cisplatin who received at least one dose." },
  ],
  claims: [], bindings: [], defeaters: [],
};

export const wave25GuMelBackfill: Record<string, SliceAddition> = {
  "melanoma-io": melanoma, "rcc-treatment": kidney, "urothelial-treatment": urothelial,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Reading = {
  kind: ClaimInput["kind"];
  inference: NonNullable<ClaimInput["evidence"]>[number]["inference"];
  notes?: Record<string, string>;
  premises?: string[];
};

// Each call describes one contrast and endpoint. Companion rows come from the same trial.
function comparison(slice: SliceAddition, population: Situation, contrast: Contrast) {
  return (endpoint: Endpoint, results: string[], reading: Reading, statement: string, limit: string) => {
    const { intervention, comparator, regimen } = contrast;
    const id = results[0] + "-claim";
    for (const result of results) slice.bindings.push({ result, population, endpoint, ...contrast });
    slice.claims.push({
      id, statement, situation: population, kind: reading.kind, outcome: { endpoint }, intervention, comparator, regimen,
      premises: reading.premises,
      evidence: results.map((result, i) => ({
        result, direction: "supports", inference: reading.inference, applicability: reading.notes ?? {},
        ...(i > 0 && { overlapNote: "Companion estimate from the same trial. Count this trial once." }),
      })),
    });
    slice.defeaters.push({
      id: results[0] + "-limit", target: { claim: id }, basis: { result: results[0] },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

const safety = { kind: "safety", inference: "rate-description" } as const;
const effect = { kind: "effect", inference: "randomized-comparison" } as const;
const rate = { kind: "rate", inference: "rate-description" } as const;
const imprecise = "The confidence interval includes both benefit and harm.";
const interim = "The trial reported a prespecified interim look. Overall survival follow-up was ongoing.";
const nivo: Contrast = { intervention: ["nivolumab"], comparator: [], comparatorKind: "placebo" };
const cm = comparison(melanoma, MEL_II_RESECTED, nivo);
cm("recurrence-free-survival", ["cm76k-rfs", "cm76k-rfs-12m"], { ...effect, notes: { immature: interim } },
  "At the interim analysis of CheckMate 76K, estimated one-year recurrence-free survival after surgery was 89.0% with nivolumab and 79.4% with placebo.",
  "The endpoint included new primary melanomas, including melanoma in situ. The report did not establish whether people lived longer.");
cm("distant-disease-free-survival", ["cm76k-dmfs"], effect,
  "Nivolumab reduced the hazard of distant recurrence or death compared with placebo in CheckMate 76K (hazard ratio 0.47).",
  "This was a descriptive secondary endpoint. The trial was powered for recurrence-free survival.");
const stageReading = { kind: "effect", inference: "randomized-subgroup", notes: { immature: interim } } as const;
cm("recurrence-free-survival", ["cm76k-rfs-stage", "cm76k-rfs-iib", "cm76k-rfs-iic"], stageReading,
  "The recurrence-free survival hazard ratios for nivolumab versus placebo were 0.34 in stage IIB and 0.51 in stage IIC melanoma.",
  "The authors described consistent results. The separate estimates cannot establish whether the benefit differs by stage.");
// Stage II is the narrowest available stage band. Unknown BRAF status is a study subgroup, never a wild-type result.
for (const [key, status, statement] of [
  ["mutant", "mutant", "With a BRAF V600 mutation, the recurrence-free survival hazard ratio for nivolumab versus placebo was 0.56. The interval included no benefit."],
  ["wild", "wild-type", "With BRAF V600 wild-type melanoma, the recurrence-free survival hazard ratio for nivolumab versus placebo was 0.33."],
  ["unknown", undefined, "When BRAF status was unavailable, the recurrence-free survival hazard ratio was 0.59. The interval included no benefit."],
] as const) {
  const population: Situation = status ? { ...MEL_II_RESECTED, brafV600: [status] } : MEL_II_RESECTED;
  comparison(melanoma, population, nivo)("recurrence-free-survival", ["cm76k-rfs-" + key],
    status === "wild-type" ? stageReading : { ...stageReading, notes: { immature: interim, imprecise } },
    statement, "CheckMate 76K reported estimates within BRAF groups. These do not show that BRAF status predicts a different treatment effect.");
}
cm("adverse-event", ["cm76k-all-g34", "cm76k-related-g34", "cm76k-related-death"], safety,
  "Grade 3 or 4 events affected 21.9% on nivolumab and 12.1% on placebo. Investigators attributed severe events to treatment in 10.3% and 2.3%, respectively, and one death to nivolumab.",
  "The trial counted adverse events through thirty days after the last dose and treatment-related deaths through a hundred days.");
cm("treatment-discontinuation", ["cm76k-related-stop", "cm76k-related-stop-g34"], safety,
  "Treatment-related side effects led 14.7% to stop nivolumab and 2.7% to stop placebo. Grade 3 or 4 side effects led 5.5% and 0.8% to stop.",
  "These rates count people who received at least one dose. Severe events are included in the totals.");

const combo: Contrast = { intervention: ["relatlimab-nivolumab"], comparator: ["nivolumab"], comparatorKind: "active" };
const resected: Situation = { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["adjuvant-after-primary-surgery"] };
const adj = comparison(melanoma, resected, combo);
adj("recurrence-free-survival", ["rel098-rfs"], { ...effect, notes: { imprecise } },
  "In RELATIVITY-098, adding relatlimab to nivolumab after surgery did not improve recurrence-free survival (hazard ratio 1.01).",
  "This analysis excluded new melanoma in situ from recurrence. The trial did not test equivalence.");
adj("overall-survival", ["rel098-os"], { ...effect, notes: { imprecise, immature: "Only 48% of planned survival information was available." } },
  "After surgery, the overall survival hazard ratio for nivolumab plus relatlimab versus nivolumab was 1.24, with a confidence interval from 0.90 to 1.72.",
  "The survival data were immature. The testing plan required an improvement in recurrence-free survival before a formal survival test.");
comparison(melanoma, { ...resected, melanomaPrimary: ["cutaneous", "mucosal"] }, combo)(
  "distant-disease-free-survival", ["rel098-dmfs"], { kind: "effect", inference: "randomized-subgroup", notes: { imprecise } },
  "In the subgroup assessed for distant metastasis or death, adding relatlimab showed no clear advantage (hazard ratio 1.07).",
  "The analysis covered resected stage III cutaneous and stage IVA or IVB mucosal melanoma without metastasis before surgery.");
adj("adverse-event", ["rel098-all-g34", "rel098-related-g34", "rel098-related-death"], safety,
  "After surgery, grade 3 or 4 events affected 28.5% on the combination and 18.3% on nivolumab. Investigators attributed severe events to treatment in 19.0% and 8.4%, respectively. They linked two deaths to the combination and one to nivolumab alone.",
  "The trial counted events through thirty days after the last dose. Too few deaths occurred to estimate a difference reliably.");
adj("treatment-discontinuation", ["rel098-related-stop", "rel098-related-stop-g34"], safety,
  "After surgery, treatment-related side effects led 17.5% to stop the combination and 8.8% to stop nivolumab alone. Severe side effects led 9.6% and 3.1% to stop.",
  "Grade 3 or 4 events account for only some of the treatment-related discontinuations.");

const advanced = comparison(melanoma, {
  cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["metastatic-first-line"], melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"],
}, combo);
advanced("progression-free-survival", ["rel047-3y-pfs"], { ...rate, notes: { analysis: "The three-year follow-up was exploratory." } },
  "In advanced melanoma, estimated three-year progression-free survival was 31.8% with nivolumab plus relatlimab and 26.9% with nivolumab.",
  "This landmark describes one point on the curves. The trial enrolled people who had received no systemic treatment for advanced disease.");
advanced("adverse-event", ["rel047-3y-all-g34", "rel047-3y-related-death"], safety,
  "In advanced melanoma, grade 3 or 4 events of any cause affected 46.2% on the combination and 39.3% on nivolumab. Investigators attributed four deaths and two deaths, respectively, to treatment.",
  "The three-year report gives cumulative death counts. No additional treatment-related deaths were reported since the previous analysis.");
advanced("adverse-event", ["rel047-3y-hepatitis-g34", "rel047-3y-pneumonitis-g34"], safety,
  "Grade 3 or 4 immune-mediated hepatitis affected 5.1% with nivolumab plus relatlimab and 1.7% with nivolumab alone. Severe immune-mediated pneumonitis affected 0.6% in each group.",
  "The table uses a specific immune-mediated event definition and a window ending a hundred days after the last dose.");
advanced("treatment-discontinuation", ["rel047-3y-related-stop", "rel047-3y-related-stop-g34"], safety,
  "In advanced melanoma, treatment-related side effects led 17.7% to stop combination treatment and 9.7% to stop nivolumab. Grade 3 or 4 side effects led 9.6% and 3.9% to stop.",
  "The severe events are included in the totals. These figures describe first-line treatment for advanced disease.");

const clear = comparison(kidney, FIRST_LINE, {
  intervention: ["lenvatinib", "pembrolizumab"], comparator: ["sunitinib"], comparatorKind: "active",
});
clear("overall-survival", ["clear-final-os-median"], rate,
  "In CLEAR, median overall survival was 53.7 months with lenvatinib plus pembrolizumab and 54.3 months with sunitinib.",
  "The final prespecified analysis included 308 deaths. The medians describe the halfway point and cannot summarise differences across the entire survival curves.");
clear("overall-survival", ["clear-final-os-adjusted"], { ...effect, notes: { analysis: "The authors adjusted for subsequent treatment after the fact." } },
  "A two-stage model adjusting for later cancer treatments estimated an overall survival hazard ratio of 0.55 for lenvatinib plus pembrolizumab versus sunitinib.",
  "This post hoc estimate depends on how the model accounts for later therapy. The randomised comparison remains the basis for judging survival.");
clear("progression-free-survival", ["clear-final-pfs"], effect,
  "Independent scan review in CLEAR found a lower hazard of progression or death with lenvatinib plus pembrolizumab than with sunitinib (hazard ratio 0.47).",
  "The updated analysis was descriptive. The reported P value was nominal.");
clear("adverse-event", ["clear-final-teae-g3", "clear-final-fatal", "clear-final-related-death"], safety,
  "Grade 3 or higher events affected 84.9% with lenvatinib plus pembrolizumab and 74.7% with sunitinib. Of 16 and 12 fatal events, investigators attributed four and one, respectively, to treatment.",
  "Median treatment duration was longer with the combination. The percentages do not adjust for different lengths of exposure.");

const jav = comparison(urothelial, maintenance, { ...arms.javelin, comparatorKind: "observation" });
const update = { analysis: "JAVELIN Bladder 100 had already met its primary objective. These updated analyses were exploratory." };
jav("overall-survival", ["jav100-update-os-median", "jav100-update-os-2y"], { ...rate, notes: update },
  "From maintenance randomisation, median survival was 23.8 months with avelumab plus supportive care and 15.0 months with supportive care alone. Two-year survival was 49.8% and 38.4%, respectively.",
  "Only people without progression after platinum chemotherapy entered this comparison. Survival starts after chemotherapy.");
jav("progression-free-survival", ["jav100-update-pfs"], { ...effect, notes: update },
  "The updated hazard ratio for progression or death with maintenance avelumab plus supportive care versus supportive care alone was 0.54.",
  "Investigators assessed progression. The follow-up analysis reported descriptive P values.");
const javSafety = comparison(urothelial, maintenance, { intervention: ["avelumab"], comparator: [], comparatorKind: "none" });
javSafety("adverse-event", ["jav100-update-all-g3", "jav100-update-related-g3"], safety,
  "Among patients who received maintenance avelumab, 53.8% had grade 3 or higher adverse events and 19.5% had events of that severity attributed to treatment.",
  "The update reports safety in the treated avelumab group. These rates alone cannot measure excess risk over supportive care.");
javSafety("adverse-event", ["jav100-update-late-related-g3", "jav100-update-late-death"], safety,
  "Among 118 people who received avelumab for at least a year, 14 had a grade 3 or higher treatment-related event after that point. One died from immune-mediated kidney inflammation.",
  "People who stopped earlier could not enter this analysis. The late rates apply only to people who continued for at least a year.");
javSafety("treatment-discontinuation", ["jav100-update-late-stop"], safety,
  "Of 118 people treated with avelumab for at least a year, 12 stopped because of a treatment-related side effect after that point.",
  "This count excludes people who stopped during the first year.");

const evArms: Contrast = { ...arms.ev, comparatorKind: "active" };
const ev = comparison(urothelial, first, evArms);
const exploratory = { analysis: "These prespecified EV-302 subgroups were exploratory. The trial was not powered to compare effects between them." };
const liver = { kind: "effect", inference: "randomized-subgroup", notes: exploratory } as const;
ev("progression-free-survival", ["ev302-update-pfs-liver", "ev302-update-pfs-no-liver"], liver,
  "For enfortumab vedotin plus pembrolizumab versus chemotherapy, the hazard ratio for progression or death was 0.53 with liver metastases and 0.43 without.",
  "These are separate estimates from central scan review. The paper reports no formal test that liver involvement changes the effect.");
// The decision already cites the updated whole-trial survival comparison. The earlier subgroup
// report addresses whether that conclusion carries to people with and without liver metastases.
ev("overall-survival", ["ev302-update-os-liver", "ev302-update-os-no-liver"],
  { ...liver, kind: "translation", premises: ["uro-ev-os"] },
  "The survival finding for enfortumab vedotin plus pembrolizumab appears to apply both with and without liver metastases. At the earlier cutoff, the estimated hazard ratio for death was 0.47 in each subgroup.",
  "The confidence intervals differ. The report gives no test of interaction. Matching estimates do not prove equal benefit, and follow-up was limited.");
comparison(urothelial, cis, evArms)("adverse-event", ["ev302-update-cis-related-g3", "ev302-update-cis-serious"], { ...safety, notes: exploratory },
  "Among cisplatin-eligible patients, grade 3 or higher treatment-related events affected 53.9% with enfortumab vedotin plus pembrolizumab and 62.7% with chemotherapy. Serious treatment-related events affected 25.5% and 17.5%, respectively.",
  "Regulatory seriousness and symptom severity measure different things. A patient may appear in both counts.");
comparison(urothelial, carbo, evArms)("adverse-event", ["ev302-update-carbo-related-g3", "ev302-update-carbo-serious"], { ...safety, notes: exploratory },
  "Among patients ineligible for cisplatin, grade 3 or higher treatment-related events affected 58.4% with enfortumab vedotin plus pembrolizumab and 77.1% with chemotherapy. Serious treatment-related events affected 30.5% and 22.0%, respectively.",
  "This subgroup could receive carboplatin. The results may differ for people unable to receive either platinum drug.");
