import batch from "../paper-results-fulltext-pool584-cohorts-2026-12-19.json";
import { definePool, type PoolDesign, type SliceAdditions } from "./ingestion-pool";

const gbm = { slice: "glioblastoma-mgmt", population: { cancer: "glioblastoma", gbmSetting: ["initial"] },
  intervention: [{ kind: "strategy", id: "metabolic-programme-with-chemoradiation" }] } as const;
const designs = {
  rlt: { slice: "metastatic-prostate", population: { cancer: "prostate", prostateDiseaseState: ["mcrpc"] },
    intervention: [{ kind: "radiotherapy", id: "actinium-augmented-lutetium-psma" }], comparator: [], comparatorKind: "none" },
  catap: { slice: "melanoma-io", population: { cancer: "melanoma", clinicalStage: ["IV"] },
    intervention: [{ kind: "procedure", id: "cryoablation" }, { kind: "drug", id: "pembrolizumab", qualifier: "transarterial" }], comparator: [], comparatorKind: "none" },
  cbd: { slice: "tnbc-residual", population: { cancer: "breast-cancer", receptorStatus: ["triple-negative"], phase: ["neoadjuvant"], clinicalStage: ["I","II","III"] },
    intervention: ["carboplatin","docetaxel"], comparator: [], comparatorKind: "none" },
  mtp: { ...gbm, comparator: [], comparatorKind: "none" },
  comparison: { ...gbm, comparator: [{ kind: "strategy", id: "standard-chemoradiation" }], comparatorKind: "active" },
} as const satisfies Record<string, PoolDesign>;
const additions = {
  "metastatic-prostate": { cohorts: [{ id:"p584-reality", n:15, description:"Rosar, retrospective REALITY registry series." }], bindings:[], claims:[], defeaters:[] },
  "melanoma-io": { cohorts: [{ id:"p584-catap", n:15, description:"Shen, CATAP cohort with melanoma metastatic to the liver." }], bindings:[], claims:[], defeaters:[] },
  "glioblastoma-mgmt": { cohorts: [
    { id:"p584-mtp-eligible", n:32, description:"Phillips, all eligible participants including contemporary controls." },
    { id:"p584-mtp", n:18, containedIn:"p584-mtp-eligible", description:"Participants who started the metabolic programme." },
    { id:"p584-mtp-pp", n:15, containedIn:"p584-mtp", description:"Participants who completed chemoradiation on the programme." },
    { id:"p584-mtp-comparison", containedIn:"p584-mtp-eligible", overlapsWith:["p584-mtp-pp"], description:"Programme completers and contemporary controls." },
  ], bindings:[], claims:[], defeaters:[] },
  "tnbc-residual": { cohorts: [
    { id:"p584-cbd", n:190, description:"Sharma, combined Kansas and Spanish cohorts." },
    { id:"p584-cbd-pp", n:183, containedIn:"p584-cbd", description:"Sharma, per-protocol response population." },
  ], bindings:[], claims:[], defeaters:[] },
} as const satisfies SliceAdditions;

const prostate = "In Rosar’s series of advanced castration-resistant prostate cancer treated with actinium and lutetium, ";
const melanoma = "In Shen’s CATAP study of cryoablation and arterial pembrolizumab for melanoma with liver metastases, ";
const breast = "In Sharma’s cohorts receiving preoperative carboplatin and docetaxel for triple-negative breast cancer, ";
const brain = "In Phillips’ study of a metabolic programme with chemoradiation for newly diagnosed glioblastoma, ";
const comparison = "The comparison used contemporary controls. Joining the programme was voluntary and restricting the analysis to completers may select people with a better prognosis.";
export const pool584 = definePool({
  pool:584, results:batch, designs, additions,
  rules:{
    kind: r => r.endpointType === "safety" ? "safety" : "rate",
    inference: r => r.groupBasis === "received-treatment" ? "observational-comparison" : r.id.startsWith("34069003") ? "observational-rate" : "single-arm",
    uncontrolled:{ when:r => r.groupBasis !== "received-treatment", note:"There was no control group for this outcome." },
  },
  limits:{
    rlt:"This small retrospective series selected people with a poor prognosis. Follow-up for survival could end at a change of treatment.",
    catap:"This small study included melanoma of the skin and eye. The contributions of freezing tumours and giving pembrolizumab cannot be separated.",
    cbd:"Stage at diagnosis differed between cohorts. The response analysis excluded some participants and cannot establish a survival benefit.",
    safety:"The cohorts differed in tumour size and stage at diagnosis.",
    pp:"The safety analysis covered only people who completed chemoradiation on the programme.",
    comparison, itt:"The groups were self-selected. The interval shows no clear difference in overall survival.",
  },
  readings:[
    ["34069003-psa","rlt","psa-response","rlt",prostate+"8 of 15 people had a PSA response after two cycles."],
    ["34069003-os","rlt","overall-survival","rlt",prostate+"median overall survival was 14.8 months among 15 people."],
    ["34069003-psa-pfs","rlt","progression-free-survival","rlt",prostate+"median PSA progression-free survival was 9.1 months among 15 people."],
    ["34069003-anaemia","rlt","adverse-event","rlt",prostate+"2 of 15 people experienced grade 3 anaemia."],
    ["32333081-orr","catap","objective-response","catap",melanoma+"4 of 15 people had an objective response."],
    ["32333081-cutaneous","catap","objective-response","catap",melanoma+"3 of 9 people with a skin primary had an objective response."],
    ["32333081-uveal","catap","objective-response","catap",melanoma+"1 of 6 people with a uveal primary had an objective response."],
    ["32333081-ae","catap","adverse-event","catap",melanoma+"none of 15 people had a grade 3 or 4 drug-related adverse event."],
    ["32333081-stop","catap","treatment-discontinuation","catap",melanoma+"none of 15 people stopped therapy because of toxicity."],
    ["32333081-pfs","catap","progression-free-survival","catap",melanoma+"median progression-free survival was 4 months among 15 people."],
    ["32333081-os","catap","overall-survival","catap",melanoma+"median overall survival was not reached among 15 people."],
    ["42542667-serious","mtp","adverse-event","pp",brain+"5 of 15 completers experienced serious adverse events, excluding weight loss."],
    ["42542667-related","mtp","adverse-event","pp",brain+"none of 15 completers had a serious adverse event attributed to the programme."],
    ["42542667-weight","mtp","adverse-event","pp",brain+"4 of 15 completers lost more than 20% of their weight."],
    ["42542667-pfs-median","comparison","progression-free-survival","comparison",brain+"median progression-free survival was 7.3 months for 15 completers and 5.9 months for 14 controls."],
    ["42542667-os-median","comparison","overall-survival","comparison",brain+"median overall survival was 21.5 months for 15 completers and 14.7 months for 14 controls."],
    ["42542667-pfs-hr","comparison","progression-free-survival","comparison",brain+"the unadjusted hazard ratio for progression among completers versus controls was 0.54 (95% CI 0.25 to 1.19). The interval shows no clear difference."],
    ["42542667-os-hr","comparison","overall-survival","comparison",brain+"the unadjusted hazard ratio for death among completers versus controls was 0.42 (95% CI 0.18 to 0.97)."],
    ["42542667-itt-os","comparison","overall-survival","itt",brain+"the unadjusted hazard ratio for death among all programme starters versus controls was 0.51 (95% CI 0.23 to 1.13)."],
    ["27301700-ae","cbd","adverse-event","safety",breast+"54 of 190 people experienced grade 3 or 4 adverse events."],
    ["27301700-stop","cbd","treatment-discontinuation","cbd",breast+"11 of 183 people stopped early because of toxicity."],
    ["27301700-pcr-all","cbd","pathologic-complete-response","cbd",breast+"100 of 183 people in the per-protocol analysis had a pathological complete response."],
    ["27301700-pcr-wild","cbd","pathologic-complete-response","cbd",breast+"75 of 133 people without a germline BRCA mutation had a pathological complete response."],
    ["27301700-pcr-carrier","cbd","pathologic-complete-response","cbd",breast+"16 of 27 people with a germline BRCA mutation had a pathological complete response."],
    ["27301700-pcr-unknown","cbd","pathologic-complete-response","cbd",breast+"9 of 23 people with unknown BRCA status had a pathological complete response."],
    ["27301700-pcr-early","cbd","pathologic-complete-response","cbd",breast+"78 of 124 people with stage I or II disease had a pathological complete response."],
    ["27301700-pcr-iii","cbd","pathologic-complete-response","cbd",breast+"22 of 59 people with stage III disease had a pathological complete response."],
  ],
});
