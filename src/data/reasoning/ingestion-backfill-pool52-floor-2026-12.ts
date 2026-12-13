import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./hnscc-treatment/bindings";
import { cps0, cps1, cps119, cps20, first, rm } from "./hnscc-treatment/situations";
import { MHSPC } from "./metastatic-prostate/situations";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR } from "./rcc-treatment/situations";

// Europe PMC fullTextXML, SHA-256 of the source bytes before parsing.
// PMC11046044 fdf84e487c87da73dce99748cac5566f908542142921b02ca9bd925cb53c896a
// PMC9287281 161078225f5585b014caa3c90f151cbe2cbe7926bfc8966fe4f9e0e630658e7b
// PMC9902012 6b369982132b0e04f31c653b1daf2a9055db3e4c865e386d20d5ac6d4bafb4c5
// PMC9113211 343e06d0d90aadba9f72392b12b1c14a82daea1e80916beff26f4e796d9e4e3c

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const kidney = addition([
  { id: "p52-renal-responders", trial: "checkmate-9er", containedIn: "cm9er-itt", description: "CheckMate 9ER patients with a confirmed complete or partial response on central review." },
]);
const headNeck = addition([
  ...(["mono", "combo"] as const).flatMap(arm => ["taxane", "non-taxane"].map(next => ({
    id: "p52-hn-" + arm + "-" + next, trial: "keynote-048", containedIn: "hn-k048",
    description: "KEYNOTE-048, " + (arm === "mono" ? "monotherapy" : "combination") + " comparison, patients receiving " + next + " therapy next.",
  }))),
  { id: "p52-hn-treated", trial: "keynote-048", containedIn: "hn-k048", description: "KEYNOTE-048 patients who received at least one dose of study treatment." },
  { id: "p52-hn-retreat", trial: "keynote-048", containedIn: "p52-hn-treated", n: 11, description: "Selected KEYNOTE-048 patients who received a second course of pembrolizumab after initial monotherapy or combination therapy." },
  { id: "p52-hn-cps0-combo", trial: "keynote-048", containedIn: "hn-k048-cps0", description: "KEYNOTE-048 PD-L1 CPS below 1 subgroup, pembrolizumab plus chemotherapy versus concurrently enrolled cetuximab plus chemotherapy." },
  { id: "p52-hn-cps119-combo", trial: "keynote-048", containedIn: "hn-k048-cps119", description: "KEYNOTE-048 PD-L1 CPS 1 to 19 subgroup, pembrolizumab plus chemotherapy versus concurrently enrolled cetuximab plus chemotherapy." },
]);
const prostate = addition([]);

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay" | "regimen"> & {
  slice: SliceAddition;
  situation: Situation;
};

function renal(situation: Situation): Design {
  return { slice: kidney, situation, intervention: ["nivolumab", "cabozantinib"], comparator: ["sunitinib"], comparatorKind: "active" };
}

function keynote(arm: "mono" | "combo", situation: Situation): Design {
  return {
    slice: headNeck, situation, ...arms[arm], comparatorKind: "active",
    assay: situation.hnsccCps ? "PD-L1 IHC 22C3 pharmDx (CPS)" : undefined,
  };
}

const designs: Record<string, Design> = {
  renal: renal(FIRST_LINE),
  intermediate: renal({ ...FIRST_LINE, imdcRisk: ["intermediate"] }),
  poor: renal({ ...FIRST_LINE, imdcRisk: ["poor"] }),
  fav: renal(FIRST_LINE_FAVORABLE),
  ip: renal(FIRST_LINE_INTERMEDIATE_POOR),
  mono: keynote("mono", first), combo: keynote("combo", first),
  mono0: keynote("mono", cps0), combo0: keynote("combo", cps0),
  mono119: keynote("mono", cps119), combo119: keynote("combo", cps119),
  mono1: keynote("mono", cps1), combo1: keynote("combo", cps1),
  mono20: keynote("mono", cps20), combo20: keynote("combo", cps20),
  retreat: { slice: headNeck, situation: rm, intervention: ["pembrolizumab"], comparator: [], comparatorKind: "none", regimen: "Second course of pembrolizumab" },
  arch: { slice: prostate, situation: MHSPC, intervention: ["enzalutamide"], comparator: [], comparatorKind: "placebo", regimen: "Androgen deprivation in both groups" },
};

const limits = {
  renalPfs: "Blinded central review assessed progression. This update follows the same patients as the original report and cannot provide independent confirmation.",
  renalOs: "More patients assigned sunitinib later received systemic therapy. Survival reflects those later treatments too.",
  renalRisk: "The IMDC groups were prespecified but exploratory. The combined group overlaps the individual risk groups. These estimates cannot establish that treatment effects differ by risk.",
  renalResponse: "Central review required confirmation of tumour shrinkage. A scan result alone cannot establish longer survival.",
  duration: "Only responders contribute to duration of response. Treatment affected who responded, so these groups no longer preserve randomisation.",
  renalSafety: "The trial was open label and exposure was longer with combination therapy. These percentages do not account for differences in time on treatment.",
  renalStop: "Stopping either drug counted. Some people continued the other drug, so this rate cannot tell us how many stopped both.",
  renalOff: "The investigators counted discontinuation of combination therapy only after both drugs stopped. Stopping one drug alone did not qualify.",
  immune: "The study counted immune-mediated events for up to 100 days after the last dose. These events could overlap with other categories of harm.",
  renalNext: "Later treatment depended on progression, tolerability and clinical choices. The trial did not randomise the next therapy.",
  sequence: "Patients entered this post hoc subgroup by the next therapy they received. Selection after randomisation and different scan schedules can distort this comparison. The study did not randomise treatment sequences.",
  pattern: "The authors described a trend from separate subgroup estimates. The investigators used no interaction term, so this cannot establish a predictive threshold.",
  low: "These unplanned CPS subgroups were small. The investigators reported nominal tests without adjustment for multiple comparisons and did not test for an interaction.",
  lowWide: "The interval includes no difference. These unplanned groups were small, and the investigators did not test for an interaction or adjust for multiple comparisons.",
  high: "This analysis used a planned CPS group. The interval for the hazard ratio includes no difference and cannot establish a progression benefit.",
  long: "This longer follow-up was exploratory, without adjustment for multiple comparisons. The combination comparison used controls enrolled while that arm was open.",
  longResponse: "The post hoc update used central review and overlapping CPS groups. Response rates alone cannot establish how long people lived.",
  hnSafety: "Only treated patients contributed. The safety summary uses the full treated control arm, while efficacy comparisons with combination therapy used concurrent controls.",
  hnNext: "This post hoc count describes care after discontinuation. Later treatment was chosen after randomisation and may also affect survival.",
  retreat: "Only a small selected group received another course. Investigators assessed retreatment response, while central review assessed initial response.",
  cross: "Patients in the placebo group could switch to enzalutamide after unblinding. Subsequent therapy can affect the observed survival difference.",
  adjusted: "The rank-preserving model estimates what might have happened without crossover. Its assumptions cannot be checked by randomisation alone.",
  sites: "The exploratory groups were too small to establish different treatment effects by site of spread.",
  next: "The timing of further treatment depends on clinical decisions and access to therapy. Crossover was permitted after unblinding.",
  psa: "PSA progression is a blood test outcome. It cannot establish whether symptoms worsened or whether people lived longer.",
};

const rows: [string, string, Endpoint, string, keyof typeof limits][] = [
  ["p52-renal-pfs-hr", "renal", "progression-free-survival", "The hazard ratio for progression or death was 0.59 (95% CI 0.49 to 0.71) with nivolumab plus cabozantinib versus sunitinib.", "renalPfs"],
  ["p52-renal-pfs-med", "renal", "progression-free-survival", "Median progression-free survival was 16.6 months with nivolumab plus cabozantinib and 8.4 months with sunitinib.", "renalPfs"],
  ["p52-renal-os-med", "renal", "overall-survival", "Median overall survival was 49.5 months with nivolumab plus cabozantinib and 35.5 months with sunitinib.", "renalOs"],
  ["p52-renal-pfs-36", "renal", "progression-free-survival", "At 36 months, estimated progression-free survival was 23.2% with nivolumab plus cabozantinib and 11.3% with sunitinib.", "renalPfs"],
  ["p52-renal-os-36", "renal", "overall-survival", "At 36 months, estimated overall survival was 58.7% with nivolumab plus cabozantinib and 49.5% with sunitinib.", "renalOs"],
  ["p52-renal-pfs-intermediate", "intermediate", "progression-free-survival", "In the IMDC intermediate risk group, the hazard ratio for progression or death with nivolumab plus cabozantinib versus sunitinib was 0.63 (95% CI 0.49 to 0.8).", "renalRisk"],
  ["p52-renal-pfs-poor", "poor", "progression-free-survival", "In the IMDC poor risk group, the hazard ratio for progression or death with nivolumab plus cabozantinib versus sunitinib was 0.37 (95% CI 0.24 to 0.57).", "renalRisk"],
  ["p52-renal-orr", "renal", "objective-response", "Confirmed objective response occurred in 56% with nivolumab plus cabozantinib and 28% with sunitinib.", "renalResponse"],
  ["p52-renal-cr-all", "renal", "complete-response", "Across all randomised patients, complete response was the best response in 13.3% with nivolumab plus cabozantinib and 4.9% with sunitinib.", "renalResponse"],
  ["p52-renal-pd-all", "renal", "objective-response", "Across all randomised patients, progressive disease was the best response in 6.5% with nivolumab plus cabozantinib and 14% with sunitinib.", "renalResponse"],
  ["p52-renal-cr-fav", "fav", "complete-response", "In the IMDC favourable risk group, complete response was the best response in 16.2% with nivolumab plus cabozantinib and 9.7% with sunitinib.", "renalRisk"],
  ["p52-renal-pd-fav", "fav", "objective-response", "In the IMDC favourable risk group, progressive disease was the best response in 2.7% with nivolumab plus cabozantinib and 2.8% with sunitinib.", "renalRisk"],
  ["p52-renal-cr-ip", "ip", "complete-response", "In the IMDC intermediate or poor risk group, complete response was the best response in 12.4% with nivolumab plus cabozantinib and 3.5% with sunitinib.", "renalRisk"],
  ["p52-renal-pd-ip", "ip", "objective-response", "In the IMDC intermediate or poor risk group, progressive disease was the best response in 7.6% with nivolumab plus cabozantinib and 17.2% with sunitinib.", "renalRisk"],
  ["p52-renal-dor", "renal", "objective-response", "Among responders, median response duration was 22.1 months with nivolumab plus cabozantinib and 16.1 months with sunitinib.", "duration"],
  ["p52-renal-any", "renal", "adverse-event", "Any-grade treatment-related adverse events occurred in 97.2% with nivolumab plus cabozantinib and 93.1% with sunitinib.", "renalSafety"],
  ["p52-renal-severe", "renal", "adverse-event", "Grade 3 or higher treatment-related adverse events occurred in 66.9% with nivolumab plus cabozantinib and 55.3% with sunitinib.", "renalSafety"],
  ["p52-renal-diarrhoea", "renal", "adverse-event", "Any-grade treatment-related diarrhoea occurred in 59.4% with nivolumab plus cabozantinib and 46.3% with sunitinib.", "renalSafety"],
  ["p52-renal-hand-foot", "renal", "adverse-event", "Any-grade treatment-related hand-foot syndrome occurred in 38.8% with nivolumab plus cabozantinib and 41.9% with sunitinib.", "renalSafety"],
  ["p52-renal-hypertension", "renal", "adverse-event", "Grade 3 or higher treatment-related hypertension occurred in 12.8% with nivolumab plus cabozantinib and 12.5% with sunitinib.", "renalSafety"],
  ["p52-renal-hand-foot-severe", "renal", "adverse-event", "Grade 3 or higher treatment-related hand-foot syndrome occurred in 7.8% with nivolumab plus cabozantinib and 8.1% with sunitinib.", "renalSafety"],
  ["p52-renal-stop", "renal", "treatment-discontinuation", "Discontinuation of any study drug for treatment-related adverse events occurred in 27.5% with nivolumab plus cabozantinib and 10.6% with sunitinib.", "renalStop"],
  ["p52-renal-hypothyroidism", "renal", "adverse-event", "Any-grade immune-mediated hypothyroidism occurred in 27.8% with nivolumab plus cabozantinib and 9.7% with sunitinib.", "immune"],
  ["p52-renal-liver", "renal", "adverse-event", "Grade 3 or higher immune-mediated liver toxicity occurred in 2.2% with nivolumab plus cabozantinib and 0.3% with sunitinib.", "immune"],
  ["p52-renal-progression-stop", "renal", "treatment-discontinuation", "Discontinuation for disease progression occurred in 48.1% with nivolumab plus cabozantinib and 62.8% with sunitinib.", "renalOff"],
  ["p52-renal-toxicity-stop", "renal", "treatment-discontinuation", "Discontinuation for study drug toxicity occurred in 10% with nivolumab plus cabozantinib and 11.6% with sunitinib.", "renalOff"],
  ["p52-renal-off", "renal", "treatment-discontinuation", "Median time to stopping all study treatment was 21.8 months with nivolumab plus cabozantinib and 8.4 months with sunitinib.", "renalOff"],
  ["p52-renal-next", "renal", "treatment-received", "Subsequent systemic anticancer therapy was given to 25.1% assigned nivolumab plus cabozantinib and 40.5% assigned sunitinib.", "renalNext"],
  ["p52-renal-next-time", "renal", "time-to-treatment", "Median time from stopping all study drugs to subsequent therapy or death was 4 months with nivolumab plus cabozantinib and 2.1 months with sunitinib.", "renalNext"],
  ["p52-low-mono0-median", "mono0", "overall-survival", "For PD-L1 CPS below 1, median overall survival was 7.9 months with pembrolizumab alone and 11.3 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono0-year", "mono0", "overall-survival", "For PD-L1 CPS below 1, estimated survival at 12 months was 39% with pembrolizumab alone and 49% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono0-pfs", "mono0", "progression-free-survival", "For PD-L1 CPS below 1, median progression-free survival was 2.1 months with pembrolizumab alone and 6.2 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono0-hr", "mono0", "progression-free-survival", "In the lower CPS subgroup, the hazard ratio for progression or death with pembrolizumab alone versus cetuximab plus chemotherapy was 4.31 (95% CI 2.63 to 7.08).", "low"],
  ["p52-low-mono0-orr", "mono0", "objective-response", "For PD-L1 CPS below 1, the objective response rate was 4.5% with pembrolizumab alone and 42.2% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono0-partial", "mono0", "objective-response", "For PD-L1 CPS below 1, partial response was reported in 4.5% with pembrolizumab alone and 40% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono0-stable", "mono0", "objective-response", "For PD-L1 CPS below 1, stable disease was reported in 22.7% with pembrolizumab alone and 40% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono119-median", "mono119", "overall-survival", "For PD-L1 CPS 1 to 19, median overall survival was 10.8 months with pembrolizumab alone and 10.1 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono119-year", "mono119", "overall-survival", "For PD-L1 CPS 1 to 19, estimated survival at 12 months was 44% with pembrolizumab alone and 42% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono119-pfs", "mono119", "progression-free-survival", "For PD-L1 CPS 1 to 19, median progression-free survival was 2.2 months with pembrolizumab alone and 4.9 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono119-hr", "mono119", "progression-free-survival", "In the intermediate CPS subgroup, the hazard ratio for progression or death with pembrolizumab alone versus cetuximab plus chemotherapy was 1.25 (95% CI 0.96 to 1.61).", "lowWide"],
  ["p52-low-mono119-orr", "mono119", "objective-response", "For PD-L1 CPS 1 to 19, the objective response rate was 14.5% with pembrolizumab alone and 33.8% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono119-partial", "mono119", "objective-response", "For PD-L1 CPS 1 to 19, partial response was reported in 11.3% with pembrolizumab alone and 31.6% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono119-stable", "mono119", "objective-response", "For PD-L1 CPS 1 to 19, stable disease was reported in 25.8% with pembrolizumab alone and 30.8% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-mono119-complete", "mono119", "complete-response", "For PD-L1 CPS 1 to 19, complete response was reported in 3.2% with pembrolizumab alone and 2.3% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo0-median", "combo0", "overall-survival", "For PD-L1 CPS below 1, median overall survival was 11.3 months with pembrolizumab plus chemotherapy and 10.7 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo0-year", "combo0", "overall-survival", "For PD-L1 CPS below 1, estimated survival at 12 months was 41% with pembrolizumab plus chemotherapy and 47% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo0-pfs", "combo0", "progression-free-survival", "For PD-L1 CPS below 1, median progression-free survival was 4.7 months with pembrolizumab plus chemotherapy and 6.2 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo0-hr", "combo0", "progression-free-survival", "In the lower CPS subgroup, the hazard ratio for progression or death with pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy was 1.46 (95% CI 0.93 to 2.3).", "lowWide"],
  ["p52-low-combo0-orr", "combo0", "objective-response", "For PD-L1 CPS below 1, the objective response rate was 30.8% with pembrolizumab plus chemotherapy and 39.5% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo0-partial", "combo0", "objective-response", "For PD-L1 CPS below 1, partial response was reported in 28.2% with pembrolizumab plus chemotherapy and 37.2% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo0-stable", "combo0", "objective-response", "For PD-L1 CPS below 1, stable disease was reported in 35.9% with pembrolizumab plus chemotherapy and 41.9% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo0-complete", "combo0", "complete-response", "For PD-L1 CPS below 1, complete response was reported in 2.6% with pembrolizumab plus chemotherapy and 2.3% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo119-median", "combo119", "overall-survival", "For PD-L1 CPS 1 to 19, median overall survival was 12.7 months with pembrolizumab plus chemotherapy and 9.9 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo119-year", "combo119", "overall-survival", "For PD-L1 CPS 1 to 19, estimated survival at 12 months was 53% with pembrolizumab plus chemotherapy and 41% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo119-pfs", "combo119", "progression-free-survival", "For PD-L1 CPS 1 to 19, median progression-free survival was 4.9 months with pembrolizumab plus chemotherapy and 4.9 months with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo119-hr", "combo119", "progression-free-survival", "In the intermediate CPS subgroup, the hazard ratio for progression or death with pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy was 0.93 (95% CI 0.71 to 1.21).", "lowWide"],
  ["p52-low-combo119-orr", "combo119", "objective-response", "For PD-L1 CPS 1 to 19, the objective response rate was 29.3% with pembrolizumab plus chemotherapy and 33.6% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo119-partial", "combo119", "objective-response", "For PD-L1 CPS 1 to 19, partial response was reported in 25.9% with pembrolizumab plus chemotherapy and 31.2% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo119-stable", "combo119", "objective-response", "For PD-L1 CPS 1 to 19, stable disease was reported in 30.2% with pembrolizumab plus chemotherapy and 31.2% with cetuximab plus chemotherapy.", "low"],
  ["p52-low-combo119-complete", "combo119", "complete-response", "For PD-L1 CPS 1 to 19, complete response was reported in 3.4% with pembrolizumab plus chemotherapy and 2.4% with cetuximab plus chemotherapy.", "low"],
  ["p52-high-mono-median", "mono20", "progression-free-survival", "For PD-L1 CPS of at least 20, median progression-free survival was 3.4 months with pembrolizumab alone and 5.3 months with cetuximab plus chemotherapy.", "high"],
  ["p52-high-mono-hr", "mono20", "progression-free-survival", "For PD-L1 CPS of at least 20, the hazard ratio for progression or death was 0.99 (95% CI 0.76 to 1.29) with pembrolizumab alone versus cetuximab plus chemotherapy.", "high"],
  ["p52-high-combo-median", "combo20", "progression-free-survival", "For PD-L1 CPS of at least 20, median progression-free survival was 5.8 months with pembrolizumab plus chemotherapy and 5.3 months with cetuximab plus chemotherapy.", "high"],
  ["p52-high-combo-hr", "combo20", "progression-free-survival", "For PD-L1 CPS of at least 20, the hazard ratio for progression or death was 0.76 (95% CI 0.58 to 1.01) with pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy.", "high"],
  ["p52-low-pattern", "combo", "overall-survival", "The authors described a trend toward greater pembrolizumab efficacy at higher PD-L1 expression, without a formal test of whether survival effects varied by score.", "pattern"],
  ["p52-long-mono20-os", "mono20", "overall-survival", "For PD-L1 CPS of at least 20, median overall survival was 14.9 months with pembrolizumab alone and 10.8 months with cetuximab plus chemotherapy.", "long"],
  ["p52-long-mono20-orr", "mono20", "objective-response", "For PD-L1 CPS of at least 20, the objective response rate was 23.3% with pembrolizumab alone and 36.1% with cetuximab plus chemotherapy.", "longResponse"],
  ["p52-long-mono1-os", "mono1", "overall-survival", "For PD-L1 CPS of at least 1, median overall survival was 12.3 months with pembrolizumab alone and 10.4 months with cetuximab plus chemotherapy.", "long"],
  ["p52-long-mono1-orr", "mono1", "objective-response", "For PD-L1 CPS of at least 1, the objective response rate was 19.1% with pembrolizumab alone and 34.9% with cetuximab plus chemotherapy.", "longResponse"],
  ["p52-long-mono-os", "mono", "overall-survival", "For the total comparison population, median overall survival was 11.5 months with pembrolizumab alone and 10.7 months with cetuximab plus chemotherapy.", "long"],
  ["p52-long-mono-orr", "mono", "objective-response", "For the total comparison population, the objective response rate was 16.9% with pembrolizumab alone and 36% with cetuximab plus chemotherapy.", "longResponse"],
  ["p52-long-mono-any", "mono", "adverse-event", "Any-grade treatment-related adverse events occurred in 58.3% with pembrolizumab alone and 96.9% with cetuximab plus chemotherapy.", "hnSafety"],
  ["p52-long-mono-severe", "mono", "adverse-event", "Grade 3 or higher treatment-related adverse events occurred in 17% with pembrolizumab alone and 69.3% with cetuximab plus chemotherapy.", "hnSafety"],
  ["p52-long-mono-next", "mono", "treatment-received", "After pembrolizumab alone versus cetuximab plus chemotherapy, 49.8% versus 53.7% received further therapy.", "hnNext"],
  ["p52-long-mono-taxane", "mono", "progression-free-survival", "Among those receiving taxane-containing therapy next, the observed hazard ratio for progression on that therapy or death was 0.96 (95% CI 0.7 to 1.32) for initial pembrolizumab alone versus cetuximab plus chemotherapy.", "sequence"],
  ["p52-long-mono-non-taxane", "mono", "progression-free-survival", "Among those receiving non-taxane therapy next, the observed hazard ratio for progression on that therapy or death was 1.38 (95% CI 1.02 to 1.87) for initial pembrolizumab alone versus cetuximab plus chemotherapy.", "sequence"],
  ["p52-long-combo20-os", "combo20", "overall-survival", "For PD-L1 CPS of at least 20, median overall survival was 14.7 months with pembrolizumab plus chemotherapy and 11.1 months with cetuximab plus chemotherapy.", "long"],
  ["p52-long-combo20-orr", "combo20", "objective-response", "For PD-L1 CPS of at least 20, the objective response rate was 43.7% with pembrolizumab plus chemotherapy and 38.2% with cetuximab plus chemotherapy.", "longResponse"],
  ["p52-long-combo1-os", "combo1", "overall-survival", "For PD-L1 CPS of at least 1, median overall survival was 13.6 months with pembrolizumab plus chemotherapy and 10.6 months with cetuximab plus chemotherapy.", "long"],
  ["p52-long-combo1-orr", "combo1", "objective-response", "For PD-L1 CPS of at least 1, the objective response rate was 37.2% with pembrolizumab plus chemotherapy and 35.7% with cetuximab plus chemotherapy.", "longResponse"],
  ["p52-long-combo-os", "combo", "overall-survival", "For the total comparison population, median overall survival was 13 months with pembrolizumab plus chemotherapy and 10.7 months with cetuximab plus chemotherapy.", "long"],
  ["p52-long-combo-orr", "combo", "objective-response", "For the total comparison population, the objective response rate was 36.3% with pembrolizumab plus chemotherapy and 36.3% with cetuximab plus chemotherapy.", "longResponse"],
  ["p52-long-combo-any", "combo", "adverse-event", "Any-grade treatment-related adverse events occurred in 95.7% with pembrolizumab plus chemotherapy and 96.9% with cetuximab plus chemotherapy.", "hnSafety"],
  ["p52-long-combo-severe", "combo", "adverse-event", "Grade 3 or higher treatment-related adverse events occurred in 71.7% with pembrolizumab plus chemotherapy and 69.3% with cetuximab plus chemotherapy.", "hnSafety"],
  ["p52-long-combo-next", "combo", "treatment-received", "After pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy, 42.3% versus 52.9% received further therapy.", "hnNext"],
  ["p52-long-combo-taxane", "combo", "progression-free-survival", "Among those receiving taxane-containing therapy next, the observed hazard ratio for progression on that therapy or death was 0.67 (95% CI 0.48 to 0.93) for initial pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy.", "sequence"],
  ["p52-long-combo-non-taxane", "combo", "progression-free-survival", "Among those receiving non-taxane therapy next, the observed hazard ratio for progression on that therapy or death was 0.87 (95% CI 0.61 to 1.24) for initial pembrolizumab plus chemotherapy versus cetuximab plus chemotherapy.", "sequence"],
  ["p52-long-retreat", "retreat", "objective-response", "On a second course of pembrolizumab, 3 of 11 patients had an objective response by investigator review (27.3%, 95% CI 6.0 to 61.0).", "retreat"],
  ["p52-arch-os-24", "arch", "overall-survival", "At 24 months, estimated survival was 86% with enzalutamide and 82% with placebo, both with androgen deprivation.", "cross"],
  ["p52-arch-os-36", "arch", "overall-survival", "At 36 months, estimated survival was 78% with enzalutamide and 69% with placebo, both with androgen deprivation.", "cross"],
  ["p52-arch-os-48", "arch", "overall-survival", "At 48 months, estimated survival was 71% with enzalutamide and 57% with placebo, both with androgen deprivation.", "cross"],
  ["p52-arch-os-med", "arch", "overall-survival", "Neither group had reached median overall survival at the final planned analysis.", "cross"],
  ["p52-arch-adjusted-hr", "arch", "overall-survival", "After adjustment for crossover, the estimated hazard ratio for death with enzalutamide versus placebo was 0.57 (95% CI 0.45 to 0.70).", "adjusted"],
  ["p52-arch-adjusted-med", "arch", "overall-survival", "The crossover model estimated median survival of 47.7 months with placebo, while the median with enzalutamide was not reached.", "adjusted"],
  ["p52-arch-sites", "arch", "overall-survival", "The authors described broadly consistent survival results across sites of spread, with exceptions in small groups with only lymph node disease or visceral metastases.", "sites"],
  ["p52-arch-next-hr", "arch", "time-to-treatment", "The hazard ratio for starting the first subsequent anticancer treatment was 0.38 (95% CI 0.31 to 0.48) with enzalutamide versus placebo.", "next"],
  ["p52-arch-next-med", "arch", "time-to-treatment", "Median time to the first subsequent anticancer treatment was not reached with enzalutamide and was 40.5 months with placebo.", "next"],
  ["p52-arch-further", "arch", "treatment-received", "After stopping assigned treatment, 23% assigned enzalutamide and 38% assigned placebo received subsequent life-prolonging therapy outside the crossover count.", "cross"],
  ["p52-arch-psa", "arch", "biochemical-or-clinical-failure", "PSA progression was reported in 20% assigned enzalutamide and 45% assigned placebo, both with androgen deprivation.", "psa"],
];

// Both KEYNOTE-048 publications share the same randomised cohorts.
const reports = ["38642472", "35333599", "36219809", "35420921"];
const results = new Map(reports.flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, design, endpoint, statement, caveat] of rows) {
  const r = results.get(result);
  if (!r) throw new Error("Missing full-text result " + result);
  const { slice, situation, comparatorKind, ...treatment } = designs[design];
  const single = comparatorKind === "none";
  const safety = r.endpointType === "safety";
  const descriptive = safety || r.kind === "reported-percentage" || r.subgroup?.formedAt === "after-randomization"
    || r.analysisMethod === "rpsft" || r.analysisSet === "as-treated" || r.kind === "effect-modification-claim";
  const limit = limits[caveat];
  const applicability: Record<string, string> = {};
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (!descriptive && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  const claim = result + "-claim";
  slice.bindings.push({ result, population: situation, endpoint, comparatorKind, ...treatment });
  slice.claims.push({
    id: claim, situation, statement, ...treatment, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : descriptive ? "rate" : "effect",
    evidence: [{
      result, direction: "supports", applicability,
      inference: single ? "single-arm" : descriptive ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    }],
  });
  slice.defeaters.push({
    id: result + (single ? "-no-control" : "-limit"), target: { claim }, basis: { result },
    status: single ? "open" : "residual", kind: "undercutting",
    statement: single ? "There was no control group for retreatment. " + limit : limit,
  });
}

const additions: Record<string, SliceAddition> = {
  "rcc-treatment": kidney,
  "hnscc-treatment": headNeck,
  "metastatic-prostate": prostate,
};

export function appendPool52(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
