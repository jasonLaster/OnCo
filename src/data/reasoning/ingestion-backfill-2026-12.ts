import type { ClaimInput, Cohort, Defeater, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { later, first } from "./metastatic-tnbc/situations";
import { STAGE_II_III_TNBC } from "./tnbc-residual/situations";

/**
 * What the article-ingestion pilot of 11 December 2026 added to the argument graph (docs/INGESTION-WORKFLOW.md): the
 * cohorts, typed bindings, claims and defeaters for the results in src/data/paper-results-backfill-2026-12.json and
 * for the legacy results of the same papers that were given ids in src/data/paper-results.json. Each slice's own files
 * are untouched; `src/data/reasoning/index.ts` appends these to the slice named here.
 */
export type SliceAddition = { claims: ClaimInput[]; defeaters: Defeater[]; bindings: ResultBindingInput[]; cohorts: Cohort[] };

const advanced = (s: Situation): Situation => ({ ...s, clinicalStage: undefined });
const TN_NEOADJUVANT: Situation = { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"] };
const sg = ["sacituzumab-govitecan"];
const pembro = ["pembrolizumab"];
const bind = (population: Situation, endpoint: ResultBindingInput["endpoint"], intervention: string[], comparatorKind: ResultBindingInput["comparatorKind"], extra: Partial<ResultBindingInput> = {}) =>
  (...ids: string[]): ResultBindingInput[] => ids.map(result => ({ result, population, endpoint, intervention, comparator: [], comparatorKind, ...extra }));

/* ASCENT, final analysis (PMID 38422473). Joins the metastatic TNBC slice beside the first report's results. */
const ascentPopulation = advanced(later);
const ascent = bind(ascentPopulation, "overall-survival", sg, "active");
const ASCENT_STAGE = { clinicalStage: "The shared binding omits stage. ASCENT measured relapsed or refractory metastatic disease; this analysis includes patients with brain metastases at baseline." };
const KN355 = { clinicalStage: "The trial included unresectable local disease as well as metastatic disease." };
const KN355_IMMATURE = { ...KN355, immature: "This progression analysis was at the second interim look; follow-up for overall survival was continuing." };
const POST_HOC = "The Trop-2 analyses were post hoc, not powered, and used archival tissue; the authors list the lack of a prespecified analysis as a limitation.";

const metastaticTnbc: SliceAddition = {
  cohorts: [
    { id: "ascent-final-itt", description: "ASCENT final analysis, intention-to-treat population: patients with relapsed or refractory metastatic triple-negative breast cancer with or without baseline brain metastases, sacituzumab govitecan (267) or physician's-choice chemotherapy (262). Contains the brain-metastasis-negative primary population.", n: 529, trial: "ascent", overlapsWith: ["ascent-brain-metastasis-negative"] },
    { id: "ascent-final-trop2-evaluable", description: "ASCENT patients with known Trop-2 expression: 168 sacituzumab govitecan and 150 chemotherapy, about 60% of the intention-to-treat population", containedIn: "ascent-final-itt", trial: "ascent" },
    { id: "ascent-final-her2-evaluable", description: "ASCENT patients with a HER2 immunohistochemistry result: 211 sacituzumab govitecan and 204 chemotherapy", containedIn: "ascent-final-itt", trial: "ascent" },
    { id: "ascent-final-safety", description: "ASCENT patients who received at least one dose (safety population): 258 sacituzumab govitecan and 224 chemotherapy", n: 482, containedIn: "ascent-final-itt", trial: "ascent" },
    { id: "mtnbc-keynote-355-cps1", description: "KEYNOTE-355 prespecified PD-L1 combined positive score of 1 or more; it contains the CPS of 10 or more population", trial: "keynote-355", containedIn: "mtnbc-keynote-355", overlapsWith: ["mtnbc-keynote-355-cps10"] },
  ],
  bindings: [
    ...bind(ascentPopulation, "progression-free-survival", sg, "active")("ascent-final-pfs-hr-itt", "ascent-final-pfs-median-itt", "ascent-final-pfs-trop2-interaction", "ascent-final-pfs-her2-subgroups"),
    ...ascent("ascent-final-os-hr-itt", "ascent-final-os-median-itt", "ascent-final-os-trop2-interaction", "ascent-final-os-her2-subgroups"),
    ...bind(ascentPopulation, "treatment-discontinuation", sg, "active")("ascent-final-discontinuation"),
    ...bind(ascentPopulation, "adverse-event", sg, "active")("ascent-final-grade3-neutropenia-sg", "ascent-final-grade3-diarrhea-sg", "ascent-final-grade3-leukopenia-sg"),
    // KEYNOTE-355 central testing: https://pmc.ncbi.nlm.nih.gov/articles/PMC11393332/
    ...bind(advanced(first), "progression-free-survival", pembro, "placebo", { assay: "PD-L1 IHC 22C3 pharmDx (CPS)" })(
      "mtnbc-keynote-355-pfs-median-cps10", "mtnbc-keynote-355-pfs-median-cps1", "mtnbc-keynote-355-pfs-hr-cps1"),
    ...bind(advanced(first), "progression-free-survival", pembro, "placebo")("mtnbc-keynote-355-pfs-hr-itt", "mtnbc-keynote-355-pdl1-enrichment"),
    ...bind(advanced(first), "adverse-event", pembro, "placebo")("mtnbc-keynote-355-grade3-5-trae"),
  ],
  claims: [
    {
      id: "mtnbc-ascent-final-os", kind: "effect", situation: later, intervention: sg, outcome: { endpoint: "overall-survival" },
      statement: "In the final ASCENT analysis, which included patients with brain metastases, sacituzumab govitecan improved overall survival versus single-agent chemotherapy (median 11.8 versus 6.9 months; hazard ratio 0.51).",
      evidence: [
        { result: "ascent-final-os-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: { ...ASCENT_STAGE } },
        { result: "ascent-final-os-median-itt", direction: "supports", inference: "rate-description", applicability: { ...ASCENT_STAGE },
          overlapNote: "The medians behind the same hazard ratio; cited for the absolute difference in months." },
      ],
    },
    {
      id: "mtnbc-ascent-final-pfs", kind: "effect", situation: later, intervention: sg, outcome: { endpoint: "progression-free-survival" },
      statement: "In the final ASCENT analysis, sacituzumab govitecan prolonged progression-free survival versus single-agent chemotherapy (median 4.8 versus 1.7 months; hazard ratio 0.41).",
      evidence: [
        { result: "ascent-final-pfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: { ...ASCENT_STAGE } },
        { result: "ascent-final-pfs-median-itt", direction: "supports", inference: "rate-description", applicability: { ...ASCENT_STAGE },
          overlapNote: "The medians behind the same hazard ratio; cited for the absolute difference in months." },
      ],
    },
    {
      id: "mtnbc-ascent-final-trop2", kind: "effect", situation: later, intervention: sg, outcome: { endpoint: "overall-survival" },
      statement: "In post hoc analyses of ASCENT, the test for interaction between sacituzumab govitecan and Trop-2 H-score quartile on overall survival gave P = 0.054, so the trial does not show that the Trop-2 level selects who benefits.",
      evidence: [
        { result: "ascent-final-os-trop2-interaction", direction: "supports", inference: "randomized-subgroup", applicability: { ...ASCENT_STAGE, subgroup: POST_HOC, analysis: POST_HOC } },
        { result: "ascent-final-pfs-trop2-interaction", direction: "supports", inference: "randomized-subgroup", applicability: { ...ASCENT_STAGE, subgroup: POST_HOC, analysis: POST_HOC, endpoint: "This line reports progression-free survival; the claim is about overall survival." },
          overlapNote: "Reports no significant interaction on progression-free survival, in the same Trop-2-evaluable patients." },
      ],
    },
    {
      id: "mtnbc-ascent-final-safety", kind: "safety", situation: later, intervention: sg, outcome: { endpoint: "adverse-event" },
      statement: "In ASCENT, grade 3 or higher neutropenia occurred in 52% of patients given sacituzumab govitecan, diarrhea in 12% and leukopenia in 11%.",
      evidence: ["neutropenia", "diarrhea", "leukopenia"].map(t => ({
        result: `ascent-final-grade3-${t}-sg`, direction: "supports" as const, inference: "rate-description" as const, applicability: { ...ASCENT_STAGE },
        ...(t === "neutropenia" ? {} : { overlapNote: "The same sacituzumab govitecan patients, a different adverse event." }),
      })),
    },
    {
      id: "mtnbc-keynote-355-enrichment", kind: "effect", situation: first, intervention: pembro, outcome: { endpoint: "progression-free-survival" },
      statement: "In KEYNOTE-355 the progression-free survival hazard ratio for adding pembrolizumab to chemotherapy was 0.65 at a combined positive score of 10 or more, 0.74 at 1 or more and 0.82 in all patients, and the report says the effect increased with PD-L1 enrichment.",
      evidence: [
        { result: "mtnbc-keynote-355-pfs", direction: "supports", inference: "randomized-subgroup", applicability: { ...KN355_IMMATURE } },
        { result: "mtnbc-keynote-355-pfs-hr-cps1", direction: "supports", inference: "randomized-subgroup", applicability: { ...KN355_IMMATURE }, overlapNote: "Contains the CPS of 10 or more patients above; it adds the group with scores of 1 to 9." },
        { result: "mtnbc-keynote-355-pfs-hr-itt", direction: "supports", inference: "randomized-comparison", applicability: { ...KN355_IMMATURE }, overlapNote: "Contains both groups above; it adds the score-below-1 group." },
        { result: "mtnbc-keynote-355-pdl1-enrichment", direction: "supports", inference: "randomized-subgroup", applicability: { ...KN355_IMMATURE }, overlapNote: "The report's own statement of the trend across the three hazard ratios." },
      ],
    },
    {
      id: "mtnbc-keynote-355-safety", kind: "safety", situation: first, intervention: pembro, outcome: { endpoint: "adverse-event" },
      statement: "In KEYNOTE-355, grade 3-5 treatment-related adverse events occurred in 68% of patients given pembrolizumab with chemotherapy and 67% given placebo with chemotherapy.",
      evidence: [{ result: "mtnbc-keynote-355-grade3-5-trae", direction: "supports", inference: "randomized-comparison", applicability: { ...KN355 } }],
    },
  ],
  defeaters: [
    {
      id: "mtnbc-ascent-final-trop2-post-hoc", kind: "undercutting", status: "residual",
      target: { claim: "mtnbc-ascent-final-trop2" }, basis: { result: "ascent-final-os-trop2-interaction" },
      statement: "The Trop-2 analyses were post hoc and not powered, tissue was archival, and Trop-2 staining was available for only a subset of patients. A P value just above the usual threshold from such an analysis neither shows nor rules out a difference in benefit by Trop-2 level.",
    },
    {
      id: "mtnbc-keynote-355-enrichment-untested", kind: "undercutting", status: "residual",
      target: { claim: "mtnbc-keynote-355-enrichment" }, basis: { result: "mtnbc-keynote-355-pdl1-enrichment" },
      statement: "The three populations are nested, so their hazard ratios share patients and are not independent. The report gives no test of interaction between pembrolizumab and PD-L1 score; the trend is read from the three estimates.",
    },
  ],
};

/* KEYNOTE-522 Asia subgroup (PMID 37966841). Joins the TNBC residual-disease slice, which holds KEYNOTE-522. */
const asiaPopulation: Situation = { ...STAGE_II_III_TNBC };
const kn = bind(asiaPopulation, "event-free-survival", pembro, "placebo");
const ASIA = "Patients enrolled in Korea, Japan, Taiwan and Singapore: a geographic subgroup of the global trial.";
const INTERIM = "Interim analysis 4, with a median follow-up of about 40 months; median event-free survival was not reached in either group.";

// Residual burden is measured after treatment across the global trial. These
// estimates limit extrapolation and do not test for a geographic interaction.
const residualBurden = {
  "post-randomization": "Follow-up began at randomisation, before surgery. Treatment itself can change which group a patient enters.",
  analysis: "This was a prespecified exploratory analysis of the global trial without alpha control.",
};
const tnbcResidual: SliceAddition = {
  cohorts: [
    { id: "keynote-522-asia", description: "KEYNOTE-522 patients enrolled in East and Southeast Asia: 136 pembrolizumab plus chemotherapy and 80 placebo plus chemotherapy, in Korea, Japan, Taiwan and Singapore", n: 216, containedIn: "keynote-522-itt", trial: "keynote-522" },
    { id: "keynote-522-asia-pcr-analysis", description: "KEYNOTE-522 Asia patients in the first interim analysis of pathologic complete response: 75 pembrolizumab plus chemotherapy and 50 placebo plus chemotherapy", containedIn: ["keynote-522-asia", "keynote-522-first-602"], trial: "keynote-522" },
    { id: "keynote-522-asia-safety", description: "KEYNOTE-522 Asia patients who received study treatment: 136 pembrolizumab plus chemotherapy and 79 placebo plus chemotherapy", containedIn: "keynote-522-asia", trial: "keynote-522" },
    { id: "ispy2-pembrolizumab", description: "I-SPY2 ERBB2-negative patients randomized to pembrolizumab or the standard-chemotherapy control, final analysis: 250 women, 69 given pembrolizumab with chemotherapy (40 hormone receptor-positive, 29 triple-negative) and 181 control", n: 250, containedIn: "ispy2-trial", trial: "i-spy-2" },
    { id: "ispy2-pembrolizumab-hr-positive", description: "I-SPY2 pembrolizumab analysis, hormone receptor-positive and ERBB2-negative signature", containedIn: "ispy2-pembrolizumab", trial: "i-spy-2" },
    { id: "ispy2-pembrolizumab-tnbc", description: "I-SPY2 pembrolizumab analysis, triple-negative signature", containedIn: "ispy2-pembrolizumab", trial: "i-spy-2" },
    { id: "geparsixto-tnbc", description: "GeparSixto patients with triple-negative breast cancer, randomized to paclitaxel with liposomal doxorubicin with or without carboplatin (315 in the survival and homologous recombination deficiency analyses)", n: 315, trial: "geparsixto" },
    { id: "geparsixto-tnbc-hrd-evaluable", description: "GeparSixto triple-negative patients whose homologous recombination deficiency status was measured in tumour samples", n: 193, containedIn: "geparsixto-tnbc", trial: "geparsixto" },
  ],
  bindings: [
    ...bind(asiaPopulation, "pathologic-complete-response", pembro, "placebo")("kn522-asia-pcr", "kn522-asia-pcr-pdl1-consistency"),
    // KEYNOTE-522 Asia methods: https://pmc.ncbi.nlm.nih.gov/articles/PMC10652156/
    ...bind(asiaPopulation, "pathologic-complete-response", pembro, "placebo", { assay: "PD-L1 IHC 22C3 pharmDx (CPS)" })(
      "kn522-asia-pcr-pdl1-positive", "kn522-asia-pcr-pdl1-negative"),
    ...kn("kn522-asia-efs-hr", "kn522-asia-efs-events", "kn522-asia-efs-36m", "kn522-asia-efs-hr-2026", "kn522-asia-efs-60m-2026"),
    ...bind(asiaPopulation, "overall-survival", pembro, "placebo")("kn522-asia-os-hr", "kn522-asia-os-36m", "kn522-asia-os-hr-2026", "kn522-asia-os-60m-2026"),
    ...bind(asiaPopulation, "adverse-event", pembro, "placebo")("kn522-asia-grade3-4-trae", "kn522-asia-immune-mediated-grade3-4"),
    ...bind(asiaPopulation, "treatment-discontinuation", pembro, "placebo")("kn522-asia-trae-discontinuation"),
    ...bind(TN_NEOADJUVANT, "pathologic-complete-response", pembro, "active", { regimen: "pembrolizumab-added-to-taxane-and-anthracycline-chemotherapy" })("ispy2-pembro-pcr-triple-negative"),
    ...bind({ ...TN_NEOADJUVANT, pathologicResponse: ["pcr"] }, "event-free-survival", pembro, "none")("ispy2-pembro-efs-3y-pcr"),
    ...bind(TN_NEOADJUVANT, "adverse-event", pembro, "none")("ispy2-pembro-safety-thyroid", "ispy2-pembro-safety-adrenal-insufficiency"),
    ...bind(TN_NEOADJUVANT, "disease-free-survival", ["carboplatin"], "active", { regimen: "carboplatin-added-to-paclitaxel-and-liposomal-doxorubicin" })("geparsixto-dfs-hr-tnbc"),
    ...bind(TN_NEOADJUVANT, "overall-survival", ["carboplatin"], "active", { regimen: "carboplatin-added-to-paclitaxel-and-liposomal-doxorubicin" })("geparsixto-os-tnbc"),
    ...bind(TN_NEOADJUVANT, "pathologic-complete-response", ["carboplatin"], "active", { regimen: "carboplatin-added-to-paclitaxel-and-liposomal-doxorubicin" })(
      "geparsixto-hrd-carboplatin-pcr-interaction", "geparsixto-pcr-carboplatin-hrd", "geparsixto-pcr-carboplatin-hrd-nondeficient"),
    ...bind(TN_NEOADJUVANT, "disease-free-survival", ["carboplatin"], "active", { regimen: "carboplatin-added-to-paclitaxel-and-liposomal-doxorubicin" })("geparsixto-dfs-hr-hrd", "geparsixto-dfs-hr-hrd-nondeficient"),
  ],
  claims: [
    {
      id: "pembrolizumab-asia-pcr", kind: "effect", situation: STAGE_II_III_TNBC, intervention: pembro, outcome: { endpoint: "pathologic-complete-response" },
      statement: "Among KEYNOTE-522 patients enrolled in Asia, pathologic complete response was 58.7% with pembrolizumab plus chemotherapy and 40.0% with placebo plus chemotherapy, a difference of 18.7 percentage points (95% CI 0.7 to 35.4).",
      evidence: [{ result: "kn522-asia-pcr", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: ASIA, immature: "Pathologic complete response was assessed at the first interim analysis, in the first 602 patients; 125 of the Asia patients were in it." } }],
    },
    {
      id: "pembrolizumab-asia-pcr-pdl1", kind: "effect", situation: STAGE_II_III_TNBC, intervention: pembro, outcome: { endpoint: "pathologic-complete-response" },
      statement: "In the Asia subgroup of KEYNOTE-522 the authors report a benefit on pathologic complete response regardless of PD-L1 status, stating it without a test of interaction.",
      evidence: [{ result: "kn522-asia-pcr-pdl1-consistency", direction: "supports", inference: "randomized-subgroup", applicability: {} }],
    },
    {
      id: "pembrolizumab-asia-efs", kind: "effect", situation: STAGE_II_III_TNBC, intervention: pembro, outcome: { endpoint: "event-free-survival" },
      statement: "Among KEYNOTE-522 patients enrolled in Asia (updated analysis), event-free survival favoured pembrolizumab (hazard ratio 0.43, 95% CI 0.23 to 0.81; 60-month rate 87.4% versus 72.1%), consistent with the earlier interim cut (hazard ratio 0.35; 36-month rate 91.2% versus 77.2%), in a descriptive regional subgroup.",
      evidence: [
        { result: "kn522-asia-efs-hr-2026", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: ASIA } },
        { result: "kn522-asia-efs-60m-2026", direction: "supports", inference: "rate-description", applicability: { subgroup: ASIA },
          overlapNote: "The 60-month landmark rates behind the updated hazard ratio." },
        { result: "kn522-asia-efs-hr", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: ASIA, immature: INTERIM, superseded: "Earlier interim cut superseded by the March 2024 updated Asia analysis." },
          overlapNote: "Earlier interim analysis of the same 216 Asia participants." },
        { result: "kn522-asia-efs-36m", direction: "supports", inference: "rate-description", applicability: { subgroup: ASIA, immature: INTERIM, superseded: "Earlier 36-month landmark rate superseded by the 60-month updated Asia analysis." },
          overlapNote: "The 36-month landmark rates behind the earlier interim hazard ratio." },
        ...["keynote-522-efs-hr-rcb0", "keynote-522-efs-hr-rcb1", "keynote-522-efs-hr-rcb3"].map(result => ({
          result, direction: "disputes" as const, inference: "randomized-subgroup" as const, applicability: residualBurden,
          overlapNote: "The global trial includes the Asian sites. Each interval includes no difference. None estimates the effect in Asia separately.",
        })),
      ],
    },
    {
      id: "pembrolizumab-asia-os", kind: "effect", situation: STAGE_II_III_TNBC, intervention: pembro, outcome: { endpoint: "overall-survival" },
      statement: "In the updated Asia subgroup analysis of KEYNOTE-522, the overall survival hazard ratio for pembrolizumab was 0.41 (95% CI 0.19 to 0.86; 60-month overall survival 91.9% versus 81.1%), from 12 deaths of 136 patients against 16 of 80 (superseding the earlier interim hazard ratio of 0.24 from 6 against 14 deaths).",
      evidence: [
        { result: "kn522-asia-os-hr-2026", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: ASIA } },
        { result: "kn522-asia-os-60m-2026", direction: "supports", inference: "rate-description", applicability: { subgroup: ASIA },
          overlapNote: "The 60-month overall survival rates behind the updated hazard ratio." },
        { result: "kn522-asia-os-hr", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: ASIA, immature: INTERIM, superseded: "Earlier interim cut superseded by the March 2024 updated Asia analysis (HR 0.41, 12/136 vs 16/80 deaths)." },
          overlapNote: "Earlier interim analysis of the same 216 Asia participants." },
      ],
    },
    {
      id: "pembrolizumab-asia-safety", kind: "safety", situation: STAGE_II_III_TNBC, intervention: pembro, outcome: { endpoint: "adverse-event" },
      statement: "In the Asia subgroup of KEYNOTE-522, grade 3 or 4 treatment-related adverse events occurred in 80.1% given pembrolizumab with chemotherapy and 81.0% given placebo with chemotherapy, and grade 3 or 4 immune-mediated events and infusion reactions in 12.5% against 1.3%.",
      evidence: [
        { result: "kn522-asia-grade3-4-trae", direction: "supports", inference: "randomized-comparison", applicability: {} },
        { result: "kn522-asia-immune-mediated-grade3-4", direction: "supports", inference: "randomized-comparison", applicability: {},
          overlapNote: "The same patients, the immune-mediated subset of adverse events." },
      ],
    },
    {
      id: "ispy2-pembrolizumab-pcr-tnbc", kind: "effect", situation: TN_NEOADJUVANT, intervention: pembro, comparator: [], outcome: { endpoint: "pathologic-complete-response" },
      statement: "In the triple-negative signature of the I-SPY2 pembrolizumab arm, the estimated pathologic complete response rate was 60% with pembrolizumab plus neoadjuvant chemotherapy and 22% with chemotherapy alone, a Bayesian estimate from an adaptively randomized phase 2 trial.",
      evidence: [{ result: "ispy2-pembro-pcr-triple-negative", direction: "supports", inference: "randomized-comparison", applicability: {} }],
    },
    {
      id: "ispy2-pembrolizumab-efs-after-pcr", kind: "prognosis", situation: { ...TN_NEOADJUVANT, pathologicResponse: ["pcr"] }, intervention: pembro, outcome: { endpoint: "event-free-survival" },
      statement: "In I-SPY2, women with a pathologic complete response after pembrolizumab plus chemotherapy had an event-free survival rate of 93% at 3 years, with a median follow-up of 2.8 years.",
      evidence: [{ result: "ispy2-pembro-efs-3y-pcr", direction: "supports", inference: "prognostic-association", applicability: { subgroup: "Women who reached pathologic complete response: a group defined after treatment, not by randomization." } }],
    },
    {
      id: "ispy2-pembrolizumab-endocrine-events", kind: "safety", situation: TN_NEOADJUVANT, intervention: pembro, outcome: { endpoint: "adverse-event" },
      statement: "In I-SPY2, immune-related endocrinopathies in women given pembrolizumab with chemotherapy included thyroid abnormalities (13.0%) and adrenal insufficiency (8.7%).",
      evidence: ["thyroid", "adrenal-insufficiency"].map((t, i) => ({
        result: `ispy2-pembro-safety-${t}`, direction: "supports" as const, inference: "rate-description" as const, applicability: {},
        ...(i ? { overlapNote: "The same pembrolizumab patients, a different endocrine event." } : {}),
      })),
    },
    {
      id: "geparsixto-carboplatin-dfs", kind: "effect", situation: TN_NEOADJUVANT, intervention: ["carboplatin"], outcome: { endpoint: "disease-free-survival" },
      regimen: "carboplatin-added-to-paclitaxel-and-liposomal-doxorubicin",
      statement: "In GeparSixto, adding carboplatin to neoadjuvant paclitaxel plus liposomal doxorubicin improved disease-free survival in triple-negative breast cancer (hazard ratio 0.56, 95% CI 0.34 to 0.93).",
      evidence: [
        { result: "geparsixto-dfs-hr-tnbc", direction: "supports", inference: "randomized-comparison", applicability: {} },
        ...["geparsixto-dfs-hr-hrd", "geparsixto-dfs-hr-hrd-nondeficient"].map(result => ({
          result, direction: "disputes" as const, inference: "randomized-subgroup" as const,
          applicability: {
            subgroup: "Only patients whose tumours could be tested for DNA repair deficiency contributed to this analysis.",
          },
          overlapNote: "These two groups divide the tested patients from the same trial by tumour DNA repair status. Both intervals include no difference.",
        })),
      ],
    },
    {
      id: "geparsixto-carboplatin-os", kind: "effect", situation: TN_NEOADJUVANT, intervention: ["carboplatin"], outcome: { endpoint: "overall-survival" },
      regimen: "carboplatin-added-to-paclitaxel-and-liposomal-doxorubicin",
      statement: "In GeparSixto, the improvement in overall survival with carboplatin in triple-negative breast cancer was not statistically significant.",
      evidence: [{ result: "geparsixto-os-tnbc", direction: "supports", inference: "randomized-comparison", applicability: {} }],
    },
    {
      id: "geparsixto-hrd-carboplatin", kind: "effect", situation: TN_NEOADJUVANT, intervention: ["carboplatin"], outcome: { endpoint: "pathologic-complete-response" },
      regimen: "carboplatin-added-to-paclitaxel-and-liposomal-doxorubicin",
      statement: "In GeparSixto, the carboplatin benefit on pathologic complete response did not differ significantly by homologous recombination deficiency status (test for interaction P = 0.327), so deficiency did not predict who benefited.",
      evidence: [{ result: "geparsixto-hrd-carboplatin-pcr-interaction", direction: "supports", inference: "randomized-subgroup", applicability: { subgroup: "Patients whose homologous recombination deficiency status was measured: 193 of 315.", analysis: "An exploratory analysis; the trial was not designed to test this interaction." } }],
    },
  ],
  defeaters: [
    {
      id: "pembrolizumab-asia-no-alpha", kind: "undercutting", status: "residual",
      target: { claim: "pembrolizumab-asia-efs" }, basis: { result: "kn522-asia-efs-hr-2026" },
      statement: "The trial was powered for the global population and no alpha was assigned to the Asia subgroup, so its hazard ratio is descriptive and rests on 40 total event-free survival events across 216 participants.",
    },
    {
      id: "pembrolizumab-asia-os-small-subgroup", kind: "undercutting", status: "residual",
      target: { claim: "pembrolizumab-asia-os" }, basis: { result: "kn522-asia-os-hr-2026" },
      statement: "The Asia subgroup of KEYNOTE-522 was not powered for overall survival and had no assigned alpha; the updated estimate rests on 28 total deaths (12 of 136 vs 16 of 80), shifting from the earlier interim HR of 0.24 (20 deaths) to 0.41.",
    },
    {
      id: "pembrolizumab-asia-pdl1-untested", kind: "undercutting", status: "residual",
      target: { claim: "pembrolizumab-asia-pcr-pdl1" }, basis: { result: "kn522-asia-pcr-pdl1-consistency" },
      statement: "The report states a benefit regardless of PD-L1 status from per-stratum estimates and gives no test that the strata differ. The PD-L1-negative group had only 18 and 14 patients, and its interval for the difference spans zero.",
    },
    {
      id: "ispy2-pembrolizumab-small-adaptive", kind: "undercutting", status: "residual",
      target: { claim: "ispy2-pembrolizumab-pcr-tnbc" }, basis: { result: "ispy2-pembro-pcr-triple-negative" },
      statement: "The figures are model estimates from a small adaptively randomized phase 2 platform trial. They show that pembrolizumab was likely to succeed in a phase 3 trial, which KEYNOTE-522 later tested; they do not measure its size of effect.",
    },
    {
      id: "geparsixto-hrd-exploratory", kind: "undercutting", status: "residual",
      target: { claim: "geparsixto-hrd-carboplatin" }, basis: { result: "geparsixto-hrd-carboplatin-pcr-interaction" },
      statement: "Homologous recombination deficiency was an exploratory analysis measured in 193 of 315 triple-negative patients, so the test of interaction is underpowered and a P value of 0.327 does not show that deficiency is irrelevant to carboplatin benefit.",
    },
  ],
};

export const ingestionBackfill: Record<string, SliceAddition> = {
  "metastatic-tnbc": metastaticTnbc,
  "tnbc-residual": tnbcResidual,
};
