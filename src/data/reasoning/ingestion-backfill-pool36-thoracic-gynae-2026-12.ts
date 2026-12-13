import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms as stageArms } from "./nsclc-stage3/bindings";
import { planning } from "./nsclc-stage3/situations";
import { arms as smallCellArms } from "./sclc-treatment/bindings";
import { first } from "./sclc-treatment/situations";

function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator">;
type Line = NonNullable<ClaimInput["evidence"]>[number];
type Clock = NonNullable<ClaimInput["outcome"]>["timeOrigin"];
const orr = "objective-response", cr = "complete-response", os = "overall-survival", pfs = "progression-free-survival";
const ae = "adverse-event", stop = "treatment-discontinuation", care = "treatment-received";

function report(data: SliceAddition, prefix: string, situation: Situation, arms: Contrast,
  comparatorKind: ResultBindingInput["comparatorKind"], inference: Line["inference"], clock?: Clock) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string, notes: ("analysis" | "subgroup" | "immature")[] = []) => {
    const result = prefix + key;
    const id = result + "-claim";
    const applicability = Object.fromEntries(notes.map(note => [note, limit]));
    data.bindings.push({ result, population: situation, endpoint, ...arms, comparatorKind });
    data.claims.push({
      id, statement, situation, ...arms,
      kind: endpoint === ae || endpoint === stop ? "safety" : inference === "randomized-comparison" ? "effect" : "rate",
      outcome: { endpoint, timeOrigin: endpoint === os || endpoint === pfs ? clock : undefined },
      evidence: [{ result, inference, direction: "supports", applicability }],
    });
    data.defeaters.push({
      id: result + "-limit", kind: "undercutting", status: "residual", target: { claim: id },
      basis: { result }, statement: limit,
    });
    if (inference === "single-arm") {
      data.defeaters.push({
        id: result + "-no-control", kind: "undercutting", status: "open", target: { claim: id },
        basis: { result }, statement: "There was no control group. The study cannot show how these patients would have fared with another treatment.",
      });
    }
  };
}

// KEYNOTE-158 pooled the MSI-H/dMMR endometrial cases in cohorts D and K.
// The two prior-treatment partitions describe overlapping sets of patients.
const gyn = slice([
  { id: "p36-k-treated", trial: "keynote-158", n: 90, description: "All treated patients with advanced MSI-H/dMMR endometrial cancer" },
  { id: "p36-k-efficacy", trial: "keynote-158", containedIn: "p36-k-treated", n: 79, description: "Patients enrolled at least 26 weeks before the cutoff" },
  { id: "p36-k-less", trial: "keynote-158", containedIn: "p36-k-efficacy", n: 38, description: "Fewer than two previous lines of therapy" },
  { id: "p36-k-more", trial: "keynote-158", containedIn: "p36-k-efficacy", n: 41, description: "At least two previous lines of therapy" },
  { id: "p36-k-rt", trial: "keynote-158", containedIn: "p36-k-efficacy", n: 56, description: "Previous radiotherapy" },
  { id: "p36-k-no-rt", trial: "keynote-158", containedIn: "p36-k-efficacy", n: 23, description: "No previous radiotherapy" },
]);
const endo = report(gyn, "p36-k-", {
  cancer: "advanced-recurrent-endometrial-cancer", mismatchRepair: ["deficient"], phase: ["metastatic-later-line"], performanceStatus: ["0-1"],
}, { intervention: ["pembrolizumab"], comparator: [] }, "none", "single-arm", "start-of-treatment");
const entry = "Only patients enrolled at least 26 weeks before the cutoff entered the response analysis. The study required measurable disease and good performance status.";
const priorLines = "Patients differed in treatment history. Response rates in these small groups cannot establish whether moving pembrolizumab earlier improves response.";
const priorRadiation = "The study did not assign previous radiotherapy. Other differences between the groups could explain the observed response rates.";
const scans = "Scans were scheduled less often after the first year. The recorded progression date depends on when imaging detected a change.";
const survival = "Fewer than half the patients had died at the cutoff. Later survival estimates depend on follow-up of those still at risk.";
const attribution = "Investigators judged whether events were related to treatment. Events with an uncertain cause may be classified differently by other investigators.";
const stopping = "Stopping treatment captures only events that led to discontinuation. Other serious events could occur without permanent withdrawal.";
const immune = "The investigators counted immune-mediated events regardless of whether they attributed them to pembrolizumab.";
endo("orr", orr, "Central review found a response to pembrolizumab in 48% of the efficacy population.", entry);
endo("cr", cr, "Central review found a complete response in 11 of 79 patients receiving pembrolizumab.", entry);
endo("pr", orr, "Central review found a partial response in 27 of 79 patients receiving pembrolizumab.", entry);
endo("less", orr, "Among patients with fewer than two previous lines of treatment, 53% responded to pembrolizumab.", priorLines, ["subgroup"]);
endo("more", orr, "Among patients with at least two previous lines of treatment, 44% responded to pembrolizumab.", priorLines, ["subgroup"]);
endo("rt", orr, "Among patients with previous radiotherapy, 52% responded to pembrolizumab.", priorRadiation, ["subgroup"]);
endo("no-rt", orr, "Among patients with no previous radiotherapy, 39% responded to pembrolizumab.", priorRadiation, ["subgroup"]);
endo("pfs", pfs, "Median progression-free survival was 13.1 months from the first dose of pembrolizumab.", scans);
endo("pfs-1", pfs, "Estimated progression-free survival at 1 year after starting pembrolizumab was 51%.", scans);
endo("pfs-2", pfs, "Estimated progression-free survival at 2 years after starting pembrolizumab was 41%.", scans);
endo("pfs-3", pfs, "Estimated progression-free survival at 3 years after starting pembrolizumab was 37%.", scans);
endo("pfs-4", pfs, "Estimated progression-free survival at 4 years after starting pembrolizumab was 37%.", scans);
endo("os", os, "Median overall survival had yet to be reached at the analysis cutoff.", survival);
endo("os-1", os, "Estimated overall survival at 1 year after starting pembrolizumab was 69%.", survival);
endo("os-2", os, "Estimated overall survival at 2 years after starting pembrolizumab was 64%.", survival);
endo("os-3", os, "Estimated overall survival at 3 years after starting pembrolizumab was 60%.", survival);
endo("os-4", os, "Estimated overall survival at 4 years after starting pembrolizumab was 60%.", survival);
endo("related", ae, "Treatment-related adverse events were reported in 76% of patients receiving pembrolizumab.", attribution);
endo("severe", ae, "Grade 3 or 4 treatment-related adverse events were reported in 12% of patients receiving pembrolizumab.", attribution);
endo("stop", stop, "Discontinuation because of treatment-related adverse events was reported in 7% of patients receiving pembrolizumab.", stopping);
endo("immune", ae, "Immune-mediated adverse events or infusion reactions were reported in 28% of patients receiving pembrolizumab.", immune);
endo("immune-severe", ae, "Grade 3 or 4 immune-mediated adverse events were reported in 7% of patients receiving pembrolizumab.", immune);
endo("immune-stop", stop, "Discontinuation because of immune-mediated adverse events was reported in 2% of patients receiving pembrolizumab.", stopping);

// CHRYSALIS monotherapy after platinum is distinct from the combination cohort.
const lung = slice([
  { id: "p36-a-treated", trial: "chrysalis", n: 114, description: "Patients with EGFR exon 20 insertions given amivantamab at the recommended dose after platinum chemotherapy" },
  { id: "p36-a-efficacy", trial: "chrysalis", containedIn: "p36-a-treated", n: 81, description: "First patients meeting the assessment or early discontinuation, progression or death criteria" },
]);
const ami = report(lung, "p36-a-", {
  cancer: "nsclc", driverAlteration: ["egfr-exon20-insertion"], phase: ["metastatic-later-line"], performanceStatus: ["0-1"],
}, { intervention: ["amivantamab"], comparator: [] }, "none", "single-arm", "not-stated");
const selection = "The efficacy analysis covered the first eligible patients after platinum therapy. People with active or untreated brain metastases were excluded.";
const review = "The investigator and central reviewers assessed the same patients. Agreement between these readings cannot provide independent confirmation.";
const early = "Only 23 deaths had occurred and the upper confidence limit was unreached. The estimate may change with longer follow-up.";
const skin = "The rate combines all grades of symptoms and does not indicate how often they required treatment changes.";
const met = "These events were reported during treatment. Their frequency alone cannot establish the cause in an individual patient.";
const lungEvents = "The study grouped pneumonitis with other interstitial lung disease. The small number of reports limits precision.";
const infusion = "The first dose was split across two days with premedication. The patient rate cannot be read as the risk at each infusion.";
const allCauses = "The safety analysis included events from any cause, including complications of advanced cancer.";
const modification = "Rash accounted for many treatment changes. Decisions to reduce or stop the dose can vary with symptom management.";
ami("orr", orr, "Central review found that 40% of patients responded to amivantamab after platinum chemotherapy.", selection);
ami("local", orr, "Investigators reported a response to amivantamab in 36% of patients.", review);
ami("pfs", pfs, "Median progression-free survival by central review was 8.3 months with amivantamab.", selection);
ami("pfs-local", pfs, "Investigators estimated median progression-free survival at 8.3 months with amivantamab.", review);
ami("os", os, "The early estimate of median overall survival on amivantamab was 22.8 months.", early, ["immature"]);
ami("rash", ae, "Rash occurred in 86% of patients receiving amivantamab.", skin);
ami("nail", ae, "Inflammation around the nails occurred in 45% of patients receiving amivantamab.", skin);
ami("mouth", ae, "Stomatitis occurred in 21% of patients receiving amivantamab.", skin);
ami("itch", ae, "Itching occurred in 17% of patients receiving amivantamab.", skin);
ami("diarrhoea", ae, "Diarrhoea occurred in 12% of patients receiving amivantamab.", skin);
ami("albumin", ae, "Low blood albumin occurred in 27% of patients receiving amivantamab.", met);
ami("oedema", ae, "Peripheral oedema occurred in 18% of patients receiving amivantamab.", met);
ami("ild", ae, "Interstitial lung disease including pneumonitis occurred in 4% of patients receiving amivantamab.", lungEvents);
ami("infusion", ae, "An infusion-related reaction occurred in 66% of patients receiving amivantamab.", infusion);
ami("severe", ae, "An adverse event of grade 3 or higher occurred in 35% of patients receiving amivantamab.", allCauses);
ami("related", ae, "A treatment-related adverse event of grade 3 or higher occurred in 16% of patients receiving amivantamab.", attribution);
ami("serious", ae, "A serious adverse event occurred in 30% of patients receiving amivantamab.", allCauses);
ami("related-serious", ae, "A serious treatment-related adverse event occurred in 9% of patients receiving amivantamab.", attribution);
ami("reduced", care, "A treatment-related dose reduction occurred in 13% of patients receiving amivantamab.", modification);
ami("stopped", stop, "Treatment-related discontinuation occurred in 4% of patients receiving amivantamab.", modification);

// PACIFIC-2 assigned treatment at the start of chemoradiotherapy.
// Table 2 counts one placebo-assigned patient under durvalumab as received.
const stage = slice([]);
const pacific = report(stage, "p36-p-", planning, stageArms.early, "placebo", "randomized-comparison", "randomization");
const treated = report(stage, "p36-p-", planning, stageArms.early, "placebo", "rate-description");
const curves = "The progression-free survival curves overlapped early. The primary comparison did not establish a benefit from starting durvalumab with chemoradiotherapy.";
const crossing = "The survival curves crossed and the overall comparison did not establish a survival benefit. Use of later immunotherapy differed between arms.";
const uncertainty = "The confidence interval for the response difference allows clinically important differences in either direction.";
const exposure = "The safety analysis grouped patients by treatment received. It includes events during combined treatment and consolidation, with different rates of treatment withdrawal.";
const crt = "Both groups received chemotherapy and thoracic radiation. Investigator attribution cannot fully separate the effects of these treatments.";
const maximum = "The table excludes patients whose highest adverse event grade was 5 from the maximum grade 3 or 4 category.";
const fatal = "Few deaths were attributed to treatment. The counts depend on the investigator's judgement about causation.";
const serious = "Serious events included complications from any cause. The comparison cannot isolate the effect of durvalumab from the other treatments.";
const pneumonitis = "The study grouped pneumonitis with radiation pneumonitis. These counts cannot separate inflammation caused by radiation from other causes.";
const mediated = "The safety analysis used treatment received. Immune-mediated pneumonitis and the broader lung inflammation category can overlap.";
pacific("pfs", pfs, "Median progression-free survival was 13.8 months with simultaneous durvalumab and 9.4 months with placebo.", curves);
pacific("os", os, "Median overall survival was 36.4 months with simultaneous durvalumab and 29.5 months with placebo.", crossing);
pacific("os24", os, "At 24 months, estimated survival was 58.4% with simultaneous durvalumab and 59.5% with placebo.", crossing);
pacific("orr", orr, "Confirmed responses occurred in 60.7% with simultaneous durvalumab and 60.6% with placebo.", uncertainty);
treated("any", ae, "Adverse events of any grade occurred in 98.6% with durvalumab and 100% with placebo during the chemoradiotherapy trial.", exposure);
treated("related", ae, "Treatment-related adverse events of any grade occurred in 94.1% with durvalumab and 91.7% with placebo during the chemoradiotherapy trial.", crt);
treated("drug", ae, "Adverse events attributed to durvalumab or placebo occurred in 59.4% with durvalumab and 44.4% with placebo during the chemoradiotherapy trial.", crt);
treated("related-high", ae, "Treatment-related adverse events of maximum grade 3 or 4 occurred in 41.6% with durvalumab and 47.2% with placebo during the chemoradiotherapy trial.", maximum);
treated("drug-high", ae, "Adverse events of maximum grade 3 or 4 attributed to durvalumab or placebo occurred in 14.6% with durvalumab and 13.9% with placebo during the chemoradiotherapy trial.", maximum);
treated("fatal-related", ae, "Fatal treatment-related adverse events occurred in 0.9% with durvalumab and 1.9% with placebo during the chemoradiotherapy trial.", fatal);
treated("fatal-drug", ae, "Fatal adverse events attributed to durvalumab or placebo occurred in 0.5% with durvalumab and 1.9% with placebo during the chemoradiotherapy trial.", fatal);
treated("serious", ae, "Serious adverse events occurred in 47% with durvalumab and 51.9% with placebo during the chemoradiotherapy trial.", serious);
treated("serious-related", ae, "Serious treatment-related adverse events occurred in 23.7% with durvalumab and 30.6% with placebo during the chemoradiotherapy trial.", crt);
treated("serious-drug", ae, "Serious adverse events attributed to durvalumab or placebo occurred in 12.8% with durvalumab and 13% with placebo during the chemoradiotherapy trial.", crt);
treated("anaemia", ae, "Anaemia of grade 3 or higher occurred in 7.3% with durvalumab and 10.2% with placebo during the chemoradiotherapy trial.", exposure);
treated("pneumonitis", ae, "Pneumonitis or radiation pneumonitis of grade 3 or higher occurred in 4.6% with durvalumab and 5.6% with placebo during the chemoradiotherapy trial.", pneumonitis);
treated("neutropenia", ae, "Neutropenia of grade 3 or higher occurred in 13.7% with durvalumab and 7.4% with placebo during the chemoradiotherapy trial.", exposure);
treated("leukopenia", ae, "Leukopenia of grade 3 or higher occurred in 9.1% with durvalumab and 7.4% with placebo during the chemoradiotherapy trial.", exposure);
treated("platelets", ae, "Thrombocytopenia of grade 3 or higher occurred in 4.6% with durvalumab and 2.8% with placebo during the chemoradiotherapy trial.", exposure);
treated("pneumonia", ae, "Pneumonia of grade 3 or higher occurred in 11% with durvalumab and 12% with placebo during the chemoradiotherapy trial.", exposure);
treated("oesophagitis", ae, "Radiation oesophagitis of grade 3 or higher occurred in 2.7% with durvalumab and 3.7% with placebo during the chemoradiotherapy trial.", exposure);
treated("lymphopenia", ae, "Lymphopenia of grade 3 or higher occurred in 9.6% with durvalumab and 13.9% with placebo during the chemoradiotherapy trial.", exposure);
treated("immune", ae, "Immune-mediated adverse events occurred in 34.7% with durvalumab and 15.7% with placebo.", mediated);
treated("immune-high", ae, "Immune-mediated adverse events of grade 3 or higher occurred in 8.7% with durvalumab and 2.8% with placebo.", mediated);
treated("immune-lung", ae, "Immune-mediated pneumonitis occurred in 12.7% with durvalumab and 8.3% with placebo.", mediated);
treated("immune-lung-high", ae, "Immune-mediated pneumonitis of grade 3 or higher occurred in 3.7% with durvalumab and 1.9% with placebo.", mediated);

// CASPIAN used the same chemotherapy control for both immunotherapy comparisons.
// The later report updated survival and serious events only. Table 3 looks back
// at earlier response and progression among patients still on treatment.
const small = slice([
  { id: "p36-c-both", trial: "caspian", containedIn: "sclc-caspian-treme", overlapsWith: ["sclc-caspian-safety"], description: "Treated patients in the dual immunotherapy and chemotherapy control groups" },
  { id: "p36-c-treated", trial: "caspian", containedIn: "sclc-caspian-all", description: "Patients treated in either durvalumab group" },
  { id: "p36-c-ongoing", trial: "caspian", containedIn: "p36-c-treated", n: 46, description: "Patients still taking durvalumab at the March 2021 cutoff" },
]);
const triplet = report(small, "p36-c-", first, smallCellArms.caspianTreme, "active", "randomized-comparison", "randomization");
const dualSafety = report(small, "p36-c-", first, smallCellArms.caspian, "active", "rate-description");
const bothSafety = report(small, "p36-c-", first, smallCellArms.caspianTreme, "active", "rate-description");
const exposureArms = { intervention: smallCellArms.caspian.intervention, comparator: smallCellArms.caspianTreme.intervention };
const exposed = report(small, "p36-c-", first, exposureArms, "active", "rate-description");
const ongoing = report(small, "p36-c-", first, exposureArms, "active", "rate-description", "not-stated");
const nominal = "This exploratory update followed a primary comparison that did not establish a survival benefit from adding both antibodies. The later test was nominal.";
const late = "Only serious events continued to be collected after the earlier cutoff. Both immunotherapy comparisons share the same chemotherapy control group.";
const deaths = "These deaths include events unrelated to treatment. Investigators attributed none of the additional deaths from adverse events to treatment.";
const exposureTime = "Long treatment requires patients to survive and remain able to take durvalumab. Duration of exposure alone cannot establish benefit.";
const delays = "Patients on treatment longer had more opportunities for a dose change. A delay or interruption does not necessarily mean permanent withdrawal.";
const responders = "This post hoc analysis selected people still on durvalumab years later. It counted unconfirmed responses at an earlier cutoff and cannot estimate response for everyone starting treatment.";
const ongoingBias = "This post hoc analysis selected people still taking durvalumab in March 2021. Progression data ended in January 2020, and some patients continued treatment after progression.";
triplet("median", os, "Median survival was 10.4 months with durvalumab and tremelimumab plus chemotherapy and 10.5 months with chemotherapy alone.", nominal, ["analysis"]);
triplet("os36", os, "Estimated survival at 36 months was 15.3% with both antibodies plus chemotherapy and 5.8% with chemotherapy alone.", nominal, ["analysis"]);
dualSafety("dual-serious", ae, "Serious adverse events affected 32% with durvalumab plus chemotherapy and 36% with chemotherapy alone.", late);
dualSafety("dual-fatal", ae, "Fatal adverse events occurred in 5% with durvalumab plus chemotherapy and 6% with chemotherapy alone.", deaths);
bothSafety("both-serious", ae, "Serious adverse events affected 47% with durvalumab and tremelimumab plus chemotherapy and 36% with chemotherapy alone.", late);
bothSafety("both-fatal", ae, "Fatal adverse events occurred in 11% with durvalumab and tremelimumab plus chemotherapy and 6% with chemotherapy alone.", deaths);
exposed("one", care, "Among patients receiving durvalumab with chemotherapy, 20.4% without tremelimumab and 18.4% with it received durvalumab for at least one year.", exposureTime);
exposed("two", care, "Among patients receiving durvalumab with chemotherapy, 12.1% without tremelimumab and 11.3% with it received durvalumab for at least two years.", exposureTime);
exposed("three", care, "Among patients receiving durvalumab with chemotherapy, 9.1% without tremelimumab and 7.9% with it received durvalumab for at least three years.", exposureTime);
exposed("delay", care, "Among patients receiving durvalumab with chemotherapy, 57.4% without tremelimumab and 59% with it had a durvalumab dose delay.", delays);
exposed("pause", care, "Among patients receiving durvalumab with chemotherapy, 1.5% without tremelimumab and 1.5% with it had a durvalumab dose interruption.", delays);
ongoing("response", orr, "Among patients still taking durvalumab at the update, investigators recorded an objective response in 85.2% without tremelimumab and 100% with it.", responders, ["subgroup", "analysis"]);
ongoing("complete", cr, "Among patients still taking durvalumab at the update, investigators recorded a complete response in 22.2% without tremelimumab and 21.1% with it.", responders, ["subgroup", "analysis"]);
ongoing("partial", orr, "Among patients still taking durvalumab at the update, investigators recorded a partial response in 63% without tremelimumab and 78.9% with it.", responders, ["subgroup", "analysis"]);
ongoing("pfs12", pfs, "Among patients still taking durvalumab at the update, estimated progression-free survival at 12 months was 85.2% without tremelimumab and 84.2% with it.", ongoingBias, ["subgroup", "analysis"]);
ongoing("pfs24", pfs, "Among patients still taking durvalumab at the update, estimated progression-free survival at 24 months was 81.5% without tremelimumab and 78.9% with it.", ongoingBias, ["subgroup", "analysis"]);

const additions: Record<string, SliceAddition> = {
  "gynae-endometrial-cervical": gyn,
  "metastatic-nsclc": lung,
  "nsclc-stage3": stage,
  "sclc-treatment": small,
};

export function registerPool36([name, target]: readonly [string, SliceAddition]) {
  const extra = additions[name];
  if (!extra) return;
  target.cohorts.push(...extra.cohorts);
  target.bindings.push(...extra.bindings);
  target.claims.push(...extra.claims);
  target.defeaters.push(...extra.defeaters);
}
