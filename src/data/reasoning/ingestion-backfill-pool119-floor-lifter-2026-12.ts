import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { sensitive } from "./ovarian-recurrent/situations";
import { PROSTATE } from "./prostate-localised/situations";

// Reviewed against PMC JATS. Reuse the legacy rows (including their source
// conflicts) and their existing evidence lines wherever already cited.
type Clinical = Extract<PaperResult, { kind: "relative-effect" | "median-time-to-event" |
  "observed-proportion" | "landmark-rate" | "effect-modification-claim" }>;
type Contrast = Pick<ResultBindingInput, "intervention" | "comparator">;
const marker = (a: string, b: string): Contrast => ({
  intervention: [{ kind: "observation", id: a }], comparator: [{ kind: "observation", id: b }],
});
const context = (location: string, text: string) => ({ location, text });
const additions: Record<string, SliceAddition> = {};
export const pool119Results: Record<string, Clinical[]> = {};

type Results = Record<string, PaperResult[]>;

function paper(paperResults: Results, slice: string, pmid: string, pmcid: string, cohort: string, population: Situation) {
  const extra: SliceAddition = additions[slice] ?? { bindings: [], claims: [], defeaters: [], cohorts: [] };
  const reviewed: Clinical[] = [];
  additions[slice] = extra;
  pool119Results[pmid] = reviewed;
  const rows = paperResults[pmid];
  const source = (location: string, text: string) => ({
    section: "full-text" as const, url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/`, location, text,
  });

  function record(row: Clinical, index = rows.length) {
    if (!row.id || !row.context) throw new Error("Incomplete full-text evidence in " + pmid);
    PaperResultSchema.parse(row);
    rows[index] = row;
    reviewed.push(row);
    return row;
  }

  // Fail closed if a later edit changes the order or takes ownership of a row.
  function enrich(index: number, anchor: string, id: string, ctx: Clinical["context"],
    fields: Partial<Pick<Clinical, "cohort" | "endpoint" | "endpointDefinition" | "timeOrigin" | "followUp" | "source">> = {}) {
    const old = rows[index];
    if (!old || !(old.kind === "relative-effect" || old.kind === "observed-proportion" ||
        old.kind === "landmark-rate" || old.kind === "median-time-to-event")
      || !old.source.text.includes(anchor) || (old.id && old.id !== id)) {
      throw new Error("Unexpected legacy result for " + id);
    }
    return record({ ...old, id, cohort: old.cohort ?? cohort, context: ctx ?? old.context,
      source: source(old.source.location ?? "Results", old.source.text), ...fields }, index);
  }

  function cite(row: Clinical, arms: Contrast, endpoint: Endpoint, statement: string, limit: string) {
    const result = row.id!;
    const id = result + "-claim";
    const observational = row.groupBasis === "measured-characteristic";
    const descriptive = row.kind === "observed-proportion" || row.endpointType === "safety";
    const modifier = row.kind === "effect-modification-claim";
    const applicability: Record<string, string> = {};
    if (row.subgroup && !row.subgroup.prespecified) applicability.subgroup = limit;
    if (row.analysis === "exploratory" || row.analysis === "post-hoc") applicability.analysis = limit;
    if (!descriptive && !observational && row.kind === "relative-effect" && row.confidenceInterval && row.confidenceInterval.lower < 1 &&
      row.confidenceInterval.upper > 1) applicability.imprecise = limit;
    extra.bindings.push({ result, population, endpoint, ...arms, comparatorKind: "active" });
    extra.claims.push({
      id, statement, situation: population, outcome: { endpoint, timeOrigin: row.timeOrigin }, ...arms,
      kind: observational ? "prognosis" : modifier ? "translation" : row.endpointType === "safety" ? "safety" : descriptive ? "rate" : "effect",
      evidence: [{ result, direction: "supports", applicability,
        inference: observational ? "prognostic-association" : descriptive ? "rate-description"
          : modifier || row.subgroup ? "randomized-subgroup" : "randomized-comparison" }],
    });
    extra.defeaters.push({
      id: id + (observational ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: observational ? "open" : "residual",
      statement: observational ? "There was no untreated control group. " + limit : limit,
    });
  }
  return { source, enrich, record, cite };
}

// FOxTROT. Deaths unrelated to colon cancer were censored for the primary
// endpoint. Keep the alternative disease-free survival analysis separate.
function foxtrot(paperResults: Results) {
  const cohort = "foxtrot-cohort";
  const { source, enrich, record, cite } = paper(paperResults, "colon-adjuvant", "36657089", "PMC10022855", cohort,
    { cancer: "colorectal", primarySite: ["colon"] });
  const arms: Contrast = {
    intervention: [{ kind: "strategy", id: "preoperative-chemotherapy" }],
    comparator: [{ kind: "strategy", id: "postoperative-chemotherapy" }],
  };
  const outcome = context("Outcome Measures", "The primary outcome was residual or recurrent disease within 2 years from random assignment.");
  const duration = context("Results", "The median follow-up was 3.1 (IQR, 2.5-4.9) years.");
  const allocation = context("Results", "Between May 15, 2008, and December 23, 2016, 1,053 (41%) of 2,591 potentially eligible patients were randomly assigned 2:1 to the NAC group (n = 699) or control group (n = 354), from 85 centers: 79 in the the United Kingdom (n = 949), three in Denmark (n = 88), and three in Sweden (n = 16).");
  const followUp = { statistic: "median", value: 3.1, unit: "years" } as const;
  const deathLimit = "The confidence interval includes no difference. FOxTROT lacked power to detect a difference in mortality.";
  enrich(3, "all-cause mortality (RR = 0.76", "foxtrot-os", duration, { followUp });
  cite(enrich(0, "16.9% (118/699)", "p119-fox-residual", outcome, { timeOrigin: "randomization" }),
    arms, "recurrence-free-survival", "FOxTROT reported residual or recurrent disease within two years in 118 of 699 patients assigned to start chemotherapy before surgery and 76 of 354 assigned to start after surgery.",
    "The main text and the figure disagree on the event count. This comparison uses the text and includes residual disease.");
  cite(enrich(2, "mortality (RR = 0.74", "p119-fox-specific", duration, { followUp }),
    arms, "disease-specific-survival", "The rate ratio for death from colon cancer was 0.74 with chemotherapy starting before surgery versus after surgery.", deathLimit);
  cite(enrich(7, "4 (0.6%) of 699", "p119-fox-other-deaths", allocation, { timeOrigin: "randomization" }),
    arms, "adverse-event", "Within two years, 4 patients in the preoperative group and 6 controls died from other causes without recorded recurrence.",
    "These deaths were rare. Their causes cannot be attributed to chemotherapy timing.");
  const dfs = context("Discussion", "Unlike DFS, deaths from causes unrelated to cancer were not included in our primary outcome as, with both groups receiving chemotherapy, similar numbers were anticipated.");
  cite(enrich(8, "RR, 0.69", "p119-fox-dfs", dfs, { timeOrigin: "randomization" }),
    arms, "disease-free-survival", "Including deaths from other causes in the two-year analysis gave a rate ratio of 0.69 for chemotherapy starting before versus after surgery.",
    "This sensitivity analysis uses a broader outcome than the primary analysis and involves the same patients.");
  cite(enrich(9, "82.5% [577/699]", "p119-fox-dfs-count", dfs, { timeOrigin: "randomization" }),
    arms, "disease-free-survival", "At two years, 577 of 699 patients in the preoperative group and 272 of 354 controls were disease-free in the crude comparison.",
    "These crude proportions do not account for the timing of events or censoring.");

  const surgery = context("Tolerability", "There were, if anything, fewer serious perioperative complications after NAC than after immediate surgery (Table 1); fewer had anastomotic leaks or abdominal abscesses: 4.7% (32/682) versus 7.4% (26/350), P = .072.");
  const complications = source("Tolerability", "Fewer required emergency reoperation (4.3% [29] v 7.1% [25], P = .050), or suffered complications prolonging hospital stay: 11.6% (79) versus 14.3% (50), P = .21.");
  const forms = "Only patients with postoperative forms contributed. These events can overlap and cannot be added to estimate overall risk.";
  cite(enrich(43, "79 (11.6)", "p119-fox-stay", surgery, { cohort: "foxtrot-ae-cohort", source: complications }),
    arms, "adverse-event", "Complications prolonged the hospital stay for 79 of 682 patients after preoperative chemotherapy and 50 of 350 after immediate surgery.", forms);
  cite(enrich(45, "29 (4.3)", "p119-fox-reoperation", surgery, { cohort: "foxtrot-ae-cohort", source: complications,
    endpoint: "Serious perioperative complication requiring emergency reoperation" }),
    arms, "adverse-event", "Emergency reoperation was required in 29 of 682 patients after preoperative chemotherapy and 25 of 350 after immediate surgery.", forms);

  const caution = context("Subgroup Analyses", "There was limited statistical power to investigate heterogeneity between subgroups in the effect of NAC on 2-year recurrence (Data Supplement).");
  const mmr = source("Subgroup Analyses", "Similarly, there was no apparent reduction in 2-year disease recurrence in NAC patients with dMMR tumors (RR = 0.86 [0.42 to 1.76], P = .68), whereas, in pMMR tumors, the reduction in 2-year recurrence was significant: RR = 0.69 (0.50 to 0.97), P = .043: Figure 4.");
  cite(enrich(74, "RR = 0.86", "p119-fox-dmmr", caution, { source: mmr, timeOrigin: "randomization" }),
    arms, "recurrence-free-survival", "In mismatch repair-deficient tumours, the two-year recurrence rate ratio was 0.86 with chemotherapy started before versus after surgery.",
    "The subgroup interval includes both benefit and harm. The trial had limited power to detect differences between subgroups.");
  cite(record({ id: "p119-fox-mmr", cohort, kind: "effect-modification-claim", groupBasis: "assigned-treatment",
    population: "FOxTROT participants grouped by tumour mismatch repair status", endpoint: "Residual or recurrent disease within 2 years",
    endpointType: "clinical", timeOrigin: "randomization", contrast: "Preoperative versus postoperative chemotherapy",
    modifier: "Mismatch repair status", modifierBasis: "measured-characteristic", strata: ["Deficient", "Proficient or unknown"],
    claim: "differs", support: "separate-stratum-tests", source: mmr, context: caution }),
    arms, "recurrence-free-survival", "FOxTROT described a clearer reduction in recurrence in the proficient group than in the deficient group.",
    "Separate subgroup tests cannot show that the effects differ. The figure includes unknown status in the proficient group.");
}

// PSMAiSRT. The failure clock starts on the last day of radiotherapy.
// Toxicity starts on the first day. Testosterone recovery is a third clock.
function psma(paperResults: Results) {
  const cohort = "pet-salvage-fail-cohort";
  const { source, enrich, record, cite } = paper(paperResults, "prostate-localised", "41037308", "PMC12581501", cohort, PROSTATE);
  const arms: Contrast = {
    intervention: [{ kind: "radiotherapy", id: "psma-pet-intensified-salvage" }],
    comparator: [{ kind: "radiotherapy", id: "standard-salvage" }],
  };
  const end = context("Statistical Analysis", "The primary FFS end point was measured from the last day of RT to the first event.");
  const after = { timeOrigin: "post-treatment" } as const;
  const start = { timeOrigin: "start-of-treatment" } as const;
  const failure = "biochemical-or-clinical-failure";
  const main = enrich(0, "hazard ratio [HR], 0.46", "pet-salvage-fail", undefined, after);
  enrich(13, "HR, 2.01", "pet-salvage-ae", undefined, start);
  cite(enrich(1, "HR, 0.47", "p119-pet-biochemical", undefined, after),
    arms, failure, "The hazard ratio for biochemical relapse with PET-guided versus standard salvage radiotherapy was 0.47.",
    "The interval includes no difference. Biochemical relapse was a secondary endpoint.");
  cite(enrich(2, "HR, 0.32", "p119-pet-next", undefined, after),
    arms, "time-to-treatment", "The main analysis reported a hazard ratio of 0.32 for starting further treatment with PET-guided versus standard salvage radiotherapy.",
    "The abstract and main results give different confidence intervals. Starting another treatment depends in part on clinical decisions.");
  const selected = "The analysis excluded patients who did not proceed to radiotherapy. Event counts do not account for censoring.";
  cite(enrich(4, "control, 20 vs PSMAiSRT, 10", "p119-pet-events", undefined),
    arms, failure, "There were 10 failures with PET-guided salvage radiotherapy and 20 with standard salvage radiotherapy.", selected);
  cite(enrich(7, "control, 4 vs PSMAiSRT, 5", "p119-pet-distant", undefined),
    arms, "distant-metastasis", "Conventional imaging detected distant metastases in 5 patients with PET-guided treatment and 4 controls.",
    "Few events occurred. These counts cannot establish equivalent control of distant disease.");
  cite(enrich(8, "1 death per arm", "p119-pet-deaths", undefined, {
    endpoint: "Death from any cause during overall survival follow-up",
    source: source("Results, Primary End Point", "At a median (range) follow-up of 37 (7-60) months, PSMAiSRT improved FFS (control, 20 vs PSMAiSRT, 10 events; P = .04; hazard ratio [HR], 0.46; 95% CI, 0.22-0.99). Overal, 27 events (90%) were BCR, with 1 initiation of next-line therapy due to rapid PSA doubling (3%) and 2 unrelated deaths (6.7%). No differences were seen in distant metastasis (control, 4 vs PSMAiSRT, 5) or overall survival (1 death per arm)."),
    followUp: { statistic: "median", value: 37, unit: "months", spread: { type: "range", lower: 7, upper: 60 } },
  }), arms, "overall-survival", "At a median follow-up of 37 months, one patient in each salvage radiotherapy group had died.",
  "With so few deaths the trial cannot establish a survival benefit or equivalence.");
  cite(enrich(14, "HR, 2.18", "p119-pet-harm", undefined, start),
    arms, "adverse-event", "At the reported median follow-up the hazard ratio for a first severe toxic event was 2.18 with PET-guided versus standard salvage radiotherapy.",
    "The wide confidence interval includes both lower and higher hazards of severe toxicity.");
  const subgroup = "The PSA analysis was post hoc. Separate tests within strata cannot establish a PSA threshold for benefit.";
  cite(enrich(9, "HR, 0.17", "p119-pet-high-psa", end, after),
    arms, failure, "In the exploratory subgroup with PSA of at least 0.3 ng/mL, the failure hazard ratio was 0.17 for PET-guided versus standard salvage radiotherapy.", subgroup);
  cite(record({ kind: "effect-modification-claim", id: "p119-pet-psa", cohort, groupBasis: "assigned-strategy",
    endpoint: "Failure-free survival", endpointType: "clinical", population: main.population, analysis: "post-hoc", ...after,
    contrast: "PSMA-PET-guided versus standard salvage radiotherapy", modifier: "Pretreatment PSA",
    modifierBasis: "measured-characteristic", strata: ["At or below the median", "At least 0.3 ng/mL as reported"],
    claim: "differs", support: "separate-stratum-tests",
    source: source("Results, Exploratory Subgroup Analyses", "In subset analysis, the forest plot in Figure 3 and Kaplan-Meier curves (eFigure 1 in Supplement 2), show that when PSA was less than or equal to the median, there was not a significant difference between arms. However, when the median PSA level was 0.3 ng/mL or higher, FFS for PSMAiSRT was significantly greater than the control arm (n = 55 [43%]; HR, 0.17; 95% CI, 0.04-0.79; P = .01)."),
    context: context("Statistical Analysis", "Post hoc analyses assessed freedom from progression based on median pretreatment PSA and stratification factors (grade group and pathologic risk)."),
  }), arms, failure, "The authors reported a clearer failure-free survival advantage at higher pretreatment PSA.",
  subgroup + " The printed definitions overlap at the median.");
}

// L-MOCA. All groups received olaparib. For the HRD-positive subgroup the
// paper reports PD-L1-negative patients first. Preserve that order.
function lmoca(paperResults: Results) {
  const { enrich, cite } = paper(paperResults, "ovarian-recurrent", "38755585", "PMC11100112", "lmoca-cohort", sensitive);
  const clock = context("Methods", "The primary endpoint of the L-MOCA study was investigator-assessed PFS according to RECIST 1.1 criteria, defined as the time from the date of first olaparib dose to the date of disease progression or death.");
  const timing = { timeOrigin: "start-of-treatment" } as const;
  const hrd = marker("hrd-positive", "hrd-negative");
  const brca = marker("brca-mutated", "brca-wild-type");
  const positive = "pd-l1-immune-cell-positive", negative = "pd-l1-immune-cell-negative";
  const pdl = marker(positive, negative);
  const limit = "This exploratory comparison may reflect differences in prognosis. It cannot show that the marker predicts benefit from olaparib.";
  const read = (index: number, anchor: string, key: string, arms: Contrast, statement: string, caveat = limit) =>
    cite(enrich(index, anchor, "p119-lmoca-" + key, clock, timing), arms, "progression-free-survival", statement, caveat);
  enrich(0, "17.9 months", "lmoca-pfs", clock, timing);
  read(1, "60.9%", "hrd-12", hrd, "At 12 months on olaparib, estimated progression-free survival was 60.9% with HRD-positive tumours and 37.9% with HRD-negative tumours.");
  read(2, "30.5%", "hrd-24", hrd, "At 24 months on olaparib, estimated progression-free survival was 30.5% with HRD-positive tumours and 6.3% with HRD-negative tumours.");
  read(3, "20.1 months", "brca", brca, "Within the HRD-positive group on olaparib, median progression-free survival was 20.1 months with a BRCA mutation and 15.8 months with wild-type BRCA.");
  read(4, "65.8%", "brca-12", brca, "At 12 months on olaparib in the HRD-positive group, estimated progression-free survival was 65.8% with a BRCA mutation and 54.6% with wild-type BRCA.");
  read(5, "37.9%", "brca-24", brca, "At 24 months on olaparib in the HRD-positive group, estimated progression-free survival was 37.9% with a BRCA mutation and 19.0% with wild-type BRCA.");
  read(6, "16.5 months", "pdl", pdl, "Median progression-free survival on olaparib was 16.5 months with positive immune-cell PD-L1 staining and 15.8 months with negative staining.");
  read(7, "14.5 months", "pdl-gbrca", pdl, "Among germline BRCA mutation carriers on olaparib, median progression-free survival was 14.5 months with positive immune-cell PD-L1 staining and 22.2 months with negative staining.");
  read(8, "20.9 months", "pdl-wild", pdl, "With wild-type BRCA on olaparib, median progression-free survival was 20.9 months with positive immune-cell PD-L1 staining and 8.3 months with negative staining.");
  read(9, "16.6 months", "pdl-hrd", marker(negative, positive), "In the HRD-positive group on olaparib, median progression-free survival was 16.6 months with negative immune-cell PD-L1 staining and 16.5 months with positive staining.");
  read(10, "2.6–NA", "pdl-no-hrd", pdl, "In the HRD-negative group on olaparib, median progression-free survival was 16.5 months with positive immune-cell PD-L1 staining and 8.3 months with negative staining.",
    "Very few patients had positive staining in this exploratory subgroup. The medians cannot establish a difference in olaparib benefit.");
  read(17, "11.1 months", "plasma-brca", marker("ctdna-brca-mutated", "ctdna-brca-negative"),
    "Median progression-free survival on olaparib was 22.2 months with a BRCA mutation detected in plasma and 11.1 months without one.", "Plasma testing missed some tissue mutations. The exploratory association cannot establish differential treatment benefit.");
  read(18, "10.9 months", "plasma-hrr", marker("ctdna-hrr-mutated", "ctdna-hrr-negative"),
    "Median progression-free survival on olaparib was 22.2 months with an HRR mutation detected in plasma and 10.9 months without one.");
}

// Extended follow-up of the original pancreatic vaccine cohort. Response
// was measured after vaccination. The reported non-landmark clock is surgery.
function pancreas(paperResults: Results) {
  const cohort = "pancreas-vaccine-early-rfs-cohort";
  const { source, enrich, record, cite } = paper(paperResults, "pancreatic-first", "39972124", "PMC11946889", cohort,
    { cancer: "pancreatic", phase: ["adjuvant-after-primary-surgery"] });
  const arms = marker("vaccine-induced-t-cells", "no-expansion");
  const timing = context("Methods", "We defined RFS from either the date of surgery (RFS) or from the date of the last autogene cevumeran priming dose (landmark RFS) to the date of recurrence or death, whichever occurred first. We defined OS from the date of surgery to the date of death.");
  const rfs = source("Clinical outcome at extended follow-up", "In the biomarker-evaluable cohort1, at a median follow-up of 3.2 years (range 2.3–4.0 years), the 8 patients with vaccine-induced high-magnitude neoantigen-specific T cells determined by ex vivo IFNγ ELISpot1 (responders) had a median RFS that was not reached (Fig. 1a, left). By contrast, the 8 patients without vaccine-induced T cells (non-responders) had a median RFS of 13.4 months (P = 0.007; hazard ratio = 0.14, 95% confidence interval 0.03–0.59; Fig. 1a, left).");
  const followUp = { statistic: "median", value: 3.2, unit: "years", spread: { type: "range", lower: 2.3, upper: 4 } } as const;
  const median = enrich(0, "13.4 months", "pancreas-vaccine-follow-up-rfs", timing, { source: rfs, timeOrigin: "surgery", followUp });
  if (median.kind !== "median-time-to-event" || median.groups.length !== 2) throw new Error("Unexpected vaccine response groups");
  median.groups = median.groups.map(g => ({ ...g, n: 8 }));
  const comparison = {
    cohort, population: "Biomarker-evaluable patients after surgery for pancreatic ductal adenocarcinoma and vaccination with autogene cevumeran",
    groupBasis: "measured-characteristic", timeOrigin: "surgery", endpointType: "clinical",
  } as const;
  const group = "Vaccine-induced T-cell responders", referenceGroup = "Non-responders";
  cite(record({ ...comparison, id: "p119-vaccine-rfs", kind: "relative-effect", measure: "hazard-ratio",
    endpoint: "Recurrence-free survival", endpointDefinition: "From surgery to recurrence or death", group, referenceGroup,
    estimate: 0.14, confidenceInterval: { levelPercent: 95, lower: 0.03, upper: 0.59 },
    hypothesisTest: { pValue: 0.007 }, followUp, source: rfs, context: timing,
  }), arms, "recurrence-free-survival", "After pancreatic cancer surgery, the hazard ratio for recurrence or death was 0.14 in vaccine immune responders compared with non-responders.",
  "Response was measured after the survival clock started. An association in this small cohort cannot establish vaccine efficacy.");
  cite(record({ ...comparison, id: "p119-vaccine-os", kind: "median-time-to-event", endpoint: "Overall survival",
    unit: "months", groups: [{ group, median: "not-reached" }, { group: referenceGroup, median: "not-reached" }],
    source: source("Clinical outcome at extended follow-up", "Median overall survival (OS) was not reached in responders or non-responders (Fig. 1a, right) at extended follow-up."),
    context: timing,
  }), arms, "overall-survival", "Median overall survival had not been reached in either immune response group at extended follow-up.",
  "The groups were defined after vaccination. Unreached medians cannot show a survival advantage or equivalence.");
}

export function appendPool119Results(paperResults: Results) {
  foxtrot(paperResults);
  psma(paperResults);
  lmoca(paperResults);
  pancreas(paperResults);
}

export function appendPool119(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  const cohorts = slice.cohorts.map(c => {
    if (name === "colon-adjuvant" && c && typeof c === "object" && "id" in c && c.id === "foxtrot-cohort") {
      return { ...c, trial: "foxtrot", n: 1053 };
    }
    return c;
  });
  Object.assign(slice, {
    cohorts, bindings: [...slice.bindings, ...extra.bindings], claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
