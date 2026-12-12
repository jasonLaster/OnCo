import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as acc } from "./adrenocortical-carcinoma/bindings";
import { treatedPlatinum } from "./adrenocortical-carcinoma/situations";
import { BCC } from "./bcc-treatment/situations";
import { arms as bone } from "./bone-sarcoma/bindings";
import { mgmtAssays, replace } from "./glioblastoma-mgmt/bindings";
import { U } from "./glioblastoma-mgmt/situations";
import { arms as glioma } from "./idh-mutant-glioma/bindings";
import { grade3 } from "./idh-mutant-glioma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;

function report(slice: SliceAddition, prefix: string, population: Situation, arms: Contrast) {
  return (key: string, endpoint: Endpoint, statement: string, inference: Line["inference"] = "rate-description",
    applicability: Line["applicability"] = {}) => {
    const result = prefix + key;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" || endpoint === "second-primary";
    slice.bindings.push({ ...arms, population, result, endpoint });
    slice.claims.push({
      id: result, situation: population, statement, outcome: { endpoint },
      kind: safety ? "safety" : inference === "rate-description" ? "rate" : "effect",
      intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen, assay: arms.assay,
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
  };
}

function limit(slice: SliceAddition, claim: string, statement: string, result = claim) {
  slice.defeaters.push({
    id: claim + "-fulltext-limit", kind: "undercutting", status: "residual",
    target: { claim }, basis: { result }, statement,
  });
}

const uncertain = { imprecise: "The confidence interval includes both benefit and harm." };
const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const stop = "treatment-discontinuation";

// BOLT compared two doses. The safety population excludes one person assigned 800 mg.
// Keep disease extent in the regimen and cohort as bccRisk describes local recurrence risk.
const skin: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "bcc-bolt-all", trial: "bolt", n: 230, description: "BOLT randomised patients with locally advanced or metastatic basal cell carcinoma" },
    { id: "bcc-bolt-local", trial: "bolt", n: 194, containedIn: "bcc-bolt-all", description: "Locally advanced disease unsuitable for curative surgery or radiotherapy" },
    { id: "bcc-bolt-met", trial: "bolt", n: 36, containedIn: "bcc-bolt-all", description: "Metastatic basal cell carcinoma" },
    { id: "bcc-bolt-treated", trial: "bolt", containedIn: "bcc-bolt-all", overlapsWith: ["bcc-bolt-local", "bcc-bolt-met"], description: "Treated patients, 79 at 200 mg and 150 at 800 mg" },
  ],
};
const bolt = (extent: string) => report(skin, "bcc-bolt-", BCC, {
  intervention: ["sonidegib"], comparator: ["sonidegib"], comparatorKind: "active",
  regimen: "Sonidegib 200 mg versus 800 mg daily for " + extent + " basal cell carcinoma",
});
const local = bolt("locally advanced");
const met = bolt("metastatic");
const pooled = bolt("locally advanced or metastatic");
const extent = { subgroup: "Disease extent was a randomisation stratum. The authors planned no statistical comparisons between doses." };
local("local-orr", "objective-response",
  "For locally advanced disease, central review found a response in 56.1% on sonidegib 200 mg and 45.3% on 800 mg.", "rate-description", extent);
met("met-orr", "objective-response",
  "For metastatic disease, central review found a response in 7.7% on sonidegib 200 mg and 17.4% on 800 mg.", "rate-description", extent);
local("local-os", os,
  "For locally advanced disease, estimated two-year survival was 93.2% on sonidegib 200 mg and 90.7% on 800 mg.", "rate-description", extent);
met("met-os", os,
  "For metastatic disease, estimated two-year survival was 69.3% on sonidegib 200 mg and 69.1% on 800 mg.", "rate-description", extent);
pooled("severe", ae, "Across both disease groups, 43% on sonidegib 200 mg and 64% on 800 mg had a grade 3 or 4 adverse event.");
pooled("related", ae, "Investigators suspected a link to sonidegib for grade 3 or 4 side effects in 30.4% on 200 mg and 43.3% on 800 mg.");
pooled("serious", ae, "Serious adverse events of any cause affected 20.3% on sonidegib 200 mg and 38.7% on 800 mg.");
pooled("stop", stop, "In the safety analysis, adverse events led 30.4% on sonidegib 200 mg and 40% on 800 mg to stop treatment.");
pooled("fatal", ae, "One patient on sonidegib 200 mg and seven on 800 mg died during treatment. Investigators attributed none of these deaths to treatment.");
limit(skin, "bcc-bolt-met-orr", "Only a small group had metastatic disease. The trial did not plan a statistical test comparing doses.");
limit(skin, "bcc-bolt-local-orr", "The two doses were randomised, but the investigators did not plan a statistical comparison between them.");
limit(skin, "bcc-bolt-stop", "The patient disposition summary gives different percentages. The safety analysis counts people who took the drug.");

// The setting dimension has no recurrence value. Keep recurrence explicit in the
// cohort, regimen and claims, separate from initial treatment in CheckMate 498.
const brain: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "gbm-cm143-itt", trial: "checkmate-143", n: 369, description: "Randomised at first recurrence after radiotherapy and temozolomide" },
    { id: "gbm-cm143-treated", trial: "checkmate-143", n: 347, containedIn: "gbm-cm143-itt", description: "Received nivolumab (182) or bevacizumab (165)" },
    { id: "gbm-cm143-meth", trial: "checkmate-143", containedIn: "gbm-cm143-itt", description: "Locally reported methylated MGMT promoter, 43 and 42 patients" },
    { id: "gbm-cm143-unmeth", trial: "checkmate-143", containedIn: "gbm-cm143-itt", description: "Locally reported unmethylated MGMT promoter, 59 and 67 patients" },
    { id: "gbm-cm143-steroids", trial: "checkmate-143", containedIn: "gbm-cm143-itt", description: "Corticosteroids at baseline, 73 and 79 patients" },
    { id: "gbm-cm143-no-steroids", trial: "checkmate-143", containedIn: "gbm-cm143-itt", description: "No corticosteroids at baseline, 111 and 106 patients" },
    { id: "gbm-cm498-pdl1-positive", trial: "checkmate-498", containedIn: "gbm-cm498", description: "Baseline tumour PD-L1 at least 1%, 104 and 125 patients" },
    { id: "gbm-cm498-pdl1-negative", trial: "checkmate-498", containedIn: "gbm-cm498", description: "Baseline tumour PD-L1 below 1%, 171 and 155 patients" },
  ],
};
const relapse = (marker?: "methylated" | "unmethylated") => report(brain, "gbm-cm143-",
  { cancer: "glioblastoma", ...(marker && { mgmtMethylation: [marker] }) }, {
    intervention: ["nivolumab"], comparator: ["bevacizumab-glioma"], comparatorKind: "active",
    regimen: "Nivolumab versus bevacizumab at first recurrence after radiotherapy and temozolomide",
    ...(marker && { assay: "Local MGMT promoter methylation assessment, method not collected" }),
  });
const recurrent = relapse();
const exploratory = { analysis: "The trial treated these subgroup comparisons as exploratory. Separate estimates cannot establish an interaction." };
const safety = { analysis: "Safety was exploratory and included treated patients." };
recurrent("os", os, "At first recurrence, nivolumab showed no clear survival advantage over bevacizumab. The hazard ratio for death was 1.04 (95% confidence interval 0.83 to 1.30).", "randomized-comparison", uncertain);
recurrent("median", os, "At first recurrence, median survival from randomisation was 9.8 months with nivolumab and 10 months with bevacizumab.");
recurrent("pfs", pfs, "At first recurrence, the hazard ratio for progression or death was 1.97 with nivolumab versus bevacizumab.", "randomized-comparison");
relapse("methylated")("meth", os, "At first recurrence with methylated MGMT, the hazard ratio for death with nivolumab versus bevacizumab was 0.92. The interval included no difference.", "randomized-subgroup", { ...exploratory, ...uncertain });
relapse("unmethylated")("unmeth", os, "At first recurrence with unmethylated MGMT, the hazard ratio for death with nivolumab versus bevacizumab was 1.34. The interval included no difference.", "randomized-subgroup", { ...exploratory, ...uncertain });
recurrent("steroids", os, "Among people using corticosteroids at first recurrence, the hazard ratio for death with nivolumab versus bevacizumab was 1.41 in an exploratory analysis.", "randomized-subgroup", exploratory);
recurrent("no-steroids", os, "Without baseline corticosteroids at first recurrence, the hazard ratio for death with nivolumab versus bevacizumab was 0.84. The interval included no difference.", "randomized-subgroup", { ...exploratory, ...uncertain });
recurrent("severe", ae, "At first recurrence, grade 3 or 4 treatment-related side effects affected 33 of 182 patients on nivolumab and 25 of 165 on bevacizumab. Investigators reported no treatment-related deaths.", "rate-description", safety);
recurrent("neuro", ae, "At first recurrence, grade 3 or 4 neurological side effects linked to treatment affected 4.4% on nivolumab and 1.2% on bevacizumab.", "rate-description", safety);
recurrent("stop", stop, "At first recurrence, drug toxicity led six patients on nivolumab and eleven on bevacizumab to stop treatment.", "rate-description", safety);
limit(brain, "gbm-cm143-steroids", "The separate steroid groups cannot establish that steroid use changes the effect of nivolumab.", "gbm-cm143-no-steroids");
limit(brain, "gbm-cm143-meth", "Testing was optional and centres did not report the assay method. Neither MGMT group establishes a differential treatment effect.", "gbm-cm143-unmeth");
limit(brain, "gbm-cm143-pfs", "Investigators knew the treatment assignment when assessing scans. The survival comparison showed no clear difference.", "gbm-cm143-os");

const initial = report(brain, "gbm-cm498-", U, { ...replace, assay: mgmtAssays["cm498-os"] });
const ligand = { ...exploratory, subgroup: "Investigators assessed baseline PD-L1 retrospectively on available tumour samples." };
initial("median", os, "For newly diagnosed disease with unmethylated MGMT, median survival with radiotherapy was 13.4 months with nivolumab and 14.9 months with temozolomide.");
initial("two-year", os, "Two years after randomisation, estimated survival with radiotherapy was 10.3% with nivolumab and 21.2% with temozolomide.");
// Both strata inform one question about interpretation of the trial. Neither
// within-stratum hazard ratio tests whether PD-L1 modifies the treatment effect.
const pdL1Results = ["gbm-cm498-pdl1-positive", "gbm-cm498-pdl1-negative"];
for (const result of pdL1Results) {
  brain.bindings.push({ ...replace, assay: mgmtAssays["cm498-os"], population: U, result, endpoint: os });
}
brain.claims.push({
  id: "gbm-cm498-pdl1-interpretation", kind: "translation", situation: U, outcome: { endpoint: os },
  intervention: replace.intervention, comparator: replace.comparator, regimen: replace.regimen, assay: mgmtAssays["cm498-os"],
  statement: "With radiotherapy, the hazard ratios for death on nivolumab versus temozolomide were 1.4 at or above 1% tumour PD-L1 and 1.2 below it. These exploratory estimates cannot establish that PD-L1 changes the treatment effect.",
  evidence: [
    { result: pdL1Results[0], direction: "supports", inference: "randomized-subgroup", applicability: ligand },
    { result: pdL1Results[1], direction: "supports", inference: "randomized-subgroup", applicability: { ...ligand, ...uncertain },
      overlapNote: "These are complementary strata of one trial, so the estimates are not independent replications." },
  ],
});
brain.defeaters.push({
  id: "gbm-cm498-pfs-pdl1-limit", kind: "undercutting", status: "residual",
  target: { claim: "gbm-cm498-pfs" }, basis: { claim: "gbm-cm498-pdl1-interpretation" },
  statement: "The overall progression result cannot identify a PD-L1 group that benefits from substitution. The survival subgroup estimates lack a reported interaction test.",
});
initial("severe-stop", stop, "Grade 3 or 4 treatment-related side effects led 7.2% on nivolumab and 4.4% on temozolomide to stop treatment alongside radiotherapy.", "rate-description", safety);
initial("serious", ae, "Alongside radiotherapy, serious treatment-related side effects affected 17.3% on nivolumab and 7.6% on temozolomide.", "rate-description", safety);
initial("neuro", ae, "Alongside radiotherapy, grade 3 or 4 neurological side effects linked to treatment affected 1.8% on nivolumab and 0% on temozolomide.", "rate-description", safety);
limit(brain, "gbm-cm498-pdl1-interpretation", "The confidence interval below the PD-L1 threshold includes no difference in survival.", "gbm-cm498-pdl1-negative");
limit(brain, "gbm-cm498-two-year", "The prose gives an inconsistent upper confidence limit for nivolumab. The estimate here uses the survival table.");

const adrenal: SliceAddition = { bindings: [], claims: [], defeaters: [], cohorts: [] };
const avel = report(adrenal, "acc-avel-", treatedPlatinum, acc.avelumab);
avel("os-year", os, "After prior platinum treatment, estimated one-year survival in the avelumab cohort was 43.4% (95% confidence interval 27.9% to 57.9%).");
avel("grade3", ae, "Eight of 50 patients had grade 3 side effects attributed to treatment with avelumab. Investigators reported no grade 4 or 5 treatment-related events.");
avel("immune", ae, "Two of 50 patients on avelumab had grade 3 immune side effects. One had adrenal insufficiency and one had lung inflammation.");
avel("serious", ae, "Four of 50 patients on avelumab had a serious adverse event attributed to treatment.");
avel("fatal", ae, "Six of 50 patients on avelumab had adverse events leading to death. Investigators attributed none of these deaths to treatment.");
avel("stop", stop, "Five of 50 patients stopped avelumab because of adverse events.");
report(adrenal, "acc-avel-", treatedPlatinum, {
  intervention: ["avelumab", "mitotane"], comparator: ["avelumab"], comparatorKind: "active",
  regimen: "Concurrent mitotane use during avelumab treatment, as observed",
})("mitotane", ae, "Grade 3 treatment-related side effects occurred in six of 25 patients who continued mitotane with avelumab and two of 25 who received avelumab alone.");
limit(adrenal, "acc-avel-mitotane", "The trial did not randomly assign mitotane use. The difference cannot establish that mitotane caused the extra events.");
limit(adrenal, "acc-avel-os-year", "The study had no control group. The results paragraph and discussion also give slightly different one-year estimates.");

const sarcoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "bone-sarcoma-poor-cardiac", trial: "euramos-1", containedIn: "bone-sarcoma-poor", description: "Long-term cardiac assessment in COSS, EOI and SSG centres, 134 on MAPIE and 136 on MAP" },
  ],
};
const poor: Situation = { cancer: "osteosarcoma", osteosarcomaResponse: ["at-least-10-percent-viable"] };
const mapie = report(sarcoma, "bone-sarcoma-mapie-", poor, bone.poor);
const early = { immature: "The authors released the data before reaching the planned number of deaths." };
// The question here is whether the early release can settle survival after
// poor response. Retain the randomised comparison and the separate event count.
sarcoma.bindings.push({ ...bone.poor, population: poor, endpoint: os, result: "bone-sarcoma-mapie-os-hr" });
sarcoma.claims.push({
  id: "bone-sarcoma-mapie-os-maturity", kind: "translation", situation: poor, outcome: { endpoint: os },
  intervention: bone.poor.intervention, comparator: bone.poor.comparator,
  premises: ["bone-sarcoma-mapie-deaths"],
  statement: "After a poor response, only 193 of at least 378 planned deaths had occurred. The early hazard ratio for death with MAPIE versus MAP was 0.97 (95% confidence interval 0.73 to 1.29), too uncertain to conclude that survival was the same.",
  evidence: [{ result: "bone-sarcoma-mapie-os-hr", direction: "supports", inference: "randomized-comparison", applicability: { ...early, ...uncertain } }],
});
sarcoma.defeaters.push({
  id: "bone-sarcoma-mapie-efs-survival-cut", kind: "undercutting", status: "residual",
  target: { claim: "bone-sarcoma-mapie-efs" }, basis: { claim: "bone-sarcoma-mapie-os-maturity" },
  statement: "The trial reported event-free survival before overall survival had matured. The survival estimate across both stages also cannot isolate localised disease.",
});
mapie("os-three", os, "Early estimates of three-year survival after randomisation were 77% with MAPIE and 72% with MAP.", "rate-description", early);
mapie("rmst", "event-free-survival", "Over six years after randomisation, average time without an event was 44.1 months with MAPIE and 43.3 months with MAP. The interval for the difference included zero.", "randomized-comparison");
mapie("heterogeneity", "event-free-survival", "The authors found no clear evidence that the effect on event-free survival varied across subgroups. They described a test by metastatic status without giving its interaction P value.", "randomized-subgroup");
mapie("fatal", ae, "One patient on MAPIE died of heart dysfunction during postoperative treatment and one on MAP died of infection.");
mapie("cardiac", ae, "At long-term assessment, three of 134 patients on MAPIE and one of 136 on MAP had grade 3 impairment of the heart’s pumping function.");
limit(sarcoma, "bone-sarcoma-mapie-cardiac", "Only some centres supplied long-term toxicity data. The investigators could not attribute every event to treatment.");
mapie("delay", "treatment-received", "Protocol rules led to dose reductions or delays in 184 of 298 patients on MAPIE and 176 of 301 on MAP.");
mapie("second", "second-primary", "Investigators reported ten second primary cancers with MAPIE and three with MAP. The estimate of the difference remained uncertain.");
limit(sarcoma, "bone-sarcoma-mapie-os-maturity", "The early survival data leave open both a benefit and a harm from adding ifosfamide and etoposide.", "bone-sarcoma-mapie-os-hr");
limit(sarcoma, "bone-sarcoma-mapie-heterogeneity", "The estimate for patients with metastases was imprecise. A lack of clear variation cannot establish equal effects across stages.", "bone-sarcoma-mapie-met-rmst");

// The joint final report keeps the two trials and the two PCV schedules separate.
// The existing codeleted survival results already refer to this final cut.
const diffuse: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "idhg-e26951-intact", n: 43, trial: "eortc-26951", description: "IDH-mutant tumours without 1p/19q codeletion in EORTC 26951" },
    { id: "idhg-r9402-intact", n: 66, trial: "rtog-9402", description: "IDH-mutant tumours without 1p/19q codeletion in RTOG 9402" },
  ],
};
const retrospective = {
  subgroup: "The trials enrolled patients by tumour appearance before modern molecular classification.",
  analysis: "The authors analysed available tumour samples after the trials began.",
};
const pcv = (trial: string, regimen: string) => report(diffuse, "idhg-" + trial + "-", grade3("idh-mutant-astrocytoma"),
  { ...glioma.pcvAnaplastic, regimen });
const adjuvant = "PCV after radiotherapy versus radiotherapy alone";
const induction = "Intensified PCV before radiotherapy versus radiotherapy alone";
const eortc = pcv("e26951", adjuvant);
const rtog = pcv("r9402", induction);
eortc("intact-os", os, "In IDH-mutant tumours without codeletion, the hazard ratio for death with PCV after radiotherapy versus radiotherapy alone was 0.60 (95% confidence interval 0.31 to 1.17).", "randomized-subgroup", { ...retrospective, ...uncertain });
eortc("intact-pfs", pfs, "In IDH-mutant tumours without codeletion, the hazard ratio for progression or death with PCV after radiotherapy was 0.57. The interval included no difference.", "randomized-subgroup", { ...retrospective, ...uncertain });
rtog("intact-os", os, "In IDH-mutant tumours without codeletion, the hazard ratio for death with PCV before radiotherapy versus radiotherapy alone was 0.60 (95% confidence interval 0.34 to 1.03).", "randomized-subgroup", { ...retrospective, ...uncertain });
rtog("intact-pfs", pfs, "In IDH-mutant tumours without codeletion, the hazard ratio for progression or death with PCV before radiotherapy was 0.58 (P = 0.046).", "randomized-subgroup", retrospective);
const oligo = grade3("oligodendroglioma");
report(diffuse, "idhg-e26951-", oligo, { ...glioma.pcvAnaplastic, regimen: adjuvant })("codel-pfs", pfs,
  "In codeleted tumours, the hazard ratio for progression or death with PCV after radiotherapy versus radiotherapy alone was 0.49.", "randomized-subgroup", retrospective);
report(diffuse, "idhg-r9402-", oligo, { ...glioma.pcvAnaplastic, regimen: induction })("codel-pfs", pfs,
  "In codeleted tumours, the hazard ratio for progression or death with PCV before radiotherapy versus radiotherapy alone was 0.46.", "randomized-subgroup", retrospective);
limit(diffuse, "idhg-e26951-intact-os", "Long follow-up does not remove uncertainty from the small subgroup with an IDH mutation and no codeletion.");
limit(diffuse, "idhg-r9402-intact-pfs", "The subgroup analysis of survival alone still allowed no difference between treatments.", "idhg-r9402-intact-os");

export const wave25CnsRareBackfill: Record<string, SliceAddition> = {
  "bcc-treatment": skin,
  "glioblastoma-mgmt": brain,
  "adrenocortical-carcinoma": adrenal,
  "bone-sarcoma": sarcoma,
  "idh-mutant-glioma": diffuse,
};
