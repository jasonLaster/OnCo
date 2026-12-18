import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms as bone } from "./bone-sarcoma/bindings";
import { arms as cml } from "./cml-treatment/bindings";
import { arms as glioma } from "./idh-mutant-glioma/bindings";
import { grade2Now, SUBTYPES } from "./idh-mutant-glioma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as mpn } from "./mpn-treatment/bindings";
import { afterHydroxyurea, manifest } from "./mpn-treatment/situations";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "population">;

function report(slice: SliceAddition, arms: Contrast, situation: Situation, prefix: string) {
  return (key: string, endpoint: Endpoint, statement: string, inference: Line["inference"] = "rate-description",
    applicability: Line["applicability"] = {}) => {
    const result = prefix + key;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    slice.bindings.push({ result, endpoint, ...arms });
    slice.claims.push({
      id: result, situation, statement, outcome: { endpoint },
      kind: safety ? "safety" : inference === "rate-description" ? "rate" : "effect",
      intervention: arms.intervention, comparator: arms.comparator,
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

// EORTC 22033. The molecular interaction spans three groups, including IDH wild type.
// Use the same two in-scope diagnoses as the original pooled comparison.
const brain: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "idhg-e22033-profiled", description: "Tumours with both IDH and codeletion status available", n: 318, trial: "eortc-22033", containedIn: "idhg-e22033-itt" },
    { id: "idhg-e22033-codel", description: "IDH-mutant tumours with codeletion", n: 104, trial: "eortc-22033", containedIn: "idhg-e22033-profiled" },
    { id: "idhg-e22033-tmz", description: "Assigned to dose-dense temozolomide", n: 237, trial: "eortc-22033", containedIn: "idhg-e22033-itt" },
  ],
};
const oligo = grade2Now("oligodendroglioma");
const pooled = { cancer: "The trial included several glioma types. The pooled figures do not estimate outcomes for oligodendroglioma alone." };
const trial = report(brain, { ...glioma.e22033, population: SUBTYPES.map(t => grade2Now(t.cancer)) }, oligo, "idhg-e22033-");
trial("median-pfs", "progression-free-survival",
  "Across the high-risk gliomas, median time from randomisation to progression or death was 39 months with temozolomide and 46 months with radiotherapy.",
  "rate-description", pooled);
trial("interaction", "progression-free-survival",
  "An exploratory test suggested the difference between temozolomide and radiotherapy varied by molecular subtype in the 318 patients with results available (interaction P = 0.03).",
  "randomized-subgroup", { cancer: "The test included IDH wild-type gliomas and both IDH-mutant groups.", analysis: "The study lacked power for the exploratory molecular analyses." });
const codeleted = report(brain, { ...glioma.e22033, population: oligo }, oligo, "idhg-e22033-");
const astro = grade2Now("idh-mutant-astrocytoma");
const noncodeleted = report(brain, { ...glioma.e22033, population: astro }, astro, "idhg-e22033-");
const exploratory = { subgroup: "Only tumours with molecular results could be classified.", analysis: "The molecular comparison was exploratory." };
codeleted("codel-pfs", "progression-free-survival",
  "In IDH-mutant gliomas with codeletion, the hazard ratio for progression or death with temozolomide versus radiotherapy was 1.04, with no clear difference.",
  "randomized-subgroup", { ...exploratory, imprecise: "The interval allows benefit or harm." });
codeleted("codel-5y", "progression-free-survival",
  "In the exploratory analysis of IDH-mutant gliomas with codeletion, an estimated 47.39% on temozolomide and 58.49% on radiotherapy were alive without progression at five years.",
  "randomized-subgroup", exploratory);
noncodeleted("noncodel-5y", "progression-free-survival",
  "In the exploratory analysis of IDH-mutant gliomas without codeletion, an estimated 19.43% on temozolomide and 42.50% on radiotherapy were alive without progression at five years.",
  "randomized-subgroup", exploratory);
trial("deaths", "overall-survival",
  "Across the trial, 119 patients had died. The authors considered it too early to compare overall survival.",
  "rate-description", { ...pooled, immature: "Only a quarter of participants had died at this analysis." });
trial("blood", "adverse-event",
  "Across glioma types, 13.7% in the temozolomide arm had grade 3 or 4 blood-related side effects.", "rate-description", pooled);
trial("stop", "treatment-discontinuation",
  "Across glioma types, 8% in the temozolomide arm stopped treatment because of side effects.", "rate-description", pooled);
limit(brain, "idhg-e22033-interaction", "The test compared several subtypes together. It cannot show that either treatment works better in the codeleted group alone.", "idhg-e22033-codel-pfs");
limit(brain, "idhg-e22033-median-pfs", "The trial had too few deaths to tell whether either treatment extended life.", "idhg-e22033-deaths");

// EURAMOS-1. The main report includes both stages. Table S5 tests the difference
// within each group, without giving a P value for a difference between groups.
const sarcoma: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "bone-sarcoma-poor-local", description: "No or possible metastases at registration", n: 541, trial: "euramos-1", containedIn: "bone-sarcoma-poor" },
    { id: "bone-sarcoma-poor-met", description: "Metastases at registration", n: 77, trial: "euramos-1", containedIn: "bone-sarcoma-poor" },
    { id: "bone-sarcoma-poor-safety", description: "Started postoperative chemotherapy with toxicity assessed, 301 on MAP and 298 on MAPIE", n: 599, trial: "euramos-1", containedIn: "bone-sarcoma-poor" },
  ],
};
const poor: Situation = { cancer: "osteosarcoma", osteosarcomaResponse: ["at-least-10-percent-viable"] };
const metastatic: Situation = { ...poor, boneSarcomaSetting: ["metastatic-at-diagnosis"] };
const mapie = (population: Situation) => report(sarcoma, { ...bone.poor, population }, population, "bone-sarcoma-mapie-");
mapie(poor)("deaths", "overall-survival",
  "After a poor response to preoperative treatment, the trial recorded 193 deaths against at least 378 planned for the survival analysis.",
  "rate-description", { immature: "The authors released the results before reaching the planned death count." });
mapie(bone.poor.population)("local-rmst", "event-free-survival",
  "With no or only possible metastases at registration, average time without an event over six years was 46.71 months with MAPIE and 46.66 months with MAP.",
  "randomized-subgroup");
mapie(metastatic)("met-rmst", "event-free-survival",
  "With metastases at registration, average time without an event over six years was 26.6 months with MAPIE and 23.1 months with MAP. The interval included no difference.",
  "randomized-subgroup", { analysis: "The appendix describes these estimates as exploratory.", subgroup: "The authors describe the baseline metastasis subgroup analyses as post hoc." });
mapie(poor)("severe", "adverse-event",
  "Among patients assessed after surgery, 94% on MAPIE and 95% on MAP had at least one grade 3 or worse side effect.");
mapie(poor)("stop", "treatment-discontinuation",
  "Drug-related side effects led 16 patients on MAPIE and three on MAP to stop postoperative treatment.");
limit(sarcoma, "bone-sarcoma-mapie-met-rmst", "The small group with metastases gives an uncertain estimate. Its result cannot establish that metastases change the effect of treatment.");
limit(sarcoma, "bone-sarcoma-mapie-severe", "Similar rates across all severe side effects can hide more very severe side effects outside the blood with MAPIE.", "bone-sarcoma-mapie-toxicity");

const myeloid: SliceAddition = {
  bindings: [], claims: [], defeaters: [],
  cohorts: [
    { id: "p167-majic-symptoms-group", trial: "majic-pv", n: 115, overlapsWith: ["mpn-majic-pv-itt"], description: "MAJIC-PV participants with symptom scores at baseline and at least once later." },
    { id: "p167-majic-last-group", trial: "majic-pv", n: 127, overlapsWith: ["mpn-majic-pv-itt"], description: "MAJIC-PV serial molecular analysis after exclusions including crossover and missing samples." },
    { id: "p167-majic-year-group", trial: "majic-pv", containedIn: "p167-majic-last-group", n: 113, description: "MAJIC-PV participants with evaluable molecular response at one year, 63 and 50 by arm." },
    { id: "p167-majic-sequenced", trial: "majic-pv", n: 167, overlapsWith: ["mpn-majic-pv-itt"], description: "MAJIC-PV participants with baseline gene panel and time-to-event data." },
    // MAJIC-PV required a response assessment for efficacy. Starting treatment alone qualified for safety.
    { id: "mpn-majic-pv-safety", description: "All patients starting treatment in MAJIC-PV", trial: "majic-pv", overlapsWith: ["mpn-majic-pv-itt"] },
    { id: "mpn-manifest-2-safety", description: "Received at least one dose, 212 with pelabresib and 214 with placebo", n: 426, trial: "manifest-2", containedIn: "mpn-manifest-2-itt" },
  ],
};
const majic = report(myeloid, { ...mpn.response, comparatorKind: "active", population: afterHydroxyurea }, afterHydroxyurea, "mpn-majic-");
majic("adjusted", "complete-response",
  "After adjustment for baseline characteristics, the odds ratio for complete response within 12 months in MAJIC-PV was 2.03 with ruxolitinib versus best available therapy (90% CI 1.09 to 3.78).", "randomized-comparison");
limit(myeloid, "mpn-majic-adjusted", "This model reanalyses the same response data using a 90% interval. Some participants lacked a response assessment.");
majic("skin", "adverse-event",
  "MAJIC-PV recorded 11 squamous cell skin cancer events with ruxolitinib and none with best available therapy.");
limit(myeloid, "mpn-majic-skin", "One patient could have several events. The count alone cannot establish causation.");
majic("cr-odds", "complete-response",
  "The odds of complete response within a year were higher with ruxolitinib than with best available therapy (odds ratio 2.12, 90% confidence interval 1.25 to 3.60).", "randomized-comparison");
majic("os", "overall-survival",
  "Estimated survival at three years was 88% with ruxolitinib and 87% with best available therapy. The trial found no clear difference.");
majic("pfs", "progression-free-survival",
  "At three years, an estimated 84% on ruxolitinib and 75% on best available therapy were alive without disease transformation.");
majic("infections", "adverse-event",
  "The safety analysis counted 27 grade 3 or 4 infections with ruxolitinib and 12 with best available therapy. A person could have more than one event.");
majic("venesection", "treatment-received",
  "At least one blood removal was needed by 27 of 93 patients on ruxolitinib and 45 of 87 on best available therapy.");
limit(myeloid, "mpn-majic-cr-odds", "Better blood count control does not establish longer survival.", "mpn-majic-os");
myeloid.defeaters.push({
  id: "mpn-majic-os-switching", kind: "undercutting", status: "residual", target: { claim: "mpn-majic-os" },
  statement: "Patients on best available therapy could change treatments. This may have made a survival difference harder to detect.",
  basis: { quote: { label: "MAJIC-PV, Discussion", checkedOn: "2026-12-12", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10306428/",
    text: "Limitations of our study include that although treatment discontinuation rates were similar across arms, patients receiving BAT were permitted to change therapy, which could attenuate any difference between treatment arms." } },
});

const manifestReport = report(myeloid, { ...mpn.manifest, population: manifest, comparatorKind: "placebo" }, manifest, "mpn-manifest2-");
manifestReport("symptom-risk", "quality-of-life",
  "When the researchers compared symptom scores with and without pelabresib, the small high-risk group showed a different pattern. The report gives no interaction test for this comparison.",
  "randomized-subgroup");
limit(myeloid, "mpn-manifest2-symptom-risk", "The small high-risk group cannot establish whether baseline risk changes how much symptoms improve.");
manifestReport("withdrawal", "treatment-discontinuation",
  "Among patients also taking ruxolitinib, adverse events led 12.3% to stop pelabresib and 7.5% to stop placebo.");
manifestReport("reduction", "adverse-event",
  "Adverse events led to a dose reduction of a study drug in 51.9% with pelabresib plus ruxolitinib and 44.9% with placebo plus ruxolitinib.");
manifestReport("diarrhoea", "adverse-event",
  "Grade 3 or worse diarrhoea occurred in 0.5% with pelabresib plus ruxolitinib and 1.4% with placebo plus ruxolitinib.");
limit(myeloid, "mpn-manifest2-withdrawal", "This measure counts stopping pelabresib or placebo. It does not show how many people also stopped ruxolitinib.");
myeloid.defeaters.push({
  id: "mpn-manifest-durability", kind: "undercutting", status: "residual", target: { claim: "mpn-manifest-spleen" },
  statement: "The primary report could not yet show how long the spleen response lasted or whether people lived longer.",
  basis: { quote: { label: "MANIFEST-2, Discussion", checkedOn: "2026-12-12", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12092244/",
    text: "At data cutoff for this primary analysis, long-term durability of response data were not mature. Durability of response and survival data will be investigated in a long-term follow-up of this study." } },
});

const leukaemia: SliceAddition = { bindings: [], claims: [], defeaters: [], cohorts: [] };
const bfore = report(leukaemia, cml.bfore, cml.bfore.population, "cml-bfore-");
bfore("sokal", "objective-response",
  "A post hoc analysis found higher molecular response rates with bosutinib than with imatinib across Sokal risk groups. The largest difference was in the high-risk group.",
  "randomized-subgroup", { analysis: "The investigators examined molecular response by Sokal risk after the fact." });
limit(leukaemia, "cml-bfore-sokal", "The report gives no interaction test to establish whether the difference in response varies by Sokal risk.");
bfore("severe", "adverse-event", "Grade 3 or 4 adverse events occurred during treatment in 73.5% with bosutinib and 57.0% with imatinib.");
bfore("stop", "treatment-discontinuation", "Adverse events led to permanent treatment discontinuation in 25.4% of patients taking bosutinib and 14.3% taking imatinib.");
bfore("vascular", "adverse-event", "Vascular events occurred during treatment in 7.5% with bosutinib and 3.4% with imatinib.");
limit(leukaemia, "cml-bfore-vascular", "These percentages describe events during treatment. They cannot separate drug effects from differences in underlying vascular risk.");

export const myeloidCnsSarcomaBackfill: Record<string, SliceAddition> = {
  "idh-mutant-glioma": brain,
  "bone-sarcoma": sarcoma,
  "mpn-treatment": myeloid,
  "cml-treatment": leukaemia,
};
