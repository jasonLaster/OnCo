import type { ClaimInput, Endpoint, ResultBindingInput } from "@/lib/reasoning/argument";
import type { Situation } from "@/lib/reasoning/situation";
import type { SliceAddition } from "./ingestion-backfill-2026-12";
import { PROSTATE } from "./prostate-localised/situations";

/**
 * NCBI PMC efetch JATS, 2026-12-12. SHA-256 of each response before parsing.
 * PMC8718224 9364324754dab59c30d57485e7d5d26d259e39395f239413ac7bcf075007f367
 * PMC8811484 240119a8debd61394a6b08fc79e939fa0bdb450501666a2d064743f7e82282b2
 * PMC9018425 4eea5b34ead61fb8962643cd1b0d9d6ca31e7ea34cdd82fa0e5507e234a630f8
 * PMC12248205 bc3d9110dbce98ec4ae349b69571695b249e74b3707bdff335f6933f8bdf8229
 * CheckMate 067 refers updated safety rates to a separate supplement. Its
 * follow-up clock is explicit but the article does not restate the endpoint clocks.
 * CheckMate 915 is a biomarker report. The interaction is printed once in the
 * RFS/DMFS discussion, without separate tests for the two recurrence endpoints.
 */
const prostate: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p07-gu-st-m0", trial: "stampede", n: 1974, overlapsWith: ["stampede-abiraterone"],
      description: "High-risk non-metastatic participants in two STAMPEDE comparisons. Standard care included androgen deprivation, with radiotherapy mandated for node-negative disease unless contraindicated and encouraged for node-positive disease." },
    { id: "p07-gu-st-abi", trial: "stampede", containedIn: ["p07-gu-st-m0", "stampede-abiraterone"],
      description: "Non-metastatic participants in the abiraterone and prednisolone comparison and its concurrent control group." },
    { id: "p07-gu-st-abi-enza", trial: "stampede", containedIn: "p07-gu-st-m0",
      description: "Non-metastatic participants in the later comparison adding abiraterone, prednisolone and enzalutamide, with its own control group." },
    { id: "p07-gu-st-abi-safety", trial: "stampede", containedIn: "p07-gu-st-abi",
      description: "Received allocated treatment in the abiraterone comparison." },
    { id: "p07-gu-st-abi-enza-safety", trial: "stampede", containedIn: "p07-gu-st-abi-enza",
      description: "Started allocated treatment in the later comparison. The experimental group includes a participant who started abiraterone and prednisolone alone." },
  ],
};

const kidney: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p07-gu-cbm-randomized", n: 30, description: "NCT03829111, previously untreated metastatic kidney cancer with intermediate or poor risk and clear cell or sarcomatoid histology. All started treatment." },
    { id: "p07-gu-cbm-evaluable", n: 29, containedIn: "p07-gu-cbm-randomized",
      description: "The investigators excluded a participant found to have sarcoma after starting therapy. Table 2 uses the same remaining groups for toxicity." },
  ],
};

const melanoma: SliceAddition = {
  claims: [], bindings: [], defeaters: [],
  cohorts: [
    { id: "p07-gu-cm067-wt", trial: "checkmate-067", containedIn: "checkmate-067-itt", description: "BRAF wild-type tumours at baseline." },
    { id: "p07-gu-cm915-itt", trial: "checkmate-915", n: 1844, description: "Resected stage IIIB–D or IV melanoma with no radiographic evidence of residual disease." },
    { id: "p07-gu-cm915-eval", trial: "checkmate-915", n: 1127, containedIn: "p07-gu-cm915-itt", description: "Evaluable baseline plasma ctDNA by tumour-informed Personalized Cancer Monitoring." },
    { id: "p07-gu-cm915-iii", trial: "checkmate-915", containedIn: "p07-gu-cm915-eval", description: "Stage III subset eligible for the distant metastasis endpoint." },
    { id: "p07-gu-cm915-w13", trial: "checkmate-915", containedIn: "p07-gu-cm915-eval", description: "At risk at the week 13 landmark." },
    { id: "p07-gu-cm915-w29", trial: "checkmate-915", containedIn: "p07-gu-cm915-w13", description: "At risk at the week 29 landmark." },
    { id: "p07-gu-cm915-w13-tested", trial: "checkmate-915", containedIn: "p07-gu-cm915-w13", description: "With week 13 ctDNA at the week 13 landmark." },
    { id: "p07-gu-cm915-w29-tested", trial: "checkmate-915", containedIn: "p07-gu-cm915-w29", description: "With week 29 ctDNA at the week 29 landmark." },
    { id: "p07-gu-cm915-change", trial: "checkmate-915", containedIn: "p07-gu-cm915-eval",
      description: "Detectable ctDNA at baseline and a repeat measurement at week 13." },
    { id: "p07-gu-cm915-negative", trial: "checkmate-915", containedIn: "p07-gu-cm915-eval",
      description: "Undetectable baseline ctDNA with tumour mutational burden and interferon gamma RNA measurements." },
  ],
};

export const pool07GuMelBackfill: Record<string, SliceAddition> = {
  "prostate-localised": prostate, "rcc-treatment": kidney, "melanoma-io": melanoma,
};

type Contrast = Pick<ResultBindingInput, "intervention" | "comparator" | "comparatorKind" | "assay">;
type Inference = NonNullable<ClaimInput["evidence"]>[number]["inference"];

function report(slice: SliceAddition, population: Situation, contrast: Contrast) {
  return (endpoint: Endpoint, inference: Inference, keys: string[], statement: string, limit: string,
    applicability: Record<string, string> = {}) => {
    const kind = endpoint === "adverse-event" || endpoint === "treatment-discontinuation" ? "safety"
      : inference === "prognostic-association" ? "prognosis" : inference === "rate-description" ? "rate" : "effect";
    const evidence: NonNullable<ClaimInput["evidence"]> = keys.map((key, i) => {
      const result = "p07-gu-" + key;
      slice.bindings.push({ result, population, endpoint, ...contrast });
      return { result, inference, direction: "supports", applicability,
        ...(i > 0 && { overlapNote: "These estimates describe the same study participants and cannot independently confirm each other." }) };
    });
    const result = evidence[0].result!;
    const id = result + "-claim";
    slice.claims.push({ id, kind, statement, evidence, situation: population, outcome: { endpoint },
      intervention: contrast.intervention, comparator: contrast.comparator, assay: contrast.assay });
    slice.defeaters.push({ id: result + "-limit", target: { claim: id }, basis: { result },
      kind: "undercutting", status: "residual", statement: limit });
  };
}

const os = "overall-survival";
const pfs = "progression-free-survival";
const dmfs = "distant-disease-free-survival";
const rfs = "recurrence-free-survival";
const ae = "adverse-event";
const effect = "randomized-comparison";
const subgroup = "randomized-subgroup";
const rate = "rate-description";
const association = "prognostic-association";
const surrogate = "This endpoint alone cannot establish that people live longer.";

// Use the broad prostate situation. Node-positive and relapsing patients were eligible.
const pooled = report(prostate, PROSTATE, {
  intervention: ["abiraterone", { kind: "strategy", id: "steroid-with-or-without-enzalutamide" }],
  comparator: [], comparatorKind: "active",
});
const scope = "The trials enrolled men at high risk without distant metastases. Few had relapsed after earlier local treatment.";
const indirect = "Each regimen had its own concurrent control group. The comparison between regimens is indirect.";
pooled(dmfs, effect, ["st-mfs", "st-mfs-6y"],
  "In high-risk non-metastatic prostate cancer, 82% with abiraterone-based treatment added to standard care and 69% with standard care alone were alive without distant spread at six years.",
  surrogate + " " + scope);
pooled(os, effect, ["st-os", "st-os-6y"],
  "In the pooled non-metastatic comparisons, six-year overall survival was 86% with abiraterone-based treatment added to standard care and 77% with standard care alone.", scope);
pooled("disease-specific-survival", effect, ["st-pcss", "st-pcss-6y"],
  "The pooled estimate for death from prostate cancer favoured added abiraterone-based treatment (hazard ratio 0.49).",
  "Deaths from other causes were competing events. Overall mortality was assessed separately.");
pooled(pfs, effect, ["st-pfs"],
  "Adding abiraterone-based treatment reduced the hazard of clinical or imaging progression or death from prostate cancer (hazard ratio 0.44).", surrogate);
pooled("biochemical-or-clinical-failure", effect, ["st-ffs"],
  "The pooled hazard ratio for treatment failure was 0.39 with abiraterone-based treatment added to standard care.",
  "A rise in PSA counted as failure even without clinical progression. " + surrogate);
pooled(dmfs, subgroup, ["st-mfs-interaction"],
  "The test for a difference between trials in the effect on distant metastasis or death was inconclusive (interaction P = 0.91).", indirect + " " + surrogate);

const abi = report(prostate, PROSTATE, { intervention: ["abiraterone"], comparator: [], comparatorKind: "active" });
const dual = report(prostate, PROSTATE, { intervention: ["abiraterone", "enzalutamide"], comparator: [], comparatorKind: "active" });
const toxicity = "Only participants who started allocated treatment contributed. Later harms may have been missed.";
const fatal = "These were fatal events recorded during follow-up. The report does not attribute them all to treatment.";
abi(dmfs, subgroup, ["st-abi-mfs"],
  "In the first trial, adding abiraterone and prednisolone reduced the hazard of distant metastasis or death (hazard ratio 0.54).", indirect + " " + surrogate);
dual(dmfs, subgroup, ["st-abi-enza-mfs"],
  "In the later trial, adding abiraterone, prednisolone and enzalutamide reduced the hazard of distant metastasis or death (hazard ratio 0.53).", indirect + " " + surrogate);
abi(os, subgroup, ["st-abi-os"],
  "The hazard ratio for death was 0.63 with added abiraterone and prednisolone versus standard care in the non-metastatic group.", indirect);
dual(os, subgroup, ["st-abi-enza-os"],
  "The hazard ratio for death was 0.54 with added abiraterone, prednisolone and enzalutamide versus standard care in the non-metastatic group.", indirect);
abi(ae, rate, ["st-abi-ae", "st-abi-ae-hypertension"],
  "Grade 3 or worse events affected 37% with added abiraterone and prednisolone versus 29% with standard care. Grade 3 hypertension was also more frequent.", toxicity);
dual(ae, rate, ["st-abi-enza-ae", "st-abi-enza-ae-hypertension"],
  "Grade 3 or worse events affected 58% with added abiraterone, prednisolone and enzalutamide versus 32% with standard care. Grade 3 hypertension was also more frequent.",
  toxicity + " The abstract percentage agrees with the counts. The Results section gives a different percentage for the same patients.");
abi(ae, rate, ["st-abi-fatal"],
  "The abiraterone trial recorded three fatal adverse events with added treatment and none with standard care.", fatal);
dual(ae, rate, ["st-abi-enza-fatal"],
  "The trial that included enzalutamide recorded four fatal adverse events with added treatment and none with standard care.", fatal);

// The renal trial included sarcomatoid tumours of several histologies.
const combo = ["ipilimumab", "nivolumab"];
const cbm = report(kidney, { cancer: "rcc", phase: ["metastatic-first-line"], imdcRisk: ["intermediate", "poor"] }, {
  intervention: [...combo, { kind: "strategy", id: "cbm588-supplementation" }], comparator: combo, comparatorKind: "active",
});
const small = "This small trial missed its primary microbiome endpoint and lacked power for clinical outcomes. " + surrogate;
const safety = "The small safety population excludes a participant diagnosed with sarcoma after starting treatment. Uncommon harms could be missed.";
cbm(pfs, effect, ["cbm-pfs", "cbm-pfs-median"],
  "Median time to progression or death was 12.7 months with CBM588 added to nivolumab and ipilimumab versus 2.5 months with the drugs alone.", small);
cbm(os, rate, ["cbm-os"],
  "Neither group reached median overall survival by the kidney cancer trial cutoff.",
  "Most participants were still alive. The comparison cannot establish an overall survival benefit.");
cbm("objective-response", effect, ["cbm-orr"],
  "Confirmed responses were more frequent with added CBM588, but the difference was statistically uncertain (P = 0.06).", small);
cbm(ae, rate, ["cbm-grade-3", "cbm-grade-4"],
  "Grade 3 toxicity affected 47% with added CBM588 and 50% without it. Only the supplemented group reported grade 4 toxicity.", safety);
cbm("treatment-discontinuation", rate, ["cbm-stop"],
  "A treatment-related adverse event led one patient in each group to stop therapy.", safety);
cbm(ae, rate, ["cbm-death"],
  "The kidney cancer trial recorded no treatment-related deaths in either group.", safety);

const advanced: Situation = { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["metastatic-first-line"],
  melanomaPrimary: ["cutaneous", "unknown-primary", "mucosal"] };
const cm067 = report(melanoma, advanced, { intervention: combo, comparator: ["ipilimumab"], comparatorKind: "active" });
const descriptive = "The update was descriptive. The trial lacked power to compare the combination directly with nivolumab alone.";
cm067(pfs, rate, ["cm067-pfs-median", "cm067-pfs"],
  "Median time without progression was 11.5 months with nivolumab plus ipilimumab, 6.9 with nivolumab and 2.9 with ipilimumab.", descriptive + " " + surrogate);
cm067(os, rate, ["cm067-os"],
  "At 6.5 years, 49% were alive with nivolumab plus ipilimumab, 42% with nivolumab and 23% with ipilimumab.", descriptive);
cm067("disease-specific-survival", rate, ["cm067-mss", "cm067-mss-median"],
  "At 6.5 years, melanoma-specific survival was 56% with the combination, 48% with nivolumab and 27% with ipilimumab.",
  "The analysis censored deaths from other causes.", { analysis: "The authors added this analysis after the trial was designed." });
cm067("objective-response", rate, ["cm067-orr"],
  "Response rates were 58% with nivolumab plus ipilimumab, 45% with nivolumab and 19% with ipilimumab.", descriptive + " " + surrogate);
const braf = { subgroup: "BRAF status was a stratification factor. The paper does not say these estimates were prespecified.",
  analysis: "The authors describe the additional subgroup analyses as exploratory." };
const brafLimit = "The report gives no interaction test showing that the effect differed by BRAF status.";
cm067(pfs, rate, ["cm067-mut-pfs", "cm067-wt-pfs"],
  "At six years, the proportions without progression on combination therapy were 38% for BRAF-mutant and 34% for BRAF wild-type melanoma.",
  brafLimit + " " + surrogate, braf);
cm067(os, rate, ["cm067-mut-os-median", "cm067-wt-os-median", "cm067-wt-os"],
  "With combination therapy, median overall survival was not reached in the BRAF-mutant group and was 39.1 months in the wild-type group.", brafLimit, braf);

const resected: Situation = { cancer: "melanoma", clinicalStage: ["III", "IV"], phase: ["adjuvant-after-primary-surgery"] };
const assay = "Invitae Personalized Cancer Monitoring, tumour-informed plasma ctDNA";
const measured: Contrast = { intervention: [], comparator: [], comparatorKind: "none", assay };
const marker = report(melanoma, resected, measured);
const distant = report(melanoma, { ...resected, clinicalStage: ["III"] }, measured);
const interaction = report(melanoma, resected, { intervention: combo, comparator: ["nivolumab"], comparatorKind: "active", assay });
const selected = "Only patients with usable samples contributed. These associations cannot establish which treatment works better.";
const landmark = "The comparison includes only patients still at risk at that visit. A later test may reflect disease already returning. " + surrogate;
marker("ctdna-detection", rate, ["cm915-detect"],
  "After surgery, the assay detected circulating tumour DNA in 16.2% of patients with an evaluable baseline sample.",
  "The assay required matched tumour and normal sequencing. A negative result cannot rule out recurrence.");
marker("ctdna-detection", rate, ["cm915-stage-rates", "cm915-stage"],
  "Detection rates differed by stage and were highest in stage IIID, where the assay detected circulating tumour DNA in 13 of 32 patients.",
  "Few patients had stage IIID disease. The test compared detection rates across stages.");
marker(rfs, rate, ["cm915-rfs-24"],
  "Across both treatments, an estimated 62% of patients with evaluable baseline ctDNA were alive without recurrence at 24 months.",
  "The pooled estimate does not compare treatments. " + surrogate);
interaction(rfs, subgroup, ["cm915-interaction"],
  "The study found no clear evidence that the treatment effect on recurrence differed by baseline ctDNA status (interaction P = 0.995).",
  "The paper gives a single interaction test in its discussion of recurrence and distant spread. It cannot establish equal effects. " + surrogate);
marker(rfs, association, ["cm915-rfs"],
  "Detectable ctDNA after surgery was associated with a higher hazard of recurrence, a new melanoma or death (hazard ratio 1.97).", selected + " " + surrogate);
distant(dmfs, association, ["cm915-dmfs"],
  "In stage III melanoma, detectable baseline ctDNA was associated with a higher hazard of distant spread or death (hazard ratio 2.86).",
  selected + " " + surrogate, { analysis: "Distant metastasis or death was exploratory." });
marker(rfs, association, ["cm915-base-13", "cm915-base-29"],
  "The association between baseline ctDNA and later recurrence weakened at successive landmarks. The interval at week 29 included no difference.", landmark);
marker(rfs, association, ["cm915-current-13", "cm915-current-29"],
  "Detectable ctDNA during therapy was associated with more subsequent recurrences at both the week 13 and week 29 assessments.", landmark);
marker(rfs, association, ["cm915-change"],
  "Among patients with detectable baseline ctDNA, the 24-month recurrence-free estimate was 21.4% with persistent detection at week 13 and 83.2% with clearance.",
  "Grouping patients by a repeat test selects people followed long enough for that test. Clearance does not prove a treatment effect. " + surrogate);
marker(rfs, association, ["cm915-combined"],
  "With undetectable baseline ctDNA, the 24-month recurrence-free estimate was lower when tumour mutational burden and the interferon gamma RNA score were both low than when both were high.",
  selected + " " + surrogate);
