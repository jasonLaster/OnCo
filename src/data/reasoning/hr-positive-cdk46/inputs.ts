import type { ModelInputInput } from "@/lib/reasoning/argument";

/**
 * The numbers a planning model for adding an adjuvant CDK4/6 inhibitor in high-risk HR-positive, HER2-negative early
 * breast cancer needs: absolute invasive disease-free survival at published landmarks, hazard ratios, overall survival
 * where reported, discontinuation and key toxicity rates, and residual-disease prognosis after neoadjuvant
 * chemotherapy. No existing decision tool in src/data/decision-tools/ covers this decision, so these inputs target a
 * named planning model (`hr-positive-cdk46-model`) rather than decision-tool cards.
 */
const model = (section: string) => `hr-positive-cdk46-model#${section}`;

export const inputs: ModelInputInput[] = [
  /* Abemaciclib (monarchE) */
  { id: "hrpos-input-abemaciclib-idfs-hr-7y", use: model("abemaciclib-efficacy"),
    label: "Abemaciclib invasive disease-free survival hazard ratio, monarchE 7-year report (ITT)",
    values: [0.734, 0.657, 0.82], basis: "claim", claim: "hrpos-abemaciclib-idfs-node-positive" },
  { id: "hrpos-input-abemaciclib-idfs-7y", use: model("abemaciclib-efficacy"),
    label: "7-year invasive disease-free survival with and without abemaciclib, monarchE (ITT)",
    values: [77.4, 70.9], basis: "claim", claim: "hrpos-abemaciclib-idfs-node-positive" },
  { id: "hrpos-input-abemaciclib-idfs-5y", use: model("abemaciclib-efficacy"),
    label: "5-year invasive disease-free survival with and without abemaciclib, monarchE (ITT)",
    values: [83.6, 76], basis: "claim", claim: "hrpos-abemaciclib-idfs-earlier-landmarks" },
  { id: "hrpos-input-abemaciclib-idfs-4y", use: model("abemaciclib-efficacy"),
    label: "4-year invasive disease-free survival with and without abemaciclib, monarchE (ITT)",
    values: [85.8, 79.4], basis: "claim", claim: "hrpos-abemaciclib-idfs-earlier-landmarks" },
  { id: "hrpos-input-abemaciclib-os-7y", use: model("abemaciclib-efficacy"),
    label: "7-year overall survival and hazard ratio with and without abemaciclib, monarchE (ITT)",
    values: [0.842, 0.722, 0.981, 86.8, 85], basis: "claim", claim: "hrpos-abemaciclib-os-node-positive" },
  { id: "hrpos-input-abemaciclib-cohort2-idfs-hr", use: model("abemaciclib-subgroups"),
    label: "Abemaciclib invasive disease-free survival hazard ratio in cohort 2 (1-3 nodes, Ki-67 >=20% only)",
    values: [0.827, 0.484, 1.414], basis: "claim", claim: "hrpos-abemaciclib-cohort-2" },
  { id: "hrpos-input-abemaciclib-ki67-subgroups-hr", use: model("abemaciclib-subgroups"),
    label: "Abemaciclib cohort 1 invasive disease-free survival hazard ratios by Ki-67 (>=20% vs <20%)",
    values: [0.643, 0.662], basis: "claim", claim: "hrpos-abemaciclib-benefit-regardless-of-ki67" },
  { id: "hrpos-input-abemaciclib-nac-idfs-hr", use: model("abemaciclib-subgroups"),
    label: "Abemaciclib post-neoadjuvant invasive disease-free survival hazard ratios (overall, >=4 ypN, 1-3 ypN)",
    values: [0.61, 0.57, 0.73], basis: "claim", claim: "hrpos-abemaciclib-idfs-residual-after-nac" },
  { id: "hrpos-input-abemaciclib-safety", use: model("abemaciclib-safety"),
    label: "Abemaciclib grade >=3 adverse events, grade 3-4 diarrhoea, VTE and AE discontinuation rates, monarchE",
    values: [49.7, 16.3, 7.8, 0.2, 2.5, 0.6, 18.5], basis: "claim", claim: "hrpos-abemaciclib-toxicity" },

  /* Ribociclib (NATALEE) */
  { id: "hrpos-input-ribociclib-idfs-hr-6y", use: model("ribociclib-efficacy"),
    label: "Ribociclib invasive disease-free survival hazard ratio and 3-/5-/6-year absolute gains, NATALEE",
    values: [0.741, 0.646, 0.849, 2.7, 4.5, 5.3], basis: "claim", claim: "hrpos-ribociclib-idfs-stage-ii-iii" },
  { id: "hrpos-input-ribociclib-idfs-3y-4y", use: model("ribociclib-efficacy"),
    label: "3-year and 4-year invasive disease-free survival with and without ribociclib, NATALEE (ITT)",
    values: [90.8, 88.1, 88.5, 83.6], basis: "claim", claim: "hrpos-ribociclib-idfs-stage-ii-iii" },
  { id: "hrpos-input-ribociclib-idfs-6y-arm-rates", use: model("ribociclib-efficacy"),
    label: "6-year arm-level invasive disease-free survival percentages with and without ribociclib, NATALEE",
    values: [], basis: "unsourced",
    note: "The published 6-year NATALEE abstract (PMID 42918423) reports only the 5.3-point absolute gain, not the arm-level 6-year percentages, and the full text was not available through Europe PMC; likewise the 5-year ESMO Open report gives 5-year percentages only in a figure." },
  { id: "hrpos-input-ribociclib-os-hr-6y", use: model("ribociclib-efficacy"),
    label: "Ribociclib 6-year overall survival hazard ratio and absolute gain, NATALEE (descriptive)",
    values: [0.809, 0.661, 0.989, 2.1], basis: "claim", claim: "hrpos-ribociclib-os-stage-ii-iii" },
  { id: "hrpos-input-ribociclib-idfs-hr-n0", use: model("ribociclib-subgroups"),
    label: "Ribociclib 5-year invasive disease-free survival hazard ratio in high-risk node-negative disease, NATALEE",
    values: [0.606, 0.372, 0.986], basis: "claim", claim: "hrpos-ribociclib-idfs-node-negative" },
  { id: "hrpos-input-ribociclib-safety", use: model("ribociclib-safety"),
    label: "Ribociclib grade >=3 liver events, liver discontinuation, grade >=3 neutropenia and overall AE discontinuation, NATALEE",
    values: [8.6, 1.7, 9, 0.1, 44.4, 0.9, 20.2], basis: "claim", claim: "hrpos-ribociclib-liver-toxicity" },

  /* Palbociclib (PALLAS and PENELOPE-B) */
  { id: "hrpos-input-palbociclib-pallas-idfs-5y", use: model("palbociclib-null"),
    label: "PALLAS 5-year invasive disease-free survival with and without palbociclib and hazard ratio",
    values: [84.2, 82.4, 0.88, 0.77, 1.01], basis: "claim", claim: "hrpos-palbociclib-no-idfs-benefit-pallas" },
  { id: "hrpos-input-palbociclib-pallas-os-5y", use: model("palbociclib-null"),
    label: "PALLAS 5-year overall survival with and without palbociclib and hazard ratio",
    values: [92.6, 93.2, 1.09, 0.89, 1.33], basis: "claim", claim: "hrpos-palbociclib-no-idfs-benefit-pallas" },
  { id: "hrpos-input-palbociclib-pallas-discontinuation", use: model("palbociclib-null"),
    label: "PALLAS early discontinuation (overall and for adverse effects) and weighted per-protocol hazard ratio",
    values: [42.2, 27.2, 0.89, 0.72, 1.11], basis: "claim", claim: "hrpos-palbociclib-discontinuation-does-not-explain-null" },
  { id: "hrpos-input-palbociclib-penelope-b", use: model("palbociclib-null"),
    label: "PENELOPE-B invasive disease-free survival hazard ratio, overall survival hazard ratio, and 6-year survival",
    values: [0.93, 0.74, 1.17, 0.87, 0.67, 1.14, 82.4, 80.3], basis: "claim", claim: "hrpos-palbociclib-no-benefit-residual-penelope-b" },

  /* Residual-disease prognosis (HR-positive, HER2-negative) */
  { id: "hrpos-input-rcb-rfs-10y", use: model("residual-prognosis"),
    label: "10-year relapse-free survival by RCB class (pCR, RCB-I, RCB-II, RCB-III) in HR-positive, HER2-negative disease, Symmans",
    values: [83, 97, 74, 52], basis: "claim", claim: "hrpos-rcb-prognosis" },
  { id: "hrpos-input-rcb-efs-hr-per-unit", use: model("residual-prognosis"),
    label: "Adjusted event-free survival hazard ratio per unit of RCB index in HR-positive, HER2-negative disease, Yau",
    values: [1.52, 1.36, 1.69], basis: "claim", claim: "hrpos-rcb-prognosis" },
  { id: "hrpos-input-nac-control-risk", use: model("residual-prognosis"),
    label: "Control-arm baseline risk after neoadjuvant chemotherapy (monarchE 2-year recurrence 19% vs 11% ITT; PENELOPE-B 6-year OS 80.3%)",
    values: [19, 11, 80.3], basis: "claim", claim: "hrpos-residual-after-nac-control-risk" },

  /* Cross-trial and sequencing judgments */
  { id: "hrpos-input-head-to-head-abemaciclib-vs-ribociclib", use: model("choice-and-sequencing"),
    label: "Relative efficacy of abemaciclib against ribociclib in overlapping node-positive high-risk disease",
    values: [], basis: "judgment",
    note: "No randomized head-to-head trial exists (claim hrpos-no-cdk46-head-to-head). Comparing the two in node-positive patients relies on separate trials against endocrine therapy alone with different eligibility, endocrine partners, schedules and durations." },
  { id: "hrpos-input-cdk46-after-olaparib-gbrca", use: model("choice-and-sequencing"),
    label: "Combined or sequential effect of a CDK4/6 inhibitor with olaparib in germline BRCA carriers",
    values: [], basis: "judgment",
    note: "No randomized trial tests sequencing or combining a CDK4/6 inhibitor with olaparib (claim hrpos-no-cdk46-after-olaparib-gbrca); treating OlympiA and monarchE hazard ratios as additive is an explicit translation assumption (claim hrpos-cdk46-after-olaparib-gbrca)." },
];
