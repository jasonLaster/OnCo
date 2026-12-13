import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./metastatic-nsclc/bindings";
import { HIGH, SQUAMOUS } from "./metastatic-nsclc/situations";
import { germlineBrca, noGermlineBrca, sensitive } from "./ovarian-recurrent/situations";
import results from "../paper-results-fulltext-pool77-thoracic-gynae-2026-12.json";

// SHA-256 of the raw Europe PMC fullTextXML before parsing.
// PMC8280089 e31b0611b2beab1da208cb24d6463aa73a29f625fff21b46eadbf638affa02f4
// PMC10082300 eecc0e3e2fcd1677ed0353b0e36af931fda216fedf69208e17091d1fef6074dc
// PMC7903311 e083750e5a959eab97dc780538505a02fe057e1b3ba45aa8488fbb32d82ac2f4
// PMC11090914 0f35060a155a287dd63e07839dc17d95e8dc03ea8e3882a134131d58ab7f539a

// Like the Wave 9H join, enrich anonymous extractions in their original slots.
// Guard the join against a reordered batch or a result already claimed elsewhere.
// The XML rows carry the verified span, cohort, clock and analysis population.
// Named results, including previously wired primary estimates, remain untouched.
const legacy: Record<string, [number, string, string]> = {
  "p77-k-os": [1, "median-time-to-event", "At data cutoff, 103 patients (66.9%) in the pemb"],
  "p77-k-pfs": [3, "median-time-to-event", "Median PFS was 7.7 months (95% CI, 6.1 to 10.2 m"],
  "p77-k-pfs-three": [5, "landmark-rate", "Kaplan-Meier estimates of PFS at 3 and 5 years w"],
  "p77-k-orr": [6, "observed-proportion", "The ORR by investigator review was 46.1% (71 of "],
  "p77-k-dor": [7, "median-time-to-event", "Median duration of response was 29.1 months (ran"],
  "p77-k-pfs2-hr": [8, "relative-effect", "Median PFS2 (time from randomization to subseque"],
  "p77-k-pfs2": [9, "median-time-to-event", "Median PFS2 (time from randomization to subseque"],
  "p77-k-fatal": [11, "event-count", "There were two treatment-related deaths in the p"],
  "p77-k-severe-immune": [12, "reported-percentage", "Immune-mediated AEs and infusion reactions (irre"],
  "p77-k-completion": [13, "observed-proportion", "Among the patients initially assigned to pembrol"],
  "p77-k-done-os": [14, "landmark-rate", "At data cutoff, 32 of 39 patients were alive and"],
  "p77-k-again-pr": [15, "observed-proportion", "Twelve patients received a second course of pemb"],
  "p77-s-pfs-hr": [2, "relative-effect", "OS was improved with pembrolizumab plus chemothe"],
  "p77-s-pfs-five": [3, "landmark-rate", "OS was improved with pembrolizumab plus chemothe"],
  "p77-s-orr": [4, "reported-percentage", "The ORR (95% CI) was 62.2% (56.2 to 68.0) and 38"],
  "p77-s-dor": [5, "median-time-to-event", "The median (range) DOR was 9.0 (1.3+ to 61.5+) m"],
  "p77-s-pfs2-hr": [6, "relative-effect", "Median PFS2 was longer for pembrolizumab plus ch"],
  "p77-s-pfs2-five": [7, "landmark-rate", "Median PFS2 was longer for pembrolizumab plus ch"],
  "p77-s-done-orr": [9, "reported-percentage", "Among patients randomly assigned to pembrolizuma"],
  "p77-s-done-os": [10, "landmark-rate", "The 3-year OS rate after completion of 35 cycles"],
  "p77-n-os-hr": [1, "relative-effect", "Median OS in the overall population was 51.5 mon"],
  "p77-n-mut-os-hr": [3, "relative-effect", "In patients with germline BRCA mutations, median"],
  "p77-n-mut-os": [2, "median-time-to-event", "In patients with germline BRCA mutations, median"],
  "p77-n-wt-os-hr": [5, "relative-effect", "In those without germline BRCA mutation, median "],
  "p77-n-wt-os": [4, "median-time-to-event", "In those without germline BRCA mutation, median "],
  "p77-n-cfi": [6, "median-time-to-event", "In the overall population, median CFI was 19.7 m"],
  "p77-n-cfi-hr": [7, "relative-effect", "In the overall population, median CFI was 19.7 m"],
  "p77-n-tfst": [8, "median-time-to-event", "median TFST was 16.6 months (95% CI, 13.1–19.8) "],
  "p77-n-tfst-hr": [9, "relative-effect", "median TFST was 16.6 months (95% CI, 13.1–19.8) "],
  "p77-n-pfs2": [10, "median-time-to-event", "median PFS-2 was 27.5 months (95% CI, 22.0–33.7)"],
  "p77-n-pfs2-hr": [11, "relative-effect", "median PFS-2 was 27.5 months (95% CI, 22.0–33.7)"],
  "p77-n-long": [12, "reported-percentage", "In the niraparib group, 17 (9.6%) patients (6 [9"],
  "p77-n-later": [15, "reported-percentage", "At least one subsequent anti-cancer therapy 131 "],
  "p77-n-later-parp": [16, "reported-percentage", "At least one subsequent anti-cancer therapy 131 "],
  "p77-i-pfs": [14, "median-time-to-event", "In 2016 the primary trial outcome measure was re"],
  "p77-i-os": [0, "median-time-to-event", "The median survival in arm A was 19.9 months [95"],
  "p77-i-deaths": [4, "observed-proportion", "At this point 106/118 (90%) deaths in arm A and "],
  "p77-i-rmst": [2, "restricted-mean-time", "increased time until death over a period of 6 ye"],
  "p77-i-b-os": [3, "median-time-to-event", "A similar number of deaths occurred (90%:156/174"],
  "p77-i-diagnosis": [13, "median-time-to-event", "the median survival time from histological diagn"],
  "p77-i-tfst-hr": [6, "relative-effect", "Cediranib as a maintenance treatment prolonged t"],
  "p77-i-tfst": [7, "median-time-to-event", "the difference in the median time from randomisa"],
  "p77-i-mean-tfst": [5, "continuous-summary", "Cediranib as a maintenance treatment prolonged t"],
  "p77-i-on-12": [9, "observed-proportion", "Arm A (118) | Arm B (174) | Arm C (164); On trea"],
  "p77-i-on-18": [10, "observed-proportion", "Arm A (118) | Arm B (174) | Arm C (164); On trea"],
};

export function appendPool77Results(byPmid: Record<string, unknown[]>) {
  for (const [pmid, rows] of Object.entries(results)) {
    const merged = byPmid[pmid];
    for (const row of rows) {
      const match = legacy[row.id];
      if (!match) {
        merged.push(row);
        continue;
      }
      const [index, kind, prefix] = match;
      const prior = merged[index] as { id?: string; kind: string; source: { text: string } };
      if (prior?.kind !== kind || prior.id || !prior.source.text.startsWith(prefix)) {
        throw new Error("Check legacy extraction for " + row.id);
      }
      merged[index] = row;
    }
  }
}

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const lung = addition([
  { id: "p77-k-arm", description: "KEYNOTE-024, assigned to pembrolizumab", containedIn: "keynote-024-itt", trial: "keynote-024-189", n: 154 },
  { id: "p77-k-done", description: "KEYNOTE-024, completed 35 cycles of pembrolizumab", containedIn: ["p77-k-arm", "keynote024-safety-cohort"], trial: "keynote-024-189", n: 39 },
  { id: "p77-k-response", description: "KEYNOTE-024, patients with an objective response", containedIn: "keynote-024-itt", trial: "keynote-024-189", n: 118 },
  { id: "p77-s-arm", description: "KEYNOTE-407, assigned to pembrolizumab plus chemotherapy", containedIn: "keynote-407-itt", trial: "keynote-407", n: 278 },
  { id: "p77-s-done", description: "KEYNOTE-407, completed 35 cycles of pembrolizumab", containedIn: ["p77-s-arm", "keynote407-safety-cohort"], trial: "keynote-407", n: 55 },
  { id: "p77-s-response", description: "KEYNOTE-407, patients with an objective response", containedIn: "keynote-407-itt", trial: "keynote-407" },
  { id: "p77-k-sd", description: "KEYNOTE-024, best response of stable disease", containedIn: "keynote-024-itt", trial: "keynote-024-189" },
  { id: "p77-k-stop", description: "KEYNOTE-024, stopped pembrolizumab for a treatment-related adverse event", containedIn: ["p77-k-arm", "keynote024-safety-cohort"], trial: "keynote-024-189", n: 21 },
  { id: "p77-k-again", description: "KEYNOTE-024, received a second course of pembrolizumab", containedIn: "p77-k-arm", trial: "keynote-024-189", n: 12 },
  { id: "p77-k-reported", description: "KEYNOTE-024, denominator printed for completion of pembrolizumab treatment", containedIn: "keynote-024-itt", trial: "keynote-024-189", n: 151, overlapsWith: ["p77-k-arm"] },
  { id: "p77-s-done-response", description: "KEYNOTE-407, responders among pembrolizumab completers", containedIn: ["p77-s-done", "p77-s-response"], trial: "keynote-407" },
  { id: "p77-s-placebo", description: "KEYNOTE-407, assigned to placebo with chemotherapy", containedIn: "keynote-407-itt", trial: "keynote-407", n: 281 },
  { id: "p77-k-chemo", description: "KEYNOTE-024, initially assigned to chemotherapy", containedIn: "keynote-024-itt", trial: "keynote-024-189", n: 151 },
]);
const ovary = addition([
  { id: "p77-n", description: "NORA, randomised after response to platinum chemotherapy for recurrent ovarian cancer in China", n: 265, overlapsWith: ["nora-cohort"] },
  { id: "p77-n-drug", description: "NORA, assigned to niraparib maintenance", containedIn: "p77-n", n: 177, overlapsWith: ["nora-ae-cohort"] },
  { id: "p77-n-mut", description: "NORA, with a germline BRCA mutation", containedIn: "p77-n", n: 100 },
  { id: "p77-n-mut-drug", description: "NORA, niraparib recipients with a germline BRCA mutation", containedIn: ["p77-n-drug", "p77-n-mut"], n: 65 },
  { id: "p77-n-wt", description: "NORA, without a germline BRCA mutation", containedIn: "p77-n", n: 165 },
  { id: "p77-n-wt-drug", description: "NORA, niraparib recipients without a germline BRCA mutation", containedIn: ["p77-n-drug", "p77-n-wt"], n: 112 },
  { id: "p77-i-all", description: "ICON6, all three groups at the revised trial dose", trial: "nct00532194", n: 456, overlapsWith: ["p53-i-qol"] },
  { id: "p77-i", description: "ICON6, maintenance cediranib and reference arms", containedIn: "p77-i-all", trial: "nct00532194", n: 282, overlapsWith: ["icon-relapse-os-cohort", "p53-i-ac"] },
  { id: "p77-i-b", description: "ICON6, cediranib during chemotherapy followed by placebo", containedIn: "p77-i-all", trial: "nct00532194", n: 174 },
  { id: "p77-i-late", description: "ICON6, still on cediranib or placebo after a year", containedIn: "p77-i", trial: "nct00532194", n: 64 },
  { id: "p77-i-a-late", description: "ICON6, still on placebo after a year", containedIn: "p77-i-late", trial: "nct00532194", n: 22 },
  { id: "p77-i-c-late", description: "ICON6, still on cediranib after a year", containedIn: "p77-i-late", trial: "nct00532194", n: 42 },
  { id: "p77-n-placebo", description: "NORA, assigned to placebo maintenance", containedIn: "p77-n", n: 88 },
]);

export function appendPool77(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = name === "metastatic-nsclc" ? lung : name === "ovarian-recurrent" ? ovary : undefined;
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen" | "comparatorKind" | "assay">;
const strategy = (id: string) => ({ kind: "strategy" as const, id });
const study = (slice: SliceAddition, population: Situation, contrast: Contrast) => ({ slice, population, contrast });
const squamous = { ...SQUAMOUS, driverAlteration: undefined };
const k = study(lung, HIGH, { ...arms.kn024, comparatorKind: "active" });
const s = study(lung, squamous, { ...arms.kn407, comparatorKind: "active" });
const kOnly = study(lung, HIGH, { intervention: ["pembrolizumab"], comparatorKind: "none" });
const kChemo = study(lung, HIGH, { intervention: arms.kn024.comparator, regimen: "Platinum doublet", comparatorKind: "none" });
const again = study(lung, HIGH, { intervention: ["pembrolizumab"], regimen: "Second course of pembrolizumab", comparatorKind: "none" });
const sOnly = study(lung, squamous, { intervention: arms.kn407.intervention, regimen: "Pembrolizumab with carboplatin and either taxane", comparatorKind: "none" });
const sPlacebo = study(lung, squamous, { intervention: arms.kn407.comparator, regimen: "Carboplatin and either taxane with placebo", comparatorKind: "none" });
const niraparib = (population: Situation, single = false) => study(ovary, population, {
  intervention: ["niraparib"], regimen: "Niraparib maintenance", comparatorKind: single ? "none" : "placebo",
});
const nPlacebo = study(ovary, sensitive, { intervention: [strategy("placebo-maintenance")], comparatorKind: "none" });
const n = niraparib(sensitive), mut = niraparib(germlineBrca), wt = niraparib(noGermlineBrca);
const nir = niraparib(sensitive, true), mutDrug = niraparib(germlineBrca, true), wtDrug = niraparib(noGermlineBrca, true);
const maintenance = strategy("cediranib-during-and-after-chemotherapy");
const concurrent = strategy("cediranib-during-chemotherapy-then-placebo");
const placebo = strategy("placebo-during-and-after-chemotherapy");
const i = study(ovary, sensitive, { intervention: [maintenance], comparator: [placebo], comparatorKind: "active" });
const iAll = study(ovary, sensitive, { intervention: [maintenance, concurrent], comparator: [placebo], comparatorKind: "active",
  regimen: "Three distinct schedules, cediranib throughout, during chemotherapy only, or placebo throughout" });
const iA = study(ovary, sensitive, { intervention: [placebo], comparatorKind: "none" });
const iB = study(ovary, sensitive, { intervention: [concurrent], comparatorKind: "none" });
const iC = study(ovary, sensitive, { intervention: [maintenance], comparatorKind: "none" });

type Row = {
  id: string; groupBasis: string; analysis?: string; subgroup?: { formedAt: string };
  timeOrigin?: string; kind: string; confidenceInterval?: { lower: number; upper: number };
};
const byId = new Map<string, Row>();
for (const batch of Object.values(results)) for (const row of batch) byId.set(row.id, row);
function line({ slice, population, contrast }: ReturnType<typeof study>, id: string, endpoint: Endpoint, statement: string, limit: string) {
  const row = byId.get(id)!;
  const single = row.groupBasis === "single-group";
  const descriptive = row.groupBasis !== "assigned-treatment" || row.kind === "effect-modification-claim" || endpoint === care;
  const safety = endpoint === ae || endpoint === stop;
  const applicability: Record<string, string> = {};
  if (row.subgroup) applicability.subgroup = limit;
  if (row.analysis === "exploratory" || row.analysis === "post-hoc") applicability.analysis = limit;
  if (row.analysis === "interim") applicability.immature = limit;
  if (row.groupBasis === "received-treatment") applicability.confounded = limit;
  if (row.confidenceInterval && row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) {
    applicability.imprecise = "The confidence interval includes no difference between the groups.";
  }
  const timeOrigin = row.timeOrigin as NonNullable<ClaimInput["outcome"]>["timeOrigin"];
  const { intervention, comparator = [], regimen } = contrast;
  slice.bindings.push({ result: id, population, endpoint, ...contrast });
  slice.claims.push({
    id, situation: population, statement, intervention, comparator, regimen, outcome: { endpoint, timeOrigin },
    kind: safety ? "safety" : descriptive ? "rate" : "effect",
    evidence: [{ result: id, direction: "supports", applicability,
      inference: single ? "single-arm" : descriptive ? "rate-description" : row.subgroup ? "randomized-subgroup" : "randomized-comparison" }],
  });
  slice.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This estimate describes a single group without a control comparison. " + limit : limit,
  });
}

const os = "overall-survival", pfs = "progression-free-survival", orr = "objective-response", cr = "complete-response";
const care = "treatment-received", time = "time-to-treatment", ae = "adverse-event", stop = "treatment-discontinuation";
const progress = "clinical-progression", second = "second-primary";
const crossover = "Many patients assigned chemotherapy later received checkpoint blockade. Survival reflects the whole sequence of care.";
const review = "Investigators assessed progression and response after independent review stopped. This open-label update had no allocated significance threshold.";
const selected = "Reaching this group depended on events after randomisation. These selected outcomes cannot establish the effect of treatment duration or stopping.";
const responders = "Duration is conditional on response. The report gives no explicit starting point for this duration and some observations were censored.";
const nextLine = "This analysis includes events on subsequent therapy. Later treatment choices can influence these estimates.";
const exposure = "The analysis groups patients by treatment received. Differences in time on treatment affect the opportunity to record harms.";
const denominator = "The article gives inconsistent counts or percentages. The reported fraction should be checked before use.";
const retreatment = "Only selected patients who progressed and remained eligible received another course. The sample is small.";
const follow = "The five-year update had no allocated significance threshold. Few patients remained at risk late in follow-up.";
const pdL = "The authors describe a common direction across PD-L1 groups. This does not establish equal effects or a predictive cutoff.";
const noraPrimary = "The introduction repeats the primary analysis. It is the same trial population and provides no independent confirmation.";
const noraOs = "The trial lacked power for overall survival. Subsequent PARP inhibitor treatment was more common after placebo.";
const brca = "These estimates describe groups defined by germline BRCA status. No interaction test here establishes whether benefit differs between them.";
const noraTime = "Secondary analyses were descriptive. The chemotherapy-free interval starts at completion of prior platinum, while time to next treatment starts at randomisation.";
const longN = "Remaining on treatment depends on tolerability and disease control. Long exposure cannot by itself establish a survival benefit.";
const noraTox = "This safety analysis counts treated patients. Exposure varied, and other treatments could contribute to late malignancies.";
const iconPrimary = "This is the earlier progression analysis cited by the survival update. The trial changed its primary endpoint before efficacy analysis because drug supply was limited.";
const iconOs = "The study was underpowered for survival and hazards varied over time. The confidence interval for the restricted mean difference includes zero.";
const iconB = "The revised primary comparison excluded the concurrent-only group. Its results are descriptive.";
const diagnosis = "This post hoc analysis includes time before randomisation. Participants had to survive long enough to enter the trial.";
const early = "This unplanned regulatory analysis preceded the final survival update. It follows the same participants.";
const iconNext = "This exploratory endpoint depends on subsequent treatment decisions. Trial treatment could continue after progression.";
const duration = "Time on trial drug depends on disease progression, toxicity and patient decisions. It cannot establish a survival benefit.";
const late = "Only patients still taking trial drug after a year contributed. Earlier toxicity could have selected who remained in each group.";
const hypertension = "The printed text runs the grade and percentage together. Counts follow the arm order in this selected late toxicity analysis.";


// KEYNOTE-024. The five-year HRs, OS landmark and severe toxicity comparison already have bindings.
line(k, "p77-k-deaths", os, "At cutoff, 66.9% assigned to pembrolizumab and 81.5% assigned to chemotherapy had died.", crossover);
line(k, "p77-k-os", os, "Median survival was 26.3 months with pembrolizumab and 13.4 months with chemotherapy.", crossover);
line(k, "p77-k-stable-os", os, "Among patients whose best response was stable disease, median survival was 21.1 months with pembrolizumab and 14.5 months with chemotherapy.", selected);
line(kOnly, "p77-k-stop-os", os, "Among patients who stopped pembrolizumab for toxicity, median survival from randomisation was 35.9 months.", selected);
line(kOnly, "p77-k-stop-five", os, "Among patients who stopped pembrolizumab for toxicity, five-year survival from randomisation was 35.1%.", selected);
line(k, "p77-k-progressions", pfs, "By cutoff, 81.8% assigned to pembrolizumab and 93.4% assigned to chemotherapy had progressed or died.", review);
line(k, "p77-k-pfs", pfs, "Median progression-free survival was 7.7 months with pembrolizumab and 5.5 months with chemotherapy.", review);
line(k, "p77-k-pfs-three", pfs, "At three years, estimated progression-free survival was 22.8% with pembrolizumab and 4.1% with chemotherapy.", review);
line(k, "p77-k-pfs-five", pfs, "Five-year progression-free survival was 12.8% with pembrolizumab. No chemotherapy recipients were evaluable at that landmark.", review);
line(k, "p77-k-orr", orr, "Investigators reported responses in 46.1% with pembrolizumab and 31.1% with chemotherapy.", review);
line(k, "p77-k-cr", cr, "Seven patients had a complete response with pembrolizumab and none with chemotherapy.", review);
line(k, "p77-k-dor", orr, "Median response duration was 29.1 months with pembrolizumab and 6.3 months with chemotherapy among responders.", responders);
line(k, "p77-k-pfs2-hr", pfs, "For progression after new therapy or death, the hazard ratio with pembrolizumab versus chemotherapy was 0.51 (95% CI 0.39 to 0.67).", nextLine);
line(k, "p77-k-pfs2", pfs, "Median time from randomisation to subsequent progression or death was 24.1 months with pembrolizumab and 8.5 months with chemotherapy.", nextLine);
line(k, "p77-k-pfs2-three", pfs, "At three years, second progression-free survival was 39.5% with pembrolizumab and 15.0% with chemotherapy.", nextLine);
line(k, "p77-k-related", ae, "Treatment-related adverse events affected 76.6% with pembrolizumab and 90.0% with chemotherapy.", exposure);
line(k, "p77-k-serious", ae, "Serious treatment-related events affected 22.7% with pembrolizumab and 20.7% with chemotherapy.", exposure);
line(k, "p77-k-fatal", ae, "Investigators attributed two deaths to pembrolizumab and three to chemotherapy.", exposure);
line(k, "p77-k-any-immune", ae, "Immune-mediated events or infusion reactions of any grade affected 34.4% with pembrolizumab and 5.3% with chemotherapy.", exposure);
line(k, "p77-k-severe-immune", ae, "Grade 3 to 5 immune-mediated events or infusion reactions affected 13.6% with pembrolizumab and 0.7% with chemotherapy.", exposure);
line(kOnly, "p77-k-completion", care, "The report gives 39 of 151 for pembrolizumab completion, despite a different allocation count.", denominator);
line(kOnly, "p77-k-done-orr", orr, "Among pembrolizumab completers, 82.1% had an objective response.", selected);
line(kOnly, "p77-k-done-cr", cr, "Among pembrolizumab completers, 10.3% had a complete response.", selected);
line(kOnly, "p77-k-done-pr", orr, "Among pembrolizumab completers, 71.8% had a partial response.", selected);
line(kOnly, "p77-k-done-sd", orr, "Among pembrolizumab completers, 15.4% had stable disease.", selected);
line(kOnly, "p77-k-done-pd", progress, "Among pembrolizumab completers, 2.6% had progressive disease.", selected);
line(kOnly, "p77-k-done-alive", os, "At cutoff, 32 of 39 pembrolizumab completers were alive.", selected);
line(kOnly, "p77-k-done-os", os, "Survival at 36 months from completing pembrolizumab was 81.4%.", selected);
line(kOnly, "p77-k-done-free", pfs, "At cutoff, 46.2% of pembrolizumab completers were alive without progression or subsequent therapy.", selected);
line(kOnly, "p77-k-gastric", second, "One pembrolizumab completer developed gastric cancer.", selected);
line(kOnly, "p77-k-done-any", ae, "Treatment-related adverse events affected 87.2% of pembrolizumab completers.", selected);
line(kOnly, "p77-k-done-severe", ae, "Grade 3 to 4 treatment-related adverse events affected 15.4% of pembrolizumab completers. No grade 5 events were reported in this category.", selected);
line(kOnly, "p77-k-done-immune", ae, "Immune-mediated events or infusion reactions affected 30.8% of pembrolizumab completers.", selected);
line(kOnly, "p77-k-done-severe-immune", ae, "Grade 3 to 4 immune-mediated events or infusion reactions affected 7.7% of pembrolizumab completers. No grade 5 events were reported in this category.", selected);
line(kOnly, "p77-k-done-diarrhoea", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 diarrhoea.", selected);
line(kOnly, "p77-k-done-hepatitis", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 autoimmune hepatitis.", selected);
line(kOnly, "p77-k-done-ggt", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 increased gamma-glutamyltransferase.", selected);
line(kOnly, "p77-k-done-hyperglycaemia", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 hyperglycaemia.", selected);
line(kOnly, "p77-k-done-diabetes", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 type 2 diabetes.", selected);
line(kOnly, "p77-k-done-nephritis", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 tubulointerstitial nephritis.", selected);
line(kOnly, "p77-k-done-rash", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 rash.", selected);
line(kOnly, "p77-k-done-immune-liver", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 immune-mediated hepatitis.", selected);
line(kOnly, "p77-k-done-immune-kidney", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 immune-mediated nephritis.", selected);
line(kOnly, "p77-k-done-immune-skin", ae, "Among pembrolizumab completers the investigators recorded one case of grade 3 to 4 severe immune-mediated skin toxicity.", selected);
line(again, "p77-k-again-alive", os, "Of those retreated with pembrolizumab, 66.7% were alive at cutoff.", retreatment);
line(again, "p77-k-again-pr", orr, "Of those retreated with pembrolizumab, 33.3% had an objective response, all partial.", retreatment);
line(again, "p77-k-again-sd", orr, "Of those retreated with pembrolizumab, 50% had stable disease.", retreatment);
line(again, "p77-k-again-free", pfs, "Of those retreated with pembrolizumab, 41.7% were alive without progression at cutoff.", retreatment);
line(again, "p77-k-again-later", care, "Of those retreated with pembrolizumab, 25% had no subsequent treatment.", retreatment);
line(again, "p77-k-again-ae", ae, "Of those retreated with pembrolizumab, 41.7% had grade 1 or 2 treatment-related adverse events.", retreatment);
line(again, "p77-k-again-pd", progress, "One patient receiving a second course of pembrolizumab had progressive disease.", retreatment);
line(again, "p77-k-again-ne", orr, "One patient receiving a second course of pembrolizumab had no evaluable response.", retreatment);
line(again, "p77-k-again-thyroid", ae, "One patient receiving a second course of pembrolizumab had grade 1 immune-mediated hypothyroidism.", retreatment);
line(kChemo, "p77-k-cross", care, "The effective crossover rate after initial chemotherapy was 66.0%.", crossover);
line(kOnly, "p77-k-later", care, "The article reports additional anticancer therapy for 80 of 154 assigned to pembrolizumab.", denominator);

// KEYNOTE-407. Overall survival and grade 3 to 5 events are already bound.
line(s, "p77-s-pfs-hr", pfs, "Adding pembrolizumab to chemotherapy gave a hazard ratio for progression or death of 0.62 (95% CI 0.52 to 0.74).", follow);
line(s, "p77-s-pfs-five", pfs, "Five-year progression-free survival was 10.8% with pembrolizumab and chemotherapy versus 3.5% with chemotherapy alone.", follow);
line(s, "p77-s-orr", orr, "The response rate was 62.2% with pembrolizumab and chemotherapy versus 38.8% with chemotherapy alone.", follow);
line(s, "p77-s-dor", orr, "Median response duration was 9.0 months with pembrolizumab and chemotherapy and 4.9 months with chemotherapy alone.", responders);
line(s, "p77-s-pfs2-hr", pfs, "For progression on the next line of treatment or death, the hazard ratio with added pembrolizumab was 0.60 (95% CI 0.50 to 0.72).", nextLine);
line(s, "p77-s-pfs2-five", pfs, "Five-year second progression-free survival was 18.1% with pembrolizumab and chemotherapy and 7.1% with chemotherapy alone.", nextLine);
line(s, "p77-s-pdl-os", os, "Overall survival hazard ratios favoured added pembrolizumab across PD-L1 strata, but the interval included no effect in the lowest group.", pdL);
line(s, "p77-s-pdl-pfs", pfs, "Across PD-L1 strata, progression-free survival hazard ratios favoured adding pembrolizumab.", pdL);
line(s, "p77-s-pdl-orr", orr, "Across PD-L1 strata, objective response rates were higher with added pembrolizumab.", pdL);
line(s, "p77-s-pdl-dor", orr, "Across PD-L1 strata, response duration was longer with added pembrolizumab.", pdL);
line(s, "p77-s-any", ae, "Adverse events of any grade affected 98.6% with pembrolizumab and chemotherapy and 98.2% with chemotherapy alone. No additional treatment-related deaths were reported.", exposure);
line(s, "p77-s-immune", ae, "Immune-mediated events or infusion reactions affected 35.6% with pembrolizumab and chemotherapy and 9.3% with chemotherapy alone.", exposure);
line(s, "p77-s-severe-immune", ae, "Grade 3 to 5 immune-mediated events or infusion reactions affected 13.3% with pembrolizumab and chemotherapy and 3.2% with chemotherapy alone.", exposure);
line(sOnly, "p77-s-complete", care, "In the pembrolizumab combination arm, 19.8% completed the planned course.", selected);
line(sOnly, "p77-s-done-orr", orr, "Among pembrolizumab completers, 90.9% had an objective response.", selected);
line(sOnly, "p77-s-done-cr", cr, "Among pembrolizumab completers, 16.4% had a complete response.", selected);
line(sOnly, "p77-s-done-pr", orr, "Among pembrolizumab completers, 74.5% had a partial response.", selected);
line(sOnly, "p77-s-done-sd", orr, "Among pembrolizumab completers, 9.1% had stable disease.", selected);
line(sOnly, "p77-s-done-alive", os, "Among pembrolizumab completers, 69.1% survived to cutoff.", selected);
line(sOnly, "p77-s-done-free", pfs, "Among pembrolizumab completers, 43.6% remained alive without progression or further therapy.", selected);
line(sOnly, "p77-s-done-dor", orr, "Median response duration had not been reached among responding pembrolizumab completers.", responders);
line(sOnly, "p77-s-done-os", os, "Three years after completing pembrolizumab, estimated survival was 69.5%.", selected);
line(sOnly, "p77-s-done-any", ae, "All 55 pembrolizumab completers had a treatment-related adverse event.", selected);
line(sOnly, "p77-s-done-severe", ae, "Among pembrolizumab completers, 63.6% had a grade 3 or 4 event. No deaths were reported in the safety summary.", selected);
line(sOnly, "p77-s-done-immune", ae, "Among pembrolizumab completers, 38.2% had immune-mediated events or infusion reactions.", selected);
line(sOnly, "p77-s-done-immune-severe", ae, "Investigators reported one grade 3 immune-mediated event or infusion reaction among completers.", selected);
line(s, "p77-s-later", care, "Subsequent treatment was reported for 109 patients assigned pembrolizumab with chemotherapy and 172 assigned chemotherapy alone.", crossover);
line(sPlacebo, "p77-s-cross", care, "The effective crossover rate in the chemotherapy control group was 50.9%.", crossover);
line(sPlacebo, "p77-s-study", care, "The study recorded on-study crossover to pembrolizumab for 117 patients assigned to placebo plus chemotherapy.", crossover);
line(sPlacebo, "p77-s-outside", care, "The study recorded subsequent checkpoint blockade outside the study for 26 patients assigned to placebo plus chemotherapy.", crossover);
line(sOnly, "p77-s-checkpoint", care, "The study recorded subsequent checkpoint blockade for 33 patients assigned to pembrolizumab plus chemotherapy.", crossover);
line(sOnly, "p77-s-repeat", care, "The study recorded a second course of pembrolizumab for 12 patients assigned to pembrolizumab plus chemotherapy.", crossover);

// NORA. The primary analysis is quoted separately from the descriptive survival update.
line(n, "p77-n-pfs-hr", pfs, "At the primary analysis, the hazard ratio for progression or death with niraparib versus placebo was 0.32 (95% CI 0.23 to 0.45).", noraPrimary);
line(n, "p77-n-pfs", pfs, "Median progression-free survival was 18.3 months with niraparib versus 5.4 months with placebo at the primary analysis.", noraPrimary);
line(n, "p77-n-brca-pfs", pfs, "The authors report longer progression-free survival with niraparib in both germline BRCA groups.", brca);
line(n, "p77-n-deaths", os, "At final cutoff, 93 of 177 patients assigned niraparib and 45 of 88 assigned placebo had died.", noraOs);
line(n, "p77-n-os-hr", os, "In the full population, the hazard ratio for death with niraparib versus placebo was 0.86 (95% CI 0.6 to 1.23).", noraOs);
line(mut, "p77-n-mut-os-hr", os, "Among patients with a germline BRCA mutation, the hazard ratio for death with niraparib versus placebo was 0.86 (95% CI 0.46 to 1.58).", brca);
line(mut, "p77-n-mut-os", os, "Among patients with a germline BRCA mutation, median survival was 56 months with niraparib and 47.6 months with placebo.", brca);
line(wt, "p77-n-wt-os-hr", os, "Among patients without a germline BRCA mutation, the hazard ratio for death with niraparib versus placebo was 0.87 (95% CI 0.56 to 1.35).", brca);
line(wt, "p77-n-wt-os", os, "Among patients without a germline BRCA mutation, median survival was 46.5 months with niraparib and 46.9 months with placebo.", brca);
line(n, "p77-n-cfi", time, "Median chemotherapy-free interval was 19.7 months with niraparib versus 10.1 months with placebo.", noraTime);
line(n, "p77-n-cfi-hr", time, "For chemotherapy-free interval, the hazard ratio with niraparib versus placebo was 0.47 (95% CI 0.34 to 0.64).", noraTime);
line(n, "p77-n-brca-cfi", time, "The authors describe a trend favouring niraparib for chemotherapy-free interval in both germline BRCA groups.", brca);
line(n, "p77-n-tfst", time, "Median time to first subsequent treatment or death was 16.6 months with niraparib versus 7.7 months with placebo.", noraTime);
line(n, "p77-n-tfst-hr", time, "For time to first subsequent treatment or death, the hazard ratio with niraparib versus placebo was 0.39 (95% CI 0.29 to 0.52).", noraTime);
line(n, "p77-n-brca-tfst", time, "The authors describe a trend favouring niraparib for time to first subsequent treatment or death in both germline BRCA groups.", brca);
line(n, "p77-n-pfs2", pfs, "Median second progression-free survival was 27.5 months with niraparib versus 17.3 months with placebo.", nextLine);
line(n, "p77-n-pfs2-hr", pfs, "For second progression-free survival, the hazard ratio with niraparib versus placebo was 0.52 (95% CI 0.38 to 0.71).", nextLine);
line(n, "p77-n-brca-pfs2", pfs, "The authors describe a trend favouring niraparib for second progression-free survival in both germline BRCA groups.", brca);
line(nir, "p77-n-long", care, "Among those assigned niraparib, 9.6% received it for at least five years.", longN);
line(mutDrug, "p77-n-long-mut", care, "Among those assigned niraparib with germline BRCA mutations, 9.2% received it for at least five years.", longN);
line(wtDrug, "p77-n-long-wt", care, "Among those assigned niraparib without germline BRCA mutations, 9.8% received it for at least five years.", longN);
line(n, "p77-n-later", care, "Any subsequent anticancer treatment was reported for 74% assigned niraparib and 87.5% assigned placebo.", noraOs);
line(n, "p77-n-later-parp", care, "Subsequent PARP inhibition was reported for 26% assigned niraparib and 46.6% assigned placebo.", noraOs);
line(mut, "p77-n-later-mut", care, "Subsequent PARP inhibition in germline BRCA carriers was reported for 30.8% assigned niraparib and 57.1% assigned placebo.", noraOs);
line(wt, "p77-n-later-wt", care, "Subsequent PARP inhibition in noncarriers was reported for 23.2% assigned niraparib and 39.6% assigned placebo.", noraOs);
line(n, "p77-n-stop", stop, "At primary analysis, 4.0% with niraparib and 5.7% with placebo stopped treatment for adverse events.", noraTox);
line(n, "p77-n-mds", ae, "Myelodysplastic syndrome or acute myeloid leukaemia occurred in three niraparib recipients and no placebo recipients.", noraTox);
line(n, "p77-n-second", ae, "Other second primary malignancies occurred in 1.7% receiving niraparib and 3.4% receiving placebo.", noraTox);

// ICON6. The final overall survival hazard ratio already has a claim.
line(i, "p77-i-pfs-hr", pfs, "The primary analysis gave a progression or death hazard ratio of 0.56 with concurrent and maintenance cediranib versus placebo.", iconPrimary);
line(i, "p77-i-pfs", pfs, "Median progression-free survival was 11.0 months with concurrent and maintenance cediranib and 8.7 months with placebo in the primary results quoted here.", iconPrimary);
line(i, "p77-i-os", os, "Median overall survival was 27.3 months with concurrent and maintenance cediranib versus 19.9 months with placebo.", iconOs);
line(i, "p77-i-deaths", os, "By the final analysis, 149 of 164 assigned concurrent and maintenance cediranib and 106 of 118 assigned placebo had died.", iconOs);
line(i, "p77-i-rmst", os, "Over six years, restricted mean survival was 34.3 months with concurrent and maintenance cediranib versus 29.5 months with placebo. The interval for the difference included zero.", iconOs);
line(iB, "p77-i-b-deaths", os, "In the group assigned cediranib during chemotherapy only, 156 of 174 patients died.", iconB);
line(iB, "p77-i-b-os", os, "Median survival was 26.6 months with cediranib during chemotherapy only.", iconB);
line(iB, "p77-i-b-rmst", os, "Restricted mean survival was 32.0 months with cediranib during chemotherapy only.", iconB);
line(i, "p77-i-diagnosis", os, "From diagnosis, median survival was 51.3 months with concurrent and maintenance cediranib and 43.3 months with placebo.", diagnosis);
line(i, "p77-i-interim", os, "At the earlier regulatory analysis the hazard ratio for death with concurrent and maintenance cediranib versus placebo was 0.84 (95% CI 0.63 to 1.11).", early);
line(i, "p77-i-interim-med", os, "The earlier regulatory analysis reported median survival of 27.9 months with concurrent and maintenance cediranib and 19.9 months with placebo.", early);
line(i, "p77-i-tfst-hr", time, "The hazard ratio for starting further treatment or dying was 0.64 for concurrent and maintenance cediranib versus placebo.", iconNext);
line(i, "p77-i-tfst", time, "Median time to further treatment or death was 13.2 months with concurrent and maintenance cediranib versus 11.5 months with placebo.", iconNext);
line(iB, "p77-i-b-tfst", time, "Median time to further treatment or death was 11.7 months with cediranib during chemotherapy only.", iconB);
line(i, "p77-i-mean-tfst", time, "The reported restricted means for time to further treatment were 18.5 months with concurrent and maintenance cediranib and 13.2 with placebo.", iconNext);
line(iAll, "p77-i-on-12", care, "Beyond 12 months, 42 patients remained on maintenance cediranib, 31 on placebo after concurrent cediranib and 22 on continuous placebo.", duration);
line(iAll, "p77-i-on-18", care, "Beyond 18 months, 18 patients remained on maintenance cediranib, 13 on placebo after concurrent cediranib and 6 on continuous placebo.", duration);
line(iAll, "p77-i-on-24", care, "Beyond 24 months, 5 patients remained on maintenance cediranib, 4 on placebo after concurrent cediranib and 3 on continuous placebo.", duration);
line(iAll, "p77-i-on-48", care, "Beyond 48 months, one patient remained on maintenance cediranib, 0 on placebo after concurrent cediranib and 0 on continuous placebo.", duration);
line(iAll, "p77-i-duration", care, "Median time on trial drug was 8.2 months in both placebo maintenance arms and 7.6 months with maintenance cediranib.", duration);
line(i, "p77-i-never", care, "Trial treatment never started for 3.7% assigned maintenance cediranib and 2.5% assigned placebo throughout.", duration);
line(i, "p77-i-fatigue", ae, "Among patients still on trial drug after a year, grade 3 fatigue affected 14% with cediranib and 5% with placebo.", late);
line(i, "p77-i-diarrhoea-two", ae, "Among patients still on trial drug after a year, grade 2 diarrhoea affected 50% with cediranib and 14% with placebo.", late);
line(i, "p77-i-diarrhoea-three", ae, "Among patients still on trial drug after a year, grade 3 diarrhoea affected 24% with cediranib and 5% with placebo.", late);
line(i, "p77-i-nausea-two", ae, "Among patients still on trial drug after a year, grade 2 nausea affected 26% with cediranib and 18% with placebo.", late);
line(i, "p77-i-nausea-three", ae, "Among patients still on trial drug after a year, grade 3 nausea affected 10% with cediranib and 5% with placebo.", late);
line(i, "p77-i-hypertension-2", ae, "For grade 2 hypertension after a year, the reported counts were 16 with cediranib versus 4 with placebo.", hypertension);
line(i, "p77-i-hypertension-3", ae, "For grade 3 hypertension after a year, the reported counts were 4 with cediranib versus 1 with placebo.", hypertension);
line(iA, "p77-i-thrombosis", ae, "The late toxicity report lists one grade 4 thrombosis in the placebo group.", late);
line(iA, "p77-i-injury", ae, "The late toxicity report lists one intra-operative injury of grade 4 or higher in the placebo group.", late);
line(iC, "p77-i-stop", stop, "Of patients still taking cediranib after a year, 12% stopped because of toxicity.", late);

// NORA, germline status and reported individual malignancies.
line(n, "p77-n-brca-os", os, "The authors describe a similar survival trend in both germline BRCA groups. Both confidence intervals include no effect.", brca);
line(mutDrug, "p77-n-mds-mut", ae, "One patient with a germline BRCA mutation developed myelodysplastic syndrome during niraparib treatment.", noraTox);
line(mutDrug, "p77-n-aml-mut", ae, "One patient with a germline BRCA mutation developed acute myeloid leukaemia during niraparib treatment.", noraTox);
line(wtDrug, "p77-n-mds-wt", ae, "One patient without a germline BRCA mutation developed myelodysplastic syndrome after stopping niraparib.", noraTox);
line(nir, "p77-n-leukaemia", ae, "The niraparib group had one case of chronic eosinophilic leukaemia as a second primary malignancy.", noraTox);
line(nir, "p77-n-gastric", ae, "The niraparib group had one case of gastric cancer as a second primary malignancy.", noraTox);
line(nir, "p77-n-rectal", ae, "The niraparib group had one case of rectal cancer as a second primary malignancy.", noraTox);
line(nPlacebo, "p77-n-dcis", ae, "The placebo group had one case of ductal carcinoma in situ of the breast as a second primary malignancy.", noraTox);
line(nPlacebo, "p77-n-gastric-control", ae, "The placebo group had one case of gastric cancer as a second primary malignancy.", noraTox);
line(nPlacebo, "p77-n-rectal-control", ae, "The placebo group had one case of rectal cancer as a second primary malignancy.", noraTox);

// KEYNOTE-024, subsequent treatment and initial treatment duration.
line(kChemo, "p77-k-study", care, "Among those assigned chemotherapy, 83 patients crossed over to pembrolizumab on study.", crossover);
line(kChemo, "p77-k-outside", care, "Among those assigned chemotherapy, 16 patients received checkpoint blockade outside the study.", crossover);
line(k, "p77-k-duration", care, "Median treatment duration was 7.9 months for pembrolizumab and 3.5 months for chemotherapy.", exposure);
