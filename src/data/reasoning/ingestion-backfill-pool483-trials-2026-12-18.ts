import batch from "../paper-results-fulltext-pool483-trials-2026-12-18.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const additions = {
  "metastatic-colorectal": {
    cohorts: [
      { id: "p483-triplete", trial: "triplete", description: "TRIPLETE, all randomly assigned patients", n: 435 },
      { id: "p483-triplete-safety", trial: "triplete", description: "TRIPLETE, first-line safety population", n: 431, containedIn: "p483-triplete" },
      { id: "p483-triplete-r0", trial: "triplete", description: "TRIPLETE, secondary surgery with no residual tumour", n: 129, containedIn: "p483-triplete" },
      { id: "p483-triplete-later", trial: "triplete", description: "TRIPLETE, subsequent systemic treatment after progression", containedIn: "p483-triplete" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "her2-residual": {
    cohorts: [
      { id: "p483-neo", trial: "neocarhp", description: "neoCARHP, all women randomly assigned", n: 774 },
      { id: "p483-neo-treated", trial: "neocarhp", description: "neoCARHP, women who received at least one dose", n: 766, containedIn: "p483-neo" },
      { id: "p483-neo-pp", trial: "neocarhp", description: "neoCARHP, completed planned treatment without major deviations and had evaluable pathology", containedIn: "p483-neo-treated" },
      { id: "p483-neo-positive", trial: "neocarhp", description: "neoCARHP, treated women with hormone receptor-positive disease", n: 480, containedIn: "p483-neo-treated" },
      { id: "p483-neo-negative", trial: "neocarhp", description: "neoCARHP, treated women with hormone receptor-negative disease", n: 286, containedIn: "p483-neo-treated" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
  "nsclc-resected": {
    cohorts: [
      { id: "p483-nallc-enrolled", trial: "nallc", description: "NALLC, initially enrolled", n: 349 },
      { id: "p483-nallc", trial: "nallc", description: "NALLC, survival update excluding baseline-only records", n: 334, containedIn: "p483-nallc-enrolled" },
      { id: "p483-nallc-ib", trial: "nallc", description: "NALLC, pathological stage Ib", n: 148, containedIn: "p483-nallc" },
      { id: "p483-nallc-site", trial: "nallc", description: "NALLC, recurrence site analysis", n: 180, containedIn: "p483-nallc" },
      { id: "p483-nallc-cns", trial: "nallc", description: "NALLC, central nervous system metastasis at recurrence", n: 40, containedIn: "p483-nallc-site" },
      { id: "p483-nallc-known", trial: "nallc", description: "NALLC, known subsequent treatment status", n: 234, containedIn: "p483-nallc" },
      { id: "p483-nallc-users", trial: "nallc", description: "NALLC, subsequent herbal treatment users", n: 165, containedIn: "p483-nallc-known" },
      { id: "p483-nallc-nonusers", trial: "nallc", description: "NALLC, no subsequent herbal treatment", n: 69, containedIn: "p483-nallc-known" },
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;

const taxane = { kind: "strategy", id: "taxane-chemotherapy" } as const;
const breast = {
  slice: "her2-residual",
  population: { cancer: "breast-cancer", phase: ["neoadjuvant"], clinicalStage: ["II", "III"], receptorStatus: ["her2-positive"] },
  intervention: [taxane, "trastuzumab", "pertuzumab"], comparator: [taxane, "carboplatin", "trastuzumab", "pertuzumab"], comparatorKind: "active",
} as const;
const chemo = { kind: "strategy", id: "platinum-doublet-chemotherapy", qualifier: "vinorelbine with cisplatin or carboplatin" } as const;
const lung = {
  slice: "nsclc-resected",
  population: { cancer: "nsclc", phase: ["adjuvant-after-primary-surgery"], lungStage: ["IB", "IIA", "IIB", "IIIA"], adjuvantChemotherapy: ["given"] },
  intervention: [chemo, { kind: "strategy", id: "nallc-herbal-granules" }], comparator: [chemo, { kind: "strategy", id: "matched-placebo" }], comparatorKind: "active",
} as const;
const designs = {
  triplete: {
    slice: "metastatic-colorectal",
    population: { cancer: "colorectal", phase: ["metastatic-first-line"], rasStatus: ["wild-type"], brafStatus: ["wild-type"] },
    intervention: ["folfoxiri", "panitumumab"], comparator: ["folfox", "panitumumab"], comparatorKind: "active",
  },
  breast,
  positive: { ...breast, population: { ...breast.population, hormoneReceptor: ["positive"] } },
  negative: { ...breast, population: { ...breast.population, hormoneReceptor: ["negative"] } },
  lung,
  ib: { ...lung, population: { ...lung.population, lungStage: ["IB"] } },
} as const satisfies Record<string, PoolDesign>;

const limits = {
  response: "The study was open label and lacked a blinded central review. The difference in response was uncertain.",
  survival: "Survival was a secondary outcome. The study was designed to test tumour response. Later treatments may also affect survival.",
  progression: "The confidence interval crosses no effect. The trial was designed around tumour response.",
  toxicity: "The safety analysis covered first-line therapy and excluded some people assigned to the doublet. Patients did not report their quality of life.",
  pathology: "The trial tested response at surgery. Similar responses cannot establish equal long-term survival. The primary analysis excluded women who never started treatment.",
  protocol: "This sensitivity analysis selected women who completed treatment and had evaluable pathology. It cannot establish equal survival.",
  receptor: "This subgroup lies within the main analysis. The study did not establish that the effect differed by hormone receptor status.",
  taxane: "Doctors selected the taxane. Docetaxel doses differed between groups, so carboplatin alone may not explain the difference.",
  followup: "Survival was a secondary outcome. The authors excluded people who had only baseline randomisation records. The confidence interval crosses no effect.",
  immature: "Fewer deaths had occurred than planned for the final analysis. The survival update excluded people who had only baseline records.",
  stage: "This was a subgroup of the survival analysis. No interaction test established that the effect differed by stage.",
};

const crc = "In TRIPLETE for first-line RAS and BRAF wild-type metastatic colorectal cancer, modified FOLFOXIRI versus modified FOLFOX, both with panitumumab,";
const neo = "In neoCARHP for HER2-positive breast cancer before surgery, a taxane plus trastuzumab and pertuzumab without versus with carboplatin";
const nallc = "In NALLC after removal of non-small cell lung cancer, herbal granules versus placebo during chemotherapy";

export const pool483 = definePool({
  pool: 483, results: batch, additions, designs, limits,
  readings: [
    ["41505697-orr", "triplete", "objective-response", "response", `${crc} produced objective responses in 164 of 218 versus 170 of 217 people.`],
    ["41505697-orr-or", "triplete", "objective-response", "response", `${crc} gave an odds ratio for objective response of 0.84 (95% confidence interval 0.54 to 1.31).`],
    ["41505697-orr-adjusted", "triplete", "objective-response", "response", `${crc} gave an adjusted odds ratio for objective response of 0.80 (95% confidence interval 0.51 to 1.26).`],
    ["41505697-os-hr", "triplete", "overall-survival", "survival", `${crc} gave a hazard ratio for death of 0.79 (95% confidence interval 0.63 to 0.99).`],
    ["41505697-os-median", "triplete", "overall-survival", "survival", `${crc} had median overall survival of 41.1 months among 218 people versus 33.3 months among 217.`],
    ["41505697-pfs-hr", "triplete", "progression-free-survival", "progression", `${crc} gave a hazard ratio for progression or death of 0.95 (95% confidence interval 0.78 to 1.16).`],
    ["41505697-pfs-adjusted", "triplete", "progression-free-survival", "progression", `${crc} gave an adjusted hazard ratio for progression or death of 0.95 (95% confidence interval 0.78 to 1.16).`],
    ["41505697-pfs-median", "triplete", "progression-free-survival", "progression", `${crc} had median progression-free survival of 12.7 months among 218 people versus 12.4 months among 217.`],
    ["41505697-severe", "triplete", "adverse-event", "toxicity", `${crc} had severe adverse events in 156 of 218 versus 123 of 213 people.`],
    ["41505697-diarrhoea", "triplete", "adverse-event", "toxicity", `${crc} had severe diarrhoea in 54 of 218 versus 16 of 213 people.`],
    ["41505697-neutropenia", "triplete", "adverse-event", "toxicity", `${crc} had severe neutropenia in 72 of 218 versus 43 of 213 people.`],
    ["41576297-pcr", "breast", "pathologic-complete-response", "pathology", `${neo} produced a complete pathological response in 245 of 382 versus 253 of 384 women. The difference of -1.8 percentage points (95% confidence interval -8.5 to 5.0) met the -10 point non-inferiority margin.`],
    ["41576297-pcr-or", "breast", "pathologic-complete-response", "pathology", `${neo} gave an odds ratio for complete pathological response of 0.93 (95% confidence interval 0.69 to 1.25).`],
    ["41576297-pcr-pp", "breast", "pathologic-complete-response", "protocol", `${neo} gave a per-protocol difference in complete pathological response of 0.0 percentage points (95% confidence interval -6.8 to 6.8).`],
    ["41576297-pcr-positive", "positive", "pathologic-complete-response", "receptor", `${neo} produced a complete pathological response in 134 of 240 versus 141 of 240 women with hormone receptor-positive tumours.`],
    ["41576297-pcr-negative", "negative", "pathologic-complete-response", "receptor", `${neo} produced a complete pathological response in 111 of 142 versus 112 of 144 women with hormone receptor-negative tumours.`],
    ["41576297-stopped", "breast", "treatment-discontinuation", "taxane", `${neo} was stopped for any reason by 17 of 382 versus 22 of 384 women.`],
    ["41576297-any", "breast", "adverse-event", "taxane", `${neo} was associated with side effects in 357 of 382 versus 366 of 384 women.`],
    ["41576297-severe", "breast", "adverse-event", "taxane", `${neo} was associated with severe side effects in 79 of 382 versus 133 of 384 women.`],
    ["41576297-serious", "breast", "adverse-event", "taxane", `${neo} was associated with serious adverse events in 5 of 382 versus 18 of 384 women.`],
    ["41576297-neutropenia", "breast", "adverse-event", "taxane", `${neo} was associated with severe neutropenia in 26 of 382 versus 63 of 384 women.`],
    ["41576297-leukopenia", "breast", "adverse-event", "taxane", `${neo} was associated with severe leukopenia in 21 of 382 versus 57 of 384 women.`],
    ["41576297-diarrhoea", "breast", "adverse-event", "taxane", `${neo} was associated with severe diarrhoea in 10 of 382 versus 16 of 384 women.`],
    ["41589575-dfs-hr", "lung", "disease-free-survival", "followup", `${nallc} gave a hazard ratio for recurrence, metastasis or death of 0.86 (95% confidence interval 0.64 to 1.15).`],
    ["41589575-dfs-median", "lung", "disease-free-survival", "followup", `${nallc} gave median disease-free survival of 71.83 versus 43.60 months among 167 people per group.`],
    ["41589575-os-hr", "lung", "overall-survival", "immature", `${nallc} gave a hazard ratio for death of 0.83 (95% confidence interval 0.58 to 1.17).`],
    ["41589575-os-median", "lung", "overall-survival", "immature", `${nallc} had 59 versus 68 deaths among 167 people per group. Neither group reached median survival.`],
    ["41589575-dfs-two", "lung", "disease-free-survival", "followup", `${nallc} gave two-year disease-free survival of 73.60% versus 67.45% among 167 people per group.`],
    ["41589575-dfs-five", "lung", "disease-free-survival", "followup", `${nallc} gave five-year disease-free survival of 50.16% versus 44.08% among 167 people per group.`],
    ["41589575-os-five", "lung", "overall-survival", "immature", `${nallc} gave five-year overall survival of 76.15% versus 69.81% among 167 people per group.`],
    ["41589575-dfs-ib", "ib", "disease-free-survival", "stage", `${nallc} gave a hazard ratio for recurrence, metastasis or death of 0.51 (95% confidence interval 0.28 to 0.91) in the stage Ib subgroup.`],
    ["41589575-os-ib", "ib", "overall-survival", "stage", `${nallc} gave a hazard ratio for death of 0.34 (95% confidence interval 0.15 to 0.76) in the stage Ib subgroup.`],
  ],
});
