import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { paperResults } from "../paper-results";
import { arms as bladder } from "./nmibc-treatment/bindings";
import { high } from "./nmibc-treatment/situations";
import { arms as gtn } from "./gtn-treatment/bindings";
import { intermediate } from "./gtn-treatment/situations";
import { arms as skin } from "./cutaneous-scc-merkel/bindings";
import { firstLineMcc } from "./cutaneous-scc-merkel/situations";
import { arms as cll } from "./cll-treatment/bindings";
import { relapsedVenetoclaxNaive } from "./cll-treatment/situations";
import batch from "../paper-results-fulltext-pool64-floor-2026-12.json";

// SHA-256 of the Europe PMC fullTextXML responses. Separate cells or text
// split by JATS markup use source and context with their own locators.
// PMC12353837  a29fe164b50acc447ca8d08520c0d9d07718c23ecb4cebf08954e9578b82a078
// PMC6461960  3573954b9d05e2f36aff9eaae1ed294f24e02d7d24b24b4ac9e85f9330ae2aa9
// PMC8061836  43f5b860d403a1298ba185558677af2558eb5b231aff541f35f7ab346fb6377b
// PMC9412011  7c0e1ebab8636a6b541c20c8dc61f0a45b2b3870fb2651767b3518c345637a54

const limits = {
  primary: "The trial was open label. Investigators counted high-grade recurrence, progression, persistent carcinoma in situ or death as an event.",
  central: "Blinded review was a sensitivity analysis. Its interval includes no difference and the one-sided test missed the stated threshold.",
  induction: "Both the antibody and the BCG schedule differed between arms. The interval includes no difference.",
  interim: "Overall survival follow-up was ongoing. Few deaths had occurred and the analysis could not establish a survival difference.",
  subset: "These subgroups were prespecified and can overlap. The report gives no test showing that the treatment effect differs by subgroup.",
  biopsy: "This analysis was confined to patients with carcinoma in situ. Some patients did not have a confirmatory biopsy.",
  responders: "Only patients with an investigator-assessed complete response contributed. Randomisation does not protect a comparison selected by response.",
  completion: "Stopping for toxicity and stopping for lack of benefit both affect treatment completion.",
  quality: "Patients knew their treatment. Mean changes at treatment end can miss individual symptoms or changes after treatment stopped.",
  safety: "These figures cover patients who started therapy. Investigators in an open-label trial assessed whether events were treatment related.",
  schedule: "Both groups received sasanlimab. The BCG schedules and exposure times differed, and these descriptive figures do not isolate the effect of sasanlimab.",
  series: "This retrospective series spans several decades of changing treatment. Follow-up varied widely.",
  care: "Patients could receive both surgery and chemotherapy. Stage and other clinical factors influenced selection.",
  stage: "The stage groups were small. Few patients contributed to the later years of follow-up.",
  crude: "The unadjusted association does not account for other prognostic factors or differences in care.",
  model: "Few deaths informed the multivariable model. Estimates are imprecise and do not show that treatment changed survival.",
  interval: "Time since pregnancy is a prognostic factor. The small groups and treatment differences limit interpretation.",
  era: "The cohorts were treated in different eras. Timing since pregnancy, follow-up and treatments differed, so this cannot isolate the effect of more intensive chemotherapy.",
  response: "Central review assessed the best response. Tumour measurements alone cannot establish longer survival.",
  duration: "Only responders contributed. The time from treatment start and the time from first response answer different questions.",
  survival: "The trial was small and some patients were still alive or progression free when observation ended.",
  selection: "Patients had to survive long enough to enter this group. The observed survival cannot establish a benefit from continuing treatment.",
  risk: "Performance status was measured at baseline. This exploratory association may reflect other differences in prognosis.",
  completionM: "Treatment could end for several reasons, including progression, toxicity or a confirmed complete response. Completion alone does not measure efficacy.",
  toxicity: "Investigators assessed treatment attribution. Stopping for any adverse event differs from stopping for one attributed to pembrolizumab.",
  salvage: "This small group was selected by progression after initial disease control. Subsequent treatment varied and depended on fitness for therapy.",
  update: "This is the five-year MURANO update. The authors treated the tests as descriptive, and later follow-up of the same trial is available.",
  next: "Clinical decisions affect when patients start further treatment. The update allocated no formal significance threshold to this comparison.",
  selected: "These patients were selected after randomisation. Outcomes in this subset cannot establish a treatment effect.",
  genetics: "These are prognostic associations within the venetoclax arm. They do not test whether treatment benefit differs by marker.",
  reversed: "The publication prints the bounds of the genomic complexity hazard ratio interval in reverse order. The medians describe prognosis within the venetoclax arm.",
  marker: "Residual disease status was measured during or after treatment. These groups differ in prognosis and cannot establish the benefit of changing treatment on the basis of the test.",
  conversion: "This analysis begins at documented conversion. Testing intervals affect when conversion is detected, and the result cannot establish when to start treatment.",
  newCancer: "Only additional malignancies since the prior update were counted. Post-treatment safety surveillance was selective and cannot establish causation.",
  richter: "These counts provide no adjustment for observation time or competing outcomes. Few cases occurred.",
};

const additions: Record<string, SliceAddition> = {
  "nmibc-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p64-crest-bc", description: "CREST arms B and C, sharing the maintenance BCG control with the primary comparison", trial: "nct04165317", overlapsWith: ["nmibc-crest"] },
      { id: "p64-crest-safety", description: "CREST participants who began treatment in arms A and C", containedIn: "nmibc-crest", trial: "nct04165317" },
      { id: "p64-crest-bc-safety", description: "CREST participants who began treatment in arms B and C", containedIn: "p64-crest-bc", trial: "nct04165317", overlapsWith: ["p64-crest-safety"] },
      { id: "p64-crest-ab-safety", description: "CREST treated participants in the two sasanlimab arms", trial: "nct04165317", overlapsWith: ["p64-crest-safety", "p64-crest-bc-safety"] },
      { id: "p64-crest-cis", description: "CREST arms A and C with carcinoma in situ at randomisation", containedIn: "nmibc-crest", trial: "nct04165317" },
      { id: "p64-crest-t1", description: "CREST arms A and C with T1 disease at randomisation", containedIn: "nmibc-crest", trial: "nct04165317", overlapsWith: ["p64-crest-cis"] },
      { id: "p64-crest-respond", description: "CREST participants with an investigator-assessed complete response", containedIn: "p64-crest-cis", trial: "nct04165317" },
    ],
  },
  "gtn-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p64-uk-stage-i", description: "UK series, FIGO stage I", containedIn: "gtn-froeling" },
      { id: "p64-uk-stage-iii", description: "UK series, FIGO stage III", containedIn: "gtn-froeling" },
      { id: "p64-uk-stage-iv", description: "UK series, FIGO stage IV", containedIn: "gtn-froeling" },
      { id: "p64-uk-late-i", description: "UK series, Stage I presenting beyond 48 months from pregnancy", n: 9, containedIn: ["p64-uk-stage-i", "p64-uk-long"] },
      { id: "p64-uk-late-iii", description: "UK series, Stage III presenting beyond 48 months from pregnancy", n: 10, containedIn: ["p64-uk-stage-iii", "p64-uk-long"] },
      { id: "p64-uk-long", description: "UK series, interval of at least 48 months from antecedent pregnancy", containedIn: "gtn-froeling", overlapsWith: ["p64-uk-stage-i", "p64-uk-stage-iii", "p64-uk-stage-iv"] },
    ],
  },
  "cutaneous-scc-merkel": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p64-mcc-responders", description: "KEYNOTE-017 participants with complete or partial response", n: 29, containedIn: "csccm-kn17", trial: "keynote-017" },
      { id: "p64-mcc-resistance", description: "KEYNOTE-017 patients who progressed after response or stable disease", n: 11, containedIn: "csccm-kn17", trial: "keynote-017", overlapsWith: ["p64-mcc-responders"] },
      { id: "p64-mcc-salvage", description: "Patients treated again after acquired resistance", n: 10, containedIn: "p64-mcc-resistance", trial: "keynote-017" },
    ],
  },
  "cll-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p64-murano-ven", description: "MURANO venetoclax and rituximab arm", n: 194, containedIn: "cll-murano", trial: "murano" },
      { id: "p64-murano-br", description: "MURANO bendamustine and rituximab arm", n: 195, containedIn: "cll-murano", trial: "murano" },
      { id: "p64-murano-complete", description: "Completed venetoclax without progression", n: 130, containedIn: "p64-murano-ven", trial: "murano" },
      { id: "p64-murano-umrd", description: "Undetectable blood MRD at the end of venetoclax", n: 83, containedIn: "p64-murano-assessed", trial: "murano" },
      { id: "p64-murano-conversion", description: "Confirmed MRD conversion after undetectable MRD", n: 47, containedIn: "p64-murano-umrd", trial: "murano" },
      { id: "p64-murano-low", description: "Low positive blood MRD at the end of venetoclax", n: 23, containedIn: "p64-murano-assessed", trial: "murano" },
      { id: "p64-murano-pd", description: "MURANO participants who experienced progression", containedIn: "cll-murano", trial: "murano", overlapsWith: ["p64-murano-ven", "p64-murano-br"] },
      { id: "p64-murano-after-ven", description: "Subsequent therapy after venetoclax and rituximab", n: 67, containedIn: ["p64-murano-subsequent", "p64-murano-ven"], trial: "murano" },
      { id: "p64-murano-after-br", description: "Subsequent therapy after bendamustine and rituximab", n: 123, containedIn: ["p64-murano-subsequent", "p64-murano-br"], trial: "murano" },
      { id: "p64-murano-assessed", description: "Venetoclax completers with blood MRD results at end of treatment", containedIn: "p64-murano-complete", trial: "murano" },
      { id: "p64-murano-subsequent", description: "MURANO participants given subsequent therapy after progression", containedIn: "p64-murano-pd", trial: "murano" },
    ],
  },
};

type Design = {
  slice: string;
  situation: Situation;
} & Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen">;

const crest = { slice: "nmibc-treatment", situation: high, intervention: bladder.crest, comparatorKind: "active" as const };
const uk = { slice: "gtn-treatment", situation: intermediate };
const murano = { slice: "cll-treatment", situation: relapsedVenetoclaxNaive };
const designs = {
  ac: { ...crest, comparator: bladder.bcg, regimen: "Sasanlimab versus no sasanlimab with BCG induction and maintenance in both arms" },
  bc: { ...crest, comparator: bladder.bcg, regimen: "Sasanlimab and induction BCG alone versus induction and maintenance BCG" },
  ab: { ...crest, comparator: bladder.crest, regimen: "Sasanlimab with induction and maintenance BCG versus sasanlimab with induction BCG alone" },
  uk: { ...uk, intervention: [], comparatorKind: "none" },
  interval: { ...uk, intervention: gtn.long, comparator: gtn.short, comparatorKind: "active" },
  era: { ...uk, intervention: [{ kind: "strategy", id: "later-uk-treatment-era" }],
    comparator: [{ kind: "strategy", id: "earlier-uk-treatment-era" }], comparatorKind: "active", regimen: "UK care in 2007–2014 versus 1976–2006" },
  mcc: { slice: "cutaneous-scc-merkel", situation: firstLineMcc, ...skin.pembrolizumab },
  both: { ...murano, ...cll.murano, comparatorKind: "active" },
  ven: { ...murano, intervention: cll.murano.intervention, comparatorKind: "none" },
} satisfies Record<string, Design>;

const readings: [string, keyof typeof designs, Endpoint, keyof typeof limits, string][] = [
  ["p64-crest-efs", "ac", "event-free-survival", "primary", "Adding sasanlimab to induction and maintenance BCG gave a hazard ratio of 0.68 for an investigator-assessed event (95% CI 0.49 to 0.94)."],
  ["p64-crest-central", "ac", "event-free-survival", "central", "Blinded central review gave an event-free survival hazard ratio of 0.75 (95% CI 0.52 to 1.06) for adding sasanlimab to induction and maintenance BCG."],
  ["p64-crest-induction", "bc", "event-free-survival", "induction", "With sasanlimab and induction BCG alone versus induction and maintenance BCG, the hazard ratio for an event was 1.16 (95% CI 0.87 to 1.55)."],
  ["p64-crest-os", "ac", "overall-survival", "interim", "For adding sasanlimab to induction and maintenance BCG, the interim hazard ratio for death was 1.13 (95% CI 0.68 to 1.87)."],
  ["p64-crest-induction-os", "bc", "overall-survival", "interim", "For sasanlimab with induction BCG alone versus induction and maintenance BCG, the interim hazard ratio for death was 1.07 (95% CI 0.64 to 1.79)."],
  ["p64-crest-efs-median", "ac", "event-free-survival", "primary", "With median follow-up of 36.3 months, median event-free survival had not been reached in either maintenance BCG arm."],
  ["p64-crest-os-median", "ac", "overall-survival", "interim", "With median follow-up of 40.9 months, median overall survival had not been reached in either maintenance BCG arm."],
  ["p64-crest-cis-efs", "ac", "event-free-survival", "subset", "Among patients with carcinoma in situ at randomisation, the event-free survival hazard ratio for adding sasanlimab to induction and maintenance BCG was 0.53 (95% CI 0.29 to 0.98)."],
  ["p64-crest-cis-landmark", "ac", "event-free-survival", "subset", "In patients with carcinoma in situ at randomisation, estimated event-free survival at 36 months was 83% with sasanlimab plus induction and maintenance BCG and 71.8% with induction and maintenance BCG alone."],
  ["p64-crest-t1-efs", "ac", "event-free-survival", "subset", "Among patients with T1 disease at randomisation, the event-free survival hazard ratio for adding sasanlimab to induction and maintenance BCG was 0.63 (95% CI 0.41 to 0.96)."],
  ["p64-crest-t1-landmark", "ac", "event-free-survival", "subset", "In patients with T1 disease at randomisation, estimated event-free survival at 36 months was 81.3% with sasanlimab plus induction and maintenance BCG and 72.2% with induction and maintenance BCG alone."],
  ["p64-crest-cr", "ac", "complete-response", "biopsy", "Among patients with carcinoma in situ, complete response was recorded in 89.8% with sasanlimab plus induction and maintenance BCG and 85.2% with induction and maintenance BCG alone."],
  ["p64-crest-biopsy", "ac", "complete-response", "biopsy", "Among patients with carcinoma in situ, 84.8% with sasanlimab plus induction and maintenance BCG and 84.0% with induction and maintenance BCG alone had a confirmatory biopsy."],
  ["p64-crest-central-cr", "ac", "complete-response", "responders", "Central biopsy review confirmed 86.6% of investigator-assessed complete responses with sasanlimab plus induction and maintenance BCG and 85.7% with induction and maintenance BCG alone."],
  ["p64-crest-durable", "ac", "complete-response", "responders", "At 36 months from first complete response, 91.7% of responders with sasanlimab plus induction and maintenance BCG and 67.7% with induction and maintenance BCG alone were estimated to remain in response."],
  ["p64-crest-completion", "ac", "treatment-received", "completion", "At two years, 48.6% completed BCG with sasanlimab and 57.8% completed BCG without it."],
  ["p64-crest-quality", "ac", "quality-of-life", "quality", "At treatment end, the mean change in global health score was −5.7 points with sasanlimab plus induction and maintenance BCG and −1.0 point with induction and maintenance BCG alone."],
  ["p64-crest-ac-any", "ac", "adverse-event", "safety", "Treatment-related adverse events of any grade occurred in 87.1% with sasanlimab plus BCG induction and maintenance and 70.2% with induction and maintenance BCG alone."],
  ["p64-crest-ac-severe", "ac", "adverse-event", "safety", "Grade 3 or higher treatment-related adverse events occurred in 29.1% with sasanlimab plus BCG induction and maintenance and 6.3% with induction and maintenance BCG alone."],
  ["p64-crest-ac-stop", "ac", "treatment-discontinuation", "safety", "BCG discontinuation due to treatment-related adverse events occurred in 16.9% with sasanlimab plus BCG induction and maintenance and 8.6% with induction and maintenance BCG alone."],
  ["p64-crest-bc-any", "bc", "adverse-event", "safety", "Treatment-related adverse events of any grade occurred in 79% with sasanlimab plus BCG induction only and 70.2% with induction and maintenance BCG alone."],
  ["p64-crest-bc-severe", "bc", "adverse-event", "safety", "Grade 3 or higher treatment-related adverse events occurred in 21.8% with sasanlimab plus BCG induction only and 6.3% with induction and maintenance BCG alone."],
  ["p64-crest-bc-stop", "bc", "treatment-discontinuation", "safety", "BCG discontinuation due to treatment-related adverse events occurred in 2.3% with sasanlimab plus BCG induction only and 8.6% with induction and maintenance BCG alone."],
  ["p64-crest-stop-sas", "ab", "treatment-discontinuation", "schedule", "Sasanlimab discontinuation due to treatment-related adverse events occurred in 26.3% with sasanlimab and induction plus maintenance BCG and 16.7% with sasanlimab and induction BCG only."],
  ["p64-crest-immune", "ab", "adverse-event", "schedule", "Immune-related adverse events of any grade occurred in 42.6% with sasanlimab and induction plus maintenance BCG and 46.8% with sasanlimab and induction BCG only."],
  ["p64-crest-immune-severe", "ab", "adverse-event", "schedule", "Grade 3 or higher immune-related adverse events occurred in 15.7% with sasanlimab and induction plus maintenance BCG and 14.1% with sasanlimab and induction BCG only."],
  ["p64-crest-thyroid", "ab", "adverse-event", "schedule", "Immune-related thyroid disorders occurred in 17.7% with sasanlimab and induction plus maintenance BCG and 20.4% with sasanlimab and induction BCG only."],
  ["p64-crest-rash", "ab", "adverse-event", "schedule", "Immune-related rash occurred in 13.1% with sasanlimab and induction plus maintenance BCG and 13.8% with sasanlimab and induction BCG only."],
  ["p64-crest-hepatitis", "ab", "adverse-event", "schedule", "Grade 3 or 4 immune-related hepatitis occurred in 3.4% with sasanlimab and induction plus maintenance BCG and 3.2% with sasanlimab and induction BCG only."],
  ["p64-crest-injection", "ab", "adverse-event", "schedule", "Injection site reactions related to sasanlimab occurred in 2.3% with sasanlimab and induction plus maintenance BCG and 3.7% with sasanlimab and induction BCG only."],
  ["p64-crest-ae-dysuria", "ac", "adverse-event", "safety", "Investigators recorded treatment-related dysuria in 29.4% with sasanlimab plus induction and maintenance BCG and 32.1% with induction and maintenance BCG alone."],
  ["p64-crest-ae-pollakiuria", "ac", "adverse-event", "safety", "Investigators recorded treatment-related pollakiuria in 22.9% with sasanlimab plus induction and maintenance BCG and 18.9% with induction and maintenance BCG alone."],
  ["p64-crest-ae-hematuria", "ac", "adverse-event", "safety", "Investigators recorded treatment-related hematuria in 20.9% with sasanlimab plus induction and maintenance BCG and 20.1% with induction and maintenance BCG alone."],
  ["p64-crest-ae-urinary-tract-infection", "ac", "adverse-event", "safety", "Investigators recorded treatment-related urinary tract infection in 19.1% with sasanlimab plus induction and maintenance BCG and 20.1% with induction and maintenance BCG alone."],
  ["p64-crest-ae-pyrexia", "ac", "adverse-event", "safety", "Investigators recorded treatment-related pyrexia in 15.4% with sasanlimab plus induction and maintenance BCG and 11.7% with induction and maintenance BCG alone."],
  ["p64-crest-ae-alanine-aminotransferase-increased", "ac", "adverse-event", "safety", "Investigators recorded treatment-related increases in alanine aminotransferase in 10.9% with sasanlimab plus induction and maintenance BCG and 1.7% with induction and maintenance BCG alone."],
  ["p64-crest-ae-cystitis", "ac", "adverse-event", "safety", "Investigators recorded treatment-related cystitis in 10.9% with sasanlimab plus induction and maintenance BCG and 8.6% with induction and maintenance BCG alone."],
  ["p64-crest-ae-aspartate-aminotransferase-increased", "ac", "adverse-event", "safety", "Investigators recorded treatment-related increases in aspartate aminotransferase in 10.6% with sasanlimab plus induction and maintenance BCG and 1.4% with induction and maintenance BCG alone."],
  ["p64-crest-ae-micturition-urgency", "ac", "adverse-event", "safety", "Investigators recorded treatment-related micturition urgency in 10.3% with sasanlimab plus induction and maintenance BCG and 10.6% with induction and maintenance BCG alone."],
  ["p64-crest-ae-fatigue", "ac", "adverse-event", "safety", "Investigators recorded treatment-related fatigue in 10% with sasanlimab plus induction and maintenance BCG and 3.2% with induction and maintenance BCG alone."],
  ["p64-crest-ae-pruritus", "ac", "adverse-event", "safety", "Investigators recorded treatment-related pruritus in 9.7% with sasanlimab plus induction and maintenance BCG and 0.3% with induction and maintenance BCG alone."],
  ["p64-crest-ae-asthenia", "ac", "adverse-event", "safety", "Investigators recorded treatment-related asthenia in 7.7% with sasanlimab plus induction and maintenance BCG and 2.6% with induction and maintenance BCG alone."],
  ["p64-crest-events", "ac", "event-free-survival", "primary", "Investigators counted 61 events with sasanlimab plus induction and maintenance BCG and 89 with induction and maintenance BCG alone."],
  ["p64-crest-deaths", "ac", "overall-survival", "interim", "The interim analysis counted 32 deaths with sasanlimab plus induction and maintenance BCG and 29 with induction and maintenance BCG alone."],
  ["p64-crest-deaths-induction", "bc", "overall-survival", "interim", "The interim analysis counted 30 deaths with sasanlimab and induction BCG alone and 29 with induction and maintenance BCG."],
  ["p64-crest-deaths-related", "bc", "adverse-event", "safety", "There were two treatment-related deaths with sasanlimab plus induction BCG alone and none with induction and maintenance BCG."],
  ["p64-crest-steroids", "ab", "treatment-received", "schedule", "Among those receiving sasanlimab, 69 received systemic corticosteroids with induction and maintenance BCG and 70 with induction BCG alone."],

  ["p64-uk-os-5", "uk", "overall-survival", "series", "In the UK series, estimated overall survival at 5 years from diagnosis was 80% (95% CI 73 to 88)."],
  ["p64-uk-os-10", "uk", "overall-survival", "series", "In the UK series, estimated overall survival at 10 years from diagnosis was 75% (95% CI 66 to 84)."],
  ["p64-uk-disease", "uk", "disease-specific-survival", "series", "In the UK series, 25 patients (20%) died from their disease."],
  ["p64-uk-surgery", "uk", "treatment-received", "care", "In the UK series, 90% of patients received surgery."],
  ["p64-uk-chemo", "uk", "treatment-received", "care", "In the UK series, 62% of patients received at least one line of chemotherapy."],
  ["p64-uk-stage-i-os", "uk", "overall-survival", "stage", "For FIGO stage I in the UK series, estimated ten-year overall survival was 89% (95% CI 79.6 to 98.8)."],
  ["p64-uk-stage-iii-os", "uk", "overall-survival", "stage", "For FIGO stage III in the UK series, estimated ten-year overall survival was 65% (95% CI 46.6 to 83.8)."],
  ["p64-uk-stage-iv-os", "uk", "overall-survival", "stage", "For FIGO stage IV in the UK series, estimated ten-year overall survival was 42% (95% CI 15.2 to 68.2)."],
  ["p64-uk-stage-ii-unadjusted", "uk", "overall-survival", "crude", "The unadjusted hazard ratio for death with FIGO stage II versus stage I was 4.43 (95% CI 1.06 to 18.61)."],
  ["p64-uk-stage-iii-unadjusted", "uk", "overall-survival", "crude", "The unadjusted hazard ratio for death with FIGO stage III versus stage I was 5.01 (95% CI 1.68 to 14.99)."],
  ["p64-uk-stage-iv-unadjusted", "uk", "overall-survival", "crude", "The unadjusted hazard ratio for death with FIGO stage IV versus stage I was 11.44 (95% CI 3.72 to 35.14)."],
  ["p64-uk-stage-ii-adjusted", "uk", "overall-survival", "model", "The adjusted hazard ratio for death with FIGO stage II versus stage I was 1.58 (95% CI 0.31 to 8.22)."],
  ["p64-uk-stage-iii-adjusted", "uk", "overall-survival", "model", "The adjusted hazard ratio for death with FIGO stage III versus stage I was 4.02 (95% CI 1.05 to 15.44)."],
  ["p64-uk-stage-iv-adjusted", "uk", "overall-survival", "model", "The adjusted hazard ratio for death with FIGO stage IV versus stage I was 6.18 (95% CI 1.61 to 23.81)."],
  ["p64-uk-interval", "interval", "overall-survival", "crude", "The unadjusted hazard ratio for death was 29.31 (95% CI 9.87 to 87.04) for a longer versus shorter interval since pregnancy."],
  ["p64-uk-interval-median", "interval", "overall-survival", "interval", "Median survival was 3.05 years with an interval of at least 48 months since pregnancy and had not been reached with a shorter interval."],
  ["p64-uk-late-i", "uk", "disease-specific-survival", "interval", "Among stage I patients presenting beyond 48 months from pregnancy, 5 of 9 died of their disease."],
  ["p64-uk-late-iii", "uk", "disease-specific-survival", "interval", "Among stage III patients presenting beyond 48 months from pregnancy, 9 of 10 died of their disease."],
  ["p64-uk-era", "era", "overall-survival", "era", "Estimated five-year survival was 84% in the later UK cohort and 77% in the earlier cohort (P = 0.38)."],
  ["p64-uk-late-era", "era", "overall-survival", "era", "For an interval of at least 48 months since pregnancy, median survival was 8.3 years in the later UK cohort and 2.6 years in the earlier cohort (P = 0.005)."],

  ["p64-mcc-cr", "mcc", "complete-response", "response", "Central review recorded complete response in 30% of patients receiving first-line pembrolizumab."],
  ["p64-mcc-pr", "mcc", "objective-response", "response", "Central review recorded partial response in 28% of patients receiving first-line pembrolizumab."],
  ["p64-mcc-sd", "mcc", "objective-response", "response", "Central review recorded stable disease in 8% of patients receiving first-line pembrolizumab."],
  ["p64-mcc-control", "mcc", "objective-response", "response", "Central review recorded disease control including stable disease in 66% of patients receiving first-line pembrolizumab."],
  ["p64-mcc-pd", "mcc", "clinical-progression", "response", "Central review recorded progressive disease in 32% of patients receiving first-line pembrolizumab."],
  ["p64-mcc-duration", "mcc", "objective-response", "duration", "Median response duration had not been reached among the 29 responders to pembrolizumab."],
  ["p64-mcc-durable", "mcc", "objective-response", "duration", "Three years after starting pembrolizumab, 72.7% of responders remained in response."],
  ["p64-mcc-early", "mcc", "objective-response", "duration", "Of 29 responses to pembrolizumab, 26 were documented at the first assessment around week 12."],
  ["p64-mcc-pfs", "mcc", "progression-free-survival", "survival", "Estimated progression-free survival at three years was 39.1% with first-line pembrolizumab."],
  ["p64-mcc-os", "mcc", "overall-survival", "survival", "Median overall survival had not been reached with first-line pembrolizumab at a median follow-up of 31.8 months."],
  ["p64-mcc-responders-os", "mcc", "overall-survival", "selection", "Among those who responded to pembrolizumab, estimated three-year overall survival was 89.5%."],
  ["p64-mcc-ecog", "mcc", "overall-survival", "risk", "Among pembrolizumab recipients, the death hazard ratio for baseline ECOG performance status 1 versus 0 was 2.7 (95% CI 1.10 to 6.64)."],
  ["p64-mcc-completed", "mcc", "overall-survival", "selection", "In an exploratory comparison, people completing two years of pembrolizumab had a lower observed hazard of death (hazard ratio 0.1, 95% CI 0.01 to 0.73)."],
  ["p64-mcc-completion", "mcc", "treatment-received", "completionM", "Of patients receiving first-line pembrolizumab, 24% completed two years of treatment."],
  ["p64-mcc-all", "mcc", "adverse-event", "toxicity", "Treatment-related adverse events occurred in 98% of patients receiving pembrolizumab at the updated analysis."],
  ["p64-mcc-severe", "mcc", "adverse-event", "toxicity", "Grade 3 or higher treatment-related adverse events occurred in 30% of patients receiving pembrolizumab at the updated analysis."],
  ["p64-mcc-stop", "mcc", "treatment-discontinuation", "toxicity", "Discontinuation due to treatment-related adverse events occurred in 16% of patients receiving pembrolizumab at the updated analysis."],
  ["p64-mcc-immune", "mcc", "adverse-event", "toxicity", "Immune-mediated treatment-related events and infusion reactions occurred in 32% of patients receiving pembrolizumab at the updated analysis."],
  ["p64-mcc-next", "mcc", "treatment-received", "salvage", "Of 11 patients who progressed after response or stable disease on pembrolizumab, 10 received further treatment."],
  ["p64-mcc-immune-next", "mcc", "treatment-received", "salvage", "Of 11 patients who progressed after response or stable disease on pembrolizumab, 8 received subsequent immunotherapy."],
  ["p64-mcc-alive", "mcc", "overall-survival", "salvage", "At data analysis, 50% of those treated again after acquired resistance to pembrolizumab were alive."],
  ["p64-mcc-stop-progression", "mcc", "treatment-discontinuation", "completionM", "In the pembrolizumab cohort, disease progression accounted for 19 patients stopping before two years."],
  ["p64-mcc-stop-adverse", "mcc", "treatment-discontinuation", "completionM", "In the pembrolizumab cohort, adverse events accounted for 13 patients stopping before two years."],
  ["p64-mcc-stop-death", "mcc", "treatment-discontinuation", "completionM", "In the pembrolizumab cohort, death accounted for 2 patients stopping before two years."],
  ["p64-mcc-stop-physician", "mcc", "treatment-discontinuation", "completionM", "In the pembrolizumab cohort, a physician decision accounted for 2 patients stopping before two years."],
  ["p64-mcc-stop-withdrawal", "mcc", "treatment-discontinuation", "completionM", "In the pembrolizumab cohort, withdrawal of consent accounted for 1 patient stopping before two years."],

  ["p64-murano-pfs", "both", "progression-free-survival", "update", "In this MURANO update, the hazard ratio for progression or death with venetoclax plus rituximab versus bendamustine plus rituximab was 0.19 (95% CI 0.15 to 0.26)."],
  ["p64-murano-os", "both", "overall-survival", "update", "In this MURANO update, the hazard ratio for death with venetoclax plus rituximab versus bendamustine plus rituximab was 0.4 (95% CI 0.26 to 0.62)."],
  ["p64-murano-ttnt", "both", "time-to-treatment", "update", "In this MURANO update, the hazard ratio for starting the next treatment with venetoclax plus rituximab versus bendamustine plus rituximab was 0.26 (95% CI 0.2 to 0.35)."],
  ["p64-murano-median-os", "both", "overall-survival", "update", "At a median follow-up of 59.2 months, median overall survival had not been reached in either MURANO arm."],
  ["p64-murano-median-ttnt", "both", "time-to-treatment", "next", "Median time to next treatment was 57.8 months with venetoclax plus rituximab and 23.9 months with bendamustine plus rituximab."],
  ["p64-murano-all", "ven", "progression-free-survival", "update", "Estimated five-year progression-free survival among the 194 patients assigned to venetoclax and rituximab was 37.8% (95% CI 28.8 to 46.8)."],
  ["p64-murano-completers", "ven", "progression-free-survival", "selected", "Estimated five-year progression-free survival among the 130 patients who completed the full venetoclax course was 51.1% (95% CI 40.2 to 61.9)."],
  ["p64-murano-ighv-median", "ven", "progression-free-survival", "genetics", "With venetoclax plus rituximab, median progression-free survival was 52.2 months for unmutated IGHV and was not estimable for mutated IGHV."],
  ["p64-murano-ighv-hr", "ven", "progression-free-survival", "genetics", "With venetoclax plus rituximab, the hazard ratio for progression or death for unmutated IGHV versus mutated IGHV was 2.96 (95% CI 1.64 to 5.34)."],
  ["p64-murano-tp53-median", "ven", "progression-free-survival", "genetics", "With venetoclax plus rituximab, median progression-free survival was 37.4 months for del17p or TP53 mutation and 56.6 months for wild-type TP53."],
  ["p64-murano-tp53-hr", "ven", "progression-free-survival", "genetics", "With venetoclax plus rituximab, the hazard ratio for progression or death for del17p or TP53 mutation versus wild-type TP53 was 2.04 (95% CI 1.32 to 3.15)."],
  ["p64-murano-gc-median", "ven", "progression-free-survival", "reversed", "With venetoclax plus rituximab, median progression-free survival was 41.7 months for genomic complexity and 59.8 months for no genomic complexity."],
  ["p64-murano-eot-pfs", "ven", "progression-free-survival", "marker", "Three years after finishing venetoclax, progression-free survival was estimated at 61.3% with undetectable residual disease and 40.7% with low positive levels."],
  ["p64-murano-eot-os", "ven", "overall-survival", "marker", "Three years after finishing venetoclax, estimated survival was 95.3% with undetectable residual disease, 91.3% with low positive levels and 72.9% with high positive levels."],
  ["p64-murano-undetectable", "ven", "mrd-negativity", "marker", "Of 194 patients assigned to venetoclax plus rituximab, 83 (42.8%) finished venetoclax without progression and with undetectable residual disease."],
  ["p64-murano-conversion", "ven", "mrd-negativity", "marker", "Of 83 patients with undetectable residual disease at the end of venetoclax, 47 (56.6%) had confirmed conversion to detectable residual disease by the update."],
  ["p64-murano-sustained", "ven", "mrd-negativity", "marker", "Of 83 patients with undetectable residual disease at the end of venetoclax, 32 (38.6%) had persistent undetectable residual disease without progression by the update."],
  ["p64-murano-progression", "ven", "clinical-progression", "marker", "Of 83 patients with undetectable residual disease at the end of venetoclax, 4 (4.8%) had progression without prior confirmed conversion to detectable residual disease by the update."],
  ["p64-murano-time-conversion", "ven", "mrd-negativity", "marker", "After undetectable residual disease at the end of venetoclax, median time to conversion was 19.4 months (95% CI 8.7 to 28.3)."],
  ["p64-murano-conversion-pd", "ven", "clinical-progression", "conversion", "Of 47 patients with documented conversion after venetoclax, 19 (40.4%) subsequently developed progressive disease."],
  ["p64-murano-conversion-time", "ven", "clinical-progression", "conversion", "Median time from documented conversion of residual disease to progression was 25.2 months (95% CI 19.4 to 30.4)."],
  ["p64-murano-low", "ven", "mrd-negativity", "marker", "Of 23 patients with low positive residual disease at treatment end, 11 (47.8%) had rising levels before completing venetoclax."],
  ["p64-murano-conversion-ighv", "ven", "clinical-progression", "marker", "After undetectable residual disease at the end of venetoclax, conversion followed by progression occurred in 37.5% with unmutated IGHV and 4.3% with mutated IGHV."],
  ["p64-murano-conversion-gc", "ven", "clinical-progression", "marker", "After undetectable residual disease at the end of venetoclax, conversion followed by progression occurred in 44.4% with genomic complexity and 20% with no genomic complexity."],
  ["p64-murano-later", "both", "treatment-received", "selected", "Among patients who progressed, 77.0% after venetoclax plus rituximab and 83.1% after bendamustine plus rituximab received further therapy."],
  ["p64-murano-later-ven", "both", "treatment-received", "selected", "Among those treated again, 47.8% after venetoclax plus rituximab and 12.2% after bendamustine plus rituximab received venetoclax-based treatment."],
  ["p64-murano-later-btk", "both", "treatment-received", "selected", "Among those treated again, 26.9% after venetoclax plus rituximab and 58.5% after bendamustine plus rituximab received a BTK inhibitor."],
  ["p64-murano-later-cit", "both", "treatment-received", "selected", "Among those treated again, 22.4% after venetoclax plus rituximab and 19.5% after bendamustine plus rituximab received chemoimmunotherapy."],
  ["p64-murano-later-other", "both", "treatment-received", "selected", "Among those treated again, 3% after venetoclax plus rituximab and 9.8% after bendamustine plus rituximab received another novel agent."],
  ["p64-murano-second", "ven", "second-primary", "newCancer", "Two additional second primary malignancies excluding non-melanoma skin cancers were reported in the venetoclax and rituximab arm since the previous update."],
  ["p64-murano-richter", "both", "clinical-progression", "richter", "The update reported 7 cases of Richter transformation with venetoclax plus rituximab and 6 with bendamustine plus rituximab."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, limitation, statement] of readings) {
  const r = results.get(result);
  if (!r) throw new Error("Missing Pool 64 result " + result);
  const { slice, situation, comparatorKind, ...arms }: Design = designs[route];
  const extra = additions[slice];
  const single = comparatorKind === "none";
  const safety = r.endpointType === "safety";
  const association = r.groupBasis === "measured-characteristic" || r.groupBasis === "observed-outcome";
  const randomized = r.groupBasis === "assigned-treatment" && r.subgroup?.formedAt !== "after-randomization"
    && !safety && r.kind !== "event-count" && r.kind !== "reported-percentage" && r.kind !== "continuous-summary";
  const limit = limits[limitation];
  const applicability: Record<string, string> = {};
  if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
  if (r.analysis === "post-hoc" || r.analysis === "exploratory") applicability.analysis = limit;
  if (r.maturity?.final === false) applicability.immature = limit;
  if (randomized && r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
    applicability.imprecise = limit;
  }
  const claim = result + "-claim";
  extra.bindings.push({ result, population: situation, endpoint, comparatorKind, ...arms });
  extra.claims.push({
    id: claim, statement, situation, ...arms, outcome: { endpoint, timeOrigin: r.timeOrigin },
    kind: safety ? "safety" : randomized ? "effect" : association ? "prognosis" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: randomized ? (r.subgroup ? "randomized-subgroup" : "randomized-comparison")
        : route === "era" ? "observational-comparison" : association ? "prognostic-association"
        : single && route !== "uk" ? "single-arm" : "rate-description",
    }],
  });
  extra.defeaters.push({
    id: result + (single ? "-no-control" : "-limit"), target: { claim }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "This analysis does not compare outcomes against a concurrent treatment control. " + limit : limit,
  });
}

export function appendPool64(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
