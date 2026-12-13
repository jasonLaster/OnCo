import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { InterventionItem } from "@/lib/reasoning/intervention";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { NEITHER } from "./metastatic-nsclc/situations";
import { ovarian } from "./ovarian-recurrent/situations";

// Europe PMC fullTextXML responses, SHA-256 before parsing.
// PMC10427427 86f3602825e3c7c589cbbfb878f574116dbb7dda7205ec88a4d328cd89e0cd60
// PMC7255978 4542515c204cc9ebc5578dcae461fb4c3f3ccba2e98eb6059ce9f25a04de0462
// PMC12135467 eab423013d3e83d3fbfeb8988a1678e77f10f8cb4d874907b9993e43c3fbf2d7
// PMC12167883 9002b51c757b3199117aac7b3ce8104e805f85e859d3b47e94ec553be7f8d0f6

function addition(): SliceAddition {
  return { cohorts: [], bindings: [], claims: [], defeaters: [] };
}

const lung = addition();
const meso = addition();
const ovary = addition();
const additions: Record<string, SliceAddition> = {
  "metastatic-nsclc": lung,
  "pleural-mesothelioma": meso,
  "ovarian-recurrent": ovary,
};

export function appendPool71(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    cohorts: [...slice.cohorts, ...extra.cohorts],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

type Clock = NonNullable<ClaimInput["outcome"]>["timeOrigin"];
type Note = "imprecise" | "subgroup" | "analysis";
const strategy = (id: string): InterventionItem => ({ kind: "strategy", id });
const ae = "adverse-event", stop = "treatment-discontinuation", care = "treatment-received";
const orr = "objective-response", cr = "complete-response", os = "overall-survival", pfs = "progression-free-survival";

// The binding keeps every diagnosis pooled by the authors. The first diagnosis indexes the claim.
function study(slice: SliceAddition, population: Situation | Situation[], intervention: ResultBindingInput["intervention"],
  regimen: string, comparator: InterventionItem[] = []) {
  const situation = Array.isArray(population) ? population[0] : population;
  const single = !comparator.length;
  const treatment = { intervention, regimen, comparator };
  return (id: string, endpoint: Endpoint, statement: string, limit: string, ...notes: (Note | Clock)[]) => {
    const applicability: Record<string, string> = {};
    let timeOrigin: Clock;
    if (Array.isArray(population)) {
      applicability.cancer = "The authors pooled several diagnoses. This estimate cannot be assigned to any one of them.";
    }
    for (const note of notes) {
      if (note === "subgroup" || note === "analysis") applicability[note] = limit;
      else if (note === "imprecise") applicability.imprecise = "The confidence interval includes no difference between treatments.";
      else timeOrigin = note;
    }
    slice.bindings.push({ result: id, population, endpoint, ...treatment, comparatorKind: single ? "none" : "active" });
    slice.claims.push({
      id, situation, statement, ...treatment, outcome: { endpoint, timeOrigin },
      kind: endpoint === ae || endpoint === stop ? "safety" : single ? "rate" : "effect",
      evidence: [{ result: id, direction: "supports", inference: single ? "single-arm" : "randomized-subgroup", applicability }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "There was no concurrent control group. " + limit : limit,
    });
  };
}

const mesothelioma: Situation = { cancer: "mesothelioma" };
const nsclc: Situation = { cancer: "nsclc" };

// PMID 37501016
meso.cohorts.push(
  { id: "p71-g-itt", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, phase I leukapheresis with intent to treat", n: 48, trial: "nct03907852" },
  { id: "p71-g-all", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, infused patients", n: 32, trial: "nct03907852", containedIn: "p71-g-itt" },
  { id: "p71-g-eval", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, patients evaluable for tumour response", n: 30, trial: "nct03907852", containedIn: "p71-g-all" },
  { id: "p71-g-ld", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, infused after lymphodepletion", n: 29, trial: "nct03907852", containedIn: "p71-g-all" },
  { id: "p71-g-rp", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, safety at the recommended phase II dose", n: 13, trial: "nct03907852", containedIn: "p71-g-ld" },
  { id: "p71-g-meso", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, mesothelioma", n: 23, trial: "nct03907852", containedIn: "p71-g-all" },
  { id: "p71-g-meso-ld", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, mesothelioma after lymphodepletion", trial: "nct03907852", containedIn: ["p71-g-meso","p71-g-ld"] },
  { id: "p71-g-ov", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, ovarian cancer", n: 8, trial: "nct03907852", containedIn: "p71-g-all" },
  { id: "p71-g-ov-ld", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, ovarian cancer after lymphodepletion", trial: "nct03907852", containedIn: ["p71-g-ov","p71-g-ld"] },
  { id: "p71-g-responders", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, responding patients", trial: "nct03907852", containedIn: "p71-g-eval" },
  { id: "p71-g-dl5", description: "Gavo-cel phase I, patients with mesothelioma at dose level five after lymphodepletion", n: 3, trial: "nct03907852", containedIn: "p71-g-ld" },
  { id: "p71-g-fraction", description: "Gavo-cel phase I in refractory mesothelin-expressing tumours, fractionated dose level 3.5 after lymphodepletion", n: 5, trial: "nct03907852", containedIn: "p71-g-ld" },
);

const gavoCancers: Situation[] = [mesothelioma, ovarian, { cancer: "cholangiocarcinoma" }];
const gavoCell = [strategy("gavocabtagene-autoleucel")];
const gavo = study(meso, gavoCancers, gavoCell, "Gavo-cel dose escalation with or without lymphodepletion");
const gavoITT = study(meso, gavoCancers, gavoCell, "Planned phase I gavo-cel treatment from leukapheresis");
const gavoLD = study(meso, gavoCancers, gavoCell, "Gavo-cel after lymphodepletion");
const gavoRP = study(meso, gavoCancers, gavoCell, "Gavo-cel at the recommended phase II dose after lymphodepletion");
const gavoMeso = study(meso, mesothelioma, gavoCell, "Gavo-cel dose escalation in mesothelioma");
const gavoOv = study(ovary, ovarian, gavoCell, "Gavo-cel dose escalation in ovarian cancer");
const gavoMesoLD = study(meso, mesothelioma, gavoCell, "Gavo-cel after lymphodepletion in mesothelioma");
const gavoOvLD = study(ovary, ovarian, gavoCell, "Gavo-cel after lymphodepletion in ovarian cancer");
const gResponse = "Two patients died before imaging. The response rate depends on the analysis population, review method and requirement for confirmation.";
const gResponder = "Only patients who responded contribute to this summary. The article does not specify the time origin for this estimate.";
const gSurvival = "This early dose-escalation study selected patients with high mesothelin expression. Small disease groups limit precision.";
const gSafety = "Doses varied, and lymphodepleting chemotherapy also contributed to toxicity. Events after infusion can have several causes.";
const gavoHigh = study(meso, mesothelioma, gavoCell, "Gavo-cel dose level five after lymphodepletion");
const gavoFraction = study(meso, [mesothelioma, ovarian], gavoCell, "Fractionated gavo-cel at dose level 3.5 after lymphodepletion");
const gEscalation = "Toxicity prompted de-escalation. These small cohorts received higher doses than the recommended phase II dose.";

gavo("p71-g-orr", orr, "Central review found an objective response in 20% of evaluable gavo-cel recipients, including unconfirmed responses.", gResponse);
gavo("p71-g-confirmed", orr, "Central review confirmed a partial response in 13% of evaluable gavo-cel recipients.", gResponse);
gavo("p71-g-control", orr, "Central review found disease control in 77% of evaluable gavo-cel recipients.", gResponse);
gavoITT("p71-g-itt-central", orr, "The central objective response rate was 12.5% across the gavo-cel intent-to-treat population.", gResponse);
gavo("p71-g-local", orr, "Investigators reported an objective response in 23% of evaluable gavo-cel recipients.", gResponse);
gavoITT("p71-g-itt-local", orr, "The investigator-assessed objective response rate was 15% across the gavo-cel intent-to-treat population.", gResponse);
gavoLD("p71-g-ld-central", orr, "Central review found an objective response rate of 22% among patients assessed after lymphodepletion and gavo-cel.", gResponse, "subgroup");
gavoLD("p71-g-ld-local", orr, "Local review found an objective response rate of 26% among patients assessed after lymphodepletion and gavo-cel.", gResponse, "subgroup");
gavo("p71-g-all-pfs", pfs, "Median progression-free survival after gavo-cel was 5.6 months (95% CI 3.1 to 5.8) for all infused patients.", gSurvival, "start-of-treatment");
gavo("p71-g-all-os", os, "Median overall survival after gavo-cel was 10.6 months (95% CI 6.6 to 15.6) for all infused patients.", gSurvival, "start-of-treatment");
gavoMesoLD("p71-g-meso-orr", orr, "Among patients with mesothelioma who received lymphodepletion before gavo-cel, the objective response rate was 21%.", gResponse, "subgroup");
gavoMeso("p71-g-meso-pfs", pfs, "Median progression-free survival after gavo-cel was 5.6 months (95% CI 3.1 to 5.8) for patients with mesothelioma.", gSurvival, "start-of-treatment", "subgroup");
gavoMeso("p71-g-meso-os", os, "Median overall survival after gavo-cel was 11.2 months (95% CI 6 to 15.6) for patients with mesothelioma.", gSurvival, "start-of-treatment", "subgroup");
gavoOvLD("p71-g-ov-orr", orr, "Among patients with ovarian cancer who received lymphodepletion before gavo-cel, the objective response rate was 29%.", gResponse, "subgroup");
gavoOv("p71-g-ov-pfs", pfs, "Median progression-free survival after gavo-cel was 5.8 months (95% CI 1.6 to 6.1) for patients with ovarian cancer.", gSurvival, "start-of-treatment", "subgroup");
gavoOv("p71-g-ov-os", os, "Median overall survival after gavo-cel was 8.1 months (95% CI 1.6 to 17.1) for patients with ovarian cancer.", gSurvival, "start-of-treatment", "subgroup");
gavo("p71-g-os-six", os, "Estimated overall survival six months after gavo-cel was 70.2%.", gSurvival, "start-of-treatment");
gavo("p71-g-crs-all", ae, "After gavo-cel, 78% of patients had cytokine release syndrome of any grade.", gSafety);
gavo("p71-g-crs-mild", ae, "After gavo-cel, 53% of patients had cytokine release syndrome of grade 1 or 2.", gSafety);
gavo("p71-g-crs-third", ae, "After gavo-cel, 19% of patients had cytokine release syndrome of grade 3.", gSafety);
gavo("p71-g-crs-fourth", ae, "After gavo-cel, 6% of patients had cytokine release syndrome of grade 4.", gSafety);
gavo("p71-g-severe-lymph", ae, "After gavo-cel, 97% of patients had grade 3 or higher lymphopenia.", gSafety);
gavo("p71-g-severe-neut", ae, "After gavo-cel, 91% of patients had grade 3 or higher neutropenia.", gSafety);
gavo("p71-g-severe-plt", ae, "After gavo-cel, 22% of patients had grade 3 or higher thrombocytopenia.", gSafety);
gavo("p71-g-severe-crs", ae, "After gavo-cel, 25% of patients had grade 3 or higher cytokine release syndrome.", gSafety);
gavo("p71-g-severe-pericarditis", ae, "After gavo-cel, 3% of patients had grade 3 or higher pericarditis or pericardial effusion.", gSafety);
gavo("p71-g-severe-pleuritis", ae, "After gavo-cel, 6% of patients had grade 3 or higher pleuritis or pleural effusion.", gSafety);
gavo("p71-g-severe-peritonitis", ae, "After gavo-cel, 3% of patients had grade 3 or higher peritonitis or ascites.", gSafety);
gavo("p71-g-severe-lung", ae, "After gavo-cel, 16% of patients had grade 3 or higher pneumonitis.", gSafety);
gavo("p71-g-severe-sepsis", ae, "After gavo-cel, 3% of patients had grade 3 or higher sepsis.", gSafety);
gavo("p71-g-severe-haemorrhage", ae, "After gavo-cel, 3% of patients had grade 3 or higher haemorrhage.", gSafety);
gavoRP("p71-g-rp-ae", ae, "At the recommended phase II dose of gavo-cel, 61% had grade 3 or 4 events attributed to treatment.", gSafety, "subgroup");
gavoRP("p71-g-rp-crs", ae, "The safety table reports severe cytokine release syndrome in 15% at the recommended phase II dose of gavo-cel.", gSafety, "subgroup");
gavoRP("p71-g-rp-lung", ae, "No grade 3 or higher pneumonitis was recorded at the recommended phase II dose of gavo-cel.", gSafety, "subgroup");
gavo("p71-g-ttr", orr, "Among gavo-cel responders, median time to response was 1.15 months (95% CI 0.76 to 1.53).", gResponder, "not-stated", "subgroup");
gavo("p71-g-dor", orr, "Among gavo-cel responders, median duration of response was 4.6 months (95% CI 1.77 to 7.42).", gResponder, "not-stated", "subgroup");
gavoHigh("p71-g-dl5-bleed", ae, "One patient at the highest tested gavo-cel dose died from a dose-limiting bronchioalveolar haemorrhage.", gEscalation, "subgroup");
gavoHigh("p71-g-dl5-crs", ae, "All three patients at the highest tested gavo-cel dose had severe cytokine release syndrome within the first day.", gEscalation, "subgroup");
gavoFraction("p71-g-fraction-pneumonitis", ae, "With fractionated gavo-cel, 60% had grade 3 or higher pneumonitis.", gEscalation, "subgroup");

// PMID 32213105
meso.cohorts.push(
  { id: "p71-a-all", description: "Anetumab ravtansine phase I, advanced solid tumours", n: 148 },
  { id: "p71-a-eval", description: "Anetumab ravtansine phase I, advanced solid tumours evaluable for response", n: 138, containedIn: "p71-a-all" },
  { id: "p71-a-high", description: "Anetumab ravtansine phase I, advanced solid tumours at 7.5 mg/kg every three weeks during escalation", n: 4, containedIn: "p71-a-all" },
  { id: "p71-a-esc", description: "Anetumab ravtansine phase I, advanced solid tumours at 6.5 mg/kg every three weeks during escalation", n: 6, containedIn: "p71-a-q3" },
  { id: "p71-a-q3", description: "Anetumab ravtansine phase I, advanced solid tumours at 6.5 mg/kg every three weeks across escalation and expansion", n: 38, containedIn: "p71-a-all" },
  { id: "p71-a-six", description: "Anetumab ravtansine 6.5 mg/kg every three weeks, mesothelioma and ovarian cancer cohorts", containedIn: "p71-a-q3" },
  { id: "p71-a-six-meso", description: "Anetumab ravtansine 6.5 mg/kg every three weeks, mesothelioma", n: 16, containedIn: "p71-a-six" },
  { id: "p71-a-six-ov", description: "Anetumab ravtansine 6.5 mg/kg every three weeks, ovarian cancer", containedIn: "p71-a-six" },
  { id: "p71-a-low", description: "Anetumab ravtansine 1.8 mg/kg weekly, mesothelioma and ovarian cancer cohorts", n: 35, containedIn: "p71-a-all" },
  { id: "p71-a-low-meso", description: "Anetumab ravtansine 1.8 mg/kg weekly, mesothelioma", containedIn: "p71-a-low" },
  { id: "p71-a-low-ov", description: "Anetumab ravtansine 1.8 mg/kg weekly, ovarian cancer", containedIn: "p71-a-low" },
  { id: "p71-a-two", description: "Anetumab ravtansine 2.2 mg/kg weekly, mesothelioma and ovarian cancer cohorts", n: 36, containedIn: "p71-a-all" },
  { id: "p71-a-two-meso", description: "Anetumab ravtansine 2.2 mg/kg weekly, mesothelioma", containedIn: "p71-a-two" },
  { id: "p71-a-two-ov", description: "Anetumab ravtansine 2.2 mg/kg weekly, ovarian cancer", containedIn: "p71-a-two" },
);

// NCT01439152 has no trial entity here. Do not link to a subsequent combination trial.
const anetumab = ["anetumab-ravtansine"];
const solid: Situation[] = [mesothelioma, ovarian, nsclc, { cancer: "breast-cancer" }, { cancer: "pancreatic" }];
const pair = [mesothelioma, ovarian];
const aAll = study(meso, solid, anetumab, "Anetumab ravtansine across escalation and expansion");
const aHigh = study(meso, solid, anetumab, "7.5 mg/kg every three weeks");
const aSix = study(meso, solid, anetumab, "6.5 mg/kg every three weeks");
const aSixPair = study(meso, pair, anetumab, "6.5 mg/kg every three weeks");
const aSixMeso = study(meso, mesothelioma, anetumab, "6.5 mg/kg every three weeks");
const aSixOv = study(ovary, ovarian, anetumab, "6.5 mg/kg every three weeks");
const aLowPair = study(meso, pair, anetumab, "1.8 mg/kg weekly");
const aLowMeso = study(meso, mesothelioma, anetumab, "1.8 mg/kg weekly");
const aLowOv = study(ovary, ovarian, anetumab, "1.8 mg/kg weekly");
const aTwoPair = study(meso, pair, anetumab, "2.2 mg/kg weekly");
const aTwoMeso = study(meso, mesothelioma, anetumab, "2.2 mg/kg weekly");
const aTwoOv = study(ovary, ovarian, anetumab, "2.2 mg/kg weekly");
const aLow = aLowPair;
const aTwo = aTwoPair;
const aSafety = "The dose cohorts were small. Events during treatment include illnesses that investigators judged unrelated to the drug.";
const aMixed = "This best-response analysis excluded patients without an assessment and combined doses and diagnoses.";
const aSchedule = "The schedules had different selection criteria for mesothelin expression. These descriptive results cannot establish a preferred schedule.";
const aDuration = "Time receiving treatment depends on tolerance and decisions to continue as well as disease progression.";

aHigh("p71-a-dlt-high", ae, "At 7.5 mg/kg every three weeks, 2 of 4 patients had dose-limiting toxicity with anetumab ravtansine.", aSafety);
aSix("p71-a-dlt-esc", ae, "At 6.5 mg/kg every three weeks, 1 of 6 patients had dose-limiting toxicity during anetumab ravtansine escalation.", aSafety);
aSix("p71-a-sepsis", ae, "With anetumab ravtansine at 6.5 mg/kg every three weeks, 1 of 38 patients died from sepsis judged unrelated to the drug.", aSafety);
aSix("p71-a-stop", stop, "With anetumab ravtansine at 6.5 mg/kg every three weeks, 3 of 38 patients stopped treatment because of an adverse event.", aSafety);
aSix("p71-a-reduction", ae, "With anetumab ravtansine at 6.5 mg/kg every three weeks, 18 of 38 patients needed a dose reduction because of an adverse event.", aSafety);
aSix("p71-a-pause", ae, "With anetumab ravtansine at 6.5 mg/kg every three weeks, 17 of 38 patients had treatment interrupted because of an adverse event.", aSafety);
aSix("p71-a-neuropathy", ae, "With anetumab ravtansine at 6.5 mg/kg every three weeks, 32% had drug-related peripheral sensory neuropathy.", aSafety);
aAll("p71-a-pr", orr, "Across tumour types, 11 of 138 evaluable patients receiving anetumab ravtansine had a partial response.", aMixed);
aAll("p71-a-cr", cr, "Across tumour types, 1 of 138 evaluable patients receiving anetumab ravtansine had a complete response.", aMixed);
aAll("p71-a-sd", orr, "Across tumour types, 66 of 138 evaluable patients receiving anetumab ravtansine had stable disease.", aMixed);
aSix("p71-a-six-irr", ae, "Infusion reactions occurred in 11% of patients receiving anetumab ravtansine at 6.5 mg/kg every three weeks.", aSafety);
aSixPair("p71-a-six-orr", orr, "In the pooled mesothelioma and ovarian cancer cohorts at 6.5 mg/kg every three weeks of anetumab ravtansine, the objective response rate was 16%.", aSchedule);
aSixPair("p71-a-six-dcr", orr, "In the pooled mesothelioma and ovarian cancer cohorts at 6.5 mg/kg every three weeks of anetumab ravtansine, the disease control rate was 65%.", aSchedule);
aSixPair("p71-a-six-pfs", pfs, "Median progression-free survival was 2.8 months in the pooled mesothelioma and ovarian cancer cohort receiving anetumab ravtansine at 6.5 mg/kg every three weeks.", aSchedule, "not-stated");
aSixMeso("p71-a-six-meso-duration", care, "Patients with mesothelioma received anetumab ravtansine at 6.5 mg/kg every three weeks for a median of 105 days.", aDuration, "subgroup");
aSixOv("p71-a-six-ov-duration", care, "Patients with ovarian cancer received anetumab ravtansine at 6.5 mg/kg every three weeks for a median of 62 days.", aDuration, "subgroup");
aLow("p71-a-low-irr", ae, "Infusion reactions occurred in 3% of patients receiving anetumab ravtansine at 1.8 mg/kg weekly.", aSafety);
aLowPair("p71-a-low-orr", orr, "In the pooled mesothelioma and ovarian cancer cohorts at 1.8 mg/kg weekly of anetumab ravtansine, the objective response rate was 9%.", aSchedule);
aLowPair("p71-a-low-dcr", orr, "In the pooled mesothelioma and ovarian cancer cohorts at 1.8 mg/kg weekly of anetumab ravtansine, the disease control rate was 54%.", aSchedule);
aLowPair("p71-a-low-pfs", pfs, "Median progression-free survival was 2.8 months in the pooled mesothelioma and ovarian cancer cohort receiving anetumab ravtansine at 1.8 mg/kg weekly.", aSchedule, "not-stated");
aLowMeso("p71-a-low-meso-duration", care, "Patients with mesothelioma received anetumab ravtansine at 1.8 mg/kg weekly for a median of 78 days.", aDuration, "subgroup");
aLowOv("p71-a-low-ov-duration", care, "Patients with ovarian cancer received anetumab ravtansine at 1.8 mg/kg weekly for a median of 36 days.", aDuration, "subgroup");
aTwo("p71-a-two-irr", ae, "Infusion reactions occurred in 6% of patients receiving anetumab ravtansine at 2.2 mg/kg weekly.", aSafety);
aTwoPair("p71-a-two-orr", orr, "In the pooled mesothelioma and ovarian cancer cohorts at 2.2 mg/kg weekly of anetumab ravtansine, the objective response rate was 6%.", aSchedule);
aTwoPair("p71-a-two-dcr", orr, "In the pooled mesothelioma and ovarian cancer cohorts at 2.2 mg/kg weekly of anetumab ravtansine, the disease control rate was 64%.", aSchedule);
aTwoPair("p71-a-two-pfs", pfs, "Median progression-free survival was 2.8 months in the pooled mesothelioma and ovarian cancer cohort receiving anetumab ravtansine at 2.2 mg/kg weekly.", aSchedule, "not-stated");
aTwoMeso("p71-a-two-meso-duration", care, "Patients with mesothelioma received anetumab ravtansine at 2.2 mg/kg weekly for a median of 77 days.", aDuration, "subgroup");
aTwoOv("p71-a-two-ov-duration", care, "Patients with ovarian cancer received anetumab ravtansine at 2.2 mg/kg weekly for a median of 77 days.", aDuration, "subgroup");
aSixMeso("p71-a-meso-orr", orr, "In mesothelioma at 6.5 mg/kg every three weeks of anetumab ravtansine, the objective response rate was 31%.", aSchedule, "subgroup");
aSixMeso("p71-a-meso-dcr", orr, "In mesothelioma at 6.5 mg/kg every three weeks of anetumab ravtansine, the disease control rate was 75%.", aSchedule, "subgroup");

// PMID 40468352
lung.cohorts.push(
  { id: "p71-h-ss", description: "HS-10375 dose escalation in advanced EGFR-mutant NSCLC after progression on an EGFR inhibitor, safety set", n: 27, trial: "nct05435248" },
  { id: "p71-h-ees", description: "HS-10375 dose escalation in advanced EGFR-mutant NSCLC after progression on an EGFR inhibitor, efficacy set with a post-baseline assessment", n: 21, trial: "nct05435248", containedIn: "p71-h-ss" },
);

const hs = study(lung, { ...nsclc, performanceStatus: ["0-1"] }, [strategy("hs-10375")], "HS-10375 dose escalation after progression on an EGFR inhibitor");
const hsResponse = "The analysis required a post-baseline assessment. Only one participant had the C797S mutation, so these rates cannot establish activity in that subgroup.";
const hsSafety = "The safety set combines several dose levels. Investigators judged whether events were treatment related.";
const hsDose = "Dose escalation identified a toxicity threshold in a small group. The investigators did not establish a recommended phase II dose.";

hs("p71-h-orr", orr, "In the HS-10375 efficacy set, the investigator-assessed confirmed objective response rate was 4.8% (95% CI 0.1 to 23.8%).", hsResponse);
hs("p71-h-dcr", orr, "In the HS-10375 efficacy set, the investigator-assessed disease control rate was 14.3% (95% CI 3.1 to 36.3%).", hsResponse);
hs("p71-h-any", ae, "In the HS-10375 safety set, 81.5% had a treatment-related adverse event.", hsSafety);
hs("p71-h-severe", ae, "In the HS-10375 safety set, 6 of 27 patients had a treatment-related event of grade 3 or higher.", hsSafety);
hs("p71-h-sae", ae, "The HS-10375 authors separately counted treatment-related severe adverse events in 5 of 27 patients.", hsSafety);
hs("p71-h-sae-fatigue", ae, "In the HS-10375 trial, 7.4% had fatigue classified as a severe treatment-related event.", hsSafety);
hs("p71-h-stop", stop, "In the HS-10375 safety set, 1 of 27 patients stopped treatment because of treatment-related events.", hsSafety);
hs("p71-h-adjust", ae, "No patient in the HS-10375 safety set needed a dose adjustment for a treatment-related event.", hsSafety);
hs("p71-h-severe-weak", ae, "In the HS-10375 safety set, 7.4% had treatment-related weakness of grade 3 or higher.", hsSafety);
hs("p71-h-severe-diarrhoea", ae, "In the HS-10375 safety set, 3.7% had treatment-related diarrhoea of grade 3 or higher.", hsSafety);
hs("p71-h-severe-vomit", ae, "In the HS-10375 safety set, 3.7% had treatment-related vomiting of grade 3 or higher.", hsSafety);
hs("p71-h-severe-calcium", ae, "In the HS-10375 safety set, 3.7% had treatment-related hypercalcaemia of grade 3 or higher.", hsSafety);
hs("p71-h-severe-appetite", ae, "In the HS-10375 safety set, 3.7% had treatment-related loss of appetite of grade 3 or higher.", hsSafety);
hs("p71-h-severe-ef", ae, "In the HS-10375 safety set, 3.7% had treatment-related decreased ejection fraction of grade 3 or higher.", hsSafety);
hs("p71-h-severe-protein", ae, "In the HS-10375 safety set, 3.7% had treatment-related proteinuria of grade 3 or higher.", hsSafety);
hs("p71-h-severe-pneumonia", ae, "In the HS-10375 safety set, 3.7% had treatment-related pneumonia of grade 3 or higher.", hsSafety);
hs("p71-h-severe-bp", ae, "In the HS-10375 safety set, 3.7% had treatment-related hypertension of grade 3 or higher.", hsSafety);
hs("p71-h-any-vomiting", ae, "In the HS-10375 safety set, 37.0% had treatment-related vomiting of any grade.", hsSafety);
hs("p71-h-any-loss-of-appetite", ae, "In the HS-10375 safety set, 33.3% had treatment-related loss of appetite of any grade.", hsSafety);
hs("p71-h-any-increased-aspartate-aminotransferase", ae, "In the HS-10375 safety set, 33.3% had treatment-related increased aspartate aminotransferase of any grade.", hsSafety);
hs("p71-h-any-nausea", ae, "In the HS-10375 safety set, 29.6% had treatment-related nausea of any grade.", hsSafety);
hs("p71-h-any-diarrhoea", ae, "In the HS-10375 safety set, 22.2% had treatment-related diarrhoea of any grade.", hsSafety);
hs("p71-h-any-increased-alanine-aminotransferase", ae, "In the HS-10375 safety set, 22.2% had treatment-related increased alanine aminotransferase of any grade.", hsSafety);
hs("p71-h-any-increased-serum-creatinine", ae, "In the HS-10375 safety set, 22.2% had treatment-related increased serum creatinine of any grade.", hsSafety);
hs("p71-h-any-weakness", ae, "In the HS-10375 safety set, 18.5% had treatment-related weakness of any grade.", hsSafety);
hs("p71-h-any-positive-urine-protein", ae, "In the HS-10375 safety set, 14.8% had treatment-related positive urine protein of any grade.", hsSafety);
hs("p71-h-any-weight-loss", ae, "In the HS-10375 safety set, 14.8% had treatment-related weight loss of any grade.", hsSafety);
hs("p71-h-any-increased-alkaline-phosphatase", ae, "In the HS-10375 safety set, 14.8% had treatment-related increased alkaline phosphatase of any grade.", hsSafety);
hs("p71-h-any-increased-gamma-glutamyl-transferase", ae, "In the HS-10375 safety set, 11.1% had treatment-related increased gamma-glutamyl transferase of any grade.", hsSafety);
hs("p71-h-any-increased-white-blood-cell-count", ae, "In the HS-10375 safety set, 11.1% had treatment-related increased white blood cell count of any grade.", hsSafety);
hs("p71-h-any-increased-lactate-dehydrogenase", ae, "In the HS-10375 safety set, 11.1% had treatment-related increased lactate dehydrogenase of any grade.", hsSafety);
hs("p71-h-any-increased-neutrophil-count", ae, "In the HS-10375 safety set, 11.1% had treatment-related increased neutrophil count of any grade.", hsSafety);
hs("p71-h-any-hypokalaemia", ae, "In the HS-10375 safety set, 11.1% had treatment-related hypokalaemia of any grade.", hsSafety);
hs("p71-h-any-sensitivity-to-chills-and-heat", ae, "In the HS-10375 safety set, 11.1% had treatment-related sensitivity to chills and heat of any grade.", hsSafety);
hs("p71-h-any-anaemia", ae, "In the HS-10375 safety set, 11.1% had treatment-related anaemia of any grade.", hsSafety);
hs("p71-h-mtd", ae, "The HS-10375 trial identified 150 mg daily as the maximum tolerated dose after dose-limiting fatigue and lung infection at 240 mg daily.", hsDose);

// PMID 40334315
lung.cohorts.push(
  { id: "p71-p-tissue", description: "POSEIDON participants with evaluable tissue tumour mutational burden", n: 545, trial: "nct03164616", containedIn: "wave9h-poseidon-tmb-evaluable", overlapsWith: ["wave9h-poseidon-blood-evaluable"] },
  { id: "p71-p-tissue-10-high", description: "First-line POSEIDON participants with tissue tumour mutational burden of at least 10 mutations per megabase", trial: "nct03164616", containedIn: "p71-p-tissue", overlapsWith: ["wave9h-poseidon-blood-evaluable"] },
  { id: "p71-p-tissue-10-low", description: "First-line POSEIDON participants with tissue tumour mutational burden below 10 mutations per megabase", trial: "nct03164616", containedIn: "p71-p-tissue-13-low", overlapsWith: ["wave9h-poseidon-blood-evaluable"] },
  { id: "p71-p-tissue-13-high", description: "First-line POSEIDON participants with tissue tumour mutational burden of at least 13 mutations per megabase", trial: "nct03164616", containedIn: "p71-p-tissue-10-high", overlapsWith: ["wave9h-poseidon-blood-evaluable"] },
  { id: "p71-p-tissue-13-low", description: "First-line POSEIDON participants with tissue tumour mutational burden below 13 mutations per megabase", trial: "nct03164616", containedIn: "p71-p-tissue-16-low", overlapsWith: ["wave9h-poseidon-blood-evaluable"] },
  { id: "p71-p-tissue-16-high", description: "First-line POSEIDON participants with tissue tumour mutational burden of at least 16 mutations per megabase", trial: "nct03164616", containedIn: "p71-p-tissue-13-high", overlapsWith: ["wave9h-poseidon-blood-evaluable"] },
  { id: "p71-p-tissue-16-low", description: "First-line POSEIDON participants with tissue tumour mutational burden below 16 mutations per megabase", trial: "nct03164616", containedIn: "p71-p-tissue", overlapsWith: ["wave9h-poseidon-blood-evaluable"] },
  { id: "p71-p-blood-high", description: "First-line POSEIDON participants with blood tumour mutational burden of at least 20 mutations per megabase", trial: "nct03164616", containedIn: "wave9h-poseidon-blood-evaluable", overlapsWith: ["p71-p-tissue"] },
  { id: "p71-p-blood-low", description: "First-line POSEIDON participants with blood tumour mutational burden below 20 mutations per megabase", trial: "nct03164616", containedIn: "wave9h-poseidon-blood-evaluable", overlapsWith: ["p71-p-tissue"] },
);

const chemo = strategy("platinum-doublet-chemotherapy");
const triplet = study(lung, NEITHER, ["tremelimumab", "durvalumab", chemo], "Tremelimumab and durvalumab with chemotherapy versus chemotherapy", [chemo]);
const doublet = study(lung, NEITHER, ["durvalumab", chemo], "Durvalumab with chemotherapy versus chemotherapy", [chemo]);
const assayLimit = "Only participants with an evaluable assay contributed. The populations with blood and tissue results overlap.";
const tissueLimit = "These tissue subgroups overlap across cutoffs. No interaction test establishes a threshold for choosing treatment.";
const bloodLimit = "The prespecified test of overall survival in the high blood mutational burden group missed its significance threshold. The descriptive estimates cannot establish a predictive cutoff.";

doublet("p71-p-doublet-blood", os, "In POSEIDON participants with evaluable blood tumour mutational burden, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.84 (95% CI 0.69 to 1.01).", assayLimit, "randomization", "subgroup", "imprecise");
triplet("p71-p-triplet-tissue", os, "In POSEIDON participants with evaluable tissue tumour mutational burden, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.79 (95% CI 0.63 to 1).", assayLimit, "randomization", "subgroup", "imprecise");
doublet("p71-p-doublet-tissue", os, "In POSEIDON participants with evaluable tissue tumour mutational burden, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.76 (95% CI 0.6 to 0.95).", assayLimit, "randomization", "subgroup");
triplet("p71-p-triplet-tissue-10-high", os, "In POSEIDON participants with tissue tumour mutational burden of at least 10 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.63 (95% CI 0.44 to 0.91).", tissueLimit, "randomization", "subgroup");
doublet("p71-p-doublet-tissue-10-high", os, "In POSEIDON participants with tissue tumour mutational burden of at least 10 mutations per megabase, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.62 (95% CI 0.42 to 0.9).", tissueLimit, "randomization", "subgroup");
triplet("p71-p-triplet-tissue-10-low", os, "In POSEIDON participants with tissue tumour mutational burden below 10 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.94 (95% CI 0.7 to 1.27).", tissueLimit, "randomization", "subgroup", "imprecise");
doublet("p71-p-doublet-tissue-10-low", os, "In POSEIDON participants with tissue tumour mutational burden below 10 mutations per megabase, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.87 (95% CI 0.65 to 1.16).", tissueLimit, "randomization", "subgroup", "imprecise");
triplet("p71-p-triplet-tissue-13-high", os, "In POSEIDON participants with tissue tumour mutational burden of at least 13 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.53 (95% CI 0.32 to 0.87).", tissueLimit, "randomization", "subgroup");
doublet("p71-p-doublet-tissue-13-high", os, "In POSEIDON participants with tissue tumour mutational burden of at least 13 mutations per megabase, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.69 (95% CI 0.43 to 1.11).", tissueLimit, "randomization", "subgroup", "imprecise");
triplet("p71-p-triplet-tissue-13-low", os, "In POSEIDON participants with tissue tumour mutational burden below 13 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.9 (95% CI 0.69 to 1.17).", tissueLimit, "randomization", "subgroup", "imprecise");
doublet("p71-p-doublet-tissue-13-low", os, "In POSEIDON participants with tissue tumour mutational burden below 13 mutations per megabase, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.78 (95% CI 0.6 to 1.01).", tissueLimit, "randomization", "subgroup", "imprecise");
triplet("p71-p-triplet-tissue-16-high", os, "In POSEIDON participants with tissue tumour mutational burden of at least 16 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.43 (95% CI 0.24 to 0.79).", tissueLimit, "randomization", "subgroup");
doublet("p71-p-doublet-tissue-16-high", os, "In POSEIDON participants with tissue tumour mutational burden of at least 16 mutations per megabase, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.61 (95% CI 0.34 to 1.09).", tissueLimit, "randomization", "subgroup", "imprecise");
triplet("p71-p-triplet-tissue-16-low", os, "In POSEIDON participants with tissue tumour mutational burden below 16 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.9 (95% CI 0.7 to 1.16).", tissueLimit, "randomization", "subgroup", "imprecise");
doublet("p71-p-doublet-tissue-16-low", os, "In POSEIDON participants with tissue tumour mutational burden below 16 mutations per megabase, the hazard ratio for death with durvalumab and chemotherapy versus chemotherapy alone was 0.79 (95% CI 0.62 to 1.02).", tissueLimit, "randomization", "subgroup", "imprecise");
triplet("p71-p-triplet-blood-high", os, "In POSEIDON participants with blood tumour mutational burden of at least 20 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.61 (95% CI 0.42 to 0.88).", bloodLimit, "randomization");
triplet("p71-p-median-blood-high", os, "In POSEIDON participants with blood tumour mutational burden of at least 20 mutations per megabase, median overall survival was 13.5 months with tremelimumab, durvalumab and chemotherapy versus 10.3 months with chemotherapy alone.", bloodLimit, "randomization");
triplet("p71-p-triplet-orr-blood-high", orr, "In POSEIDON participants with blood tumour mutational burden of at least 20 mutations per megabase, the confirmed response rate was 42.7% with tremelimumab, durvalumab and chemotherapy versus 21.3% with chemotherapy alone.", bloodLimit);
doublet("p71-p-doublet-orr-blood-high", orr, "In POSEIDON participants with blood tumour mutational burden of at least 20 mutations per megabase, the confirmed response rate was 49.4% with durvalumab and chemotherapy versus 21.3% with chemotherapy alone.", bloodLimit);
triplet("p71-p-triplet-blood-low", os, "In POSEIDON participants with blood tumour mutational burden below 20 mutations per megabase, the hazard ratio for death with tremelimumab, durvalumab and chemotherapy versus chemotherapy alone was 0.79 (95% CI 0.63 to 0.99).", bloodLimit, "randomization");
triplet("p71-p-median-blood-low", os, "In POSEIDON participants with blood tumour mutational burden below 20 mutations per megabase, median overall survival was 12.6 months with tremelimumab, durvalumab and chemotherapy versus 10.9 months with chemotherapy alone.", bloodLimit, "randomization");
triplet("p71-p-triplet-orr-blood-low", orr, "In POSEIDON participants with blood tumour mutational burden below 20 mutations per megabase, the confirmed response rate was 38.3% with tremelimumab, durvalumab and chemotherapy versus 23.8% with chemotherapy alone.", bloodLimit);
doublet("p71-p-doublet-orr-blood-low", orr, "In POSEIDON participants with blood tumour mutational burden below 20 mutations per megabase, the confirmed response rate was 39.1% with durvalumab and chemotherapy versus 23.8% with chemotherapy alone.", bloodLimit);
