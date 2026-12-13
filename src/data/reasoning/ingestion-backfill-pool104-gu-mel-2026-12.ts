import type { Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { PROSTATE, MHSPC, MCRPC } from "./metastatic-prostate/situations";

// Europe PMC fullTextXML, SHA-256 of the unparsed response.
// PMC10909700 e51949ebcf9c87d49ed532153cc461c7a6234a25c6bb722783b97dfc45046617
// PMC13168917 02bd0a3774a07545ef79b88c870bbfd5a23ef6a2e9d0da2f8569e014368a8974
// PMC13526046 dafa316c5976b1a11b1f2158039815d3ba99b54a240534d70808dbd765642ed0
// PMC12711279 11ecdf2d1241a8ad5c7165c5105915feb80c3157317eb891c66f0307d1b39e66

// Preserve the existing prostate extraction, including its separate figure and
// supplement readings. Add metadata only after checking the row and its source.
// Adverse-event tables have no citable id. The new batch exposes their severe
// events individually, keeping attribution and empty cells distinct.
type Legacy = [string, number, string, string, Record<string, unknown>, string];
const legacy: Legacy[] = [
  ["38440792", 0, "continuous-summary", "PSA concentration", {"id": "p104-mom-psa-0", "cohort": "p104-mom"}, "PSA response for all patients in ng/"],
  ["38440792", 1, "continuous-summary", "PSA concentration", {"id": "p104-mom-psa-3", "cohort": "p104-mom"}, "PSA response for all patients in ng/"],
  ["38440792", 5, "continuous-summary", "Paired change in global health status and quality of life", {"id": "p104-mom-qol-3", "cohort": "p104-mom-survey"}, "Score\nChange in score\n\nBaseline \n(n "],
  ["38440792", 2, "continuous-summary", "PSA concentration", {"id": "p104-mom-psa-6", "cohort": "p104-mom"}, "PSA response for all patients in ng/"],
  ["38440792", 6, "continuous-summary", "Paired change in global health status and quality of life", {"id": "p104-mom-qol-6", "cohort": "p104-mom-survey"}, "Score\nChange in score\n\nBaseline \n(n "],
  ["38440792", 3, "continuous-summary", "PSA concentration", {"id": "p104-mom-psa-12", "cohort": "p104-mom"}, "PSA response for all patients in ng/"],
  ["38440792", 7, "continuous-summary", "Paired change in global health status and quality of life", {"id": "p104-mom-qol-12", "cohort": "p104-mom-survey"}, "Score\nChange in score\n\nBaseline \n(n "],
  ["38440792", 4, "continuous-summary", "PSA concentration", {"id": "p104-mom-psa-24", "cohort": "p104-mom"}, "PSA response for all patients in ng/"],
  ["38440792", 8, "continuous-summary", "Paired change in global health status and quality of life", {"id": "p104-mom-qol-24", "cohort": "p104-mom-survey"}, "Score\nChange in score\n\nBaseline \n(n "],
  ["38440792", 9, "reported-percentage", "Gastrointestinal toxicity", {"id": "p104-mom-gi", "cohort": "p104-mom"}, "Grade ≥ 1 CTCAE GI toxicity fell fro"],
  ["38440792", 10, "reported-percentage", "Genitourinary toxicity at baseline", {"id": "p104-mom-gu", "cohort": "p104-mom"}, "At baseline, 48 (49 %) and 6 (6 %) o"],
  ["38440792", 11, "observed-proportion", "EQ-5D-5L questionnaire completion", {"id": "p104-mom-completion", "cohort": "p104-mom-survey"}, "24 months\n47\n15\n32\n10\n21"],
  ["41896701", 0, "landmark-rate", "Metastasis or prostate cancer death", {"timeOrigin": "surgery"}, "In the per‐protocol cohort, all seve"],
  ["41896701", 1, "landmark-rate", "Metastasis or prostate cancer death", {"id": "p104-rp-pp-high", "cohort": "p104-rp-pp-high", "timeOrigin": "surgery"}, "In the per‐protocol cohort, all seve"],
  ["41896701", 2, "landmark-rate", "Metastasis or prostate cancer death", {"id": "p104-rp-positive", "cohort": "p104-rp-pos", "timeOrigin": "surgery"}, "To confirm the robustness of our mai"],
  ["41896701", 3, "landmark-rate", "Metastasis or prostate cancer death", {"id": "p104-rp-high", "cohort": "p104-rp-high", "timeOrigin": "surgery"}, "To confirm the robustness of our mai"],
  ["41896701", 4, "landmark-rate", "Metastasis or prostate cancer death", {"id": "p104-rp-lower", "cohort": "p104-rp-low", "timeOrigin": "surgery"}, "To confirm the robustness of our mai"],
  ["41896701", 5, "observed-proportion", "Metastasis or prostate cancer death", {"id": "p104-rp-pp-events", "cohort": "protect-cribriform-fail-cohort"}, "In the per‐protocol cohort, all seve"],
  ["41896701", 6, "relative-effect", "Metastasis or prostate cancer death", {"id": "p104-rp-svi", "cohort": "p104-rp-pos", "timeOrigin": "surgery"}, "To confirm the robustness of our mai"],
  ["41896701", 7, "relative-effect", "Metastasis or prostate cancer death", {"id": "p104-rp-grade", "cohort": "p104-rp-pos", "timeOrigin": "surgery"}, "To confirm the robustness of our mai"],
  ["42315637", 2, "continuous-summary", "Maximum tolerated capecitabine dose under the phase Ia protocol", {"id": "p104-cape-dose", "cohort": "lucape-escalation-pfs-cohort"}, "The MTD was 1000 mg/m2, with no dose"],
  ["42315637", 3, "event-count", "Dose-limiting toxicities across tested dose levels", {"id": "p104-cape-dlt", "cohort": "lucape-escalation-pfs-cohort"}, "The MTD was 1000 mg/m2, with no dose"],
  ["42315637", 5, "observed-proportion", "PSA reduction of at least 50%", {"id": "p104-cape-response", "cohort": "lucape-escalation-pfs-cohort"}, "Six participants (50%) had a ≥ 50% P"],
  ["42315637", 6, "observed-proportion", "PSA reduction of at least 50% confirmed on repeat testing", {"id": "p104-cape-repeat", "cohort": "lucape-escalation-pfs-cohort"}, "Six participants (50%) had a ≥ 50% P"],
  ["42315637", 7, "observed-proportion", "Any decline in PSA from baseline", {"id": "p104-cape-any", "cohort": "lucape-escalation-pfs-cohort"}, "Six participants (50%) had a ≥ 50% P"],
  ["42315637", 8, "categorical-distribution", "Best radiological response", {"id": "p104-cape-best", "cohort": "lucape-escalation-pfs-cohort"}, "For best radiological response, one "],
  ["42315637", 9, "reported-percentage", "Objective radiological response", {"id": "p104-cape-orr", "cohort": "lucape-escalation-pfs-cohort"}, "For best radiological response, one "],
  ["42315637", 10, "median-time-to-event", "PSA progression-free survival", {"id": "p104-cape-psa-pfs", "cohort": "lucape-escalation-pfs-cohort", "timeOrigin": "not-stated"}, "Nine patients had PSA progression at"],
  ["42315637", 11, "median-time-to-event", "Clinical progression-free survival", {"timeOrigin": "registration"}, "Median clinical PFS was 10.0 months "],
  ["42315637", 12, "median-time-to-event", "Overall survival", {"timeOrigin": "registration", "maturity": {"eventsObserved": 7,"note": "The response section reports seven deaths and the safety section reports five at cutoff."}}, "At data cut‑off, seven deaths had oc"],
  ["42315637", 13, "comparison-test", "Baseline maximum standardized uptake value", {"id": "p104-cape-max", "cohort": "lucape-escalation-pfs-cohort"}, "Comparisons between responders and n"],
  ["42315637", 14, "comparison-test", "Baseline mean standardized uptake value", {"id": "p104-cape-mean", "cohort": "lucape-escalation-pfs-cohort"}, "Comparisons between responders and n"],
  ["42315637", 15, "comparison-test", "Baseline total PSMA uptake", {"id": "p104-cape-total", "cohort": "lucape-escalation-pfs-cohort"}, "Comparisons between responders and n"],
  ["42315637", 16, "comparison-test", "Baseline PSMA tumour volume", {"id": "p104-cape-volume", "cohort": "lucape-escalation-pfs-cohort"}, "Comparisons between responders and n"],
  ["41223345", 0, "relative-effect", "Progression-free survival", {"timeOrigin": "randomization"}, "The median PFS for the SBRT group wa"],
  ["41223345", 1, "median-time-to-event", "Progression-free survival", {"id": "p104-lunar-median", "cohort": "lunar-recurrence-pfs-cohort", "timeOrigin": "randomization"}, "The median PFS for the SBRT group wa"],
  ["41223345", 2, "relative-effect", "Salvage hormonal therapy-free survival", {"id": "p104-lunar-salvage", "cohort": "lunar-recurrence-pfs-cohort", "timeOrigin": "not-stated"}, "The median salvage hormonal therapy–"],
  ["41223345", 3, "median-time-to-event", "Salvage hormonal therapy-free survival", {"id": "p104-lunar-salvage-median", "cohort": "lunar-recurrence-pfs-cohort", "timeOrigin": "not-stated"}, "The median salvage hormonal therapy–"],
  ["41223345", 4, "comparison-test", "Progression-free survival", {"id": "p104-lunar-logrank", "cohort": "lunar-recurrence-pfs-cohort"}, "Log-rank P < .0001"],
  ["41223345", 5, "comparison-test", "Salvage hormonal therapy-free survival", {"id": "p104-lunar-salvage-logrank", "cohort": "lunar-recurrence-pfs-cohort"}, "Log-rank P = .0014"],
  ["41223345", 6, "continuous-summary", "Interval between the two radioligand cycles", {"id": "p104-lunar-cycles", "cohort": "p104-lunar-lu"}, "All 45 patients on the 177Lu + SBRT "],
  ["41223345", 7, "relative-effect", "Progression-free survival", {"id": "p104-lunar-adjusted", "cohort": "lunar-recurrence-pfs-cohort", "timeOrigin": "randomization"}, "In a multivariable model for time to"],
  ["41223345", 8, "observed-proportion", "Participants with a progression-free survival event", {"id": "p104-lunar-events", "cohort": "lunar-recurrence-pfs-cohort"}, "At a median follow-up of 22 months ("],
  ["41223345", 9, "reported-percentage", "PSA decline of at least 50%", {"id": "p104-lunar-psa", "cohort": "lunar-recurrence-pfs-cohort"}, "Thirteen patients (31%) in the SBRT "],
  ["41223345", 10, "observed-proportion", "New PSMA PET/CT lesions found on scans triggered by protocol PSA changes", {"id": "p104-lunar-trigger", "cohort": "p104-lunar-progressed"}, "Overall, 34 (94%) of 36 events in th"],
  ["41223345", 11, "observed-proportion", "Progression in an SBRT-treated lesion", {"id": "p104-lunar-lesions", "cohort": "lunar-recurrence-pfs-cohort"}, "Per lesion, two (2%) of 91 SBRT-trea"],
  ["41223345", 12, "observed-proportion", "Upstaging at progression", {"id": "p104-lunar-upstage", "cohort": "p104-lunar-progressed"}, "Upstaging at progression occurred in"],
  ["41223345", 13, "observed-proportion", "Further upstaging at progression", {"id": "p104-lunar-further", "cohort": "p104-lunar-progressed"}, "Upstaging at progression occurred in"],
  ["41223345", 14, "observed-proportion", "Salvage hormonal therapy alone", {"id": "p104-lunar-hormone", "cohort": "lunar-recurrence-pfs-cohort"}, "Upon progression, salvage hormonal t"],
  ["41223345", 15, "observed-proportion", "Salvage hormonal therapy with repeat SBRT", {"id": "p104-lunar-both", "cohort": "lunar-recurrence-pfs-cohort"}, "Upon progression, salvage hormonal t"],
  ["41223345", 16, "observed-proportion", "Repeat SBRT without salvage hormonal therapy", {"id": "p104-lunar-repeat", "cohort": "lunar-recurrence-pfs-cohort"}, "Upon progression, salvage hormonal t"],
];

export function registerPool104(byPmid: Record<string, unknown[]>, batch: Record<string, unknown[]>) {
  for (const [pmid, index, kind, endpoint, metadata, prefix] of legacy) {
    const row = byPmid[pmid]?.[index] as Record<string, unknown> | undefined;
    if (!row || row.kind !== kind || row.endpoint !== endpoint ||
        !(row.source as { text: string }).text.startsWith(prefix) ||
        Object.keys(metadata).some(key => key in row)) {
      throw new Error(`Check Pool 104 against prostate result ${pmid} at ${index}`);
    }
    byPmid[pmid][index] = { ...row, ...metadata };
  }
  for (const [pmid, rows] of Object.entries(batch)) byPmid[pmid].push(...rows);
}

const limits = {
  sampling: "PSA measurements were missing at later visits. An early change in PSA cannot establish durable cancer control.",
  survey: "Only participants consenting to questionnaires contributed. Completion fell over time, so later scores may miss people with worse symptoms.",
  tox: "Symptoms were present before treatment and assessments became less complete over time. The percentages describe available assessments only.",
  hormone: "Clinicians selected hormone therapy and its intended duration was unrecorded. Visit counts vary. The paired tests compare each group with its own baseline.",
  mortality: "Follow-up was short and varied by patient. The death count gives neither a fixed-time survival probability nor a cause of death.",

  selection: "The review required available surgery specimens and follow-up. Few events occurred and the cohorts overlap. Pathology groups cannot establish who benefits from additional treatment.",
  gradeConflict: "Table 1 pairs five cases with a percentage inconsistent with the event total. This row preserves the printed counts. The selected surgical cohort cannot establish treatment benefit.",
  gradeTotals: "The Grade Group counts in Table 2 exceed the size of the surgery cohort when added. Use each row as printed and avoid pooling or estimating risk from these counts.",
  model: "The model includes few events, the intervals are wide and the text omits reference categories. The abstract and body also disagree about the significance level for Grade Group 3.",

  dose: "This small dose escalation tested only a limited range. Tolerability in the first cycle cannot establish long-term safety.",
  early: "The trial was designed to select a dose. Responses across pooled dose levels cannot isolate the contribution of capecitabine or establish a survival benefit.",
  pet: "Response groups were defined after treatment. This small exploratory comparison has little power to exclude associations and cannot validate an imaging test.",
  course: "The disposition counts add to more than the treated population. The paper does not reconcile them. Each reason is reported separately and some people remained on treatment.",
  serious: "These are counts of events. More than one event could occur in the same person, and seriousness does not indicate a particular toxicity grade.",
  deaths: "The safety section reports five deaths overall and the survival section reports seven. Timing during treatment is distinct from attribution to treatment.",
  decline: "The analysis excludes people whose PSA did not fall. This conditional median overstates the decline one might expect across all participants.",
  small: "Patients could have several adverse events. The small escalation cohort gives little information about uncommon harms.",
  inconsistent: "The table lists a severe treatment-related event but leaves the corresponding severe treatment-emergent cell blank. An empty cell cannot be read as zero.",

  imaging: "Withdrawals after randomisation occurred in the radiation-only arm. Scan interpretation was unblinded. Longer imaging-based progression-free survival does not establish longer overall survival.",
  salvage: "Starting salvage hormones was a joint clinical decision. The text and graph give different test results for time to salvage, and the clock for that endpoint is not explicit.",
  schedule: "The methods and observed schedule differ from the interval stated in the abstract. Only patients reaching each treatment step contribute.",
  adjusted: "The model selected covariates using associations in a small trial. Baseline lesion burden was not randomised and cannot establish differential treatment benefit.",
  surrogate: "PSA response does not establish longer survival. The printed percentage for the combination is not exactly reproduced by the full assigned group size.",
  progressors: "Conditioning on progression selects patients after assignment. Scan frequency and PSA triggers affect detection, and randomisation cannot protect this subset comparison.",
  lesions: "Several lesions may belong to the same person. Local control and new distant disease can coexist, so lesion counts cannot substitute for patient outcomes.",
  interval: "Only the radioligand group underwent interval imaging before radiation. These early changes cannot establish durable benefit or separate the effects of the two treatments.",
  withdraw: "The withdrawals occurred after assignment and only in the radiation arm. Their subsequent outcomes were unavailable.",
  late: "The trial was small, follow-up for late harms was short and laboratory surveillance differed between arms. Similar observed rates do not establish equal safety.",
  strata: "The article gives no numerical treatment interaction estimate for these strata. A consistent direction in a small study cannot establish equal benefit across groups.",
  tcr: "Samples were collected after treatment in a subset. Selection and survival to sampling can distort the association, and the interaction test has limited power.",
  risk: "The composite was developed in exploratory modelling. The authors report time ratios without specifying the reference category in the text. Independent validation is needed.",
} as const;

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const local = addition([
  { id: "p104-mom", n: 140, description: "MOMENTUM, final analysis of localised prostate cancer treated with MRI-guided radiation in twenty fractions. Visit denominators vary." },
  { id: "p104-mom-survey", n: 85, containedIn: "p104-mom", description: "Consented to patient-reported outcome collection. Only available responses contribute at each visit." },
  { id: "p104-mom-adt", n: 81, containedIn: "p104-mom", description: "Received androgen deprivation. Two participants in the full cohort had unknown hormone treatment status." },
  { id: "p104-mom-alone", n: 57, containedIn: "p104-mom", description: "No androgen deprivation recorded as given." },
  { id: "p104-mom-ed", n: 36, containedIn: "p104-mom-alone", description: "Erectile dysfunction analysis without hormone therapy. The text does not give individual visit denominators." },
  { id: "p104-rp", n: 480, trial: "protect", overlapsWith: ["protect-cribriform-fail-cohort"], description: "ProtecT, reviewed surgical specimens with follow-up. Includes upfront, delayed and preference-based surgery." },
  { id: "p104-rp-pp-high", n: 24, trial: "protect", containedIn: ["protect-cribriform-fail-cohort", "p104-rp-high"], description: "Higher-risk cribriform-positive disease in the upfront surgery cohort." },
  { id: "p104-rp-pos", n: 143, trial: "protect", containedIn: "p104-rp", description: "Cribriform-positive specimens across all surgery pathways." },
  { id: "p104-rp-high", n: 65, trial: "protect", containedIn: "p104-rp-pos", description: "Grade Group 3 or higher, seminal vesicle invasion or both." },
  { id: "p104-rp-low", trial: "protect", containedIn: "p104-rp-pos", description: "Grade Group 2 and stage pT3a or lower." },
]);

const metastatic = addition([
  { id: "p104-cape-decline", n: 9, containedIn: "lucape-escalation-pfs-cohort", description: "LuCape participants whose PSA declined at any time on therapy." },
  { id: "p104-lunar-control", n: 47, overlapsWith: ["lunar-recurrence-pfs-cohort"], description: "LUNAR, all allocated to radiation alone, including those withdrawing immediately." },
  { id: "p104-lunar-lu", n: 45, containedIn: "lunar-recurrence-pfs-cohort", description: "Received both radioligand cycles. One participant progressed before planned radiation." },
  { id: "p104-lunar-sbrt", n: 42, containedIn: ["p104-lunar-control", "lunar-recurrence-pfs-cohort"], description: "Evaluable participants assigned radiation alone." },
  { id: "p104-lunar-progressed", n: 65, containedIn: "lunar-recurrence-pfs-cohort", description: "LUNAR participants with progression events." },
  { id: "p104-lunar-salvage", n: 47, containedIn: "lunar-recurrence-pfs-cohort", description: "LUNAR recipients of salvage hormonal therapy." },
  { id: "p104-lunar-tcr", containedIn: "lunar-recurrence-pfs-cohort", description: "LUNAR participants with receptor measurements after radiation, 26 in each arm." },
]);

export function appendPool104(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "prostate-localised" ? local : name === "metastatic-prostate" ? metastatic : undefined;
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const radiation: InterventionItem = { kind: "radiotherapy", id: "stereotactic-radiotherapy" };
const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const observed = (id: string): InterventionItem => ({ kind: "observation", id });
const mri: InterventionItem = { kind: "radiotherapy", id: "mri-guided-prostate-radiotherapy" };
const lu = strategy("lutetium-177-pnt2002-radioligand-therapy");
const surgery: InterventionItem = { kind: "procedure", id: "radical-prostatectomy" };

type Reading = "single" | "random" | "strata" | "association" | "descriptive" | "observed";
function study(slice: SliceAddition, situation: Situation, reading: Reading,
  intervention: InterventionItem[], comparator: InterventionItem[] = []) {
  const single = reading === "single";
  const inference = single ? "single-arm" : reading === "random" ? "randomized-comparison"
    : reading === "strata" ? "randomized-subgroup" : reading === "association" ? "prognostic-association"
    : reading === "observed" ? "observational-comparison" : "rate-description";

  return (result: string, endpoint: Endpoint, limit: keyof typeof limits, statement: string,
    notes: ("analysis" | "subgroup" | "post-randomization")[] = []) => {
    const id = result + "-claim";
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const note = limits[limit];
    const applicability = Object.fromEntries(notes.map(key => [key, note]));
    slice.bindings.push({
      result, population: situation, endpoint, intervention, comparator,
      comparatorKind: comparator.length ? "active" : "none",
    });
    slice.claims.push({
      id, situation, statement, intervention, comparator, outcome: { endpoint },
      kind: safety ? "safety" : reading === "random" ? "effect" : reading === "strata" ? "translation"
        : reading === "association" ? "prognosis" : "rate",
      evidence: [{ result, direction: "supports", inference, applicability }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting",
      target: { claim: id }, basis: { result }, status: single ? "open" : "residual",
      statement: (single ? "This estimate has no concurrent control group. " : "") + note,
    });
  };
}

const momentum = study(local, PROSTATE, "single", [mri]);
const hormones = study(local, PROSTATE, "single", [mri, strategy("androgen-deprivation")]);
const radiationOnly = study(local, PROSTATE, "single", [mri, strategy("no-androgen-deprivation")]);
const adt = study(local, PROSTATE, "observed", [mri, strategy("androgen-deprivation")], [mri]);
const protect = study(local, PROSTATE, "single", [surgery]);
const pathology = study(local, PROSTATE, "association", [surgery, observed("cribriform-histology")]);
const cape = study(metastatic, MCRPC, "single", [strategy("lutetium-psma-i-and-t"), "capecitabine"]);
const pet = study(metastatic, MCRPC, "association", [observed("psa-response")], [observed("no-psa-response")]);
const random = study(metastatic, MHSPC, "random", [lu, radiation], [radiation]);
const descriptive = study(metastatic, MHSPC, "descriptive", [lu, radiation], [radiation]);
const strata = study(metastatic, MHSPC, "strata", [lu, radiation], [radiation]);
const neoadjuvant = study(metastatic, MHSPC, "single", [lu]);
const control = study(metastatic, MHSPC, "single", [radiation]);
const pooled = study(metastatic, MHSPC, "single", [strategy("both-lunar-arms")]);
const solitary = study(metastatic, MHSPC, "association", [observed("solitary-metastasis")], [observed("four-or-five-lesions")]);
const tcr = study(metastatic, MHSPC, "association", [observed("post-radiation-receptor-rearrangements")]);
const riskLu = study(metastatic, MHSPC, "association", [lu, radiation, observed("germline-risk")]);
const riskControl = study(metastatic, MHSPC, "association", [radiation, observed("germline-risk")]);
const tcrLu = study(metastatic, MHSPC, "association", [lu, radiation, observed("post-radiation-receptor-rearrangements")]);
const tcrControl = study(metastatic, MHSPC, "association", [radiation, observed("post-radiation-receptor-rearrangements")]);

// MOMENTUM (PMID 38440792)
momentum("p104-mom-psa-0", "psa-response", "sampling",
  "The median PSA at baseline was 7.6 ng/mL.");
momentum("p104-mom-psa-3", "psa-response", "sampling",
  "The median PSA at month three was 0.26 ng/mL.");
momentum("p104-mom-qol-3", "quality-of-life", "survey",
  "The paired global health score fell from baseline to month three.");
momentum("p104-mom-psa-6", "psa-response", "sampling",
  "The median PSA at month six was 0.36 ng/mL.");
momentum("p104-mom-qol-6", "quality-of-life", "survey",
  "The paired global health score fell from baseline to month six.");
momentum("p104-mom-psa-12", "psa-response", "sampling",
  "The median PSA at month twelve was 0.38 ng/mL.");
momentum("p104-mom-qol-12", "quality-of-life", "survey",
  "The paired global health score fell from baseline to month twelve.");
momentum("p104-mom-psa-24", "psa-response", "sampling",
  "The median PSA at month twenty-four was 0.3 ng/mL.");
momentum("p104-mom-qol-24", "quality-of-life", "survey",
  "The mean paired global health score rose slightly from baseline to month twenty-four.");
momentum("p104-mom-gi", "adverse-event", "tox",
  "Acute grade 2 gastrointestinal toxicity was reported in 3% at the three-month visit.");
momentum("p104-mom-gu", "adverse-event", "tox",
  "Grade 2 or worse urinary toxicity was already present in 6% at baseline.");
momentum("p104-mom-completion", "quality-of-life", "survey",
  "At the last visit the supplementary table records 10 completed questionnaires among 47 eligible participants.");
momentum("p104-mom-paired", "psa-response", "sampling",
  "PSA fell in the paired comparison with baseline.");
hormones("p104-mom-adt-0", "psa-response", "hormone",
  "Among men receiving hormone therapy, median PSA at baseline was 8 ng/mL.", ["subgroup"]);
hormones("p104-mom-adt-3", "psa-response", "hormone",
  "Among men receiving hormone therapy, median PSA at month three was 0.1 ng/mL.", ["subgroup"]);
hormones("p104-mom-adt-6", "psa-response", "hormone",
  "Among men receiving hormone therapy, median PSA at month six was 0.1 ng/mL.", ["subgroup"]);
hormones("p104-mom-adt-12", "psa-response", "hormone",
  "Among men receiving hormone therapy, median PSA at month twelve was 0.2 ng/mL.", ["subgroup"]);
hormones("p104-mom-adt-24", "psa-response", "hormone",
  "Among men receiving hormone therapy, median PSA at month twenty-four was 0.2 ng/mL.", ["subgroup"]);
radiationOnly("p104-mom-alone-0", "psa-response", "hormone",
  "Among men without hormone therapy, median PSA at baseline was 7.9 ng/mL.", ["subgroup"]);
radiationOnly("p104-mom-alone-3", "psa-response", "hormone",
  "Among men without hormone therapy, median PSA at month three was 2.3 ng/mL.", ["subgroup"]);
radiationOnly("p104-mom-alone-6", "psa-response", "hormone",
  "Among men without hormone therapy, median PSA at month six was 1.3 ng/mL.", ["subgroup"]);
radiationOnly("p104-mom-alone-12", "psa-response", "hormone",
  "Among men without hormone therapy, median PSA at month twelve was 1 ng/mL.", ["subgroup"]);
radiationOnly("p104-mom-alone-24", "psa-response", "hormone",
  "Among men without hormone therapy, median PSA at month twenty-four was 0.8 ng/mL.", ["subgroup"]);
adt("p104-mom-decline", "psa-response", "hormone",
  "Median PSA fell by 8.25 ng/mL with hormone therapy and 7.4 ng/mL without it.");
momentum("p104-mom-deaths", "overall-survival", "mortality",
  "Six participants died during registry follow-up.");
momentum("p104-mom-gu-early", "adverse-event", "tox",
  "Genitourinary toxicity at three months was reported in 7% at grade 2 or higher.");
momentum("p104-mom-gu-late", "adverse-event", "tox",
  "Genitourinary toxicity at 24 months was reported in 7% at grade 2 or higher.");
momentum("p104-mom-gi-late", "adverse-event", "tox",
  "Late gastrointestinal toxicity at two years was reported in 3.7% at grade 2.");
momentum("p104-mom-gi-acute", "adverse-event", "tox",
  "Gastrointestinal toxicity at three months was reported in 3.3% at grade 2 or higher.");
radiationOnly("p104-mom-ed-six", "adverse-event", "tox",
  "Erectile dysfunction at six months without ADT was reported in 53% at grade 1 or higher.", ["subgroup"]);
radiationOnly("p104-mom-ed-three", "adverse-event", "tox",
  "Erectile dysfunction at three months without ADT was reported in 16% at grade 2 or higher.", ["subgroup"]);
hormones("p104-mom-ed-adt", "adverse-event", "tox",
  "Erectile dysfunction peaked early among men receiving hormone therapy.", ["subgroup"]);
momentum("p104-mom-sexual", "quality-of-life", "survey",
  "Sexual activity fell initially even among men without hormone therapy and later returned to baseline.");
momentum("p104-mom-hormonal", "quality-of-life", "survey",
  "Hormonal symptoms worsened early and returned to baseline by the last visit.");
momentum("p104-mom-bowel", "quality-of-life", "survey",
  "Bowel and urinary symptom scores showed no clinically important change.");
radiationOnly("p104-mom-ed-activity", "quality-of-life", "survey",
  "Sexual activity declined early among men without hormone therapy and later returned to baseline.", ["subgroup"]);

// ProtecT surgical pathology review (PMID 41896701)
protect("p104-rp-pp-high", "biochemical-or-clinical-failure", "selection",
  "The higher-risk cribriform-positive group had a cumulative incidence of 23% after upfront surgery.");
protect("p104-rp-positive", "biochemical-or-clinical-failure", "selection",
  "In the broader surgery cohort the cribriform-positive group had a cumulative incidence of 14%.");
protect("p104-rp-high", "biochemical-or-clinical-failure", "selection",
  "The higher-risk cribriform-positive group had a cumulative incidence of 27% in the broader cohort.");
protect("p104-rp-lower", "biochemical-or-clinical-failure", "selection",
  "The lower-risk cribriform-positive group had a cumulative incidence of 3%.");
pathology("p104-rp-pp-events", "biochemical-or-clinical-failure", "selection",
  "All composite events in the upfront surgery cohort occurred in men with cribriform disease.");
pathology("p104-rp-svi", "biochemical-or-clinical-failure", "model",
  "Seminal vesicle invasion predicted a higher hazard of metastasis or prostate cancer death after adjustment.", ["subgroup"]);
pathology("p104-rp-grade", "biochemical-or-clinical-failure", "model",
  "The model linked Grade Group 3 to a higher hazard of metastasis or prostate cancer death after adjustment.", ["subgroup"]);
protect("p104-rp-pp-gg-1", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 0 of 127 in Grade Group 1 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-gg-2", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 0 of 109 in Grade Group 2 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-gg-3", "biochemical-or-clinical-failure", "gradeConflict",
  "After assigned upfront surgery, 5 of 24 in Grade Group 3 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-gg-4", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 1 of 3 in Grade Group 4 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-gg-5", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 1 of 3 in Grade Group 5 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-pt2", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 1 of 198 in the pT2 group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-pt3a", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 3 of 60 in the pT3a group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-pt3b", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 3 of 7 in the pT3b group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-pt4", "biochemical-or-clinical-failure", "selection",
  "After assigned upfront surgery, 0 of 1 in the pT4 group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-gg-1", "biochemical-or-clinical-failure", "gradeTotals",
  "Among all men with surgery and follow-up, 0 of 218 in Grade Group 1 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-gg-2", "biochemical-or-clinical-failure", "gradeTotals",
  "Among all men with surgery and follow-up, 5 of 193 in Grade Group 2 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-gg-3", "biochemical-or-clinical-failure", "gradeTotals",
  "Among all men with surgery and follow-up, 14 of 63 in Grade Group 3 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-gg-4", "biochemical-or-clinical-failure", "gradeTotals",
  "Among all men with surgery and follow-up, 1 of 6 in Grade Group 4 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-gg-5", "biochemical-or-clinical-failure", "gradeTotals",
  "Among all men with surgery and follow-up, 1 of 7 in Grade Group 5 developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-pt2", "biochemical-or-clinical-failure", "selection",
  "Among all men with surgery and follow-up, 4 of 326 in the pT2 group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-pt3a", "biochemical-or-clinical-failure", "selection",
  "Among all men with surgery and follow-up, 8 of 129 in the pT3a group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-pt3b", "biochemical-or-clinical-failure", "selection",
  "Among all men with surgery and follow-up, 9 of 23 in the pT3b group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-pt4", "biochemical-or-clinical-failure", "selection",
  "Among all men with surgery and follow-up, 0 of 2 in the pT4 group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-cribriform-negative", "biochemical-or-clinical-failure", "selection",
  "Among all men with surgery and follow-up, 0 of 337 in the cribriform-negative group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-all-cribriform-positive", "biochemical-or-clinical-failure", "selection",
  "Among all men with surgery and follow-up, 21 of 143 in the cribriform-positive group developed metastases or died from prostate cancer.", ["subgroup"]);
protect("p104-rp-pp-high-events", "biochemical-or-clinical-failure", "selection",
  "All seven events occurred in the higher-risk group after assigned upfront surgery.", ["subgroup"]);
protect("p104-rp-lower-events", "biochemical-or-clinical-failure", "selection",
  "Two events occurred among men with lower-risk cribriform-positive surgical specimens.", ["subgroup"]);

// LuCape dose escalation (PMID 42315637)
cape("p104-cape-dose", "adverse-event", "dose",
  "The study identified the highest capecitabine dose tested as the maximum tolerated dose.");
cape("p104-cape-dlt", "adverse-event", "dose",
  "No dose-limiting toxicities were observed during escalation.");
cape("p104-cape-response", "psa-response", "early",
  "Six patients achieved the specified PSA response.");
cape("p104-cape-repeat", "psa-response", "early",
  "Five responses were confirmed on repeat PSA testing.");
cape("p104-cape-any", "psa-response", "early",
  "Nine participants had a PSA decline.");
cape("p104-cape-best", "objective-response", "early",
  "Stable disease was the most frequent radiological outcome.");
cape("p104-cape-orr", "objective-response", "early",
  "The objective radiological response rate was 8%.");
cape("p104-cape-psa-pfs", "progression-free-survival", "early",
  "Median PSA progression-free survival was 4.7 months.");
pet("p104-cape-max", "psa-response", "pet",
  "The study found no significant difference in baseline maximum uptake by PSA response.", ["analysis"]);
pet("p104-cape-mean", "psa-response", "pet",
  "The study found no significant difference in baseline mean uptake by PSA response.", ["analysis"]);
pet("p104-cape-total", "psa-response", "pet",
  "The study found no significant difference in baseline total uptake by PSA response.", ["analysis"]);
pet("p104-cape-volume", "psa-response", "pet",
  "The study found no significant difference in baseline tumour volume by PSA response.", ["analysis"]);
cape("p104-cape-ongoing", "treatment-received", "course",
  "Two patients remained on treatment at cutoff.");
cape("p104-cape-completed", "treatment-received", "course",
  "Three patients completed all planned cycles.");
cape("p104-cape-benefit", "treatment-discontinuation", "course",
  "Two patients stopped radioligand therapy because further benefit seemed unlikely.");
cape("p104-cape-scan", "treatment-discontinuation", "course",
  "Four patients stopped treatment because scans showed progression.");
cape("p104-cape-symptoms", "treatment-discontinuation", "course",
  "Two patients stopped treatment for clinical progression.");
cape("p104-cape-toxicity", "treatment-discontinuation", "course",
  "No patient discontinued treatment because of treatment-related toxicity.");
cape("p104-cape-cycles", "treatment-received", "course",
  "Patients received a median of 4 cycles.");
cape("p104-cape-serious", "adverse-event", "serious",
  "The study recorded seven serious adverse events.");
cape("p104-cape-related", "adverse-event", "serious",
  "Investigators attributed two serious events to treatment, nausea and fever.");
cape("p104-cape-on-study", "adverse-event", "deaths",
  "The safety section reports no deaths while on study treatment.");
cape("p104-cape-depth", "psa-response", "decline",
  "Among patients with a PSA decrease, the median decline was 54.5%.", ["subgroup"]);
cape("p104-cape-teae-pain", "adverse-event", "small",
  "Treatment-emergent pain of grade 3 or higher affected 17% of patients.");
cape("p104-cape-teae-nausea", "adverse-event", "small",
  "Treatment-emergent nausea of grade 3 or higher affected 8% of patients.");
cape("p104-cape-teae-infection", "adverse-event", "small",
  "Treatment-emergent infection of grade 3 or higher affected 8% of patients.");
cape("p104-cape-teae-pneumonia", "adverse-event", "small",
  "Treatment-emergent pneumonia of grade 3 or higher affected 8% of patients.");
cape("p104-cape-trae-nausea", "adverse-event", "small",
  "Treatment-related nausea of grade 3 or higher affected 8% of patients.");
cape("p104-cape-trae-anaemia", "adverse-event", "inconsistent",
  "Treatment-related anaemia of grade 3 or higher affected 8% of patients.");
cape("p104-cape-trae-fever", "adverse-event", "inconsistent",
  "Treatment-related fever of grade 3 or higher affected 8% of patients.");

// LUNAR (PMID 41223345)
random("p104-lunar-median", "progression-free-survival", "imaging",
  "Median progression-free survival was 17.6 months with radioligand therapy before radiation and 7.4 months with radiation alone.");
random("p104-lunar-salvage", "time-to-treatment", "salvage",
  "The hazard for the salvage hormone therapy-free survival endpoint was lower in the combination group.");
random("p104-lunar-salvage-median", "time-to-treatment", "salvage",
  "Median salvage hormone therapy-free survival reached 24.3 months in the combination group and 14.1 months with radiation alone.");
random("p104-lunar-logrank", "progression-free-survival", "imaging",
  "The log-rank test found a difference in progression-free survival between groups.");
random("p104-lunar-salvage-logrank", "time-to-treatment", "salvage",
  "The log-rank comparison of salvage hormone therapy-free survival showed a difference between groups.");
neoadjuvant("p104-lunar-cycles", "time-to-treatment", "schedule",
  "The median interval between radioligand cycles was 8 weeks.");
random("p104-lunar-adjusted", "progression-free-survival", "adjusted",
  "The adjusted analysis also found a lower progression hazard with the combination.", ["analysis"]);
random("p104-lunar-events", "progression-free-survival", "imaging",
  "Progression events were less frequent in the combination group.");
random("p104-lunar-psa", "psa-response", "surrogate",
  "A PSA decline of at least 50% was more common with the combination.");
descriptive("p104-lunar-trigger", "clinical-progression", "progressors",
  "Most events in each group involved new lesions on scans prompted by PSA changes.");
descriptive("p104-lunar-lesions", "local-treatment-failure", "lesions",
  "Progression in treated lesions was rare in both groups.");
descriptive("p104-lunar-upstage", "clinical-progression", "progressors",
  "Among patients with progression, the proportion with upstaging was similar across arms.");
descriptive("p104-lunar-further", "clinical-progression", "progressors",
  "Further upstaging was observed in both groups.");
descriptive("p104-lunar-hormone", "treatment-received", "salvage",
  "Salvage hormone therapy alone was more common after radiation alone.");
descriptive("p104-lunar-both", "treatment-received", "salvage",
  "The same number in each arm received salvage hormone therapy with repeat radiation.");
descriptive("p104-lunar-repeat", "treatment-received", "salvage",
  "Some patients in each arm received repeat radiation without salvage hormone therapy.");
neoadjuvant("p104-lunar-rise", "psa-response", "interval",
  "Before radiation, 27% of those receiving radioligand therapy had a PSA increase.");
neoadjuvant("p104-lunar-depth-rise", "psa-response", "interval",
  "Among those with a PSA increase, the median increase was 18.2%.", ["subgroup"]);
neoadjuvant("p104-lunar-fall", "psa-response", "interval",
  "Before radiation, 71% of those receiving radioligand therapy had a PSA decrease.");
neoadjuvant("p104-lunar-depth-fall", "psa-response", "interval",
  "Among those with a PSA decrease, the median decrease was 51.9%.", ["subgroup"]);
neoadjuvant("p104-lunar-flat", "psa-response", "interval",
  "Before radiation, 2% of those receiving radioligand therapy had no PSA change.");
neoadjuvant("p104-lunar-reduction", "objective-response", "interval",
  "At least one target lesion shrank enough to prompt radiation dose adjustment in 16%.");
neoadjuvant("p104-lunar-resolution", "complete-response", "interval",
  "All visible disease resolved on interval imaging in 4%.");
neoadjuvant("p104-lunar-progression", "treatment-discontinuation", "interval",
  "One participant progressed after radioligand therapy and did not receive the planned radiation.");
neoadjuvant("p104-lunar-receipt", "treatment-received", "interval",
  "After radioligand therapy, 44 patients received radiation.");
neoadjuvant("p104-lunar-delay", "time-to-treatment", "schedule",
  "The median wait for radiation after the last radioligand dose was 5.9 weeks.");
control("p104-lunar-withdrawal", "treatment-received", "withdraw",
  "Five participants assigned to radiation alone withdrew consent immediately.");
pooled("p104-lunar-new", "clinical-progression", "progressors",
  "New lesions accounted for 64 of the 65 progression events.");
descriptive("p104-lunar-field", "local-treatment-failure", "lesions",
  "Both patients with progression inside the radiation field also progressed outside it.");
pooled("p104-lunar-extrapelvic", "distant-metastasis", "lesions",
  "Of new lesions, 91% were outside the pelvis.");
pooled("p104-lunar-salvage-scan", "clinical-progression", "salvage",
  "New lesions were seen in 46 of 47 patients who received salvage hormones.");
random("p104-lunar-severe", "adverse-event", "late",
  "Lymphopenia was the only grade 3 event, affecting 6.7% with the combination and 4.8% with radiation alone.");
strata("p104-lunar-stage", "progression-free-survival", "strata",
  "The prespecified analysis found no significant treatment interaction with PSMA PET stage.");
strata("p104-lunar-count", "progression-free-survival", "strata",
  "The prespecified analysis found no significant interaction with the number of lesions.");
strata("p104-lunar-risk", "progression-free-survival", "strata",
  "The authors report longer progression-free survival with the combination in both predicted risk groups.", ["analysis"]);
solitary("p104-lunar-solitary", "progression-free-survival", "adjusted",
  "Having a solitary metastasis was associated with a lower adjusted progression hazard than having four or five lesions.", ["analysis"]);
tcr("p104-lunar-tcr", "progression-free-survival", "tcr",
  "Higher productive rearrangement counts after radiation were associated with lower progression risk when arms were pooled.", ["subgroup", "analysis"]);
strata("p104-lunar-tcr-interaction", "progression-free-survival", "tcr",
  "The study found no significant interaction between treatment and post-radiation rearrangement counts.", ["subgroup", "analysis", "post-randomization"]);
riskLu("p104-lunar-risk-lu", "progression-free-survival", "risk",
  "The biomarker model estimated a progression-free survival time ratio of 1.8 with the combination.", ["subgroup", "analysis"]);
riskControl("p104-lunar-risk-sbrt", "progression-free-survival", "risk",
  "The biomarker model estimated a progression-free survival time ratio of 1.6 with radiation alone.", ["subgroup", "analysis"]);
tcrLu("p104-lunar-tcr-lu", "progression-free-survival", "tcr",
  "Within the combination group, the study found no clear association between rearrangement counts and progression.", ["subgroup", "analysis"]);
tcrControl("p104-lunar-tcr-sbrt", "progression-free-survival", "tcr",
  "Within the radiation-only group, the study found no clear association between rearrangement counts and progression.", ["subgroup", "analysis"]);
