import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { paperResults } from "../paper-results";
import batch from "../paper-results-fulltext-pool99-floor-2026-12.json";
import { arms as anal } from "./anal-scc/bindings";
import { precursor } from "./anal-scc/situations";
import { bv } from "./kaposi-sarcoma-treatment/bindings";
import { hivT1 } from "./kaposi-sarcoma-treatment/situations";
import { BREAST_RT, WBI } from "./breast-radiotherapy/situations";

// SHA-256 of the NCBI PMC efetch JATS responses, before whitespace normalisation.
// PMC9717677  f513acd6f95384693c17e3906279744f12bd73560a5f6a40857b5c1ce8349162
// PMC12012850 e3f99759bc7b0db371519d4396b86f359da1e2e14fa9f9d4e19d5521f935bff7
// PMC7236082  59f3125677e0376036eb030419543ca273e55826cb002145a1ed29571a0de949
// PMC13166090 c2b370e098171de01a9bb7a5dc303a8d3b6a4558162e5e54440fa8d5586734ca
const additions: Record<string, SliceAddition> = {
  "anal-scc": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p99-key-respond", description: "Patients with a confirmed objective response", containedIn: "anal-scc-keynote", n: 12, trial: "keynote-158" },
      { id: "p99-key-complete", description: "Patients with a complete response", containedIn: "p99-key-respond", n: 6, trial: "keynote-158" },
      { id: "p99-key-partial", description: "Patients with a partial response", containedIn: "p99-key-respond", n: 6, trial: "keynote-158" },
      { id: "p99-key-finish", description: "Patients who finished two years or stopped early after a complete response", containedIn: "anal-scc-keynote", n: 12, trial: "keynote-158" },
      { id: "p99-key-scan", description: "Patients with a post-baseline tumour assessment", containedIn: "anal-scc-keynote", n: 102, trial: "keynote-158" },
      { id: "p99-key-pos", description: "PD-L1-positive tumours", containedIn: "anal-scc-keynote", n: 75, trial: "keynote-158" },
      { id: "p99-key-neg", description: "PD-L1-negative tumours", containedIn: "anal-scc-keynote", n: 30, trial: "keynote-158" },
      { id: "p99-key-one", description: "Patients with one previous line", containedIn: "anal-scc-keynote", n: 29, trial: "keynote-158" },
      { id: "p99-key-respond-one", description: "Responders with one previous line", containedIn: ["p99-key-respond", "p99-key-one"], n: 8, trial: "keynote-158" },
      { id: "p99-key-many", description: "Patients with at least two previous lines", containedIn: "anal-scc-keynote", n: 83, trial: "keynote-158" },
      { id: "p99-key-respond-many", description: "Responders with at least two previous lines", containedIn: ["p99-key-respond", "p99-key-many"], n: 4, trial: "keynote-158" },
      { id: "p99-key-high", description: "Patients with high tumour mutational burden", containedIn: "p99-key-seq", n: 14, trial: "keynote-158" },
      { id: "p99-key-low", description: "Patients with tumour mutational burden below ten mutations per megabase", containedIn: "p99-key-seq", n: 75, trial: "keynote-158" },
      { id: "p99-key-off", description: "Responders completing treatment or stopping for a complete response", containedIn: ["p99-key-finish", "p99-key-respond"], n: 10, trial: "keynote-158" },
      { id: "p99-key-seq", description: "Patients with tumour mutational burden results", containedIn: "anal-scc-keynote", trial: "keynote-158" },
      { id: "p99-an-nonadherent", description: "Nonadherent participants assigned to active monitoring", containedIn: "anal-scc-anchor-analysis", n: 25, trial: "anchor" },
    ],
  },
  "kaposi-sarcoma-treatment": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p99-ks-treated", n: 329, trial: "actg-a5263", description: "Eligible participants who began step one, including the paclitaxel controls shared by both comparisons", overlapsWith: ["ks-a5263-etoposide", "ks-a5263-bv"], containedIn: "p99-ks-enrolled" },
      { id: "p99-ks-etop-respond", trial: "actg-a5263", containedIn: "ks-a5263-etoposide", description: "Responders in the etoposide comparison at its analysis cutoff" },
      { id: "p99-ks-bv-respond", trial: "actg-a5263", containedIn: "ks-a5263-bv", description: "Responders in the bleomycin and vincristine comparison at its analysis cutoff" },
      { id: "p99-ks-enrolled", description: "All enrolled participants, including those who did not start chemotherapy", trial: "actg-a5263", n: 334 },
    ],
  },
  "breast-radiotherapy": {
    bindings: [], claims: [], defeaters: [],
    cohorts: [
      { id: "p99-rt-assessed", description: "Received protocol treatment and had toxicity assessed", containedIn: "brt-rtog" },
      { id: "p99-rt-cos", description: "Consented to the cosmetic outcomes substudy", containedIn: "brt-rtog", n: 875 },
    ],
  },
};

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen"> & {
  slice: string;
  population: Situation;
};

const kaposi = { slice: "kaposi-sarcoma-treatment", population: hivT1, comparatorKind: "active" as const };
const breast = { slice: "breast-radiotherapy", population: WBI, comparatorKind: "active" as const };
const boost = (qualifier: string) => [{ ...BREAST_RT, qualifier }];
const designs = {
  an: { slice: "anal-scc", ...anal.anchor },
  risk: { slice: "anal-scc", population: precursor, comparatorKind: "none" },
  key: { slice: "anal-scc", ...anal.keynote },
  // Treatment contrasts follow the published ratios, with paclitaxel as the reference.
  etop: { ...kaposi, intervention: ["etoposide"], comparator: ["paclitaxel"], regimen: "Etoposide versus paclitaxel, each with antiretroviral therapy" },
  bv: { ...kaposi, intervention: bv, comparator: ["paclitaxel"], regimen: "Bleomycin and vincristine versus paclitaxel, each with antiretroviral therapy" },
  ks: { ...kaposi, regimen: "Bleomycin and vincristine, etoposide or paclitaxel, all with antiretroviral therapy" },
  rt: { ...breast, intervention: boost("concurrent boost"), comparator: boost("sequential boost"), regimen: "Concurrent boost in 15 fractions versus sequential boost after 16 or 25 fractions" },
  frac: { ...breast, intervention: boost("50 Gy in 25 fractions"), comparator: boost("42.7 Gy in 16 fractions"), regimen: "Whole-breast schedules within the sequential boost arm" },
} satisfies Record<string, Design>;

const limits = {
  an: "ANCHOR tested a strategy in adults with HIV and biopsy-confirmed high-grade lesions. The choice of local procedure was left to clinicians and participants.",
  risk: "Lesion extent and lowest CD4 count were measured characteristics. Their associations with progression cannot show who benefits more from treatment.",
  death: "Deaths were counted during follow-up. ANCHOR tested cancer prevention and did not establish a survival benefit.",
  events: "These are counts of events. A person could contribute more than one event, and both groups underwent biopsies.",
  withdraw: "These participants left before receiving chemotherapy. The count cannot establish toxicity of a regimen.",
  course: "Progression and treatment tolerance affected how long patients could remain on pembrolizumab.",
  deviations: "Participants assigned to monitoring could later seek treatment. The timing applies only to those who departed from monitoring.",
  retention: "The report pools both trial groups. People with no follow-up after randomisation were excluded.",
  drop: "The study counted both withdrawal of consent and death as dropout. This rate cannot measure intolerance of treatment.",
  response: "Missing assessments counted against response. A scan response alone cannot establish longer survival.",
  marker: "Few patients responded. The marker groups may differ in prognosis, and this analysis cannot establish a predictive treatment interaction.",
  survival: "Later therapy and underlying prognosis may affect survival. The observation window ends at data cutoff.",
  prior: "Previous treatment was not assigned at random. Disease history and prognosis may account for differences in response.",
  duration: "Selection by response, assessment or treatment completion can favour people who remain well for longer. The result cannot be applied to everyone starting therapy.",
  harm: "Attribution depends on clinical assessment. The same patient can appear under several terms, and immune events were counted regardless of attribution.",
  ks: "Both comparisons closed early. The paclitaxel group in the earlier comparison is part of the later one. The published intervals are nominal.",
  review: "This monitoring analysis preceded the published comparison. It used a different confidence level and shares participants with the final report.",
  ksDuration: "Response was determined after treatment began. Comparing only responders loses the protection of random assignment.",
  pain: "Pain can reflect worsening swelling and sarcoma lesions as well as nerve damage from chemotherapy.",
  ksSafety: "Safety follow-up included eligible patients who started therapy. Enrolment stopped earlier for etoposide, and exposure differed between groups.",
  margin: "Recurrences were less frequent than expected. The amended margin allowed a larger hazard ratio, and meeting it does not establish superiority.",
  rt: "These secondary comparisons do not establish equivalence. The trial excluded regional nodal irradiation and enrolled few people with in situ disease.",
  strata: "The analysis was exploratory. Few recurrences occurred, and the text provides no numerical interaction test for individual strata.",
  rtSafety: "The toxicity table excludes untreated and unassessed patients. Each term uses the highest grade per patient and terms can overlap.",
  fraction: "The trial randomised boost timing. Within the sequential arm, the whole-breast schedules were not randomly assigned.",
  cosmetic: "Only a subset participated in the cosmetic study. Missing follow-up assessments and differences between raters limit generalisation.",
};

type Reading = [string, keyof typeof designs, Endpoint, keyof typeof limits, string];
const readings: Reading[] = [
  ["p99-an-rate", "an", "clinical-progression", "an", "In ANCHOR, the rate of anal cancer was 57% lower with treatment of high-grade lesions than with active monitoring (95% CI 6% to 80%)."],
  ["p99-an-48", "an", "clinical-progression", "an", "At 48 months, estimated anal cancer incidence was 0.9% with treatment and 1.8% with monitoring in ANCHOR."],
  ["p99-an-sensitivity", "an", "clinical-progression", "an", "The difference in time to anal cancer persisted when follow-up continued to count after departures from monitoring."],
  ["p99-an-size", "risk", "clinical-progression", "risk", "Larger lesions were associated with more progression to anal cancer."],
  ["p99-an-cd4", "risk", "clinical-progression", "risk", "The association between lowest CD4 count and progression was uncertain. The confidence interval included no difference."],
  ["p99-an-area", "risk", "clinical-progression", "risk", "In ANCHOR, the rate of anal cancer was 1047 per 100000 person-years for larger lesions and 185 for smaller lesions."],
  ["p99-an-deaths", "an", "overall-survival", "death", "ANCHOR recorded 55 deaths with treatment and 48 with monitoring. Investigators attributed none to trial procedures."],
  ["p99-an-all", "an", "adverse-event", "events", "ANCHOR recorded 683 adverse events with treatment and 635 with monitoring."],
  ["p99-an-serious", "an", "adverse-event", "events", "ANCHOR recorded serious adverse events on 586 occasions with treatment and 568 with monitoring."],
  ["p99-an-related", "an", "adverse-event", "events", "ANCHOR recorded trial-related adverse events on 43 occasions with treatment and 4 with monitoring."],
  ["p99-an-sae", "an", "adverse-event", "events", "ANCHOR recorded trial-related serious adverse events on 7 occasions with treatment and 1 with monitoring."],
  ["p99-an-ulcer", "an", "adverse-event", "events", "ANCHOR recorded serious skin ulceration after fluorouracil on one occasion with treatment and 0 with monitoring."],
  ["p99-an-abscess", "an", "adverse-event", "events", "ANCHOR recorded serious anal abscess after electrocautery on one occasion with treatment and 0 with monitoring."],
  ["p99-an-pain", "an", "adverse-event", "events", "ANCHOR recorded serious pain after electrocautery on one occasion with treatment and 0 with monitoring."],
  ["p99-an-anaesthesia", "an", "adverse-event", "events", "ANCHOR recorded serious pain after treatment under anaesthesia on one occasion with treatment and 0 with monitoring."],
  ["p99-an-infrared", "an", "adverse-event", "events", "ANCHOR recorded serious pain after infrared coagulation on one occasion with treatment and 0 with monitoring."],
  ["p99-an-biopsy", "an", "adverse-event", "events", "ANCHOR recorded serious infection or abscess after anal biopsy on 2 occasions with treatment and 1 with monitoring."],
  ["p99-an-drop", "an", "treatment-discontinuation", "drop", "Dropout rates were 2.8 and 2.2 per 100 person-years with treatment and monitoring, respectively."],
  ["p99-an-retention", "an", "treatment-discontinuation", "retention", "Of 4446 people followed after randomisation, 4151 remained in ANCHOR when the trial closed."],
  ["p99-an-nonadherence", "an", "treatment-discontinuation", "deviations", "Nonadherence to active monitoring occurred at a rate of 0.5 per 100 person-years."],
  ["p99-an-time", "an", "treatment-discontinuation", "deviations", "Among the 25 participants who departed from monitoring, the median time to nonadherence was 9 months."],
  ["p99-key-all-orr", "key", "objective-response", "response", "In the anal cancer cohort, 12 of 112 had an objective response."],
  ["p99-key-all-cr", "key", "complete-response", "response", "In the anal cancer cohort, 6 of 112 had a complete response."],
  ["p99-key-all-pr", "key", "objective-response", "response", "In the anal cancer cohort, 6 of 112 had a partial response."],
  ["p99-key-all-sd", "key", "objective-response", "response", "In the anal cancer cohort, 17 of 112 had stable disease."],
  ["p99-key-all-pd", "key", "clinical-progression", "response", "In the anal cancer cohort, 74 of 112 had progressive disease."],
  ["p99-key-all-ne", "key", "objective-response", "response", "In the anal cancer cohort, 1 of 112 had an unevaluable response."],
  ["p99-key-all-missing", "key", "objective-response", "response", "In the anal cancer cohort, 8 of 112 had no post-baseline assessment."],
  ["p99-key-all-progression-free-survival", "key", "progression-free-survival", "survival", "Median progression-free survival was 2 months for the anal cancer cohort."],
  ["p99-key-all-overall-survival", "key", "overall-survival", "survival", "Median overall survival was 11.9 months for the anal cancer cohort."],
  ["p99-key-pos-orr", "key", "objective-response", "marker", "Among patients with PD-L1-positive tumours, 11 of 75 had an objective response."],
  ["p99-key-pos-cr", "key", "complete-response", "marker", "Among patients with PD-L1-positive tumours, 6 of 75 had a complete response."],
  ["p99-key-pos-pr", "key", "objective-response", "marker", "Among patients with PD-L1-positive tumours, 5 of 75 had a partial response."],
  ["p99-key-pos-sd", "key", "objective-response", "marker", "Among patients with PD-L1-positive tumours, 11 of 75 had stable disease."],
  ["p99-key-pos-pd", "key", "clinical-progression", "marker", "Among patients with PD-L1-positive tumours, 48 of 75 had progressive disease."],
  ["p99-key-pos-ne", "key", "objective-response", "marker", "Among patients with PD-L1-positive tumours, 0 of 75 had an unevaluable response."],
  ["p99-key-pos-missing", "key", "objective-response", "marker", "Among patients with PD-L1-positive tumours, 5 of 75 had no post-baseline assessment."],
  ["p99-key-pos-progression-free-survival", "key", "progression-free-survival", "marker", "Median progression-free survival was 2.1 months for patients with PD-L1-positive tumours."],
  ["p99-key-pos-overall-survival", "key", "overall-survival", "marker", "Median overall survival was 12.1 months for patients with PD-L1-positive tumours."],
  ["p99-key-neg-orr", "key", "objective-response", "marker", "Among patients with PD-L1-negative tumours, 1 of 30 had an objective response."],
  ["p99-key-neg-cr", "key", "complete-response", "marker", "Among patients with PD-L1-negative tumours, 0 of 30 had a complete response."],
  ["p99-key-neg-pr", "key", "objective-response", "marker", "Among patients with PD-L1-negative tumours, 1 of 30 had a partial response."],
  ["p99-key-neg-sd", "key", "objective-response", "marker", "Among patients with PD-L1-negative tumours, 4 of 30 had stable disease."],
  ["p99-key-neg-pd", "key", "clinical-progression", "marker", "Among patients with PD-L1-negative tumours, 21 of 30 had progressive disease."],
  ["p99-key-neg-ne", "key", "objective-response", "marker", "Among patients with PD-L1-negative tumours, 1 of 30 had an unevaluable response."],
  ["p99-key-neg-missing", "key", "objective-response", "marker", "Among patients with PD-L1-negative tumours, 3 of 30 had no post-baseline assessment."],
  ["p99-key-neg-progression-free-survival", "key", "progression-free-survival", "marker", "Median progression-free survival was 2 months for patients with PD-L1-negative tumours."],
  ["p99-key-neg-overall-survival", "key", "overall-survival", "marker", "Median overall survival was 11 months for patients with PD-L1-negative tumours."],
  ["p99-key-progression-free-survival12", "key", "progression-free-survival", "survival", "Estimated progression-free survival at 12 months was 15% in the anal cancer cohort."],
  ["p99-key-progression-free-survival24", "key", "progression-free-survival", "survival", "Estimated progression-free survival at 24 months was 9% in the anal cancer cohort."],
  ["p99-key-overall-survival12", "key", "overall-survival", "survival", "Estimated overall survival at 12 months was 49% in the anal cancer cohort."],
  ["p99-key-overall-survival24", "key", "overall-survival", "survival", "Estimated overall survival at 24 months was 26% in the anal cancer cohort."],
  ["p99-key-orr-one", "key", "objective-response", "prior", "After one previous line of therapy, 8 of 29 responded to pembrolizumab."],
  ["p99-key-dor-one", "key", "objective-response", "duration", "Median response duration was not reached in responders with one previous line."],
  ["p99-key-orr-many", "key", "objective-response", "prior", "After at least two previous lines of therapy, 4 of 83 responded to pembrolizumab."],
  ["p99-key-dor-many", "key", "objective-response", "duration", "Median response duration was not reached in responders with at least two previous lines."],
  ["p99-key-orr-high", "key", "objective-response", "marker", "Among patients with high tumour mutational burden, 1 of 14 responded to pembrolizumab."],
  ["p99-key-orr-low", "key", "objective-response", "marker", "Among patients with tumour mutational burden below ten mutations per megabase, 8 of 75 responded to pembrolizumab."],
  ["p99-key-tmb", "key", "objective-response", "marker", "Median tumour mutational burden was 7.57 mutations per megabase in responders and 5.04 in nonresponders."],
  ["p99-key-time", "key", "objective-response", "duration", "Median time to response was 2.1 months among responders."],
  ["p99-key-dur", "key", "objective-response", "duration", "Median response duration was not reached. The printed range includes censored observations."],
  ["p99-key-dur24", "key", "objective-response", "duration", "The estimated proportion of responders with a response lasting at least 24 months was 90%."],
  ["p99-key-ongoing", "key", "objective-response", "duration", "Eight of twelve responses were ongoing at cutoff."],
  ["p99-key-ongoing-cr", "key", "objective-response", "duration", "Five of six complete responders still had a response at cutoff."],
  ["p99-key-ongoing-pr", "key", "objective-response", "duration", "Three of six partial responders still had a response at cutoff."],
  ["p99-key-shrink", "key", "objective-response", "duration", "Of 102 patients assessed after baseline, 22 had at least 30% shrinkage in target lesions. Ten of these did not meet response criteria."],
  ["p99-key-finish", "key", "objective-response", "duration", "Ten of twelve patients who finished two years or stopped early after a complete response had responded."],
  ["p99-key-early", "key", "treatment-discontinuation", "duration", "Two of six complete responders stopped early because of the response."],
  ["p99-key-completed", "key", "treatment-received", "course", "Ten of 112 patients completed two years of treatment."],
  ["p99-key-stop-pd", "key", "treatment-discontinuation", "course", "Progression led 92 of 112 patients to stop treatment."],
  ["p99-key-stop-ae", "key", "treatment-discontinuation", "harm", "Seven of 112 patients stopped because of adverse events of any attribution."],
  ["p99-key-stop-related", "key", "treatment-discontinuation", "harm", "Five of 112 patients stopped because of adverse events attributed to treatment."],
  ["p99-key-sae", "key", "adverse-event", "harm", "Serious treatment-related adverse events affected 12 of 112 patients."],
  ["p99-key-severe", "key", "adverse-event", "harm", "Twenty patients had grade 3 or 4 treatment-related events. Investigators attributed no deaths to treatment."],
  ["p99-key-immune", "key", "adverse-event", "harm", "Five patients had grade 3 immune-mediated events. No grade 4 or 5 immune-mediated events or infusion reactions were reported."],
  ["p99-key-ae-1-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 18 of 112 patients had grade 3 treatment-related toxicity."],
  ["p99-key-ae-1-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 2 of 112 patients had grade 4 treatment-related toxicity."],
  ["p99-key-ae-3-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 3 of 112 patients had grade 3 treatment-related fatigue."],
  ["p99-key-ae-3-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 treatment-related fatigue."],
  ["p99-key-ae-4-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 1 of 112 patients had grade 3 treatment-related diarrhoea."],
  ["p99-key-ae-4-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 treatment-related diarrhoea."],
  ["p99-key-ae-5-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 3 treatment-related hypothyroidism."],
  ["p99-key-ae-5-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 treatment-related hypothyroidism."],
  ["p99-key-ae-6-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 3 treatment-related nausea."],
  ["p99-key-ae-6-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 treatment-related nausea."],
  ["p99-key-ae-7-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 5 of 112 patients had grade 3 immune-mediated toxicity or an infusion reaction."],
  ["p99-key-ae-7-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated toxicity or an infusion reaction."],
  ["p99-key-ae-8-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 5 of 112 patients had grade 3 immune-mediated toxicity."],
  ["p99-key-ae-8-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated toxicity."],
  ["p99-key-ae-9-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 3 immune-mediated hypothyroidism."],
  ["p99-key-ae-9-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated hypothyroidism."],
  ["p99-key-ae-10-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 3 immune-mediated hyperthyroidism."],
  ["p99-key-ae-10-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated hyperthyroidism."],
  ["p99-key-ae-11-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 1 of 112 patients had grade 3 immune-mediated pneumonitis."],
  ["p99-key-ae-11-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated pneumonitis."],
  ["p99-key-ae-12-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 1 of 112 patients had grade 3 immune-mediated colitis."],
  ["p99-key-ae-12-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated colitis."],
  ["p99-key-ae-13-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 1 of 112 patients had grade 3 immune-mediated severe skin reaction."],
  ["p99-key-ae-13-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated severe skin reaction."],
  ["p99-key-ae-14-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 1 of 112 patients had grade 3 immune-mediated adrenal insufficiency."],
  ["p99-key-ae-14-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated adrenal insufficiency."],
  ["p99-key-ae-15-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 1 of 112 patients had grade 3 immune-mediated nephritis."],
  ["p99-key-ae-15-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated nephritis."],
  ["p99-key-ae-16-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 3 immune-mediated pancreatitis."],
  ["p99-key-ae-16-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 immune-mediated pancreatitis."],
  ["p99-key-ae-17-3", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 3 infusion reactions."],
  ["p99-key-ae-17-4", "key", "adverse-event", "harm", "In the anal cancer cohort, 0 of 112 patients had grade 4 infusion reactions."],
  ["p99-key-continued", "key", "objective-response", "duration", "Eight of ten responders completing treatment or stopping early for a complete response remained in response after stopping."],
  ["p99-key-full-cr", "key", "treatment-received", "duration", "Four of six complete responders completed study treatment."],
  ["p99-key-onset", "key", "adverse-event", "harm", "Median time to the first treatment-related event was 22 days."],
  ["p99-ks-etop-pfs", "etop", "progression-free-survival", "ks", "At 48 weeks, progression-free survival was 20% on etoposide and 50% on paclitaxel, each with antiretroviral therapy."],
  ["p99-ks-etop-review", "etop", "progression-free-survival", "review", "The monitoring board recommended closing the etoposide arm after observing lower progression-free survival than with paclitaxel."],
  ["p99-ks-etop-response", "etop", "objective-response", "ks", "In the etoposide comparison, 18 of 59 responded on etoposide and 34 of 59 on paclitaxel."],
  ["p99-ks-etop-or", "etop", "objective-response", "ks", "The odds ratio for response with etoposide versus paclitaxel was 0.3 (95% CI 0.1 to 0.7)."],
  ["p99-ks-etop-duration", "etop", "objective-response", "ksDuration", "Among responders, median response duration was 24 weeks on etoposide and 54 weeks on paclitaxel."],
  ["p99-ks-bv-pfs", "bv", "progression-free-survival", "ks", "At 48 weeks, progression-free survival was 44% on bleomycin and vincristine and 64% on paclitaxel, each with antiretroviral therapy."],
  ["p99-ks-bv-review", "bv", "progression-free-survival", "review", "The monitoring board found higher progression-free survival with paclitaxel than with bleomycin and vincristine."],
  ["p99-ks-bv-response", "bv", "objective-response", "ks", "In the bleomycin and vincristine comparison, 80 of 132 responded on bleomycin and vincristine and 91 of 138 on paclitaxel."],
  ["p99-ks-bv-or", "bv", "objective-response", "ks", "The odds ratio for response with bleomycin and vincristine versus paclitaxel was 0.8 (95% CI 0.5 to 1.3)."],
  ["p99-ks-bv-duration", "bv", "objective-response", "ksDuration", "Among responders, median response duration was 59 weeks on bleomycin and vincristine and 87 weeks on paclitaxel."],
  ["p99-ks-cr", "bv", "complete-response", "ks", "Three of 132 patients on bleomycin and vincristine and two of 138 on paclitaxel had complete responses."],
  ["p99-ks-all", "ks", "adverse-event", "ksSafety", "Grade 3 or higher adverse events affected 64 of 132 patients on bleomycin and vincristine, 34 of 59 on etoposide and 64 of 138 on paclitaxel."],
  ["p99-ks-neut", "ks", "adverse-event", "ksSafety", "Grade 3 or higher neutropenia affected 19 of 132 patients on bleomycin and vincristine, 13 of 59 on etoposide and 16 of 138 on paclitaxel."],
  ["p99-ks-albumin", "ks", "adverse-event", "ksSafety", "Grade 3 or higher decrease in serum albumin affected 14 of 132 patients on bleomycin and vincristine, 9 of 59 on etoposide and 10 of 138 on paclitaxel."],
  ["p99-ks-weight", "ks", "adverse-event", "ksSafety", "Grade 3 or higher weight loss affected 13 of 132 patients on bleomycin and vincristine, 5 of 59 on etoposide and 11 of 138 on paclitaxel."],
  ["p99-ks-hb", "ks", "adverse-event", "ksSafety", "Grade 3 or higher decrease in haemoglobin affected 17 of 132 patients on bleomycin and vincristine, 3 of 59 on etoposide and 8 of 138 on paclitaxel."],
  ["p99-ks-aids", "ks", "adverse-event", "ksSafety", "New AIDS-defining illness affected 18 of 132 patients on bleomycin and vincristine, 6 of 59 on etoposide and 22 of 138 on paclitaxel."],
  ["p99-ks-pneumonia", "ks", "adverse-event", "ksSafety", "Bacterial pneumonia affected 11 of 132 patients on bleomycin and vincristine, 3 of 59 on etoposide and 10 of 138 on paclitaxel."],
  ["p99-ks-tb", "ks", "adverse-event", "ksSafety", "Pulmonary tuberculosis affected 5 of 132 patients on bleomycin and vincristine, 2 of 59 on etoposide and 4 of 138 on paclitaxel."],
  ["p99-ks-serious", "ks", "adverse-event", "ksSafety", "Serious non-AIDS-defining events affected 28 of 132 patients on bleomycin and vincristine, 11 of 59 on etoposide and 29 of 138 on paclitaxel."],
  ["p99-ks-infection", "ks", "adverse-event", "ksSafety", "Non-AIDS-defining bacterial infections affected 17 of 132 patients on bleomycin and vincristine, 7 of 59 on etoposide and 16 of 138 on paclitaxel."],
  ["p99-ks-iris", "ks", "adverse-event", "ksSafety", "Suspected inflammatory worsening occurred in two patients on bleomycin and vincristine, six on etoposide and none on paclitaxel."],
  ["p99-ks-pain-0", "bv", "adverse-event", "pain", "Increased pain was reported by 17% on bleomycin and vincristine and 7% on paclitaxel."],
  ["p99-ks-pain-1", "etop", "adverse-event", "pain", "Increased pain was reported by 7% on etoposide and 0% on paclitaxel."],
  ["p99-ks-withdrawal", "ks", "treatment-discontinuation", "withdraw", "Four participants discontinued study participation before starting chemotherapy."],
  ["p99-rt-ibr-hr", "rt", "ipsilateral-breast-tumour-recurrence", "margin", "The concurrent boost met the revised non-inferiority criterion for breast recurrence. The upper 90% confidence limit of 2.04 was below 2.12."],
  ["p99-rt-ibr5", "rt", "ipsilateral-breast-tumour-recurrence", "margin", "At 5 years, estimated ipsilateral breast recurrence was 1.9% with concurrent boost and 2.1% with sequential boost."],
  ["p99-rt-ibr7", "rt", "ipsilateral-breast-tumour-recurrence", "margin", "At 7 years, estimated ipsilateral breast recurrence was 2.6% with concurrent boost and 2.2% with sequential boost."],
  ["p99-rt-rnr-hr", "rt", "locoregional-recurrence", "rt", "The hazard ratio for regional nodal recurrence with concurrent versus sequential boost was 1.13 (95% CI 0.54 to 2.38)."],
  ["p99-rt-rnr5", "rt", "locoregional-recurrence", "rt", "At 5 years, estimated regional nodal recurrence was 1.2% with concurrent boost and 1% with sequential boost."],
  ["p99-rt-rnr7", "rt", "locoregional-recurrence", "rt", "At 7 years, estimated regional nodal recurrence was 1.2% with concurrent boost and 1.2% with sequential boost."],
  ["p99-rt-dfs-hr", "rt", "disease-free-survival", "rt", "The hazard ratio for disease-free survival with concurrent versus sequential boost was 1.17 (95% CI 0.95 to 1.45)."],
  ["p99-rt-dfs5", "rt", "disease-free-survival", "rt", "At 5 years, estimated disease-free survival was 88.5% with concurrent boost and 90.2% with sequential boost."],
  ["p99-rt-dfs7", "rt", "disease-free-survival", "rt", "At 7 years, estimated disease-free survival was 84.7% with concurrent boost and 86.9% with sequential boost."],
  ["p99-rt-ddfs-hr", "rt", "distant-disease-free-survival", "rt", "The hazard ratio for distant disease-free survival with concurrent versus sequential boost was 1.12 (95% CI 0.89 to 1.4)."],
  ["p99-rt-ddfs5", "rt", "distant-disease-free-survival", "rt", "At 5 years, estimated distant disease-free survival was 90.2% with concurrent boost and 91.5% with sequential boost."],
  ["p99-rt-ddfs7", "rt", "distant-disease-free-survival", "rt", "At 7 years, estimated distant disease-free survival was 86.9% with concurrent boost and 88.2% with sequential boost."],
  ["p99-rt-os-hr", "rt", "overall-survival", "rt", "The hazard ratio for overall survival with concurrent versus sequential boost was 0.99 (95% CI 0.74 to 1.36)."],
  ["p99-rt-os5", "rt", "overall-survival", "rt", "At 5 years, estimated overall survival was 95.1% with concurrent boost and 95.6% with sequential boost."],
  ["p99-rt-os7", "rt", "overall-survival", "rt", "At 7 years, estimated overall survival was 93.6% with concurrent boost and 93.5% with sequential boost."],
  ["p99-rt-fg", "rt", "ipsilateral-breast-tumour-recurrence", "margin", "The Fine–Gray analysis gave a hazard ratio of 1.31 for breast recurrence (90% CI 0.84 to 2.03)."],
  ["p99-rt-interaction", "rt", "ipsilateral-breast-tumour-recurrence", "strata", "The authors found no significant interaction between boost timing and the variables used to stratify randomisation."],
  ["p99-rt-schedules", "rt", "ipsilateral-breast-tumour-recurrence", "strata", "Exploratory comparisons met the breast recurrence non-inferiority criterion against each sequential schedule."],
  ["p99-rt-tox", "rt", "adverse-event", "rtSafety", "The test for a difference in grade 3–4 toxicity by boost schedule gave P = 0.81. No treatment-related deaths were reported."],
  ["p99-rt-high-3", "rt", "adverse-event", "rtSafety", "The highest recorded toxicity was grade 3 for 35 of 1122 patients with concurrent boost and 34 of 1094 with sequential boost."],
  ["p99-rt-high-4", "rt", "adverse-event", "rtSafety", "The highest recorded toxicity was grade 4 for 4 of 1122 patients with concurrent boost and 2 of 1094 with sequential boost."],
  ["p99-rt-skin-3", "rt", "adverse-event", "rtSafety", "Grade 3 radiation dermatitis was recorded for 5 of 1122 patients with concurrent boost and 12 of 1094 with sequential boost."],
  ["p99-rt-skin-4", "rt", "adverse-event", "rtSafety", "Grade 4 radiation dermatitis was recorded for 0 of 1122 patients with concurrent boost and 1 of 1094 with sequential boost."],
  ["p99-rt-pain-3", "rt", "adverse-event", "rtSafety", "Grade 3 breast pain was recorded for 4 of 1122 patients with concurrent boost and 2 of 1094 with sequential boost."],
  ["p99-rt-pain-4", "rt", "adverse-event", "rtSafety", "Grade 4 breast pain was recorded for 0 of 1122 patients with concurrent boost and 0 of 1094 with sequential boost."],
  ["p99-rt-fatigue-3", "rt", "adverse-event", "rtSafety", "Grade 3 fatigue was recorded for 0 of 1122 patients with concurrent boost and 2 of 1094 with sequential boost."],
  ["p99-rt-fatigue-4", "rt", "adverse-event", "rtSafety", "Grade 4 fatigue was recorded for 0 of 1122 patients with concurrent boost and 0 of 1094 with sequential boost."],
  ["p99-rt-frac-3", "frac", "adverse-event", "fraction", "In the sequential arm, 22 of 574 patients treated in 25 fractions and 12 of 520 treated in 16 fractions had a maximum toxicity grade of 3."],
  ["p99-rt-frac-4", "frac", "adverse-event", "fraction", "In the sequential arm, 1 of 574 patients treated in 25 fractions and 1 of 520 treated in 16 fractions had a maximum toxicity grade of 4."],
  ["p99-rt-cos-one", "rt", "cosmetic-outcome", "cosmetic", "Patient-rated breast appearance at one year met the non-inferiority criterion. Mean changes were 0.183 with concurrent boost and 0.18 with sequential boost."],
  ["p99-rt-cos-three", "rt", "cosmetic-outcome", "cosmetic", "Patient-rated breast appearance at three years met the non-inferiority criterion. Mean changes were 0.18 with concurrent boost and 0.16 with sequential boost."],
  ["p99-rt-cos-doctor", "rt", "cosmetic-outcome", "cosmetic", "Physician-rated breast appearance at three years met the non-inferiority criterion. Mean changes were 0.32 with concurrent boost and 0.32 with sequential boost."],
  ["p99-rt-cos-photo", "rt", "cosmetic-outcome", "cosmetic", "Central photographic assessment at three years met the non-inferiority criterion. Mean changes were 0.37 with concurrent boost and 0.54 with sequential boost."],
  ["p99-rt-md-good-0", "rt", "cosmetic-outcome", "cosmetic", "Appearance was rated excellent or good by physicians at baseline in 94.9% of the concurrent group and 96% of the sequential group."],
  ["p99-rt-md-good-1", "rt", "cosmetic-outcome", "cosmetic", "Appearance was rated excellent or good by physicians at three years in 82.4% of the concurrent group and 85.9% of the sequential group."],
  ["p99-rt-photo-good-0", "rt", "cosmetic-outcome", "cosmetic", "Appearance was rated excellent or good by central reviewers at baseline in 89.8% of the concurrent group and 87.9% of the sequential group."],
  ["p99-rt-photo-good-1", "rt", "cosmetic-outcome", "cosmetic", "Appearance was rated excellent or good by central reviewers at three years in 72% of the concurrent group and 64.2% of the sequential group."],
  ["p99-rt-ibr-events", "rt", "ipsilateral-breast-tumour-recurrence", "margin", "Investigators recorded 32 recurrences in the treated breast with concurrent boost and 24 with sequential boost."],
  ["p99-rt-nodal-events", "rt", "locoregional-recurrence", "rt", "Investigators recorded 15 regional nodal recurrences with concurrent boost and 13 with sequential boost."],
  ["p99-rt-dfs-events", "rt", "disease-free-survival", "rt", "Investigators recorded 187 disease-free survival events with concurrent boost and 157 with sequential boost."],
  ["p99-rt-ddfs-events", "rt", "distant-disease-free-survival", "rt", "Investigators recorded 161 distant disease-free survival events with concurrent boost and 142 with sequential boost."],
  ["p99-rt-os-events", "rt", "overall-survival", "rt", "Investigators recorded 83 deaths with concurrent boost and 81 with sequential boost."],
  ["p99-rt-bctos-year", "rt", "cosmetic-outcome", "cosmetic", "At year 1, mean patient ratings were 1.82 with concurrent boost and 1.86 with sequential boost. Higher scores indicate worse appearance."],
  ["p99-rt-bctos-late", "rt", "cosmetic-outcome", "cosmetic", "At year 3, mean patient ratings were 1.79 with concurrent boost and 1.84 with sequential boost. Higher scores indicate worse appearance."],
];

const results = new Map(Object.keys(batch).flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && "endpointType" in r ? [[r.id, r] as const] : []));

for (const [result, route, endpoint, caution, statement] of readings) {
  const row = results.get(result);
  if (!row) throw new Error("Missing Pool 99 result " + result);
  const { slice, population, comparatorKind, ...arms }: Design = designs[route];
  const extra = additions[slice];
  const single = route === "key";
  const safety = row.endpointType === "safety";
  const randomized = !safety && (row.groupBasis === "assigned-strategy" || row.groupBasis === "assigned-treatment")
    && row.kind !== "event-count" && !["drop", "retention", "deviations", "withdraw", "cosmetic"].includes(caution);
  const limit = limits[caution];
  const applicability: Record<string, string> = {};
  if (row.subgroup && !row.subgroup.prespecified) applicability.subgroup = limit;
  if (row.analysis === "post-hoc" || row.analysis === "exploratory") applicability.analysis = limit;
  if (row.analysis === "interim") applicability.immature = limit;
  if (randomized && row.kind === "relative-effect" && row.confidenceInterval &&
    row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) applicability.imprecise = limit;
  const assay = route === "key" && /^p99-key-(pos|neg)-/.test(result)
    ? "PD-L1 IHC 22C3 pharmDx, combined positive score of at least one defines positivity" : undefined;
  extra.bindings.push({ result, population, endpoint, comparatorKind, assay, ...arms });
  extra.claims.push({
    id: result, statement, situation: population, assay, ...arms, outcome: { endpoint, timeOrigin: row.timeOrigin },
    kind: safety ? "safety" : randomized ? "effect" : route === "risk" ? "prognosis" : "rate",
    evidence: [{
      result, direction: "supports", applicability,
      inference: single ? "single-arm" : randomized ? "randomized-comparison"
        : route === "risk" ? "prognostic-association" : "rate-description",
    }],
  });
  extra.defeaters.push({
    id: result + (single ? "-no-control" : "-limit"), target: { claim: result }, basis: { result },
    kind: "undercutting", status: single ? "open" : "residual",
    statement: single ? "The anal cancer cohort had no control group. " + limit : limit,
  });
}

// Only the figures give the individual mortality estimates. Preserve the authors’ comparison without estimating values from curves.
const mortality = {
  label: "A5263/AMC-066, Results, mortality", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7236082/",
  checkedOn: "2026-12-12", text: "Although the differences in the death rates failed to reach statistical significance, the rates of IERC-confirmed Kaposi sarcoma progression or death, and the rates of death by week 48 were higher in the etoposide plus ART and bleomycin and vincristine plus ART arms than in the paclitaxel plus ART arm (figure 2). Similarly, although the time to death analysis did not show a significant difference between arms, the time to death and the time to progression or death analyses showed higher risk for both etoposide plus ART and bleomycin and vincristine plus ART than for paclitaxel plus ART (figure 3).",
};
const ks = additions["kaposi-sarcoma-treatment"];
ks.claims.push({
  id: "p99-ks-deaths", kind: "effect", situation: hivT1, outcome: { endpoint: "overall-survival" },
  regimen: designs.ks.regimen,
  statement: "Mortality was numerically higher with each alternative chemotherapy than with paclitaxel. The differences were not statistically significant.",
  evidence: [{ direction: "supports", inference: "randomized-comparison", quote: mortality }],
});
ks.defeaters.push({
  id: "p99-ks-deaths-limit", target: { claim: "p99-ks-deaths" }, basis: { quote: mortality },
  kind: "undercutting", status: "residual", statement: "Both comparisons stopped early for differences in progression-free survival. Mortality was secondary.",
});

export function appendPool99(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name];
  if (!extra) return;
  Object.assign(slice, {
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
    cohorts: [...slice.cohorts, ...extra.cohorts],
  });
}
