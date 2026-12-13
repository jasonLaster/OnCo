import type { ClaimInput, Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { afterChemo } from "./cutaneous-scc-merkel/situations";
import { afterPlatinum } from "./nasopharyngeal-carcinoma/situations";
import { resected } from "./urothelial-treatment/situations";

/**
 * NCBI PMC JATS, SHA-256 of the article sets before parsing.
 * PMC5774167 d0cd18619efe9dbd33b15315b68e0f2a73f6da58ef98f487fd06a3a3ac1e4556
 * PMC8376325 9e9c874d379ce05037bf5270627fa020401e78ae72e781770e3c3a570b9cfca4
 * PMC11698643 a782b086734dd0dc0c18a6fe523177c8e21c36d9614cad54e14f1a5c931ba680
 * PMC8078488 f56aa74d50a25c3b19cc9a3a51c65c8b8e7f75a717654a3388c4bc68c70aec84
 * JAVELIN reports two follow-up windows for the same patients. Only the
 * updated window is used here. C-144-01 reports cohort 2 alone.
 * AMBASSADOR used different cutoffs for disease-free and overall survival.
 * POLARIS-02 compares markers within a treated cohort. Neither that report
 * nor AMBASSADOR provides a treatment-by-marker interaction test.
 */
function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const merkel = slice([
  { id: "p29-jav-one", containedIn: "csccm-jav-a", n: 52, description: "One prior line of anticancer treatment." },
  { id: "p29-jav-multiple", containedIn: "csccm-jav-a", description: "At least two prior lines of anticancer treatment." },
  { id: "p29-jav-responders", containedIn: "csccm-jav-a", n: 29, description: "Patients with a confirmed response to avelumab by independent review." },
]);

const melanoma = slice([
  { id: "p29-til", trial: "c-144-01", n: 66, description: "Cohort 2 patients who received a qualifying lifileucel infusion after progression on prior therapy." },
  { id: "p29-til-responders", containedIn: "p29-til", n: 24, description: "Patients with an investigator-assessed response to lifileucel." },
  { id: "p29-til-refractory", containedIn: "p29-til", overlapsWith: ["p29-til-responders"], n: 42, description: "Progression as the best response to initial PD-1 or PD-L1 blockade." },
]);

const urothelial = slice([
  { id: "p29-amb-negative", containedIn: "uro-ambassador", description: "PD-L1 combined positive score below 10 at randomisation." },
  { id: "p29-amb-positive", containedIn: "uro-ambassador", description: "PD-L1 combined positive score of 10 or higher at randomisation." },
  { id: "p29-amb-safety", containedIn: "uro-ambassador", overlapsWith: ["p29-amb-negative", "p29-amb-positive"], description: "Patients given at least one dose of pembrolizumab and everyone assigned observation." },
  { id: "p29-amb-subsequent", containedIn: "uro-ambassador", overlapsWith: ["p29-amb-safety"], description: "Patients included in the summary of further treatment after a disease-free survival event." },
]);

const nasopharynx = slice([
  { id: "p29-npc-responders", containedIn: "npc-polaris", n: 39, description: "Patients with an objective response to toripalimab." },
  { id: "p29-npc-later", containedIn: "npc-polaris", n: 92, description: "At least two prior lines of systemic chemotherapy, including first-line platinum." },
  { id: "p29-npc-later-responders", containedIn: ["p29-npc-later", "p29-npc-responders"], description: "Responders who had at least two prior lines of systemic chemotherapy." },
  { id: "p29-npc-pdl1", containedIn: "npc-polaris", overlapsWith: ["p29-npc-responders", "p29-npc-later"], description: "Patients with known PD-L1 staining status." },
  { id: "p29-npc-ebv", containedIn: "npc-polaris", overlapsWith: ["p29-npc-responders", "p29-npc-later", "p29-npc-pdl1"], n: 148, description: "Patients with repeat plasma Epstein–Barr virus DNA measurements." },
]);

export const pool29GuMelBackfill: Record<string, SliceAddition> = {
  "cutaneous-scc-merkel": merkel,
  "melanoma-io": melanoma,
  "urothelial-treatment": urothelial,
  "nasopharyngeal-carcinoma": nasopharynx,
};

// Merge additively into the backfill registry so multiple pools can contribute to the same slice.
export function registerPool29(registry: Record<string, SliceAddition>) {
  for (const [name, addition] of Object.entries(pool29GuMelBackfill)) {
    const existing = registry[name];
    if (!existing) { registry[name] = addition; continue; }
    if (existing === addition) continue;
    registry[name] = {
      cohorts: [...existing.cohorts, ...addition.cohorts],
      claims: [...existing.claims, ...addition.claims],
      bindings: [...existing.bindings, ...addition.bindings],
      defeaters: [...existing.defeaters, ...addition.defeaters],
    };
  }
}

type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];
function report(slice: SliceAddition, population: Situation, drug: string, assay?: string) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string,
    inference: Inference = "single-arm", notes: string[] = []) => {
    const result = "p29-" + key;
    const id = result + "-claim";
    const single = inference === "single-arm";
    const kind = endpoint === "adverse-event" ? "safety" : single || inference === "rate-description" ? "rate" : "effect";
    const contrast = { intervention: [drug], comparator: [], assay };
    const applicability = Object.fromEntries(notes.map(note => [note, limit]));
    slice.bindings.push({ result, population, endpoint, ...contrast, comparatorKind: single ? "none" : "observation" });
    slice.claims.push({ id, kind, statement, situation: population, outcome: { endpoint }, ...contrast,
      evidence: [{ result, inference, direction: "supports", applicability }] });
    slice.defeaters.push({ id: result + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "This study had no control arm. " + limit : limit });
  };
}

const jav = report(merkel, afterChemo, "avelumab");
const til = report(melanoma, { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["metastatic-later-line"] }, "lifileucel");
const amb = report(urothelial, resected, "pembrolizumab");
const assay = "Dako PD-L1 IHC 22C3 pharmDx";
const negative = report(urothelial, { ...resected, pdl1Cps: ["below-10"] }, "pembrolizumab", assay);
const positive = report(urothelial, { ...resected, pdl1Cps: ["10-or-more"] }, "pembrolizumab", assay);
const npc = report(nasopharynx, afterPlatinum, "toripalimab");
const sp142 = report(nasopharynx, afterPlatinum, "toripalimab", "SP142 IHC");
const ebv = report(nasopharynx, afterPlatinum, "toripalimab", "quantitative reverse transcription polymerase chain reaction (qRT-PCR)");

const responderSelection = "Only patients whose tumours responded contribute. This estimate does not describe everyone starting avelumab.";
const historicalControl = "Historical chemotherapy curves were illustrative. Differences in patient selection could affect progression rates.";
const priorLines = "Patients with more prior treatment may differ in disease burden or prognosis. Treatment history was not assigned.";
jav("jav-response", "objective-response",
  "With at least a year of follow-up, 33.0% of patients treated with avelumab had a confirmed response.",
  "Independent review assessed tumour shrinkage. The study cannot establish a survival advantage over chemotherapy.");
jav("jav-complete", "complete-response",
  "After chemotherapy for metastatic Merkel cell carcinoma, 10 of 88 patients had a complete response on avelumab.",
  "Two complete responses appeared after the original analysis. The response category can change with longer follow-up.");
jav("jav-partial", "objective-response",
  "A partial response was recorded in 19 of 88 patients on avelumab.",
  "Some responses may deepen over time. This count describes the updated assessment.");
jav("jav-early", "objective-response",
  "Of the 29 responses to avelumab, 22 were seen by six weeks.",
  responderSelection);
jav("jav-ongoing", "objective-response",
  "At the cutoff, 21 of 29 responses to avelumab were ongoing.",
  "The final duration of these responses was still unknown at the cutoff.");
jav("jav-durable", "objective-response",
  "The six-month durable response rate with avelumab was 30.6%.",
  "The investigators defined this analysis after the fact. It uses the treated population as the denominator.", "single-arm", ["analysis"]);
jav("jav-duration", "objective-response",
  "An estimated 74% of responses to avelumab lasted at least one year.",
  responderSelection);
jav("jav-responding", "objective-response",
  "One year after starting avelumab, 23.9% of patients were in response.",
  "This measure counts everyone treated. A later response or a response that ended earlier would not count here.");
jav("jav-pfs", "progression-free-survival",
  "Median progression-free survival with avelumab was 2.7 months.",
  historicalControl);
jav("jav-pfs-year", "progression-free-survival",
  "At one year, an estimated 30% of patients on avelumab were alive without progression.",
  historicalControl);
jav("jav-os", "overall-survival",
  "Median overall survival with avelumab was 12.9 months.",
  "The upper confidence limit could not be estimated at this cutoff.");
jav("jav-os-year", "overall-survival",
  "Estimated one-year overall survival with avelumab was 52%.",
  "Survival estimates come from patients fit enough for the trial, which excluded people with immunosuppression.");
jav("jav-one", "objective-response",
  "With one prior line of anticancer treatment, the response rate on avelumab was 40.4%.",
  priorLines, "single-arm", ["subgroup"]);
jav("jav-multiple", "objective-response",
  "With at least two prior lines of anticancer treatment, the response rate on avelumab was 22.2%.",
  priorLines, "single-arm", ["subgroup"]);

const infusedOnly = "Only patients who received a qualifying infusion entered the analysis. Some patients who underwent surgery never received the cells.";
const resistance = "This subgroup was selected by response to earlier immunotherapy. It cannot show whether prior resistance predicts benefit.";
const combination = "Patients also received lymphodepleting chemotherapy and interleukin-2. The event cannot be attributed to lifileucel alone.";
til("til-response", "objective-response",
  "Investigators recorded an objective response in 36% of patients treated with lifileucel.",
  infusedOnly);
til("til-complete", "complete-response",
  "Two of the 66 patients treated with lifileucel had a complete response.",
  "Very few complete responses were seen. The estimate is sensitive to changes in individual assessments.");
til("til-partial", "objective-response",
  "Investigators recorded partial responses in 22 of 66 patients treated with lifileucel.",
  infusedOnly);
til("til-first", "objective-response",
  "Of 24 patients who responded to lifileucel, 19 did so by the first scheduled assessment.",
  "Only responders contribute. Scheduled imaging limits the precision of response timing.");
til("til-best", "objective-response",
  "The median time from lifileucel infusion to best response was 1.4 months.",
  "A best response requires follow-up imaging. The timing of scans affects when investigators detect it.");
til("til-duration", "objective-response",
  "The median duration of response to lifileucel had not been reached.",
  "Follow-up of responders was incomplete. The upper confidence limit was also unreached.");
til("til-duration-year", "objective-response",
  "An estimated 69% of responses to lifileucel lasted at least a year.",
  "This analysis includes only patients who responded. The duration cannot be applied to all patients infused.");
til("til-os", "overall-survival",
  "Median overall survival after lifileucel was 17.4 months.",
  "The upper confidence limit was unreached. Patients unable to proceed to infusion were outside the analysis.");
til("til-refractory", "objective-response",
  "Among 42 patients with progression as their best response to initial PD-1 or PD-L1 blockade, 41% responded to lifileucel.",
  resistance, "single-arm", ["subgroup"]);
til("til-refractory-complete", "complete-response",
  "In the primary refractory subgroup, 2 of 42 patients had a complete response to lifileucel.",
  resistance, "single-arm", ["subgroup"]);
til("til-refractory-partial", "objective-response",
  "In the primary refractory subgroup, 15 of 42 patients had a partial response to lifileucel.",
  resistance, "single-arm", ["subgroup"]);
til("til-platelets", "adverse-event",
  "Grade 3 or 4 thrombocytopenia occurred in 82% of patients during the lifileucel regimen.",
  combination);
til("til-anaemia", "adverse-event",
  "Grade 3 or 4 anaemia occurred in 56% of patients during the lifileucel regimen.",
  combination);
til("til-fever", "adverse-event",
  "Grade 3 or 4 febrile neutropenia occurred in 55% of patients during the lifileucel regimen.",
  combination);
til("til-neutropenia", "adverse-event",
  "Grade 3 or 4 neutropenia occurred in 39% of patients during the lifileucel regimen.",
  combination);
til("til-phosphate", "adverse-event",
  "Grade 3 or 4 hypophosphataemia occurred in 35% of patients during the lifileucel regimen.",
  combination);
til("til-leukopenia", "adverse-event",
  "Grade 3 or 4 leukopenia occurred in 35% of patients during the lifileucel regimen.",
  combination);
til("til-lymphocytes", "adverse-event",
  "Grade 3 or 4 lymphopenia occurred in 32% of patients during the lifileucel regimen.",
  combination);

const interaction = "The article gives no interaction test showing that the treatment effect differs by PD-L1 status.";
const subsequent = "Only patients in the subsequent treatment analysis contributed. The groups selected after recurrence may differ in prognosis.";
amb("amb-events", "disease-free-survival",
  "Progression or death was recorded in 185 of 354 patients assigned pembrolizumab and 194 of 348 assigned observation.",
  "These counts do not account for differences in follow-up or censoring between groups.", "rate-description");
amb("amb-median", "disease-free-survival",
  "Median disease-free survival was 29.6 months with pembrolizumab and 14.2 months with observation.",
  "The primary analysis censored patients at their last assessment before starting alternative therapy. Median follow-up differed between groups.", "randomized-comparison");
amb("amb-sensitivity", "disease-free-survival",
  "When starting alternative treatment counted as an event, the hazard ratio for disease-free survival was 0.70 for pembrolizumab versus observation.",
  "This sensitivity analysis changes what counts as an event and reuses the same randomised patients.", "randomized-comparison");
negative("amb-negative-median", "disease-free-survival",
  "For PD-L1-negative tumours, median disease-free survival was 17.3 months with pembrolizumab and 9.0 months with observation.",
  interaction, "randomized-subgroup");
negative("amb-negative-hr", "disease-free-survival",
  "For PD-L1-negative tumours, the hazard ratio for recurrence or death was 0.71 with pembrolizumab versus observation.",
  interaction, "randomized-subgroup");
positive("amb-positive-median", "disease-free-survival",
  "For PD-L1-positive tumours, median disease-free survival was 36.9 months with pembrolizumab and 21 months with observation.",
  interaction, "randomized-subgroup");
positive("amb-positive-hr", "disease-free-survival",
  "For PD-L1-positive tumours, the hazard ratio for recurrence or death was 0.81 with pembrolizumab versus observation.",
  "The confidence interval includes no difference. The article gives no interaction test showing that the treatment effect differs by PD-L1 status.", "randomized-subgroup", ["imprecise"]);
amb("amb-os", "overall-survival",
  "At the interim analysis, estimated three-year survival was 60.8% with pembrolizumab and 61.9% with observation.",
  "Overall survival was assessed at an earlier cutoff than disease-free survival. The final number of deaths had not accrued.", "randomized-comparison", ["immature"]);
amb("amb-subsequent", "treatment-received",
  "After a disease-free survival event, 94 of 146 patients in the pembrolizumab group and 110 of 159 in the observation group reported further treatment.",
  subsequent, "rate-description", ["subgroup"]);
amb("amb-checkpoint", "treatment-received",
  "After a disease-free survival event, 22 of 146 patients assigned pembrolizumab and 83 of 159 assigned observation reported receiving a checkpoint inhibitor.",
  subsequent, "rate-description", ["subgroup"]);
amb("amb-severe", "adverse-event",
  "Grade 3 or higher adverse events of any cause affected 50.7% with pembrolizumab and 31.6% with observation.",
  "The safety analysis included patients who started pembrolizumab and everyone assigned observation. The observation arm collected specified events.", "rate-description");

const priorChemotherapy = "This previously treated subgroup is part of the full cohort. Its results cannot independently confirm the overall findings.";
const rareEvent = "Few events were observed. The report gives no grade breakdown for this specific toxicity in the text.";
npc("npc-duration", "objective-response",
  "Median duration of response to toripalimab was 12.8 months.",
  "The analysis includes responders only. It cannot estimate how long an unselected patient would benefit.");
npc("npc-onset", "objective-response",
  "Among patients who responded to toripalimab, the median time to response was 1.8 months.",
  "The timing depends on when imaging detected a response. Patients without a response do not contribute.");
npc("npc-later-response", "objective-response",
  "Among 92 patients with at least two prior lines of chemotherapy, 23.9% responded to toripalimab.",
  priorChemotherapy, "single-arm", ["subgroup"]);
npc("npc-later-duration", "objective-response",
  "After at least two lines of chemotherapy, median response duration with toripalimab was 21.5 months.",
  "Only responders in this subgroup contributed. The upper confidence limit could not be estimated.", "single-arm", ["subgroup"]);
npc("npc-later-pfs", "progression-free-survival",
  "After at least two lines of chemotherapy, median progression-free survival on toripalimab was 2.0 months.",
  priorChemotherapy, "single-arm", ["subgroup"]);
npc("npc-later-os", "overall-survival",
  "After at least two lines of chemotherapy, median overall survival on toripalimab was 15.1 months.",
  priorChemotherapy, "single-arm", ["subgroup"]);
npc("npc-related", "adverse-event",
  "Investigators attributed adverse events to toripalimab in 141 of 190 patients.",
  "Investigators judged whether the events were related to treatment. The study cannot estimate excess risk over another treatment.");
npc("npc-severe", "adverse-event",
  "Grade 3–5 treatment-related adverse events occurred in 27 of 190 patients on toripalimab.",
  "The combined grade range does not say how many events were fatal.");
npc("npc-hypothyroid", "adverse-event",
  "Investigators reported hypothyroidism as an immune-related event in 45 of 190 patients on toripalimab.",
  "This count combines grades and cannot establish the risk of severe thyroid dysfunction.");
npc("npc-hyperthyroid", "adverse-event",
  "Investigators reported hyperthyroidism as an immune-related event in 5 of 190 patients on toripalimab.",
  rareEvent);
npc("npc-liver", "adverse-event",
  "Investigators reported abnormal liver function as an immune-related event in 3 of 190 patients on toripalimab.",
  rareEvent);
npc("npc-lung", "adverse-event",
  "Investigators reported interstitial lung disease as an immune-related event in 3 of 190 patients on toripalimab.",
  rareEvent);
npc("npc-skin", "adverse-event",
  "Investigators reported dermatomyositis as an immune-related event in 1 of 190 patients on toripalimab.",
  rareEvent);
npc("npc-heart", "adverse-event",
  "Investigators reported autoimmune myocarditis as an immune-related event in 1 of 190 patients on toripalimab.",
  rareEvent);
sp142("npc-tumour", "objective-response",
  "With toripalimab, response rates were 27.1% for PD-L1-positive tumours and 19.4% for PD-L1-negative tumours.",
  "This exploratory comparison within one arm did not reach statistical significance. It cannot test whether PD-L1 changes treatment benefit.", "single-arm", ["analysis"]);
sp142("npc-immune", "objective-response",
  "With toripalimab, response rates were 23.1% with positive and 21.0% with negative immune cell PD-L1 staining.",
  "Immune cell staining was exploratory and uses a different cell population from tumour scoring.", "single-arm", ["analysis"]);
ebv("npc-ebv", "objective-response",
  "With toripalimab, response rates were 48.3% with a day 28 fall in plasma EBV DNA of at least 50% and 5.7% with a smaller fall or none.",
  "EBV DNA was measured after treatment began. This association in patients with repeat samples cannot guide selection before treatment.", "single-arm", ["analysis"]);
