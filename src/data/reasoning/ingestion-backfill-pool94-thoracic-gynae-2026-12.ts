import batch from "../paper-results-fulltext-pool94-thoracic-gynae-2026-12.json";
import type { Endpoint, EvidenceLine } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// Europe PMC fullTextXML, SHA-256 before parsing.
// PMC13550555 52096abd6a326a45ee34102712b1cee3c89e886fe94a0bfc24f50abb0bffeb21
// PMC4301706 261aaa568add1ae7d2997fa07dc5d3bc8b54b0e40703d71efc1929ebde115a5c
// PMC9204620 a15af7f7c45b566a6835ee1f2c4e2099967a35598957053bf7cdc08c24a70612
// PMC9634011 5ddf2baefff3023cfbb40eb0242464a9a39621f4c264ece39835a6b14f8bbe9e

const limits = {
  full: "The full analysis set is quoted for context in a later biomarker paper. It overlaps the tested subset and provides no independent replication.",
  selected: "Testing was retrospective. Differences in adherence and sample collection left proportionally fewer chemotherapy patients in this analysis.",
  landmark: "A single postoperative sample can miss low concentrations of tumour DNA. An association with prognosis does not establish benefit from acting on the test.",
  within: "Within-arm associations do not compare treatments. Samples and follow-up were limited, particularly for deaths.",
  strata: "The subgroups come from a post-hoc sample of a randomised trial. No interaction test here establishes a difference in treatment benefit by landmark status.",
  model: "The same data were used to assess the model and select the time point. Its discrimination needs independent validation.",
  interaction: "This exploratory interaction concerns the prognostic association with residual disease. It does not test a difference in treatment effect.",
  serial: "Test status depends on samples collected during follow-up. Patients who relapse early have fewer chances to test positive and predictive values depend on observation time.",
  update: "Follow-up was updated for only some patients initially positive without relapse. Missing records can change the apparent predictive value.",
  stop: "This was scheduled completion of treatment. A rise in detection afterwards cannot establish that extending therapy would improve outcomes.",
  week: "The week was chosen after comparing multiple visits. Few patients tested positive and the analysis conditions on sample availability and survival to testing.",
  clearance: "Treatment can affect clearance. Comparing patients selected by clearance after randomisation loses the protection of random assignment.",
  assay: "These groups are defined by overlapping assays and depend on how much DNA the tumour sheds. Testing did not direct treatment.",
  site: "These estimates condition on observed relapse. Site-specific groups were small and the lead-time estimates used different numbers of patients.",
  pole: "POLE status was measured in available tumours. Few events occurred among carriers and the comparison cannot establish whether treatment can safely be omitted.",
  grade: "The subgroup contained few POLE-mutant cancers and no cancer deaths or recurrences among them. The authors used penalised models for these sparse endpoints.",
  relapse: "The analysis is restricted to patients who relapsed. These few cases cannot establish how radiotherapy affects recurrence.",
  external: "Follow-up and available endpoints differed by series. The pooled analysis combines time from diagnosis with time from randomisation and has incomplete treatment information.",
  pool: "The pooled estimate includes the discovery cohort. The paper uses both strict and inclusive cutoffs. It reports no association in a separate cohort without checkpoint inhibitors but gives no treatment interaction test.",
  sensitivity: "The analyses reuse the same patients. Sensitivity analyses cannot exclude selection by sample availability or unmeasured differences.",
  validate: "The threshold was harmonised across assays. The observed association under immunotherapy does not compare immunotherapy with chemotherapy.",
  discover: "The response data were used to select the cutoff. This can exaggerate the apparent separation in the discovery cohort.",
  pd: "PD-L1 results were missing for some patients. These are within-stratum estimates without a test of differential treatment benefit.",
  ratio: "This exploratory comparison is restricted to one centre and divides patients by both mutation burden and mutation pattern.",
  stage: "Staging criteria changed during recruitment and diagnostic imaging was limited. Follow-up was shorter than the later survival landmark for many patients.",
  access: "Treatment depended on clinical fitness and access. Some patients died before treatment could start. Comparing groups from diagnosis can favour treated patients.",
  overall: "Recruitment at referral facilities may omit patients who never reached care. Many had less follow-up than the later survival landmark.",
  hiv: "Most participants living with HIV received antiretroviral treatment. Within-stage results do not establish that the association differs between stages.",
  hivCI: "The printed confidence interval for women living with HIV ends below the point estimate. The paper does not resolve this discrepancy.",
  baseline: "These are observational associations at diagnosis. Clinical fitness, stage and access to treatment can influence each association.",
  screen: "The published interval spans the null despite the small reported p-value. This association among patients diagnosed with cancer cannot establish screening benefit.",
  radiation: "Eligibility does not imply treatment completion. Dose, number of cycles and response can reflect underlying health and survival long enough to finish treatment.",
};

const additions: Record<string, SliceAddition> = {};
const inference = {
  rx: "randomized-comparison",
  stratum: "randomized-subgroup",
  marker: "prognostic-association",
  outcome: "prognostic-association",
  paired: "observational-comparison",
  received: "observational-comparison",
  single: "single-arm",
} as const satisfies Record<string, EvidenceLine["inference"]>;

function study(name: string, situation: Situation, pmid: keyof typeof batch, prefix: string, cohorts: SliceAddition["cohorts"]) {
  const slice: SliceAddition = additions[name] ??= { cohorts: [], bindings: [], claims: [], defeaters: [] };
  slice.cohorts.push(...cohorts);
  const rows = new Map<string, { population: string; analysis?: string; groupBasis: string; subgroup?: { definition: string; basis: string } }>();
  for (const row of batch[pmid]) rows.set(row.id, row);

  return (key: string, endpoint: Endpoint, design: keyof typeof inference, limit: keyof typeof limits, statement: string) => {
    const result = prefix + key;
    const row = rows.get(result);
    if (!row) throw new Error("Missing paper result " + result);
    const id = result + "-claim";
    const random = design === "rx" || design === "stratum";
    const single = design === "single";
    // Only EVIDENCE randomised therapy. The other contrasts describe measured
    // groups or care received, even when the source cohort came from a trial.
    const withinArm = pmid === "35708671" || row.subgroup?.basis === "assigned-treatment" ||
      (pmid === "42706268" && (limit === "within" || limit === "stop"));
    const uncontrolled = single || withinArm;
    const treatmentComparison = row.groupBasis === "assigned-treatment";
    const contrast = treatmentComparison
      ? { intervention: ["icotinib"], comparator: [{ kind: "strategy" as const, id: "adjuvant-chemotherapy" }], regimen: "Adjuvant icotinib versus chemotherapy" }
      : { intervention: [], comparator: [], regimen: row.population };
    const caution = limits[limit];
    const applicability: Record<string, string> = {};
    if (row.analysis === "post-hoc") applicability.analysis = "Retrospective analysis of available samples from EVIDENCE.";
    if (row.subgroup) applicability.subgroup = row.subgroup.definition + ". " + caution;
    slice.bindings.push({
      result, population: situation, endpoint, ...contrast, comparatorKind: treatmentComparison ? "active" : single ? "none" : "observation",
    });
    slice.claims.push({
      id, statement, situation, outcome: { endpoint }, ...contrast,
      kind: random ? "effect" : single || endpoint === "treatment-received" || endpoint === "ctdna-detection" ? "rate" : "prognosis",
      evidence: [{ result, direction: "supports", inference: inference[design], applicability }],
    });
    slice.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: uncontrolled ? "open" : "residual",
      statement: (single ? "This estimate has no concurrent control. " : withinArm ? "This marker comparison has no concurrent treatment control. " : "") + caution,
    });
  };
}

export function appendPool94(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const evidence = study("nsclc-resected", { cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], lungStage: ["II", "IIIA"], driverAlteration: ["egfr-sensitizing"] }, "42706268", "p94-evidence-", [
  { id: "p94-evidence-full", description: "EVIDENCE full analysis set, resected EGFR-mutated stage II to IIIA NSCLC" },
  { id: "p94-evidence-mrd", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, patients with successful blood testing", n: 175, containedIn: "p94-evidence-full" },
  { id: "p94-evidence-landmark", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, postoperative landmark sample", n: 174, containedIn: "p94-evidence-mrd" },
  { id: "p94-evidence-on", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, on-treatment samples", n: 104, containedIn: "p94-evidence-mrd" },
  { id: "p94-evidence-post", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, post-treatment samples", n: 109, containedIn: "p94-evidence-mrd" },
  { id: "p94-evidence-clear", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, landmark-positive with clearance assessment", n: 44, containedIn: "p94-evidence-landmark" },
  { id: "p94-evidence-metastatic", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, relapses with a known metastatic site", n: 53, containedIn: "p94-evidence-mrd" },
  { id: "p94-evidence-lead", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, patients with molecular detection before clinical relapse", containedIn: "p94-evidence-mrd" },
  { id: "p94-evidence-trajectories", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, repeated positive samples with quantitative data", containedIn: "p94-evidence-mrd" },
  { id: "p94-evidence-dual", description: "EVIDENCE, resected EGFR-mutated stage II to IIIA NSCLC, comparison of assay-positive groups", containedIn: "p94-evidence-mrd" },
]);
evidence("full-median", "disease-free-survival", "rx", "full",
  "In the full analysis, median disease-free survival was 47 months with icotinib versus 22.1 months with chemotherapy.");
evidence("full-hr", "disease-free-survival", "rx", "full",
  "The disease-free survival hazard ratio for icotinib versus chemotherapy in the full analysis was 0.36.");
evidence("tested-median", "disease-free-survival", "stratum", "selected",
  "In the subset with molecular testing, median disease-free survival was 47.6 months with icotinib versus 25.1 months with chemotherapy.");
evidence("tested-hr", "disease-free-survival", "stratum", "selected",
  "The disease-free survival hazard ratio for icotinib versus chemotherapy in the subset with molecular testing was 0.37.");
evidence("positive", "ctdna-detection", "single", "landmark",
  "The postoperative blood test detected residual disease in 48 of 174 patients.");
evidence("landmark-median", "disease-free-survival", "marker", "landmark",
  "Median disease-free survival was 20.1 months with residual disease at the landmark and was not reached without it.");
evidence("landmark-all-dfs", "disease-free-survival", "marker", "landmark",
  "With positive versus negative postoperative MRD, the hazard ratio for a disease-free survival event was 4.44.");
evidence("landmark-all-os", "overall-survival", "marker", "landmark",
  "With positive versus negative postoperative MRD, the hazard ratio for death was 6.7.");
evidence("landmark-ico-dfs", "disease-free-survival", "marker", "within",
  "With positive versus negative postoperative MRD, the hazard ratio for a disease-free survival event was 6.29 in the icotinib arm.");
evidence("landmark-ico-os", "overall-survival", "marker", "within",
  "With positive versus negative postoperative MRD, the hazard ratio for death was 6.68 in the icotinib arm.");
evidence("landmark-chemo-dfs", "disease-free-survival", "marker", "within",
  "With positive versus negative postoperative MRD, the hazard ratio for a disease-free survival event was 3.75 in the chemotherapy arm.");
evidence("landmark-chemo-os", "overall-survival", "marker", "within",
  "With positive versus negative postoperative MRD, the hazard ratio for death was 13.46 in the chemotherapy arm.");
evidence("treatment-negative", "disease-free-survival", "stratum", "strata",
  "In patients with a negative landmark test the disease-free survival hazard ratio for icotinib versus chemotherapy was 0.26.");
evidence("treatment-positive", "disease-free-survival", "stratum", "strata",
  "In patients with a positive landmark test the disease-free survival hazard ratio for icotinib versus chemotherapy was 0.4.");
evidence("stage", "ctdna-detection", "marker", "landmark",
  "Postoperative residual disease was detected in 35.8% with stage III and 14.7% with stage II disease.");
evidence("nodes", "ctdna-detection", "marker", "landmark",
  "Detection was more frequent with greater nodal involvement.");
evidence("baseline", "ctdna-detection", "marker", "landmark",
  "Detection did not differ detectably by treatment, tumour T category, histology, sex, age, performance status, EGFR mutation type or smoking status.");
evidence("independent", "disease-free-survival", "marker", "landmark",
  "Postoperative residual disease remained associated with disease-free survival in the adjusted analysis.");
evidence("contribution", "disease-free-survival", "marker", "model",
  "Landmark MRD accounted for a larger share of predictive capacity than adjuvant treatment.");
evidence("interaction-stage", "disease-free-survival", "marker", "interaction",
  "The association between landmark residual disease and disease-free survival varied by tumour stage.");
evidence("interaction-sex", "disease-free-survival", "marker", "interaction",
  "The association between landmark residual disease and disease-free survival varied by sex.");
evidence("interaction-smoking", "disease-free-survival", "marker", "interaction",
  "The association between landmark residual disease and disease-free survival varied by smoking status.");
evidence("stage-estimates", "disease-free-survival", "marker", "interaction",
  "The reported hazard ratios for landmark MRD positivity were 17.56 in stage II and 2.94 in stage IIIA.");
evidence("concentration", "disease-free-survival", "single", "within",
  "Higher landmark ctDNA concentrations correlated with shorter disease-free survival on chemotherapy.");
evidence("concentration-ico", "disease-free-survival", "marker", "within",
  "The association of higher ctDNA concentration with shorter disease-free survival did not reach significance on icotinib.");
evidence("on-positive", "ctdna-detection", "single", "serial",
  "Residual disease was detected during therapy in 27 of 104 patients receiving icotinib.");
evidence("on-relapse", "disease-free-survival", "marker", "serial",
  "On icotinib, the reported relapse hazard was 14.66 times as high with any positive test than with consistently negative tests.");
evidence("on-npv", "time-to-recurrence", "single", "serial",
  "Among those consistently negative on icotinib, 72 of 77 had no recurrence.");
evidence("on-deaths", "overall-survival", "single", "serial",
  "No deaths were reported among patients with negative on-treatment tests.");
evidence("post-dfs", "disease-free-survival", "marker", "serial",
  "After therapy, the disease-free survival hazard ratio comparing positive with negative tests was 5.98.");
evidence("serial-positive", "ctdna-detection", "single", "serial",
  "At least one test was positive in 83 of 175 patients.");
evidence("serial-dfs", "disease-free-survival", "marker", "serial",
  "With positive versus negative serial testing, the hazard ratio for a disease-free survival event was 7.82.");
evidence("serial-os", "overall-survival", "marker", "serial",
  "With positive versus negative serial testing, the hazard ratio for death was 7.95.");
evidence("ppv", "time-to-recurrence", "single", "serial",
  "At the initial cutoff the proportion with recurrence after a positive test was 54.2%.");
evidence("ppv-180", "time-to-recurrence", "single", "serial",
  "At 180 days after testing, PPV for recurrence was 42.5%.");
evidence("ppv-360", "time-to-recurrence", "single", "serial",
  "At 360 days after testing, PPV for recurrence was 63.9%.");
evidence("ppv-720", "time-to-recurrence", "single", "serial",
  "At 720 days after testing, PPV for recurrence was 90.3%.");
evidence("npv", "time-to-recurrence", "single", "serial",
  "At the initial cutoff the proportion with no recurrence after negative tests was 91.3%.");
evidence("npv-180", "time-to-recurrence", "single", "serial",
  "At 180 days after testing, NPV for recurrence was 96.8%.");
evidence("npv-360", "time-to-recurrence", "single", "serial",
  "At 360 days after testing, NPV for recurrence was 90.6%.");
evidence("npv-720", "time-to-recurrence", "single", "serial",
  "At 720 days after testing, NPV for recurrence was 73.9%.");
evidence("ico-serial-positive", "ctdna-detection", "single", "serial",
  "Serial testing detected residual disease in 46 of 106 patients assigned icotinib.");
evidence("ico-serial-dfs", "disease-free-survival", "marker", "within",
  "In the icotinib arm the reported relapse hazard was 13.77 times as high with positive serial testing.");
evidence("ico-serial-median", "disease-free-survival", "marker", "within",
  "With icotinib, median disease-free survival was 36.4 months with positive serial tests and was not reached with negative tests.");
evidence("ico-serial-npv", "time-to-recurrence", "single", "serial",
  "Of 60 patients with negative serial tests on icotinib, 58 remained recurrence-free.");
evidence("ico-post", "disease-free-survival", "marker", "within",
  "Positive results on post-treatment testing on icotinib were associated with poorer outcomes.");
evidence("chemo-post", "disease-free-survival", "marker", "within",
  "Positive results on post-treatment testing after chemotherapy were associated with poorer outcomes.");
evidence("chemo-serial", "disease-free-survival", "marker", "within",
  "Positive results on serial testing in the chemotherapy group were associated with poorer outcomes.");
evidence("new-relapses", "time-to-recurrence", "single", "update",
  "Of 25 initially relapse-free patients with positive tests and updated records, 18 later relapsed.");
evidence("extended-0-0", "time-to-recurrence", "single", "update",
  "The updated positive predictive value was 75.9% overall including the landmark test.");
evidence("extended-0-1", "time-to-recurrence", "single", "update",
  "The updated positive predictive value was 67.4% for icotinib including the landmark test.");
evidence("extended-0-2", "time-to-recurrence", "single", "update",
  "The updated positive predictive value was 86.5% for chemotherapy including the landmark test.");
evidence("extended-1-0", "time-to-recurrence", "single", "update",
  "The updated positive predictive value was 83.3% overall after excluding the landmark test.");
evidence("extended-1-1", "time-to-recurrence", "single", "update",
  "The updated positive predictive value was 75.8% for icotinib after excluding the landmark test.");
evidence("extended-1-2", "time-to-recurrence", "single", "update",
  "The updated positive predictive value was 90.9% for chemotherapy after excluding the landmark test.");
evidence("persistent-clearance", "ctdna-detection", "single", "update",
  "Six of seven patients still free from relapse had long-term clearance after early positive tests.");
evidence("levels-on", "ctdna-detection", "outcome", "serial",
  "Patients with recurrence had higher ctDNA concentrations during icotinib.");
evidence("levels-post-ico", "ctdna-detection", "outcome", "serial",
  "Patients with recurrence had higher ctDNA concentrations after icotinib.");
evidence("levels-post-chemo", "ctdna-detection", "outcome", "serial",
  "Patients with recurrence had higher ctDNA concentrations after chemotherapy.");
evidence("on-post", "ctdna-detection", "paired", "serial",
  "Positive samples collected during treatment had higher ctDNA concentrations than positive samples after treatment.");
evidence("kinetics-0", "ctdna-detection", "stratum", "strata",
  "Among those positive at the landmark, icotinib was associated with more clearance of residual disease.");
evidence("kinetics-1", "ctdna-detection", "stratum", "strata",
  "Among those negative at the landmark, icotinib was associated with less molecular recurrence.");
evidence("stop", "ctdna-detection", "paired", "stop",
  "Detection rose after the planned course of icotinib in patients initially testing negative.");
evidence("week-0", "disease-free-survival", "marker", "week",
  "At 24 weeks after randomisation, the reported hazard ratio for relapse with positive versus negative tests was 60.99 in the icotinib arm.");
evidence("week-relapse-0", "time-to-recurrence", "single", "week",
  "Among patients with a positive test at 24 weeks after randomisation on icotinib, 8 of 9 had a recurrence.");
evidence("week-1", "disease-free-survival", "marker", "week",
  "At 24 weeks after randomisation, the reported hazard ratio for relapse with positive versus negative tests was 9.18 in the chemotherapy arm.");
evidence("week-relapse-1", "time-to-recurrence", "single", "week",
  "Among patients with a positive test at 24 weeks after randomisation on chemotherapy, 14 of 15 had a recurrence.");
evidence("week-sensitivity", "disease-free-survival", "marker", "week",
  "The association persisted when investigators restarted the survival clock at week 24.");
evidence("timing", "disease-free-survival", "marker", "model",
  "The model using 24 weeks after randomisation MRD best distinguished disease-free survival among the time points compared.");
evidence("clear", "ctdna-detection", "single", "week",
  "Among 44 initially positive patients with assessment at 24 weeks after randomisation, 29 cleared residual disease.");
evidence("clear-baseline", "ctdna-detection", "outcome", "week",
  "Lower initial ctDNA concentrations were associated with later clearance.");
evidence("clear-arms", "ctdna-detection", "stratum", "strata",
  "Clearance was seen in 76% with icotinib and 52.6% with chemotherapy.");
evidence("cleared-dfs", "disease-free-survival", "received", "clearance",
  "Among those with clearance, disease-free survival was reported as 47.6 months with icotinib and 21.4 months with chemotherapy.");
evidence("persistent-dfs", "disease-free-survival", "single", "clearance",
  "Median disease-free survival was 10 months for patients with persistent positivity.");
evidence("both-0", "ctdna-detection", "single", "assay",
  "Among patients with positive tumour-informed testing, 32 of 48 also tested positive for EGFR at the landmark.");
evidence("both-dfs-0", "disease-free-survival", "marker", "assay",
  "At the landmark, median disease-free survival was shortest when both assays were positive.");
evidence("both-1", "ctdna-detection", "single", "assay",
  "Among patients with positive tumour-informed testing, 53 of 83 also tested positive for EGFR on longitudinal testing.");
evidence("both-dfs-1", "disease-free-survival", "marker", "assay",
  "At longitudinal testing, median disease-free survival was shortest when both assays were positive.");
evidence("both-hr", "disease-free-survival", "marker", "assay",
  "Among positive landmark tests, the recurrence hazard ratio comparing dual positivity with tumour-informed positivity alone was 1.95.");
evidence("detection-all", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 45 of 53 cases with known sites.");
evidence("detection-multiple", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 3 of 3 cases with multiple recurrence.");
evidence("detection-pleural", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 6 of 6 cases with pleural recurrence.");
evidence("detection-bone", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 10 of 11 cases with bone recurrence.");
evidence("detection-lung", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 8 of 9 cases with lung recurrence.");
evidence("detection-nodal", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 10 of 12 cases with nodal recurrence.");
evidence("detection-brain", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 7 of 10 cases with brain recurrence.");
evidence("detection-liver", "ctdna-detection", "single", "site",
  "Serial tumour-informed testing detected residual disease in 1 of 2 cases with liver recurrence.");
evidence("assay-lung", "ctdna-detection", "paired", "site",
  "For lung recurrence, detection was 56% with EGFR alone versus 89% with the tumour-informed assay.");
evidence("assay-bone", "ctdna-detection", "paired", "site",
  "For bone recurrence, detection was 55% with EGFR alone versus 91% with the tumour-informed assay.");
evidence("assay-brain", "ctdna-detection", "paired", "site",
  "For brain recurrence, detection was 50% with EGFR alone versus 70% with the tumour-informed assay.");
evidence("cnv", "ctdna-detection", "paired", "site",
  "With neutral EGFR copy number, sensitivity was 61% with EGFR alone versus 85% with the broader test.");
evidence("gain", "ctdna-detection", "single", "site",
  "EGFR testing detected 86% of relapses in the copy-gain subgroup.");
evidence("lead", "time-to-recurrence", "marker", "site",
  "Median lead time to relapse was 135 days with EGFR alone and 169 days with tumour-informed testing.");
evidence("trajectories", "ctdna-detection", "outcome", "serial",
  "In patients with repeated positive samples, DNA concentrations rose before recurrence but remained low and stable among those free of recurrence.");
evidence("landmark-content", "ctdna-detection", "marker", "assay",
  "At landmark testing, DNA concentrations were higher when both assays detected residual disease.");
evidence("longitudinal-content", "ctdna-detection", "marker", "assay",
  "At longitudinal testing, DNA concentrations were higher when both assays detected residual disease.");
evidence("egfr-pleural", "ctdna-detection", "single", "site",
  "EGFR testing detected all observed cases with pleural recurrence.");
evidence("egfr-multiple", "ctdna-detection", "single", "site",
  "EGFR testing detected all observed cases with multiple recurrence.");

const portec = study("gynae-endometrial-cervical", { cancer: "endometrial" }, "25505230", "p94-portec-", [
  { id: "p94-portec-all", description: "PORTEC trials, endometrial cancers with successful POLE sequencing", n: 788 },
  { id: "p94-portec-grade", description: "PORTEC endometrial cancers of grade 3", n: 109, containedIn: "p94-portec-all" },
  { id: "p94-portec-distant", description: "PORTEC patients with recurrent POLE-mutant endometrial cancer", n: 3, containedIn: "p94-portec-all" },
  { id: "p94-portec-endometrioid", description: "PORTEC grade 3 endometrioid cancers", n: 97, containedIn: "p94-portec-grade" },
  { id: "p94-portec-external", description: "Additional endometrial cancer series from Leuven, Zurich/Basel and TCGA", n: 628 },
  { id: "p94-portec-pooled", description: "PORTEC plus external series with data for the specified endpoint", overlapsWith: ["p94-portec-all","p94-portec-external"] },
]);
portec("rfs-events", "recurrence-free-survival", "marker", "pole",
  "In the combined PORTEC studies, recurrence was recorded in 3 of 48 women with a POLE mutation and 104 of 740 with wild-type POLE.");
portec("rfs-landmark", "recurrence-free-survival", "marker", "pole",
  "In the combined PORTEC studies, the ten-year estimate for recurrence was 5.5% with a POLE mutation and 15.2% with wild-type POLE.");
portec("rfs-unadjusted", "recurrence-free-survival", "marker", "pole",
  "In the combined PORTEC studies, the unadjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.41.");
portec("rfs-adjusted", "recurrence-free-survival", "marker", "pole",
  "In the combined PORTEC studies, the adjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.43.");
portec("css-events", "disease-specific-survival", "marker", "pole",
  "In the combined PORTEC studies, death from endometrial cancer was recorded in 1 of 48 women with a POLE mutation and 72 of 740 with wild-type POLE.");
portec("css-landmark", "disease-specific-survival", "marker", "pole",
  "In the combined PORTEC studies, the ten-year estimate for cancer-specific survival was 97.7% with a POLE mutation and 89.7% with wild-type POLE.");
portec("css-unadjusted", "disease-specific-survival", "marker", "pole",
  "In the combined PORTEC studies, the unadjusted hazard ratio for death from endometrial cancer with a POLE mutation versus wild type was 0.2.");
portec("css-adjusted", "disease-specific-survival", "marker", "pole",
  "In the combined PORTEC studies, the adjusted hazard ratio for death from endometrial cancer with a POLE mutation versus wild type was 0.19.");
portec("os-events", "overall-survival", "marker", "pole",
  "In the combined PORTEC studies, death from any cause was recorded in 12 of 48 women with a POLE mutation and 248 of 740 with wild-type POLE.");
portec("os-landmark", "overall-survival", "marker", "pole",
  "In the combined PORTEC studies, the ten-year estimate for overall survival was 76.2% with a POLE mutation and 70.4% with wild-type POLE.");
portec("os-unadjusted", "overall-survival", "marker", "pole",
  "In the combined PORTEC studies, the unadjusted hazard ratio for death from any cause with a POLE mutation versus wild type was 0.69.");
portec("os-adjusted", "overall-survival", "marker", "pole",
  "In the combined PORTEC studies, the adjusted hazard ratio for death from any cause with a POLE mutation versus wild type was 1.06.");
portec("grade-rfs-events", "recurrence-free-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, recurrence was recorded in 0 of 15 women with a POLE mutation and 29 of 94 with wild-type POLE.");
portec("grade-rfs-landmark", "recurrence-free-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the ten-year estimate for recurrence was 0% with a POLE mutation and 30.8% with wild-type POLE.");
portec("grade-rfs-unadjusted", "recurrence-free-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the unadjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.09.");
portec("grade-rfs-adjusted", "recurrence-free-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the adjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.11.");
portec("grade-css-events", "disease-specific-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, death from endometrial cancer was recorded in 0 of 15 women with a POLE mutation and 25 of 94 with wild-type POLE.");
portec("grade-css-landmark", "disease-specific-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the ten-year estimate for cancer-specific survival was 100% with a POLE mutation and 73.4% with wild-type POLE.");
portec("grade-css-unadjusted", "disease-specific-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the unadjusted hazard ratio for death from endometrial cancer with a POLE mutation versus wild type was 0.11.");
portec("grade-css-adjusted", "disease-specific-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the adjusted hazard ratio for death from endometrial cancer with a POLE mutation versus wild type was 0.14.");
portec("grade-os-events", "overall-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, death from any cause was recorded in 4 of 15 women with a POLE mutation and 46 of 94 with wild-type POLE.");
portec("grade-os-landmark", "overall-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the ten-year estimate for overall survival was 73.3% with a POLE mutation and 60% with wild-type POLE.");
portec("grade-os-unadjusted", "overall-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the unadjusted hazard ratio for death from any cause with a POLE mutation versus wild type was 0.49.");
portec("grade-os-adjusted", "overall-survival", "marker", "grade",
  "In the high-grade PORTEC subgroup, the adjusted hazard ratio for death from any cause with a POLE mutation versus wild type was 0.78.");
portec("distant", "distant-metastasis", "single", "relapse",
  "All three recurrences in the POLE-mutant group were distant without local or regional relapse.");
portec("endometrioid-unadjusted", "recurrence-free-survival", "marker", "grade",
  "Among high-grade endometrioid tumours, the unadjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.11.");
portec("endometrioid-adjusted", "recurrence-free-survival", "marker", "grade",
  "Among high-grade endometrioid tumours, the adjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.12.");
portec("external-leuven-rfs", "recurrence-free-survival", "marker", "external",
  "In the Leuven series the authors reported no recurrence with a POLE mutation, compared with 31.6% for other tumours.");
portec("external-tcga-rfs", "recurrence-free-survival", "marker", "external",
  "In the TCGA series the authors reported no recurrence with a POLE mutation, compared with 19% for other tumours.");
portec("external-leuven-css", "disease-specific-survival", "marker", "external",
  "In the Leuven series the authors reported no death from endometrial cancer with a POLE mutation, compared with 18.6% for other tumours.");
portec("external-zurich-css", "disease-specific-survival", "marker", "external",
  "In the Zurich/Basel series the authors reported no death from endometrial cancer with a POLE mutation, compared with 10.8% for other tumours.");
portec("external-null", "recurrence-free-survival", "marker", "external",
  "No individual external series found a significant survival difference by POLE status.");
portec("pooled-rfs", "recurrence-free-survival", "marker", "external",
  "The pooled adjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.33.");
portec("pooled-css", "disease-specific-survival", "marker", "external",
  "The pooled adjusted hazard ratio for cancer death with a POLE mutation versus wild type was 0.26.");
portec("pooled-sensitivity", "recurrence-free-survival", "marker", "external",
  "The pooled adjusted hazard ratio for recurrence with a POLE mutation versus wild type was 0.34 after excluding wild-type nonendometrioid cancers.");

const tmb = study("metastatic-nsclc", { cancer: "nsclc" }, "35708671", "p94-tmb-", [
  { id: "p94-tmb-all", description: "pooled advanced NSCLC cohort on PD-1 or PD-L1 inhibition without chemotherapy, harmonised TMB threshold", n: 1552 },
  { id: "p94-tmb-su", description: "SU2C/Mark Foundation advanced NSCLC cohort on PD-1 or PD-L1 inhibition without chemotherapy, high TMB above 16 mutations per megabase", n: 166, containedIn: "p94-tmb-all" },
  { id: "p94-tmb-dfci", description: "DFCI advanced NSCLC cohort on PD-1 or PD-L1 inhibition without chemotherapy, high TMB above 19.3 mutations per megabase", n: 714, containedIn: "p94-tmb-all" },
  { id: "p94-tmb-msk", description: "MSKCC advanced NSCLC cohort on PD-1 or PD-L1 inhibition without chemotherapy, high TMB above 19 mutations per megabase", n: 672, containedIn: "p94-tmb-all" },
  { id: "p94-tmb-pd-0", description: "Pooled advanced NSCLC on immunotherapy, PD-L1 <1%", containedIn: "p94-tmb-all" },
  { id: "p94-tmb-pd-1", description: "Pooled advanced NSCLC on immunotherapy, PD-L1 1%-49%", containedIn: "p94-tmb-all" },
  { id: "p94-tmb-pd-2", description: "Pooled advanced NSCLC on immunotherapy, PD-L1 ≥50%", containedIn: "p94-tmb-all" },
  { id: "p94-tmb-high", description: "DFCI immunotherapy cohort with high tumour mutation burden", containedIn: "p94-tmb-dfci" },
  { id: "p94-tmb-low", description: "DFCI immunotherapy cohort with low tumour mutation burden", containedIn: "p94-tmb-dfci" },
]);
tmb("all-orr", "objective-response", "marker", "pool",
  "In the pooled cohort, objective response was 49.1% with high tumour mutation burden and 21.5% with low burden.");
tmb("all-pfs", "progression-free-survival", "marker", "pool",
  "In the pooled cohort, the hazard ratio for progression or death was 0.4 for high versus low mutation burden.");
tmb("median-pfs", "progression-free-survival", "marker", "pool",
  "Pooled progression-free survival was 11.4 versus 2.8 months for high versus low mutation burden.");
tmb("all-os", "overall-survival", "marker", "pool",
  "In the pooled cohort, the hazard ratio for death was 0.46 for high versus low mutation burden.");
tmb("median-os", "overall-survival", "marker", "pool",
  "Pooled overall survival was 36.1 versus 12.4 months for high versus low mutation burden.");
tmb("meta-orr", "objective-response", "marker", "pool",
  "For objective response, the adjusted odds ratio comparing high with low mutation burden across cohorts was 2.9.");
tmb("adjusted-orr", "objective-response", "marker", "sensitivity",
  "The association held after adjustment and sensitivity analyses for missing PD-L1 data for objective response.");
tmb("exclude-orr", "objective-response", "marker", "sensitivity",
  "The association held after excluding never smokers and cancers positive for EGFR or ALK for objective response.");
tmb("decile-orr", "objective-response", "marker", "sensitivity",
  "Only the highest percentiles had better outcomes than the bottom decile for objective response.");
tmb("meta-pfs", "progression-free-survival", "marker", "pool",
  "For progression-free survival, the adjusted hazard ratio comparing high with low mutation burden across cohorts was 0.47.");
tmb("adjusted-pfs", "progression-free-survival", "marker", "sensitivity",
  "The association held after adjustment and sensitivity analyses for missing PD-L1 data for progression-free survival.");
tmb("exclude-pfs", "progression-free-survival", "marker", "sensitivity",
  "The association held after excluding never smokers and cancers positive for EGFR or ALK for progression-free survival.");
tmb("decile-pfs", "progression-free-survival", "marker", "sensitivity",
  "Only the highest percentiles had better outcomes than the bottom decile for progression-free survival.");
tmb("meta-os", "overall-survival", "marker", "pool",
  "For overall survival, the adjusted hazard ratio comparing high with low mutation burden across cohorts was 0.59.");
tmb("adjusted-os", "overall-survival", "marker", "sensitivity",
  "The association held after adjustment and sensitivity analyses for missing PD-L1 data for overall survival.");
tmb("exclude-os", "overall-survival", "marker", "sensitivity",
  "The association held after excluding never smokers and cancers positive for EGFR or ALK for overall survival.");
tmb("decile-os", "overall-survival", "marker", "sensitivity",
  "Only the highest percentiles had better outcomes than the bottom decile for overall survival.");
tmb("responders", "objective-response", "outcome", "sensitivity",
  "Responders had higher tumour mutation burden in each cohort.");
tmb("su-orr", "objective-response", "marker", "validate",
  "In the SU2C/Mark Foundation cohort, objective response was 89.5% with high tumour mutation burden and 37.4% with low burden.");
tmb("su-pfs", "progression-free-survival", "marker", "validate",
  "In the SU2C/Mark Foundation cohort, the hazard ratio for progression or death was 0.18 for high versus low mutation burden.");
tmb("su-os", "overall-survival", "marker", "validate",
  "In the SU2C/Mark Foundation cohort, the hazard ratio for death was 0.18 for high versus low mutation burden.");
tmb("dfci-orr", "objective-response", "marker", "validate",
  "In the DFCI cohort, objective response was 44.9% with high tumour mutation burden and 21.1% with low burden.");
tmb("dfci-pfs", "progression-free-survival", "marker", "validate",
  "In the DFCI cohort, the hazard ratio for progression or death was 0.5 for high versus low mutation burden.");
tmb("dfci-os", "overall-survival", "marker", "validate",
  "In the DFCI cohort, the hazard ratio for death was 0.55 for high versus low mutation burden.");
tmb("msk-orr", "objective-response", "marker", "discover",
  "In the MSKCC cohort, objective response was 42.5% with high tumour mutation burden and 18% with low burden.");
tmb("msk-pfs", "progression-free-survival", "marker", "discover",
  "In the MSKCC cohort, the hazard ratio for progression or death was 0.38 for high versus low mutation burden.");
tmb("msk-os", "overall-survival", "marker", "discover",
  "In the MSKCC cohort, the hazard ratio for death was 0.46 for high versus low mutation burden.");
tmb("pd-0-orr", "objective-response", "marker", "pd",
  "For tumours with PD-L1 expression of <1%, objective response was 46.7% with high mutation burden and 8.7% with low burden.");
tmb("pd-1-orr", "objective-response", "marker", "pd",
  "For tumours with PD-L1 expression of 1%-49%, objective response was 50% with high mutation burden and 18.7% with low burden.");
tmb("pd-2-orr", "objective-response", "marker", "pd",
  "For tumours with PD-L1 expression of ≥50%, objective response was 56.5% with high mutation burden and 38.1% with low burden.");
tmb("pd-0-pfs", "progression-free-survival", "marker", "pd",
  "For tumours with PD-L1 expression of <1%, median progression-free survival was 10.7 months with high mutation burden and 2.1 months with low burden.");
tmb("pd-1-pfs", "progression-free-survival", "marker", "pd",
  "For tumours with PD-L1 expression of 1%-49%, median progression-free survival was 13.6 months with high mutation burden and 2.9 months with low burden.");
tmb("pd-2-pfs", "progression-free-survival", "marker", "pd",
  "For tumours with PD-L1 expression of ≥50%, median progression-free survival was 18.1 months with high mutation burden and 5.2 months with low burden.");
tmb("pd-0-os", "overall-survival", "marker", "pd",
  "For tumours with PD-L1 expression of <1%, median overall survival was 23.9 months with high mutation burden and 10.4 months with low burden.");
tmb("pd-1-os", "overall-survival", "marker", "pd",
  "For tumours with PD-L1 expression of 1%-49%, median overall survival was not reached with high mutation burden and 11.3 months with low burden.");
tmb("pd-2-os", "overall-survival", "marker", "pd",
  "For tumours with PD-L1 expression of ≥50%, median overall survival was 47.7 months with high mutation burden and 21.4 months with low burden.");
tmb("high-ratio-pfs", "progression-free-survival", "marker", "ratio",
  "With high mutation burden, the hazard ratio for progression or death comparing high with low transversion-transition ratio was 0.41.");
tmb("high-ratio-os", "overall-survival", "marker", "ratio",
  "With high mutation burden, the hazard ratio for death comparing high with low transversion-transition ratio was 0.44.");
tmb("low-ratio-pfs", "progression-free-survival", "marker", "ratio",
  "With low mutation burden, the hazard ratio for progression or death comparing high with low transversion-transition ratio was 0.81.");
tmb("low-ratio-os", "overall-survival", "marker", "ratio",
  "With low mutation burden, the hazard ratio for death comparing high with low transversion-transition ratio was 0.85.");

const botswana = study("gynae-endometrial-cervical", { cancer: "cervical" }, "36337265", "p94-botswana-", [
  { id: "p94-botswana-all", description: "Botswana Prospective Cancer Cohort, invasive cervical cancer", n: 1043 },
  { id: "p94-botswana-radiation", description: "Botswana cervical cancers eligible for radiation or chemoradiation, stage IB2 or above", n: 902, containedIn: "p94-botswana-all" },
]);
botswana("stage-median", "overall-survival", "marker", "stage",
  "Median survival was not reached in stages IA, IB or II and was 2.32 years in stage III and 1.33 years in stage IV.");
botswana("any-median", "overall-survival", "received", "access",
  "Median survival was not reached among treated patients and was half a year among untreated patients.");
botswana("stage-2", "overall-survival", "marker", "stage",
  "Estimated 2-year survival fell with advancing stage at diagnosis.");
botswana("all-2", "overall-survival", "single", "overall",
  "Overall survival at 2 years was 67.2% in the Botswana cohort.");
botswana("hiv-2", "overall-survival", "marker", "hiv",
  "The study reported 2-year survival of 65.9% and 71.6% among women with and without HIV respectively.");
botswana("any-2", "overall-survival", "received", "access",
  "Estimated 2-year survival was 70.5% versus 23.4% in treated versus untreated patients.");
botswana("stage-5", "overall-survival", "marker", "stage",
  "Estimated 5-year survival fell with advancing stage at diagnosis.");
botswana("all-5", "overall-survival", "single", "overall",
  "Overall survival at 5 years was 56.4% in the Botswana cohort.");
botswana("hiv-5", "overall-survival", "marker", "hivCI",
  "The study reported 5-year survival of 60% and 60.5% among women with and without HIV respectively.");
botswana("any-5", "overall-survival", "received", "access",
  "Estimated 5-year survival was 59.4% versus 15.3% in treated versus untreated patients.");
botswana("age-mid-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 0.81 for age 40 to 59 versus the youngest age group.");
botswana("age-mid-adjusted", "overall-survival", "marker", "baseline",
  "The adjusted hazard ratio for death was 0.86 for age 40 to 59 versus the youngest age group.");
botswana("age-old-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 0.91 for age above 60 versus the youngest age group.");
botswana("age-old-adjusted", "overall-survival", "marker", "baseline",
  "The adjusted hazard ratio for death was 1.07 for age above 60 versus the youngest age group.");
botswana("partner-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 0.98 for married or partnered versus single.");
botswana("widow-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 0.94 for divorced or widowed versus single.");
botswana("distance-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 1.06 for distance 100 to 500 km versus distance under 100 km.");
botswana("far-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 0.92 for distance over 500 km versus the group living nearest to care.");
botswana("screen-unadjusted", "overall-survival", "marker", "screen",
  "The unadjusted hazard ratio for death was 0.72 for prior cervical screening versus no prior screening.");
botswana("hiv-unadjusted", "overall-survival", "marker", "hiv",
  "The unadjusted hazard ratio for death was 1.17 for women living with hiv versus women without hiv.");
botswana("hiv-adjusted", "overall-survival", "marker", "hiv",
  "The adjusted hazard ratio for death was 1.28 for women living with hiv versus women without hiv.");
botswana("ii-unadjusted", "overall-survival", "marker", "stage",
  "The unadjusted hazard ratio for death was 2.19 for stage ii versus stage i.");
botswana("ii-adjusted", "overall-survival", "marker", "stage",
  "The adjusted hazard ratio for death was 1.91 for stage ii versus stage i.");
botswana("iii-unadjusted", "overall-survival", "marker", "stage",
  "The unadjusted hazard ratio for death was 5.09 for stage iii versus stage i.");
botswana("iii-adjusted", "overall-survival", "marker", "stage",
  "The adjusted hazard ratio for death was 3.99 for stage iii versus stage i.");
botswana("iv-unadjusted", "overall-survival", "marker", "stage",
  "The unadjusted hazard ratio for death was 7.23 for stage iv versus stage i.");
botswana("iv-adjusted", "overall-survival", "marker", "stage",
  "The adjusted hazard ratio for death was 5.06 for stage iv versus stage i.");
botswana("creatinine-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 1.001 for a unit increase in creatinine.");
botswana("creatinine-adjusted", "overall-survival", "marker", "baseline",
  "The adjusted hazard ratio for death was 1.001 for a unit increase in creatinine.");
botswana("hb-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 0.37 for haemoglobin above 10 g/dl versus haemoglobin at most 10 g/dl.");
botswana("hb-adjusted", "overall-survival", "marker", "baseline",
  "The adjusted hazard ratio for death was 0.51 for haemoglobin above 10 g/dl versus haemoglobin at most 10 g/dl.");
botswana("anc-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 1.01 for a unit increase in absolute neutrophil count.");
botswana("wbc-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 1.002 for a unit increase in white blood cell count.");
botswana("albumin-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 0.96 for a unit increase in albumin.");
botswana("kps-unadjusted", "overall-survival", "marker", "baseline",
  "The unadjusted hazard ratio for death was 1.89 for karnofsky score below 90 versus karnofsky score of at least 90.");
botswana("kps-adjusted", "overall-survival", "marker", "baseline",
  "The adjusted hazard ratio for death was 1.53 for karnofsky score below 90 versus karnofsky score of at least 90.");
botswana("treated-pattern", "overall-survival", "received", "access",
  "The authors described similar baseline associations with survival among treated patients and in the full cohort.");
botswana("hiv-stage", "overall-survival", "marker", "hiv",
  "Only in stage III did the authors report a significant survival difference by HIV status.");
botswana("treated", "treatment-received", "single", "access",
  "In Botswana, 92.7% of patients in this cohort received treatment.");
botswana("treatment-pattern", "treatment-received", "received", "access",
  "Chemoradiation was the most frequently reported treatment in the Botswana cohort.");
botswana("receipt-brachy", "treatment-received", "single", "radiation",
  "Brachytherapy was reported for 63.1% of eligible patients.");
botswana("receipt-dose", "treatment-received", "single", "radiation",
  "Radiation dose equivalent to at least 75 Gy was reported for 52.1% of eligible patients.");
botswana("receipt-cis", "treatment-received", "single", "radiation",
  "At least one concurrent cisplatin cycle was reported for 57% of eligible patients.");
botswana("eligible-hb", "overall-survival", "marker", "radiation",
  "Among radiation-eligible patients the adjusted hazard ratio for death was 0.57 for Haemoglobin above 10 g/dL versus Haemoglobin at most 10 g/dL.");
botswana("eligible-ii", "overall-survival", "marker", "radiation",
  "Among radiation-eligible patients the adjusted hazard ratio for death was 2.07 for Stage II versus Stage I.");
botswana("eligible-iii", "overall-survival", "marker", "radiation",
  "Among radiation-eligible patients the adjusted hazard ratio for death was 2.59 for Stage III versus Stage I.");
botswana("eligible-kps", "overall-survival", "marker", "radiation",
  "Among radiation-eligible patients the adjusted hazard ratio for death was 1.39 for baseline performance score with the reference unstated.");
botswana("eligible-response", "overall-survival", "outcome", "radiation",
  "Among radiation-eligible patients the adjusted hazard ratio for death was 1.58 for Partial response versus Complete response.");
botswana("eligible-dose", "overall-survival", "received", "radiation",
  "Among radiation-eligible patients the adjusted hazard ratio for death was 1.47 for EQD2 below 79 Gy versus EQD2 at least 79 Gy.");
botswana("eligible-cycles", "overall-survival", "received", "radiation",
  "Among radiation-eligible patients the adjusted hazard ratio for death was 1.63 for Fewer than four chemotherapy cycles versus At least four chemotherapy cycles.");
botswana("duration", "treatment-received", "single", "radiation",
  "The reported median duration from treatment start to completion was 44 days.");
