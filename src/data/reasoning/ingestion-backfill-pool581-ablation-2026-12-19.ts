import batch from "../paper-results-fulltext-pool581-ablation-2026-12-19.json";
import { definePool, descriptiveAnalysis, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const alone = { comparator: [], comparatorKind: "none" } as const;
const chemo = ["gemcitabine-nab-paclitaxel", "cisplatin"];
const designs = {
  woodward: { ...alone, slice: "breast-radiotherapy", population: { cancer: "breast-cancer", concurrentSystemicRt: ["capecitabine"] },
    intervention: ["capecitabine", {kind:"radiotherapy",id:"breast-radiotherapy"}] },
  hirbe: { ...alone, slice:"soft-tissue-sarcoma", population:{cancer:"sarcoma",clinicalStage:["IV"]},
    intervention:[{kind:"procedure",id:"tumour-ablation"}] },
  bianco: { ...alone, slice:"breast-surgery", population:{cancer:"breast-cancer",clinicalStage:["IV"]},
    intervention:[{kind:"procedure",id:"visceral-thermal-ablation"}] },
  jameson: { slice:"pancreatic-first", population:{cancer:"pancreatic",phase:["metastatic-first-line"]},
    intervention:[...chemo,{kind:"strategy",id:"supervised-ketogenic-diet"}],
    comparator:[...chemo,{kind:"strategy",id:"usual-diet"}], comparatorKind:"active" },
} as const satisfies Record<string,PoolDesign>;

const empty = {bindings:[],claims:[],defeaters:[]} as const;
const additions = {
  "breast-radiotherapy": {...empty,cohorts:[
    {id:"p581-woodward",trial:"woodward-capecitabine-radiation",n:26,description:"Women who received protocol treatment for advanced breast cancer"},
    {id:"p581-preop",containedIn:"p581-woodward",n:4,description:"Women with inoperable disease treated before surgery"},
  ]},
  "soft-tissue-sarcoma": {...empty,cohorts:[
    {id:"p581-hirbe",trial:"hirbe-sarcoma-ablation",n:8,description:"Metastatic sarcoma stable on chemotherapy before ablation"},
  ]},
  "breast-surgery": {...empty,cohorts:[
    {id:"p581-bianco",description:"Bianco, visceral metastases treated with thermal ablation"},
    {id:"p581-bianco-a",containedIn:"p581-bianco",n:43,description:"Visceral oligoprogression"},
    {id:"p581-bianco-b",containedIn:"p581-bianco",n:43,description:"Visceral oligopersistence"},
    {id:"p581-continue",containedIn:"p581-bianco-a",n:32,description:"Continued the same systemic treatment after ablation"},
  ]},
  "pancreatic-first": {...empty,cohorts:[
    {id:"p581-randomised",trial:"jameson-pancreatic-diet",n:36,description:"Randomised with untreated metastatic pancreatic cancer"},
    {id:"p581-jameson",containedIn:"p581-randomised",trial:"jameson-pancreatic-diet",n:32,description:"Evaluable participants who started chemotherapy"},
  ]},
} as const satisfies SliceAdditions;

const limits = {
  w:"The study stopped early for futility despite tumour responses. It pooled several clinical settings and analysed only women who received protocol treatment.",
  schedule:"The investigators changed the schedule because of toxicity. The groups were treated at different times and the study stopped early for futility.",
  subtype:"The study stopped early for futility. The small receptor groups may differ in prognosis regardless of treatment.",
  h:"This single centre selected people whose cancer was stable on chemotherapy and stopped recruitment early because too few people joined.",
  b:"One centre selected people for ablation. The clock started at the qualifying scan and some people changed systemic treatment after ablation.",
  continued:"This subgroup was defined by treatment decisions after ablation at a single centre. It excludes people who switched drugs.",
  local:"One centre selected patients for ablation. Response in treated lesions does not measure cancer control elsewhere.",
  j:"The small screening trial met its relaxed one-sided threshold for progression-free survival but missed conventional significance. The confidence intervals show no clear difference in progression-free or overall survival. Reviewers knew the diet assignment and the analysis excluded people who never started treatment.",
};
const trial = "In Jameson’s trial of gemcitabine, nab-paclitaxel and cisplatin for untreated metastatic pancreatic cancer";
const rt = "In Woodward’s study of capecitabine with radiotherapy for advanced breast cancer";
const sarcoma = "In Hirbe’s study of ablation for metastatic soft tissue sarcoma stable on chemotherapy";
const breast = "In Bianco’s breast cancer cohort treated with thermal ablation";
export const pool581 = definePool({
  pool:581, results:batch, additions, designs, limits,
  rules:{
    uncontrolled:{when:(_,c)=>c.design.comparatorKind==="none", note:"There was no untreated comparison group."},
    kind:(r,c)=>r.endpointType==="safety"?"safety":c.design.comparatorKind==="none"||descriptiveAnalysis(r)?"rate":"effect",
    inference:(r,c)=>c.design===designs.bianco?"observational-rate":c.design===designs.jameson?"randomized-comparison":r.groupBasis==="measured-characteristic"?"prognostic-association":r.groupBasis==="received-treatment"?"observational-comparison":"single-arm",
  },
  readings:[
    ["28843370-response","woodward","objective-response","w",`${rt}, 19 of 26 women who received protocol treatment had a partial or complete response. The study enrolled 32 women.`],
    ["28843370-tox","woodward","adverse-event","w",`${rt}, 14 of 26 women had a grade 3 side effect other than dermatitis.`],
    ["28843370-schedule","woodward","adverse-event","schedule",`${rt}, grade 3 side effects other than dermatitis affected 7 of 9 women taking capecitabine daily and 7 of 17 taking it only on radiation days.`],
    ["28843370-skin","woodward","adverse-event","w",`${rt}, 13 of 26 women had a treatment-related skin reaction of grade 3 or higher.`],
    ["28843370-os","woodward","overall-survival","w",`${rt}, estimated one-year overall survival was 54% among 26 women.`],
    ["28843370-lrfs","woodward","locoregional-recurrence-free","w",`${rt}, estimated one-year locoregional recurrence-free survival was 65% among 26 women.`],
    ["28843370-subtype-os","woodward","overall-survival","subtype",`${rt}, median overall survival was 5.1 months among 10 women with triple-negative disease and 22.8 months among 16 with other subtypes.`],
    ["28843370-subtype-os-year","woodward","overall-survival","subtype",`${rt}, estimated one-year overall survival was 20% among 10 women with triple-negative disease and 75% among 16 with other subtypes.`],
    ["28843370-subtype-lrfs-year","woodward","locoregional-recurrence-free","subtype",`${rt}, estimated one-year locoregional recurrence-free survival was 20% among 10 women with triple-negative disease and 63% among 16 with other subtypes.`],
    ["29487221-pfr","hirbe","progression-free-survival","h",`${sarcoma}, 75% of 8 participants had no progression three months after ablation.`],
    ["29487221-pfs","hirbe","progression-free-survival","h",`${sarcoma}, median progression-free survival from just before ablation was 19.74 months among 8 participants.`],
    ["29487221-os","hirbe","overall-survival","h",`${sarcoma}, median overall survival measured from before chemotherapy had not been reached among 8 participants.`],
    ["29487221-ae","hirbe","adverse-event","h",`${sarcoma}, 2 of 8 participants experienced adverse events after ablation.`],
    ["41317597-a-pfs","bianco","progression-free-survival","b",`${breast}, median progression-free survival from the scan showing limited progression in internal organs was 9.1 months among 43 people (95% CI 4.8 to 13.4).`],
    ["41317597-b-pfs","bianco","progression-free-survival","b",`${breast}, median progression-free survival from the scan showing limited persistent disease in internal organs was 16.7 months among 43 people (95% CI 11.1 to 22.2).`],
    ["41317597-continue","bianco","progression-free-survival","continued",`${breast}, median progression-free survival from the scan showing limited visceral progression was 9.1 months among 32 people who continued the same drugs (95% CI 4.5 to 13.7).`],
    ["41317597-a-cr","bianco","complete-response","local",`${breast}, 40 of 43 people with limited visceral progression had a complete imaging response in treated lesions.`],
    ["41317597-b-cr","bianco","complete-response","local",`${breast}, 38 of 43 people with limited persistent visceral disease had a complete imaging response in treated lesions.`],
    ["41317597-ae","bianco","adverse-event","local",`${breast}, ablation-related adverse events affected 3 of 43 people with limited visceral progression and 1 of 43 with limited persistent visceral disease.`],
    ["41817106-pfs-hr","jameson","progression-free-survival","j",`${trial}, 32 of 36 randomised participants were evaluable. The hazard ratio for progression or death with the supervised ketogenic diet versus usual diet was 0.53 (95% CI 0.21 to 1.37, one-sided p = 0.096).`],
    ["41817106-os-hr","jameson","overall-survival","j",`${trial}, 32 of 36 randomised participants were evaluable. The hazard ratio for death with the supervised ketogenic diet versus usual diet was 0.58 (95% CI 0.25 to 1.37, one-sided p = 0.107).`],
    ["41817106-pfs","jameson","progression-free-survival","j",`${trial}, median progression-free survival was 8.5 months with a supervised ketogenic diet and 6.2 months with usual diet among 16 evaluable participants per group.`],
    ["41817106-os","jameson","overall-survival","j",`${trial}, median overall survival was 13.7 months with a supervised ketogenic diet and 10.2 months with usual diet among 16 evaluable participants per group.`],
  ],
});
