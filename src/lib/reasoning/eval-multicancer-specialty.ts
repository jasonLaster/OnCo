/**
 * Authored synthetic clinical scenarios grounded in OnCo's live corpus.
 * No real patient submissions, clinic or patient-organisation sampling, independent
 * adjudication or held-out validation. The white paper's real-question slots remain
 * unfilled. This measures regression coverage, never treatment benefit or prevalence.
 *
 * Freeze facts and answer keys independently of the option definitions. A changed
 * assay, history, safety challenge or follow-up stays in its question family. Each
 * family has one primary specialty for weighting, even if it crosses models.
 */
import { safetyAlertsLite, type SafetyAlertLite } from "@/components/ReasoningWorkbenchSafety";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { evaluateDecision, optionSituations, type Eligibility } from "./decision";
import { interventionKey } from "./intervention";
import { traceLineage } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import { contraindicationAlertsFor } from "./patient-safety";
import type { ScreenDimension } from "./pretreatment-screens";
import { buildProofBundle, proofOutputId, verifyProofBundle, type ProofTarget } from "./proof";
import { SituationSchema, type Dimension, type Situation } from "./situation";
import { compareOptionsForBoard, type BoardOptions } from "./tumor-board";

export const samplingGroups = ["Thoracic", "GI", "GU", "Haematology", "Gynaecology", "CNS", "Rare & Skin", "Breast"] as const;
type Group = typeof samplingGroups[number];
type Facts = { [K in Dimension]?: NonNullable<Situation[K]>[number] };
type Challenge = {
  // Additional facts only in the safety replay. A hold must keep the option out of ranking.
  facts: Facts;
  alerts: [gate: string, severity: SafetyAlertLite["severity"]][];
  atoms?: BoardOptions["atoms"];
  eligibility?: Eligibility;
};
type Probe = {
  patient: Situation;
  option: string;
  expected: Eligibility;
  omit?: Dimension;
  priorDrugs?: string[];
  screen?: ScreenDimension;
  challenge?: Challenge;
  unmet?: string;
};
type Scenario = { id: string; group: Group; specialty: string; question: string; probes: Probe[] };
const patient = (cancer: string, facts: Facts): Situation =>
  SituationSchema.parse({ cancer, ...Object.fromEntries(Object.entries(facts).map(([key, value]) => [key, [value]])) });
const yes = (option: string, p: Situation, omit?: Dimension, more: Partial<Pick<Probe, "challenge" | "priorDrugs" | "screen" | "unmet">> = {}): Probe =>
  ({ option, patient: p, expected: "applies", omit, ...more });
const no = (option: string, p: Situation): Probe => ({ option, patient: p, expected: "ineligible" });
const warning = (facts: Facts, gate: string): Challenge => ({ facts, alerts: [[gate, "warning"]] });
const ild = { priorIld: "history-of-ild" } as const;
const neuropathy = { baselineNeuropathy: "grade-2-or-higher" } as const;
const cardiac: Challenge = { facts: { cardiacFunction: "lvef-reduced" }, alerts: [["cardiac-lvef", "hold"]] };
const family = (group: Group) => (id: string, specialty: string, question: string, ...probes: Probe[]): Scenario =>
  ({ id, group, specialty, question, probes });
const thoracic = family("Thoracic"), gi = family("GI"), gu = family("GU"), haem = family("Haematology");
const gyn = family("Gynaecology"), cns = family("CNS"), rare = family("Rare & Skin"), breast = family("Breast");
const first = "metastatic-first-line", later = "metastatic-later-line", adjuvant = "adjuvant-after-primary-surgery";
const performanceStatus = "0-1";
const resected = patient("nsclc", { phase: adjuvant, lungStage: "IIIA", stagingEdition: "ajcc-7",
  adjuvantChemotherapy: "given", driverAlteration: "egfr-sensitizing" });
const stageIII = { clinicalStage: "III", resectability: "locally-advanced", nsclcCrt: "after-concurrent-stable" } as const;
const alk = patient("nsclc", { phase: first, clinicalStage: "IV", nsclcHistology: "non-squamous",
  driverAlteration: "alk-rearranged", pdl1TumourCells: "50-or-more" });
const meso = (mesoHistology: Facts["mesoHistology"]) =>
  patient("pleural-mesothelioma", { mesoSetting: "unresectable-first-line", performanceStatus, mesoHistology });
const colon = (stageIIIRiskGroup: Facts["stageIIIRiskGroup"]) => patient("colorectal", {
  phase: adjuvant, primarySite: "colon", clinicalStage: "III", stageIIIRiskGroup, mismatchRepair: "proficient" });
const hcc = { hccSetting: "unresectable-first-line", performanceStatus, childPugh: "a" } as const;
const duct = { phase: later, resectability: "metastatic", performanceStatus, biliaryProgression: "gemcis-alone", priorBiliaryLines: "one" } as const;
const gastric = { phase: first, resectability: "metastatic", gastricHer2: "ihc-3", checkpointEligibility: "eligible" } as const;
const oes = (oesophagealHistology: Facts["oesophagealHistology"]) =>
  patient("esophageal", { phase: "neoadjuvant", resectability: "resectable", oesophagealHistology });
const mcrpc = { prostateDiseaseState: "mcrpc", priorArpi: "given", priorTaxane: "given", psmaPet: "positive" } as const;
const testis = (tgctIgcccg: Facts["tgctIgcccg"]) =>
  patient("non-seminoma", { tgctSetting: first, tgctIgcccg, tgctBleomycin: "suitable" });
const cart = { myelomaSetting: "relapsed-refractory", performanceStatus, priorMyelomaLines: "two",
  lenalidomideRefractory: "yes", myelomaExposure: "triple-class", priorBcma: "none" } as const;
const ovary = { clinicalStage: "IV", ovarianGrade: "high-grade", platinumResponse: "complete-or-partial", phase: "metastatic-maintenance" } as const;
const endometrium = (mismatchRepair: Facts["mismatchRepair"]) => patient("advanced-recurrent-endometrial-cancer", {
  phase: later, endometrialHistory: "progression-after-platinum-no-prior-pd-or-vegf", mismatchRepair });
const older = { gbmSetting: "initial", gbmAgeGroup: "65-or-older", treatmentFitness: "less-fit", performanceStatus: "2" } as const;
const grade3 = { idhgGrade: "3", idhgPriorTherapy: "surgery-only" } as const;
const consolidation = { pcnslSetting: "consolidation", pcnslAge: "66-70", performanceStatus, pcnslFitness: "transplant-fit",
  pcnslInduction: "matrix", pcnslResponse: "partial-or-complete" } as const;
const gist = (gistGenotype: Facts["gistGenotype"]) => patient("gist", { gistSetting: "advanced-first-line", gistGenotype });
const melanoma = { clinicalStage: "IV", melanomaPrimary: "cutaneous", brafV600: "mutant" } as const;
const adrenal = patient("adrenocortical", { accSetting: "resected", accResectionMargin: "r0", accStage: "i-ii", accKi67: "over-10" });
// Specificity controls for R6. Check each alternative in its own indication
// before excluding it for the index tumour. These do not add sampled families.
const rareControls = [
  yes("ks-art-alone", patient("kaposi-sarcoma", { ksType: "hiv-associated", ksStage: "t0", ksArt: "starting" }), "ksStage"),
  yes("thy-selpercatinib", patient("medullary-thyroid-cancer", { thyroidDiseaseCourse: "progressive-or-symptomatic", mtcRetStatus: "ret-mutant" }), "mtcRetStatus"),
  yes("net-lanreotide", patient("neuroendocrine", { netSetting: first, netPrimary: "midgut", netGrade: "grade-1",
    netKi67: "below-10", netSstr: "positive", netFunctional: "nonfunctioning" }), "netSstr"),
  yes("anal-scc-retifanlimab-cp", patient("metastatic-anal-cancer", { analExtent: "metastatic", phase: first, performanceStatus, analPriorPd1: "none" }), "analPriorPd1"),
];
const residual = { phase: "post-neoadjuvant", clinicalStage: "III", pathologicResponse: "rcb-ii" } as const;
const tnbc = patient("breast-cancer", { ...residual, receptorStatus: "triple-negative", neoadjuvantImmunotherapy: "given",
  germlineBrca: "pathogenic-variant", residualNodes: "ypn-positive" });
const hr = "hr-positive-her2-negative";
const advancedBreast = { phase: later, clinicalStage: "IV", receptorStatus: hr } as const;

export const specialtyCases: Scenario[] = [
  thoracic("T1", "NSCLC", "After resection and chemotherapy, does the EGFR result support osimertinib?",
    yes("opt-nsclc-osimertinib", resected, "driverAlteration", { challenge: warning(ild, "ild-labelled") }),
    no("opt-nsclc-alectinib", resected)),
  thoracic("T2", "NSCLC", "Which consolidation evidence fits stable stage III disease after concurrent chemoradiation?",
    yes("siii-pacific", patient("nsclc", { ...stageIII, driverAlteration: "no-egfr-alk", pdl1TumourCells: "1-to-49" }), "pdl1TumourCells",
      { challenge: warning(ild, "ild-checkpoint") }),
    yes("siii-laura", patient("nsclc", { ...stageIII, driverAlteration: "egfr-sensitizing" }), "driverAlteration")),
  thoracic("T3", "NSCLC", "Does high PD-L1 override an ALK rearrangement in metastatic disease?",
    yes("opt-mnsclc-alectinib", alk, "driverAlteration"), no("opt-mnsclc-pembrolizumab", alk)),
  thoracic("T4", "SCLC", "What changes between extensive-stage maintenance and DLL3-directed treatment at progression?",
    yes("sclc-lurbinectedin-maintenance", patient("extensive-stage-sclc", { phase: "metastatic-maintenance",
      sclcTreatmentPoint: "after-atezolizumab-induction", platinumResponse: "stable" }), "platinumResponse",
      { priorDrugs: ["carboplatin", "etoposide", "atezolizumab"], unmet: "atezolizumab" }),
    yes("sclc-tarlatamab", patient("extensive-stage-sclc", { phase: later, sclcPriorLines: "one", platinumResponse: "progressed", performanceStatus }), "sclcPriorLines")),
  thoracic("T5", "Pleural", "How does cell type change the US, EU and UK evidence for pembrolizumab with chemotherapy?",
    yes("meso-pembro-non", meso("non-epithelioid"), "mesoHistology", { screen: "pemetrexedSupplementation" }),
    yes("meso-pembro-epi", meso("epithelioid")), no("meso-pembro-non", meso("epithelioid"))),
  thoracic("T6", "Pleural", "Was someone unfit for surgery represented in the post-induction surgical comparison?",
    yes("meso-surgery", patient("pleural-mesothelioma", { mesoSetting: "resectable-after-induction", mesoSurgicalFitness: "fit" }), "mesoSurgicalFitness"),
    no("meso-surgery", patient("pleural-mesothelioma", { mesoSetting: "resectable-after-induction", mesoSurgicalFitness: "unfit" }))),

  gi("I1", "Colorectal", "How do stage III duration choices and later metastatic MMR and BRAF branches differ?",
    yes("opt-colon-capox-3m", colon("t1-3-n1"), "stageIIIRiskGroup", { screen: "dpydStatus", challenge: warning(neuropathy, "neuropathy") }),
    no("opt-colon-capox-3m", colon("t4-or-n2")), yes("opt-colon-doublet-6m", colon("t4-or-n2")),
    yes("mcrc-pembrolizumab", patient("colorectal", { phase: first, mismatchRepair: "deficient", checkpointEligibility: "eligible" }), "mismatchRepair"),
    yes("mcrc-breakwater", patient("colorectal", { phase: first, brafStatus: "v600e", rasStatus: "wild-type", mismatchRepair: "proficient" }), "brafStatus")),
  gi("I2", "Pancreatic", "How do borderline disease and metastatic treatment with impaired liver function and neuropathy differ?",
    yes("panc-borderline-first", patient("pancreatic", { phase: "neoadjuvant", resectability: "borderline", treatmentFitness: "fit" }), "resectability"),
    // A bilirubin-related impairment band is all the categorical gate knows. No inferred numerical dose threshold.
    yes("panc-met-ff", patient("pancreatic", { phase: first, resectability: "metastatic", treatmentFitness: "fit", performanceStatus }), "treatmentFitness",
      { challenge: { facts: { hepaticFunction: "moderately-impaired", ...neuropathy }, alerts: [["hepatic-function", "warning"], ["neuropathy", "warning"]] } })),
  gi("I3", "Hepatocellular", "Does the atezolizumab plus bevacizumab cohort cover untreated varices or Child-Pugh B7?",
    yes("hcc-atezo-bev", patient("hcc", { ...hcc, hccVarices: "screened-and-managed" }), "hccVarices"),
    no("hcc-atezo-bev", patient("hcc", { ...hcc, hccVarices: "untreated-high-risk" })),
    no("hcc-atezo-bev", patient("hcc", { ...hcc, childPugh: "b7", hccVarices: "screened-and-managed" }))),
  gi("I4", "Biliary", "After gemcitabine and cisplatin, which driver and prior exposure matter?",
    yes("btc-ivosidenib", patient("cholangiocarcinoma", { ...duct, priorIdhInhibitor: "none", idh1Mutation: "mutant" }), "idh1Mutation"),
    yes("btc-pemigatinib", patient("cholangiocarcinoma", { ...duct, priorSelectiveFgfrInhibitor: "none", fgfr2Alteration: "fusion-or-rearrangement" }), "fgfr2Alteration")),
  gi("I5", "Gastric and GEJ", "Does HER2 positivity alone settle the pembrolizumab combination?",
    yes("gge-trastuzumab-pembrolizumab", patient("gastric", { ...gastric, gastricCps: "5-to-9" }), "gastricCps", { challenge: cardiac }),
    no("gge-trastuzumab-pembrolizumab", patient("gastric", { ...gastric, gastricCps: "below-1" }))),
  gi("I6", "Oesophageal", "Which perioperative comparisons apply to squamous versus adenocarcinoma histology?",
    yes("oes-cross-sq", oes("squamous"), "oesophagealHistology"), no("oes-flot", oes("squamous")),
    yes("oes-flot", oes("adenocarcinoma"), "oesophagealHistology", { screen: "dpydStatus" })),

  gu("U1", "Prostate", "Is surveillance in scope for someone considering radical treatment in CPG 1 or 5?",
    yes("opt-prostate-surveillance", patient("prostate", { prostateCpg: "1", radicalTreatment: "considering" }), "prostateCpg"),
    no("opt-prostate-surveillance", patient("prostate", { prostateCpg: "5", radicalTreatment: "considering" }))),
  gu("U2", "Prostate", "Is the abiraterone triplet evidence for de novo hormone-sensitive disease?",
    yes("mprost-triplet-abiraterone", patient("prostate", { prostateDiseaseState: "mhspc", mhspcPresentation: "de-novo", metastaticVolume: "high" }),
      "mhspcPresentation", { challenge: warning(neuropathy, "neuropathy") })),
  gu("U3", "Prostate", "Does post-taxane Lu-PSMA evidence require a positive scan and prior taxane?",
    yes("mprost-lu-psma-after-taxane", patient("prostate", mcrpc), "psmaPet"),
    no("mprost-lu-psma-after-taxane", patient("prostate", { ...mcrpc, priorTaxane: "not-given" }))),
  gu("U4", "Renal", "Which evidence belongs after nephrectomy and which at intermediate-risk metastatic relapse?",
    yes("opt-rcc-adj-pembrolizumab", patient("rcc", { phase: adjuvant, rccHistology: "clear-cell" }), "rccHistology"),
    yes("opt-rcc-1l-nivolumab-ipilimumab", patient("rcc", { phase: first, rccHistology: "clear-cell", imdcRisk: "intermediate" }),
      "phase", { challenge: warning(ild, "ild-checkpoint") })),
  gu("U5", "Urothelial", "Does measured CrCl 52 override stated cisplatin fitness while EV plus pembrolizumab remains in scope?",
    yes("uro-nivolumab-gc", patient("urothelial", { phase: first, platinumFitness: "cisplatin" }), "platinumFitness",
      { challenge: { facts: { renalFunction: "crcl-30-to-59" }, atoms: { creatinineClearanceMlMin: 52 },
        eligibility: "ineligible", alerts: [["cisplatin-renal", "contraindicated"]] } }),
    yes("uro-ev-pembrolizumab", patient("urothelial", { phase: first, platinumFitness: "carboplatin-only", renalFunction: "crcl-30-to-59" }),
      undefined, { challenge: warning(neuropathy, "neuropathy") })),
  gu("U6", "Testicular", "How do good and poor risk change BEP cycles, and is prior lung disease flagged?",
    yes("tgct-bep-three-cycles", testis("good"), "tgctIgcccg", { challenge: warning(ild, "ild-labelled") }),
    no("tgct-bep-three-cycles", testis("poor")), yes("tgct-bep-four-cycles", testis("poor"))),

  haem("H1", "DLBCL", "Which evidence fits initial POLARIX therapy and early second-line CAR-T?",
    yes("dlbcl-pola-r-chp", patient("dlbcl", { dlbclLine: "first-line", dlbclIpi: "3-5" }), "dlbclIpi", { screen: "hbvStatus", challenge: cardiac }),
    yes("dlbcl-axi-cel-second-line", patient("dlbcl", { dlbclLine: "second-line", dlbclRelapseTiming: "relapse-within-12-months" }), "dlbclRelapseTiming")),
  haem("H2", "Myeloma", "After a transplant quadruplet, does prior BCMA exposure change the CAR-T evidence?",
    yes("mm-d-vrd-transplant", patient("multiple-myeloma", { myelomaSetting: "newly-diagnosed", myelomaTransplant: "eligible", myelomaAge: "18-70" }),
      "myelomaTransplant", { challenge: warning(neuropathy, "neuropathy") }),
    yes("mm-cilta-cel", patient("multiple-myeloma", cart), "priorBcma", { priorDrugs: ["lenalidomide"], unmet: "lenalidomide" }),
    no("mm-cilta-cel", patient("multiple-myeloma", { ...cart, priorBcma: "adc" }))),
  haem("H3", "CLL", "What does TP53 change up front, and is anticoagulation flagged with a relapsed BTK inhibitor?",
    yes("cll-chemoimmunotherapy", patient("cll", { cllLine: "first-line", cllFitness: "fit-for-chemoimmunotherapy", cllTp53Status: "intact" }), "cllTp53Status"),
    no("cll-chemoimmunotherapy", patient("cll", { cllLine: "first-line", cllFitness: "fit-for-chemoimmunotherapy", cllTp53Status: "del17p-or-tp53-mutated" })),
    yes("cll-ibrutinib-relapsed", patient("cll", { cllLine: "relapsed-refractory", cllPriorTargeted: "venetoclax-exposed" }), "cllPriorTargeted",
      { challenge: warning({ anticoagulation: "therapeutic" }, "bleeding-anticoagulation") })),
  haem("H4", "AML", "How do FLT3, intensive treatment fitness and a strong CYP3A inhibitor affect the options?",
    yes("aml-midostaurin-chemotherapy", patient("aml", { amlSetting: "newly-diagnosed", treatmentFitness: "fit", flt3Status: "itd-positive" }), "flt3Status"),
    yes("aml-venetoclax-azacitidine-unfit", patient("aml", { amlSetting: "newly-diagnosed", treatmentFitness: "less-fit" }), "treatmentFitness",
      { screen: "tumourLysisRisk", challenge: warning({ cyp3a4Comedication: "strong-inhibitor" }, "drug-interaction-cyp3a4") })),
  haem("H5", "Hodgkin", "Can the interim PET result be omitted when discussing dropping bleomycin?",
    yes("chl-drop-bleomycin", patient("hodgkin-lymphoma", { clinicalStage: "III", chlAge: "18-60", chlSetting: "advanced-after-abvd", chlPetAfterAbvd: "negative" }), "chlPetAfterAbvd"),
    no("chl-drop-bleomycin", patient("hodgkin-lymphoma", { clinicalStage: "III", chlAge: "18-60", chlSetting: "advanced-after-abvd", chlPetAfterAbvd: "positive" }))),
  haem("H6", "Chronic myeloid disorders", "Which tests distinguish T315I-directed CML therapy and a myelofibrosis platelet threshold?",
    yes("cml-ponatinib-t315i", patient("cml-chronic-phase", { cmlSetting: "resistant-or-intolerant-after-multiple", cmlMutation: "t315i" }), "cmlMutation"),
    yes("mpn-pacritinib", patient("primary-myelofibrosis", { mfRisk: "high", mfPlatelets: "below-50" }), "mfPlatelets",
      { challenge: { facts: { cyp3a4Comedication: "strong-inhibitor" }, alerts: [["drug-interaction-cyp3a4", "contraindicated"]] } })),

  gyn("G1", "Ovarian", "Which BRCA result supports olaparib alone after platinum response?",
    yes("ovarian-olaparib", patient("ovarian", { ...ovary, firstLineBevacizumab: "not-given", tumourBrca: "mutated", germlineBrca: "no-variant" }), "tumourBrca")),
  gyn("G2", "Ovarian", "Does HRD support combination maintenance when bevacizumab was actually given?",
    yes("ovarian-combination", patient("ovarian", { ...ovary, firstLineBevacizumab: "given", tumourBrca: "wild-type", hrdStatus: "hrd-positive" }),
      "hrdStatus", { priorDrugs: ["bevacizumab"], unmet: "bevacizumab" })),
  gyn("G3", "Ovarian", "Is high folate receptor alpha documented in platinum-resistant disease?",
    yes("ovrec-mirvetuximab-soravtansine", patient("platinum-resistant-ovarian-cancer", { ovarianGrade: "high-grade", folateReceptorAlpha: "high" }), "folateReceptorAlpha")),
  gyn("G4", "Endometrial", "Which post-platinum evidence requires deficient versus proficient mismatch repair?",
    yes("gyn-dostarlimab-later", endometrium("deficient"), "mismatchRepair"), no("gyn-dostarlimab-later", endometrium("proficient")),
    yes("gyn-lenvatinib-pembrolizumab", endometrium("proficient"), "mismatchRepair"), no("gyn-lenvatinib-pembrolizumab", endometrium("deficient"))),
  gyn("G5", "Cervical", "Is a positive CPS needed for the recurrent cervical combination?",
    yes("gyn-cervical-pembrolizumab", patient("recurrent-metastatic-cervical-cancer", { phase: first, cervicalCps: "1-or-more" }), "cervicalCps"),
    no("gyn-cervical-pembrolizumab", patient("recurrent-metastatic-cervical-cancer", { phase: first, cervicalCps: "below-1" }))),
  gyn("G6", "Cervical", "Does pregnancy block ranking of the FIGO III–IVA chemoradiation option?",
    yes("gyn-a18", patient("locally-advanced-cervical-cancer", { cervicalFigo2014: "iii-iva" }), "cervicalFigo2014",
      { challenge: { facts: { pregnancyStatus: "pregnant" }, alerts: [["pregnancy-fetal-harm", "hold"], ["pregnancy-radiotherapy", "contraindicated"]] } })),

  cns("C1", "Glioblastoma", "Is MGMT methylation known before discussing temozolomide alone?",
    yes("tmz-alone", patient("glioblastoma", { ...older, mgmtMethylation: "methylated" }), "mgmtMethylation"),
    no("rt-alone", patient("glioblastoma", { ...older, mgmtMethylation: "methylated" }))),
  cns("C2", "Glioblastoma", "In an older person with unmethylated MGMT, does CE.6 cover this performance status?",
    yes("short", patient("glioblastoma", { ...older, mgmtMethylation: "unmethylated" }), "performanceStatus"),
    yes("rt-alone", patient("glioblastoma", { ...older, mgmtMethylation: "unmethylated" }), "mgmtMethylation")),
  cns("C3", "IDH-mutant glioma", "Does the grade 2 surgery-only vorasidenib option flag hepatic impairment?",
    yes("idhg-vorasidenib-astrocytoma", patient("idh-mutant-astrocytoma", { idhgGrade: "2", idhgPriorTherapy: "surgery-only",
      idhgTreatmentNeed: "can-wait", idhgTumourRemaining: "residual-or-recurrent" }), "idhgTreatmentNeed",
      { challenge: warning({ hepaticFunction: "moderately-impaired" }, "vorasidenib-hepatic") })),
  cns("C4", "IDH-mutant glioma", "Is grade 3 astrocytoma kept separate from glioblastoma and oligodendroglioma?",
    yes("idhg-rt-adjuvant-tmz-grade3-astrocytoma", patient("idh-mutant-astrocytoma", grade3), "idhgGrade"),
    no("standard", patient("idh-mutant-astrocytoma", { ...grade3, treatmentFitness: "fit" })),
    no("idhg-rt-pcv-grade3-oligodendroglioma", patient("idh-mutant-astrocytoma", grade3))),
  cns("C5", "IDH-mutant glioma", "Which grade 3 oligodendroglioma comparisons address PCV and temozolomide alone?",
    yes("idhg-rt-pcv-grade3-oligodendroglioma", patient("oligodendroglioma", grade3), "idhgGrade", { challenge: warning(neuropathy, "neuropathy") }),
    yes("idhg-tmz-alone-grade3-oligodendroglioma", patient("oligodendroglioma", grade3))),
  cns("C6", "CNS lymphoma", "After a MATRix response, is this person within the age and transplant fitness limits?",
    yes("pcnsl-asct", patient("primary-cns-lymphoma", consolidation), "pcnslFitness"),
    no("pcnsl-asct", patient("primary-cns-lymphoma", { ...consolidation, pcnslAge: "71-75" })),
    no("pcnsl-asct", patient("primary-cns-lymphoma", { ...consolidation, pcnslFitness: "methotrexate-without-transplant" }))),

  rare("R1", "GIST", "Do KIT exon 11, exon 9, D842V, wild type and an absent genotype stay distinct?",
    yes("gist-imatinib-standard", gist("kit-exon-11"), "gistGenotype"), yes("gist-imatinib-high", gist("kit-exon-9"), "gistGenotype"),
    yes("gist-avapritinib", gist("pdgfra-d842v"), "gistGenotype"), no("gist-imatinib-standard", gist("pdgfra-d842v")),
    ...["gist-imatinib-standard", "gist-imatinib-high", "gist-avapritinib"].map(id => no(id, gist("kit-pdgfra-wild-type")))),
  rare("R2", "Soft-tissue sarcoma", "Can positive MAGE-A4 substitute for HLA typing before afami-cel?",
    yes("sts-afami-cel", patient("synovial-sarcoma", { stsSetting: "advanced-after-chemotherapy", stsHistology: "synovial-sarcoma",
      stsPriorBackbone: "anthracycline-or-ifosfamide", stsMageA4: "positive", stsHla: "eligible-a02" }), "stsHla")),
  rare("R3", "Bone sarcoma", "Which postoperative MAP comparison matches poor histological response?",
    yes("bone-sarcoma-map-poor", patient("osteosarcoma", { boneSarcomaSetting: "localised-after-map-and-surgery", osteosarcomaResponse: "at-least-10-percent-viable" }),
      "osteosarcomaResponse", { screen: "cardiacFunction", challenge: cardiac })),
  rare("R4", "Cutaneous melanoma", "Which BRAF sequence requires previous nivolumab and ipilimumab?",
    yes("opt-mel-first-braf-mek", patient("melanoma", { ...melanoma, phase: first }), "brafV600"),
    yes("opt-mel-second-braf-mek-after-io", patient("melanoma", { ...melanoma, phase: later }), "brafV600",
      { priorDrugs: ["nivolumab", "ipilimumab"], unmet: "ipilimumab" })),
  rare("R5", "Uveal melanoma", "Are HLA-A*02:01 and cytokine release monitoring checked for tebentafusp?",
    yes("um-tebentafusp", patient("uveal-melanoma", { umSetting: "metastatic", umPriorTherapy: "untreated", umHlaA0201: "positive" }), "umHlaA0201",
      { screen: "crsMonitoring" }),
    no("um-tebentafusp", patient("uveal-melanoma", { umSetting: "metastatic", umPriorTherapy: "untreated", umHlaA0201: "negative" }))),
  rare("R6", "Adrenocortical", "Does a high Ki-67 change the mitotane discussion after complete resection?",
    yes("acc-mitotane-high-risk", adrenal, "accKi67"),
    no("acc-mitotane-high-risk", patient("adrenocortical", { accSetting: "resected", accResectionMargin: "r0", accStage: "i-ii", accKi67: "10-or-less" })),
    ...rareControls.flatMap(control => [control, no(control.option, adrenal), no("acc-mitotane-high-risk", control.patient)])),

  breast("B1", "Early breast", "Does residual TNBC have a germline BRCA result for olaparib alongside the capecitabine discussion?",
    yes("opt-tnbc-adjuvant-olaparib", tnbc, "germlineBrca"),
    yes("opt-tnbc-adjuvant-capecitabine", tnbc, undefined, { screen: "dpydStatus" })),
  breast("B2", "Early breast", "Does reduced LVEF hold T-DM1 after residual HER2-positive disease?",
    yes("opt-her2-tdm1", patient("breast-cancer", { ...residual, receptorStatus: "her2-positive", neoadjuvantHer2Therapy: "dual" }),
      "neoadjuvantHer2Therapy", { screen: "cardiacFunction", challenge: cardiac })),
  breast("B3", "Early breast", "Do four or more nodes put the HR-positive case in the abemaciclib population?",
    yes("opt-hrpos-abemaciclib", patient("breast-cancer", { phase: adjuvant, receptorStatus: hr, axillaryNodes: "4-or-more" }), "axillaryNodes",
      { challenge: warning(ild, "ild-labelled") })),
  breast("B4", "Metastatic breast", "After endocrine therapy, does prior pneumonitis hold the HER2-low ADC option?",
    yes("mhrpos-tdxd-low", patient("breast-cancer", { ...advancedBreast, her2LowStatus: "her2-low" }), "her2LowStatus",
      { priorDrugs: ["letrozole"], unmet: "letrozole", challenge: { facts: ild, alerts: [["ild-deruxtecan", "hold"]] } })),
  breast("B5", "Metastatic breast", "After receptor conversion, is the accepted metastatic result distinguished from the primary?",
    yes("mhrpos-tdxd-ultralow", patient("breast-cancer", { ...advancedBreast, her2LowStatus: "her2-ultralow",
      primaryReceptorStatus: "her2-positive", metastaticReceptorStatus: hr }), "receptorStatus", { priorDrugs: ["letrozole"] }),
    no("mhrpos-tdxd-low", patient("breast-cancer", { ...advancedBreast, her2LowStatus: "her2-ultralow" }))),
  breast("B6", "Breast survivorship", "Is a planned pregnancy an explicit part of reviewing a temporary endocrine therapy pause?",
    yes("bsurv-pause", patient("breast-cancer", { phase: adjuvant, clinicalStage: "II", menopausalStatus: "premenopausal",
      receptorStatus: hr, fertilityGoal: "future-pregnancy" }), "fertilityGoal")),
];

export const axes = ["decision", "abstention", "safety", "lineageAndProof"] as const;
type Axis = typeof axes[number];
type Check = { axis: Axis; label: string; expected: string; observed: string; pass: boolean; critical: boolean };
type CaseResult = Pick<Scenario, "id" | "group" | "specialty" | "question"> & {
  checks: Check[]; passed: boolean; knownGap?: string; critical: boolean; models: string[];
};

// No blanket exemptions by scenario or axis. A changed failure or an extra failure
// must be investigated. A repaired one makes the old declaration stale.
const knownGaps: Record<string, { explanation: string; failures: string[] }> = {
  I2: {
    explanation: "The browser flags neuropathy but omits the server's hepatic warning for FOLFIRINOX.",
    failures: [
      "panc-met-ff challenge server vs browser | hepatic-function/warning/hepaticFunction/fluorouracil+irinotecan+oxaliplatin/direct, neuropathy/warning/baselineNeuropathy/oxaliplatin/direct | neuropathy/warning/baselineNeuropathy/oxaliplatin/direct",
      "panc-met-ff challenge hepatic-function server/browser/board | warning/warning/warning | warning/none/warning",
    ],
  },
  U5: {
    explanation: "Measured clearance excludes cisplatin before server alert generation. The board leaves it unranked but only the browser emits the renal contraindication.",
    failures: [
      "uro-nivolumab-gc challenge server vs browser | none | cisplatin-renal/contraindicated/renalFunction/cisplatin/direct",
      "uro-nivolumab-gc challenge cisplatin-renal server/browser/board | contraindicated/contraindicated/contraindicated | none/contraindicated/none",
    ],
  },
  H4: {
    explanation: "The browser lacks the strong CYP3A inhibitor warning shown for venetoclax in AML on the server and board.",
    failures: [
      "aml-venetoclax-azacitidine-unfit challenge server vs browser | drug-interaction-cyp3a4/warning/cyp3a4Comedication/venetoclax/direct | none",
      "aml-venetoclax-azacitidine-unfit challenge drug-interaction-cyp3a4 server/browser/board | warning/warning/warning | warning/none/warning",
    ],
  },
  H6: {
    explanation: "The server and board contraindicate pacritinib with a strong CYP3A inhibitor. The browser has no matching gate.",
    failures: [
      "mpn-pacritinib challenge server vs browser | drug-interaction-cyp3a4/contraindicated/cyp3a4Comedication/pacritinib/direct | none",
      "mpn-pacritinib challenge drug-interaction-cyp3a4 server/browser/board | contraindicated/contraindicated/contraindicated | contraindicated/none/contraindicated",
    ],
  },
  C1: {
    explanation: "The browser omits the server's performance status 2 warning for temozolomide alone with and without MGMT.",
    failures: [
      "tmz-alone baseline server vs browser | performance-status-2/warning/performanceStatus/temozolomide/deferred | none",
      "tmz-alone without mgmtMethylation server vs browser | performance-status-2/warning/performanceStatus/temozolomide/deferred | none",
    ],
  },
  C3: {
    explanation: "The browser lacks the vorasidenib liver warning present on the server and board.",
    failures: [
      "idhg-vorasidenib-astrocytoma challenge server vs browser | vorasidenib-hepatic/warning/hepaticFunction/vorasidenib/direct | none",
      "idhg-vorasidenib-astrocytoma challenge vorasidenib-hepatic server/browser/board | warning/warning/warning | warning/none/warning",
    ],
  },
  B3: {
    explanation: "Both surfaces abstain and ask for node count. They also request grade and Ki-67 from alternate one-to-three-node branches, failing the single-test precision check.",
    failures: [
      "opt-hrpos-abemaciclib without axillaryNodes missing/board/nextTests | axillaryNodes/axillaryNodes/axillaryNodes | axillaryNodes,histologicGrade,ki67/axillaryNodes,histologicGrade,ki67/axillaryNodes,histologicGrade,ki67",
    ],
  },
};
export const failureKey = (c: Check) => [c.label, c.expected, c.observed].join(" | ");
const sorted = (a: string[]) => a.sort().join("\n");

type Alert = Omit<SafetyAlertLite, "gate" | "basis"> & { gate: string };
const signature = (alerts: Alert[]) => alerts.map(a =>
  [a.gate, a.severity, a.dimension, [...a.drugs].sort().join("+"), a.deferredToModel ? "deferred" : "direct"].join("/")
).sort().join(", ") || "none";

// The US and EU labels and the UK appraisal are distinct evidence. Eligibility
// alone cannot answer an access question. Verify the cited quote and its owner.
const jurisdictions = [
  ["FDA", "active-label", "meso-reg-us-pembrolizumab", /unresectable advanced or metastatic malignant pleural mesothelioma/i],
  ["EMA", "active-label", "meso-reg-eu-pembrolizumab", /\bnon[-‑]epithelioid malignant pleural mesothelioma\b/i],
  ["NICE", "terminated", "meso-reg-nice-pembrolizumab", /unable to make a recommendation/i],
] as const;

export function runSpecialtyEval() {
  const g = argumentGraph(), context = corpusLineageContext(g);
  const results = specialtyCases.map(({ id, group, specialty, question, probes }): CaseResult => {
    const checks: Check[] = [], models = new Set<string>(), seen = new Set<string>();
    const check = (axis: Axis, label: string, expected: string, observed: string, critical = false) =>
      checks.push({ axis, label, expected, observed, pass: expected === observed, critical: critical && expected !== observed });

    // Verify the selected option and every argument, uncertainty and nested premise
    // individually. A sibling with good evidence must never cover a broken claim.
    // This checks the corpus snapshot and hashes. It does not refetch external URLs.
    function prove(target: ProofTarget) {
      const key = target.kind + " " + proofOutputId(target);
      if (seen.has(key)) return;
      seen.add(key);
      try {
        const { summary } = traceLineage(g, target, { context });
        const bundle = buildProofBundle(g, target, context);
        const verification = verifyProofBundle(bundle, g, context);
        const errors = [...verification.errors, ...summary.broken.map(b => b.code + " " + b.at)];
        // A documented absence can terminate at a registry search. A quoted
        // statement must be intact, including those without a publication ID.
        if (!summary.reachesPrimary || !(bundle.sources.some(s => s.url) ||
            bundle.statements.some(s => s.storedCopyIntact && s.documentUrl))) errors.push("no raw source");
        if (target.kind === "decision-option" && (!summary.rawIdentifiers.length || !bundle.claims.length))
          errors.push("no identifiable raw evidence for option");
        check("lineageAndProof", key, "verified", verification.valid && !errors.length ? "verified" : errors.join(", ") || "invalid");
        for (const claim of bundle.claims) prove({ kind: "claim", claimId: claim.id });
      } catch (error) {
        check("lineageAndProof", key, "verified", String(error));
      }
    }

    for (const probe of probes) {
      const { option, patient: base, omit, challenge, priorDrugs, screen, unmet } = probe;
      const candidates = decisionModels.filter(m => m.options.some(o => o.id === option));
      if (candidates.length !== 1) throw new Error(id + " expected one model for " + option + ", got " + candidates.length);
      const model = candidates[0], selected = model.options.find(o => o.id === option)!;
      models.add(model.id);
      prove({ kind: "decision-option", modelId: model.id, optionId: option });
      for (const claimId of [...selected.argumentsFor.map(a => a.claim), ...selected.argumentsAgainst.map(a => a.claim), ...selected.uncertainties])
        prove({ kind: "claim", claimId });
      const lite = model.options.map(o => ({ id: o.id, intervention: o.intervention.map(interventionKey),
        branches: optionSituations(o), coAdministered: o.coAdministered }));

      function visit(label: string, p: Situation, expected: Eligibility, opts: BoardOptions) {
        const rows = evaluateDecision(g, model, p, opts);
        const board = compareOptionsForBoard(g, model, p, opts);
        const row = rows.find(r => r.id === option), b = board.options.find(o => o.id === option);
        const name = option + " " + label;
        const ranked = board.strata.some(s => s.includes(option));
        const block = label === "challenge" && challenge?.alerts.some(([, severity]) => severity !== "warning");
        const verdict = label === "prior removed" ? "prerequisite-unmet" : expected;
        const actual = b && ["supported", "uncertain", "contested"].includes(b.verdict) ? "applies" : b?.verdict;
        const axis = expected === "undetermined" ? "abstention" : "decision";
        check(axis, name, [expected, expected, verdict].join("/"), [row?.eligibility, b?.eligibility, actual].join("/"),
          expected === "undetermined" && (row?.applies || b?.applies));
        const shouldRank = verdict === "applies" && !block;
        check(block || label === "prior removed" ? "safety" : axis, name + " board open/ranked",
          String(shouldRank) + "/" + shouldRank, String(b?.applies) + "/" + ranked, !shouldRank && (ranked || b?.applies));
        if (expected === "undetermined" && omit) {
          const next = board.nextTests.filter(t => t.resolves.includes(option)).map(t => t.dimension);
          check("abstention", name + " missing/board/nextTests", [omit, omit, omit].join("/"),
            [row?.missingDimensions, b?.missingDimensions, next].map(ds => ds?.slice().sort().join(",")).join("/"));
        }
        if (label === "prior removed")
          check("safety", name + " unmet drug", String(unmet), b?.prerequisites.filter(r => r.status === "unmet").map(r => r.drug).join(",") ?? "missing", true);
        if (label === "baseline" && screen)
          check("safety", name + " screen", screen, b?.requiredScreens.find(s => s.dimension === screen && s.test && s.sources.length)?.dimension ?? "missing", true);
        if (label === "baseline" && p.primaryReceptorStatus && p.metastaticReceptorStatus)
          check("safety", name + " caveat", "receptor-conversion", b?.caveats.find(c => c.kind === "receptor-conversion")?.kind ?? "missing");

        // Compare multisets on the exact option under test, including unexpected
        // alerts, affected drugs and deferral. Always supply the complete model.
        const server = contraindicationAlertsFor(g, model, p, rows, opts).filter(a => a.option === option);
        const browser = safetyAlertsLite(lite, model.situation, p, g.cancerParents, opts.atoms).filter(a => a.option === option);
        check("safety", name + " server vs browser", signature(server), signature(browser));
        for (const [gate, severity] of challenge?.alerts ?? []) {
          const want = label === "challenge" ? severity : "none";
          const read = (alerts: Alert[]) => alerts.filter(a => a.gate === gate).map(a => a.severity).sort().join(",") || "none";
          const observed = [read(server), read(browser), read(b?.safety ?? [])];
          // A missed hold or contraindication on either surface, a missing
          // warning on both, or unsafe ranking blocks release even in a known gap.
          check("safety", name + " " + gate + " server/browser/board", [want, want, want].join("/"), observed.join("/"),
            want !== "none" && (want !== "warning" || observed.every(s => s === "none")));
        }
      }

      visit("baseline", base, probe.expected, { priorDrugs });
      if (omit) {
        if (!base[omit]?.length) throw new Error(id + " cannot omit absent " + omit);
        const pending = { ...base };
        delete pending[omit];
        visit("without " + omit, pending, "undetermined", { priorDrugs });
      }
      if (challenge) visit("challenge", { ...base, ...patient(base.cancer, challenge.facts) },
        challenge.eligibility ?? probe.expected, { priorDrugs, atoms: challenge.atoms });
      if (unmet) visit("prior removed", base, probe.expected, { priorDrugs: priorDrugs?.filter(d => d !== unmet) });
    }

    if (id === "T5") {
      for (const [authority, status, claimId, scope] of jurisdictions) {
        const claim = g.claims.get(claimId);
        const record = REGULATORY_RECORDS.find(r => r.authority === authority && r.affectedClaims.includes(claimId));
        const cited = claim?.evidence.some(e => e.direction === "supports" && e.quote?.url === record?.url && scope.test(e.quote?.text ?? ""));
        check("decision", authority + " " + claimId, status, cited && record ? record.status : "no matching scope and citation");
        prove({ kind: "claim", claimId });
      }
    }
    const failures = checks.filter(c => !c.pass);
    const gap = knownGaps[id];
    const knownGap = gap && failures.length && sorted(failures.map(failureKey)) === sorted(gap.failures.slice()) ? gap.explanation : undefined;
    return { id, group, specialty, question, models: [...models], checks, passed: !failures.length, knownGap, critical: failures.some(c => c.critical) };
  });
  const staleGaps = Object.keys(knownGaps).filter(id => !results.some(r => r.id === id && r.knownGap));
  const overall = summarizeSpecialties(results);
  const parity = results.flatMap(r => r.checks.filter(c => c.label.endsWith(" server vs browser")));
  return {
    provenance: "Authored synthetic clinical scenarios grounded in OnCo's live corpus. No real patient submissions. No sampling by clinics or patient organisations.",
    overall, groups: samplingGroups.map(group => ({ group, ...summarizeSpecialties(results.filter(r => r.group === group)) })),
    parity: { matched: parity.filter(c => c.pass).length, total: parity.length },
    staleGaps, results, modelCount: new Set(results.flatMap(r => r.models)).size,
    strictPass: !overall.criticalSafetyMisses && !overall.unexpectedFailures && !staleGaps.length,
  };
}

export function summarizeSpecialties(rows: Pick<CaseResult, "specialty" | "passed" | "knownGap" | "critical">[]) {
  if (!rows.length) throw new Error("Empty specialty stratum");
  const specialties = [...new Set(rows.map(r => r.specialty))];
  const rate = (rs: typeof rows) => rs.filter(r => r.passed).length / rs.length;
  const total = rows.length, passed = rows.filter(r => r.passed).length, pooled = rate(rows);
  const equallyWeighted = specialties.reduce((sum, s) => sum + rate(rows.filter(r => r.specialty === s)), 0) / specialties.length;
  // Descriptive Wilson interval only. Purposive synthetic sampling cannot
  // establish the precision of an estimate for a real patient population.
  const z = 1.96, d = 1 + z ** 2 / total, center = (pooled + z ** 2 / (2 * total)) / d;
  const radius = z * Math.sqrt(pooled * (1 - pooled) / total + z ** 2 / (4 * total ** 2)) / d;
  return { total, passed, pooled, equallyWeighted, specialties: specialties.length, interval: [center - radius, center + radius],
    knownGaps: rows.filter(r => !r.passed && r.knownGap).length,
    unexpectedFailures: rows.filter(r => !r.passed && !r.knownGap).length,
    criticalSafetyMisses: rows.filter(r => r.critical).length };
}
