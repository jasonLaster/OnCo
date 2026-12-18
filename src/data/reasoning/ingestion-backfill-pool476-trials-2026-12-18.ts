import results from "../paper-results-abstract-pool476-trials-2026-12-18.json";
import { definePool } from "./ingestion-pool";

// ZIRCON accuracy has no renal imaging endpoint. Retain it, multi-event
// tables and unmatched care and biomarker outcomes at paper level.
// The solid tumour basket is not restricted to unknown primary cancers.
const star = "In the STARBOARD safety lead-in for untreated advanced BRAF-mutant melanoma, with encorafenib 450 mg versus 300 mg alongside binimetinib and pembrolizumab,";
const geo = "In GEOMETRY mono-1, among people receiving capmatinib for advanced non-small cell lung cancer,";
const zir = "In ZIRCON, among people given labelled girentuximab for imaging of a renal mass before planned surgery,";
const greer = "In Greer’s trial of early palliative care for advanced non-small cell lung cancer, with video after an initial clinic visit versus clinic visits throughout,";
const zhou = "In Zhou’s study of IBI351 for KRAS G12C non-small cell lung cancer after standard treatment,";
const crc = "In DESTINY-CRC02 for previously treated advanced HER2-positive colorectal cancer, with trastuzumab deruxtecan at 5.4 versus 6.4 mg/kg,";
const avg = "In Philip’s AVENGER trial for untreated metastatic pancreatic cancer, with devimistat plus modified FOLFIRINOX versus standard FOLFIRINOX,";
const nal = "In NALIRICC for metastatic biliary tract cancer after gemcitabine, with fluorouracil and leucovorin given with or without nanoliposomal irinotecan,";
const wang = "In Wang’s phase two trial for untreated metastatic colorectal cancer, with serplulimab and HLX04 versus placebo and bevacizumab alongside XELOX,";
const har = "In HARMONi-A for advanced EGFR-variant non-small cell lung cancer after EGFR inhibitor treatment, with ivonescimab versus placebo added to chemotherapy,";
const pan = "In DESTINY-PanTumor01, among people given trastuzumab deruxtecan for advanced solid tumours with activating HER2 mutations,";
const pher = "In PHERGain for early HER2-positive breast cancer, with chemotherapy from the start versus chemotherapy guided by PET and pathology alongside trastuzumab and pertuzumab,";

export const pool476 = definePool({
  pool: 476,
  results,
  additions: {
    "melanoma-io": {
      cohorts: [
        {id: "p476-star", trial: "nct04657991", description: "STARBOARD safety lead-in for untreated, unresectable locally advanced or metastatic BRAF V600E/K-mutant cutaneous melanoma"},
        {id: "p476-star-dose0", trial: "nct04657991", description: "Encorafenib 450 mg with binimetinib and pembrolizumab", n: 20, containedIn: "p476-star"},
        {id: "p476-star-eval0", trial: "nct04657991", description: "Evaluable for dose-limiting toxicity on Encorafenib 450 mg with binimetinib and pembrolizumab", n: 17, containedIn: "p476-star-dose0"},
        {id: "p476-star-dose1", trial: "nct04657991", description: "Encorafenib 300 mg with binimetinib and pembrolizumab", n: 17, containedIn: "p476-star"},
        {id: "p476-star-eval1", trial: "nct04657991", description: "Evaluable for dose-limiting toxicity on Encorafenib 300 mg with binimetinib and pembrolizumab", n: 17, containedIn: "p476-star-dose1"},
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "metastatic-nsclc": {
      cohorts: [
        {id: "p476-geo", trial: "geometry-mono-1", description: "GEOMETRY mono-1, advanced MET-dysregulated non-small cell lung cancer", n: 373},
        {id: "p476-geo-met", trial: "geometry-mono-1", description: "MET exon skipping cohorts", n: 160, containedIn: "p476-geo"},
        {id: "p476-geo-new", trial: "geometry-mono-1", description: "previously untreated disease with MET exon 14 skipping", n: 60, containedIn: "p476-geo-met"},
        {id: "p476-geo-prior", trial: "geometry-mono-1", description: "previously treated disease with MET exon 14 skipping", n: 100, containedIn: "p476-geo-met"},
        {id: "p476-greer", description: "Patients with recently diagnosed advanced non-small cell lung cancer", n: 1250},
        {id: "p476-zhou", description: "Zhou and colleagues, KRAS G12C non-small cell lung cancer after standard therapy", n: 116},
        {id: "p476-zhou-bio", description: "Biomarker-evaluable patients with tissue KRAS G12C", n: 95, containedIn: "p476-zhou"},
        {id: "p476-zhou-positive", description: "Blood positive for KRAS G12C", n: 72, containedIn: "p476-zhou-bio"},
        {id: "p476-zhou-negative", description: "Blood negative for KRAS G12C", n: 23, containedIn: "p476-zhou-bio"},
        {id: "p476-har", trial: "harmoni-a", description: "HARMONi-A, advanced EGFR-variant non-small cell lung cancer after EGFR inhibitor therapy", n: 322},
        {id: "p476-har-0", trial: "harmoni-a", description: "Ivonescimab with chemotherapy", n: 161, containedIn: "p476-har"},
        {id: "p476-har-1", trial: "harmoni-a", description: "Placebo with chemotherapy", n: 161, containedIn: "p476-har"},
        {id: "p476-har-tki", trial: "harmoni-a", description: "Progression during third-generation egfr inhibitor treatment", containedIn: "p476-har"},
        {id: "p476-har-brain", trial: "harmoni-a", description: "Brain metastases", containedIn: "p476-har"},
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "rcc-treatment": {
      cohorts: [
        {id: "p476-zir", trial: "nct03849118", description: "ZIRCON, patients given the tracer for a suspected renal cancer", n: 300},
        {id: "p476-zir-eval", trial: "nct03849118", description: "Evaluable imaging and histology", n: 284, containedIn: "p476-zir"},
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "metastatic-colorectal": {
      cohorts: [
        {id: "p476-crc", trial: "destiny-crc02", description: "DESTINY-CRC02, previously treated advanced HER2-positive colorectal cancer", n: 122},
        {id: "p476-crc-assigned0", trial: "destiny-crc02", description: "Assigned Trastuzumab deruxtecan 5.4 mg/kg", n: 82, containedIn: "p476-crc"},
        {id: "p476-crc-assigned1", trial: "destiny-crc02", description: "Assigned Trastuzumab deruxtecan 6.4 mg/kg", n: 40, containedIn: "p476-crc"},
        {id: "p476-crc-treated0", trial: "destiny-crc02", description: "Treated with Trastuzumab deruxtecan 5.4 mg/kg", n: 83, containedIn: "p476-crc"},
        {id: "p476-crc-treated1", trial: "destiny-crc02", description: "Treated with Trastuzumab deruxtecan 6.4 mg/kg", n: 39, containedIn: "p476-crc"},
        {id: "p476-wang", trial: "nct04547166", description: "Wang and colleagues, untreated metastatic colorectal cancer in China", n: 114},
        {id: "p476-wang-0", trial: "nct04547166", description: "Serplulimab with HLX04 and XELOX", n: 57, containedIn: "p476-wang"},
        {id: "p476-wang-1", trial: "nct04547166", description: "Placebo with bevacizumab and XELOX", n: 57, containedIn: "p476-wang"},
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "pancreatic-first": {
      cohorts: [
        {id: "p476-avg", trial: "avenger-500", description: "AVENGER 500, untreated metastatic pancreatic adenocarcinoma", n: 528},
        {id: "p476-avg-0", trial: "avenger-500", description: "Devimistat plus modified FOLFIRINOX", n: 266, containedIn: "p476-avg"},
        {id: "p476-avg-1", trial: "avenger-500", description: "Standard FOLFIRINOX", n: 262, containedIn: "p476-avg"},
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "biliary-tract-treatment": {
      cohorts: [
        {id: "p476-nal", trial: "naliricc", description: "NALIRICC, metastatic biliary tract cancer after progression on gemcitabine-based therapy", n: 100},
        {id: "p476-nal-0", trial: "naliricc", description: "Nanoliposomal irinotecan with fluorouracil and leucovorin", n: 49, containedIn: "p476-nal"},
        {id: "p476-nal-1", trial: "naliricc", description: "Fluorouracil and leucovorin", n: 51, containedIn: "p476-nal"},
        {id: "p476-nal-treated", trial: "naliricc", description: "Treated in the nanoliposomal irinotecan arm", n: 48, containedIn: "p476-nal-0"},
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "cup-treatment": {
      cohorts: [
        {id: "p476-pan", trial: "nct04639219", description: "DESTINY-PanTumor01, unresectable or metastatic solid tumours with specific activating HER2 mutations", n: 102},
      ],
      bindings: [], claims: [], defeaters: [],
    },
    "her2-residual": {
      cohorts: [
        {id: "p476-pher", trial: "phergain", description: "PHERGain, operable HER2-positive early breast cancer", n: 356},
        {id: "p476-pher-0", trial: "phergain", description: "Group A, docetaxel, carboplatin, trastuzumab and pertuzumab", n: 71, containedIn: "p476-pher"},
        {id: "p476-pher-1", trial: "phergain", description: "Group B, PET and pathology guided treatment", n: 285, containedIn: "p476-pher"},
        {id: "p476-pher-pcr", trial: "phergain", description: "PET responders with a pathological complete response in group B", containedIn: "p476-pher-1"},
      ],
      bindings: [], claims: [], defeaters: [],
    },
  },
  designs: {
    star: {slice: "melanoma-io", population: {cancer: "melanoma", melanomaPrimary: ["cutaneous"], "brafV600": ["mutant"], phase: ["metastatic-first-line"]}, intervention: [{kind: "drug", id: "encorafenib", qualifier: "450-mg-daily"}, "binimetinib", "pembrolizumab"], comparator: [{kind: "drug", id: "encorafenib", qualifier: "300-mg-daily"}, "binimetinib", "pembrolizumab"], comparatorKind: "active"},
    geo: {slice: "metastatic-nsclc", population: {cancer: "nsclc", clinicalStage: ["III", "IV"], performanceStatus: ["0-1"]}, intervention: ["capmatinib"], comparator: [], comparatorKind: "none"},
    "geo-new": {slice: "metastatic-nsclc", population: {cancer: "nsclc", clinicalStage: ["III", "IV"], performanceStatus: ["0-1"], driverAlteration: ["met-exon14-skipping"]}, intervention: ["capmatinib"], comparator: [], comparatorKind: "none", regimen: "Capmatinib for previously untreated disease with MET exon 14 skipping"},
    "geo-prior": {slice: "metastatic-nsclc", population: {cancer: "nsclc", clinicalStage: ["III", "IV"], performanceStatus: ["0-1"], driverAlteration: ["met-exon14-skipping"]}, intervention: ["capmatinib"], comparator: [], comparatorKind: "none", regimen: "Capmatinib for previously treated disease with MET exon 14 skipping"},
    zir: {slice: "rcc-treatment", population: {cancer: "rcc"}, intervention: [{kind: "strategy", id: "zircon-girentuximab-pet-ct"}], comparator: [], comparatorKind: "none"},
    greer: {slice: "metastatic-nsclc", population: {cancer: "nsclc"}, intervention: [{kind: "strategy", id: "video-palliative-care-after-clinic-visit"}], comparator: [{kind: "strategy", id: "in-person-palliative-care"}], comparatorKind: "active"},
    zhou: {slice: "metastatic-nsclc", population: {cancer: "nsclc", driverAlteration: ["kras-g12c"]}, intervention: ["fulzerasib"], comparator: [], comparatorKind: "none"},
    crc: {slice: "metastatic-colorectal", population: {cancer: "colorectal", performanceStatus: ["0-1"]}, intervention: [{kind: "drug", id: "trastuzumab-deruxtecan", qualifier: "5.4 mg/kg"}], comparator: [{kind: "drug", id: "trastuzumab-deruxtecan", qualifier: "6.4 mg/kg"}], comparatorKind: "active", regimen: "Two stages of dose selection in previously treated HER2-positive colorectal cancer"},
    "crc-hepatic": {slice: "metastatic-colorectal", population: {cancer: "colorectal", performanceStatus: ["0-1"]}, intervention: [{kind: "drug", id: "trastuzumab-deruxtecan", qualifier: "5.4 mg/kg"}], comparator: [], comparatorKind: "none", regimen: "Trastuzumab deruxtecan 5.4 mg/kg"},
    "crc-fatal-ild": {slice: "metastatic-colorectal", population: {cancer: "colorectal", performanceStatus: ["0-1"]}, intervention: [{kind: "drug", id: "trastuzumab-deruxtecan", qualifier: "6.4 mg/kg"}], comparator: [], comparatorKind: "none", regimen: "Trastuzumab deruxtecan 6.4 mg/kg"},
    avg: {slice: "pancreatic-first", population: {cancer: "pancreatic", phase: ["metastatic-first-line"], resectability: ["metastatic"]}, intervention: ["devimistat", {kind: "drug", id: "folfirinox", qualifier: "modified"}], comparator: [{kind: "drug", id: "folfirinox", qualifier: "standard"}], comparatorKind: "active"},
    nal: {slice: "biliary-tract-treatment", population: {cancer: "biliary-tract-cancer", phase: ["metastatic-later-line"], resectability: ["metastatic"], performanceStatus: ["0-1"], priorBiliaryLines: ["one"], biliaryProgression: ["gemcis-alone", "other-gemcitabine"]}, intervention: ["liposomal-irinotecan", "fluorouracil", "leucovorin"], comparator: ["fluorouracil", "leucovorin"], comparatorKind: "active"},
    wang: {slice: "metastatic-colorectal", population: {cancer: "colorectal", phase: ["metastatic-first-line"], clinicalStage: ["IV"]}, intervention: ["serplulimab", {kind: "strategy", id: "hlx04"}, "capox"], comparator: ["bevacizumab", "capox"], comparatorKind: "placebo"},
    har: {slice: "metastatic-nsclc", population: {cancer: "nsclc", resectability: ["locally-advanced", "metastatic"]}, intervention: ["ivonescimab", "pemetrexed", "carboplatin"], comparator: ["pemetrexed", "carboplatin"], comparatorKind: "placebo", regimen: "After EGFR inhibitor treatment, followed by maintenance without carboplatin"},
    "har-tki": {slice: "metastatic-nsclc", population: {cancer: "nsclc", resectability: ["locally-advanced", "metastatic"]}, intervention: ["ivonescimab", "pemetrexed", "carboplatin"], comparator: ["pemetrexed", "carboplatin"], comparatorKind: "placebo", regimen: "After EGFR inhibitor treatment, followed by maintenance without carboplatin, subgroup with progression during third-generation EGFR inhibitor treatment"},
    "har-brain": {slice: "metastatic-nsclc", population: {cancer: "nsclc", resectability: ["locally-advanced", "metastatic"]}, intervention: ["ivonescimab", "pemetrexed", "carboplatin"], comparator: ["pemetrexed", "carboplatin"], comparatorKind: "placebo", regimen: "After EGFR inhibitor treatment, followed by maintenance without carboplatin, subgroup with brain metastases"},
    "har-all": {slice: "metastatic-nsclc", population: {cancer: "nsclc", resectability: ["locally-advanced", "metastatic"]}, intervention: [{kind: "strategy", id: "harmoni-a-both-arms"}], comparator: [], comparatorKind: "none", regimen: "Pooled across both groups at the interim analysis"},
    pan: {slice: "cup-treatment", population: {cancer: "metastatic-cancer", disease: ["solid-tumours"], performanceStatus: ["0-1"]}, intervention: ["trastuzumab-deruxtecan"], comparator: [], comparatorKind: "none", regimen: "Trastuzumab deruxtecan for solid tumours with activating HER2 mutations"},
    pher: {slice: "her2-residual", population: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["I", "II", "III"]}, intervention: ["docetaxel", "carboplatin", "trastuzumab", "pertuzumab"], comparator: [{kind: "strategy", id: "phergain-response-guided-treatment"}], comparatorKind: "active"},
    "pher-b": {slice: "her2-residual", population: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["I", "II", "III"]}, intervention: [{kind: "strategy", id: "phergain-response-guided-treatment"}], comparator: [], comparatorKind: "none", regimen: "Response-guided group B"},
    "pher-pcr": {slice: "her2-residual", population: {cancer: "breast-cancer", receptorStatus: ["her2-positive"], clinicalStage: ["I", "II", "III"]}, intervention: [{kind: "strategy", id: "phergain-response-guided-treatment"}], comparator: [], comparatorKind: "none", regimen: "Group B PET responders with a pathological complete response"},
  },
  limits: {
    star: "The safety lead-in was small. The abstract does not say how the two doses were allocated or give a test comparing them.",
    geo: "Treatment history defined the cohorts. These rates cannot establish the effect of earlier treatment.",
    geos: "Safety included all treated cohorts, including people without the exon skipping alteration.",
    zir: "These patients were scheduled for surgery. Surgery itself may account for events during follow-up.",
    greer: "Both groups began with an in-person visit. The abstract gives no number of completed questionnaires by arm.",
    zhou: "The abstract does not give the analysis denominator or a comparison with another treatment.",
    marker: "This association comes from a selected biomarker subset. Baseline tumour burden also differed and the abstract reports no treatment interaction.",
    crc: "Only the first stage used random allocation. The lower dose group also includes a later expansion.",
    crcs: "Safety counts follow the doses received. They differ from the numbers assigned and the lower dose group includes an expansion.",
    avg: "Both the addition of devimistat and the chemotherapy doses differed. The abstract omits follow-up and survival event counts.",
    nal: "In this small open-label trial the hazard ratio interval includes the possibility of no difference.",
    nalr: "The abstract gives wide response intervals and no test comparing response rates.",
    nals: "Safety included treated patients. The abstract does not state the size of the treated control group.",
    nalq: "The upper confidence limits were not reached and the abstract gives no questionnaire completion counts.",
    wang: "The abstract gives no denominator for known microsatellite status. The hazard ratio interval crosses no effect.",
    wangs: "The printed percentages do not both use the randomised arm sizes. The abstract gives no separate safety denominators.",
    har: "This was the first planned interim analysis. Overall survival was immature.",
    hars: "These prespecified subgroups may overlap. The interim report gives neither subgroup sizes nor a test for a difference in treatment effect across groups.",
    harr: "The reported response difference does not equal the subtraction of the two printed rates. The interim abstract does not explain the discrepancy.",
    pan: "The study pooled several tumour types and gives no response or safety rates by tumour site.",
    pher: "The two strategies differ in how chemotherapy was used. These are descriptive arm rates.",
    pherb: "This estimate covers the whole response-guided arm, including people who received chemotherapy. It does not compare the two strategies.",
    phers: "Response and surgical pathology selected this group after randomisation. Its size is missing and the rate cannot be extended to everyone assigned to the strategy.",
  },
  rules: {
    kind: (r, c) => r.endpointType === "safety" ? "safety"
      : c.result.endsWith("-zhou-blood-pfs") ? "prognosis"
      : c.design.comparatorKind === "none" || ["melanoma-io", "her2-residual"].includes(c.design.slice)
        || c.result.includes("-crc-") ? "rate" : "effect",
    inference: (r, c) => c.result.endsWith("-zhou-blood-pfs") ? "prognostic-association"
      : c.result.endsWith("-har-deaths") ? "rate-description"
      : c.design.comparatorKind === "none" ? "single-arm"
      : r.endpointType === "safety" || c.result.includes("-crc-") || ["melanoma-io", "her2-residual"].includes(c.design.slice) ? "rate-description"
      : r.subgroup ? "randomized-subgroup" : "randomized-comparison",
    uncontrolled: {
      when: (_, c) => (c.design.comparatorKind === "none" && !c.result.endsWith("-har-deaths")) || c.design.slice === "melanoma-io" || c.result.includes("-crc-"),
      note: "There is no randomised comparison for this estimate.",
    },
  },
  readings: [
    ["39427441-star-dlt", "star", "adverse-event", "star", star + " dose-limiting toxicities affected 1 of 17 and 2 of 17 evaluable patients."],
    ["39427441-star-deaths", "star", "adverse-event", "star", star + " neither group had a treatment-related death."],
    ["39427441-star-orr", "star", "objective-response", "star", star + " response rates were 65.0% and 47.1%. The two groups included 20 and 17 treated patients."],
    ["39362249-geo-new", "geo-new", "objective-response", "geo", geo + " 41 of 60 with previously untreated disease with MET exon 14 skipping responded (68%)."],
    ["39362249-geo-prior", "geo-prior", "objective-response", "geo", geo + " 44 of 100 with previously treated disease with MET exon 14 skipping responded (44%)."],
    ["39362249-geo-oedema", "geo", "adverse-event", "geos", geo + " 174 of 373 across all cohorts had treatment-related peripheral oedema (47%)."],
    ["39362249-geo-nausea", "geo", "adverse-event", "geos", geo + " 130 of 373 across all cohorts had treatment-related nausea (35%)."],
    ["39362249-geo-creatinine", "geo", "adverse-event", "geos", geo + " 78 of 373 across all cohorts had treatment-related increased blood creatinine (21%)."],
    ["39362249-geo-vomiting", "geo", "adverse-event", "geos", geo + " 74 of 373 across all cohorts had treatment-related vomiting (20%)."],
    ["39362249-geo-serious", "geo", "adverse-event", "geos", geo + " 164 of 373 across all cohorts had grade 3 to 4 serious adverse events (44%)."],
    ["39362249-geo-dyspnoea", "geo", "adverse-event", "geos", geo + " 18 of 373 across all cohorts had grade 3 to 4 serious breathlessness (5%)."],
    ["39362249-geo-deaths", "geo", "adverse-event", "geos", geo + " 4 of 373 across all cohorts died from treatment-related causes (1%)."],
    ["39270701-zir-sae", "zir", "adverse-event", "zir", zir + " 25 of 300 had serious adverse events (8%). Of 52 serious events, 51 occurred after surgery."],
    ["39270701-zir-death", "zir", "adverse-event", "zir", zir + " there were no treatment-related deaths."],
    ["39259563-greer-qol", "greer", "quality-of-life", "greer", greer + " mean quality of life scores were 99.7 and 97.7 at week 24. The difference of 2.0 points (90% confidence interval 0.1 to 3.9) met the equivalence margin of 4 points in either direction."],
    ["39127176-zhou-orr", "zhou", "objective-response", "zhou", zhou + " the confirmed response rate was 49.1% (95% confidence interval 39.7 to 58.6)."],
    ["39127176-zhou-pfs-median", "zhou", "progression-free-survival", "zhou", zhou + " median progression-free survival was 9.7 months (95% confidence interval 5.6 to 11.0)."],
    ["39127176-zhou-ae", "zhou", "adverse-event", "zhou", zhou + " 107 patients (92.2%) had treatment-related adverse events. The study enrolled 116 people."],
    ["39127176-zhou-severe", "zhou", "adverse-event", "zhou", zhou + " 48 patients (41.4%) had grade three or higher treatment-related adverse events. The study enrolled 116 people."],
    ["39127176-zhou-stopped", "zhou", "treatment-discontinuation", "zhou", zhou + " 9 patients (7.8%) had treatment-related adverse events leading to discontinuation. The study enrolled 116 people."],
    ["39127176-zhou-blood-pfs", "zhou", "progression-free-survival", "marker", zhou + " within the 95 patients with tissue and blood results, progression-free survival was worse with a positive blood test than with a negative test (p < 0.05)."],
    ["39116902-crc-orr", "crc", "objective-response", "crc", crc + " 31 of 82 (37.8%) and 11 of 40 (27.5%) assigned patients responded."],
    ["39116902-crc-severe", "crc", "adverse-event", "crcs", crc + " 34 of 83 (41%) and 19 of 39 (49%) treated patients had grade 3 or worse drug-related adverse events."],
    ["39116902-crc-serious", "crc", "adverse-event", "crcs", crc + " 11 of 83 (13%) and 6 of 39 (15%) treated patients had serious drug-related events."],
    ["39116902-crc-ild", "crc", "adverse-event", "crcs", crc + " 7 of 83 and 5 of 39 treated patients developed drug-related interstitial lung disease or pneumonitis. One case at the higher dose was grade 5."],
    ["39116902-crc-hepatic", "crc-hepatic", "adverse-event", "crcs", crc + " one of 83 treated at the lower dose died from drug-related hepatic failure."],
    ["39116902-crc-fatal-ild", "crc-fatal-ild", "adverse-event", "crcs", crc + " one of 39 treated at the higher dose had grade 5 drug-related lung inflammation."],
    ["39088774-avg-os-median", "avg", "overall-survival", "avg", avg + " median overall survival was 11.1 versus 11.73 months. The trial assigned 266 and 262 patients."],
    ["39088774-avg-os-hr", "avg", "overall-survival", "avg", avg + " the hazard ratio for death was 0.95 (95% confidence interval 0.77 to 1.18). The interval includes no difference."],
    ["39088774-avg-pfs-median", "avg", "progression-free-survival", "avg", avg + " median progression-free survival was 7.8 versus 8 months. The trial assigned 266 and 262 patients."],
    ["39088774-avg-pfs-hr", "avg", "progression-free-survival", "avg", avg + " the hazard ratio for progression or death was 0.99 (95% confidence interval 0.76 to 1.29). The interval includes no difference."],
    ["38870977-nal-pfs-median", "nal", "progression-free-survival", "nal", nal + " median progression-free survival was 2.6 months in 49 patients versus 2.3 months in 51 patients."],
    ["38870977-nal-pfs-hr", "nal", "progression-free-survival", "nal", nal + " the hazard ratio for progression or death in 100 patients was 0.87 (interval 0.56 to 1.35)."],
    ["38870977-nal-os-median", "nal", "overall-survival", "nal", nal + " median overall survival was 6.9 months (95% confidence interval 5.3 to 10.6) versus 8.2 months (5.4 to 11.9)."],
    ["38870977-nal-os-hr", "nal", "overall-survival", "nal", nal + " the hazard ratio for death was 1.08 (interval 0.68 to 1.72)."],
    ["38870977-nal-orr", "nal", "objective-response", "nalr", nal + " 7 patients (14%, 95% confidence interval 6 to 27) and 2 patients (4%, 1 to 14) responded."],
    ["38870977-nal-serious", "nal", "adverse-event", "nals", nal + " 16 of 48 patients (33%) had treatment-related serious adverse events with irinotecan. The control group had one such event (2%)."],
    ["38870977-nal-qol-median", "nal", "quality-of-life", "nalq", nal + " median time to a decline of more than 10 points in global health was 4.0 versus 3.7 months. The upper limits of both 95% confidence intervals were not reached."],
    ["38870931-wang-pfs-median", "wang", "progression-free-survival", "wang", wang + " median progression-free survival was 17.2 versus 10.7 months. Each arm had 57 people assigned."],
    ["38870931-wang-pfs-hr", "wang", "progression-free-survival", "wang", wang + " the hazard ratio for progression or death was 0.60 (95% confidence interval 0.31 to 1.14)."],
    ["38870931-wang-os-median", "wang", "overall-survival", "wang", wang + " neither arm had reached median overall survival after a median follow-up of 17.7 months."],
    ["38870931-wang-os-hr", "wang", "overall-survival", "wang", wang + " the hazard ratio for death was 0.77 (95% confidence interval 0.41 to 1.45)."],
    ["38870931-wang-severe", "wang", "adverse-event", "wangs", wang + " 36 (65.5%) and 32 (56.1%) had grade 3 or higher treatment-related adverse events. Each arm had 57 people assigned."],
    ["38820549-har-pfs-median", "har", "progression-free-survival", "har", har + " median progression-free survival was 7.1 versus 4.8 months in 161 patients per group, a difference of 2.3 months."],
    ["38820549-har-pfs-hr", "har", "progression-free-survival", "har", har + " the hazard ratio for progression or death was 0.46 (95% confidence interval 0.34 to 0.62, p < 0.001)."],
    ["38820549-har-tki-hr", "har-tki", "progression-free-survival", "hars", har + " in the subgroup with progression during third-generation EGFR inhibitor treatment, the hazard ratio for progression or death was 0.48 (95% confidence interval 0.35 to 0.66)."],
    ["38820549-har-brain-hr", "har-brain", "progression-free-survival", "hars", har + " in the subgroup with brain metastases, the hazard ratio for progression or death was 0.40 (95% confidence interval 0.22 to 0.73)."],
    ["38820549-har-orr", "har", "objective-response", "harr", har + " response rates were 50.6% (95% confidence interval 42.6 to 58.6) and 35.4% (28.0 to 43.3). The reported difference of 15.6 percentage points does not match the printed rates."],
    ["38820549-har-deaths", "har-all", "overall-survival", "har", har + " 69 of 322 patients (21.4%) across both arms had died. Overall survival data were immature."],
    ["38820549-har-ae", "har", "adverse-event", "har", har + " 99 (61.5%) and 79 (49.1%) had grade 3 or higher treatment-emergent adverse events. Each group had 161 patients assigned."],
    ["38820549-har-immune", "har", "adverse-event", "har", har + " 10 (6.2%) and 4 (2.5%) had grade 3 or higher immune-related adverse events. Each group had 161 patients assigned."],
    ["38820549-har-vegf", "har", "adverse-event", "har", har + " 5 (3.1%) and 4 (2.5%) had grade 3 or higher vascular endothelial growth factor-related adverse events. Each group had 161 patients assigned."],
    ["38710187-pan-orr", "pan", "objective-response", "pan", pan + " 30 of 102 patients responded (29.4%, 95% confidence interval 20.8 to 39.3)."],
    ["38710187-pan-severe", "pan", "adverse-event", "pan", pan + " 52 of 102 patients (51%) had grade 3 or worse treatment-emergent adverse events."],
    ["38710187-pan-anaemia", "pan", "adverse-event", "pan", pan + " 16 of 102 patients (16%) had grade 3 or worse anaemia."],
    ["38710187-pan-neutrophils", "pan", "adverse-event", "pan", pan + " 8 of 102 patients (8%) had a grade 3 or worse decrease in neutrophil count."],
    ["38710187-pan-serious", "pan", "adverse-event", "pan", pan + " 10 of 102 patients (10%) had serious drug-related adverse events."],
    ["38710187-pan-ild", "pan", "adverse-event", "pan", pan + " 11 of 102 patients (11%) had drug-related interstitial lung disease or pneumonitis."],
    ["38710187-pan-fatal", "pan", "adverse-event", "pan", pan + " 2 of 102 patients (2%) had fatal drug-related interstitial lung disease or pneumonitis."],
    ["38582092-pher-idfs", "pher-b", "invasive-disease-free-survival", "pherb", pher + " three-year invasive disease-free survival in the response-guided group was 94.8% (95% confidence interval 91.4 to 97.1)."],
    ["38582092-pher-surgery", "pher", "treatment-received", "pher", pher + " 63 of 71 (89%) and 267 of 285 (94%) proceeded to surgery."],
    ["38582092-pher-severe", "pher", "adverse-event", "pher", pher + " grade 3 or higher treatment-related adverse events occurred in 62% versus 33%. The trial assigned 71 and 285 patients."],
    ["38582092-pher-serious", "pher", "adverse-event", "pher", pher + " serious adverse events occurred in 28% versus 14%. The trial assigned 71 and 285 patients."],
    ["38582092-pher-pcr-severe", "pher-pcr", "adverse-event", "phers", pher + " 1% of PET responders with a pathological complete response in the guided group had grade 3 or higher treatment-related adverse events. None had serious adverse events."],
  ],
});
