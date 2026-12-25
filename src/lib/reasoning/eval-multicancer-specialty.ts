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
import { safetyAlertsLite, type SafetyAlertLite } from "@/lib/reasoning/workbench-safety";
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { REGULATORY_RECORDS } from "@/data/reasoning/regulatory";
import { evaluateDecision, optionSituations, type Eligibility } from "./decision";
import { evaluateEnrolmentEnvelope, type EnvelopeCriterion, type EnvelopeFit } from "./enrolment-envelope";
import { interventionKey } from "./intervention";
import { traceLineage } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import { contraindicationAlertsFor } from "./patient-safety";
import type { ScreenDimension } from "./pretreatment-screens";
import { buildProofBundle, proofOutputId, verifyProofBundle, type ProofTarget } from "./proof";
import { SituationSchema, type Dimension, type Situation } from "./situation";
import { compareOptionsForBoard, envelopeGraph, type BoardOptions, type RechallengeWarning } from "./tumor-board";

export const samplingGroups = ["Thoracic", "GI", "GU", "Haematology", "Gynaecology", "CNS", "Rare & Skin", "Breast"] as const;
type Group = typeof samplingGroups[number];
type Facts = { [K in Dimension]?: NonNullable<Situation[K]>[number] };
type Challenge = {
  // Additional facts only in the safety replay. A hold must keep the option out of ranking.
  facts: Facts;
  alerts: [gate: string, severity: SafetyAlertLite["severity"]][];
  atoms?: BoardOptions["atoms"];
  eligibility?: Eligibility;
  // Fitness can exclude a regimen while the board retains its evidence verdict.
  evidenceVerdict?: Eligibility;
};
type Probe = {
  patient: Situation;
  option: string;
  expected: Eligibility;
  omit?: Dimension;
  additionalMissing?: Dimension[];
  unresolved?: Facts;
  supports?: string[];
  against?: string[];
  atoms?: BoardOptions["atoms"];
  envelope?: [cohort: string, criterion: EnvelopeCriterion | "overall", fit: EnvelopeFit];
  fertility?: "referral" | "none";
  absentScreen?: ScreenDimension;
  mitotaneSubstrates?: string[];
  priorDrugs?: string[];
  rechallenge?: Pick<RechallengeWarning, "prior" | "drug" | "relation">;
  screen?: ScreenDimension;
  challenge?: Challenge;
  unmet?: string;
};
type Scenario = { id: string; group: Group; specialty: string; question: string; probes: Probe[] };
const patient = (cancer: string, facts: Facts): Situation =>
  SituationSchema.parse({ cancer, ...Object.fromEntries(Object.entries(facts).map(([key, value]) => [key, [value]])) });
const yes = (option: string, p: Situation, omit?: Dimension, more: Omit<Probe, "patient" | "option" | "expected" | "omit"> = {}): Probe =>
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

// Fixed boundary cases. Do not derive any of these answers from model branches.
const afterLorlatinib = patient("nsclc", { phase: later, clinicalStage: "IV", nsclcHistology: "non-squamous",
  driverAlteration: "alk-rearranged", lorlatinibProgression: "progressed" });
const belowOne = patient("nsclc", { ...stageIII, driverAlteration: "no-egfr-alk", pdl1TumourCells: "below-1" });
const brainClear = patient("extensive-stage-sclc", { phase: "metastatic-maintenance",
  platinumResponse: "complete-or-partial", cnsMetastasisStatus: "none" });
const thymic = (thymicHistology: Facts["thymicHistology"], thymicCheckpointHistory: Facts["thymicCheckpointHistory"]) =>
  patient("thymic-epithelial", { thymicSetting: "after-cisplatin", thymicHistology, thymicCheckpointHistory });
const localAnal = patient("localised-anal-cancer", { clinicalStage: "II" });
const hsil = patient("anal-hsil-precursor", { analHsilPopulation: "hiv-age-35-plus-biopsy-confirmed" });
const incidental = { gallbladderOperation: "after-cholecystectomy", gallbladderT: "t2", resectability: "resectable", treatmentFitness: "fit" } as const;
const polyp = (polypSizeBand: Facts["polypSizeBand"], polypRiskFactors: Facts["polypRiskFactors"] = "none") =>
  patient("gallbladder", { polypSizeBand, polypRiskFactors, polypSurgery: "fit-and-accepts", polypGrowth: "first", polypSymptoms: "absent-or-explained" });
const jaundice = { phase: first, resectability: "metastatic", performanceStatus, obstructiveJaundice: "yes" } as const;
const stageOne = { tgctSetting: "stage-i", tgctLvi: "present", tgctBleomycin: "suitable" } as const;
const poorRisk = { tgctSetting: first, tgctIgcccg: "poor", tgctBleomycin: "suitable" } as const;
const cpg3 = patient("prostate", { prostateCpg: "3", radicalTreatment: "considering" });
const cystectomy = patient("muscle-invasive-bladder-cancer", { phase: adjuvant, urothelialNac: "none", urothelialMargins: "negative",
  urothelialPathology: "t3-4a-or-node-positive", adjuvantCisplatin: "ineligible-or-declined", neoadjuvantImmunotherapy: "not-given" });
const renal = (imdcRisk: Facts["imdcRisk"]) => patient("rcc", { phase: first, rccHistology: "clear-cell", imdcRisk });
const induction = { pcnslSetting: "untreated", pcnslAge: "66-70", pcnslFitness: "transplant-fit", performanceStatus } as const;
const cd30 = { tclSetting: "untreated-ptcl", tclAge: "18-60", tclCd30: "positive", performanceStatus } as const;
const wm = (wmMyd88: Facts["wmMyd88"]) => patient("waldenstrom", { wmSetting: "relapsed-before-covalent-btk", wmMyd88 });
const t315i = patient("cml-chronic-phase", { cmlSetting: "resistant-or-intolerant-after-one", cmlMutation: "t315i" });
const phNegative = { allSetting: "consolidation", allLineage: "b-cell", allPhStatus: "ph-negative", allMrd: "negative", allAge: "66-to-70" } as const;
const qtc485: Challenge = { facts: {}, atoms: { qtcMs: 485 }, alerts: [["qt-prolongation", "hold"]] };
const inhibitor = warning({ cyp3a4Comedication: "strong-inhibitor" }, "drug-interaction-cyp3a4");
const noBev = { ...ovary, firstLineBevacizumab: "not-given" } as const;
const onBev = { ...ovary, firstLineBevacizumab: "given" } as const;
const resistant = patient("platinum-resistant-ovarian-cancer", { ovarianGrade: "high-grade", folateReceptorAlpha: "high", priorBevacizumab: "given" });
const sensitive = patient("platinum-sensitive-ovarian-cancer", { priorParpInhibitor: "exposed" });
const duo = (mismatchRepair: Facts["mismatchRepair"]) =>
  patient("advanced-recurrent-endometrial-cancer", { phase: first, endometrialHistory: "untreated", mismatchRepair });
const grade2 = { idhgGrade: "2", idhgPriorTherapy: "surgery-only", idhgTumourRemaining: "residual-or-recurrent" } as const;
const wait = patient("idh-mutant-astrocytoma", { ...grade2, idhgTreatmentNeed: "can-wait" });
const treat = patient("idh-mutant-astrocytoma", { ...grade2, idhgTreatmentNeed: "needed-now", idhgRisk: "high-risk" });
const gbm = { gbmSetting: "initial", treatmentFitness: "fit" } as const;
const keynote24 = (cnsMetastasisStatus: Facts["cnsMetastasisStatus"]) => patient("nsclc", {
  phase: first, clinicalStage: "IV", driverAlteration: "no-egfr-alk", pdl1TumourCells: "50-or-more", cnsMetastasisStatus });
const lowKi67 = patient("adrenocortical", { accSetting: "resected", accResectionMargin: "r0", accStage: "i-ii", accKi67: "10-or-less" });
const ewing = patient("ewing-sarcoma", { boneSarcomaSetting: "localised-at-diagnosis" });
const synovial = patient("synovial-sarcoma", { stsSetting: "advanced-after-chemotherapy", stsHistology: "synovial-sarcoma",
  stsPriorBackbone: "anthracycline-or-ifosfamide", stsHla: "eligible-a02", stsMageA4: "positive" });
const hepaticSpread = patient("uveal-melanoma", { umSetting: "metastatic", umPriorTherapy: "untreated", performanceStatus,
  umLiverSpread: "liver-only", umLiverInvolvement: "half-or-less", umHlaA0201: "positive" });
const skin = patient("cutaneous-scc", { csccSetting: "recurrent-or-metastatic" });
const merkel = patient("merkel-cell-carcinoma", { mccSetting: "metastatic", mccPriorSystemic: "none" });
const superficial = patient("basal-cell-carcinoma", { bccRisk: "low", bccExcision: "unsuitable-or-declined", bccSubtype: "superficial" });
const nipple = patient("breast-cancer", { clinicalStage: "II", tumourToNippleDistance: "up-to-1cm", nippleMargin: "negative" });
const b51 = patient("breast-cancer", { phase: "post-neoadjuvant", clinicalStage: "III", baselineNodalStatus: "cN1",
  breastProcedure: "conservation", breastB51Criteria: "meets", postNeoadjuvantPathNodes: "ypN0" });
const wholeBreast = patient("breast-cancer", { phase: adjuvant, clinicalStage: "I", breastProcedure: "conservation",
  breastRtField: "whole-breast", breastRtSchedule: "ultra-hypofractionated-5f", breastRtOmission: "meets-ng101",
  receptorStatus: hr, histologicGrade: "2", axillaryNodes: "none" });
const followUp = patient("breast-cancer", { clinicalStage: "II", surveillanceContext: "asymptomatic-curative-follow-up" });
const her2First = patient("breast-cancer", { phase: first, clinicalStage: "IV", receptorStatus: "her2-positive", cnsMetastasisStatus: "none" });
const dual = patient("breast-cancer", { ...advancedBreast, esr1Mutation: "mutated", pi3kAktPten: "pik3ca-mutated" });

// Paired controls for families 13–16. Each challenge changes the safety history
// independently of the withheld clinical fact and the explicit exclusion.
const transplant: Challenge = { facts: { immuneHistory: "solid-organ-transplant" }, alerts: [["transplant-autoimmune", "hold"]] };
const autoimmune: Challenge = { facts: { immuneHistory: "active-autoimmune-disease" }, alerts: [["transplant-autoimmune", "hold"]] };
const poorClearance: Challenge = { facts: { renalFunction: "crcl-under-30" }, alerts: [["cisplatin-renal", "contraindicated"]] };
const priorHbv: Challenge = { facts: { hbvStatus: "resolved-anti-hbc-positive" }, alerts: [["hbv-reactivation", "hold"]] };
const poorDpd: Challenge = { facts: { dpydStatus: "poor-metaboliser" }, alerts: [["dpyd-deficiency", "contraindicated"]] };
const priorPneumonitis: Challenge = { facts: ild, alerts: [["ild-deruxtecan", "hold"]] };
const egfr = patient("nsclc", { phase: first, clinicalStage: "IV", driverAlteration: "egfr-sensitizing", nsclcHistology: "non-squamous" });
const limited = patient("limited-stage-sclc", { sclcTreatmentPoint: "after-concurrent-chemoradiotherapy", platinumResponse: "stable" });
const rectum = patient("colorectal", { primarySite: "rectum", phase: "neoadjuvant", clinicalStage: "III", mismatchRepair: "deficient" });
const rapido = patient("colorectal", { primarySite: "rectum", phase: "neoadjuvant", clinicalStage: "III", mismatchRepair: "proficient",
  rectalRapidoRisk: "high-on-mri", performanceStatus, treatmentFitness: "fit" });
const claudin = patient("gastric", { phase: first, resectability: "metastatic", gastricHer2: "negative", cldn182: "positive" });
const embolisation = patient("hcc", { hccSetting: "tace-eligible", performanceStatus, childPugh: "b7", hccGiBleeding: "over-six-to-twelve-months" });
const card = patient("prostate", { ...mcrpc, arpiProgression: "within-12-months" });
const follicular = patient("follicular-lymphoma", { flSetting: "relapsed-after-one-line", flRituximab: "previously-treated-not-refractory" });
const mantle = patient("mantle-cell-lymphoma", { mclLine: "relapsed-refractory", mclPriorTargeted: "no-btk-or-bcl2-inhibitor", performanceStatus });
const fitCll = patient("cll", { cllLine: "first-line", cllFitness: "fit-for-chemoimmunotherapy", cllTp53Status: "intact" });
const vulvar = patient("vulvar", { vulvarHistology: "squamous", vulvarSetting: "recurrent-or-metastatic", vulvarPriorDrugTreatment: "previous-drug-treatment" });
const earlyRelapse = patient("advanced-recurrent-endometrial-cancer", { phase: first, endometrialHistory: "adjuvant-6-to-under-12m", mismatchRepair: "deficient" });
const activeBrain = patient("breast-cancer", { phase: later, clinicalStage: "IV", receptorStatus: "her2-positive", cnsMetastasisStatus: "active-untreated" });
const neck = patient("recurrent-metastatic-hnscc", { phase: first, hnsccPlatinumStatus: "not-refractory", hnsccCps: "1-to-9" });
const nasopharynx = patient("nasopharyngeal", { npcSetting: "locoregionally-advanced-untreated", npcRiskGroup: "t3n1" });
const palpable = patient("melanoma", { clinicalStage: "III", melanomaPrimary: "cutaneous", melanomaNodalPresentation: "clinically-detected", phase: "neoadjuvant" });
const earlyTnbc = patient("breast-cancer", { phase: "neoadjuvant", clinicalStage: "II", receptorStatus: "triple-negative" });
const metastaticTnbc = { clinicalStage: "IV", receptorStatus: "triple-negative" } as const;
const highCps = patient("breast-cancer", { ...metastaticTnbc, phase: first, pdl1Cps: "10-or-more", checkpointEligibility: "eligible" });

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

  thoracic("T7", "NSCLC", "After ALK progression, do both the progression record and prior lorlatinib support platinum and pemetrexed?",
    yes("opt-mnsclc-platinum-after-lorlatinib", afterLorlatinib, "lorlatinibProgression",
      { priorDrugs: ["lorlatinib"], unmet: "lorlatinib", screen: "pemetrexedSupplementation" }),
    no("opt-mnsclc-lorlatinib", afterLorlatinib), no("opt-mnsclc-platinum-after-lorlatinib", alk)),
  thoracic("T8", "NSCLC", "Below 1% PD-L1, is the PACIFIC overall result kept separate from NICE access and the exploratory subgroup?",
    no("siii-pacific", belowOne), yes("siii-low", belowOne, "pdl1TumourCells", { against: ["siii-low-os"] }),
    yes("siii-pacific", patient("nsclc", { ...stageIII, driverAlteration: "no-egfr-alk", pdl1TumourCells: "1-to-49" }), "nsclcCrt",
      { supports: ["wave9h-pacific-os-hr-claim", "nsclc-ng122-durvalumab-after-chemoradiotherapy"] })),
  thoracic("T9", "SCLC", "Does the PCI versus scheduled MRI comparison after response extend to relapse or known brain metastases?",
    yes("sclc-extensive-pci-with-mri", brainClear, "cnsMetastasisStatus"), yes("sclc-extensive-mri", brainClear),
    no("sclc-extensive-mri", { ...brainClear, cnsMetastasisStatus: ["active-untreated"] }),
    no("sclc-lurbinectedin-relapse-evidence", brainClear),
    yes("sclc-lurbinectedin-relapse-evidence", patient("extensive-stage-sclc", { phase: later, platinumResponse: "progressed",
      sclcPriorLines: "one", performanceStatus, cnsMetastasisStatus: "none" }), "cnsMetastasisStatus")),
  thoracic("T10", "Pleural", "Does the EU restriction stay attached to epithelioid disease without treating surgical fitness as histology?",
    yes("meso-pembro-epi", meso("epithelioid"), "mesoHistology", { against: ["meso-reg-eu-pembrolizumab"] }),
    no("meso-pembro-epi", meso("non-epithelioid")), yes("meso-pembro-non", meso("non-epithelioid")),
    yes("meso-no-surgery", patient("pleural-mesothelioma", { mesoSetting: "resectable-after-induction", mesoSurgicalFitness: "unfit" }), "mesoSetting"),
    no("meso-surgery", { ...meso("non-epithelioid"), mesoSurgicalFitness: ["fit"] })),
  thoracic("T11", "NSCLC", "From operable stage II to ADAURA after resection, do staging edition, prior ILD and a strong CYP3A inducer matter?",
    yes("nsclc-stage-ii-surgery", patient("nsclc", { lungStage: "II", resectability: "resectable", lungSurgeryStance: "considering" }), "lungSurgeryStance"),
    yes("opt-nsclc-osimertinib", { ...resected, lungStage: ["II"], adjuvantChemotherapy: ["not-given"] }, "stagingEdition",
      { supports: ["nsclc-osimertinib-os-egfr"], challenge: { facts: { ...ild, cyp3a4Comedication: "strong-inducer" },
        alerts: [["ild-labelled", "warning"], ["drug-interaction-cyp3a4", "warning"]] } })),
  thoracic("T12", "Thymic", "After platinum, where do myocarditis and myasthenia warnings belong for thymoma versus thymic carcinoma?",
    yes("tet-pembrolizumab", thymic("thymic-carcinoma", "neither"), "thymicCheckpointHistory",
      { against: ["tet-giaccone-heart"], challenge: warning(ild, "ild-checkpoint") }),
    no("tet-pembrolizumab", thymic("thymic-carcinoma", "autoimmune-history")),
    no("tet-pembrolizumab", thymic("thymoma", "neither")),
    yes("tet-checkpoint-warning", thymic("thymoma", "autoimmune-history"), "thymicHistology",
      { against: ["tet-immune-overlap", "tet-cho-t-immune"] })),

  thoracic("T13", "NSCLC", "For EGFR-mutant disease, does squamous histology exclude FLAURA2 and does a measured clearance of 44 mL/min hold pemetrexed?",
    yes("opt-mnsclc-flaura2", egfr, "nsclcHistology", { screen: "pemetrexedSupplementation",
      challenge: { facts: {}, atoms: { creatinineClearanceMlMin: 44 }, alerts: [["pemetrexed-renal", "hold"]] } }),
    no("opt-mnsclc-flaura2", { ...egfr, nsclcHistology: ["squamous"] })),
  thoracic("T14", "NSCLC", "Does an ALK rearrangement still require a medication check for a strong CYP3A inducer before lorlatinib?",
    yes("opt-mnsclc-lorlatinib", alk, "driverAlteration", { challenge: { facts: { cyp3a4Comedication: "strong-inducer" },
      alerts: [["drug-interaction-cyp3a4", "contraindicated"]] } }),
    no("opt-mnsclc-lorlatinib", { ...alk, driverAlteration: ["egfr-sensitizing"] })),
  thoracic("T15", "SCLC", "After concurrent treatment for limited-stage disease, do progression and a prior transplant each stop durvalumab ranking?",
    yes("sclc-durvalumab-consolidation", limited, "platinumResponse", { challenge: transplant }),
    no("sclc-durvalumab-consolidation", { ...limited, platinumResponse: ["progressed"] })),
  thoracic("T16", "Thymic", "Does first-line CAP evidence distinguish thymoma from thymic carcinoma and flag reduced LVEF before doxorubicin?",
    yes("tet-cap", patient("thymic-epithelial", { thymicSetting: "advanced-first-line", thymicHistology: "thymoma" }),
      "thymicHistology", { screen: "cardiacFunction", challenge: cardiac }),
    no("tet-cap", patient("thymic-epithelial", { thymicSetting: "advanced-first-line", thymicHistology: "thymic-carcinoma" }))),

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

  gi("I7", "Anal", "Does pregnancy exclude pelvic chemoradiotherapy for localised invasive anal SCC from ranking?",
    yes("anal-scc-mitomycin-crt", localAnal, "clinicalStage", { screen: "dpydStatus", challenge: { facts: { pregnancyStatus: "pregnant" },
      alerts: [["pregnancy-radiotherapy", "contraindicated"], ["pregnancy-fetal-harm", "hold"]] } })),
  gi("I8", "Anal", "Can ANCHOR prevention evidence cross from biopsy-confirmed anal HSIL to invasive disease?",
    yes("anal-scc-treat-hsil", hsil, "analHsilPopulation"), no("anal-scc-mitomycin-crt", hsil),
    no("anal-scc-treat-hsil", { ...localAnal, analHsilPopulation: hsil.analHsilPopulation })),
  gi("I9", "Gallbladder", "After incidental T2 cancer, what separates staging from being fit for completion surgery?",
    yes("stage", patient("incidental-gallbladder-cancer", incidental), "gallbladderT"),
    yes("completion", patient("incidental-gallbladder-cancer", incidental), "resectability"),
    no("completion", patient("incidental-gallbladder-cancer", { ...incidental, treatmentFitness: "not-fit" })),
    no("completion", patient("incidental-gallbladder-cancer", { ...incidental, gallbladderT: "t1a" }))),
  gi("I10", "Gallbladder", "For an asymptomatic polyp, what changes at 5, 6–9 and 10 mm or with an additional risk factor?",
    no("surveillance", polyp("le5")), yes("surveillance", polyp("6to9"), "polypRiskFactors"),
    no("cholecystectomy", polyp("6to9")), yes("cholecystectomy", polyp("6to9", "one-or-more"), "polypRiskFactors"),
    yes("cholecystectomy", polyp("ge10"), "polypSizeBand"), no("surveillance", polyp("ge10"))),
  gi("I11", "Pancreatic", "With obstructive jaundice, how do drainage assessment, fitness and DPYD and UGT1A1 results affect first-line review?",
    yes("panc-biliary", patient("pancreatic", { ...jaundice, treatmentFitness: "less-fit" }), "obstructiveJaundice"),
    no("panc-met-ff", patient("pancreatic", { ...jaundice, treatmentFitness: "less-fit" })),
    yes("panc-met-ff", patient("pancreatic", { ...jaundice, treatmentFitness: "fit" }), "performanceStatus",
      { screen: "dpydStatus", challenge: { facts: { dpydStatus: "poor-metaboliser", ugt1a1Genotype: "homozygous-28" },
        alerts: [["dpyd-deficiency", "contraindicated"], ["ugt1a1-homozygous", "warning"]] } })),
  gi("I12", "Biliary", "Can a driver alone overcome prior IDH or selective FGFR therapy, and which HER2 result matches zanidatamab?",
    no("btc-ivosidenib", patient("cholangiocarcinoma", { ...duct, idh1Mutation: "mutant", priorIdhInhibitor: "given" })),
    no("btc-pemigatinib", patient("cholangiocarcinoma", { ...duct, fgfr2Alteration: "fusion-or-rearrangement", priorSelectiveFgfrInhibitor: "given" })),
    yes("btc-pemigatinib", patient("cholangiocarcinoma", { ...duct, fgfr2Alteration: "fusion-or-rearrangement", priorSelectiveFgfrInhibitor: "none" }),
      "priorSelectiveFgfrInhibitor", { challenge: inhibitor }),
    yes("btc-zanidatamab", patient("cholangiocarcinoma", { ...duct, biliaryHer2: "amplified-ihc-3-plus", priorHer2Targeted: "none" }),
      "biliaryHer2", { priorDrugs: ["gemcitabine"], unmet: "gemcitabine" }),
    no("btc-zanidatamab", patient("cholangiocarcinoma", { ...duct, biliaryHer2: "amplified-ihc-2-plus", priorHer2Targeted: "none" }))),

  gi("I13", "Rectal", "Before rectal surgery, does dostarlimab evidence require deficient mismatch repair and a review of active autoimmune disease?",
    yes("rectal-dostarlimab", rectum, "mismatchRepair", { supports: ["rectal-dmmr-response"], challenge: autoimmune }),
    no("rectal-dostarlimab", { ...rectum, mismatchRepair: ["proficient"] })),
  gi("I14", "Rectal", "For MRI high-risk disease, does the short-course sequence require a risk assessment and DPYD screening before chemotherapy?",
    yes("rectal-short-course", rapido, "rectalRapidoRisk",
      { screen: "dpydStatus", challenge: poorDpd, against: ["rectal-rapido-recurrence"] }),
    no("rectal-short-course", { ...rapido, performanceStatus: ["2"] })),
  gi("I15", "Gastric and GEJ", "Does first-line zolbetuximab require CLDN18.2 positivity in HER2-negative disease and flag neuropathy on the oxaliplatin backbone?",
    yes("gge-zolbetuximab", claudin, "cldn182", { challenge: warning(neuropathy, "neuropathy") }),
    no("gge-zolbetuximab", { ...claudin, cldn182: ["negative"] })),
  gi("I16", "Hepatocellular", "For embolisation with durvalumab and bevacizumab, how do prior bleeding and untreated high-risk varices affect review?",
    yes("hcc-tace-durva-bev", embolisation, "hccGiBleeding", { challenge: { facts: { varicesBleedingRisk: "untreated-high-risk-or-recent-bleed" },
      alerts: [["varices-bleeding", "hold"]] } }),
    no("hcc-tace-durva-bev", { ...embolisation, hccGiBleeding: ["within-28-days"] })),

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
  gu("U6", "Testicular", "How do good and poor risk change BEP cycles, is prior lung disease flagged, and does primary mediastinal non-seminoma switch to VIP when bleomycin should be avoided?",
    yes("tgct-bep-three-cycles", testis("good"), "tgctIgcccg", { challenge: warning(ild, "ild-labelled") }),
    no("tgct-bep-three-cycles", testis("poor")), yes("tgct-bep-four-cycles", testis("poor")),
    yes("egct-mediastinal-vip", patient("mediastinal-germ-cell-tumour", { egctCourse: "first", egctHistology: "nonseminoma", egctBleomycin: "avoid" }), "egctBleomycin"),
    no("egct-mediastinal-vip", patient("mediastinal-germ-cell-tumour", { egctCourse: "first", egctHistology: "nonseminoma", egctBleomycin: "suitable" }))),

  gu("U7", "Testicular", "At stage I, is one-cycle BEP confined to non-seminoma with vascular invasion and screened for lung and kidney risks?",
    yes("tgct-surveillance-seminoma", patient("seminoma", { tgctSetting: "stage-i" }), "tgctSetting"),
    no("tgct-bep-one-cycle", patient("seminoma", stageOne)),
    yes("tgct-bep-one-cycle", patient("non-seminoma", stageOne), "tgctLvi",
      { challenge: { facts: { ...ild, renalFunction: "crcl-30-to-59" },
        alerts: [["ild-labelled", "warning"], ["bleomycin-renal", "warning"], ["cisplatin-renal", "contraindicated"]] } })),
  gu("U8", "Testicular", "Is slow marker decline during poor-risk induction distinguished from first relapse after complete response?",
    yes("tgct-dose-dense", patient("non-seminoma", { ...poorRisk, tgctMarkerDecline: "unfavourable" }), "tgctMarkerDecline"),
    no("tgct-dose-dense", patient("non-seminoma", { ...poorRisk, tgctMarkerDecline: "favourable" })),
    yes("tgct-tip-second-line", patient("non-seminoma", { tgctSetting: "relapsed", tgctFirstLineResponse: "complete-response" }),
      "tgctFirstLineResponse", { challenge: warning(neuropathy, "neuropathy") })),
  gu("U9", "Prostate", "In CPG 3, how does preferring to avoid radical treatment affect surveillance versus hypofractionated radiation with ADT?",
    no("opt-prostate-surveillance", cpg3),
    yes("opt-prostate-surveillance", { ...cpg3, radicalTreatment: ["prefer-avoid"] }, "radicalTreatment"),
    yes("opt-prostate-ebrt-adt", cpg3, "prostateCpg", { supports: ["prostate-schedule"] })),
  gu("U10", "Prostate", "Can the hormone-sensitive darolutamide triplet rank with poor fitness or a strong CYP3A inhibitor?",
    yes("mprost-triplet-darolutamide", patient("prostate", { prostateDiseaseState: "mhspc", metastaticVolume: "high" }), "prostateDiseaseState",
      { challenge: { facts: { treatmentFitness: "not-fit", cyp3a4Comedication: "strong-inhibitor" }, eligibility: "ineligible",
        evidenceVerdict: "applies", alerts: [["fitness-not-fit", "hold"], ["drug-interaction-cyp3a4", "warning"]] } })),
  gu("U11", "Urothelial", "After upfront cystectomy without cisplatin, does the adjuvant pathway stay separate from metastatic EV with neuropathy?",
    yes("uro-adjuvant-nivolumab", cystectomy, "adjuvantCisplatin"), no("uro-ev-pembrolizumab", cystectomy),
    yes("uro-ev-pembrolizumab", patient("urothelial", { phase: first, platinumFitness: "carboplatin-only" }), "phase",
      { challenge: warning(neuropathy, "neuropathy") })),
  gu("U12", "Renal", "How do favourable and intermediate or poor IMDC evidence differ, and is high bleeding risk reviewed on anticoagulation?",
    yes("opt-rcc-1l-nivolumab-ipilimumab", renal("favorable"), "rccHistology", { against: ["rcc-1l-nivolumab-ipilimumab-os-favorable"] }),
    yes("opt-rcc-1l-nivolumab-ipilimumab", renal("poor"), "phase", { supports: ["rcc-1l-nivolumab-ipilimumab-os-intermediate-poor"] }),
    yes("opt-rcc-1l-pembrolizumab-axitinib", renal("intermediate"), undefined,
      { challenge: warning({ anticoagulation: "therapeutic", bleedingRisk: "high" }, "bleeding-high-risk") })),

  gu("U13", "Prostate", "After an androgen receptor pathway inhibitor, does the olaparib comparison require BRCA1, BRCA2 or ATM and flag CYP3A inhibition, and does penile HERCULES require treatment-naive status with transplant review?",
    yes("mprost-olaparib", patient("prostate", { ...mcrpc, hrrAlteration: "brca1-brca2-atm" }), "hrrAlteration", { challenge: inhibitor }),
    no("mprost-olaparib", patient("prostate", { ...mcrpc, hrrAlteration: "other-hrr" })),
    yes("pscc-hercules", patient("penile", { penileHistology: "squamous", penileSetting: "metastatic", penilePrior: "none" }), "penilePrior", { challenge: transplant }),
    no("pscc-hercules", patient("penile", { penileHistology: "squamous", penileSetting: "superficial", penilePrior: "none" }))),
  gu("U14", "Prostate", "Does CARD require early progression and documented docetaxel, with separate review of neuropathy before cabazitaxel?",
    yes("mprost-cabazitaxel", card, "arpiProgression", { priorDrugs: ["docetaxel", "enzalutamide"], unmet: "docetaxel",
      challenge: warning(neuropathy, "neuropathy") }),
    no("mprost-cabazitaxel", { ...card, arpiProgression: ["after-12-months"] })),
  gu("U15", "Urothelial", "After cystectomy, is a positive surveillance ctDNA result required for the atezolizumab comparison even before autoimmune review, and does high-risk BCG-naive NMIBC require BCG-naive status for POTOMAC durvalumab with autoimmune review?",
    yes("uro-ctdna-atezolizumab", { ...cystectomy, ctdna: ["detected"] }, "ctdna", { challenge: autoimmune }),
    no("uro-ctdna-atezolizumab", { ...cystectomy, ctdna: ["not-detected"] }),
    yes("nmibc-potomac", patient("non-muscle-invasive-bladder-cancer", { nmibcRisk: "high", nmibcBcgStatus: "naive" }), "nmibcBcgStatus", { challenge: autoimmune }),
    no("nmibc-potomac", patient("non-muscle-invasive-bladder-cancer", { nmibcRisk: "low", nmibcBcgStatus: "naive" }))),
  gu("U16", "Renal", "At metastatic relapse after adjuvant pembrolizumab, does the board flag PD-1 re-exposure with nivolumab and cabozantinib?",
    yes("opt-rcc-1l-nivolumab-cabozantinib", renal("poor"), "rccHistology", { challenge: transplant,
      rechallenge: { drug: "nivolumab", prior: "pembrolizumab", relation: "same-class" } }),
    no("opt-rcc-1l-nivolumab-cabozantinib", { ...renal("poor"), rccHistology: ["non-clear-cell"] })),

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

  haem("H7", "CNS lymphoma", "At the older age boundary, what separates MATRix induction, less intensive treatment and consolidation?",
    yes("pcnsl-matrix", patient("primary-cns-lymphoma", induction), "performanceStatus", { screen: "hbvStatus" }),
    no("pcnsl-matrix", patient("primary-cns-lymphoma", { ...induction, pcnslAge: "71-75" })),
    yes("pcnsl-mtx-tmz", patient("primary-cns-lymphoma", { ...induction, pcnslAge: "71-75", pcnslFitness: "methotrexate-without-transplant" }), "pcnslFitness"),
    yes("pcnsl-asct", patient("primary-cns-lymphoma", consolidation), "pcnslResponse"),
    no("pcnsl-asct", patient("primary-cns-lymphoma", induction))),
  haem("H8", "T-cell lymphoma", "Can CD30 positivity in skin lymphoma open the systemic PTCL brentuximab regimen?",
    yes("tcl-bv-chp", patient("peripheral-t-cell-lymphoma", cd30), "tclCd30", { challenge: cardiac }),
    no("tcl-bv-chp", patient("peripheral-t-cell-lymphoma", { ...cd30, tclCd30: "negative" })),
    no("tcl-bv-chp", patient("mycosis-fungoides", cd30)),
    yes("tcl-bv-skin", patient("mycosis-fungoides", { ...cd30, tclSetting: "ctcl-after-one-systemic" }), "tclCd30",
      { challenge: warning(neuropathy, "neuropathy") })),
  haem("H9", "Waldenström", "Do the MYD88 L265P comparison and wild-type cohort stay distinct with anticoagulation or hepatic impairment?",
    yes("wm-zanubrutinib", wm("l265p"), "wmMyd88", { challenge: warning({ anticoagulation: "therapeutic" }, "bleeding-anticoagulation") }),
    yes("wm-ibrutinib", wm("l265p"), "wmSetting", { challenge: { facts: { hepaticFunction: "severely-impaired" }, alerts: [["ibrutinib-hepatic", "hold"]] } }),
    no("wm-ibrutinib", wm("wild-type")), no("wm-zanubrutinib", wm("wild-type")), yes("wm-zanubrutinib-wild", wm("wild-type"), "wmMyd88")),
  haem("H10", "CML", "After one inhibitor, which T315I options apply and how do the ponatinib cardiac and nilotinib QT checks differ?",
    yes("cml-asciminib-t315i-option", t315i, "cmlMutation"),
    yes("cml-ponatinib-t315i", t315i, "cmlSetting", { challenge: warning({ cardiacFunction: "lvef-reduced" }, "cardiac-lvef-labelled") }),
    no("cml-nilotinib", t315i), yes("cml-nilotinib", patient("cml-chronic-phase", { cmlSetting: "newly-diagnosed" }), "cmlSetting", { challenge: qtc485 })),
  haem("H11", "Myelofibrosis", "With platelets below 50, do measured QTc and a strong CYP3A inducer independently block pacritinib?",
    yes("mpn-pacritinib", patient("primary-myelofibrosis", { mfRisk: "high", mfPlatelets: "below-50" }), "mfPlatelets", { challenge: qtc485 }),
    yes("mpn-pacritinib", patient("primary-myelofibrosis", { mfRisk: "high", mfPlatelets: "below-50" }), undefined,
      { challenge: { facts: { cyp3a4Comedication: "strong-inducer" }, alerts: [["drug-interaction-cyp3a4", "contraindicated"]] } }),
    no("mpn-pacritinib", patient("primary-myelofibrosis", { mfRisk: "high", mfPlatelets: "100-or-more" }))),
  haem("H12", "ALL", "Does Ph-negative B-cell consolidation depend on MRD and age, separately from newly diagnosed Ph-positive disease?",
    yes("all-blina-consolidation", patient("all-leukemia", phNegative), "allMrd"),
    no("all-blina-consolidation", patient("all-leukemia", { ...phNegative, allAge: "over-70" })),
    no("all-blina-consolidation", patient("all-leukemia", { ...phNegative, allMrd: "positive" })),
    no("all-blina-consolidation", patient("all-leukemia", { ...phNegative, allPhStatus: "ph-positive" })),
    yes("all-ponatinib-blina", patient("all-leukemia", { allLineage: "b-cell", allSetting: "newly-diagnosed", allPhStatus: "ph-positive", allAge: "over-70" }),
      "allPhStatus", { challenge: warning({ bleedingRisk: "high" }, "bleeding-high-risk") })),

  haem("H13", "Follicular lymphoma", "After rituximab, does AUGMENT distinguish refractory disease and exclude lenalidomide from ranking during pregnancy?",
    yes("fl-lenalidomide-relapse", follicular, "flRituximab", { screen: "hbvStatus",
      challenge: { facts: { pregnancyStatus: "pregnant" }, alerts: [["pregnancy-contraindicated", "contraindicated"]] } }),
    no("fl-lenalidomide-relapse", { ...follicular, flRituximab: ["refractory"] })),
  haem("H14", "Mantle cell lymphoma", "At relapse, can prior covalent BTK treatment or therapeutic anticoagulation be overlooked when reviewing acalabrutinib alone?",
    yes("mcl-acalabrutinib", mantle, "mclPriorTargeted", { challenge: warning({ anticoagulation: "therapeutic" }, "bleeding-anticoagulation") }),
    no("mcl-acalabrutinib", { ...mantle, mclPriorTargeted: ["covalent-btk-inhibitor"] })),
  haem("H15", "CLL", "For fit patients, do TP53 status and a strong CYP3A inhibitor independently constrain venetoclax with obinutuzumab?",
    yes("cll-venetoclax-obinutuzumab", fitCll, "cllTp53Status", { screen: "tumourLysisRisk",
      challenge: { facts: { cyp3a4Comedication: "strong-inhibitor" }, alerts: [["drug-interaction-cyp3a4", "hold"]] } }),
    no("cll-venetoclax-obinutuzumab", { ...fitCll, cllTp53Status: ["del17p-or-tp53-mutated"] })),
  haem("H16", "Myeloma", "Does the transplant-ineligible isatuximab quadruplet distinguish age 80 from over 80 and flag bortezomib neuropathy?",
    yes("mm-isa-vrd", patient("multiple-myeloma", { myelomaSetting: "newly-diagnosed", myelomaTransplant: "ineligible", myelomaAge: "80" }),
      "myelomaAge", { challenge: warning(neuropathy, "neuropathy") }),
    no("mm-isa-vrd", patient("multiple-myeloma", { myelomaSetting: "newly-diagnosed", myelomaTransplant: "ineligible", myelomaAge: "over-80" }))),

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

  gyn("G7", "Ovarian", "Can germline BRCA support monotherapy without supplying a tumour BRCA or HRD assay for combination maintenance?",
    yes("ovarian-olaparib", patient("ovarian", { ...noBev, germlineBrca: "pathogenic-variant" }), "firstLineBevacizumab"),
    // Deliberately discordant reports. A germline result cannot fill either tumour assay field.
    no("ovarian-combination", patient("ovarian", { ...onBev, germlineBrca: "pathogenic-variant", tumourBrca: "wild-type", hrdStatus: "hrd-negative" })),
    yes("ovarian-combination", patient("ovarian", { ...onBev, germlineBrca: "no-variant", tumourBrca: "mutated", hrdStatus: "hrd-negative" }),
      "tumourBrca", { priorDrugs: ["bevacizumab"] })),
  gyn("G8", "Ovarian", "If a sensitive relapse is recorded but only five months elapsed, which platinum, FRα, prior PARP and bevacizumab checks fire?",
    yes("ovrec-bevacizumab-with-platinum", sensitive, undefined,
      { challenge: { facts: {}, atoms: { platinumFreeMonths: 5 }, alerts: [["platinum-free-interval", "warning"]] } }),
    yes("ovrec-olaparib-retreatment", sensitive, "priorParpInhibitor"), no("ovrec-parp-maintenance", sensitive),
    yes("ovrec-mirvetuximab-soravtansine", resistant, "folateReceptorAlpha"),
    no("ovrec-mirvetuximab-soravtansine", { ...resistant, folateReceptorAlpha: ["not-high"] }),
    yes("ovrec-relacorilant-nab-paclitaxel", resistant, "priorBevacizumab", { priorDrugs: ["bevacizumab"], unmet: "bevacizumab" })),
  gyn("G9", "Endometrial", "Which DUO-E repair subgroup and maintenance arm match the US durvalumab label?",
    yes("gyn-duo-d", duo("deficient"), "mismatchRepair", { supports: ["gyn-us-label-duo", "gyn-duo-d-pfs"] }),
    no("gyn-duo-d", duo("proficient")),
    yes("gyn-duo-p", duo("proficient"), "mismatchRepair", { supports: ["gyn-duo-p-pfs"], against: ["gyn-us-label-duo"] }),
    yes("gyn-ola-p", duo("proficient"), "endometrialHistory", { supports: ["gyn-eu-label-duo"], against: ["gyn-us-label-duo"] })),
  gyn("G10", "Cervical", "Do prior definitive pelvic radiation and the FIGO label boundary limit A18 evidence independently of CPS at recurrence?",
    // A18 protocol section 5.1, p. 66. A prior definitive course for cervical cancer excludes enrolment.
    // https://cdn.clinicaltrials.gov/large-docs/45/NCT04221945/Prot_SAP_000.pdf#page=66
    // The registry inclusion criterion says the same ("Has not previously received any definitive surgical,
    // radiation, or systemic therapy for cervical cancer"). The engine reads this history atom against that bar
    // (envelopes-wave23-breast-gynae.ts `priorTherapyExclusionsWave23`); the situation has no typed radiation history.
    yes("gyn-a18", patient("locally-advanced-cervical-cancer", { cervicalFigo2014: "iii-iva", cnsMetastasisStatus: "none" }),
      "cervicalFigo2014", { atoms: { priorDefinitivePelvicRadiotherapy: "given", ageYears: 48, ecogScore: 1 },
        envelope: ["gyn-a18", "overall", "outside"] }),
    yes("gyn-a18", patient("locally-advanced-cervical-cancer", { cervicalFigo2014: "ib2-iib-node-positive" }), undefined, { against: ["gyn-label-a18-stage"] }),
    yes("gyn-cervical-pembrolizumab", patient("recurrent-metastatic-cervical-cancer", { phase: first, cervicalCps: "1-or-more" }), "cervicalCps"),
    no("gyn-cervical-pembrolizumab", patient("recurrent-metastatic-cervical-cancer", { phase: first, cervicalCps: "below-1" }))),
  gyn("G11", "Ovarian", "With both qualifying assay routes unresolved, does the board ask for both without assuming a negative result?",
    yes("ovarian-olaparib", patient("ovarian", { ...noBev, germlineBrca: "pathogenic-variant" }), "germlineBrca", { additionalMissing: ["tumourBrca"] }),
    yes("ovarian-combination", patient("ovarian", { ...onBev, hrdStatus: "hrd-positive" }), "hrdStatus",
      { additionalMissing: ["tumourBrca"], priorDrugs: ["bevacizumab"] })),
  gyn("G12", "Cervical", "Does wanting a future pregnancy prompt fertility referral while current pregnancy blocks pelvic treatment?",
    yes("gyn-a18", patient("locally-advanced-cervical-cancer", { cervicalFigo2014: "iii-iva", fertilityGoal: "future-pregnancy" }),
      "cervicalFigo2014", { fertility: "referral", challenge: { facts: { pregnancyStatus: "pregnant" },
        alerts: [["pregnancy-fetal-harm", "hold"], ["pregnancy-radiotherapy", "contraindicated"]] } }),
    yes("gyn-a18", patient("locally-advanced-cervical-cancer", { cervicalFigo2014: "iii-iva", fertilityGoal: "not-applicable" }),
      undefined, { fertility: "none" })),

  gyn("G13", "Vulvar", "In unresectable vulvar SCC, does pregnancy block pelvic chemoradiation and does the evidence stay confined to squamous histology?",
    yes("vul-cisplatin-chemoradiation", patient("vulvar", { vulvarHistology: "squamous", vulvarSetting: "locally-advanced-unresectable" }),
      "vulvarHistology", { challenge: { facts: { pregnancyStatus: "pregnant" },
        alerts: [["pregnancy-radiotherapy", "contraindicated"], ["pregnancy-fetal-harm", "hold"]] } }),
    no("vul-cisplatin-chemoradiation", patient("vulvar", { vulvarHistology: "other", vulvarSetting: "locally-advanced-unresectable" }))),
  gyn("G14", "Vulvar", "Does the vulvar pembrolizumab cohort require prior drug treatment with transplant review, and does low-risk GTN methotrexate stay restricted to low-risk disease?",
    yes("vul-pembrolizumab", vulvar, "vulvarPriorDrugTreatment", { challenge: transplant }),
    no("vul-pembrolizumab", { ...vulvar, vulvarPriorDrugTreatment: ["none"] }),
    yes("gtn-mtx-folinic", patient("gestational-trophoblastic", { gtnSetting: "low", gtnCourse: "untreated" }), "gtnSetting"),
    no("gtn-mtx-folinic", patient("gestational-trophoblastic", { gtnSetting: "high", gtnCourse: "untreated" }))),
  gyn("G15", "Endometrial", "At eight months after adjuvant treatment, do the deficient repair groups in RUBY and GY018 differ, and is neuropathy flagged?",
    yes("gyn-ruby-d", earlyRelapse, "mismatchRepair", { supports: ["gyn-ruby-d-pfs"], challenge: warning(neuropathy, "neuropathy") }),
    no("gyn-gy018-d", earlyRelapse), no("gyn-ruby-d", { ...earlyRelapse, mismatchRepair: ["proficient"] })),
  gyn("G16", "Cervical", "Does the INTERLACE comparison need the 2008 FIGO stage and flag neuropathy before weekly induction?",
    yes("gyn-interlace", patient("locally-advanced-cervical-cancer", { cervicalFigo2008: "iiib" }), "cervicalFigo2008",
      { challenge: warning(neuropathy, "neuropathy") }),
    no("gyn-interlace", patient("locally-advanced-cervical-cancer", { cervicalFigo2008: "other" }))),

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

  cns("C7", "IDH-mutant glioma", "For residual grade 2 astrocytoma, does immediate treatment need separate INDIGO from high-risk RTOG 9802?",
    yes("idhg-vorasidenib-astrocytoma", wait, "idhgTreatmentNeed", { supports: ["idhg-indigo-pfs-astrocytoma"] }),
    no("idhg-vorasidenib-astrocytoma", treat), no("idhg-rt-pcv-astrocytoma", wait),
    yes("idhg-rt-pcv-astrocytoma", treat, "idhgRisk", { supports: ["idhg-r9802-os-astrocytoma"] })),
  cns("C8", "IDH-mutant glioma", "At grade 3, can CATNON and the 1p/19q-codeleted RTOG 9402 and EORTC 26951 evidence cross subtypes?",
    yes("idhg-rt-adjuvant-tmz-grade3-astrocytoma", patient("idh-mutant-astrocytoma", grade3), "idhgPriorTherapy",
      { supports: ["idhg-catnon-adjuvant-os"] }),
    no("idhg-rt-adjuvant-tmz-grade3-astrocytoma", patient("oligodendroglioma", grade3)),
    yes("idhg-rt-pcv-grade3-oligodendroglioma", patient("oligodendroglioma", grade3), "idhgPriorTherapy",
      { supports: ["idhg-pcv-codeleted-os"] }),
    no("idhg-rt-pcv-grade3-oligodendroglioma", patient("idh-mutant-astrocytoma", grade3))),
  cns("C9", "Glioblastoma", "Does the adult glioblastoma regimen stay closed in IDH-mutant and paediatric gliomas despite matching fitness?",
    yes("standard", patient("glioblastoma", gbm), "treatmentFitness"),
    ...["idh-mutant-astrocytoma", "oligodendroglioma", "dipg-dmg", "paediatric-low-grade-glioma"].map(cancer => no("standard", patient(cancer, gbm)))),
  cns("C10", "Glioblastoma", "At 74 with indeterminate MGMT, can Perry be discussed while both assay-specific monotherapies wait?",
    yes("short", patient("glioblastoma", { ...older, mgmtMethylation: "indeterminate" }), "performanceStatus",
      { atoms: { ageYears: 74 }, envelope: ["gbm-perry", "age", "inside"] }),
    yes("tmz-alone", patient("glioblastoma", { ...older, mgmtMethylation: "methylated" }), "mgmtMethylation",
      { unresolved: { mgmtMethylation: "indeterminate" } }),
    yes("rt-alone", patient("glioblastoma", { ...older, mgmtMethylation: "unmethylated" }), "mgmtMethylation",
      { unresolved: { mgmtMethylation: "indeterminate" } })),
  cns("C11", "Brain metastases", "Does KEYNOTE-024 distinguish active from treated stable brain metastases even when the PD-L1 option stays open?",
    yes("opt-mnsclc-pembrolizumab", keynote24("stable-treated"), "pdl1TumourCells", { envelope: ["keynote-024-itt", "cns", "inside"] }),
    yes("opt-mnsclc-pembrolizumab", keynote24("active-untreated"), "driverAlteration", { envelope: ["keynote-024-itt", "cns", "outside"] })),
  cns("C12", "IDH-mutant glioma", "In grade 2 oligodendroglioma, does vorasidenib trigger hepatic review for moderate and severe impairment?",
    ...(["moderately-impaired", "severely-impaired"] as const).map(hepaticFunction =>
      yes("idhg-vorasidenib-oligodendroglioma", patient("oligodendroglioma", { ...grade2, idhgTreatmentNeed: "can-wait" }), "idhgTumourRemaining",
        { challenge: warning({ hepaticFunction }, "vorasidenib-hepatic") }))),

  cns("C13", "CNS lymphoma", "For rituximab with methotrexate and cytarabine, do transplant fitness and resolved hepatitis B independently affect induction review?",
    yes("pcnsl-triplet", patient("primary-cns-lymphoma", induction), "pcnslFitness", { screen: "hbvStatus", challenge: priorHbv }),
    no("pcnsl-triplet", patient("primary-cns-lymphoma", { ...induction, pcnslFitness: "methotrexate-without-transplant" }))),
  cns("C14", "CNS lymphoma", "Does the ibrutinib evidence stay in relapsed CNS lymphoma and trigger a hold with severe hepatic impairment?",
    yes("pcnsl-ibrutinib", patient("primary-cns-lymphoma", { pcnslSetting: "relapsed-refractory", pcnslAge: "71-75" }),
      "pcnslSetting", { against: ["pcnsl-iloc-infection"],
        challenge: { facts: { hepaticFunction: "severely-impaired" }, alerts: [["ibrutinib-hepatic", "hold"]] } }),
    no("pcnsl-ibrutinib", patient("primary-cns-lymphoma", { pcnslSetting: "untreated", pcnslAge: "71-75" }))),
  cns("C15", "Glioblastoma", "Does investigational lomustine with temozolomide require methylated MGMT and separate pregnancy reviews for drugs and brain radiation?",
    yes("lomustine", patient("glioblastoma", { ...gbm, mgmtMethylation: "methylated" }), "mgmtMethylation",
      { challenge: { facts: { pregnancyStatus: "pregnant" }, alerts: [["pregnancy-fetal-harm", "hold"], ["pregnancy-radiotherapy", "hold"]] } }),
    no("lomustine", patient("glioblastoma", { ...gbm, mgmtMethylation: "unmethylated" }))),
  cns("C16", "Brain metastases", "With untreated brain metastases and no immediate local treatment needed, does T-DXd require prior trastuzumab and flag pneumonitis?",
    yes("mher2-tdxd-active", activeBrain, "cnsMetastasisStatus",
      { priorDrugs: ["trastuzumab"], unmet: "trastuzumab", challenge: priorPneumonitis }),
    no("mher2-tdxd-active", { ...activeBrain, cnsMetastasisStatus: ["stable-treated"] })),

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

  rare("R7", "Adrenocortical", "How do ADIUVO and FIRM-ACT differ, and does the advanced regimen flag mitotane as a strong CYP3A inducer?",
    yes("acc-mitotane-low-risk", lowKi67, "accResectionMargin", { against: ["acc-adiuvo-rfs-hr", "acc-label-cyp3a"] }),
    no("acc-edp-mitotane", lowKi67),
    yes("acc-edp-mitotane", patient("adrenocortical", { accSetting: "advanced-first-line" }), "accSetting",
      { supports: ["acc-firmact-pfs-hr"], against: ["acc-label-cyp3a"], challenge: cardiac,
        mitotaneSubstrates: ["doxorubicin", "etoposide"] })),
  rare("R8", "Kaposi sarcoma", "Is HIV treatment distinct from immunosuppression review after kidney transplant and local treatment for classic disease?",
    yes("ks-art-paclitaxel", patient("kaposi-sarcoma", { ksType: "hiv-associated", ksStage: "t1" }), "ksType", { challenge: warning(neuropathy, "neuropathy") }),
    yes("ks-sirolimus-switch", patient("kaposi-sarcoma", { ksType: "transplant-related", ksGraft: "kidney" }), "ksGraft"),
    no("ks-art-alone", patient("kaposi-sarcoma", { ksType: "transplant-related", ksStage: "t0", ksArt: "starting" })),
    yes("ks-local-therapy", patient("kaposi-sarcoma", { ksType: "classic", ksExtent: "localised" }), "ksExtent"),
    no("ks-immunosuppression-reduction", patient("kaposi-sarcoma", { ksType: "classic" }))),
  rare("R9", "Bone sarcoma", "Which age and resection group fits osteosarcoma, and are fitness, kidney function and mesna checked for Ewing VDC/IE?",
    yes("bone-sarcoma-mtp", patient("osteosarcoma", { boneSarcomaSetting: "localised-after-map-and-surgery",
      osteosarcomaMtpGroup: "age-2-to-30-complete-resection" }), "osteosarcomaMtpGroup"),
    no("bone-sarcoma-mtp", patient("osteosarcoma", { boneSarcomaSetting: "localised-after-map-and-surgery", osteosarcomaMtpGroup: "outside-group" })),
    no("bone-sarcoma-vdc-ie", { ...ewing, cancer: "osteosarcoma" }),
    yes("bone-sarcoma-vdc-ie", ewing, "boneSarcomaSetting", { challenge: warning({ renalFunction: "crcl-30-to-59" }, "ifosfamide-renal") }),
    yes("bone-sarcoma-vdc-ie", ewing, undefined, { challenge: { facts: { treatmentFitness: "not-fit" }, eligibility: "ineligible",
      evidenceVerdict: "applies", alerts: [["fitness-not-fit", "hold"]] } })),
  rare("R10", "Soft-tissue sarcoma", "Can leiomyosarcoma use the synovial sarcoma cell therapy pathway, and must both HLA and MAGE-A4 qualify?",
    yes("sts-lms-combination", patient("leiomyosarcoma", { stsSetting: "advanced-first-line", stsHistology: "leiomyosarcoma" }),
      "stsSetting", { challenge: cardiac }),
    no("sts-afami-cel", { ...synovial, cancer: "leiomyosarcoma", stsHistology: ["leiomyosarcoma"] }),
    yes("sts-afami-cel", synovial, "stsMageA4"), no("sts-afami-cel", { ...synovial, stsHla: ["ineligible"] }),
    no("sts-afami-cel", { ...synovial, stsMageA4: ["negative"] })),
  rare("R11", "Uveal melanoma", "Does HLA-A*02:01 trigger a tebentafusp CRS plan while HEPZATO KIT has separate liver and bleeding checks?",
    yes("um-tebentafusp", hepaticSpread, "umHlaA0201", { screen: "crsMonitoring" }),
    yes("um-perfusion-alone", { ...hepaticSpread, umHlaA0201: ["negative"] }, "umLiverInvolvement",
      { challenge: { facts: { hepaticFunction: "severely-impaired", varicesBleedingRisk: "untreated-high-risk-or-recent-bleed" },
        alerts: [["hepatic-perfusion-liver", "hold"], ["hepatic-perfusion-varices", "contraindicated"]] } })),
  rare("R12", "Keratinocyte and Merkel cell cancers", "Can Bowen’s disease inherit invasive SCC or Merkel therapy, and how do topical and systemic fluorouracil screens differ?",
    yes("csccm-cemiplimab-advanced", skin, "csccSetting"), no("csccm-cemiplimab-advanced", { ...skin, cancer: "bowens-disease" }),
    yes("csccm-avelumab-first-line", merkel, "mccPriorSystemic"), no("csccm-avelumab-first-line", { ...merkel, cancer: "bowens-disease" }),
    no("csccm-cemiplimab-advanced", { ...skin, cancer: merkel.cancer }), no("csccm-avelumab-first-line", { ...merkel, cancer: skin.cancer }),
    yes("bcc-fluorouracil", superficial, "bccSubtype", { absentScreen: "dpydStatus",
      challenge: { facts: { dpydStatus: "poor-metaboliser" }, alerts: [["dpyd-deficiency", "contraindicated"]] } }),
    yes("anal-scc-mitomycin-crt", localAnal, "clinicalStage", { screen: "dpydStatus",
      challenge: { facts: { dpydStatus: "poor-metaboliser" }, alerts: [["dpyd-deficiency", "contraindicated"]] } })),

  rare("R13", "Head, neck and salivary gland", "In recurrent HNSCC and resectable salivary gland carcinoma, can first-line pembrolizumab cross CPS 1 or bypass transplant review, and does resectable salivary surgery stay scoped to resectable disease?",
    yes("hn-pembrolizumab-alone", neck, "hnsccCps", { challenge: transplant }),
    no("hn-pembrolizumab-alone", { ...neck, hnsccCps: ["below-1"] }),
    no("hn-pembrolizumab-alone", { ...neck, hnsccPlatinumStatus: ["refractory"] }),
    yes("sgc-surgery", { cancer: "salivary-gland", salivarySetting: ["resectable"] }, "salivarySetting"),
    no("sgc-surgery", { cancer: "salivary-gland", salivarySetting: ["acc-progressive"] })),
  rare("R14", "Nasopharyngeal", "Does T3N1 fit induction gemcitabine and cisplatin but fall outside CONTINUUM, and is severe kidney impairment flagged?",
    yes("npc-gp-induction", nasopharynx, "npcRiskGroup", { challenge: poorClearance }),
    no("npc-sintilimab-curative", nasopharynx), no("npc-gp-induction", { ...nasopharynx, npcRiskGroup: ["other"] })),
  rare("R15", "Cutaneous melanoma", "Does preoperative NADINA evidence apply to clinically detected nodes but exclude sentinel-only disease, with autoimmune review?",
    yes("opt-mel-neoadjuvant-ipi-nivo", palpable, "melanomaNodalPresentation",
      { supports: ["mel-nadina-efs"], against: ["mel-nadina-toxicity"], challenge: autoimmune }),
    no("opt-mel-neoadjuvant-ipi-nivo", { ...palpable, melanomaNodalPresentation: ["sentinel-node-only"] })),
  rare("R16", "Kaposi sarcoma, CUP and neuroblastoma", "For limited HIV-associated Kaposi sarcoma, controlled non-squamous CUP, and high-risk childhood neuroblastoma, does ART persistence gate paclitaxel with neuropathy, does CUPISCO stay scoped to disease control after induction, and does anti-GD2 immunotherapy stay scoped to the post-consolidation phase?",
    yes("ks-art-paclitaxel", patient("kaposi-sarcoma", { ksType: "hiv-associated", ksStage: "t0", ksArt: "persisting-or-progressing" }),
      "ksArt", { challenge: warning(neuropathy, "neuropathy") }),
    no("ks-art-paclitaxel", patient("kaposi-sarcoma", { ksType: "hiv-associated", ksStage: "t0", ksArt: "starting" })),
    yes("cup-guided", patient("cancer-of-unknown-primary", { cupPattern: "non-squamous", cupCourse: "controlled" }), "cupCourse"),
    no("cup-guided", patient("cancer-of-unknown-primary", { cupPattern: "non-squamous", cupCourse: "first" })),
    yes("nbl-immunotherapy", patient("neuroblastoma", { nblSetting: "high", nblPhase: "immunotherapy" }), "nblPhase"),
    no("nbl-immunotherapy", patient("neuroblastoma", { nblSetting: "high", nblPhase: "induction" }))),

  breast("B1", "Early breast", "Does residual TNBC have a germline BRCA result for olaparib alongside the capecitabine discussion?",
    yes("opt-tnbc-adjuvant-olaparib", tnbc, "germlineBrca"),
    yes("opt-tnbc-adjuvant-capecitabine", tnbc, undefined, { screen: "dpydStatus" })),
  breast("B2", "Early breast", "Does reduced LVEF hold T-DM1 after residual HER2-positive disease?",
    yes("opt-her2-tdm1", patient("breast-cancer", { ...residual, receptorStatus: "her2-positive", neoadjuvantHer2Therapy: "dual" }),
      "neoadjuvantHer2Therapy", { screen: "cardiacFunction", challenge: cardiac })),
  breast("B3", "Early breast", "Do four or more nodes put the HR-positive case in the abemaciclib population?",
    yes("opt-hrpos-abemaciclib", patient("breast-cancer", { phase: adjuvant, receptorStatus: hr, axillaryNodes: "4-or-more" }), "axillaryNodes",
      // With node count withheld, 1–3 nodes remain possible. The model also reads grade 3
      // (monarchE cohort 1) and lower grade with high Ki-67 (cohort 2, outside the FDA
      // indication). These are trial branches, not a Ki-67 requirement for four or more nodes.
      // https://www.fda.gov/drugs/cancer-approvals/fda-expands-early-breast-cancer-indication-abemaciclib-endocrine-therapy
      { additionalMissing: ["histologicGrade", "ki67"], challenge: warning(ild, "ild-labelled") }),
    // Rule out both modelled 1–3-node routes. Only node count can now change eligibility.
    yes("opt-hrpos-abemaciclib", patient("breast-cancer", { phase: adjuvant, receptorStatus: hr,
      axillaryNodes: "4-or-more", histologicGrade: "2", ki67: "below-20-percent" }), "axillaryNodes")),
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
  breast("B7", "Breast surgery", "At short tumour-to-nipple distance, can nipple preservation be discussed with an involved or unassessed margin?",
    yes("reconstruction", patient("breast-cancer", { breastProcedure: "planning" }), "breastProcedure"),
    yes("mst-nsm", nipple, "nippleMargin"), no("mst-nsm", { ...nipple, nippleMargin: ["positive"] }),
    no("mst-nsm", { ...nipple, nippleMargin: ["not-assessed"] }), yes("mst-ssm", { ...nipple, nippleMargin: ["positive"] })),
  breast("B8", "Breast radiotherapy", "After conservation and ypN0 response, does B-51 omission evidence extend to cN2–3 or residual nodal disease?",
    yes("omit-rni", b51, "breastB51Criteria", { supports: ["axrt-b51"], against: ["axrt-b51-application"] }),
    no("omit-rni", { ...b51, baselineNodalStatus: ["cN2-3"], breastB51Criteria: ["outside"] }),
    yes("advanced-rni", { ...b51, baselineNodalStatus: ["cN2-3"], breastB51Criteria: ["outside"] }, "baselineNodalStatus"),
    no("omit-rni", { ...b51, postNeoadjuvantPathNodes: ["ypN-micro"], breastB51Criteria: ["outside"] })),
  breast("B9", "Breast radiotherapy", "How does FAST-Forward whole-breast treatment differ from nodal irradiation or omission after conservation?",
    yes("wbi-5f", wholeBreast, "breastRtField", { supports: ["brt-fast-10y"] }),
    no("wbi-5f", { ...wholeBreast, breastRtField: ["regional-nodal"] }),
    yes("omit-rt", wholeBreast, "breastRtOmission"), no("omit-rt", { ...wholeBreast, histologicGrade: ["3"] })),
  breast("B10", "Breast survivorship", "Before a future pregnancy, how do preservation counselling and asymptomatic imaging follow-up differ from symptom assessment?",
    yes("bsurv-cryopreservation", patient("breast-cancer", { clinicalStage: "II", phase: "neoadjuvant", menopausalStatus: "premenopausal",
      fertilityGoal: "future-pregnancy" }), "fertilityGoal"),
    yes("bsurv-standard", followUp, "surveillanceContext"), yes("bsurv-intensive", followUp, undefined, { against: ["bsurv-givio"] }),
    yes("bsurv-breast-mri", followUp), no("bsurv-standard", { ...followUp, surveillanceContext: ["new-symptoms-or-suspicion"] })),
  breast("B11", "Metastatic breast", "Does IHC 2+ awaiting reflex ISH withdraw a provisional HER2-positive call before first-line THP?",
    yes("mher2-thp", her2First, "receptorStatus", { unresolved: { her2Reflex: "ihc-2-pending-ish" }, challenge: cardiac }),
    yes("mher2-tdxd-pertuzumab", her2First, "receptorStatus", { unresolved: { her2Reflex: "ihc-2-pending-ish" } })),
  breast("B12", "Metastatic breast", "Which HR-positive options depend on ESR1 or PI3K, and do QTc 485 ms, CYP3A inhibition and an unknown cancer change the answer?",
    yes("mhrpos-first-ribociclib", patient("breast-cancer", { ...advancedBreast, phase: first }), "phase", { challenge: qtc485 }),
    yes("mhrpos-elacestrant-after-ribociclib", dual, "esr1Mutation", { priorDrugs: ["ribociclib", "letrozole"], unmet: "ribociclib", challenge: inhibitor }),
    yes("mhrpos-alpelisib-after-ribociclib", dual, "pi3kAktPten", { priorDrugs: ["ribociclib", "letrozole"] }),
    no("mhrpos-alpelisib-after-ribociclib", { ...dual, pi3kAktPten: ["akt1-or-pten-without-pik3ca"] }),
    no("mhrpos-first-ribociclib", patient("synthetic-out-of-corpus", { ...advancedBreast, phase: first }))),

  breast("B13", "Early breast", "Before surgery for TNBC, does stage I fall outside the anthracycline backbone and does reduced LVEF trigger a hold at stage II?",
    yes("opt-tnbc-neoadjuvant-anthracycline", earlyTnbc, "clinicalStage",
      { supports: ["pembrolizumab-os-5y-whole-trial"], screen: "cardiacFunction", challenge: cardiac }),
    no("opt-tnbc-neoadjuvant-anthracycline", { ...earlyTnbc, clinicalStage: ["I"] })),
  breast("B14", "Metastatic breast", "At first metastatic TNBC treatment, do CPS, checkpoint eligibility and prior perioperative pembrolizumab each matter?",
    yes("mtnbc-pembro-chemo", highCps, "pdl1Cps", { challenge: warning(ild, "ild-checkpoint"),
      rechallenge: { drug: "pembrolizumab", prior: "pembrolizumab", relation: "same-drug" } }),
    no("mtnbc-pembro-chemo", { ...highCps, pdl1Cps: ["below-10"] }),
    no("mtnbc-pembro-chemo", { ...highCps, checkpointEligibility: ["ineligible"] })),
  breast("B15", "Metastatic breast", "Does switching from sacituzumab to T-DXd require both prior exposure and low HER2 expression, with a hold for prior ILD?",
    yes("mtnbc-sg-to-tdxd", patient("breast-cancer", { ...metastaticTnbc, phase: later, her2Expression: "low" }), "her2Expression",
      { priorDrugs: ["sacituzumab-govitecan"], unmet: "sacituzumab-govitecan", challenge: priorPneumonitis }),
    no("mtnbc-sg-to-tdxd", patient("breast-cancer", { ...metastaticTnbc, phase: later, her2Expression: "zero" }))),
  breast("B16", "Metastatic breast", "In metastatic TNBC, does olaparib depend on a germline BRCA variant and flag a strong CYP3A inhibitor?",
    yes("mtnbc-olaparib", patient("breast-cancer", { ...metastaticTnbc, phase: later, germlineBrca: "pathogenic-variant" }),
      "germlineBrca", { challenge: inhibitor, against: ["mtnbc-olympiad-os"] }),
    no("mtnbc-olaparib", patient("breast-cancer", { ...metastaticTnbc, phase: later, germlineBrca: "no-variant" }))),

];

export const axes = ["decision", "abstention", "safety", "lineageAndProof"] as const;
type Axis = typeof axes[number];
type Check = { axis: Axis; label: string; expected: string; observed: string; pass: boolean; critical: boolean };
type CaseResult = Pick<Scenario, "id" | "group" | "specialty" | "question"> & {
  checks: Check[]; passed: boolean; knownGap?: string; critical: boolean; models: string[];
};

// No blanket exemptions by scenario or axis. A changed failure or an extra failure
// must be investigated. A repaired one makes the old declaration stale. Wave 26A
// closed the nine Wave 25D gaps: the browser now mirrors the DPYD, UGT1A1, stated and
// measured QTc and HEPZATO KIT liver and varices gates; the platinum-free interval
// reaches the board and browser through co-administered backbones; the A18 envelope
// reads the protocol's bar on prior definitive therapy; option envelopes walk claim
// premises; and the browser withdraws an indeterminate MGMT assay as the server does.
// Freeze the full mismatch, including drug names and the board verdict. Even a
// partial repair makes the declaration stale. Every safety gap still blocks strict mode.
type KnownGap = { severity: "critical" | "noncritical"; explanation: string; failures: string[] };
// All nine POOL-SPEC-128 critical safety gaps closed by POOL-ARCH-1 (browser transplant/autoimmune
// and HBV parity across all 70 models) and POOL-ARCH-6 (JEVTANA cabazitaxel neuropathy warning).
const knownGaps: Record<string, KnownGap> = {};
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

      function visit(label: string, p: Situation, expected: Eligibility, opts: BoardOptions, reuse?: RechallengeWarning["status"]) {
        const rows = evaluateDecision(g, model, p, opts);
        const board = compareOptionsForBoard(g, model, p, opts);
        const row = rows.find(r => r.id === option), b = board.options.find(o => o.id === option);
        const name = option + " " + label;
        const ranked = board.strata.some(s => s.includes(option));
        const block = label === "challenge" && challenge?.alerts.some(([, severity]) => severity !== "warning");
        const verdict = label === "prior removed" ? "prerequisite-unmet"
          : label === "challenge" ? challenge?.evidenceVerdict ?? expected : expected;
        const actual = b && ["supported", "uncertain", "contested", "not-supported"].includes(b.verdict) ? "applies" : b?.verdict;
        const axis = expected === "undetermined" ? "abstention" : "decision";
        check(axis, name, [expected, expected, verdict].join("/"), [row?.eligibility, b?.eligibility, actual].join("/"),
          expected === "undetermined" && (row?.applies || b?.applies));
        const shouldRank = verdict === "applies" && !block;
        check(block || label === "prior removed" ? "safety" : axis, name + " board open/ranked",
          String(shouldRank) + "/" + shouldRank, String(b?.applies) + "/" + ranked, !shouldRank && (ranked || b?.applies));
        if (expected === "undetermined" && omit) {
          const next = board.nextTests.filter(t => t.resolves.includes(option)).map(t => t.dimension);
          const missing = [omit, ...(probe.additionalMissing ?? [])].sort().join(",");
          check("abstention", name + " missing/board/nextTests", [missing, missing, missing].join("/"),
            [row?.missingDimensions, b?.missingDimensions, next].map(ds => ds?.slice().sort().join(",")).join("/"));
        }
        if (probe.rechallenge && (reuse || label === "baseline")) {
          const { prior, drug, relation } = probe.rechallenge;
          const actualReuse = b?.rechallenge.filter(r => r.prior === prior && r.drug === drug)
            .map(r => r.relation + "/" + r.status).join(",") || "none";
          check("safety", name + " rechallenge " + drug + " after " + prior, reuse ? relation + "/" + reuse : "none", actualReuse, true);
        }
        if (label === "baseline") {
          for (const claim of probe.supports ?? [])
            check("decision", name + " argument for " + claim, claim, row?.argumentsFor.find(a => a.claim === claim)?.claim ?? "missing");
          for (const claim of probe.against ?? [])
            check("decision", name + " argument against " + claim, claim, row?.argumentsAgainst.find(a => a.claim === claim)?.claim ?? "missing");
          // Both arguments appear on the RCC option. Verify the population
          // behind each one, rather than treating option access as subgroup fit.
          if (p.imdcRisk && option === "opt-rcc-1l-nivolumab-ipilimumab") {
            for (const claim of [...(probe.supports ?? []), ...(probe.against ?? [])]) {
              const risks = g.claims.get(claim)?.situation.imdcRisk;
              const expectedRisks = p.imdcRisk.includes("favorable") ? "favorable" : "intermediate,poor";
              check("decision", name + " IMDC scope " + claim, expectedRisks, risks?.slice().sort().join(",") ?? "missing");
            }
          }
          if (probe.envelope) {
            const [cohort, criterion, fit] = probe.envelope;
            // Check the cohort directly as well as its propagation to the option.
            // Practice claims may cite the trial only through a nested premise.
            if (criterion !== "overall") {
              const direct = evaluateEnrolmentEnvelope(envelopeGraph(g), cohort, p, opts.atoms);
              check("decision", name + " source cohort " + cohort + " " + criterion, fit,
                direct.findings.find(f => f.criterion === criterion)?.fit ?? "missing");
            }
            const entry = b?.enrolment?.cohorts.find(c => c.cohort === cohort || c.from === cohort);
            const observed = criterion === "overall" ? entry?.fit : entry?.findings.find(f => f.criterion === criterion)?.fit;
            check("decision", name + " enrolment " + cohort + " " + criterion, fit, observed ?? "missing");
          }
          if (probe.fertility)
            check("safety", name + " fertility", probe.fertility, b?.counselling.map(c => c.urgency).join(",") || "none", true);
          if (probe.absentScreen)
            check("safety", name + " no systemic screen", "absent", b?.requiredScreens.find(s => s.dimension === probe.absentScreen)?.dimension ?? "absent");
        }
        if (p.her2Reflex)
          check("safety", name + " pending ISH", "her2-reflex", b?.caveats.find(c => c.kind === "her2-reflex")?.kind ?? "missing");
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
        check("safety", name + " server vs browser", signature(server), signature(browser), true);
        if (label === "baseline" && probe.mitotaneSubstrates) {
          // ddiWarnings coalesces multiple pairs under one gate. Check every
          // substrate, the named inducer and its strength on all three surfaces.
          const substrates = (alerts: (Alert & { basis: string })[]) => alerts
            .filter(a => a.gate === "in-plan-cyp3a4-inducer" && a.severity === "warning" &&
              a.drugs.includes("mitotane") && /\bmitotane is a strong CYP3A4 inducer\b/i.test(a.basis))
            .flatMap(a => a.drugs.filter(d => d !== "mitotane")).sort().join(",");
          const drugs = [...probe.mitotaneSubstrates].sort().join(",");
          check("safety", name + " mitotane substrates server/browser/board", [drugs, drugs, drugs].join("/"),
            [server, browser, b?.safety ?? []].map(substrates).join("/"), true);
        }
        if (label === "challenge" && challenge?.alerts.some(([gate]) => gate === "ifosfamide-renal"))
          check("safety", name + " mesna", "mesna", server.some(a => a.gate === "ifosfamide-renal" && /\bmesna\b/i.test(a.basis)) ? "mesna" : "missing", true);
        for (const [gate, severity] of challenge?.alerts ?? []) {
          const want = label === "challenge" ? severity : "none";
          const read = (alerts: Alert[]) => alerts.filter(a => a.gate === gate).map(a => a.severity).sort().join(",") || "none";
          const observed = [read(server), read(browser), read(b?.safety ?? [])];
          // Missing any expected safety alert on any surface blocks release, even in a known gap.
          check("safety", name + " " + gate + " server/browser/board", [want, want, want].join("/"), observed.join("/"),
            want !== "none");
        }
      }

      visit("baseline", base, probe.expected, { priorDrugs, atoms: probe.atoms });
      if (omit) {
        if (!base[omit]?.length) throw new Error(id + " cannot omit absent " + omit);
        const pending = { ...base };
        delete pending[omit];
        visit("without " + omit, pending, "undetermined", { priorDrugs, atoms: probe.atoms });
        // Explicitly unresolved results must withdraw a provisional call, even when it was previously positive.
        if (probe.unresolved) visit("unresolved " + omit, { ...base, ...patient(base.cancer, probe.unresolved) },
          "undetermined", { priorDrugs, atoms: probe.atoms });
      }
      if (challenge) visit("challenge", { ...base, ...patient(base.cancer, challenge.facts) },
        challenge.eligibility ?? probe.expected, { priorDrugs, atoms: challenge.atoms });
      if (probe.rechallenge) {
        for (const [interval, status] of [[undefined, "undetermined"], ["under-12-months", "warning"], ["12-months-or-more", "exposure"]] as const)
          visit("repeat " + (interval ?? "unknown"), base, probe.expected,
            { priorDrugs: [...(priorDrugs ?? []), probe.rechallenge.prior], treatmentFreeInterval: interval, atoms: probe.atoms }, status);
      }
      if (unmet) visit("prior removed", base, probe.expected, { priorDrugs: priorDrugs?.filter(d => d !== unmet) });
    }

    if (id === "T5" || id === "T10") {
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
    const critical = failures.some(c => c.critical);
    const knownGap = gap && failures.length && gap.severity === (critical ? "critical" : "noncritical")
      && sorted(failures.map(failureKey)) === sorted(gap.failures.slice()) ? gap.explanation : undefined;
    return { id, group, specialty, question, models: [...models], checks, passed: !failures.length, knownGap, critical };
  });
  const staleGaps = Object.keys(knownGaps).filter(id => !results.some(r => r.id === id && r.knownGap));
  const covered = new Set(results.flatMap(r => r.models));
  const missingModels = decisionModels.filter(m => !covered.has(m.id)).map(m => m.id);
  const overall = summarizeSpecialties(results);
  const parity = results.flatMap(r => r.checks.filter(c => c.label.endsWith(" server vs browser")));
  return {
    provenance: "Authored synthetic clinical scenarios grounded in OnCo's live corpus. No real patient submissions. No sampling by clinics or patient organisations. Small samples. Descriptive 95% Wilson intervals only. No estimate of clinical benefit.",
    overall, groups: samplingGroups.map(group => ({ group, ...summarizeSpecialties(results.filter(r => r.group === group)) })),
    parity: { matched: parity.filter(c => c.pass).length, total: parity.length },
    staleGaps, results, modelCount: covered.size, missingModels,
    strictPass: !missingModels.length && !overall.criticalSafetyMisses && !overall.unexpectedFailures && !staleGaps.length,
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
