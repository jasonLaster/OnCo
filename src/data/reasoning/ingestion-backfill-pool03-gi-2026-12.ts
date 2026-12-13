/**
 * Pool 03, gastrointestinal and hepatobiliary full text: the first BREAKWATER report, PHOCUS, the US re-resection
 * timing cohort and the Cho meta-analysis of T1b gallbladder cancer. Results are in
 * `paper-results-fulltext-pool03-gi-2026-12.json`.
 *
 * BREAKWATER's interim survival figures are an earlier cut of the comparison the slice already argues from, so they are
 * rate claims marked as superseded. The one-group cohort median carries an open no-control objection.
 */
import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { first as hccFirst } from "./hcc-treatment/situations";
import { IGBC, INVASIVE, T1B } from "./incidental-gallbladder/situations";
import { comparisons } from "./metastatic-colorectal/bindings";
import { breakwater } from "./metastatic-colorectal/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Line["applicability"];
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;
type Entry = string | [result: string, notes: Notes];
type Spec = {
  situation: Situation; bound?: ResultBindingInput["population"]; endpoint: Endpoint; kind: ClaimInput["kind"];
  inference: Line["inference"]; arms: Arms; lines: Entry[]; statement: string; limit: string; noControl?: string;
  notes?: Notes; timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"];
};

const slice = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });
const sameStudy = "These results come from the same study and do not provide independent confirmation.";

/** One claim with its bound results, a standing limit and, for a one-group result, the open no-control objection. */
function claim(data: SliceAddition, { situation, bound, endpoint, kind, inference, arms, lines, statement, limit, noControl, notes, timeOrigin }: Spec) {
  const entries = lines.map(l => (typeof l === "string" ? [l, {}] as const : l));
  const id = `${entries[0][0]}-claim`;
  const { intervention, comparator, regimen } = arms;
  for (const [result] of entries) data.bindings.push({ ...arms, population: bound ?? situation, endpoint, result });
  data.claims.push({
    id, kind, situation, statement, intervention, comparator, regimen, outcome: { endpoint, timeOrigin },
    evidence: entries.map(([result, own], i) => ({
      result, direction: "supports", inference, applicability: { ...notes, ...own },
      ...(i > 0 && { overlapNote: sameStudy }),
    })),
  });
  data.defeaters.push({ id: `${entries[0][0]}-limit`, kind: "undercutting", status: "residual", target: { claim: id }, basis: { result: entries[0][0] }, statement: limit });
  if (noControl) data.defeaters.push({ id: `${entries[0][0]}-no-control`, kind: "undercutting", status: "open", target: { claim: id }, basis: { result: entries[0][0] }, statement: noControl });
}

const imprecise: Notes = { imprecise: "The confidence interval includes both benefit and harm." };

// ---------------------------------------------------------------- BREAKWATER, first report
const metastatic = slice();
metastatic.cohorts.push(
  { id: "mcrc-breakwater-orr-subset", trial: "breakwater", n: 220, containedIn: "mcrc-breakwater", description: "The first patients randomised to each comparison arm, used for the response endpoint." },
  { id: "mcrc-breakwater-treated-first-cut", trial: "breakwater", n: 459, containedIn: "mcrc-breakwater", description: "Treated in the two comparison arms at the first data cutoff." },
);
const { population: bwEligible, ...bwTreatments } = comparisons.breakwater;
const bwArms: Arms = { ...bwTreatments, comparatorKind: "active" };
const bw = (spec: Omit<Spec, "situation" | "bound" | "arms">) => claim(metastatic, { situation: breakwater, bound: bwEligible, arms: bwArms, ...spec });
const firstCut: Notes = { superseded: "A later report of the same trial follows people for longer." };
const openLabelDoses = "Doctors and patients knew the treatment, and people on the combination stayed on treatment longer, which gives more time for side effects to be recorded.";

bw({
  endpoint: "objective-response", kind: "effect", inference: "randomized-comparison", lines: ["mcrc-bw1-orr", "mcrc-bw1-orr-or"],
  statement: "In BRAF V600E metastatic colorectal cancer not treated before, a confirmed response occurred in 67 of 110 people given encorafenib, cetuximab and modified FOLFOX and 44 of 110 given standard care (odds ratio 2.443).",
  limit: "Response was tested in the first patients randomised to each group, treatment was not blinded, and a response does not show that people live longer.",
});
bw({
  endpoint: "objective-response", kind: "rate", inference: "rate-description",
  lines: ["mcrc-bw1-dor", "mcrc-bw1-ttr", "mcrc-bw1-dor-6m", "mcrc-bw1-dor-12m"],
  statement: "Among people whose cancer responded, the median response lasted 13.9 months with the targeted combination and chemotherapy and 11.1 months with standard care. Responses lasted at least 6 months in 46 of 67 and 15 of 44.",
  limit: "Only people who responded are counted, so the two groups are no longer protected by randomisation.",
  notes: { "post-randomization": "Response happened after randomisation." },
});
bw({
  endpoint: "overall-survival", kind: "rate", inference: "rate-description", timeOrigin: "randomization",
  lines: ["mcrc-bw1-os-hr", "mcrc-bw1-os-median", "mcrc-bw1-os-6m", "mcrc-bw1-os-12m"], notes: firstCut,
  statement: "At the first interim survival analysis the hazard ratio for death was 0.47 with the targeted combination and chemotherapy, with 79.5% and 66.1% alive at 12 months. The result had not reached the trial's planned significance boundary.",
  limit: "Few people had died in either group at this analysis.",
});
bw({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["mcrc-bw1-grade34", "mcrc-bw1-grade34-related", "mcrc-bw1-sae", "mcrc-bw1-sae-related"], notes: firstCut,
  statement: "Grade 3 or 4 adverse events affected 74.0% with encorafenib, cetuximab and chemotherapy and 61.0% with standard care. Serious adverse events affected 37.7% and 34.6%.",
  limit: openLabelDoses,
});
bw({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["mcrc-bw1-grade5", "mcrc-bw1-grade5-related", "mcrc-bw1-deaths-safety"], notes: firstCut,
  statement: "Fatal adverse events occurred in 4.3% with the targeted combination and chemotherapy and 4.4% with standard care; those attributed to treatment occurred in none and 0.4%.",
  limit: "Most deaths were from the cancer, and attribution was judged by investigators who knew the treatment.",
});
bw({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["mcrc-bw1-anaemia-g3", "mcrc-bw1-neutrophil-g3", "mcrc-bw1-neutropenia-g3", "mcrc-bw1-neuropathy-g3", "mcrc-bw1-lipase-g3"], notes: firstCut,
  statement: "Grade 3 or worse anaemia affected 25 of 231 people on the combination and 8 of 228 on standard care, and raised lipase 34 of 231 and 12 of 228.",
  limit: openLabelDoses,
});
bw({
  endpoint: "treatment-discontinuation", kind: "safety", inference: "rate-description",
  lines: ["mcrc-bw1-discontinuation", "mcrc-bw1-chemo-discontinuation"], notes: firstCut,
  statement: "Adverse events led to permanent discontinuation of any part of treatment in 20.8% with the combination and 14.9% with standard care; for chemotherapy the figures were 15.6% and 14.9%.",
  limit: "The combination arm had more drugs that could be stopped.",
});
bw({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description", lines: ["mcrc-bw1-dose-reduction"], notes: firstCut,
  statement: "Adverse events led to a dose reduction in 61.0% with the targeted combination and chemotherapy and 47.8% with standard care.",
  limit: openLabelDoses,
});

// ---------------------------------------------------------------- PHOCUS
const liver = slice();
liver.cohorts.push(
  { id: "phocus-itt", n: 459, description: "PHOCUS, all randomised patients with advanced hepatocellular carcinoma." },
  { id: "phocus-safety", n: 435, containedIn: "phocus-itt", description: "PHOCUS patients who received at least one dose of study treatment." },
);
const virusArms: Arms = {
  intervention: [{ kind: "strategy", id: "intratumoural-pexa-vec" }, "sorafenib"], comparator: ["sorafenib"], comparatorKind: "active",
  regimen: "virus-injections-before-sorafenib",
};
const phocus = (spec: Omit<Spec, "situation" | "arms">) => claim(liver, { situation: hccFirst, arms: virusArms, ...spec });
const stoppedEarly = "The trial stopped early after an interim analysis, was open label, and delayed sorafenib in the virus group.";

phocus({
  endpoint: "overall-survival", kind: "effect", inference: "randomized-comparison", timeOrigin: "randomization",
  notes: { immature: "The trial stopped after an interim analysis, before the planned number of deaths." },
  lines: [["hcc-phocus-os-hr", imprecise], "hcc-phocus-os-median", "hcc-phocus-os-6m"],
  statement: "Injecting the pexa-vec virus into liver tumours before sorafenib did not lengthen survival compared with sorafenib alone: median 12.7 versus 14.0 months (hazard ratio 1.193, 95% confidence interval 0.928 to 1.535).",
  limit: stoppedEarly,
});
phocus({
  endpoint: "clinical-progression", kind: "effect", inference: "randomized-comparison",
  lines: [["hcc-phocus-ttp-hr", imprecise], "hcc-phocus-ttp-median", "hcc-phocus-ttp-3m"],
  statement: "Median time to progression was 2.0 months when pexa-vec came before sorafenib and 4.2 months with sorafenib alone; the hazard ratio of 1.196 showed no improvement.",
  limit: stoppedEarly,
});
phocus({
  endpoint: "progression-free-survival", kind: "effect", inference: "randomized-comparison",
  lines: [["hcc-phocus-pfs-hr", imprecise], "hcc-phocus-pfs-median"],
  statement: "Median progression-free survival was 1.9 months with pexa-vec before sorafenib and 3.0 months with sorafenib alone (hazard ratio 1.218).",
  limit: stoppedEarly,
});
phocus({
  endpoint: "objective-response", kind: "effect", inference: "randomized-comparison",
  lines: [["hcc-phocus-orr", imprecise], ["hcc-phocus-dcr", imprecise], "hcc-phocus-dcr-recist"],
  statement: "Tumours shrank by the response criteria in 45 of 234 people given pexa-vec then sorafenib and 47 of 225 given sorafenib. Disease control by RECIST was lower with the virus, 107 of 234 versus 131 of 225.",
  limit: "Disease control includes stable disease and does not show that people live longer.",
});
phocus({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["hcc-phocus-sae", "hcc-phocus-grade3", "hcc-phocus-grade4", "hcc-phocus-fatal", "hcc-phocus-fatal-related"],
  statement: "Serious adverse events affected 53.7% with pexa-vec then sorafenib and 35.5% with sorafenib alone. Deaths attributed to treatment occurred in 3 of 218 and 0 of 217.",
  limit: "The article gives differing figures for serious and fatal events between its text and tables.",
});
phocus({
  endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  lines: ["hcc-phocus-pyrexia", "hcc-phocus-chills", "hcc-phocus-hypotension", "hcc-phocus-hfs"],
  statement: "Fever affected 184 of 218 people given the virus then sorafenib and 28 of 217 given sorafenib alone. Hand-foot syndrome affected 73 of 218 and 99 of 217.",
  limit: "Patients and doctors knew the treatment, and time on sorafenib differed.",
});
phocus({
  endpoint: "treatment-discontinuation", kind: "safety", inference: "rate-description",
  lines: ["hcc-phocus-discontinuation", "hcc-phocus-study-discontinuation"],
  statement: "Adverse events led to treatment discontinuation in 65 of 218 people given pexa-vec then sorafenib and 41 of 217 given sorafenib alone.",
  limit: "The article's safety paragraph attaches the study discontinuation figures to treatment discontinuation.",
});
phocus({
  endpoint: "treatment-received", kind: "rate", inference: "rate-description",
  lines: ["hcc-phocus-rescue-before-progression", "hcc-phocus-further-therapy"],
  statement: "Rescue therapy before progression was given to 34 of 234 people in the virus group and 68 of 225 in the sorafenib group.",
  limit: "Later treatment was not randomised and can change how long people live.",
});

// ---------------------------------------------------------------- Ethun re-resection timing
const gallbladder = slice();
const timingArms: Arms = { intervention: [], comparator: [], comparatorKind: "active", regimen: "under-four-vs-four-to-eight-vs-over-eight" };
const noArms: Arms = { intervention: [], comparator: [], comparatorKind: "none" };
const timing: Notes = {
  gallbladderT: "The timing analysis was not restricted to the aid's T1b through T3 categories.",
  confounded: "The interval before reoperation was not assigned and may reflect referral and how the disease behaved.",
};
const retrospective = "A retrospective study of people who reached a second operation cannot show that choosing the date changes survival.";

claim(gallbladder, {
  situation: INVASIVE, bound: IGBC, endpoint: "overall-survival", kind: "prognosis", inference: "prognostic-association", timeOrigin: "surgery",
  arms: timingArms, notes: timing,
  lines: ["igbc-ethun-hr-early", "igbc-ethun-hr-late", "igbc-ethun-hr-early-from-cholecystectomy", "igbc-ethun-hr-late-from-cholecystectomy"],
  statement: "Compared with reoperation at 4 to 8 weeks, reoperation under 4 weeks (hazard ratio 2.63) or over 8 weeks (hazard ratio 2.07) went with a higher risk of death, counted from reoperation in an adjusted model.",
  limit: retrospective,
});
claim(gallbladder, {
  situation: INVASIVE, bound: IGBC, endpoint: "overall-survival", kind: "prognosis", inference: "prognostic-association", timeOrigin: "surgery",
  arms: noArms, notes: { gallbladderT: timing.gallbladderT },
  lines: ["igbc-ethun-hr-r2", "igbc-ethun-hr-t3t4", ["igbc-ethun-hr-residual", { imprecise: "The interval includes no difference." }], ["igbc-ethun-hr-nodes", { imprecise: "The interval includes no difference." }]],
  statement: "In the same adjusted model, an R2 resection (hazard ratio 2.69) and T3 or T4 depth (1.85) went with a higher risk of death. Residual disease (1.51) and positive nodes (1.56) were not clearly associated.",
  limit: "These are associations with how long people lived, not evidence about which operation to choose.",
});
claim(gallbladder, {
  situation: INVASIVE, bound: IGBC, endpoint: "overall-survival", kind: "rate", inference: "rate-description", timeOrigin: "surgery",
  arms: timingArms, notes: timing,
  lines: ["igbc-ethun-os-no-r2", "igbc-ethun-os-from-cholecystectomy"],
  statement: "Leaving out R2 resections, median survival was 110.3 months after reoperation at 4 to 8 weeks, 33.5 months earlier and 24.3 months later.",
  limit: retrospective,
});
claim(gallbladder, {
  situation: INVASIVE, bound: IGBC, endpoint: "overall-survival", kind: "rate", inference: "rate-description", timeOrigin: "surgery",
  arms: noArms, notes: { gallbladderT: timing.gallbladderT },
  lines: ["igbc-ethun-os-all"],
  statement: "Across all reoperated people in the US series, median survival was 27.6 months from reoperation.",
  limit: "Follow-up was short for many people.",
  noControl: "This figure has no comparison group of people who did not have a second operation.",
});
claim(gallbladder, {
  situation: INVASIVE, bound: IGBC, endpoint: "adverse-event", kind: "safety", inference: "rate-description",
  arms: timingArms, notes: timing, lines: ["igbc-ethun-major-complication"],
  statement: "Major complications after reoperation were recorded in 13% under 4 weeks, 9% at 4 to 8 weeks and 18% over 8 weeks, a difference that was not clear (P = 0.24).",
  limit: "Few complications occurred, and the denominators available for each group are not printed.",
});

// ---------------------------------------------------------------- Cho T1b meta-analysis
const t1b: Situation = { cancer: "gallbladder", gallbladderT: ["t1b"] };
const extentArms: Arms = { intervention: [], comparator: [], comparatorKind: "active", regimen: "extended-vs-simple" };
const allT1b: Notes = {
  cancer: "The comparison includes surgically treated T1b cancers without requiring incidental discovery.",
  confounded: "The operation was chosen in clinical practice. Fitness, referral and disease extent may influence both surgery and survival.",
};
claim(gallbladder, {
  situation: T1B, bound: t1b, endpoint: "recurrence-free-survival", kind: "effect", inference: "observational-comparison",
  arms: extentArms, notes: allT1b,
  lines: [["igbc-cho-recurrence", { imprecise: "The interval reaches no difference in recurrence." }]],
  statement: "Across pooled T1b cohorts, 5-year recurrence did not clearly differ between extended and simple cholecystectomy (risk ratio 0.75, 95% confidence interval 0.57 to 1.00).",
  limit: "Recurrence was compared as a yes or no outcome because time-to-event data were missing.",
});
claim(gallbladder, {
  situation: T1B, bound: t1b, endpoint: "overall-survival", kind: "effect", inference: "observational-comparison",
  arms: extentArms, notes: allT1b,
  lines: ["igbc-cho-os-high-risk", "igbc-cho-os-low-risk", "igbc-cho-os-sensitivity-funnel", "igbc-cho-os-sensitivity-exact"],
  statement: "The association between extended surgery and longer 5-year survival persisted by region (hazard ratio 0.47 in high-risk and 0.59 in low-risk regions) and in two sensitivity analyses (0.59 and 0.57).",
  limit: "All the pooled cohorts were non-randomised, so consistency across analyses does not remove selection of fitter people for the larger operation. No test of difference between regions is reported.",
});

export const pool03GiBackfill: Record<string, SliceAddition> = {
  "metastatic-colorectal": metastatic, "hcc-treatment": liver, "incidental-gallbladder": gallbladder,
};
