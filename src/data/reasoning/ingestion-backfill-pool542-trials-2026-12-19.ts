import batch from "../paper-results-fulltext-pool542-trials-2026-12-19.json";
import type { Endpoint, InterventionItem, ResultBindingInput } from "@/lib/reasoning/argument";
import { definePool, descriptiveAnalysis, type PoolDesign, type PoolReading, type SliceAdditions } from "./ingestion-pool";

const xeloxBev = ["capecitabine", "oxaliplatin", "bevacizumab"] as const;
const pd1T: InterventionItem = { kind: "strategy", id: "autologous-pd1-t-cell-immunotherapy" };
const adjuvantRt: InterventionItem = { kind: "radiotherapy", id: "adjuvant-postoperative-radiotherapy" };
const salvageRt: InterventionItem = { kind: "strategy", id: "observation-with-early-salvage-radiotherapy" };
const inoChemo: InterventionItem = { kind: "strategy", id: "salvage-chemotherapy" };
const etsHigh: InterventionItem = { kind: "observation", id: "early-tumor-shrinkage-at-least-20-percent" };
const dprHigh: InterventionItem = { kind: "observation", id: "depth-of-response-at-least-60-percent" };

const panPop = { cancer: "colorectal", clinicalStage: ["IV"], phase: ["metastatic-first-line"] } as const;
const panPmmrPop = { ...panPop, mismatchRepair: ["proficient"] } as const;
const radPop = { cancer: "prostate" } as const;
const radRegimen = "Adjuvant radiation versus observation with early salvage radiation after prostatectomy";
const inoAdults = ["18-to-24", "25", "26-to-29", "30-to-31", "32-to-65", "66-to-70", "over-70"] as const;
const inoPop = { cancer: "all-leukemia", allSetting: ["relapsed-refractory"], allLineage: ["b-cell"], allAge: [...inoAdults] } as const;
const inoPhPosPop = { ...inoPop, allPhStatus: ["ph-positive"] } as const;
const inoPhNegPop = { ...inoPop, allPhStatus: ["ph-negative"] } as const;
const jpPop = { cancer: "esophageal", phase: ["metastatic-first-line"], resectability: ["locally-advanced", "metastatic"], performanceStatus: ["0-1"] } as const;
const jpBase = {
  slice: "oesophageal-treatment",
  comparatorKind: "placebo" as const,
  intervention: ["pembrolizumab", "cisplatin", "fluorouracil"] as const,
  comparator: ["cisplatin", "fluorouracil"] as const,
};

const designs = {
  pan: {
    slice: "metastatic-colorectal",
    population: panPop,
    intervention: [pd1T, ...xeloxBev],
    comparator: [...xeloxBev],
    comparatorKind: "active",
  },
  panPmmr: {
    slice: "metastatic-colorectal",
    population: panPmmrPop,
    intervention: [pd1T, ...xeloxBev],
    comparator: [...xeloxBev],
    comparatorKind: "active",
  },
  panImm: {
    slice: "metastatic-colorectal",
    population: panPop,
    intervention: [pd1T, ...xeloxBev],
    comparator: [],
    comparatorKind: "none",
  },
  rad: {
    slice: "prostate-localised",
    population: radPop,
    regimen: radRegimen,
    intervention: [adjuvantRt],
    comparator: [salvageRt],
    comparatorKind: "active",
  },
  ino: {
    slice: "all-treatment",
    population: inoPop,
    intervention: ["inotuzumab-ozogamicin"],
    comparator: [inoChemo],
    comparatorKind: "active",
  },
  inoPhPos: {
    slice: "all-treatment",
    population: inoPhPosPop,
    intervention: ["inotuzumab-ozogamicin"],
    comparator: [inoChemo],
    comparatorKind: "active",
  },
  inoPhNeg: {
    slice: "all-treatment",
    population: inoPhNegPop,
    intervention: ["inotuzumab-ozogamicin"],
    comparator: [inoChemo],
    comparatorKind: "active",
  },
  inoPhNegSingle: {
    slice: "all-treatment",
    population: inoPhNegPop,
    intervention: ["inotuzumab-ozogamicin"],
    comparator: [],
    comparatorKind: "none",
  },
  jp: { ...jpBase, population: jpPop },
  jpSq: { ...jpBase, population: { ...jpPop, oesophagealHistology: ["squamous"] } },
  jpHigh: { ...jpBase, population: { ...jpPop, oesophagealCps: ["10-or-more"] } },
  jpBoth: { ...jpBase, population: { ...jpPop, oesophagealHistology: ["squamous"], oesophagealCps: ["10-or-more"] } },
  jpEts: {
    slice: "oesophageal-treatment",
    population: jpPop,
    intervention: ["pembrolizumab", "cisplatin", "fluorouracil", etsHigh],
    comparator: [],
    comparatorKind: "none",
  },
  jpDpr: {
    slice: "oesophageal-treatment",
    population: jpPop,
    intervention: ["pembrolizumab", "cisplatin", "fluorouracil", dprHigh],
    comparator: [],
    comparatorKind: "none",
  },
} as const satisfies Record<string, PoolDesign>;

const radBind = (result: string, endpoint: Endpoint): ResultBindingInput => ({
  result,
  population: radPop,
  endpoint,
  regimen: radRegimen,
  intervention: [adjuvantRt],
  comparator: [salvageRt],
  comparatorKind: "active",
});

const radTreatedBind = (result: string, endpoint: Endpoint): ResultBindingInput => ({
  result,
  population: radPop,
  endpoint,
  regimen: "Hormone treatment among radiation recipients under each timing policy",
  intervention: [adjuvantRt],
  comparator: [salvageRt],
  comparatorKind: "active",
});

const radSingleBind = (result: string, endpoint: Endpoint, arm: "adj" | "salvage"): ResultBindingInput => ({
  result,
  population: radPop,
  endpoint,
  regimen: arm === "adj" ? "Adjuvant radiotherapy policy" : "Observation with early salvage radiation",
  intervention: [arm === "adj" ? adjuvantRt : salvageRt],
  comparator: [],
  comparatorKind: "none",
});

const rtogSupersedeBindings: ResultBindingInput[] = [
  "diarrhoea", "proctitis", "cystitis", "haematuria", "urethral-stricture",
].flatMap(slug => [
  radBind(`38583574-ae-${slug}-3-early`, "adverse-event"),
  radBind(`38583574-ae-${slug}-3-late`, "adverse-event"),
  radBind(`38583574-ae-${slug}-4-early`, "adverse-event"),
  radBind(`38583574-ae-${slug}-4-late`, "adverse-event"),
]);

// Bindings for the 31 RADICALS-RT long-term results whose head claims are updated in place in pool 100.
const radHeadBindings: ResultBindingInput[] = [
  radBind("38583574-bpfs-hr", "biochemical-or-clinical-failure"),
  radBind("38583574-bpfs-events", "biochemical-or-clinical-failure"),
  radBind("38583574-hormone-hr", "time-to-treatment"),
  radBind("38583574-hormone-events", "treatment-received"),
  radSingleBind("38583574-started-adj", "treatment-received", "adj"),
  radSingleBind("38583574-started-salvage", "treatment-received", "salvage"),
  radSingleBind("38583574-waiting-salvage", "treatment-received", "salvage"),
  radTreatedBind("38583574-concomitant-ht", "treatment-received"),
  radBind("38583574-urinary", "urinary-incontinence"),
  radBind("38583574-bowel", "faecal-leakage"),
  radBind("38583574-fatal", "adverse-event"),
  ...rtogSupersedeBindings,
];

const additions = {
  "metastatic-colorectal": {
    cohorts: [
      { id: "p542-pan-itt", trial: "nct03950154", n: 202, description: "Randomised and treated patients with previously untreated unresectable metastatic colorectal cancer in Pan et al. (NCT03950154)" },
      { id: "p542-pan-pmmr", trial: "nct03950154", n: 173, containedIn: "p542-pan-itt", description: "Patients with mismatch repair-proficient metastatic colorectal cancer in Pan et al. (NCT03950154)" },
      { id: "p542-pan-imm", trial: "nct03950154", n: 100, containedIn: "p542-pan-itt", description: "Patients assigned PD1-T cell immunotherapy plus XELOX and bevacizumab in Pan et al. (NCT03950154)" },
      { id: "p542-pan-resp", trial: "nct03950154", containedIn: "p542-pan-itt", description: "Confirmed objective responders in Pan et al. (NCT03950154)" },
      { id: "p542-pan-disc", trial: "nct03950154", containedIn: "p542-pan-itt", description: "Patients who discontinued study treatment in Pan et al. (NCT03950154)" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "prostate-localised": {
    cohorts: [
      { id: "p542-rad-late", trial: "radicals-rt", n: 1343, containedIn: "p100-rad-all", description: "RADICALS-RT participants with late (2 or more years) RTOG toxicity data at long-term follow-up" },
    ],
    bindings: radHeadBindings,
    claims: [],
    defeaters: [],
  },
  "all-treatment": {
    cohorts: [
      { id: "p542-ino-mol", trial: "ino-vate", n: 91, containedIn: "all-inovate", description: "INO-VATE participants evaluable for pretreatment bone marrow molecular profiling" },
      { id: "p542-ino-bcr-like", trial: "ino-vate", n: 12, containedIn: "p542-ino-mol", description: "INO-VATE molecular-profiling participants with BCR::ABL1-like ALL" },
      { id: "p542-ino-bcr-pos", trial: "ino-vate", n: 13, containedIn: "p542-ino-mol", description: "INO-VATE molecular-profiling participants with BCR::ABL1-positive ALL" },
      { id: "p542-ino-t315i", trial: "ino-vate", n: 9, containedIn: "p542-ino-bcr-pos", description: "INO-VATE molecular-profiling participants with BCR::ABL1-positive ALL and ABL1 T315I mutation" },
      { id: "p542-ino-tp53", trial: "ino-vate", n: 13, containedIn: "p542-ino-mol", description: "INO-VATE molecular-profiling participants with TP53-altered ALL" },
      { id: "p542-ino-hr-neg", trial: "ino-vate", n: 31, containedIn: "p542-ino-mol", description: "INO-VATE molecular-profiling participants in the high-risk BCR::ABL1-negative group" },
      { id: "p542-ino-low-blast", trial: "ino-vate", n: 25, containedIn: "p542-ino-mol", description: "INO-VATE molecular-profiling participants with low-blast (<30%) unclassifiable bone marrow samples" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
  "oesophageal-treatment": {
    cohorts: [
      { id: "p542-k590-jp-pembro", trial: "keynote-590", n: 74, containedIn: "p491-jp", description: "KEYNOTE-590 Japanese subgroup assigned pembrolizumab plus chemotherapy" },
    ],
    bindings: [],
    claims: [],
    defeaters: [],
  },
} as const satisfies SliceAdditions;

const limits = {
  panOpen: "This open-label trial ran at four centres in China without a placebo infusion. Progression and response were not centrally reviewed, and random allocation was handled manually with envelopes. Independent confirmation in other settings has not yet been reported.",
  panSens: "This post hoc sensitivity analysis changed how treatment discontinuation before new therapy was censored. The trial was open label at four centres in China, and progression was not centrally reviewed.",
  panSub: "This post hoc biomarker analysis excluded participants with missing mismatch repair status. The trial was open label and powered for the overall population, and progression was not centrally reviewed.",
  panInt: "Some participants had no biomarker result and the mutant subgroups were small, which limits the power of this post hoc interaction test to rule out effect modification.",
  panOs: "Overall survival was a secondary endpoint with 56 deaths across 202 participants at 19.5 months median follow-up, and median survival was not yet reached in the immunotherapy group.",
  panSafety: "This open-label trial ran at four centres in China with 100 and 102 patients per arm. Investigator attribution of adverse events could be affected by knowing treatment assignment.",
  panDisc: "The safety text prints 4.0% for 4 of 102 control patients discontinuing for treatment-related adverse events (4 of 102 is 3.9%). Attribution was open label.",
  panConduct: "Treatment continuation and subsequent therapy reflect open-label clinical decisions after randomisation rather than a direct measure of tumour control.",
  radPrimary: "The confidence interval crosses no effect. The trial was open label and around a quarter of patients receiving radiotherapy also received hormone therapy.",
  radSens: "This sensitivity analysis counted suspicious unconfirmed metastases as events, and the confidence interval crosses no effect.",
  radOs: "Overall survival was a secondary outcome with 109 deaths at 7.8 years median follow-up, and the confidence interval crosses no effect.",
  radPcsm: "Only 17 prostate cancer deaths occurred across 1,396 participants, and the 95% confidence interval crosses no effect despite a log-rank p value of 0.044. The authors advise interpreting this with caution.",
  radBpfs: "Biochemical progression-free survival is a secondary composite endpoint that was added while the trial was running and cannot establish a difference in survival.",
  radHt10: "Table 2 places these figures under initiation of non-protocol hormone therapy but misprints the row label as FFDM. Hormone initiation depends on clinical decisions.",
  inoMol: "Only 91 of 326 randomised INO-VATE participants had evaluable samples collected after protocol amendment 2, and p values were not adjusted for multiple testing.",
  inoBcrLike: "This post hoc subgroup had only 12 patients. The printed p value of 0.0076 matches a one-sided Fisher exact test, while a two-sided Fisher exact test gives 0.0152.",
  inoMrd: "This post hoc analysis conditions on achieving remission after randomisation and includes very few patients. In BCR::ABL1-like disease, no chemotherapy patient achieved remission.",
  inoSub: "This post hoc molecular subgroup was very small, with no adjustment for multiple comparisons, and cannot establish differential benefit across subtypes.",
  inoPfs: "This post hoc subgroup hazard ratio is unadjusted, comes from a small subset of 91 profiled participants, and omits subgroup event counts and follow-up duration.",
  jp24: "This regional subgroup analysis in Japan had no alpha allocation or multiplicity adjustment, and the paper does not state the time origin for survival analyses.",
  jpEts: "Early tumour shrinkage and depth of response cutoffs were chosen post hoc within the pembrolizumab arm because they minimised hazard ratios, with no corresponding placebo analysis. Conditioning on post-randomisation shrinkage introduces guarantee-time bias, and the paper does not state the survival time origin.",
  jpSafety: "This regional subgroup analysis in Japan was not powered for safety comparisons. The five-year Japanese report subsequently updated overall treatment-related and immune-mediated adverse event summaries.",
  jpImaeDisc: "The safety text prints 7 of 67 patients (9.5%) discontinuing for immune-mediated adverse events in the pembrolizumab group, where the treated denominator is 74 (7 of 74 is 9.5%).",
};

type Reading = PoolReading<keyof typeof designs, keyof typeof limits>;

const pan = "In Pan and colleagues’ phase 3 trial (NCT03950154) for previously untreated metastatic colorectal cancer,";
const rad = "In the long-term RADICALS-RT report after radical prostatectomy,";
const ino = "In Zhao and colleagues’ post hoc molecular-profiling analysis of INO-VATE for relapsed or refractory B-cell acute lymphoblastic leukaemia,";
const jp = "In Kato and colleagues’ extended follow-up of the Japanese subgroup of KEYNOTE-590 for untreated advanced oesophageal cancer,";

// Unbound results retained at paper level:
// - 38565886-dcr, 38565886-dor-median, 38565886-dor-hr: disease control rate and duration of response have no matching endpoint family.
// - 38607538-ets-20-rate, 38607538-dpr-60-rate, 38607538-shrink-9w, 38607538-shrink-max: tumour-shrinkage thresholds have no matching endpoint family.
// - 12 earlier-cut 38607538-* rows are superseded by PMID 42047965 (five-year Japanese follow-up in pool 491), whose head claims already cite only 42047965-*.
// - 31 long-term 38583574-* rows supersede pool 100's 2020 RADICALS-RT rows; their head claims in pool 100 are updated in place to cite these 38583574-* results.
const readings: Reading[] = [
  // --- PMID 38565886 (Pan et al., NCT03950154) ---
  ["38565886-pfs-hr", "pan", "progression-free-survival", "panOpen", `${pan} adding autologous PD1-T cells to first-line XELOX plus bevacizumab gave a stratified hazard ratio for progression or death of 0.60 (95% confidence interval 0.40 to 0.88, p = 0.009) among 202 patients.`],
  ["38565886-pfs-median", "pan", "progression-free-survival", "panOpen", `${pan} median progression-free survival was 14.8 months (95% confidence interval 11.6 to 18.0) with PD1-T cells plus XELOX and bevacizumab (100 patients) versus 9.9 months (95% confidence interval 8.0 to 11.8) with XELOX plus bevacizumab alone (102 patients).`],
  ["38565886-pfs-events", "pan", "progression-free-survival", "panOpen", `${pan} disease progression or death occurred in 50 of 100 patients assigned PD1-T cells plus XELOX and bevacizumab versus 60 of 102 assigned XELOX plus bevacizumab alone.`],
  ["38565886-pfs-sens-both", "pan", "progression-free-survival", "panSens", `${pan} counting discontinuation followed by new anticancer therapy without documented progression as progression in both arms gave a progression-free survival hazard ratio of 0.62 (95% confidence interval 0.44 to 0.90, p = 0.010) among 202 patients.`],
  ["38565886-pfs-sens-imm", "pan", "progression-free-survival", "panSens", `${pan} counting discontinuation followed by new anticancer therapy as progression only in the immunotherapy arm and censoring control patients gave a progression-free survival hazard ratio of 0.69 (95% confidence interval 0.47 to 1.00, p = 0.047) among 202 patients.`],
  ["38565886-pfs-pmmr-hr", "panPmmr", "progression-free-survival", "panSub", `${pan} among 173 patients with mismatch repair-proficient tumours, adding PD1-T cells to XELOX plus bevacizumab gave a progression-free survival hazard ratio of 0.62 (95% confidence interval 0.41 to 0.94).`],
  ["38565886-pfs-int-ras", "pan", "progression-free-survival", "panInt", `${pan} a post hoc Cox interaction test found no clear heterogeneity in the progression-free survival effect of adding PD1-T cells by RAS mutation status (p = 0.339).`],
  ["38565886-pfs-int-braf", "pan", "progression-free-survival", "panInt", `${pan} a post hoc Cox interaction test found no clear heterogeneity in the progression-free survival effect of adding PD1-T cells by BRAF mutation status (p = 0.849).`],
  ["38565886-pfs-int-mmr", "pan", "progression-free-survival", "panInt", `${pan} a post hoc Cox interaction test found no clear heterogeneity in the progression-free survival effect of adding PD1-T cells by mismatch repair status (p = 0.237).`],
  ["38565886-os-hr", "pan", "overall-survival", "panOs", `${pan} adding autologous PD1-T cells to XELOX plus bevacizumab gave a stratified overall survival hazard ratio of 0.57 (95% confidence interval 0.33 to 0.98, p = 0.043) based on 56 deaths among 202 patients.`],
  ["38565886-os-median", "pan", "overall-survival", "panOs", `${pan} median overall survival was not reached among 100 patients assigned PD1-T cells plus XELOX and bevacizumab versus 25.6 months (95% confidence interval 18.3 to 32.8) among 102 patients assigned XELOX plus bevacizumab alone.`],
  ["38565886-os-deaths", "pan", "overall-survival", "panOs", `${pan} by data cutoff, 21 of 100 patients assigned PD1-T cells plus XELOX and bevacizumab had died versus 35 of 102 assigned XELOX plus bevacizumab alone.`],
  ["38565886-orr", "pan", "objective-response", "panOpen", `${pan} confirmed objective responses occurred in 54 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 48 of 102 with XELOX plus bevacizumab alone (p = 0.324).`],
  ["38565886-cr", "pan", "complete-response", "panOpen", `${pan} confirmed complete responses occurred in 3 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 2 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-maintenance", "pan", "treatment-received", "panConduct", `${pan} 62 of 100 patients assigned PD1-T cells plus XELOX and bevacizumab versus 63 of 102 assigned XELOX plus bevacizumab alone continued to capecitabine and bevacizumab maintenance therapy.`],
  ["38565886-disc-pd", "pan", "treatment-discontinuation", "panConduct", `${pan} 40 of 100 patients assigned PD1-T cells plus XELOX and bevacizumab versus 54 of 102 assigned XELOX plus bevacizumab alone discontinued study treatment for disease progression.`],
  ["38565886-subsequent-tx", "pan", "treatment-received", "panConduct", `${pan} among patients who discontinued study treatment, 56 of 75 in the PD1-T cell group versus 66 of 83 in the control group received subsequent anticancer therapy.`],
  ["38565886-trae-any", "pan", "adverse-event", "panSafety", `${pan} any-grade treatment-related adverse events affected 94 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 98 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-trae-g3plus", "pan", "adverse-event", "panSafety", `${pan} grade 3 or higher treatment-related adverse events affected 20 of 100 patients (20.0%) with PD1-T cells plus XELOX and bevacizumab versus 24 of 102 (23.5%) with XELOX plus bevacizumab alone.`],
  ["38565886-trae-disc", "pan", "treatment-discontinuation", "panDisc", `${pan} treatment-related adverse events led to treatment discontinuation in 7 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 4 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-sae-any", "pan", "adverse-event", "panSafety", `${pan} all-cause serious adverse events occurred in 13 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 15 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-trae-deaths", "pan", "adverse-event", "panSafety", `${pan} no toxicity-related deaths occurred in either arm (0 of 100 with PD1-T cells plus XELOX and bevacizumab versus 0 of 102 with XELOX plus bevacizumab alone).`],
  ["38565886-ae-leukopenia-g3plus", "pan", "adverse-event", "panSafety", `${pan} grade 3 or higher treatment-related leukopenia occurred in 6 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 5 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-ae-hfs-g3plus", "pan", "adverse-event", "panSafety", `${pan} grade 3 or higher treatment-related hand-foot syndrome occurred in 4 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 4 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-ae-diarrhea-g3plus", "pan", "adverse-event", "panSafety", `${pan} grade 3 or higher treatment-related diarrhoea occurred in 2 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 5 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-ae-thrombocytopenia-g3plus", "pan", "adverse-event", "panSafety", `${pan} grade 3 or higher treatment-related thrombocytopenia occurred in 2 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 4 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-ae-anemia-g3plus", "pan", "adverse-event", "panSafety", `${pan} grade 3 or higher treatment-related anaemia occurred in 3 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 2 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-ae-allergy-g3plus", "pan", "adverse-event", "panSafety", `${pan} grade 3 or higher treatment-related allergy occurred in 3 of 100 patients with PD1-T cells plus XELOX and bevacizumab versus 3 of 102 with XELOX plus bevacizumab alone.`],
  ["38565886-pd1t-g3-pneumonia", "panImm", "adverse-event", "panSafety", `${pan} 1 of 100 patients in the PD1-T cell group experienced grade 3 pneumonia considered possibly related to PD1-T cell therapy.`],

  // --- PMID 38583574 (RADICALS-RT long-term: new endpoints beyond pool 100) ---
  ["38583574-ffdm-hr", "rad", "distant-metastasis", "radPrimary", `${rad} the primary freedom-from-distant-metastasis hazard ratio for adjuvant versus early salvage radiotherapy was 0.681 (95% confidence interval 0.432 to 1.072, p = 0.095) based on 80 events among 1,396 men. The interval crosses no effect.`],
  ["38583574-ffdm-events", "rad", "distant-metastasis", "radPrimary", `${rad} distant metastasis or death from prostate cancer occurred in 32 of 697 men assigned adjuvant radiotherapy versus 48 of 699 assigned an early salvage radiotherapy policy, a difference that was not statistically significant.`],
  ["38583574-ffdm-10y", "rad", "distant-metastasis", "radPrimary", `${rad} estimated 10-year freedom from distant metastases was 92.7% among 697 men assigned adjuvant radiotherapy versus 89.6% among 699 assigned an early salvage policy, a difference that was not statistically significant.`],
  ["38583574-ffdm-sens-hr", "rad", "distant-metastasis", "radSens", `${rad} a sensitivity analysis including suspicious unconfirmed metastases gave a freedom-from-distant-metastasis hazard ratio of 0.830 (95% confidence interval 0.541 to 1.272, p = 0.392) among 1,396 men. The interval crosses no effect.`],
  ["38583574-ffdm-sens-10y", "rad", "distant-metastasis", "radSens", `${rad} in the sensitivity analysis including suspicious unconfirmed metastases, estimated 10-year metastasis-free survival was 91.6% among 697 men assigned adjuvant radiotherapy versus 89.1% among 699 assigned early salvage.`],
  ["38583574-os-hr", "rad", "overall-survival", "radOs", `${rad} the overall survival hazard ratio for adjuvant versus early salvage radiotherapy was 0.980 (95% confidence interval 0.667 to 1.440, p = 0.917) based on 109 deaths among 1,396 men. The interval crosses no effect.`],
  ["38583574-os-events", "rad", "overall-survival", "radOs", `${rad} 52 of 697 men assigned adjuvant radiotherapy and 57 of 699 assigned an early salvage radiotherapy policy had died by the end of follow-up.`],
  ["38583574-os-10y", "rad", "overall-survival", "radOs", `${rad} estimated 10-year overall survival was 87.6% among 697 men assigned adjuvant radiotherapy versus 87.4% among 699 assigned an early salvage policy.`],
  ["38583574-pcsm-hr", "rad", "prostate-cancer-mortality", "radPcsm", `${rad} the prostate cancer-specific mortality hazard ratio for adjuvant versus early salvage radiotherapy was 0.330 (95% confidence interval 0.107 to 1.023, log-rank p = 0.044) based on 17 deaths among 1,396 men. The confidence interval crosses no effect.`],
  ["38583574-pcsm-events", "rad", "prostate-cancer-mortality", "radPcsm", `${rad} 4 of 697 men assigned adjuvant radiotherapy versus 13 of 699 assigned an early salvage policy died directly from prostate cancer.`],
  ["38583574-pcsm-10y", "rad", "prostate-cancer-mortality", "radPcsm", `${rad} estimated 10-year freedom from prostate cancer death was 99.2% among 697 men assigned adjuvant radiotherapy versus 97.1% among 699 assigned an early salvage policy.`],
  ["38583574-bpfs-10y", "rad", "biochemical-or-clinical-failure", "radBpfs", `${rad} estimated 10-year biochemical progression-free survival was 76.4% among 697 men assigned adjuvant radiotherapy versus 75.0% among 699 assigned an early salvage policy.`],
  ["38583574-hormone-10y", "rad", "treatment-received", "radHt10", `${rad} estimated 10-year freedom from non-protocol hormone therapy was 88.9% among 697 men assigned adjuvant radiotherapy versus 85.4% among 699 assigned an early salvage policy.`],

  // --- PMID 38607410 (INO-VATE molecular profile) ---
  ["38607410-mol-crcri", "ino", "complete-response", "inoMol", `${ino} complete remission with or without incomplete count recovery occurred in 74.4% of 43 patients on inotuzumab ozogamicin versus 33.3% of 48 on standard chemotherapy (p < 0.0001).`],
  ["38607410-bcr-like-crcri", "inoPhNeg", "complete-response", "inoBcrLike", `${ino} among patients with BCR::ABL1-like ALL, complete remission with or without incomplete count recovery occurred in 6 of 7 patients on inotuzumab ozogamicin versus 0 of 5 on standard chemotherapy (reported p = 0.0076).`],
  ["38607410-bcr-like-mrd", "inoPhNegSingle", "mrd-negativity", "inoMrd", `${ino} all 6 of 6 responding patients with BCR::ABL1-like ALL treated with inotuzumab ozogamicin achieved measurable residual disease negativity.`],
  ["38607410-bcr-pos-mrd", "inoPhPos", "mrd-negativity", "inoMrd", `${ino} among responding patients with BCR::ABL1-positive ALL, measurable residual disease negativity occurred in 4 of 4 on inotuzumab ozogamicin versus 1 of 4 on standard chemotherapy.`],
  ["38607410-tp53-crcri", "ino", "complete-response", "inoSub", `${ino} among patients with TP53-altered ALL, complete remission with or without incomplete count recovery occurred in 5 of 5 patients on inotuzumab ozogamicin versus 1 of 8 on standard chemotherapy (p = 0.0047).`],
  ["38607410-t315i-crcri", "inoPhPos", "complete-response", "inoSub", `${ino} among patients with BCR::ABL1-positive ALL and an ABL1 T315I mutation, complete remission with or without incomplete count recovery occurred in 1 of 3 patients on inotuzumab ozogamicin versus 3 of 6 on standard chemotherapy.`],
  ["38607410-hr-neg-crcri", "inoPhNeg", "complete-response", "inoSub", `${ino} in the high-risk BCR::ABL1-negative group, complete remission with or without incomplete count recovery occurred in 10 of 12 patients on inotuzumab ozogamicin versus 2 of 19 on standard chemotherapy (p < 0.0001).`],
  ["38607410-hr-neg-pfs", "inoPhNeg", "progression-free-survival", "inoPfs", `${ino} in the high-risk BCR::ABL1-negative group, the progression-free survival hazard ratio for inotuzumab ozogamicin versus standard chemotherapy was 0.236 (97.5% confidence interval 0.081 to 0.686).`],
  ["38607410-low-blast-pfs", "ino", "progression-free-survival", "inoPfs", `${ino} among 25 patients with low-blast unclassifiable samples, the progression-free survival hazard ratio for inotuzumab ozogamicin versus standard chemotherapy was 0.276 (97.5% confidence interval 0.086 to 0.884).`],

  // --- PMID 38607538 (KEYNOTE-590 Japan 1-year extended follow-up: non-superseded endpoints) ---
  ["38607538-jp-os-24", "jp", "overall-survival", "jp24", `${jp} estimated 24-month overall survival was 41.9% among 74 patients assigned pembrolizumab plus chemotherapy versus 34.3% among 67 assigned placebo plus chemotherapy.`],
  ["38607538-sq-os-24", "jpSq", "overall-survival", "jp24", `${jp} among patients with squamous cell carcinoma, estimated 24-month overall survival was 43.3% (67 patients) with pembrolizumab plus chemotherapy versus 33.9% (59 patients) with placebo plus chemotherapy.`],
  ["38607538-high-os-24", "jpHigh", "overall-survival", "jp24", `${jp} among patients with a PD-L1 combined positive score of at least 10, estimated 24-month overall survival was 39.6% (48 patients) with pembrolizumab plus chemotherapy versus 22.2% (36 patients) with placebo plus chemotherapy.`],
  ["38607538-both-os-24", "jpBoth", "overall-survival", "jp24", `${jp} among patients with squamous cell carcinoma and a PD-L1 combined positive score of at least 10, estimated 24-month overall survival was 38.6% (44 patients) with pembrolizumab plus chemotherapy versus 18.8% (32 patients) with placebo plus chemotherapy.`],
  ["38607538-jp-pfs-24", "jp", "progression-free-survival", "jp24", `${jp} estimated 24-month progression-free survival was 19.0% among 74 patients assigned pembrolizumab plus chemotherapy versus 2.3% among 67 assigned placebo plus chemotherapy.`],
  ["38607538-sq-pfs-24", "jpSq", "progression-free-survival", "jp24", `${jp} among patients with squamous cell carcinoma, estimated 24-month progression-free survival was 21.4% (67 patients) with pembrolizumab plus chemotherapy versus 2.7% (59 patients) with placebo plus chemotherapy.`],
  ["38607538-high-pfs-24", "jpHigh", "progression-free-survival", "jp24", `${jp} among patients with a PD-L1 combined positive score of at least 10, estimated 24-month progression-free survival was 21.3% (48 patients) with pembrolizumab plus chemotherapy versus 0% (36 patients) with placebo plus chemotherapy.`],
  ["38607538-ets-os-hr", "jpEts", "overall-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm (74 patients), early tumour shrinkage of at least 20% versus less than 20% was associated with an overall survival hazard ratio of 0.23 (95% confidence interval 0.12 to 0.42).`],
  ["38607538-ets-os-median", "jpEts", "overall-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm, median overall survival was 28.4 months (55 patients) with early tumour shrinkage of at least 20% versus 6.4 months (19 patients) with less than 20%.`],
  ["38607538-ets-pfs-hr", "jpEts", "progression-free-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm (74 patients), early tumour shrinkage of at least 20% versus less than 20% was associated with a progression-free survival hazard ratio of 0.24 (95% confidence interval 0.13 to 0.43).`],
  ["38607538-ets-pfs-median", "jpEts", "progression-free-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm, median progression-free survival was 8.2 months (55 patients) with early tumour shrinkage of at least 20% versus 3.9 months (19 patients) with less than 20%.`],
  ["38607538-dpr-os-hr", "jpDpr", "overall-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm (74 patients), maximum tumour shrinkage of at least 60% versus less than 60% was associated with an overall survival hazard ratio of 0.37 (95% confidence interval 0.20 to 0.68).`],
  ["38607538-dpr-os-median", "jpDpr", "overall-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm, median overall survival was 35.8 months (31 patients) with maximum tumour shrinkage of at least 60% versus 13.9 months (43 patients) with less than 60%.`],
  ["38607538-dpr-pfs-hr", "jpDpr", "progression-free-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm (74 patients), maximum tumour shrinkage of at least 60% versus less than 60% was associated with a progression-free survival hazard ratio of 0.24 (95% confidence interval 0.13 to 0.43).`],
  ["38607538-dpr-pfs-median", "jpDpr", "progression-free-survival", "jpEts", `${jp} within the pembrolizumab plus chemotherapy arm, median progression-free survival was 12.2 months (31 patients) with maximum tumour shrinkage of at least 60% versus 4.3 months (43 patients) with less than 60%.`],
  ["38607538-trae-disc", "jp", "treatment-discontinuation", "jpSafety", `${jp} treatment-related adverse events led to discontinuation in 16 of 74 patients with pembrolizumab plus chemotherapy versus 12 of 67 with placebo plus chemotherapy.`],
  ["38607538-imae-disc", "jp", "treatment-discontinuation", "jpImaeDisc", `${jp} immune-mediated adverse events or infusion reactions led to discontinuation in 7 patients (9.5%) with pembrolizumab plus chemotherapy versus 2 of 67 (3.0%) with placebo plus chemotherapy.`],
  ["38607538-trae-g3to5", "jp", "adverse-event", "jpSafety", `${jp} grade 3 to 5 treatment-related adverse events occurred in 55 of 74 patients with pembrolizumab plus chemotherapy versus 41 of 67 with placebo plus chemotherapy.`],
  ["38607538-imae-g3to5", "jp", "adverse-event", "jpSafety", `${jp} grade 3 to 5 immune-mediated adverse events or infusion reactions occurred in 10 of 74 patients with pembrolizumab plus chemotherapy versus 1 of 67 with placebo plus chemotherapy.`],
  ["38607538-ae-neutrophil-g3plus", "jp", "adverse-event", "jpSafety", `${jp} grade 3 or higher treatment-related decreased neutrophil count occurred in 29 of 74 patients with pembrolizumab plus chemotherapy versus 22 of 67 with placebo plus chemotherapy.`],
  ["38607538-ae-wbc-g3plus", "jp", "adverse-event", "jpSafety", `${jp} grade 3 or higher treatment-related decreased white blood cell count occurred in 14 of 74 patients with pembrolizumab plus chemotherapy versus 6 of 67 with placebo plus chemotherapy.`],
  ["38607538-ae-anemia-g3plus", "jp", "adverse-event", "jpSafety", `${jp} grade 3 or higher treatment-related anaemia occurred in 11 of 74 patients with pembrolizumab plus chemotherapy versus 11 of 67 with placebo plus chemotherapy.`],
  ["38607538-ae-hyponatremia-g3plus", "jp", "adverse-event", "jpSafety", `${jp} grade 3 or higher treatment-related hyponatraemia occurred in 9 of 74 patients with pembrolizumab plus chemotherapy versus 8 of 67 with placebo plus chemotherapy.`],
  ["38607538-ae-pneumonitis-g3plus", "jp", "adverse-event", "jpSafety", `${jp} grade 3 or higher immune-mediated pneumonitis occurred in 3 of 74 patients with pembrolizumab plus chemotherapy versus 1 of 67 with placebo plus chemotherapy.`],
  ["38607538-ae-skin-g3plus", "jp", "adverse-event", "jpSafety", `${jp} grade 3 or higher immune-mediated severe skin reactions occurred in 4 of 74 patients with pembrolizumab plus chemotherapy versus 0 of 67 with placebo plus chemotherapy.`],
  ["38607538-ae-colitis-g3plus", "jp", "adverse-event", "jpSafety", `${jp} grade 3 or higher immune-mediated colitis occurred in 2 of 74 patients with pembrolizumab plus chemotherapy versus 0 of 67 with placebo plus chemotherapy.`],
];

export const pool542 = definePool({
  pool: 542,
  results: batch,
  additions,
  designs,
  limits,
  rules: {
    kind: (r, c) => {
      if (r.endpointType === "safety") return "safety";
      if (r.groupBasis === "observed-outcome") return "prognosis";
      if (c.design.comparatorKind === "none") return "rate";
      if (c.endpoint === "treatment-received" || c.endpoint === "treatment-discontinuation") return "rate";
      return descriptiveAnalysis(r) ? "rate" : "effect";
    },
    inference: (r, c) => {
      if (r.groupBasis === "observed-outcome") return "prognostic-association";
      if (c.design.comparatorKind === "none") return "single-arm";
      if (r.endpointType === "safety" || c.endpoint === "treatment-received" || c.endpoint === "treatment-discontinuation") return "rate-description";
      if (r.subgroup?.formedAt === "after-randomization") return "observational-comparison";
      return r.subgroup ? "randomized-subgroup" : "randomized-comparison";
    },
    uncontrolled: {
      when: (_r, c) => c.design.comparatorKind === "none",
      note: "This analysis has no concurrent control arm.",
    },
  },
  readings,
});
