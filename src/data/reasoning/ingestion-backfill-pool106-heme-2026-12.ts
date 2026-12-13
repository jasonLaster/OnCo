import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { relapsed } from "./cll-treatment/situations";
import { relapsed as adult } from "./all-treatment/situations";
import { relapse } from "./myeloma-treatment/situations";
import { cilta } from "./myeloma-treatment/bindings";

// SHA-256 of the NCBI PMC efetch JATS responses (author manuscripts).
// PMC4862586 1190882911894dbe60ec9c990290f2ea68f29f409bf38d6d55702781eda286c0
// PMC7101242 df60849103d7a1615140ed11dcde6243b88d1942f51b82e08b938781bcf06c2b
// PMC11773457 e16ba3b86447a8b17fcef439ab30e95950e6eafc1dd9f0efc6ca8776c05cb012
// PMC11249607 81d35896dda35fe6336b310863e96305f4335b965be4d7fab55d8151cdaf2825

const additions: Record<string, SliceAddition> = {};

export function appendPool106(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}

const limits = {
  aca: "One patient stopped before response assessment. The overall rate includes partial responses with lymphocytosis.",
  small: "This small subgroup cannot show whether these patients respond differently from other patients.",
  nodes: "Lymph nodes can shrink while the blood lymphocyte count rises. Neither measure alone establishes remission.",
  early: "Few patients had progressed or died by this early analysis. It cannot establish long-term disease control.",
  stop: "The authors give the main reason for stopping. An event leading to discontinuation need not have been caused by acalabrutinib.",
  acaSafety: "The table lists common events regardless of cause and pools several doses. It cannot exclude rarer harms.",
  withdraw: "These patients enrolled before infusion. Events preventing treatment cannot be attributed to the infused cells.",
  nk: "This early cohort overlaps the later report of the same trial. Conditioning chemotherapy may have contributed to response.",
  nkSub: "Each diagnosis was represented by very few patients. A lymphoma response in Richter transformation could coexist with persistent CLL.",
  later: "Subsequent treatment could start after the first assessment. The duration of benefit from CAR-NK cells alone is unknown.",
  nkSafety: "The table covers events through day 40 regardless of cause. Conditioning chemotherapy may account for blood count changes.",
  conflict: "The table records a severe event despite the narrative reporting no severe nonhaematologic toxicity. Attribution is uncertain.",
  kinetics: "Expansion and persistence measure whether cells can be detected. They do not establish clinical response or longer survival.",
  uc: "PALL and CALM pooled children and adults treated at different doses. Cell expansion and remission do not establish a survival benefit.",
  response: "These outcomes depend on response or a subsequent transplant. The selected group cannot represent everyone who received UCART19.",
  conditioning: "Clinicians omitted alemtuzumab for patients at high risk of viral infection. The groups differed before treatment.",
  survival: "Follow-up was limited and some responders subsequently had transplants. The study cannot isolate the effect of UCART19 on survival.",
  repeat: "Only selected adults received another infusion. Subsequent transplants complicate interpretation of remission duration.",
  ucSafety: "Both lymphodepletion and UCART19 can contribute to toxicity. The authors also describe serious infections after transplant.",
  crs: "This analysis includes only patients who developed cytokine release syndrome. Treatments for the syndrome could overlap.",
  apheresis: "Some patients never received the infusion. The experience from cell collection differs from the outcomes among treated patients.",
  bridge: "Bridging therapy preceded cilta-cel. The study reassessed disease before conditioning and cannot attribute these changes to cilta-cel.",
  infused: "The FDA assessed patients who received the infusion. Its response benchmark was a prespecified threshold. Survival was not assessed for efficacy.",
  dor: "Duration is conditional on response. The study cannot determine whether response translates into longer survival.",
  assay: "Failures of calibration or clone identification limited interpretation. The FDA did not use these data to establish response depth.",
  mmSafety: "The cohort received both lymphodepletion and cilta-cel. Prior treatment and advanced myeloma also affect the risk of complications.",
  fatal: "Several causes could contribute to one death. The review distinguishes fatal adverse reactions from all deaths due to infection.",
  grading: "Grading changed during the study and the FDA reassessed events. Related neurologic diagnoses can overlap.",
  parkinsonism: "This small series includes a patient from another study. It cannot estimate the risk among all CARTITUDE-1 recipients.",
  table: "The FDA table reports maximum grade for common reactions. Some terms combine diagnoses and the categories can overlap.",
};

const deletion: Situation = { ...relapsed, cllTp53Status: ["del17p-or-tp53-mutated"] };
const cll: Situation = { cancer: "cll" };
const lym: Situation = { cancer: "non-hodgkin-lymphoma" };
const mixed: Situation[] = [{ cancer: "dlbcl" }, lym, cll];
const ball: Situation = { cancer: "all-leukemia", allLineage: ["b-cell"], allSetting: ["relapsed-refractory"] };
const myeloma: Situation = {
  ...relapse, priorMyelomaLines: ["three", "four", "five-or-more"],
  myelomaExposure: ["triple-class", "triple-class-refractory"], performanceStatus: ["0-1"],
};

function study(name: string, cohorts: SliceAddition["cohorts"], population: Situation | Situation[],
  intervention: ResultBindingInput["intervention"], regimen: string) {
  const slice: SliceAddition = { cohorts, claims: [], bindings: [], defeaters: [] };
  additions[name] = slice;
  const treatment = { intervention, comparator: [], regimen };
  return (id: string, endpoint: Endpoint, statement: string, limit: keyof typeof limits,
    subgroup = false, people = population) => {
    const note = limits[limit];
    const applicability: Record<string, string> = {};
    if (subgroup) applicability.subgroup = note;
    if (Array.isArray(people)) applicability.cancer = "This report pools CLL and several lymphomas. The result cannot be assigned to a single diagnosis.";
    slice.bindings.push({ result: id, population: people, endpoint, ...treatment, comparatorKind: "none" });
    slice.claims.push({
      id, situation: Array.isArray(people) ? people[0] : people, ...treatment, statement, outcome: { endpoint },
      kind: endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety" : "rate",
      evidence: [{ result: id, direction: "supports", inference: "single-arm", applicability }],
    });
    slice.defeaters.push({
      id: id + "-no-control", target: { claim: id }, basis: { result: id },
      kind: "undercutting", status: "open", statement: "There was no concurrent control group. " + note,
    });
  };
}

// PMID 26641137
const aca = study("cll-treatment", [
  { id: "p106-aca-treated", description: "People with relapsed CLL who received acalabrutinib", n: 61, trial: "nct02029443" },
  { id: "p106-aca-evaluable", description: "Patients evaluable for response to acalabrutinib", n: 60, trial: "nct02029443", containedIn: "p106-aca-treated" },
  { id: "p106-aca-del", description: "Patients with relapsed CLL and deletion of chromosome 17p", n: 18, trial: "nct02029443", containedIn: "p106-aca-treated" },
  { id: "p106-aca-prior", description: "Patients previously treated with idelalisib", n: 4, trial: "nct02029443", containedIn: "p106-aca-treated" },
  { id: "p106-aca-symptoms", description: "Patients with B symptoms at baseline", n: 16, trial: "nct02029443", containedIn: "p106-aca-treated" },
  { id: "p106-aca-nodal", description: "Acalabrutinib recipients assessed for reduction in lymphadenopathy", n: 60, containedIn: "p106-aca-treated", overlapsWith: ["p106-aca-evaluable"], trial: "nct02029443" },
], relapsed, ["acalabrutinib"], "Acalabrutinib for relapsed CLL");

aca("p106-aca-orr", "objective-response",
  "In relapsed CLL, the best response rate with acalabrutinib was 95% when partial responses with lymphocytosis were included.", "aca", true);
aca("p106-aca-pr", "objective-response",
  "With acalabrutinib for relapsed CLL, the reported rate of partial response without lymphocytosis was 85%.", "aca", true);
aca("p106-aca-prl", "objective-response",
  "With acalabrutinib for relapsed CLL, the reported rate of partial response with lymphocytosis was 10%.", "aca", true);
aca("p106-aca-sd", "objective-response",
  "With acalabrutinib for relapsed CLL, the reported rate of stable disease was 5%.", "aca", true);
aca("p106-aca-del-orr", "objective-response",
  "Among 18 patients with del(17p), the rate of overall response with acalabrutinib was 100%.", "small", true, deletion);
aca("p106-aca-del-pr", "objective-response",
  "Among 18 patients with del(17p), the rate of partial response without lymphocytosis with acalabrutinib was 89%.", "small", true, deletion);
aca("p106-aca-del-prl", "objective-response",
  "Among 18 patients with del(17p), the rate of partial response with lymphocytosis with acalabrutinib was 11%.", "small", true, deletion);
aca("p106-aca-prior-orr", "objective-response",
  "Among 4 patients previously treated with idelalisib, the rate of overall response with acalabrutinib was 100%.", "small", true);
aca("p106-aca-prior-pr", "objective-response",
  "Among 4 patients previously treated with idelalisib, the rate of partial response without lymphocytosis with acalabrutinib was 75%.", "small", true);
aca("p106-aca-prior-prl", "objective-response",
  "Among 4 patients previously treated with idelalisib, the rate of partial response with lymphocytosis with acalabrutinib was 25%.", "small", true);
aca("p106-aca-nodes", "objective-response",
  "Lymph nodes shrank in 59 of 60 assessed patients receiving acalabrutinib.", "nodes", true);
aca("p106-aca-lymphocytosis", "adverse-event",
  "The investigators reported treatment-related lymphocytosis in 37 of 61 patients receiving acalabrutinib.", "nodes");
aca("p106-aca-symptoms-4", "persistent-symptoms",
  "Among the 16 patients with B symptoms at baseline, symptoms resolved in 88% by cycle 4 on acalabrutinib.", "small", true);
aca("p106-aca-symptoms-9", "persistent-symptoms",
  "Among the 16 patients with B symptoms at baseline, symptoms resolved in 100% by cycle 9 on acalabrutinib.", "small", true);
aca("p106-aca-events", "progression-free-survival",
  "The acalabrutinib study recorded a death from pneumonia at 13 months and progression at 16 months.", "early");
aca("p106-aca-progression", "clinical-progression",
  "One patient with relapsed CLL progressed on acalabrutinib. The investigators reported no Richter transformation in the study.", "early", true);
aca("p106-aca-continued", "treatment-received",
  "At a median follow-up of 14.3 months, 53 of 61 patients remained on acalabrutinib.", "early");
aca("p106-aca-stop-decision", "treatment-discontinuation",
  "In the acalabrutinib study, 2 of 61 patients stopped treatment because of a decision by the investigator or patient.", "stop");
aca("p106-aca-stop-anemia", "treatment-discontinuation",
  "In the acalabrutinib study, 1 of 61 patients stopped treatment because of autoimmune haemolytic anaemia requiring more treatment.", "stop");
aca("p106-aca-stop-pneumonia", "treatment-discontinuation",
  "In the acalabrutinib study, 1 of 61 patients stopped treatment because of fatal pneumonia.", "stop");
aca("p106-aca-stop-diarrhoea", "treatment-discontinuation",
  "In the acalabrutinib study, 1 of 61 patients stopped treatment because of diarrhoea.", "stop");
aca("p106-aca-stop-gastritis", "treatment-discontinuation",
  "In the acalabrutinib study, 1 of 61 patients stopped treatment because of gastritis.", "stop");
aca("p106-aca-stop-dyspnoea", "treatment-discontinuation",
  "In the acalabrutinib study, 1 of 61 patients stopped treatment because of shortness of breath.", "stop");
aca("p106-aca-stop-progression", "treatment-discontinuation",
  "In the acalabrutinib study, 1 of 61 patients stopped treatment because of CLL progression.", "stop");
aca("p106-aca-fatal-pneumonia", "adverse-event",
  "One patient had fatal pneumonia during the acalabrutinib study.", "acaSafety");
aca("p106-aca-headache-any", "adverse-event",
  "In the acalabrutinib study, 26 patients (43%) had headache of any grade.", "acaSafety");
aca("p106-aca-headache-severe", "adverse-event",
  "In the acalabrutinib study, 0 patients (0%) had headache of grade 3 or 4.", "acaSafety");
aca("p106-aca-diarrhea-any", "adverse-event",
  "In the acalabrutinib study, 24 patients (39%) had diarrhea of any grade.", "acaSafety");
aca("p106-aca-diarrhea-severe", "adverse-event",
  "In the acalabrutinib study, 1 patient (2%) had diarrhea of grade 3 or 4.", "acaSafety");
aca("p106-aca-increased-weight-any", "adverse-event",
  "In the acalabrutinib study, 16 patients (26%) had increased weight of any grade.", "acaSafety");
aca("p106-aca-increased-weight-severe", "adverse-event",
  "In the acalabrutinib study, 1 patient (2%) had increased weight of grade 3 or 4.", "acaSafety");
aca("p106-aca-pyrexia-any", "adverse-event",
  "In the acalabrutinib study, 14 patients (23%) had pyrexia of any grade.", "acaSafety");
aca("p106-aca-pyrexia-severe", "adverse-event",
  "In the acalabrutinib study, 2 patients (3%) had pyrexia of grade 3 or 4.", "acaSafety");
aca("p106-aca-upper-respiratory-tract-infection-any", "adverse-event",
  "In the acalabrutinib study, 14 patients (23%) had upper respiratory tract infection of any grade.", "acaSafety");
aca("p106-aca-upper-respiratory-tract-infection-severe", "adverse-event",
  "In the acalabrutinib study, 0 patients (0%) had upper respiratory tract infection of grade 3 or 4.", "acaSafety");
aca("p106-aca-fatigue-any", "adverse-event",
  "In the acalabrutinib study, 13 patients (21%) had fatigue of any grade.", "acaSafety");
aca("p106-aca-fatigue-severe", "adverse-event",
  "In the acalabrutinib study, 2 patients (3%) had fatigue of grade 3 or 4.", "acaSafety");
aca("p106-aca-peripheral-edema-any", "adverse-event",
  "In the acalabrutinib study, 13 patients (21%) had peripheral edema of any grade.", "acaSafety");
aca("p106-aca-peripheral-edema-severe", "adverse-event",
  "In the acalabrutinib study, 0 patients (0%) had peripheral edema of grade 3 or 4.", "acaSafety");
aca("p106-aca-hypertension-any", "adverse-event",
  "In the acalabrutinib study, 12 patients (20%) had hypertension of any grade.", "acaSafety");
aca("p106-aca-hypertension-severe", "adverse-event",
  "In the acalabrutinib study, 4 patients (7%) had hypertension of grade 3 or 4.", "acaSafety");
aca("p106-aca-nausea-any", "adverse-event",
  "In the acalabrutinib study, 12 patients (20%) had nausea of any grade.", "acaSafety");
aca("p106-aca-nausea-severe", "adverse-event",
  "In the acalabrutinib study, 0 patients (0%) had nausea of grade 3 or 4.", "acaSafety");
aca("p106-aca-contusion-any", "adverse-event",
  "In the acalabrutinib study, 11 patient (18%) had contusion of any grade.", "acaSafety");
aca("p106-aca-contusion-severe", "adverse-event",
  "In the acalabrutinib study, 0 patients (0%) had contusion of grade 3 or 4.", "acaSafety");
aca("p106-aca-arthralgia-any", "adverse-event",
  "In the acalabrutinib study, 10 patients (16%) had arthralgia of any grade.", "acaSafety");
aca("p106-aca-arthralgia-severe", "adverse-event",
  "In the acalabrutinib study, 1 patient (2%) had arthralgia of grade 3 or 4.", "acaSafety");
aca("p106-aca-petechiae-any", "adverse-event",
  "In the acalabrutinib study, 10 patients (16%) had petechiae of any grade.", "acaSafety");
aca("p106-aca-petechiae-severe", "adverse-event",
  "In the acalabrutinib study, 0 patients (0%) had petechiae of grade 3 or 4.", "acaSafety");
aca("p106-aca-decreased-weight-any", "adverse-event",
  "In the acalabrutinib study, 10 patients (16%) had decreased weight of any grade.", "acaSafety");
aca("p106-aca-decreased-weight-severe", "adverse-event",
  "In the acalabrutinib study, 0 patients (0%) had decreased weight of grade 3 or 4.", "acaSafety");

// PMID 32023374
const nk = study("dlbcl-treatment", [
  { id: "p106-nk-enrolled", description: "Enrolled patients with relapsed or refractory CLL or lymphoma", n: 15, trial: "nct03056339" },
  { id: "p106-nk-treated", description: "First recipients of cord blood CAR-NK cells for CLL or lymphoma", n: 11, trial: "nct03056339", containedIn: ["p63-nk-all","p106-nk-enrolled"] },
  { id: "p106-nk-cll", description: "CAR-NK recipients with CLL including Richter transformation", n: 5, trial: "nct03056339", containedIn: "p106-nk-treated" },
  { id: "p106-nk-lym", description: "CAR-NK recipients with non-Hodgkin lymphoma", n: 6, trial: "nct03056339", containedIn: "p106-nk-treated" },
  { id: "p106-nk-responders", description: "Responders to CAR-NK therapy", n: 8, trial: "nct03056339", containedIn: "p106-nk-treated" },
  { id: "p106-nk-later", description: "Responders who received postremission therapy", n: 5, trial: "nct03056339", containedIn: "p106-nk-responders" },
], mixed, [{ kind: "strategy", id: "cd19-car-nk" }], "Cord blood CAR-NK cells after lymphodepletion");

nk("p106-nk-withdrew", "treatment-discontinuation",
  "Of 15 enrolled patients, 4 withdrew before CAR-NK treatment.", "withdraw");
nk("p106-nk-withdraw-progression", "treatment-discontinuation",
  "In the CAR-NK study, 1 patient withdrew before treatment because of disease progression.", "withdraw");
nk("p106-nk-withdraw-gvhd", "treatment-discontinuation",
  "In the CAR-NK study, 1 patient withdrew before treatment because of graft-versus-host disease.", "withdraw");
nk("p106-nk-withdraw-absence", "treatment-discontinuation",
  "In the CAR-NK study, 1 patient withdrew because no disease was detectable before treatment.", "withdraw");
nk("p106-nk-withdraw-contamination", "treatment-discontinuation",
  "In the CAR-NK study, 1 patient withdrew before treatment because of bacterial contamination of the product.", "withdraw");
nk("p106-nk-dosed", "treatment-received",
  "Of 15 enrolled patients, 11 received CAR-NK cells.", "withdraw");
nk("p106-nk-orr", "objective-response",
  "In the initial CAR-NK cohort, 8 of 11 people with CLL or lymphoma had an objective response.", "nk");
nk("p106-nk-cr", "complete-response",
  "In the initial CAR-NK cohort, 7 of 11 people with CLL or lymphoma had a complete response.", "nk");
nk("p106-nk-cll-orr", "objective-response",
  "In the initial CAR-NK cohort, 4 of 5 patients with CLL had an objective response.", "nkSub", true, cll);
nk("p106-nk-cll-cr", "complete-response",
  "In the initial CAR-NK cohort, 3 of 5 patients with CLL had a complete response.", "nkSub", true, cll);
nk("p106-nk-lym-orr", "objective-response",
  "In the initial CAR-NK cohort, 4 of 6 patients with non-Hodgkin lymphoma had an objective response. The report describes a death after admission for progressive lymphoma.", "nkSub", true, lym);
nk("p106-nk-lym-cr", "complete-response",
  "In the initial CAR-NK cohort, 4 of 6 patients with non-Hodgkin lymphoma had a complete response.", "nkSub", true, lym);
nk("p106-nk-early", "objective-response",
  "All 8 responses in the initial CAR-NK report occurred within the first month after infusion.", "later", true);
nk("p106-nk-post", "treatment-received",
  "After responding to CAR-NK cells, 5 of 8 patients received additional therapy.", "later", true);
nk("p106-nk-post-cr", "complete-response",
  "All 5 patients who received postremission therapy after CAR-NK cells were alive in complete remission at last assessment.", "later", true);
nk("p106-nk-hlh", "adverse-event",
  "None of the initial CAR-NK recipients had symptoms of haemophagocytic lymphohistiocytosis.", "nkSafety");
nk("p106-nk-cytokine-release-syndrome-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 cytokine release syndrome.", "nkSafety");
nk("p106-nk-cytokine-release-syndrome-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 cytokine release syndrome.", "nkSafety");
nk("p106-nk-graft-versus-host-disease-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 graft-versus-host disease.", "nkSafety");
nk("p106-nk-graft-versus-host-disease-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 graft-versus-host disease.", "nkSafety");
nk("p106-nk-neurologic-event-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 neurologic event.", "nkSafety");
nk("p106-nk-neurologic-event-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 neurologic event.", "nkSafety");
nk("p106-nk-neutropenia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, 2 had grade 3 neutropenia.", "nkSafety");
nk("p106-nk-neutropenia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, 8 had grade 4 neutropenia.", "nkSafety");
nk("p106-nk-lymphopenia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 lymphopenia.", "nkSafety");
nk("p106-nk-lymphopenia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, 10 had grade 4 lymphopenia.", "nkSafety");
nk("p106-nk-thrombocytopenia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 thrombocytopenia.", "nkSafety");
nk("p106-nk-thrombocytopenia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 thrombocytopenia.", "nkSafety");
nk("p106-nk-anemia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, 2 had grade 3 anemia.", "nkSafety");
nk("p106-nk-anemia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 anemia.", "nkSafety");
nk("p106-nk-chest-pain-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 chest pain.", "nkSafety");
nk("p106-nk-chest-pain-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 chest pain.", "nkSafety");
nk("p106-nk-hypertension-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, 1 had grade 3 hypertension.", "conflict");
nk("p106-nk-hypertension-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 hypertension.", "nkSafety");
nk("p106-nk-atrial-fibrillation-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 atrial fibrillation.", "nkSafety");
nk("p106-nk-atrial-fibrillation-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 atrial fibrillation.", "nkSafety");
nk("p106-nk-tachycardia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 tachycardia.", "nkSafety");
nk("p106-nk-tachycardia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 tachycardia.", "nkSafety");
nk("p106-nk-fatigue-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 fatigue.", "nkSafety");
nk("p106-nk-fatigue-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 fatigue.", "nkSafety");
nk("p106-nk-insomnia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 insomnia.", "nkSafety");
nk("p106-nk-insomnia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 insomnia.", "nkSafety");
nk("p106-nk-bacterial-infection-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 bacterial infection.", "nkSafety");
nk("p106-nk-bacterial-infection-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 bacterial infection.", "nkSafety");
nk("p106-nk-viral-infection-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, 1 had grade 3 viral infection.", "conflict");
nk("p106-nk-viral-infection-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 viral infection.", "nkSafety");
nk("p106-nk-blurred-vision-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 blurred vision.", "nkSafety");
nk("p106-nk-blurred-vision-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 blurred vision.", "nkSafety");
nk("p106-nk-headache-or-dizziness-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 headache or dizziness.", "nkSafety");
nk("p106-nk-headache-or-dizziness-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 headache or dizziness.", "nkSafety");
nk("p106-nk-pleural-effusion-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 pleural effusion.", "nkSafety");
nk("p106-nk-pleural-effusion-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 pleural effusion.", "nkSafety");
nk("p106-nk-skin-discoloration-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 skin discoloration.", "nkSafety");
nk("p106-nk-skin-discoloration-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 skin discoloration.", "nkSafety");
nk("p106-nk-muscle-or-bone-pain-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 muscle or bone pain.", "nkSafety");
nk("p106-nk-muscle-or-bone-pain-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 muscle or bone pain.", "nkSafety");
nk("p106-nk-elevated-creatinine-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 elevated creatinine.", "nkSafety");
nk("p106-nk-elevated-creatinine-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 elevated creatinine.", "nkSafety");
nk("p106-nk-elevated-alanine-aminotransferase-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 elevated alanine aminotransferase.", "nkSafety");
nk("p106-nk-elevated-alanine-aminotransferase-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 elevated alanine aminotransferase.", "nkSafety");
nk("p106-nk-elevated-c-reactive-protein-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 elevated c-reactive protein.", "nkSafety");
nk("p106-nk-elevated-c-reactive-protein-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 elevated c-reactive protein.", "nkSafety");
nk("p106-nk-elevated-ferritin-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 elevated ferritin.", "nkSafety");
nk("p106-nk-elevated-ferritin-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 elevated ferritin.", "nkSafety");
nk("p106-nk-hyperglycemia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 hyperglycemia.", "nkSafety");
nk("p106-nk-hyperglycemia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 hyperglycemia.", "nkSafety");
nk("p106-nk-elevated-lactate-dehydrogenase-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 elevated lactate dehydrogenase.", "nkSafety");
nk("p106-nk-elevated-lactate-dehydrogenase-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 elevated lactate dehydrogenase.", "nkSafety");
nk("p106-nk-hypoalbuminemia-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 3 hypoalbuminemia.", "nkSafety");
nk("p106-nk-hypoalbuminemia-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 hypoalbuminemia.", "nkSafety");
nk("p106-nk-electrolyte-abnormality-3", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, 1 had grade 3 electrolyte abnormality.", "conflict");
nk("p106-nk-electrolyte-abnormality-4", "adverse-event",
  "Among the initial CAR-NK recipients with CLL or lymphoma, none had grade 4 electrolyte abnormality.", "nkSafety");

// PMID 33308471
const uc = study("all-treatment", [
  { id: "p106-uc-all", description: "PALL and CALM recipients of UCART19 for relapsed or refractory B-cell ALL", n: 21 },
  { id: "p106-uc-response", description: "Patients in remission after the first UCART19 infusion", n: 14, containedIn: "p106-uc-all" },
  { id: "p106-uc-adults", description: "Adults treated with UCART19 in CALM", n: 14, containedIn: "p106-uc-all" },
  { id: "p106-uc-repeat", description: "Adults given a second infusion of UCART19", n: 3, containedIn: "p106-uc-adults" },
  { id: "p106-uc-fc", description: "Patients given lymphodepletion without alemtuzumab", n: 4, containedIn: "p106-uc-all" },
  { id: "p106-uc-fca", description: "Patients given lymphodepletion including alemtuzumab", n: 17, containedIn: "p106-uc-all" },
  { id: "p106-uc-crs", description: "Patients with cytokine release syndrome after UCART19", n: 19, containedIn: "p106-uc-all" },
  { id: "p106-uc-sct", description: "UCART19 recipients who proceeded to transplant", n: 12, containedIn: "p106-uc-all" },
], ball, [{ kind: "strategy", id: "ucart19" }], "UCART19 in PALL and CALM");

uc("p106-uc-orr", "complete-response",
  "In PALL and CALM, 14 of 21 patients reached complete remission with or without full blood count recovery after UCART19.", "uc");
uc("p106-uc-mrd", "mrd-negativity",
  "Among patients who responded to UCART19, 71% had no measurable residual disease at the reported threshold.", "response", true);
uc("p106-uc-dor", "objective-response",
  "Among responders to UCART19, median response duration was 4.1 months with median follow-up of 7.1 months.", "response", true);
uc("p106-uc-transplant", "treatment-received",
  "After the first UCART19 infusion, 10 of the 14 responders went on to an allogeneic transplant.", "response", true);
uc("p106-uc-fca-response", "objective-response",
  "Of 17 patients who received alemtuzumab before UCART19, 14 responded.", "conditioning", true);
uc("p106-uc-fca-expansion", "objective-response",
  "UCART19 cells expanded in 15 of 17 patients who received alemtuzumab.", "kinetics", true);
uc("p106-uc-fc-expansion", "objective-response",
  "The four patients given lymphodepletion without alemtuzumab had no detectable UCART19 expansion.", "conditioning", true);
uc("p106-uc-persistence", "objective-response",
  "In PALL and CALM, UCART19 cells persisted beyond day 42 in 3 patients.", "kinetics");
uc("p106-uc-persistence-28", "objective-response",
  "The UCART19 report describes cell persistence beyond 28 days in 14% of patients.", "kinetics");
uc("p106-uc-rfs", "recurrence-free-survival",
  "The estimated 6-month relapse-free survival rate among UCART19 responders was 33%.", "survival", true);
uc("p106-uc-os", "overall-survival",
  "The estimated 6-month overall survival rate in PALL and CALM was 55%.", "survival");
uc("p106-uc-relapse", "recurrence-free-survival",
  "By the later cutoff, 10 of the 14 initial UCART19 responders had relapsed or died.", "survival", true);
uc("p106-uc-redose", "treatment-received",
  "In CALM, 3 adults received a second UCART19 infusion.", "repeat", true, adult);
uc("p106-uc-repeat-cr", "complete-response",
  "Of 3 adults treated again with UCART19, 2 reached remission and had a transplant. Their remissions lasted 10 and 2 months. The other patient progressed with central nervous system involvement.", "repeat", true, adult);
uc("p106-uc-repeat-mrd", "mrd-negativity",
  "After a second UCART19 infusion, 2 of 3 adults reached molecular remission.", "repeat", true, adult);
uc("p106-uc-alive", "overall-survival",
  "At the cutoff, 5 patients (24%) were alive in the pooled UCART19 studies.", "survival");
uc("p106-uc-death-progression", "overall-survival",
  "In PALL and CALM, 10 patients died from progressive disease.", "survival");
uc("p106-uc-death-infection", "adverse-event",
  "In PALL and CALM, 5 patients died from infection.", "survival");
uc("p106-uc-post-infection", "adverse-event",
  "In the pooled UCART19 report, 3 infection-related deaths occurred after transplant.", "survival");
uc("p106-uc-sct-aplasia", "treatment-received",
  "Among 12 transplant recipients after UCART19, 2 underwent transplant for bone marrow aplasia.", "response", true);
uc("p106-uc-sct-consolidation", "treatment-received",
  "Among 12 transplant recipients after UCART19, 10 underwent transplant for consolidation of remission.", "response", true);
uc("p106-uc-sct-second", "treatment-received",
  "Among 12 transplant recipients after UCART19, 2 had a second transplant.", "response", true);
uc("p106-uc-crs-high", "adverse-event",
  "In PALL and CALM, 3 patients (14%) had grade 3 or higher cytokine release syndrome.", "ucSafety");
uc("p106-uc-viral", "adverse-event",
  "In PALL and CALM, 5 patients (24%) had grade 3 or higher viral infections.", "ucSafety");
uc("p106-uc-fatal", "adverse-event",
  "The CALM investigators attributed 2 deaths to UCART19 and counted both as dose-limiting toxicities.", "ucSafety", true, adult);
uc("p106-uc-sepsis", "adverse-event",
  "In CALM, one patient died of neutropenic sepsis on day 15 after UCART19. Grade 4 cytokine release syndrome contributed.", "ucSafety", true, adult);
uc("p106-uc-haemorrhage", "adverse-event",
  "The other fatal dose-limiting toxicity in CALM involved pulmonary haemorrhage after transplant with infection and grade 4 cytopenia.", "ucSafety", true, adult);
uc("p106-uc-crs-toci", "adverse-event",
  "Of 19 patients with cytokine release syndrome after UCART19, 8 received tocilizumab.", "crs", true);
uc("p106-uc-crs-steroids", "adverse-event",
  "Of 19 patients with cytokine release syndrome after UCART19, 3 received steroids in addition to tocilizumab.", "crs", true);
uc("p106-uc-crs-icu", "adverse-event",
  "Of 19 patients with cytokine release syndrome after UCART19, 7 received intensive care.", "crs", true);
uc("p106-uc-crs-support", "adverse-event",
  "Of 19 patients with cytokine release syndrome after UCART19, 3 received inotropic support.", "crs", true);
uc("p106-uc-crs-onset", "adverse-event",
  "After UCART19, median time to onset of cytokine release syndrome was 8 days.", "crs", true);
uc("p106-uc-crs-duration", "adverse-event",
  "After UCART19, median duration of cytokine release syndrome was 6 days.", "crs", true);
uc("p106-uc-cytokine-release-syndrome-0", "adverse-event",
  "In PALL and CALM, 19 patients had cytokine release syndrome of any grade.", "ucSafety");
uc("p106-uc-cytokine-release-syndrome-3", "adverse-event",
  "In PALL and CALM, 2 patients had cytokine release syndrome of grade 3.", "ucSafety");
uc("p106-uc-cytokine-release-syndrome-4", "adverse-event",
  "In PALL and CALM, 1 patient had cytokine release syndrome of grade 4.", "ucSafety");
uc("p106-uc-cytokine-release-syndrome-5", "adverse-event",
  "In PALL and CALM, no patients had cytokine release syndrome of grade 5.", "ucSafety");
uc("p106-uc-neurotoxicity-0", "adverse-event",
  "In PALL and CALM, 8 patients had neurotoxicity of any grade.", "ucSafety");
uc("p106-uc-neurotoxicity-3", "adverse-event",
  "In PALL and CALM, no patients had neurotoxicity of grade 3.", "ucSafety");
uc("p106-uc-neurotoxicity-4", "adverse-event",
  "In PALL and CALM, no patients had neurotoxicity of grade 4.", "ucSafety");
uc("p106-uc-neurotoxicity-5", "adverse-event",
  "In PALL and CALM, no patients had neurotoxicity of grade 5.", "ucSafety");
uc("p106-uc-acute-cutaneous-graft-versus-host-disease-0", "adverse-event",
  "In PALL and CALM, 2 patients had acute cutaneous graft-versus-host disease of any grade.", "ucSafety");
uc("p106-uc-acute-cutaneous-graft-versus-host-disease-3", "adverse-event",
  "In PALL and CALM, no patients had acute cutaneous graft-versus-host disease of grade 3.", "ucSafety");
uc("p106-uc-acute-cutaneous-graft-versus-host-disease-4", "adverse-event",
  "In PALL and CALM, no patients had acute cutaneous graft-versus-host disease of grade 4.", "ucSafety");
uc("p106-uc-acute-cutaneous-graft-versus-host-disease-5", "adverse-event",
  "In PALL and CALM, no patients had acute cutaneous graft-versus-host disease of grade 5.", "ucSafety");
uc("p106-uc-infection-0", "adverse-event",
  "In PALL and CALM, 13 patients had infection of any grade.", "ucSafety");
uc("p106-uc-infection-3", "adverse-event",
  "In PALL and CALM, 4 patients had infection of grade 3.", "ucSafety");
uc("p106-uc-infection-4", "adverse-event",
  "In PALL and CALM, 2 patients had infection of grade 4.", "ucSafety");
uc("p106-uc-infection-5", "adverse-event",
  "In PALL and CALM, 2 patients had infection of grade 5.", "ucSafety");
uc("p106-uc-prolonged-cytopenia-0", "adverse-event",
  "In PALL and CALM, 6 patients had prolonged cytopenia of any grade.", "ucSafety");
uc("p106-uc-prolonged-cytopenia-3", "adverse-event",
  "In PALL and CALM, no patients had prolonged cytopenia of grade 3.", "ucSafety");
uc("p106-uc-prolonged-cytopenia-4", "adverse-event",
  "In PALL and CALM, 6 patients had prolonged cytopenia of grade 4.", "ucSafety");
uc("p106-uc-prolonged-cytopenia-5", "adverse-event",
  "In PALL and CALM, no patients had prolonged cytopenia of grade 5.", "ucSafety");
uc("p106-uc-b-cell-aplasia-0", "adverse-event",
  "In PALL and CALM, 2 patients had B-cell aplasia of any grade.", "ucSafety");
uc("p106-uc-b-cell-aplasia-3", "adverse-event",
  "In PALL and CALM, no patients had B-cell aplasia of grade 3.", "ucSafety");
uc("p106-uc-b-cell-aplasia-4", "adverse-event",
  "In PALL and CALM, no patients had B-cell aplasia of grade 4.", "ucSafety");
uc("p106-uc-b-cell-aplasia-5", "adverse-event",
  "In PALL and CALM, no patients had B-cell aplasia of grade 5.", "ucSafety");
uc("p106-uc-tumour-lysis-syndrome-0", "adverse-event",
  "In PALL and CALM, 2 patients had tumour lysis syndrome of any grade.", "ucSafety");
uc("p106-uc-tumour-lysis-syndrome-3", "adverse-event",
  "In PALL and CALM, 2 patients had tumour lysis syndrome of grade 3.", "ucSafety");
uc("p106-uc-tumour-lysis-syndrome-4", "adverse-event",
  "In PALL and CALM, no patients had tumour lysis syndrome of grade 4.", "ucSafety");
uc("p106-uc-tumour-lysis-syndrome-5", "adverse-event",
  "In PALL and CALM, no patients had tumour lysis syndrome of grade 5.", "ucSafety");

// PMID 38713595
const mm = study("myeloma-treatment", [
  { id: "p106-mm-apheresis", description: "CARTITUDE-1 participants who underwent leukapheresis", n: 113, trial: "cartitude-1" },
  { id: "p106-mm-infused", description: "CARTITUDE-1 recipients of cilta-cel for relapsed or refractory myeloma", n: 97, trial: "cartitude-1", containedIn: "p106-mm-apheresis" },
  { id: "p106-mm-bridge-group", description: "CARTITUDE-1 patients given bridging therapy", n: 73, trial: "cartitude-1", containedIn: "p106-mm-infused" },
  { id: "p106-mm-decrease", description: "Patients whose tumour burden fell after bridging therapy", n: 33, trial: "cartitude-1", containedIn: "p106-mm-bridge-group" },
  { id: "p106-mm-response", description: "Responders to cilta-cel in CARTITUDE-1", n: 95, trial: "cartitude-1", containedIn: "p106-mm-infused" },
  { id: "p106-mm-scr-group", description: "Patients with a stringent complete response in CARTITUDE-1", n: 76, trial: "cartitude-1", containedIn: "p106-mm-response" },
  { id: "p106-mm-nt", description: "CARTITUDE-1 patients with neurologic toxicity", n: 25, trial: "cartitude-1", containedIn: "p106-mm-infused" },
  { id: "p106-mm-ongoing", description: "CARTITUDE-1 patients with unresolved neurologic toxicity", n: 10, trial: "cartitude-1", containedIn: "p106-mm-nt" },
  { id: "p106-mm-icans-group", description: "CARTITUDE-1 patients with ICANS", n: 22, trial: "cartitude-1", containedIn: "p106-mm-nt" },
  { id: "p106-mm-parkinsonism", description: "Patients with parkinsonism across two cilta-cel studies", n: 6, overlapsWith: ["p106-mm-nt"] },
  { id: "p106-mm-neuropathy", description: "CARTITUDE-1 patients with peripheral neuropathy", n: 6, trial: "cartitude-1", containedIn: "p106-mm-nt" },
  { id: "p106-mm-organ-group", description: "CARTITUDE-1 patients with organ toxicity associated with cytokine release syndrome", n: 32, trial: "cartitude-1", containedIn: "p106-mm-infused" },
  { id: "p106-mm-product", description: "CARTITUDE-1 participants with an available product after leukapheresis", containedIn: "p106-mm-apheresis", overlapsWith: ["p106-mm-infused"], trial: "cartitude-1" },
], myeloma, cilta, "Cilta-cel in CARTITUDE-1");

mm("p106-mm-infusion", "treatment-received",
  "Of 113 patients who underwent leukapheresis in CARTITUDE-1, 97 received cilta-cel.", "apheresis");
mm("p106-mm-untreated", "treatment-discontinuation",
  "In CARTITUDE-1, 16 patients did not receive cilta-cel after leukapheresis. Reasons included progression, death and withdrawal.", "apheresis");
mm("p106-mm-wait", "time-to-treatment",
  "In CARTITUDE-1, the median time from leukapheresis to product availability was 32 days.", "apheresis");
mm("p106-mm-bridge", "treatment-received",
  "In CARTITUDE-1, 73 of 97 cilta-cel recipients received bridging therapy.", "bridge");
mm("p106-mm-bridge-increase", "objective-response",
  "Following bridging therapy in CARTITUDE-1, tumour burden increased in 36 of 73 patients.", "bridge", true);
mm("p106-mm-bridge-decrease", "objective-response",
  "Following bridging therapy in CARTITUDE-1, tumour burden decreased in 33 of 73 patients.", "bridge", true);
mm("p106-mm-bridge-half", "objective-response",
  "Among 33 patients whose tumour burden fell after bridging in CARTITUDE-1, 15 had a decrease of over 50%. None had a complete response or better during bridging.", "bridge", true);
mm("p106-mm-orr", "objective-response",
  "In the FDA review of CARTITUDE-1, the overall response rate among cilta-cel recipients was 97.9% (95 patients).", "infused");
mm("p106-mm-scr", "stringent-complete-response",
  "In the FDA review of CARTITUDE-1, the stringent complete response rate among cilta-cel recipients was 78.4% (76 patients).", "infused");
mm("p106-mm-vgpr", "objective-response",
  "In the FDA review of CARTITUDE-1, the very good partial response rate among cilta-cel recipients was 16.5% (16 patients).", "infused");
mm("p106-mm-pr", "objective-response",
  "In the FDA review of CARTITUDE-1, the partial response rate among cilta-cel recipients was 3.1% (3 patients).", "infused");
mm("p106-mm-all-orr", "objective-response",
  "Among all 113 patients who underwent leukapheresis in CARTITUDE-1, the overall response rate was 84.1%.", "apheresis");
mm("p106-mm-all-scr", "stringent-complete-response",
  "In the CARTITUDE-1 leukapheresis population, 67.3% had a stringent complete response.", "apheresis");
mm("p106-mm-dor", "objective-response",
  "Among the 95 responders in CARTITUDE-1, median response duration was 21.8 months.", "dor", true);
mm("p106-mm-dor-year", "objective-response",
  "Among CARTITUDE-1 responders, an estimated 72.9% maintained a response for at least 12 months.", "dor", true);
mm("p106-mm-dor-scr", "stringent-complete-response",
  "Median response duration had not been reached among CARTITUDE-1 patients with a stringent complete response.", "dor", true);
mm("p106-mm-mrd", "mrd-negativity",
  "The FDA review reported an MRD assay problem in 20 of 97 CARTITUDE-1 patients. It did not establish the rate of MRD negativity.", "assay");
mm("p106-mm-serious", "adverse-event",
  "The FDA review recorded serious adverse reactions in 53 of 97 cilta-cel recipients in CARTITUDE-1.", "mmSafety");
mm("p106-mm-fatal", "adverse-event",
  "In CARTITUDE-1, the FDA reported a fatal adverse reaction rate of 9%.", "fatal");
mm("p106-mm-fatal-crs", "adverse-event",
  "The FDA listed cytokine release syndrome with HLH/MAS among causes of fatal reactions in 1 CARTITUDE-1 patient.", "fatal");
mm("p106-mm-fatal-aml", "adverse-event",
  "The FDA listed acute myeloid leukaemia among causes of fatal reactions in 2 CARTITUDE-1 patients.", "fatal");
mm("p106-mm-fatal-shock", "adverse-event",
  "The FDA listed septic shock among causes of fatal reactions in 1 CARTITUDE-1 patient.", "fatal");
mm("p106-mm-fatal-nt", "adverse-event",
  "The FDA listed neurologic toxicity among causes of fatal reactions in 3 CARTITUDE-1 patients.", "fatal");
mm("p106-mm-fatal-infection", "adverse-event",
  "The FDA listed infection among causes of fatal reactions in 3 CARTITUDE-1 patients.", "fatal");
mm("p106-mm-fatal-duration", "adverse-event",
  "In CARTITUDE-1, one patient had fatal cytokine release syndrome lasting 97 days.", "fatal");
mm("p106-mm-organ", "adverse-event",
  "In CARTITUDE-1, 32 patients had organ toxicity associated with cytokine release syndrome.", "grading");
mm("p106-mm-organ-high", "adverse-event",
  "Among 32 CARTITUDE-1 patients with organ toxicity associated with cytokine release syndrome, 22 had grade 3 or higher toxicity.", "grading", true);
mm("p106-mm-neuro", "adverse-event",
  "The FDA identified neurologic toxicity in 25 of 97 patients in CARTITUDE-1.", "grading");
mm("p106-mm-neuro-high", "adverse-event",
  "The FDA identified grade 3 or higher neurologic toxicity in 11 of 97 CARTITUDE-1 patients.", "grading");
mm("p106-mm-resolved", "adverse-event",
  "Neurologic toxicity resolved in 15 of 25 affected patients in CARTITUDE-1.", "grading", true);
mm("p106-mm-nt-death", "adverse-event",
  "Among 10 people with unresolved neurologic toxicity in CARTITUDE-1, the FDA recorded death from neurologic toxicity in 3.", "grading", true);
mm("p106-mm-nt-last", "adverse-event",
  "Among 10 people with unresolved neurologic toxicity in CARTITUDE-1, the FDA recorded ongoing neurologic toxicity at last known follow-up while alive in 4.", "grading", true);
mm("p106-mm-icans", "adverse-event",
  "In CARTITUDE-1, 22 of 97 cilta-cel recipients had ICANS.", "grading");
mm("p106-mm-icans-fatal", "adverse-event",
  "Of 22 patients with ICANS in CARTITUDE-1, 2 died of it.", "fatal", true);
mm("p106-mm-icans-resolved", "adverse-event",
  "ICANS resolved in 17 of 22 affected patients in CARTITUDE-1.", "grading", true);
mm("p106-mm-park", "adverse-event",
  "In CARTITUDE-1, 5 of 97 people developed parkinsonism after cilta-cel.", "grading");
mm("p106-mm-park-severe", "adverse-event",
  "Across two cilta-cel studies, 5 of 6 patients with parkinsonism had grade 3 or higher toxicity.", "parkinsonism", true);
mm("p106-mm-park-fatal", "adverse-event",
  "Parkinsonism did not resolve in any of the five affected patients in CARTITUDE-1. One died of the toxicity.", "fatal");
mm("p106-mm-pn-high", "adverse-event",
  "Of 6 CARTITUDE-1 patients with peripheral neuropathy, 2 had grade 3 events. Symptoms had not resolved in 3 patients.", "grading", true);
mm("p106-mm-thrombocytopenia", "adverse-event",
  "In CARTITUDE-1, 41% had grade 3 or 4 thrombocytopenia lasting more than 30 days after cilta-cel.", "mmSafety");
mm("p106-mm-neutropenia", "adverse-event",
  "In CARTITUDE-1, 30% had grade 3 or 4 neutropenia lasting more than 30 days after cilta-cel.", "mmSafety");
mm("p106-mm-lymphopenia", "adverse-event",
  "In CARTITUDE-1, 12% had grade 3 or 4 lymphopenia lasting more than 30 days after cilta-cel.", "mmSafety");
mm("p106-mm-recurrent", "adverse-event",
  "Of 97 CARTITUDE-1 patients, 84 had recurrent grade 3 or 4 cytopenia. One patient required a transplant for prolonged thrombocytopenia.", "mmSafety");
mm("p106-mm-severe-infections", "adverse-event",
  "In CARTITUDE-1, 22 of 97 patients had grade 3 or 4 infections.", "mmSafety");
mm("p106-mm-infection-deaths", "adverse-event",
  "The infection section of the CARTITUDE-1 review reports 5 deaths from infection.", "fatal");
mm("p106-mm-crs-high", "adverse-event",
  "In CARTITUDE-1, grade 3 or higher cytokine release syndrome occurred in 5% of cilta-cel recipients.", "grading");
mm("p106-mm-crs-management", "adverse-event",
  "In CARTITUDE-1, 71% received tocilizumab or corticosteroids to manage cytokine release syndrome.", "grading");
mm("p106-mm-hypo", "adverse-event",
  "Including low antibody levels detected by testing, the FDA identified hypogammaglobulinaemia in 91 of 97 CARTITUDE-1 patients.", "mmSafety");
mm("p106-mm-infections", "adverse-event",
  "The CARTITUDE-1 review reported infections in 57 of 97 patients.", "mmSafety");
mm("p106-mm-infections-cyt", "adverse-event",
  "In CARTITUDE-1, 25 of 97 patients had infections with prolonged neutropenia or lymphopenia.", "mmSafety");
mm("p106-mm-rescue", "adverse-event",
  "One CARTITUDE-1 patient received a stem cell transplant for prolonged thrombocytopenia.", "mmSafety");
mm("p106-mm-nt-duration", "adverse-event",
  "The median duration of neurologic toxicity in CARTITUDE-1 was 62 days, including people with ongoing or fatal events.", "grading", true);
mm("p106-mm-nt-ongoing-death", "adverse-event",
  "The CARTITUDE-1 review describes 3 patients with ongoing neurologic toxicity when they died, separately from deaths attributed to that toxicity.", "grading", true);
mm("p106-mm-coagulopathy-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported coagulopathy of any grade in 22% of cilta-cel recipients.", "table");
mm("p106-mm-coagulopathy-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported coagulopathy of grade 3 to 5 in 2% of cilta-cel recipients.", "table");
mm("p106-mm-febrile-neutropenia-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported febrile neutropenia of any grade in 10% of cilta-cel recipients.", "table");
mm("p106-mm-febrile-neutropenia-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported febrile neutropenia of grade 3 to 5 in 9% of cilta-cel recipients.", "table");
mm("p106-mm-tachycardia-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported tachycardia of any grade in 27% of cilta-cel recipients.", "table");
mm("p106-mm-tachycardia-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported tachycardia of grade 3 to 5 in 1% of cilta-cel recipients.", "table");
mm("p106-mm-diarrhea-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported diarrhea of any grade in 33% of cilta-cel recipients.", "table");
mm("p106-mm-diarrhea-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported diarrhea of grade 3 to 5 in 1% of cilta-cel recipients.", "table");
mm("p106-mm-nausea-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported nausea of any grade in 31% of cilta-cel recipients.", "table");
mm("p106-mm-nausea-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported nausea of grade 3 to 5 in 1% of cilta-cel recipients.", "table");
mm("p106-mm-constipation-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported constipation of any grade in 22% of cilta-cel recipients.", "table");
mm("p106-mm-constipation-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported constipation of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-vomiting-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported vomiting of any grade in 20% of cilta-cel recipients.", "table");
mm("p106-mm-vomiting-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported vomiting of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-pyrexia-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported pyrexia of any grade in 96% of cilta-cel recipients.", "table");
mm("p106-mm-pyrexia-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported pyrexia of grade 3 to 5 in 5% of cilta-cel recipients.", "table");
mm("p106-mm-fatigue-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported fatigue of any grade in 47% of cilta-cel recipients.", "table");
mm("p106-mm-fatigue-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported fatigue of grade 3 to 5 in 7% of cilta-cel recipients.", "table");
mm("p106-mm-chills-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported chills of any grade in 33% of cilta-cel recipients.", "table");
mm("p106-mm-chills-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported chills of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-edema-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported edema of any grade in 23% of cilta-cel recipients.", "table");
mm("p106-mm-edema-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported edema of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-cytokine-release-syndrome-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported cytokine release syndrome of any grade in 95% of cilta-cel recipients.", "table");
mm("p106-mm-cytokine-release-syndrome-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported cytokine release syndrome of grade 3 to 5 in 5% of cilta-cel recipients.", "table");
mm("p106-mm-hypogammaglobulinemia-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypogammaglobulinemia of any grade in 93% of cilta-cel recipients.", "table");
mm("p106-mm-hypogammaglobulinemia-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypogammaglobulinemia of grade 3 to 5 in 2% of cilta-cel recipients.", "table");
mm("p106-mm-infection-with-an-unspecified-pathogen-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported infection with an unspecified pathogen of any grade in 41% of cilta-cel recipients.", "table");
mm("p106-mm-infection-with-an-unspecified-pathogen-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported infection with an unspecified pathogen of grade 3 to 5 in 19% of cilta-cel recipients.", "table");
mm("p106-mm-upper-respiratory-tract-infection-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported upper respiratory tract infection of any grade in 28% of cilta-cel recipients.", "table");
mm("p106-mm-upper-respiratory-tract-infection-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported upper respiratory tract infection of grade 3 to 5 in 3% of cilta-cel recipients.", "table");
mm("p106-mm-viral-infections-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported viral infections of any grade in 23% of cilta-cel recipients.", "table");
mm("p106-mm-viral-infections-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported viral infections of grade 3 to 5 in 7% of cilta-cel recipients.", "table");
mm("p106-mm-pneumonia-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported pneumonia of any grade in 14% of cilta-cel recipients.", "table");
mm("p106-mm-pneumonia-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported pneumonia of grade 3 to 5 in 13% of cilta-cel recipients.", "table");
mm("p106-mm-sepsis-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported sepsis of any grade in 10% of cilta-cel recipients.", "table");
mm("p106-mm-sepsis-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported sepsis of grade 3 to 5 in 7% of cilta-cel recipients.", "table");
mm("p106-mm-decreased-appetite-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported decreased appetite of any grade in 29% of cilta-cel recipients.", "table");
mm("p106-mm-decreased-appetite-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported decreased appetite of grade 3 to 5 in 1% of cilta-cel recipients.", "table");
mm("p106-mm-musculoskeletal-pain-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported musculoskeletal pain of any grade in 48% of cilta-cel recipients.", "table");
mm("p106-mm-musculoskeletal-pain-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported musculoskeletal pain of grade 3 to 5 in 2% of cilta-cel recipients.", "table");
mm("p106-mm-encephalopathy-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported encephalopathy of any grade in 30% of cilta-cel recipients.", "table");
mm("p106-mm-encephalopathy-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported encephalopathy of grade 3 to 5 in 6% of cilta-cel recipients.", "table");
mm("p106-mm-headache-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported headache of any grade in 27% of cilta-cel recipients.", "table");
mm("p106-mm-headache-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported headache of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-dizziness-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported dizziness of any grade in 23% of cilta-cel recipients.", "table");
mm("p106-mm-dizziness-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported dizziness of grade 3 to 5 in 1% of cilta-cel recipients.", "table");
mm("p106-mm-motor-dysfunction-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported motor dysfunction of any grade in 16% of cilta-cel recipients.", "table");
mm("p106-mm-motor-dysfunction-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported motor dysfunction of grade 3 to 5 in 3% of cilta-cel recipients.", "table");
mm("p106-mm-insomnia-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported insomnia of any grade in 13% of cilta-cel recipients.", "table");
mm("p106-mm-insomnia-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported insomnia of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-cough-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported cough of any grade in 39% of cilta-cel recipients.", "table");
mm("p106-mm-cough-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported cough of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-dyspnea-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported dyspnea of any grade in 23% of cilta-cel recipients.", "table");
mm("p106-mm-dyspnea-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported dyspnea of grade 3 to 5 in 3% of cilta-cel recipients.", "table");
mm("p106-mm-nasal-congestion-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported nasal congestion of any grade in 15% of cilta-cel recipients.", "table");
mm("p106-mm-nasal-congestion-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported nasal congestion of grade 3 to 5 in 0% of cilta-cel recipients.", "table");
mm("p106-mm-hypoxia-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypoxia of any grade in 12% of cilta-cel recipients.", "table");
mm("p106-mm-hypoxia-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypoxia of grade 3 to 5 in 4% of cilta-cel recipients.", "table");
mm("p106-mm-hypotension-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypotension of any grade in 51% of cilta-cel recipients.", "table");
mm("p106-mm-hypotension-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypotension of grade 3 to 5 in 10% of cilta-cel recipients.", "table");
mm("p106-mm-hypertension-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypertension of any grade in 19% of cilta-cel recipients.", "table");
mm("p106-mm-hypertension-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported hypertension of grade 3 to 5 in 6% of cilta-cel recipients.", "table");
mm("p106-mm-hemorrhage-any", "adverse-event",
  "In CARTITUDE-1, the FDA reported hemorrhage of any grade in 16% of cilta-cel recipients.", "table");
mm("p106-mm-hemorrhage-severe", "adverse-event",
  "In CARTITUDE-1, the FDA reported hemorrhage of grade 3 to 5 in 4% of cilta-cel recipients.", "table");
