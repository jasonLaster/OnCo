import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";
import type { Endpoint, InterventionItem } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { hodgkin } from "./hodgkin-lymphoma/situations";
import { cilta, ide } from "./myeloma-treatment/bindings";
import { relapse } from "./myeloma-treatment/situations";

// Europe PMC fullTextXML, SHA-256 of each response before parsing.
// PMID 28885612  PMC5709754  faeadb5b5ca3c1aa16d799267731214fce4f336ed7885e6c339fe1cc38035f66
// PMID 32055000  PMC7214244  13cec1a7f3948072d5134350e25c486c42cac9a681f470d22240b5b2b54a33fe
// PMID 34310745  PMC9290945  2ee74bdd08db4b580ef3a4b4af232bc20e69b0687a6143ce1f9ed1c807d2c5e8
// PMID 40353795  PMC12068320  82fa63e765f1256c17a03d8c9548c96a3a1b0d368d02767dbc3820758de8b530
const articles = {
  "28885612": "https://pmc.ncbi.nlm.nih.gov/articles/PMC5709754/",
  "32055000": "https://pmc.ncbi.nlm.nih.gov/articles/PMC7214244/",
  "34310745": "https://pmc.ncbi.nlm.nih.gov/articles/PMC9290945/",
  "40353795": "https://pmc.ncbi.nlm.nih.gov/articles/PMC12068320/",
};

function addition(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const additions = {
  "hodgkin-lymphoma": addition([
    { id: "p116-hl", n: 102, description: "Younes cohort with Hodgkin lymphoma relapsing after autologous transplantation" },
  ]),
  "t-cell-lymphoma": addition([
    { id: "p116-alcl", n: 58, description: "Pro cohort treated for relapsed or refractory systemic anaplastic large cell lymphoma" },
  ]),
  "myeloma-treatment": addition([
    { id: "p116-bb", n: 33, description: "Patients given bb2121 for relapsed or refractory myeloma in the BCMA review" },
    // The LCAR-B38M results use the existing LEGEND-2 cohort from Pool 24.
  ]),
  "dlbcl-treatment": addition([
    { id: "p116-zuma", trial: "zuma-1", n: 101, description: "ZUMA-1 phase 2 participants with refractory large B-cell lymphoma" },
    { id: "p116-zuma-pr", n: 33, containedIn: "p116-zuma", description: "ZUMA-1 participants with a partial response at one month" },
    { id: "p116-juliet", trial: "juliet", n: 167, description: "Patients enrolled in JULIET" },
    { id: "p116-juliet-infused", n: 115, containedIn: "p116-juliet", description: "JULIET participants who received tisagenlecleucel" },
    { id: "p116-juliet-pr", n: 28, containedIn: "p116-juliet-infused", description: "JULIET participants with an initial partial response" },
    { id: "p116-phased", n: 19, description: "Individuals with diffuse large B-cell lymphoma contributing 50 samples for assay comparison" },
  ]),
};

type Study = {
  slice: keyof typeof additions;
  pmid: keyof typeof articles;
  cohort: string;
  population: string;
  situation: Situation;
  intervention: InterventionItem[];
  group: string;
  location: string;
  sourceContext: string;
  contextLocation?: string;
  limit: string;
};

type Estimate =
  | { numerator: number; denominator: number }
  | { percent: number; confidenceInterval?: { levelPercent: number; lower: number; upper: number } }
  | { events: number };

type Finding = {
  key: string;
  endpoint: Endpoint;
  label: string;
  estimate: Estimate;
  sourceSpan: string;
  statement: string;
  assessment: string;
  grade?: { minimum: number; maximum?: number };
  followUp?: { statistic: "median"; value: number; unit: "months" };
  subgroup?: string;
  limit?: string;
};

const results: Record<string, PaperResult[]> = {};

function report(study: Study, finding: Finding) {
  const { pmid, cohort, population, situation, intervention, group, location, sourceContext } = study;
  const { endpoint, estimate, assessment, sourceSpan, statement, subgroup } = finding;
  const id = "p116-" + finding.key;
  const safety = endpoint === "adverse-event";
  const assay = endpoint === "ctdna-detection";
  const kind = "events" in estimate ? "event-count" : "percent" in estimate ? "reported-percentage" : "observed-proportion";
  const result = PaperResultSchema.parse({
    id, cohort, population, kind, endpoint: finding.label,
    endpointType: safety ? "safety" : assay || endpoint === "mrd-negativity" ? "biomarker" : "clinical",
    groupBasis: "single-group", groups: [{ group, ...estimate }],
    ...(kind !== "event-count" && { assessment }),
    ...(finding.grade && { adverseEventGrade: finding.grade }),
    ...(finding.followUp && { followUp: finding.followUp }),
    ...(subgroup && { subgroup: { definition: subgroup, basis: "observed-outcome" } }),
    ...(assay && { analysisUnit: "specimens", clustering: { within: "patients", count: 19 } }),
    source: { section: "full-text", url: articles[pmid], location, text: sourceSpan },
    context: { location: study.contextLocation ?? location, text: sourceContext },
  });
  (results[pmid] ??= []).push(result);

  const slice = additions[study.slice];
  const limit = finding.limit ?? study.limit;
  const arms = { intervention, comparator: [], ...(assay && { assay: "PhasED-Seq with an SNV-based reference assay" }) };
  slice.bindings.push({ result: id, population: situation, endpoint, ...arms, comparatorKind: "none" });
  slice.claims.push({
    id, statement, situation, ...arms, kind: safety ? "safety" : "rate", outcome: { endpoint },
    evidence: [{ result: id, direction: "supports", inference: assay ? "rate-description" : "single-arm",
      applicability: subgroup ? { subgroup: limit } : undefined }],
  });
  slice.defeaters.push({
    id: id + "-no-control", target: { claim: id }, basis: { result: id }, kind: "undercutting", status: "open",
    statement: (assay ? "There was no treatment control group. " : "The study had no control group. ") + limit,
  });
}

// The CD30 review describes two separate single-arm cohorts.
const hl: Study = {
  slice: "hodgkin-lymphoma", pmid: "28885612", cohort: "p116-hl",
  situation: { ...hodgkin, chlSetting: ["relapse-after-asct"] },
  population: "Hodgkin lymphoma relapsing after autologous stem cell transplantation",
  intervention: ["brentuximab-vedotin"], group: "Brentuximab vedotin",
  location: "Brentuximab vedotin—clinical studies",
  sourceContext: "Younes et al. reported results for 102 patients with HL who had relapsed after auSCT.",
  limit: "The review describes people who relapsed after transplantation. Their response rates cannot predict how long a remission will last.",
};
const hlResponse = "The objective response rate (ORR) was 75%, with a CR rate of 34%.";
report(hl, {
  key: "hl-orr", endpoint: "objective-response", label: "Objective response", estimate: { percent: 75 },
  assessment: "Response to brentuximab vedotin after relapse", sourceSpan: hlResponse,
  statement: "The review reports an objective response to brentuximab vedotin in 75% of patients with Hodgkin lymphoma who relapsed after autologous transplantation.",
});
report(hl, {
  key: "hl-cr", endpoint: "complete-response", label: "Complete response", estimate: { percent: 34 },
  assessment: "Response to brentuximab vedotin after relapse", sourceSpan: hlResponse,
  statement: "The review reports a complete response to brentuximab vedotin in 34% of the post-transplant Hodgkin lymphoma cohort.",
});

const alcl: Study = {
  ...hl, slice: "t-cell-lymphoma", cohort: "p116-alcl",
  situation: { cancer: "peripheral-t-cell-lymphoma", tclSetting: ["relapsed-refractory-ptcl"], tclHistology: ["alk-positive-alcl", "alk-negative-alcl"] },
  population: "Relapsed or refractory systemic anaplastic large cell lymphoma",
  sourceContext: "Pro et al. reported results for a cohort with relapsed/refractory systemic ALCL.",
  limit: "The review pools systemic anaplastic large cell lymphoma cases. It gives no separate response rate by ALK status here.",
};
const alclResponse = "58 patients were dosed with 1.8\u2009mg/kg every three weeks; 50 patients (86%) achieved objective responses, including 33 patients attaining CR and 17 patients attaining PR.";
report(alcl, {
  key: "alcl-orr", endpoint: "objective-response", label: "Objective response", estimate: { numerator: 50, denominator: 58 },
  assessment: "Response to brentuximab vedotin", sourceSpan: alclResponse,
  statement: "The review reports objective responses in 50 of 58 people given brentuximab vedotin for relapsed or refractory systemic anaplastic large cell lymphoma.",
});
report(alcl, {
  key: "alcl-cr", endpoint: "complete-response", label: "Complete response", estimate: { numerator: 33, denominator: 58 },
  assessment: "Response to brentuximab vedotin", sourceSpan: alclResponse,
  statement: "The review reports complete responses in 33 of 58 people given brentuximab vedotin for relapsed or refractory systemic anaplastic large cell lymphoma.",
});

// Early BCMA CAR T-cell cohorts as reported in the review.
const bb: Study = {
  slice: "myeloma-treatment", pmid: "32055000", cohort: "p116-bb", situation: relapse,
  population: "Relapsed or refractory multiple myeloma treated with bb2121",
  intervention: ide, group: "bb2121", location: "bb2121 and bb21217",
  sourceContext: "The CAR T-cell therapy bb2121 has been investigated in patients with RRMM who have ≥50% BCMA expression on malignant cells [34].",
  limit: "This small cohort in the review cannot establish how bb2121 compares with other treatments or how long responses last.",
};
const bbResponse = "The ORR was 85% (28/33 patients) and 45% of patients experienced CR or sCR, with a median duration of response of 10.9 months.";
report(bb, {
  key: "bb-orr", endpoint: "objective-response", label: "Objective response", estimate: { numerator: 28, denominator: 33 },
  assessment: "Response after infusion", sourceSpan: bbResponse,
  statement: "The myeloma review reports objective responses in 28 of 33 patients given bb2121.",
});
report(bb, {
  key: "bb-cr", endpoint: "complete-response-or-better", label: "Complete or stringent complete response",
  estimate: { percent: 45 }, assessment: "Response after infusion", sourceSpan: bbResponse,
  statement: "The myeloma review reports a complete or stringent complete response in 45% of patients given bb2121.",
});
report(bb, {
  key: "bb-severe", endpoint: "adverse-event", label: "At least one grade 3 or higher adverse event",
  estimate: { percent: 97 }, grade: { minimum: 3 }, assessment: "During study follow-up",
  sourceSpan: "All 33 patients experienced AEs, with 97% of patients experiencing at least one grade\u2009≥\u20093 AE.",
  statement: "The myeloma review reports at least one grade 3 or higher adverse event in 97% of patients given bb2121.",
  limit: "This includes events from any cause. Prior treatments and the myeloma itself may have contributed.",
});
report(bb, {
  key: "bb-crs", endpoint: "adverse-event", label: "Cytokine release syndrome of any grade",
  estimate: { percent: 76 }, assessment: "During study follow-up",
  sourceSpan: "CRS occurred in 76% of patients, including grade 3 CRS in two patients.",
  statement: "The myeloma review reports cytokine release syndrome in 76% of patients given bb2121.",
  limit: "The percentage includes mild cases. Differences in grading can affect comparisons across studies.",
});

const lcar: Study = {
  ...bb, cohort: "p24-heme-legend-treated", population: "Relapsed or refractory multiple myeloma treated with three infusions of LCAR-B38M",
  intervention: cilta, group: "LCAR-B38M", location: "LCAR-B38M",
  sourceContext: "LCAR-B38M is a dual epitope-binding CAR T-cell therapy directed against two distinct BCMA epitopes that was investigated in a phase 1 trial in patients with RRMM [32].",
  limit: "The review describes a small early cohort receiving split infusions. These patients also appear in the original trial report.",
};
const lcarResponse = "Treatment with three infusions of LCAR-B38M administered over 7 days resulted in an ORR of 88% (50/57 patients), including 39 CR, three VGPR, and eight PR, and an MRD negativity rate of 63% (36/57 patients) as assessed by bone marrow flow cytometry";
report(lcar, {
  key: "lcar-orr", endpoint: "objective-response", label: "Objective response", estimate: { numerator: 50, denominator: 57 },
  assessment: "After the three infusions", sourceSpan: lcarResponse,
  statement: "The myeloma review reports objective responses in 50 of 57 patients given LCAR-B38M.",
});
report(lcar, {
  key: "lcar-mrd", endpoint: "mrd-negativity", label: "Negative for residual disease by bone marrow flow cytometry",
  estimate: { numerator: 36, denominator: 57 }, assessment: "After the three infusions", sourceSpan: lcarResponse,
  statement: "The myeloma review reports that bone marrow flow cytometry found no residual disease in 36 of 57 patients given LCAR-B38M.",
  limit: "A negative result depends on the sensitivity of the marrow test and cannot establish that the disease will stay away.",
});
report(lcar, {
  key: "lcar-crs", endpoint: "adverse-event", label: "Cytokine release syndrome of any grade",
  estimate: { numerator: 51, denominator: 57 }, assessment: "During study follow-up",
  sourceSpan: "Ninety percent (51/57) of patients experienced CRS of any severity, including four patients (7%) with grade\u2009≥\u20093 CRS, and grade 1 neurotoxicity was observed in one patient.",
  statement: "The myeloma review reports cytokine release syndrome of any grade in 51 of 57 patients given LCAR-B38M.",
});
const lcarSafety = "The most common grade\u2009≥\u20093 AEs were leukopenia (30%), thrombocytopenia (23%), and aspartate aminotransferase elevations (21%).";
for (const [key, event, percent] of [
  ["leukopenia", "leukopenia", 30], ["thrombocytopenia", "thrombocytopenia", 23],
  ["ast", "raised aspartate aminotransferase", 21],
] as const) {
  report(lcar, {
    key: "lcar-" + key, endpoint: "adverse-event", label: "Grade 3 or higher " + event,
    estimate: { percent }, grade: { minimum: 3 }, assessment: "During study follow-up", sourceSpan: lcarSafety,
    statement: `The myeloma review reports grade 3 or higher ${event} in ${percent}% of patients given LCAR-B38M.`,
    limit: "The review lists selected severe events. People could have more than one, so the percentages cannot be added.",
  });
}

// The review pools large B-cell histologies. None of these rates is specific to DLBCL.
const zuma: Study = {
  slice: "dlbcl-treatment", pmid: "34310745", cohort: "p116-zuma",
  situation: { cancer: "non-hodgkin-lymphoma" }, population: "Refractory large B-cell lymphoma in phase 2 of ZUMA-1",
  intervention: ["axicabtagene-ciloleucel"], group: "Axicabtagene ciloleucel",
  location: "Efficacy outcomes", contextLocation: "Design of key clinical trials",
  sourceContext: "These seven patients were followed by an additional two cohorts, totaling 101 patients aged 18\u2009years or older in the pivotal phase 2 portion of ZUMA‐1.",
  limit: "The review pools lymphoma subtypes. The count describes responses still ongoing at the data cut, with two transplant recipients censored.",
};
report(zuma, {
  key: "zuma-ongoing", endpoint: "objective-response", label: "Ongoing response at the data cut",
  estimate: { numerator: 39, denominator: 101 }, assessment: "At the data cut", followUp: { statistic: "median", value: 27.1, unit: "months" },
  sourceSpan: "At a median follow‐up of 27.1\u00a0months, 39 of 101 patients (39%) from phase 2 had ongoing responses; two patients underwent alloSCT while in remission and were censored.",
  statement: "The review reports ongoing responses in 39 of 101 patients in phase 2 of ZUMA-1 at a median follow-up of 27.1 months.",
});
const selected = "The review only counts people who already had a partial response. This cannot estimate the chance of a complete response for everyone starting treatment.";
report({ ...zuma, cohort: "p116-zuma-pr", population: "ZUMA-1 participants with a partial response at month one" }, {
  key: "zuma-conversion", endpoint: "complete-response", label: "Conversion from partial to complete response",
  estimate: { numerator: 11, denominator: 33 }, assessment: "After the first month", subgroup: "Partial response at month one",
  sourceSpan: "Furthermore, 11 of 33 patients who achieved a partial response (PR) at month 1 eventually converted to a CR, with the majority of conversions taking place by month 6.",
  statement: "The review reports that 11 of 33 ZUMA-1 patients with a partial response at one month later had a complete response.",
  limit: selected,
});

const juliet: Study = {
  ...zuma, cohort: "p116-juliet", population: "Adults enrolled in JULIET with relapsed or refractory aggressive B-cell lymphoma",
  intervention: ["tisagenlecleucel"], group: "Tisagenlecleucel", location: "Design of key clinical trials",
  sourceContext: "Note, JULIET was the pivotal, global, phase 2 trial that established the safety and efficacy of tisa‐cel in adult patients aged 18\u2009years and older with r/r DLBCL, HGBCL, or tFL.",
  limit: "The review distinguishes enrolment from infusion. Outcomes among those infused may differ from outcomes among everyone enrolled.",
};
report(juliet, {
  key: "juliet-infused", endpoint: "treatment-received", label: "Received tisagenlecleucel after enrolment",
  estimate: { numerator: 115, denominator: 167 }, assessment: "From enrolment to infusion",
  sourceSpan: "A total of 167 patients with aggressive NHL who had relapsed after or were resistant to at least two prior lines of therapy and either had relapsed after or were ineligible for autoSCT were enrolled; 115 of these patients received tisa‐cel.",
  statement: "The review reports that 115 of 167 people enrolled in JULIET received tisagenlecleucel.",
});
report({ ...juliet, cohort: "p116-juliet-pr", population: "JULIET participants with an initial partial response", location: "Efficacy outcomes" }, {
  key: "juliet-conversion", endpoint: "complete-response", label: "Conversion to complete response without additional therapy",
  estimate: { numerator: 15, denominator: 28 }, assessment: "After the initial partial response", subgroup: "Initial partial response",
  sourceSpan: "Notably, just over half (15/28) of patients who had initially achieved a PR eventually converted to a CR without additional therapy.",
  statement: "The review reports that 15 of 28 JULIET patients with an initial partial response later had a complete response without further treatment.",
  limit: selected,
});
const julietSafety: Study = {
  ...juliet, cohort: "p116-juliet-infused", population: "JULIET participants infused with tisagenlecleucel",
  location: "Safety outcomes", sourceContext: "A total of 167 patients with aggressive NHL who had relapsed after or were resistant to at least two prior lines of therapy and either had relapsed after or were ineligible for autoSCT were enrolled; 115 of these patients received tisa‐cel.",
  limit: "The review reports neurological events under the grading rules used at the time. Later studies may classify these events differently.",
};
report(julietSafety, {
  key: "juliet-crs", endpoint: "adverse-event", label: "Grade 3 or 4 cytokine release syndrome",
  estimate: { percent: 22 }, grade: { minimum: 3, maximum: 4 }, assessment: "After infusion under the original JULIET grading system",
  sourceSpan: "Rates of grade 3/4 CRS were 10%, 22%, and 2% in ZUMA‐1, JULIET, and TRANSCEND, respectively, although as stated above the grading scales used in ZUMA‐1 and TRANSCEND are not directly comparable with the grading system used in JULIET, which assigned more patients to the grade 3 CRS category relative to the Lee criteria.",
  statement: "The review reports grade 3 or 4 cytokine release syndrome in 22% of patients under the original JULIET grading system.",
  limit: "JULIET used different grading rules from the other trials in the review. Regrading changed the proportion of severe cases.",
});
report(julietSafety, {
  key: "juliet-neuro", endpoint: "adverse-event", label: "Grade 3 or 4 neurological events",
  estimate: { percent: 11 }, grade: { minimum: 3, maximum: 4 }, assessment: "After infusion",
  sourceSpan: "Grade 3/4 NE occurred in 32%, 11%, and 10% of patients in ZUMA‐1, JULIET, and TRANSCEND, respectively.",
  statement: "The review reports grade 3 or 4 neurological events in 11% of people who received tisagenlecleucel in JULIET.",
});

// Agreement is measured on specimens, with an imperfect reference assay.
const phased: Study = {
  slice: "dlbcl-treatment", pmid: "40353795", cohort: "p116-phased",
  situation: { cancer: "dlbcl" }, population: "Plasma samples from individuals with diffuse large B-cell lymphoma",
  intervention: [{ kind: "procedure", id: "phased-seq" }], group: "PhasED-Seq", location: "Results, Accuracy",
  sourceContext: "Fifty samples from 19 individuals with DLBCL were evaluated for concordance between the PhasED-Seq-based MRD assay and a previously established single-nucleotide variant (SNV)-based method for MRD detection [10].",
  limit: "Several samples came from the same people. Agreement with a second test cannot establish whether residual lymphoma was present or whether changing treatment helps.",
};
const agreement = "Positive percent agreement (PPA) for the MRD assay was 90.62% (95% CI 74.98%, 98.02%) and negative percent agreement (NPA) was 77.78% (95% CI 52.73%, 93.59%; Table 3) using the SNV-based method as reference.";
report(phased, {
  key: "phased-positive", endpoint: "ctdna-detection", label: "Positive percent agreement with the SNV assay",
  estimate: { percent: 90.62, confidenceInterval: { levelPercent: 95, lower: 74.98, upper: 98.02 } },
  assessment: "Paired calls on reference-positive samples", sourceSpan: agreement,
  statement: "PhasED-Seq also gave a positive result for 90.62% of samples called positive by the reference assay.",
});
report(phased, {
  key: "phased-negative", endpoint: "ctdna-detection", label: "Negative percent agreement with the SNV assay",
  estimate: { percent: 77.78, confidenceInterval: { levelPercent: 95, lower: 52.73, upper: 93.59 } },
  assessment: "Paired calls on reference-negative samples", sourceSpan: agreement,
  statement: "PhasED-Seq also gave a negative result for 77.78% of samples called negative by the reference assay.",
});
report(phased, {
  key: "phased-discordant", endpoint: "ctdna-detection", label: "Discordant residual disease calls between assays",
  estimate: { events: 7 }, assessment: "Paired samples", sourceSpan: "There were 7 discordant calls between the two methods.",
  statement: "PhasED-Seq and the reference assay gave different results for 7 samples from people with diffuse large B-cell lymphoma.",
});

export function appendPool116Results(paperResults: Record<string, PaperResult[]>) {
  for (const [pmid, rows] of Object.entries(results)) {
    (paperResults[pmid] ??= []).push(...rows);
  }
}

export function appendPool116(name: string, slice: { [K in keyof SliceAddition]: readonly unknown[] }) {
  const extra = additions[name as keyof typeof additions];
  if (!extra) return;
  Object.assign(slice, {
    cohorts: [...slice.cohorts, ...extra.cohorts],
    bindings: [...slice.bindings, ...extra.bindings],
    claims: [...slice.claims, ...extra.claims],
    defeaters: [...slice.defeaters, ...extra.defeaters],
  });
}
