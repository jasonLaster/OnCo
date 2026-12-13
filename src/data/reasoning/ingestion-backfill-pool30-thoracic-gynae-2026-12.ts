import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { first } from "./gtn-treatment/situations";

const prefix = "p30-tg-";
const gtn: SliceAddition = { cohorts: [], claims: [], bindings: [], defeaters: [] };
const lung: SliceAddition = { cohorts: [], claims: [], bindings: [], defeaters: [] };
export const pool30ThoracicGynaeBackfill: Record<string, SliceAddition> = {
  "gtn-treatment": gtn,
  "metastatic-nsclc": lung,
};

// Register only in vacant slots of the initial ingestion map, before the slices are extended.
export function registerPool30(registry: Record<string, SliceAddition>) {
  for (const [name, addition] of Object.entries(pool30ThoracicGynaeBackfill)) {
    if (registry[name] && registry[name] !== addition) throw new Error("Duplicate ingestion slice: " + name);
    registry[name] = addition;
  }
}

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Design = {
  situation: Situation;
  intervention: string[];
  comparator?: string[];
  inference: Line["inference"];
  assay?: string;
  tpsMinimum?: number;
  regimen?: string;
};
type Notes = NonNullable<Line["applicability"]>;
const ae = "adverse-event", os = "overall-survival", pfs = "progression-free-survival";
const orr = "objective-response", stop = "treatment-discontinuation", qol = "quality-of-life";

function report(slice: SliceAddition, { situation, intervention, comparator = [], inference, assay, regimen, tpsMinimum }: Design) {
  const treatment = { intervention, comparator, assay, regimen };
  return (endpoint: Endpoint, keys: string[], statement: string, limit: string, applicability: Notes = {},
    timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"]) => {
    const id = prefix + keys[0] + "-claim";
    const evidence: Line[] = keys.map((key, index) => {
      const result = prefix + key;
      slice.bindings.push({
        result, population: situation, endpoint, ...treatment,
        sourceInterval: tpsMinimum ? { dimension: "pdl1TumourCells", min: tpsMinimum, unit: "%" } : undefined,
        comparatorKind: comparator.length || regimen ? "active" : "none",
      });
      if (inference === "single-arm") {
        slice.defeaters.push({
          id: result + "-no-control", target: { claim: id }, basis: { result }, status: "open", kind: "undercutting",
          statement: "There was no control group for this analysis. It cannot show what would have happened with another treatment.",
        });
      }
      return {
        result, inference, direction: "supports", applicability,
        ...(index ? { overlapNote: "These results describe the same participants and cannot count as independent evidence." } : {}),
      };
    });
    const comparative = inference === "randomized-comparison" || inference === "randomized-subgroup";
    slice.claims.push({
      id, statement, situation, ...treatment, evidence, outcome: { endpoint, timeOrigin },
      kind: endpoint === ae || endpoint === stop ? "safety" : comparative ? "effect" : "rate",
    });
    slice.defeaters.push({
      id: id + "-limit", target: { claim: id }, basis: { result: prefix + keys[0] },
      kind: "undercutting", status: "residual", statement: limit,
    });
  };
}

// GOG-0275. The trial closed early. Response, recurrence and questionnaires use different denominators.
gtn.cohorts.push(
  { id: prefix + "gog-eligible", trial: "gog-0275", containedIn: "gtn-schink", n: 54, description: "Eligible participants in the disease outcome table" },
  { id: prefix + "gog-response", trial: "gog-0275", containedIn: prefix + "gog-eligible", n: 45, description: "Participants with a complete response to initial chemotherapy" },
  { id: prefix + "gog-qol", trial: "gog-0275", containedIn: "gtn-schink", n: 54, description: "Participants with evaluable questionnaires in the two treatment groups" },
);
const schedules = { situation: first, intervention: ["methotrexate"], comparator: ["dactinomycin"], regimen: "Multi-day methotrexate versus pulsed dactinomycin" };
const go = report(gtn, { ...schedules, inference: "randomized-comparison" });
const early = "The trial closed early because enrolment was slow. The authors treated all analyses as exploratory.";
const exploratory = { analysis: early };
go("disease-related-treatment-failure", ["go-failure"], "Some participants in each group had treatment failure with their first chemotherapy.",
  "The authors listed undocumented failures separately. The trial could not establish whether the regimens were equally effective.", exploratory);
go(os, ["go-alive"], "All eligible participants were alive at the time of analysis.",
  "Survival at the cutoff included people who received further treatment after recurrence.", exploratory);
report(gtn, { ...schedules, inference: "observational-comparison" })("recurrence-free-survival", ["go-recurrence"],
  "Recurrences occurred after a complete response in both treatment groups.",
  "Only participants who achieved a complete response contributed to these percentages. The groups may differ after this selection.",
  { ...exploratory, subgroup: "Response to initial treatment determined who entered this analysis." });
go(ae, ["go-severe"], "Both chemotherapy groups experienced severe adverse events.",
  "The methotrexate group included different schedules. The study provides little information about uncommon harms.", exploratory);
go(ae, ["go-mouth", "go-eye"], "Mouth sores and eye problems were more common with multi-day methotrexate than with pulsed dactinomycin.",
  "These tests count events of all grades. They do not compare severe events alone.", exploratory);
for (const [key, domain] of [["fact", "overall quality of life"], ["body", "body image"], ["sexual", "sexual function"], ["effects", "treatment side effects"]]) {
  go(qol, ["go-" + key, "go-" + key + "-time"],
    "The trial found no clear evidence that the difference between treatments in reported " + domain + " changed over time.",
    "The interaction test concerns change over time. The average score difference answers a separate question, and the analysis assumes missing responses were missing at random.",
    exploratory);
}

// TROPHIMMUN cohort A. The abstract pools normalisation during treatment with a later normalisation.
const av = report(gtn, { situation: { cancer: "gestational-trophoblastic" }, intervention: ["avelumab"], inference: "single-arm" });
av("hcg-normalisation", ["av-during", "av-after", "av-resistant"],
  "Some participants had normal hCG during avelumab treatment, and one first reached a normal level after stopping.",
  "All had previously received methotrexate. Counting only responses during treatment gives a different result from counting the later response too.");
av("event-free-survival", ["av-median", "av-rfs"], "Median time without resistance to avelumab had not been reached.",
  "The study counted resistance from enrolment. This endpoint does not measure survival after subsequent therapy.", {}, "registration");
av(ae, ["av-any", "av-fatigue", "av-nausea", "av-infusion"],
  "Most participants had mild or moderate side effects attributed to avelumab, including fatigue, nausea or vomiting and infusion reactions.",
  "The cohort was too small to rule out uncommon severe treatment reactions.");
av(ae, ["av-serious", "av-bleeding"], "Investigators judged the serious events, including severe uterine bleeding, unrelated to avelumab.",
  "Serious events were recorded regardless of cause. The investigators assessed attribution separately.");
av(ae, ["av-immune", "av-hyper", "av-hypo"], "Immune-related events included both overactive and underactive thyroid function.",
  "The thyroid events are part of the overall immune event count.");

// KEYNOTE-042. The nested thresholds are not independent. PFS2 includes events on subsequent therapy.
function cohort(trial: string, key: string, description: string, n?: number, parent?: string) {
  lung.cohorts.push({ id: prefix + key, trial, description, n, ...(parent ? { containedIn: prefix + parent } : {}) });
}
const kn = "keynote-042";
cohort(kn, "kn", "KEYNOTE-042 participants with PD-L1 tumour proportion score of at least 1%", 1274);
cohort(kn, "kn-20", "Tumour proportion score of at least 20%", undefined, "kn");
cohort(kn, "kn-50", "Tumour proportion score of at least 50%", undefined, "kn-20");
cohort(kn, "kn-low", "Tumour proportion score from 1% to 49%", undefined, "kn");
cohort(kn, "kn-treated", "As-treated safety population", undefined, "kn");
cohort(kn, "kn-full", "Participants who completed 35 cycles of pembrolizumab", 102, "kn-treated");
cohort(kn, "kn-second", "Participants who started a second course of pembrolizumab", 33, "kn-treated");
const positive: Situation = { cancer: "nsclc", phase: ["metastatic-first-line"], driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["1-to-49", "50-or-more"] };
const pembro = { intervention: ["pembrolizumab"], assay: "PD-L1 IHC 22C3 pharmDx" };
const comparison = { ...pembro, comparator: ["carboplatin", "paclitaxel", "pemetrexed"], regimen: "Pembrolizumab versus carboplatin with paclitaxel or pemetrexed" };
const follow = "The authors allocated no significance threshold to this update and made no adjustment for multiple comparisons.";
const nested = "These tumour expression groups overlap. Their estimates cannot establish that the effect differs by PD-L1 level.";
for (const threshold of [1, 20, 50]) {
  const situation: Situation = threshold === 50 ? { ...positive, pdl1TumourCells: ["50-or-more"] } : positive;
  const add = report(lung, { ...comparison, situation, tpsMinimum: threshold, inference: threshold === 1 ? "randomized-comparison" : "randomized-subgroup" });
  const notes: Notes = threshold === 1 ? { analysis: follow } : { analysis: follow, subgroup: nested };
  if (threshold === 20) notes.pdl1TumourCells = "The analysis starts at 20%. It excludes people in the lower part of the 1% to 49% band.";
  add(pfs, ["kn-pfs2-" + threshold],
    "In the group with a PD-L1 tumour proportion score of at least " + threshold + "%, the hazard of progression on later treatment or death was lower after first-line pembrolizumab than after chemotherapy.",
    "Follow-up began at randomisation and included subsequent treatment. This estimate cannot isolate the effect of the first drug alone.",
    notes, "randomization");
}
const low = report(lung, { ...comparison, situation: { ...positive, pdl1TumourCells: ["1-to-49"] }, inference: "randomized-subgroup" });
const uncertain = "The confidence interval includes no difference in overall survival.";
low(os, ["kn-os"], "For lower PD-L1 expression, the overall survival comparison between pembrolizumab and chemotherapy remained uncertain.",
  uncertain, { analysis: follow, subgroup: nested, imprecise: uncertain }, "randomization");
low(os, ["kn-five"], "In the lower PD-L1 group, estimated survival at five years was numerically higher with pembrolizumab than with chemotherapy.",
  "A difference at one time point cannot settle whether survival differed over the whole follow-up period.",
  { analysis: follow, subgroup: nested }, "randomization");
report(lung, { ...comparison, situation: positive, inference: "observational-comparison" })(ae, ["kn-related", "kn-immune"],
  "Participants taking pembrolizumab had fewer treatment-related events overall but more immune-mediated events or infusion reactions than those taking chemotherapy.",
  "The safety comparison uses treatment received. It does not account for differences in time on treatment.");
const full = report(lung, { ...pembro, situation: positive, inference: "single-arm" });
const selected = "Only people who stayed on pembrolizumab for the full course contributed. These results cannot predict outcomes for everyone starting treatment.";
const completers = { subgroup: selected };
full(orr, ["kn-response"], "Most participants who completed the full course of pembrolizumab had an objective response.", selected, completers);
full(os, ["kn-post"], "More than half of those who finished pembrolizumab were estimated to be alive four years after completion.",
  "Survival here starts when the course ended. Participants had already survived long enough to finish it.", completers, "post-treatment");
full(ae, ["kn-any", "kn-severe"], "Some people who completed pembrolizumab experienced severe treatment-related events.", selected, completers);
full(ae, ["kn-irae", "kn-severe-immune"], "Immune-mediated events and infusion reactions also occurred among people who finished pembrolizumab.",
  "The authors grouped infusion reactions with immune events. This rate does not isolate immune toxicity.", completers);
const second = "Participants had to meet criteria for retreatment after progression. Their response rate does not apply to all people whose cancer progressed.";
report(lung, { ...pembro, situation: { ...positive, phase: ["metastatic-later-line"] }, inference: "single-arm" })(orr, ["kn-retreat"],
  "Some participants had a partial response to a second course of pembrolizumab.", second, { subgroup: second });

// TRUST-I. One participant with a second cancer was excluded from the response analysis (Table 2, footnote a).
const tr = "nct04395677";
cohort(tr, "tr", "TRUST-I, all participants treated with taletrectinib in China", 173);
cohort(tr, "tr-naive", "No prior ROS1 inhibitor", 106, "tr");
cohort(tr, "tr-pretreated", "Previous crizotinib treatment", 67, "tr");
cohort(tr, "tr-prior", "Response-evaluable after crizotinib", 66, "tr-pretreated");
cohort(tr, "tr-naive-brain", "Measurable brain metastases without prior ROS1 inhibitor therapy", 8, "tr-naive");
cohort(tr, "tr-prior-brain", "Measurable brain metastases after crizotinib", 15, "tr-prior");
cohort(tr, "tr-biopsy", "New tumour biopsy after crizotinib failure", 28, "tr-pretreated");
cohort(tr, "tr-mut", "Acquired ROS1 resistance mutation", 15, "tr-biopsy");
cohort(tr, "tr-wild", "No acquired ROS1 resistance mutation detected", 13, "tr-biopsy");
cohort(tr, "tr-g2032r", "G2032R mutation group in the response table", 12, "tr-mut");
const ros: Situation = { cancer: "nsclc", driverAlteration: ["ros1-rearranged"] };
const tal: Design = { situation: ros, intervention: ["taletrectinib"], inference: "single-arm" };
const prior = report(lung, { ...tal, situation: { ...ros, phase: ["metastatic-later-line"] } });
const all = report(lung, tal);
for (const naive of [true, false]) {
  const add = naive ? all : prior;
  const key = naive ? "tr-naive-" : "tr-prior-";
  const group = naive ? "in people who had never received a ROS1 inhibitor" : "after prior crizotinib";
  const limit = naive ? "Some participants had received chemotherapy before their first ROS1 inhibitor."
    : "The response analysis excluded a participant with a second cancer. The safety population included that participant.";
  add(orr, [key + "orr"], "Independent review confirmed responses to taletrectinib " + group + ".", limit);
  add(pfs, [key + "median", key + "pfs"], naive
    ? "Median progression-free survival had not been reached with taletrectinib in people who had never received a ROS1 inhibitor."
    : "The study measured time without progression on taletrectinib after crizotinib.",
    "Follow-up started at the first dose. The two cohorts had different lengths of follow-up and different treatment histories.", {}, "start-of-treatment");
  const brain = "Only participants with measurable brain metastases contributed. The small sample leaves wide uncertainty about the response rate.";
  add(orr, [key + "brain"], "Brain metastases responded to taletrectinib " + group + ".", brain, { subgroup: brain });
}
const biopsy = "Only a subset had a new biopsy after crizotinib. These responses cannot establish which mutation predicts benefit.";
prior(orr, ["tr-mut", "tr-wild", "tr-g2032r"], "Responses occurred with and without a detected resistance mutation, including in cancers with G2032R.",
  "The specific mutation group sits within the larger resistance group. The authors listed a tumour with two mutations separately.", { subgroup: biopsy });
const safety = "Safety counts pool participants with different treatment histories. Events during treatment may have other causes.";
all(ae, ["tr-ast", "tr-alt", "tr-ast-severe", "tr-alt-severe"], "Raised liver enzymes were common on taletrectinib and were sometimes severe.", safety);
all(ae, ["tr-diarrhoea", "tr-vomiting"], "Participants often reported diarrhoea or vomiting during taletrectinib treatment.", safety);
all(ae, ["tr-anaemia", "tr-neutrophils"], "Blood tests showed anaemia and sometimes severe falls in neutrophil counts.", safety);
all(ae, ["tr-dizziness", "tr-taste"], "Participants reported dizziness and taste changes during taletrectinib treatment.", safety);
all(ae, ["tr-severe", "tr-dose"], "The study recorded severe events and dose reductions during taletrectinib treatment.",
  "Dose reductions could follow adverse events of any grade. The two counts may overlap.");
all(stop, ["tr-stop"], "Some participants stopped taletrectinib because of adverse events.", safety);
all(ae, ["tr-fatal"], "Investigators attributed some deaths to treatment.",
  "The sponsor disputed the attribution of a liver failure death because of the timing and possible effects of other medicines.");
