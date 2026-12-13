import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { arms } from "./kaposi-sarcoma-treatment/bindings";
import { hiv } from "./kaposi-sarcoma-treatment/situations";
import { relapse } from "./pleural-mesothelioma/situations";
import { later, laterC, laterT } from "./thymic-tumours/situations";

// NCBI PMC efetch JATS. SHA-256 of each response before whitespace normalisation.
// PMC10512125 e79919915811442cefac8c105bdcc3b31c6409664846bc5700432d3f635ce2e9
// PMC5527694 b582611975396d2b1fd307772b4f322c5b4573d2057b53f980250c2260798d35
// PMC4401497 44a485f47679cd0360984a3157263aa344e432bfa70f8b3fdc421346c79a83e5
// PMC3157242 e60f8545249c0d778bcff84426263e4f8d52fe843716606fcf4202009c23c898

function slice(cohorts: SliceAddition["cohorts"]): SliceAddition {
  return { cohorts, bindings: [], claims: [], defeaters: [] };
}

const pleural = slice([
  { id: "p40-arcs-itt", trial: "anetumab-vs-vinorelbine-mpm", n: 248, description: "Randomised patients with relapsed mesothelin-positive pleural mesothelioma" },
  { id: "p40-arcs-safety", containedIn: "p40-arcs-itt", description: "Patients who received study drug, 163 on anetumab ravtansine and 72 on vinorelbine" },
]);

const children = slice([
  { id: "p40-anbl-eligible", trial: "anbl1221", n: 35, description: "Eligible children with relapsed or refractory neuroblastoma in the randomised selection trial" },
  { id: "p40-anbl-safety", containedIn: "p40-anbl-eligible", description: "Children who received at least one dose of temsirolimus or dinutuximab" },
  { id: "p40-anbl-din", containedIn: "p40-anbl-eligible", n: 17, description: "Children assigned to chemotherapy with dinutuximab and GM-CSF, including one withdrawal before treatment" },
  // Each split describes the same arm. Prior therapies can overlap and MYCN status was incomplete.
  { id: "p40-anbl-refractory", containedIn: "p40-anbl-din", n: 8, description: "Children assigned to dinutuximab with refractory disease" },
  { id: "p40-anbl-relapsed", containedIn: "p40-anbl-din", n: 9, description: "Children assigned to dinutuximab with relapsed disease" },
  { id: "p40-anbl-measurable", containedIn: "p40-anbl-din", n: 10, description: "Children assigned to dinutuximab with measurable disease" },
  { id: "p40-anbl-evaluable", containedIn: "p40-anbl-din", n: 7, description: "Children assigned to dinutuximab with evaluable disease" },
  { id: "p40-anbl-amplified", containedIn: "p40-anbl-din", n: 3, description: "Children assigned to dinutuximab with MYCN amplification" },
  { id: "p40-anbl-nonamplified", containedIn: "p40-anbl-din", n: 12, description: "Children assigned to dinutuximab with non-amplified MYCN" },
  { id: "p40-anbl-prior-gd2", containedIn: "p40-anbl-din", n: 6, description: "Children assigned to dinutuximab with prior anti-GD2 treatment" },
  { id: "p40-anbl-transplant", containedIn: "p40-anbl-din", n: 10, description: "Children assigned to dinutuximab with prior stem cell transplantation" },
]);

// The treated carcinoma population includes the early death omitted from response assessment.
// All treated patients with thymoma were assessable, so reuse the original thymoma cohort.
const thymic = slice([
  { id: "p40-sun-carcinoma", n: 24, trial: "sunitinib-thymic", containedIn: "tet-thomas-treated", overlapsWith: ["tet-thomas-c"], description: "All patients with thymic carcinoma who received sunitinib" },
]);

const kaposi = slice([
  { id: "p40-ks-assessed", containedIn: "ks-cianfrocca-itt", description: "Patients retained in the sensitivity analysis excluding missing disease evaluations" },
  { id: "p40-ks-safety", n: 82, trial: "e1d96-paclitaxel-pld-kaposi", overlapsWith: ["ks-cianfrocca-itt"], description: "Patients with toxicity data, a larger set than the main efficacy analysis" },
]);

// The paediatric solid tumour evidence shares a registry with the Ewing studies.
// Every ANBL1221 claim is restricted to neuroblastoma and has no sarcoma decision consumer.
const additions: Record<string, SliceAddition> = {
  "pleural-mesothelioma": pleural,
  "bone-sarcoma": children,
  "thymic-tumours": thymic,
  "kaposi-sarcoma-treatment": kaposi,
};

export function appendPool40([name, target]: (typeof import("./index").namedSlices)[number]) {
  const addition = additions[name];
  if (!addition) return;
  const destination: SliceAddition = target;
  destination.cohorts.push(...addition.cohorts);
  destination.bindings.push(...addition.bindings);
  destination.claims.push(...addition.claims);
  destination.defeaters.push(...addition.defeaters);
}

const pfs = "progression-free-survival", os = "overall-survival", orr = "objective-response";
const cr = "complete-response", pd = "clinical-progression", ae = "adverse-event", stop = "treatment-discontinuation";
type Arms = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay">;
type Reading = { timeOrigin?: NonNullable<ClaimInput["outcome"]>["timeOrigin"]; subgroup?: string; imprecise?: string; analysis?: string };

function report(target: SliceAddition, prefix: string, situation: Situation, contrast: Arms, noControl?: string) {
  const { intervention, comparator, assay } = contrast;
  return (key: string, endpoint: Endpoint, statement: string, limitation: string, reading: Reading = {}) => {
    const result = prefix + key;
    const id = result + "-claim";
    const safety = endpoint === ae || endpoint === stop;
    const { timeOrigin, ...applicability } = reading;
    const inference = noControl ? "single-arm" : safety ? "rate-description" : "randomized-comparison";
    target.bindings.push({ result, endpoint, population: situation, ...contrast });
    target.claims.push({
      id, statement, situation, intervention, comparator, assay, outcome: { endpoint, timeOrigin },
      kind: safety ? "safety" : noControl ? "rate" : "effect",
      evidence: [{ result, inference, direction: "supports", applicability }],
    });
    function limit(suffix: string, reason: string) {
      target.defeaters.push({
        id: result + "-" + suffix, status: "open", kind: "undercutting", statement: reason,
        target: { claim: id }, basis: { result },
      });
    }
    if (noControl) limit("no-control", noControl);
    limit("scope", limitation);
  };
}

const arcs = report(pleural, "p40-arcs-", relapse, {
  intervention: ["anetumab-ravtansine"], comparator: ["vinorelbine"], comparatorKind: "active",
  assay: "Ventana mesothelin (SP74) immunohistochemistry assay",
});
const neuroblastoma = { cancer: "neuroblastoma" };
const backbone = ["irinotecan", "temozolomide"];
const antibody = [...backbone, "dinutuximab", "sargramostim"];
const anbl = report(children, "p40-anbl-", neuroblastoma, {
  intervention: [...backbone, "temsirolimus"], comparator: antibody, comparatorKind: "active",
});
const din = report(children, "p40-anbl-", neuroblastoma, {
  intervention: antibody, comparator: [], comparatorKind: "none",
}, "The subgroup counts describe the dinutuximab arm alone. They provide no comparison with temsirolimus within the same subgroup.");

function sunitinib(prefix: string, situation: Situation) {
  return report(thymic, prefix, situation, {
    intervention: ["sunitinib"], comparator: [], comparatorKind: "none",
  }, "Everyone received sunitinib. Without a concurrent control the study cannot isolate its effect from the course of the disease.");
}
const carcinoma = sunitinib("p40-sun-carcinoma-", laterC);
const thymoma = sunitinib("p40-sun-thymoma-", laterT);
const sun = sunitinib("p40-sun-", later);
const ks = report(kaposi, "p40-ks-", hiv, arms.cianfrocca);

// ARCS-M
const selected = "The trial selected tumours with mesothelin overexpression and excluded patients who had received immunotherapy.";
const hierarchy = "The primary progression endpoint did not meet the superiority threshold. The survival result cannot establish a benefit under the testing hierarchy.";
const descriptive = "The response analysis was descriptive. A radiographic response alone cannot establish a survival advantage.";
const treated = "Safety analyses excluded patients who never started treatment. More patients assigned to vinorelbine withdrew before the first dose.";

arcs("pfs-hr", pfs,
  "In ARCS-M, anetumab ravtansine did not show superior progression-free survival to vinorelbine. The hazard ratio was 1.22 (95% CI 0.85–1.74).",
  selected, { imprecise: "The confidence interval includes both a lower and a higher hazard with anetumab ravtansine.", timeOrigin: "randomization" });
arcs("pfs-median", pfs,
  "Median progression-free survival was 4.3 months with anetumab ravtansine and 4.5 months with vinorelbine.",
  selected, { timeOrigin: "randomization" });
arcs("os-hr", os,
  "At the final analysis, the hazard ratio for death with anetumab ravtansine versus vinorelbine was 1.07 (95% CI 0.76–1.51).",
  hierarchy, { imprecise: "The confidence interval includes both a lower and a higher hazard with anetumab ravtansine.", timeOrigin: "randomization" });
arcs("os-median", os,
  "Median overall survival was 9.5 months with anetumab ravtansine and 11.6 months with vinorelbine.",
  hierarchy, { timeOrigin: "randomization" });
arcs("os-extended", os,
  "At the exploratory follow-up, the hazard ratio for death with anetumab ravtansine versus vinorelbine was 0.98 (95% CI 0.72–1.34).",
  "The later analysis follows the same patients and cannot independently confirm the earlier estimate.", { imprecise: "The confidence interval includes both a lower and a higher hazard with anetumab ravtansine.", analysis: "A protocol amendment added follow-up beyond the final survival analysis.", timeOrigin: "randomization" });
arcs("orr", orr,
  "In ARCS-M, 9.6% responded to anetumab ravtansine and 7.3% responded to vinorelbine.",
  descriptive);
arcs("cr", cr,
  "No patient in either ARCS-M arm had a complete response.",
  descriptive);
arcs("pd", pd,
  "Progression was the best recorded response for 14.5% on anetumab ravtansine and 11.0% on vinorelbine.",
  "Best response was unavailable more often with vinorelbine. This classification does not measure time to progression.");
arcs("severe", ae,
  "Grade 3 or 4 events occurred in 48% on anetumab ravtansine and 74% on vinorelbine.",
  treated);
arcs("neutropenia", ae,
  "In ARCS-M, grade 3 or worse neutropenia occurred in 1% on anetumab ravtansine and 39% on vinorelbine.",
  treated);
arcs("dyspnoea", ae,
  "In ARCS-M, grade 3 or worse dyspnoea occurred in 6% on anetumab ravtansine and 4% on vinorelbine.",
  treated);
arcs("pneumonia", ae,
  "In ARCS-M, grade 3 or worse pneumonia occurred in 4% on anetumab ravtansine and 7% on vinorelbine.",
  treated);
arcs("neutrophils", ae,
  "In ARCS-M, grade 3 or worse decreased neutrophil count occurred in 1% on anetumab ravtansine and 17% on vinorelbine.",
  treated);
arcs("deaths", ae,
  "ARCS-M recorded ten treatment-emergent deaths with anetumab ravtansine and one with vinorelbine.",
  "The investigators attributed only one of the fatal sepsis cases to study treatment. Timing alone cannot establish causation.");
arcs("serious", ae,
  "Investigators attributed serious events to study treatment in 7% on anetumab ravtansine and 15% on vinorelbine.",
  "Investigators knew the allocated drug when assessing the cause of each event.");
arcs("dose", ae,
  "Events led to dose changes for 46% on anetumab ravtansine and 81% on vinorelbine.",
  "The treatments had different dosing schedules and rules for changing doses.");
arcs("stop", stop,
  "Events led 28% on anetumab ravtansine and 18% on vinorelbine to stop treatment.",
  treated);

// ANBL1221
const selection = "This small selection trial screened regimens for further study. It could not establish a definitive survival advantage.";
const overlap = "These small subgroups overlap. The report gives no interaction test for a difference in treatment effect by subgroup.";
const exposed = "One child assigned to dinutuximab withdrew before treatment. Table 4 reports percentages among treated patients, while some prose fractions use everyone assigned.";

anbl("orr", orr,
  "In ANBL1221, 5.6% responded with temsirolimus and 53% with dinutuximab plus GM-CSF on the same chemotherapy backbone.",
  selection);
anbl("pfs-year", pfs,
  "At one year, progression-free survival was 24.7% in the temsirolimus arm and 76.5% in the dinutuximab arm.",
  selection, { timeOrigin: "registration" });
anbl("os-year", os,
  "At one year, overall survival was 64.7% with the temsirolimus regimen and 88.2% with the dinutuximab regimen.",
  "Overall survival was secondary. The small number of deaths limits the comparison.", { timeOrigin: "registration" });

din("refractory", orr,
  "In the ANBL1221 dinutuximab arm, 4 of 8 children with refractory disease responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });
din("relapsed", orr,
  "In the ANBL1221 dinutuximab arm, 5 of 9 children with relapsed disease responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });
din("measurable", orr,
  "In the ANBL1221 dinutuximab arm, 3 of 10 children with measurable disease responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });
din("evaluable", orr,
  "In the ANBL1221 dinutuximab arm, 6 of 7 children with evaluable disease responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });
din("amplified", orr,
  "In the ANBL1221 dinutuximab arm, 2 of 3 children with MYCN amplification responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });
din("nonamplified", orr,
  "In the ANBL1221 dinutuximab arm, 6 of 12 children with non-amplified MYCN responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });
din("prior-gd2", orr,
  "In the ANBL1221 dinutuximab arm, 4 of 6 children with prior anti-GD2 treatment responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });
din("transplant", orr,
  "In the ANBL1221 dinutuximab arm, 7 of 10 children with prior stem cell transplantation responded.",
  overlap, { subgroup: "The report does not establish a prespecified test of treatment effect in this subgroup." });

anbl("pain", ae,
  "In ANBL1221, grade 3 pain occurred in 6% on the temsirolimus regimen and 44% on the dinutuximab regimen.",
  exposed);
anbl("hypoxia", ae,
  "In ANBL1221, grade 3 hypoxia occurred in 0% on the temsirolimus regimen and 19% on the dinutuximab regimen.",
  exposed);
anbl("hypoxia-life", ae,
  "In ANBL1221, grade 4 hypoxia occurred in 0% on the temsirolimus regimen and 6% on the dinutuximab regimen.",
  exposed);
anbl("hypokalaemia", ae,
  "In ANBL1221, grade 3 hypokalaemia occurred in 17% on the temsirolimus regimen and 38% on the dinutuximab regimen.",
  exposed);
anbl("neutropenia", ae,
  "In ANBL1221, grade 3 neutropenia occurred in 33% on the temsirolimus regimen and 25% on the dinutuximab regimen.",
  exposed);
anbl("neutropenia-life", ae,
  "In ANBL1221, grade 4 neutropenia occurred in 11% on the temsirolimus regimen and 0% on the dinutuximab regimen.",
  exposed);
anbl("platelets", ae,
  "In ANBL1221, grade 3 thrombocytopenia occurred in 11% on the temsirolimus regimen and 25% on the dinutuximab regimen.",
  exposed);
anbl("platelets-life", ae,
  "In ANBL1221, grade 4 thrombocytopenia occurred in 17% on the temsirolimus regimen and 0% on the dinutuximab regimen.",
  exposed);
anbl("anaemia", ae,
  "In ANBL1221, grade 3 anaemia occurred in 33% on the temsirolimus regimen and 25% on the dinutuximab regimen.",
  exposed);
anbl("diarrhoea", ae,
  "In ANBL1221, grade 3 diarrhoea occurred in 11% on the temsirolimus regimen and 6% on the dinutuximab regimen.",
  exposed);
anbl("alt", ae,
  "In ANBL1221, grade 3 ALT elevation occurred in 28% on the temsirolimus regimen and 6% on the dinutuximab regimen.",
  exposed);
anbl("febrile", ae,
  "In ANBL1221, grade 3 febrile neutropenia occurred in 17% on the temsirolimus regimen and 0% on the dinutuximab regimen.",
  exposed);

// Sunitinib after platinum chemotherapy
const histology = "Investigators assessed the two histology cohorts separately. Their survival estimates cannot establish which histology benefits more.";
const treatmentDuration = "Patients could also stop for progression. The proportion stopping for toxicity depends on how long they remained on treatment.";
const doseChanges = "Adverse events were the main reason for reducing doses. The authors did not attribute every change to toxicity.";
const thymicSafety = "The study pooled two different thymic tumour types for safety. The rate in either disease alone could differ.";

carcinoma("pfs", pfs,
  "Median progression-free survival on sunitinib was 7.2 months in thymic carcinoma.",
  histology, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma.", timeOrigin: "registration" });
carcinoma("os", os,
  "After a median follow-up of 17 months, median overall survival had not been reached for patients with thymic carcinoma on sunitinib.",
  histology, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma.", timeOrigin: "registration" });
carcinoma("os-year", os,
  "Estimated one-year survival on sunitinib was 78% for patients with thymic carcinoma.",
  histology, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma.", timeOrigin: "registration" });
carcinoma("stop", stop,
  "Adverse events led 21% of patients with thymic carcinoma to stop sunitinib.",
  treatmentDuration, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma." });
carcinoma("reduce", ae,
  "In the thymic carcinoma cohort, 63% needed a lower sunitinib dose.",
  doseChanges, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma." });

thymoma("pfs", pfs,
  "Median progression-free survival on sunitinib was 8.5 months in thymoma.",
  histology, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma.", timeOrigin: "registration" });
thymoma("os", os,
  "Median overall survival was 15.5 months for patients with thymoma on sunitinib. The upper confidence limit was undefined.",
  histology, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma.", timeOrigin: "registration" });
thymoma("os-year", os,
  "Estimated one-year survival on sunitinib was 86% for patients with thymoma.",
  histology, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma.", timeOrigin: "registration" });
thymoma("stop", stop,
  "Adverse events led 13% of patients with thymoma to stop sunitinib.",
  treatmentDuration, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma." });
thymoma("reduce", ae,
  "In the thymoma cohort, 69% needed a lower sunitinib dose.",
  doseChanges, { subgroup: "The study specified separate cohorts for thymoma and thymic carcinoma." });

sun("severe", ae,
  "In the thymic tumour study, 28 of 40 patients had grade 3 or 4 events attributed to sunitinib.",
  thymicSafety);
sun("lymphocytes", ae,
  "Investigators reported grade 3 or higher lymphocytopenia related to sunitinib in 20% of patients with thymic tumours.",
  thymicSafety);
sun("fatigue", ae,
  "Investigators reported grade 3 or higher fatigue related to sunitinib in 20% of patients with thymic tumours.",
  thymicSafety);
sun("mucositis", ae,
  "Investigators reported grade 3 or higher oral mucositis related to sunitinib in 20% of patients with thymic tumours.",
  thymicSafety);
sun("heart", ae,
  "Three patients (8%) had a grade 3 fall in left ventricular ejection fraction on sunitinib.",
  "This counts severe falls in heart pumping function. It excludes milder changes.");
sun("deaths", ae,
  "Three of 40 patients died during sunitinib treatment for thymic tumours.",
  "The causes included disease progression and sepsis. The investigators attributed the cardiac arrest in a patient with prior heart disease to treatment.");

// Paclitaxel versus pegylated liposomal doxorubicin
const ksSafety = "The toxicity analysis included 82 patients, more than the 73 in the main analysis. The populations should be kept separate.";

ks("pfs", pfs,
  "Median progression-free survival was 17.5 months on paclitaxel (95% CI 12.8–21) and 12.2 months on liposomal doxorubicin (95% CI 8.2–33.7).",
  "The primary analysis censored four patients without disease assessments or progression dates at two months.", { timeOrigin: "randomization" });
ks("pfs-sensitive", pfs,
  "After excluding four patients without disease evaluations, the median progression-free times remained 17.5 months on paclitaxel and 12.2 months on liposomal doxorubicin.",
  "Exclusion affected more people assigned to liposomal doxorubicin and changed the upper confidence limit for that arm.", { timeOrigin: "randomization" });
ks("os", os,
  "Median overall survival was 53.6 months with paclitaxel and had not been reached with liposomal doxorubicin.",
  "The study stopped early because of slow accrual. It had too little power to establish that the treatments worked equally well.", { timeOrigin: "not-stated" });
ks("cr", cr,
  "Complete responses occurred in 8% with paclitaxel and 5% with liposomal doxorubicin.",
  "Response could not be assessed in some patients in each group. The trial stopped short of planned enrolment.");
ks("neutropenia", ae,
  "Severe neutropenia occurred in 58% on paclitaxel and 41% on liposomal doxorubicin.",
  ksSafety);
ks("alopecia", ae,
  "Grade 1 or 2 hair loss occurred in 57.8% on paclitaxel and 11% on liposomal doxorubicin.",
  ksSafety);
ks("neuropathy", ae,
  "Grade 1 or 2 sensory neuropathy was reported in 26% with paclitaxel and 9% with liposomal doxorubicin.",
  ksSafety);
ks("infection", ae,
  "Infections occurred in 16% on paclitaxel and 14% on liposomal doxorubicin.",
  ksSafety);
ks("cd4", ae,
  "In the Kaposi sarcoma study, 24% on paclitaxel and 16% on liposomal doxorubicin had grade 3 low CD4 count.",
  ksSafety);
ks("cd4-four", ae,
  "In the Kaposi sarcoma study, 26% on paclitaxel and 23% on liposomal doxorubicin had grade 4 low CD4 count.",
  ksSafety);
ks("white", ae,
  "In the Kaposi sarcoma study, 21% on paclitaxel and 30% on liposomal doxorubicin had grade 3 leucopenia.",
  ksSafety);
ks("white-four", ae,
  "In the Kaposi sarcoma study, 10% on paclitaxel and 5% on liposomal doxorubicin had grade 4 leucopenia.",
  ksSafety);
ks("worst", ae,
  "In the Kaposi sarcoma study, 32% on paclitaxel and 20% on liposomal doxorubicin had grade 3 toxicity as the highest grade recorded.",
  ksSafety);
ks("worst-four", ae,
  "In the Kaposi sarcoma study, 50% on paclitaxel and 45% on liposomal doxorubicin had grade 4 toxicity as the highest grade recorded.",
  ksSafety);
