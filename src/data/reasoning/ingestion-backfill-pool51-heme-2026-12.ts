import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { arms } from "./all-treatment/bindings";
import { relapsedPhNegative } from "./all-treatment/situations";
import { relapsedNpm1 } from "./aml-mds-treatment/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { relapse } from "./myeloma-treatment/situations";

// Europe PMC fullTextXML, SHA-256 of the responses used for both source and context.
// PMC5541855 b86fd6e80da1907428875b477fc84e1fb5591af4396fe8086b1104a7cace9b4a
// PMC10316256 806eefc02c219fc6c815c47cfc8ecb982d620233d6dbc307079b8f70581eff2c
// PMC12824668 c9a881a6ba3bdc6ceb921acbc65de97b50c533ea7a458ed1a34dd5cd63cc87b6
// PMC6618133 1b8b8513f83cc26ee6e8e489aa34fae1f11bbeedf51dcd026ad1ef445986eeaf

const limits = {
  response: "This early analysis covers cohort B only. A response on imaging does not establish how long control lasts.",
  local: "Local investigators and the independent committee reviewed the same patients. They differed on response depth.",
  prior: "This post hoc subgroup used prior responses from medical records. It cannot establish whether prior response predicts benefit.",
  responders: "Only responders contributed. The estimate cannot describe everyone starting nivolumab.",
  cmTime: "Follow-up was short. The study censored patients at transplantation, and the paper does not specify the survival time origin.",
  delivery: "The trial allowed treatment beyond progression in selected patients. Treatment duration also depended on subsequent care.",
  related: "Attribution to the drug relied on investigator judgement in an open-label trial.",
  any: "Events were counted regardless of cause. The illness and other treatments could also contribute.",
  mmResponse: "Only infused patients contributed. Two patients left before manufacture, and response may be temporary.",
  mmMrd: "The flow cytometry result applies only to this response category and cannot exclude disease below the detection limit.",
  mmTime: "This small dose-escalation study had short follow-up. The survival curves start at infusion and exclude those who left earlier.",
  dose: "These small cohorts received escalating doses and had different follow-up. Their outcomes cannot establish a dose effect.",
  crs: "The study used ASTCT grading. Its small size limits the ability to detect uncommon severe reactions.",
  mmSafety: "The study included lymphodepleting chemotherapy. The contribution of the cells alone is uncertain.",
  crh: "This is the same primary analysis as the abstract percentage. The interval describes precision within the treated cohort.",
  timing: "Only patients who achieved the response contributed. The reported range is not a time window in which everyone can expect a response.",
  composite: "The composite includes remissions with incomplete blood count recovery and is broader than the primary endpoint.",
  revSub: "The study lacked power to compare subgroups. These small groups cannot establish who benefits more from revumenib.",
  revTime: "The analysis included only efficacy-evaluable adults. Later transplantation could affect survival.",
  selected: "Selection by response or later transplantation excludes early failures. These outcomes cannot predict survival for everyone starting treatment.",
  fatal: "The investigator considered bleeding in the brain or an arrhythmia possible. There was no autopsy.",
  ds: "The study monitored for differentiation syndrome and allowed treatment with steroids. Severity may depend on detection and management.",
  qt: "Monitoring and protocol-directed dose changes affected exposure. QT prolongation alone does not establish a clinical arrhythmia.",
  treated: "The analysis excluded patients who did not start assigned therapy, all in the chemotherapy arm. This can change the comparison.",
  inoTime: "Survival curves diverged over time and subsequent therapy differed between arms. A single summary can miss those changes.",
  restricted: "The restricted mean covers only the common follow-up horizon. It cannot estimate lifetime survival.",
  inoSub: "The subgroup analysis was unstratified. The report gives no interaction test showing a different effect by chromosome status.",
  small: "Only 14 patients had t(4;11). The interval includes both lower and higher mortality hazards, and the subgroup cannot establish a different treatment effect.",
  censor: "This sensitivity analysis stops follow-up at a later treatment. Patients receiving that treatment may differ in prognosis.",
  transplant: "Subsequent care depended on response, fitness and clinical decisions. The trial did not randomise patients to later therapies.",
  exposure: "Only treated patients contributed. Inotuzumab recipients had longer treatment exposure and the counts were not adjusted for cycles received.",
};

const additions: Record<string, SliceAddition> = {
  "hodgkin-lymphoma": {
    claims: [], bindings: [], defeaters: [],
    // The later pooled report already registers these 80 patients as cohort B.
    cohorts: [
      { id: "p51-cm-prior", trial: "checkmate-205", n: 43, containedIn: "p32-heme-checkmate-b", overlapsWith: ["p51-cm-response"], description: "No response to the most recent brentuximab vedotin treatment" },
      { id: "p51-cm-response", trial: "checkmate-205", n: 53, containedIn: "p32-heme-checkmate-b", description: "Independent review responders at the initial cohort B analysis" },
    ],
  },
  "myeloma-treatment": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p51-hbi-treated", trial: "nxc-201-mm", n: 20, description: "HBI0101 phase I participants who received an infusion" },
      { id: "p51-hbi-dose-1", trial: "nxc-201-mm", n: 6, containedIn: "p51-hbi-treated", description: "Lowest dose, 150 million cells" },
      { id: "p51-hbi-dose-2", trial: "nxc-201-mm", n: 7, containedIn: "p51-hbi-treated", description: "Middle dose, 450 million cells" },
      { id: "p51-hbi-dose-3", trial: "nxc-201-mm", n: 7, containedIn: "p51-hbi-treated", description: "Highest dose, 800 million cells" },
      { id: "p51-hbi-cr", trial: "nxc-201-mm", n: 10, containedIn: "p51-hbi-treated", description: "Complete or stringent complete responders" },
      { id: "p51-hbi-vgpr", trial: "nxc-201-mm", n: 5, containedIn: "p51-hbi-treated", description: "Patients with a very good partial response" },
    ],
  },
  "aml-mds-treatment": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p51-rev-hsct", n: 14, description: "Prior stem-cell transplant" },
      { id: "p51-rev-no-hsct", n: 50, description: "No prior stem-cell transplant" },
      { id: "p51-rev-one", n: 16, description: "One previous line of therapy" },
      { id: "p51-rev-two", n: 25, description: "Two previous lines of therapy" },
      { id: "p51-rev-three", n: 23, description: "At least three previous lines of therapy" },
      { id: "p51-rev-flt", n: 30, description: "Prior FLT3 inhibitor" },
      { id: "p51-rev-response", n: 30, description: "Adult responders" },
      { id: "p51-rev-cr", n: 15, containedIn: "p51-rev-response", description: "Complete remission with full or partial blood count recovery" },
      { id: "p51-rev-transplant", n: 5, containedIn: "p51-rev-response", description: "Allogeneic transplant in remission" },
    ].map(c => ({ trial: "augment-101", ...c, containedIn: c.containedIn ?? "aml-augment-npm1-efficacy" })),
  },
  "all-treatment": {
    claims: [], bindings: [], defeaters: [],
    cohorts: [
      { id: "p51-ino-ph", trial: "ino-vate", containedIn: "all-inovate", description: "Philadelphia chromosome-negative disease" },
      { id: "p51-ino-translocation", trial: "ino-vate", containedIn: "all-inovate", n: 14, description: "Patients with t(4;11)" },
    ],
  },
};

type Arm = Pick<ResultBindingInput, "intervention" | "comparator" | "regimen"> & { population: Situation };
function report(slice: SliceAddition, prefix: string, arm: Arm) {
  return (key: string, endpoint: Endpoint, statement: string, limit: keyof typeof limits,
    notes: string[] = [], population = arm.population) => {
    const result = prefix + key;
    const single = !arm.comparator?.length;
    const safety = endpoint === "adverse-event" || endpoint === "cardiac-event" || (endpoint === "treatment-discontinuation" && limit !== "delivery");
    const descriptive = limit === "exposure" || limit === "treated" || limit === "censor";
    const inference = single ? "single-arm" : descriptive ? "rate-description"
      : notes.includes("subgroup") ? "randomized-subgroup" : "randomized-comparison";
    const { intervention, comparator, regimen } = arm;
    slice.bindings.push({ result, endpoint, intervention, comparator, regimen, population, comparatorKind: single ? "none" : "active" });
    slice.claims.push({
      id: result, statement, situation: population, intervention, comparator, regimen, outcome: { endpoint },
      kind: safety ? "safety" : single || descriptive ? "rate" : "effect",
      evidence: [{ result, direction: "supports", inference,
        applicability: Object.fromEntries(notes.map(note => [note, limits[limit]])) }],
    });
    slice.defeaters.push({
      id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: (single ? "There was no concurrent control group. " : "") + limits[limit],
    });
  };
}

const cohortB: Situation = {
  cancer: "hodgkin-lymphoma", chlSetting: ["relapse-after-asct"], chlAge: ["18-60", "61-70", "71-75", "over-75"],
  chlPriorBv: ["responded", "did-not-respond"], performanceStatus: ["0-1"],
};
const cm = report(additions["hodgkin-lymphoma"], "p51-cm-", {
  population: cohortB, intervention: ["nivolumab"], comparator: [], regimen: "Nivolumab after autologous transplantation and brentuximab vedotin",
});
cm("orr", "objective-response", "Independent reviewers recorded objective response in 53 of 80 patients given nivolumab.", "response");
cm("cr", "complete-response", "Independent reviewers recorded complete remission in 7 of 80 patients given nivolumab.", "response");
cm("pr", "objective-response", "Independent reviewers recorded partial remission in 46 of 80 patients given nivolumab.", "response");
cm("local-orr", "objective-response", "Investigators recorded objective response in 58 of 80 patients given nivolumab.", "local");
cm("local-cr", "complete-response", "Investigators recorded complete remission in 22 of 80 patients given nivolumab.", "local");
cm("local-pr", "objective-response", "Investigators recorded partial remission in 36 of 80 patients given nivolumab.", "local");
cm("prior", "objective-response", "Among patients who had not responded to their most recent brentuximab treatment, 31 of 43 responded to nivolumab.", "prior", ["subgroup", "analysis"], { ...cohortB, chlPriorBv: ["did-not-respond"] });
cm("early", "objective-response", "Among 53 nivolumab responders, 31 had responded by the first scan at week 9.", "responders", ["subgroup"]);
cm("progression", "clinical-progression", "Disease progressed in 11 of 53 patients who had responded to nivolumab.", "responders", ["subgroup"]);
cm("pfs", "progression-free-survival", "Estimated progression-free survival at 6 months was 76.9% with nivolumab.", "cmTime");
cm("os", "overall-survival", "Estimated overall survival at 6 months was 98.7% with nivolumab.", "cmTime");
cm("median", "progression-free-survival", "Median progression-free survival with nivolumab was 10 months, based on 24 events.", "cmTime");
cm("sct", "treatment-received", "6 of 80 patients stopped nivolumab and proceeded to stem-cell transplantation.", "cmTime");
cm("delay", "treatment-received", "48 of 80 patients had a delay in a nivolumab cycle.", "delivery");
cm("stopped", "treatment-discontinuation", "13 of 80 patients stopped nivolumab because their disease progressed.", "delivery");
cm("fatigue", "adverse-event", "Investigators attributed fatigue to nivolumab in 20 of 80 patients.", "related");
cm("infusion", "adverse-event", "Investigators attributed infusion reactions to nivolumab in 16 of 80 patients.", "related");
cm("rash", "adverse-event", "Investigators attributed rash to nivolumab in 13 of 80 patients.", "related");
cm("joints", "adverse-event", "Investigators attributed joint pain to nivolumab in 11 of 80 patients.", "related");
cm("fever", "adverse-event", "Investigators attributed fever to nivolumab in 11 of 80 patients.", "related");
cm("nausea", "adverse-event", "Investigators attributed nausea to nivolumab in 10 of 80 patients.", "related");
cm("diarrhoea", "adverse-event", "Investigators attributed diarrhoea to nivolumab in 8 of 80 patients.", "related");
cm("itch", "adverse-event", "Investigators attributed itching to nivolumab in 8 of 80 patients.", "related");
cm("any", "adverse-event", "79 of 80 patients reported an adverse event during the nivolumab study.", "any");
cm("severe", "adverse-event", "32 of 80 patients had a grade 3 or 4 adverse event during the nivolumab study.", "any");
cm("lipase", "adverse-event", "Investigators attributed grade 3 or 4 increased lipase to nivolumab in 4 of 80 patients.", "related");
cm("neutropenia", "adverse-event", "Investigators attributed grade 3 or 4 neutropenia to nivolumab in 4 of 80 patients.", "related");
cm("serious", "adverse-event", "20 of 80 patients had a serious adverse event during the nivolumab study.", "any");
cm("duration", "objective-response", "Median duration of response among nivolumab responders was 7.8 months.", "responders", ["subgroup"]);
cm("fatal", "adverse-event", "1 of 80 patients in the nivolumab study had fatal multi-organ failure, judged unrelated to nivolumab.", "any");
cm("serious-fever", "adverse-event", "3 of 80 nivolumab recipients had fever classified as a serious adverse event.", "any");

const mm = report(additions["myeloma-treatment"], "p51-mm-", {
  population: { ...relapse, priorMyelomaLines: ["three", "four", "five-or-more"], myelomaExposure: ["triple-class-refractory"] },
  intervention: ["nxc-201-car-t"], comparator: [], regimen: "HBI0101 in the single-centre phase I dose-escalation study",
});
mm("orr", "objective-response", "The overall response rate after HBI0101 infusion was 75%.", "mmResponse");
mm("cr", "complete-response-or-better", "10 of 20 patients had a complete or stringent complete response to HBI0101.", "mmResponse");
mm("vgpr", "objective-response", "5 of 20 patients had a very good partial response to HBI0101.", "mmResponse");
mm("cr-mrd", "mrd-negativity", "Among patients with a complete or stringent complete response after HBI0101, 6 of 10 had no detectable residual disease.", "mmMrd", ["subgroup"]);
mm("vgpr-mrd", "mrd-negativity", "Among patients with a very good partial response after HBI0101, 2 of 5 had no detectable residual disease.", "mmMrd", ["subgroup"]);
mm("pfs", "progression-free-survival", "Median progression-free survival was 160 days after HBI0101 infusion.", "mmTime");
mm("os", "overall-survival", "Median overall survival was 308 days after HBI0101 infusion.", "mmTime");
mm("deaths", "overall-survival", "9 of 20 patients had died by the HBI0101 study cutoff.", "mmTime");
mm("dose-1-orr", "objective-response", "In the lowest dose cohort, 3 of 6 patients responded to HBI0101.", "dose", ["subgroup"]);
mm("dose-1-pfs", "progression-free-survival", "In the lowest HBI0101 dose cohort, median progression-free survival was 80 days.", "dose", ["subgroup"]);
mm("dose-1-os", "overall-survival", "In the lowest HBI0101 dose cohort, median overall survival was 237 days.", "dose", ["subgroup"]);
mm("dose-1-crs", "adverse-event", "In the lowest HBI0101 dose cohort, 1 of 6 patients had grade 2 cytokine release syndrome.", "dose", ["subgroup"]);
mm("dose-2-orr", "objective-response", "In the middle dose cohort, 6 of 7 patients responded to HBI0101.", "dose", ["subgroup"]);
mm("dose-2-pfs", "progression-free-survival", "In the middle HBI0101 dose cohort, median progression-free survival was 182 days.", "dose", ["subgroup"]);
mm("dose-2-os", "overall-survival", "In the middle HBI0101 dose cohort, median overall survival was 282 days.", "dose", ["subgroup"]);
mm("dose-2-crs", "adverse-event", "In the middle HBI0101 dose cohort, 4 of 7 patients had grade 2 cytokine release syndrome.", "dose", ["subgroup"]);
mm("dose-3-orr", "objective-response", "In the highest dose cohort, 6 of 7 patients responded to HBI0101.", "dose", ["subgroup"]);
mm("dose-3-pfs", "progression-free-survival", "In the highest HBI0101 dose cohort, median progression-free survival had not been reached.", "dose", ["subgroup"]);
mm("dose-3-os", "overall-survival", "In the highest HBI0101 dose cohort, median overall survival had not been reached.", "dose", ["subgroup"]);
mm("dose-3-crs", "adverse-event", "In the highest HBI0101 dose cohort, 3 of 7 patients had grade 2 cytokine release syndrome.", "dose", ["subgroup"]);
mm("crs", "adverse-event", "90% of HBI0101 recipients developed cytokine release syndrome.", "crs");
mm("crs-severe", "adverse-event", "No HBI0101 recipient developed grade 3 or higher cytokine release syndrome.", "crs");
mm("tocilizumab", "treatment-received", "40% of HBI0101 recipients received tocilizumab.", "crs");
mm("nonhaem", "adverse-event", "16 of 20 HBI0101 recipients had a non-haematological toxicity.", "mmSafety");
mm("bacteraemia", "adverse-event", "15% of HBI0101 recipients had bacteria detected in the blood.", "mmSafety");
mm("sepsis", "adverse-event", "3 of 20 patients had grade 3 or 4 sepsis after HBI0101 infusion.", "mmSafety");
mm("liver", "adverse-event", "2 of 20 patients had grade 3 or 4 elevated liver enzymes after HBI0101 infusion.", "mmSafety");
mm("atrial", "adverse-event", "1 of 20 patients had grade 3 or 4 atrial fibrillation after HBI0101 infusion.", "mmSafety");
mm("infection", "adverse-event", "1 of 20 patients had grade 3 or 4 infectious gastroenteritis after HBI0101 infusion.", "mmSafety");
mm("oedema", "adverse-event", "2 of 20 patients had grade 3 or 4 pulmonary oedema after HBI0101 infusion.", "mmSafety");
mm("early", "early-death", "1 of 20 patients died from disease progression within 30 days of HBI0101 infusion.", "mmTime");
mm("neuro", "adverse-event", "No immune effector cell-associated neurotoxicity syndrome was observed among 20 HBI0101 recipients.", "crs");

const rev = report(additions["aml-mds-treatment"], "p51-rev-", {
  population: relapsedNpm1, intervention: ["revumenib"], comparator: [], regimen: "Revumenib in the NPM1-mutated phase II cohort",
});
rev("crh-count", "complete-response", "15 of 64 adults given revumenib achieved complete remission with full or partial blood count recovery (95% CI 13.8% to 35.7%).", "crh");
rev("crc", "complete-response", "The composite complete remission rate among evaluable adults given revumenib was 29.7%.", "composite");
rev("hsct", "complete-response", "With revumenib, 3 of 14 adults with a previous stem-cell transplant had complete remission with full or partial blood count recovery.", "revSub", ["subgroup"]);
rev("no-hsct", "complete-response", "With revumenib, 12 of 50 adults with no previous stem-cell transplant had complete remission with full or partial blood count recovery.", "revSub", ["subgroup"]);
rev("one", "complete-response", "With revumenib, 4 of 16 adults with one previous line of treatment had complete remission with full or partial blood count recovery.", "revSub", ["subgroup"]);
rev("two", "complete-response", "With revumenib, 5 of 25 adults with two previous lines of treatment had complete remission with full or partial blood count recovery.", "revSub", ["subgroup"]);
rev("three", "complete-response", "With revumenib, 6 of 23 adults with at least three previous lines of treatment had complete remission with full or partial blood count recovery.", "revSub", ["subgroup"]);
rev("flt", "complete-response", "With revumenib, 4 of 30 adults with prior FLT3 inhibitor treatment had complete remission with full or partial blood count recovery.", "revSub", ["subgroup"]);
rev("flt-crc", "complete-response", "After prior FLT3 inhibitor treatment, the composite complete remission rate with revumenib was 20%.", "revSub", ["subgroup"]);
rev("flt-orr", "objective-response", "After prior FLT3 inhibitor treatment, the overall response rate with revumenib was 40%.", "revSub", ["subgroup"]);
rev("efs", "event-free-survival", "Median event-free survival among 64 evaluable adults given revumenib was 3 months.", "revTime");
rev("os", "overall-survival", "Median overall survival among 64 evaluable adults given revumenib was 4 months.", "revTime");
rev("os-cr", "overall-survival", "Among the 15 adults in complete remission with full or partial blood count recovery on revumenib, median overall survival was 23.3 months.", "selected", ["subgroup"]);
rev("transplant", "treatment-received", "5 of 30 adult responders underwent allogeneic transplantation in remission after revumenib.", "selected", ["subgroup"]);
rev("restart", "treatment-received", "3 of 5 transplant recipients resumed revumenib after transplantation.", "selected", ["subgroup"]);
rev("any", "adverse-event", "83 of 84 patients treated with revumenib had a treatment-emergent adverse event.", "any");
rev("severe", "adverse-event", "77 of 84 patients treated with revumenib had a grade 3 or higher treatment-emergent adverse event.", "any");
rev("trae", "adverse-event", "66 of 84 patients treated with revumenib had a treatment-related adverse event.", "related");
rev("trae-severe", "adverse-event", "50 of 84 patients treated with revumenib had a grade 3 or higher treatment-related adverse event.", "related");
rev("reduction", "adverse-event", "10 of 84 patients treated with revumenib had a dose reduction for treatment-related toxicity.", "related");
rev("fatal", "adverse-event", "1 of 84 patients treated with revumenib had a fatal cardiac arrest classified as treatment related.", "fatal");
rev("anaemia", "adverse-event", "12 of 84 patients treated with revumenib had grade 3 or higher treatment-related anaemia.", "related");
rev("platelets", "adverse-event", "8 of 84 patients treated with revumenib had grade 3 or higher treatment-related thrombocytopenia.", "related");
rev("ds", "adverse-event", "16 of 84 revumenib recipients had differentiation syndrome.", "ds");
rev("ds-3", "adverse-event", "9 of 84 revumenib recipients had grade 3 differentiation syndrome.", "ds");
rev("ds-4", "adverse-event", "2 of 84 revumenib recipients had grade 4 differentiation syndrome.", "ds");
rev("ds-interruption", "adverse-event", "Revumenib interruption due to differentiation syndrome occurred in 7 of 84 patients.", "ds");
rev("ds-discontinuation", "treatment-discontinuation", "Revumenib discontinuation due to differentiation syndrome occurred in 1 of 84 patients.", "ds");
rev("qt", "cardiac-event", "36 of 84 revumenib recipients had QTcF prolongation.", "qt");
rev("qt-3", "cardiac-event", "17 of 84 revumenib recipients had grade 3 QTcF prolongation.", "qt");
rev("qt-4", "cardiac-event", "2 of 84 revumenib recipients had grade 4 QTcF prolongation.", "qt");
rev("qt-interruption", "adverse-event", "Revumenib interruption due to QTcF prolongation occurred in 18 of 84 patients.", "qt");
rev("qt-discontinuation", "treatment-discontinuation", "Revumenib discontinuation due to QTcF prolongation occurred in 1 of 84 patients.", "qt");
rev("first", "objective-response", "Among adults who responded, the median time from the first dose of revumenib to the first response was 1.84 months.", "timing", ["subgroup"]);
rev("first-cr", "complete-response", "Among adults who achieved complete remission with full or partial blood count recovery, the median time to that outcome was 2.76 months from the first dose of revumenib.", "timing", ["subgroup"]);

const ino = report(additions["all-treatment"], "p51-ino-", arms.inovate);
ino("remission", "complete-response", "Among treated adults, 121 of 164 given inotuzumab and 50 of 143 given chemotherapy achieved complete remission with or without blood count recovery.", "treated");
ino("os", "overall-survival", "Median overall survival was 7.7 months with inotuzumab and 6.2 months with standard chemotherapy.", "inoTime");
ino("rmst", "overall-survival", "Over a maximum of 49.3 months, mean survival was 15.2 months with inotuzumab and 10.8 months with chemotherapy.", "restricted");
ino("pfs", "progression-free-survival", "For progression or death, the hazard ratio with inotuzumab versus chemotherapy was 0.45 (97.5% CI 0.34 to 0.60).", "inoTime");
ino("ph", "overall-survival", "In Philadelphia chromosome-negative disease, the hazard ratio for death with inotuzumab versus chemotherapy was 0.68 (97.5% CI 0.51 to 0.92).", "inoSub", ["subgroup"], relapsedPhNegative);
ino("translocation", "overall-survival", "Among patients with t(4;11), the hazard ratio for death with inotuzumab versus chemotherapy was 1.42 (97.5% CI 0.36 to 5.62).", "small", ["subgroup", "imprecise"]);
ino("censor", "overall-survival", "Censoring at transplantation gave a hazard ratio for death of 0.70 with inotuzumab versus chemotherapy.", "censor");
ino("salvage", "overall-survival", "Censoring at selected subsequent salvage treatments gave a hazard ratio for death of 0.71 with inotuzumab versus chemotherapy.", "censor");
ino("translocation-median", "overall-survival", "For patients with t(4;11), median survival was 4.2 months with inotuzumab and 4.0 months with chemotherapy.", "small", ["subgroup"]);
ino("censored-median", "overall-survival", "With follow-up censored at transplantation, median survival was 6.7 months with inotuzumab and 5.5 months with chemotherapy.", "censor");
ino("censored-two", "overall-survival", "With follow-up censored at transplantation, estimated survival at 2 years was 11.7% with inotuzumab and 2.6% with chemotherapy.", "censor");
ino("any-hsct", "treatment-received", "Transplantation at any time after study treatment was reported for 79 of 164 assigned inotuzumab and 36 of 162 assigned chemotherapy.", "transplant");
ino("direct", "treatment-received", "Transplantation before any further induction therapy was reported for 70 of 164 assigned inotuzumab and 18 of 162 assigned chemotherapy.", "transplant");
ino("subsequent", "treatment-received", "After assignment to inotuzumab or chemotherapy, 34.1% and 56.8%, respectively, received subsequent induction or salvage therapy.", "transplant");
ino("blina", "treatment-received", "After assignment to inotuzumab or chemotherapy, 6.1% and 12.3%, respectively, received subsequent blinatumomab.", "transplant");
ino("tki", "treatment-received", "After assignment to inotuzumab or chemotherapy, 1.8% and 6.2%, respectively, received subsequent tyrosine kinase inhibitors.", "transplant");
ino("reduction", "adverse-event", "Adverse events led to dose reduction in 3% with inotuzumab and 2.1% with chemotherapy.", "exposure");
ino("temporary", "treatment-discontinuation", "Adverse events led to temporary interruption in 43.9% with inotuzumab and 11.9% with chemotherapy.", "exposure");
ino("permanent", "treatment-discontinuation", "Adverse events led to permanent discontinuation in 18.9% with inotuzumab and 7.7% with chemotherapy.", "exposure");
ino("serious", "adverse-event", "85 of 164 inotuzumab recipients and 72 of 143 chemotherapy recipients had a serious adverse event.", "exposure");
ino("platelets", "adverse-event", "Grade 3 or higher thrombocytopenia occurred in 41% with inotuzumab and 59% with chemotherapy.", "exposure");
ino("neutropenia", "adverse-event", "Grade 3 or higher neutropenia occurred in 47% with inotuzumab and 44% with chemotherapy.", "exposure");
ino("febrile", "adverse-event", "Grade 3 or higher febrile neutropenia occurred in 27% with inotuzumab and 54% with chemotherapy.", "exposure");
ino("platelet", "treatment-received", "Among treated patients, 64.6% on inotuzumab and 97.2% on chemotherapy received platelet transfusions.", "exposure");
ino("red", "treatment-received", "Among treated patients, 61.6% on inotuzumab and 96.5% on chemotherapy received packed red blood cell transfusions.", "exposure");
ino("liver", "adverse-event", "Liver-related adverse events occurred in 50.6% with inotuzumab and 36.4% with chemotherapy.", "exposure");
ino("deaths", "overall-survival", "By the end of follow-up, 131 of 164 inotuzumab recipients and 126 of 143 chemotherapy recipients had died.", "treated", ["confounded"]);
ino("fatal", "adverse-event", "Investigators reported fatal treatment toxicity in 8 inotuzumab recipients and 2 chemotherapy recipients.", "exposure");

export function appendPool51(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    claims: [...slice.claims, ...extra.claims],
    bindings: [...slice.bindings, ...extra.bindings],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
