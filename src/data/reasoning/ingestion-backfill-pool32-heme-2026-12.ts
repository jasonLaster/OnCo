import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { mclPostBtk } from "./indolent-mantle-lymphoma/situations";
import { bcmaNaive, magnetismm } from "./myeloma-treatment/situations";

// NCBI EFetch, one PMC JATS response per article (SHA-256).
// PMC6075855 e1dc8233b08996f5134c5a5a4daaf8fd6f6a9a67566028fe751b60be52123bbe
// PMC12482220 210a7570dd0080280e3ea1cd0ac792247864c209d095206503bcccb7822bbc1b
// PMC10504075 c370ef407cd37fdd221260751874744843df5d10d85b751d12ea92008bf42b14
// PMC9870225 68708e3176045039676b4c4b5410845bc78c42159fc9a3d2d4ff0f4ec141dffe

const hodgkin: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p32-heme-checkmate-treated", trial: "checkmate-205", n: 243, description: "All nivolumab recipients after autologous transplant in CheckMate 205" },
    { id: "p32-heme-checkmate-a", trial: "checkmate-205", n: 63, containedIn: "p32-heme-checkmate-treated", description: "Cohort A had no prior brentuximab vedotin" },
    { id: "p32-heme-checkmate-b", trial: "checkmate-205", n: 80, containedIn: "p32-heme-checkmate-treated", description: "Cohort B received brentuximab vedotin after transplant" },
    { id: "p32-heme-checkmate-c", trial: "checkmate-205", n: 100, containedIn: "p32-heme-checkmate-treated", description: "Cohort C received brentuximab vedotin before transplant, afterwards or both" },
  ],
};

const myeloma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p32-heme-zevor-infused", trial: "lummicar-1", n: 102, description: "Patients infused with zevor-cel in the phase 2 study in China" },
    { id: "p32-heme-zevor-mrd-set", trial: "lummicar-1", n: 99, containedIn: "p32-heme-zevor-infused", description: "Patients with evaluable samples for residual disease" },
    { id: "p32-heme-zevor-vgpr-mrd-set", trial: "lummicar-1", n: 92, containedIn: "p32-heme-zevor-mrd-set", description: "At least a very good partial response with residual disease testing" },
    { id: "p32-heme-zevor-cr-mrd-set", trial: "lummicar-1", n: 73, containedIn: "p32-heme-zevor-vgpr-mrd-set", description: "Complete or stringent complete response with residual disease testing" },
    { id: "p32-heme-magnetismm-mrd-set", trial: "magnetismm-3", n: 29, containedIn: "mm-magnetismm-a", overlapsWith: ["p32-heme-magnetismm-step"], description: "Complete response or better with an evaluable marrow sample" },
    { id: "p32-heme-magnetismm-step", trial: "magnetismm-3", n: 119, containedIn: "mm-magnetismm-a", description: "Patients who received the two step-up priming doses of elranatamab" },
  ],
};

const mantle: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p32-heme-zuma-mrd-set", trial: "zuma-2", n: 19, containedIn: "iml-zuma2-treated", description: "Patients assessable for residual disease at month six" },
    { id: "p32-heme-zuma-ibrutinib-set", trial: "zuma-2", n: 52, containedIn: "iml-zuma2-treated", description: "Ibrutinib as the only prior BTK inhibitor" },
    { id: "p32-heme-zuma-acalabrutinib-set", trial: "zuma-2", n: 10, containedIn: "iml-zuma2-treated", description: "Acalabrutinib as the only prior BTK inhibitor" },
    { id: "p32-heme-zuma-both-set", trial: "zuma-2", n: 6, containedIn: "iml-zuma2-treated", description: "Prior exposure to both ibrutinib and acalabrutinib" },
  ],
};

export const pool32HemeBackfill: Record<string, SliceAddition> = {
  "hodgkin-lymphoma": hodgkin,
  "myeloma-treatment": myeloma,
  "indolent-mantle-lymphoma": mantle,
};

// Append to the assembled slices, keeping their decision models and consumers intact.
export function appendPool32Heme(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = pool32HemeBackfill[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}

function report(slice: SliceAddition, study: string, situation: Situation, drug: string, regimen: string) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string, notes: string[] = [], assay?: string) => {
    const id = "p32-heme-" + study + "-" + key;
    const treatment = { intervention: [drug], comparator: [], regimen, assay };
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    slice.bindings.push({ result: id, population: situation, endpoint, comparatorKind: "none", ...treatment });
    slice.claims.push({
      id, statement, situation, kind: safety ? "safety" : "rate", outcome: { endpoint }, ...treatment,
      evidence: [{ result: id, direction: "supports", inference: "single-arm",
        applicability: Object.fromEntries(notes.map(note => [note, limit])) }],
    });
    slice.defeaters.push({
      id: id + "-no-control", kind: "undercutting", status: "open",
      target: { claim: id }, basis: { result: id },
      statement: "There was no concurrent control group. " + limit,
    });
  };
}

const checkmate = report(hodgkin, "checkmate", {
  cancer: "hodgkin-lymphoma", chlSetting: ["relapse-after-asct"], chlPriorCheckpoint: ["none"],
  chlAge: ["18-60", "61-70", "71-75", "over-75"],
}, "nivolumab", "Nivolumab after failure of autologous transplantation");
const zevor = report(myeloma, "zevor", {
  ...bcmaNaive, priorMyelomaLines: ["three", "four", "five-or-more"], performanceStatus: ["0-1"],
}, "zevorcabtagene-autoleucel", "Zevor-cel after at least three prior lines in China");
const elra = report(myeloma, "magnetismm", magnetismm, "elranatamab", "Elranatamab without previous BCMA-directed therapy");
const brexu = report(mantle, "zuma", mclPostBtk, "brexucabtagene-autoleucel", "Brexucabtagene autoleucel after BTK inhibition");

const pooled = "Pooling the three cohorts was a post hoc analysis. Prior exposure to brentuximab vedotin differed between cohorts.";
const local = "Investigators knew which treatment patients received. Their pooled response assessment differed from independent review.";
const bvHistory = "Prior brentuximab treatment and its timing defined these cohorts. Differences in earlier treatment preclude a direct comparison of response rates.";
const cohortFollow = "Survival was exploratory. Follow-up differed by cohort and subsequent transplants could affect survival.";
const pooledTime = "The authors combined cohorts after the study was designed. Follow-up differed by prior treatment history.";
const nivoSafety = "Safety was exploratory. Investigators assessed attribution across cohorts that differed in prior treatment.";
const nivoStop = "Some immune reactions also counted as drug-related events. Adding the two discontinuation rates could count a patient twice.";
checkmate("orr", "objective-response", "Independent review found objective response in 69% of patients given nivolumab across all three cohorts.", pooled, ["analysis"]);
checkmate("cr", "complete-response", "Independent review found complete remission in 16% of patients given nivolumab across all three cohorts.", pooled, ["analysis"]);
checkmate("pr", "objective-response", "Independent review found partial remission in 53% of patients given nivolumab across all three cohorts.", pooled, ["analysis"]);
checkmate("local-orr", "objective-response", "Investigators reported objective response in 72% of nivolumab recipients.", local, ["analysis"]);
checkmate("local-cr", "complete-response", "Investigators reported complete remission in 33% of nivolumab recipients.", local, ["analysis"]);
checkmate("a-orr", "objective-response", "In cohort A, independent review found objective response in 65% of patients given nivolumab.", bvHistory, ["subgroup"]);
checkmate("a-cr", "complete-response", "In cohort A, independent review found complete remission in 29% of patients given nivolumab.", bvHistory, ["subgroup"]);
checkmate("a-os", "overall-survival", "Estimated one-year survival with nivolumab was 93% in cohort A.", cohortFollow, ["subgroup", "analysis"]);
checkmate("b-orr", "objective-response", "In cohort B, independent review found objective response in 68% of patients given nivolumab.", bvHistory, ["subgroup"]);
checkmate("b-cr", "complete-response", "In cohort B, independent review found complete remission in 13% of patients given nivolumab.", bvHistory, ["subgroup"]);
checkmate("b-os", "overall-survival", "Estimated one-year survival with nivolumab was 95% in cohort B.", cohortFollow, ["subgroup", "analysis"]);
checkmate("c-orr", "objective-response", "In cohort C, independent review found objective response in 73% of patients given nivolumab.", bvHistory, ["subgroup"]);
checkmate("c-cr", "complete-response", "In cohort C, independent review found complete remission in 12% of patients given nivolumab.", bvHistory, ["subgroup"]);
checkmate("c-os", "overall-survival", "Estimated one-year survival with nivolumab was 90% in cohort C.", cohortFollow, ["subgroup", "analysis"]);
checkmate("pfs", "progression-free-survival", "Median progression-free survival with nivolumab was 14.7 months across cohorts.", pooledTime, ["analysis"]);
checkmate("os", "overall-survival", "Estimated one-year survival with nivolumab was 92% across cohorts. Median survival had not been reached.", pooledTime, ["analysis"]);
checkmate("lipase", "adverse-event", "Investigators attributed grade 3 or 4 increased lipase to nivolumab in 5% of patients.", nivoSafety, ["analysis"]);
checkmate("neutropenia", "adverse-event", "Investigators attributed grade 3 or 4 neutropenia to nivolumab in 3% of patients.", nivoSafety, ["analysis"]);
checkmate("alt", "adverse-event", "Investigators attributed grade 3 or 4 increased alanine aminotransferase to nivolumab in 3% of patients.", nivoSafety, ["analysis"]);
checkmate("stop", "treatment-discontinuation", "7% stopped nivolumab because of drug-related adverse events.", nivoStop, ["analysis"]);
checkmate("serious", "adverse-event", "12% had a serious adverse event attributed to nivolumab.", nivoSafety, ["analysis"]);
checkmate("immune-stop", "treatment-discontinuation", "14 of 243 patients stopped nivolumab because of immune-mediated adverse events.", nivoStop, ["analysis"]);

const infusion = "The response assessment excluded people who underwent apheresis but did not reach infusion. The trial also excluded prior CAR T-cell or BCMA-directed therapy.";
const zevorMrd = "Residual disease testing required an evaluable sample. A negative result cannot exclude disease below the detection threshold.";
const zevorFollow = "The authors considered survival data immature. The analysis excluded patients who never reached infusion.";
const bloodCounts = "These laboratory results cover the first month after infusion. They do not establish persistent cytopenia or distinguish the effects of lymphodepletion.";
const zevorCrs = "These percentages use all infused patients. The toxicity table also reports the grade distribution among patients who developed the syndrome.";
const zevorNeuro = "Both patients recovered. The small number of events limits estimates of the risk of severe neurotoxicity.";
const zevorInfection = "The investigators assessed attribution. Previous treatment and lymphodepletion can also contribute to infection risk.";
zevor("orr", "objective-response", "Independent review found objective response in 94 of 102 patients infused with zevor-cel.", infusion);
zevor("cr", "complete-response-or-better", "Independent review found complete or stringent complete response in 73 of 102 patients infused with zevor-cel.", infusion);
zevor("scr", "stringent-complete-response", "Independent review found stringent complete response in 70 of 102 patients infused with zevor-cel.", infusion);
zevor("cr-only", "complete-response", "Independent review found complete response excluding stringent complete response in 3 of 102 patients infused with zevor-cel.", infusion);
zevor("vgpr", "objective-response", "Independent review found very good partial response or better in 93 of 102 patients infused with zevor-cel.", infusion);
zevor("mrd", "mrd-negativity", "After zevor-cel, EuroFlow detected no residual disease in 91 of 99 patients with evaluable samples.", zevorMrd, ["subgroup"], "EuroFlow");
zevor("cr-mrd", "mrd-negativity", "After zevor-cel, EuroFlow detected no residual disease in 73 of 73 complete or stringent complete responders with evaluable samples.", zevorMrd, ["subgroup"], "EuroFlow");
zevor("vgpr-mrd", "mrd-negativity", "After zevor-cel, EuroFlow detected no residual disease in 88 of 92 patients with at least a very good partial response and evaluable samples.", zevorMrd, ["subgroup"], "EuroFlow");
zevor("pfs-12", "progression-free-survival", "Estimated progression-free survival at 12 months was 76.3% in patients infused with zevor-cel.", zevorFollow, ["immature"]);
zevor("pfs-18", "progression-free-survival", "Estimated progression-free survival at 18 months was 61.9% in patients infused with zevor-cel.", zevorFollow, ["immature"]);
zevor("os-12", "overall-survival", "Estimated overall survival at 12 months was 90.2% in patients infused with zevor-cel.", zevorFollow, ["immature"]);
zevor("os-18", "overall-survival", "Estimated overall survival at 18 months was 83.3% in patients infused with zevor-cel.", zevorFollow, ["immature"]);
zevor("os-30", "overall-survival", "Estimated overall survival at 30 months was 79.4% in patients infused with zevor-cel.", zevorFollow, ["immature"]);
zevor("neutropenia", "adverse-event", "Within 30 days of zevor-cel infusion, 95 of 102 patients had grade 3 or 4 neutropenia.", bloodCounts);
zevor("thrombocytopenia", "adverse-event", "Within 30 days of zevor-cel infusion, 63 of 102 patients had grade 3 or 4 thrombocytopenia.", bloodCounts);
zevor("lymphopenia", "adverse-event", "Within 30 days of zevor-cel infusion, 100 of 102 patients had grade 3 or 4 lymphopenia.", bloodCounts);
zevor("anaemia", "adverse-event", "Within 30 days of zevor-cel infusion, 61 of 102 patients had grade 3 or 4 anaemia.", bloodCounts);
zevor("crs-any", "adverse-event", "After zevor-cel, 92 of 102 patients had cytokine release syndrome.", zevorCrs);
zevor("crs-three", "adverse-event", "After zevor-cel, 5 of 102 patients had grade 3 cytokine release syndrome.", zevorCrs);
zevor("crs-four", "adverse-event", "After zevor-cel, 2 of 102 patients had grade 4 cytokine release syndrome.", zevorCrs);
zevor("icans", "adverse-event", "2 of 102 patients developed grade 1 immune effector cell-associated neurotoxicity syndrome after zevor-cel.", zevorNeuro);
zevor("infection", "adverse-event", "28 of 102 patients had a grade 3 or higher infection attributed to zevor-cel.", zevorInfection);

const elraResponse = "This cohort had no previous BCMA-directed treatment. A deep response alone does not establish a survival benefit.";
const elraLocal = "Investigator assessment was secondary. The trial used blinded independent central review for the primary response endpoint.";
const elraMrd = "Testing was restricted to patients with a deep response and an evaluable marrow sample. This percentage cannot be applied to the entire cohort.";
const elraFollow = "This was an early analysis. Censoring and limited follow-up make the later part of the survival curve uncertain.";
const elraSafety = "These are events during the treatment observation period. The study cannot separate drug toxicity from the effects of advanced myeloma and prior therapy.";
const elraDeath = "The investigators distinguished deaths from infection from deaths they attributed to elranatamab. Prophylaxis varied by centre.";
const elraDose = "Patients could have both a reduction and an interruption. An interruption need not mean permanent discontinuation.";
const elraPriming = "This analysis covered only patients given two priming doses. The investigators used an earlier cutoff for cytokine release syndrome and neurotoxicity.";
elra("cr", "complete-response-or-better", "With elranatamab, 35% achieved a complete response or better.", elraResponse);
elra("vgpr", "objective-response", "With elranatamab, 56.1% achieved a very good partial response or better.", elraResponse);
elra("local-orr", "objective-response", "Investigators reported an objective response to elranatamab in 59.3% of patients.", elraLocal);
elra("mrd", "mrd-negativity", "Among 29 patients with at least a complete response to elranatamab and an evaluable marrow sample, 89.7% tested negative for residual disease.", elraMrd, ["subgroup"], "clonoSEQ MRD assay");
elra("pfs", "progression-free-survival", "Estimated progression-free survival at 15 months was 50.9% with elranatamab.", elraFollow);
elra("pfs-median", "progression-free-survival", "After a median follow-up of 14.7 months, median progression-free survival had not been reached with elranatamab.", elraFollow);
elra("os", "overall-survival", "Estimated overall survival at 15 months was 56.7% with elranatamab.", elraFollow);
elra("os-median", "overall-survival", "After a median follow-up of 14.7 months, median overall survival had not been reached with elranatamab.", elraFollow);
elra("severe", "adverse-event", "87 of 123 patients had a grade 3 or 4 adverse event during elranatamab treatment.", elraSafety);
elra("anaemia", "adverse-event", "46 of 123 patients had grade 3 or 4 anaemia during elranatamab treatment.", elraSafety);
elra("neutropenia", "adverse-event", "60 of 123 patients had grade 3 or 4 neutropenia during elranatamab treatment.", elraSafety);
elra("thrombocytopenia", "adverse-event", "29 of 123 patients had grade 3 or 4 thrombocytopenia during elranatamab treatment.", elraSafety);
elra("lymphopenia", "adverse-event", "31 of 123 patients had grade 3 or 4 lymphopenia during elranatamab treatment.", elraSafety);
elra("hypokalaemia", "adverse-event", "13 of 123 patients had grade 3 or 4 hypokalaemia during elranatamab treatment.", elraSafety);
elra("fatal-infection", "adverse-event", "8 of 123 patients died of infections during the elranatamab study.", elraDeath);
elra("reduction", "adverse-event", "Adverse events led to elranatamab dose reduction in 28.5% of patients.", elraDose);
elra("interruption", "adverse-event", "Adverse events led to elranatamab dose interruption in 77.2% of patients.", elraDose);
elra("crs", "adverse-event", "Among 119 patients on the two-step elranatamab priming regimen, 56.3% had grade 1 or 2 cytokine release syndrome.", elraPriming, ["subgroup"]);
elra("icans", "adverse-event", "Among 119 patients on the two-step elranatamab priming regimen, 3.4% had grade 1 or 2 immune effector cell-associated neurotoxicity syndrome.", elraPriming, ["subgroup"]);

const brexuResponse = "Only infused patients contributed. The response categories describe the best response, which may change during follow-up.";
const brexuFollow = "This estimate covers infused patients at the three-year analysis. Later follow-up may change the estimated median.";
const brexuMrd = "Only a small subset had an evaluable sample at six months. Testing at that point selects patients who remained available for assessment.";
const leukapheresis = "This analysis starts with everyone enrolled for leukapheresis, including those who never received cells. It cannot isolate the outcome of infusion.";
const priorBtk = "The authors examined prior drug exposure after the fact. The small groups differed in size and cannot establish which inhibitor to use before cell therapy.";
const lateSafety = "The report counts events since the previous cutoff. These rates exclude earlier toxicities and cannot describe cumulative risk from infusion.";
brexu("cr", "complete-response", "Independent review found a complete response in 68% of patients infused with brexucabtagene autoleucel.", brexuResponse);
brexu("pr", "objective-response", "Independent review found a partial response in 24% of patients infused with brexucabtagene autoleucel.", brexuResponse);
brexu("pfs", "progression-free-survival", "At the three-year analysis, median progression-free survival was 25.8 months in patients infused with brexucabtagene autoleucel.", brexuFollow);
brexu("mrd", "mrd-negativity", "At month 6 after brexucabtagene autoleucel, 15 of 19 assessable patients tested negative for residual disease.", brexuMrd, ["subgroup", "analysis"], "next-generation sequencing");
brexu("itt-orr", "objective-response", "Among all patients enrolled for brexucabtagene autoleucel, 84% had an objective response.", leukapheresis);
brexu("itt-cr", "complete-response", "Among all patients enrolled for brexucabtagene autoleucel, 62% had a complete response.", leukapheresis);
brexu("itt-pr", "objective-response", "Among all patients enrolled for brexucabtagene autoleucel, 22% had a partial response.", leukapheresis);
brexu("itt-pfs", "progression-free-survival", "Median progression-free survival was 24 months among all patients enrolled for brexucabtagene autoleucel.", leukapheresis);
brexu("itt-pfs-rate", "progression-free-survival", "Estimated progression-free survival at 24 months was 49% among all patients enrolled for brexucabtagene autoleucel.", leukapheresis);
brexu("itt-os", "overall-survival", "Median overall survival was 47.4 months among all patients enrolled for brexucabtagene autoleucel.", leukapheresis);
brexu("itt-os-rate", "overall-survival", "Estimated overall survival at 30 months was 56% among all patients enrolled for brexucabtagene autoleucel.", leukapheresis);
brexu("ibrutinib", "objective-response", "Among 52 patients previously given ibrutinib alone for BTK inhibition, 92% responded to brexucabtagene autoleucel.", priorBtk, ["subgroup", "analysis"]);
brexu("acalabrutinib", "objective-response", "Among 10 patients previously given acalabrutinib alone for BTK inhibition, 80% responded to brexucabtagene autoleucel.", priorBtk, ["subgroup", "analysis"]);
brexu("both", "objective-response", "Among 6 patients previously given both ibrutinib and acalabrutinib for BTK inhibition, 100% responded to brexucabtagene autoleucel.", priorBtk, ["subgroup", "analysis"]);
brexu("late-any", "adverse-event", "Since the previous cutoff, 26% of patients infused with brexucabtagene autoleucel had an adverse event of interest.", lateSafety);
brexu("late-severe", "adverse-event", "Since the previous cutoff, 21% of patients infused with brexucabtagene autoleucel had a grade 3 or higher adverse event of interest.", lateSafety);
brexu("late-serious", "adverse-event", "Since the previous cutoff, 10% of patients infused with brexucabtagene autoleucel had a grade 3 or higher serious adverse event.", lateSafety);
brexu("late-neutropenia", "adverse-event", "Since the previous cutoff, 10% of patients infused with brexucabtagene autoleucel had grade 4 neutropenia.", lateSafety);
