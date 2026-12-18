import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import batch from "../paper-results-fulltext-pool181-thoracic-2026-12.json";
import { arms as stageIII } from "./nsclc-stage3/bindings";
import { concurrent } from "./nsclc-stage3/situations";
import { arms as sclc } from "./sclc-treatment/bindings";
import { secondFit } from "./sclc-treatment/situations";

// NCBI PMC efetch JATS, SHA-256 before parsing.
// PMC5082599  27d13264f5d535ffcd4add8dfda21852fc7c11fafd4563709cb06c11d2ac6968
// PMC9015199  73efbe7fcd55cc9c438188ec48425bf844bc945e6926622571fb17644fc22238
// PMC9124711  af668cf5dc545d401b914b8c5296fabe39886d38da10cc04bec524775d6e6fbe
// PMC13718749 7cda0ce8d5626bc1e0903323ed465711238a396ebdd28a57dd25739dd750d7b0

// QUARTZ and PACIFIC already have anonymous rows for four estimates. Upgrade
// them in place. DeLLphi-304 already cites its updated median and links it to
// the primary report. Keep that id and edge when adding the arm-specific CIs.
const updatedMedian = "sclc-dellphi304-update-os-median";
const originals: Record<string, string> = {
  "p181-quartz-qaly": "Quality-adjusted life days",
  "p181-quartz-median": "Overall survival",
  "p181-quartz-drowsy": "Moderate or severe drowsiness",
  "p181-pacific-deaths": "Deaths from any cause by data cutoff",
  [updatedMedian]: "Overall survival",
};

type Existing = {
  id?: string; kind: string; endpoint?: string; cohort?: string; analysisSet?: string;
  timeOrigin?: string; subgroup?: unknown; supersedes?: string;
};

export function registerPool181(byPmid: Record<string, unknown[]>, supplement: typeof batch) {
  // NCT02125461 defines OS and PFS from randomisation. The prognostic
  // models use the ITT population. Leave subgroup membership, response
  // duration and retreatment separate from the whole-trial estimates.
  const pacific = byPmid["35108059"] as Existing[];
  for (const [index, r] of pacific.entries()) {
    if (r.analysisSet !== "intention-to-treat" || r.id) continue;
    if (r.endpoint !== "Overall survival" && r.endpoint !== "Progression-free survival") continue;
    pacific[index] = {
      ...r, timeOrigin: r.timeOrigin ?? "randomization",
      ...(!r.subgroup && !r.cohort && { cohort: "wave9h-pacific-itt" }),
    };
  }

  for (const [pmid, rows] of Object.entries(supplement)) {
    const previous = (byPmid[pmid] ??= []) as Existing[];
    for (const row of rows) {
      const endpoint = originals[row.id];
      if (!endpoint) {
        previous.push(row);
        continue;
      }
      const id = row.id === updatedMedian ? row.id : undefined;
      const matches = previous.filter(r => r.id === id && r.kind === row.kind && r.endpoint === endpoint);
      if (matches.length !== 1 || matches[0].supersedes !== ("supersedes" in row ? row.supersedes : undefined)) {
        throw new Error("Check original estimate for " + row.id);
      }
      previous[previous.indexOf(matches[0])] = row;
    }
  }
}

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> & {
  slice: string;
  population: Situation;
};

const designs: Record<keyof typeof batch, Design> = {
  "27604504": {
    slice: "metastatic-nsclc", population: { cancer: "nsclc", phase: ["metastatic-first-line", "metastatic-later-line"] },
    intervention: [{ kind: "radiotherapy", id: "whole-brain-with-supportive-care" }],
    comparator: [{ kind: "strategy", id: "supportive-care" }], comparatorKind: "active",
  },
  "35108059": { slice: "nsclc-stage3", population: concurrent, ...stageIII.pacific, comparatorKind: "placebo" },
  "35706488": {
    slice: "pleural-mesothelioma",
    population: { cancer: "pleural-mesothelioma", mesoSetting: ["progressing-after-platinum"], performanceStatus: ["0-1"] },
    intervention: ["vinorelbine", { kind: "strategy", id: "active-symptom-control" }],
    comparator: [{ kind: "strategy", id: "active-symptom-control" }], comparatorKind: "active",
  },
  "42933636": { slice: "sclc-treatment", population: secondFit, ...sclc.dellphi304, comparatorKind: "active" },
};

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const additions: Record<string, SliceAddition> = {
  "metastatic-nsclc": addition([
    { id: "p181-quartz-drowsy", trial: "quartz", containedIn: "quartz-brain-cohort", description: "QUARTZ respondents with drowsiness data at four weeks." },
    { id: "p181-quartz-steroid", trial: "quartz", containedIn: "quartz-brain-cohort", description: "QUARTZ participants assessed for time off dexamethasone." },
    { id: "p181-quartz-later", trial: "quartz", containedIn: "quartz-brain-cohort", description: "QUARTZ participants with subsequent treatment information." },
  ]),
  "nsclc-stage3": addition([]),
  "pleural-mesothelioma": addition([
    { id: "p181-vim", n: 154, description: "VIM (NCT02139904) participants randomised after progression on platinum chemotherapy." },
    { id: "p181-vim-safe", containedIn: "p181-vim", description: "VIM per-protocol toxicity population with 96 patients on vinorelbine and 51 on symptom control alone." },
  ]),
  "sclc-treatment": addition([]),
};

const os = "overall-survival";
const pfs = "progression-free-survival";
const ae = "adverse-event";
const received = "treatment-received";
const readings: Record<string, [Endpoint, string, string]> = {
  "p181-pac-fatal": [ae,
    "At the original PACIFIC survival analysis in unresectable stage III lung cancer after chemoradiotherapy, fatal adverse events occurred in 4.4% with durvalumab and 6.4% with placebo.",
    "This includes deaths from adverse events regardless of attribution. Later cause-of-death summaries use a different cutoff."],
  "p181-del-os12": [os,
    "In DeLLphi-304 for previously treated small cell lung cancer, estimated survival at 12 months was 55.9% with tarlatamab and 39.0% with chemotherapy among 509 randomised participants.",
    "These estimates at one time point come from the same patients as the longer follow-up estimates."],
  "p181-del-pfs12": [pfs,
    "In DeLLphi-304 for previously treated small cell lung cancer, estimated progression-free survival at 12 months was 20.6% with tarlatamab and 5.9% with chemotherapy among 509 randomised participants.",
    "Investigators knew the assigned treatment when assessing progression."],
  "p181-quartz-qaly": ["quality-of-life",
    "In QUARTZ, the estimated difference in mean quality-adjusted survival for supportive care alone versus adding whole-brain radiotherapy was −4.7 days (90% CI −12.7 to 3.3).",
    "The interval extends beyond the one-week margin for loss of quality-adjusted survival. The trial could not establish non-inferiority."],
  "p181-quartz-median": [os,
    "Median survival was 9.2 weeks with whole-brain radiotherapy plus supportive care and 8.5 weeks with supportive care alone.",
    "The authors estimated the medians with an adjusted survival model. The overall survival test did not establish a difference."],
  "p181-quartz-deaths": [os,
    "By analysis, 267 of 269 patients assigned radiotherapy and all 269 assigned supportive care alone had died.",
    "The counts ignore when deaths occurred. They cannot establish whether either strategy extended survival."],
  "p181-quartz-kps": [os,
    "QUARTZ found no clear evidence that performance status changed the survival effect of radiotherapy (p = 0.0964).",
    "The investigators tested several exploratory interactions. Small subgroups leave room for clinically important differences."],
  "p181-quartz-status": [os,
    "QUARTZ found no clear evidence that control of the primary lung cancer changed the survival effect of radiotherapy (p = 0.0941).",
    "The analysis cannot identify which patients should receive radiotherapy based on the status of their lung cancer."],
  "p181-quartz-drowsy": [ae,
    "Moderate or severe drowsiness affected 67 of 159 respondents assigned radiotherapy and 39 of 139 assigned supportive care alone.",
    "Only patients who provided symptom data contributed. Respondents may differ between arms and the investigators tested multiple symptoms."],
  "p181-quartz-steroid": [received,
    "By 8 weeks, 30 of 245 people assigned radiotherapy and 24 of 233 assigned supportive care alone had spent time off dexamethasone.",
    "Some time off steroids does not imply lasting freedom from steroids. The investigators had incomplete treatment data."],
  "p181-quartz-later-rt": [received,
    "Additional radiotherapy was reported in 27 of 259 people assigned whole-brain radiotherapy and 55 of 246 assigned supportive care alone.",
    "The most common target was the chest. These counts cannot tell us how many people needed further treatment of brain metastases."],

  "p181-pacific-deaths": [os,
    "At the updated PACIFIC analysis, 264 of 476 people assigned durvalumab and 155 of 237 assigned placebo had died.",
    "These counts cover the entire follow-up period. They differ from survival estimates at a fixed time, which account for censoring."],
  "p181-pacific-subgroups": [os,
    "The authors reported that overall survival favoured durvalumab over placebo across the prespecified subgroups.",
    "The trial could not establish equal effects across subgroups. The separate analysis below one percent PD-L1 staining was post hoc."],
  "p181-pacific-lesions": ["clinical-progression",
    "Central review detected new lesions in 24.2% assigned durvalumab and 33.3% assigned placebo.",
    "New lesions are one way cancer can progress. Brain imaging was discretionary and could miss some lesions."],
  "p181-pacific-completion": [received,
    "In PACIFIC, 49.0% assigned durvalumab and 34.7% assigned placebo completed 12 months of treatment.",
    "Disease progression and adverse events both led to stopping. Completion rates alone cannot establish tolerability."],
  "p181-pacific-first": [received,
    "The hazard ratio for starting the first subsequent therapy or dying was 0.65 with durvalumab versus placebo.",
    "This exploratory comparison includes death. Decisions about subsequent therapy depend on fitness and access as well as progression."],
  "p181-pacific-second": [received,
    "The hazard ratio for starting the second subsequent therapy or dying was 0.65 with durvalumab versus placebo.",
    "This exploratory composite includes death. It cannot isolate the effects of the intervening treatment."],
  "p181-pacific-severe": [ae,
    "At the original survival analysis, 30.5% receiving durvalumab and 26.1% receiving placebo had a maximum adverse event grade of 3 or 4.",
    "The investigators counted events regardless of cause and did not update safety at the five-year analysis."],
  "p181-pacific-stop": ["treatment-discontinuation",
    "At the original survival analysis, 15.4% receiving durvalumab and 9.8% receiving placebo stopped because of adverse events.",
    "The discussion reports the original safety analysis in treated patients. The updated results give a slightly different placebo percentage among all randomised participants."],

  "p181-vim-pfs": [pfs,
    "In VIM, adding oral vinorelbine to active symptom control reduced the hazard of progression or death (hazard ratio 0.60).",
    "This open-label screening trial used a one-sided 80% upper confidence bound. The body gives a more precise p-value than the abstract. The discussion reports no central review."],
  "p181-vim-adjusted": [pfs,
    "After adjustment for the randomisation factors, the hazard ratio for progression or death with added vinorelbine was 0.6.",
    "The adjusted and unadjusted estimates use the same patients. The upper confidence bound is one-sided."],
  "p181-vim-median": [pfs,
    "Median progression-free survival was 4.2 months with added vinorelbine and 2.8 months with symptom control alone.",
    "The interquartile ranges describe variation in progression-free survival. They do not measure uncertainty around the medians."],
  "p181-vim-os": [os,
    "Median overall survival was 9.3 months with added vinorelbine and 9.1 months with symptom control alone.",
    "VIM was designed around progression. It did not show a survival difference and gives no confidence intervals for these medians in the text."],
  "p181-vim-response": ["objective-response",
    "In VIM, 3 of 98 patients assigned vinorelbine and 1 of 56 assigned symptom control alone had a partial response.",
    "Few tumours shrank. The open-label assessments lacked central review, which makes small differences difficult to interpret."],
  "p181-vim-strata": [pfs,
    "The VIM authors described a pattern favouring vinorelbine for progression-free survival across baseline subgroups.",
    "The prose gives no interaction test. Small numbers with non-epithelioid disease limit comparisons by histology."],
  "p181-vim-neutropenia": [ae,
    "Severe neutropenia occurred in 12 of 96 people assessed on vinorelbine and 0 of 51 on symptom control alone.",
    "The analysis excluded people without toxicity data, including five in the control arm. Missing reports may affect the comparison."],
  "p181-vim-dyspnoea": [ae,
    "Severe breathlessness occurred in 6 of 96 people assessed on vinorelbine and 0 of 51 on symptom control alone.",
    "The per-protocol analysis excludes some randomised patients. The disease itself can cause breathlessness."],

  "p181-dellphi-os": [os,
    "At extended follow-up, the hazard ratio for death with tarlatamab versus chemotherapy was 0.62.",
    "This update follows the original participants and reports no new p-value. Some people assigned chemotherapy later received tarlatamab."],
  "p181-dellphi-deaths": [os,
    "By the extended analysis, 176 of 254 patients assigned tarlatamab and 212 of 255 assigned chemotherapy had died.",
    "Follow-up differed by arm. The counts do not account for censoring or describe survival at a common time."],
  "p181-dellphi-pfs": [pfs,
    "The hazard ratio for progression or death was 0.69 with tarlatamab versus chemotherapy.",
    "Investigators knew the assigned treatment when assessing progression. This estimate comes from the same trial at longer follow-up."],
  "p181-dellphi-pfs-median": [pfs,
    "Median progression-free survival was 4.2 months with tarlatamab and 3.2 months with chemotherapy.",
    "The median describes the midpoint of the survival curve. It leaves out how long disease control lasted among people who remained progression-free."],
  "p181-dellphi-pfs-landmark": [pfs,
    "At 24 months, estimated progression-free survival was 14.2% with tarlatamab and 2.3% with chemotherapy.",
    "The landmark exceeds median follow-up for progression in both arms. Few participants may still contribute to the estimate."],
  "p181-dellphi-response": ["objective-response",
    "Investigators recorded a response in 90 of 254 people assigned tarlatamab and 52 of 255 assigned chemotherapy.",
    "The trial was open label. Response alone gives no measure of how long shrinkage lasted."],
  "p181-dellphi-subgroups": [os,
    "The authors described generally consistent results across prespecified subgroups, including patients with brain metastases.",
    "The statement gives no interaction test. Patients with brain metastases needed stable, asymptomatic disease in the brain."],
  "p181-dellphi-severe": [ae,
    "Severe events during treatment affected 59.9% on tarlatamab and 80.7% on chemotherapy.",
    "Treatment lasted longer with tarlatamab. Events arising during treatment can also reflect the disease."],
  "p181-dellphi-taste": [ae,
    "Treatment-related taste changes affected 60 of 252 patients on tarlatamab and 3 of 244 on chemotherapy.",
    "These counts capture reported taste changes. They do not measure how much those changes affected eating."],
};

// NCT05740566 and NCT02125461 define both survival clocks from randomisation.
// Each comparison has two arms. The descriptions of subgroup consistency
// are the authors' interpretations, distinct from QUARTZ interaction tests.
for (const pmid of Object.keys(batch) as (keyof typeof batch)[]) {
  const { slice, population, comparatorKind, ...contrast } = designs[pmid];
  const extra = additions[slice];
  for (const row of batch[pmid]) {
    const result = row.id;
    if (result === updatedMedian) {
      extra.defeaters.push({
        id: "p181-dellphi-median-limit", target: { claim: "sclc-dellphi304-os" }, basis: { result },
        kind: "undercutting", status: "residual",
        statement: "The updated medians come from the same participants as the original report. Follow-up differed by treatment arm.",
      });
      continue;
    }
    const [endpoint, statement, limit] = readings[result];
    const id = result + "-claim";
    const safety = row.endpointType === "safety";
    const rate = ["observed-proportion", "reported-percentage", "landmark-rate"].includes(row.kind);
    const modifier = row.kind === "interaction-test" || row.kind === "effect-modification-claim";
    const applicability: Record<string, string> = {};
    if ("analysis" in row && row.analysis === "exploratory") applicability.analysis = limit;
    extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
    extra.claims.push({
      id, statement, situation: population, ...contrast, kind: safety ? "safety" : rate ? "rate" : "effect",
      outcome: { endpoint, timeOrigin: "timeOrigin" in row ? "randomization" : undefined },
      evidence: [{
        result, direction: "supports", applicability,
        inference: safety ? "observational-comparison" : rate ? "rate-description"
          : modifier ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    extra.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit,
    });
  }
}

export function appendPool181(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
