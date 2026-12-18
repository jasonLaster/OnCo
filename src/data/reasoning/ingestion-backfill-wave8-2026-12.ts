import type { ClaimInput, Cohort, Defeater, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { brca, first, highCps } from "./metastatic-tnbc/situations";
import { MEL_ADVANCED_FIRST } from "./melanoma-io/situations";
import { cleo } from "./metastatic-her2/bindings";
import { firstClear } from "./metastatic-her2/situations";
import { arms as nsclcArms } from "./metastatic-nsclc/bindings";
import { EGFR_NON_SQUAMOUS } from "./metastatic-nsclc/situations";
import { MET, goodPS } from "./pancreatic-first/situations";

/**
 * What the second article-ingestion batch of 11 December 2026 added to the argument graph
 * (docs/INGESTION-WORKFLOW.md): the cohorts, typed bindings, claims and defeaters for the results in
 * src/data/paper-results-backfill-wave8-2026-12.json, and for results of the same papers that were given ids in place
 * in their older files. Each slice's own files are untouched; `src/data/reasoning/index.ts` appends these to the slice
 * named here, after the first batch's additions.
 *
 * Eight papers: IMpassion130, OlympiAD, EMBRACA and the KEYNOTE-355 Asia subgroup (metastatic triple-negative breast
 * cancer), CheckMate 067 (melanoma), CLEOPATRA (HER2-positive breast cancer), PRODIGE 4 (pancreatic cancer) and FLAURA
 * (EGFR-mutated lung cancer).
 */

type B = ResultBindingInput;
const bind = (population: Situation, endpoint: B["endpoint"], intervention: string[], comparator: string[], comparatorKind: B["comparatorKind"], extra: Partial<B> = {}) =>
  (...ids: string[]): B[] => ids.map(result => ({ result, population, endpoint, intervention, comparator, comparatorKind, ...extra }));
const advanced = (s: Situation): Situation => ({ ...s, clinicalStage: undefined });
const IMPRECISE = "The interval includes no difference. It cannot establish equivalence.";

/* ------------------------------------------------------------------------------------------------------------------ */
/* Metastatic triple-negative breast cancer: OlympiAD, EMBRACA, IMpassion130, KEYNOTE-355 Asia                         */
/* ------------------------------------------------------------------------------------------------------------------ */
const MIXED: Situation["receptorStatus"] = ["triple-negative", "hr-positive-her2-negative"];
const olympiadPop: Situation = { ...brca, receptorStatus: MIXED };
const embracaPop = advanced(olympiadPop);
const RECEPTORS = "The estimate includes hormone receptor-positive and triple-negative disease with inherited BRCA variants.";
const EMBRACA_STAGE = "EMBRACA included locally advanced as well as metastatic disease.";
const olaparib = ["olaparib"];
const talazoparib = ["talazoparib"];
const atezolizumab = ["atezolizumab"];
const pembrolizumab = ["pembrolizumab"];
const imp = advanced(first);
// IMpassion130 scored tumour-infiltrating immune cells: https://www.ema.europa.eu/en/documents/product-information/tecentriq-epar-product-information_en.pdf
const impPositive = { assay: "VENTANA PD-L1 SP142 (immune cells ≥1%)" };
// KEYNOTE-355 Asia, central testing: https://pmc.ncbi.nlm.nih.gov/articles/PMC11393332/
const kn355 = (population: Situation, endpoint: B["endpoint"]) =>
  bind(population, endpoint, pembrolizumab, [], "placebo", { assay: "PD-L1 IHC 22C3 pharmDx (CPS)" });
const IMP_STAGE = "IMpassion130 enrolled unresectable locally advanced as well as metastatic disease.";
const KN355_STAGE = "The trial included unresectable local disease as well as metastatic disease.";
const ASIA = "Patients enrolled in Hong Kong, Japan, Korea, Malaysia and Taiwan: a geographic subgroup of the global trial.";
const NO_ALPHA = "No alpha was assigned to the Asia analyses; the authors call the results descriptive only.";

const metastaticTnbc: SliceAddition = {
  cohorts: [
    { id: "impassion130-itt", description: "IMpassion130 (NCT02425891), intention-to-treat population: patients with untreated metastatic triple-negative breast cancer randomized 1:1 to atezolizumab plus nab-paclitaxel or placebo plus nab-paclitaxel, 451 in each group", trial: "impassion130" },
    { id: "impassion130-pdl1-positive", description: "IMpassion130 patients whose tumours were PD-L1-positive, a baseline stratification factor; contained in the intention-to-treat population", containedIn: "impassion130-itt", trial: "impassion130" },
    { id: "keynote-355-asia", description: "KEYNOTE-355 patients enrolled in Hong Kong, Japan, Korea, Malaysia and Taiwan: 113 pembrolizumab plus chemotherapy and 47 placebo plus chemotherapy", n: 160, containedIn: "mtnbc-keynote-355", trial: "keynote-355" },
    { id: "keynote-355-asia-cps1", description: "KEYNOTE-355 Asia patients with a PD-L1 combined positive score of 1 or more; it contains the score-of-10-or-more group", n: 117, containedIn: ["keynote-355-asia", "mtnbc-keynote-355-cps1"], trial: "keynote-355" },
    { id: "keynote-355-asia-cps10", description: "KEYNOTE-355 Asia patients with a PD-L1 combined positive score of 10 or more", n: 56, containedIn: ["keynote-355-asia-cps1", "mtnbc-keynote-355-cps10"], trial: "keynote-355" },
    { id: "keynote-355-asia-safety", description: "KEYNOTE-355 Asia patients who received study treatment: 113 pembrolizumab plus chemotherapy and 47 placebo plus chemotherapy", n: 160, containedIn: "keynote-355-asia", trial: "keynote-355" },
  ],
  bindings: [
    ...bind(olympiadPop, "progression-free-survival", olaparib, [], "active")("olympiad-pfs-median-2017"),
    ...bind(olympiadPop, "objective-response", olaparib, [], "active")("olympiad-orr-2017"),
    ...bind(olympiadPop, "adverse-event", olaparib, [], "active")("olympiad-grade3plus-ae-2017"),
    ...bind(olympiadPop, "treatment-discontinuation", olaparib, [], "active")("olympiad-toxicity-discontinuation-2017"),
    ...bind(embracaPop, "progression-free-survival", talazoparib, [], "active")("embraca-pfs-median-2018", "embraca-pfs-1y-2018", "embraca-pfs-subgroups-2018"),
    ...bind(embracaPop, "overall-survival", talazoparib, [], "active")("embraca-os-hr-interim-2018", "embraca-os-median-interim-2018"),
    ...bind(embracaPop, "objective-response", talazoparib, [], "active")("embraca-orr-2018", "embraca-orr-odds-ratio-2018"),
    ...bind(embracaPop, "adverse-event", talazoparib, [], "active")("embraca-grade3-4-hematologic-2018", "embraca-grade3-nonhematologic-2018"),
    ...bind(embracaPop, "treatment-discontinuation", talazoparib, [], "active")("embraca-ae-discontinuation-2018"),
    ...bind(embracaPop, "quality-of-life", talazoparib, [], "active")("embraca-qol-ghs-2018"),
    ...bind(imp, "progression-free-survival", atezolizumab, [], "placebo")("impassion130-pfs-hr-itt-2018", "impassion130-pfs-median-itt-2018"),
    ...bind(imp, "overall-survival", atezolizumab, [], "placebo")("impassion130-os-hr-itt-2018", "impassion130-os-median-itt-2018"),
    ...bind(imp, "treatment-discontinuation", atezolizumab, [], "placebo")("impassion130-discontinuation-2018"),
    ...bind(imp, "progression-free-survival", atezolizumab, [], "placebo", impPositive)("impassion130-pfs-hr-pdl1-2018", "impassion130-pfs-median-pdl1-2018"),
    ...bind(imp, "overall-survival", atezolizumab, [], "placebo", impPositive)("impassion130-os-hr-pdl1-2018", "impassion130-os-median-pdl1-2018"),
    // The geographic consistency statement covers both PFS and OS. Its single binding indexes
    // the first endpoint, as the graph does for the original two-endpoint text.
    ...kn355(advanced(highCps), "progression-free-survival")("kn355-asia-pfs-hr-cps10-2024", "kn355-asia-pfs-median-cps10-2024",
      "kn355-asia-pfs-6m-cps10-2024", "kn355-asia-pfs-events-cps10-2024", "kn355-asia-pdl1-benefit-claim-2024"),
    ...kn355(advanced(highCps), "overall-survival")("kn355-asia-os-hr-cps10-2024", "kn355-asia-os-median-cps10-2024", "kn355-asia-os-events-cps10-2024"),
    ...kn355(advanced(highCps), "objective-response")("kn355-asia-orr-cps10-2024"),
    ...kn355(imp, "progression-free-survival")("kn355-asia-pfs-hr-cps1-2024", "kn355-asia-pfs-median-cps1-2024"),
    ...kn355(imp, "overall-survival")("kn355-asia-os-hr-cps1-2024", "kn355-asia-os-median-cps1-2024"),
    ...kn355(imp, "objective-response")("kn355-asia-orr-cps1-2024"),
    ...bind(imp, "progression-free-survival", pembrolizumab, [], "placebo")("kn355-asia-pfs-hr-itt-2024"),
    ...bind(imp, "overall-survival", pembrolizumab, [], "placebo")("kn355-asia-os-hr-itt-2024"),
    ...bind(imp, "adverse-event", pembrolizumab, [], "placebo")("kn355-asia-grade3-4-trae-2024", "kn355-asia-immune-mediated-ae-2024"),
  ],
  claims: [
    {
      id: "mtnbc-olympiad-response", kind: "effect", situation: brca, intervention: olaparib, outcome: { endpoint: "objective-response" },
      statement: "In OlympiAD the response rate was 59.9% with olaparib and 28.8% with single-agent chemotherapy in the wider HER2-negative germline BRCA population.",
      evidence: [{ result: "olympiad-orr-2017", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS } }],
    },
    {
      id: "mtnbc-olympiad-harms", kind: "safety", situation: brca, intervention: olaparib, outcome: { endpoint: "adverse-event" },
      statement: "In OlympiAD, adverse events of grade 3 or higher occurred in 36.6% of patients given olaparib and 50.5% of those given chemotherapy, and treatment stopped for toxic effects in 4.9% and 7.7%.",
      evidence: [
        { result: "olympiad-grade3plus-ae-2017", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS } },
        { result: "olympiad-toxicity-discontinuation-2017", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS, endpoint: "This line reports stopping treatment for toxic effects; the claim's endpoint is adverse events." },
          overlapNote: "The same randomized patients, the share who stopped treatment because of toxic effects." },
      ],
    },
    {
      id: "mtnbc-embraca-response", kind: "effect", situation: brca, intervention: talazoparib, outcome: { endpoint: "objective-response" },
      statement: "In EMBRACA the investigator-assessed response rate was 62.6% with talazoparib and 27.2% with chemotherapy of the physician's choice (odds ratio 5.0, 95% CI 2.9 to 8.8).",
      evidence: [
        { result: "embraca-orr-2018", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE } },
        { result: "embraca-orr-odds-ratio-2018", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE },
          overlapNote: "The odds ratio behind the same response rates." },
      ],
    },
    {
      id: "mtnbc-embraca-harms", kind: "safety", situation: brca, intervention: talazoparib, outcome: { endpoint: "adverse-event" },
      statement: "In EMBRACA, grade 3 or 4 hematologic adverse events occurred in 55% given talazoparib and 38% given chemotherapy, grade 3 nonhematologic events in 32% and 38%, and adverse events led to discontinuation in 5.9% and 8.7%.",
      evidence: [
        { result: "embraca-grade3-4-hematologic-2018", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE } },
        { result: "embraca-grade3-nonhematologic-2018", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE },
          overlapNote: "The same randomized patients, the nonhematologic events." },
        { result: "embraca-ae-discontinuation-2018", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE, endpoint: "This line reports stopping treatment because of adverse events; the claim's endpoint is adverse events." },
          overlapNote: "The same randomized patients, the share who stopped treatment." },
      ],
    },
    {
      id: "mtnbc-embraca-os-interim", kind: "effect", situation: brca, intervention: talazoparib, outcome: { endpoint: "overall-survival" },
      statement: "At the time of the EMBRACA primary analysis the hazard ratio for death with talazoparib was 0.76 (95% CI 0.55 to 1.06; P = 0.105), from 163 deaths, so the interim data did not show a survival difference.",
      evidence: [
        { result: "embraca-os-hr-interim-2018", direction: "supports", inference: "randomized-comparison", applicability: {
          receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE, imprecise: IMPRECISE, immature: "An interim analysis the authors call immature.", superseded: "The final overall survival analysis replaces this estimate." } },
        { result: "embraca-os-median-interim-2018", direction: "supports", inference: "randomized-comparison", applicability: {
          receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE, immature: "The authors call the interim analysis immature. The final report gives longer follow-up." },
          overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "mtnbc-embraca-subgroups", kind: "effect", situation: brca, intervention: talazoparib, outcome: { endpoint: "progression-free-survival" },
      statement: "In EMBRACA the authors report that all clinically relevant subgroups had a reduction in the risk of progression with talazoparib, with prior platinum use the only subgroup whose interval upper bound exceeded 1.0; the report gives no test of interaction in its text.",
      evidence: [{ result: "embraca-pfs-subgroups-2018", direction: "supports", inference: "randomized-subgroup", applicability: {
        receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE, subgroup: "The subgroup estimates are in a figure; the text states only that they were consistent. The supplementary appendix describes the analyses." } }],
    },
    {
      id: "mtnbc-embraca-quality-of-life", kind: "effect", situation: brca, intervention: talazoparib, outcome: { endpoint: "quality-of-life" },
      statement: "In EMBRACA, the overall mean change in global health status and quality of life was 3.0 points with talazoparib against −5.4 with chemotherapy (P < 0.0001), an improvement against a deterioration, in an open-label trial.",
      evidence: [{ result: "embraca-qol-ghs-2018", direction: "supports", inference: "randomized-comparison", applicability: { receptorStatus: RECEPTORS, clinicalStage: EMBRACA_STAGE } }],
    },
    {
      id: "mtnbc-impassion130-pfs", kind: "effect", situation: first, intervention: atezolizumab, outcome: { endpoint: "progression-free-survival" },
      statement: "In IMpassion130, adding atezolizumab to nab-paclitaxel lengthened progression-free survival in the intention-to-treat population of untreated metastatic triple-negative breast cancer (median 7.2 versus 5.5 months; hazard ratio 0.80, 95% CI 0.69 to 0.92; P = 0.002).",
      evidence: [
        { result: "impassion130-pfs-hr-itt-2018", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: IMP_STAGE } },
        { result: "impassion130-pfs-median-itt-2018", direction: "supports", inference: "rate-description", applicability: { clinicalStage: IMP_STAGE }, overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "mtnbc-impassion130-os", kind: "effect", situation: first, intervention: atezolizumab, outcome: { endpoint: "overall-survival" },
      statement: "In IMpassion130 the intention-to-treat difference in overall survival was not statistically significant (median 21.3 versus 17.6 months; hazard ratio 0.84, 95% CI 0.69 to 1.02; P = 0.08).",
      evidence: [
        { result: "impassion130-os-hr-itt-2018", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: IMP_STAGE, imprecise: IMPRECISE } },
        { result: "impassion130-os-median-itt-2018", direction: "supports", inference: "rate-description", applicability: { clinicalStage: IMP_STAGE }, overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "mtnbc-impassion130-discontinuation", kind: "safety", situation: first, intervention: atezolizumab, outcome: { endpoint: "treatment-discontinuation" },
      statement: "In IMpassion130, adverse events led to discontinuation of any agent in 15.9% of patients given atezolizumab with nab-paclitaxel and 8.2% given placebo with nab-paclitaxel.",
      evidence: [{ result: "impassion130-discontinuation-2018", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: IMP_STAGE } }],
    },
    {
      id: "mtnbc-keynote-355-asia-pfs", kind: "effect", situation: first, intervention: pembrolizumab, outcome: { endpoint: "progression-free-survival" },
      statement: "Among KEYNOTE-355 patients enrolled in Asia, the progression-free survival hazard ratio for adding pembrolizumab to chemotherapy was 0.48 at a combined positive score of 10 or more, 0.58 at 1 or more and 0.66 in all patients, in a descriptive subgroup.",
      evidence: [
        { result: "kn355-asia-pfs-hr-cps10-2024", direction: "supports", inference: "randomized-subgroup", applicability: { clinicalStage: KN355_STAGE, subgroup: ASIA, analysis: NO_ALPHA } },
        { result: "kn355-asia-pfs-hr-cps1-2024", direction: "supports", inference: "randomized-subgroup", applicability: { clinicalStage: KN355_STAGE, subgroup: ASIA, analysis: NO_ALPHA },
          overlapNote: "Contains the score-of-10-or-more patients above; it adds those with scores of 1 to 9." },
        { result: "kn355-asia-pfs-hr-itt-2024", direction: "supports", inference: "randomized-subgroup", applicability: { clinicalStage: KN355_STAGE, subgroup: ASIA, analysis: NO_ALPHA },
          overlapNote: "Contains both groups above; it adds those with scores below 1." },
      ],
    },
    {
      id: "mtnbc-keynote-355-asia-os", kind: "effect", situation: first, intervention: pembrolizumab, outcome: { endpoint: "overall-survival" },
      statement: "Among KEYNOTE-355 patients enrolled in Asia, the overall survival hazard ratios for pembrolizumab were 0.54, 0.62 and 0.57 in the high-score, positive-score and all-patient populations, in a descriptive subgroup.",
      evidence: [
        { result: "kn355-asia-os-hr-cps10-2024", direction: "supports", inference: "randomized-subgroup", applicability: { clinicalStage: KN355_STAGE, imprecise: IMPRECISE, subgroup: ASIA, analysis: NO_ALPHA } },
        { result: "kn355-asia-os-hr-cps1-2024", direction: "supports", inference: "randomized-subgroup", applicability: { clinicalStage: KN355_STAGE, subgroup: ASIA, analysis: NO_ALPHA },
          overlapNote: "Contains the score-of-10-or-more patients above; it adds those with scores of 1 to 9." },
        { result: "kn355-asia-os-hr-itt-2024", direction: "supports", inference: "randomized-subgroup", applicability: { clinicalStage: KN355_STAGE, subgroup: ASIA, analysis: NO_ALPHA },
          overlapNote: "Contains both groups above; it adds those with scores below 1." },
      ],
    },
    {
      id: "mtnbc-keynote-355-asia-safety", kind: "safety", situation: first, intervention: pembrolizumab, outcome: { endpoint: "adverse-event" },
      statement: "Among KEYNOTE-355 patients enrolled in Asia, grade 3 or 4 treatment-related adverse events occurred in 77.9% given pembrolizumab with chemotherapy and 78.7% given placebo with chemotherapy.",
      evidence: [
        { result: "kn355-asia-grade3-4-trae-2024", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: KN355_STAGE, subgroup: ASIA } },
        { result: "kn355-asia-immune-mediated-ae-2024", direction: "supports", inference: "rate-description", applicability: { clinicalStage: KN355_STAGE, subgroup: ASIA },
          overlapNote: "The same patients, the immune-mediated subset of adverse events." },
      ],
    },
  ],
  defeaters: [
    {
      id: "mtnbc-embraca-os-interim-immature", kind: "undercutting", status: "residual",
      target: { claim: "mtnbc-embraca-os-interim" }, basis: { result: "embraca-os-hr-interim-2018" },
      statement: "The authors call the survival data immature at this analysis, and the interval includes no difference. The later, final analysis of the same trial replaced this estimate.",
    },
    {
      id: "mtnbc-embraca-subgroups-untested", kind: "undercutting", status: "residual",
      target: { claim: "mtnbc-embraca-subgroups" }, basis: { result: "embraca-pfs-subgroups-2018" },
      statement: "The report states consistency of benefit across subgroups without giving a test of interaction in the text; the one subgroup with an interval that includes no difference, prior platinum use, shows the subgroup estimates are imprecise.",
    },
    {
      id: "mtnbc-embraca-open-label", kind: "undercutting", status: "residual",
      target: { claim: "mtnbc-embraca-quality-of-life" }, basis: { result: "embraca-qol-ghs-2018" },
      statement: "The trial was open-label, so patients knew whether they were taking a tablet or chemotherapy, which can colour a self-reported score; the authors name the open-label design as a limitation.",
    },
    {
      id: "mtnbc-impassion130-os-hierarchy", kind: "undercutting", status: "residual",
      target: { claim: "mtnbc-impassion130-os" }, basis: { result: "impassion130-os-hr-itt-2018" },
      statement: "The abstract tests overall survival first in the whole population and in the PD-L1-positive group only if that test is significant. It was not, so the larger PD-L1-positive estimate has no formal test and should be read as exploratory.",
    },
    {
      id: "mtnbc-keynote-355-asia-descriptive", kind: "undercutting", status: "residual",
      target: { claim: "mtnbc-keynote-355-asia-pfs" }, basis: { result: "kn355-asia-pfs-hr-itt-2024" },
      statement: "No alpha was assigned to the Asia analyses and the trial was not powered for this subgroup, so the hazard ratios are descriptive. The three populations are nested, so they share patients and are not independent, and the authors ask for caution in reading them.",
    },
  ],
};


/* ------------------------------------------------------------------------------------------------------------------ */
/* Melanoma: CheckMate 067, the first report of progression-free survival                                              */
/* ------------------------------------------------------------------------------------------------------------------ */
const IPI_NIVO = ["ipilimumab", "nivolumab"];
const nivolumab = ["nivolumab"];
const ipilimumab = ["ipilimumab"];
const cm067: Situation = { cancer: "melanoma", clinicalStage: ["III", "IV"], melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"], phase: ["metastatic-first-line"] };
const CM067_PRIMARY = "Only ocular melanoma was excluded (registry NCT01844505), so mucosal melanoma was eligible.";
const CM067_FIRST = "The first analysis of progression-free survival; the study remained blinded for overall survival, which was reported later.";
const NOT_DESIGNED = "The study was not designed for a formal statistical comparison between nivolumab alone and nivolumab plus ipilimumab.";

const melanoma: SliceAddition = {
  cohorts: [
    { id: "checkmate-067-pdl1-positive", description: "CheckMate 067 patients whose tumours were PD-L1 positive (at least 5% of tumour cells stained), a stratification factor", containedIn: "checkmate-067-itt", trial: "checkmate-067" },
    { id: "checkmate-067-pdl1-negative", description: "CheckMate 067 patients whose tumours were PD-L1 negative or indeterminate, a stratification factor", containedIn: "checkmate-067-itt", trial: "checkmate-067" },
  ],
  bindings: [
    ...bind(cm067, "progression-free-survival", IPI_NIVO, ipilimumab, "active")("checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015", "checkmate-067-pfs-median-2015"),
    ...bind(cm067, "progression-free-survival", nivolumab, ipilimumab, "active")("checkmate-067-pfs-hr-nivo-vs-ipi-2015"),
    ...bind(cm067, "progression-free-survival", IPI_NIVO, nivolumab, "active")("checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015", "checkmate-067-pdl1-combination-benefit-2015"),
    ...bind(cm067, "objective-response", IPI_NIVO, ipilimumab, "active")("checkmate-067-orr-2015"),
    ...bind(cm067, "treatment-discontinuation", IPI_NIVO, nivolumab, "active")("checkmate-067-trae-discontinuation-2015"),
  ],
  claims: [
    {
      id: "mel-nivo-ipi-pfs-vs-ipi", kind: "effect", situation: MEL_ADVANCED_FIRST, intervention: IPI_NIVO, comparator: ipilimumab, outcome: { endpoint: "progression-free-survival" },
      statement: "In untreated unresectable stage III or IV melanoma, nivolumab plus ipilimumab lengthened progression-free survival against ipilimumab at CheckMate-067's first analysis (median 11.5 versus 2.9 months; hazard ratio 0.42, 99.5% CI 0.31 to 0.57).",
      evidence: [
        { result: "checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CM067_PRIMARY } },
        { result: "checkmate-067-pfs-median-2015", direction: "supports", inference: "rate-description", applicability: { melanomaPrimary: CM067_PRIMARY },
          overlapNote: "The medians behind the same hazard ratio, for all three groups." },
      ],
    },
    {
      id: "mel-nivo-pfs-vs-ipi", kind: "effect", situation: MEL_ADVANCED_FIRST, intervention: nivolumab, comparator: ipilimumab, outcome: { endpoint: "progression-free-survival" },
      statement: "In the same trial, nivolumab alone also lengthened progression-free survival against ipilimumab (hazard ratio 0.57, 99.5% CI 0.43 to 0.76).",
      evidence: [{ result: "checkmate-067-pfs-hr-nivo-vs-ipi-2015", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CM067_PRIMARY } }],
    },
    {
      id: "mel-nivo-ipi-pfs-vs-nivo", kind: "effect", situation: MEL_ADVANCED_FIRST, intervention: IPI_NIVO, comparator: nivolumab, outcome: { endpoint: "progression-free-survival" },
      statement: "Against nivolumab alone, nivolumab plus ipilimumab had a progression-free survival hazard ratio of 0.74 (95% CI 0.60 to 0.92) at the first analysis, a comparison the study was not designed to test; the authors suggest the benefit of the combination may be greatest in PD-L1-negative tumours.",
      evidence: [
        { result: "checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CM067_PRIMARY, analysis: NOT_DESIGNED } },
        { result: "checkmate-067-pdl1-combination-benefit-2015", direction: "supports", inference: "randomized-subgroup", applicability: {
          melanomaPrimary: CM067_PRIMARY },
          overlapNote: "The authors read the medians from a figure for the same patients, grouped by PD-L1 at randomisation. They reported no interaction test." },
      ],
    },
    {
      id: "mel-nivo-ipi-response", kind: "effect", situation: MEL_ADVANCED_FIRST, intervention: IPI_NIVO, comparator: ipilimumab, outcome: { endpoint: "objective-response" },
      statement: "Investigator-assessed objective response rates at CheckMate-067's first analysis were 57.6% with nivolumab plus ipilimumab, 43.7% with nivolumab and 19.0% with ipilimumab.",
      evidence: [{ result: "checkmate-067-orr-2015", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CM067_PRIMARY } }],
    },
    {
      id: "mel-nivo-ipi-discontinuation", kind: "safety", situation: MEL_ADVANCED_FIRST, intervention: IPI_NIVO, comparator: nivolumab, outcome: { endpoint: "treatment-discontinuation" },
      statement: "Treatment-related adverse events of any grade led to discontinuation in 36.4% given nivolumab plus ipilimumab, 7.7% given nivolumab and 14.8% given ipilimumab.",
      evidence: [{ result: "checkmate-067-trae-discontinuation-2015", direction: "supports", inference: "randomized-comparison", applicability: { melanomaPrimary: CM067_PRIMARY } }],
    },
  ],
  defeaters: [
  { id: "mel-nivo-ipi-pfs-vs-ipi-context-checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015", kind: "undercutting", status: "residual",
    target: { claim: "mel-nivo-ipi-pfs-vs-ipi", result: "checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015" }, basis: { result: "checkmate-067-pfs-hr-nivo-ipi-vs-ipi-2015" },
    statement: CM067_FIRST },
  { id: "mel-nivo-pfs-vs-ipi-context-checkmate-067-pfs-hr-nivo-vs-ipi-2015", kind: "undercutting", status: "residual",
    target: { claim: "mel-nivo-pfs-vs-ipi", result: "checkmate-067-pfs-hr-nivo-vs-ipi-2015" }, basis: { result: "checkmate-067-pfs-hr-nivo-vs-ipi-2015" },
    statement: CM067_FIRST },
  { id: "mel-nivo-ipi-pfs-vs-nivo-context-checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015", kind: "undercutting", status: "residual",
    target: { claim: "mel-nivo-ipi-pfs-vs-nivo", result: "checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015" }, basis: { result: "checkmate-067-pfs-hr-nivo-ipi-vs-nivo-2015" },
    statement: CM067_FIRST },
  { id: "mel-nivo-ipi-response-context-checkmate-067-orr-2015", kind: "undercutting", status: "residual",
    target: { claim: "mel-nivo-ipi-response", result: "checkmate-067-orr-2015" }, basis: { result: "checkmate-067-orr-2015" },
    statement: CM067_FIRST },
  { id: "mel-nivo-ipi-discontinuation-context-checkmate-067-trae-discontinuation-2015", kind: "undercutting", status: "residual",
    target: { claim: "mel-nivo-ipi-discontinuation", result: "checkmate-067-trae-discontinuation-2015" }, basis: { result: "checkmate-067-trae-discontinuation-2015" },
    statement: CM067_FIRST },
    {
      id: "mel-nivo-ipi-vs-nivo-pdl1-descriptive", kind: "undercutting", status: "residual",
      target: { claim: "mel-nivo-ipi-pfs-vs-nivo" }, basis: { result: "checkmate-067-pdl1-combination-benefit-2015" },
      statement: "The authors say the study was not designed to compare the combination with nivolumab alone, and the PD-L1 strata are compared by their medians, with no test that the effect differs between them. The suggestion that the combination helps most in PD-L1-negative tumours is a hypothesis; the authors add that the optimal assay and cut-off remain to be determined.",
    },
  ],
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* HER2-positive metastatic breast cancer: CLEOPATRA, the first report                                                  */
/* ------------------------------------------------------------------------------------------------------------------ */
const CLEO_FIRST = "The first report: the primary analysis of progression-free survival and a prespecified interim analysis of overall survival.";
const cleoBind = bind(firstClear, "progression-free-survival", cleo.intervention, cleo.comparator, "placebo");

const metastaticHer2: SliceAddition = {
  cohorts: [
    { id: "mher2-cleo-prior-trastuzumab", description: "CLEOPATRA patients who had received adjuvant or neoadjuvant chemotherapy with trastuzumab: 88 patients", n: 88, containedIn: "mher2-cleo", trial: "cleopatra" },
    { id: "mher2-cleo-prior-chemotherapy", description: "CLEOPATRA patients who had received adjuvant or neoadjuvant chemotherapy without trastuzumab: 288 patients", n: 288, containedIn: "mher2-cleo", trial: "cleopatra" },
    { id: "mher2-cleo-safety", description: "CLEOPATRA patients who received at least one dose of a study drug (the safety population)", containedIn: "mher2-cleo", trial: "cleopatra" },
  ],
  bindings: [
    ...cleoBind("cleopatra-pfs-median-2012", "cleopatra-pfs-hr-investigator-2012", "cleopatra-pfs-hr-prior-trastuzumab-2012", "cleopatra-pfs-hr-prior-chemotherapy-no-trastuzumab-2012", "cleopatra-pfs-subgroups-2012"),
    ...bind(firstClear, "overall-survival", cleo.intervention, cleo.comparator, "placebo")("cleopatra-os-hr-interim-2012"),
    ...bind(firstClear, "objective-response", cleo.intervention, cleo.comparator, "placebo")("cleopatra-orr-2012"),
    ...bind(firstClear, "cardiac-event", cleo.intervention, cleo.comparator, "placebo")("cleopatra-lvsd-grade3plus-2012", "cleopatra-lvsd-any-grade-2012"),
    ...bind(firstClear, "adverse-event", cleo.intervention, cleo.comparator, "placebo")("cleopatra-febrile-neutropenia-asia-2012", "cleopatra-ae-deaths-2012"),
  ],
  claims: [
    {
      id: "mher2-thp-pfs-subgroups", kind: "effect", situation: firstClear, ...cleo, outcome: { endpoint: "progression-free-survival", timeOrigin: "randomization" },
      statement: "In CLEOPATRA the authors report that the progression-free survival benefit of adding pertuzumab was seen across all predefined subgroups, including patients with prior adjuvant or neoadjuvant chemotherapy with trastuzumab (hazard ratio 0.62, 95% CI 0.35 to 1.07) and without it (0.60, 95% CI 0.43 to 0.83).",
      evidence: [
        { result: "cleopatra-pfs-subgroups-2012", direction: "supports", inference: "randomized-subgroup" },
        { result: "cleopatra-pfs-hr-prior-trastuzumab-2012", direction: "supports", inference: "randomized-subgroup", applicability: { imprecise: IMPRECISE, subgroup: "Patients with prior adjuvant or neoadjuvant trastuzumab: 88 of 808, a small stratum." },
          overlapNote: "A stated subgroup estimate within the same randomized patients; the interval includes no difference." },
        { result: "cleopatra-pfs-hr-prior-chemotherapy-no-trastuzumab-2012", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: "Patients with prior adjuvant or neoadjuvant chemotherapy without trastuzumab: 288 of 808." },
          overlapNote: "A second subgroup within the same randomized patients; the two do not overlap." },
      ],
    },
    {
      id: "mher2-thp-response", kind: "effect", situation: firstClear, ...cleo, outcome: { endpoint: "objective-response" },
      statement: "In CLEOPATRA the objective response rate was 80.2% with pertuzumab and 69.3% with placebo, a difference of 10.8 percentage points (95% CI 4.2 to 17.5), which the authors deem exploratory.",
      evidence: [{ result: "cleopatra-orr-2012", direction: "supports", inference: "randomized-comparison", applicability: { analysis: CLEO_FIRST + " The response test followed a fixed-sequence hierarchy after overall survival; overall survival did not cross its boundary, so the authors deem the response test exploratory." } }],
    },
    {
      id: "mher2-thp-cardiac-safety", kind: "safety", situation: firstClear, ...cleo, outcome: { endpoint: "cardiac-event" },
      statement: "In CLEOPATRA, left ventricular systolic dysfunction of grade 3 or higher occurred in 1.2% given pertuzumab and 2.8% given placebo, and of any grade in 4.4% and 8.3%.",
      evidence: [
        { result: "cleopatra-lvsd-grade3plus-2012", direction: "supports", inference: "randomized-comparison", applicability: {} },
        { result: "cleopatra-lvsd-any-grade-2012", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: "The same safety population, events of any grade." },
      ],
    },
    {
      id: "mher2-thp-harms", kind: "safety", situation: firstClear, ...cleo, outcome: { endpoint: "adverse-event" },
      statement: "In CLEOPATRA, grade 3 or higher febrile neutropenia among patients from Asia occurred in 26% given pertuzumab and 12% given placebo, and deaths from adverse events in 2.0% and 2.5%.",
      evidence: [
        { result: "cleopatra-febrile-neutropenia-asia-2012", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: "Patients enrolled in Asia only, a stratification region; in every other region the rate was 10% or less in both groups." } },
        { result: "cleopatra-ae-deaths-2012", direction: "supports", inference: "randomized-comparison", applicability: {}, overlapNote: "The whole safety population, deaths from any adverse event." },
      ],
    },
  ],
  defeaters: [
  { id: "mher2-thp-pfs-subgroups-context-cleopatra-pfs-subgroups-2012", kind: "undercutting", status: "residual",
    target: { claim: "mher2-thp-pfs-subgroups", result: "cleopatra-pfs-subgroups-2012" }, basis: { result: "cleopatra-pfs-subgroups-2012" },
    statement: "The per-subgroup estimates are in a figure; the text states only that the benefit was consistent." },
    {
      id: "mher2-thp-response-exploratory", kind: "undercutting", status: "residual",
      target: { claim: "mher2-thp-response" }, basis: { result: "cleopatra-orr-2012" },
      statement: "The response comparison sat below overall survival in a fixed testing order, and overall survival did not meet its interim boundary, so the P value for response is exploratory and was calculated on patients with measurable disease at baseline.",
    },
  ],
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Pancreatic cancer: PRODIGE 4 / ACCORD 11                                                                             */
/* ------------------------------------------------------------------------------------------------------------------ */
const p4Pop = goodPS(MET);
const folfirinox = ["folfirinox"];
const gemcitabine = ["gemcitabine"];

const pancreaticFirst: SliceAddition = {
  cohorts: [],
  bindings: [
    ...bind(p4Pop, "progression-free-survival", folfirinox, gemcitabine, "active")("prodige-4-pfs-hr-2011", "prodige-4-pfs-median-2011"),
    ...bind(p4Pop, "objective-response", folfirinox, gemcitabine, "active")("prodige-4-orr-2011"),
    ...bind(p4Pop, "quality-of-life", folfirinox, gemcitabine, "active")("prodige-4-qol-degradation-6m-2011", "prodige-4-qol-degradation-hr-2011"),
  ],
  claims: [
    {
      id: "panc-p4-pfs", kind: "effect", situation: p4Pop, intervention: folfirinox, comparator: gemcitabine, outcome: { endpoint: "progression-free-survival" },
      statement: "In the PRODIGE 4 trial, median progression-free survival was 6.4 months with FOLFIRINOX and 3.3 months with gemcitabine (hazard ratio for progression 0.47, 95% CI 0.37 to 0.59).",
      evidence: [
        { result: "prodige-4-pfs-hr-2011", direction: "supports", inference: "randomized-comparison", applicability: {} },
        { result: "prodige-4-pfs-median-2011", direction: "supports", inference: "rate-description", applicability: {}, overlapNote: "The medians behind the same hazard ratio." },
      ],
    },
    {
      id: "panc-p4-response", kind: "effect", situation: p4Pop, intervention: folfirinox, comparator: gemcitabine, outcome: { endpoint: "objective-response" },
      statement: "In the PRODIGE 4 trial the objective response rate was 31.6% with FOLFIRINOX and 9.4% with gemcitabine.",
      evidence: [{ result: "prodige-4-orr-2011", direction: "supports", inference: "randomized-comparison", applicability: {} }],
    },
    {
      id: "panc-p4-quality-of-life", kind: "effect", situation: p4Pop, intervention: folfirinox, comparator: gemcitabine, outcome: { endpoint: "quality-of-life" },
      statement: "At 6 months a definitive degradation of quality of life had occurred in 31% given FOLFIRINOX and 66% given gemcitabine (hazard ratio 0.47, 95% CI 0.30 to 0.70).",
      evidence: [
        { result: "prodige-4-qol-degradation-hr-2011", direction: "supports", inference: "randomized-comparison", applicability: {} },
        { result: "prodige-4-qol-degradation-6m-2011", direction: "supports", inference: "rate-description", applicability: {}, overlapNote: "The percentages behind the same hazard ratio." },
      ],
    },
  ],
  defeaters: [
    {
      id: "panc-p4-qol-open-label", kind: "undercutting", status: "residual",
      target: { claim: "panc-p4-quality-of-life" }, basis: { result: "prodige-4-qol-degradation-hr-2011" },
      statement: "Quality of life was self-reported by patients who knew which regimen they were receiving, and patients who stop treatment early may stop completing questionnaires, so the figure reads best as a statement that quality of life was not worse with FOLFIRINOX, not as a measure of how much better.",
    },
  ],
};

/* ------------------------------------------------------------------------------------------------------------------ */
/* Metastatic NSCLC: FLAURA, the first report                                                                           */
/* ------------------------------------------------------------------------------------------------------------------ */
const flauraPop: Situation = { ...EGFR_NON_SQUAMOUS, clinicalStage: ["III", "IV"] };
const flaura = nsclcArms.flaura;
const FLAURA_STAGE = "FLAURA also enrolled locally advanced disease unsuitable for curative surgery or radiation.";
const nsclcBind = (endpoint: B["endpoint"], ...ids: string[]): B[] => ids.map(result => ({ result, population: flauraPop, endpoint, ...flaura, comparatorKind: "active" as const }));

const metastaticNsclc: SliceAddition = {
  cohorts: [],
  bindings: [
    ...nsclcBind("progression-free-survival", "flaura-pfs-median-2018"),
    ...nsclcBind("objective-response", "flaura-orr-2018", "flaura-orr-odds-ratio-2018"),
    ...nsclcBind("overall-survival", "flaura-os-18m-2018"),
    ...nsclcBind("adverse-event", "flaura-grade3plus-ae-2018"),
  ],
  claims: [
    {
      id: "mnsclc-flaura-pfs-median", kind: "effect", situation: EGFR_NON_SQUAMOUS, intervention: flaura.intervention, comparator: flaura.comparator, regimen: flaura.regimen, outcome: { endpoint: "progression-free-survival" },
      statement: "In FLAURA, median progression-free survival by investigator assessment was 18.9 months with osimertinib and 10.2 months with gefitinib or erlotinib.",
      evidence: [{ result: "flaura-pfs-median-2018", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: FLAURA_STAGE } }],
    },
    {
      id: "mnsclc-flaura-response", kind: "effect", situation: EGFR_NON_SQUAMOUS, intervention: flaura.intervention, comparator: flaura.comparator, regimen: flaura.regimen, outcome: { endpoint: "objective-response" },
      statement: "In FLAURA the objective response rate was similar in the two groups, 80% with osimertinib and 76% with gefitinib or erlotinib (odds ratio 1.27, 95% CI 0.85 to 1.90).",
      evidence: [
        { result: "flaura-orr-odds-ratio-2018", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: FLAURA_STAGE, imprecise: IMPRECISE } },
        { result: "flaura-orr-2018", direction: "supports", inference: "rate-description", applicability: { clinicalStage: FLAURA_STAGE }, overlapNote: "The response rates behind the same odds ratio." },
      ],
    },
    {
      id: "mnsclc-flaura-os-early", kind: "effect", situation: EGFR_NON_SQUAMOUS, intervention: flaura.intervention, comparator: flaura.comparator, regimen: flaura.regimen, outcome: { endpoint: "overall-survival" },
      statement: "At FLAURA's first report, when overall survival data were 25% mature, 18-month survival was 83% with osimertinib and 71% with gefitinib or erlotinib.",
      evidence: [{ result: "flaura-os-18m-2018", direction: "supports", inference: "rate-description", applicability: { clinicalStage: FLAURA_STAGE, immature: "An interim analysis at 25% maturity that the abstract calls nonsignificant at that look. The final report gives longer follow-up." } }],
    },
    {
      id: "mnsclc-flaura-harms", kind: "safety", situation: EGFR_NON_SQUAMOUS, intervention: flaura.intervention, comparator: flaura.comparator, regimen: flaura.regimen, outcome: { endpoint: "adverse-event" },
      statement: "In FLAURA, adverse events of grade 3 or higher occurred in 34% of patients given osimertinib and 45% of those given gefitinib or erlotinib.",
      evidence: [{ result: "flaura-grade3plus-ae-2018", direction: "supports", inference: "randomized-comparison", applicability: { clinicalStage: FLAURA_STAGE } }],
    },
  ],
  defeaters: [
    {
      id: "mnsclc-flaura-os-early-immature", kind: "undercutting", status: "residual",
      target: { claim: "mnsclc-flaura-os-early" }, basis: { result: "flaura-os-18m-2018" },
      statement: "The survival rates come from an interim analysis at 25% maturity, and the abstract calls the accompanying hazard ratio nonsignificant at that look; the final analysis of the same trial replaced these figures.",
    },
  ],
};

export const ingestionBackfillWave8: Record<string, SliceAddition> = {
  "metastatic-tnbc": metastaticTnbc,
  "melanoma-io": melanoma,
  "metastatic-her2": metastaticHer2,
  "pancreatic-first": pancreaticFirst,
  "metastatic-nsclc": metastaticNsclc,
};
