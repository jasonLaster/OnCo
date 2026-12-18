import type { ClaimInput, Cohort, Defeater, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { HIGH, NEGATIVE, NEITHER, NON_SQUAMOUS, POSITIVE, SQUAMOUS } from "./metastatic-nsclc/situations";
import { ovarian as anyOvarian } from "./ovarian-recurrent/situations";

// Full text of four open-access papers: Lung-MAP S1400I (PMC8283667), ENGOT-ov60/RAMP 201 (PMC12393057), the six-year
// CheckMate 9LA report (PMC12166824) and the five-year KEYNOTE-189 report (PMC10082311). The 22C3 assay behind the
// KEYNOTE-189 PD-L1 groups is named by its Japan study (PMC8353942), not by the five-year report.

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay">;
type Line = NonNullable<ClaimInput["evidence"]>[number];
type Notes = Line["applicability"];

const ae = "adverse-event", stop = "treatment-discontinuation", os = "overall-survival", pfs = "progression-free-survival";
const orr = "objective-response";

const imprecise = "The confidence interval includes both benefit and harm.";
const exploratory = "An exploratory analysis, so it suggests a question rather than settling one.";
const unplanned = "The paper does not state that this subgroup was planned before the data were seen.";

const empty = (): SliceAddition => ({ claims: [], bindings: [], cohorts: [], defeaters: [] });
const lung = empty(), ovarian = empty();

interface Options {
  endpoint: Endpoint;
  /** How the lines support the claim; a randomized comparison unless said otherwise. */
  inference?: Line["inference"];
  /** Applicability notes shared by every line, then by the line for one result. */
  notes?: Notes;
  by?: Record<string, Notes>;
  /** A result that measured a different endpoint from the claim's; its note says so. */
  measured?: Record<string, Endpoint>;
  kind?: ClaimInput["kind"];
}

/** One claim, its bindings and its stated limit. `results` are ids without the `ftp02-` prefix. */
function add(slice: SliceAddition, situation: Situation, arms: Arms, key: string, results: string[],
  statement: string, limit: string, { endpoint, inference = "randomized-comparison", notes = {}, by = {}, measured = {}, kind }: Options) {
  const id = `ftp02-${key}-claim`;
  const safety = endpoint === ae || endpoint === stop;
  const single = inference === "single-arm";
  const evidence: Line[] = results.map((result, i) => ({
    result: `ftp02-${result}`, direction: "supports", inference,
    applicability: { ...notes, ...by[result] },
    ...(i ? { overlapNote: "The same patients as the first line, measured another way." } : {}),
  }));
  for (const result of results) slice.bindings.push({ result: `ftp02-${result}`, population: situation, endpoint: measured[result] ?? endpoint, ...arms });
  slice.claims.push({
    id, statement, situation, kind: kind ?? (safety ? "safety" : single ? "rate" : "effect"),
    intervention: arms.intervention, comparator: arms.comparator, regimen: arms.regimen, assay: arms.assay,
    outcome: safety || single || inference === "rate-description" ? { endpoint } : { endpoint, timeOrigin: "randomization" },
    evidence,
  });
  const basis = { result: evidence[0].result! };
  slice.defeaters.push({ id: `ftp02-${key}-limit`, target: { claim: id }, basis, statement: limit, kind: "undercutting", status: "residual" });
  if (single) slice.defeaters.push({
    id: `ftp02-${key}-no-control`, target: { claim: id }, basis, kind: "undercutting", status: "open",
    statement: "These patients had no control group to compare with, so this cannot show how the drug compares with other treatment.",
  } satisfies Defeater);
}

const cohort = (slice: SliceAddition, id: string, trial: string, description: string, containedIn?: string, n?: number) =>
  slice.cohorts.push({ id, trial, description, ...(containedIn ? { containedIn } : {}), ...(n ? { n } : {}) } satisfies Cohort);

const safetyRate = { endpoint: ae, inference: "rate-description" } as const;
const stopRate = { endpoint: stop, inference: "rate-description" } as const;
const subgroupOs = { endpoint: os, inference: "randomized-subgroup" } as const;
const oneArm = "single-arm" as const;

// ---------------------------------------------------------------- Lung-MAP S1400I: nivolumab with or without ipilimumab
const lungmap = "lung-map-s1400i";
cohort(lung, "ftp02-s1400i-itt", lungmap, "S1400I, eligible randomised patients with previously treated squamous non-small cell lung cancer", undefined, 252);
cohort(lung, "ftp02-s1400i-safety", lungmap, "S1400I eligible patients who received study drug", "ftp02-s1400i-itt", 247);
cohort(lung, "ftp02-s1400i-tmbhigh-pdl1neg", lungmap, "S1400I patients with PD-L1 below 1% and a high tumour mutational burden", "ftp02-s1400i-itt");
cohort(lung, "ftp02-s1400i-tmblow-pdl1neg", lungmap, "S1400I patients with PD-L1 below 1% and a lower tumour mutational burden", "ftp02-s1400i-itt");

const squamousLater: Situation = {
  cancer: "nsclc", clinicalStage: ["IV"], phase: ["metastatic-later-line"], nsclcHistology: ["squamous"], performanceStatus: ["0-1"],
};
const ipi: Arms = { intervention: ["nivolumab", "ipilimumab"], comparator: ["nivolumab"], comparatorKind: "active" };
const ipiPdl1Neg: Arms = { ...ipi, assay: "PD-L1 IHC 28-8 pharmDx (tumour cells)" };
const superseded = "Nobody in the trial had had an immune drug before; most people now receive one as first treatment.";
const openLabel = "The trial was not blinded.";

add(lung, squamousLater, ipi, "s1400i-os", ["s1400i-os-hr", "s1400i-os-median", "s1400i-os-1y", "s1400i-os-2y"],
  "Adding ipilimumab to nivolumab did not lengthen survival in previously treated squamous lung cancer.",
  superseded, { endpoint: os, by: { "s1400i-os-hr": { imprecise } } });
add(lung, squamousLater, ipi, "s1400i-pfs", ["s1400i-pfs-hr", "s1400i-pfs-median", "s1400i-pfs-1y"],
  "Adding ipilimumab to nivolumab did not clearly delay progression in previously treated squamous lung cancer.",
  "Progression was judged by the treating doctors, who knew which treatment was given.",
  { endpoint: pfs, by: { "s1400i-pfs-hr": { imprecise } } });
add(lung, squamousLater, ipi, "s1400i-orr", ["s1400i-orr"],
  "About as many tumours responded to nivolumab alone as to nivolumab with ipilimumab.", openLabel, { endpoint: orr });
add(lung, squamousLater, ipi, "s1400i-severe", ["s1400i-grade3", "s1400i-fatigue3", "s1400i-pneumonitis3"],
  "Severe treatment-related side effects, including fatigue and lung inflammation, were somewhat more common when ipilimumab was added.",
  openLabel, safetyRate);
add(lung, squamousLater, ipi, "s1400i-death", ["s1400i-death"],
  "Deaths attributed to treatment occurred in both groups, more of them with the combination.",
  "Very few deaths, so the difference between groups cannot be measured reliably.", safetyRate);
add(lung, squamousLater, ipi, "s1400i-immune", ["s1400i-immune"],
  "Immune-related side effects of any grade were common with nivolumab, with or without ipilimumab.", openLabel, safetyRate);
add(lung, squamousLater, ipi, "s1400i-stop", ["s1400i-stop"],
  "More people stopped treatment because of side effects when ipilimumab was added to nivolumab.", openLabel, stopRate);
const posthoc = "A small group chosen after the data were seen, using a blood or tissue mutation count that this record cannot express.";
add(lung, { ...squamousLater, pdl1TumourCells: ["below-1"], pdl1Assay: ["28-8"] }, ipiPdl1Neg, "s1400i-tmbhigh", ["s1400i-tmbhigh-pdl1neg-os"],
  "In a small analysis made after the fact, people with no PD-L1 and many tumour mutations lived longer with ipilimumab added.",
  posthoc, { ...subgroupOs, notes: { analysis: exploratory, subgroup: unplanned } });
add(lung, { ...squamousLater, pdl1TumourCells: ["below-1"], pdl1Assay: ["28-8"] }, ipiPdl1Neg, "s1400i-tmblow", ["s1400i-tmblow-pdl1neg-os"],
  "In the same analysis, people with no PD-L1 and fewer tumour mutations may have done worse with ipilimumab added.",
  posthoc, { ...subgroupOs, notes: { imprecise, analysis: exploratory, subgroup: unplanned } });

// ---------------------------------------------------------------- RAMP 201: avutometinib and defactinib in low-grade serous ovarian cancer
const ramp = "ramp-201";
cohort(ovarian, "ftp02-ramp201-combo", ramp, "RAMP 201 patients treated with avutometinib and defactinib in parts A to C", undefined, 115);
cohort(ovarian, "ftp02-ramp201-combo-measurable", ramp, "RAMP 201 combination patients with measurable disease", "ftp02-ramp201-combo", 109);
cohort(ovarian, "ftp02-ramp201-kras-mutant", ramp, "RAMP 201 combination patients with KRAS-mutant tumours", "ftp02-ramp201-combo");
cohort(ovarian, "ftp02-ramp201-kras-wildtype", ramp, "RAMP 201 combination patients with KRAS wild-type tumours", "ftp02-ramp201-combo");
cohort(ovarian, "ftp02-ramp201-parta", ramp, "RAMP 201 part A, randomised between the combination and avutometinib alone");

const lowGrade: Situation = { ...anyOvarian, ovarianGrade: ["low-grade"] };
const combo: Arms = { intervention: ["avutometinib-defactinib"], comparator: [], comparatorKind: "none" };
const phase2 = "A phase 2 study; a randomised trial against standard treatment was still enrolling when it was published.";

add(ovarian, lowGrade, combo, "ramp201-orr", ["ramp201-orr"],
  "Tumours shrank with avutometinib plus defactinib in some people with recurrent low-grade serous ovarian cancer.",
  phase2, { endpoint: orr, inference: oneArm });
add(ovarian, lowGrade, combo, "ramp201-kras-orr", ["ramp201-orr-krasmt", "ramp201-orr-kraswt"],
  "Responses were more frequent in tumours with a KRAS mutation than in tumours without one.",
  "The study did not test formally whether KRAS status changes the effect, and this record cannot express KRAS status.",
  { endpoint: orr, inference: oneArm });
add(ovarian, lowGrade, combo, "ramp201-pfs", ["ramp201-pfs", "ramp201-pfs-6m", "ramp201-pfs-12m"],
  "With avutometinib plus defactinib, more than half of people were alive without progression at one year.",
  "Time without progression in a single group depends heavily on who was enrolled.", { endpoint: pfs, inference: oneArm });
add(ovarian, lowGrade, combo, "ramp201-kras-pfs", ["ramp201-pfs-krasmt", "ramp201-pfs-kraswt"],
  "Median time without progression was longer in people whose tumours had a KRAS mutation.",
  "KRAS-mutant low-grade serous cancer may run a slower course whatever the treatment.", { endpoint: pfs, inference: oneArm });
add(ovarian, lowGrade, combo, "ramp201-severe", ["ramp201-cpk3", "ramp201-diarrhoea3", "ramp201-anaemia3", "ramp201-acne3"],
  "The severe side effect seen most often was a raised muscle enzyme in the blood; severe diarrhoea, anaemia and rash were less common.",
  phase2, { endpoint: ae, inference: oneArm });
add(ovarian, lowGrade, combo, "ramp201-serious", ["ramp201-serious", "ramp201-deaths"],
  "Serious treatment-related side effects were uncommon, and investigators judged that no death was caused by treatment.",
  "Attribution was judged by the investigators, without a comparison group.", { endpoint: ae, inference: oneArm });
add(ovarian, lowGrade, combo, "ramp201-dose", ["ramp201-dose-change"],
  "More than half of people had treatment held because of side effects.", phase2, { endpoint: ae, inference: oneArm });
add(ovarian, lowGrade, combo, "ramp201-stop", ["ramp201-stop"],
  "A minority of people stopped avutometinib plus defactinib because of side effects.", phase2, { endpoint: stop, inference: oneArm });
add(ovarian, lowGrade, { intervention: combo.intervention, comparator: [{ kind: "strategy", id: "avutometinib-monotherapy" }], comparatorKind: "active" }, "ramp201-parta", ["ramp201-parta-orr"],
  "In the randomised part, more tumours responded to the combination than to avutometinib alone.",
  "This part was meant to pick a regimen to carry forward, not to prove one better.", { endpoint: orr });

// ---------------------------------------------------------------- CheckMate 9LA: six-year report
const cm9la = "checkmate-9la";
cohort(lung, "ftp02-cm9la-pdl1-negative", cm9la, "CheckMate 9LA patients with PD-L1 below 1%", "checkmate-9la-itt");
cohort(lung, "ftp02-cm9la-pdl1-positive", cm9la, "CheckMate 9LA patients with PD-L1 of 1% or more", "checkmate-9la-itt");
cohort(lung, "ftp02-cm9la-squamous", cm9la, "CheckMate 9LA patients with squamous histology", "checkmate-9la-itt");
cohort(lung, "ftp02-cm9la-nonsquamous", cm9la, "CheckMate 9LA patients with non-squamous histology", "checkmate-9la-itt");
cohort(lung, "ftp02-cm9la-keap1mt", cm9la, "CheckMate 9LA patients with a KEAP1-mutant tumour", "checkmate-9la-itt");
cohort(lung, "ftp02-cm9la-keap1wt", cm9la, "CheckMate 9LA patients with tumour tissue showing no KEAP1 mutation", "checkmate-9la-itt");
cohort(lung, "ftp02-cm9la-treated", cm9la, "CheckMate 9LA treated patients in the combination arm", "checkmate-9la-itt", 358);
cohort(lung, "ftp02-cm9la-stopped-trae", cm9la, "CheckMate 9LA patients who stopped the whole combination because of treatment-related side effects", "ftp02-cm9la-treated", 61);

const doublets = ["carboplatin", "cisplatin", "pemetrexed", "paclitaxel"];
const nine: Arms = {
  intervention: ["nivolumab", "ipilimumab", ...doublets], comparator: doublets, comparatorKind: "active",
  regimen: "dual-immunotherapy-plus-two-cycles-vs-four-cycles",
};
const ninePdl1: Arms = { ...nine, assay: "PD-L1 IHC 28-8 pharmDx (tumour cells)" };
const anyStage = (s: Situation): Situation => ({ ...s, clinicalStage: undefined });
const longTail = "Open label, and many people in the chemotherapy group later received an immune drug.";
const oneOfSeveral = "One of several subgroups, with no reported test that the groups differ.";

add(lung, anyStage(NEITHER), nine, "cm9la-6y", ["cm9la-os-6y"],
  "Six years after random assignment, more people were alive with nivolumab, ipilimumab and short chemotherapy than with chemotherapy alone.",
  longTail, { endpoint: os, inference: "rate-description", kind: "rate" });
add(lung, anyStage({ ...NEGATIVE, pdl1Assay: ["28-8"] }), ninePdl1, "cm9la-pdl1neg", ["cm9la-os-6y-pdl1neg"],
  "With no PD-L1 on the tumour, six-year survival was higher with the immunotherapy combination than with chemotherapy.",
  oneOfSeveral, subgroupOs);
add(lung, anyStage({ ...POSITIVE, pdl1Assay: ["28-8"] }), ninePdl1, "cm9la-pdl1pos", ["cm9la-os-6y-pdl1pos"],
  "With PD-L1 on the tumour, six-year survival was also higher with the immunotherapy combination than with chemotherapy.",
  oneOfSeveral, subgroupOs);
add(lung, anyStage(SQUAMOUS), nine, "cm9la-squamous", ["cm9la-os-hr-squamous", "cm9la-os-6y-squamous"],
  "In squamous lung cancer, the immunotherapy combination lengthened survival compared with chemotherapy.", oneOfSeveral, subgroupOs);
add(lung, anyStage({ ...NEITHER, nsclcHistology: ["non-squamous"] }), nine, "cm9la-nonsquamous", ["cm9la-os-hr-nonsquamous", "cm9la-os-6y-nonsquamous"],
  "In non-squamous lung cancer, the immunotherapy combination also lengthened survival compared with chemotherapy.", oneOfSeveral, subgroupOs);
add(lung, anyStage(NEITHER), nine, "cm9la-pfs", ["cm9la-pfs-hr", "cm9la-pfs-6y"],
  "The immunotherapy combination delayed progression or death compared with chemotherapy, and more people remained progression free at six years.",
  longTail, { endpoint: pfs });
const keap1 = "An analysis made after the fact in people with enough tissue; this record cannot express KEAP1 status.";
add(lung, anyStage(NEITHER), nine, "cm9la-keap1mt", ["cm9la-os-hr-keap1mt", "cm9la-os-median-keap1mt"],
  "With a KEAP1 mutation, median survival looked longer with the immunotherapy combination, but the estimate was very uncertain.",
  keap1, { ...subgroupOs, notes: { analysis: exploratory, subgroup: unplanned }, by: { "cm9la-os-hr-keap1mt": { imprecise } } });
add(lung, anyStage(NEITHER), nine, "cm9la-keap1wt", ["cm9la-os-hr-keap1wt", "cm9la-os-median-keap1wt"],
  "Without a KEAP1 mutation, survival favoured the immunotherapy combination.",
  keap1, { ...subgroupOs, notes: { analysis: exploratory, subgroup: unplanned } });
const armOnly: Arms = { intervention: nine.intervention, comparator: [], comparatorKind: "none", regimen: nine.regimen };
add(lung, anyStage(NEITHER), armOnly, "cm9la-stopped", ["cm9la-stopped-os-6y"],
  "Many of those who stopped the combination early because of side effects were still alive at six years.",
  "People have to live long enough on treatment to stop it, so this group is not comparable with everyone else.",
  { endpoint: os, inference: oneArm });
add(lung, anyStage(NEITHER), armOnly, "cm9la-stop", ["cm9la-stop"],
  "A sizeable minority of people stopped every part of the combination because of treatment-related side effects.",
  "Counted in the treated patients of one group only.", { endpoint: stop, inference: oneArm });

// ---------------------------------------------------------------- KEYNOTE-189: five-year report
const kn189 = "keynote-024-189";
cohort(lung, "ftp02-kn189-tps50", kn189, "KEYNOTE-189 patients with a PD-L1 tumour proportion score of 50% or more", "keynote-189-itt");
cohort(lung, "ftp02-kn189-placebo", kn189, "KEYNOTE-189 patients assigned to placebo plus chemotherapy", "keynote-189-itt", 206);
cohort(lung, "ftp02-kn189-safety", kn189, "KEYNOTE-189 patients who received at least one dose", "keynote-189-itt");
cohort(lung, "ftp02-kn189-completers", kn189, "KEYNOTE-189 patients who completed the full course of pembrolizumab", "keynote-189-itt", 57);

const platinum = ["pemetrexed", "carboplatin", "cisplatin"];
const pembro: Arms = {
  intervention: ["pembrolizumab", ...platinum], comparator: platinum, comparatorKind: "placebo",
  regimen: "add-pembrolizumab-to-pemetrexed-and-either-platinum",
};
const crossover = "Many people in the placebo group later received a similar immune drug.";

add(lung, NON_SQUAMOUS, pembro, "kn189-pfs", ["kn189-pfs-hr-5y", "kn189-pfs-5y"],
  "At five years in KEYNOTE-189, adding pembrolizumab to chemotherapy still delayed progression or death in non-squamous lung cancer.",
  "A five-year analysis with no share of the trial's error rate assigned to it.",
  { endpoint: pfs, by: { "kn189-pfs-hr-5y": { analysis: exploratory } } });
add(lung, NON_SQUAMOUS, pembro, "kn189-orr", ["kn189-orr-5y"],
  "In KEYNOTE-189, many more tumours responded when pembrolizumab was added to chemotherapy.",
  "Response is a measure of shrinkage, not of longer life.", { endpoint: orr });
add(lung, NON_SQUAMOUS, pembro, "kn189-pfs2", ["kn189-pfs2-hr", "kn189-pfs2-median", "kn189-pfs2-5y"],
  "In KEYNOTE-189, time until the cancer progressed on the next treatment, or death, was also longer for people first given pembrolizumab.",
  "An exploratory measure that depends on which treatment people received next.",
  { endpoint: pfs, notes: { analysis: exploratory } });
add(lung, { ...HIGH, nsclcHistology: ["non-squamous"], pdl1Assay: ["22c3"] }, { ...pembro, assay: "PD-L1 IHC 22C3 pharmDx (TPS)" }, "kn189-tps50", ["kn189-os-5y-tps50"],
  "In KEYNOTE-189 with high PD-L1, five-year survival was higher when pembrolizumab was added to chemotherapy.",
  "Quoted from the discussion without an interval, and few people were still being followed at that point.",
  { ...subgroupOs, notes: { subgroup: unplanned } });
add(lung, NON_SQUAMOUS, { intervention: platinum, comparator: [], comparatorKind: "none" }, "kn189-crossover", ["kn189-crossover"],
  "In KEYNOTE-189, more than half of the people assigned to placebo went on to receive an immune drug of the same class.",
  "Crossover narrows the survival difference seen between the groups, by an amount this report does not estimate.",
  { endpoint: "treatment-received", inference: "rate-description", kind: "rate" });
add(lung, NON_SQUAMOUS, pembro, "kn189-adverse", ["kn189-any-ae", "kn189-immune"],
  "In KEYNOTE-189, nearly everyone in both groups had side effects, and immune-related reactions were more common with pembrolizumab.",
  "Treatment lasted longer with pembrolizumab, which gives more time for side effects to appear.", safetyRate);
const completerArm: Arms = { intervention: pembro.intervention, comparator: [], comparatorKind: "none", regimen: pembro.regimen };
const selected = "People had to stay well and on treatment for about two years to enter this group, so it describes those who did well.";
add(lung, NON_SQUAMOUS, completerArm, "kn189-completers", ["kn189-done-os", "kn189-done-orr", "kn189-done-free"],
  "In KEYNOTE-189, most people who completed the planned course of pembrolizumab were still alive three years later.", selected,
  { endpoint: os, inference: oneArm, measured: { "kn189-done-orr": orr }, by: { "kn189-done-orr": { endpoint: "Tumour response, not survival." } } });
add(lung, NON_SQUAMOUS, completerArm, "kn189-completers-harm", ["kn189-done-grade34", "kn189-done-immune"],
  "In KEYNOTE-189, severe side effects were common even among people who completed the whole course.", selected,
  { endpoint: ae, inference: oneArm });

export const pool02ThoracicGynaeBackfill: Record<string, SliceAddition> = {
  "metastatic-nsclc": lung, "ovarian-recurrent": ovarian,
};
