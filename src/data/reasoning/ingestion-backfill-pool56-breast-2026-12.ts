import { paperResults } from "../paper-results";
import type { Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { HR_POS, RESIDUAL } from "./hr-positive-cdk46/situations";
import { climb } from "./metastatic-her2/bindings";
import { active, brain, stable, untreated } from "./metastatic-her2/situations";

type Design = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "regimen" | "assay"> & {
  situation: Situation;
  slice: string;
};

// The BRE09-146 eligibility criteria included BRCA carriers irrespective of ER status.
const residual: Situation = { cancer: "breast-cancer", phase: ["post-neoadjuvant"], pathologicResponse: RESIDUAL };
const combination = ["cisplatin", "rucaparib"];
const bep: Design = {
  slice: "metastatic-tnbc", situation: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["metastatic-first-line"] },
  intervention: ["atezolizumab", "nab-paclitaxel"], comparator: ["nab-paclitaxel"], comparatorKind: "placebo",
  regimen: "Atezolizumab or placebo with nab-paclitaxel for untreated locally advanced or metastatic disease",
};
const test = (assay: string, pdl1Assay: Situation["pdl1Assay"], pdl1Cps?: Situation["pdl1Cps"]): Design => ({
  ...bep, assay, situation: { ...bep.situation, pdl1Assay, ...(pdl1Cps && { pdl1Cps }) },
});
const nac: Design = {
  slice: "hr-positive-cdk46", situation: { ...HR_POS, phase: ["post-neoadjuvant"] },
  intervention: ["abemaciclib"], comparatorKind: "observation", regimen: "Abemaciclib added to endocrine therapy versus endocrine therapy alone",
};
const nodal = (axillaryNodes: Situation["axillaryNodes"]): Design => ({
  ...nac, situation: { ...nac.situation, pathologicResponse: RESIDUAL, residualNodes: ["ypn-positive"], axillaryNodes },
});
const her2 = (situation: Situation): Design => ({ slice: "metastatic-her2", ...climb, comparatorKind: "placebo", situation });
const designs = {
  bre: {
    slice: "tnbc-residual", situation: residual, intervention: combination, comparator: ["cisplatin"], comparatorKind: "active",
    regimen: "Cisplatin plus low-dose rucaparib followed by maintenance rucaparib versus cisplatin alone",
  },
  breOnly: {
    slice: "tnbc-residual", situation: residual, intervention: combination, comparatorKind: "none",
    regimen: "Cisplatin plus low-dose rucaparib followed by maintenance rucaparib",
  },
  bep,
  sp142: test("VENTANA SP142 immune cell staining at 1%", ["sp142"]),
  sp263: test("VENTANA SP263 immune cell staining at 1%", ["sp263"]),
  ic: test("Dako 22C3 immune cell staining at 1%", ["22c3"]),
  cps: test("Dako 22C3 combined positive score at 1", ["22c3"]),
  sp263high: test("VENTANA SP263 immune cell staining at 4%", ["sp263"]),
  cpshighLow: test("Dako 22C3 combined positive score at 10", ["22c3"], ["below-10"]),
  cpshighHigh: test("Dako 22C3 combined positive score at 10", ["22c3"], ["10-or-more"]),
  ichigh: test("Dako 22C3 immune cell staining at 4% as rounded in Table 3", ["22c3"]),
  nac, few: nodal(["1-3"]), many: nodal(["4-or-more"]),
  brain: her2(brain), active: her2(active), stable: her2(stable), untreated: her2(untreated),
  all: her2({ cancer: "breast-cancer", receptorStatus: ["her2-positive"], phase: ["metastatic-later-line"] }),
} satisfies Record<string, Design>;

const limits = {
  dose: "The primary comparison did not establish an improvement. Rucaparib exposure was low and the combination group included six patients from a nonrandomised safety cohort.",
  five: "The authors reported different P values in the text and figure caption. The estimate uses the text. The combination group included six patients from a nonrandomised safety cohort.",
  mutation: "The small subgroup included BRIP1 as well as BRCA mutations. The wide intervals and absence of an interaction test limit conclusions about which patients might benefit.",
  toxicity: "The table counts each patient’s worst grade. The combination arm included a safety cohort and a longer observation period through rucaparib maintenance.",
  conflict: "The authors describe one case in each arm in the text. The safety table reports none with cisplatin alone. The difference remains unresolved.",
  delivery: "Dose changes reflect toxicity and treatment delivery. The combination arm included a nonrandomised safety cohort. These proportions cannot establish the effect of dose changes on recurrence.",
  maintenance: "Only the combination arm received rucaparib. Travel, scheduling and disease progression also affected treatment delivery.",
  tissue: "This exploratory comparison required available tumour tissue. The biomarker group had a higher proportion of SP142-positive tumours than the full trial.",
  assay: "The assay groups overlap. Within-group estimates cannot establish that the treatment effect differs by test result or that the tests are interchangeable.",
  nonstandard: "The authors used a nonstandard immune cell scoring method for this assay. The same samples contributed to other assay groups.",
  model: "Investigators selected this cutoff to improve agreement with SP142 in these samples. The exploratory comparison does not validate a treatment selection rule.",
  rounding: "The authors rounded the model-derived immune cell cutoff from 3.5% to 4% in the table. These exploratory estimates use the table’s labels.",
  early: "This planned subgroup analysis used early follow-up and a nominal P value. The paper gives no overall survival estimate for this group.",
  nodes: "The nodal analysis was exploratory. Some patients lacked node counts at surgery, and the paper reports no test of whether benefit differed by nodal group.",
  size: "The residual tumour size analysis was exploratory and unadjusted. Patients in this analysis also contributed to the analysis by lymph node status.",
  events: "These counts cover different lengths of follow-up. The exploratory analysis by residual disease also reports separate two-year survival estimates.",
  consistency: "The authors described consistency across exploratory strata without reporting a formal interaction test.",
  crossover: "The survival analysis kept patients in their original groups after crossover to tucatinib. The analysis by brain metastasis status was exploratory.",
  cns: "Investigators assessed progression in the brain separately from other sites. The exploratory estimates depend on the timing of brain scans.",
  newLesion: "This exploratory endpoint included death and counted new brain lesions as the first progression. It cannot isolate prevention of brain metastases.",
  response: "Only patients with measurable brain lesions contributed. These exploratory subgroups overlap, and the untreated subgroup was small.",
};

const cohorts: Record<string, SliceAddition["cohorts"]> = {
  "tnbc-residual": [
    { id: "p56-bre-all", description: "BRE09-146, residual triple-negative or BRCA-mutated breast cancer after neoadjuvant chemotherapy, including the six nonrandomised participants pooled with the combination arm", trial: "nct01074970", n: 128 },
    { id: "p56-bre-broca", description: "BRE09-146, residual triple-negative or BRCA-mutated breast cancer after neoadjuvant chemotherapy, subgroup with a deleterious germline mutation on BROCA testing", trial: "nct01074970", n: 22, containedIn: "p56-bre-all" },
    { id: "p56-bre-combination", description: "BRE09-146, residual triple-negative or BRCA-mutated breast cancer after neoadjuvant chemotherapy, combination arm including six nonrandomised participants", trial: "nct01074970", n: 63, containedIn: "p56-bre-all" },
  ],
  "metastatic-tnbc": [
    { id: "p56-impassion-bep", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation", trial: "impassion130", n: 614, containedIn: "impassion130-itt" },
    { id: "p56-impassion-sp142-above", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, VENTANA SP142 immune cell staining of at least 1%", trial: "impassion130", n: 285, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-sp142-below", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, VENTANA SP142 immune cell staining below 1%", trial: "impassion130", n: 329, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-sp263-above", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, VENTANA SP263 immune cell staining of at least 1%", trial: "impassion130", n: 460, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-sp263-below", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, VENTANA SP263 immune cell staining below 1%", trial: "impassion130", n: 154, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-ic-above", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 immune cell staining of at least 1%", trial: "impassion130", n: 449, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-ic-below", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 immune cell staining below 1%", trial: "impassion130", n: 165, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-cps-above", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 combined positive score of at least 1", trial: "impassion130", n: 497, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-cps-below", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 combined positive score below 1", trial: "impassion130", n: 117, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-sp263high-above", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, VENTANA SP263 immune cell staining of at least 4%", trial: "impassion130", n: 286, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-sp263high-below", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, VENTANA SP263 immune cell staining below 4%", trial: "impassion130", n: 328, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-cpshigh-above", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 combined positive score of at least 10", trial: "impassion130", n: 325, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-cpshigh-below", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 combined positive score below 10", trial: "impassion130", n: 289, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-ichigh-above", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 immune cell staining of at least 4%", trial: "impassion130", n: 278, containedIn: "p56-impassion-bep" },
    { id: "p56-impassion-ichigh-below", description: "IMpassion130, previously untreated advanced triple-negative breast cancer with tissue available for biomarker evaluation, Dako 22C3 immune cell staining below 4%", trial: "impassion130", n: 336, containedIn: "p56-impassion-bep" },
  ],
  "hr-positive-cdk46": [
    { id: "p56-monarch-small", description: "monarchE, high-risk node-positive HR-positive, HER2-negative early breast cancer after neoadjuvant chemotherapy, residual tumour size of 2 cm or less", trial: "monarche", containedIn: "monarche-nac", overlapsWith: ["monarche-nac-ypn-1-3", "monarche-nac-ypn-4plus"] },
    { id: "p56-monarch-large", description: "monarchE, high-risk node-positive HR-positive, HER2-negative early breast cancer after neoadjuvant chemotherapy, residual tumour size over 2 cm", trial: "monarche", containedIn: "monarche-nac", overlapsWith: ["monarche-nac-ypn-1-3", "monarche-nac-ypn-4plus"] },
  ],
};

const rows: [string, Endpoint, keyof typeof designs, string, keyof typeof limits][] = [
  ["p56-b-dfs-2y", "disease-free-survival", "bre", "After neoadjuvant chemotherapy, 2-year disease-free survival was 54.2% with cisplatin and 64.1% with added rucaparib (P = 0.29).", "dose"],
  ["p56-b-dfs-5y", "disease-free-survival", "bre", "After neoadjuvant chemotherapy, 5-year disease-free survival was 38.3% with cisplatin and 50.1% with added rucaparib (P = 0.25).", "five"],
  ["p56-b-mutation-dfs", "disease-free-survival", "bre", "In the germline mutation subgroup, 2-year disease-free survival was 69.2% with cisplatin and 65.6% with added rucaparib (P = 0.88).", "mutation"],
  ["p56-b-neutropenia-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 neutropenia in 16 of 65 patients on cisplatin and 13 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-neutropenia-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 neutropenia in 11 of 65 patients on cisplatin and 16 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-neutropenia-4", "adverse-event", "bre", "The trial’s toxicity table recorded grade 4 neutropenia in 0 of 65 patients on cisplatin and 1 of 63 on cisplatin plus rucaparib.", "conflict"],
  ["p56-b-neutropenic-fever-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 neutropenic fever in 1 of 65 patients on cisplatin and 1 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-anaemia-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 anaemia in 5 of 65 patients on cisplatin and 7 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-thrombocytopenia-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 thrombocytopenia in 2 of 65 patients on cisplatin and 0 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-thrombocytopenia-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 thrombocytopenia in 0 of 65 patients on cisplatin and 2 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-nausea-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 nausea in 13 of 65 patients on cisplatin and 16 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-nausea-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 nausea in 0 of 65 patients on cisplatin and 3 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-anorexia-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 anorexia in 3 of 65 patients on cisplatin and 7 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-fatigue-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 fatigue in 14 of 65 patients on cisplatin and 11 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-fatigue-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 fatigue in 3 of 65 patients on cisplatin and 6 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-fatigue-4", "adverse-event", "bre", "The trial’s toxicity table recorded grade 4 fatigue in 1 of 65 patients on cisplatin and 0 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-tinnitus-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 tinnitus in 16 of 65 patients on cisplatin and 12 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-tinnitus-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 tinnitus in 1 of 65 patients on cisplatin and 1 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-nephropathy-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 nephropathy in 1 of 65 patients on cisplatin and 2 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-neuropathy-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 neuropathy in 1 of 65 patients on cisplatin and 3 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-neuropathy-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 neuropathy in 0 of 65 patients on cisplatin and 1 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-vomiting-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 vomiting in 5 of 65 patients on cisplatin and 7 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-vomiting-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 vomiting in 0 of 65 patients on cisplatin and 3 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-hepatic-abnormality-3", "adverse-event", "bre", "The trial’s toxicity table recorded grade 3 hepatic abnormality in 1 of 65 patients on cisplatin and 3 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-hepatic-abnormality-4", "adverse-event", "bre", "The trial’s toxicity table recorded grade 4 hepatic abnormality in 1 of 65 patients on cisplatin and 0 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-rash-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 rash in 2 of 65 patients on cisplatin and 2 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-headache-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 headache in 2 of 65 patients on cisplatin and 5 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-dysgeusia-2", "adverse-event", "bre", "The trial’s toxicity table recorded grade 2 dysgeusia in 3 of 65 patients on cisplatin and 1 of 63 on cisplatin plus rucaparib.", "toxicity"],
  ["p56-b-cisplatin-complete", "treatment-received", "bre", "After neoadjuvant chemotherapy, 69.2% on cisplatin alone and 77.8% on the combination completed the planned course of cisplatin.", "delivery"],
  ["p56-b-cisplatin-reduced", "treatment-received", "bre", "After neoadjuvant chemotherapy, 18.5% on cisplatin alone and 23.8% on the combination had a cisplatin dose reduction for toxicity.", "delivery"],
  ["p56-b-maintenance", "treatment-received", "breOnly", "On cisplatin plus rucaparib, 50.8% completed maintenance rucaparib.", "maintenance"],
  ["p56-b-delays", "treatment-received", "breOnly", "On cisplatin plus rucaparib, 76.2% had a rucaparib dose delay.", "maintenance"],
  ["p56-b-delay-toxicity", "treatment-received", "breOnly", "On cisplatin plus rucaparib, 49.2% had a rucaparib dose delay for toxicity.", "maintenance"],
  ["p56-b-delay-schedule", "treatment-received", "breOnly", "On cisplatin plus rucaparib, 25.4% had a rucaparib delay for scheduling reasons.", "maintenance"],
  ["p56-b-reduce-toxicity", "treatment-received", "breOnly", "On cisplatin plus rucaparib, 6.3% had a rucaparib dose reduction for toxicity.", "maintenance"],
  ["p56-b-reduce-error", "treatment-received", "breOnly", "On cisplatin plus rucaparib, 6.3% had a rucaparib dose reduction for a dosing error.", "maintenance"],

  ["p56-i-bep-pfs-hr", "progression-free-survival", "bep", "In the IMpassion130 biomarker analysis, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.72 (95% CI 0.61 to 0.86).", "tissue"],
  ["p56-i-bep-pfs-median", "progression-free-survival", "bep", "In the IMpassion130 biomarker analysis, median progression-free survival was 7.4 months with atezolizumab and 5.4 months with placebo, both with nab-paclitaxel.", "tissue"],
  ["p56-i-bep-os-hr", "overall-survival", "bep", "In the IMpassion130 biomarker analysis, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.84 (95% CI 0.68 to 1.03).", "tissue"],
  ["p56-i-bep-os-median", "overall-survival", "bep", "In the IMpassion130 biomarker analysis, median overall survival was 21.1 months with atezolizumab and 19.2 months with placebo, both with nab-paclitaxel.", "tissue"],
  ["p56-i-sp142-above-pfs-hr", "progression-free-survival", "sp142", "With VENTANA SP142 immune cell staining of at least 1%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.60 (95% CI 0.47 to 0.78).", "assay"],
  ["p56-i-sp142-above-pfs-median", "progression-free-survival", "sp142", "With VENTANA SP142 immune cell staining of at least 1%, median progression-free survival was 8.3 months with atezolizumab and 4.1 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp142-above-os-hr", "overall-survival", "sp142", "With VENTANA SP142 immune cell staining of at least 1%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.74 (95% CI 0.54 to 1.01).", "assay"],
  ["p56-i-sp142-above-os-median", "overall-survival", "sp142", "With VENTANA SP142 immune cell staining of at least 1%, median overall survival was 27.3 months with atezolizumab and 17.9 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp142-below-pfs-hr", "progression-free-survival", "sp142", "With VENTANA SP142 immune cell staining below 1%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.86 (95% CI 0.68 to 1.09).", "assay"],
  ["p56-i-sp142-below-pfs-median", "progression-free-survival", "sp142", "With VENTANA SP142 immune cell staining below 1%, median progression-free survival was 5.7 months with atezolizumab and 5.6 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp142-below-os-hr", "overall-survival", "sp142", "With VENTANA SP142 immune cell staining below 1%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.95 (95% CI 0.72 to 1.27).", "assay"],
  ["p56-i-sp142-below-os-median", "overall-survival", "sp142", "With VENTANA SP142 immune cell staining below 1%, median overall survival was 20.8 months with atezolizumab and 20.7 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp263-above-pfs-hr", "progression-free-survival", "sp263", "With VENTANA SP263 immune cell staining of at least 1%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.64 (95% CI 0.53 to 0.79).", "assay"],
  ["p56-i-sp263-above-pfs-median", "progression-free-survival", "sp263", "With VENTANA SP263 immune cell staining of at least 1%, median progression-free survival was 7.5 months with atezolizumab and 5.3 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp263-above-os-hr", "overall-survival", "sp263", "With VENTANA SP263 immune cell staining of at least 1%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.75 (95% CI 0.59 to 0.96).", "assay"],
  ["p56-i-sp263-above-os-median", "overall-survival", "sp263", "With VENTANA SP263 immune cell staining of at least 1%, median overall survival was 22 months with atezolizumab and 18.7 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp263-below-pfs-hr", "progression-free-survival", "sp263", "With VENTANA SP263 immune cell staining below 1%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 1.08 (95% CI 0.77 to 1.51).", "assay"],
  ["p56-i-sp263-below-pfs-median", "progression-free-survival", "sp263", "With VENTANA SP263 immune cell staining below 1%, median progression-free survival was 5.5 months with atezolizumab and 6.9 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp263-below-os-hr", "overall-survival", "sp263", "With VENTANA SP263 immune cell staining below 1%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 1.15 (95% CI 0.76 to 1.74).", "assay"],
  ["p56-i-sp263-below-os-median", "overall-survival", "sp263", "With VENTANA SP263 immune cell staining below 1%, median overall survival was 17.9 months with atezolizumab and 20.5 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-ic-above-pfs-hr", "progression-free-survival", "ic", "With Dako 22C3 immune cell staining of at least 1%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.64 (95% CI 0.52 to 0.78).", "nonstandard"],
  ["p56-i-ic-above-pfs-median", "progression-free-survival", "ic", "With Dako 22C3 immune cell staining of at least 1%, median progression-free survival was 8.3 months with atezolizumab and 5.3 months with placebo, both with nab-paclitaxel.", "nonstandard"],
  ["p56-i-ic-above-os-hr", "overall-survival", "ic", "With Dako 22C3 immune cell staining of at least 1%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.79 (95% CI 0.62 to 1.01).", "nonstandard"],
  ["p56-i-ic-above-os-median", "overall-survival", "ic", "With Dako 22C3 immune cell staining of at least 1%, median overall survival was 21.6 months with atezolizumab and 19.4 months with placebo, both with nab-paclitaxel.", "nonstandard"],
  ["p56-i-ic-below-pfs-hr", "progression-free-survival", "ic", "With Dako 22C3 immune cell staining below 1%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 1.08 (95% CI 0.78 to 1.50).", "nonstandard"],
  ["p56-i-ic-below-pfs-median", "progression-free-survival", "ic", "With Dako 22C3 immune cell staining below 1%, median progression-free survival was 5.5 months with atezolizumab and 6.2 months with placebo, both with nab-paclitaxel.", "nonstandard"],
  ["p56-i-ic-below-os-hr", "overall-survival", "ic", "With Dako 22C3 immune cell staining below 1%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.97 (95% CI 0.65 to 1.45).", "nonstandard"],
  ["p56-i-ic-below-os-median", "overall-survival", "ic", "With Dako 22C3 immune cell staining below 1%, median overall survival was 17.8 months with atezolizumab and 16.2 months with placebo, both with nab-paclitaxel.", "nonstandard"],
  ["p56-i-cps-above-pfs-hr", "progression-free-survival", "cps", "With Dako 22C3 combined positive score of at least 1, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.68 (95% CI 0.56 to 0.82).", "assay"],
  ["p56-i-cps-above-pfs-median", "progression-free-survival", "cps", "With Dako 22C3 combined positive score of at least 1, median progression-free survival was 7.5 months with atezolizumab and 5.4 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-cps-above-os-hr", "overall-survival", "cps", "With Dako 22C3 combined positive score of at least 1, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.78 (95% CI 0.62 to 0.99).", "assay"],
  ["p56-i-cps-above-os-median", "overall-survival", "cps", "With Dako 22C3 combined positive score of at least 1, median overall survival was 21.6 months with atezolizumab and 19.2 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-cps-below-pfs-hr", "progression-free-survival", "cps", "With Dako 22C3 combined positive score below 1, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 1.00 (95% CI 0.68 to 1.49).", "assay"],
  ["p56-i-cps-below-pfs-median", "progression-free-survival", "cps", "With Dako 22C3 combined positive score below 1, median progression-free survival was 5.5 months with atezolizumab and 5.5 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-cps-below-os-hr", "overall-survival", "cps", "With Dako 22C3 combined positive score below 1, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 1.12 (95% CI 0.70 to 1.77).", "assay"],
  ["p56-i-cps-below-os-median", "overall-survival", "cps", "With Dako 22C3 combined positive score below 1, median overall survival was 14.7 months with atezolizumab and 19.6 months with placebo, both with nab-paclitaxel.", "assay"],
  ["p56-i-sp263high-above-pfs-hr", "progression-free-survival", "sp263high", "With VENTANA SP263 immune cell staining of at least 4%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.64 (95% CI 0.49 to 0.83).", "model"],
  ["p56-i-sp263high-above-pfs-median", "progression-free-survival", "sp263high", "With VENTANA SP263 immune cell staining of at least 4%, median progression-free survival was 8.7 months with atezolizumab and 5.5 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-sp263high-above-os-hr", "overall-survival", "sp263high", "With VENTANA SP263 immune cell staining of at least 4%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.71 (95% CI 0.51 to 0.98).", "model"],
  ["p56-i-sp263high-above-os-median", "overall-survival", "sp263high", "With VENTANA SP263 immune cell staining of at least 4%, median overall survival was 28.9 months with atezolizumab and 19.6 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-sp263high-below-pfs-hr", "progression-free-survival", "sp263high", "With VENTANA SP263 immune cell staining below 4%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.82 (95% CI 0.65 to 1.03).", "model"],
  ["p56-i-sp263high-below-pfs-median", "progression-free-survival", "sp263high", "With VENTANA SP263 immune cell staining below 4%, median progression-free survival was 5.6 months with atezolizumab and 5.4 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-sp263high-below-os-hr", "overall-survival", "sp263high", "With VENTANA SP263 immune cell staining below 4%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.97 (95% CI 0.73 to 1.28).", "model"],
  ["p56-i-sp263high-below-os-median", "overall-survival", "sp263high", "With VENTANA SP263 immune cell staining below 4%, median overall survival was 17.9 months with atezolizumab and 18 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-cpshigh-above-pfs-hr", "progression-free-survival", "cpshighHigh", "With Dako 22C3 combined positive score of at least 10, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.71 (95% CI 0.56 to 0.91).", "model"],
  ["p56-i-cpshigh-above-pfs-median", "progression-free-survival", "cpshighHigh", "With Dako 22C3 combined positive score of at least 10, median progression-free survival was 7.5 months with atezolizumab and 5.5 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-cpshigh-above-os-hr", "overall-survival", "cpshighHigh", "With Dako 22C3 combined positive score of at least 10, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.77 (95% CI 0.57 to 1.03).", "model"],
  ["p56-i-cpshigh-above-os-median", "overall-survival", "cpshighHigh", "With Dako 22C3 combined positive score of at least 10, median overall survival was 22 months with atezolizumab and 18.7 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-cpshigh-below-pfs-hr", "progression-free-survival", "cpshighLow", "With Dako 22C3 combined positive score below 10, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.73 (95% CI 0.57 to 0.93).", "model"],
  ["p56-i-cpshigh-below-pfs-median", "progression-free-survival", "cpshighLow", "With Dako 22C3 combined positive score below 10, median progression-free survival was 5.8 months with atezolizumab and 5.4 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-cpshigh-below-os-hr", "overall-survival", "cpshighLow", "With Dako 22C3 combined positive score below 10, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.94 (95% CI 0.69 to 1.26).", "model"],
  ["p56-i-cpshigh-below-os-median", "overall-survival", "cpshighLow", "With Dako 22C3 combined positive score below 10, median overall survival was 20.2 months with atezolizumab and 19.4 months with placebo, both with nab-paclitaxel.", "model"],
  ["p56-i-ichigh-above-pfs-hr", "progression-free-survival", "ichigh", "With Dako 22C3 immune cell staining of at least 4%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.64 (95% CI 0.49 to 0.83).", "rounding"],
  ["p56-i-ichigh-above-pfs-median", "progression-free-survival", "ichigh", "With Dako 22C3 immune cell staining of at least 4%, median progression-free survival was 8.2 months with atezolizumab and 5.4 months with placebo, both with nab-paclitaxel.", "rounding"],
  ["p56-i-ichigh-above-os-hr", "overall-survival", "ichigh", "With Dako 22C3 immune cell staining of at least 4%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.75 (95% CI 0.55 to 1.04).", "rounding"],
  ["p56-i-ichigh-above-os-median", "overall-survival", "ichigh", "With Dako 22C3 immune cell staining of at least 4%, median overall survival was 27.3 months with atezolizumab and 19.2 months with placebo, both with nab-paclitaxel.", "rounding"],
  ["p56-i-ichigh-below-pfs-hr", "progression-free-survival", "ichigh", "With Dako 22C3 immune cell staining below 4%, the hazard ratio for progression or death with atezolizumab versus placebo on nab-paclitaxel was 0.80 (95% CI 0.64 to 1.01).", "rounding"],
  ["p56-i-ichigh-below-pfs-median", "progression-free-survival", "ichigh", "With Dako 22C3 immune cell staining below 4%, median progression-free survival was 5.7 months with atezolizumab and 5.5 months with placebo, both with nab-paclitaxel.", "rounding"],
  ["p56-i-ichigh-below-os-hr", "overall-survival", "ichigh", "With Dako 22C3 immune cell staining below 4%, the hazard ratio for death with atezolizumab versus placebo on nab-paclitaxel was 0.92 (95% CI 0.70 to 1.21).", "rounding"],
  ["p56-i-ichigh-below-os-median", "overall-survival", "ichigh", "With Dako 22C3 immune cell staining below 4%, median overall survival was 19.6 months with atezolizumab and 18 months with placebo, both with nab-paclitaxel.", "rounding"],

  ["p56-m-distant-hr", "distant-disease-free-survival", "nac", "After neoadjuvant chemotherapy in monarchE, the distant relapse-free survival hazard ratio for adding abemaciclib to endocrine therapy was 0.61 (95% CI 0.46 to 0.81).", "early"],
  ["p56-m-small-idfs-hr", "invasive-disease-free-survival", "nac", "In monarchE patients with residual tumour size of 2 cm or less, the invasive disease-free survival hazard ratio for adding abemaciclib to endocrine therapy was 0.56 (95% CI 0.34 to 0.9).", "size"],
  ["p56-m-small-idfs-rate", "invasive-disease-free-survival", "nac", "In monarchE patients with residual tumour size of 2 cm or less, two-year invasive disease-free survival was 91.4% with abemaciclib plus endocrine therapy and 82.2% with endocrine therapy alone.", "size"],
  ["p56-m-small-idfs-events", "invasive-disease-free-survival", "nac", "In monarchE patients with residual tumour size of 2 cm or less, the invasive disease-free survival analysis counted events in 26 of 405 on abemaciclib plus endocrine therapy and 46 of 413 on endocrine therapy alone.", "events"],
  ["p56-m-small-drfs-hr", "distant-disease-free-survival", "nac", "In monarchE patients with residual tumour size of 2 cm or less, the distant relapse-free survival hazard ratio for adding abemaciclib to endocrine therapy was 0.48 (95% CI 0.28 to 0.83).", "size"],
  ["p56-m-small-drfs-rate", "distant-disease-free-survival", "nac", "In monarchE patients with residual tumour size of 2 cm or less, two-year distant relapse-free survival was 93.7% with abemaciclib plus endocrine therapy and 84.4% with endocrine therapy alone.", "size"],
  ["p56-m-small-drfs-events", "distant-disease-free-survival", "nac", "In monarchE patients with residual tumour size of 2 cm or less, the distant relapse-free survival analysis counted events in 19 of 405 on abemaciclib plus endocrine therapy and 39 of 413 on endocrine therapy alone.", "events"],
  ["p56-m-large-idfs-hr", "invasive-disease-free-survival", "nac", "In monarchE patients with residual tumour size over 2 cm, the invasive disease-free survival hazard ratio for adding abemaciclib to endocrine therapy was 0.61 (95% CI 0.44 to 0.84).", "size"],
  ["p56-m-large-idfs-rate", "invasive-disease-free-survival", "nac", "In monarchE patients with residual tumour size over 2 cm, two-year invasive disease-free survival was 85% with abemaciclib plus endocrine therapy and 79% with endocrine therapy alone.", "size"],
  ["p56-m-large-idfs-events", "invasive-disease-free-survival", "nac", "In monarchE patients with residual tumour size over 2 cm, the invasive disease-free survival analysis counted events in 59 of 569 on abemaciclib plus endocrine therapy and 97 of 575 on endocrine therapy alone.", "events"],
  ["p56-m-large-drfs-hr", "distant-disease-free-survival", "nac", "In monarchE patients with residual tumour size over 2 cm, the distant relapse-free survival hazard ratio for adding abemaciclib to endocrine therapy was 0.64 (95% CI 0.45 to 0.9).", "size"],
  ["p56-m-large-drfs-rate", "distant-disease-free-survival", "nac", "In monarchE patients with residual tumour size over 2 cm, two-year distant relapse-free survival was 87.4% with abemaciclib plus endocrine therapy and 81.2% with endocrine therapy alone.", "size"],
  ["p56-m-large-drfs-events", "distant-disease-free-survival", "nac", "In monarchE patients with residual tumour size over 2 cm, the distant relapse-free survival analysis counted events in 52 of 569 on abemaciclib plus endocrine therapy and 82 of 575 on endocrine therapy alone.", "events"],
  ["p56-m-few-idfs-events", "invasive-disease-free-survival", "few", "In monarchE patients with one to three positive nodes at surgery, the invasive disease-free survival analysis counted events in 24 of 334 on abemaciclib plus endocrine therapy and 33 of 340 on endocrine therapy alone.", "events"],
  ["p56-m-few-drfs-hr", "distant-disease-free-survival", "few", "In monarchE patients with one to three positive nodes at surgery, the distant relapse-free survival hazard ratio for adding abemaciclib to endocrine therapy was 0.76 (95% CI 0.44 to 1.33).", "nodes"],
  ["p56-m-few-drfs-rate", "distant-disease-free-survival", "few", "In monarchE patients with one to three positive nodes at surgery, two-year distant relapse-free survival was 92.1% with abemaciclib plus endocrine therapy and 89% with endocrine therapy alone.", "nodes"],
  ["p56-m-few-drfs-events", "distant-disease-free-survival", "few", "In monarchE patients with one to three positive nodes at surgery, the distant relapse-free survival analysis counted events in 22 of 334 on abemaciclib plus endocrine therapy and 29 of 340 on endocrine therapy alone.", "events"],
  ["p56-m-many-idfs-events", "invasive-disease-free-survival", "many", "In monarchE patients with at least four positive nodes at surgery, the invasive disease-free survival analysis counted events in 51 of 521 on abemaciclib plus endocrine therapy and 87 of 516 on endocrine therapy alone.", "events"],
  ["p56-m-many-drfs-hr", "distant-disease-free-survival", "many", "In monarchE patients with at least four positive nodes at surgery, the distant relapse-free survival hazard ratio for adding abemaciclib to endocrine therapy was 0.57 (95% CI 0.39 to 0.83).", "nodes"],
  ["p56-m-many-drfs-rate", "distant-disease-free-survival", "many", "In monarchE patients with at least four positive nodes at surgery, two-year distant relapse-free survival was 87.7% with abemaciclib plus endocrine therapy and 79.7% with endocrine therapy alone.", "nodes"],
  ["p56-m-many-drfs-events", "distant-disease-free-survival", "many", "In monarchE patients with at least four positive nodes at surgery, the distant relapse-free survival analysis counted events in 42 of 521 on abemaciclib plus endocrine therapy and 73 of 516 on endocrine therapy alone.", "events"],
  ["p56-m-idfs-consistency", "invasive-disease-free-survival", "nac", "The monarchE authors described consistent invasive disease-free survival findings with abemaciclib across residual tumour sizes and nodal groups.", "consistency"],
  ["p56-m-drfs-consistency", "distant-disease-free-survival", "nac", "The monarchE authors described consistent distant relapse-free survival findings with abemaciclib across residual tumour sizes and nodal groups.", "consistency"],

  ["p56-h-brain-os-median", "overall-survival", "brain", "In HER2CLIMB patients with brain metastases, median overall survival was 21.6 months with tucatinib and 12.5 months with placebo on the same background therapy.", "crossover"],
  ["p56-h-brain-os-1y", "overall-survival", "brain", "In HER2CLIMB patients with brain metastases, 1-year overall survival was 70% with tucatinib and 50.6% with placebo on the same background therapy.", "crossover"],
  ["p56-h-brain-os-2y", "overall-survival", "brain", "In HER2CLIMB patients with brain metastases, 2-year overall survival was 48.5% with tucatinib and 25.1% with placebo on the same background therapy.", "crossover"],
  ["p56-h-brain-os-hr", "overall-survival", "brain", "In HER2CLIMB patients with brain metastases, the hazard ratio for death with tucatinib versus placebo was 0.60 (95% CI 0.44 to 0.81).", "crossover"],
  ["p56-h-active-os-median", "overall-survival", "active", "In HER2CLIMB patients with active brain metastases, median overall survival was 21.4 months with tucatinib and 11.8 months with placebo on the same background therapy.", "crossover"],
  ["p56-h-active-os-1y", "overall-survival", "active", "In HER2CLIMB patients with active brain metastases, 1-year overall survival was 70.7% with tucatinib and 46.4% with placebo on the same background therapy.", "crossover"],
  ["p56-h-active-os-2y", "overall-survival", "active", "In HER2CLIMB patients with active brain metastases, 2-year overall survival was 48.9% with tucatinib and 21.4% with placebo on the same background therapy.", "crossover"],
  ["p56-h-stable-os-median", "overall-survival", "stable", "In HER2CLIMB patients with stable brain metastases, median overall survival was 21.6 months with tucatinib and 16.4 months with placebo on the same background therapy.", "crossover"],
  ["p56-h-stable-os-1y", "overall-survival", "stable", "In HER2CLIMB patients with stable brain metastases, 1-year overall survival was 69.1% with tucatinib and 57.2% with placebo on the same background therapy.", "crossover"],
  ["p56-h-stable-os-2y", "overall-survival", "stable", "In HER2CLIMB patients with stable brain metastases, 2-year overall survival was 47.8% with tucatinib and 31% with placebo on the same background therapy.", "crossover"],
  ["p56-h-brain-cns-median", "progression-free-survival", "brain", "In HER2CLIMB patients with brain metastases, median survival without progression in the brain was 9.9 months with tucatinib and 4.2 months with placebo on the same background therapy.", "cns"],
  ["p56-h-brain-cns-1y", "progression-free-survival", "brain", "In HER2CLIMB patients with brain metastases, 1-year survival without progression in the brain was 38.4% with tucatinib and 7.9% with placebo on the same background therapy.", "cns"],
  ["p56-h-brain-cns-2y", "progression-free-survival", "brain", "In HER2CLIMB patients with brain metastases, 2-year survival without progression in the brain was 19.3% with tucatinib and 0% with placebo on the same background therapy.", "cns"],
  ["p56-h-brain-cns-hr", "progression-free-survival", "brain", "In HER2CLIMB patients with brain metastases, the hazard ratio for progression in the brain or death with tucatinib versus placebo was 0.39 (95% CI 0.27 to 0.56).", "cns"],
  ["p56-h-active-cns-median", "progression-free-survival", "active", "In HER2CLIMB patients with active brain metastases, median survival without progression in the brain was 9.6 months with tucatinib and 4 months with placebo on the same background therapy.", "cns"],
  ["p56-h-active-cns-1y", "progression-free-survival", "active", "In HER2CLIMB patients with active brain metastases, 1-year survival without progression in the brain was 32.1% with tucatinib and 0% with placebo on the same background therapy.", "cns"],
  ["p56-h-active-cns-2y", "progression-free-survival", "active", "In HER2CLIMB patients with active brain metastases, 2-year survival without progression in the brain was 12.3% with tucatinib and 0% with placebo on the same background therapy.", "cns"],
  ["p56-h-stable-cns-median", "progression-free-survival", "stable", "In HER2CLIMB patients with stable brain metastases, median survival without progression in the brain was 13.9 months with tucatinib and 5.6 months with placebo on the same background therapy.", "cns"],
  ["p56-h-stable-cns-1y", "progression-free-survival", "stable", "In HER2CLIMB patients with stable brain metastases, 1-year survival without progression in the brain was 52.7% with tucatinib and 30% with placebo on the same background therapy.", "cns"],
  ["p56-h-stable-cns-2y", "progression-free-survival", "stable", "In HER2CLIMB patients with stable brain metastases, 2-year survival without progression in the brain was 34.3% with tucatinib and 0% with placebo on the same background therapy.", "cns"],
  ["p56-h-new-hr", "progression-free-survival", "all", "Across HER2CLIMB, the hazard ratio for a new brain lesion as first progression or death was 0.55 (95% CI 0.36 to 0.85) with tucatinib versus placebo.", "newLesion"],
  ["p56-h-new-median", "progression-free-survival", "all", "In HER2CLIMB, median time to a new brain lesion as first progression or death was 24.9 months with tucatinib and 13.8 months with placebo.", "newLesion"],
  ["p56-h-active-response", "objective-response", "active", "Among patients with active brain metastases with measurable intracranial lesions, confirmed intracranial response was 47.3% with tucatinib and 20% with placebo.", "response"],
  ["p56-h-untreated-response", "objective-response", "untreated", "Among patients with untreated brain metastases with measurable intracranial lesions, confirmed intracranial response was 47.1% with tucatinib and 16.7% with placebo.", "response"],
];

// Two nodal landmark rates from this same table already have typed bindings.
// Cite the existing rows without re-registering their bindings or estimates.
const nodalRates = new Set(["monarche-idfs-2y-nac-ypn-1-3-2022", "monarche-idfs-2y-nac-ypn-4plus-2022"]);
rows.push(
  ["monarche-idfs-2y-nac-ypn-1-3-2022", "invasive-disease-free-survival", "few", "In monarchE patients with one to three positive nodes at surgery, two-year invasive disease-free survival was 90.8% with abemaciclib plus endocrine therapy and 87.6% with endocrine therapy alone.", "nodes"],
  ["monarche-idfs-2y-nac-ypn-4plus-2022", "invasive-disease-free-survival", "many", "In monarchE patients with at least four positive nodes at surgery, two-year invasive disease-free survival was 85.1% with abemaciclib plus endocrine therapy and 77.2% with endocrine therapy alone.", "nodes"],
);

const results = new Map(["33753748", "34097070", "35653145", "36454580"]
  .flatMap(pmid => paperResults[pmid])
  .flatMap(r => "id" in r && r.id && (r.id.startsWith("p56-") || nodalRates.has(r.id)) ? [[r.id, r] as const] : []));

export function appendPool56(name: string, slice: SliceAddition) {
  slice.cohorts.push(...(cohorts[name] ?? []));
  for (const [result, endpoint, design, statement, key] of rows) {
    const { slice: owner, situation, comparatorKind, ...treatment }: Design = designs[design];
    if (owner !== name) continue;
    const r = results.get(result);
    if (!r || !("endpointType" in r)) throw new Error("Missing Pool 56 result " + result);
    const single = comparatorKind === "none";
    const safety = r.endpointType === "safety";
    const rate = r.kind === "observed-proportion" || r.kind === "reported-percentage" || r.kind === "landmark-rate";
    const limit = limits[key];
    const applicability: Record<string, string> = {};
    if (r.analysis === "exploratory") applicability.analysis = limit;
    if (r.subgroup && !r.subgroup.prespecified) applicability.subgroup = limit;
    if (r.kind === "relative-effect" && r.confidenceInterval && r.confidenceInterval.lower < 1 && r.confidenceInterval.upper > 1) {
      applicability.imprecise = "The confidence interval includes both a lower and a higher hazard.";
    }
    const prefix = nodalRates.has(result) ? "p56-" + result : result;
    const claim = prefix + "-claim";
    if (nodalRates.has(result)) delete treatment.regimen;
    else slice.bindings.push({ result, endpoint, population: situation, comparatorKind, ...treatment });
    slice.claims.push({
      id: claim, statement, situation, ...treatment, outcome: { endpoint, timeOrigin: r.timeOrigin },
      kind: safety ? "safety" : rate ? "rate" : "effect",
      evidence: [{
        result, direction: "supports", applicability,
        // The BRE09-146 analysis includes nonrandomised patients. Describe its rates without attributing an effect.
        inference: single ? "single-arm" : design === "bre" ? "rate-description" : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
      }],
    });
    slice.defeaters.push({
      id: prefix + (single ? "-no-control" : "-limit"), target: { claim }, basis: { result },
      kind: "undercutting", status: single ? "open" : "residual",
      statement: single ? "There was no control group for rucaparib delivery. " + limit : limit,
    });
    if (["progression-free-survival", "invasive-disease-free-survival", "distant-disease-free-survival", "disease-free-survival", "objective-response"].includes(endpoint)) {
      slice.defeaters.push({
        id: prefix + "-surrogate", target: { claim }, basis: { result }, kind: "undermining", status: "open",
        statement: "This outcome alone cannot establish whether treatment prolongs life.",
      });
    }
  }
}
