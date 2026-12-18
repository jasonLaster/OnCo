import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool109-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { PROSTATE } from "./metastatic-prostate/situations";
import { arms } from "./ovarian-recurrent/bindings";
import { sensitive } from "./ovarian-recurrent/situations";

// SHA-256 of the NCBI PMC author manuscripts (efetch JATS).
// PMC5533216 fbc30ea641c36bd0fc32236ec110fc0aea82f67fa818ccd5cb6f70f3349547ac
// PMC9844513 5177acbaad4f149031c91895d33b1d2198d39bd536f977889d0444ffe944f368
// PMC6941470 4b7ea98d5dbeecf34b3ac71eda6a757605d367f783cd1246b6b4987cd3152dab
// PMC4993045 95c7345d895c2f7bb225406d77f1891903edf5228615e1a830183f394c9346ea

const limits = {
  mixed: "This comparison included men with and without metastases starting long-term hormone therapy. The pooled survival estimate cannot describe either stage alone.",
  events: "These are observed counts over follow-up. They do not account for censoring or provide risks at a fixed time.",
  stage: "The metastatic comparison was prespecified, but few deaths had occurred without metastases. The subgroup pattern cannot establish identical treatment effects.",
  immature: "Few deaths had occurred without metastases. The authors called this analysis immature.",
  failure: "Failure includes PSA progression. The hazards changed over time, so the restricted mean helps interpret the average hazard ratio. Failure and death are distinct outcomes.",
  progress: "This secondary outcome excludes isolated PSA failure and counts prostate cancer death. Death from another cause was outside this definition.",
  bone: "This secondary endpoint concerns symptomatic skeletal events. It cannot quantify all bone metastases or overall survival.",
  causes: "Central review assigned cause of death. Deaths from other causes compete with prostate cancer death. The share among deaths differs from the risk among all participants.",
  age: "These age analyses were exploratory. Neither interaction test established that age modifies treatment benefit. The older group had fewer events. The combination group’s progression counts by age do not reconcile with the overall count.",
  duration: "Stopping rules depended on stage and planned radiotherapy. Completion, progression and toxicity were different reasons to stop.",
  stItt: "The table groups patients by randomised assignment but excludes those without safety data. The same events also appear by treatment started.",
  stFatal: "The authors list the fatal events in this arm. Reporting an event during the trial does not establish that treatment caused it or that it was absent from the other arm.",
  stSafe: "Safety groups follow treatment started. Event categories overlap and treatment exposure differed. The counts cannot be added or attributed to the drug alone.",
  selected: "Remaining free of progression for a year selects patients after randomisation. This comparison can differ from the risk at treatment assignment.",
  next: "Treatment after relapse was not randomised and follow-up was ongoing. Fewer patients in the combination group had progressed.",
  relCut: "These are the initial progression results. Overall survival had not met its interim threshold and response data remained blinded. Later follow-up is available.",
  relSub: "These prespecified subgroup analyses were exploratory. The intervals were not adjusted for multiple comparisons. Separate estimates cannot show that a biomarker predicts benefit.",
  relSafe: "These are early safety observations. Exposure differed between groups and the table lists selected reactions. A zero count cannot rule out rare harm.",
  relImmune: "Immune-mediated events used protocol criteria and a defined reporting window. The table selects categories by frequency in the combination group and can miss rare or delayed events.",
  relFatal: "Investigators judged attribution. Very few deaths occurred, leaving considerable uncertainty about the difference in risk.",
  stop: "Progression was the most common reason for stopping. All-cause discontinuation cannot isolate toxicity or establish a survival effect.",
  futility: "The monitoring committee recommended early reporting after the futility boundary was crossed. Fewer deaths than planned had occurred. The trial could not establish equivalence.",
  gogPfs: "Progression was investigator assessed in an open-label trial. This secondary comparison was imprecise and cannot establish a survival benefit.",
  resection: "Completeness of resection was known only after assignment. Disease distribution and surgical selection can affect both resection and prognosis. This post hoc comparison lost randomisation.",
  geography: "This exploratory geographic analysis has wide uncertainty. Excluding one country cannot establish a different effect by region.",
  operated: "Some participants declined surgery or lacked residual disease data. The denominator changes with eligibility and the availability of operative findings.",
  surgical: "Only surgical patients contributed and the number with records varied by procedure. Short-term surgical outcomes cannot establish longer-term benefit.",
  fatal: "Attribution included deaths considered at least possibly related to surgery or chemotherapy. These few events cannot isolate the risk from surgery alone.",
  delay: "Time to chemotherapy includes postoperative recovery. The trial did not randomise the delay separately, so it cannot establish the effect of waiting.",
  qol: "Average scores across visits can obscure short-term symptoms. The absence of a significant interaction cannot establish identical recovery.",
  oceansOs: "The study was powered for progression-free survival. The survival interval includes no effect and subsequent therapies may influence overall survival.",
  oceansSub: "The exploratory subgroup range describes separate estimates. It gives neither a confidence interval nor a test for variation in treatment effect.",
  prior: "The final report repeats the initial efficacy analysis in the same participants. It provides no independent replication or evidence of longer overall survival.",
  responders: "Response is determined after randomisation. Duration among responders cannot be generalised to every participant or used to infer longer survival.",
  ocFatal: "The authors describe the fatal event in each arm during the safety window. Timing alone cannot establish causation.",
  ocDeaths: "These are crude percentages in the treated population. Survival analyses instead followed all randomised patients and accounted for censoring.",
  severity: "The text lists these percentages after discussing grade 4 events without repeating the grade. The preferred-term table separately combines grades 3 to 5.",
  earlySafety: "These figures are historical. The final report updates safety follow-up and explains changes to event coding. A value below one percent is an upper bound.",
  ocSafe: "Safety followed treatment received. Some placebo recipients received bevacizumab and were counted with that group. Exposure differed and adverse events may overlap.",
  interest: "The safety categories group related events. Their counts can differ from individual preferred terms. The analysis grouped patients by treatment received.",
  preferred: "The table lists selected coded terms regardless of attribution. These can overlap broader safety categories. Exposure differed between the treated groups.",
  subsequent: "Post-progression therapy was unrestricted and can influence overall survival. A subsequent treatment was not randomly assigned.",
  reversed: "The subsequent-therapy table and the discussion agree on the placebo arm. The results paragraph reverses the arms, so the direction should be read cautiously.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};
const prostate = { slice: "metastatic-prostate", population: PROSTATE };
const melanoma: Design = {
  slice: "melanoma-io",
  population: { cancer: "melanoma", clinicalStage: ["III", "IV"], melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"], phase: ["metastatic-first-line"] },
  intervention: ["relatlimab-nivolumab"], comparator: ["nivolumab"], comparatorKind: "active",
};
const ovary = { slice: "ovarian-recurrent", population: sensitive };
const designs = {
  st: { ...prostate, intervention: ["abiraterone"], comparatorKind: "active" },
  stDrug: { ...prostate, intervention: ["abiraterone"], comparatorKind: "none" },
  stAll: { ...prostate, intervention: [{ kind: "strategy", id: "long-term-androgen-deprivation" }], comparatorKind: "none" },
  rel: melanoma,
  relDrug: { ...melanoma, comparator: [], comparatorKind: "none" },
  gog: { ...ovary, ...arms.surgery, comparatorKind: "active" },
  operation: { ...ovary, intervention: [arms.surgery.intervention[0]], comparatorKind: "none" },
  residual: {
    ...ovary, intervention: [{ kind: "strategy", id: "complete-gross-resection" }],
    comparator: [{ kind: "strategy", id: "incomplete-resection" }], comparatorKind: "active",
    regimen: "residual-disease-after-secondary-surgery",
  },
  oc: { ...ovary, ...arms.oceans, comparatorKind: "placebo" },
  ocControl: { ...ovary, intervention: arms.oceans.comparator, comparatorKind: "none" },
  ocDrug: { ...ovary, intervention: arms.oceans.intervention, comparatorKind: "none" },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "metastatic-prostate": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p109-st-treated", trial: "stampede", containedIn: "stampede-abiraterone", description: "STAMPEDE safety population grouped by treatment started, with 948 on combination therapy and 960 on ADT alone." },
    ],
  },
  "melanoma-io": { bindings: [], claims: [], defeaters: [], cohorts: [] },
  "ovarian-recurrent": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p109-gog-residual", containedIn: "ovrec-gog213-surgery", n: 239, description: "Surgical assignment with residual disease classification, including those who declined surgery." },
      { id: "p109-gog-operated", containedIn: "ovrec-gog213-surgery", n: 225, description: "GOG-0213 surgical patients. Individual procedures have different numbers of available records." },
      { id: "p109-oc-treated", containedIn: "ovrec-oceans", description: "OCEANS safety population by exposure. Five assigned placebo received bevacizumab and were counted with it." },
    ],
  },
};

// The study tables keep their original column order. Typed comparisons put the
// intervention first. Count and percentage statements read the typed groups.
const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string?][] = [
  ["p109-st-os-3y", "st", "overall-survival", "mixed", "At three years, survival was 83% with added abiraterone and prednisolone and 76% with hormone therapy alone."],
  ["p109-st-os-deaths", "st", "overall-survival", "events"],
  ["p109-st-os-stage", "st", "overall-survival", "stage", "The trial found no clear difference in the survival effect by metastatic status at entry."],
  ["p109-st-os-gleason", "st", "overall-survival", "stage", "The authors reported no clear variation in the survival effect across the planned subgroups, which included Gleason score."],
  ["p109-st-os-psa", "st", "overall-survival", "stage", "The authors reported no clear variation in the survival effect across the planned subgroups, which included pretreatment PSA."],
  ["p109-st-os-met", "stAll", "overall-survival", "stage"],
  ["p109-st-os-local", "stAll", "overall-survival", "immature"],
  ["p109-st-ffs-hr", "st", "biochemical-or-clinical-failure", "failure", "Failure-free survival favoured adding abiraterone and prednisolone to hormone therapy (hazard ratio 0.29)."],
  ["p109-st-ffs-3y", "st", "biochemical-or-clinical-failure", "failure", "At three years, failure-free survival was 75% with combination therapy and 45% with hormone therapy alone."],
  ["p109-st-ffs-events", "st", "biochemical-or-clinical-failure", "events"],
  ["p109-st-pfs-hr", "st", "progression-free-survival", "progress", "Progression-free survival favoured adding abiraterone and prednisolone to hormone therapy (hazard ratio 0.4)."],
  ["p109-st-pfs-3y", "st", "progression-free-survival", "progress", "At three years, progression-free survival was 80% with combination therapy and 62% with hormone therapy alone."],
  ["p109-st-pfs-events", "st", "progression-free-survival", "events"],
  ["p109-st-bone-hr", "st", "event-free-survival", "bone", "Freedom from symptomatic skeletal events favoured adding abiraterone and prednisolone to hormone therapy (hazard ratio 0.46)."],
  ["p109-st-bone-3y", "st", "event-free-survival", "bone", "At three years, freedom from symptomatic skeletal events was 88% with combination therapy and 78% with hormone therapy alone."],
  ["p109-st-bone-events", "st", "event-free-survival", "events"],
  ["p109-st-ffs-mean", "st", "biochemical-or-clinical-failure", "failure", "Over the first 54 months, the estimated mean time without treatment failure was 13.9 months longer with combination therapy."],
  ["p109-st-ffs-sub", "st", "biochemical-or-clinical-failure", "stage", "The authors reported a failure-free survival benefit across the subgroups examined."],
  ["p109-st-bone-sub", "st", "event-free-survival", "stage", "The authors described a larger difference in skeletal events in metastatic disease."],
  ["p109-st-pc-deaths", "st", "prostate-cancer-mortality", "causes"],
  ["p109-st-pc-shr", "st", "prostate-cancer-mortality", "causes", "The subhazard ratio for prostate cancer death was 0.58 with combination therapy versus hormone therapy alone."],
  ["p109-st-pfs-age-0", "st", "progression-free-survival", "age", "For participants younger than 70 years, the hazard ratio for progression or prostate cancer death was 0.36 with combination therapy versus hormone therapy alone."],
  ["p109-st-pfs-age-events-0", "st", "progression-free-survival", "age"],
  ["p109-st-pfs-age-1", "st", "progression-free-survival", "age", "For participants 70 years or older, the hazard ratio for progression or prostate cancer death was 0.5 with combination therapy versus hormone therapy alone."],
  ["p109-st-pfs-age-events-1", "st", "progression-free-survival", "age"],
  ["p109-st-pfs-interaction", "st", "progression-free-survival", "age", "The age interaction test for progression-free survival gave P = 0.1."],
  ["p109-st-pc-age-0", "st", "prostate-cancer-mortality", "age", "For participants younger than 70 years, the subhazard ratio for prostate cancer death was 0.51 with combination therapy versus hormone therapy alone."],
  ["p109-st-pc-age-events-0", "st", "prostate-cancer-mortality", "age"],
  ["p109-st-pc-age-1", "st", "prostate-cancer-mortality", "age", "For participants 70 years or older, the subhazard ratio for prostate cancer death was 0.8 with combination therapy versus hormone therapy alone."],
  ["p109-st-pc-age-events-1", "st", "prostate-cancer-mortality", "age"],
  ["p109-st-pc-interaction", "st", "prostate-cancer-mortality", "age", "The age interaction test for prostate cancer death, competing-risks subhazard gave P = 0.08."],
  ["p109-st-ae-2-5", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-6", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-8", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-9", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-10", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-11", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-12", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-13", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-14", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-15", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-16", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-17", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-18", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-19", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-20", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-21", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-22", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-23", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-24", "st", "adverse-event", "stSafe"],
  ["p109-st-ae-2-30", "st", "adverse-event", "stItt"],
  ["p109-st-ae-2-31", "st", "adverse-event", "stItt"],
  ["p109-st-fatal-pneumonia", "stDrug", "adverse-event", "stFatal"],
  ["p109-st-fatal-stroke", "stDrug", "adverse-event", "stFatal"],
  ["p109-st-fatal-dyspnoea", "stDrug", "adverse-event", "stFatal"],
  ["p109-st-fatal-respiratory", "stDrug", "adverse-event", "stFatal"],
  ["p109-st-fatal-liver", "stDrug", "adverse-event", "stFatal"],
  ["p109-st-fatal-bleeding", "stDrug", "adverse-event", "stFatal"],
  ["p109-st-fatal-chest", "stDrug", "adverse-event", "stFatal"],
  ["p109-st-fatal-mi", "stAll", "adverse-event", "stFatal"],
  ["p109-st-fatal-bronchopneumonia", "stAll", "adverse-event", "stFatal"],
  ["p109-st-ae-year", "st", "adverse-event", "selected"],
  ["p109-st-stop-completed", "stDrug", "treatment-discontinuation", "duration"],
  ["p109-st-stop-progression", "stDrug", "treatment-discontinuation", "duration"],
  ["p109-st-stop-toxicity", "stDrug", "treatment-discontinuation", "duration"],
  ["p109-st-not-started", "stDrug", "treatment-received", "duration"],
  ["p109-st-ongoing", "stDrug", "treatment-received", "duration"],
  ["p109-st-next-life", "st", "treatment-received", "next"],
  ["p109-st-next-any", "st", "treatment-received", "next"],
  ["p109-rel-pfs-test", "rel", "progression-free-survival", "relCut", "The stratified log-rank test favoured the combination for progression-free survival at the primary analysis (P = 0.006)."],
  ["p109-rel-pfs-med", "rel", "progression-free-survival", "relCut", "Median progression-free survival was 10.1 months with relatlimab plus nivolumab and 4.6 months with nivolumab."],
  ["p109-rel-pfs-year", "rel", "progression-free-survival", "relCut", "At 12 months, 47.7% were alive without progression with dual treatment and 36.0% with nivolumab alone."],
  ["p109-rel-pd-high-hr", "rel", "progression-free-survival", "relSub", "With PD-L1 expression of at least 1%, the hazard ratio for progression or death was 0.95 for the combination versus nivolumab."],
  ["p109-rel-pd-high-median", "rel", "progression-free-survival", "relSub", "With PD-L1 expression of at least 1%, median progression-free survival was 15.7 months on combination treatment and 14.7 months on nivolumab."],
  ["p109-rel-pd-low-hr", "rel", "progression-free-survival", "relSub", "With PD-L1 expression below 1%, the hazard ratio for progression or death was 0.66 for the combination versus nivolumab."],
  ["p109-rel-pd-low-median", "rel", "progression-free-survival", "relSub", "With PD-L1 expression below 1%, median progression-free survival was 6.4 months on combination treatment and 2.9 months on nivolumab."],
  ["p109-rel-braf-mut-hr", "rel", "progression-free-survival", "relSub", "With BRAF mutation, the hazard ratio for progression or death was 0.74 for the combination versus nivolumab."],
  ["p109-rel-braf-mut-median", "rel", "progression-free-survival", "relSub", "With BRAF mutation, median progression-free survival was 10.1 months on combination treatment and 4.6 months on nivolumab."],
  ["p109-rel-braf-wt-hr", "rel", "progression-free-survival", "relSub", "With wild-type BRAF, the hazard ratio for progression or death was 0.76 for the combination versus nivolumab."],
  ["p109-rel-braf-wt-median", "rel", "progression-free-survival", "relSub", "With wild-type BRAF, median progression-free survival was 10.1 months on combination treatment and 4.6 months on nivolumab."],
  ["p109-rel-lag-pattern", "rel", "progression-free-survival", "relSub", "The authors described a progression-free survival benefit in both LAG-3 expression groups."],
  ["p109-rel-braf-pattern", "rel", "progression-free-survival", "relSub", "The authors described a progression-free survival benefit across BRAF mutation groups."],
  ["p109-rel-clinical-pattern", "rel", "progression-free-survival", "relSub", "The authors reported longer progression-free survival with combination therapy across groups defined by stage, LDH and tumour burden."],
  ["p109-rel-primary-sites", "rel", "progression-free-survival", "relSub", "The authors described better outcomes with combination treatment in mucosal and acral melanoma."],
  ["p109-rel-pd-pattern", "rel", "progression-free-survival", "relSub", "The authors found no clear role for PD-L1 expression in predicting benefit from the combination."],
  ["p109-rel-ae-2-3", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-5", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-7", "rel", "treatment-discontinuation", "relSafe"],
  ["p109-rel-ae-2-11", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-13", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-15", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-17", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-19", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-21", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-23", "rel", "adverse-event", "relSafe"],
  ["p109-rel-ae-2-27", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-29", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-31", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-33", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-35", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-37", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-39", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-41", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-43", "rel", "adverse-event", "relImmune"],
  ["p109-rel-ae-2-45", "rel", "adverse-event", "relImmune"],
  ["p109-rel-stop-any-ae", "rel", "treatment-discontinuation", "relSafe"],
  ["p109-rel-stop-all", "rel", "treatment-discontinuation", "stop"],
  ["p109-rel-stop-progression", "rel", "treatment-discontinuation", "stop"],
  ["p109-rel-time-stop", "rel", "treatment-discontinuation", "stop", "Median time to treatment discontinuation was 8.3 months on dual treatment and 6.5 months on nivolumab."],
  ["p109-rel-raised-lipase", "relDrug", "adverse-event", "relSafe"],
  ["p109-rel-raised-alt", "relDrug", "adverse-event", "relSafe"],
  ["p109-rel-raised-ast", "relDrug", "adverse-event", "relSafe"],
  ["p109-rel-myocarditis", "rel", "adverse-event", "relImmune", "Grade 3 or 4 myocarditis occurred in 0.6% on dual treatment and in no patients on nivolumab alone."],
  ["p109-rel-deaths", "rel", "adverse-event", "relFatal"],
  ["p109-gog-os-3y", "gog", "overall-survival", "futility", "At three years, survival was 67% with assignment to surgery and 74% with chemotherapy alone."],
  ["p109-gog-alive", "gog", "overall-survival", "futility"],
  ["p109-gog-pfs-hr", "gog", "progression-free-survival", "gogPfs", "The adjusted hazard ratio for progression or death was 0.82 with surgery versus chemotherapy alone. Its confidence interval included no difference."],
  ["p109-gog-pfs-med", "gog", "progression-free-survival", "gogPfs", "Median progression-free survival was 18.9 months with surgery and 16.2 months with chemotherapy alone."],
  ["p109-gog-pfs-3y", "gog", "progression-free-survival", "gogPfs", "At three years, 29% were alive without progression with surgery and 20% with chemotherapy alone."],
  ["p109-gog-within-hr-0", "residual", "overall-survival", "resection", "Comparing complete gross resection with incomplete resection, the hazard ratio for death was 0.61."],
  ["p109-gog-within-med-0", "residual", "overall-survival", "resection", "Median overall survival was 56 months after complete gross resection and 37.8 months with incomplete resection."],
  ["p109-gog-within-hr-1", "residual", "progression-free-survival", "resection", "Comparing complete gross resection with incomplete resection, the hazard ratio for progression or death was 0.51."],
  ["p109-gog-within-med-1", "residual", "progression-free-survival", "resection", "Median progression-free survival was 22.4 months after complete gross resection and 13.1 months with incomplete resection."],
  ["p109-gog-versus-hr-0", "gog", "overall-survival", "resection", "Comparing complete gross resection with no surgery, the hazard ratio for death was 1.03."],
  ["p109-gog-versus-med-0", "gog", "overall-survival", "resection", "Median overall survival was 56 months after complete gross resection and 64.7 months with no surgery."],
  ["p109-gog-versus-hr-1", "gog", "progression-free-survival", "resection", "Comparing complete gross resection with no surgery, the hazard ratio for progression or death was 0.62."],
  ["p109-gog-versus-med-1", "gog", "progression-free-survival", "resection", "Median progression-free survival was 22.4 months after complete gross resection and 16.2 months with no surgery."],
  ["p109-gog-outside-korea", "gog", "overall-survival", "geography", "After excluding South Korea the hazard ratio for death was 0.92, with wide uncertainty."],
  ["p109-gog-korea-resect", "operation", "local-treatment-success", "geography"],
  ["p109-gog-resect-received", "operation", "treatment-received", "operated"],
  ["p109-gog-resect-assigned", "operation", "local-treatment-success", "operated"],
  ["p109-gog-resect-operated", "operation", "local-treatment-success", "operated"],
  ["p109-gog-operation-5", "operation", "treatment-received", "surgical"],
  ["p109-gog-operation-6", "operation", "treatment-received", "surgical"],
  ["p109-gog-operation-7", "operation", "treatment-received", "surgical"],
  ["p109-gog-operation-8", "operation", "adverse-event", "surgical"],
  ["p109-gog-operation-9", "operation", "treatment-discontinuation", "surgical"],
  ["p109-gog-operation-10", "operation", "adverse-event", "surgical"],
  ["p109-gog-operation-11", "operation", "adverse-event", "surgical"],
  ["p109-gog-operation-12", "operation", "adverse-event", "surgical"],
  ["p109-gog-fatal", "gog", "adverse-event", "fatal"],
  ["p109-gog-delay", "gog", "time-to-treatment", "delay", "Median time to chemotherapy was 40 days in the surgery group and 7 days without surgery."],
  ["p109-gog-qol", "gog", "quality-of-life", "qol", "Quality of life fell immediately after surgery. The authors reported no significant interaction between assigned treatment and assessment time."],
  ["p109-oc-os-interim", "oc", "overall-survival", "oceansOs", "The interim survival estimate was superseded by the planned final analysis."],
  ["p109-oc-os-hr", "oc", "overall-survival", "oceansOs", "The final stratified hazard ratio for death with added bevacizumab was 0.95. The confidence interval included no difference."],
  ["p109-oc-os-sub", "oc", "overall-survival", "oceansSub", "The authors found no statistically significant survival difference in any baseline risk group."],
  ["p109-oc-os-range", "oc", "overall-survival", "oceansSub", "Across the exploratory subgroups, the smallest hazard ratio for death was 0.75 and the largest was 1.49."],
  ["p109-oc-pfs", "oc", "progression-free-survival", "prior", "The final report cites the original progression-free survival hazard ratio of 0.484 for adding bevacizumab."],
  ["p109-oc-pfs-med", "oc", "progression-free-survival", "prior", "The original median progression-free survival was 12.4 months with bevacizumab and 8.4 months with placebo."],
  ["p109-oc-response", "oc", "objective-response", "prior"],
  ["p109-oc-duration", "oc", "objective-response", "responders", "The reported hazard ratio for response duration was 0.534 with added bevacizumab."],
  ["p109-oc-duration-med", "oc", "objective-response", "responders", "Response duration was reported as 10.4 months with added bevacizumab and 7.4 months with placebo."],
  ["p109-oc-ae-3-3", "oc", "adverse-event", "ocSafe"],
  ["p109-oc-ae-3-4", "oc", "adverse-event", "ocSafe"],
  ["p109-oc-ae-3-5", "oc", "adverse-event", "ocSafe"],
  ["p109-oc-ae-3-6", "oc", "adverse-event", "ocSafe"],
  ["p109-oc-ae-3-7", "oc", "treatment-discontinuation", "ocSafe"],
  ["p109-oc-ae-3-11", "oc", "adverse-event", "interest"],
  ["p109-oc-ae-3-12", "oc", "adverse-event", "interest"],
  ["p109-oc-ae-3-16", "oc", "adverse-event", "interest"],
  ["p109-oc-ae-3-17", "oc", "adverse-event", "interest"],
  ["p109-oc-ae-3-18", "oc", "adverse-event", "interest"],
  ["p109-oc-ae-3-21", "oc", "adverse-event", "interest"],
  ["p109-oc-ae-4-4", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-6", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-7", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-8", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-9", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-10", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-12", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-13", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-15", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-17", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-19", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-20", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-22", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-23", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-25", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-27", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-29", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-30", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-31", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-32", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-33", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-34", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-35", "oc", "adverse-event", "preferred"],
  ["p109-oc-ae-4-37", "oc", "adverse-event", "preferred"],
  ["p109-oc-grade-3", "oc", "adverse-event", "ocSafe"],
  ["p109-oc-grade-4", "oc", "adverse-event", "ocSafe"],
  ["p109-oc-stop-neut", "ocDrug", "treatment-discontinuation", "ocSafe"],
  ["p109-oc-stop-platelets", "ocDrug", "treatment-discontinuation", "ocSafe"],
  ["p109-oc-stop-bp", "ocDrug", "treatment-discontinuation", "ocSafe"],
  ["p109-oc-stop-protein", "ocDrug", "treatment-discontinuation", "ocSafe"],
  ["p109-oc-stop-nose", "ocDrug", "treatment-discontinuation", "ocSafe"],
  ["p109-oc-fatal-bleeding", "ocDrug", "adverse-event", "ocFatal"],
  ["p109-oc-fatal-mi", "ocControl", "adverse-event", "ocFatal"],
  ["p109-oc-safety-deaths", "oc", "overall-survival", "ocDeaths"],
  ["p109-oc-safety-progression", "oc", "overall-survival", "ocDeaths"],
  ["p109-oc-text-platelets", "oc", "adverse-event", "severity"],
  ["p109-oc-text-protein", "oc", "adverse-event", "severity"],
  ["p109-oc-earlier-bp", "oc", "adverse-event", "earlySafety", "At the earlier analysis, severe hypertension was reported in 17.4% with bevacizumab and less than 1% with placebo."],
  ["p109-oc-earlier-protein", "oc", "adverse-event", "earlySafety", "At the earlier analysis, severe proteinuria was reported in 8.5% with bevacizumab and less than 1% with placebo."],
  ["p109-oc-next", "oc", "treatment-received", "subsequent"],
  ["p109-oc-next-bev", "oc", "treatment-received", "reversed", "The table records later bevacizumab for 56 of 242 patients assigned bevacizumab and 92 of 242 assigned placebo."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, reading] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 109 result " + result);
  const { slice, population, comparatorKind, ...contrast }: Design = designs[route];
  const extra = additions[slice];
  extra.bindings.push({ result, population, endpoint, comparatorKind, ...contrast });
  // The interim survival result is cited only alongside its replacement.
  if (result === "p109-oc-os-interim") continue;
  const single = r.groupBasis === "single-group";
  const selected = r.groupBasis === "observed-outcome";
  const randomized = !single && !selected && r.groupBasis === "assigned-treatment" && r.endpointType !== "safety"
    && r.kind !== "event-count" && r.kind !== "observed-proportion" && r.kind !== "reported-percentage";
  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.maturity?.final === false) applicability.immature = limit;
  if (randomized && r.subgroup?.formedAt === "after-randomization") applicability["post-randomization"] = limit;
  if (randomized && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }

  let statement = reading;
  if (!statement) {
    const values = r.kind === "observed-proportion" ? r.groups.map(g => g.group + " (" + g.numerator + " of " + g.denominator + ")")
      : r.kind === "reported-percentage" ? r.groups.map(g => g.group + " (" + g.percent + "%)")
      : r.kind === "event-count" ? r.groups.map(g => g.group + " (" + g.events + ")") : [];
    if (!values.length) throw new Error("Missing Pool 109 reading " + result);
    statement = r.endpoint + " — " + values.join(" and ") + ".";
  }
  const id = result + "-claim";
  extra.claims.push({
    id, situation: population, statement, ...contrast, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: r.endpointType === "safety" ? "safety" : selected ? "prognosis" : randomized ? "effect" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: single ? "single-arm" : selected ? "prognostic-association"
        : randomized ? (r.subgroup ? "randomized-subgroup" : "randomized-comparison")
        : r.groupBasis === "received-treatment" ? "observational-comparison" : "rate-description",
    }, ...(result === "p109-st-ffs-hr" ? [{
      result: "p109-st-ffs-mean", direction: "supports" as const, inference: "randomized-comparison" as const,
      overlapNote: "The restricted mean describes the same comparison when the hazards are not proportional.",
    }] : []), ...(result === "p109-oc-os-hr" ? [{
      result: "p109-oc-os-interim", direction: "supports" as const, inference: "randomized-comparison" as const,
      overlapNote: "The interim and final analyses follow the same OCEANS participants.",
      applicability: {
        superseded: "The final survival analysis replaces this earlier estimate.",
        immature: "The interim comparison was made at the primary progression analysis.",
        imprecise: "The interim interval included no difference in survival.",
      },
    }] : [])],
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis has no control group. " + limit : limit,
  });
}

export function appendPool109(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
