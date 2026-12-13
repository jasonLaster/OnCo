import type { Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { AFTER_ARPI } from "./metastatic-prostate/situations";
import { FIRST_LINE, FIRST_LINE_FAVORABLE, FIRST_LINE_INTERMEDIATE_POOR, RCC_CLEAR_CELL } from "./rcc-treatment/situations";

// Europe PMC fullTextXML, SHA-256 of the response bytes before parsing.
// PMC12680284 580763a1b89d08ad2724dc81a6f168a50f8986fe6cca5cf6bdeb27d48884cd6a
// PMC13198303 c9b3fb82d47df723a68e8b4d7e7fd28de773ae181604bc881b59c973f21c5429
// PMC11046044 fdf84e487c87da73dce99748cac5566f908542142921b02ca9bd925cb53c896a
// PMC11919091 e74951a2c0d8a49bcb3983066af16b43c2f18b98e4d7fed3d5cf3e6da0964672
// The early-phase trials pooled toxicity across cancers. Only the separately
// reported urothelial and renal outcomes belong in these disease slices.
// Paired table cells use source for the first arm and context for the second.

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const urothelial = addition([
  { id: "p59-uc", trial: "nct04561362", n: 25, description: "Duravelo-1 monotherapy dose escalation, urothelial cancer after platinum and checkpoint inhibition." },
  { id: "p59-uc-evaluable", containedIn: "p59-uc", n: 21, description: "At least one adequate response assessment after baseline." },
  { id: "p59-uc-responders", containedIn: "p59-uc-evaluable", n: 8, description: "Confirmed complete or partial response." },
  { id: "p59-uc-high", containedIn: "p59-uc-evaluable", overlapsWith: ["p59-uc-responders"], n: 13, description: "Medium-high Nectin-4 expression." },
  { id: "p59-uc-low", containedIn: "p59-uc-evaluable", overlapsWith: ["p59-uc-responders"], n: 3, description: "Low-negative Nectin-4 expression." },
  { id: "p59-uc-weekly", containedIn: "p59-uc-evaluable", overlapsWith: ["p59-uc-responders"], n: 7, description: "Zelenectide pevedotin at 5.0 mg/m² weekly." },
  { id: "p59-uc-cycle", containedIn: "p59-uc-evaluable", overlapsWith: ["p59-uc-responders"], n: 2, description: "Zelenectide pevedotin at 7.5 mg/m² on days 1 and 8 of a 21-day cycle." },
]);

const kidney = addition([
  { id: "p59-ndi-all", trial: "nct05128487", n: 32, description: "Response-evaluable renal cancer participants receiving NDI-101150 alone across dose levels." },
  { id: "p59-ndi-cc", containedIn: "p59-ndi-all", n: 22, description: "Clear-cell renal cancer." },
  { id: "p59-ndi-ncc", containedIn: "p59-ndi-all", n: 10, description: "Non-clear-cell renal cancer." },
  { id: "p59-cm-treated", containedIn: "cm9er-itt", n: 640, description: "CheckMate 9ER patients who received at least one dose, 320 in each group." },
  { id: "p59-cm-responders", containedIn: "cm9er-itt", description: "CheckMate 9ER participants who had a confirmed response." },
]);

const prostate = addition([
  { id: "p59-pro-safety", trial: "profound", overlapsWith: ["profound-cohort-a"], n: 386, description: "PROfound treated population from cohorts A and B, 256 on olaparib and 130 on the physician’s choice of hormonal therapy." },
  { id: "p59-pro-ola", containedIn: "p59-pro-safety", n: 256, description: "Patients assigned to olaparib who started treatment, excluding crossovers." },
  { id: "p59-pro-anaemia", containedIn: "p59-pro-ola", n: 127, description: "Olaparib recipients with anaemia under the grouped event definition." },
  { id: "p59-pro-nausea", containedIn: "p59-pro-ola", n: 110, description: "Olaparib recipients with nausea." },
  { id: "p59-pro-vte", containedIn: "p59-pro-safety", overlapsWith: ["p59-pro-ola"], description: "Patients reporting venous thromboembolism in either arm." },
]);

const additions: Record<string, SliceAddition> = {
  "urothelial-treatment": urothelial,
  "rcc-treatment": kidney,
  "metastatic-prostate": prostate,
};

export function appendPool59(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

function report(slice: SliceAddition, situation: Situation, intervention: InterventionItem[], comparator: InterventionItem[] = []) {
  return (id: string, endpoint: Endpoint, statement: string, limit: string) => {
    const single = comparator.length === 0;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const descriptive = safety || endpoint === "treatment-received" || limit === responseOnly;
    const inference = single ? "single-arm" : descriptive ? "rate-description"
      : situation.imdcRisk ? "randomized-subgroup" : "randomized-comparison";
    const applicability: Record<string, string> = {};
    if (situation.imdcRisk || limit === boneLimit || limit === vteLimit || limit === embolismLimit) applicability.analysis = limit;
    if (limit === responseOnly || limit === vteLimit || slice === urothelial || (single && slice === kidney)) applicability.subgroup = limit;
    slice.bindings.push({ result: id, population: situation, endpoint, intervention, comparator, comparatorKind: single ? "none" : "active" });
    slice.claims.push({
      id, statement, situation, intervention, comparator, outcome: { endpoint },
      kind: safety ? "safety" : single || descriptive ? "rate" : "effect",
      evidence: [{ result: id, inference, direction: "supports", applicability }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "This estimate has no control group. " : "") + limit,
    });
  };
}

const duravelo = report(urothelial, { cancer: "urothelial", phase: ["metastatic-later-line"] }, ["zelenectide-pevedotin"]);
// The corpus has the trial but no separate drug record for NDI-101150.
const hpk1: InterventionItem[] = [{ kind: "strategy", id: "hpk1-inhibition", qualifier: "NDI-101150 monotherapy" }];
const clearCell = report(kidney, RCC_CLEAR_CELL, hpk1);
const nonClear = report(kidney, { cancer: "rcc", rccHistology: ["non-clear-cell"] }, hpk1);
const renal = report(kidney, { cancer: "rcc" }, hpk1);
const versusSun = (s: Situation) => report(kidney, s, ["nivolumab", "cabozantinib"], ["sunitinib"]);
const nineEr = versusSun(FIRST_LINE);
const fav = versusSun(FIRST_LINE_FAVORABLE);
const int = versusSun({ ...FIRST_LINE, imdcRisk: ["intermediate"] });
const poor = versusSun({ ...FIRST_LINE, imdcRisk: ["poor"] });
const ip = versusSun(FIRST_LINE_INTERMEDIATE_POOR);
const repair: Situation = { ...AFTER_ARPI, hrrAlteration: ["brca1-brca2-atm", "other-hrr"] };
const profound = report(prostate, repair, ["olaparib"], ["enzalutamide", "abiraterone"]);
const olaparib = report(prostate, repair, ["olaparib"]);

const ucLimit = "Response assessment required a scan after baseline. Patients who left before assessment are missing, and several doses were pooled.";
const ucBenefit = "Clinical benefit includes stable disease lasting at least 16 weeks. It is a broader measure than tumour shrinkage.";
const responseOnly = "Only people who responded contribute to this duration. Response selects patients after treatment began.";
const ucClock = "The report gives these estimates for urothelial cancer without specifying the survival clock or a separate number at risk in this paragraph.";
const nectin = "Few patients had an assessable tumour and a known expression category. These rates cannot establish whether Nectin-4 predicts benefit.";
const doseLimit = "The dose cohorts were small and nonrandomised. The study cannot establish a better schedule. Clinical benefit included stable disease lasting at least 16 weeks.";
const ndiLimit = "These investigator assessments pool doses and require imaging after baseline. The histology groups were small.";
const benefit = "Clinical benefit includes stable disease lasting at least six months. Eligibility for response assessment required imaging after baseline.";
const control = "Disease control included stable disease of any duration. It does not establish lasting benefit.";
const pfsLimit = "Progression was assessed by blinded independent review. The report refers readers to earlier methods for the trial design and does not restate the clock origin.";
const riskLimit = "The prespecified IMDC analyses were exploratory. A result within a risk category cannot establish that treatment effects differ between categories.";
const osLimit = "This is an intermediate follow-up report. Subsequent therapies differed between groups and a later survival analysis is available.";
const responseLimit = "Response was assessed by independent review. The proportion without a recorded or assessable response differed between groups.";
const missingLimit = "Missing and indeterminate assessments are combined. Neither establishes progression.";
const safetyLimit = "The open-label trial counted treated patients. Exposure differed between groups and these percentages do not adjust for time on therapy.";
const immuneLimit = "The trial used a separate window for immune-mediated events. Investigator assessment contributed to classification.";
const stopLimit = "Stopping either component counted for the combination. Some patients continued the other drug.";
const subsequentLimit = "Subsequent treatment depended on progression, survival and clinical choice. Its effect cannot be isolated from this comparison.";
const durationLimit = "The combination counted as stopped only when both drugs had ended. Treatment could end for reasons other than toxicity.";
const exposureLimit = "Olaparib exposure lasted longer than control treatment. These descriptive percentages do not adjust for exposure.";
const olaLimit = "This result describes the treated olaparib arm of a randomised study and cannot by itself quantify excess risk.";
const onsetLimit = "The timing describes patients who developed symptoms. It does not measure the chance of developing them.";
const supportLimit = "Anaemia included several related event terms. Patients could receive more than one form of supportive care.";
const nauseaLimit = "The denominator includes only patients who experienced nausea. Supportive treatment was not randomly assigned.";
const boneLimit = "The bone lesion analysis was post hoc within the olaparib arm. It cannot establish whether bone disease changes the effect of olaparib.";
const lateLimit = "A single event outside routine follow-up cannot establish a causal association or a long-term incidence rate.";
const vteLimit = "This exploratory analysis groups people by an event after treatment began. Disease severity and anaemia may influence both treatment and clotting risk.";
const embolismLimit = "Few severe events occurred and exposure differed between arms. The exploratory counts include events regardless of attribution.";

duravelo("p59-uc-orr", "objective-response", "Of 21 evaluable patients with urothelial cancer, 8 responded to zelenectide pevedotin (38%, 95% CI 18 to 62%).", ucLimit);
duravelo("p59-uc-cbr", "objective-response", "Clinical benefit with zelenectide pevedotin was reported in 12 of 21 evaluable patients (57%). This included stable disease lasting at least 16 weeks.", ucBenefit);
duravelo("p59-uc-dor", "objective-response", "Among 8 responders with urothelial cancer, median response duration was 13.1 months (range 4.5 to 21.6).", responseOnly);
duravelo("p59-uc-pfs", "progression-free-survival", "Median progression-free survival with zelenectide pevedotin in urothelial cancer was 7.4 months (95% CI 1.8 to 12.4).", ucClock);
duravelo("p59-uc-pfs-3", "progression-free-survival", "At 3 months, estimated progression-free survival on zelenectide pevedotin was 71% (95% CI 47.2 to 86%).", ucClock);
duravelo("p59-uc-pfs-6", "progression-free-survival", "At 6 months, estimated progression-free survival on zelenectide pevedotin was 56% (95% CI 32.5 to 74.3%).", ucClock);
duravelo("p59-uc-orr-high", "objective-response", "With medium-high Nectin-4 expression, 5 of 13 evaluable patients with urothelial cancer responded to zelenectide pevedotin (38%).", nectin);
duravelo("p59-uc-orr-low", "objective-response", "With low-negative Nectin-4 expression, 1 of 3 evaluable patients with urothelial cancer responded to zelenectide pevedotin (33%).", nectin);
duravelo("p59-uc-cr", "complete-response", "In the evaluable urothelial cohort, 1 of 21 patients (5%) had complete response as their best response to zelenectide pevedotin.", ucLimit);
duravelo("p59-uc-pr", "objective-response", "In the evaluable urothelial cohort, 7 of 21 patients (33%) had partial response as their best response to zelenectide pevedotin.", ucLimit);
duravelo("p59-uc-sd", "objective-response", "In the evaluable urothelial cohort, 7 of 21 patients (33%) had stable disease as their best response to zelenectide pevedotin.", ucLimit);
duravelo("p59-uc-pd", "objective-response", "In the evaluable urothelial cohort, 5 of 21 patients (24%) had progressive disease as their best response to zelenectide pevedotin.", ucLimit);
duravelo("p59-uc-orr-weekly", "objective-response", "With zelenectide pevedotin at 5.0 mg/m² weekly, 4 of 7 evaluable patients with urothelial cancer had a confirmed response.", doseLimit);
duravelo("p59-uc-cbr-weekly", "objective-response", "With zelenectide pevedotin at 5.0 mg/m² weekly, 6 of 7 evaluable patients with urothelial cancer had clinical benefit.", doseLimit);
duravelo("p59-uc-orr-cycle", "objective-response", "With zelenectide pevedotin at 7.5 mg/m² twice per cycle, 1 of 2 evaluable patients with urothelial cancer had a confirmed response.", doseLimit);
duravelo("p59-uc-cbr-cycle", "objective-response", "With zelenectide pevedotin at 7.5 mg/m² twice per cycle, 2 of 2 evaluable patients with urothelial cancer had clinical benefit.", doseLimit);

clearCell("p59-ndi-cc-orr", "objective-response", "With NDI-101150 alone, 3 of 22 evaluable patients with clear-cell renal cancer had an objective response (13.6%).", ndiLimit);
clearCell("p59-ndi-cc-cbr", "objective-response", "With NDI-101150 alone, 6 of 22 evaluable patients with clear-cell renal cancer had clinical benefit (27.3%).", benefit);
clearCell("p59-ndi-cc-dcr", "objective-response", "With NDI-101150 alone, 12 of 22 evaluable patients with clear-cell renal cancer had disease control (54.5%). The text and table disagree on the lower confidence limit.", control);
clearCell("p59-ndi-cc-cr", "complete-response", "With NDI-101150 alone, 1 of 22 evaluable patients with clear-cell renal cancer had a complete response (4.5%).", ndiLimit);
clearCell("p59-ndi-cc-pr", "objective-response", "With NDI-101150 alone, 2 of 22 evaluable patients with clear-cell renal cancer had a partial response (9.1%).", ndiLimit);
clearCell("p59-ndi-cc-sd", "objective-response", "With NDI-101150 alone, 9 of 22 evaluable patients with clear-cell renal cancer had stable disease (40.9%).", ndiLimit);
clearCell("p59-ndi-cc-pd", "objective-response", "With NDI-101150 alone, 10 of 22 evaluable patients with clear-cell renal cancer had progressive disease (45.5%).", ndiLimit);
nonClear("p59-ndi-ncc-orr", "objective-response", "Among 10 evaluable patients with non-clear-cell renal cancer, none had an objective response with NDI-101150 alone.", ndiLimit);
nonClear("p59-ndi-ncc-cbr", "objective-response", "Among 10 evaluable patients with non-clear-cell renal cancer, none had clinical benefit with NDI-101150 alone.", benefit);
nonClear("p59-ndi-ncc-dcr", "objective-response", "With NDI-101150 alone, 3 evaluable patients with non-clear-cell renal cancer had disease control (30%).", control);
nonClear("p59-ndi-ncc-sd", "objective-response", "With NDI-101150 alone, 3 of 10 evaluable patients with non-clear-cell renal cancer had stable disease (30%).", ndiLimit);
nonClear("p59-ndi-ncc-pd", "objective-response", "With NDI-101150 alone, 7 of 10 evaluable patients with non-clear-cell renal cancer had progressive disease (70%).", ndiLimit);
renal("p59-ndi-all-orr", "objective-response", "With NDI-101150 alone, 3 evaluable patients with renal cancer across histologies had an objective response (9.4%).", ndiLimit);
renal("p59-ndi-all-cbr", "objective-response", "With NDI-101150 alone, 6 evaluable patients with renal cancer across histologies had clinical benefit (18.8%).", benefit);
renal("p59-ndi-all-dcr", "objective-response", "With NDI-101150 alone, 15 evaluable patients with renal cancer across histologies had disease control (46.9%).", control);
renal("p59-ndi-all-cr", "complete-response", "With NDI-101150 alone, 1 of 32 evaluable patients with renal cancer across histologies had a complete response (3.1%).", ndiLimit);
renal("p59-ndi-all-pr", "objective-response", "With NDI-101150 alone, 2 of 32 evaluable patients with renal cancer across histologies had a partial response (6.3%).", ndiLimit);
renal("p59-ndi-all-sd", "objective-response", "With NDI-101150 alone, 12 of 32 evaluable patients with renal cancer across histologies had stable disease (37.5%).", ndiLimit);
renal("p59-ndi-all-pd", "objective-response", "With NDI-101150 alone, 17 of 32 evaluable patients with renal cancer across histologies had progressive disease (53.1%).", ndiLimit);

nineEr("p59-cm-hr-itt", "progression-free-survival", "The hazard ratio for progression or death with nivolumab plus cabozantinib versus sunitinib was 0.59 (95% CI 0.49 to 0.71).", pfsLimit);
int("p59-cm-hr-int", "progression-free-survival", "The hazard ratio for progression or death with nivolumab plus cabozantinib versus sunitinib was 0.63 (95% CI 0.49 to 0.8) in patients at intermediate IMDC risk.", riskLimit);
poor("p59-cm-hr-poor", "progression-free-survival", "The hazard ratio for progression or death with nivolumab plus cabozantinib versus sunitinib was 0.37 (95% CI 0.24 to 0.57) in patients at poor IMDC risk.", riskLimit);
nineEr("p59-cm-pfs", "progression-free-survival", "Median progression-free survival was 16.6 months with nivolumab plus cabozantinib and 8.4 months with sunitinib.", pfsLimit);
nineEr("p59-cm-pfs-36", "progression-free-survival", "Estimated progression-free survival at 36 months was 23.2% with nivolumab plus cabozantinib and 11.3% with sunitinib.", pfsLimit);
nineEr("p59-cm-os", "overall-survival", "Median overall survival was 49.5 months with nivolumab plus cabozantinib versus 35.5 months with sunitinib. The upper confidence limit for the combination could not be estimated.", osLimit);
nineEr("p59-cm-os-36", "overall-survival", "At 36 months, estimated overall survival was 58.7% with nivolumab plus cabozantinib versus 49.5% with sunitinib.", osLimit);
nineEr("p59-cm-orr-itt", "objective-response", "Overall, 56% on nivolumab plus cabozantinib and 28% on sunitinib had a confirmed objective response.", responseLimit);
fav("p59-cm-orr-fav", "objective-response", "At favourable IMDC risk, 67.6% on nivolumab plus cabozantinib and 45.8% on sunitinib had a confirmed objective response.", riskLimit);
int("p59-cm-orr-int", "objective-response", "At intermediate IMDC risk, 56.4% on nivolumab plus cabozantinib and 27.7% on sunitinib had a confirmed objective response.", riskLimit);
poor("p59-cm-orr-poor", "objective-response", "At poor IMDC risk, 41% on nivolumab plus cabozantinib and 10.3% on sunitinib had a confirmed objective response.", riskLimit);
ip("p59-cm-orr-ip", "objective-response", "At intermediate or poor IMDC risk, 52.6% on nivolumab plus cabozantinib and 23% on sunitinib had a confirmed objective response.", riskLimit);
nineEr("p59-cm-cr-itt", "complete-response", "Overall, 13.3% on nivolumab plus cabozantinib and 4.9% on sunitinib had a complete response.", responseLimit);
fav("p59-cm-cr-fav", "complete-response", "At favourable IMDC risk, 16.2% on nivolumab plus cabozantinib and 9.7% on sunitinib had a complete response.", riskLimit);
int("p59-cm-cr-int", "complete-response", "At intermediate IMDC risk, 14.9% on nivolumab plus cabozantinib and 4.3% on sunitinib had a complete response.", riskLimit);
poor("p59-cm-cr-poor", "complete-response", "At poor IMDC risk, 4.9% on nivolumab plus cabozantinib and 1.5% on sunitinib had a complete response.", riskLimit);
ip("p59-cm-cr-ip", "complete-response", "At intermediate or poor IMDC risk, 12.4% on nivolumab plus cabozantinib and 3.5% on sunitinib had a complete response.", riskLimit);
nineEr("p59-cm-pr-itt", "objective-response", "Overall, 42.7% on nivolumab plus cabozantinib and 23.2% on sunitinib had a partial response.", responseLimit);
nineEr("p59-cm-sd-itt", "objective-response", "Overall, 31.9% on nivolumab plus cabozantinib and 41.2% on sunitinib had stable disease.", responseLimit);
nineEr("p59-cm-pd-itt", "objective-response", "Overall, 6.5% on nivolumab plus cabozantinib and 14% on sunitinib had progressive disease.", responseLimit);
fav("p59-cm-pd-fav", "objective-response", "At favourable IMDC risk, 2.7% on nivolumab plus cabozantinib and 2.8% on sunitinib had progressive disease.", riskLimit);
int("p59-cm-pd-int", "objective-response", "At intermediate IMDC risk, 8% on nivolumab plus cabozantinib and 15.4% on sunitinib had progressive disease.", riskLimit);
poor("p59-cm-pd-poor", "objective-response", "At poor IMDC risk, 6.6% on nivolumab plus cabozantinib and 22.1% on sunitinib had progressive disease.", riskLimit);
ip("p59-cm-pd-ip", "objective-response", "At intermediate or poor IMDC risk, 7.6% on nivolumab plus cabozantinib and 17.2% on sunitinib had progressive disease.", riskLimit);
nineEr("p59-cm-unknown-itt", "objective-response", "Overall, 5.6% on nivolumab plus cabozantinib and 16.8% on sunitinib had an unreported or indeterminate response.", missingLimit);
nineEr("p59-cm-any", "adverse-event", "Treatment-related adverse events occurred in 97.2% with nivolumab plus cabozantinib and 93.1% with sunitinib.", safetyLimit);
nineEr("p59-cm-severe", "adverse-event", "Grade 3 or higher treatment-related adverse events occurred in 66.9% with nivolumab plus cabozantinib and 55.3% with sunitinib.", safetyLimit);
nineEr("p59-cm-diarrhoea", "adverse-event", "Treatment-related diarrhoea occurred in 59.4% with nivolumab plus cabozantinib and 46.3% with sunitinib.", safetyLimit);
nineEr("p59-cm-hand-foot", "adverse-event", "Treatment-related hand-foot syndrome occurred in 38.8% with nivolumab plus cabozantinib and 41.9% with sunitinib.", safetyLimit);
nineEr("p59-cm-hypertension", "adverse-event", "Grade 3 or higher treatment-related hypertension occurred in 12.8% with nivolumab plus cabozantinib and 12.5% with sunitinib.", safetyLimit);
nineEr("p59-cm-hand-foot-severe", "adverse-event", "Grade 3 or higher treatment-related hand-foot syndrome occurred in 7.8% with nivolumab plus cabozantinib and 8.1% with sunitinib.", safetyLimit);
nineEr("p59-cm-hypothyroid", "adverse-event", "Immune-mediated hypothyroidism occurred in 27.8% with nivolumab plus cabozantinib and 9.7% with sunitinib.", immuneLimit);
nineEr("p59-cm-liver", "adverse-event", "Grade 3 or higher immune-mediated hepatotoxicity occurred in 2.2% with nivolumab plus cabozantinib and 0.3% with sunitinib.", immuneLimit);
nineEr("p59-cm-stop", "treatment-discontinuation", "Discontinuation of any component because of treatment-related adverse events occurred in 27.5% with nivolumab plus cabozantinib and 10.6% with sunitinib.", stopLimit);
nineEr("p59-cm-subsequent", "treatment-received", "Subsequent systemic treatment was reported in 25.1% assigned nivolumab plus cabozantinib and 40.5% assigned sunitinib.", subsequentLimit);
nineEr("p59-cm-duration", "objective-response", "Among responders, median response duration was 22.1 months with nivolumab plus cabozantinib and 16.1 months with sunitinib.", responseOnly);
nineEr("p59-cm-discontinuation", "treatment-discontinuation", "Median time to stopping all study drugs was 21.8 months with nivolumab plus cabozantinib versus 8.4 months with sunitinib.", durationLimit);
nineEr("p59-cm-reason-progression", "treatment-discontinuation", "Discontinuation due to disease progression was reported for 48.1% on nivolumab plus cabozantinib and 62.8% on sunitinib.", durationLimit);
nineEr("p59-cm-reason-toxicity", "treatment-discontinuation", "Discontinuation due to study drug toxicity was reported for 10% on nivolumab plus cabozantinib and 11.6% on sunitinib.", durationLimit);

profound("p59-pro-fatigue", "adverse-event", "Grade 3 or higher fatigue or asthenia was reported in 3% with olaparib and 5% with the control therapy.", exposureLimit);
profound("p59-pro-appetite", "adverse-event", "Grade 3 or higher decreased appetite was reported in 2% with olaparib and 1% with the control therapy.", exposureLimit);
olaparib("p59-pro-nausea-severe", "adverse-event", "Grade 3 or higher nausea occurred in 2% of olaparib recipients.", olaLimit);
profound("p59-pro-fatigue-onset", "adverse-event", "Median time to first fatigue or asthenia was 1 month in both groups.", onsetLimit);
olaparib("p59-pro-nausea-duration", "adverse-event", "With olaparib, the first episode of nausea lasted a median of 1.9 months.", onsetLimit);
olaparib("p59-pro-fatigue-duration", "adverse-event", "With olaparib, the first episode of fatigue or asthenia lasted a median of 4 months.", onsetLimit);
olaparib("p59-pro-support", "adverse-event", "Of 256 patients taking olaparib, 78 (30%) received supportive therapy for anaemia.", supportLimit);
olaparib("p59-pro-stop", "treatment-discontinuation", "Anaemia led 20 patients (8%) to stop olaparib.", supportLimit);
olaparib("p59-pro-transfusion", "adverse-event", "Among 127 patients with anaemia on olaparib, 66 (52%) received a blood transfusion.", supportLimit);
olaparib("p59-pro-esa", "adverse-event", "Among 127 patients with anaemia on olaparib, 13 (10%) received an erythropoiesis-stimulating agent.", supportLimit);
olaparib("p59-pro-nausea-support", "adverse-event", "Among 110 patients with nausea on olaparib, 63 (57%) received supportive treatment.", nauseaLimit);
olaparib("p59-pro-nausea-resolution", "adverse-event", "Among 110 patients with nausea on olaparib, 78 (71%) had resolution of nausea.", nauseaLimit);
olaparib("p59-pro-bone-anaemia", "adverse-event", "Grade 3 or higher anaemia on olaparib occurred in 22% with fewer than 10 bone lesions and 24% with at least 10.", boneLimit);
olaparib("p59-pro-bone-interruption", "adverse-event", "Dose interruption for anaemia on olaparib occurred in 28% with fewer than 10 bone lesions and 24% with at least 10.", boneLimit);
olaparib("p59-pro-bone-reduction", "adverse-event", "Dose reduction for anaemia on olaparib occurred in 18% with fewer than 10 bone lesions and 13% with at least 10.", boneLimit);
olaparib("p59-pro-bone-stop", "treatment-discontinuation", "Discontinuation for anaemia on olaparib occurred in 6% with fewer than 10 bone lesions and 11% with at least 10.", boneLimit);
olaparib("p59-pro-leukaemia", "adverse-event", "One patient (0.4%) developed fatal leukaemia after the safety follow-up window. The investigator judged it unrelated to olaparib.", lateLimit);
olaparib("p59-pro-vte-support", "adverse-event", "In the olaparib group, 60% of patients with a thromboembolic event and 25% without one received a transfusion or other treatment for anaemia.", vteLimit);
profound("p59-pro-pe-severe", "adverse-event", "Grade 3 or higher pulmonary embolism occurred in 7 of 256 olaparib recipients and 1 of 130 controls.", embolismLimit);
olaparib("p59-pro-stop-common", "treatment-discontinuation", "The four most common adverse events together led 11% of olaparib recipients to stop treatment.", olaLimit);
profound("p59-pro-vte-interruption", "adverse-event", "Among patients with a thromboembolic event, treatment was interrupted in 2 of 20 taking olaparib and 1 of 4 controls.", vteLimit);
