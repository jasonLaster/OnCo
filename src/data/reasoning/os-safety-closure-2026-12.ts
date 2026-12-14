import type { ClaimInput, Endpoint, EvidenceLine, ResultBindingInput } from "@/lib/reasoning/argument";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

/**
 * OVERALL-SURVIVAL AND SAFETY CLOSURE (the `adjuvant-drug-evidence` pattern of src/lib/reasoning/patterns.ts).
 *
 * A treatment group with an efficacy claim owes an overall-survival claim and a safety claim. Each record here fills
 * one of those slots in a group that already exists, from a result the corpus already holds for the same trial. No
 * result is added and no group is created: a fill takes its people, treatment and comparator from a claim the group
 * already has (`anchor`), so it joins that group and no other.
 *
 * Three kinds of gap are filled, and only these:
 *   1. The trial's result was bound under another name for the same arms (RAPIDO's chemotherapy drugs and its
 *      strategy name; BOOSTER's ablation procedure and its strategy name). The note says the arms are the same.
 *   2. The trial reported harms or survival for a wider group than the claim's (CURB for lung and breast together,
 *      DESTINY-PanTumor02 for three gynaecological cohorts, AUGMENT for two lymphomas, the Early Breast Cancer
 *      Trialists' review for every dose-intense schedule). The statement says the figure is pooled and the note says
 *      what it cannot show. A pooled figure is never restated as an estimate for the narrower group.
 *   3. The result was read but never cited as a comparison (the AUGMENT marginal zone survival hazard ratio, the
 *      EURAMOS-1 and EA1131 survival hazard ratios, the ANBL0032 survival test).
 *
 * Every number in a statement is in the cited result, which the gates check. A group whose only survival figure is a
 * count of deaths or a single-arm estimate is left unfilled: relabelling a description as an effect would fill the
 * slot without adding evidence.
 */
type Fill = {
  slice: string;
  /** A claim the treatment group already holds. The fill copies its situation, intervention, comparator and regimen. */
  anchor: string;
  id: string;
  kind: "effect" | "safety";
  endpoint: Endpoint;
  result: string;
  inference: EvidenceLine["inference"];
  statement: string;
  /** One note per way the cited result departs from the claim, keyed as `lineGaps` names the gap. */
  notes?: Record<string, string>;
  /** The limitation the claim's residual defeater states. */
  limit: string;
};

/** A result the corpus holds without a binding, bound like a sibling result of the same analysis. */
type Bind = { slice: string; result: string; like: string; endpoint: Endpoint };

const ae: Endpoint = "adverse-event";
const os: Endpoint = "overall-survival";

const CURB_POOLED = "CURB reports adverse events for its lung and breast cancer participants together and gives no separate table for either cancer.";
const DPT02_POOLED = "DESTINY-PanTumor02 reports drug-related adverse events for its endometrial, cervical and ovarian cohorts together and gives no separate figure for this cohort.";
const EBCTCG_SAFETY = "The cause was unknown for about half the deaths without recorded recurrence. This pooled outcome cannot establish a reduction in treatment toxicity, and it is not an estimate for this schedule alone.";
const EBCTCG_OS = "The trials used different drugs and schedules. This pooled estimate covers every dose-intense schedule in the review and is not an estimate for this schedule alone.";
const ebctcgPooled = (schedule: string, ownComparator?: string) => ({
  intervention: `The result pools every dose-intense schedule in the review. ${schedule} is one part of that pool.`,
  ...(ownComparator ? { comparator: `The pooled comparison is with the standard schedule of each trial, not only with ${ownComparator}.` } : {}),
  regimen: "The result is the review's pooled comparison of dose-intense with standard schedules, not the comparison this claim names.",
});
const RAPIDO_ENTRY = "This follow-up result is bound without the trial's entry criteria. It analyses all eligible randomised RAPIDO patients, who met them.";
const DPT02_LINE = "The pooled safety result is bound without a treatment line. The cohorts it pools are the trial's previously treated cohorts.";

const binds: Bind[] = [
  // EA1131 (PMID 34092112): the overall-survival hazard ratio sits beside the invasive disease-free survival one.
  { slice: "tnbc-residual", result: "ea1131-os-hr-basal", like: "ea1131-idfs-hr-basal", endpoint: os },
];

const fills: Fill[] = [
  // ---- Safety ----------------------------------------------------------------------------------------------------
  {
    slice: "metastatic-nsclc", anchor: "report-booster-ablation-os", id: "ossafe-booster-fatigue", kind: "safety", endpoint: ae,
    result: "p16-tg-boost-fatigue", inference: "rate-description",
    statement: "In BOOSTER, fatigue attributed to immunotherapy affected 8 of 42 patients given ablation with maintenance immunotherapy and 3 of 20 given maintenance immunotherapy alone.",
    notes: {
      intervention: "The same BOOSTER arm under another name: ablation of lung lesions added to maintenance immunotherapy.",
      comparator: "The same control arm under another name: maintenance immunotherapy alone.",
    },
    limit: "The small treated groups give limited information about uncommon risks. This counts one side effect and cannot show the overall burden of harm from adding ablation.",
  },
  {
    slice: "metastatic-nsclc", anchor: "p100-curb-lung-hr-claim", id: "ossafe-curb-lung-adverse-events", kind: "safety", endpoint: ae,
    result: "p100-curb-ae-any", inference: "rate-description",
    statement: "CURB reported side effects for its lung and breast cancer participants together: adverse events of grade 2 or worse affected 34 of 55 given stereotactic radiation with systemic therapy and 21 of 51 given systemic therapy alone.",
    notes: {
      regimen: "The adverse event table covers both cancers the trial enrolled, not the lung cancer cohort alone.",
    },
    limit: "Adverse events include events during systemic therapy. The table does not attribute each event to radiation and does not separate lung cancer from breast cancer.",
  },
  {
    slice: "breast-radiotherapy", anchor: "p100-curb-breast-hr-claim", id: "ossafe-curb-breast-adverse-events", kind: "safety", endpoint: ae,
    result: "p100-curb-ae-any", inference: "rate-description",
    statement: "CURB reported side effects for its breast and lung cancer participants together: adverse events of grade 2 or worse affected 34 of 55 given stereotactic radiation with systemic therapy and 21 of 51 given systemic therapy alone.",
    notes: {
      regimen: "The adverse event table covers both cancers the trial enrolled, not the breast cancer cohort alone.",
    },
    limit: "Adverse events include events during systemic therapy. The table does not attribute each event to radiation and does not separate breast cancer from lung cancer.",
  },
  {
    slice: "gynae-endometrial-cervical", anchor: "ft26-dpt02-endometrial-os-claim", id: "ossafe-dpt02-endometrial-severe", kind: "safety", endpoint: ae,
    result: "ft26-dpt02-gyn-grade3", inference: "single-arm",
    statement: "DESTINY-PanTumor02 reported side effects for its endometrial, cervical and ovarian cohorts together: drug-related adverse events of grade 3 or worse affected 54 of 120 treated patients (45%).",
    limit: "Pooled across the endometrial, cervical and ovarian cohorts, in a single group with no control arm. It cannot give a rate for endometrial cancer alone or show how the drug compares with other treatment.",
  },
  {
    slice: "gynae-endometrial-cervical", anchor: "ft26-dpt02-cervical-os-claim", id: "ossafe-dpt02-cervical-severe", kind: "safety", endpoint: ae,
    result: "ft26-dpt02-gyn-grade3", inference: "single-arm",
    statement: "DESTINY-PanTumor02 reported side effects for its cervical, endometrial and ovarian cohorts together: drug-related adverse events of grade 3 or worse affected 54 of 120 treated patients (45%).",
    limit: "Pooled across the endometrial, cervical and ovarian cohorts, in a single group with no control arm. It cannot give a rate for cervical cancer alone or show how the drug compares with other treatment.",
  },
  {
    slice: "gynae-endometrial-cervical", anchor: "p61-ke-nona-ve", id: "ossafe-ken-she-nonavalent-serious", kind: "safety", endpoint: ae,
    result: "p61-ke-sae-any", inference: "rate-description",
    statement: "In KEN SHE, a serious adverse event occurred in 34 of 758 participants (4.5%) given the nonavalent HPV vaccine and 5.2% of those given the meningococcal vaccine.",
    notes: {
      intervention: "The result reports the nonavalent, bivalent and meningococcal vaccine groups separately. The claim reads the nonavalent group.",
      regimen: "The serious adverse event table covers all three vaccine groups.",
    },
    limit: "Investigators judged serious events unrelated to vaccination. The trial had limited power for rare harms.",
  },
  {
    slice: "gynae-endometrial-cervical", anchor: "p61-ke-bi-ve", id: "ossafe-ken-she-bivalent-serious", kind: "safety", endpoint: ae,
    result: "p61-ke-sae-any", inference: "rate-description",
    statement: "In KEN SHE, a serious adverse event occurred in 39 of 760 participants (5.1%) given the bivalent HPV vaccine and 5.2% of those given the meningococcal vaccine.",
    notes: {
      intervention: "The result reports the nonavalent, bivalent and meningococcal vaccine groups separately. The claim reads the bivalent group.",
      regimen: "The serious adverse event table covers all three vaccine groups.",
    },
    limit: "Investigators judged serious events unrelated to vaccination. The trial had limited power for rare harms.",
  },
  {
    slice: "hnscc-treatment", anchor: "p14-gu-xq-sham-claim", id: "ossafe-acupuncture-related-events", kind: "safety", endpoint: ae,
    result: "p14-gu-xq-ae", inference: "single-arm",
    statement: "Across both centres, investigators attributed 1 adverse event to acupuncture: pain at an ear needling site at Fudan.",
    notes: {
      intervention: "The article reports events attributed to acupuncture without an arm assignment for the event.",
      comparator: "The article gives no adverse event rate for the sham or standard care groups.",
    },
    limit: "The article gives neither an arm assignment for this event nor a treated denominator, so it supports no risk estimate and no comparison with sham acupuncture.",
  },
  {
    slice: "colon-adjuvant", anchor: "report-idea-duration-dfs-interaction", id: "ossafe-idea-shorter-course-neurotoxicity", kind: "safety", endpoint: ae,
    result: "idea-neurotoxicity-grade2-2020", inference: "rate-description",
    statement: "In IDEA, neurotoxicity of grade 2 or worse during treatment and the month after affected 752 of 4,696 patients assigned the shorter course of chemotherapy and 2,063 of 4,637 assigned the longer course.",
    notes: {
      intervention: "IDEA assigned 3 months of oxaliplatin-based chemotherapy as the shorter course.",
      comparator: "IDEA assigned 6 months of oxaliplatin-based chemotherapy as the longer course.",
    },
    limit: "The count covers treatment and the following month among patients with neurotoxicity data. It does not show how many still had nerve damage later.",
  },
  {
    slice: "indolent-mantle-lymphoma", anchor: "iml-augment-mzl-os-2y", id: "ossafe-augment-mzl-grade34", kind: "safety", endpoint: ae,
    result: "iml-augment-grade34", inference: "rate-description",
    statement: "AUGMENT reported side effects for marginal zone and follicular lymphoma together: grade 3 or 4 adverse events affected 69% with lenalidomide and rituximab and 32% with placebo and rituximab.",
    notes: {
      cancer: "Safety results combine follicular and marginal zone lymphoma.",
    },
    limit: "The rates pool both lymphomas and cannot give a marginal zone lymphoma rate alone.",
  },
  {
    slice: "rectal-neoadjuvant", anchor: "report-rapido-followup-os", id: "ossafe-rapido-strategy-diarrhoea", kind: "safety", endpoint: ae,
    result: "rapido-diarrhoea", inference: "rate-description",
    statement: "During preoperative treatment in RAPIDO, diarrhoea of grade 3 or worse affected 81 of 460 patients given short-course radiation then chemotherapy and 41 of 441 given long-course chemoradiotherapy.",
    notes: {
      intervention: "The same RAPIDO arm, named by its chemotherapy: short-course radiation, then CAPOX or FOLFOX before surgery.",
      comparator: "The same control arm, named by its drug: long-course chemoradiotherapy with capecitabine.",
    },
    limit: "This counts one side effect before surgery. It does not cover surgical complications or harms after surgery.",
  },
  {
    slice: "ovarian-recurrent", anchor: "report-icon-relapse-os", id: "ossafe-icon6-late-fatigue", kind: "safety", endpoint: ae,
    result: "p77-i-fatigue", inference: "rate-description",
    statement: "Among ICON6 patients still on trial drug after a year, grade 3 fatigue affected 6 of 42 (14%) given cediranib during and after chemotherapy and 1 of 22 (5%) given placebo.",
    notes: {
      cancer: "ICON6 enrolled platinum-sensitive relapsed ovarian cancer, the setting this claim's group describes.",
      subgroup: "Only patients still taking trial drug after a year contributed. Earlier toxicity could have selected who remained in each group.",
      confounded: "Only patients still taking trial drug after a year contributed. Earlier toxicity could have selected who remained in each group.",
    },
    limit: "Only patients still taking trial drug after a year contributed. Earlier toxicity could have selected who remained in each group.",
  },
  {
    slice: "pancreatic-first", anchor: "report-telomerase-vaccine-os", id: "ossafe-telovac-sequential-neutropenia", kind: "safety", endpoint: ae,
    result: "telomerase-vaccine-ae", inference: "rate-description",
    statement: "In TeloVac, grade 3 or 4 neutropenia affected 17% of patients given sequential chemoimmunotherapy and 19% given gemcitabine and capecitabine alone.",
    notes: {
      intervention: "The result reports all three arms. The claim reads the sequential arm against chemotherapy alone.",
    },
    limit: "The rates cannot distinguish effects of the vaccine from effects of chemotherapy, and they describe one side effect.",
  },
  {
    slice: "prostate-localised", anchor: "p159-plco-mortality-7-claim", id: "ossafe-plco-workup-complications", kind: "safety", endpoint: ae,
    result: "p159-plco-complications", inference: "single-arm",
    statement: "In the screening arm of PLCO, medical complications followed 68 of every 10,000 diagnostic evaluations done after a positive screening test.",
    notes: {
      intervention: "The complications followed diagnostic evaluation after a positive screen, the step through which screening leads to harm, not the screening tests themselves.",
      comparator: "The report gives no complication rate for the usual-care arm.",
      regimen: "The figure describes diagnostic evaluations in the screening arm, not the randomised comparison.",
    },
    limit: "There was no control rate for this analysis. The report does not grade these complications or establish the excess risk over usual care.",
  },
  {
    slice: "breast-survivorship", anchor: "p60-poly-fixed", id: "ossafe-taxane-added-early-deaths", kind: "safety", endpoint: ae,
    result: "p60-poly-early", inference: "systematic-review",
    statement: "Across the review's taxane comparisons, first-year deaths without recurrence before age 70 numbered 59 among 19477 women given a taxane and 40 among 19386 controls.",
    notes: {
      subgroup: "The counts are restricted to women under 70, and some trials did not report causes of death.",
      intervention: "The counts pool every taxane comparison in the review. Adding a taxane to a fixed regimen is one part of that pool.",
      comparator: "The pooled controls received the same or more non-taxane chemotherapy, not only a fixed background regimen.",
      regimen: "The result covers the wider set of taxane comparisons, not this design alone.",
    },
    limit: "Some trials did not report causes of death and lengths of follow-up differed. These counts pool every taxane comparison and cannot establish the risk of adding a taxane to a fixed regimen.",
  },
  {
    slice: "ovarian-recurrent", anchor: "p179-claim-oct-combo", id: "ossafe-octova-combination-anaemia", kind: "safety", endpoint: ae,
    result: "octova-ae", inference: "rate-description",
    statement: "OCTOVA reported that 4% of anaemia events were grade 3 with olaparib plus cediranib and 16% with olaparib alone.",
    notes: {
      intervention: "The result names olaparib alone first. The claim reads the same two OCTOVA arms from the side of the combination.",
      comparator: "The same two OCTOVA arms, in the opposite order.",
    },
    limit: "The report describes events, so the percentages should not be read as individual risks. It names one side effect.",
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-same", id: "ossafe-ebctcg-two-weekly-other-death", kind: "safety", endpoint: ae,
    result: "p61-eb-other-death", inference: "systematic-review",
    statement: "Across all dose-intense schedules in the review together, the rate ratio for death without recurrence was 0.88 (95% CI 0.78 to 0.99) against standard schedules.",
    notes: ebctcgPooled("Two-weekly chemotherapy with the same drugs and doses", "three-weekly chemotherapy"), limit: EBCTCG_SAFETY,
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-extra-dense", id: "ossafe-ebctcg-extra-dense-other-death", kind: "safety", endpoint: ae,
    result: "p61-eb-other-death", inference: "systematic-review",
    statement: "Pooling every dose-intense schedule in the review, the rate ratio for death without recurrence was 0.88 (95% CI 0.78 to 0.99) against standard schedules.",
    notes: ebctcgPooled("Dose-dense chemotherapy with higher doses or extra drugs"), limit: EBCTCG_SAFETY,
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-sequential", id: "ossafe-ebctcg-sequential-other-death", kind: "safety", endpoint: ae,
    result: "p61-eb-other-death", inference: "systematic-review",
    statement: "Pooling sequential and dose-dense schedules in the review, the rate ratio for death without recurrence was 0.88 (95% CI 0.78 to 0.99) against standard schedules.",
    notes: ebctcgPooled("Sequential anthracycline and taxane", "the same drugs given together"), limit: EBCTCG_SAFETY,
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-combined", id: "ossafe-ebctcg-dense-sequential-other-death", kind: "safety", endpoint: ae,
    result: "p61-eb-other-death", inference: "systematic-review",
    statement: "Across the review's dose-intense trials as one group, the rate ratio for death without recurrence was 0.88 (95% CI 0.78 to 0.99) against standard schedules.",
    notes: ebctcgPooled("Dose-dense sequential chemotherapy"), limit: EBCTCG_SAFETY,
  },

  // ---- Overall survival ------------------------------------------------------------------------------------------
  {
    slice: "indolent-mantle-lymphoma", anchor: "iml-augment-mzl-os-2y", id: "ossafe-augment-mzl-os-hr", kind: "effect", endpoint: os,
    result: "iml-augment-mzl-os-early", inference: "randomized-subgroup",
    statement: "In the marginal zone lymphoma subgroup of AUGMENT, the hazard ratio for death with lenalidomide and rituximab versus placebo and rituximab was 2.89 (95% CI 0.56 to 14.92), which shows neither benefit nor harm.",
    notes: {
      immature: "Survival was still maturing and the study lacked power for this outcome.",
      subgroup: "The report describes prespecification for progression-free survival only.",
      imprecise: "Few deaths had occurred, so the interval runs from a large benefit to a large harm.",
    },
    limit: "The small number of deaths leaves a wide interval. The early estimate cannot establish a difference between the lymphoma subgroups without an interaction test.",
  },
  {
    slice: "rectal-neoadjuvant", anchor: "rectal-rapido-failure", id: "ossafe-rapido-regimen-os", kind: "effect", endpoint: os,
    result: "rapido-followup-os", inference: "randomized-comparison",
    statement: "In RAPIDO, the hazard ratio for death with short-course radiation then chemotherapy versus long-course chemoradiotherapy was 0.91 (95% CI 0.70 to 1.19), with no clear survival difference.",
    notes: {
      imprecise: "The confidence interval includes no difference.",
      clinicalStage: RAPIDO_ENTRY, rectalRapidoRisk: RAPIDO_ENTRY, performanceStatus: RAPIDO_ENTRY, treatmentFitness: RAPIDO_ENTRY,
      intervention: "The same RAPIDO arm, named as a strategy: short-course radiation then chemotherapy before surgery.",
      comparator: "The same control arm, named as a strategy: long-course chemoradiotherapy.",
      regimen: "The result compares the trial's two arms as randomised, which is the comparison the claim names.",
    },
    limit: "The interval allows for benefit or harm. This comparison does not establish equivalence.",
  },
  {
    slice: "bone-sarcoma", anchor: "bone-sarcoma-mapie-os-maturity", id: "ossafe-euramos-mapie-os-hr", kind: "effect", endpoint: os,
    result: "bone-sarcoma-mapie-os-hr", inference: "randomized-comparison",
    statement: "After a poor response to preoperative chemotherapy, the early hazard ratio for death with MAPIE versus MAP was 0.97 (95% CI 0.73 to 1.29), with no survival advantage shown.",
    notes: {
      immature: "The authors released the data before reaching the planned number of deaths.",
      imprecise: "The confidence interval includes both benefit and harm.",
    },
    limit: "The early survival data leave open both a benefit and a harm from adding ifosfamide and etoposide.",
  },
  {
    slice: "tnbc-residual", anchor: "platinum-not-better-than-capecitabine-basal", id: "ossafe-ea1131-basal-os-hr", kind: "effect", endpoint: os,
    result: "ea1131-os-hr-basal", inference: "randomized-comparison",
    statement: "In EA1131, the hazard ratio for death with platinum versus capecitabine in basal-subtype residual disease was 1.13 (95% CI 0.71 to 1.79), with no survival advantage for platinum.",
    notes: {
      imprecise: "The interval is wide in both directions; the trial does not show platinum is worse, only that it is not better.",
      immature: "The trial stopped for futility at an interim analysis after a median follow-up of 20 months.",
    },
    limit: "The trial stopped early for futility on its primary endpoint. The survival interval allows for benefit or harm and does not establish equivalence.",
  },
  {
    slice: "hodgkin-lymphoma", anchor: "chl-hd10-regimens", id: "ossafe-hd10-regimen-os", kind: "effect", endpoint: os,
    result: "chl-hd10-os", inference: "randomized-comparison",
    statement: "In HD10, overall survival did not differ significantly between two and four cycles of ABVD (P = 0.61).",
    notes: {
      intervention: "The test compares two with four cycles of ABVD across both radiation doses, not the two combined regimens.",
      comparator: "The test compares chemotherapy durations across both radiation doses.",
    },
    limit: "The test compares chemotherapy durations across both radiation doses. The abstract gives no hazard ratio or interval, so it cannot show how large a difference the trial could exclude.",
  },
  {
    slice: "indolent-mantle-lymphoma", anchor: "iml-triangle-a-i", id: "ossafe-triangle-transplant-os", kind: "effect", endpoint: os,
    result: "iml-triangle-i-a-os", inference: "randomized-comparison",
    statement: "TRIANGLE did not show longer survival with immunochemotherapy and transplant: the hazard ratio for death with the ibrutinib-containing regimen without transplant, against transplant, was 0.57 (95% CI 0.36 to 0.90).",
    notes: {
      intervention: "The result takes the ibrutinib regimen without transplant as the treated group. The claim reads the same two arms from the transplant side.",
      comparator: "The same two TRIANGLE arms, in the opposite order.",
    },
    limit: "Overall survival was a secondary endpoint. The comparison of these two arms cannot separate the effect of adding ibrutinib from the effect of omitting transplant.",
  },
  {
    slice: "neuroblastoma-treatment", anchor: "p170-nbl-os-claim", id: "ossafe-anbl0032-os-test", kind: "effect", endpoint: os,
    result: "p170-nbl-os", inference: "randomized-comparison",
    statement: "In ANBL0032, estimated survival at 2 years was 86% with immunotherapy plus isotretinoin and 75% with isotretinoin alone, a difference the trial tested without adjusting for interim analyses (P = 0.02).",
    limit: "Randomisation stopped early for event-free survival. The authors did not adjust the overall survival test for interim analyses. Follow-up describes survivors without a study event.",
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-dense-recurrence", id: "ossafe-ebctcg-dense-death-ten", kind: "effect", endpoint: os,
    result: "p61-eb-death-ten", inference: "systematic-review",
    statement: "Across all dose-intense schedules in the review together, the ten-year risk of death from any cause was 22.1% with dose-intense chemotherapy and 24.8% with standard schedules.",
    notes: ebctcgPooled("Dose-dense chemotherapy"), limit: EBCTCG_OS,
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-extra-dense", id: "ossafe-ebctcg-extra-dense-death-ten", kind: "effect", endpoint: os,
    result: "p61-eb-death-ten", inference: "systematic-review",
    statement: "Pooling every dose-intense schedule in the review, the ten-year risk of death from any cause was 22.1% with dose-intense chemotherapy and 24.8% with standard schedules.",
    notes: ebctcgPooled("Dose-dense chemotherapy with higher doses or extra drugs"), limit: EBCTCG_OS,
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-sequential", id: "ossafe-ebctcg-sequential-death-ten", kind: "effect", endpoint: os,
    result: "p61-eb-death-ten", inference: "systematic-review",
    statement: "Pooling sequential and dose-dense schedules in the review, the ten-year risk of death from any cause was 22.1% with dose-intense chemotherapy and 24.8% with standard schedules.",
    notes: ebctcgPooled("Sequential anthracycline and taxane", "the same drugs given together"), limit: EBCTCG_OS,
  },
  {
    slice: "breast-survivorship", anchor: "p61-eb-combined", id: "ossafe-ebctcg-dense-sequential-death-ten", kind: "effect", endpoint: os,
    result: "p61-eb-death-ten", inference: "systematic-review",
    statement: "Across the review's dose-intense trials as one group, the ten-year risk of death from any cause was 22.1% with dose-intense chemotherapy and 24.8% with standard schedules.",
    notes: ebctcgPooled("Dose-dense sequential chemotherapy"), limit: EBCTCG_OS,
  },
];

/** The notes a pooled trial-level result needs wherever it is cited for one of its cancers. */
const POOLED_NOTES: Record<string, Record<string, string>> = {
  "ossafe-curb-lung-adverse-events": { cancer: CURB_POOLED },
  "ossafe-curb-breast-adverse-events": { cancer: CURB_POOLED },
  "ossafe-dpt02-endometrial-severe": { cancer: DPT02_POOLED, phase: DPT02_LINE },
  "ossafe-dpt02-cervical-severe": { cancer: DPT02_POOLED, phase: DPT02_LINE },
};

type SliceTarget = { claims: readonly { id: string }[]; bindings: readonly unknown[]; defeaters: readonly unknown[]; cohorts: readonly unknown[] };

const placed = new Set<string>();

/** Appends the fills whose anchor claim the slice holds. Call once per slice, after every pool has been appended. */
export function appendOsSafetyClosure(name: string, slice: SliceTarget) {
  const add: SliceAddition = { claims: [], defeaters: [], bindings: [], cohorts: [] };
  for (const b of binds.filter(x => x.slice === name)) {
    const like = (slice.bindings as ResultBindingInput[]).find(x => x.result === b.like);
    if (!like) throw new Error(`OS and safety closure: ${name} has no binding ${b.like} to bind ${b.result} like`);
    add.bindings.push({ ...like, result: b.result, endpoint: b.endpoint });
  }
  for (const f of fills.filter(x => x.slice === name)) {
    const anchor = (slice.claims as ClaimInput[]).find(c => c.id === f.anchor);
    if (!anchor) throw new Error(`OS and safety closure: ${name} has no claim ${f.anchor} to anchor ${f.id}`);
    add.claims.push({
      id: f.id, statement: f.statement, kind: f.kind, situation: anchor.situation,
      intervention: anchor.intervention, comparator: anchor.comparator, ...(anchor.regimen ? { regimen: anchor.regimen } : {}),
      outcome: { endpoint: f.endpoint },
      evidence: [{ result: f.result, direction: "supports", inference: f.inference, applicability: { ...POOLED_NOTES[f.id], ...f.notes } }],
    });
    add.defeaters.push({ id: `${f.id}-limit`, target: { claim: f.id }, basis: { result: f.result }, kind: "undercutting", status: "residual", statement: f.limit });
    placed.add(f.id);
  }
  Object.assign(slice, {
    bindings: [...slice.bindings, ...add.bindings],
    claims: [...slice.claims, ...add.claims],
    defeaters: [...slice.defeaters, ...add.defeaters],
  });
}

/** Fails the build when a fill named a slice that was never appended, so no fill is silently dropped. */
export function assertOsSafetyClosurePlaced() {
  const missing = fills.filter(f => !placed.has(f.id)).map(f => `${f.id} (${f.slice})`);
  if (missing.length) throw new Error(`OS and safety closure: no slice took ${missing.join(", ")}`);
}
