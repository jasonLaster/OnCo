import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./indolent-mantle-lymphoma/bindings";
import { flFirst, follicular, mantle } from "./indolent-mantle-lymphoma/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of the Europe PMC fullTextXML responses.
// PMC9762339 009b2acf681df0fdf6928d4a0841c966b972f91eb4ba7557dae917e0ebd93e0a
// PMC13423673 eda5d5b7f73549cab5df5092c34e3af51f47abca7ab9e55e224444d51263df94
// PMC9412011 7c0e1ebab8636a6b541c20c8dc61f0a45b2b3870fb2651767b3518c345637a54
// PMC9553375 278640bd451843ec3bec5ba2f3567a1ba52a4cce1f9b3286f250eb7302fab411

const exalt: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p70-x-tested", n: 143, description: "EXALT participants tested by single-cell functional profiling" },
    { id: "p70-x-eval", n: 76, containedIn: "p70-x-tested", description: "Evaluable participants including physician-selected treatment" },
    { id: "p70-x-guided", n: 56, containedIn: "p70-x-eval", description: "Primary analysis of assay-guided therapy" },
    { id: "p70-x-match", n: 52, containedIn: "p70-x-eval", overlapsWith: ["p70-x-guided"], description: "Positive matching score after blinded reanalysis of the assay" },
    { id: "p70-x-ongoing", n: 11, containedIn: "p70-x-guided", description: "Response ongoing at censoring" },
    { id: "p70-x-fit", containedIn: "p70-x-guided", description: "ECOG performance status zero or one at treatment start", overlapsWith: ["p70-x-ongoing", "p70-x-lymphoid", "p70-x-myeloid"] },
    { id: "p70-x-less-fit", n: 17, containedIn: "p70-x-guided", description: "ECOG performance status two or higher at treatment start", overlapsWith: ["p70-x-ongoing", "p70-x-lymphoid", "p70-x-myeloid"] },
    { id: "p70-x-myeloid", n: 14, containedIn: "p70-x-guided", description: "Acute myeloid leukaemia", overlapsWith: ["p70-x-ongoing"] },
    { id: "p70-x-lymphoid", containedIn: "p70-x-guided", description: "Lymphoid cancers", overlapsWith: ["p70-x-ongoing"] },
    // Diagnosis counts in Table 1 differ from the prose. Neither denominator is assumed here.
    { id: "p70-x-t", containedIn: "p70-x-lymphoid", description: "T-cell non-Hodgkin lymphoma" },
    { id: "p70-x-b", containedIn: "p70-x-lymphoid", description: "B-cell non-Hodgkin lymphoma" },
  ],
};
const minsk: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p70-b-all", n: 76, description: "Minsk academic CD19 CAR T-cell study (NCT07524816), all infused patients" },
    { id: "p70-b-dlbcl", n: 42, containedIn: "p70-b-all", description: "Diffuse large B-cell lymphoma" },
    { id: "p70-b-pmbcl", n: 11, containedIn: "p70-b-all", description: "Primary mediastinal B-cell lymphoma" },
    { id: "p70-b-fl", n: 18, containedIn: "p70-b-all", description: "Follicular lymphoma" },
    { id: "p70-b-mantle", n: 5, containedIn: "p70-b-all", description: "Mantle cell lymphoma" },
    { id: "p70-b-early", containedIn: "p70-b-all", description: "Early haematotoxicity assessment", overlapsWith: ["p70-b-dlbcl", "p70-b-pmbcl", "p70-b-fl", "p70-b-mantle", "p70-b-igg"] },
    { id: "p70-b-igg", containedIn: "p70-b-all", description: "Immunoglobulin measurements after a year or longer", overlapsWith: ["p70-b-dlbcl", "p70-b-pmbcl", "p70-b-fl", "p70-b-mantle"] },
  ],
};
const relevance: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p73-r-chemo", description: "RELEVANCE participants assigned to rituximab and investigator-selected chemotherapy", containedIn: "iml-relevance", trial: "relevance", n: 517 },
    { id: "p73-r-progression", description: "RELEVANCE participants with progression", containedIn: "iml-relevance", trial: "relevance" },
    { id: "p70-r-pod", n: 124, trial: "relevance", containedIn: "iml-relevance", description: "Progression within two years of first-line therapy", overlapsWith: ["p70-r-salvage", "iml-relevance-safety"] },
    { id: "p70-r-salvage", n: 206, trial: "relevance", containedIn: "iml-relevance", description: "Received additional treatment after relapse", overlapsWith: ["iml-relevance-safety"] },
  ],
};

const additions: Record<string, SliceAddition> = {
  "aml-mds-treatment": exalt,
  "dlbcl-treatment": minsk,
  "indolent-mantle-lymphoma": relevance,
};

export function appendPool70(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const limits = {
  access: "Only some people who underwent testing received the recommended therapy. Outcomes in that group cannot describe all tested patients.",
  within: "Each patient contributed a previous course of treatment. Selection for further therapy and changes in disease over time could affect the comparison.",
  response: "The study used different response criteria across diagnoses, sometimes relying on blood findings when marrow was unavailable.",
  selected: "The analysis depends on responses observed after treatment began. Continuing responses can change with follow-up.",
  exception: "The investigators defined exceptional response after designing the study and used different thresholds by diagnosis.",
  sub: "These descriptive subgroups are small. Neither the diagnosis nor performance status was randomly assigned.",
  matched: "The updated assay classified treatment after the fact and excluded some evaluable patients.",
  discordant: "The post hoc analysis prints 28% alongside 13 of 52. The count and percentage disagree. This record retains the printed counts.",
  choice: "Patients and clinicians chose the alternative treatments. Differences in who received them could explain part of the survival difference.",
  scan: "Three patients died before the first scan. The paper reports percentages without a separate denominator for the scan.",
  flTime: "The Results section places this estimate at three years and the abstract at four. Only eighteen patients had this diagnosis.",
  tail: "The median follow-up for the full cohort was under eight months. Longer-term estimates depend on relatively few observations. The paper does not identify the printed uncertainty as confidence intervals.",
  small: "Few patients had this lymphoma subtype. Its response and progression rates are uncertain.",
  cause: "The cause remained undetermined in two deaths classified as unrelated to relapse.",
  tox: "The safety data include lymphodepletion and supportive care. The first ten patients received prophylactic tocilizumab.",
  icans: "The Results and Discussion report 31.6% for neurotoxicity of any grade. The abstract reports a lower percentage.",
  assessed: "The paper gives no clear denominator for this assessment. Its percentage cannot be applied to all infused patients.",
  update: "This is the five-year MURANO update. The authors treated the P values as descriptive. Investigators assessed progression.",
  arm: "This estimate describes the venetoclax arm alone. Follow-up continued beyond the reported analysis.",
  complete: "Completion required two years without progression. Counting from treatment start selects patients who were already doing well.",
  marker: "Baseline disease features can be associated with prognosis. This comparison cannot establish whether the marker changes treatment benefit.",
  mrd: "The analysis selects patients by residual disease after treatment. It cannot establish whether changing treatment based on that test improves survival.",
  salvage: "Progression and subsequent treatment occurred after randomisation. Patients receiving further treatment were selected and their therapies were not randomly assigned.",
  surveillance: "The five-year update narrowed adverse event collection after treatment. Counts alone cannot establish treatment-related risk.",
  cr: "Independent review included unconfirmed complete responses. These response rates cannot establish a difference in survival.",
  interim: "This was the second interim analysis. Later follow-up could change the estimates.",
  treated: "The denominator includes patients who started study treatment. Some randomised participants never started it.",
  pod: "This post hoc analysis starts the survival clock at early progression. The treatment groups were selected by an event after randomisation.",
  fatal: "These events occurred during the treatment risk window. The report does not attribute every death to the study drugs.",
  second: "The study recorded subsequent cancers during follow-up. It cannot determine the cause of each cancer.",
  deaths: "These are interim counts. The groups also differed in cause of death, and the counts alone cannot establish a survival advantage.",
};

type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind">;
const strategy = (id: string) => ({ kind: "strategy" as const, id });
const single = (intervention: Arms["intervention"]): Arms => ({ intervention, comparator: [], comparatorKind: "none" });
const guided = [strategy("exalt-assay-guided-treatment")];
const previous = [strategy("exalt-previous-treatment")];
const nhl: Situation = { cancer: "non-hodgkin-lymphoma" };
const aml: Situation = { cancer: "aml" };
const lymphoid: Situation[] = [nhl, { cancer: "all-leukemia" }];
const mixed: Situation[] = [aml, ...lymphoid];
const dlbcl: Situation = { cancer: "dlbcl" };
const pmbcl: Situation = { cancer: "primary-mediastinal-b-cell-lymphoma" };

function report(slice: SliceAddition, arms: Arms, design: "single" | "randomized" | "descriptive" | "observational" | "prognostic" = "single") {
  return (id: string, population: Situation | Situation[], endpoint: Endpoint, statement: string, limit: string, notes: string[] = []) => {
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" || endpoint === "second-primary";
    const situation = Array.isArray(population) ? population[0] : population;
    const applicability = Object.fromEntries(notes.map(key => [key, limit]));
    if (Array.isArray(population)) applicability.cancer = "EXALT pooled blood cancers. The estimate cannot be assigned to an individual diagnosis.";
    const uncontrolled = design === "single" || design === "observational" || design === "prognostic";
    slice.bindings.push({ result: id, population, endpoint, ...arms });
    slice.claims.push({
      id, situation, statement, intervention: arms.intervention, comparator: arms.comparator, outcome: { endpoint },
      kind: safety ? "safety" : design === "randomized" ? "effect" : design === "prognostic" ? "prognosis" : "rate",
      evidence: [{ result: id, direction: "supports", applicability,
        inference: design === "single" ? "single-arm" : design === "randomized" ? "randomized-comparison"
          : design === "observational" ? "observational-comparison" : design === "prognostic" ? "prognostic-association" : "rate-description" }],
    });
    slice.defeaters.push({
      id: id + (uncontrolled ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: uncontrolled ? "This analysis has no randomised control group. " + limit : limit,
    });
  };
}

const guidedResult = report(exalt, single(guided));
const prior = report(exalt, single(previous));
const paired = report(exalt, { intervention: guided, comparator: previous, comparatorKind: "active" }, "observational");
const matched = report(exalt, single([strategy("exalt-retrospectively-matched-treatment")]));
const observed = report(exalt, { intervention: guided, comparator: [strategy("physician-choice")], comparatorKind: "active" }, "observational");
const minskResult = report(minsk, single([{ kind: "procedure", id: "minsk-academic-cd19-car-t" }]));
const relevanceResult = report(relevance, arms.relevance, "randomized");
const relevanceDescription = report(relevance, arms.relevance, "descriptive");

// EXALT, PMID 34635570
guidedResult("p70-x-uptake", mixed, "treatment-received",
  "In EXALT, 56 of 143 tested patients received therapy guided by the assay.", limits.access);
guidedResult("p70-x-ratio", mixed, "progression-free-survival",
  "In EXALT, 30 of 56 patients had progression-free survival at least 1.3 times as long as on their previous treatment.", limits.within);
guidedResult("p70-x-year", mixed, "progression-free-survival",
  "In EXALT, 13 of 56 patients remained progression-free after 12 months on assay-guided treatment.", limits.within);
prior("p70-x-prior-year", mixed, "progression-free-survival",
  "On their previous treatment, 3 of the 56 EXALT patients had remained progression-free after 12 months.", limits.within);
paired("p70-x-hazard", mixed, "progression-free-survival",
  "EXALT reported a progression-free survival hazard ratio of 0.58 on assay-guided therapy compared with the same patients’ previous therapy.", limits.within);
guidedResult("p70-x-all-response", mixed, "objective-response",
  "In EXALT, the objective response rate on assay-guided treatment was 55% in the mixed primary analysis group.", limits.response);
guidedResult("p70-x-lymphoid-response", lymphoid, "objective-response",
  "In EXALT, the objective response rate on assay-guided treatment was 60% in the lymphoid subgroup.", limits.response);
guidedResult("p70-x-myeloid-response", aml, "objective-response",
  "In EXALT, the objective response rate on assay-guided treatment was 41% in the myeloid subgroup.", limits.response);
guidedResult("p70-x-ongoing", mixed, "objective-response",
  "In EXALT, 11 patients still had a response at the cutoff.", limits.response);
guidedResult("p70-x-ongoing-pfs", mixed, "progression-free-survival",
  "EXALT reported median progression-free survival of 718 days among patients still responding at the cutoff.", limits.selected, ["subgroup"]);
guidedResult("p70-x-exceptional", mixed, "progression-free-survival",
  "In EXALT, 12 of 56 patients met the study definition of exceptional response on assay-guided treatment.", limits.exception, ["analysis"]);
guidedResult("p70-x-consolidation", mixed, "treatment-received",
  "In EXALT, 8 of 56 patients received an allogeneic transplant or donor lymphocyte infusion after complete remission.", limits.selected);
guidedResult("p70-x-fit-ratio", mixed, "progression-free-survival",
  "In EXALT, 62% of patients with ECOG ≤1 reached a progression-free survival ratio of at least 1.3.", limits.sub);
guidedResult("p70-x-fit-pfs", mixed, "progression-free-survival",
  "In EXALT, median progression-free survival on assay-guided treatment was 207 days for patients with ECOG ≤1.", limits.sub);
guidedResult("p70-x-less-fit-ratio", mixed, "progression-free-survival",
  "In EXALT, 35% of patients with ECOG >1 reached a progression-free survival ratio of at least 1.3.", limits.sub);
guidedResult("p70-x-less-fit-pfs", mixed, "progression-free-survival",
  "In EXALT, median progression-free survival on assay-guided treatment was 29 days for patients with ECOG >1.", limits.sub);
guidedResult("p70-x-t-exceptional", nhl, "progression-free-survival",
  "In EXALT, 44% of patients with T-cell lymphoma met the exceptional response threshold.", limits.exception, ["analysis"]);
guidedResult("p70-x-t-pfs", nhl, "progression-free-survival",
  "In EXALT, median progression-free survival on assay-guided treatment was 235 days for patients with T-cell lymphoma.", limits.sub);
guidedResult("p70-x-b-pfs", nhl, "progression-free-survival",
  "In EXALT, median progression-free survival on assay-guided treatment was 60 days for patients with B-cell lymphoma.", limits.sub);
matched("p70-x-match-response", mixed, "objective-response",
  "In the EXALT reanalysis, 26 of 52 patients whose treatment matched the updated assay had an objective response.", limits.matched, ["analysis"]);
matched("p70-x-match-year", mixed, "progression-free-survival",
  "In the EXALT reanalysis, 13 of 52 patients on matched treatment were progression-free after 12 months.", limits.discordant, ["analysis"]);
observed("p70-x-os", mixed, "overall-survival",
  "EXALT reported longer survival with assay-guided treatment than in its observational physician-choice cohort.", limits.choice);

// Minsk, PMID 42539439
minskResult("p70-b-base-cr", nhl, "complete-response",
  "The Minsk CAR T-cell study reported a day 30 complete response rate of 57.5% across diagnoses.", limits.scan);
minskResult("p70-b-base-pd", nhl, "clinical-progression",
  "The Minsk CAR T-cell study reported progression at day 30 in 17.8% across diagnoses.", limits.scan);
minskResult("p70-b-base-efs-1y", nhl, "event-free-survival",
  "In Minsk, estimated event-free survival 1 year after CAR T-cell infusion was 50.4% across diagnoses.", limits.tail);
minskResult("p70-b-base-efs-4y", nhl, "event-free-survival",
  "In Minsk, estimated event-free survival 4 years after CAR T-cell infusion was 46.2% across diagnoses.", limits.tail);
minskResult("p70-b-base-os-1y", nhl, "overall-survival",
  "In Minsk, estimated overall survival 1 year after CAR T-cell infusion was 73% across diagnoses.", limits.tail);
minskResult("p70-b-base-os-4y", nhl, "overall-survival",
  "In Minsk, estimated overall survival 4 years after CAR T-cell infusion was 67% across diagnoses.", limits.tail);
minskResult("p70-b-dlbcl-cr", dlbcl, "complete-response",
  "The Minsk CAR T-cell study reported a day 30 complete response rate of 51.3% in diffuse large B-cell lymphoma.", limits.scan, ["subgroup"]);
minskResult("p70-b-dlbcl-pd", dlbcl, "clinical-progression",
  "The Minsk CAR T-cell study reported progression at day 30 in 17.9% in diffuse large B-cell lymphoma.", limits.scan, ["subgroup"]);
minskResult("p70-b-dlbcl-efs-1y", dlbcl, "event-free-survival",
  "In Minsk, estimated event-free survival 1 year after CAR T-cell infusion was 35.3% in diffuse large B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-dlbcl-efs-4y", dlbcl, "event-free-survival",
  "In Minsk, estimated event-free survival 4 years after CAR T-cell infusion was 35.3% in diffuse large B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-dlbcl-os-1y", dlbcl, "overall-survival",
  "In Minsk, estimated overall survival 1 year after CAR T-cell infusion was 57% in diffuse large B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-dlbcl-os-4y", dlbcl, "overall-survival",
  "In Minsk, estimated overall survival 4 years after CAR T-cell infusion was 52.2% in diffuse large B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-pmbcl-cr", pmbcl, "complete-response",
  "The Minsk CAR T-cell study reported a day 30 complete response rate of 36.4% in primary mediastinal B-cell lymphoma.", limits.small, ["subgroup"]);
minskResult("p70-b-pmbcl-pd", pmbcl, "clinical-progression",
  "The Minsk CAR T-cell study reported progression at day 30 in 27.3% in primary mediastinal B-cell lymphoma.", limits.small, ["subgroup"]);
minskResult("p70-b-pmbcl-efs-1y", pmbcl, "event-free-survival",
  "In Minsk, estimated event-free survival 1 year after CAR T-cell infusion was 51.9% in primary mediastinal B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-pmbcl-efs-4y", pmbcl, "event-free-survival",
  "In Minsk, estimated event-free survival 4 years after CAR T-cell infusion was 41.6% in primary mediastinal B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-pmbcl-os-1y", pmbcl, "overall-survival",
  "In Minsk, estimated overall survival 1 year after CAR T-cell infusion was 81.8% in primary mediastinal B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-pmbcl-os-4y", pmbcl, "overall-survival",
  "In Minsk, estimated overall survival 4 years after CAR T-cell infusion was 61.4% in primary mediastinal B-cell lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-fl-cr", follicular, "complete-response",
  "The Minsk CAR T-cell study reported a day 30 complete response rate of 83.3% in follicular lymphoma.", limits.small, ["subgroup"]);
minskResult("p70-b-fl-pd", follicular, "clinical-progression",
  "The Minsk CAR T-cell study reported progression at day 30 in 11.1% in follicular lymphoma.", limits.small, ["subgroup"]);
minskResult("p70-b-fl-efs-1y", follicular, "event-free-survival",
  "In Minsk, estimated event-free survival 1 year after CAR T-cell infusion was 88.5% in follicular lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-fl-efs-3y", follicular, "event-free-survival",
  "In Minsk, estimated event-free survival 3 years after CAR T-cell infusion was 81.7% in follicular lymphoma.", limits.flTime, ["subgroup"]);
minskResult("p70-b-fl-os-1y", follicular, "overall-survival",
  "In Minsk, estimated overall survival 1 year after CAR T-cell infusion was 94.4% in follicular lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-fl-os-3y", follicular, "overall-survival",
  "In Minsk, estimated overall survival 3 years after CAR T-cell infusion was 94.4% in follicular lymphoma.", limits.tail, ["subgroup"]);
minskResult("p70-b-mantle-progression", mantle, "clinical-progression",
  "After CAR T-cell infusion in Minsk, 2 of 5 patients with mantle cell lymphoma had disease progression.", limits.small, ["subgroup"]);
minskResult("p70-b-mantle-relapse", mantle, "clinical-progression",
  "After CAR T-cell infusion in Minsk, 1 of 5 patients with mantle cell lymphoma had relapse.", limits.small, ["subgroup"]);
minskResult("p70-b-nrm", nhl, "adverse-event",
  "In Minsk, 6 of 76 CAR T-cell recipients died without relapse or progression.", limits.cause);
minskResult("p70-b-crs", nhl, "adverse-event",
  "The Minsk study reported cytokine release syndrome in 43.4% after CAR T-cell infusion.", limits.tox);
minskResult("p70-b-severe-crs", nhl, "adverse-event",
  "The Minsk study reported grade 3 or higher cytokine release syndrome in 2.6% after CAR T-cell infusion.", limits.tox);
minskResult("p70-b-icans", nhl, "adverse-event",
  "The Minsk study reported immune effector cell-associated neurotoxicity syndrome in 31.6% after CAR T-cell infusion.", limits.icans);
minskResult("p70-b-severe-icans", nhl, "adverse-event",
  "The Minsk study reported grade 3 or higher neurotoxicity in 5.3% after CAR T-cell infusion.", limits.tox);
minskResult("p70-b-joint", nhl, "adverse-event",
  "The Minsk study reported concurrent neurotoxicity and cytokine release syndrome in 21% after CAR T-cell infusion.", limits.tox);
minskResult("p70-b-neutropenia", nhl, "adverse-event",
  "The Minsk study reported grade 3 neutropenia in 21.3% of patients assessed for early blood toxicity.", limits.assessed);
minskResult("p70-b-profound", nhl, "adverse-event",
  "The Minsk study reported grade 4 haematological toxicity in 4.2% of patients assessed for early blood toxicity.", limits.assessed);
minskResult("p70-b-haem", nhl, "adverse-event",
  "The Minsk study reported grade 3 or 4 haematological toxicity in 25.5% of patients assessed for early blood toxicity.", limits.assessed);
minskResult("p70-b-infection", nhl, "adverse-event",
  "The Minsk study reported infectious complications in 22.9% after CAR T-cell infusion.", limits.tox);
minskResult("p70-b-igg", nhl, "adverse-event",
  "The Minsk study reported persistent hypogammaglobulinaemia in 49.9% at least 12 months after CAR T-cell infusion.", limits.assessed);

// RELEVANCE, PMID 35947804
relevanceResult("p70-r-cr", flFirst, "complete-response",
  "In RELEVANCE, complete response at 120 weeks was 48% with lenalidomide and rituximab and 53% with rituximab and chemotherapy.", limits.cr);
// The chemotherapy backbone comparisons and post-progression analyses do
// not describe the randomised comparison in the full first-line population.
relevanceResult("p70-r-efs", flFirst, "event-free-survival",
  "In RELEVANCE for previously untreated follicular lymphoma, event-free survival did not differ significantly between lenalidomide plus rituximab and chemotherapy plus rituximab.",
  "The main text gives no effect size. A non-significant test cannot show that treatments work equally well.");
relevanceResult("p70-r-modifiers", flFirst, "progression-free-survival",
  "In RELEVANCE for previously untreated follicular lymphoma, the authors described similar progression-free survival effects of lenalidomide plus rituximab versus chemotherapy plus rituximab across conventional risk groups.",
  "The authors did not report an interaction test in this statement. The groups overlap.");
relevanceResult("p70-r-orr", flFirst, "objective-response",
  "In RELEVANCE, overall response was 61% with lenalidomide and rituximab and 65% with rituximab and chemotherapy.", limits.cr);
relevanceResult("p70-r-pfs-median", flFirst, "progression-free-survival",
  "Neither RELEVANCE group had reached median progression-free survival after 354 events.", limits.interim, ["immature"]);
relevanceResult("p70-r-os-median", flFirst, "overall-survival",
  "Neither RELEVANCE group had reached median overall survival at the second interim analysis.", limits.interim, ["immature"]);
relevanceDescription("p70-r-completion", flFirst, "treatment-received",
  "In RELEVANCE, 69% completed treatment with lenalidomide and rituximab and 71% completed rituximab and chemotherapy.", limits.treated);
relevanceDescription("p70-r-stop", flFirst, "treatment-discontinuation",
  "In RELEVANCE, 31% stopped treatment early with lenalidomide and rituximab and 29% with rituximab and chemotherapy.", limits.treated);
relevanceDescription("p70-r-stop-tox", flFirst, "treatment-discontinuation",
  "In RELEVANCE, 44 patients stopped for toxicity with lenalidomide and rituximab and 16 with rituximab and chemotherapy.", limits.treated);
relevanceDescription("p70-r-stop-pd", flFirst, "treatment-discontinuation",
  "In RELEVANCE, 64 patients stopped for progressive disease with lenalidomide and rituximab and 71 with rituximab and chemotherapy.", limits.treated);
relevanceDescription("p70-r-pod", flFirst, "clinical-progression",
  "RELEVANCE recorded progression or relapse within 24 months in 67 patients with lenalidomide and rituximab and 57 with rituximab and chemotherapy.", limits.interim);
relevanceDescription("p70-r-salvage", flFirst, "treatment-received",
  "In RELEVANCE, 107 patients initially assigned to lenalidomide and rituximab and 99 assigned to rituximab and chemotherapy received further treatment after relapse.", limits.salvage);
relevanceDescription("p70-r-salvage-orr", flFirst, "objective-response",
  "In RELEVANCE, overall response on subsequent treatment was 61% after lenalidomide and rituximab and 59% after rituximab and chemotherapy.", limits.salvage, ["subgroup"]);
relevanceDescription("p70-r-salvage-cr", flFirst, "complete-response",
  "In RELEVANCE, confirmed or unconfirmed complete response on subsequent treatment was 37% after lenalidomide and rituximab and 45% after rituximab and chemotherapy.", limits.salvage, ["subgroup"]);
relevanceResult("p70-r-transformation", flFirst, "clinical-progression",
  "Over 72 months, RELEVANCE documented histological transformation in 13 of 513 patients with lenalidomide and rituximab and 11 of 517 with rituximab and chemotherapy.", limits.interim);
relevanceResult("p70-r-incidence", flFirst, "clinical-progression",
  "In RELEVANCE, the six-year cumulative incidence of transformation was 4.4% with lenalidomide and rituximab and 3.3% with rituximab and chemotherapy.", limits.interim);
relevanceDescription("p70-r-pod-survival", flFirst, "overall-survival",
  "In RELEVANCE patients with early progression, five-year survival from progression was 59% in the lenalidomide group and 60% in the chemotherapy group.", limits.pod, ["subgroup", "analysis"]);
relevanceDescription("p70-r-grade-five", flFirst, "adverse-event",
  "In RELEVANCE, 9 patients experienced grade 5 treatment-emergent events with lenalidomide and rituximab and 6 with rituximab and chemotherapy.", limits.fatal);
relevanceDescription("p70-r-second", flFirst, "second-primary",
  "In RELEVANCE, second primary malignancies occurred in 11% with lenalidomide and rituximab and 13% with rituximab and chemotherapy.", limits.second);
relevanceDescription("p70-r-deaths", flFirst, "overall-survival",
  "RELEVANCE recorded 59 deaths with lenalidomide and rituximab and 55 with rituximab and chemotherapy.", limits.deaths);
relevanceDescription("p70-r-on-treatment", flFirst, "overall-survival",
  "RELEVANCE recorded 3 deaths during treatment with lenalidomide and rituximab and 5 with rituximab and chemotherapy.", limits.deaths);
relevanceDescription("p70-r-lymphoma", flFirst, "disease-specific-survival",
  "RELEVANCE recorded 29 deaths from lymphoma with lenalidomide and rituximab and 17 with rituximab and chemotherapy.", limits.deaths);
relevanceDescription("p70-r-cardiac", flFirst, "adverse-event",
  "RELEVANCE recorded 0 deaths from cardiac disorders with lenalidomide and rituximab and 4 with rituximab and chemotherapy.", limits.deaths);

// The six-year landmark already has a result and a binding. Cite it without creating a second extraction.
relevance.claims.push({
  id: "p70-r-six-year-pfs", kind: "rate", situation: flFirst, outcome: { endpoint: "progression-free-survival" },
  intervention: arms.relevance.intervention, comparator: arms.relevance.comparator,
  statement: "Six-year progression-free survival in RELEVANCE was 60% with lenalidomide and rituximab and 59% with rituximab and chemotherapy.",
  evidence: [{ result: "iml-relevance-pfs-landmark", direction: "supports", inference: "rate-description",
    applicability: { immature: limits.interim } }],
});
