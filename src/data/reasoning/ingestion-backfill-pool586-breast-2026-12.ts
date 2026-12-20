import batch from "../paper-results-fulltext-pool586-breast-2026-12.json";
import { definePool, type SliceAdditions } from "./ingestion-pool";
const additions = {
  "tnbc-residual": {
    cohorts: [{id:"p586-41661218", n:8, description:"INTEGRAL participants"}],
    bindings: [], claims: [], defeaters: [],
  },
  "metastatic-tnbc": {
    cohorts: [{id:"p586-41861751", n:969, description:"Rugo and colleagues, pooled sacituzumab govitecan safety population across breast cancer subtypes"}],
    bindings: [], claims: [], defeaters: [],
  },
  "breast-radiotherapy": {
    cohorts: [
      {id:"p586-41822363", n:20, description:"Zhai and colleagues, neoadjuvant stereotactic radiotherapy cohort"},
      {id:"p586-41822363-tnbc", n:7, containedIn:"p586-41822363", description:"Triple-negative cancers"},
      {id:"p586-41822363-luminal", n:10, containedIn:"p586-41822363", description:"Luminal B, HER2-negative cancers"},
      {id:"p586-41822363-positive", n:2, containedIn:"p586-41822363", description:"Luminal B, HER2-positive cancers"},
      {id:"p586-41822363-no-pcr", n:11, containedIn:"p586-41822363", description:"Without pathological complete response"},
      {id:"p586-41822363-no-cr", n:16, containedIn:"p586-41822363", description:"Without radiographic complete response"},
    ],
    bindings: [], claims: [], defeaters: [],
  },
} as const satisfies SliceAdditions;
const before = {cancer:"breast-cancer", phase:["neoadjuvant"]} as const;
const rt = {slice:"breast-radiotherapy", population:before, intervention:[{kind:"radiotherapy",id:"stereotactic-body-radiotherapy"},{kind:"strategy",id:"chemoimmunotherapy"}], comparator:[], comparatorKind:"none"} as const;
export const pool586 = definePool({
  pool:586, results:batch, additions,
  designs:{
    il:{slice:"tnbc-residual", population:{...before,receptorStatus:["triple-negative"]}, intervention:["docetaxel","pembrolizumab",{kind:"procedure",id:"intratumoural-il12-gene-therapy"}], comparator:[], comparatorKind:"none"},
    sg:{slice:"metastatic-tnbc", population:{cancer:"breast-cancer",clinicalStage:["IV"]}, intervention:["sacituzumab-govitecan"], comparator:[], comparatorKind:"none"},
    rt, tn:{...rt,population:{...before,receptorStatus:["triple-negative"]}},
    lum:{...rt,population:{...before,receptorStatus:["hr-positive-her2-negative"]}},
    pos:{...rt,population:{...before,receptorStatus:["her2-positive"]}},
  },
  rules:{
    kind:r=>r.endpointType==="safety"?"safety":"rate",
    inference:r=>r.id.startsWith("41661218")?"single-arm":"observational-rate",
    uncontrolled:{when:()=>true,note:"There was no concurrent control group."},
  },
  limits:{
    il:"The trial stopped early because of toxicity after enrolling only eight participants. It did not establish an improvement in the primary outcome of pathological complete response. The team lowered the injection dose partway through.",
    sg:"The regions included different studies and breast cancer subtypes. Monitoring in Asia ended early if another cancer treatment began. Events during monitoring may have other causes.",
    dose:"One study did not collect dose reductions due to adverse events. The regions included different studies and breast cancer subtypes.",
    rt:"This small retrospective study at one centre included several drug regimens. Follow-up was short and the contribution of radiotherapy is uncertain.",
    sub:"These exploratory subgroups were very small. Drug regimens varied in this retrospective study at one centre.",
  },
  readings: [
    ["41661218-pcr", "il", "pathologic-complete-response", "il", "In INTEGRAL, one of eight participants with anthracycline-resistant triple-negative breast cancer had a pathological complete response after docetaxel, pembrolizumab and intratumoural interleukin-12 gene therapy before surgery."],
    ["41661218-severe", "il", "adverse-event", "il", "In INTEGRAL, 87.5% of eight participants experienced grade 3 or higher adverse events during treatment with docetaxel, pembrolizumab and intratumoural interleukin-12 gene therapy for anthracycline-resistant triple-negative breast cancer before surgery."],
    ["41661218-fatal", "il", "adverse-event", "il", "In INTEGRAL, two of eight participants died from treatment-related adverse events during treatment with docetaxel, pembrolizumab and intratumoural interleukin-12 gene therapy for anthracycline-resistant triple-negative breast cancer before surgery."],
    ["41661218-clots", "il", "adverse-event", "il", "In INTEGRAL, three of eight participants developed clinically significant thrombosis during treatment with docetaxel, pembrolizumab and intratumoural interleukin-12 gene therapy for anthracycline-resistant triple-negative breast cancer before surgery."],
    ["41661218-hospital", "il", "adverse-event", "il", "In INTEGRAL, seven of eight participants needed hospital care within five days of the first injection during treatment with docetaxel, pembrolizumab and intratumoural interleukin-12 gene therapy for anthracycline-resistant triple-negative breast cancer before surgery."],
    ["41861751-any", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for any treatment-emergent adverse event were 687 of 688 in North America and Europe and 281 of 281 in Asia."],
    ["41861751-severe", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for grade 3 or higher treatment-emergent adverse events were 506 of 688 in North America and Europe and 220 of 281 in Asia."],
    ["41861751-serious", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for serious adverse events were 195 of 688 in North America and Europe and 62 of 281 in Asia."],
    ["41861751-reduction", "sg", "adverse-event", "dose", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for adverse events leading to dose reduction were 147 of 526 in North America and Europe and 68 of 281 in Asia."],
    ["41861751-interruption", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for adverse events leading to dose interruption were 417 of 688 in North America and Europe and 177 of 281 in Asia."],
    ["41861751-stop", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for adverse events leading to discontinuation were 36 of 688 in North America and Europe and 11 of 281 in Asia."],
    ["41861751-fatal", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for adverse events leading to death were 8 of 688 in North America and Europe and 8 of 281 in Asia. Most fatal events were judged unrelated to treatment."],
    ["41861751-neutropenia", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for any-grade neutropenia by primary G-CSF prophylaxis were 26 of 65 in North America and Europe with primary G-CSF, 450 of 623 in North America and Europe without primary G-CSF, 21 of 36 in Asia with primary G-CSF, 223 of 245 in Asia without primary G-CSF."],
    ["41861751-severe-neutropenia", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for grade 3 or higher neutropenia by primary G-CSF prophylaxis were 19 of 65 in North America and Europe with primary G-CSF, 347 of 623 in North America and Europe without primary G-CSF, 17 of 36 in Asia with primary G-CSF, 170 of 245 in Asia without primary G-CSF."],
    ["41861751-nausea", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for any nausea were 431 of 688 in North America and Europe and 159 of 281 in Asia."],
    ["41861751-vomiting", "sg", "adverse-event", "sg", "In Rugo and colleagues’ pooled studies of sacituzumab govitecan for metastatic breast cancer, the counts for any vomiting were 231 of 688 in North America and Europe and 116 of 281 in Asia."],
    ["41822363-pcr", "rt", "pathologic-complete-response", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 9 of 20 had no invasive cancer in the breast or underarm nodes at surgery (45%, 95% CI 23.1 to 68.5%)."],
    ["41822363-breast", "rt", "pathologic-complete-response", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 11 of 20 had no invasive cancer in the breast at surgery (55%, 95% CI 31.5 to 76.9%), regardless of node findings."],
    ["41822363-orr", "rt", "objective-response", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 90% of 20 patients had an objective response on imaging."],
    ["41822363-cr", "rt", "complete-response", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 4 of 20 had a complete response on imaging."],
    ["41822363-immune", "rt", "adverse-event", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 8 of 20 had potentially immune-related adverse events."],
    ["41822363-severe", "rt", "adverse-event", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 5 of 20 had grade 3 to 4 treatment-related adverse events."],
    ["41822363-fatal", "rt", "adverse-event", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, none of 20 died from treatment-related adverse events."],
    ["41822363-pneumonitis", "rt", "adverse-event", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, none of 20 had acute radiation pneumonitis around surgery."],
    ["41822363-cardiac", "rt", "adverse-event", "rt", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, none of 20 had symptomatic heart toxicity around surgery."],
    ["41822363-pcr-tnbc", "tn", "pathologic-complete-response", "sub", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 6 of 7 with triple-negative disease had a pathological complete response."],
    ["41822363-pcr-luminal", "lum", "pathologic-complete-response", "sub", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, 2 of 10 with hormone receptor-positive, HER2-negative luminal B disease had a pathological complete response."],
    ["41822363-pcr-positive", "pos", "pathologic-complete-response", "sub", "In Zhai and colleagues’ study of stereotactic radiotherapy and chemoimmunotherapy before surgery for locally advanced breast cancer, one of two with HER2-positive luminal B disease had a pathological complete response."],
  ],
});
