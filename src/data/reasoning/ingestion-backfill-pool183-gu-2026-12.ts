import type { Cohort, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import batch from "../paper-results-fulltext-pool183-gu-2026-12.json";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { AFTER_ARPI } from "./metastatic-prostate/situations";
import { FIRST_LINE } from "./rcc-treatment/situations";
import { poorNonSeminoma } from "./testicular-gct/situations";
import { carbo } from "./urothelial-treatment/situations";

// SHA-256 of NCBI PMC efetch JATS before parsing.
// PMC4410298 957b691d817dfd706f919a2c5c29be7a748e1719f5b13114a0190a835e9c6f5e
// PMC9406237 8fd653504ddea0027282fe89d9f215a858097e5e835fcc0581f82e02bd3a4438
// PMC11402049 7ca4bb3c80691fdfbdc6876c9f516e23978cded189215083e85b692177a3abea
// PMC12522107 8473bab8cc5fe9e0e042e47bd8d7fcc477e199cba44dfd30fda32c5cafa7b327
// The TE23 follow-up (PMC7045084, Methods) confirms both survival clocks
// start at randomisation. All estimates here come from the original report.
// CheckMate 9ER already links its final OS estimate to the preceding cut.
// Medians and landmarks here do not replace that hazard ratio.

type Trial = Pick<ResultBindingInput, "intervention" | "comparator"> & {
  slice: string;
  population: Situation;
  cohorts: Cohort[];
};

const trials: Record<keyof typeof batch, Trial> = {
  "25001888": {
    slice: "testicular-gct", population: poorNonSeminoma,
    intervention: ["carboplatin", "bleomycin", "vincristine", "cisplatin", "etoposide"],
    comparator: ["bleomycin", "etoposide", "cisplatin"],
    cohorts: [
      { id: "p183-te23", trial: "mrc-te23", n: 89,
        description: "MRC TE23 randomised 43 participants to CBOP/BEP and 46 to BEP. The cohort included testicular and extragonadal primaries." },
    ],
  },
  "35013615": {
    slice: "metastatic-prostate", population: AFTER_ARPI,
    intervention: ["atezolizumab", "enzalutamide"], comparator: ["enzalutamide"],
    cohorts: [
      { id: "p183-im", trial: "imbassador250", n: 759,
        description: "IMbassador250 randomised 379 men to the combination and 380 to enzalutamide alone after an androgen synthesis inhibitor." },
      { id: "p183-im-treated", trial: "imbassador250", containedIn: "p183-im",
        description: "IMbassador250 safety population, 374 treated with the combination and 376 with enzalutamide alone.",
        overlapsWith: ["p183-im-response", "p183-im-positive"] },
      { id: "p183-im-response", trial: "imbassador250", containedIn: "p183-im",
        description: "IMbassador250 objective response assessment, 131 on the combination and 135 on enzalutamide alone.",
        overlapsWith: ["p183-im-positive"] },
      { id: "p183-im-positive", trial: "imbassador250", containedIn: "p183-im", n: 22,
        description: "IMbassador250 participants with PD-L1 IC2/3 tumours in the exploratory biomarker analysis." },
    ],
  },
  "39214051": {
    slice: "urothelial-treatment", population: carbo,
    intervention: ["avelumab", "carboplatin", "gemcitabine"], comparator: ["carboplatin", "gemcitabine"],
    cohorts: [
      { id: "p183-indu", trial: "inducomain", n: 85,
        description: "INDUCOMAIN randomised 42 participants to avelumab induction, combination and maintenance and 43 to chemotherapy alone." },
      { id: "p183-indu-treated", trial: "inducomain", containedIn: "p183-indu",
        description: "INDUCOMAIN safety population, 41 patients who started the avelumab sequence and 43 who started chemotherapy alone." },
    ],
  },
  "40998092": {
    slice: "rcc-treatment", population: FIRST_LINE,
    intervention: ["nivolumab", "cabozantinib"], comparator: ["sunitinib"],
    cohorts: [], // Reuse the randomised and treated cohorts from the earlier reports.
  },
};

const readings: Record<string, [Endpoint, statement: string, limitation: string]> = {
  "p183-te23-response": ["objective-response",
    "Favourable response occurred in 74.4% with CBOP/BEP and 60.9% with BEP.",
    "The trial tested the intensive regimen against a response threshold. The standard arm provided a benchmark and the trial lacked power for a definitive comparison."],
  "p183-te23-stabilisation": ["objective-response",
    "The authors saw a larger apparent response difference among patients who had received stabilising chemotherapy.",
    "This planned subgroup comparison involved few patients. No interaction test establishes that prior chemotherapy changed the effect."],
  "p183-te23-pfs": ["progression-free-survival",
    "The hazard ratio for progression or death with CBOP/BEP versus BEP was 0.59.",
    "The trial lacked power to compare survival. The interval includes no difference and the cohort also included people with extragonadal tumours."],
  "p183-te23-pfs-year": ["progression-free-survival",
    "At 1 year, estimated progression-free survival was 65% with CBOP/BEP and 43% with BEP.",
    "The protocol counted many treatment failures as immediate events. This estimate describes disease control under that definition."],
  "p183-te23-os": ["overall-survival",
    "The hazard ratio for death with CBOP/BEP versus BEP was 0.78.",
    "The trial lacked power to compare survival. The interval includes no difference and the cohort also included people with extragonadal tumours."],
  "p183-te23-platelets": ["adverse-event",
    "Grade 3 or 4 thrombocytopenia affected 54% with CBOP/BEP and 18% with BEP.",
    "These rates describe low platelet counts during chemotherapy. They do not measure later toxicity or bleeding risk directly."],

  "p183-im-os": ["overall-survival",
    "Adding atezolizumab to enzalutamide did not significantly improve overall survival. The hazard ratio for death was 1.12.",
    "The trial stopped early for futility. The interval includes no difference and does not establish that the treatments were equivalent."],
  "p183-im-clinical": ["overall-survival",
    "The authors described similar overall survival findings across the clinical subgroups and the full trial population.",
    "This qualitative summary cannot establish that the treatment effect was the same for every subgroup."],
  "p183-im-rpfs": ["progression-free-survival",
    "The hazard ratio for radiographic progression or death with added atezolizumab was 0.90.",
    "The interval includes no effect. Formal testing of key secondary endpoints depended on a positive overall survival result."],
  "p183-im-pdl1": ["progression-free-survival",
    "In the subgroup with high PD-L1 expression on immune cells, the hazard ratio for progression or death with added atezolizumab was 0.28.",
    "This small exploratory subgroup showed a different pattern for overall survival. The result cannot establish that PD-L1 predicts benefit."],
  "p183-im-orr": ["objective-response",
    "Objective response was 13.7% with atezolizumab plus enzalutamide and 7.4% with enzalutamide alone.",
    "Only a subset contributed to the response assessment. Formal secondary testing depended on a significant overall survival result."],
  "p183-im-fatal": ["adverse-event",
    "Grade 5 adverse events occurred in 4.3% with atezolizumab plus enzalutamide and 3.2% with enzalutamide alone.",
    "These fatal events include deaths that investigators did not attribute to treatment. The analysis included only patients who received therapy."],

  "p183-indu-orr": ["objective-response",
    "Objective response was 59.5% with the avelumab sequence and 53.5% with chemotherapy alone. The difference was not statistically significant.",
    "The study tested an entire sequence. Some patients progressed or died during induction before they could start chemotherapy."],
  "p183-indu-os": ["overall-survival",
    "The hazard ratio for death with the avelumab sequence versus chemotherapy alone was 0.91.",
    "The interval includes both lower and higher mortality. This small trial was designed around response and cannot establish equivalent survival."],
  "p183-indu-os-median": ["overall-survival",
    "Median overall survival was 11.1 months with the avelumab sequence and 13.2 months with chemotherapy alone.",
    "The interval includes both lower and higher mortality. This small trial was designed around response and cannot establish equivalent survival."],
  "p183-indu-pfs": ["progression-free-survival",
    "The hazard ratio for progression or death with the avelumab sequence versus chemotherapy alone was 0.99.",
    "The interval includes no effect. Investigators assessed progression locally and knew the treatment assignment."],
  "p183-indu-pfs-median": ["progression-free-survival",
    "Median progression-free survival was 6.9 months with the avelumab sequence and 7.4 months with chemotherapy alone.",
    "The interval includes no effect. Investigators assessed progression locally and knew the treatment assignment."],
  "p183-indu-cps": ["progression-free-survival",
    "The authors found no evidence that PD-L1 positivity identified a progression-free survival benefit from adding avelumab.",
    "PD-L1 status was unknown for some patients. Small strata and the lack of a reported interaction test leave differences between subgroups uncertain."],
  "p183-indu-severe": ["adverse-event",
    "Grade 3 or worse treatment-related adverse events occurred in 70.7% with the avelumab sequence and 72.1% with chemotherapy alone.",
    "Only patients who started study therapy contributed. Investigators knew the assignments when judging whether treatment caused an event."],

  "p183-renal-pfs": ["progression-free-survival",
    "At final follow-up, the hazard ratio for progression or death with nivolumab plus cabozantinib versus sunitinib was 0.58.",
    "The final analysis was descriptive. It followed the same participants as the original analysis and provides no independent confirmation."],
  "p183-renal-pfs-median": ["progression-free-survival",
    "Median progression-free survival was 16.4 months with nivolumab plus cabozantinib and 8.3 months with sunitinib.",
    "The final analysis was descriptive. It followed the same participants as the original analysis and provides no independent confirmation."],
  "p183-renal-pfs-landmark": ["progression-free-survival",
    "At 60 months, estimated progression-free survival was 13.6% with nivolumab plus cabozantinib and 3.6% with sunitinib.",
    "These estimates describe a fixed point on the progression curves. They cannot establish the duration of benefit for an individual."],
  "p183-renal-os-median": ["overall-survival",
    "Median overall survival was 46.5 months with nivolumab plus cabozantinib and 35.5 months with sunitinib.",
    "Later therapies could affect survival in both groups. The medians describe assigned treatment strategies across follow-up."],
  "p183-renal-orr": ["objective-response",
    "Confirmed response was 55.7% with nivolumab plus cabozantinib and 27.4% with sunitinib.",
    "Response describes tumour shrinkage. It does not tell a patient how long that response lasted."],
  "p183-renal-sites": ["progression-free-survival",
    "Progression-free survival favoured nivolumab plus cabozantinib across the liver, bone and lung metastasis subgroups.",
    "The liver and lung analyses were post hoc. Patients could have metastases at multiple sites and the comparison cannot establish equal benefit."],
  "p183-renal-severe": ["adverse-event",
    "Grade 3 or 4 treatment-related adverse events affected 217 of 320 patients with nivolumab plus cabozantinib and 176 of 320 with sunitinib.",
    "Only treated patients contributed. Investigators knew the treatment assignment when judging the cause of each event."],
  "p183-renal-stop": ["treatment-discontinuation",
    "Treatment-related events led to stopping a study drug in 28.1% with nivolumab plus cabozantinib and 10.9% with sunitinib.",
    "Stopping either drug counted in the combination group. Some patients continued the other drug."],
};

export function appendPool183(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const pmid = (Object.keys(trials) as (keyof typeof batch)[]).find(key => trials[key].slice === name);
  if (!pmid) return;
  const { population, intervention, comparator, cohorts } = trials[pmid];
  const extra: SliceAddition = { cohorts, bindings: [], claims: [], defeaters: [] };
  for (const row of batch[pmid]) {
    const result = row.id;
    const [endpoint, statement, limitation] = readings[result];
    const id = result + "-claim";
    const safety = row.endpointType === "safety";
    const rate = row.kind === "reported-percentage";
    const timeOrigin = "timeOrigin" in row && row.timeOrigin === "randomization" ? row.timeOrigin : undefined;
    const assay = result === "p183-im-pdl1" ? "VENTANA SP142 IHC (immune cells)"
      : result === "p183-indu-cps" ? "PD-L1 IHC 22C3 pharmDx (CPS)" : undefined;
    const applicability: Record<string, string> = {};
    if (row.analysis === "exploratory") applicability.analysis = limitation;
    if ("maturity" in row && row.maturity?.final === false) applicability.immature = limitation;
    if ("confidenceInterval" in row && row.confidenceInterval &&
        row.confidenceInterval.lower < 1 && row.confidenceInterval.upper > 1) applicability.imprecise = limitation;

    extra.bindings.push({ result, population, intervention, comparator, comparatorKind: "active", endpoint, assay });
    extra.claims.push({
      id, statement, situation: population, intervention, comparator, assay, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : rate ? "rate" : "effect",
      evidence: [{ result, direction: "supports", applicability,
        inference: rate ? "rate-description" : "subgroup" in row ? "randomized-subgroup" : "randomized-comparison" }],
    });
    extra.defeaters.push({
      id: result + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limitation,
    });
  }
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
