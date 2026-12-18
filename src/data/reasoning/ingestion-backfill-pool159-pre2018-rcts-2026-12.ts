import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool159-pre2018-rcts-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// NCBI PMC efetch JATS, SHA-256 before parsing. BCIRG-006 has no trial record.
// PMC3268553 fd25cf5646a9a924996e12f0bc173842a7b82e5517c3c9a97a20c4d58b214b9c
// PMC5313044 ac2c185df4b122169bef6e7fb562990bd4ba359db42c587718b84f0480df6504
// PMC4356534 1cdae59c8209701b61f07e274fc2ec741b107229ac7815d8a30d9717ad2b7c3e
// PMC2944770 1b0314a66ab7a7cb4dd05dcf761edc45994e3a71e06785b379763cfc66b540ce

const additions: Record<string, SliceAddition> = {};
function register(slice: string, cohorts: SliceAddition["cohorts"]): SliceAddition {
  const extra: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  additions[slice] = extra;
  return extra;
}

const breast = register("her2-residual", [
  { id: "p159-bc", n: 3222, description: "BCIRG-006 (NCT00021255), women randomised to adjuvant therapy for HER2-positive early breast cancer." },
  { id: "p159-bc-negative", containedIn: "p159-bc", description: "High-risk node-negative disease at entry." },
  { id: "p159-bc-positive", containedIn: "p159-bc", description: "Node-positive disease at entry." },
  { id: "p159-bc-safety", containedIn: "p159-bc", description: "General safety table, including 1,068 women on AC-T plus trastuzumab and 1,056 on TCH." },
]);
const brain = register("glioblastoma-mgmt", [
  { id: "p159-srs", trial: "alliance-n0574", n: 213, description: "Alliance N0574, adults with one to three unresected brain metastases smaller than 3 cm." },
  { id: "p159-srs-evaluable", containedIn: "p159-srs", n: 111, description: "Patients with baseline and three-month cognitive assessments." },
  { id: "p159-srs-survivors", containedIn: "p159-srs", description: "Long-term survivors with cognitive testing at twelve months." },
]);
const lung = register("nsclc-early-local", [
  { id: "p159-nlst", trial: "nlst-nelson", n: 53454, description: "NLST alone, current or former smokers randomised to three annual screens." },
  { id: "p159-nlst-screened", containedIn: "p159-nlst", description: "Participants who attended at least one screening examination." },
  { id: "p162-nlst-invasive", containedIn: "p159-nlst-screened", description: "Participants undergoing an invasive diagnostic procedure after screening." },
  { id: "p159-nlst-positive", containedIn: "p159-nlst-screened", description: "Positive tests across all rounds. A participant could contribute more than once." },
  { id: "p159-nlst-benign", containedIn: "p159-nlst-positive", description: "Positive screens without a lung cancer diagnosis." },
  { id: "p159-nlst-cancer", containedIn: "p159-nlst-positive", description: "Positive screens followed by a lung cancer diagnosis." },
]);
const prostate = register("prostate-localised", [
  { id: "p159-plco", trial: "plco-prostate", n: 76693, description: "Men randomised in PLCO to organised prostate screening or usual care." },
  { id: "p159-plco-low", containedIn: "p159-plco", description: "Men reporting at most one prior PSA test at baseline." },
  { id: "p159-plco-repeat", containedIn: "p159-plco", description: "Men reporting repeated PSA tests in the three years before enrolment." },
  { id: "p159-plco-workup", containedIn: "p159-plco", description: "Diagnostic evaluations after a positive result in the screening arm." },
]);

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen"> & { slice: SliceAddition; situation: Situation };
const adjuvant: Situation = { cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["adjuvant-after-primary-surgery"] };
const ac = ["doxorubicin", "cyclophosphamide", "docetaxel"];
const acth = [...ac, "trastuzumab"];
const tch = ["docetaxel", "carboplatin", "trastuzumab"];
const srs = { kind: "radiotherapy", id: "stereotactic-radiosurgery" } as const;
const combined = [srs, { kind: "radiotherapy", id: "whole-brain-radiotherapy" } as const];
const designs = {
  acth: { slice: breast, situation: adjuvant, intervention: acth, comparator: ac, regimen: "Adding trastuzumab from the first docetaxel dose to AC-T" },
  tch: { slice: breast, situation: adjuvant, intervention: tch, comparator: ac, regimen: "Docetaxel, carboplatin and trastuzumab (TCH) versus AC-T" },
  toxic: { slice: breast, situation: adjuvant, intervention: acth, comparator: tch, regimen: "AC-T plus trastuzumab versus TCH" },
  alone: { slice: brain, situation: { cancer: "secondary-brain-tumours" }, intervention: [srs], comparator: combined },
  combined: { slice: brain, situation: { cancer: "secondary-brain-tumours" }, intervention: combined, comparator: [srs] },
  ct: { slice: lung, situation: { cancer: "early-detection" },
    intervention: [{ kind: "strategy", id: "low-dose-ct-screening" }], comparator: [{ kind: "strategy", id: "chest-radiography-screening" }] },
  psa: { slice: prostate, situation: { cancer: "early-detection" },
    intervention: [{ kind: "strategy", id: "annual-psa-and-rectal-examination" }], comparator: [{ kind: "strategy", id: "usual-care" }],
    regimen: "Annual PSA testing for six years and rectal examinations for four versus usual care including opportunistic screening" },
  evaluation: { slice: prostate, situation: { cancer: "early-detection" },
    intervention: [{ kind: "strategy", id: "diagnostic-evaluation-after-positive-prostate-screen" }], comparator: [] },
} satisfies Record<string, Design>;

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

function cite(result: string, design: Design, endpoint: Endpoint, statement: string, limit: string) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 159 result " + result);
  const { slice, situation, ...contrast } = design;
  const single = r.groupBasis === "single-group";
  const safety = r.endpointType === "safety";
  const descriptive = r.subgroup?.formedAt === "after-randomization" || r.kind === "reported-percentage" || r.kind === "observed-proportion";
  const applicability: Record<string, string> = {};
  if (r.maturity?.final === false) applicability.immature = limit;
  if (r.subgroup) applicability.subgroup = limit;
  if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  const id = result + "-claim";
  slice.bindings.push({ result, population: situation, endpoint, ...contrast, comparatorKind: single ? "none" : "active" });
  slice.claims.push({
    id, statement, situation, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : descriptive ? "rate" : "effect",
    evidence: [{ result, direction: "supports", applicability,
      inference: single ? "single-arm" : safety ? "observational-comparison" : descriptive ? "rate-description"
        : r.subgroup || r.kind === "effect-modification-claim" ? "randomized-subgroup" : "randomized-comparison" }],
  });
  slice.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual", statement: limit,
  });
}

const dfs = "disease-free-survival";
const os = "overall-survival";
const ae = "adverse-event";
const interim = "This interim analysis used sequential testing. The authors give no confidence interval here and did not power the study to establish equivalence between the two trastuzumab regimens.";
const nodes = "Separate estimates by nodal status cannot establish an interaction. The report gives no confidence interval for this comparison and the node-negative group had high-risk disease.";
const blood = "The general safety analysis included fewer women than were randomised. The comparison changes the chemotherapy backbone as well as the schedule.";
cite("p159-bc-acth-dfs", designs.acth, dfs, "Adding trastuzumab to AC-T improved disease-free survival compared with AC-T alone (hazard ratio 0.64).", interim);
cite("p159-bc-acth-os", designs.acth, os, "The hazard ratio for death with AC-T plus trastuzumab versus AC-T alone was 0.63.", interim);
cite("p159-bc-tch-dfs", designs.tch, dfs, "The hazard ratio for a disease-free survival event with TCH versus AC-T was 0.75.", interim);
cite("p159-bc-tch-os", designs.tch, os, "The hazard ratio for death with TCH versus AC-T was 0.77.", interim);
cite("p159-bc-acth-negative", designs.acth, dfs, "In node-negative disease the hazard ratio for a disease-free survival event with AC-T plus trastuzumab versus AC-T was 0.47.", nodes);
cite("p159-bc-acth-positive", designs.acth, dfs, "In node-positive disease the hazard ratio for a disease-free survival event with AC-T plus trastuzumab versus AC-T was 0.68.", nodes);
cite("p159-bc-tch-negative", designs.tch, dfs, "In node-negative disease the hazard ratio for a disease-free survival event with TCH versus AC-T was 0.64.", nodes);
cite("p159-bc-tch-positive", designs.tch, dfs, "In node-positive disease the hazard ratio for a disease-free survival event with TCH versus AC-T was 0.78.", nodes);
cite("p159-bc-acth-strata", designs.acth, dfs, "The authors described disease-free survival estimates favouring AC-T plus trastuzumab over AC-T in both nodal groups.", nodes);
cite("p159-bc-tch-strata", designs.tch, dfs, "The authors described disease-free survival estimates favouring TCH over AC-T in both nodal groups.", nodes);
cite("p159-bc-heart", designs.toxic, "cardiac-event", "Congestive heart failure occurred in 2% with AC-T plus trastuzumab and 0.4% with TCH.",
  "Cardiac monitoring was intensive. Both groups received trastuzumab, so this comparison cannot isolate its contribution to heart failure.");
cite("p159-bc-neutropenia", designs.toxic, ae, "Grade 3 or 4 neutropenia occurred in 71.5% with AC-T plus trastuzumab and 65.9% with TCH.", blood);
cite("p159-bc-febrile-neutropenia", designs.toxic, ae, "Grade 3 or 4 febrile neutropenia occurred in 10.9% with AC-T plus trastuzumab and 9.6% with TCH.", blood);
cite("p159-bc-anaemia", designs.toxic, ae, "Grade 3 or 4 anaemia occurred in 3.1% with AC-T plus trastuzumab and 5.8% with TCH.", blood);
cite("p159-bc-thrombocytopenia", designs.toxic, ae, "Grade 3 or 4 thrombocytopenia occurred in 2.1% with AC-T plus trastuzumab and 6.1% with TCH.", blood);

// N0574 assessed cognition directly with a battery of tests. Keep that distinction
// in the result and claim within the broader functional quality-of-life category.
cite("p159-srs-cognition", designs.alone, "quality-of-life",
  "At three months, cognition declined in 40 of 63 patients assessed after radiosurgery alone and 44 of 48 after radiosurgery plus whole-brain treatment.",
  "The primary analysis required both baseline and follow-up testing. Completion differed between arms, and the prespecified confidence level was 90%.");
cite("p159-srs-failure", designs.alone, "clinical-progression",
  "Intracranial failure occurred sooner with radiosurgery alone than with added whole-brain radiotherapy (hazard ratio 3.6).",
  "This secondary endpoint included both local failure and new lesions. Death competed with progression, and the article body does not specify the clock origin for this endpoint.");
cite("p159-srs-os", designs.alone, os,
  "The hazard ratio for death with radiosurgery alone versus added whole-brain radiotherapy was 1.02.",
  "The interval includes both benefit and harm. The study was designed around cognition and cannot establish survival equivalence.");
cite("p159-srs-os-strata", designs.alone, os,
  "The authors found no clear survival advantage for either radiation strategy in subgroups defined by the number of brain metastases.",
  "The authors give no interaction test here. Small subgroups could miss differences in survival.");
cite("p159-srs-survivors", designs.alone, "quality-of-life",
  "Among long-term survivors assessed at twelve months, cognition declined in 6 of 10 after radiosurgery alone and 17 of 18 after added whole-brain radiotherapy.",
  "Survival and test completion selected this small group after randomisation. The printed interval includes no difference despite the reported test result.");
cite("p159-srs-severe", designs.alone, ae,
  "The authors reported no difference between the radiation groups in the proportion with grade 3 or higher adverse events.",
  "The article places arm counts in supplementary tables. The statement alone cannot establish similar risks or rule out important differences.");
cite("p159-srs-necrosis", designs.combined, ae,
  "Central nervous system necrosis occurred in 2.9% with added whole-brain radiotherapy and 4.5% with radiosurgery alone.",
  "The interval includes no difference. This specific complication does not measure the overall risk of severe adverse events.");

const lungDeath = "disease-specific-survival";
const screening = "The comparison was with chest radiography. It cannot quantify the effect against no screening or establish the benefit in people with less smoking exposure.";
const attendance = "Attendance selected this group after randomisation. Health differences between people who attended and those who missed screening may influence the estimate.";
const procedure = "The denominator is positive tests within the stated diagnostic group. Patients could contribute more than once, and the trial did not assign toxicity grades to these complications.";
cite("p159-nlst-mortality", designs.ct, lungDeath,
  "Low-dose CT screening reduced the lung cancer death rate by 20% relative to chest radiography (95% CI 6.8% to 26.7%).", screening);
cite("p159-nlst-rates", designs.ct, lungDeath,
  "There were 247 lung cancer deaths per 100,000 person-years with low-dose CT and 309 with chest radiography.", screening);
cite("p159-nlst-all", designs.ct, os,
  "The death rate from all causes was 6.7% lower with low-dose CT than with chest radiography.",
  "This secondary analysis used a later cutoff than the lung cancer mortality analysis. The estimate depends on the mix of causes of death in this high-risk group.");
cite("p159-nlst-deaths", designs.ct, os,
  "During follow-up, 1,877 participants assigned to low-dose CT and 2,000 assigned to radiography died.",
  "These counts do not adjust for time under observation. The all-cause and lung cancer mortality analyses used different cutoffs.");
cite("p159-nlst-incidence", designs.ct, "event-free-survival",
  "Low-dose CT detected more lung cancers than chest radiography (incidence rate ratio 1.13).",
  "Earlier detection and overdiagnosis can both increase the number of cancers found. Incidence alone cannot show whether screening saves lives.");
cite("p159-nlst-screened", designs.ct, lungDeath,
  "Among people screened at least once, there were 346 lung cancer deaths in the CT group and 425 in the radiography group.", attendance);
cite("p159-nlst-nns", designs.ct, lungDeath,
  "The authors estimated that 320 people would need low-dose CT screening instead of radiography to prevent one lung cancer death.", attendance);
cite("p159-nlst-benign", designs.ct, ae,
  "Among positive screens without a lung cancer diagnosis, major complications after invasive procedures occurred in 0.06% with CT and 0.02% with radiography.", procedure);
cite("p159-nlst-cancer", designs.ct, ae,
  "Among positive screens followed by a lung cancer diagnosis, major complications after invasive procedures occurred in 11.2% with CT and 8.2% with radiography.", procedure);

const prostateDeath = "prostate-cancer-mortality";
const usualCare = "PSA testing was common in usual care. The interval includes no difference, and longer follow-up could change the estimate.";
const detection = "Screening can advance diagnosis or detect cancers that would never cause symptoms. Higher incidence alone cannot establish a survival benefit.";
const prior = "These strata relied on self-reported prior tests. Few prostate cancer deaths and wide intervals leave the effect uncertain, and separate estimates cannot establish an interaction.";
cite("p159-plco-mortality-7", designs.psa, prostateDeath,
  "At seven years the prostate cancer death rate ratio for organised screening versus usual care was 1.13 (95% CI 0.75 to 1.70).", usualCare);
cite("p159-plco-mortality-10", designs.psa, prostateDeath,
  "With follow-up complete for 67% at ten years, the prostate cancer death rate ratio for screening versus usual care was 1.11.", usualCare);
cite("p159-plco-incidence-7", designs.psa, "event-free-survival",
  "Organised screening detected more prostate cancers than usual care by seven years (incidence rate ratio 1.22).", detection);
cite("p159-plco-incidence-10", designs.psa, "event-free-survival",
  "At ten years the prostate cancer incidence rate ratio for screening versus usual care was 1.17, with follow-up complete for 67%.", detection);
cite("p159-plco-low", designs.psa, prostateDeath,
  "Among men with at most one prior PSA test, the seven-year prostate cancer death rate ratio for screening versus usual care was 1.16.", prior);
cite("p159-plco-repeat", designs.psa, prostateDeath,
  "Among men with repeated prior PSA tests, the seven-year prostate cancer death rate ratio for screening versus usual care was 0.70.", prior);
cite("p159-plco-strata", designs.psa, prostateDeath,
  "The authors found no clear prostate cancer mortality reduction with organised screening in either prior-testing group.", prior);
cite("p159-plco-complications", designs.evaluation, ae,
  "The screening arm recorded 68 medical complications per 10,000 diagnostic evaluations after positive tests.",
  "There was no control rate for this analysis. The report does not grade these complications or establish the excess risk over usual care.");

export function appendPool159(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
