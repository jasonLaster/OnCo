import type { ClaimInput, Defeater, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import { mri } from "./breast-survivorship/bindings";
import { positive } from "./breast-survivorship/situations";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { RESIDUAL_AFTER_IO, RESIDUAL_WITHOUT_IO, STAGE_II_III_TNBC } from "./tnbc-residual/situations";

type Evidence = NonNullable<ClaimInput["evidence"]>[number];

const tnbc: SliceAddition = { claims: [], defeaters: [], bindings: [], cohorts: [] };
const radiotherapy: SliceAddition = { claims: [], defeaters: [], bindings: [], cohorts: [] };
const survivorship: SliceAddition = { claims: [], defeaters: [], bindings: [], cohorts: [] };

export const wave10hBreastBackfill: Record<string, SliceAddition> = {
  "tnbc-residual": tnbc,
  "breast-radiotherapy": radiotherapy,
  "breast-survivorship": survivorship,
};

function supports(result: string, inference: Evidence["inference"], applicability: Evidence["applicability"] = {}): Evidence {
  return { result, direction: "supports", inference, applicability };
}

function limit(slice: SliceAddition, claim: string, result: string, statement: string, kind: Defeater["kind"] = "undercutting", suffix = "limitation") {
  slice.defeaters.push({
    id: claim + "-" + suffix, kind, target: { claim }, basis: { result }, statement, status: "residual",
  });
}

const surgeryFirstTnbc: Situation = {
  cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery"], receptorStatus: ["triple-negative"],
};

tnbc.claims.push({
  id: "wave10h-sysucc-maintenance-dfs", kind: "effect", situation: surgeryFirstTnbc,
  intervention: ["capecitabine"], outcome: { endpoint: "disease-free-survival" },
  statement: "In the post-hoc 10-year SYSUCC-001 analysis (early triple-negative breast cancer after standard treatment), low-dose maintenance capecitabine improved disease-free survival versus observation (78.1% versus 66.6%; hazard ratio 0.61, 95% CI 0.43 to 0.88; P = 0.0074).",
  evidence: [supports("sysucc-001-dfs-hr-fas-10y", "randomized-comparison", {
    phase: "The existing binding includes both treatment paths, while this claim concerns maintenance after surgery first.",
    analysis: "The extended follow-up of the randomized comparison was a post hoc analysis.",
  })],
}, {
  id: "wave10h-cbcsg010-adjuvant-dfs", kind: "effect", situation: surgeryFirstTnbc,
  intervention: ["capecitabine"], outcome: { endpoint: "disease-free-survival" },
  statement: "After primary surgery in CBCSG010 (early triple-negative breast cancer), adding capecitabine to docetaxel and substituting it for fluorouracil improved 5-year disease-free survival (86.3% versus 80.4%; hazard ratio 0.66, 95% CI 0.44 to 0.99; P = 0.044).",
  evidence: [supports("cbcsg010-dfs-hr-mitt", "randomized-comparison", {
    analysis: "The primary analysis excluded randomized patients who received no study treatment.",
  })],
});
limit(tnbc, "wave10h-sysucc-maintenance-dfs", "sysucc-001-dfs-hr-fas-10y",
  "The comparison addresses extended capecitabine after standard treatment. The retrospective biomarker analysis leaves open who benefits most and cannot guide selection by basal subtype, residual burden or prior immunotherapy.");
limit(tnbc, "wave10h-cbcsg010-adjuvant-dfs", "cbcsg010-dfs-hr-mitt",
  "The randomized arms differed across the adjuvant regimen. The trial evaluated treatment after upfront surgery, so it does not estimate the benefit of adding capecitabine after residual disease is found at surgery.");

tnbc.bindings.push({
  result: "wave10h-cbcsg010-ddfs", endpoint: "distant-disease-free-survival",
  population: surgeryFirstTnbc, intervention: ["capecitabine", "docetaxel", "epirubicin", "cyclophosphamide"],
  comparator: ["docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"], comparatorKind: "active",
});
tnbc.claims.push({
  id: "wave10h-cbcsg010-distant-dfs", kind: "effect", situation: surgeryFirstTnbc,
  intervention: ["capecitabine", "docetaxel", "epirubicin", "cyclophosphamide"],
  comparator: ["docetaxel", "fluorouracil", "epirubicin", "cyclophosphamide"],
  outcome: { endpoint: "distant-disease-free-survival" },
  statement: "In CBCSG010 (early triple-negative breast cancer after primary surgery), the capecitabine regimen favoured 5-year distant disease-free survival versus the docetaxel plus fluorouracil, epirubicin and cyclophosphamide regimen (89.8% versus 84.2%; hazard ratio 0.63, 95% CI 0.39 to 1.0; P = 0.048), with an upper confidence limit reaching 1.0 at the precision printed.",
  evidence: [supports("wave10h-cbcsg010-ddfs", "randomized-comparison", {
    analysis: "Distant disease-free survival was a secondary endpoint in the modified intention-to-treat analysis.",
    imprecise: "The upper confidence limit was printed as 1.0.",
  })],
});

const neoPact: Situation = { ...STAGE_II_III_TNBC, clinicalStage: ["I", "II", "III"] };
const neoPactRegimen = ["pembrolizumab", "carboplatin", "docetaxel"];
tnbc.claims.push({
  id: "wave10h-neopact-preoperative-response", kind: "rate", situation: neoPact, intervention: neoPactRegimen,
  statement: "In NeoPACT, 58% of evaluable patients had a pathologic complete response with neoadjuvant pembrolizumab, carboplatin and docetaxel, a regimen studied as an anthracycline-free alternative to the KEYNOTE-522 regimen.",
  outcome: { endpoint: "pathologic-complete-response" },
  evidence: [supports("neopact-pcr-rate", "single-arm")],
}, {
  id: "wave10h-neopact-preoperative-os", kind: "rate", situation: neoPact, intervention: neoPactRegimen,
  statement: "NeoPACT estimated overall survival after preoperative carboplatin, docetaxel and pembrolizumab without an anthracycline in a single group.",
  outcome: { endpoint: "overall-survival" },
  evidence: [supports("neopact-os-3y-itt", "single-arm")],
});
limit(tnbc, "wave10h-neopact-preoperative-response", "neopact-pcr-rate",
  "NeoPACT had one treatment group. Its response rate cannot establish whether replacing the anthracycline-containing regimen preserves survival or response.");
limit(tnbc, "wave10h-neopact-preoperative-response", "neopact-pcr-rate",
  "The response analysis included only participants evaluable for pathologic response. It used a historical target set before results from other neoadjuvant chemo-immunotherapy trials were available.", "undermining", "response-analysis");

const patternComparison: Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind"> = {
  intervention: ["paclitaxel", "carboplatin"],
  comparator: ["cyclophosphamide", "epirubicin", "fluorouracil", "docetaxel"],
  comparatorKind: "active",
};
tnbc.cohorts.push(
  { id: "wave10h-pattern-itt", n: 647, description: "PATTERN randomized population after definitive surgery (NCT01216111)." },
  { id: "wave10h-pattern-treated", n: 642, containedIn: "wave10h-pattern-itt", description: "PATTERN participants who started assigned chemotherapy." },
  { id: "wave10h-pattern-brca-assessed", n: 538, containedIn: "wave10h-pattern-itt", description: "PATTERN participants with known germline BRCA1/2 variant status." },
);

const patternEndpoints = [
  ["dfs", "disease-free-survival", "In the PATTERN trial after upfront surgery, paclitaxel plus carboplatin improved five-year disease-free survival to 86.5% compared with 80.3% on cyclophosphamide, epirubicin and fluorouracil followed by docetaxel."],
  ["os", "overall-survival", "In PATTERN (early triple-negative breast cancer after upfront surgery), overall survival did not differ significantly between adjuvant paclitaxel plus carboplatin and cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (hazard ratio 0.71, 95% CI 0.42 to 1.22; P = 0.22)."],
] as const;
for (const [suffix, endpoint, statement] of patternEndpoints) {
  const result = "wave10h-pattern-" + suffix;
  tnbc.bindings.push({ result, endpoint, population: surgeryFirstTnbc, ...patternComparison });
  tnbc.claims.push({
    id: result + "-claim", kind: "effect", situation: surgeryFirstTnbc, outcome: { endpoint }, statement,
    intervention: patternComparison.intervention, comparator: patternComparison.comparator,
    evidence: [supports(result, "randomized-comparison", suffix === "os" ? {
      imprecise: "The interval includes both a survival benefit and a disadvantage.",
    } : {}), ...(suffix === "dfs" ? [{
      ...supports("wave10h-pattern-dfs-landmark", "rate-description"),
      overlapNote: "The five-year rates and hazard ratio describe the same randomized participants.",
    }] : [])],
  });
}
tnbc.bindings.push({
  result: "wave10h-pattern-dfs-landmark", endpoint: "disease-free-survival", population: surgeryFirstTnbc, ...patternComparison,
});
limit(tnbc, "wave10h-pattern-dfs-claim", "wave10h-pattern-dfs",
  "PATTERN compared entire postoperative chemotherapy regimens following upfront surgery. It does not isolate the effect of carboplatin or test an anthracycline-free pembrolizumab regimen before surgery.");

for (const [suffix, statement] of [
  ["febrile-neutropenia", "In PATTERN (early triple-negative breast cancer after primary surgery), severe febrile neutropenia occurred in 9.4% (30 of 320) with cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (CEF-T) versus 0.9% (3 of 322) with paclitaxel plus carboplatin (P < 0.001)."],
  ["neuropathy", "In PATTERN (early triple-negative breast cancer after primary surgery), severe peripheral sensory neuropathy occurred in 3.7% (12 of 322) with paclitaxel plus carboplatin versus 0.9% (3 of 320) with cyclophosphamide, epirubicin and fluorouracil followed by docetaxel (CEF-T; P = 0.02)."],
] as const) {
  const result = "wave10h-pattern-" + suffix;
  tnbc.bindings.push({ result, endpoint: "adverse-event", population: surgeryFirstTnbc, ...patternComparison });
  tnbc.claims.push({
    id: result + "-claim", kind: "safety", situation: surgeryFirstTnbc, outcome: { endpoint: "adverse-event" },
    intervention: patternComparison.intervention, comparator: patternComparison.comparator,
    statement, evidence: [supports(result, "rate-description")],
  });
}
tnbc.bindings.push({
  result: "wave10h-pattern-dfs-brca-interaction", endpoint: "disease-free-survival", population: surgeryFirstTnbc, ...patternComparison,
});
tnbc.claims.push({
  id: "wave10h-pattern-brca-treatment-interaction", kind: "effect", situation: surgeryFirstTnbc,
  intervention: patternComparison.intervention, comparator: patternComparison.comparator,
  outcome: { endpoint: "disease-free-survival" },
  statement: "The exploratory PATTERN analysis did not establish that inherited BRCA variant status changed the disease-free survival effect of paclitaxel plus carboplatin compared with the anthracycline-containing regimen.",
  evidence: [supports("wave10h-pattern-dfs-brca-interaction", "randomized-subgroup", {
    analysis: "The interaction was exploratory and relatively few participants had a germline BRCA variant.",
    subgroup: "The test compares treatment effects in carriers and noncarriers within the tested subset.",
  })],
});
limit(tnbc, "wave10h-pattern-brca-treatment-interaction", "wave10h-pattern-dfs-brca-interaction",
  "The analysis had few patients with germline BRCA variants and cannot rule out a difference by variant status.");

tnbc.claims.push({
  id: "wave10h-bre12-dfs-by-ctdna", kind: "prognosis", situation: RESIDUAL_WITHOUT_IO,
  statement: "In the BRE randomized residual triple-negative breast cancer trial, detectable circulating tumour DNA at treatment assignment was associated with worse disease-free survival (hazard ratio 2.67, 95% CI 1.28 to 5.57; P = 0.009).",
  outcome: { endpoint: "disease-free-survival" },
  evidence: [supports("bre12-158-dfs-hr-ctdna", "prognostic-association", {
    clinicalStage: "The estimate pools early-stage disease without a separate estimate for stage II or III.",
    neoadjuvantImmunotherapy: "Participants received neoadjuvant chemotherapy before perioperative immunotherapy became routine. The published binding does not distinguish this history.",
  })],
}, {
  id: "wave10h-molecular-detection-relapse-risk", kind: "prognosis",
  situation: { cancer: "breast-cancer", phase: ["neoadjuvant", "adjuvant-after-primary-surgery"] },
  statement: "In the Garcia-Murillas cohort, circulating tumour DNA detected during follow-up was associated with a higher risk of relapse after treatment for early breast cancer.",
  outcome: { endpoint: "recurrence-free-survival" },
  evidence: [supports("garcia-murillas-rfs-hr-ctdna-during-followup", "prognostic-association")],
}, {
  id: "wave10h-ctrak-staging-at-detection", kind: "rate",
  situation: { cancer: "breast-cancer", phase: ["post-neoadjuvant", "adjuvant-after-primary-surgery"], receptorStatus: ["triple-negative"], ctdna: ["detected"] },
  statement: "In c-TRAK TN, staging scans found metastases in 23 of 32 patients assigned to intervention after circulating tumour DNA was detected.",
  outcome: { endpoint: "ctdna-detection" },
  evidence: [supports("c-trak-tn-metastases-at-ctdna-detection-intervention", "single-arm", {
    ctdna: "This count is in the subset assigned to intervention after a positive result. The result binding describes the wider surveillance cohort.",
  })],
});
limit(tnbc, "wave10h-bre12-dfs-by-ctdna", "bre12-158-dfs-hr-ctdna",
  "The trial randomized postoperative treatment, while detection status was measured. The association cannot estimate the benefit of treating a positive result.");
limit(tnbc, "wave10h-bre12-dfs-by-ctdna", "bre12-158-dfs-hr-ctdna",
  "The association was estimated in the subset with evaluable blood sequencing and follow-up. Availability of a result could affect which participants entered the analysis.", "undermining", "sample-availability");
limit(tnbc, "wave10h-molecular-detection-relapse-risk", "garcia-murillas-rfs-hr-ctdna-during-followup",
  "The observational study validated molecular relapse detection. It did not assign treatment at detection, and the main cohort's risk estimate had a wide confidence interval.");
limit(tnbc, "wave10h-molecular-detection-relapse-risk", "garcia-murillas-rfs-hr-ctdna-during-followup",
  "The main analysis included participants whose primary tumour yielded trackable mutations. Performance could differ when a suitable mutation or tumour sample cannot be obtained.", "undermining", "assay-selection");
limit(tnbc, "wave10h-ctrak-staging-at-detection", "c-trak-tn-metastases-at-ctdna-detection-intervention",
  "Most patients assigned to intervention already had metastases on imaging, and few received pembrolizumab. The staging rate cannot show whether treatment triggered by a positive blood test improves survival.");
limit(tnbc, "wave10h-ctrak-staging-at-detection", "c-trak-tn-metastases-at-ctdna-detection-intervention",
  "Only participants allocated to intervention were staged at molecular detection. The protocol later closed observation and assigned subsequent positive cases to intervention.", "undermining", "staging-ascertainment");

function registrySearch(term: string, found: number, ongoingTrials: string[], reading: string) {
  const query = new URLSearchParams({ "query.cond": "Breast Cancer", "query.term": term, countTotal: "true", pageSize: "100" });
  return {
    registry: "clinicaltrials.gov" as const, on: "2026-12-11", query: "Breast Cancer; " + term,
    url: "https://clinicaltrials.gov/api/v2/studies?" + query, found, ongoingTrials, reading,
  };
}

tnbc.claims.push({
  id: "wave10h-tnbc-positive-ctdna-survival-search", kind: "absence",
  situation: { ...RESIDUAL_AFTER_IO, ctdna: ["detected"] },
  outcome: { endpoint: "overall-survival" },
  statement: "In a ClinicalTrials.gov search for niraparib, sacituzumab, tislelizumab or camrelizumab, no trial established a survival benefit from starting treatment solely because circulating tumour DNA was detected after treatment for early triple-negative breast cancer.",
  searches: [registrySearch(
    '("circulating tumor DNA" OR ctDNA OR "molecular residual disease") AND ("triple negative" OR TNBC) AND (niraparib OR sacituzumab OR tislelizumab OR camrelizumab)',
    10, ["NCT04915755", "NCT04434040"],
    "ZEST randomized niraparib against placebo, enrolled 40 patients and posted safety and performance outcomes without demonstrating a survival benefit. ASPRIA is a single-arm study of atezolizumab and sacituzumab govitecan with a primary molecular clearance endpoint and no posted results. Both were active and no longer recruiting.",
  )],
}, {
  id: "wave10h-hr-positive-ctdna-relapse-search", kind: "absence",
  situation: { cancer: "breast-cancer", phase: ["adjuvant-after-primary-surgery", "post-neoadjuvant"], receptorStatus: ["hr-positive-her2-negative"], ctdna: ["detected"] },
  outcome: { endpoint: "recurrence-free-survival" },
  statement: "The registry search found ongoing comparisons of a treatment change during endocrine therapy after molecular relapse in hormone receptor-positive, HER2-negative breast cancer, with relapse-free survival results still pending in those records.",
  searches: [registrySearch(
    '("circulating tumor DNA" OR ctDNA OR "molecular relapse") AND (palbociclib OR fulvestrant) AND ("estrogen receptor positive" OR "hormone receptor positive" OR HER2-negative)',
    42, ["NCT04567420", "NCT04985266"],
    "DARE and TRAK-ER compare palbociclib plus fulvestrant with standard endocrine therapy in patients without clinical metastases. Both records were active and no longer recruiting, with no results posted. Many other hits involved treatment of advanced disease.",
  )],
});

const hrConservation: Situation = {
  cancer: "breast-cancer", receptorStatus: ["hr-positive-her2-negative"], clinicalStage: ["I"],
  phase: ["adjuvant-after-primary-surgery"], axillaryNodes: ["none"], breastProcedure: ["conservation"],
};
const primeRegimen = "Endocrine therapy without versus with breast irradiation";
const luminaRegimen = "Endocrine therapy alone";
radiotherapy.claims.push({
  id: "wave10h-prime-local-recurrence", kind: "effect",
  situation: { ...hrConservation, ageBand: ["70-or-older"] }, regimen: primeRegimen,
  statement: "In PRIME II, omitting whole-breast irradiation after breast-conserving surgery increased local recurrence in older women with hormone receptor-positive, node-negative disease receiving endocrine therapy.",
  outcome: { endpoint: "local-recurrence" },
  evidence: [supports("wave10h-prime-local-hr", "randomized-comparison", {
    ageBand: "The trial enrolled women from age 65, while this claim is scoped to patients age 70 or older. The estimate is for the full trial.",
    receptorStatus: "Eligibility specified hormone receptor positivity. The estimate does not isolate HER2-negative disease.",
    clinicalStage: "The estimate pools eligible small stage I and II cancers.",
  })],
}, {
  id: "wave10h-lumina-local-recurrence", kind: "rate",
  situation: { ...hrConservation, histologicGrade: ["1", "2"] }, regimen: luminaRegimen,
  statement: "LUMINA observed a low five-year rate of local recurrence after breast-conserving surgery and endocrine therapy without radiotherapy in patients selected by its luminal A criteria.",
  outcome: { endpoint: "ipsilateral-breast-tumour-recurrence" },
  evidence: [supports("brt-lumina", "observational-rate", {
    ageBand: "The cohort included only women age 55 or older, with centrally confirmed low Ki-67 and the study's progesterone receptor threshold.",
  })],
});
limit(radiotherapy, "wave10h-prime-local-recurrence", "wave10h-prime-local-hr",
  "The randomized population had clear margins, low-risk hormone receptor-positive disease and endocrine therapy. The local recurrence estimate is for the full trial population and does not apply to triple-negative disease.");
limit(radiotherapy, "wave10h-lumina-local-recurrence", "brt-lumina",
  "This was a single cohort selected for small, node-negative luminal A cancers with low tumour proliferation. Its observed rate cannot estimate how much radiotherapy would have reduced recurrence.");
radiotherapy.bindings.push({
  result: "wave10h-prime-local-hr", endpoint: "local-recurrence", comparatorKind: "active", regimen: primeRegimen,
  population: { ...hrConservation, clinicalStage: ["I", "II"], receptorStatus: ["hr-positive-her2-negative", "her2-positive"], hormoneReceptor: ["positive"] },
  sourceInterval: { dimension: "ageBand", min: 65, unit: "years" },
});

const luminaPopulation: Situation = { ...hrConservation, hormoneReceptor: ["positive"], histologicGrade: ["1", "2"] };
radiotherapy.bindings.push({
  result: "wave10h-lumina-contralateral", endpoint: "contralateral-breast-cancer", population: luminaPopulation,
  regimen: luminaRegimen, comparatorKind: "none", sourceInterval: { dimension: "ageBand", min: 55, unit: "years" },
});
radiotherapy.claims.push({
  id: "wave10h-lumina-contralateral-rate", kind: "rate", situation: luminaPopulation, regimen: luminaRegimen,
  outcome: { endpoint: "contralateral-breast-cancer" },
  statement: "LUMINA observed a 1.9% five-year incidence of cancer in the opposite breast after patients selected by its luminal A criteria omitted radiotherapy.",
  evidence: [supports("wave10h-lumina-contralateral", "observational-rate", {
    ageBand: "The cohort included women age 55 or older.",
  })],
});

const interruption = { kind: "strategy", id: "temporary-endocrine-interruption" } as const;
const hrPregnancy: Situation = { ...positive, receptorStatus: ["hr-positive-her2-negative"] };
survivorship.claims.push({
  id: "wave10h-positive-short-term-safety", kind: "safety",
  situation: hrPregnancy, intervention: [interruption], outcome: { endpoint: "breast-cancer-free-interval" },
  statement: "At the planned short-term safety analysis in POSITIVE, the number of breast cancer events after pausing endocrine therapy to attempt pregnancy stayed below the trial’s prespecified threshold.",
  evidence: [supports("wave10h-positive-safety-events", "single-arm", {
    receptorStatus: "The study enrolled women with hormone receptor-positive disease and did not require negative HER2 status.",
  })],
});
limit(survivorship, "wave10h-positive-short-term-safety", "wave10h-positive-safety-events",
  "The event count was evaluated against a prespecified short-term safety threshold. The single-group design cannot establish the long-term effect of interrupting treatment.");
survivorship.bindings.push({
  result: "wave10h-positive-safety-events", endpoint: "breast-cancer-free-interval", population: positive, intervention: [interruption], comparatorKind: "none",
});

const { situation: imagingFollowup, ...imagingStrategies } = mri;
survivorship.bindings.push({
  result: "wave10h-bcsc-biopsy-by-examination", endpoint: "breast-biopsy",
  population: imagingFollowup, ...imagingStrategies, comparatorKind: "active",
});
survivorship.claims.push({
  id: "wave10h-bcsc-mri-detection", kind: "rate", ...mri,
  outcome: { endpoint: "breast-cancer-detection" },
  statement: "The surveillance cohort found more second breast cancers per examination with breast magnetic resonance imaging than with mammography alone.",
  evidence: [supports("bsurv-mri-detection", "observational-rate")],
}, {
  id: "wave10h-bcsc-mri-biopsies", kind: "rate", ...mri,
  outcome: { endpoint: "breast-biopsy" },
  statement: "In the same surveillance cohort, biopsies were more common per examination with magnetic resonance imaging than with mammography alone.",
  evidence: [supports("wave10h-bcsc-biopsy-by-examination", "observational-rate")],
});
limit(survivorship, "wave10h-bcsc-mri-detection", "bsurv-mri-detection",
  "This was a nonrandomized comparison per examination, and women selected for magnetic resonance imaging differed from those who received mammography alone. The study measured detection and biopsies rather than overall survival.");

tnbc.claims.push({
  id: "wave10h-kn522-preoperative-quality-of-life", kind: "safety", situation: STAGE_II_III_TNBC,
  intervention: ["pembrolizumab"], outcome: { endpoint: "quality-of-life" },
  statement: "Before surgery in KEYNOTE-522 (early triple-negative breast cancer), average global health and quality-of-life scores were similar between pembrolizumab plus chemotherapy and placebo plus chemotherapy (mean difference -1.04 points, 95% CI -3.46 to 1.38).",
  evidence: [supports("keynote-522-qol-ghs-diff-neoadjuvant-wk21", "randomized-comparison", {
    endpoint: "The result is a global health and quality-of-life questionnaire score. Its existing binding groups it with treatment harms.",
    analysis: "The secondary patient-reported analysis had no allocated alpha and was not powered to establish equivalence.",
    imprecise: "The interval includes zero, and similar averages leave individual differences possible.",
  })],
});
limit(tnbc, "wave10h-kn522-preoperative-quality-of-life", "keynote-522-qol-ghs-diff-neoadjuvant-wk21",
  "This questionnaire assessment ended before surgery and was not designed to measure persistent immune toxicity. It cannot estimate how often immune side effects continue after treatment ends.");
