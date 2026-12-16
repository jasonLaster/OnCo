import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation, SituationOrUnion } from "@/lib/reasoning/situation";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool108-floor-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { advanced, msi } from "./penile-cancer/situations";
import { highRisk, resected } from "./urothelial-treatment/situations";
import { arms as uro } from "./urothelial-treatment/bindings";
import { response } from "./mpn-treatment/situations";
import { arms as mpn } from "./mpn-treatment/bindings";

// NCBI PMC efetch manuscripts. SHA-256 of the XML before parsing.
// PMC11948987 abc211e460cb6e2cc0c9fbe48a33b7ca4f22ae9893cbc92fae764220c014350d
// PMC12208142 9bd069d5b729bc92c7a34b7b523706abb8c58dd975947d0e7c6b2f652e0afa34
// PMC8495594 ae4678ede132234db319742f38f4a7e6a22947f08f0afd301c9f196906bfe283
// PMC8938906 63659fb2d1e883c9aad6b6b648289283510a687856f34442bb7eb493be7a23d3

const limits = {
  case: "These are individual scans in a small case series. The responding tumour was tested after treatment. The series cannot establish a predictive marker or a survival benefit.",
  caseSafety: "Individual accounts of toxicity in a short case series cannot exclude rare serious harm.",
  surgery: "The patient also underwent surgery. Follow-up from enrolment cannot establish how long a response to pembrolizumab alone would last.",
  later: "The patient received subsequent therapy. One observed survival time cannot estimate survival for the wider population.",
  retrospective: "This retrospective review excluded people receiving partial care elsewhere. Documentation and length of follow-up can affect which toxicities were captured.",
  association: "The retrospective analysis cannot exclude clinically important differences. These tests do not establish who will benefit from treatment.",
  events: "The study counted events. A patient could have several, and organ categories include individual diagnoses. These figures do not give the risk per patient.",
  duration: "Follow-up varied. Time to last contact for an unresolved event cannot establish how long the symptoms lasted.",
  onset: "The median is among patients who developed this toxicity. It does not estimate risk for everyone who started treatment.",
  dfs: "Investigators assessed recurrence in an open-label trial. The primary test did not show a clear difference. The medians alone cannot establish benefit.",
  os: "This was the first interim analysis. The trial could not formally test survival after the primary endpoint was missed. The later survival report provides updated evidence.",
  pdl: "The prose describes a subgroup pattern without an interaction test. It cannot establish that the effect is the same across biomarker groups.",
  distant: "The main text gives no arm-specific estimates or test for distant recurrence. This description does not establish equivalence.",
  prognosis: "The exploratory analysis concerns prognosis in the observation group. It cannot identify patients who benefit from atezolizumab.",
  disposition: "Stopping observation is different from stopping a drug. These counts do not measure treatment toxicity.",
  laterTx: "Subsequent therapies were not randomly assigned. They may affect survival after recurrence.",
  safety: "The safety analysis classified patients by treatment received, including untreated patients under observation. The trial was open label.",
  discrepancy: "The reasons for stopping and the adverse event summary give different atezolizumab counts. The report does not reconcile them.",
  death: "The denominator includes only patients who died in the safety analysis. It cannot estimate the risk of death among those assigned treatment.",
  attribution: "The investigators assessed treatment attribution only in the atezolizumab group. Categories can overlap and should not be added.",
  recount: "The follow-up report gives different response figures from the original publication. This is the same trial and these responses cannot establish a survival benefit.",
  crossover: "Most patients assigned best available therapy switched to ruxolitinib. Survival was exploratory, with few deaths and a wide interval compatible with benefit or harm.",
  switch: "Switching depended on response or subsequent loss of control. This selected group cannot show what would have happened on continued initial therapy.",
  dose: "Dose changes were allowed for both safety and efficacy. These treatment histories cannot show how a fixed dose would perform.",
  responders: "Only initial responders contribute. The clock starts at the response assessment, not at randomisation. The estimate does not apply to everyone starting treatment.",
  nonresponse: "This earlier subanalysis selected nonresponders after randomisation. The original allocation does not protect this comparison from selection bias.",
  evaluable: "The analysis includes a selected subset with the required measurements. Missing assessments may change the result.",
  marker: "This exploratory analysis used patients with available samples. Measurements at different times cannot establish comparative benefit or symptom relief.",
  itch: "The trial was open label and excluded missing symptom assessments. The reported improvement may not represent everyone who started treatment.",
  exposure: "Follow-up and treatment exposure differed substantially. The groups include selected patients remaining on treatment for assessment.",
  fatal: "These deaths occurred during treatment. Investigator attribution alone cannot establish causality, and exposure times differed.",
  rates: "Exposure was much shorter on best available therapy because most patients switched. Rates per patient-year are not percentages of patients or randomised risk differences.",
  switchRates: "Crossover selected patients by their response to initial therapy. The same people can contribute exposure before and after switching. Rates are not patient percentages.",
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  situation: Situation;
  population?: SituationOrUnion;
};
const penile = { slice: "penile-cancer", intervention: ["pembrolizumab"], comparatorKind: "none" as const };
const im = { slice: "urothelial-treatment", situation: resected, population: highRisk };
const pv = { slice: "mpn-treatment", situation: response };
const designs = {
  msi: { ...penile, situation: msi },
  platinum: { ...penile, situation: { ...advanced, penilePrior: ["platinum"] } },
  tn: { slice: "tnbc-residual", situation: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant", "post-neoadjuvant"] },
    intervention: ["pembrolizumab"], comparatorKind: "none" },
  im: { ...im, ...uro.im010, comparatorKind: "observation" },
  atezo: { ...im, intervention: uro.im010.intervention, comparatorKind: "none" },
  obs: { ...im, intervention: [{ kind: "observation", id: "observation" }], comparatorKind: "none" },
  pv: { ...pv, ...mpn.response, comparatorKind: "active" },
  exposure: { ...pv, ...mpn.response, comparatorKind: "active", regimen: "Exposure to initial therapy before any crossover" },
  rux: { ...pv, intervention: mpn.response.intervention, comparatorKind: "none" },
  best: { ...pv, intervention: mpn.response.comparator, comparatorKind: "none" },
  cross: { ...pv, intervention: mpn.response.intervention, comparatorKind: "none", regimen: "Ruxolitinib after crossover from best available therapy" },
} satisfies Record<string, Design>;

const additions: Record<string, SliceAddition> = {
  "penile-cancer": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p108-basket-case-2", description: "Penile cancer basket study, microsatellite-stable case 2 after platinum chemotherapy", containedIn: "p108-basket-mss", n: 1 },
      { id: "p108-basket-case-3", description: "Penile cancer basket study, microsatellite-stable case 3 after platinum chemotherapy", containedIn: "p108-basket-mss", n: 1 },
      { id: "p108-basket-mss", description: "Both microsatellite-stable cases in the penile cancer series", n: 2, containedIn: "pscc-basket" },
    ],
  },
  "tnbc-residual": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p108-immune-affected", description: "Patients with immune-related toxicity in the two-centre study", containedIn: "rw-two-centre-pembrolizumab-tnbc", n: 80 },
    ],
  },
  "urothelial-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p108-im-safety", description: "IMvigor010 safety analysis by treatment received", containedIn: "uro-im010" },
      { id: "p108-im-deceased", description: "Deaths in the IMvigor010 safety analysis", containedIn: "p108-im-safety" },
      { id: "p108-im-treated", description: "Atezolizumab safety group in IMvigor010", containedIn: "p108-im-safety", n: 390 },
      { id: "p108-im-observation", description: "IMvigor010 observation arm in the exploratory prognostic analysis", containedIn: "uro-im010", n: 403 },
    ],
  },
  "mpn-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p108-response-rux", description: "RESPONSE participants assigned to ruxolitinib", containedIn: "mpn-response-itt", n: 110 },
      { id: "p108-response-best", description: "RESPONSE participants assigned to best available therapy", containedIn: "mpn-response-itt", n: 112 },
      { id: "p108-response-cross", description: "RESPONSE participants who switched from best available therapy to ruxolitinib", containedIn: "p108-response-best", n: 98 },
      { id: "p108-response-primary", description: "RESPONSE participants with composite response at week 32 on ruxolitinib", containedIn: "p108-response-rux", n: 25 },
      { id: "p108-response-chr", description: "RESPONSE participants with complete haematological remission at week 32 on ruxolitinib", containedIn: "p108-response-rux", n: 26 },
      { id: "p108-response-control", description: "RESPONSE participants with haematocrit control at week 32 on ruxolitinib", containedIn: "p108-response-rux", n: 66 },
      { id: "p108-response-clinical", description: "RESPONSE participants with overall clinicohaematological response at week 32 on ruxolitinib", containedIn: "p108-response-rux", n: 70 },
      { id: "p108-response-volume", description: "RESPONSE participants with spleen volume response at week 32 on ruxolitinib", containedIn: "p108-response-rux", n: 44 },
      { id: "p108-response-original-evaluable", description: "Evaluable patients after week 80 in the original ruxolitinib group", containedIn: "p108-response-rux", n: 94 },
      { id: "p108-response-crossover-evaluable", description: "Evaluable patients after week 80 in the crossover ruxolitinib group", containedIn: "p108-response-cross", n: 79 },
      { id: "p108-response-safety", description: "RESPONSE safety analysis before crossover by treatment received", containedIn: "mpn-response-itt" },
    ],
  },
};

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p108-basket-stable", "msi", "objective-response", "case", "In the MSI-high case, disease shrank by 7% after 2.1 months on pembrolizumab, consistent with stable disease."],
  ["p108-basket-response", "msi", "objective-response", "case", "In the MSI-high case, disease shrank by 34% after 4.1 months on pembrolizumab, consistent with a confirmed partial response."],
  ["p108-basket-maximum", "msi", "objective-response", "case", "The maximum recorded change in the MSI-high case was −36% on pembrolizumab."],
  ["p108-basket-surgery", "msi", "treatment-received", "surgery", "After 8.1 months of pembrolizumab, surgery found residual cancer with clear margins."],
  ["p108-basket-followup", "msi", "disease-free-survival", "surgery", "Pembrolizumab stopped after surgery because no measurable disease remained. The patient was disease free 38.7 months after enrolment."],
  ["p108-basket-progression-2", "platinum", "clinical-progression", "case", "After 1.7 months of pembrolizumab, the left inguinal lymph nodes increased by 50% in this microsatellite-stable case."],
  ["p108-basket-death-2", "platinum", "overall-survival", "later", "This patient with microsatellite-stable cancer died 8.3 months after starting pembrolizumab."],
  ["p108-basket-progression-3", "platinum", "clinical-progression", "case", "After 2.9 months of pembrolizumab, the measurable disease increased by 172% in this microsatellite-stable case."],
  ["p108-basket-death-3", "platinum", "overall-survival", "later", "This patient with microsatellite-stable cancer died 3.8 months after starting pembrolizumab."],
  ["p108-basket-mss", "platinum", "clinical-progression", "case", "Both microsatellite-stable tumours progressed on pembrolizumab."],
  ["p108-basket-tox-1", "msi", "adverse-event", "caseSafety", "The case report described grade 2 hypothyroidism during pembrolizumab. The authors reported no treatment-related toxicity of grade 3 or worse across the series."],
  ["p108-basket-tox-2", "platinum", "adverse-event", "caseSafety", "The case report described grade 2 maculopapular rash during pembrolizumab."],
  ["p108-basket-tox-3", "platinum", "adverse-event", "caseSafety", "The case report described grade 2 anorexia during pembrolizumab."],
  ["p108-immune-free-30", "tn", "adverse-event", "retrospective", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), at 30 days from starting pembrolizumab an estimated 98% remained free of an immune-related adverse event."],
  ["p108-immune-free-60", "tn", "adverse-event", "retrospective", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), at 60 days from starting pembrolizumab an estimated 91% remained free of an immune-related adverse event."],
  ["p108-immune-free-120", "tn", "adverse-event", "retrospective", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), at 120 days from starting pembrolizumab an estimated 82% remained free of an immune-related adverse event."],
  ["p108-immune-free-180", "tn", "adverse-event", "retrospective", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), at 180 days from starting pembrolizumab an estimated 75% remained free of an immune-related adverse event."],
  ["p108-immune-multiple", "tn", "adverse-event", "retrospective", "In the Jayan et al. two-centre cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), 18 of 233 patients (8%) experienced multiple immune-related adverse events."],
  ["p108-immune-severe", "tn", "adverse-event", "retrospective", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), 26 grade 3 or higher immune-related adverse events occurred in 24 of 233 patients (10.3%)."],
  ["p108-immune-stop", "tn", "treatment-discontinuation", "retrospective", "In the Jayan et al. cohort (early triple-negative breast cancer), during a median follow-up of 437 days, 14% stopped pembrolizumab because of immune-related adverse events."],
  ["p108-immune-association-race", "tn", "adverse-event", "association", "In the Jayan et al. cohort (early triple-negative breast cancer on pembrolizumab), there was no clear association between race or ethnicity and immune-related toxicity (P = 0.49)."],
  ["p108-immune-association-stage", "tn", "adverse-event", "association", "In the Jayan et al. cohort (early triple-negative breast cancer on pembrolizumab), there was no clear association between clinical tumour stage and immune-related toxicity (P = 0.56)."],
  ["p108-immune-association-grade", "tn", "adverse-event", "association", "In the Jayan et al. cohort (early triple-negative breast cancer on pembrolizumab), there was no clear association between tumour grade and immune-related toxicity (P = 0.09)."],
  ["p108-immune-association-age", "tn", "adverse-event", "association", "In the Jayan et al. cohort (early triple-negative breast cancer on pembrolizumab), there was no clear association between age at diagnosis and immune-related toxicity (P = 0.73)."],
  ["p108-immune-association-bmi", "tn", "adverse-event", "association", "In the Jayan et al. cohort (early triple-negative breast cancer on pembrolizumab), there was no clear association between baseline body mass index and immune-related toxicity (P = 0.21)."],
  ["p108-immune-grade-3", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), grade 3 toxicity accounted for 20% of all recorded immune-related adverse events."],
  ["p108-immune-grade-4", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), grade 4 toxicity accounted for 4% of all recorded immune-related adverse events."],
  ["p108-immune-grade-5", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), grade 5 toxicity accounted for 2% of all recorded immune-related adverse events (two patients died after complications of colitis)."],
  ["p108-immune-hospital", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), 26 of 100 immune-related adverse event instances resulted in hospital admission."],
  ["p108-immune-steroids", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), 45 of 100 immune-related adverse event instances required systemic corticosteroids."],
  ["p108-immune-additional", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), 16 of 45 immune-related adverse event instances treated with systemic corticosteroids required additional immunosuppressive therapy."],
  ["p108-immune-improved", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), 37 of 67 immune-related adverse events unresolved at last clinic follow-up (55%) had improved to grade 1."],
  ["p108-immune-onset-all", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time from starting pembrolizumab to first immune-related adverse event among affected patients was 117.5 days."],
  ["p108-immune-onset-cutaneous-rash", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to first cutaneous (rash) immune-related toxicity among affected patients was 241 days."],
  ["p108-immune-onset-endocrine", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to first endocrine immune-related toxicity among affected patients was 125.5 days."],
  ["p108-immune-onset-gastrointestinal", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to first gastrointestinal immune-related toxicity among affected patients was 63.5 days."],
  ["p108-immune-onset-haematologic", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to first haematologic immune-related toxicity among affected patients was 47 days."],
  ["p108-immune-onset-lung-pneumonitis", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to immune-related pneumonitis among affected patients was 331 days."],
  ["p108-immune-onset-musculoskeletal", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to first musculoskeletal immune-related toxicity among affected patients was 206 days."],
  ["p108-immune-onset-nervous-system", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to first nervous system immune-related toxicity among affected patients was 338.5 days."],
  ["p108-immune-onset-other-anaphylaxis", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to immune-related anaphylaxis among affected patients was 167.5 days."],
  ["p108-immune-onset-renal-nephritis", "tn", "adverse-event", "onset", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time to immune-related nephritis among affected patients was 77 days."],
  ["p108-im-events", "im", "disease-free-survival", "dfs", "Recurrence or death occurred in 212 of 406 assigned atezolizumab and 208 of 403 assigned observation."],
  ["p108-im-medians", "im", "disease-free-survival", "dfs", "Median disease-free survival was 19.4 months with atezolizumab and 16.6 with observation. The stratified comparison did not show a clear difference."],
  ["p108-im-pdl", "im", "disease-free-survival", "pdl", "The authors found no clear disease-free survival benefit from atezolizumab by PD-L1 status."],
  ["p108-im-distant", "im", "distant-metastasis", "distant", "Most recurrences were distant. The authors reported no major difference between arms."],
  ["p108-im-deaths", "im", "overall-survival", "os", "At the interim analysis, 118 of 406 assigned atezolizumab and 124 of 403 assigned observation had died."],
  ["p108-im-os", "im", "overall-survival", "os", "At the first interim analysis the hazard ratio for death with atezolizumab versus observation was 0.85. The interval included no difference and formal testing was not allowed."],
  ["p108-im-os-median", "im", "overall-survival", "os", "Median overall survival had not been reached at the interim analysis."],
  ["p108-im-os-12", "im", "overall-survival", "os", "At the interim analysis, estimated survival at 12 months was 88% with atezolizumab and 81% with observation."],
  ["p108-im-os-18", "im", "overall-survival", "os", "At the interim analysis, estimated survival at 18 months was 79% with atezolizumab and 73% with observation."],
  ["p108-im-stopped", "im", "treatment-discontinuation", "disposition", "Discontinuation of assigned treatment or observation was reported for 160 of 406 assigned atezolizumab and 179 of 403 assigned observation."],
  ["p108-im-withdrawal", "im", "treatment-received", "disposition", "Withdrawal from study was reported for 39 of 406 assigned atezolizumab and 50 of 403 assigned observation."],
  ["p108-im-lost", "im", "treatment-received", "disposition", "Loss to follow-up was reported for 7 of 406 assigned atezolizumab and 9 of 403 assigned observation."],
  ["p108-im-later-any", "im", "treatment-received", "laterTx", "Subsequent anticancer therapy was given to 127 of 406 assigned atezolizumab and 138 of 403 assigned observation."],
  ["p108-im-later-chemo", "im", "treatment-received", "laterTx", "Subsequent chemotherapy was given to 108 of 406 assigned atezolizumab and 99 of 403 assigned observation."],
  ["p108-im-later-immune", "im", "treatment-received", "laterTx", "Subsequent immunotherapy was given to 35 of 406 assigned atezolizumab and 84 of 403 assigned observation."],
  ["p108-im-later-targeted", "im", "treatment-received", "laterTx", "Subsequent targeted therapy was given to 22 of 406 assigned atezolizumab and 7 of 403 assigned observation."],
  ["p108-im-complete", "im", "treatment-received", "safety", "Completion of treatment or observation occurred in 197 of 390 in the atezolizumab group and 198 of 397 under observation."],
  ["p108-im-recurrence", "im", "treatment-discontinuation", "safety", "Discontinuation due to recurrence occurred in 113 of 390 in the atezolizumab group and 153 of 397 under observation."],
  ["p108-im-stop", "im", "treatment-discontinuation", "discrepancy", "Discontinuation due to adverse events occurred in 60 of 390 in the atezolizumab group and 6 of 397 under observation."],
  ["p108-im-death-safety", "im", "overall-survival", "safety", "All-cause deaths in the safety analysis occurred in 114 of 390 in the atezolizumab group and 124 of 397 under observation."],
  ["p108-im-any", "im", "adverse-event", "safety", "Any adverse event occurred in 368 of 390 in the atezolizumab group and 313 of 397 under observation."],
  ["p108-im-uti", "im", "adverse-event", "safety", "Grade 3 or 4 urinary tract infection occurred in 31 of 390 in the atezolizumab group and 20 of 397 under observation."],
  ["p108-im-kidney", "im", "adverse-event", "safety", "Grade 3 or 4 pyelonephritis occurred in 12 of 390 in the atezolizumab group and 14 of 397 under observation."],
  ["p108-im-anaemia", "im", "adverse-event", "safety", "Grade 3 or 4 anaemia occurred in 8 of 390 in the atezolizumab group and 7 of 397 under observation."],
  ["p108-im-serious", "im", "adverse-event", "safety", "Serious adverse events occurred in 122 of 390 in the atezolizumab group and 71 of 397 under observation."],
  ["p108-im-special", "im", "adverse-event", "safety", "Grade 3 or 4 adverse events of special interest occurred in 37 of 390 in the atezolizumab group and 4 of 397 under observation."],
  ["p108-im-steroids", "im", "adverse-event", "safety", "Special interest events needing systemic corticosteroids occurred in 10 of 390 in the atezolizumab group and 1 of 397 under observation."],
  ["p108-im-cause-rec", "im", "overall-survival", "death", "Among deaths in the safety analysis, 88 of 114 on atezolizumab and 96 of 124 under observation were attributed to recurrence."],
  ["p108-im-cause-ae", "im", "adverse-event", "death", "Among deaths in the safety analysis, 7 of 114 on atezolizumab and 8 of 124 under observation were attributed to adverse events."],
  ["p108-im-cause-other", "im", "overall-survival", "death", "Among deaths in the safety analysis, 16 of 114 on atezolizumab and 16 of 124 under observation were attributed to other causes."],
  ["p108-im-all-related", "atezo", "adverse-event", "attribution", "Any treatment-related adverse event was reported for 276 of 390 in the atezolizumab group."],
  ["p108-im-severe", "atezo", "adverse-event", "attribution", "Grade 3 or 4 treatment-related adverse events were reported for 63 of 390 in the atezolizumab group."],
  ["p108-im-sae", "atezo", "adverse-event", "attribution", "Serious treatment-related adverse events were reported for 41 of 390 in the atezolizumab group."],
  ["p108-im-fever", "atezo", "adverse-event", "attribution", "Serious treatment-related pyrexia was reported for 6 of 390 in the atezolizumab group."],
  ["p108-im-interrupt", "atezo", "adverse-event", "attribution", "Dose interruption because of adverse events was reported for 127 of 390 in the atezolizumab group."],
  ["p108-im-ae-stop", "atezo", "treatment-discontinuation", "discrepancy", "An adverse event leading to discontinuation was reported for 61 of 390 in the atezolizumab group."],
  ["p108-im-colitis-stop", "atezo", "treatment-discontinuation", "attribution", "Discontinuation for colitis was reported for 6 of 390 in the atezolizumab group."],
  ["p108-im-itch-stop", "atezo", "treatment-discontinuation", "attribution", "Discontinuation for itching was reported for 4 of 390 in the atezolizumab group."],
  ["p108-im-prognosis-pdl", "obs", "disease-free-survival", "prognosis", "The exploratory analysis identified lower PD-L1 status as a prognostic factor for disease-free survival under observation."],
  ["p108-im-prognosis-stage", "obs", "disease-free-survival", "prognosis", "The exploratory analysis identified higher tumour stage as a prognostic factor for disease-free survival under observation."],
  ["p108-im-prognosis-node", "obs", "disease-free-survival", "prognosis", "The exploratory analysis identified positive nodal status as a prognostic factor for disease-free survival under observation."],
  ["p108-response-composite", "pv", "objective-response", "recount", "The follow-up report gives week 32 composite response in 23% with ruxolitinib and 1% with best available therapy."],
  ["p108-response-hct", "pv", "objective-response", "recount", "The follow-up report gives haematocrit control in 60% with ruxolitinib and 19% with best available therapy."],
  ["p108-response-spleen", "pv", "objective-response", "recount", "In the follow-up report, 40% on ruxolitinib and 1% on best available therapy had a spleen response."],
  ["p108-response-hr", "pv", "overall-survival", "crossover", "The exploratory hazard ratio for death was 0.95 for ruxolitinib versus best available therapy. The 95% confidence interval ran from 0.38 to 2.41."],
  ["p108-response-deaths", "pv", "overall-survival", "crossover", "There were ten deaths after assignment to ruxolitinib and nine after assignment to best available therapy."],
  ["p108-response-events", "pv", "overall-survival", "crossover", "At week 256, each arm had eight events. There were 77 still at risk with ruxolitinib and 71 with best available therapy."],
  ["p108-response-dose-down", "rux", "treatment-received", "dose", "Dose reduction or interruption occurred in 68 of 110 assigned ruxolitinib."],
  ["p108-response-dose-up", "rux", "treatment-received", "dose", "Dose increase occurred in 88 of 110 assigned ruxolitinib."],
  ["p108-response-switch", "best", "treatment-received", "switch", "Of 112 assigned best available therapy, 98 switched to ruxolitinib."],
  ["p108-response-switch-time", "best", "treatment-received", "switch", "Median time to switching from best available therapy to ruxolitinib was 34.7 weeks."],
  ["p108-response-ineffective", "best", "treatment-discontinuation", "switch", "Lack of efficacy led 100 of 112 patients to discontinue best available therapy."],
  ["p108-response-cross-down", "cross", "treatment-received", "switch", "Dose reduction or interruption occurred in 66 of 98 after crossover to ruxolitinib."],
  ["p108-response-cross-up", "cross", "treatment-received", "switch", "Dose increase occurred in 68 of 98 after crossover to ruxolitinib."],
  ["p108-response-original-complete", "rux", "treatment-received", "dose", "Completion of study treatment was reported for 72 of 110 in the original ruxolitinib group."],
  ["p108-response-original-tox", "rux", "treatment-discontinuation", "dose", "Discontinuation for adverse events was reported for 16 of 110 in the original ruxolitinib group."],
  ["p108-response-original-progression", "rux", "treatment-discontinuation", "dose", "Discontinuation for disease progression was reported for 12 of 110 in the original ruxolitinib group."],
  ["p108-response-original-choice", "rux", "treatment-discontinuation", "dose", "Discontinuation by patient choice was reported for 6 of 110 in the original ruxolitinib group."],
  ["p108-response-original-hb", "rux", "adverse-event", "exposure", "Four patients in the original ruxolitinib group had new or worsening grade 3 or 4 haemoglobin abnormalities."],
  ["p108-response-original-death", "rux", "adverse-event", "fatal", "Two patients died on ruxolitinib. Investigators attributed the gastric cancer death to treatment."],
  ["p108-response-original-jak", "rux", "objective-response", "marker", "The mean change in mutant allele burden was −38% in the original ruxolitinib group with paired measurements."],
  ["p108-response-crossover-complete", "cross", "treatment-received", "switch", "Completion of study treatment was reported for 64 of 98 in the crossover ruxolitinib group."],
  ["p108-response-crossover-tox", "cross", "treatment-discontinuation", "switch", "Discontinuation for adverse events was reported for 16 of 98 in the crossover ruxolitinib group."],
  ["p108-response-crossover-progression", "cross", "treatment-discontinuation", "switch", "Discontinuation for disease progression was reported for 9 of 98 in the crossover ruxolitinib group."],
  ["p108-response-crossover-choice", "cross", "treatment-discontinuation", "switch", "Discontinuation by patient choice was reported for 6 of 98 in the crossover ruxolitinib group."],
  ["p108-response-crossover-hb", "cross", "adverse-event", "exposure", "Four patients in the crossover ruxolitinib group had new or worsening grade 3 or 4 haemoglobin abnormalities."],
  ["p108-response-crossover-death", "cross", "adverse-event", "fatal", "Four patients died on ruxolitinib after crossover. Investigators attributed none of these deaths to treatment."],
  ["p108-response-crossover-jak", "cross", "objective-response", "marker", "The mean change in mutant allele burden was −23% in the crossover ruxolitinib group with paired measurements."],
  ["p108-response-best-jak", "best", "objective-response", "marker", "With best available therapy, the mean change in mutant allele burden at week 32 was 1.18%."],
  ["p108-response-primary-progression", "rux", "clinical-progression", "responders", "Of 25 patients with composite response on ruxolitinib, 6 progressed during follow-up."],
  ["p108-response-primary-durability", "rux", "objective-response", "responders", "Among those with composite response on ruxolitinib at week 32, the estimated chance of maintaining it for another 224 weeks was 74%."],
  ["p108-response-primary-median", "rux", "objective-response", "responders", "Median duration of composite response had not been reached in the ruxolitinib responders."],
  ["p108-response-chr-progression", "rux", "clinical-progression", "responders", "Of 26 patients with complete haematological remission on ruxolitinib, 10 progressed during follow-up."],
  ["p108-response-chr-durability", "rux", "complete-response", "responders", "Among those with complete haematological remission on ruxolitinib at week 32, the estimated chance of maintaining it for another 224 weeks was 55%."],
  ["p108-response-control-progression", "rux", "clinical-progression", "responders", "Of 66 patients with haematocrit control on ruxolitinib, 16 progressed during follow-up."],
  ["p108-response-control-durability", "rux", "objective-response", "responders", "Among those with haematocrit control on ruxolitinib at week 32, the estimated chance of maintaining it for another 224 weeks was 73%."],
  ["p108-response-clinical-progression", "rux", "clinical-progression", "responders", "Of 70 patients with overall clinicohaematological response on ruxolitinib, 21 progressed during follow-up."],
  ["p108-response-clinical-durability", "rux", "objective-response", "responders", "Among those with overall clinicohaematological response on ruxolitinib at week 32, the estimated chance of maintaining it for another 224 weeks was 67%."],
  ["p108-response-clinical-median", "rux", "objective-response", "responders", "Median duration of overall clinicohaematological response had not been reached in the ruxolitinib responders."],
  ["p108-response-volume-durability", "rux", "objective-response", "responders", "Among those with spleen volume response on ruxolitinib at week 32, the estimated chance of maintaining it for another 224 weeks was 72%."],
  ["p108-response-original-free", "rux", "treatment-received", "evaluable", "In the original ruxolitinib group, 78 of 94 evaluable patients needed no phlebotomies over the late follow-up interval."],
  ["p108-response-original-frequent", "rux", "treatment-received", "evaluable", "In the original ruxolitinib group, 6 of 94 evaluable patients needed at least three phlebotomies over the late follow-up interval."],
  ["p108-response-crossover-free", "cross", "treatment-received", "evaluable", "In the crossover ruxolitinib group, 69 of 79 evaluable patients needed no phlebotomies over the late follow-up interval."],
  ["p108-response-crossover-frequent", "cross", "treatment-received", "evaluable", "In the crossover ruxolitinib group, 6 of 79 evaluable patients needed at least three phlebotomies over the late follow-up interval."],
  ["p108-response-switch-control", "cross", "objective-response", "switch", "After 32 weeks on ruxolitinib, 63 of 98 crossover patients had haematocrit control."],
  ["p108-response-wbc", "rux", "objective-response", "evaluable", "Among those with an elevated baseline white blood cell count, 36 of 87 reached the reported threshold by week 256."],
  ["p108-response-platelet", "rux", "objective-response", "evaluable", "Among those with an elevated baseline platelet count, 25 of 54 reached the reported threshold by week 256."],
  ["p108-response-itch", "rux", "quality-of-life", "itch", "On ruxolitinib, 42 patients (40%) reported sustained improvement in itching through week 256."],
  ["p108-response-nonresponders", "pv", "treatment-received", "nonresponse", "In a cited subanalysis of nonresponders, median time to subsequent phlebotomy eligibility was 52 weeks with ruxolitinib and 21 with best available therapy."],
  ["p108-response-fatal", "best", "adverse-event", "exposure", "No patient died while receiving best available therapy."],
  ["p108-response-decrease", "exposure", "objective-response", "exposure", "Spleen volume decreased at some point in 89% on ruxolitinib and 49% on best available therapy."],
  ["p108-response-decrease-cross", "cross", "objective-response", "switch", "Spleen volume decreased at some point in 86% after crossover."],
  ["p108-response-fatal-pneumonia", "cross", "adverse-event", "fatal", "The crossover group had 2 fatal cases of pneumonia."],
  ["p108-response-fatal-haemorrhage", "cross", "adverse-event", "fatal", "The crossover group had 1 fatal case of central nervous system haemorrhage."],
  ["p108-response-fatal-shock", "cross", "adverse-event", "fatal", "The crossover group had 1 fatal case of hypovolaemic shock."],
  ["p108-im-site", "im", "disease-free-survival", "pdl", "The authors reported no significant disease-free survival benefit from atezolizumab in the prespecified subgroups by primary tumour site."],
  ["p108-im-nodes", "im", "disease-free-survival", "pdl", "The authors reported no significant disease-free survival benefit from atezolizumab in the prespecified subgroups by nodal status."],
  ["p108-im-special-deaths", "im", "adverse-event", "safety", "No adverse event of special interest led to death in either safety group."],
  ["p108-immune-simultaneous", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer on pembrolizumab), two patients experienced simultaneous severe immune-related adverse events: one with endocrine and nervous system toxicity and one with gastrointestinal and haematologic toxicity."],
  ["p108-immune-gi-admission", "tn", "adverse-event", "events", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), 11 of the 26 immune-related adverse event instances leading to hospital admission were gastrointestinal."],
  ["p108-immune-followup", "tn", "adverse-event", "duration", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time from onset to last clinic visit for unresolved immune-related adverse events was 271 days."],
  ["p108-immune-resolution", "tn", "adverse-event", "duration", "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), median time from onset to resolution for immune-related adverse events that resolved was 81 days."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id?.startsWith("p108-") && "endpointType" in r ? [[r.id, r] as const] : []));

// Keep the treatment columns separate from crossover exposure. Each rate
// comes from the printed cell, including zeros. Never sum toxicity rows.
for (const [id, r] of results) {
  if (r.kind === "incidence-rate") {
    const [first, second] = r.groups;
    const endpoint = r.endpoint.startsWith("Transformation") ? "clinical-progression" : "adverse-event";
    const reading = second
      ? first.rate + " with ruxolitinib and " + second.rate + " with best available therapy"
      : first.rate + " after switching to ruxolitinib";
    const [category, event] = r.endpoint.split(": ");
    const label = event ? event.toLowerCase() + " (" + category.toLowerCase() + ")" : category.toLowerCase();
    readings.push([id, second ? "exposure" : "cross", endpoint, second ? "rates" : "switchRates",
      "For " + label + ", the rate per " + r.perPersonYears + " patient-years was " + reading + "."]);
  }
  if (r.kind !== "observed-proportion" || r.source.location !== "Table 2") continue;
  const { numerator, denominator } = r.groups[0];
  if (id.startsWith("p108-immune-")) {
    const verb = numerator === 1 ? "was" : "were";
    const category = r.endpoint.split(": ")[1].toLowerCase().replace(/ events$/, "");
    readings.push([id, "tn", "adverse-event", "events",
      "In the Jayan et al. cohort (early triple-negative breast cancer treated with pembrolizumab and chemotherapy), " + numerator + " of " + denominator + " grade 3 or higher immune-related adverse events " + verb + " classified as " + category + "."]);
  } else {
    readings.push([id, "atezo", "adverse-event", "attribution",
      "Investigators reported " + r.endpoint.toLowerCase() + " in " + numerator + " of " + denominator + " people in the atezolizumab safety group."]);
  }
}

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 108 result " + result);
  const { slice, situation, population, comparatorKind, ...arms }: Design = designs[route];
  const extra = additions[slice];
  const id = result + "-claim";
  const limit = limits[limitation];
  const single = comparatorKind === "none";
  const randomized = r.groupBasis === "assigned-treatment" && !r.subgroup && r.endpointType !== "safety"
    && (r.kind === "relative-effect" || r.kind === "median-time-to-event" || r.kind === "landmark-rate");
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "exploratory") applicability.analysis = limit;
  if (r.maturity?.final === false) applicability.immature = limit;
  if (randomized && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  extra.bindings.push({ result, population: population ?? situation, endpoint, comparatorKind, ...arms });
  extra.claims.push({
    id, statement, situation, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: r.endpointType === "safety" ? "safety" : randomized ? "effect" : route === "obs" ? "prognosis" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: route === "obs" ? "prognostic-association" : single ? "single-arm"
        : randomized ? "randomized-comparison" : r.groupBasis === "received-treatment" ? "observational-comparison" : "rate-description",
    }, ...(result === "p108-immune-severe" ? [{
      result: "rw-two-centre-grade3-irae-events", direction: "supports" as const, inference: "rate-description" as const,
      applicability: {}, overlapNote: "The abstract counts events in the same patients. The manuscript distinguishes affected patients from events.",
    }] : [])],
  });
  extra.defeaters.push({
    id: id + (single ? "-no-control" : "-limit"), target: { claim: id }, basis: { result },
    kind: single ? "undermining" : "undercutting", status: single ? "open" : "residual",
    statement: single ? "There is no concurrent control for this analysis. " + limit : limit,
  });
}

export function appendPool108(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
