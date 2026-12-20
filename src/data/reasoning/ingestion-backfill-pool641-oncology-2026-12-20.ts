import batch from "../paper-results-fulltext-pool641-oncology-2026-12-20.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";

const regimen = { intervention: ["pevonedistat", "azacitidine"], comparator: ["azacitidine"] };
const surgery = { kind: "procedure", id: "cytoreductive-surgery" } as const;
const mixed = [{ cancer: "mds" }, { cancer: "cmml" }, { cancer: "aml" }];
const efs = "35728048-efs";
const mixedNote = "The trial pooled higher-risk MDS with higher-risk CMML and low-blast AML.";
const mixedOutcomes = [
  ["35728048-os", "overall-survival", "In PANTHER, the hazard ratio for death with pevonedistat plus azacitidine versus azacitidine alone was 0.881 (95% CI 0.697 to 1.115) across newly diagnosed higher-risk MDS, higher-risk CMML and low-blast AML."],
  ["35728048-safety-2", "adverse-event", "In PANTHER, 200 of 223 people on pevonedistat plus azacitidine and 191 of 220 on azacitidine alone had a grade 3 or higher adverse event during treatment for higher-risk MDS, higher-risk CMML or low-blast AML."],
  ["35728048-safety-6", "treatment-discontinuation", "In PANTHER, treatment-emergent adverse events led 67 of 223 people on pevonedistat plus azacitidine and 57 of 220 on azacitidine alone to stop treatment for higher-risk MDS, higher-risk CMML or low-blast AML."],
] as const;
const additions = {
  "cll-treatment": {
    cohorts: [{id:"p641-cll",description:"CLL14 combination arm with exposure and response data",n:203,trial:"cll14"}],
    bindings: [], claims: [], defeaters: [],
  },
  "ovarian-maintenance": {
    cohorts: [{id:"p641-kov",description:"KOV-HIPEC-01 randomised cohort",n:184,trial:"lim-ovarian-hipec"}],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-nsclc": {
    cohorts: [
      {id:"p641-oak",description:"OAK participants treated with baseline NLR available",n:1175,trial:"oak"},
      {id:"p641-oak-0",description:"Atezolizumab",n:600,containedIn:"p641-oak"},
      {id:"p641-oak-1",description:"Docetaxel",n:575,containedIn:"p641-oak"},
      {id:"p641-oak-neg",description:"OAK after excluding EGFR/ALK-positive tumours",containedIn:"p641-oak"},
      {id:"p641-oak-0-neg",description:"Restricted atezolizumab analysis",n:537,containedIn:["p641-oak-0","p641-oak-neg"]},
      {id:"p641-oak-1-neg",description:"Restricted docetaxel analysis",n:526,containedIn:["p641-oak-1","p641-oak-neg"]},
    ], bindings: [], claims: [], defeaters: [],
  },
  "aml-mds-treatment": {
    cohorts: [
      {id:"p641-itt",description:"PANTHER randomised population",n:454,trial:"nct03268954"},
      {id:"p641-mds",description:"Higher-risk MDS",n:324,containedIn:"p641-itt"},
      {id:"p641-cycles-3",description:"MDS receiving more than three cycles",containedIn:"p641-mds"},
      {id:"p641-cycles-6",description:"MDS receiving more than six cycles",containedIn:"p641-cycles-3"},
      {id:"p641-aml",description:"Low-blast AML",n:103,containedIn:"p641-itt"},
      {id:"p641-cmml",description:"Higher-risk CMML",n:27,containedIn:"p641-itt"},
      {id:"p641-safety",description:"PANTHER participants who received study treatment",containedIn:"p641-itt"},
      {id:"p641-itt-dependent",description:"Transfusion dependent at entry",containedIn:"p641-itt"},
      {id:"p641-mds-dependent",description:"MDS with transfusion dependence",containedIn:["p641-mds","p641-itt-dependent"]},
    ],
    bindings: [{result:efs,population:mixed,endpoint:"event-free-survival",...regimen,comparatorKind:"active"},
      ...mixedOutcomes.map(([result,endpoint]) => ({ result, endpoint, population:mixed, ...regimen, comparatorKind:"active" as const })),
    ],
    claims: [{
      id:"p641-panther-efs",kind:"effect",situation:{cancer:"mds"},...regimen,
      statement:"In PANTHER, the event-free survival hazard ratio for pevonedistat plus azacitidine versus azacitidine alone was 0.968 (95% CI 0.757 to 1.238) across newly diagnosed higher-risk MDS, higher-risk CMML and low-blast AML.",
      outcome:{endpoint:"event-free-survival",timeOrigin:"randomization"},
      evidence:[{result:efs,direction:"supports",inference:"randomized-comparison",applicability:{imprecise:"The confidence interval crosses no effect.",cancer:mixedNote}}],
    }, ...mixedOutcomes.map(([result,endpoint,statement]) => ({
      id:result+"-claim", statement, situation:{cancer:"mds"}, ...regimen,
      kind:endpoint==="overall-survival" ? "rate" as const : "safety" as const,
      outcome:{endpoint, ...(endpoint==="overall-survival" ? {timeOrigin:"randomization" as const} : {})},
      evidence:[{result,direction:"supports" as const,inference:endpoint==="overall-survival" ? "randomized-comparison" as const : "randomized-subgroup" as const,applicability:{cancer:mixedNote}}],
    }))],
    defeaters:[...mixedOutcomes.map(([result,endpoint]) => ({
      id:result+"-limit", target:{claim:result+"-claim"},kind:"undermining" as const,status:"residual" as const,basis:{result},
      statement:endpoint==="overall-survival" ? "The trial missed its primary endpoint. This survival analysis is descriptive and the interval crosses no effect." : "The trial missed its primary endpoint. These figures cover people who received treatment, and events during treatment may have other causes.",
    })),{id:"p641-panther-efs-limit",target:{claim:"p641-panther-efs"},kind:"undermining",status:"residual",basis:{result:efs},statement:"The interval crosses no effect. The trial counted transformation to acute myeloid leukaemia only for people who did not have it at entry."}],
  },
} satisfies SliceAdditions;
export const pool641 = definePool({
  pool:641, results:batch, additions,
  designs:{
    cll:{slice:"cll-treatment",population:{cancer:"cll",cllLine:["first-line"]},intervention:["venetoclax","obinutuzumab"],comparatorKind:"none"},
    hip:{slice:"ovarian-maintenance",population:{cancer:"ovarian"},intervention:[surgery,{kind:"procedure",id:"hipec"}],comparator:[surgery],comparatorKind:"active"},
    atezo:{slice:"metastatic-nsclc",population:{cancer:"nsclc"},intervention:["atezolizumab"],comparatorKind:"none"},
    doc:{slice:"metastatic-nsclc",population:{cancer:"nsclc"},intervention:["docetaxel"],comparatorKind:"none"},
    mds:{slice:"aml-mds-treatment",population:{cancer:"mds"},...regimen,comparatorKind:"active"},
    aml:{slice:"aml-mds-treatment",population:{cancer:"aml",amlSetting:["newly-diagnosed"]},...regimen,comparatorKind:"active"},
  },
  limits:{
    cll:"This analysis included only people with exposure data who received both drugs.",
    hip:"Fewer participants answered later questionnaires. A non-significant test cannot establish equal quality of life.",
    oak:"This post hoc comparison used measured blood counts. Other differences between patients could explain some of the association.",
    primary:"The trial missed its primary endpoint. The confidence interval crosses no effect.",
    secondary:"The trial missed its primary endpoint, so this survival comparison is descriptive.",
  },
  rules:{
    applicability:(r): Record<string, string> => r.id==="35728048-aml-os" ? { subgroup:"The low-blast AML analysis covers only one disease subgroup and is descriptive after the primary endpoint was missed." } : r.analysis==="primary" ? { imprecise:"The confidence interval crosses no effect." } : {},
    kind:(r)=>r.endpointType==="safety"?"safety":r.analysis==="primary"?"effect":r.analysis==="post-hoc"?"prognosis":"rate",
    inference:(r)=>r.endpointType==="safety"?"single-arm":r.analysis==="post-hoc"?"prognostic-association":r.analysis==="primary"?"randomized-comparison":"randomized-subgroup",
    uncontrolled:{when:r=>r.endpointType==="safety",note:"There was no concurrent control in this analysis."},
  },
  readings:[
    ["35708885-neut","cll","adverse-event","cll","In CLL14, 118 of 203 people receiving first-line venetoclax plus obinutuzumab for chronic lymphocytic leukaemia had grade 3 or higher neutropenia."],
    ["35708885-throm","cll","adverse-event","cll","In CLL14, 30 of 203 people receiving first-line venetoclax plus obinutuzumab for chronic lymphocytic leukaemia had grade 3 or higher thrombocytopenia."],
    ["35708885-inf","cll","adverse-event","cll","In CLL14, 39 of 203 people receiving first-line venetoclax plus obinutuzumab for chronic lymphocytic leukaemia had grade 3 or higher infections."],
    ["35708885-sae","cll","adverse-event","cll","In CLL14, 96 of 203 people receiving first-line venetoclax plus obinutuzumab for chronic lymphocytic leukaemia had serious adverse events."],
    ["35712968-summary","hip","quality-of-life","hip","KOV-HIPEC-01 found no statistically significant difference in overall quality of life scores over time after ovarian cancer surgery with or without heated abdominal chemotherapy (P = 0.56)."],
    ["35712968-global","hip","quality-of-life","hip","KOV-HIPEC-01 found no statistically significant difference in global health scores after ovarian cancer surgery with or without heated abdominal chemotherapy (P = 0.82)."],
    ["35727053-os-0","atezo","overall-survival","oak","In OAK participants with previously treated advanced non-small cell lung cancer taking atezolizumab, the adjusted hazard ratio for death with a high versus low baseline neutrophil to lymphocyte ratio was 1.64 (95% CI 1.35 to 2.01)."],
    ["35727053-os-1","doc","overall-survival","oak","In OAK participants with previously treated advanced non-small cell lung cancer taking docetaxel, the adjusted hazard ratio for death with a high versus low baseline neutrophil to lymphocyte ratio was 1.32 (95% CI 1.08 to 1.60)."],
    ["35728048-mds-efs","mds","event-free-survival","primary","In PANTHER participants with higher-risk MDS, the event-free survival hazard ratio for pevonedistat plus azacitidine versus azacitidine alone was 0.887 (95% CI 0.659 to 1.193)."],
    ["35728048-mds-os","mds","overall-survival","secondary","In PANTHER participants with higher-risk MDS, the hazard ratio for death with pevonedistat plus azacitidine versus azacitidine alone was 0.785 (95% CI 0.593 to 1.039)."],
    ["35728048-aml-os","aml","overall-survival","secondary","In PANTHER participants with newly diagnosed low-blast AML, the hazard ratio for death with pevonedistat plus azacitidine versus azacitidine alone was 1.107 (95% CI 0.694 to 1.765)."],
  ],
});
