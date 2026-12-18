import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { eliana } from "./all-treatment/situations";
import { EARLY_FAILURE_ELIGIBLE, INELIGIBLE_RELAPSED } from "./dlbcl-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";

// SHA-256 of the NCBI EFetch JATS responses.
// PMC12000653 d4f81ccfe403301e2c7b2b69334ed364bc24c5fcf98adc4d59e327534d182c29
// PMC10651775 78b613b36d2cdb5f78405b70ad0a09ae2aa7d1104e8ca5384612e4ac967c39a9
// PMC13718899 851caee00acc13b4964310b41f32cff518cd892e113db6bb9a3ac9f7d77ffb59
// PMC12352567 c5943e71e35fa2526478eef4c38253a47560e2b8f906e3bb1ee6117c9fecd2a5

type Treatment = Pick<ResultBindingInput, "intervention" | "regimen"> & { comparatorKind: "none" | "active" };
type Note = "subgroup" | "analysis" | "immature";

function report(slice: SliceAddition, study: string, situation: Situation, treatment: Treatment) {
  const { intervention, regimen, comparatorKind } = treatment;
  const single = comparatorKind === "none";
  return (key: string, endpoint: Endpoint, statement: string, limit: string,
    note?: Note, assay?: string) => {
    const id = "p42-heme-" + study + "-" + key;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" || endpoint === "second-primary";
    // The TRANSFORM response-defined subsets and safety sets describe selected patients.
    const comparison = !single && !safety && note !== "subgroup";
    const arms = { intervention, comparator: [], regimen, assay };
    slice.bindings.push({ result: id, population: situation, endpoint, comparatorKind, ...arms });
    slice.claims.push({
      id, statement, situation, outcome: { endpoint }, ...arms,
      kind: safety ? "safety" : comparison ? "effect" : "rate",
      evidence: [{
        result: id, direction: "supports",
        inference: single ? "single-arm" : comparison ? "randomized-comparison" : "rate-description",
        applicability: note ? { [note]: limit } : {},
      }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: single ? "There was no concurrent control group. " + limit : limit,
    });
  };
}

const lymphoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p42-heme-ep-treated", trial: "nct04663347", n: 103,
      description: "EPCORE NHL-2 arm 5 participants who received epcoritamab plus gemcitabine and oxaliplatin" },
    { id: "p42-heme-ep-mrd-set", trial: "nct04663347", n: 62, containedIn: "p42-heme-ep-treated",
      description: "Patients with evaluable plasma testing for residual disease" },
    { id: "p42-heme-tr-complete", trial: "transform", containedIn: "transform-itt", overlapsWith: ["p05-heme-transform-safety"],
      description: "Patients in either TRANSFORM arm with a complete response by independent review" },
  ],
};

const adultT: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p50-v-relapsed", trial: "ds-3201b-atll-phase-2", n: 8, description: "Relapsed or refractory aggressive adult T-cell leukaemia/lymphoma in Japan, relapsed disease", containedIn: "p42-heme-atl-treated" },
    { id: "p50-v-recurrent", trial: "ds-3201b-atll-phase-2", n: 6, description: "Relapsed or refractory aggressive adult T-cell leukaemia/lymphoma in Japan, recurrent disease", containedIn: "p42-heme-atl-treated" },
    { id: "p50-v-refractory", trial: "ds-3201b-atll-phase-2", n: 11, description: "Relapsed or refractory aggressive adult T-cell leukaemia/lymphoma in Japan, refractory disease", containedIn: "p42-heme-atl-treated" },
    { id: "p42-heme-atl-treated", trial: "ds-3201b-atll-phase-2", n: 25,
      description: "Patients treated with valemetostat for relapsed, recurrent or refractory aggressive adult T-cell leukaemia or lymphoma in Japan" },
    { id: "p42-heme-atl-acute-set", trial: "ds-3201b-atll-phase-2", n: 16, containedIn: "p42-heme-atl-treated",
      description: "Valemetostat recipients with acute disease" },
    { id: "p42-heme-atl-lymphoma-set", trial: "ds-3201b-atll-phase-2", n: 6, containedIn: "p42-heme-atl-treated",
      description: "Valemetostat recipients with lymphoma-type disease" },
    { id: "p42-heme-atl-chronic-set", trial: "ds-3201b-atll-phase-2", n: 3, containedIn: "p42-heme-atl-treated",
      description: "Valemetostat recipients with unfavourable chronic disease" },
    { id: "p42-heme-atl-moga-set", trial: "ds-3201b-atll-phase-2", n: 24, containedIn: "p42-heme-atl-treated",
      description: "Valemetostat recipients with prior mogamulizumab treatment" },
    { id: "p42-heme-atl-moga-refractory-set", trial: "ds-3201b-atll-phase-2", n: 6, containedIn: "p42-heme-atl-moga-set",
      description: "Valemetostat recipients with disease refractory to mogamulizumab-containing therapy" },
    { id: "p42-heme-atl-len-set", trial: "ds-3201b-atll-phase-2", n: 8, containedIn: "p42-heme-atl-treated", overlapsWith: ["p42-heme-atl-moga-set"],
      description: "Valemetostat recipients with prior lenalidomide treatment" },
  ],
};

// ELIANA Figure 1 gives the weight strata and starts relapse-free survival at remission.
// The result schema has no remission time origin, so the rows carry the published definition.
const leukaemia: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p42-heme-all-responders", trial: "eliana", n: 70, containedIn: "all-eliana-79", overlapsWith: ["p15-heme-eliana-responders", "p15-heme-eliana-late"],
      description: "Infused patients with a best response of complete remission with or without full blood count recovery" },
    { id: "p42-heme-all-early", trial: "eliana", n: 65, containedIn: "p42-heme-all-responders", overlapsWith: ["p15-heme-eliana-late"],
      description: "Infused patients who maintained remission within three months of infusion" },
    { id: "p42-heme-all-light-set", trial: "eliana", n: 46, containedIn: "p15-heme-eliana-responders", overlapsWith: ["p42-heme-all-responders"],
      description: "Patients with a maintained response at any time weighing at most 50 kg" },
    { id: "p42-heme-all-heavy-set", trial: "eliana", n: 20, containedIn: "p15-heme-eliana-responders", overlapsWith: ["p42-heme-all-responders"],
      description: "Patients with a maintained response at any time weighing more than 50 kg" },
  ],
};

const epcore = report(lymphoma, "ep", { ...INELIGIBLE_RELAPSED, performanceStatus: ["0-1", "2"] }, {
  intervention: ["epcoritamab", "gemcitabine", "oxaliplatin"], comparatorKind: "none",
  regimen: "Epcoritamab plus GemOx in transplant-ineligible relapsed or refractory disease",
});
const epResponse = "The trial did not formally test a treatment difference. Independent reviewers and investigators assessed the same scans and reported different response rates.";
const epEarly = "The median follow-up was shorter than the median survival estimate. Later estimates depend on relatively few patients.";
const epProgression = "The investigators censored patients without progression before subsequent lymphoma therapy. Starting another treatment may depend on prognosis.";
const epPrior = "Patients with more prior treatment may differ in disease severity and fitness. These descriptive rates cannot establish that prior treatment modifies benefit.";
const epMarrow = "Both chemotherapy and the underlying lymphoma can affect blood counts. The combination study cannot isolate the contribution of epcoritamab.";
const epInfection = "Enrolment overlapped the pandemic. COVID-19 contributed to both infections and deaths during treatment.";
const epImmune = "Patients received preventive medication and step-up dosing. The small number of severe events limits estimates of their frequency under other schedules.";
const epAdverse = "The study counted events arising during treatment regardless of cause. A serious event and a severe event can occur in the same patient.";
const epPlasma = "This exploratory analysis excluded patients with negative baseline results. A negative plasma sample cannot establish a durable remission.";

epcore("central-orr", "objective-response", "Independent reviewers found an objective response in 88 of 103 patients given epcoritamab plus GemOx.", epResponse);
epcore("local-orr", "objective-response", "Investigators found an objective response in 82 of 103 patients given epcoritamab plus GemOx.", epResponse);
epcore("central-cr", "complete-response", "Independent reviewers found a complete response in 63 of 103 patients given epcoritamab plus GemOx.", epResponse);
epcore("local-cr", "complete-response", "Investigators found a complete response in 60 of 103 patients given epcoritamab plus GemOx.", epResponse);
epcore("pfs", "progression-free-survival", "Median progression-free survival with epcoritamab plus GemOx was 11.2 months.", epProgression);
epcore("os", "overall-survival", "Median overall survival with epcoritamab plus GemOx was 21.6 months.", epEarly);
epcore("pfs-year", "progression-free-survival", "Estimated progression-free survival at 12 months was 44% with epcoritamab plus GemOx.", epProgression);
epcore("os-year", "overall-survival", "Estimated overall survival at 12 months was 56.6% with epcoritamab plus GemOx.", epEarly);
epcore("cr-line", "complete-response", "With epcoritamab plus GemOx, complete response rates were 74% after one previous line and 53% after two or more.", epPrior);
epcore("cr-cart", "complete-response", "With epcoritamab plus GemOx, complete response rates were 68% without prior CAR T-cell therapy and 45% after it.", epPrior);
epcore("mrd", "mrd-negativity", "With epcoritamab plus GemOx, 30 of 62 evaluable patients had a negative plasma test for residual disease at some point.", epPlasma, "analysis", "AVENIO Oncology Assay Non-Hodgkin Lymphoma Test");
epcore("severe", "adverse-event", "With epcoritamab plus GemOx, 97 of 103 patients had an adverse event of grade 3 or higher.", epAdverse);
epcore("serious", "adverse-event", "With epcoritamab plus GemOx, 54 of 103 patients had a serious adverse event of grade 3 or higher.", epAdverse);
epcore("platelets", "adverse-event", "With epcoritamab plus GemOx, 61 of 103 patients had thrombocytopenia of grade 3 or higher.", epMarrow);
epcore("neutropenia", "adverse-event", "With epcoritamab plus GemOx, 59 of 103 patients had neutropenia of grade 3 or higher.", epMarrow);
epcore("anaemia", "adverse-event", "With epcoritamab plus GemOx, 44 of 103 patients had anaemia of grade 3 or higher.", epMarrow);
epcore("infections", "adverse-event", "With epcoritamab plus GemOx, 30 of 103 patients had an infection of grade 3 or higher.", epInfection);
epcore("crs-severe", "adverse-event", "With epcoritamab plus GemOx, 1 of 103 patients had cytokine release syndrome of grade 3 or higher.", epImmune);
epcore("icans-severe", "adverse-event", "With epcoritamab plus GemOx, 1 of 103 patients had immune effector cell-associated neurotoxicity syndrome of grade 3 or higher.", epImmune);
epcore("crs", "adverse-event", "With epcoritamab plus GemOx, 54 of 103 patients had cytokine release syndrome.", epImmune);
epcore("icans", "adverse-event", "With epcoritamab plus GemOx, 3 of 103 patients had immune effector cell-associated neurotoxicity syndrome.", epImmune);
epcore("stop", "treatment-discontinuation", "With epcoritamab plus GemOx, 36 of 103 patients had an adverse event leading to treatment discontinuation.", epAdverse);
epcore("infections-severe", "adverse-event", "With epcoritamab plus GemOx, 21% of patients developed grade 3 or 4 infections.", epInfection);
epcore("early-cytopenia", "adverse-event", "In the first 12 weeks of epcoritamab plus GemOx, 76% of patients had grade 3 or 4 cytopenias.", epMarrow);
epcore("fatal", "adverse-event", "With epcoritamab plus GemOx, 13 of 103 patients had a fatal adverse event.", epInfection);

// The corpus has a trial record for this regimen but no valemetostat drug record.
const valemetostat = report(adultT, "atl", { cancer: "adult-t-cell-leukaemia-lymphoma", performanceStatus: ["0-1", "2"] }, {
  intervention: [{ kind: "strategy", id: "valemetostat-monotherapy" }], comparatorKind: "none",
  regimen: "Valemetostat alone after prior systemic therapy for aggressive adult T-cell leukaemia or lymphoma",
});
const atlCentral = "The investigators tested response against a fixed historical threshold. The response criteria did not require each finding to persist for four weeks.";
const atlDisease = "Very few patients had the lymphoma or unfavourable chronic subtype. Separate response rates cannot establish a treatment difference between subtypes.";
const atlExposure = "Patients could have received more than one of these previous treatments. These small groups do not establish which prior treatment predicts response.";
const atlSurvival = "The authors described survival as immature. Short follow-up and few participants make the estimated median uncertain.";
const atlSevere = "People with previous allogeneic transplantation or central nervous system involvement were excluded. Toxicity in those groups remains uncertain.";
const atlCytopenia = "Entry required minimum blood counts. Patients with more severe cytopenias at baseline may have a different risk.";
const atlStopLimit = "The median treatment duration was short. Patients who stopped for progression had less time to develop later toxicity.";
const atlLocal = "The treating investigators knew which treatment patients received. The independent committee assessed the same patients for the primary outcome.";

valemetostat("orr", "objective-response", "Independent review found a response to valemetostat in 12 of 25 patients.", atlCentral);
valemetostat("cr", "complete-response", "Independent review found complete remission in 5 of 25 patients given valemetostat.", atlCentral);
valemetostat("pr", "objective-response", "Independent review found partial remission in 7 of 25 patients given valemetostat.", atlCentral);
valemetostat("local", "objective-response", "Investigators reported a response to valemetostat in 56% of patients.", atlLocal);
valemetostat("relapsed", "objective-response", "In the Japanese valemetostat study, 3 of 8 patients with relapsed adult T-cell leukaemia or lymphoma responded.", atlDisease, "subgroup");
valemetostat("recurrent", "objective-response", "In the Japanese valemetostat study, 4 of 6 patients with recurrent adult T-cell leukaemia or lymphoma responded.", atlDisease, "subgroup");
valemetostat("refractory", "objective-response", "In the Japanese valemetostat study, 5 of 11 patients with refractory adult T-cell leukaemia or lymphoma responded.", atlDisease, "subgroup");
valemetostat("platelets-any", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 80% of 25 patients had thrombocytopenia.", atlSevere);
valemetostat("anaemia-any", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 52% of 25 patients had anaemia.", atlSevere);
valemetostat("neutrophils-any", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 28% of 25 patients had neutropenia.", atlSevere);
valemetostat("lymphocytes-any", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 24% of 25 patients had lymphopenia.", atlSevere);
valemetostat("lymphocytes-severe", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 16% of 25 patients had grade 3 or higher lymphopenia.", atlSevere);
valemetostat("leukocytes-any", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 20% of 25 patients had leukopenia.", atlSevere);
valemetostat("hair", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 40% of 25 patients had hair loss.", atlSevere);
valemetostat("taste", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 36% of 25 patients had altered taste.", atlSevere);
valemetostat("appetite", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 20% of 25 patients had decreased appetite.", atlSevere);
valemetostat("fever", "adverse-event", "In the Japanese valemetostat study for relapsed or refractory adult T-cell leukaemia or lymphoma, 20% of 25 patients had fever.", atlSevere);
valemetostat("reduce", "adverse-event", "In the Japanese study of relapsed or refractory adult T-cell leukaemia or lymphoma, 2 of 25 patients needed a lower dose of valemetostat after adverse events.", atlSevere);
valemetostat("orr-acute", "objective-response", "With acute disease, 10 of 16 patients responded to valemetostat.", atlDisease, "subgroup");
valemetostat("orr-lymphoma", "objective-response", "With lymphoma-type disease, 1 of 6 patients responded to valemetostat.", atlDisease, "subgroup");
valemetostat("orr-chronic", "objective-response", "With unfavourable chronic disease, 1 of 3 patients responded to valemetostat.", atlDisease, "subgroup");
valemetostat("orr-moga", "objective-response", "With prior mogamulizumab treatment, 11 of 24 patients responded to valemetostat.", atlExposure, "subgroup");
valemetostat("orr-moga-refractory", "objective-response", "With disease refractory to mogamulizumab-containing therapy, 3 of 6 patients responded to valemetostat.", atlExposure, "subgroup");
valemetostat("orr-len", "objective-response", "With prior lenalidomide treatment, 4 of 8 patients responded to valemetostat.", atlExposure, "subgroup");
valemetostat("pfs", "progression-free-survival", "At an early analysis, estimated median progression-free survival with valemetostat was 7.4 months.", atlSurvival, "immature");
valemetostat("os", "overall-survival", "At an early analysis, estimated median overall survival with valemetostat was 16.4 months.", atlSurvival, "immature");
valemetostat("serious", "adverse-event", "With valemetostat, 8 of 25 patients had a serious adverse event.", atlSevere);
valemetostat("related-serious", "adverse-event", "With valemetostat, 7 of 25 patients had a serious treatment-related adverse event.", atlSevere);
valemetostat("severe", "adverse-event", "With valemetostat, 15 of 25 patients had an adverse event of grade 3 or higher.", atlSevere);
valemetostat("related-severe", "adverse-event", "With valemetostat, 14 of 25 patients had a treatment-related adverse event of grade 3 or higher.", atlSevere);
valemetostat("platelets", "adverse-event", "With valemetostat, 8 of 25 patients had thrombocytopenia of grade 3 or higher.", atlCytopenia);
valemetostat("anaemia", "adverse-event", "With valemetostat, 8 of 25 patients had anaemia of grade 3 or higher.", atlCytopenia);
valemetostat("neutropenia", "adverse-event", "With valemetostat, 3 of 25 patients had neutropenia of grade 3 or higher.", atlCytopenia);
valemetostat("leukopenia", "adverse-event", "With valemetostat, 3 of 25 patients had leukopenia of grade 3 or higher.", atlCytopenia);
valemetostat("stop", "treatment-discontinuation", "With valemetostat, 2 of 25 patients had an adverse event leading to treatment discontinuation.", atlStopLimit);
valemetostat("pause", "adverse-event", "With valemetostat, 5 of 25 patients had an adverse event leading to treatment interruption.", atlStopLimit);

const infused = report(leukaemia, "all", eliana, {
  intervention: ["tisagenlecleucel"], comparatorKind: "none",
});
const allSelected = "Only patients who received an infusion contributed. Best response at any time can include responses outside the early assessment window.";
const allCensored = "Only responders contributed. Stopping follow-up at the start of any subsequent therapy may selectively remove people at higher risk of relapse.";
const allTransplant = "Only responders contributed. Follow-up continued through transplantation but stopped for other new anticancer therapies. Transplantation was not randomly assigned.";
const allSurvival = "Both analyses censored new anticancer therapy. One continued follow-up through stem cell transplantation, so subsequent care can contribute to survival.";
const allToxicity = "Only patients followed beyond a year contributed. Follow-up for late adverse events stopped at new anticancer therapy or stem cell transplantation.";
const allAplasia = "The analysis selected early responders. Continued absence of B cells alone cannot show that leukaemia will remain in remission.";
const allDose = "These comparisons group responders by the dose they received. The groups were small and dose was not randomly assigned. The text does not identify the transplant censoring rule for these percentages.";

infused("best", "objective-response", "In ELIANA, 70 of 79 infused patients achieved complete remission with or without full blood count recovery.", allSelected);
infused("os", "overall-survival", "Median overall survival among infused patients remained unreached with either rule for censoring transplantation.", allSurvival);
infused("median-censored", "recurrence-free-survival", "Among early sustained responders, median relapse-free survival was 46.8 months when follow-up stopped at any new anticancer therapy.", allCensored, "subgroup");
infused("early-censored", "recurrence-free-survival", "Among early sustained responders, estimated five-year relapse-free survival was 49.3% when follow-up stopped at any new anticancer therapy.", allCensored, "subgroup");
infused("all-censored", "recurrence-free-survival", "Among all responders, estimated five-year relapse-free survival was 47.3% when follow-up stopped at any new anticancer therapy.", allCensored, "subgroup");
infused("median-continued", "recurrence-free-survival", "Among early sustained responders, median relapse-free survival could not be estimated when follow-up continued through transplantation.", allTransplant, "subgroup");
infused("early-continued", "recurrence-free-survival", "Among early sustained responders, estimated five-year relapse-free survival was 53.2% when follow-up continued through transplantation.", allTransplant, "subgroup");
infused("all-continued", "recurrence-free-survival", "Among all responders, estimated five-year relapse-free survival was 51% when follow-up continued through transplantation.", allTransplant, "subgroup");
infused("aplasia", "adverse-event", "Among early responders, 40 of 65 had sustained B-cell aplasia after tisagenlecleucel.", allAplasia, "subgroup");
infused("late", "adverse-event", "More than a year after tisagenlecleucel infusion, 24 of 49 patients had an adverse event.", allToxicity);
infused("late-three", "adverse-event", "More than a year after tisagenlecleucel infusion, 8 of 49 patients had a grade 3 adverse event.", allToxicity);
infused("late-four", "adverse-event", "More than a year after tisagenlecleucel infusion, 5 of 49 patients had a grade 4 adverse event.", allToxicity);
infused("sinusitis", "adverse-event", "More than a year after tisagenlecleucel infusion, 6 of 49 patients had sinusitis.", allToxicity);
infused("respiratory", "adverse-event", "More than a year after tisagenlecleucel infusion, 5 of 49 patients had an upper respiratory tract infection.", allToxicity);
infused("respiratory-severe", "adverse-event", "More than a year after tisagenlecleucel infusion, 1 of 49 patients had a grade 3 upper respiratory tract infection.", allToxicity);
infused("neutrophils", "adverse-event", "More than a year after tisagenlecleucel infusion, 1 of 49 patients had a grade 4 decrease in neutrophil count.", allToxicity);
infused("dose-light", "recurrence-free-survival", "Among responders weighing at most 50 kg, estimated five-year relapse-free survival was 71.1% above the median dose and 41.9% at or below it.", allDose, "subgroup");
infused("dose-heavy", "recurrence-free-survival", "Among responders weighing more than 50 kg, estimated five-year relapse-free survival was 72.9% above the median dose and 11.4% at or below it.", allDose, "subgroup");

const transform = report(lymphoma, "tr", EARLY_FAILURE_ELIGIBLE, {
  intervention: ["lisocabtagene-maraleucel"], comparatorKind: "active",
  regimen: "Liso-cel versus salvage immunochemotherapy followed by high-dose chemotherapy and autologous transplantation in responders",
});
const trPrimary = "The trial had already tested its primary endpoint at the interim analysis. The longer follow-up describes durability without a new confirmatory test.";
const trProgression = "Independent review assessed progression. This endpoint includes death and cannot establish a separate effect on overall survival.";
const trSurvival = "Patients assigned to standard care could cross over to liso-cel. Survival by assignment includes the effects of later treatments.";
const trResponse = "Independent review assessed response. The response rate does not show how long remission lasted or whether patients lived longer.";
const trLate = "The report separates events after the treatment-emergent period from acute toxicity. Safety results for patients who crossed over were reported separately.";
const trResponders = "Response occurred after randomisation. The groups selected by complete response can differ in prognosis and time survived before response.";
const trSecond = "Few patients developed another cancer. Follow-up may be too short to capture later malignancies.";

transform("efs-12", "event-free-survival", "Estimated event-free survival at 12 months was 57% with liso-cel and 23% with standard care.", trPrimary);
transform("efs-24", "event-free-survival", "Estimated event-free survival at 24 months was 51% with liso-cel and 21.5% with standard care.", trPrimary);
transform("efs-36", "event-free-survival", "Estimated event-free survival at 36 months was 46% with liso-cel and 19% with standard care.", trPrimary);
transform("pfs-12", "progression-free-survival", "Estimated progression-free survival at 12 months was 63% with liso-cel and 31% with standard care.", trProgression);
transform("pfs-24", "progression-free-survival", "Estimated progression-free survival at 24 months was 57% with liso-cel and 30% with standard care.", trProgression);
transform("pfs-36", "progression-free-survival", "Estimated progression-free survival at 36 months was 51% with liso-cel and 26.5% with standard care.", trProgression);
transform("os-12", "overall-survival", "Estimated overall survival at 12 months was 83.5% with liso-cel and 72% with standard care.", trSurvival);
transform("os-24", "overall-survival", "Estimated overall survival at 24 months was 67.5% with liso-cel and 58% with standard care.", trSurvival);
transform("pfs-hr", "progression-free-survival", "The hazard ratio for progression or death with liso-cel versus standard care was 0.422.", trProgression);
transform("pfs-median", "progression-free-survival", "Median progression-free survival was not reached with liso-cel and was 6.2 months with standard care.", trProgression);
transform("os-median", "overall-survival", "Median overall survival had not been reached in either TRANSFORM arm.", trSurvival);
transform("orr", "objective-response", "Independent review found an objective response in 80 of 92 patients assigned liso-cel and 45 of 92 assigned standard care.", trResponse);
transform("cr", "complete-response", "Independent review found a complete response in 68 of 92 patients assigned liso-cel and 40 of 92 assigned standard care.", trResponse);
transform("efs-complete", "event-free-survival", "Among complete responders, median event-free survival was not reached with liso-cel and was 11.8 months with standard care.", trResponders, "subgroup");
transform("pfs-complete", "progression-free-survival", "Among complete responders, median progression-free survival was not reached with liso-cel and was 11.8 months with standard care.", trResponders, "subgroup");
transform("late", "adverse-event", "After the treatment-emergent period, adverse events occurred in 16% of the liso-cel group and 14% of the standard-care group.", trLate);
transform("late-severe", "adverse-event", "After the treatment-emergent period, grade 3 or 4 adverse events occurred in 9% of the liso-cel group and 5% of the standard-care group.", trLate);
transform("late-serious", "adverse-event", "After the treatment-emergent period, serious adverse events occurred in 10% of the liso-cel group and 4% of the standard-care group.", trLate);
transform("second", "second-primary", "In TRANSFORM, second primary malignancies occurred in 3% of the liso-cel group and 8% of the standard-care group.", trSecond);

// The later ELIANA report updates the same median in the same infused population.
// Keep the original citation and distinguish the update from independent replication.
function withLongerFollowUp(claim: ClaimInput): ClaimInput {
  if (claim.id !== "p15-heme-eliana-os") return claim;
  return {
    ...claim,
    evidence: [
      ...(claim.evidence ?? []).map(line => line.result === "p15-heme-eliana-os"
        ? { ...line, applicability: { ...line.applicability, superseded: "The later ELIANA report follows the same infused patients for longer." } }
        : line),
      { result: "p42-heme-all-os", direction: "supports", inference: "single-arm",
        overlapNote: "The same infused patients contributed at both follow-up times." },
    ],
  };
}

const additions: Record<string, SliceAddition> = {
  "dlbcl-treatment": lymphoma,
  "t-cell-lymphoma": adultT,
  "all-treatment": leukaemia,
};

export function appendPool42Heme(name: string, slice: { claims: Readonly<SliceAddition["claims"]>; bindings: readonly unknown[]; cohorts: readonly unknown[]; defeaters: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  const claims = extra === leukaemia ? slice.claims.map(withLongerFollowUp) : slice.claims;
  Object.assign(slice, {
    claims: [...claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
