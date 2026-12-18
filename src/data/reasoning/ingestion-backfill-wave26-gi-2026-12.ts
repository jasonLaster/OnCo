/**
 * Wave 26, gastrointestinal and hepatobiliary full text: FOCUS4-N, RATIONALE-302, ANCHOR, ABC-06, the final ClarIDHy
 * survival report and ACHIEVE. Results are in `paper-results-fulltext-wave26-gi-2026-12.json`.
 *
 * New survival medians and landmarks on arms a decision model already argues from (ABC-06, ClarIDHy) are rate claims:
 * they describe the same comparison the existing effect claim states and add no second survival claim for an option to
 * answer. The one-group FOLFOX-arm efficacy claims carry an open no-control objection.
 */
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { idh, second } from "./biliary-tract-treatment/situations";
import { STAGE_III, STAGE_III_HIGH_RISK, STAGE_III_LOW_RISK } from "./colon-adjuvant/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Line["applicability"];
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay" | "sourceInterval">;
type Entry = string | [result: string, notes?: Notes, inference?: Line["inference"], binding?: Partial<ResultBindingInput>];
type Spec = {
  population: Situation; endpoint: Endpoint; kind: ClaimInput["kind"]; inference: Line["inference"]; arms: Arms;
  lines: Entry[]; statement: string; limit: string; noControl?: string;
  /** Subgroups bound in their own claim whose intervals include no difference. */
  nullStrata?: string[];
};

const slice = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });
const sameTrial = "These results come from the same trial and do not provide independent confirmation.";

/** One claim with its bound results, a standing limit and, for a one-group result, the open no-control objection. */
function claim(data: SliceAddition, { population, endpoint, kind, inference, arms, lines, statement, limit, noControl, nullStrata = [] }: Spec) {
  const entries = lines.map(l => (typeof l === "string" ? [l] as const : l));
  const id = `${entries[0][0]}-claim`;
  const { intervention, comparator, regimen } = arms;
  for (const [result, , , binding] of entries) data.bindings.push({ ...arms, population, endpoint, result, ...binding });
  data.claims.push({
    id, kind, situation: population, statement, intervention, comparator, regimen, outcome: { endpoint },
    evidence: entries.map<Line>(([result, notes, own], i) => ({
      result, direction: "supports", inference: own ?? inference, applicability: notes ?? {},
      ...(i > 0 && { overlapNote: sameTrial }),
    })).concat(nullStrata.map((result): Line => ({
      result, direction: "disputes", inference: "randomized-subgroup", applicability: { analysis: exploratory.analysis },
      overlapNote: "These participants are part of the overall trial. Their interval includes no difference and does not establish a different treatment effect.",
    }))),
  });
  data.defeaters.push({ id: `${entries[0][0]}-limit`, kind: "undercutting", status: "residual", target: { claim: id }, basis: { result: entries[0][0] }, statement: limit });
  if (noControl) data.defeaters.push({ id: `${entries[0][0]}-no-control`, kind: "undercutting", status: "open", target: { claim: id }, basis: { result: entries[0][0] }, statement: noControl });
}

const imprecise: Notes = { imprecise: "The confidence interval includes no difference between the groups." };
const exploratory = { ...imprecise, analysis: "The analysis was exploratory and was not powered to decide anything on its own." } satisfies Notes;

// ---------------------------------------------------------------- FOCUS4-N
const metastatic = slice();
metastatic.cohorts.push(
  { id: "focus4-registered", trial: "focus4", n: 1434, description: "Everyone registered into the FOCUS4 trial programme for newly diagnosed metastatic colorectal cancer." },
  { id: "focus4n-itt", trial: "focus4", n: 254, containedIn: "focus4-registered", description: "FOCUS4-N, randomised to maintenance capecitabine or active monitoring." },
  { id: "focus4n-pp", trial: "focus4", containedIn: "focus4n-itt", description: "FOCUS4-N per-protocol analysis: at least one cycle of trial treatment." },
  { id: "focus4n-capecitabine", trial: "focus4", n: 127, containedIn: "focus4n-itt", description: "FOCUS4-N patients assigned maintenance capecitabine." },
);
const maintenance: Situation = { cancer: "colorectal", phase: ["metastatic-maintenance"], performanceStatus: ["0-1", "2"] };
const monitoring: Arms = { intervention: ["capecitabine"], comparator: [{ kind: "observation", id: "active-monitoring" }], comparatorKind: "observation" };
const focus = (spec: Omit<Spec, "population" | "arms">) => claim(metastatic, { population: maintenance, arms: monitoring, ...spec });

focus({
  endpoint: "progression-free-survival", kind: "effect", inference: "randomized-comparison",
  lines: ["mcrc-focus4n-pfs-hr", "mcrc-focus4n-pfs-median", "mcrc-focus4n-pfs-pp"],
  statement: "After first-line treatment that had held or shrunk the cancer, maintenance capecitabine delayed progression compared with active monitoring: median 3.88 versus 1.87 months (hazard ratio 0.40).",
  limit: "The trial closed early with fewer people than planned, and it was open label.",
});
focus({
  endpoint: "progression-free-survival", kind: "effect", inference: "randomized-subgroup",
  lines: ["mcrc-focus4n-pfs-interaction-site"],
  statement: "The effect of maintenance capecitabine on progression did not clearly differ between left-sided and right-sided primary tumours (interaction P = 0.13).",
  limit: "The subgroup comparison had limited power.",
});
focus({
  endpoint: "overall-survival", kind: "effect", inference: "randomized-comparison",
  lines: [["mcrc-focus4n-os-hr", imprecise], "mcrc-focus4n-os-median"],
  statement: "Maintenance capecitabine did not lengthen survival compared with active monitoring: median 14.8 versus 15.2 months (adjusted hazard ratio 0.93).",
  limit: "Survival was a secondary endpoint and the trial was underpowered for it.",
});
focus({
  endpoint: "overall-survival", kind: "effect", inference: "randomized-subgroup",
  lines: ["mcrc-focus4n-os-interaction-site", "mcrc-focus4n-os-interaction-response"],
  statement: "For survival, the test for a difference by side of the primary tumour gave P = 0.076. The test by response at randomisation gave P = 0.005, with a hazard ratio of 0.63 in stable disease and 1.42 in partial response.",
  limit: "These were two of many subgroup tests, without adjustment for the number of comparisons, and the authors say other studies did not find the response effect.",
});
for (const [result, symptom, rates] of [
  ["mcrc-focus4n-fatigue-g2", "Fatigue", "25% with capecitabine and 12% with active monitoring"],
  ["mcrc-focus4n-diarrhoea-g2", "Diarrhoea", "23% with capecitabine and 13% with active monitoring"],
  ["mcrc-focus4n-hfs-g2", "Hand-foot syndrome", "26% with capecitabine and 3% with active monitoring"],
]) focus({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description", lines: [result],
  statement: `${symptom} of grade 2 or worse affected ${rates}.`,
  limit: "Patients and clinicians knew which strategy had been assigned.",
});
focus({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["mcrc-focus4n-diarrhoea-none", "mcrc-focus4n-ppe-none"],
  statement: "No diarrhoea at any point was recorded for 46% of people on capecitabine and 72% on active monitoring. No hand-foot syndrome was recorded for 44% and 87%.",
  limit: "Symptoms were recorded by the treating site, which knew the assigned strategy.",
});
focus({
  endpoint: "quality-of-life", kind: "effect", inference: "randomized-comparison", lines: ["mcrc-focus4n-qol-pain"],
  statement: "Pain and discomfort scores did not clearly differ between maintenance capecitabine and active monitoring (P = 0.11).",
  limit: "Questionnaire returns fell steeply as people progressed.",
});
claim(metastatic, {
  population: maintenance, endpoint: "treatment-received", kind: "rate", inference: "rate-description",
  arms: { intervention: ["capecitabine"], comparator: [], comparatorKind: "none" },
  lines: ["mcrc-focus4n-dose-reduction", "mcrc-focus4n-cycle-delay", "mcrc-focus4n-missed-dose"],
  statement: "Of people on maintenance capecitabine, 37% had a dose reduction, 51% had at least one cycle delayed and 34% missed at least one dose.",
  limit: "These describe the capecitabine group only.",
});

// ---------------------------------------------------------------- ANCHOR
metastatic.cohorts.push(
  { id: "anchor-itt", trial: "nct04854668", n: 748, description: "ANCHOR, all randomised patients; all of them also formed the safety population." },
  { id: "anchor-maintenance", trial: "nct04854668", n: 555, containedIn: "anchor-itt", description: "ANCHOR patients who completed induction and received maintenance treatment." },
  { id: "anchor-adjuvant", trial: "nct04854668", containedIn: "anchor-itt", description: "ANCHOR patients who had prior adjuvant chemotherapy." },
  { id: "anchor-left", trial: "nct04854668", containedIn: "anchor-itt", description: "ANCHOR patients with a left-sided primary tumour." },
);
const rasBrafWildType: Situation = {
  cancer: "colorectal", phase: ["metastatic-first-line"], rasStatus: ["wild-type"], brafStatus: ["wild-type"],
  mismatchRepair: ["proficient"], performanceStatus: ["0-1"],
};
const anchorArms: Arms = {
  intervention: ["anlotinib", "oxaliplatin", "capecitabine"], comparator: ["bevacizumab", "oxaliplatin", "capecitabine"],
  comparatorKind: "active", regimen: "induction-then-maintenance",
};
const anchor = (spec: Omit<Spec, "population" | "arms">) => claim(metastatic, { population: rasBrafWildType, arms: anchorArms, ...spec });
const exploratorySubgroup: Notes = { analysis: "The subgroup analysis was exploratory and was not powered to decide anything on its own." };
const chinaOnly = "All patients were enrolled in China and treatment was open label.";

anchor({
  endpoint: "progression-free-survival", kind: "effect", inference: "randomized-comparison",
  lines: [["mcrc-anchor-pfs-hr", imprecise], "mcrc-anchor-pfs-median", ["mcrc-anchor-pfs-inv-hr", imprecise], "mcrc-anchor-pfs-inv-median"],
  statement: "In RAS and BRAF wild-type metastatic colorectal cancer, anlotinib with CapeOX was not shown to be non-inferior to bevacizumab with CapeOX for progression-free survival: median 11.0 months in both groups (hazard ratio 1.00, 95% confidence interval 0.84 to 1.18, margin 1.09).",
  limit: "Survival results were not yet mature, and all patients were enrolled in China.",
});
anchor({
  endpoint: "progression-free-survival", kind: "effect", inference: "randomized-subgroup",
  lines: [
    ["mcrc-anchor-pfs-adj-chemo-hr", exploratory], ["mcrc-anchor-pfs-adj-chemo-median", exploratorySubgroup],
    ["mcrc-anchor-pfs-left-hr", exploratory], ["mcrc-anchor-pfs-left-median", exploratorySubgroup],
  ],
  statement: "Progression-free survival stayed similar between the two regimens after prior adjuvant chemotherapy (hazard ratio 1.03) and with left-sided tumours (hazard ratio 1.01).",
  limit: "No test of whether the treatment effect differed between subgroups is reported in the text.",
});
claim(metastatic, {
  population: { ...rasBrafWildType, phase: ["metastatic-maintenance"] }, endpoint: "progression-free-survival", kind: "effect",
  inference: "randomized-subgroup",
  arms: { intervention: ["anlotinib", "capecitabine"], comparator: ["bevacizumab", "capecitabine"], comparatorKind: "active", regimen: "maintenance" },
  lines: ["mcrc-anchor-maint-hr", "mcrc-anchor-maint-median"].map((result, i): Entry => [result, {
    ...(i === 0 && imprecise),
    analysis: "The maintenance analysis was added after the trial was designed.",
    subgroup: "Only people who reached maintenance are counted.",
    "post-randomization": "Who reached maintenance was settled after randomisation, so the groups are not protected by it.",
  }]),
  statement: "Among people who reached maintenance, median progression-free survival was 7.1 months with anlotinib plus capecitabine and 6.9 months with bevacizumab plus capecitabine (hazard ratio 0.99).",
  limit: "The comparison was post hoc and restricted to people who completed induction treatment.",
});
anchor({
  endpoint: "objective-response", kind: "effect", inference: "randomized-comparison", lines: ["mcrc-anchor-orr"],
  statement: "Tumours shrank by the response criteria in 61.9% with anlotinib plus CapeOX and 62.1% with bevacizumab plus CapeOX.",
  limit: "Response does not show whether people live longer.",
});
anchor({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description", lines: ["mcrc-anchor-hepatectomy"],
  statement: "Surgery to remove liver metastases was done in 3.8% with anlotinib plus CapeOX and 2.9% with bevacizumab plus CapeOX.",
  limit: "People whose metastases could be removed at the outset were excluded.",
});
for (const [results, statement] of [
  [["mcrc-anchor-trae-g3", "mcrc-anchor-trae-any"], "Treatment-related adverse events of grade 3 or worse affected 64.9% with anlotinib plus CapeOX and 44.8% with bevacizumab plus CapeOX. Events of any grade affected 98.1% and 97.9%."],
  [["mcrc-anchor-neutrophils-g3", "mcrc-anchor-platelets-g3"], "Grade 3 or worse falls in neutrophil count affected 19.8% with anlotinib and 10.1% with bevacizumab, and falls in platelet count 13.4% and 8.3%, each with CapeOX."],
  [["mcrc-anchor-hypertension-g3", "mcrc-anchor-triglycerides-g3"], "Grade 3 or worse high blood pressure affected 11.5% with anlotinib and 6.4% with bevacizumab, and raised triglycerides 11.0% and 2.9%, each with CapeOX."],
  [["mcrc-anchor-diarrhoea-g3", "mcrc-anchor-ppe-g3"], "Grade 3 diarrhoea affected 4.3% with anlotinib and 3.5% with bevacizumab, and grade 3 hand-foot syndrome 5.4% and 8.0%, each with CapeOX."],
  [["mcrc-anchor-serious-ae", "mcrc-anchor-serious-trae"], "Serious adverse events affected 37.5% with anlotinib plus CapeOX and 32.5% with bevacizumab plus CapeOX. Those considered treatment related affected 23.9% and 17.1%."],
  [["mcrc-anchor-serious-platelets", "mcrc-anchor-serious-ileus"], "A serious treatment-related fall in platelet count affected 6.4% with anlotinib and 4.0% with bevacizumab, and serious ileus 2.9% and 1.6%, each with CapeOX."],
  [["mcrc-anchor-trae-death"], "Deaths due to treatment-related adverse events occurred in 1.6% with anlotinib plus CapeOX and 1.1% with bevacizumab plus CapeOX."],
] as [string[], string][]) anchor({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description", lines: results, statement, limit: chinaOnly,
});
claim(metastatic, {
  population: { ...rasBrafWildType, phase: ["metastatic-maintenance"] }, endpoint: "adverse-event", kind: "safety",
  inference: "rate-description",
  arms: { intervention: ["anlotinib", "capecitabine"], comparator: ["bevacizumab", "capecitabine"], comparatorKind: "active", regimen: "maintenance" },
  lines: ["mcrc-anchor-maint-trae-g3"],
  statement: "During maintenance, grade 3 or worse treatment-related adverse events affected 26.6% with anlotinib plus capecitabine and 26.8% with bevacizumab plus capecitabine.",
  limit: "Only people who reached maintenance are counted.",
});
anchor({
  endpoint: "treatment-discontinuation", kind: "safety", inference: "rate-description", lines: ["mcrc-anchor-ae-stop"],
  statement: "Adverse events led to discontinuation in 8.0% with anlotinib plus CapeOX and 9.1% with bevacizumab plus CapeOX.",
  limit: "The paper's disposition paragraph gives a lower figure for adverse events as the reason treatment ended.",
});
anchor({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description", lines: ["mcrc-anchor-dose-reduction"],
  statement: "Adverse events led to a dose reduction in 47.5% with anlotinib plus CapeOX and 34.4% with bevacizumab plus CapeOX.",
  limit: "Dose reduction of bevacizumab was not permitted, so reductions in that group concern the chemotherapy.",
});
anchor({
  endpoint: "quality-of-life", kind: "effect", inference: "randomized-comparison",
  lines: ["mcrc-anchor-qol-ghs", "mcrc-anchor-qol-vas"],
  statement: "To the end of cycle 18, global health status changed by 4.5 points with anlotinib plus CapeOX and 5.3 with bevacizumab plus CapeOX, and the visual analogue scale by 1.2 and 1.6. Neither group had a meaningful decline.",
  limit: "Questionnaires were completed by people who knew their treatment, and later cycles count only those still on study.",
});

// ---------------------------------------------------------------- RATIONALE-302
const oesophagus = slice();
oesophagus.cohorts.push(
  { id: "r302-itt", trial: "rationale-302", n: 512, description: "RATIONALE-302, all randomised patients with previously treated oesophageal squamous cell carcinoma." },
  { id: "r302-safety", trial: "rationale-302", n: 495, containedIn: "r302-itt", description: "RATIONALE-302 patients who received at least one dose of assigned treatment." },
  { id: "r302-tap10", trial: "rationale-302", n: 157, containedIn: "r302-itt", description: "RATIONALE-302 patients with a PD-L1 tumour area positivity score of 10% or more." },
  { id: "r302-tap-low", trial: "rationale-302", containedIn: "r302-itt", description: "RATIONALE-302 patients with a PD-L1 tumour area positivity score below 10%." },
  { id: "r302-tap-unknown", trial: "rationale-302", containedIn: "r302-itt", description: "RATIONALE-302 patients whose PD-L1 status was unknown." },
);
const secondLine: Situation = {
  cancer: "esophageal", phase: ["metastatic-later-line"], oesophagealHistology: ["squamous"],
  resectability: ["locally-advanced", "metastatic"], performanceStatus: ["0-1"],
};
const r302Arms: Arms = {
  intervention: ["tislelizumab"], comparator: ["paclitaxel", "docetaxel", "irinotecan"], comparatorKind: "active",
  regimen: "investigator-choice-single-agent-chemotherapy",
};
const r302 = (spec: Omit<Spec, "population" | "arms">) => claim(oesophagus, { population: secondLine, arms: r302Arms, ...spec });
const openLabel = "Treatment was open label and response and progression were not centrally reviewed.";

r302({
  endpoint: "overall-survival", kind: "effect", inference: "randomized-comparison",
  lines: ["oes-r302-os-hr", "oes-r302-os-median", "oes-r302-os-12m", "oes-r302-os-adjusted-pdl1"].map((result): Entry =>
    result === "oes-r302-os-adjusted-pdl1" ? [result, { analysis: "The adjustment for PD-L1 status was made after the results were known." }] : result),
  nullStrata: ["oes-r302-os-tap-low", "oes-r302-os-tap-unknown"],
  statement: "In previously treated oesophageal squamous cell carcinoma, tislelizumab lengthened survival compared with chemotherapy: median 8.6 versus 6.3 months (hazard ratio 0.70), with 37.4% and 23.7% alive at 12 months.",
  limit: "Far more people in the chemotherapy group received another PD-1 or PD-L1 antibody afterwards, which the trial did not adjust for.",
});
oesophagus.defeaters.push({
  id: "oes-r302-os-subsequent-imbalance", kind: "undercutting", status: "residual", target: { claim: "oes-r302-os-hr-claim" },
  basis: { result: "oes-r302-subsequent-pd1" },
  statement: "Later PD-1 or PD-L1 antibodies were given to 21.5% of the chemotherapy group and 4.3% of the tislelizumab group, so the comparison is of treatment strategies.",
});
r302({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description", lines: ["oes-r302-subsequent-pd1"],
  statement: "After leaving study treatment, 4.3% of the tislelizumab group and 21.5% of the chemotherapy group received an anti-PD-1 or anti-PD-L1 antibody.",
  limit: "Later treatment was not randomised.",
});
const tap10Cut = { oesophagealTap: "The trial's cut was a score of 10% or more, higher than the 5% boundary this population is filed under." };
claim(oesophagus, {
  population: { ...secondLine, oesophagealTap: ["5-or-more"] }, endpoint: "overall-survival", kind: "effect", inference: "randomized-subgroup",
  arms: { ...r302Arms, assay: "VENTANA PD-L1 SP263 (TAP)", sourceInterval: { dimension: "oesophagealTap", min: 10, unit: "%" } },
  lines: [["oes-r302-os-tap10", tap10Cut], ["oes-r302-os-tap10-median", tap10Cut]],
  statement: "With a PD-L1 tumour area positivity score of 10% or more, median survival was 10.3 months with tislelizumab and 6.8 months with chemotherapy (hazard ratio 0.54).",
  limit: "This was the key secondary endpoint in a subgroup, and the arms held different shares of people with this score.",
});
claim(oesophagus, {
  population: secondLine, endpoint: "overall-survival", kind: "effect", inference: "randomized-subgroup", arms: r302Arms,
  lines: [["oes-r302-os-interaction-pdl1", { analysis: "The interaction analysis was done after the results were known." }],
    ["oes-r302-os-tap-low", exploratory, "randomized-subgroup", { assay: "VENTANA PD-L1 SP263 (TAP)" }],
    ["oes-r302-os-tap-unknown", exploratory, "randomized-subgroup", { assay: "VENTANA PD-L1 SP263 (TAP)" }]],
  statement: "The survival effect did not clearly differ by PD-L1 score (interaction P = 0.21). The hazard ratio was 0.82 with a score below 10% and 0.67 when the score was unknown.",
  limit: "The interaction test was added after the results were known, and a non-significant test does not show that the effects are equal.",
});
r302({
  endpoint: "progression-free-survival", kind: "effect", inference: "randomized-comparison",
  lines: [["oes-r302-pfs-hr", imprecise], "oes-r302-pfs-median", "oes-r302-pfs-6m", "oes-r302-pfs-12m"],
  statement: "Progression-free survival did not clearly differ: median 1.6 months with tislelizumab and 2.1 months with chemotherapy (hazard ratio 0.83). The estimated rates at 12 months were 12.7% and 1.9%.",
  limit: openLabel,
});
r302({
  endpoint: "objective-response", kind: "effect", inference: "randomized-comparison", lines: ["oes-r302-orr"],
  statement: "Tumours shrank by the response criteria in 20.3% with tislelizumab and 9.8% with chemotherapy.",
  limit: openLabel,
});
r302({
  endpoint: "complete-response", kind: "effect", inference: "randomized-comparison", lines: ["oes-r302-cr"],
  statement: "A complete response was recorded in 2.0% with tislelizumab and 0.4% with chemotherapy.",
  limit: "Very few people reached a complete response.",
});
for (const [results, statement] of [
  [["oes-r302-trae-g3", "oes-r302-trae-any"], "Treatment-related adverse events of grade 3 or worse affected 18.8% on tislelizumab and 55.8% on chemotherapy. Events of any grade affected 73.3% and 93.8%."],
  [["oes-r302-trae-serious", "oes-r302-trae-death"], "Serious treatment-related adverse events affected 14.1% on tislelizumab and 19.6% on chemotherapy, and deaths attributed to treatment 2.0% and 2.9%."],
  [["oes-r302-trae-anaemia"], "Treatment-related anaemia of any grade affected 11.0% on tislelizumab and 34.6% on chemotherapy."],
] as [string[], string][]) r302({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description", lines: results, statement,
  limit: "Treatment lasted longer with tislelizumab, and investigators knew which treatment was given.",
});
r302({
  endpoint: "treatment-discontinuation", kind: "safety", inference: "rate-description", lines: ["oes-r302-trae-stop"],
  statement: "Treatment-related adverse events led to discontinuation in 6.7% on tislelizumab and 13.8% on chemotherapy.",
  limit: "Stopping for progression is not counted.",
});

// ---------------------------------------------------------------- ABC-06
const biliary = slice();
biliary.cohorts.push({ id: "btc-abc06-folfox", trial: "abc-06", n: 81, containedIn: "btc-abc06", description: "ABC-06 patients assigned FOLFOX with active symptom control." });
const abcArms: Arms = { intervention: ["folfox"], comparator: [], comparatorKind: "observation", regimen: "active-symptom-control-in-both-arms" };
const abc = (spec: Omit<Spec, "population" | "arms">) => claim(biliary, { population: second, arms: abcArms, ...spec });
const ampulla = "The trial also enrolled ampullary cancers, and it was open label in one country.";

abc({
  endpoint: "overall-survival", kind: "rate", inference: "rate-description",
  lines: ["btc-abc06-os-median", "btc-abc06-os-6m", "btc-abc06-os-12m"],
  statement: "After cisplatin and gemcitabine, median survival was 6.2 months with FOLFOX added to symptom control and 5.3 months with symptom control alone. Survival was 50.6% and 35.5% at 6 months, and 25.9% and 11.4% at 12 months.",
  limit: ampulla,
});
abc({
  endpoint: "overall-survival", kind: "rate", inference: "rate-description",
  lines: [["btc-abc06-os-sensitivity", { analysis: "Added after stratification errors were found." }]],
  statement: "A sensitivity analysis using the stratification categories recorded at randomisation gave a hazard ratio for death of 0.68 with FOLFOX.",
  limit: "The analysis was added after data checks found baseline errors.",
});
claim(biliary, {
  population: second, endpoint: "overall-survival", kind: "prognosis", inference: "prognostic-association",
  arms: { intervention: [], comparator: [], comparatorKind: "none" },
  lines: ["btc-abc06-prognosis-albumin", "btc-abc06-prognosis-platinum", "btc-abc06-prognosis-stage"],
  statement: "In a model that also held treatment group, high albumin went with a lower risk of death (hazard ratio 0.54). The ratio was 0.71 for platinum-sensitive disease and 1.33 for metastatic disease.",
  limit: "These are associations with how long people lived, not evidence about who benefits from FOLFOX.",
});
const onlyFolfox: Arms = { intervention: ["folfox"], comparator: [], comparatorKind: "none" };
const folfox = (spec: Omit<Spec, "population" | "arms">) => claim(biliary, { population: second, arms: onlyFolfox, ...spec });
const noControl = "The symptom-control group had no scheduled scans, so there is no comparison group for this figure.";
folfox({
  endpoint: "progression-free-survival", kind: "effect", inference: "single-arm",
  lines: ["btc-abc06-folfox-pfs-median", "btc-abc06-folfox-pfs-6m", "btc-abc06-folfox-pfs-12m"],
  statement: "In the FOLFOX group, median progression-free survival was 4.0 months, with 32.1% free of progression at 6 months and 8.6% at 12 months.",
  limit: "Scans were read by the investigators, about every 3 months.", noControl,
});
folfox({
  endpoint: "objective-response", kind: "effect", inference: "single-arm", lines: ["btc-abc06-folfox-orr"],
  statement: "Tumours shrank by the response criteria in 4 of 81 people in the FOLFOX group.",
  limit: "Response was investigator assessed with no central review.", noControl,
});
folfox({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description",
  lines: ["btc-abc06-folfox-dose-reduced", "btc-abc06-folfox-completed"],
  statement: "Of 75 people who started FOLFOX, 61% needed a dose reduced or left out. Of the 81 assigned to it, 16% completed all 12 cycles.",
  limit: "The two percentages use different denominators.",
});
folfox({
  endpoint: "treatment-discontinuation", kind: "safety", inference: "rate-description", lines: ["btc-abc06-folfox-stop-toxicity"],
  statement: "Intolerable toxicity was the reason for stopping FOLFOX early in 10 people.",
  limit: "Disease progression was the more common reason for stopping.",
});
folfox({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["btc-abc06-folfox-neutropenia-g3", "btc-abc06-folfox-fatigue-g3", "btc-abc06-folfox-infection-g3", "btc-abc06-folfox-fatal"],
  statement: "Grade 3 to 5 events that investigators linked to chemotherapy included neutropenia in 12%, fatigue in 11% and infection in 10% of the FOLFOX group. Three deaths were related to chemotherapy.",
  limit: "Causality was judged by investigators who knew the treatment.",
});
abc({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["btc-abc06-fatigue-g3", "btc-abc06-neutropenia-g3", "btc-abc06-infection-g3", "btc-abc06-biliary-g3"],
  statement: "Counting every grade 3 event whatever its cause, FOLFOX plus symptom control against symptom control alone gave fatigue in 19% and 7%, neutropenia in 10% and 1%, infection in 15% and 4%, and biliary events in 16% and 16%.",
  limit: "People on FOLFOX were seen twice as often, which may have found more events.",
});
claim(biliary, {
  population: second, endpoint: "treatment-received", kind: "rate", inference: "rate-description",
  arms: { intervention: [], comparator: [], comparatorKind: "none" },
  lines: ["btc-abc06-control-off-protocol-chemo"],
  statement: "In the symptom-control group, 10% received chemotherapy outside the protocol.",
  limit: "Chemotherapy outside the protocol could narrow the survival difference.",
});

// ---------------------------------------------------------------- ClarIDHy, final overall survival
biliary.cohorts.push({ id: "btc-claridhy-final-treated", trial: "claridhy", n: 182, containedIn: "btc-claridhy", description: "ClarIDHy safety population before any crossover." });
const ivoArms: Arms = { intervention: ["ivosidenib"], comparator: [], comparatorKind: "placebo" };
const ivo = (spec: Omit<Spec, "population" | "arms">) => claim(biliary, { population: idh, arms: ivoArms, ...spec });
const crossover = "Most people assigned placebo later received ivosidenib.";

ivo({
  endpoint: "overall-survival", kind: "rate", inference: "rate-description",
  lines: ["btc-claridhy-os-median", "btc-claridhy-os-12m"],
  statement: "In previously treated IDH1-mutant cholangiocarcinoma, median survival was 10.3 months with ivosidenib and 7.5 months with placebo, and 43% and 36% were alive at 12 months.",
  limit: crossover,
});
ivo({
  endpoint: "overall-survival", kind: "rate", inference: "rate-description",
  lines: ["btc-claridhy-rpsft-nobootstrap", "btc-claridhy-rpsft-placebo-median"].map((r, i): Entry => [r,
    i === 0 ? { analysis: "An added sensitivity analysis, done without bootstrapping." } : {}]),
  statement: "A model that adjusts for crossover estimated median survival on placebo at 5.1 months. An added analysis without bootstrapping gave a narrower interval around the same hazard ratio of 0.49.",
  limit: "The authors say the narrower interval leaves out the uncertainty of the crossover adjustment, and the planned bootstrapped interval included no difference.",
});
ivo({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description", lines: ["btc-claridhy-crossover"],
  statement: "By the final data cutoff, 70% of people assigned placebo had crossed over to ivosidenib.",
  limit: "The survival comparison as randomised is diluted by this crossover.",
});
claim(biliary, {
  population: idh, endpoint: "treatment-received", kind: "rate", inference: "rate-description", arms: ivoArms,
  lines: ["btc-claridhy-treatment-duration"],
  statement: "Median time on study treatment was 2.8 months with ivosidenib and 1.6 months with placebo.",
  limit: "Time on treatment depends on progression and on stopping for any reason.",
});
ivo({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["btc-claridhy-ascites-g3", "btc-claridhy-anaemia-g3", "btc-claridhy-bilirubin-g3", "btc-claridhy-hyponatraemia-g3"],
  statement: "Grade 3 or worse events with ivosidenib and placebo included ascites in 9% and 7%, anaemia in 7% and none, raised bilirubin in 6% and 2%, and low sodium in 6% and 10%.",
  limit: "Time on treatment was longer with ivosidenib.",
});
ivo({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["btc-claridhy-nausea-any", "btc-claridhy-qt"],
  statement: "Nausea of any grade affected 42% on ivosidenib and 29% on placebo. A prolonged QT interval on the heart tracing affected 10% and 3%.",
  limit: "Heart rhythm changes were a prespecified event of interest; the grade is not given here.",
});
ivo({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["btc-claridhy-serious-ivosidenib", "btc-claridhy-serious-placebo", "btc-claridhy-death-teae"],
  statement: "Serious adverse events affected 34% on ivosidenib and 24% on placebo. Events leading to death affected 5% on ivosidenib, none judged to be caused by treatment.",
  limit: "Serious events include those caused by the cancer itself.",
});
ivo({
  endpoint: "treatment-discontinuation", kind: "safety", inference: "rate-description", lines: ["btc-claridhy-discontinuation"],
  statement: "Adverse events led to discontinuation in 7% on ivosidenib and 8% on placebo.",
  limit: "Most people stopped because the cancer progressed.",
});
ivo({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description", lines: ["btc-claridhy-dose-reduction"],
  statement: "Adverse events led to a dose reduction in 4% of people on ivosidenib and in none on placebo.",
  limit: "Dose interruptions are not counted in this figure.",
});
ivo({
  endpoint: "quality-of-life", kind: "effect", inference: "randomized-comparison",
  lines: ["btc-claridhy-qol-physical-c2", "btc-claridhy-qol-physical-c3", "btc-claridhy-qol-pain-c2"],
  statement: "Physical functioning held up better with ivosidenib than with placebo, by 11.0 points at the start of cycle 2 and 12.3 at cycle 3. Pain scores also favoured ivosidenib at cycle 2, with a difference of -10.4 points on a scale where lower means less pain.",
  limit: "Few people remained to answer by cycle 3, because many had progressed and left the study.",
});

// ---------------------------------------------------------------- ACHIEVE
const colon = slice();
colon.cohorts.push(
  { id: "achieve-mitt", trial: "idea-collaboration", n: 1291, containedIn: "idea-stage3-mitt", overlapsWith: ["achieve-psn"], description: "ACHIEVE, Japanese patients with stage III colon cancer in the modified intention-to-treat population; part of the IDEA collaboration." },
  { id: "achieve-low-risk", trial: "idea-collaboration", containedIn: "achieve-mitt", description: "ACHIEVE patients with T1-3 and N1 disease." },
  { id: "achieve-high-risk", trial: "idea-collaboration", containedIn: "achieve-mitt", description: "ACHIEVE patients with T4 or N2 disease." },
  { id: "achieve-folfox", trial: "idea-collaboration", containedIn: "achieve-mitt", description: "ACHIEVE patients treated with mFOLFOX6." },
  { id: "achieve-capox", trial: "idea-collaboration", containedIn: "achieve-mitt", description: "ACHIEVE patients treated with CAPOX." },
  { id: "achieve-folfox-low", trial: "idea-collaboration", containedIn: "achieve-folfox", description: "ACHIEVE low-risk patients treated with mFOLFOX6." },
  { id: "achieve-capox-low", trial: "idea-collaboration", containedIn: "achieve-capox", description: "ACHIEVE low-risk patients treated with CAPOX." },
  { id: "achieve-folfox-high", trial: "idea-collaboration", containedIn: "achieve-folfox", description: "ACHIEVE high-risk patients treated with mFOLFOX6." },
  { id: "achieve-capox-high", trial: "idea-collaboration", containedIn: "achieve-capox", description: "ACHIEVE high-risk patients treated with CAPOX." },
);
const duration = (drugs: string[]): Arms => ({ intervention: drugs, comparator: drugs, comparatorKind: "active", regimen: "3-months-vs-6-months" });
const either = duration(["oxaliplatin"]);
const folfoxArms = duration(["oxaliplatin", "fluorouracil"]);
const capoxArms = duration(["oxaliplatin", "capecitabine"]);
const noMargin = "ACHIEVE set no non-inferiority margin of its own; its results were planned to feed the IDEA pooled analysis.";

claim(colon, {
  population: STAGE_III, endpoint: "disease-free-survival", kind: "effect", inference: "randomized-comparison", arms: either,
  lines: [["colon-achieve-dfs-hr", imprecise], "colon-achieve-dfs-3y"],
  statement: "In Japanese patients with resected stage III colon cancer, 3-year disease-free survival was 79.5% after 3 months of oxaliplatin-based chemotherapy and 77.9% after 6 months (hazard ratio 0.95).",
  limit: noMargin,
});
for (const [population, key, group, short, long, ratio] of [
  [STAGE_III_LOW_RISK, "low", "low-risk (T1-3 N1)", "90.5%", "87.3%", "0.81"],
  [STAGE_III_HIGH_RISK, "high", "high-risk (T4 or N2)", "65.4%", "66.5%", "1.07"],
] as const) claim(colon, {
  population, endpoint: "disease-free-survival", kind: "effect", inference: "randomized-subgroup", arms: either,
  lines: [[`colon-achieve-dfs-${key}-hr`, imprecise], `colon-achieve-dfs-${key}-3y`],
  statement: `In ${group} disease, 3-year disease-free survival was ${short} after 3 months and ${long} after 6 months of treatment (hazard ratio ${ratio}).`,
  limit: "No test of whether the effect of duration differed between risk groups was reported.",
});
for (const [arms, key, name, short, long, ratio] of [
  [folfoxArms, "folfox", "mFOLFOX6", "73.9%", "72.3%", "1.07"],
  [capoxArms, "capox", "CAPOX", "81.4%", "79.7%", "0.90"],
] as const) claim(colon, {
  population: STAGE_III, endpoint: "disease-free-survival", kind: "effect", inference: "randomized-subgroup", arms,
  lines: [[`colon-achieve-dfs-${key}-hr`, imprecise], `colon-achieve-dfs-${key}-3y`],
  statement: `With ${name}, 3-year disease-free survival was ${short} after 3 months and ${long} after 6 months of treatment (hazard ratio ${ratio}).`,
  limit: "The physician chose the chemotherapy regimen, so results for the two regimens are not a randomised comparison of them.",
});
for (const [population, arms, key, name, group, ratio] of [
  [STAGE_III_LOW_RISK, folfoxArms, "folfox-low", "mFOLFOX6", "low-risk", "1.24"],
  [STAGE_III_LOW_RISK, capoxArms, "capox-low", "CAPOX", "low-risk", "0.64"],
  [STAGE_III_HIGH_RISK, folfoxArms, "folfox-high", "mFOLFOX6", "high-risk", "1.09"],
  [STAGE_III_HIGH_RISK, capoxArms, "capox-high", "CAPOX", "high-risk", "1.06"],
] as const) claim(colon, {
  population, endpoint: "disease-free-survival", kind: "effect", inference: "randomized-subgroup", arms,
  lines: [[`colon-achieve-dfs-${key}-hr`, {
    ...exploratory, subgroup: "A small cell of risk group by chosen regimen, not stated as prespecified.",
  }]],
  statement: `In ${group} disease treated with ${name}, the hazard ratio for 3 versus 6 months was ${ratio}.`,
  limit: "Small cells of this kind often differ by chance, and no interaction test was reported.",
});
for (const [grade, short, long] of [["2", "13%", "30%"], ["3", "0.9%", "6%"]]) claim(colon, {
  population: STAGE_III, endpoint: "adverse-event", kind: "safety", inference: "rate-description", arms: either,
  lines: [`colon-achieve-psn-acute-g${grade}`],
  statement: `During treatment, grade ${grade} nerve damage affected ${short} with 3 months and ${long} with 6 months of chemotherapy.`,
  limit: "Patients and doctors knew the planned duration.",
});
for (const [arms, key, name, short, long] of [
  [capoxArms, "capox", "CAPOX", "8%", "21%"],
  [folfoxArms, "folfox", "mFOLFOX6", "16%", "34%"],
] as const) claim(colon, {
  population: STAGE_III, endpoint: "adverse-event", kind: "safety", inference: "rate-description", arms,
  lines: [`colon-achieve-psn-3y-${key}`],
  statement: `Three years after starting ${name}, nerve damage of any grade remained in ${short} after 3 months of treatment and ${long} after 6 months.`,
  limit: "Fewer people were assessed at three years than started treatment.",
});
claim(colon, {
  population: STAGE_III, endpoint: "adverse-event", kind: "safety", inference: "rate-description", arms: either,
  lines: ["colon-achieve-hfs-g2"],
  statement: "Grade 2 hand-foot syndrome during treatment affected 9% with 6 months and 5% with 3 months of chemotherapy.",
  limit: "Hand-foot syndrome goes with the fluoropyrimidine given alongside oxaliplatin, which differed between patients.",
});

export const wave26GiBackfill: Record<string, SliceAddition> = {
  "metastatic-colorectal": metastatic, "oesophageal-treatment": oesophagus, "biliary-tract-treatment": biliary, "colon-adjuvant": colon,
};
