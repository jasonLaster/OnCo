import type { Endpoint } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { ar, fusion } from "./salivary-gland/situations";

// NCBI PMC EFetch JATS, SHA-256 before parsing.
// PMC6863151 112fad63de168592975f4f67f7135d9de06b60f890f1a47c5013240b1732e8c6
// PMC9328029 6153eef98dd457d3b69b9fc13bba6f1f535abca3aab9b2fd31e045f49cbaa502
// PMC5913639 304efa12d3aff71af3b9d5df0e404ad89dc23cdc8f5de0b336192e1d9b5bffa3
// PMC11144979 9ac01300bd31b68ccbd6c06d2a971597ee6d0bcb7a249e3cc89bc6d6dd585526

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, claims: [], bindings: [], defeaters: [] };
}

const kidney = addition([
  { id: "p41-aspen", n: 108, description: "ASPEN participants randomised to first-line everolimus or sunitinib for metastatic non-clear-cell renal cancer." },
  { id: "p41-aspen-good", containedIn: "p41-aspen", description: "Good risk at entry by MSKCC criteria." },
  { id: "p41-aspen-intermediate", containedIn: "p41-aspen", description: "Intermediate risk at entry by MSKCC criteria." },
  { id: "p41-aspen-poor", containedIn: "p41-aspen", n: 15, description: "Poor risk at entry by MSKCC criteria." },
]);

const melanoma = addition([
  { id: "p41-mel", trial: "checkmate-204", n: 119, description: "CheckMate 204 participants treated for melanoma with active brain metastases." },
  { id: "p41-mel-asym", containedIn: "p41-mel", n: 101, description: "Asymptomatic cohort without recent systemic corticosteroids." },
  { id: "p41-mel-sym", containedIn: "p41-mel", n: 18, description: "Symptomatic cohort, including patients requiring low-dose corticosteroids." },
  { id: "p41-mel-mutant", containedIn: "p41-mel-asym", description: "Asymptomatic brain metastases with BRAF-mutant melanoma." },
  { id: "p41-mel-wild", containedIn: "p41-mel-asym", description: "Asymptomatic brain metastases with BRAF wild-type melanoma." },
  { id: "p41-mel-dex", containedIn: "p41-mel-sym", n: 12, description: "Symptomatic cohort with baseline dexamethasone use." },
  { id: "p41-mel-no-dex", containedIn: "p41-mel-sym", n: 6, description: "Symptomatic cohort without baseline dexamethasone use." },
]);

// Both salivary studies already have their overall response rate and full cohort registered.
const salivary = addition([
  { id: "p41-cab-liver-events", containedIn: "sgc-fushimi", n: 2, description: "Patients with grade 3 liver dysfunction during combined androgen blockade." },
  { id: "p41-laro-phase-one", containedIn: "sgc-le", n: 3, trial: "sgc-laro-phase-one", description: "Salivary gland cancer participants in the adult phase I larotrectinib study." },
  { id: "p41-laro-progressed", containedIn: "sgc-le", n: 8, description: "Patients with progression at the pooled larotrectinib cutoff." },
  { id: "p41-laro-secretory", containedIn: "sgc-le", n: 13, description: "Locally diagnosed secretory carcinoma in the pooled larotrectinib studies." },
  { id: "p41-laro-other", containedIn: "sgc-le", n: 11, description: "Non-secretory salivary gland tumours in the pooled larotrectinib studies." },
]);

const additions: Record<string, SliceAddition> = {
  "rcc-treatment": kidney,
  "melanoma-io": melanoma,
  "salivary-gland": salivary,
};

export function registerPool41([name, slice]: readonly [string, { [K in keyof SliceAddition]: readonly unknown[] }]) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

function report(slice: SliceAddition, study: string, situation: Situation, intervention: string[], comparator: string[] = []) {
  return (key: string, endpoint: Endpoint, statement: string, limit: string, notes: string[] = []) => {
    const id = "p41-" + study + "-" + key;
    const single = comparator.length === 0;
    const safety = endpoint === "adverse-event" || endpoint === "treatment-discontinuation";
    const inference = single ? "single-arm" : safety ? "rate-description"
      : notes.includes("subgroup") ? "randomized-subgroup" : "randomized-comparison";
    slice.bindings.push({
      result: id, population: situation, endpoint, intervention, comparator, comparatorKind: single ? "none" : "active",
    });
    slice.claims.push({
      id, statement, situation, intervention, comparator, outcome: { endpoint },
      kind: safety ? "safety" : single ? "rate" : "effect",
      evidence: [{ result: id, direction: "supports", inference,
        applicability: Object.fromEntries(notes.map(note => [note, limit])) }],
    });
    slice.defeaters.push({
      id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "There was no control group. " + limit : limit,
    });
  };
}

const aspen = report(kidney, "aspen", {
  cancer: "rcc", rccHistology: ["non-clear-cell"], phase: ["metastatic-first-line"],
}, ["everolimus"], ["sunitinib"]);
const brain: Situation = { cancer: "melanoma", clinicalStage: ["IV"], cnsMetastasisStatus: ["active-untreated"] };
const asym = report(melanoma, "asym", brain, ["nivolumab", "ipilimumab"]);
const sym = report(melanoma, "sym", brain, ["nivolumab", "ipilimumab"]);
const cab = report(salivary, "cab", ar, ["leuprolide", "bicalutamide"]);
const laro = report(salivary, "laro", { cancer: fusion.cancer, salivaryNtrk: fusion.salivaryNtrk }, ["larotrectinib"]);

aspen("pfs", "progression-free-survival",
  "The hazard ratio for a progression-free survival event on everolimus versus sunitinib was 1.41 (80% CI 1.03 to 1.92, p = 0.16).",
  "The result met the prespecified two-sided significance threshold of 0.20. This phase II design accepted a higher chance of a false positive.");
aspen("pfs-median", "progression-free-survival",
  "Median progression-free survival was 5.6 months with everolimus and 8.3 months with sunitinib.",
  "The authors reported 80% intervals. Funding constraints ended follow-up before the planned number of events.");
aspen("pfs-6", "progression-free-survival",
  "At 6 months, estimated progression-free survival was 40.3% with everolimus and 55% with sunitinib.",
  "These descriptive estimates share the primary analysis population. The text does not label the confidence level of the landmark intervals.");
aspen("pfs-12", "progression-free-survival",
  "At 12 months, estimated progression-free survival was 17% with everolimus and 37.7% with sunitinib.",
  "These descriptive estimates share the primary analysis population. The text does not label the confidence level of the landmark intervals.");
aspen("pfs-24", "progression-free-survival",
  "At 24 months, estimated progression-free survival was 9.3% with everolimus and 22.8% with sunitinib.",
  "These descriptive estimates share the primary analysis population. The text does not label the confidence level of the landmark intervals.");
aspen("intermediate", "progression-free-survival",
  "In the MSKCC intermediate risk group, the progression-free survival hazard ratio for everolimus versus sunitinib was 1.38.",
  "The investigators lacked power to test for an interaction. The exploratory estimate cannot establish that risk group alters the treatment effect. The interval includes no difference.", ["subgroup", "analysis", "imprecise"]);
aspen("poor", "progression-free-survival",
  "In the MSKCC poor risk group, the progression-free survival hazard ratio for everolimus versus sunitinib was 0.3.",
  "The investigators lacked power to test for an interaction. The exploratory estimate cannot establish that risk group alters the treatment effect.", ["subgroup", "analysis"]);
aspen("good", "progression-free-survival",
  "In the MSKCC good risk group, median progression-free survival was 5.7 months with everolimus and 14 months with sunitinib.",
  "The investigators lacked power to test for an interaction. The exploratory estimate cannot establish that risk group alters the treatment effect.", ["subgroup", "analysis"]);
aspen("os", "overall-survival",
  "The overall survival hazard ratio for everolimus versus sunitinib was 1.12 (95% CI 0.7 to 2.1, p = 0.60).",
  "The interval allows benefit or harm. Subsequent therapy and crossover complicate interpretation.", ["imprecise"]);
aspen("os-median", "overall-survival",
  "Median overall survival was 13.2 months with everolimus and 31.5 months with sunitinib.",
  "Half of participants were alive at database lock and the upper confidence limit for sunitinib was not reached.");
aspen("orr", "objective-response",
  "The reported radiographic response rate was 9% with everolimus and 18% with sunitinib.",
  "Only some responses were confirmed. The reported everolimus response total differs from a simple sum of the response categories, and one complete response followed surgery.");
aspen("stable", "objective-response",
  "Stable disease was the best response for 53% on everolimus and 59% on sunitinib.",
  "This response category has no minimum duration in the reported comparison and cannot establish sustained disease control.");
aspen("control", "objective-response",
  "Response or prolonged stable disease occurred in 16% on everolimus and 37% on sunitinib.",
  "The composite includes patients whose disease remained stable for at least 24 weeks without objective shrinkage.");
aspen("reduce", "adverse-event",
  "Dose reduction was reported in 16% on everolimus and 53% on sunitinib.",
  "The drugs had different dosing schedules. Dose reduction does not capture the full burden of toxicity.");
aspen("stop", "treatment-discontinuation",
  "Discontinuation for toxicity was reported in 23% on everolimus and 14% on sunitinib.",
  "Discontinuation depends on tolerability and clinical decisions, including whether a lower dose is possible.");
aspen("severe", "adverse-event",
  "Grade 3–5 serious adverse events at least possibly related to treatment were reported in 60% on everolimus and 78% on sunitinib.",
  "The protocol included events considered possibly related to the study drug. Attribution was uncertain.");
aspen("fatigue", "adverse-event",
  "Grade 3 fatigue was reported in 7% on everolimus and 4% on sunitinib.",
  "Few patients had severe fatigue. These rates exclude milder fatigue.");
aspen("anaemia", "adverse-event",
  "Grade 3 anaemia was reported in 11% on everolimus and 2% on sunitinib.",
  "The small number of events limits precision. The trial was designed to study progression.");

asym("benefit", "objective-response",
  "Investigator assessment found intracranial clinical benefit in 57.4% of patients with asymptomatic brain metastases on nivolumab plus ipilimumab.",
  "Clinical benefit included prolonged stable disease. It cannot be interpreted as a tumour shrinkage rate.");
asym("benefit-central", "objective-response",
  "Independent review found intracranial clinical benefit in 53.5% of patients with asymptomatic brain metastases on nivolumab plus ipilimumab.",
  "Central reviewers counted patients without usable scans as non-responders. This assessment overlaps with the investigator analysis.");
asym("orr", "objective-response",
  "Investigator assessment found an intracranial response in 53.5% of patients with asymptomatic brain metastases on nivolumab plus ipilimumab.",
  "Investigators knew the treatment. Independent review of the same scans offers a sensitivity analysis, not a separate trial.");
asym("pfs", "progression-free-survival",
  "In the asymptomatic cohort, median intracranial progression-free survival by investigator assessment was not reached.",
  "Investigators knew the treatment. Independent review of the same scans offers a sensitivity analysis, not a separate trial.");
asym("pfs-36", "progression-free-survival",
  "In the asymptomatic cohort, estimated intracranial progression-free survival at 36 months was 54.1% by investigator assessment.",
  "Censoring leaves fewer patients under observation at later times. The estimate concerns brain disease and death.");
asym("orr-central", "objective-response",
  "Independent review found an intracranial response in 49.5% of patients with asymptomatic brain metastases on nivolumab plus ipilimumab.",
  "Central reviewers counted patients without usable scans as non-responders. This assessment overlaps with the investigator analysis.");
asym("pfs-central", "progression-free-survival",
  "In the asymptomatic cohort, median intracranial progression-free survival by independent review was 39.3 months.",
  "Central and investigator review counted different numbers of progression events in the same patients.");
asym("pfs-36-central", "progression-free-survival",
  "In the asymptomatic cohort, estimated intracranial progression-free survival at 36 months was 52.5% by independent review.",
  "Censoring leaves fewer patients under observation at later times. The estimate concerns brain disease and death.");
asym("os", "overall-survival",
  "Estimated overall survival at 36 months was 71.9% in the asymptomatic cohort on nivolumab plus ipilimumab.",
  "Some patients received subsequent systemic therapy. Survival cannot be attributed solely to the initial combination.");
asym("os-mutant", "overall-survival",
  "For patients with asymptomatic brain metastases and BRAF-mutant melanoma, estimated overall survival at 36 months was 73%.",
  "The exploratory analysis cannot establish that BRAF status changes the benefit of the combination.", ["subgroup", "analysis"]);
asym("os-wild", "overall-survival",
  "For patients with asymptomatic brain metastases and BRAF wild-type melanoma, estimated overall survival at 36 months was 68.8%.",
  "The exploratory analysis cannot establish that BRAF status changes the benefit of the combination.", ["subgroup", "analysis"]);
asym("tox", "adverse-event",
  "Grade 3 or 4 treatment-related adverse events occurred in 55% of the asymptomatic cohort on nivolumab plus ipilimumab.",
  "Patients in the symptomatic cohort often received fewer doses. Exposure differed across cohorts.");
asym("neuro", "adverse-event",
  "Grade 3 or 4 neurological treatment-related adverse events occurred in 7% of the asymptomatic cohort on nivolumab plus ipilimumab.",
  "Investigators assigned causality. Active brain metastases can also cause neurological symptoms.");
asym("stop", "treatment-discontinuation",
  "Treatment-related adverse events led to discontinuation in 29 of 101 patients in the asymptomatic cohort.",
  "Stopping treatment depends on exposure and clinical decisions. This measure includes events of any grade.");
asym("myocarditis", "adverse-event",
  "One of 101 patients in the asymptomatic cohort died of treatment-related myocarditis.",
  "This fatal event was already reported in earlier follow-up and should only be counted once.");

sym("orr", "objective-response",
  "Investigator assessment found an intracranial response in 16.7% of patients with symptomatic brain metastases on nivolumab plus ipilimumab.",
  "The symptomatic cohort was small and allowed baseline steroids. Differences from the asymptomatic cohort could reflect prognosis.");
sym("pfs", "progression-free-survival",
  "In the symptomatic cohort, median intracranial progression-free survival by investigator assessment was 1.2 months.",
  "The symptomatic cohort was small and allowed baseline steroids. Differences from the asymptomatic cohort could reflect prognosis.");
sym("pfs-36", "progression-free-survival",
  "In the symptomatic cohort, estimated intracranial progression-free survival at 36 months was 18.9% by investigator assessment.",
  "The symptomatic cohort was small and allowed baseline steroids. Differences from the asymptomatic cohort could reflect prognosis.");
sym("orr-central", "objective-response",
  "Independent review found an intracranial response in 22.2% of patients with symptomatic brain metastases on nivolumab plus ipilimumab.",
  "Central reviewers counted patients without usable scans as non-responders. This assessment overlaps with the investigator analysis.");
sym("pfs-central", "progression-free-survival",
  "In the symptomatic cohort, median intracranial progression-free survival by independent review was 1.2 months.",
  "The symptomatic cohort was small and allowed baseline steroids. Differences from the asymptomatic cohort could reflect prognosis.");
sym("pfs-36-central", "progression-free-survival",
  "In the symptomatic cohort, estimated intracranial progression-free survival at 36 months was 28.2% by independent review.",
  "The symptomatic cohort was small and allowed baseline steroids. Differences from the asymptomatic cohort could reflect prognosis.");
sym("os", "overall-survival",
  "Estimated overall survival at 36 months was 36.6% in the symptomatic cohort on nivolumab plus ipilimumab.",
  "The symptomatic cohort was small and allowed baseline steroids. Differences from the asymptomatic cohort could reflect prognosis.");
sym("os-dex", "overall-survival",
  "Among symptomatic patients with baseline dexamethasone, estimated overall survival at 24 months was 32.4%.",
  "Steroid use was not assigned. It may reflect symptom severity, and both groups were small.", ["subgroup", "analysis"]);
sym("os-no-dex", "overall-survival",
  "Among symptomatic patients without baseline dexamethasone, estimated overall survival at 24 months was 66.7%.",
  "Steroid use was not assigned. It may reflect symptom severity, and both groups were small.", ["subgroup", "analysis"]);
sym("tox", "adverse-event",
  "Grade 3 or 4 treatment-related adverse events occurred in 67% of the symptomatic cohort on nivolumab plus ipilimumab.",
  "Patients in the symptomatic cohort often received fewer doses. Exposure differed across cohorts.");
sym("neuro", "adverse-event",
  "Grade 3 or 4 neurological treatment-related adverse events occurred in 17% of the symptomatic cohort on nivolumab plus ipilimumab.",
  "Investigators assigned causality. Active brain metastases can also cause neurological symptoms.");
sym("stop", "treatment-discontinuation",
  "Treatment-related adverse events led to discontinuation in 3 of 18 patients in the symptomatic cohort.",
  "Stopping treatment depends on exposure and clinical decisions. This measure includes events of any grade.");

cab("cr", "complete-response",
  "Complete response occurred in 11.1% on leuprorelin and bicalutamide.",
  "Most participants had salivary duct carcinoma. The estimate may differ in other histologies.");
cab("pr", "objective-response",
  "Partial response occurred in 30.6% on combined androgen blockade.",
  "A partial response measures shrinkage and does not establish how long control lasts.");
cab("sd", "objective-response",
  "Stable disease was the best response in 44.4% on combined androgen blockade.",
  "This category includes patients with shorter periods of stability than the clinical benefit endpoint required.");
cab("pd", "clinical-progression",
  "Progression was the best recorded outcome for 13.9% on combined androgen blockade.",
  "This counts progression as the best response. Patients who initially responded could still progress later.");
cab("benefit", "objective-response",
  "Clinical benefit was reported in 75% on combined androgen blockade, including prolonged stable disease.",
  "Disease stability can reflect tumour biology. This broader measure includes patients without objective shrinkage.");
cab("pfs", "progression-free-survival",
  "Median progression-free survival from the start of combined androgen blockade was 8.8 months.",
  "Prior systemic treatment varied. This estimate cannot isolate outcomes for patients receiving their first treatment.");
cab("os", "overall-survival",
  "Median overall survival from the start of combined androgen blockade was 30.5 months.",
  "The upper confidence limit was not reached and treatment after progression was unspecified.");
cab("leukocytosis", "adverse-event",
  "Grade 3 leukocytosis occurred in 1 of 36 patients on combined androgen blockade.",
  "The table shows severity without attributing this blood count change to a specific drug.");
cab("platelets", "adverse-event",
  "Grade 3 platelet count decrease occurred in 1 of 36 patients on combined androgen blockade.",
  "The study provides little information about bleeding risk from this platelet count change.");
cab("liver", "adverse-event",
  "Grade 3 liver enzyme elevation occurred in 2 of 36 patients on combined androgen blockade.",
  "The authors attributed one case to bicalutamide and another to progression of liver metastases.");
cab("creatinine", "adverse-event",
  "Grade 3 creatinine elevation occurred in 2 of 36 patients on combined androgen blockade.",
  "The affected patients had renal failure and raised creatinine before starting treatment.");
cab("infection", "adverse-event",
  "Grade 3 device-related infection occurred in 1 of 36 patients on combined androgen blockade.",
  "This device complication cannot be attributed to androgen blockade from the table alone.");
cab("leuprorelin-stop", "treatment-discontinuation",
  "Adverse events led to discontinuation of leuprorelin in one of 36 patients.",
  "The report counts discontinuations separately for each drug. It does not establish how many distinct patients stopped either agent.");
cab("bicalutamide-stop", "treatment-discontinuation",
  "Adverse events led to discontinuation of bicalutamide in one of 36 patients.",
  "The report counts discontinuations separately for each drug. It does not establish how many distinct patients stopped either agent.");
cab("liver-attribution", "adverse-event",
  "Of the two grade 3 liver abnormalities, the investigators attributed one to bicalutamide.",
  "This describes attribution among affected patients only. The other episode was attributed to progression of liver metastases.", ["subgroup"]);

laro("cr", "complete-response",
  "Complete response was reported in 3 of 24 patients on larotrectinib.",
  "The pooled studies included different salivary histologies. Few complete responses were observed.");
laro("pr", "objective-response",
  "Partial response was reported in 19 of 24 patients on larotrectinib.",
  "One partial response was still awaiting confirmation at the cutoff.");
laro("pd", "clinical-progression",
  "Progressive disease as best response was reported in 2 of 24 patients on larotrectinib.",
  "This counts progression as best response and excludes progression after initial tumour shrinkage.");
laro("secretory", "objective-response",
  "Among 13 patients with secretory carcinoma, the response rate on larotrectinib was 85%.",
  "Histology was determined locally. These small groups cannot establish that response differs by tumour type.", ["subgroup"]);
laro("other", "objective-response",
  "Among 11 patients with non-secretory salivary gland tumours, the response rate on larotrectinib was 100%.",
  "Histology was determined locally. These small groups cannot establish that response differs by tumour type.", ["subgroup"]);
laro("pfs-median", "progression-free-survival",
  "Median progression-free survival was not reached after median follow-up of 30.9 months on the larotrectinib studies.",
  "The median was still unknown at the cutoff. Follow-up was incomplete and some patients remained on treatment.");
laro("pfs-12", "progression-free-survival",
  "Estimated progression-free survival at 12 months was 87% in the larotrectinib cohort.",
  "These are Kaplan–Meier estimates from a small pooled group. Censoring reduces the information at later time points.");
laro("pfs-24", "progression-free-survival",
  "Estimated progression-free survival at 24 months was 78% in the larotrectinib cohort.",
  "These are Kaplan–Meier estimates from a small pooled group. Censoring reduces the information at later time points.");
laro("pfs-36", "progression-free-survival",
  "Estimated progression-free survival at 36 months was 66% in the larotrectinib cohort.",
  "These are Kaplan–Meier estimates from a small pooled group. Censoring reduces the information at later time points.");
laro("os-median", "overall-survival",
  "Median overall survival was not reached after median follow-up of 31.9 months on the larotrectinib studies.",
  "The median was still unknown at the cutoff. Follow-up was incomplete and some patients remained on treatment.");
laro("os-12", "overall-survival",
  "Estimated overall survival at 12 months was 96% in the larotrectinib cohort.",
  "Treatment could continue after progression. Subsequent care could also affect survival.");
laro("os-24", "overall-survival",
  "Estimated overall survival at 24 months was 91% in the larotrectinib cohort.",
  "Treatment could continue after progression. Subsequent care could also affect survival.");
laro("os-36", "overall-survival",
  "Estimated overall survival at 36 months was 91% in the larotrectinib cohort.",
  "Treatment could continue after progression. Subsequent care could also affect survival.");
laro("severe", "adverse-event",
  "Grade 3 or 4 treatment-related events affected 25% of patients on larotrectinib.",
  "These events were judged related to treatment. The small cohort gives limited information about rare severe harms.");
laro("alt", "adverse-event",
  "Grade 3 or 4 elevations of alanine aminotransferase related to larotrectinib occurred in 13%.",
  "This laboratory abnormality is included in the severe toxicity total. It does not measure clinical liver failure.");
laro("fatal", "adverse-event",
  "No patients had a grade 5 adverse event on the larotrectinib studies.",
  "A small cohort can miss rare fatal complications.");
laro("reduce", "adverse-event",
  "Adverse events led to dose reductions in 7 of 24 patients receiving larotrectinib.",
  "Dose changes reflect clinician decisions as well as toxicity severity.");
laro("stop", "treatment-discontinuation",
  "No patients discontinued larotrectinib because of adverse events.",
  "Patients could require dose reductions even when treatment continued.");
laro("escalation", "treatment-received",
  "One of the three patients with salivary gland cancer in the adult phase I trial started larotrectinib at 150 mg twice daily.",
  "This was a dose-escalation exception. Pooled outcomes cannot establish the efficacy or safety of that dose separately.", ["subgroup"]);
laro("beyond", "treatment-received",
  "Five of eight patients with progression continued larotrectinib beyond progression.",
  "Clinicians could select patients who still appeared to benefit. The count cannot show whether continuing treatment improved survival.", ["subgroup"]);
