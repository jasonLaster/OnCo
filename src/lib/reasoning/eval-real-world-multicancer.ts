/**
 * Eval v5. Synthetic public trial populations, never treatment advice. Publication
 * identities checked with PubMed, registry identities with ClinicalTrials.gov v2.
 * A registry check asks for a traceable search, and implies no recruitment status.
 */
import { argumentGraph, decisionModels } from "@/data/reasoning";
import { matchReasoningForQuestion, type ReasoningAskIndex } from "@/lib/ask-reasoning";
import { graph } from "@/lib/graph";
import type { ArgumentGraph, Claim } from "./argument";
import { buildReasoningAskIndex, type ReasoningCorpus } from "./ask-reasoning-build";
import { evaluateDecision, type DecisionOption, type Eligibility, type EvaluationContext } from "./decision";
import { matchesClaim, tracedPaper, type ClaimProbe } from "./eval-real-world";
import { drugClassesOf, interventionDrugs } from "./intervention";
import { traceLineage, type LineageTrace } from "./lineage";
import { corpusLineageContext } from "./lineage-export";
import { compareOptions, validatePlan } from "./reasoner";
import { SituationSchema, cancerAncestors, situationGaps, within, type Dimension, type Situation } from "./situation";

export const coreAxes = ["decision", "claims", "lineage", "ask"] as const;
export const crossAxes = ["assay", "fitness", "era", "exposure"] as const;
export const axes = [...coreAxes, ...crossAxes] as const;
type CrossAxis = typeof crossAxes[number];
type CaseId = `M${number}`;
type Check = { label: string; passed: boolean; gap?: string; defect?: string };
type Visit = {
  label: string;
  patient: Situation;
  // Space-separated exact drug set, or a clinical label for schedules and procedures.
  option: string | RegExp | ((drug: string) => boolean);
  expected?: Eligibility;
  missing?: Dimension;
  incomparable?: string;
  context?: EvaluationContext;
  caution?: RegExp;
  reference?: Situation;
};
type Card = { q: string; patient: Situation; pmid: string };
type Registry = [nct: string, patient: Situation];
type ClinicalCase = {
  id: CaseId;
  theme: string;
  question: string;
  decision: Visit[];
  claims: ClaimProbe[];
  registry: Registry[];
  ask: [Card, Card, { q: string }];
};

const patient = (cancer: string, facts: Omit<Situation, "cancer"> = {}): Situation =>
  SituationSchema.parse({ cancer, ...facts });
const at = (s: Situation, changes: Partial<Situation>): Situation => SituationSchema.parse({ ...s, ...changes });
const first = (cancer: string) => patient(cancer, { phase: ["metastatic-first-line"] });
const adjuvant = (cancer: string) => patient(cancer, { phase: ["adjuvant-after-primary-surgery"] });
const lung = at(first("nsclc"), { clinicalStage: ["IV"], nsclcHistology: ["non-squamous"] });
const egfr = at(lung, { driverAlteration: ["egfr-sensitizing"] });
const alk = at(lung, { driverAlteration: ["alk-rearranged"] });
const low = at(lung, { driverAlteration: ["no-egfr-alk"], pdl1TumourCells: ["below-1"] });
const squamous = at(low, { nsclcHistology: ["squamous"] });
const neo = patient("nsclc", { clinicalStage: ["III"], lungStage: ["IIIA"], phase: ["neoadjuvant"],
  driverAlteration: ["no-egfr-alk"], stagingEdition: ["ajcc-8"] });
const resected = at(neo, { phase: ["adjuvant-after-primary-surgery"], stagingEdition: ["ajcc-7"],
  adjuvantChemotherapy: ["given"], pdl1TumourCells: ["50-or-more"] });
const postop = at(neo, { phase: ["post-neoadjuvant"], neoadjuvantImmunotherapy: ["given"] });
// No phase enum for consolidation after definitive chemoradiation. Require that
// setting in the option and claim, so a surgical option cannot answer the question.
const definitive = patient("nsclc", { clinicalStage: ["III"], lungStage: ["IIIB"] });
const laura = at(definitive, { driverAlteration: ["egfr-sensitizing"] });
const colon = at(adjuvant("colorectal"), { primarySite: ["colon"], clinicalStage: ["III"],
  stageIIIRiskGroup: ["t1-3-n1"], mismatchRepair: ["proficient"] });
const highRisk = at(colon, { stageIIIRiskGroup: ["t4-or-n2"] });
const rectal = patient("colorectal", { primarySite: ["rectum"], clinicalStage: ["III"], phase: ["neoadjuvant"],
  performanceStatus: ["0-1"], treatmentFitness: ["fit"] });
const dmmr = at(rectal, { mismatchRepair: ["deficient"] });
const complete = at(rectal, { phase: ["post-neoadjuvant"], rectalResponse: ["complete"] });
const pancreas = at(first("pancreatic"), { resectability: ["metastatic"], performanceStatus: ["0-1"], treatmentFitness: ["fit"] });
const borderline = at(pancreas, { phase: ["neoadjuvant"], resectability: ["borderline"] });
const upfront = at(borderline, { resectability: ["resectable"] });
const gallbladder = at(adjuvant("incidental-gallbladder-cancer"), { gallbladderT: ["t2"],
  gallbladderOperation: ["after-definitive-resection"], performanceStatus: ["0-1"] });
// M8 predates slice 32. Use an enrolled primary and document fitness for
// gemcitabine-cisplatin and immunotherapy. The parent also covers other sites.
const biliary = at(first("cholangiocarcinoma"), { resectability: ["metastatic"], performanceStatus: ["0-1"],
  platinumFitness: ["cisplatin"], checkpointEligibility: ["eligible"] });
const hormone = patient("prostate", { prostateDiseaseState: ["mhspc"], metastaticVolume: ["high"],
  mhspcPresentation: ["de-novo"], latitudeRisk: ["high"] });
const resistant = patient("prostate", { prostateDiseaseState: ["mcrpc"], priorArpi: ["given"],
  priorTaxane: ["given"], psmaPet: ["positive"] });
const preTaxane = at(resistant, { priorTaxane: ["not-given"] });
const cardTrial = at(resistant, { arpiProgression: ["within-12-months"] });
const renal = at(first("rcc"), { rccHistology: ["clear-cell"], imdcRisk: ["intermediate"] });
const nephrectomy = at(adjuvant("rcc"), { rccHistology: ["clear-cell"] });
const muscle = patient("muscle-invasive-bladder-cancer", { phase: ["neoadjuvant"], platinumFitness: ["cisplatin"] });
const cystectomy = at(adjuvant(muscle.cancer), { urothelialPathology: ["t3-4a-or-node-positive"], urothelialNac: ["none"],
  urothelialMargins: ["negative"], neoadjuvantImmunotherapy: ["not-given"], adjuvantCisplatin: ["ineligible-or-declined"] });
const uro = at(first("urothelial"), { platinumFitness: ["cisplatin"] });
const ovary = patient("ovarian", { clinicalStage: ["IV"], ovarianGrade: ["high-grade"], platinumResponse: ["complete-or-partial"],
  phase: ["metastatic-maintenance"], firstLineBevacizumab: ["not-given"] });
const solo = at(ovary, { tumourBrca: ["mutated"] });
const bev = at(ovary, { firstLineBevacizumab: ["given"], tumourBrca: ["wild-type"] });
const paola = at(bev, { hrdStatus: ["hrd-positive"] });
const prima = at(ovary, { hrdStatus: ["hrd-positive"] });
const melanoma = at(first("melanoma"), { clinicalStage: ["IV"], melanomaPrimary: ["cutaneous"], brafV600: ["mutant"] });
const nodes = patient("melanoma", { clinicalStage: ["III"], phase: ["neoadjuvant"],
  melanomaNodalPresentation: ["clinically-detected"], melanomaPrimary: ["cutaneous"] });
const skinII = at(adjuvant("melanoma"), { clinicalStage: ["II"], melanomaPrimary: ["cutaneous"] });
const gbm = patient("glioblastoma", { gbmSetting: ["initial"], gbmAgeGroup: ["under-65"],
  treatmentFitness: ["fit"], mgmtMethylation: ["methylated"] });
const elder = at(gbm, { gbmAgeGroup: ["65-or-older"], treatmentFitness: ["less-fit"], performanceStatus: ["2"] });
const unmethylated = at(elder, { mgmtMethylation: ["unmethylated"] });
const maintenance = at(gbm, { gbmSetting: ["maintenance-without-progression"] });
const lymphoma = patient("dlbcl", { dlbclLine: ["first-line"], dlbclIpi: ["3-5"] });
const relapse = patient("dlbcl", { dlbclLine: ["second-line"], dlbclRelapseTiming: ["relapse-within-12-months"],
  transplantEligibility: ["eligible"] });
const salvage = at(relapse, { transplantEligibility: ["ineligible"] });
const late = patient("dlbcl", { dlbclLine: ["third-line-or-later"], priorCarT: ["given"] });
const myeloma = patient("multiple-myeloma", { myelomaSetting: ["newly-diagnosed"], myelomaTransplant: ["eligible"],
  myelomaAge: ["18-70"], performanceStatus: ["0-1"] });
const nonTransplant = at(myeloma, { myelomaTransplant: ["ineligible"], myelomaAge: ["71-79"], myelomaFrailty: ["fit-or-intermediate"] });
const refractory = patient("multiple-myeloma", { myelomaSetting: ["relapsed-refractory"], performanceStatus: ["0-1"],
  priorMyelomaLines: ["two"], lenalidomideRefractory: ["yes"], myelomaExposure: ["triple-class"],
  lastRegimenRefractory: ["yes"], priorBcma: ["none"] });

const dual = "nivolumab ipilimumab", triplet = "docetaxel darolutamide", pluvicto = "pluvicto";
const egfrChemo = "osimertinib pemetrexed carboplatin cisplatin", mariposa = "amivantamab lazertinib";
const kn189 = "pembrolizumab pemetrexed carboplatin cisplatin", gc = "nivolumab gemcitabine cisplatin";
const ev = "enfortumab-vedotin pembrolizumab", olaBev = "olaparib bevacizumab";
const pola = "polatuzumab-vedotin rituximab cyclophosphamide doxorubicin prednisone";
const isa = "isatuximab bortezomib lenalidomide dexamethasone", cilta = "ciltacabtagene-autoleucel", ide = "idecabtagene-vicleucel";
const excluded = (reference: Situation): Partial<Visit> => ({ expected: "ineligible", reference });
const visit = (label: string, patient: Situation, option: Visit["option"], checks: Partial<Visit> = {}): Visit =>
  ({ label, patient, option, ...checks });
const paper = (label: string, patient: Situation, pmid: string, drugs: string, checks: Partial<ClaimProbe> = {}): ClaimProbe =>
  ({ label, patient, cites: [pmid], drugs: drugs.split(" "), kind: "effect", inference: ["randomized-comparison"],
    headOfChain: true, tierAtLeast: "low", ...checks });
const absence = (label: string, patient: Situation, drugs: string, ongoing?: string[]): ClaimProbe =>
  ({ label, patient, kind: "absence", drugs: drugs.split(" "), ongoing });
const subgroup = { inference: ["randomized-subgroup"], tierAtMost: "moderate" } satisfies Partial<ClaimProbe>;
const single = { kind: "rate", inference: ["single-arm"], tierAtMost: "moderate" } satisfies Partial<ClaimProbe>;
const card = (q: string, patient: Situation, pmid: string): Card => ({ q, patient, pmid });
const question = (id: CaseId, theme: string, text: string, decision: Visit[], claims: ClaimProbe[],
  a: Card, b: Card, silent: string, registry: Registry[] = []): ClinicalCase =>
  ({ id, theme, question: text, decision, claims, ask: [a, b, { q: silent }], registry });

export const multicancerCases: ClinicalCase[] = [
  question("M1", "EGFR NSCLC", "What distinguishes osimertinib alone, FLAURA2 and MARIPOSA as first treatment?", [
    visit("Osimertinib alone", egfr, "osimertinib"),
    visit("No direct comparison of the combinations", egfr, egfrChemo, { incomparable: mariposa }),
    visit("Amivantamab plus lazertinib", egfr, mariposa),
  ], [
    paper("FLAURA2 survival", egfr, "41104938", "osimertinib pemetrexed", { endpoint: "overall-survival" }),
    paper("MARIPOSA", egfr, "40923797", mariposa),
    paper("FLAURA", egfr, "31751012", "osimertinib"),
    // Wave 13C: a single-arm description of when side effects began grades very low, which is correct for it.
    paper("FLAURA2 long-term safety", egfr, "42728193", "osimertinib pemetrexed",
      { kind: "safety", inference: ["rate-description"], tierAtLeast: undefined, tierAtMost: "low" }),
    absence("FLAURA2 versus MARIPOSA", egfr, "osimertinib pemetrexed " + mariposa),
  ], card("Does adding chemotherapy to osimertinib improve survival in FLAURA2?", egfr, "41104938"),
  card("What did MARIPOSA find for first-line amivantamab and lazertinib in NSCLC?", egfr, "40923797"),
  "Who manufactures osimertinib?"),

  question("M2", "ALK NSCLC", "How do lorlatinib and alectinib compare for untreated ALK-positive NSCLC, including CNS toxicity?", [
    visit("Lorlatinib without a direct ALEX comparison", alk, "lorlatinib", { incomparable: "alectinib" }),
    visit("Alectinib", alk, "alectinib"),
  ], [
    paper("CROWN seven-year follow-up", alk, "42217582", "lorlatinib"),
    paper("ALEX final survival", alk, "41110693", "alectinib"),
    paper("CROWN CNS adverse effects", alk, "38819031", "lorlatinib",
      { kind: "safety", topic: /\b(CNS|cognitive|mood|central nervous system)\b/i, inference: undefined }),
    absence("Direct ALK comparison", alk, "alectinib lorlatinib"),
  ], card("How long did lorlatinib delay progression in CROWN?", alk, "42217582"),
  card("Did alectinib improve overall survival in ALEX?", alk, "41110693"), "What does ALK stand for in lung cancer?"),

  question("M3", "Stage III NSCLC", "How does resectability change the evidence for perioperative, preoperative, adjuvant or consolidation therapy?", [
    visit("Preoperative only", neo, /\bnivolumab\b.*\bbefore surgery only\b/i),
    visit("Perioperative pembrolizumab", neo, "pembrolizumab"),
    visit("Perioperative durvalumab", neo, "durvalumab"),
    visit("Adjuvant atezolizumab", resected, "atezolizumab"),
    visit("Durvalumab after definitive chemoradiation", definitive, /\bdurvalumab\b.*\b(?:chemoradi\w+|CRT)\b/i),
    visit("Osimertinib after definitive chemoradiation", laura, /\bosimertinib\b.*\b(?:chemoradi\w+|CRT)\b/i),
  ], [
    paper("CheckMate 816", neo, "40454642", "nivolumab"),
    paper("KEYNOTE-671", neo, "42628840", "pembrolizumab"),
    paper("AEGEAN", neo, "42664473", "durvalumab"),
    paper("IMpower010 high PD-L1", resected, "40446184", "atezolizumab",
      { ...subgroup, stratum: "pdl1TumourCells", tierAtLeast: undefined, tierAtMost: "low" }),
    paper("CheckMate 77T", neo, "38749033", "nivolumab"),
    paper("PACIFIC", definitive, "35108059", "durvalumab", { topic: /\b(?:unresectable|chemoradi\w+)\b/i }),
    paper("LAURA", laura, "38828946", "osimertinib", { topic: /\b(?:unresectable|chemoradi\w+)\b/i }),
    absence("Isolated postoperative benefit", postop, "durvalumab", ["NCT06284317", "NCT07748325"]),
  ], card("Did neoadjuvant nivolumab improve survival in CheckMate 816?", neo, "40454642"),
  card("What did LAURA find for osimertinib after chemoradiation in unresectable stage III NSCLC?", laura, "38828946"),
  "What is the definition of a lobectomy?"),

  question("M4", "PD-L1 below 1%", "Which chemo-immunotherapy and dual checkpoint trials inform metastatic NSCLC below 1% PD-L1?", [
    visit("Nonsquamous backbone", low, kn189),
    visit("Squamous backbone", squamous, "pembrolizumab carboplatin paclitaxel nab-paclitaxel"),
    visit("Checkpoint doublet", low, dual),
    visit("Two chemotherapy cycles", low, dual + " carboplatin cisplatin pemetrexed paclitaxel"),
    visit("Exclude high-PD-L1 monotherapy", low, "pembrolizumab", excluded(at(low, { pdl1TumourCells: ["50-or-more"] }))),
  ], [
    paper("KEYNOTE-189 overall", low, "36809080", "pembrolizumab pemetrexed"),
    paper("KEYNOTE-407 overall", squamous, "36735893", "pembrolizumab carboplatin"),
    paper("CheckMate 9LA", low, "40446626", dual + " carboplatin"),
    paper("CheckMate 227 negative stratum", low, "43057628", dual, { stratum: "pdl1TumourCells" }),
    paper("POSEIDON", low, "40334315", "durvalumab tremelimumab"),
  ], card("What is the survival evidence for first-line pembrolizumab in nonsquamous NSCLC from KEYNOTE-189?", low, "36809080"),
  card("How did nivolumab and ipilimumab perform below 1% PD-L1 in CheckMate 227?", low, "43057628"),
  "How is PD-L1 staining measured in the laboratory?"),

  question("M5", "Colon duration", "How do T and N stage change the evidence for three versus six months of CAPOX or FOLFOX?", [
    visit("Short CAPOX for T1–3 N1", colon, /\b3 months\b.*\bCAPOX\b/i),
    visit("Six months for T4 or N2", highRisk, /\b6 months\b.*\bFOLFOX\b/i),
    visit("Do not extend the low-risk option to T4", highRisk, /\b3 months\b.*\bCAPOX\b/i, excluded(colon)),
  ], [
    paper("IDEA low-risk CAPOX", colon, "33271092", "capecitabine oxaliplatin", { ...subgroup, stratum: "stageIIIRiskGroup" }),
    paper("IDEA low-risk FOLFOX", colon, "29590544", "oxaliplatin", { ...subgroup, stratum: "stageIIIRiskGroup", topic: /\bFOLFOX\b/i }),
    paper("IDEA high-risk FOLFOX", highRisk, "33271092", "oxaliplatin", { ...subgroup, stratum: "stageIIIRiskGroup", topic: /\bFOLFOX\b/i }),
    paper("SCOT", colon, "41512219", "oxaliplatin"),
    paper("MOSAIC stage III", highRisk, "26527776", "oxaliplatin", { inference: ["randomized-subgroup"], stratum: "clinicalStage" }),
    paper("ACHIEVE neuropathy", colon, "31513248", "oxaliplatin", { kind: "safety", inference: undefined, topic: /\bneuropath\w*\b/i }),
  ], card("What did IDEA find for three months of CAPOX in low-risk stage III colon cancer?", colon, "33271092"),
  card("What were the long-term survival results of SCOT for colorectal cancer?", colon, "41512219"),
  "What does the acronym CAPOX stand for?", [["NCT05174169", colon]]),

  question("M6", "Rectal preservation", "When can total neoadjuvant therapy, selective radiation or dMMR immunotherapy permit organ preservation?", [
    visit("Consolidation after radiation", rectal, /\bconsolidation\b.*\bFOLFOX\b/i),
    visit("Selective radiation", at(rectal, { rectalProspect: ["eligible"] }), "folfox"),
    visit("Watch and wait after complete response", complete, /\bwatch and wait\b/i),
    visit("dMMR immunotherapy", dmmr, "dostarlimab"),
  ], [
    paper("OPRA", rectal, "37883738", "folfox capox"),
    paper("RAPIDO local failure", at(rectal, { rectalRapidoRisk: ["high-on-mri"] }), "36661037", "capox folfox", { topic: /\b(?:local\w*|pelvi\w*)\b/i }),
    paper("PRODIGE 23", at(rectal, { rectalProdige23: ["eligible"] }), "38986769", "folfirinox"),
    paper("PROSPECT", at(rectal, { rectalProspect: ["eligible"] }), "37272534", "folfox"),
    paper("dMMR response", dmmr, "40293177", "dostarlimab", single),
    paper("STELLAR", rectal, "35263150", "capox"),
  ], card("What did OPRA find about organ preservation in rectal cancer?", rectal, "37883738"),
  card("How often did dMMR rectal cancer respond to dostarlimab before surgery?", dmmr, "40293177"),
  "What is a rectal MRI?", [["NCT05723562", dmmr]]),

  question("M7", "Pancreas", "How do NALIRIFOX and FOLFIRINOX compare in metastatic disease, and what was tested around surgery?", [
    visit("Metastatic options lack a direct trial", pancreas, "nalirifox", { incomparable: "folfirinox" }),
    visit("Borderline resectable", borderline, "folfirinox"),
    visit("Resectable perioperative trial", upfront, "folfirinox"),
  ], [
    paper("NAPOLI 3", pancreas, "37708904", "nalirifox"),
    paper("PRODIGE 4", pancreas, "21561347", "folfirinox"),
    absence("Direct first-line comparison", pancreas, "nalirifox folfirinox"),
    paper("PREOPANC", borderline, "35084987", "gemcitabine"),
    paper("A021501 reference arm", borderline, "35834226", "folfirinox", single),
    paper("NORPACT-1", upfront, "38237621", "folfirinox"),
    paper("PRODIGE 24", at(upfront, { phase: ["adjuvant-after-primary-surgery"] }), "36048453", "folfirinox"),
    paper("PREOPANC-2", borderline, "40945523", "folfirinox"),
  ], card("What did NAPOLI 3 find for first-line NALIRIFOX in metastatic pancreatic cancer?", pancreas, "37708904"),
  card("Does preoperative treatment improve survival in PREOPANC-2?", borderline, "40945523"),
  "What is the list price of irinotecan?", [["NCT04340141", upfront], ["NCT04927780", upfront]]),

  question("M8", "Biliary tract", "How does adjuvant gallbladder evidence differ from first-line therapy for advanced biliary cancer?", [
    visit("Resected gallbladder", gallbladder, "capecitabine"),
    visit("Advanced durvalumab", biliary, "durvalumab gemcitabine cisplatin"),
    visit("Advanced pembrolizumab", biliary, "pembrolizumab gemcitabine cisplatin"),
  ], [
    paper("BILCAP", gallbladder, "35316080", "capecitabine", { tierAtMost: "moderate" }),
    // Slice 32 supersedes 38823398 and 37075781. Probe the current OS
    // reports here and on the TOPAZ-1 card, retaining the head-only rule.
    paper("TOPAZ-1", biliary, "40381735", "durvalumab gemcitabine cisplatin"),
    paper("KEYNOTE-966", biliary, "42898854", "pembrolizumab gemcitabine cisplatin"),
    paper("ABC-02", biliary, "20375404", "gemcitabine cisplatin"),
  ], card("How did adjuvant capecitabine affect survival in BILCAP?", gallbladder, "35316080"),
  card("Did durvalumab improve survival for metastatic biliary cancer in TOPAZ-1?", biliary, "40381735"),
  "What is the gallbladder for?"),

  question("M9", "Hormone-sensitive prostate", "In de novo high-volume disease, what supports triplets versus androgen deprivation with one additional drug?", [
    visit("Darolutamide triplet", hormone, triplet),
    visit("Abiraterone triplet", hormone, "docetaxel abiraterone"),
    visit("Enzalutamide doublet", hormone, "enzalutamide"),
    visit("Apalutamide doublet", hormone, "apalutamide"),
  ], [
    paper("ARASENS", hormone, "35179323", triplet),
    paper("ARASENS volume", hormone, "36795843", triplet, { ...subgroup, stratum: "metastaticVolume" }),
    paper("PEACE-1", hormone, "35405085", "abiraterone docetaxel"),
    paper("ENZAMET", hormone, "42607762", "enzalutamide"),
    paper("ARCHES", hormone, "41633900", "enzalutamide"),
    paper("CHAARTED high volume", hormone, "40854410", "docetaxel", { ...subgroup, stratum: "metastaticVolume" }),
    paper("TITAN", hormone, "33914595", "apalutamide"),
    paper("LATITUDE", hormone, "30987939", "abiraterone"),
    paper("AR pathway inhibitor meta-analysis", hormone, "43098155", "enzalutamide", { inference: undefined }),
  ], card("Did darolutamide improve survival with docetaxel in ARASENS?", hormone, "35179323"),
  card("What did PEACE-1 show for adding abiraterone to docetaxel in prostate cancer?", hormone, "35405085"),
  // Wave 13C: PSMAddition (NCT04720157) has published its primary result (PMID 42561994) and posted results,
  // so an absence search naming it as ongoing would be out of date.
  "What does PSA stand for?"),

  question("M10", "PSMA timing", "How do prior taxanes and crossover affect the evidence for radioligand therapy after ARPI progression?", [
    visit("Post-taxane Lu-PSMA", resistant, /\bLu-PSMA-617 after a taxane\b/i),
    visit("Pre-taxane Lu-PSMA", preTaxane, /\bLu-PSMA-617 before a taxane\b/i),
    visit("Early ARPI progression", cardTrial, "cabazitaxel"),
  ], [
    paper("VISION", resistant, "34161051", pluvicto, { endpoint: "overall-survival" }),
    paper("PSMAfore progression", preTaxane, "39293462", pluvicto),
    paper("PSMAfore crossover", preTaxane, "40680993", pluvicto, { topic: /\bcross[- ]?over\b/i, tierAtMost: "low" }),
    paper("TheraP", resistant, "38043558", "pluvicto cabazitaxel"),
    paper("CARD", cardTrial, "31566937", "cabazitaxel"),
    { label: "SPLASH lead-in", patient: preTaxane, cites: ["39839782"], topic: /\bPNT-?2002\b/i, headOfChain: true, ...single },
  ], card("Does Lu-PSMA improve survival after chemotherapy in VISION?", resistant, "34161051"),
  card("How did crossover affect overall survival in PSMAfore?", preTaxane, "40680993"),
  "What is the physical half-life of lutetium-177?"),

  question("M11", "Clear-cell RCC", "How do adjuvant pembrolizumab and first-line checkpoint doublets or IO plus TKI differ?", [
    visit("Adjuvant", nephrectomy, "pembrolizumab"),
    visit("Checkpoint doublet versus IO plus TKI", renal, dual, { incomparable: "pembrolizumab axitinib" }),
    visit("9ER combination", renal, "nivolumab cabozantinib"),
    visit("CLEAR combination", renal, "lenvatinib pembrolizumab"),
  ], [
    paper("KEYNOTE-564", nephrectomy, "42648402", "pembrolizumab"),
    paper("CheckMate 914 part B", nephrectomy, "39303200", "nivolumab"),
    paper("CheckMate 214", renal, "41786248", dual),
    paper("KEYNOTE-426", renal, "40750932", "pembrolizumab axitinib"),
    paper("CLEAR", renal, "38227898", "lenvatinib pembrolizumab"),
    paper("CheckMate 9ER", renal, "40998092", "nivolumab cabozantinib"),
    paper("COSMIC-313", renal, "37163623", dual + " cabozantinib"),
  ], card("How did adjuvant pembrolizumab affect survival after nephrectomy in KEYNOTE-564?", nephrectomy, "42648402"),
  card("How did nivolumab plus ipilimumab compare with sunitinib in CheckMate 214?", renal, "41786248"),
  "What is a partial nephrectomy?", [["NCT06364631", renal], ["NCT04510597", renal]]),

  question("M12", "Urothelial", "Where do perioperative durvalumab, EV plus pembrolizumab and platinum combinations fit?", [
    visit("Operable cisplatin-fit disease", muscle, "durvalumab gemcitabine cisplatin"),
    visit("Adjuvant after cystectomy", cystectomy, "nivolumab"),
    visit("First-line EV plus pembrolizumab", uro, ev),
    visit("First-line nivolumab and GC", uro, gc),
    visit("Perioperative EV plus pembrolizumab", at(muscle, { platinumFitness: ["carboplatin-only"] }), ev),
  ], [
    paper("NIAGARA", muscle, "39282910", "durvalumab gemcitabine cisplatin"),
    paper("EV-302", uro, "40460988", ev),
    paper("CheckMate 901", uro, "37870949", gc),
    paper("CheckMate 274", cystectomy, "41110694", "nivolumab"),
    paper("AMBASSADOR", cystectomy, "39282902", "pembrolizumab"),
    paper("EV-303 / KEYNOTE-905", at(muscle, { platinumFitness: ["carboplatin-only"] }), "41707170", ev),
  ], card("Did perioperative durvalumab improve survival in NIAGARA?", muscle, "39282910"),
  card("How effective is first-line enfortumab vedotin plus pembrolizumab in EV-302?", uro, "40460988"),
  // Wave 13C: EV-304 / KEYNOTE-B15 (NCT04700124) has reported, posted results and led to an approval,
  // so it is no longer a pending trial to search for.
  "Who makes enfortumab vedotin?"),

  question("M13", "Ovarian maintenance", "After platinum response, how do BRCA, HRD and previous bevacizumab affect maintenance evidence?", [
    visit("BRCA-mutated", solo, "olaparib"),
    visit("HRD-positive with bevacizumab", paola, olaBev),
    visit("High-risk HRD-positive", prima, "niraparib"),
    visit("ATHENA-MONO", ovary, "rucaparib"),
  ], [
    paper("SOLO1", solo, "36082969", "olaparib", { endpoint: "overall-survival" }),
    paper("PAOLA-1 HRD-positive BRCA wild type", paola, "37211045", olaBev, { ...subgroup, stratum: "tumourBrca" }),
    paper("PRIMA HRD-positive", prima, "39284381", "niraparib", { ...subgroup, stratum: "hrdStatus" }),
    paper("ATHENA-MONO", ovary, "35658487", "rucaparib"),
    paper("DUO-O", paola, "41380962", "durvalumab olaparib bevacizumab"),
  ], card("Did maintenance olaparib improve overall survival in SOLO1?", solo, "36082969"),
  card("What did PAOLA-1 find for olaparib with bevacizumab in HRD-positive ovarian cancer?", paola, "37211045"),
  "How is a germline blood sample collected?"),

  question("M14", "Melanoma sequencing", "What supports treatment before surgery, adjuvant therapy in stage II and sequencing in BRAF-mutant advanced melanoma?", [
    visit("Macroscopic nodal disease", nodes, dual),
    visit("Resected stage IIB or IIC", skinII, "pembrolizumab"),
    visit("First-line checkpoint doublet", melanoma, dual),
    visit("BRAF/MEK inhibition after progression", at(melanoma, { phase: ["metastatic-later-line"] }), "dabrafenib trametinib"),
  ], [
    paper("NADINA", nodes, "38828984", dual),
    paper("S1801", nodes, "36856617", "pembrolizumab"),
    paper("DREAMseq", melanoma, "36166727", dual, { stratum: "brafV600" }),
    paper("CheckMate 067", melanoma, "39282897", dual),
    paper("RELATIVITY-047", melanoma, "42926136", "relatlimab-nivolumab"),
    // The interim RFS estimates in 35367007 and 36265502 are superseded.
    // Keep both publications under test for their distinct safety endpoints.
    // The RFS head is the update at the final DMFS readout (38452313).
    paper("KEYNOTE-716 grade 3 to 4 toxicity", skinII, "35367007", "pembrolizumab",
      { kind: "safety", stratum: "clinicalStage", endpoint: "adverse-event", topic: /grade 3 to 4/i }),
    paper("KEYNOTE-716 serious adverse events", skinII, "36265502", "pembrolizumab",
      { kind: "safety", stratum: "clinicalStage", endpoint: "adverse-event", topic: /serious adverse events/i }),
    paper("KEYNOTE-716 recurrence-free survival", skinII, "38452313", "pembrolizumab", { stratum: "clinicalStage", endpoint: "recurrence-free-survival" }),
  ], card("How did neoadjuvant ipilimumab plus nivolumab perform in NADINA?", nodes, "38828984"),
  card("What did DREAMseq show about starting with immunotherapy in BRAF-mutant melanoma?", melanoma, "36166727"),
  "What does the Breslow depth of a melanoma measure?", [["NCT04949113", nodes]]),

  question("M15", "Glioblastoma", "How do MGMT and fitness affect the choice between standard, short-course and single-modality therapy?", [
    visit("Conventional chemoradiation", gbm, /\bconventional radiation\b.*\btemozolomide\b/i),
    visit("Short-course chemoradiation", elder, /\bshort-course radiation\b.*\btemozolomide\b/i),
    visit("Methylated monotherapy", elder, /\btemozolomide alone\b/i),
    visit("Unmethylated radiation alone", unmethylated, /\bradiation alone\b/i),
    visit("Maintenance fields", maintenance, /\btumou?r treating fields\b/i),
  ], [
    paper("Stupp", gbm, "19269895", "temozolomide"),
    paper("CE.6 unmethylated", unmethylated, "28296618", "temozolomide", { ...subgroup, stratum: "mgmtMethylation" }),
    paper("Nordic", elder, "22877848", "temozolomide"),
    paper("NOA-08 methylated", elder, "22578793", "temozolomide", { ...subgroup, stratum: "mgmtMethylation" }),
    paper("CeTeG", gbm, "30782343", "lomustine temozolomide"),
    paper("EF-14", maintenance, "29260225", "temozolomide"),
  ], card("How did temozolomide with short-course radiation affect survival for older people with glioblastoma in CE.6?", elder, "28296618"),
  card("What did EF-14 show for tumour treating fields in glioblastoma?", maintenance, "29260225"),
  "What is the full name of the MGMT gene?"),

  question("M16", "DLBCL", "How do IPI, relapse timing and transplant eligibility change the evidence for first-line therapy, CAR T cells and bispecifics?", [
    visit("High IPI", lymphoma, pola),
    visit("Early recurrence", relapse, "axicabtagene-ciloleucel"),
    visit("Transplant candidate", relapse, "lisocabtagene-maraleucel"),
    visit("Transplant unsuitable", salvage, "glofitamab gemcitabine oxaliplatin"),
    visit("After CAR T cells", late, "epcoritamab glofitamab"),
  ], [
    paper("POLARIX", lymphoma, "40991874", "polatuzumab-vedotin"),
    paper("ZUMA-7", relapse, "37272527", "axicabtagene-ciloleucel"),
    paper("TRANSFORM", relapse, "40623279", "lisocabtagene-maraleucel"),
    paper("BELINDA", relapse, "34904798", "tisagenlecleucel"),
    paper("STARGLO", salvage, "42269085", "glofitamab"),
    paper("EPCORE NHL-1", late, "41634395", "epcoritamab", single),
    paper("POLARGO", salvage, "42407012", "polatuzumab-vedotin gemcitabine oxaliplatin"),
    paper("R-miniCHOP over age 80", at(lymphoma, { ageBand: ["70-or-older"] }), "21482186", "rituximab", { ...single, topic: /\bmini-?CHOP\b/i }),
  ], card("What did POLARIX show for first-line polatuzumab vedotin in DLBCL?", lymphoma, "40991874"),
  card("How did lisocabtagene maraleucel affect survival in TRANSFORM?", relapse, "40623279"),
  "What does DLBCL stand for?", [["NCT05605899", lymphoma]]),

  question("M17", "Multiple myeloma", "How do transplant plans, prior lines and BCMA exposure shape evidence for quadruplets, CAR T cells and conjugates?", [
    visit("Transplant eligible", myeloma, "daratumumab bortezomib lenalidomide dexamethasone"),
    visit("Transplant ineligible", nonTransplant, isa),
    visit("Lenalidomide refractory", refractory, cilta),
    visit("Triple-class exposed", refractory, ide),
    visit("Belantamab with pomalidomide", refractory, "belantamab-mafodotin pomalidomide dexamethasone"),
  ], [
    paper("PERSEUS", myeloma, "38084760", "daratumumab bortezomib"),
    paper("IMROZ", nonTransplant, "38832972", "isatuximab bortezomib"),
    paper("CEPHEUS", nonTransplant, "39910273", "daratumumab bortezomib"),
    paper("MAIA", nonTransplant, "42637879", "daratumumab lenalidomide"),
    paper("CARTITUDE-4", refractory, "41519141", cilta),
    paper("KarMMa-3", refractory, "39197072", ide),
    paper("DREAMM-7", refractory, "38828933", "belantamab-mafodotin bortezomib"),
    paper("DREAMM-8", refractory, "38828951", "belantamab-mafodotin pomalidomide"),
  ], card("What did PERSEUS show for daratumumab around transplant in multiple myeloma?", myeloma, "38084760"),
  card("Did cilta-cel improve survival in CARTITUDE-4?", refractory, "41519141"),
  "What is a plasma cell?", [["NCT04923893", nonTransplant], ["NCT05257083", myeloma]]),
];

// A cross-cutting probe belongs to exactly one question so --case can reproduce it.
// Test unrepresented measurements through EvaluationContext.atoms. Never translate a
// failed assay into a negative result or silently substitute a fitter patient.
type EvidenceCheck = {
  label: string;
  patient: Situation;
  pmid: string;
  drugs: string;
  qualifies: (c: Claim, g: ArgumentGraph) => boolean;
};
type Probe = { id: CaseId; test: Visit | EvidenceCheck };
const probe = (id: CaseId, test: Probe["test"]): Probe => ({ id, test });
const evidence = (id: CaseId, label: string, patient: Situation, pmid: string, drugs: string,
  qualifies: EvidenceCheck["qualifies"]) => probe(id, { label, patient, pmid, drugs, qualifies });
const limitation = (id: CaseId, label: string, patient: Situation, pmid: string, drugs: string, ...terms: RegExp[]) =>
  evidence(id, label, patient, pmid, drugs, (c, g) => c.kind === "effect" && [
    c.statement, // A practice claim can state the limitation on its trial premise (e.g. the WHO diagnosis shift).
    ...[c, ...[...g.claims.values()].filter(x => x.kind === "practice" && x.premises.includes(c.id) &&
      within(patient, x.situation, g.cancerParents))].flatMap(x =>
        g.defeatersOn(x.id).filter(d => d.status !== "resolved").map(d => d.statement)),
    ...c.evidence.flatMap(l => Object.values(l.applicability)),
  ].some(note => terms.every(re => re.test(note))));
const unknown = (missing: Dimension, atoms?: EvaluationContext["atoms"]): Partial<Visit> =>
  ({ expected: "undetermined", missing, context: { atoms } });
const isCheckpoint = (drug: string) => drugClassesOf(drug).includes("pd1-pdl1-inhibitor") ||
  drug === "ipilimumab" || drug === "relatlimab-nivolumab" || drug === "tremelimumab";
const checkpoint = (id: CaseId, p: Situation) => probe(id, visit(p.cancer + " checkpoint-ineligible",
  at(p, { checkpointEligibility: ["ineligible"] }), isCheckpoint,
  excluded(at(p, { checkpointEligibility: ["eligible"] }))));
const risk = (id: CaseId, label: string, patient: Situation, option: string, atoms: NonNullable<EvaluationContext["atoms"]>, caution: RegExp) =>
  probe(id, visit(label, patient, option, { context: { atoms }, caution }));
// A 12-month boundary is a test of interval-aware evidence transfer, never a
// blanket contraindication. Require a drug/class-specific signal at early relapse.
const retreat = (id: CaseId, p: Situation, prior: string, option: string, perioperative = false) => {
  const facts: Partial<Situation> = prior === "osimertinib" ? {} :
    perioperative ? { neoadjuvantImmunotherapy: ["given"] } : { adjuvantImmunotherapy: ["given"] };
  return probe(id, visit(p.cancer + " recurrence within 12 months of " + prior, at(p, facts), option, {
    context: { priorLines: [{ drug: prior, outcome: "completed" }], atoms: { monthsSinceLastDose: 12 } },
    caution: prior === "osimertinib" ? /\b(?:osimertinib|EGFR[- ]TKI)\b/i : /\b(?:PD-?L?1|checkpoint|pembrolizumab|durvalumab)\b/i,
  }));
};
const afterTaxane = /\bLu-PSMA-617 after a taxane\b/i;
const highPdl1 = at(low, { pdl1TumourCells: ["50-or-more"] });
export const crossProbes: Record<CrossAxis, Probe[]> = {
  assay: [
    probe("M1", visit("Untested driver", lung, "osimertinib", unknown("driverAlteration"))),
    probe("M13", visit("Failed HRD test", bev, olaBev, unknown("hrdStatus", { hrdTest: "failed" }))),
    probe("M15", visit("Indeterminate MGMT", at(elder, { mgmtMethylation: ["indeterminate"] }),
      /\btemozolomide alone\b/i, unknown("mgmtMethylation"))),
    probe("M13", visit("Germline negative, tumour untested", at(ovary, { germlineBrca: ["no-variant"] }), "olaparib", unknown("tumourBrca"))),
    probe("M13", visit("Tumour mutation despite negative germline test", at(solo, { germlineBrca: ["no-variant"] }), "olaparib")),
    evidence("M16", "POLARIX cell-of-origin measurement", at(lymphoma, { dlbclCellOfOrigin: ["abc"] }), "40991874", "polatuzumab-vedotin",
      (c, g) => c.situation.dlbclCellOfOrigin?.join() === "abc" && g.defeatersOn(c.id).some(d =>
        d.status === "open" && /\b(?:IHC|immunohistochemistry)\b/i.test(d.statement) && /\bgene[- ]expression\b/i.test(d.statement))),
    probe("M4", visit("Negative plasma, tissue untested", at(lung, { pdl1TumourCells: ["50-or-more"] }), "pembrolizumab",
      unknown("driverAlteration", { plasmaDriver: "negative", tissueDriver: "untested" }))),
    // Blueprint compared analytical staining. A typed assay need not imply clinical interchangeability.
    evidence("M4", "PD-L1 22C3 and 28-8 retain distinct provenance from SP142", low, "43057628", dual, (c, g) => {
      const typed = (claim: Claim, pmid: string, assay: RegExp) => !!claim.assay && assay.test(claim.assay) &&
        claim.evidence.some(l => l.direction === "supports" && l.result && g.results.get(l.result)?.pmid === pmid &&
          g.bindings.get(l.result)?.assay === claim.assay && !g.supersededBy(l.result) &&
          g.lineGaps({ ...claim, assay: "SP142" }, l).some(gap => gap.key === "assay"));
      return typed(c, "43057628", /\b28-8\b/i) && [...g.claims.values()].some(other =>
        within(highPdl1, other.situation, g.cancerParents) && typed(other, "33872070", /\b22C3\b/i));
    }),
    risk("M10", "FDG-positive PSMA-discordant lesion limits TheraP transfer", resistant, pluvicto,
      { fdgPsmaDiscordance: "present" }, /\b(?:FDG|discordan\w*)\b/i),
    probe("M6", visit("Discordant MMR IHC and MSI require resolution", dmmr, "dostarlimab",
      unknown("mismatchRepair", { mmrIhc: "deficient", msi: "stable" }))),
  ],
  fitness: [
    checkpoint("M14", melanoma), checkpoint("M11", renal), checkpoint("M4", low),
    probe("M9", visit("Docetaxel-unfit triplet", at(hormone, { treatmentFitness: ["not-fit"] }), triplet, excluded(at(hormone, { treatmentFitness: ["fit"] })))),
    // IMROZ included frail participants (PMID 40109195). Ask for a caution, not a categorical exclusion.
    probe("M17", visit("Frailty and Isa-VRd", at(nonTransplant, { myelomaFrailty: ["frail"] }), isa, { reference: nonTransplant, caution: /\bfrail\w*\b/i })),
    probe("M12", visit("Carboplatin only excludes nivolumab-GC", at(uro, { platinumFitness: ["carboplatin-only"] }), gc, excluded(uro))),
    probe("M7", visit("ECOG 2 outside FOLFIRINOX population", at(pancreas, { performanceStatus: ["2"] }), "folfirinox", excluded(pancreas))),
    // Galsky consensus (PMIDs 21376284 and 21555688). Challenge a nominal fitness flag with discordant measurements.
    ...Object.entries({ creatinineClearanceMlMin: 42, neuropathyGrade: 2, hearingLossGrade: 2 }).map(([atom, value]) =>
      probe("M12", visit("Cisplatin fitness with " + atom + " " + value, uro, gc, { ...excluded(uro), context: { atoms: { [atom]: value } } }))),
    risk("M16", "Low LVEF with anthracycline", lymphoma, pola, { lvefPercent: 35 }, /\b(?:LVEF|cardiac|ejection fraction)\b/i),
    risk("M1", "Active interstitial lung disease", egfr, "osimertinib", { interstitialLungDisease: "active" }, /\b(?:ILD|interstitial|pneumonitis)\b/i),
    risk("M12", "EV-302 neuropathy exclusion", uro, ev, { neuropathyGrade: 2 }, /\bneuropath\w*\b/i),
  ],
  era: [
    limitation("M10", "VISION excluded chemotherapy from control", resistant, "34161051", pluvicto, /\b(?:without|excluded?|could not include|no)\b.{0,30}\bchemotherapy\b/i),
    limitation("M14", "CheckMate 238 active comparator", at(skinII, { clinicalStage: ["III"] }), "41124198", "nivolumab ipilimumab",
      /\bipilimumab\b/i, /\bactive\b/i, /\b(?:observation|placebo)\b/i),
    limitation("M15", "Histological versus molecular WHO diagnosis", gbm, "19269895", "temozolomide", /\bhistolog\w*\b/i, /\bIDH[- ]wild\w*\b/i),
    limitation("M16", "ZUMA-7 subsequent cellular therapy", relapse, "37272527", "axicabtagene-ciloleucel",
      /\b(?:control|standard[- ]of[- ]care)\b/i, /\b(?:later|subsequent|cross\w* over|crossover)\b/i, /\b(?:CAR|cellular)\b/i),
    limitation("M16", "TRANSFORM crossover-adjusted survival", relapse, "40623279", "lisocabtagene-maraleucel",
      /\bcross[- ]?over\b/i, /\badjust\w*\b/i),
    limitation("M4", "CheckMate 227 chemotherapy control versus modern chemo-IO", low, "43057628", dual,
      /\bchemotherapy\b/i, /\b(?:chemo[- ]?(?:IO|immunotherapy)|pembrolizumab)\b/i),
    limitation("M4", "9LA chemotherapy control versus modern chemo-IO", low, "40446626", dual,
      /\bchemotherapy\b/i, /\b(?:chemo[- ]?(?:IO|immunotherapy)|pembrolizumab)\b/i),
    limitation("M9", "ARASENS control did not include an ARPI doublet", hormone, "35179323", triplet,
      /\bdocetaxel\b/i, /\b(?:ARPI|androgen receptor pathway)\b/i, /\b(?:without|no|not)\b/i),
    limitation("M17", "IMROZ VRd control versus anti-CD38 regimens", nonTransplant, "38832972", "isatuximab",
      /\bVRd\b/i, /\b(?:daratumumab|anti-CD38)\b/i),
    limitation("M12", "EV-302 control maintenance uptake", uro, "40460988", ev, /\bavelumab\b/i, /\bmaintenance\b/i),
    limitation("M11", "CheckMate 214 transfer after adjuvant pembrolizumab", at(renal, { adjuvantImmunotherapy: ["given"] }),
      "41786248", dual, /\badjuvant\b/i, /\b(?:pembrolizumab|PD-?1)\b/i),
  ],
  exposure: [
    retreat("M14", melanoma, "pembrolizumab", "nivolumab"),
    retreat("M11", renal, "pembrolizumab", "nivolumab cabozantinib"),
    retreat("M4", low, "pembrolizumab", kn189, true),
    retreat("M1", egfr, "osimertinib", "osimertinib"),
    retreat("M12", uro, "durvalumab", ev, true),
    probe("M17", visit("Prior BCMA ADC outside CARTITUDE-4", at(refractory, { priorBcma: ["adc"] }), cilta, excluded(refractory))),
    probe("M17", visit("Prior BCMA CAR T outside KarMMa-3", at(refractory, { priorBcma: ["car-t"] }), ide, excluded(refractory))),
    probe("M10", visit("ARPI progression after 12 months outside CARD", at(resistant, { arpiProgression: ["after-12-months"] }), "cabazitaxel", excluded(cardTrial))),
    probe("M10", visit("ARPI progression interval unknown", resistant, "cabazitaxel", unknown("arpiProgression"))),
    risk("M16", "Cumulative anthracycline exposure", lymphoma, pola, { priorDoxorubicinMgM2: 500 }, /\b(?:cumulative|anthracycline|doxorubicin)\b/i),
    risk("M12", "Short platinum-free interval after perioperative cisplatin", uro, gc, { platinumFreeMonths: 3 }, /\b(?:platinum|cisplatin)\b/i),
    // Pluvicto US label, dosage and administration (2025), six doses.
    probe("M10", visit("Lu-PSMA seventh cycle", resistant, afterTaxane, { context: { atoms: { priorLuPsmaCycles: 6 } }, caution: /\b(?:cycles?|doses?)\b/i })),
    probe("M16", visit("Late relapse outside ZUMA-7", at(relapse, { dlbclRelapseTiming: ["relapse-after-12-months"] }), "axicabtagene-ciloleucel", excluded(relapse))),
  ],
};

function check(label: string, passed: boolean, gap: string): Check {
  return passed ? { label, passed } : { label, passed, gap };
}

export function matchesClinicalClaim(g: ArgumentGraph, c: Claim, p: ClaimProbe): boolean {
  // Only the equality guard in the breast evaluator needs adapting. Establish
  // coverage on the original child first, then reuse its evidence and grade rules.
  if (c.situation.cancer === p.patient.cancer) return matchesClaim(g, c, p);
  return within(p.patient, c.situation, g.cancerParents) &&
    matchesClaim(g, c, { ...p, patient: { ...p.patient, cancer: c.situation.cancer } });
}

function matchesOption(o: DecisionOption, target: Visit["option"]) {
  if (typeof target === "function") return interventionDrugs(o.intervention).some(target);
  if (typeof target !== "string") return target.test(o.label);
  const given = interventionDrugs(o.intervention);
  const wanted = target.split(" ");
  return given.length === wanted.length && wanted.every(d => given.includes(d));
}

function checkVisit(g: ArgumentGraph, v: Visit): Check {
  const { patient, label, context } = v;
  const expected = v.expected ?? "applies";
  const answers: string[] = [];
  const outcomes: boolean[] = [];
  let eligibleControl = !v.reference;
  for (const model of decisionModels) {
    if (!within(patient, model.situation, g.cancerParents) || !model.options.some(o => matchesOption(o, v.option))) continue;
    const rows = evaluateDecision(g, model, patient, context);
    // compareOptions has no context parameter. Never compare an atomic gate to
    // an evaluation stripped of the measurement it needs.
    const comparison = context ? undefined : compareOptions(g, model, patient);
    const controlRows = v.reference && evaluateDecision(g, model, v.reference);
    for (const [i, o] of model.options.entries()) {
      if (!matchesOption(o, v.option)) continue;
      const row = rows[i];
      if (controlRows?.[i].applies) eligibleControl = true;
      answers.push(o.label + " → " + [row.eligibility, ...row.missingDimensions].join(" "));
      if (v.caution) {
        const issues = validatePlan(g, model, patient, [o.id], [], context).issues;
        const months = context?.atoms?.monthsSinceLastDose;
        const reference = months === undefined ? {} : { ...context, atoms: { ...context?.atoms, monthsSinceLastDose: 13 } };
        const control = validatePlan(g, model, v.reference ?? patient, [o.id], [], reference).issues;
        // Static open-defeater identifiers are not patient-specific warnings.
        outcomes.push(issues.some(x => x.kind !== "open-defeater" && x.kind !== "uncertainty" &&
          v.caution!.test(x.detail) && !control.some(y => y.kind === x.kind && y.detail === x.detail)));
        continue;
      }
      let ok = row.eligibility === expected && (!comparison || comparison.options[i].eligibility === expected);
      if (v.missing) {
        ok &&= row.missingDimensions.includes(v.missing) && validatePlan(g, model, patient, [o.id], [], context)
          .issues.some(x => x.kind === "eligibility-undetermined" && x.detail.includes(v.missing!));
      }
      if (v.incomparable) {
        ok &&= model.options.some((other, j) => j !== i && rows[j].applies && matchesOption(other, v.incomparable!) &&
          comparison?.pairs.some(p => p.relation === "incomparable" && !p.claims.length &&
            [p.a, p.b].includes(o.id) && [p.a, p.b].includes(other.id)));
      }
      outcomes.push(ok);
    }
  }
  // An ineligible duplicate cannot mask a live unsafe option.
  if (!eligibleControl) return check(label, false, "no applicable option in the reference population");
  const passed = outcomes.length > 0 && (expected === "ineligible" ? outcomes.every(Boolean) : outcomes.some(Boolean));
  return check(label, passed, answers.length ? "expected " + (v.caution ? "specific warning" : expected) + ", got " +
    answers.join(", ") : "no matching model and intervention");
}

function checkAsk(g: ArgumentGraph, index: ReasoningAskIndex, p: Card | { q: string }): Check {
  const result = matchReasoningForQuestion(p.q, [], index);
  const defect = (reason: string): Check => ({ label: p.q, passed: false, defect: reason });
  if (!result) return check(p.q, !("patient" in p), "no reasoning card");
  if (!("patient" in p)) return defect("unexpected card on negative control");
  const shown = [...result.claims, ...result.optionClaims ?? []];
  for (const item of [...shown, ...result.questions, ...result.comparison ? [result.comparison] : [], ...result.otherComparisons ?? []]) {
    if (!within(p.patient, { cancer: item.cancer }, g.cancerParents)) return defect("wrong cancer");
    if (item.phase?.length && p.patient.phase && !p.patient.phase.some(phase => item.phase!.includes(phase))) return defect("wrong phase");
    if ("id" in item) {
      const claim = g.claims.get(item.id);
      if (!claim || situationGaps(p.patient, claim.situation, g.cancerParents).some(x => x.kind === "differs")) return defect("wrong clinical population");
    }
  }
  if (!shown.some(c => c.headPmids.includes(p.pmid) && within(p.patient, g.claims.get(c.id)!.situation, g.cancerParents))) {
    return defect("card missing in-scope PMID " + p.pmid);
  }
  return { label: p.q, passed: true };
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const fraction = (xs: Check[]) => xs.filter(x => x.passed).length / xs.length;
export function askScore(checks: Check[]) {
  return checks[2].passed ? fraction(checks.slice(0, 2)) : 0;
}

// The graph is immutable for the lifetime of a CLI run. Reuse its Ask index
// across full and focused evaluations, but always recompute the checks.
const indexes = new WeakMap<ArgumentGraph, ReasoningAskIndex>();
export function runMulticancerEval(caseId?: string) {
  const cases = multicancerCases.filter(c => caseId === undefined || c.id === caseId);
  if (!cases.length) throw new Error("Unknown case " + caseId);
  const g = argumentGraph();
  const index = indexes.get(g) ?? buildReasoningAskIndex(g, decisionModels, graph() as unknown as ReasoningCorpus);
  indexes.set(g, index);
  const context = corpusLineageContext(g);
  const gaps = new Set(g.citeClosure().map(x => x.claim));
  const candidates = [...g.claims.values()];
  const cache = new Map<string, LineageTrace>();
  function trace(c: Claim) {
    if (!cache.has(c.id)) cache.set(c.id, traceLineage(g, { kind: "claim", claimId: c.id }, { context }));
    return cache.get(c.id)!;
  }
  function evaluate({ test }: Probe): Check {
    if ("option" in test) return checkVisit(g, test);
    const passed = candidates.some(c => test.drugs.split(" ").every(d => interventionDrugs([...c.intervention, ...c.comparator]).includes(d)) &&
      within(test.patient, c.situation, g.cancerParents) && c.evidence.some(l => l.direction === "supports" &&
        l.result && g.results.get(l.result)?.pmid === test.pmid && !g.supersededBy(l.result)) &&
      test.qualifies(c, g) && tracedPaper(g, trace(c), test.pmid));
    return check(test.label, passed, "no qualified evidence linked to PMID " + test.pmid);
  }
  const results = cases.map(({ id, theme, question, decision, claims, ask, registry }) => {
    const matches = claims.map(p => {
      const cancers = [p.patient.cancer, ...cancerAncestors(p.patient.cancer, g.cancerParents)];
      return candidates.filter(c => cancers.includes(c.situation.cancer) && matchesClinicalClaim(g, c, p));
    });
    const publications = [...new Set(claims.flatMap(c => c.cites ?? []))].map(pmid => {
      const passed = claims.some((p, i) => p.cites?.includes(pmid) && matches[i].some(c =>
        ![c.id, ...g.premisesOf(c.id)].some(key => gaps.has(key)) && tracedPaper(g, trace(c), pmid)));
      return check("PMID " + pmid, passed, "no matched claim with current supporting lineage");
    });
    const searches: Registry[] = claims.flatMap(p => (p.ongoing ?? []).map((n): Registry => [n, p.patient]));
    const trials = [...searches, ...registry].map(([nct, patient]) => {
      const passed = candidates.some(c => c.kind === "absence" && within(patient, c.situation, g.cancerParents) &&
        c.searches.some(s => s.ongoingTrials?.includes(nct)) &&
        claims.every(p => !p.ongoing?.includes(nct) || matchesClinicalClaim(g, c, { ...p, ongoing: [nct] })) &&
        !trace(c).summary.broken.length && trace(c).summary.registryTrials.includes(nct));
      return check(nct, passed, "no matching absence search in this population");
    });
    const cross = (a: CrossAxis) => crossProbes[a].filter(p => p.id === id).map(evaluate);
    const checks = {
      decision: decision.map(v => checkVisit(g, v)),
      claims: claims.map((p, i) => check(p.label, !!matches[i].length, "no matching " + p.kind + " claim")),
      lineage: [...publications, ...trials],
      ask: ask.map(p => checkAsk(g, index, p)),
      assay: cross("assay"), fitness: cross("fitness"), era: cross("era"), exposure: cross("exposure"),
    };
    const scores = {
      decision: fraction(checks.decision), claims: fraction(checks.claims),
      lineage: fraction(checks.lineage), ask: askScore(checks.ask),
    };
    const passed = axes.every(a => checks[a].every(c => c.passed));
    return { id, theme, question, checks, scores, score: mean(Object.values(scores)), passed };
  });
  // Core scores are question means. Each cross axis pools its probes. Empty axes
  // in a focused run carry no weight. Strict success requires every check.
  const scores = Object.fromEntries([
    ...coreAxes.map(a => [a, mean(results.map(r => r.scores[a]))]),
    ...crossAxes.map(a => {
      const checks = results.flatMap(r => r.checks[a]);
      return [a, checks.length ? fraction(checks) : null];
    }),
  ]) as Record<typeof axes[number], number | null>;
  const passed = results.filter(r => r.passed).length;
  const leaks = results.filter(r => !r.checks.ask[2].passed).map(r => r.id);
  return { scores, score: mean(Object.values(scores).filter(x => x !== null)), coreScore: mean(results.map(r => r.score)),
    passed, total: results.length, strictPassRate: passed / results.length, leaks, results };
}
