import type { ClaimInput, Cohort, Defeater, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { advanced, response, withHrd, withMutation, withoutHrd, wildType } from "./ovarian-maintenance/situations";
import { FIRST_LINE, INELIGIBLE_RELAPSED } from "./dlbcl-treatment/situations";
import { relapse } from "./myeloma-treatment/situations";
import { uro } from "./urothelial-treatment/situations";

/**
 * What the Wave 9I ingestion backfill of 11 December 2026 added to the argument graph (docs/INGESTION-WORKFLOW.md): the
 * cohorts, typed bindings, claims and defeaters for the results in src/data/paper-results-backfill-wave9-heme-gynae-2026-12.json
 * and for the ATHENA-MONO results that were given ids in src/data/paper-results-ovarian-2026-12.json. Nine papers across
 * five slices: ATHENA-MONO and DUO-O (ovarian-maintenance), the three KEYNOTE-716 reports (melanoma-io), POLARGO and
 * R-miniCHOP (dlbcl-treatment), DREAMM-7 and DREAMM-8 (myeloma-treatment) and the Galsky definition of cisplatin-unfit
 * metastatic urothelial carcinoma (urothelial-treatment). `src/data/reasoning/index.ts` appends each to the slice named
 * here, so no slice's own files change.
 *
 * Left unbound on purpose, because the typed vocabulary cannot say what the result counts: distant metastasis-free
 * survival (no endpoint of that name; the breast "distant disease-free survival" and the prostate "distant metastasis"
 * endpoints count other things), and the stage IIB and IIC results of KEYNOTE-716 (the stage dimension has one value,
 * II, for both). A dimension the vocabulary cannot express is a reason to leave a result unbound, not to bend the binding.
 */
export type SliceAddition = { claims: ClaimInput[]; defeaters: Defeater[]; bindings: ResultBindingInput[]; cohorts: Cohort[] };

type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"], extra: Partial<B> = {}) =>
  (...ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, ...extra }));

// ---------------------------------------------------------------------------------------------------------------------
// Ovarian maintenance: ATHENA-MONO (PMID 35658487) and DUO-O (PMID 41380962).
// ---------------------------------------------------------------------------------------------------------------------
const RUC = ["rucaparib"];
const DUO_BASE: Situation = { ...advanced, firstLineBevacizumab: ["given"] };
const DUO_POP: Situation = { ...DUO_BASE, tumourBrca: ["wild-type"] };
const DUO_HRD: Situation = wildType(DUO_BASE);
// The lists cover the whole assigned strategy. Olaparib starts only in maintenance.
const DUO_CONTROL = ["carboplatin", "paclitaxel", "bevacizumab"];
const DUR = [...DUO_CONTROL, "durvalumab"];
const DO = [...DUR, "olaparib"];
const DUO_REGIMEN = "durvalumab-with-olaparib-added-to-chemotherapy-and-bevacizumab";
const DUR_REGIMEN = "durvalumab-added-to-chemotherapy-and-bevacizumab";
const ath = (s: Situation, endpoint: B["endpoint"]) => bind(s, endpoint, RUC, [], "placebo");

const NO_INTERACTION = "The subgroup estimates are exploratory and the report gives no test of whether the benefit differs by tumour group; the placebo group was small.";

// This exploratory stratum lies within both populations. Its interval crosses
// no effect, so keep it visible on both broader claims without counting it twice.
const athenaUncertainStratum = {
  result: "athena-mono-pfs-hr-brca-wt-loh-high", direction: "disputes", inference: "randomized-subgroup",
  applicability: {
    analysis: "Exploratory subgroup of BRCA wild-type tumours with high loss of heterozygosity outside the testing hierarchy." + " " + NO_INTERACTION,
  },
  overlapNote: "The interval includes no effect and also substantial benefit. These patients contributed to both the overall and homologous recombination deficient populations.",
} as const;

const ovarianMaintenance: SliceAddition = {
  cohorts: [
    { id: "athena-mono-itt", description: "ATHENA-MONO, all patients randomly assigned 4:1 to rucaparib or placebo after a response to first-line platinum doublet chemotherapy: 427 rucaparib and 111 placebo", n: 538, trial: "athena-mono" },
    { id: "athena-mono-hrd", description: "ATHENA-MONO homologous recombination deficient population: BRCA-mutant or BRCA wild-type with high loss of heterozygosity (185 rucaparib and 49 placebo)", n: 234, containedIn: "athena-mono-itt", trial: "athena-mono" },
    { id: "athena-mono-brca-mutant", description: "ATHENA-MONO patients with a BRCA1 or BRCA2 mutated tumour", containedIn: "athena-mono-hrd", trial: "athena-mono" },
    { id: "athena-mono-brca-wt-loh-high", description: "ATHENA-MONO patients with a BRCA wild-type tumour and high loss of heterozygosity", containedIn: "athena-mono-hrd", trial: "athena-mono" },
    { id: "athena-mono-hrd-negative", description: "ATHENA-MONO patients with a BRCA wild-type tumour and low loss of heterozygosity (HRD-negative), which lies outside the HRD population", containedIn: "athena-mono-itt", trial: "athena-mono" },
    { id: "athena-mono-measurable-disease", description: "ATHENA-MONO patients with RECIST-measurable disease at baseline: 41 rucaparib and 11 placebo", containedIn: "athena-mono-itt", trial: "athena-mono" },
    { id: "athena-mono-measurable-disease-hrd", description: "ATHENA-MONO patients with measurable disease and an HRD tumour: 17 rucaparib and 5 placebo", containedIn: ["athena-mono-measurable-disease", "athena-mono-hrd"], trial: "athena-mono" },
    { id: "athena-mono-safety", description: "ATHENA-MONO patients who received at least one dose of oral study drug: 425 rucaparib and 110 placebo", n: 535, containedIn: "athena-mono-itt", trial: "athena-mono" },
    { id: "duo-o-itt", description: "DUO-O, patients with newly diagnosed advanced ovarian cancer without a tumour BRCA mutation, randomly allocated 1:1:1 at cycle 2 of chemotherapy to control, durvalumab or durvalumab with olaparib", n: 1130, trial: "duo-o" },
    { id: "duo-o-hrd-positive", description: "DUO-O non-tBRCAm patients whose tumour was homologous recombination deficiency-positive", containedIn: "duo-o-itt", trial: "duo-o" },
  ],
  bindings: [
    ...ath(response, "progression-free-survival")("athena-mono-pfs-median-itt", "athena-mono-pfs-hr-itt", "athena-mono-pfs-24m-itt"),
    ...ath(withHrd(response), "progression-free-survival")("athena-mono-pfs-median-hrd", "athena-mono-pfs-hr-hrd"),
    ...ath(withMutation(response), "progression-free-survival")("athena-mono-pfs-median-brca-mutant", "athena-mono-pfs-hr-brca-mutant"),
    ...ath(wildType(response), "progression-free-survival")("athena-mono-pfs-median-brca-wt-loh-high", "athena-mono-pfs-hr-brca-wt-loh-high"),
    ...ath(withoutHrd(response), "progression-free-survival")("athena-mono-pfs-median-hrd-negative", "athena-mono-pfs-hr-hrd-negative"),
    ...ath(response, "overall-survival")("athena-mono-os-maturity"),
    ...ath(response, "objective-response")("athena-mono-orr-itt"),
    ...ath(withHrd(response), "objective-response")("athena-mono-orr-hrd"),
    ...ath(response, "adverse-event")("athena-mono-grade3plus-teae", "athena-mono-myeloid-malignancy", "athena-mono-dose-interruption", "athena-mono-dose-reduction"),
    ...ath(response, "treatment-discontinuation")("athena-mono-discontinuation-teae"),
    ...bind(DUO_HRD, "progression-free-survival", DO, DUO_CONTROL, "placebo", { regimen: DUO_REGIMEN })("duo-o-pfs-hr-hrd", "duo-o-pfs-median-hrd"),
    ...bind(DUO_POP, "progression-free-survival", DO, DUO_CONTROL, "placebo", { regimen: DUO_REGIMEN })("duo-o-pfs-hr-itt", "duo-o-pfs-median-itt"),
    ...bind(DUO_POP, "overall-survival", DO, DUO_CONTROL, "placebo", { regimen: DUO_REGIMEN })("duo-o-os-hr-itt"),
    ...bind(DUO_POP, "progression-free-survival", DUR, DUO_CONTROL, "placebo", { regimen: DUR_REGIMEN })("duo-o-pfs-hr-durvalumab-itt", "duo-o-pfs-median-durvalumab-itt"),
  ],
  claims: [
    {
      id: "ovarian-athena-mono-pfs", kind: "effect", situation: response, intervention: RUC, outcome: { endpoint: "progression-free-survival" },
      statement: "In ATHENA-MONO, rucaparib maintenance after first-line platinum chemotherapy delayed progression or death versus placebo in all randomly assigned patients (hazard ratio 0.52, 95% CI 0.40 to 0.68; median 20.2 versus 9.2 months).",
      evidence: [
        { result: "athena-mono-pfs-hr-itt", direction: "supports", inference: "randomized-comparison",  },
        { result: "athena-mono-pfs-median-itt", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio; cited for the absolute difference in months." },
        { result: "athena-mono-pfs-24m-itt", direction: "supports", inference: "rate-description", overlapNote: "Landmark rates from the same analysis." },
        athenaUncertainStratum,
      ],
    },
    {
      id: "ovarian-athena-mono-pfs-hrd", kind: "effect", situation: withHrd(response), intervention: RUC, outcome: { endpoint: "progression-free-survival" },
      statement: "In the homologous recombination deficient population of ATHENA-MONO, the first population tested, rucaparib delayed progression or death versus placebo (hazard ratio 0.47, 95% CI 0.31 to 0.72; median 28.7 versus 11.3 months).",
      evidence: [
        { result: "athena-mono-pfs-hr-hrd", direction: "supports", inference: "randomized-comparison",  },
        { result: "athena-mono-pfs-median-hrd", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio." },
        athenaUncertainStratum,
      ],
    },
    {
      id: "ovarian-athena-mono-pfs-brca-mutant", kind: "effect", situation: withMutation(response), intervention: RUC, outcome: { endpoint: "progression-free-survival" },
      statement: "In ATHENA-MONO patients with a BRCA-mutated tumour, rucaparib was associated with a hazard ratio for progression or death of 0.40 (95% CI 0.21 to 0.75) in an exploratory subgroup.",
      evidence: [
        { result: "athena-mono-pfs-hr-brca-mutant", direction: "supports", inference: "randomized-subgroup", applicability: { analysis: "The subgroup analysis was exploratory and not part of the prespecified testing order." + " " + NO_INTERACTION } },
        { result: "athena-mono-pfs-median-brca-mutant", direction: "supports", inference: "rate-description", applicability: { analysis: "The subgroup analysis was exploratory and not part of the prespecified testing order." + " " + NO_INTERACTION }, overlapNote: "The medians behind the same hazard ratio, read from the figure inset." },
      ],
    },
    {
      id: "ovarian-athena-mono-pfs-brca-wt-loh-high", kind: "effect", situation: wildType(response), intervention: RUC, outcome: { endpoint: "progression-free-survival" },
      statement: "In ATHENA-MONO patients with a BRCA wild-type tumour and high loss of heterozygosity, the hazard ratio for progression or death with rucaparib was 0.58 (95% CI 0.33 to 1.01), an interval that includes no difference.",
      evidence: [
        { result: "athena-mono-pfs-hr-brca-wt-loh-high", direction: "supports", inference: "randomized-subgroup", applicability: { imprecise: "The interval from 0.33 to 1.01 includes no effect.", analysis: "The subgroup analysis was exploratory and not part of the prespecified testing order." + " " + NO_INTERACTION } },
        { result: "athena-mono-pfs-median-brca-wt-loh-high", direction: "supports", inference: "rate-description", applicability: { analysis: "The subgroup analysis was exploratory and not part of the prespecified testing order." + " " + NO_INTERACTION }, overlapNote: "The medians behind the same hazard ratio, read from the figure inset." },
      ],
    },
    {
      id: "ovarian-athena-mono-pfs-hrd-negative", kind: "effect", situation: withoutHrd(response), intervention: RUC, outcome: { endpoint: "progression-free-survival" },
      statement: "In ATHENA-MONO patients whose tumours were not homologous recombination deficient (BRCA wild-type with low loss of heterozygosity), rucaparib was associated with a hazard ratio for progression or death of 0.65 (95% CI 0.45 to 0.95), a smaller benefit than in the HRD population.",
      evidence: [
        { result: "athena-mono-pfs-hr-hrd-negative", direction: "supports", inference: "randomized-subgroup", applicability: { analysis: "The subgroup analysis was exploratory and not part of the prespecified testing order." + " " + NO_INTERACTION } },
        { result: "athena-mono-pfs-median-hrd-negative", direction: "supports", inference: "rate-description", applicability: { analysis: "The subgroup analysis was exploratory and not part of the prespecified testing order." + " " + NO_INTERACTION }, overlapNote: "The medians behind the same hazard ratio, read from the figure inset." },
      ],
    },
    {
      id: "ovarian-athena-mono-os-immature", kind: "effect", situation: response, intervention: RUC, outcome: { endpoint: "overall-survival" },
      statement: "ATHENA-MONO could not test overall survival: at the data cutoff 24.7% of the death events had occurred, and the prespecified step-down procedure stopped there.",
      evidence: [{ result: "athena-mono-os-maturity", direction: "supports", inference: "rate-description", applicability: { immature: "Overall survival was immature at the data cutoff." },  }],
    },
    {
      id: "ovarian-athena-mono-response", kind: "rate", situation: response, intervention: RUC, outcome: { endpoint: "objective-response" },
      statement: "Among ATHENA-MONO patients with measurable disease at baseline, a confirmed objective response was seen in 20 of 41 given rucaparib (48.8%) and 1 of 11 given placebo (9.1%); the report did not test this comparison because overall survival was not significant.",
      evidence: [
        { result: "athena-mono-orr-itt", direction: "supports", inference: "rate-description" },
      ],
    },
    {
      id: "ovarian-athena-mono-safety", kind: "safety", situation: response, intervention: RUC, outcome: { endpoint: "adverse-event" },
      statement: "In ATHENA-MONO, a grade 3 or higher treatment-emergent adverse event occurred in 60.5% of patients given rucaparib and 22.7% given placebo; 11.8% against 5.5% stopped because of an adverse event, and myelodysplastic syndrome or acute myeloid leukaemia occurred in 2 patients given rucaparib and none given placebo.",
      evidence: [
        { result: "athena-mono-grade3plus-teae", direction: "supports", inference: "randomized-comparison",  },
        { result: "athena-mono-discontinuation-teae", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "Discontinuation because of an adverse event, not the occurrence of one." }, overlapNote: "The same safety population, a different consequence." },
        { result: "athena-mono-myeloid-malignancy", direction: "supports", inference: "randomized-comparison", overlapNote: "The same safety population, one rare event." },
        { result: "athena-mono-dose-interruption", direction: "supports", inference: "randomized-comparison", overlapNote: "The same safety population, a different consequence." },
        { result: "athena-mono-dose-reduction", direction: "supports", inference: "randomized-comparison", overlapNote: "The same safety population, a different consequence." },
      ],
    },
    {
      id: "ovarian-duo-o-pfs-hrd", kind: "effect", situation: DUO_HRD, intervention: DO, comparator: DUO_CONTROL, regimen: DUO_REGIMEN, outcome: { endpoint: "progression-free-survival" },
      statement: "In DUO-O patients without a tumour BRCA mutation whose tumour was homologous recombination deficiency-positive, adding durvalumab and olaparib maintenance to chemotherapy with bevacizumab delayed progression or death (hazard ratio 0.49, 95% CI 0.34 to 0.69; median 37.3 versus 23.0 months) at the interim analysis that served as the primary analysis.",
      evidence: [
        { result: "duo-o-pfs-hr-hrd", direction: "supports", inference: "randomized-subgroup", applicability: { immature: "An interim analysis; the authors expect further insight with additional follow-up. Investigators assessed progression in this prespecified analysis." } },
        { result: "duo-o-pfs-median-hrd", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "ovarian-duo-o-pfs-itt", kind: "effect", situation: DUO_POP, intervention: DO, comparator: DUO_CONTROL, regimen: DUO_REGIMEN, outcome: { endpoint: "progression-free-survival" },
      statement: "In all DUO-O patients without a tumour BRCA mutation, adding durvalumab to chemotherapy with bevacizumab and then giving durvalumab, bevacizumab and olaparib as maintenance delayed progression or death (hazard ratio 0.63, 95% CI 0.52 to 0.76; median 24.2 versus 19.3 months).",
      evidence: [
        { result: "duo-o-pfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: { immature: "An interim analysis; the authors expect further insight with additional follow-up. Investigators assessed progression in this prespecified analysis." } },
        { result: "duo-o-pfs-median-itt", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "ovarian-duo-o-durvalumab-pfs", kind: "effect", situation: DUO_POP, intervention: DUR, comparator: DUO_CONTROL, regimen: DUR_REGIMEN, outcome: { endpoint: "progression-free-survival" },
      statement: "In DUO-O, adding durvalumab without olaparib to chemotherapy with bevacizumab did not clearly delay progression (hazard ratio 0.87, 95% CI 0.73 to 1.04, P = 0.13; median 20.6 versus 19.3 months).",
      evidence: [
        { result: "duo-o-pfs-hr-durvalumab-itt", direction: "supports", inference: "randomized-comparison", applicability: { imprecise: "The interval from 0.73 to 1.04 includes no effect." } },
        { result: "duo-o-pfs-median-durvalumab-itt", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "ovarian-duo-o-os-interim", kind: "effect", situation: DUO_POP, intervention: DO, comparator: DUO_CONTROL, regimen: DUO_REGIMEN, outcome: { endpoint: "overall-survival" },
      statement: "At an interim analysis with 39.0% maturity, DUO-O showed no difference in overall survival between durvalumab with olaparib and control (hazard ratio 0.95, 95% CI 0.76 to 1.20, P = 0.68).",
      evidence: [{ result: "duo-o-os-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: { imprecise: "The interval from 0.76 to 1.20 includes no effect.", immature: "An interim overall survival analysis at 39.0% maturity; it does not show equal survival." } }],
    },
  ],
  defeaters: [
  { id: "ovarian-athena-mono-response-context-athena-mono-orr-itt", kind: "undercutting", status: "residual",
    target: { claim: "ovarian-athena-mono-response", result: "athena-mono-orr-itt" }, basis: { result: "athena-mono-orr-itt" },
    statement: "Only patients with RECIST-measurable disease at baseline, about 10% of the trial: 41 given rucaparib and 11 given placebo." },
    {
      id: "ovarian-athena-mono-subgroup-small-placebo", kind: "undercutting", status: "residual",
      target: { claim: "ovarian-athena-mono-pfs-hrd-negative" }, basis: { result: "athena-mono-pfs-hr-hrd-negative" },
      statement: "The report gives no test of whether the benefit differs between the HRD-positive and HRD-negative groups. The 4:1 assignment left a small placebo group, which the authors say limits the interpretation of some subgroup analyses, and the subgroup estimates were exploratory.",
    },
    {
      id: "ovarian-athena-mono-wt-interval", kind: "undercutting", status: "residual",
      target: { claim: "ovarian-athena-mono-pfs-brca-wt-loh-high" }, basis: { result: "athena-mono-pfs-hr-brca-wt-loh-high" },
      statement: "The interval includes no difference, so this subgroup alone does not show a benefit; it is exploratory, and its patients are also part of the HRD population whose benefit was tested.",
    },
    {
      id: "ovarian-athena-mono-survival-unknown", kind: "undercutting", status: "residual",
      target: { claim: "ovarian-athena-mono-pfs" }, basis: { result: "athena-mono-os-maturity" },
      statement: "Overall survival was immature at the data cutoff, so the trial shows a longer time without progression but not yet whether people live longer. Progression-free survival was assessed by the investigator.",
    },
    {
      id: "ovarian-duo-o-abstract-only", kind: "undercutting", status: "residual",
      target: { claim: "ovarian-duo-o-pfs-itt" }, basis: { result: "duo-o-pfs-hr-itt" },
      statement: "This result is read from the abstract only. It comes from a prespecified interim analysis of investigator-assessed progression-free survival; the full text, the safety figures and the time origin were not read, and the abstract says only that safety was generally consistent with the individual agents.",
    },
    {
      id: "ovarian-duo-o-durvalumab-alone-untested", kind: "undercutting", status: "residual",
      target: { claim: "ovarian-duo-o-durvalumab-pfs" }, basis: { result: "duo-o-pfs-hr-durvalumab-itt" },
      statement: "An interval that includes no difference does not show that durvalumab adds nothing. The trial was designed to test the durvalumab and olaparib arm, and the comparison of durvalumab alone is read from an abstract.",
    },
    {
      id: "ovarian-duo-o-os-immature", kind: "undercutting", status: "residual",
      target: { claim: "ovarian-duo-o-os-interim" }, basis: { result: "duo-o-os-hr-itt" },
      statement: "This is an interim analysis at 39.0% maturity, so the interval is wide and the result neither shows nor rules out a survival difference; later analyses could change it.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// Melanoma: the three KEYNOTE-716 reports (PMIDs 35367007, 36265502, 38452313).
// ---------------------------------------------------------------------------------------------------------------------
const PEMBRO = ["pembrolizumab"];
const KN716_POP: Situation = { cancer: "melanoma", clinicalStage: ["II"], melanomaPrimary: ["cutaneous"], phase: ["adjuvant-after-primary-surgery"] };
const kn716 = (endpoint: B["endpoint"]) => bind(KN716_POP, endpoint, PEMBRO, [], "placebo");

const melanomaIo: SliceAddition = {
  cohorts: [
    { id: "keynote-716-itt", description: "KEYNOTE-716, patients 12 years and older with completely resected stage IIB or IIC cutaneous melanoma and a negative sentinel lymph node biopsy, randomly assigned to pembrolizumab (487) or placebo (489)", n: 976, trial: "keynote-716" },
    { id: "keynote-716-stage-iib", description: "KEYNOTE-716 patients with stage IIB disease in the post hoc analysis by stage", containedIn: "keynote-716-itt", trial: "keynote-716" },
    { id: "keynote-716-stage-iic", description: "KEYNOTE-716 patients with stage IIC disease in the post hoc analysis by stage", containedIn: "keynote-716-itt", trial: "keynote-716" },
    { id: "keynote-716-safety", description: "KEYNOTE-716 patients who received at least one dose of study treatment: 483 pembrolizumab and 486 placebo", n: 969, containedIn: "keynote-716-itt", trial: "keynote-716" },
  ],
  bindings: [
    ...kn716("recurrence-free-survival")("kn716-rfs-hr-ia1", "kn716-rfs-hr-ia2", "kn716-rfs-hr-ia3", "kn716-rfs-hr-final", "kn716-rfs-36m-itt"),
    ...kn716("adverse-event")("kn716-grade3-4-trae-ia1", "kn716-grade3plus-serious-ia3", "kn716-trae-final", "kn716-immune-mediated-final"),
    ...kn716("treatment-discontinuation")("kn716-trae-discontinuation-final"),
  ],
  claims: [
    {
      id: "melanoma-kn716-rfs", kind: "effect", situation: KN716_POP, intervention: PEMBRO, outcome: { endpoint: "recurrence-free-survival", timeOrigin: "randomization" },
      statement: "In KEYNOTE-716, a year of adjuvant pembrolizumab lowered the risk of recurrence or death after resection of stage IIB or IIC melanoma compared with placebo: hazard ratio 0.62 (95% CI 0.49 to 0.79) in the updated analysis, with 36-month recurrence-free survival of 76.2% against 63.4%.",
      evidence: [
        { result: "kn716-rfs-hr-final", direction: "supports", inference: "randomized-comparison" },
        { result: "kn716-rfs-36m-itt", direction: "supports", inference: "rate-description", overlapNote: "The 36-month landmark rates behind the same final analysis." },
      ],
    },
    {
      id: "melanoma-kn716-safety", kind: "safety", situation: KN716_POP, intervention: PEMBRO, outcome: { endpoint: "adverse-event" },
      statement: "In the final KEYNOTE-716 analysis, grade 3 or 4 treatment-related adverse events occurred in 17.2% of patients given pembrolizumab and 5.1% given placebo; grade 3 or 4 immune-mediated events and infusion reactions in 11.0% against 1.2%; and treatment-related events led to discontinuation in 15.9% against 2.5%.",
      evidence: [
        { result: "kn716-trae-final", direction: "supports", inference: "randomized-comparison" },
        { result: "kn716-immune-mediated-final", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients, the immune-mediated subset of events." },
        { result: "kn716-trae-discontinuation-final", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "Discontinuation because of treatment-related adverse events, not the occurrence of one." }, overlapNote: "The same patients, a different consequence." },
      ],
    },
    {
      id: "melanoma-kn716-safety-earlier-cuts", kind: "safety", situation: KN716_POP, intervention: PEMBRO, outcome: { endpoint: "adverse-event" },
      statement: "At the earlier KEYNOTE-716 cuts, grade 3 to 4 treatment-related adverse events occurred in 78 of 483 patients given pembrolizumab (16%) and 21 of 486 given placebo (4%), and treatment-related serious adverse events in 49 (10%) against 11 (2%).",
      evidence: [
        { result: "kn716-grade3-4-trae-ia1", direction: "supports", inference: "randomized-comparison", applicability: { immature: "The first interim analysis, with the shortest follow-up of the three reports." } },
        { result: "kn716-grade3plus-serious-ia3", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients at the third interim analysis, with a different safety measure. The final report gives longer follow-up." },
      ],
    },
  ],
  defeaters: [
    {
      id: "melanoma-kn716-survival-not-reported", kind: "undercutting", status: "residual",
      target: { claim: "melanoma-kn716-rfs" }, basis: { result: "kn716-rfs-hr-final" },
      statement: "Recurrence-free survival measures time before the melanoma returned or the person died. None of the three reports gives an overall survival result, which the authors say will come at the fifth interim analysis, so the trial does not yet show that treatment after resection lengthens life.",
    },
    {
      id: "melanoma-kn716-median-conflict", kind: "undercutting", status: "residual",
      target: { claim: "melanoma-kn716-rfs", result: "kn716-rfs-hr-ia3" }, basis: { quote: { label: "KEYNOTE-716 third interim analysis, Findings", url: "https://pubmed.ncbi.nlm.nih.gov/36265502/", checkedOn: "2026-12-11",
        text: "Median recurrence-free survival was 37·2 months (95% CI NR-NR) in the pembrolizumab group and not reached in the placebo group (95% CI NR-NR)." } },
      statement: "The abstract of the third interim analysis prints a median recurrence-free survival of 37.2 months for the pembrolizumab group and not reached for placebo. That does not fit its own hazard ratio of 0.64 or the final report, where the median was not reached in either group. The median is not used here.",
    },
    {
      id: "melanoma-kn716-safety-cut", kind: "undercutting", status: "residual",
      target: { claim: "melanoma-kn716-safety-earlier-cuts" }, basis: { result: "kn716-grade3-4-trae-ia1" },
      statement: "These are earlier cuts with shorter follow-up and different safety measures from the final report, and the two figures come from different analyses, so they are not one table.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// DLBCL: POLARGO (PMID 42407012) and R-miniCHOP (PMID 21482186).
// ---------------------------------------------------------------------------------------------------------------------
const RGEMOX = ["rituximab", "gemcitabine", "oxaliplatin"];
const POLA = ["polatuzumab-vedotin", ...RGEMOX];
const POLA_REGIMEN = "polatuzumab-vedotin-added-to-rituximab-gemcitabine-oxaliplatin";
const polargo = (endpoint: B["endpoint"]) => bind(INELIGIBLE_RELAPSED, endpoint, POLA, RGEMOX, "active", { regimen: POLA_REGIMEN });
const POLARGO_POP = "POLARGO enrolled people with diffuse large B-cell lymphoma, either unspecified or transformed from indolent lymphoma, after at least one prior line. They were ineligible for transplant or CAR T-cell therapy at recruitment and had no prior polatuzumab vedotin.";
const MINI = ["rituximab", "cyclophosphamide", "doxorubicin", "vincristine", "prednisone"];
const MINI_REGIMEN = "reduced-dose-chop-with-full-dose-rituximab";
const mini = (endpoint: B["endpoint"]) => bind(FIRST_LINE, endpoint, MINI, [], "none", { regimen: MINI_REGIMEN });
const MINI_POP = "R-miniCHOP enrolled only patients over 80 years old.";
const MINI_POP_SOURCE = { quote: {
  label: "R-miniCHOP, abstract, Methods", url: "https://pubmed.ncbi.nlm.nih.gov/21482186/", checkedOn: "2026-12-18",
  text: "We did a prospective, multicentre, single-arm, phase 2 study of patients aged over 80 years who had diffuse large B-cell lymphoma.",
} };

const dlbclTreatment: SliceAddition = {
  cohorts: [
    { id: "polargo-itt", description: "POLARGO, patients with relapsed or refractory diffuse large B-cell lymphoma ineligible for transplant, randomly assigned 1:1 to polatuzumab vedotin with R-GemOx (129) or R-GemOx alone (126)", n: 255, trial: "polargo" },
    { id: "polargo-safety", description: "POLARGO randomized patients who received at least one dose of study medication: 128 polatuzumab vedotin with R-GemOx and 125 R-GemOx", n: 253, containedIn: "polargo-itt", trial: "polargo" },
    { id: "r-minichop-itt", description: "R-miniCHOP, patients over 80 years old with diffuse large B-cell lymphoma treated with six cycles of rituximab with reduced-dose CHOP, intention-to-treat analysis (150 enrolled, 149 analysed)", n: 149 },
  ],
  bindings: [
    ...polargo("overall-survival")("polargo-os-hr-itt", "polargo-os-median-itt"),
    ...polargo("progression-free-survival")("polargo-pfs-hr-itt", "polargo-pfs-median-itt"),
    ...polargo("complete-response")("polargo-cr-rate-eot"),
    ...polargo("objective-response")("polargo-orr-eot"),
    ...polargo("adverse-event")("polargo-ae-grade3-4-any", "polargo-ae-grade3-4-thrombocytopenia", "polargo-ae-grade3-4-neutropenia", "polargo-ae-peripheral-neuropathy", "polargo-grade5-aes"),
    ...polargo("treatment-discontinuation")("polargo-ae-discontinuation"),
    ...mini("overall-survival")("r-minichop-os-median", "r-minichop-os-2y"),
    ...mini("progression-free-survival")("r-minichop-pfs-median", "r-minichop-pfs-2y"),
    ...mini("adverse-event")("r-minichop-deaths-toxicity", "r-minichop-grade3-neutropenia", "r-minichop-febrile-neutropenia"),
    ...bind(FIRST_LINE, "overall-survival", [], [], "none")("r-minichop-os-albumin-hr"),
  ],
  claims: [
    {
      id: "dlbcl-polargo-os", kind: "effect", situation: INELIGIBLE_RELAPSED, intervention: POLA, comparator: RGEMOX, regimen: POLA_REGIMEN, outcome: { endpoint: "overall-survival" },
      statement: "In POLARGO, adding polatuzumab vedotin to rituximab, gemcitabine and oxaliplatin improved overall survival in transplant-ineligible relapsed or refractory large B-cell lymphoma: median 19.5 versus 12.5 months, hazard ratio 0.60 (95% CI 0.43 to 0.83).",
      evidence: [
        { result: "polargo-os-hr-itt", direction: "supports", inference: "randomized-comparison" },
        { result: "polargo-os-median-itt", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio, with the upper limit of the first not estimable." },
      ],
    },
    {
      id: "dlbcl-polargo-pfs", kind: "effect", situation: INELIGIBLE_RELAPSED, intervention: POLA, comparator: RGEMOX, regimen: POLA_REGIMEN, outcome: { endpoint: "progression-free-survival" },
      statement: "In POLARGO, investigator-assessed progression-free survival was longer with polatuzumab vedotin (median 7.4 versus 2.7 months; hazard ratio 0.37, 95% CI 0.27 to 0.51).",
      evidence: [
        { result: "polargo-pfs-hr-itt", direction: "supports", inference: "randomized-comparison" },
        { result: "polargo-pfs-median-itt", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "dlbcl-polargo-response", kind: "effect", situation: INELIGIBLE_RELAPSED, intervention: POLA, comparator: RGEMOX, regimen: POLA_REGIMEN, outcome: { endpoint: "complete-response" },
      statement: "In POLARGO, a complete response at the end of treatment by independent review was recorded in 52 of 129 patients given polatuzumab vedotin and 24 of 126 given R-GemOx alone, and an overall response in 68 against 31.",
      evidence: [
        { result: "polargo-cr-rate-eot", direction: "supports", inference: "randomized-comparison" },
        { result: "polargo-orr-eot", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "Overall response, not the complete response the claim leads with." }, overlapNote: "The same patients, the broader response measure." },
      ],
    },
    {
      id: "dlbcl-polargo-safety", kind: "safety", situation: INELIGIBLE_RELAPSED, intervention: POLA, comparator: RGEMOX, regimen: POLA_REGIMEN, outcome: { endpoint: "adverse-event" },
      statement: "In POLARGO, grade 3 or 4 adverse events occurred in 73 of 128 patients given polatuzumab vedotin and 73 of 125 given R-GemOx, peripheral neuropathy of any grade in 73 against 36, grade 5 adverse events in 15 against 5, and a study drug was stopped for toxicity in 30 against 10.",
      evidence: [
        { result: "polargo-ae-grade3-4-any", direction: "supports", inference: "randomized-comparison" },
        { result: "polargo-ae-peripheral-neuropathy", direction: "supports", inference: "randomized-comparison", overlapNote: "The same safety population, one named event." },
        { result: "polargo-grade5-aes", direction: "supports", inference: "randomized-comparison", overlapNote: "The same safety population, fatal events." },
        { result: "polargo-ae-discontinuation", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "Discontinuation of at least one study drug because of adverse events." }, overlapNote: "The same safety population, a different consequence." },
        { result: "polargo-ae-grade3-4-thrombocytopenia", direction: "supports", inference: "randomized-comparison", overlapNote: "The same safety population, one named event." },
        { result: "polargo-ae-grade3-4-neutropenia", direction: "supports", inference: "randomized-comparison", overlapNote: "The same safety population, one named event." },
      ],
    },
    {
      id: "dlbcl-r-minichop-survival", kind: "rate", situation: FIRST_LINE, intervention: MINI, regimen: MINI_REGIMEN, outcome: { endpoint: "overall-survival" },
      statement: "In patients older than eighty with diffuse large B-cell lymphoma, six cycles of R-miniCHOP (rituximab with reduced-dose CHOP) gave a median overall survival of 29 months and 2-year overall survival of 59%, with median progression-free survival of 21 months, in a single-arm phase 2 trial.",
      evidence: [
        { result: "r-minichop-os-median", direction: "supports", inference: "single-arm" },
        { result: "r-minichop-os-2y", direction: "supports", inference: "single-arm", overlapNote: "The 2-year survival rate in the same patients." },
        { result: "r-minichop-pfs-median", direction: "supports", inference: "single-arm", applicability: { endpoint: "Progression-free survival, not the overall survival the claim leads with." }, overlapNote: "Progression-free survival in the same patients." },
      ],
    },
    {
      id: "dlbcl-r-minichop-safety", kind: "safety", situation: FIRST_LINE, intervention: MINI, regimen: MINI_REGIMEN, outcome: { endpoint: "adverse-event" },
      statement: "In the same trial, 12 deaths were attributed to treatment toxicity, grade 3 or higher neutropenia occurred in 59 patients and febrile neutropenia in 11.",
      evidence: [
        { result: "r-minichop-deaths-toxicity", direction: "supports", inference: "single-arm" },
        { result: "r-minichop-grade3-neutropenia", direction: "supports", inference: "single-arm", overlapNote: "The same patients, a different harm." },
        { result: "r-minichop-febrile-neutropenia", direction: "supports", inference: "single-arm", overlapNote: "The same patients, a different harm." },
      ],
    },
    {
      id: "dlbcl-r-minichop-albumin", kind: "prognosis", situation: FIRST_LINE, outcome: { endpoint: "overall-survival" },
      statement: "Among patients older than eighty given R-miniCHOP, a serum albumin of 35 g/L or less was the only baseline factor associated with shorter overall survival in the multivariate analysis (hazard ratio 3.2, 95% CI 1.4 to 7.1).",
      evidence: [{ result: "r-minichop-os-albumin-hr", direction: "supports", inference: "prognostic-association", applicability: { analysis: "A multivariate analysis of baseline factors within a single-arm trial, not a randomized comparison.", subgroup: "Patients with a serum albumin of 35 g/L or less: a measured characteristic, not randomized." } }],
    },
  ],
  defeaters: [
    { id: "dlbcl-r-minichop-survival-population", kind: "undercutting", status: "residual", target: { claim: "dlbcl-r-minichop-survival" }, basis: MINI_POP_SOURCE, statement: MINI_POP },
    { id: "dlbcl-r-minichop-safety-population", kind: "undercutting", status: "residual", target: { claim: "dlbcl-r-minichop-safety" }, basis: MINI_POP_SOURCE, statement: MINI_POP },
    { id: "dlbcl-polargo-os-population", kind: "undercutting", status: "residual", target: { claim: "dlbcl-polargo-os" }, basis: { result: "polargo-os-hr-itt" }, statement: POLARGO_POP },
    { id: "dlbcl-polargo-pfs-population", kind: "undercutting", status: "residual", target: { claim: "dlbcl-polargo-pfs" }, basis: { result: "polargo-pfs-hr-itt" }, statement: POLARGO_POP },
    { id: "dlbcl-polargo-response-population", kind: "undercutting", status: "residual", target: { claim: "dlbcl-polargo-response" }, basis: { result: "polargo-cr-rate-eot" }, statement: POLARGO_POP },
    { id: "dlbcl-polargo-safety-population", kind: "undercutting", status: "residual", target: { claim: "dlbcl-polargo-safety" }, basis: { result: "polargo-ae-grade3-4-any" }, statement: POLARGO_POP },
    {
      id: "dlbcl-polargo-fatal-infections", kind: "undermining", status: "residual",
      target: { claim: "dlbcl-polargo-os" }, basis: { result: "polargo-grade5-aes" },
      statement: "The survival gain came with more fatal adverse events on polatuzumab vedotin, which the authors attribute largely to infections including COVID-19 during the pandemic; fatal events judged related to treatment by the investigator were similar in the two arms.",
    },
    {
      id: "dlbcl-polargo-open-label-control", kind: "undercutting", status: "residual",
      target: { claim: "dlbcl-polargo-os" }, basis: { result: "polargo-os-hr-itt" },
      statement: "The trial was open label, with only the independent review committee blinded, and it was designed before CAR T-cell therapy was approved for second-line use. The authors note that R-GemOx as the control is increasingly an outdated standard, and that there are no robust data for polatuzumab vedotin in people who had it in first-line treatment.",
    },
    {
      id: "dlbcl-polargo-subgroups-descriptive", kind: "undercutting", status: "residual",
      target: { claim: "dlbcl-polargo-pfs" }, basis: { result: "polargo-pfs-hr-itt" },
      statement: "Progression-free survival was assessed by the investigators in an open-label trial, and the report's subgroup analyses of survival are described as favouring polatuzumab vedotin across most prespecified subgroups with no test of interaction.",
    },
    {
      id: "dlbcl-r-minichop-no-comparator", kind: "undercutting", status: "residual",
      target: { claim: "dlbcl-r-minichop-survival" }, basis: { result: "r-minichop-os-median" },
      statement: "A single-arm trial has no comparison group: the survival figures describe the people treated and cannot show how much of it the regimen caused, or how it compares with full-dose treatment. The result is read from an abstract that gives neither the time origin nor the interval level for the 2-year rates.",
    },
    {
      id: "dlbcl-r-minichop-treatment-deaths", kind: "undermining", status: "residual",
      target: { claim: "dlbcl-r-minichop-survival" }, basis: { result: "r-minichop-deaths-toxicity" },
      statement: "Some deaths were attributed to treatment toxicity, so the survival figures include people who died of the treatment as well as of the lymphoma.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// Myeloma: DREAMM-7 (PMID 38828933) and DREAMM-8 (PMID 38828951).
// ---------------------------------------------------------------------------------------------------------------------
const BVD = ["belantamab-mafodotin", "bortezomib", "dexamethasone"];
const DVD = ["daratumumab", "bortezomib", "dexamethasone"];
const BPD = ["belantamab-mafodotin", "pomalidomide", "dexamethasone"];
const PVD = ["pomalidomide", "bortezomib", "dexamethasone"];
const D7_REGIMEN = "belantamab-versus-daratumumab-added-to-bortezomib-and-dexamethasone";
const D8_REGIMEN = "belantamab-versus-bortezomib-added-to-pomalidomide-and-dexamethasone";
const d7 = (endpoint: B["endpoint"]) => bind(relapse, endpoint, BVD, DVD, "active", { regimen: D7_REGIMEN });
const d8 = (endpoint: B["endpoint"]) => bind(relapse, endpoint, BPD, PVD, "active", { regimen: D8_REGIMEN });
const D7_NOTE = "DREAMM-7 enrolled patients whose myeloma progressed after at least one line of therapy.";
const D8_NOTE = "DREAMM-8 enrolled patients who had received lenalidomide and at least one line of treatment.";
const OPEN_LABEL = "Open-label trial; response assessment details are not in the abstract.";

const myelomaTreatment: SliceAddition = {
  cohorts: [
    { id: "dreamm-7-itt", description: "DREAMM-7, patients with multiple myeloma that progressed after at least one line of therapy, randomly assigned to belantamab mafodotin, bortezomib and dexamethasone (243) or daratumumab, bortezomib and dexamethasone (251)", n: 494, trial: "dreamm-7" },
    { id: "dreamm-8-itt", description: "DREAMM-8, lenalidomide-exposed patients with relapsed or refractory myeloma after at least one line of therapy, randomly assigned to belantamab mafodotin, pomalidomide and dexamethasone (155) or pomalidomide, bortezomib and dexamethasone (147)", n: 302, trial: "dreamm-8" },
  ],
  bindings: [
    ...d7("progression-free-survival")("dreamm-7-pfs-hr", "dreamm-7-pfs-median"),
    ...d7("overall-survival")("dreamm-7-os-18m"),
    ...d7("mrd-negative-complete-response")("dreamm-7-mrd-negative-cr"),
    ...d7("adverse-event")("dreamm-7-grade3plus-aes", "dreamm-7-ocular-events"),
    ...d8("progression-free-survival")("dreamm-8-pfs-hr", "dreamm-8-pfs-12m"),
    ...d8("objective-response")("dreamm-8-response-pr-or-better"),
    ...d8("complete-response-or-better")("dreamm-8-response-cr-or-better"),
    ...d8("adverse-event")("dreamm-8-grade3plus-aes", "dreamm-8-ocular-events"),
    ...d8("treatment-discontinuation")("dreamm-8-ocular-discontinuation"),
  ],
  claims: [
    {
      id: "mm-dreamm-7-pfs", kind: "effect", situation: relapse, intervention: BVD, comparator: DVD, regimen: D7_REGIMEN, outcome: { endpoint: "progression-free-survival" },
      statement: "In DREAMM-7, belantamab mafodotin with bortezomib and dexamethasone delayed progression or death compared with daratumumab with the same two drugs after at least one prior line (median 36.6 versus 13.4 months; hazard ratio 0.41, 95% CI 0.31 to 0.53).",
      evidence: [
        { result: "dreamm-7-pfs-hr", direction: "supports", inference: "randomized-comparison" },
        { result: "dreamm-7-pfs-median", direction: "supports", inference: "rate-description", overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "mm-dreamm-7-os-response", kind: "effect", situation: relapse, intervention: BVD, comparator: DVD, regimen: D7_REGIMEN, outcome: { endpoint: "overall-survival" },
      statement: "In DREAMM-7, overall survival at 18 months was 84% with belantamab mafodotin and 73% with daratumumab, and a complete response or better with no measurable residual disease occurred in 25% against 10%; the abstract gives no interval or test for either.",
      evidence: [
        { result: "dreamm-7-os-18m", direction: "supports", inference: "rate-description", applicability: { immature: "A key secondary endpoint reported as an 18-month rate in the abstract, without an interval or a test." } },
        { result: "dreamm-7-mrd-negative-cr", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "A complete response or better with MRD-negative status, not overall survival." }, overlapNote: "A key secondary endpoint in the same patients." },
      ],
    },
    {
      id: "mm-dreamm-7-safety", kind: "safety", situation: relapse, intervention: BVD, comparator: DVD, regimen: D7_REGIMEN, outcome: { endpoint: "adverse-event" },
      statement: "In DREAMM-7, grade 3 or higher adverse events occurred in 95% of patients given belantamab mafodotin and 78% given daratumumab, and ocular events in 79% against 29%.",
      evidence: [
        { result: "dreamm-7-grade3plus-aes", direction: "supports", inference: "randomized-comparison" },
        { result: "dreamm-7-ocular-events", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients, the event the drug is known for." },
      ],
    },
    {
      id: "mm-dreamm-8-pfs", kind: "effect", situation: relapse, intervention: BPD, comparator: PVD, regimen: D8_REGIMEN, outcome: { endpoint: "progression-free-survival" },
      statement: "In DREAMM-8, belantamab mafodotin with pomalidomide and dexamethasone delayed progression or death compared with pomalidomide, bortezomib and dexamethasone in lenalidomide-exposed patients (12-month progression-free survival 71% against 51%; hazard ratio 0.52, 95% CI 0.37 to 0.73).",
      evidence: [
        { result: "dreamm-8-pfs-hr", direction: "supports", inference: "randomized-comparison", applicability: { immature: "Progression-free survival was a primary analysis, while overall survival data were immature; a later cut could change the picture." } },
        { result: "dreamm-8-pfs-12m", direction: "supports", inference: "rate-description", applicability: { immature: "Progression-free survival was a primary analysis, while overall survival data were immature; a later cut could change the picture." }, overlapNote: "The 12-month rates behind the same hazard ratio." },
      ],
    },
    {
      id: "mm-dreamm-8-response", kind: "effect", situation: relapse, intervention: BPD, comparator: PVD, regimen: D8_REGIMEN, outcome: { endpoint: "complete-response-or-better" },
      statement: "In DREAMM-8, a complete response or better followed belantamab mafodotin in 40% of patients and the comparator in 16%, while a response of partial response or better was 77% against 72%.",
      evidence: [
        { result: "dreamm-8-response-cr-or-better", direction: "supports", inference: "randomized-comparison" },
        { result: "dreamm-8-response-pr-or-better", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "Partial response or better, the broader response measure." }, overlapNote: "The same patients, the broader response measure." },
      ],
    },
    {
      id: "mm-dreamm-8-safety", kind: "safety", situation: relapse, intervention: BPD, comparator: PVD, regimen: D8_REGIMEN, outcome: { endpoint: "adverse-event" },
      statement: "In DREAMM-8, grade 3 or higher adverse events occurred in 94% of patients given belantamab mafodotin and 76% given the comparator, ocular events in 89% against 30%, and ocular events led to discontinuation in 9% of the belantamab group.",
      evidence: [
        { result: "dreamm-8-grade3plus-aes", direction: "supports", inference: "randomized-comparison" },
        { result: "dreamm-8-ocular-events", direction: "supports", inference: "randomized-comparison", overlapNote: "The same patients, the event the drug is known for." },
        { result: "dreamm-8-ocular-discontinuation", direction: "supports", inference: "randomized-comparison", applicability: { endpoint: "Discontinuation because of ocular events, not the occurrence of them." }, overlapNote: "The same patients, a different consequence." },
      ],
    },
  ],
  defeaters: [
    { id: "mm-dreamm-8-pfs-population", kind: "undercutting", status: "residual", target: { claim: "mm-dreamm-8-pfs" }, basis: { result: "dreamm-8-pfs-hr" }, statement: D8_NOTE },
    { id: "mm-dreamm-8-response-population", kind: "undercutting", status: "residual", target: { claim: "mm-dreamm-8-response" }, basis: { result: "dreamm-8-response-cr-or-better" }, statement: D8_NOTE },
    { id: "mm-dreamm-8-safety-population", kind: "undercutting", status: "residual", target: { claim: "mm-dreamm-8-safety" }, basis: { result: "dreamm-8-grade3plus-aes" }, statement: D8_NOTE },
    { id: "mm-dreamm-7-pfs-population", kind: "undercutting", status: "residual", target: { claim: "mm-dreamm-7-pfs" }, basis: { result: "dreamm-7-pfs-hr" }, statement: D7_NOTE },
    { id: "mm-dreamm-7-os-response-population", kind: "undercutting", status: "residual", target: { claim: "mm-dreamm-7-os-response" }, basis: { result: "dreamm-7-os-18m" }, statement: D7_NOTE },
    { id: "mm-dreamm-7-safety-population", kind: "undercutting", status: "residual", target: { claim: "mm-dreamm-7-safety" }, basis: { result: "dreamm-7-grade3plus-aes" }, statement: D7_NOTE },
    {
      id: "mm-dreamm-7-survival-immature", kind: "undercutting", status: "residual",
      target: { claim: "mm-dreamm-7-pfs" }, basis: { result: "dreamm-7-os-18m" },
      statement: `Progression-free survival is not survival. The abstract reports only the 18-month survival rates and no test of them. ${OPEN_LABEL}`,
    },
    {
      id: "mm-dreamm-7-ocular-burden", kind: "undermining", status: "residual",
      target: { claim: "mm-dreamm-7-pfs" }, basis: { result: "dreamm-7-ocular-events" },
      statement: "The gain in time before progression came with more grade 3 or higher adverse events and a high rate of ocular events, which were managed with dose changes; whether the trade is worthwhile depends on how a person weighs disease control against eye problems.",
    },
    {
      id: "mm-dreamm-8-survival-immature", kind: "undercutting", status: "residual",
      target: { claim: "mm-dreamm-8-pfs" }, basis: { result: "dreamm-8-pfs-hr" },
      statement: "The report says data on overall survival were immature, so the trial shows delayed progression and deeper responses but not that people live longer. The comparison is open label.",
    },
    {
      id: "mm-dreamm-8-ocular-burden", kind: "undermining", status: "residual",
      target: { claim: "mm-dreamm-8-response" }, basis: { result: "dreamm-8-ocular-discontinuation" },
      statement: "The deeper responses came with a high rate of ocular events and more grade 3 or higher adverse events; ocular events were the reason some people stopped belantamab mafodotin, and none stopped the comparator for that reason.",
    },
  ],
};

// ---------------------------------------------------------------------------------------------------------------------
// Urothelial: the Galsky definition of cisplatin-unfit metastatic urothelial carcinoma (PMIDs 21555688 and 21376284).
// The abstract that carries the criteria is the JCO review's; the Lancet Oncology consensus paper has no indexed abstract.
// ---------------------------------------------------------------------------------------------------------------------
const GALSKY_URL = "https://pubmed.ncbi.nlm.nih.gov/21555688/";
const GALSKY_LABEL = "Galsky et al., J Clin Oncol 2011, abstract";
const CISPLATIN_UNFIT: Situation = { ...uro, phase: ["metastatic-first-line"] };

const urothelialTreatment: SliceAddition = {
  cohorts: [],
  bindings: [],
  claims: [
    {
      id: "uro-galsky-cisplatin-unfit-definition", kind: "practice", situation: CISPLATIN_UNFIT, intervention: ["cisplatin"],
      statement: "The proposed uniform definition of a patient with metastatic urothelial carcinoma who is unfit for cisplatin is any one of: Eastern Cooperative Oncology Group performance status of 2, creatinine clearance below 60 mL/min, grade 2 or worse hearing loss, grade 2 or worse neuropathy, or New York Heart Association class III heart failure.",
      evidence: [{
        quote: {
          label: GALSKY_LABEL, url: GALSKY_URL, checkedOn: "2026-12-11",
          text: "A uniform definition of unfit is proposed on the basis of the results of a survey of genitourinary medical oncologists. According to this definition, unfit patients would meet at least one of the following criteria: Eastern Cooperative Oncology Group performance status of 2, creatinine clearance less than 60 mL/min, grade ≥ 2 hearing loss, grade ≥ 2 neuropathy, and/or New York Heart Association Class III heart failure.",
        },
        direction: "supports", inference: "guideline",
      }],
    },
  ],
  defeaters: [
    {
      id: "uro-galsky-definition-survey", kind: "undercutting", status: "residual",
      target: { claim: "uro-galsky-cisplatin-unfit-definition" },
      basis: { quote: {
        label: GALSKY_LABEL, url: GALSKY_URL, checkedOn: "2026-12-11",
        text: "Heterogeneous eligibility criteria have been used to define unfit patients in these studies. A uniform definition of unfit is proposed on the basis of the results of a survey of genitourinary medical oncologists.",
      } },
      statement: "The definition is a consensus drawn from a survey of specialists to make trials uniform. It is not a measurement of who is harmed by cisplatin, and the abstract does not give the survey's size or method. The companion consensus paper in Lancet Oncology has no indexed abstract and was not read.",
    },
  ],
};

export const ingestionBackfillWave9HemeGynae: Record<string, SliceAddition> = {
  "ovarian-maintenance": ovarianMaintenance,
  "melanoma-io": melanomaIo,
  "dlbcl-treatment": dlbclTreatment,
  "myeloma-treatment": myelomaTreatment,
  "urothelial-treatment": urothelialTreatment,
};
