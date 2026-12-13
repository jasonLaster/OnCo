import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { unfitIdh1 } from "./aml-mds-treatment/situations";
import { THIRD_LINE_PLUS } from "./dlbcl-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./mpn-treatment/bindings";
import { comfort1 } from "./mpn-treatment/situations";

// SHA-256 of each NCBI PMC EFetch JATS response.
// PMC6881098 c73e49dbba151a6776087059d9b1317ea2775c1337f5065475cfa64ac2f42726
// PMC7771719 3f2acaec8c54ac66b1b704de8f0d22ce358dcbcd150cef31e5245100bd50d255
// PMC12868022 d6709844b963061cd94aa1441d5accc96fbf52078603872450d1e7f4221e4889
// PMC5622445 11bebabea6c08b3dede95cb702a213c7c84dcc70ceb78a182e11d630c1333e18

const lymphoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p34-heme-kn-first", n: 21, description: "KEYNOTE-013 participants with relapsed or refractory primary mediastinal large B-cell lymphoma" },
    { id: "p34-heme-kn-second", trial: "keynote-170", n: 53, description: "Patients treated with pembrolizumab in KEYNOTE-170" },
    { id: "p34-heme-ep-diffuse", trial: "epcore-nhl-1", n: 139, containedIn: "epcore-nhl-1-lbcl",
      description: "Patients with diffuse large B-cell lymphoma in the epcoritamab expansion cohort" },
    { id: "p34-heme-ep-complete", trial: "epcore-nhl-1", n: 65, containedIn: "epcore-nhl-1-lbcl", overlapsWith: ["p34-heme-ep-diffuse"],
      description: "Patients with a complete response to epcoritamab by investigator assessment" },
    { id: "p34-heme-ep-evaluable", trial: "epcore-nhl-1", n: 119, containedIn: "epcore-nhl-1-lbcl", overlapsWith: ["p34-heme-ep-diffuse", "p34-heme-ep-complete"],
      description: "Epcoritamab recipients with evaluable plasma testing for residual disease" },
    { id: "p34-heme-ep-cycle", trial: "epcore-nhl-1", n: 35, containedIn: "p34-heme-ep-evaluable",
      description: "Patients evaluable for residual disease on the first day of cycle 13" },
  ],
};

const leukaemia: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p34-heme-aml-treated", trial: "nct02677922", n: 23,
      description: "All patients given ivosidenib plus azacitidine in the dose-finding and expansion stages" },
    { id: "p34-heme-aml-remission", trial: "nct02677922", n: 16, containedIn: "p34-heme-aml-treated",
      description: "Patients in complete remission with full or partial blood count recovery" },
  ],
};

const myelofibrosis: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  // The two transfusion definitions use different observation windows.
  cohorts: [
    { id: "p34-heme-mf-nonindependent-anaemia-set", containedIn: "mpn-comfort-pooled",
      description: "Pooled COMFORT participants with baseline anaemia and not transfusion independent at week 24" },
    { id: "p34-heme-mf-nonindependent-no-anaemia-set", containedIn: "mpn-comfort-pooled",
      description: "Pooled COMFORT participants without baseline anaemia and not transfusion independent at week 24" },
    { id: "p34-heme-mf-dependent-anaemia-set", containedIn: "mpn-comfort-pooled", overlapsWith: ["p34-heme-mf-nonindependent-anaemia-set"],
      description: "Pooled COMFORT participants with baseline anaemia and transfusion dependent at week 24" },
    { id: "p34-heme-mf-dependent-no-anaemia-set", containedIn: "mpn-comfort-pooled", overlapsWith: ["p34-heme-mf-nonindependent-no-anaemia-set"],
      description: "Pooled COMFORT participants without baseline anaemia and transfusion dependent at week 24" },
  ],
};

const additions: Record<string, SliceAddition> = {
  "dlbcl-treatment": lymphoma,
  "aml-mds-treatment": leukaemia,
  "mpn-treatment": myelofibrosis,
};

export function appendPool34Heme(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}

type Treatment = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen">;
function report(slice: SliceAddition, study: string, situation: Situation, treatment: Treatment) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string, notes: string[] = [],
    inference: "single-arm" | "randomized-comparison" | "rate-description" = "single-arm", assay?: string) => {
    const id = "p34-heme-" + study + "-" + key;
    const single = inference === "single-arm";
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    slice.bindings.push({ result: id, population: situation, endpoint, comparatorKind: single ? "none" : "active", ...treatment, assay });
    slice.claims.push({
      id, situation, statement, outcome: { endpoint }, ...treatment, assay,
      kind: safety ? "safety" : inference === "randomized-comparison" ? "effect" : "rate",
      evidence: [{ result: id, direction: "supports", inference,
        applicability: Object.fromEntries(notes.map(note => [note, limit])) }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: single ? "There was no concurrent control group. " + limit : limit,
    });
  };
}

const keynote = report(lymphoma, "kn", { cancer: "primary-mediastinal-b-cell-lymphoma", performanceStatus: ["0-1"] }, {
  intervention: ["pembrolizumab"], comparator: [], regimen: "Pembrolizumab for relapsed or refractory mediastinal disease",
});
const firstReview = "Investigators assessed the primary response endpoint in the earlier trial. These figures come from central review of the small mediastinal lymphoma cohort.";
const knPfs = "Progression-free survival was secondary. Follow-up differed between the two studies, so these estimates cannot establish a difference between cohorts.";
const knOs = "Some patients subsequently underwent transplantation. Later therapy and the small cohort limit attribution of survival to pembrolizumab.";
const knSafety = "Investigators judged whether events were related to treatment. The studies excluded people with a history of pneumonitis or recent systemic treatment for autoimmune disease.";
const knInterest = "The sponsor specified which events to count regardless of whether investigators attributed them to pembrolizumab. Few events occurred.";
const central = "The trial enrolled patients with good performance status and compared response against a historical threshold. Response alone cannot establish a survival benefit.";
const criteria = "The same patients underwent assessment under two sets of response criteria. The exploratory Lugano reading classified more responses as complete.";
keynote("phase-one-orr", "objective-response", "In KEYNOTE-013, central review found an objective response to pembrolizumab in 48% of patients.", firstReview);
keynote("phase-one-cr", "complete-response", "In KEYNOTE-013, central review found a complete response to pembrolizumab in 7 of 21 patients.", firstReview);
keynote("phase-one-pfs", "progression-free-survival", "In KEYNOTE-013, median progression-free survival with pembrolizumab was 10.4 months.", knPfs);
keynote("phase-one-pfs-year", "progression-free-survival", "In KEYNOTE-013, estimated progression-free survival at 12 months with pembrolizumab was 47%.", knPfs);
keynote("phase-one-os", "overall-survival", "In KEYNOTE-013, median overall survival with pembrolizumab was 31.4 months.", knOs);
keynote("phase-one-os-year", "overall-survival", "In KEYNOTE-013, estimated survival at 12 months with pembrolizumab was 65%.", knOs);
keynote("phase-one-related", "adverse-event", "In KEYNOTE-013, 15 of 21 patients had an adverse event attributed to pembrolizumab.", knSafety);
keynote("phase-one-severe", "adverse-event", "In KEYNOTE-013, 5 of 21 patients had a grade 3 or 4 adverse event attributed to pembrolizumab.", knSafety);
keynote("phase-one-interest", "adverse-event", "In KEYNOTE-013, 4 of 21 pembrolizumab recipients had an adverse event on the sponsor’s list of events of interest.", knInterest);
keynote("phase-one-immune", "adverse-event", "In KEYNOTE-013, 1 of 21 pembrolizumab recipients developed grade 3 myositis.", knInterest);
keynote("phase-two-orr", "objective-response", "In KEYNOTE-170, central review found an objective response to pembrolizumab in 45% of patients.", central);
keynote("phase-two-cr", "complete-response", "In KEYNOTE-170, central review found a complete response to pembrolizumab in 7 of 53 patients.", criteria);
keynote("phase-two-lugano", "complete-response", "In KEYNOTE-170, 11 of 53 patients had a complete response to pembrolizumab by Lugano criteria.", criteria, ["analysis"]);
keynote("phase-two-pfs", "progression-free-survival", "In KEYNOTE-170, median progression-free survival with pembrolizumab was 5.5 months.", knPfs);
keynote("phase-two-pfs-year", "progression-free-survival", "In KEYNOTE-170, estimated progression-free survival at 12 months with pembrolizumab was 38%.", knPfs);
keynote("phase-two-os", "overall-survival", "In KEYNOTE-170, median overall survival with pembrolizumab had not been reached.", knOs);
keynote("phase-two-os-year", "overall-survival", "In KEYNOTE-170, estimated survival at 12 months with pembrolizumab was 58%.", knOs);
keynote("phase-two-related", "adverse-event", "In KEYNOTE-170, 30 of 53 patients had an adverse event attributed to pembrolizumab.", knSafety);
keynote("phase-two-severe", "adverse-event", "In KEYNOTE-170, 12 of 53 patients had a grade 3 or 4 adverse event attributed to pembrolizumab.", knSafety);
keynote("phase-two-interest", "adverse-event", "In KEYNOTE-170, 6 of 53 pembrolizumab recipients had an adverse event on the sponsor’s list of events of interest.", knInterest);
keynote("phase-two-immune", "adverse-event", "In KEYNOTE-170, 1 of 53 pembrolizumab recipients developed grade 4 pneumonitis.", knInterest);

const combination = report(leukaemia, "aml", unfitIdh1, { intervention: ["ivosidenib", "azacitidine"], comparator: [] });
const amlResponse = "The study combined dose finding and expansion. The investigators knew the treatment, and a marrow response alone cannot establish longer survival.";
const amlCrh = "The sponsor derived the category with partial blood count recovery. The combined endpoint also includes patients with full recovery.";
const amlSurvival = "Most patients were censored at the analysis. Limited follow-up leaves the later part of the survival curve uncertain.";
const clearance = "This exploratory analysis selected patients who achieved remission. Loss of the IDH1 signal in one specimen cannot exclude other residual leukaemic clones.";
const early = "These are early deaths from any cause. The small cohort gives limited information about uncommon fatal events.";
const anyToxicity = "The study enrolled people with newly diagnosed leukaemia who could not receive intensive induction. Disease and treatment can both contribute to these events.";
const amlRelated = "Attribution to either component counted. These data cannot separate the toxicity of ivosidenib from that of azacitidine.";
const ds = "All reported cases resolved. The small number of cases limits estimates of the frequency of severe differentiation syndrome.";
const hospital = "This counts patients admitted for adverse events. It cannot determine how often each person returned or which admissions treatment caused.";
const interrupt = "Some patients paused both drugs. The interruption groups overlap, and a pause need not mean permanent discontinuation.";
combination("orr", "objective-response", "With ivosidenib plus azacitidine, 18 of 23 patients responded.", amlResponse);
combination("cr", "complete-response", "With ivosidenib plus azacitidine, 14 of 23 patients achieved complete remission.", amlResponse);
combination("incomplete", "objective-response", "With ivosidenib plus azacitidine, 2 of 23 patients achieved complete remission with incomplete haematologic or platelet recovery.", amlResponse);
combination("mlfs", "objective-response", "With ivosidenib plus azacitidine, 2 of 23 patients achieved a morphologic leukaemia-free state.", amlResponse);
combination("crh", "complete-response", "With ivosidenib plus azacitidine, 69.6% achieved complete remission with full or partial blood count recovery.", amlCrh);
combination("os", "overall-survival", "Median overall survival with ivosidenib plus azacitidine was not estimable at a median follow-up of 16.1 months.", amlSurvival);
combination("os-year", "overall-survival", "Estimated survival at 12 months from the first dose of ivosidenib plus azacitidine was 82%.", amlSurvival);
combination("marrow", "mrd-negativity", "Among patients in remission with full or partial count recovery on ivosidenib plus azacitidine, 11 of 16 cleared mutant IDH1 in bone marrow mononuclear cells.", clearance, ["analysis", "subgroup"], "single-arm", "BEAMing (beads, emulsion, amplification, magnetics) digital polymerase chain reaction");
combination("blood", "mrd-negativity", "Among patients in remission with full or partial count recovery on ivosidenib plus azacitidine, 12 of 16 cleared mutant IDH1 in peripheral blood mononuclear cells.", clearance, ["analysis", "subgroup"], "single-arm", "BEAMing (beads, emulsion, amplification, magnetics) digital polymerase chain reaction");
combination("mortality-30", "early-death", "Mortality by day 30 was 0% with ivosidenib plus azacitidine.", early);
combination("mortality-60", "early-death", "Mortality by day 60 was 4% with ivosidenib plus azacitidine.", early);
combination("severe", "adverse-event", "All 23 patients given ivosidenib plus azacitidine experienced a grade 3 or higher adverse event.", anyToxicity);
combination("neutropenia", "adverse-event", "Investigators attributed grade 3 or higher neutropenia to ivosidenib, azacitidine or both in 22% of patients.", amlRelated);
combination("anaemia", "adverse-event", "Investigators attributed grade 3 or higher anaemia to ivosidenib, azacitidine or both in 13% of patients.", amlRelated);
combination("platelets", "adverse-event", "Investigators attributed grade 3 or higher thrombocytopenia to ivosidenib, azacitidine or both in 13% of patients.", amlRelated);
combination("qt", "adverse-event", "Investigators attributed grade 3 or higher QT prolongation to ivosidenib, azacitidine or both in 13% of patients.", amlRelated);
combination("ds", "adverse-event", "With ivosidenib plus azacitidine, 4 of 23 patients developed differentiation syndrome.", ds);
combination("ds-severe", "adverse-event", "With ivosidenib plus azacitidine, 2 of 23 patients developed grade 3 or higher differentiation syndrome.", ds);
combination("white-cells", "adverse-event", "With ivosidenib plus azacitidine, 2 of 23 patients developed grade 3 or higher leukocytosis.", anyToxicity);
combination("hospital", "adverse-event", "Adverse events led to hospitalisation for 15 of 23 patients given ivosidenib plus azacitidine.", hospital);
combination("ivo-pause", "adverse-event", "In the ivosidenib plus azacitidine study, adverse events interrupted dosing of ivosidenib in 48% of patients.", interrupt);
combination("aza-pause", "adverse-event", "In the ivosidenib plus azacitidine study, adverse events interrupted dosing of azacitidine in 26% of patients.", interrupt);
combination("both-pause", "adverse-event", "In the ivosidenib plus azacitidine study, adverse events interrupted dosing of both agents in 13% of patients.", interrupt);

const epcoritamab = report(lymphoma, "ep", THIRD_LINE_PLUS, { intervention: ["epcoritamab"], comparator: [] });
const epResponse = "Investigators assessed response in this update. A partial response can deepen during follow-up.";
const histology = "The diffuse large B-cell subgroup belongs to the broader large B-cell cohort. The trial cannot establish that histology modifies treatment benefit.";
const responders = "This analysis selects people who lived long enough to achieve a complete response. It cannot predict survival for everyone starting treatment.";
const plasma = "Only patients with evaluable samples contributed. A negative plasma result at one assessment can be followed by detectable disease.";
const laterSample = "This exploratory analysis required an evaluable sample late in treatment. Patients who had already progressed may be missing.";
const epSafety = "Treatment-emergent events include complications of disease and prior treatment. Timing alone cannot establish that epcoritamab caused an event.";
const epRelated = "Investigators judged the relationship to treatment. Advanced lymphoma and prior therapies can also contribute to serious complications.";
const epDelay = "The table counts people with a delay. It gives no measure of the number or duration of delays per patient.";
const epCrs = "This includes cytokine release syndrome of any grade. The aggregate cannot establish the frequency of severe reactions.";
const epCounts = "These are events of any grade. The table does not establish their duration or distinguish the effects of prior treatment.";
const earlyCounts = "The estimate covers the initial treatment interval. It cannot establish whether cytopenias persisted in the same patients.";
const infections = "Patients could experience infections of different grades. Adding the grade-specific counts would risk counting people more than once.";
const discrepancy = "The narrative and safety table agree on the percentage but differ by one patient. The exact discontinuation count remains uncertain.";
const neuro = "This counts only neurotoxicity leading to discontinuation. It cannot estimate the overall incidence of neurotoxicity.";
epcoritamab("pr", "objective-response", "Partial response was the best response to epcoritamab in 27 of 157 patients.", epResponse);
epcoritamab("diffuse-orr", "objective-response", "Among patients with diffuse large B-cell lymphoma, 80 of 139 responded to epcoritamab.", histology, ["subgroup"]);
epcoritamab("diffuse-cr", "complete-response", "Among patients with diffuse large B-cell lymphoma, 58 of 139 had a complete response to epcoritamab.", histology, ["subgroup"]);
epcoritamab("diffuse-pfs", "progression-free-survival", "Median progression-free survival with epcoritamab was 4.2 months in the diffuse large B-cell lymphoma subgroup.", histology, ["subgroup"]);
epcoritamab("diffuse-os", "overall-survival", "Median overall survival with epcoritamab was 19.4 months in the diffuse large B-cell lymphoma subgroup.", histology, ["subgroup"]);
epcoritamab("complete-pfs", "progression-free-survival", "Median progression-free survival was 37.3 months among complete responders to epcoritamab.", responders, ["subgroup"]);
epcoritamab("complete-os", "overall-survival", "Median overall survival had not been reached among complete responders to epcoritamab.", responders, ["subgroup"]);
epcoritamab("complete-pfs-rate", "progression-free-survival", "Estimated progression-free survival at 36 months was 53.4% among complete responders to epcoritamab.", responders, ["subgroup"]);
epcoritamab("complete-os-rate", "overall-survival", "Estimated survival at 36 months was 63.2% among complete responders to epcoritamab.", responders, ["subgroup"]);
epcoritamab("mrd", "mrd-negativity", "During epcoritamab treatment, 54 of 119 evaluable patients tested negative for residual disease at least once.", plasma, ["subgroup"], "single-arm", "clonoSEQ®");
epcoritamab("cycle-mrd", "mrd-negativity", "At the start of the thirteenth cycle of epcoritamab, 31 of 35 evaluable patients tested negative for residual disease.", laterSample, ["analysis", "subgroup"], "single-arm", "clonoSEQ®");
epcoritamab("serious", "adverse-event", "109 of 157 epcoritamab recipients had a serious adverse event.", epSafety);
epcoritamab("serious-related", "adverse-event", "63 of 157 epcoritamab recipients had a serious treatment-related adverse event.", epRelated);
epcoritamab("delay", "adverse-event", "71 of 157 epcoritamab recipients had a dose delay due to an adverse event.", epDelay);
epcoritamab("fatal-related", "adverse-event", "4 of 157 epcoritamab recipients had a fatal treatment-related adverse event.", epRelated);
epcoritamab("crs", "adverse-event", "80 of 157 epcoritamab recipients had cytokine release syndrome.", epCrs);
epcoritamab("neutropenia", "adverse-event", "37 of 157 epcoritamab recipients had neutropenia.", epCounts);
epcoritamab("anaemia", "adverse-event", "33 of 157 epcoritamab recipients had anaemia.", epCounts);
epcoritamab("fatal", "adverse-event", "Grade 5 adverse events occurred in 21 of 157 epcoritamab recipients.", epSafety);
epcoritamab("cytopenia", "adverse-event", "During the first 12 weeks of epcoritamab, 30% had grade 3 or higher cytopenias.", earlyCounts);
epcoritamab("infection-3", "adverse-event", "38 of 157 epcoritamab recipients had a grade 3 infection.", infections);
epcoritamab("infection-4", "adverse-event", "3 of 157 epcoritamab recipients had a grade 4 infection.", infections);
epcoritamab("infection-5", "adverse-event", "15 of 157 epcoritamab recipients had a grade 5 infection.", infections);
epcoritamab("stop", "treatment-discontinuation", "The safety narrative reports that 17% stopped epcoritamab because of an adverse event.", discrepancy);
epcoritamab("icans-stop", "treatment-discontinuation", "In the epcoritamab study, 1 of 157 patients stopped treatment because of immune effector cell-associated neurotoxicity syndrome.", neuro);

const comfort = report(myelofibrosis, "mf", comfort1, arms.pooled);
const crossover = "This exploratory pooled analysis combined two different controls. Crossover means that original assignment compares earlier access with a strategy allowing later ruxolitinib.";
const crude = "These are crude death counts at the analysis cutoff. They do not account for censoring or different lengths of follow-up.";
const model = "The exploratory model reconstructs control survival without crossover. The result depends on assumptions about treatment effects after switching.";
const censor = "The exploratory analysis stopped counting control follow-up at crossover. Progression could prompt switching, so censoring may selectively remove people at higher risk.";
const transfusion = "The exploratory analysis required patients to complete treatment through the landmark. Transfusion status arose after randomisation, and the overall P value does not test for a treatment interaction.";
comfort("median", "overall-survival", "Median survival by original assignment was 5.3 years with ruxolitinib and 3.8 years with control.", crossover, ["analysis"], "randomized-comparison");
comfort("deaths", "overall-survival", "At the pooled analysis, 128 of 301 patients assigned ruxolitinib and 117 of 227 assigned control had died.", crude, ["analysis"], "randomized-comparison");
comfort("rpsft-hr", "overall-survival", "The rank-preserving model estimated a hazard ratio for death of 0.35 for ruxolitinib versus control.", model, ["analysis"], "rate-description");
comfort("rpsft-median", "overall-survival", "The rank-preserving model estimated median survival of 5.3 years with ruxolitinib and 2.3 years for control without crossover.", model, ["analysis"], "rate-description");
comfort("censored-hr", "overall-survival", "Censoring at crossover gave a hazard ratio for death of 0.53 for ruxolitinib versus control.", censor, ["analysis"], "rate-description");
comfort("censored-median", "overall-survival", "Censoring at crossover gave median survival of 5.3 years with ruxolitinib and 2.4 years with control.", censor, ["analysis"], "rate-description");
comfort("nonindependent-anaemia", "overall-survival", "Among patients not transfusion independent at week 24 with baseline anaemia, median survival was 200 weeks with ruxolitinib and 137 weeks with control.", transfusion, ["analysis", "subgroup"], "rate-description");
comfort("nonindependent-no-anaemia", "overall-survival", "Among patients not transfusion independent at week 24 without baseline anaemia, median survival was 271 weeks with ruxolitinib and 166 weeks with control.", transfusion, ["analysis", "subgroup"], "rate-description");
comfort("dependent-anaemia", "overall-survival", "Among patients transfusion dependent at week 24 with baseline anaemia, median survival was 191 weeks with ruxolitinib and 127 weeks with control.", transfusion, ["analysis", "subgroup"], "rate-description");
comfort("dependent-no-anaemia", "overall-survival", "Among patients transfusion dependent at week 24 without baseline anaemia, median survival was not reached with ruxolitinib and 90 weeks with control.", transfusion, ["analysis", "subgroup"], "rate-description");
