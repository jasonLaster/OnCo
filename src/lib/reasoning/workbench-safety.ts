import { labelSpecificSafetyAlerts, type LabelSpecificGateId } from "@/lib/reasoning/label-specific-safety";
import {
  BLEOMYCIN_BASIS, BLEOMYCIN_REVIEW, BLEOMYCIN_REVIEW_UNITS, CHECKPOINT_BASIS, CHECKPOINT_HOLD, checkpointReviewDetail, firstAtomTrigger,
  ANTHRACYCLINE_CUMULATIVE_ATOMS, CYP_CONFLICT_REVIEW, cypConflictValues, GENOTYPE_REVIEWS, RECHALLENGE_RULES, type RechallengeRule, backboneSeverity, homozygous28, isPenileTip,
  measuredHepaticBand, readsMeasuredHepaticBand, withoutRepeatedHepatic,
} from "@/lib/reasoning/safety-rules-compiled";
import { FITNESS_GATES, HEPATIC_FITNESS_GATES, REGIMEN_COMPONENTS as REGIMEN_COMPONENTS_LITE, systemic, topicalDrugs } from "@/lib/reasoning/safety-fitness";
import { labelRenalGates, organScreenLite, type OrganGate } from "./workbench-safety-organ";
import { ddiWarnings, STATED_CYP3A4_LITE, type DdiGate } from "./workbench-safety-ddi";
import { evaluateEligibilityLite, unreadDimensionsLite, withoutIndeterminateLite } from "@/lib/reasoning/eligibility";
import type { Situation } from "@/lib/reasoning/situation";

/**
 * PATIENT-SAFETY FACTS ON THE /reasoning/ PROFILE FILTER, FOR THE BROWSER.
 *
 * The tumour board (src/lib/reasoning/tumor-board.ts) reads facts about a patient that no trial population in the graph
 * is written on (kidney and heart function, nerve damage and lung inflammation before treatment, whether a checkpoint
 * inhibitor is possible) and checks them against each option's drugs with the safety gates of
 * src/lib/reasoning/patient-safety.ts. That module reaches the engine and the schema, so it cannot ship to the browser.
 * This file mirrors the drug gates the profile filter offers: the dimensions and their values, the
 * drug lists, the regimen expansions and the severities. ReasoningWorkbenchSafety.test.ts compares the original gates
 * with `contraindicationAlertsFor` and checks the expanded regimens against the pregnancy label lists. It also mirrors
 * the radiotherapy-in-pregnancy gate (reproductive-safety.ts `radiotherapyPregnancyAlerts`, Wave 21C), which reads the
 * option's radiotherapy rather than its drugs. Facts can also be supplied without a profile toggle. The shared
 * fitness and stated CYP3A4 gates screen those inputs, and the organ screen covers vorasidenib. Wave 22D: the HEPZATO KIT gates read an option's procedure
 * (`procedure:percutaneous-hepatic-perfusion`) beside its melphalan, so the gates here receive the intervention keys
 * too. Wave 26A mirrors the rest of the screens a fact can set without a toggle (`SCREEN_GATES_LITE`): the HEPZATO KIT's
 * liver, varices and brain-metastasis gates, the anti-VEGF varices hold, DPYD (systemic and, on the Efudex label, topical
 * fluorouracil), UGT1A1 for SN-38, and the stated QTc band; and the measured QTc and platinum-free interval atoms
 * (`measuredAlertsLite`). The engine has nothing on these screens that the browser lacks.
 *
 * In-plan CYP3A4, stated interaction and organ/blood-count warnings use ReasoningWorkbenchSafetyDdi and
 * ReasoningWorkbenchSafetyOrgan. None of these mirrors imports the corpus (src/lib/client-bundle.test.ts).
 */

export type SafetySeverityLite = "contraindicated" | "hold" | "warning";
export type SafetyGateLiteId =
  | LabelSpecificGateId | RechallengeRule["gate"] | "checkpoint-rechallenge" | "bleomycin-cumulative"
  | OrganGate
  | typeof GENOTYPE_REVIEWS[number]["gate"] | "comedication-conflict"
  | DdiGate
  | typeof FITNESS_GATES[number]["id"] | "hepatic-function" | "drug-interaction-cyp3a4"
  | "checkpoint-ineligible" | "cisplatin-renal" | "capecitabine-renal" | "pemetrexed-renal" | "cardiac-lvef" | "neuropathy" | "ild-deruxtecan"
  | "bleomycin-renal" | "ifosfamide-renal" | "mitomycin-renal"
  | "ild-checkpoint" | "ild-labelled" | "cardiac-lvef-labelled"
  | "pregnancy-contraindicated" | "pregnancy-fetal-harm" | "pregnancy-label-no-statement" | "pregnancy-label-unchecked"
  | "cyp2d6-tamoxifen" | "bleeding-anticoagulation" | "bleeding-high-risk" | "pregnancy-radiotherapy"
  // Wave 22D.
  | "hepatic-perfusion-cardiac" | "hepatic-perfusion-anticoagulation" | "hepatic-perfusion-bleeding" | "bleeding-anticoagulation-prophylactic"
  // Wave 26A.
  | "hepatic-perfusion-liver" | "hepatic-perfusion-varices" | "hepatic-perfusion-cns" | "varices-bleeding"
  | "dpyd-deficiency" | "ugt1a1-homozygous" | "qt-prolongation" | "platinum-free-interval"
  // Clinical-safety sweep (December 2026): methotrexate's renal label, hepatitis B and transplant or autoimmune history,
  // a preoperative option for unresectable disease, the assay gates, and the cumulative-dose atoms.
  | "methotrexate-renal" | "hbv-reactivation" | "transplant-autoimmune" | "preoperative-unresectable" | "pdl1-assay" | "plasma-ctdna-negative"
  | "anthracycline-cumulative" | "anthracycline-after-mediastinal-radiotherapy" | "cisplatin-cumulative";

export { REGIMEN_COMPONENTS_LITE, ANTHRACYCLINE_CUMULATIVE_ATOMS, backboneSeverity, isPenileTip };

/** intervention.ts `STRATEGY_COMPONENTS`: the drugs a strategy that names them gives, by its id. */
export const STRATEGY_COMPONENTS_LITE: { readonly [strategy: string]: readonly string[] } = {
  "physician-choice-cabozantinib-or-vandetanib": ["cabozantinib", "vandetanib"],
  "pet-guided-brecadd": ["brentuximab-vedotin", "etoposide", "cyclophosphamide", "doxorubicin", "dacarbazine", "dexamethasone"],
  "pet-guided-escalated-beacopp": ["bleomycin", "etoposide", "doxorubicin", "cyclophosphamide", "vincristine", "procarbazine", "prednisone"],
  "switch-to-escalated-beacopp": ["bleomycin", "etoposide", "doxorubicin", "cyclophosphamide", "vincristine", "procarbazine", "prednisone"],
  "two-cycles-abvd": ["doxorubicin", "bleomycin", "vinblastine", "dacarbazine"],
  "four-cycles-abvd": ["doxorubicin", "bleomycin", "vinblastine", "dacarbazine"],
};

/**
 * The bases the engine and this mirror share, written once here and imported by patient-safety.ts so that they cannot
 * drift (December 2026). Each quotation is the US label's, read on DailyMed on 2026-12-12.
 */
export const CARDIAC_LVEF_BASIS = "Anthracyclines and HER2-directed drugs can reduce the left ventricular ejection fraction. With the fraction already reduced, they are not started without a cardiac review. The liposomal anthracyclines and the anthracenedione mitoxantrone carry the same warning on their US labels (DailyMed, read 2026-12-12). The doxorubicin hydrochloride liposome injection label says: \"Assess left ventricular cardiac function prior to initiation of doxorubicin hydrochloride liposome injection and during and after treatment\" (boxed warning; setid cf25a018-e795-49e4-8533-a581f8366dd9). The mitoxantrone label says: \"All patients should have baseline quantitative evaluation of left ventricular ejection fraction (LVEF) using appropriate methodology (ex. Echocardiogram, multi-gated radionuclide angiography (MUGA), MRI, etc.).\" (setid 1634528a-30c5-4309-acc8-4c0293ae14ae). The label of Vyxeos, liposomal daunorubicin with cytarabine, says: \"VYXEOS treatment is not recommended in patients with LVEF that is less than normal.\" (5.3; setid 7ea701ce-e7d3-4349-a9c2-642a501d45c8). No current US label of DaunoXome, the liposomal daunorubicin given on its own for Kaposi sarcoma, was found on DailyMed; the Vyxeos label is read for its daunorubicin.";
/** The labelled pneumonitis gate's basis: the drugs of `DRUG_LISTS_LITE.ildLabelled`. */
export const ILD_LABELLED_BASIS = "Interstitial lung disease or pneumonitis is a labelled warning of EGFR tyrosine kinase inhibitors, the CDK4/6 inhibitors, alpelisib, gemcitabine, bleomycin, everolimus, methotrexate, carmustine and busulfan, sometimes fatal. Their US labels say so (DailyMed, read 2026-12-12). \"Non-infectious pneumonitis is a class effect of rapamycin derivatives.\" (Afinitor, everolimus, 5.1). \"Methotrexate-induced pulmonary toxicity including acute or chronic interstitial pneumonitis and irreversible or fatal cases can occur at all dose levels.\" (Methotrexate Injection, 5.10). \"Carmustine for Injection causes dose-related pulmonary toxicity.\" and \"Delayed pulmonary toxicity can occur years after treatment, and can result in death\" (Carmustine for Injection, boxed warning). \"Bronchopulmonary dysplasia with pulmonary fibrosis is a rare but serious complication following chronic busulfan therapy.\" (Busulfex, busulfan, 5.6). The labels of trastuzumab, trastuzumab emtansine, alectinib, lorlatinib, olaparib, sotorasib, trametinib, selpercatinib, enfortumab vedotin, mirvetuximab, amivantamab, pazopanib and nab-paclitaxel withhold or stop treatment for pneumonitis that develops on it (DailyMed, read 2026-12-24). \"Permanently discontinue KADCYLA in patients diagnosed with interstitial lung disease or pneumonitis.\" (Kadcyla, trastuzumab emtansine). Those are instructions during treatment, not contraindications before it. A history of ILD or pneumonitis needs a pulmonary review and a plan for monitoring before one is started.";
/** Methotrexate's renal gate: the label's clearance below 90 mL/min, and its warning of acute renal failure. */
export const METHOTREXATE_RENAL_BASIS = "The US methotrexate injection label (DailyMed, setid a63364d5-4dfa-49d7-8a5e-c8959ae1d37a, read 2026-12-12) says: \"Methotrexate elimination is reduced in patients with renal impairment [creatinine clearance (CLcr) less than 90 mL/min, calculated using Cockcroft-Gault]\" (8.6). It says: \"Patients with renal impairment are at increased risk for methotrexate adverse reactions\" and \"Consider reducing the dose or discontinuing Methotrexate Injection in patients with renal impairment as appropriate.\" (8.6). It warns: \"Methotrexate can cause renal toxicity including irreversible acute renal failure.\" (5.6). Below 30 mL/min methotrexate is not started until a renal and oncology review. Below 90 mL/min the dose, hydration and monitoring are reviewed with the clearance before starting.";
export const ANTHRACYCLINE_CUMULATIVE_BASIS = "Anthracycline cardiomyopathy rises with the lifetime cumulative dose. A further course is not started at a cumulative doxorubicin-equivalent dose of 400 mg/m² or more without a cardiac review. The labels count the whole class together (DailyMed, read 2026-12-12). \"The risk of cardiomyopathy was 11% when the cumulative anthracycline dose was between 450 mg/m² to 550 mg/m².\" (doxorubicin hydrochloride liposome injection, boxed warning). \"Include prior use of other anthracyclines or anthracenediones in calculations of cumulative dose.\" (the same label, 5.1). \"The risk of cardiomyopathy is proportional to the cumulative exposure with incidence rates from 0.9% at a cumulative dose of 550 mg/m², 1.6% at 700 mg/m², and 3.3% at 900 mg/m².\" (Ellence, epirubicin). So a further anthracycline, liposomal anthracycline or mitoxantrone is held for a cardiac review once 400 mg/m² of doxorubicin, 900 mg/m² of epirubicin or 450 mg/m² of liposomal doxorubicin has been given. The board converts no dose of one drug into another's.";
/** patient-safety.ts `measuredDrugFindings`: the cumulative cisplatin dose that prompts a review, and its basis. */
export const CISPLATIN_CUMULATIVE_REVIEW_MG_M2 = 300;
export const CISPLATIN_CUMULATIVE_BASIS = "Sensory neuropathy often becomes evident after at least 300 mg/m² of cisplatin and can occur earlier (Albers and colleagues, Cochrane review, https://pmc.ncbi.nlm.nih.gov/articles/PMC10891440/). This dose prompts review. The US label describes worsening nerve and kidney toxicity with repeated courses and cumulative hearing toxicity (sections 5.1, 5.2 and 5.6, https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=508496cb-3441-46b3-a4fe-e0d440e6adc6).";

/**
 * The cumulative anthracycline atoms an option's class drugs cross (patient-safety.ts `anthracyclineCumulative`): each
 * atom at or above its hold, with the dose given. Shared by the engine and this mirror.
 */
export function anthracyclineCumulativeLite(atoms: SafetyAtomsLite | undefined) {
  return ANTHRACYCLINE_CUMULATIVE_ATOMS.flatMap((a) => {
    const value = numLite(atoms, a.atom);
    return value !== undefined && value >= a.holdAtMgM2 ? [{ ...a, value }] : [];
  });
}

/** patient-safety.ts `CHECKPOINT_INHIBITORS`, `ANTHRACYCLINES`, `HER2_DIRECTED`, `LVEF_LABELLED`, `NEUROTOXIC`, `ILD_HIGH_RISK_ADCS`, `ILD_LABELLED`. */
export const DRUG_LISTS_LITE = {
  checkpoint: ["pembrolizumab", "nivolumab", "atezolizumab", "durvalumab", "avelumab", "cemiplimab", "dostarlimab", "ipilimumab", "tremelimumab", "relatlimab", "tislelizumab", "sugemalimab", "retifanlimab", "camrelizumab", "toripalimab", "sintilimab",
    "sasanlimab", "cosibelimab", "ivonescimab", "cadonilimab", "penpulimab", "zimberelimab", "serplulimab", "envafolimab", "adebrelimab", "socazolimab", "balstilimab"],
  /** The anthracyclines, their liposomal forms and the anthracenedione mitoxantrone, which the labels count together. */
  anthracyclines: ["doxorubicin", "epirubicin", "daunorubicin", "idarubicin", "pegylated-liposomal-doxorubicin", "liposomal-daunorubicin", "mitoxantrone"],
  her2Directed: ["trastuzumab", "pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan", "zanidatamab"],
  lvefLabelled: ["trametinib", "ripretinib", "ponatinib"],
  neurotoxic: ["oxaliplatin", "paclitaxel", "nab-paclitaxel", "docetaxel", "cabazitaxel", "enfortumab-vedotin", "bortezomib", "cisplatin", "vincristine", "brentuximab-vedotin", "polatuzumab-vedotin"],
  ildAdcs: ["trastuzumab-deruxtecan", "datopotamab-deruxtecan"],
  ildLabelled: [
    "osimertinib", "gefitinib", "erlotinib", "afatinib", "lazertinib", "palbociclib", "ribociclib", "abemaciclib", "alpelisib", "gemcitabine", "bleomycin",
    "everolimus", "methotrexate", "carmustine", "busulfan",
    "trastuzumab", "trastuzumab-emtansine", "alectinib", "lorlatinib", "olaparib",
    "sotorasib", "trametinib", "selpercatinib", "enfortumab-vedotin", "mirvetuximab-soravtansine", "amivantamab", "pazopanib", "nab-paclitaxel",
  ],
  // Label ids only. The test checks the lists against reproductive-safety.ts without bundling label text.
  pregnancyContraindicated: [
    "bexarotene", "radioiodine",
    "lenalidomide", "pomalidomide", "thalidomide", "letrozole", "fluorouracil-topical",
  ],
  fetalHarm: [
    "bexarotene", "methotrexate", "radioiodine", "lutetium-dotatate",
    "cyclophosphamide", "doxorubicin", "vincristine", "epirubicin", "docetaxel", "paclitaxel", "nab-paclitaxel",
    "carboplatin", "cisplatin", "oxaliplatin", "capecitabine", "fluorouracil", "gemcitabine", "irinotecan", "etoposide",
    "cytarabine", "temozolomide", "lomustine", "daunorubicin", "idarubicin", "cabazitaxel", "bleomycin", "ifosfamide", "vinblastine",
    "bendamustine", "fludarabine", "azacitidine", "trifluridine-tipiracil", "lurbinectedin", "topotecan",
    "liposomal-irinotecan", "cpx-351", "lenalidomide", "pomalidomide", "thalidomide", "olaparib", "niraparib",
    "rucaparib", "talazoparib", "tamoxifen", "letrozole", "anastrozole", "exemestane", "fulvestrant", "elacestrant",
    "palbociclib", "ribociclib", "abemaciclib", "osimertinib", "alectinib", "lorlatinib", "crizotinib", "lenvatinib",
    "sunitinib", "cabozantinib", "axitinib", "sorafenib", "gefitinib", "selpercatinib", "dabrafenib", "trametinib",
    "encorafenib", "ibrutinib", "acalabrutinib", "zanubrutinib", "venetoclax", "quizartinib", "gilteritinib",
    "midostaurin", "capivasertib", "alpelisib", "neratinib", "tucatinib", "ivosidenib", "everolimus", "fruquintinib",
    "regorafenib", "trastuzumab-deruxtecan", "trastuzumab-emtansine", "sacituzumab-govitecan", "datopotamab-deruxtecan",
    "trastuzumab", "pertuzumab", "bevacizumab", "enfortumab-vedotin", "polatuzumab-vedotin", "brentuximab-vedotin",
    "mirvetuximab-soravtansine", "pembrolizumab", "nivolumab", "ipilimumab", "atezolizumab", "durvalumab", "rituximab",
    "daratumumab", "imatinib", "avapritinib", "ponatinib", "hydroxyurea", "ropeginterferon-alfa-2b", "ripretinib",
    "procarbazine", "fluorouracil-topical", "dasatinib", "nilotinib", "bosutinib", "asciminib", "toripalimab",
    "tislelizumab", "retifanlimab", "vorasidenib", "busulfan", "melphalan", "dactinomycin", "tebentafusp",
  ],
  noFetalHarmStatement: [
    "fedratinib", "momelotinib", "pacritinib", "ruxolitinib", "mitomycin", "methyl-aminolevulinate",
  ],
  /** reproductive-safety.ts `NON_DRUG_IDS`: devices, which have no drug label for the pregnancy gates to read. */
  nonDrug: ["optune"],
  bleeding: ["ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib", "pacritinib"],
  /** patient-safety.ts `BLEEDING_HIGH_RISK_LABELLED`: the bleeding-risk gate's drugs (Wave 21C). */
  bleedingHighRisk: [
    "ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib", "pacritinib", "bevacizumab", "ramucirumab", "cabozantinib", "regorafenib",
    "lenvatinib", "sunitinib", "axitinib", "pazopanib", "vandetanib", "fruquintinib", "ponatinib", "dasatinib", "trastuzumab-emtansine", "avapritinib",
  ],
  /** patient-safety.ts `BTK_INHIBITORS`: the prophylactic anticoagulation gate's drugs (Wave 22D). */
  btk: ["ibrutinib", "acalabrutinib", "zanubrutinib", "pirtobrutinib"],
  /** patient-safety.ts `HEPATIC_DELIVERY_PROCEDURES`: melphalan given with the HEPZATO KIT (Wave 22D). */
  hepaticDeliveryProcedures: ["percutaneous-hepatic-perfusion"],
} as const;

/** patient-safety.ts `optionProcedures`: the procedures an option gives, by its intervention keys. */
export function proceduresLite(keys: readonly string[]): string[] {
  return [...new Set(keys.flatMap((k) => {
    const m = /^procedure:([^()]+)/.exec(k);
    return m ? [m[1]] : [];
  }))];
}
/** patient-safety.ts `hepaticDelivery`: melphalan by percutaneous hepatic perfusion. */
const hepaticDeliveryLite = (drugs: readonly string[], keys: readonly string[] = []) =>
  drugs.includes("melphalan") && proceduresLite(keys).some((p) => (DRUG_LISTS_LITE.hepaticDeliveryProcedures as readonly string[]).includes(p));
/** patient-safety.ts `HEPZATO_BASIS`, word for word. */
const HEPZATO_BASIS_LITE = "Melphalan given into the liver by percutaneous hepatic perfusion is the HEPZATO KIT, whose US label (DailyMed, setid 4f83c8f7-4cc0-4219-88d5-7cfddce91198, read 2026-12-12) carries a boxed warning: \"Severe peri-procedural complications including hemorrhage, hepatocellular injury, and thromboembolic events may occur via hepatic intra-arterial administration of HEPZATO.\" It contraindicates the kit (section 4) in patients with \"Active intracranial metastases or brain lesions with a propensity to bleed\"; \"Liver failure, portal hypertension, or known varices at risk for bleeding\"; \"Uncorrectable coagulopathy\"; and \"Inability to safely undergo general anesthesia, including active cardiac conditions including, but not limited to, unstable coronary syndromes (unstable or severe angina or myocardial infarction), worsening or new-onset congestive heart failure, significant arrhythmias, or severe valvular disease\". Under Peri-Procedural Complications (5.1) it says: \"Administration of HEPZATO requires general anesthesia and extracorporeal bypass of circulation which may cause life threatening or fatal adverse effects.\"; \"Due to the risk of bleeding, do not use in patients with uncorrectable coagulopathies\"; and \"Discontinue anticoagulation with warfarin or other oral anticoagulants prior to the procedure; resume when hemostasis has been restored after the procedure, provided no bleeding complications have been observed.\" A stated fact that meets one of these contraindications rules the procedure out; one that may meet it holds the procedure until the interventional, anaesthetic and treating teams have reviewed it.";

/** reproductive-safety.ts `RADIOTHERAPY_WORDS`, `PELVIC_RADIOTHERAPY_IDS` and `PELVIC_RADIOTHERAPY_CANCERS` (Wave 21C). */
export const RADIOTHERAPY_LITE = {
  words: ["radiotherapy", "chemoradiotherapy", "irradiation", "brachytherapy", "sabr", "sbrt", "radiation", "chemoradiation"],
  pelvicIds: ["external-beam-and-brachytherapy"],
  pelvicCancers: ["anal"],
} as const;

/** reproductive-safety.ts `radiotherapyItems`: the radiotherapy an option gives, by its intervention keys. */
export function radiotherapyItemsLite(keys: readonly string[]): string[] {
  return [...new Set(keys.flatMap((k) => {
    const m = /^(radiotherapy|strategy|procedure):([^()]+)/.exec(k);
    if (!m) return [];
    return m[1] === "radiotherapy" || m[2].split("-").some((w) => (RADIOTHERAPY_LITE.words as readonly string[]).includes(w)) ? [m[2]] : [];
  }))];
}
/** reproductive-safety.ts `pelvicRadiotherapy`. */
const pelvicLite = (id: string, cancer?: string) =>
  id.split("-").some((w) => w === "pelvic" || w === "pelvis") || (RADIOTHERAPY_LITE.pelvicIds as readonly string[]).includes(id)
  || (cancer !== undefined && (RADIOTHERAPY_LITE.pelvicCancers as readonly string[]).includes(cancer));
const abdominalLite = (id: string): boolean => id === "pancreatic-radiotherapy" || id === "retroperitoneal-radiotherapy";
const RADIOTHERAPY_PREGNANCY_BASIS_LITE = "Radiotherapy to the pelvis cannot be given in pregnancy without severe or lethal harm to the fetus (ICRP Publication 84). As a precaution this board also rules out pancreatic and retroperitoneal fields because safe distance from the fetus cannot be assumed. Other radiotherapy is not started until a medical physicist has estimated the fetal dose and the radiation oncology and obstetric teams have reviewed the plan.";

/** Resectability values that rule out an operation, and the preoperative gate's basis (patient-safety.ts). */
export const UNRESECTABLE_LITE: readonly string[] = ["locally-advanced", "metastatic"];
export const PREOPERATIVE_BASIS = "Treatment given before surgery presupposes an operation. The trials behind an option written only for the preoperative (neoadjuvant) phase enrolled people whose disease was judged resectable, so their evidence does not cover a patient whose disease is stated locally advanced and unresectable, or metastatic. Whether disease is resectable is a judgement for the surgical team; this gate acts only on what was stated.";
export const PLASMA_BASIS = "A negative plasma ctDNA result does not exclude an actionable alteration: a tumour that sheds little DNA reads negative whatever it carries. A targeted treatment is not ruled out on it without a tissue test.";
export const PDL1_BASIS = "The PD-L1 assays (22C3, 28-8, SP142, SP263) and their scoring are not interchangeable at every cut-point, and this graph does not record which assay each trial validated. A result is read against a trial's cut-point only when it comes from that trial's assay or one shown concordant at it.";
/** patient-safety.ts `PDL1_DIMENSIONS` and `ASSAY_NEGATIVE_VALUES`, for the assay gates. */
export const ASSAY_LITE = {
  pdl1Dimensions: ["pdl1TumourCells", "pdl1Cps", "javelinPdL1"],
  negativeValues: {
    driverAlteration: "no-egfr-alk", brafV600: "wild-type", esr1Mutation: "wild-type", pi3kAktPten: "unaltered", hrrAlteration: "none-detected",
    tumourBrca: "wild-type", rasStatus: "wild-type", brafStatus: "wild-type", mismatchRepair: "proficient", flt3Status: "wild-type",
  } as { readonly [dimension: string]: string },
} as const;

type GateLite = {
  id: SafetyGateLiteId;
  systemicOnly?: boolean;
  kind?: "unverified-fitness" | "contraindication";
  dimension: string;
  when: readonly string[];
  /**
   * `values`: the person's stated values on the dimension, each among `when`. `keys`: the option's intervention keys.
   * `topical`: the option's drugs applied to the skin (safety-fitness.ts `topicalDrugs`).
   */
  match: (drugs: readonly string[], values?: readonly string[], keys?: readonly string[], clearance?: number, topical?: readonly string[]) => { drugs: string[]; severity: SafetySeverityLite } | undefined;
  /** patient-safety.ts `SAFETY_GATES[].basis`, word for word. */
  basis: string;
};

const hit = (list: readonly string[], severity: SafetySeverityLite) => (drugs: readonly string[]) => {
  const found = drugs.filter((d) => list.includes(d));
  return found.length ? { drugs: found, severity } : undefined;
};

/**
 * Methotrexate's renal gate, shared with patient-safety.ts: held below 30 mL/min, a warning from 30 to 59 and, with a
 * measured clearance, from 60 to 89 mL/min, which the label still calls renal impairment. Without a stated value the
 * gravest is assumed.
 */
export function methotrexateRenalLite(drugs: readonly string[], values?: readonly string[]): { drugs: string[]; severity: SafetySeverityLite } | undefined {
  if (!drugs.includes("methotrexate")) return undefined;
  const severe = !values || values.every((v) => v === "crcl-under-30");
  return { drugs: ["methotrexate"], severity: severe ? "hold" : "warning" };
}

export const SAFETY_GATES_LITE: readonly GateLite[] = [
  ...organScreenLite.bandGates,
  ...labelRenalGates.map(({ review, ...gate }): GateLite => ({
    ...gate, match: (drugs, values, keys = []) => review(drugs, values, strategyAlternativesLite(keys)),
  })),
  {
    id: "checkpoint-ineligible", dimension: "checkpointEligibility", when: ["ineligible"], match: hit(DRUG_LISTS_LITE.checkpoint, "contraindicated"),
    basis: "The patient is stated to be ineligible for a checkpoint inhibitor (for example active autoimmune disease, an organ transplant, or a prior severe immune-related toxicity). An option that gives a PD-1, PD-L1, CTLA-4 or LAG-3 antibody cannot be offered.",
  },
  {
    id: "cisplatin-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs) => {
      if (!drugs.includes("cisplatin")) return undefined;
      return drugs.includes("carboplatin") ? { drugs: ["cisplatin"], severity: "warning" } : { drugs: ["cisplatin"], severity: "contraindicated" };
    },
    basis: "Creatinine clearance below 60 mL/min is the renal criterion of the consensus definition of cisplatin ineligibility (Galsky and colleagues); cisplatin is renally cleared and nephrotoxic.",
  },
  {
    id: "capecitabine-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, values) => {
      if (!drugs.includes("capecitabine")) return undefined;
      if (values && !values.every((v) => v === "crcl-under-30")) return { drugs: ["capecitabine"], severity: "warning" };
      return drugs.includes("fluorouracil") ? { drugs: ["capecitabine"], severity: "warning" } : { drugs: ["capecitabine"], severity: "hold" };
    },
    basis: "Below a creatinine clearance of 30 mL/min the European summary of product characteristics for capecitabine (Xeloda, section 4.3) contraindicates it, and the US label (section 8.6) establishes no dose and allows it only where no alternative exists, at a reduced starting dose with close monitoring; it is not started there before an oncology and renal review. From 30 to 50 mL/min the US label reduces the dose by 25% (section 2.7) and the EU summary reduces a 1,250 mg/m² starting dose to 75% (section 4.2); the clearance is measured, and the dose set from it, before starting.",
  },
  {
    id: "bleomycin-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: hit(["bleomycin"], "warning"),
    basis: "The US bleomycin label warns that kidney impairment slows elimination. Check the exact creatinine clearance. Below 50 mL/min, monitor kidney function closely and review whether a lower dose is needed. Pneumonitis can progress to pulmonary fibrosis. Lung toxicity was more common in patients over 70.",
  },
  {
    id: "ifosfamide-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: hit(["ifosfamide"], "warning"),
    basis: "The US ifosfamide label (IFEX, sections 5.2 and 5.3) identifies impaired kidney function as a risk factor for kidney damage and encephalopathy. Review kidney function before treatment and monitor for confusion during and after treatment. Give mesna and hydration to reduce the risk of haemorrhagic cystitis.",
  },
  {
    id: "mitomycin-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, values) => {
      if (!drugs.includes("mitomycin")) return undefined;
      return values && !values.every((v) => v === "crcl-under-30") ? { drugs: ["mitomycin"], severity: "warning" } : { drugs: ["mitomycin"], severity: "hold" };
    },
    basis: "The US mitomycin label (Mitomycin for Injection, WARNINGS; DailyMed, setid 9dd0e3f2-0938-4c57-8d09-040b5405b44f, read 2026-12-12) says: \"Patients receiving mitomycin should be observed for evidence of renal toxicity. Mitomycin should not be given to patients with a serum creatinine greater than 1.7 mg percent.\" A milligram percent is a milligram per decilitre. Its boxed warning reports haemolytic uraemic syndrome with irreversible renal failure, most cases at doses of 60 mg or more. A creatinine clearance does not give the serum creatinine, so it is measured before the first dose: below 30 mL/min mitomycin is not started until the serum creatinine is known to be 1.7 mg/dL or lower, and from 30 to 59 mL/min it is checked before starting.",
  },
  {
    id: "pemetrexed-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, values, _keys, clearance) => {
      if (!drugs.includes("pemetrexed")) return undefined;
      if (clearance !== undefined) return { drugs: ["pemetrexed"], severity: "hold" };
      return values && !values.every((v) => v === "crcl-under-30") ? { drugs: ["pemetrexed"], severity: "warning" } : { drugs: ["pemetrexed"], severity: "hold" };
    },
    basis: "The US pemetrexed label says: \"Do not administer Pemetrexed Injection if the creatinine clearance is less than 45 mL/min\" (Cockcroft-Gault), and withholds it until clearance is 45 mL/min or more (DailyMed, setid 7ac04ab7-7f8c-46ce-ab56-a7a08cd02ab3, read 2026-12-12). The interaction table (src/data/interactions.ts) records the same floor: \"Not recommended for CrCl below 45.\"",
  },
  {
    id: "methotrexate-renal", dimension: "renalFunction", when: ["crcl-30-to-59", "crcl-under-30"],
    match: (drugs, values) => methotrexateRenalLite(drugs, values),
    basis: METHOTREXATE_RENAL_BASIS,
  },
  {
    id: "cardiac-lvef", dimension: "cardiacFunction", when: ["lvef-reduced"], match: hit([...DRUG_LISTS_LITE.anthracyclines, ...DRUG_LISTS_LITE.her2Directed], "hold"),
    basis: CARDIAC_LVEF_BASIS,
  },
  {
    id: "cardiac-lvef-labelled", dimension: "cardiacFunction", when: ["lvef-reduced"], match: hit(DRUG_LISTS_LITE.lvefLabelled, "warning"),
    basis: "The trametinib and ripretinib labels ask for the ejection fraction before the first dose and withhold or stop the drug when it falls (Mekinist: \"Assess LVEF by echocardiogram or multigated acquisition (MUGA) scan before initiation of MEKINIST as a single agent or with dabrafenib\"; Qinlock: \"Assess ejection fraction by echocardiogram or MUGA scan prior to initiating QINLOCK\"; DailyMed, read 2026-12-12). Neither sets a starting threshold. With the fraction already reduced, the board flags it for a cardiac review before starting. The ponatinib label carries a boxed warning of heart failure and arterial occlusive events (Iclusig; DailyMed, setid 16d804b6-4957-43ee-b18c-3b36ec37c5ac, read 2026-12-12): \"Heart failure, including fatalities, occurred in ICLUSIG-treated patients. Monitor for heart failure and manage patients as clinically indicated. Interrupt or discontinue ICLUSIG for new or worsening heart failure\"; \"Arterial occlusive events (AOEs), including fatalities, have occurred in ICLUSIG-treated patients.\" It sets no ejection fraction below which treatment is not started. With the fraction already reduced, the board flags it for a cardiac review before starting.",
  },
  {
    id: "neuropathy", dimension: "baselineNeuropathy", when: ["grade-2-or-higher"], match: hit(DRUG_LISTS_LITE.neurotoxic, "warning"),
    basis: "Platinum drugs, taxanes, vinca alkaloids, bortezomib and enfortumab vedotin cause or worsen peripheral neuropathy; with grade 2 or worse neuropathy before treatment, the drug, dose or schedule needs review.",
  },
  {
    id: "ild-deruxtecan", dimension: "priorIld", when: ["history-of-ild"], match: hit(DRUG_LISTS_LITE.ildAdcs, "hold"),
    basis: "Interstitial lung disease is a labelled, sometimes fatal toxicity of deruxtecan conjugates, and their registration trials excluded people with a history of non-infectious ILD or pneumonitis that needed steroids; the evidence does not cover this patient.",
  },
  {
    id: "ild-checkpoint", dimension: "priorIld", when: ["history-of-ild"], match: hit(DRUG_LISTS_LITE.checkpoint, "warning"),
    basis: "Pneumonitis is a recognised immune-related toxicity of checkpoint inhibitors; a history of ILD or pneumonitis needs review before one is given.",
  },
  {
    id: "ild-labelled", dimension: "priorIld", when: ["history-of-ild"], match: hit(DRUG_LISTS_LITE.ildLabelled, "warning"),
    basis: ILD_LABELLED_BASIS,
  },
  {
    id: "hepatic-perfusion-cardiac", dimension: "cardiacFunction", when: ["lvef-reduced"],
    match: (drugs, _values, keys) => (hepaticDeliveryLite(drugs, keys) ? { drugs: ["melphalan"], severity: "hold" } : undefined),
    basis: HEPZATO_BASIS_LITE,
  },
];

/**
 * patient-safety.ts `FLUOROPYRIMIDINES`, `SN38_DRUGS`, `ANTI_VEGF`, `PLATINUMS`, `QT_START_LIMIT_MS` and `QT_PROLONGING`
 * (the interaction table's QT flags with the start-limit drugs and those outside the table), and intervention.ts
 * `EITHER_OR_STRATEGIES`. ReasoningWorkbenchSafety.test.ts holds each to the original (Wave 26A).
 */
export const SCREEN_LISTS_LITE = {
  fluoropyrimidines: ["fluorouracil", "capecitabine", "tegafur", "tegafur-uracil", "s-1"],
  sn38: ["irinotecan", "liposomal-irinotecan", "sacituzumab-govitecan"],
  antiVegf: ["bevacizumab", "bevacizumab-glioma", "ramucirumab", "aflibercept"],
  platinums: ["cisplatin", "carboplatin", "oxaliplatin"],
  /** The baseline QTc above which a label does not start the drug; ribociclib is not started at the limit itself. */
  qtStartLimitMs: { ribociclib: 450, vandetanib: 450, quizartinib: 450, revumenib: 450, pacritinib: 480 } as { readonly [drug: string]: number },
  qtBarredAtLimit: ["ribociclib"],
  qtProlonging: [
    "adagrasib", "amiodarone", "arsenic-trioxide", "ciprofloxacin", "clarithromycin", "crizotinib", "dasatinib", "domperidone",
    "encorafenib", "entrectinib", "eribulin", "escitalopram", "fluconazole", "gilteritinib", "haloperidol", "ibrutinib",
    "ivosidenib", "ketoconazole", "lapatinib", "lenvatinib", "methadone", "midostaurin", "mobocertinib", "nilotinib",
    "ondansetron", "osimertinib", "oxaliplatin", "pacritinib", "pazopanib", "posaconazole", "quizartinib", "revumenib",
    "ribociclib", "romidepsin", "selpercatinib", "sorafenib", "sunitinib", "tamoxifen", "vandetanib", "vemurafenib",
    "voriconazole",
  ],
  eitherOrStrategies: ["physician-choice-cabozantinib-or-vandetanib"],
  /** patient-safety.ts `ANTI_CD20`, `HBV_LABELLED` and `HORMONAL`: the hepatitis B gates' drugs. */
  antiCd20: ["rituximab", "obinutuzumab", "ofatumumab"],
  hbvLabelled: [
    "axicabtagene-ciloleucel", "lisocabtagene-maraleucel", "brexucabtagene-autoleucel", "tisagenlecleucel", "ciltacabtagene-autoleucel", "idecabtagene-vicleucel",
    "ibrutinib", "acalabrutinib", "zanubrutinib", "daratumumab", "ruxolitinib", "momelotinib",
  ],
  hormonal: [
    "tamoxifen", "letrozole", "anastrozole", "exemestane", "fulvestrant", "elacestrant", "abiraterone", "enzalutamide", "apalutamide", "darolutamide",
    "goserelin", "leuprolide", "degarelix", "relugolix", "triptorelin", "octreotide", "lanreotide", "octreotide-lanreotide", "thyrotropin-alfa",
  ],
} as const;
const QT_START_LITE: readonly string[] = Object.keys(SCREEN_LISTS_LITE.qtStartLimitMs);
const QT_MONITORED_LITE: readonly string[] = SCREEN_LISTS_LITE.qtProlonging.filter((d) => !QT_START_LITE.includes(d));
const among = (list: readonly string[], drugs: readonly string[]) => drugs.filter((d) => list.includes(d));

/** patient-safety.ts `qtcBarsStart`: whether a baseline QTc in ms bars starting the drug on its label. */
export const qtcBarsStartLite = (drug: string, qtcMs: number): boolean => {
  const limit = SCREEN_LISTS_LITE.qtStartLimitMs[drug];
  if (limit === undefined) return false;
  return (SCREEN_LISTS_LITE.qtBarredAtLimit as readonly string[]).includes(drug) ? qtcMs >= limit : qtcMs > limit;
};

/** intervention.ts `strategyAlternatives`: the groups of drugs of which the option gives one, by its intervention keys. */
export function strategyAlternativesLite(keys: readonly string[]): string[][] {
  return keys.filter((k) => k.startsWith("strategy:")).map((k) => k.slice("strategy:".length).replace(/\(.*\)$/, ""))
    .filter((id) => (SCREEN_LISTS_LITE.eitherOrStrategies as readonly string[]).includes(id))
    .map((id) => [...(STRATEGY_COMPONENTS_LITE[id] ?? [])]);
}
/** patient-safety.ts `replaceable`: of `found`, the drugs the option may replace with an alternative outside `barred`. */
function replaceableLite(found: readonly string[], barred: readonly string[], alternatives: readonly (readonly string[])[]): { drug: string; by: string[] }[] {
  return found.flatMap((drug) => {
    const by = alternatives.find((g) => g.includes(drug))?.filter((d) => !barred.includes(d)) ?? [];
    return by.length ? [{ drug, by }] : [];
  });
}

/**
 * patient-safety.ts `SAFETY_GATES` on facts no profile toggle sets (Wave 26A), in the engine's order, each `basis` word
 * for word. Several share an id, as in the engine, and only the first that matches an option speaks.
 */
export const SCREEN_GATES_LITE: readonly GateLite[] = [
  {
    id: "hepatic-perfusion-liver", kind: "contraindication", dimension: "hepaticFunction", when: ["severely-impaired"],
    match: (drugs, _values, keys) => (hepaticDeliveryLite(drugs, keys) ? { drugs: ["melphalan"], severity: "hold" } : undefined),
    basis: HEPZATO_BASIS_LITE,
  },
  {
    id: "hepatic-perfusion-varices", kind: "contraindication", dimension: "varicesBleedingRisk", when: ["unscreened", "untreated-high-risk-or-recent-bleed"],
    match: (drugs, values, keys) => {
      if (!hepaticDeliveryLite(drugs, keys)) return undefined;
      return values?.every((v) => v === "untreated-high-risk-or-recent-bleed") ?? true
        ? { drugs: ["melphalan"], severity: "contraindicated" } : { drugs: ["melphalan"], severity: "hold" };
    },
    basis: HEPZATO_BASIS_LITE,
  },
  {
    id: "hepatic-perfusion-cns", kind: "contraindication", dimension: "cnsMetastasisStatus", when: ["active-untreated", "active-progressing", "leptomeningeal"],
    match: (drugs, values, keys) => {
      if (!hepaticDeliveryLite(drugs, keys)) return undefined;
      return values?.every((v) => v === "active-untreated" || v === "active-progressing") ?? true
        ? { drugs: ["melphalan"], severity: "contraindicated" } : { drugs: ["melphalan"], severity: "hold" };
    },
    basis: HEPZATO_BASIS_LITE,
  },
  {
    id: "varices-bleeding", kind: "contraindication", dimension: "varicesBleedingRisk", when: ["unscreened", "untreated-high-risk-or-recent-bleed"],
    match: hit(SCREEN_LISTS_LITE.antiVegf, "hold"),
    basis: "Bleeding, including variceal bleeding, is a labelled risk of drugs that block VEGF. IMbrave150, the trial behind atezolizumab with bevacizumab in liver cancer, required an upper endoscopy and treatment of varices at bleeding risk before enrolment. Varices not yet assessed, or at high risk and untreated, are assessed and managed before such a drug is started.",
  },
  {
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["poor-metaboliser"],
    match: (drugs, _values, _keys, _clearance, topical = []) => {
      const found = among(SCREEN_LISTS_LITE.fluoropyrimidines, drugs).filter((d) => !topical.includes(d));
      return found.length ? { drugs: found, severity: "contraindicated" } : undefined;
    },
    basis: "Dihydropyrimidine dehydrogenase (DPD) inactivates fluorouracil and capecitabine. With complete DPD deficiency the drugs accumulate and can cause severe or fatal toxicity, and the European Medicines Agency contraindicates them.",
  },
  {
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["intermediate-metaboliser"],
    match: (drugs, _values, _keys, _clearance, topical = []) => {
      const found = among(SCREEN_LISTS_LITE.fluoropyrimidines, drugs).filter((d) => !topical.includes(d));
      return found.length ? { drugs: found, severity: "warning" } : undefined;
    },
    basis: "Dihydropyrimidine dehydrogenase (DPD) inactivates fluorouracil and capecitabine. With partial DPD deficiency, pharmacogenetic guidelines (CPIC) and the European Medicines Agency advise a reduced starting dose, increased if tolerated; the trials' doses assume normal DPD activity.",
  },
  {
    // Fluorouracil cream, read on its own label (Efudex) rather than the injection's.
    id: "dpyd-deficiency", kind: "contraindication", dimension: "dpydStatus", when: ["poor-metaboliser", "intermediate-metaboliser"],
    match: (drugs, values, _keys, _clearance, topical = []) => {
      const found = among(SCREEN_LISTS_LITE.fluoropyrimidines, drugs).filter((d) => topical.includes(d));
      if (!found.length) return undefined;
      return values?.every((v) => v === "poor-metaboliser") ? { drugs: found, severity: "contraindicated" } : { drugs: found, severity: "warning" };
    },
    basis: "Fluorouracil cream is applied to the skin, and its US label (Efudex, cream and solution; DailyMed, setid 35de1c1c-bef5-46c5-b6f8-ea032147411c, read 2026-12-12) is the one that applies, not the injection's. It says: \"EFUDEX should not be used in patients with dihydropyrimidine dehydrogenase (DPD) enzyme deficiency\", and reports one case of life-threatening systemic toxicity with the topical use of the 5% cream in a patient with DPD enzyme deficiency. It asks for no DPYD test before the cream is used and does not grade the deficiency: with a stated poor metaboliser status the cream is not offered, and with an intermediate one the board warns.",
  },
  {
    id: "ugt1a1-homozygous", kind: "contraindication", dimension: "ugt1a1Genotype", when: ["homozygous-28"],
    match: hit(SCREEN_LISTS_LITE.sn38, "warning"),
    basis: "UGT1A1 clears SN-38, the active metabolite of irinotecan and the payload of sacituzumab govitecan. People homozygous for UGT1A1*28 have more severe neutropenia and diarrhoea; the irinotecan label advises a reduced starting dose and the sacituzumab govitecan label close monitoring.",
  },
  {
    id: "qt-prolongation", kind: "contraindication", dimension: "baselineQtc", when: ["qtc-over-480"],
    match: (drugs, _values, keys = []) => {
      const found = among(QT_START_LITE, drugs);
      if (!found.length) return undefined;
      // An option that lets the physician give another drug in its place (cabozantinib or vandetanib) is not held.
      const swap = replaceableLite(found, QT_START_LITE, strategyAlternativesLite(keys));
      return { drugs: found, severity: swap.length === found.length ? "warning" : "hold" };
    },
    basis: "Ribociclib, vandetanib, quizartinib, revumenib and pacritinib prolong the QT interval, and their US labels do not start treatment above a baseline corrected QT (DailyMed, read 2026-12-12). Kisqali: \"Initiate treatment with KISQALI only in patients with QTcF values less than 450 ms\"; Caprelsa: \"Do not start CAPRELSA treatment in patients whose QTcF interval is greater than 450 ms\"; Vanflyta: \"Do not initiate treatment with VANFLYTA or escalate the VANFLYTA dose if the QT interval corrected by Fridericia's formula (QTcF) is greater than 450 ms\"; Vonjo: \"Avoid use of VONJO in patients with a baseline QTc of >480 msec.\" Revuforj: \"Do not initiate REVUFORJ in patients with QTcF > 450 msec.\" (DailyMed, setid 6eb3cdbc-0e74-477d-82d6-3bb172d3f63f, read 2026-12-24). A QTc above 480 ms is above every one of these limits, so it bars starting any of them. Electrolytes and other QT-prolonging medicines are reviewed and the ECG repeated before one is considered.",
  },
  {
    id: "qt-prolongation", kind: "contraindication", dimension: "baselineQtc", when: ["qtc-over-480"],
    match: (drugs) => {
      const found = among(QT_MONITORED_LITE, drugs);
      if (!found.length) return undefined;
      return { drugs: found, severity: found.includes("nilotinib") ? "hold" : "warning" };
    },
    basis: "These drugs prolong the QT interval: a warning on their US label, or a known or possible risk on the CredibleMeds list (the interaction table, src/data/interactions.ts). With a corrected QT already above 480 ms, electrolytes, other QT-prolonging medicines and ECG monitoring need review before starting. Nilotinib is held, not only warned: the Tasigna label carries a boxed warning for QT prolongation and sudden deaths, contraindicates it with hypokalaemia, hypomagnesaemia or long QT syndrome, and withholds it when the QTc is above 480 ms on treatment (DailyMed, read 2026-12-12); it sets no starting threshold of its own.",
  },
  // Hepatitis B and a transplant or autoimmune history (December 2026), as the engine orders them.
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["hbsag-positive", "resolved-anti-hbc-positive"],
    match: hit(SCREEN_LISTS_LITE.antiCd20, "hold"),
    basis: "Anti-CD20 antibodies carry a boxed warning for hepatitis B reactivation, which can cause fulminant hepatitis, in people with current or resolved infection. Antiviral prophylaxis is started before the antibody, and the liver monitored; without it, the antibody is not started.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["hbsag-positive", "resolved-anti-hbc-positive"],
    match: hit(SCREEN_LISTS_LITE.hbvLabelled, "warning"),
    basis: "The US labels of the CAR T-cell products, acalabrutinib, zanubrutinib, ibrutinib and daratumumab name hepatitis B reactivation, which can cause fulminant hepatitis, hepatic failure and death; the CAR T-cell labels ask for HBV screening before cells are collected. The ruxolitinib and momelotinib labels report rising hepatitis B viral load in chronic infection on JAK inhibitors, and the ruxolitinib label asks about past hepatitis B before treatment. With current or past infection (surface antigen, or core antibody alone), a clinician experienced in hepatitis B plans antiviral prophylaxis or monitoring of HBV DNA and liver tests before treatment starts.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["hbsag-positive"],
    match: (drugs) => {
      const found = systemic(drugs).filter((d) => !(SCREEN_LISTS_LITE.hormonal as readonly string[]).includes(d));
      return found.length ? { drugs: found, severity: "warning" } : undefined;
    },
    basis: "With chronic hepatitis B (surface antigen positive), the ASCO provisional clinical opinion (Hwang and colleagues, J Clin Oncol 2020) advises antiviral prophylaxis for anyone receiving any systemic anticancer therapy other than hormonal therapy alone, through treatment and for at least 12 months after it, with care coordinated with a clinician experienced in hepatitis B.",
  },
  {
    id: "hbv-reactivation", kind: "contraindication", dimension: "hbvStatus", systemicOnly: true, when: ["resolved-anti-hbc-positive"],
    match: (drugs) => {
      const found = systemic(drugs).filter((d) => !(SCREEN_LISTS_LITE.hormonal as readonly string[]).includes(d));
      return found.length ? { drugs: found, severity: "warning" } : undefined;
    },
    basis: "With past hepatitis B (surface antigen negative, core antibody positive), the ASCO provisional clinical opinion (Hwang and colleagues, J Clin Oncol 2020) advises monitoring the surface antigen and alanine aminotransferase during systemic anticancer therapy not clearly associated with a high risk of reactivation, and starting antiviral therapy if HBV reactivates; anti-CD20 antibodies and stem-cell transplantation instead call for prophylaxis.",
  },
  {
    id: "transplant-autoimmune", kind: "contraindication", dimension: "immuneHistory", when: ["solid-organ-transplant", "active-autoimmune-disease"],
    match: hit(DRUG_LISTS_LITE.checkpoint, "hold"),
    basis: "Checkpoint inhibitors can provoke rejection of a transplanted organ and flares of autoimmune disease, and their registration trials excluded people with a solid-organ transplant or active autoimmune disease needing systemic treatment. The evidence does not cover this patient; a checkpoint inhibitor is not started without a transplant or specialist review.",
  },
];
const SCREEN_GATE_SET = new Set<GateLite>(SCREEN_GATES_LITE);

// JEVTANA §2.2 describes adverse reactions during treatment. Baseline grade ≥2 prompts review only.
export const CABAZITAXEL_NEUROPATHY_BASIS = 'Review grade 2 or worse peripheral neuropathy before starting cabazitaxel. For grade 2 peripheral neuropathy during treatment, the label says “Delay treatment until improvement or resolution, then reduce dosage of JEVTANA by one dose level.” [FDA label JEVTANA §2.2, DailyMed de3d9c26-572b-4ea4-9b2d-dd58a2b3e8fa]';

export const MEDIASTINAL_BASIS = 'Review heart risk before further anthracycline treatment, even below the cumulative dose threshold. “There is an additive or potentially synergistic increase in the risk of cardiomyopathy in patients who have received radiotherapy to the mediastinum or concomitant therapy with other known cardiotoxic agents, such as cyclophosphamide and trastuzumab.” [FDA label doxorubicin §5.1, DailyMed 00634b2b-4e48-4178-8877-28582af894ad]';

/** Include possible backbones, but never assume that a particular alternative will be used. */
export function mediastinalRadiotherapyFinding(drugs: readonly string[], atoms: SafetyAtomsLite | undefined, backbones: readonly (readonly string[])[] = []) {
  const value = numLite(atoms, "priorMediastinalRadiotherapyGy");
  if (value === undefined || value <= 0) return;
  const found = among(DRUG_LISTS_LITE.anthracyclines, [...new Set([...drugs, ...backbones.flat()])]);
  if (!found.length) return;
  return {
    gate: "anthracycline-after-mediastinal-radiotherapy" as const, severity: "warning" as const, drugs: found, value,
    dimension: "priorMediastinalRadiotherapyGy" as const, basis: MEDIASTINAL_BASIS,
    detail: `Prior radiotherapy to the mediastinum (${value} Gy) increases heart risk. Review this risk before giving ${found.join(", ")}.`,
  };
}

/** patient-safety.ts `QTC_PLAUSIBLE_MS`, `QT_MEASURED_BASIS` and the platinum-free interval's basis, word for word. */
export const QTC_PLAUSIBLE_MS_LITE = { min: 200, max: 900 } as const;
const QT_MEASURED_BASIS_LITE = "Ribociclib, vandetanib, quizartinib and revumenib are not started when the baseline QTcF is above 450 ms, and pacritinib is avoided above 480 ms (the US labels of Kisqali, Caprelsa, Vanflyta, Revuforj and Vonjo; DailyMed, read 2026-12-12 and 2026-12-24); Kisqali starts treatment only below 450 ms. Other drugs that prolong the QT interval (the interaction table, src/data/interactions.ts) need review above 480 ms, and nilotinib, which the Tasigna label withholds above 480 ms and contraindicates in long QT syndrome, is held there.";
const PLATINUM_FREE_BASIS_LITE = "Recurrence within six months of the last platinum dose is the conventional threshold of platinum resistance; evidence for a platinum regimen gathered in platinum-naive or platinum-sensitive people may not transfer.";
/** patient-safety.ts `num`: a number, or a numeric string, from the atoms. */
function numLite(atoms: SafetyAtomsLite | undefined, key: string): number | undefined {
  const v = atoms?.[key];
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

/** Project adverse measurements onto the existing drug gates only. A reassuring atom cannot erase a stated risk.
 * Active ILD needs a review even for drugs that would only warn on a history of ILD. */
export function measuredSafetyFacts(atoms: SafetyAtomsLite, patient: Readonly<Record<string, unknown>> = {}) {
  const facts: Pick<Situation, "baselineNeuropathy" | "cardiacFunction" | "priorIld" | "anticoagulation" | "bleedingRisk"> = {};
  const text = (v: number | string | undefined) => typeof v === "string" ? v.trim().toLowerCase() : undefined;
  const lvef = numLite(atoms, "lvefPercent");
  const ild = text(atoms.interstitialLungDisease);
  const neuropathy = neuropathyBand(patient, atoms);
  if (neuropathy) facts.baselineNeuropathy = neuropathy;
  if (lvef !== undefined && lvef < 50) facts.cardiacFunction = ["lvef-reduced"];
  if (ild === "history" || ild === "active") facts.priorIld = ["history-of-ild"];
  if (text(atoms.anticoagulation) === "therapeutic") facts.anticoagulation = ["therapeutic"];
  if (text(atoms.bleedingRisk) === "high") facts.bleedingRisk = ["high"];
  return { facts, activeIld: ild === "active", lvef };
}

// The board accepts the external grade band as well as the Situation vocabulary.
export function neuropathyBand(patient: Readonly<Record<string, unknown>>, atoms?: SafetyAtomsLite): Situation["baselineNeuropathy"] {
  const high = ["grade-2-or-higher", "grade-2-or-worse"];
  if ((numLite(atoms, "neuropathyGrade") ?? 0) >= 2 ||
      allInLite(patient.baselineNeuropathy, high) || allInLite(patient.neuropathy, high)) return ["grade-2-or-higher"];
}

export const TIP_NEUROPATHY_BASIS = "TIP requires cisplatin. Grade 2 or worse peripheral neuropathy meets the Galsky consensus criterion for cisplatin ineligibility. Review the regimen before treatment.";

export const ACTIVE_ILD_BASIS = "These drugs can cause interstitial pneumonitis. With active interstitial lung disease, treatment needs a pulmonary review before starting. Many of their labels withhold or stop treatment for pneumonitis that develops on it. That is not a labelled contraindication before treatment, so this hold is a precaution.";

/**
 * patient-safety.ts `measuredDrugFindings` (its QTc findings) and `platinumFreeIntervalFinding`, as
 * `contraindicationAlertsFor` raises them: a measured QTc against each drug's starting limit, or one outside the
 * physiological range, and a platinum-free interval under six months on the option's own platinum or, failing that,
 * on the platinum of a backbone its trials allowed (Wave 26A).
 */
export function measuredAlertsLite(o: SafetyOptionLite, patient: Patient, atoms: SafetyAtomsLite): SafetyAlertLite[] {
  const out: SafetyAlertLite[] = [];
  const drugs = optionDrugsLite(o.intervention);
  const qt = (severity: SafetySeverityLite, found: string[]) => out.push({
    option: o.id, gate: "qt-prolongation", severity, dimension: "baselineQtc", drugs: found, deferredToModel: false, basis: QT_MEASURED_BASIS_LITE,
  });
  const raw = numLite(atoms, "qtcMs");
  const qtc = raw !== undefined && raw >= QTC_PLAUSIBLE_MS_LITE.min && raw <= QTC_PLAUSIBLE_MS_LITE.max ? raw : undefined;
  const band = patient.baselineQtc;
  // The stated band and the measured value are one fact: a band stated above 480 ms speaks through its own gate.
  const bandOver = Array.isArray(band) && band.length > 0 && band.every((v) => v === "qtc-over-480");
  if (qtc !== undefined && !bandOver) {
    const over = among(QT_START_LITE, drugs).filter((d) => qtcBarsStartLite(d, qtc));
    const swap = replaceableLite(over, over, strategyAlternativesLite(o.intervention));
    const held = over.filter((d) => !swap.some((s) => s.drug === d));
    if (held.length) qt("hold", held);
    if (swap.length) qt("warning", swap.map((s) => s.drug));
    if (qtc > 480 && drugs.includes("nilotinib")) qt("hold", ["nilotinib"]);
    const monitored = qtc > 480 ? among(QT_MONITORED_LITE, drugs).filter((d) => d !== "nilotinib") : [];
    if (monitored.length) qt("warning", monitored);
  }
  if (raw !== undefined && qtc === undefined) {
    const found = among(SCREEN_LISTS_LITE.qtProlonging, drugs);
    if (found.length) qt("warning", found);
  }
  const cisplatin = numLite(atoms, "priorCisplatinMgM2");
  if (cisplatin !== undefined && cisplatin >= CISPLATIN_CUMULATIVE_REVIEW_MG_M2 && drugs.includes("cisplatin")) {
    out.push({ option: o.id, gate: "cisplatin-cumulative", severity: "warning", dimension: "priorCisplatinMgM2", drugs: ["cisplatin"], deferredToModel: false, basis: CISPLATIN_CUMULATIVE_BASIS });
  }
  const anthracyclines = among(DRUG_LISTS_LITE.anthracyclines, drugs);
  const radiation = mediastinalRadiotherapyFinding(drugs, atoms, o.coAdministered?.length ? safetyRegimensLite(o) : []);
  if (radiation) {
    const { gate, severity, dimension, drugs, basis } = radiation;
    out.push({ option: o.id, gate, severity, dimension, drugs, basis, deferredToModel: false });
  }
  const crossed = anthracyclineCumulativeLite(atoms);
  if (anthracyclines.length && crossed.length) {
    out.push({ option: o.id, gate: "anthracycline-cumulative", severity: "hold", dimension: crossed[0].atom, drugs: anthracyclines, deferredToModel: false, basis: ANTHRACYCLINE_CUMULATIVE_BASIS });
  }
  const pfi = numLite(atoms, "platinumFreeMonths");
  if (pfi !== undefined && pfi < 6) {
    const own = among(SCREEN_LISTS_LITE.platinums, drugs);
    const found = own.length ? own
      : o.coAdministered?.length ? among(SCREEN_LISTS_LITE.platinums, [...new Set(safetyRegimensLite(o).flat())]) : [];
    if (found.length) {
      out.push({ option: o.id, gate: "platinum-free-interval", severity: "warning", dimension: "platinumFreeMonths", drugs: found, deferredToModel: false, basis: PLATINUM_FREE_BASIS_LITE });
    }
  }
  return out;
}

// These checks consider every drug across all allowed backbones. A contraindication takes precedence over a
// fetal-harm statement for that drug only. Keep the intervention id in the alert even when the route changes.
// Composite regimen keys (except CPX-351, which has its own FDA label Vyxeos) are omitted because their component
// drugs are already expanded beside them, matching reproductive-safety.ts `COMBINATION_IDS`.
const COMBINATION_IDS_LITE = new Set(Object.keys(REGIMEN_COMPONENTS_LITE).filter(k => k !== "cpx-351"));
const contraindicated = new Set<string>(DRUG_LISTS_LITE.pregnancyContraindicated);
const fetalHarm = new Set<string>(DRUG_LISTS_LITE.fetalHarm);
const noStatement = new Set<string>(DRUG_LISTS_LITE.noFetalHarmStatement);
const nonDrug = new Set<string>(DRUG_LISTS_LITE.nonDrug);
function pregnancyGate(drug: string, option: string) {
  if (COMBINATION_IDS_LITE.has(drug) || nonDrug.has(drug)) return undefined;
  if (contraindicated.has(drug) || (option === "bcc-fluorouracil" && drug === "fluorouracil")) return "pregnancy-contraindicated";
  if (fetalHarm.has(drug)) return "pregnancy-fetal-harm";
  if (noStatement.has(drug)) return "pregnancy-label-no-statement";
  return "pregnancy-label-unchecked";
}

type ExpandedGate = Pick<GateLite, "id" | "dimension" | "when" | "basis"> & {
  severity: SafetySeverityLite;
  /** `keys`: the option's intervention keys, for a gate that reads its procedure (Wave 22D). */
  matches: (drug: string, option: string, keys: readonly string[]) => boolean;
  /** A stated value that leaves the gate to another: a treatment dose is the therapeutic gate's, not the prophylactic one's. */
  unless?: readonly string[];
};
const pregnancy = (id: NonNullable<ReturnType<typeof pregnancyGate>>, severity: SafetySeverityLite, basis: string): ExpandedGate => ({
  id, dimension: "pregnancyStatus", when: ["pregnant"], severity, basis,
  matches: (drug, option) => pregnancyGate(drug, option) === id,
});
const bleeding = (drug: string) => DRUG_LISTS_LITE.bleeding.some(d => d === drug);
const bleedingHighRisk = (drug: string) => DRUG_LISTS_LITE.bleedingHighRisk.some(d => d === drug);
const expandedGates: readonly ExpandedGate[] = [
  pregnancy("pregnancy-contraindicated", "contraindicated", "The US prescribing information lists pregnancy as a contraindication for this treatment."),
  pregnancy("pregnancy-fetal-harm", "hold", "The US prescribing information warns of possible harm to the fetus. The oncology and obstetric teams need to review treatment before it starts."),
  pregnancy("pregnancy-label-no-statement", "warning", "The label reviewed here lacks a specific fetal harm statement. Pregnancy risks still need specialist review."),
  pregnancy("pregnancy-label-unchecked", "hold", "The pregnancy information for this treatment has yet to be checked. Hold treatment until the team reviews it."),
  {
    id: "cyp2d6-tamoxifen", dimension: "cyp2d6Comedication", when: ["strong-inhibitor", "moderate-inhibitor"],
    severity: "warning", matches: drug => drug === "tamoxifen",
    basis: "Strong or moderate CYP2D6 inhibitors can lower levels of endoxifen, an active form of tamoxifen. CPIC advises avoiding prolonged overlap. Review the medicines with the treating team.",
  },
  {
    id: "bleeding-anticoagulation", dimension: "anticoagulation", when: ["therapeutic"], severity: "warning", matches: bleeding,
    basis: "The drug label warns about bleeding. The treating team should review the risk with treatment-dose anticoagulation.",
  },
  {
    id: "bleeding-high-risk", dimension: "bleedingRisk", when: ["high"], severity: "warning", matches: bleedingHighRisk,
    basis: "The drug label warns about bleeding. A high risk of bleeding calls for review with the treating team.",
  },
  // Wave 22D: a prophylactic dose with a BTK inhibitor, and the HEPZATO KIT's anticoagulation and bleeding gates.
  {
    id: "bleeding-anticoagulation-prophylactic", dimension: "anticoagulation", when: ["prophylactic"], unless: ["therapeutic"], severity: "warning",
    matches: drug => DRUG_LISTS_LITE.btk.some(d => d === drug),
    basis: "The BTK inhibitor labels warn that anticoagulants add to the bleeding risk, and do not limit that to a treatment dose. The treating team should review a preventive dose too.",
  },
  {
    id: "hepatic-perfusion-anticoagulation", dimension: "anticoagulation", when: ["therapeutic"], severity: "hold",
    matches: (drug, _option, keys) => hepaticDeliveryLite([drug], keys),
    basis: "The melphalan hepatic delivery kit's label says to stop warfarin or other oral anticoagulants before the procedure. The team reviews the anticoagulant first.",
  },
  {
    id: "hepatic-perfusion-bleeding", dimension: "bleedingRisk", when: ["high"], severity: "hold",
    matches: (drug, _option, keys) => hepaticDeliveryLite([drug], keys),
    basis: "The melphalan hepatic delivery kit's label rules it out with uncorrectable coagulopathy and warns of bleeding during the procedure. The team assesses the bleeding risk first.",
  },
];

/** A safety fact the profile filter can set: the dimension and its values in plain words. */
export type SafetyToggle = { dimension: string; label: string; hint: string; values: { value: string; label: string }[] };

export const STANDARD_SAFETY_TOGGLES: readonly SafetyToggle[] = [
  {
    dimension: "checkpointEligibility", label: "Could a checkpoint inhibitor be given?", hint: "Immunotherapy such as pembrolizumab or nivolumab.",
    values: [{ value: "eligible", label: "Yes" }, { value: "ineligible", label: "No, it is ruled out" }],
  },
  {
    dimension: "renalFunction", label: "Kidney function (creatinine clearance)", hint: "In mL/min; an eGFR is not converted.",
    values: [{ value: "crcl-60-or-higher", label: "60 or higher" }, { value: "crcl-30-to-59", label: "30 to 59" }, { value: "crcl-under-30", label: "Below 30" }],
  },
  {
    dimension: "cardiacFunction", label: "Heart function (ejection fraction)", hint: "Against the threshold the team uses.",
    values: [{ value: "lvef-preserved", label: "Preserved" }, { value: "lvef-reduced", label: "Reduced" }],
  },
  {
    dimension: "baselineNeuropathy", label: "Nerve damage before treatment", hint: "Peripheral neuropathy, by CTCAE grade.",
    values: [{ value: "none-or-grade-1", label: "None, or grade 1" }, { value: "grade-2-or-higher", label: "Grade 2 or worse" }],
  },
  {
    dimension: "priorIld", label: "Lung inflammation before (ILD or pneumonitis)", hint: "Non-infectious, including from a drug.",
    values: [{ value: "none", label: "None" }, { value: "history-of-ild", label: "Yes, a history of it" }],
  },
];

export const SAFETY_TOGGLES: readonly SafetyToggle[] = [
  ...STANDARD_SAFETY_TOGGLES,
  {
    dimension: "pregnancyStatus", label: "Pregnancy", hint: "Current pregnancy status.",
    values: [{ value: "not-pregnant", label: "Not pregnant" }, { value: "pregnant", label: "Pregnant" }],
  },
  {
    dimension: "cyp2d6Comedication", label: "Other medicines that inhibit CYP2D6", hint: "A pharmacist can check how strongly a medicine blocks this enzyme.",
    values: [{ value: "none", label: "None" }, { value: "weak-inhibitor", label: "Weak" }, { value: "moderate-inhibitor", label: "Moderate" }, { value: "strong-inhibitor", label: "Strong" }],
  },
  {
    dimension: "anticoagulation", label: "Blood thinners", hint: "A preventive or a treatment dose of an anticoagulant.",
    values: [{ value: "prophylactic", label: "Taking a preventive dose" }, { value: "therapeutic", label: "Taking a treatment dose" }],
  },
  {
    dimension: "bleedingRisk", label: "Bleeding risk", hint: "As assessed by the treating team.",
    values: [{ value: "high", label: "High" }],
  },
];

/**
 * `coAdministered`: decision.ts `DecisionOption.coAdministered`, the backbones the option's trials allowed beside the
 * drugs its intervention names, one list per backbone.
 */
export type SafetyOptionLite = {
  id: string; intervention: readonly string[]; branches: readonly Record<string, unknown>[]; coAdministered?: readonly (readonly string[])[];
};
type Lite = Parameters<typeof evaluateEligibilityLite>[0][number];
type Patient = Lite;

/**
 * An option's corpus drugs from its intervention keys (`interventionKey`), with every regimen id expanded and the drugs
 * of every strategy that names them (`strategy:<id>`, `STRATEGY_COMPONENTS_LITE`) added after the drugs.
 */
export function optionDrugsLite(intervention: readonly string[]): string[] {
  const drugs = intervention.filter((k) => !k.includes(":")).map((k) => k.replace(/\(.*\)$/, ""));
  const strategies = intervention.filter((k) => k.startsWith("strategy:")).flatMap((k) => STRATEGY_COMPONENTS_LITE[k.slice("strategy:".length).replace(/\(.*\)$/, "")] ?? []);
  return [...new Set([...drugs, ...strategies].flatMap((d) => [d, ...(REGIMEN_COMPONENTS_LITE[d] ?? [])]))];
}

/** patient-safety.ts `safetyRegimens`: the option's drugs once per declared backbone, with the backbone's drugs added. */
export function safetyRegimensLite(o: Pick<SafetyOptionLite, "intervention" | "coAdministered">): string[][] {
  const own = optionDrugsLite(o.intervention);
  if (!o.coAdministered?.length) return [own];
  return o.coAdministered.map((alt) => [...new Set([...own, ...alt.flatMap((d) => [d, ...(REGIMEN_COMPONENTS_LITE[d] ?? [])])])]);
}

function backboneMatchLite(o: SafetyOptionLite, match: GateLite["match"], fitness: boolean) {
  if (!o.coAdministered?.length) return undefined;
  const hits = safetyRegimensLite(o).map(r => match(r));
  const found = [...new Set(hits.flatMap(h => h?.drugs ?? []))];
  return found.length ? { drugs: found, severity: backboneSeverity(hits, fitness) } : undefined;
}

const allInLite = (values: unknown, set: readonly string[]): values is string[] =>
  Array.isArray(values) && values.length > 0 && values.every((v) => set.includes(v));
/** patient-safety.ts `preoperativeOnly`: every branch written only for the preoperative phase. No implication sets the phase. */
const preoperativeOnlyLite = (branches: readonly Lite[]) =>
  branches.length > 0 && branches.every((b) => allInLite(b.phase, ["neoadjuvant"]));

/**
 * patient-safety.ts `optionAlerts` for its assay gates: a negative plasma ctDNA result standing in for a tissue test on
 * a dimension the option is written on, and a PD-L1 result read against a cut-point with its assay stated. `readsOwn`:
 * the option's branches are written on the dimension; `readsModel`: the model's are.
 */
function assayAlertsLite(
  o: SafetyOptionLite, branches: readonly Lite[], open: boolean, patient: Patient,
  readsOwn: (d: string, value: unknown) => boolean, readsModel: (d: string, value: unknown) => boolean,
): SafetyAlertLite[] {
  const out: SafetyAlertLite[] = [];
  const specimen = patient.specimenSource;
  if (allInLite(specimen, ["plasma-ctdna-negative-tissue-untested"]) && !readsModel("specimenSource", specimen[0])) {
    for (const [d, negative] of Object.entries(ASSAY_LITE.negativeValues)) {
      if (!allInLite(patient[d], [negative]) || !readsOwn(d, negative)) continue;
      const written = branches.map((b) => b[d]).filter((v): v is string[] => Array.isArray(v));
      const restsOnNegative = open && written.some((vs) => vs.includes(negative));
      const ruledOut = !open && written.length > 0 && written.every((vs) => !vs.includes(negative));
      if (restsOnNegative || ruledOut) {
        out.push({ option: o.id, gate: "plasma-ctdna-negative", severity: "warning", dimension: "specimenSource", drugs: [], deferredToModel: false, basis: PLASMA_BASIS });
      }
    }
  }
  const assay = patient.pdl1Assay;
  if (Array.isArray(assay) && assay.length && !readsModel("pdl1Assay", assay[0])) {
    const used = ASSAY_LITE.pdl1Dimensions.filter((d) => Array.isArray(patient[d]) && (patient[d] as unknown[]).length && readsOwn(d, (patient[d] as unknown[])[0]));
    if (used.length) out.push({ option: o.id, gate: "pdl1-assay", severity: "warning", dimension: "pdl1Assay", drugs: [], deferredToModel: false, basis: PDL1_BASIS });
  }
  return out;
}

/** Whether these branches (and the model's situation, when given) are written on a dimension, implications included. */
function readsDimension(branches: readonly (readonly Lite[])[], situation: Lite | undefined, dimension: string, cancer: string, parents: ReadonlyMap<string, string>, value: string): boolean {
  return unreadDimensionsLite(branches, situation, { cancer, [dimension]: [value] } as Lite, parents).length === 0;
}

/**
 * The safety toggles worth showing for a decision: a gate that acts on a drug some option gives, on a dimension the
 * model's options are not already written on (the profile asks those itself).
 */
export function safetyTogglesFor(options: readonly SafetyOptionLite[], situation: Lite, parents: ReadonlyMap<string, string>): SafetyToggle[] {
  const branches = options.map((o) => o.branches as unknown as Lite[]);
  return SAFETY_TOGGLES.filter((t) => {
    const expanded = expandedGates.filter(g => g.dimension === t.dimension);
    if (expanded.length) {
      // These explicit safety facts can precede their inclusion in the eligibility mirror's dimension list.
      if (situation[t.dimension] || branches.some(bs => bs.some(b => b[t.dimension]))) return false;
      if (t.dimension === "pregnancyStatus" && options.some(o => radiotherapyItemsLite(o.intervention).length)) return true;
      return options.some(o => safetyRegimensLite(o).some(r => r.some(d => expanded.some(g => g.matches(d, o.id, o.intervention)))));
    }
    if (readsDimension(branches, situation, t.dimension, situation.cancer, parents, t.values[0].value)) return false;
    const gates = SAFETY_GATES_LITE.filter((g) => g.dimension === t.dimension);
    return options.some((o) => safetyRegimensLite(o).some((drugs) => gates.some((g) => g.match(drugs, undefined, o.intervention))));
  });
}

export type SafetyAlertLite = { option: string; gate: SafetyGateLiteId; severity: SafetySeverityLite; dimension: string; drugs: string[]; deferredToModel: boolean; basis: string; trigger?: { values: string[] } };

/** Attributed prior toxicities still matter when another criterion already excludes the option. */
export function rechallengeAlerts(
  option: string, regimens: readonly (readonly string[])[], atoms: SafetyAtomsLite, checkpoint: readonly string[],
) {
  const alerts = [];
  for (const rule of Object.values(RECHALLENGE_RULES)) {
    const trigger = firstAtomTrigger(rule.anyOf, atoms);
    if (!trigger) continue;
    const drugs = rule.drugs.filter(d => regimens.some(r => r.includes(d)));
    if (!drugs.length) continue;
    const mandatory = regimens.every(r => drugs.some(d => r.includes(d)));
    const detail = mandatory ? rule.detail : `Only some regimens include this drug. ${rule.detail}`;
    alerts.push({
      option, ...trigger, drugs, gate: rule.gate, kind: "contraindication" as const,
      severity: mandatory ? rule.severity : "warning" as const, deferredToModel: false, detail, basis: `${detail} ${rule.basis}`,
    });
  }
  return [...alerts, ...checkpointRechallengeAlerts(option, regimens, atoms, checkpoint)];
}

/** Trial ineligibility cannot erase a prior checkpoint toxicity. Only mandatory exposure blocks the option. */
export function checkpointRechallengeAlerts(
  option: string, regimens: readonly (readonly string[])[], atoms: SafetyAtomsLite, checkpoint: readonly string[],
) {
  const trigger = firstAtomTrigger(CHECKPOINT_HOLD, atoms);
  if (!trigger) return [];
  const drugs = [...new Set(regimens.flat())].filter(d => checkpoint.includes(d));
  if (!drugs.length) return [];
  const mandatory = regimens.every(r => r.some(d => drugs.includes(d)));
  const detail = checkpointReviewDetail(drugs, atoms);
  return [{
    option, ...trigger, drugs, gate: "checkpoint-rechallenge" as const, kind: "contraindication" as const,
    severity: mandatory ? "hold" as const : "warning" as const, deferredToModel: false, detail, basis: `${detail} ${CHECKPOINT_BASIS}`,
  }];
}

/** The timeline distinguishes simultaneous exposure from a list of possible alternatives.
 * Only its explicit conflict atom requires a hold. Screen every drug the option may give. */
export function atomReviewAlerts(
  option: string, regimens: readonly (readonly string[])[], atoms: SafetyAtomsLite,
  sensitive: (drug: string) => boolean, cyp3a4Comedication?: string | readonly string[],
) {
  const drugs = [...new Set(regimens.flat())];
  const alerts = [];
  const units = numLite(atoms, "priorBleomycinUnits");
  if (units !== undefined && units > BLEOMYCIN_REVIEW_UNITS && drugs.includes("bleomycin")) {
    alerts.push({
      option, gate: "bleomycin-cumulative" as const, dimension: "priorBleomycinUnits" as const, values: [String(units)],
      drugs: ["bleomycin"], severity: "warning" as const, kind: "contraindication" as const, deferredToModel: false,
      basis: BLEOMYCIN_BASIS, detail: `Recorded cumulative bleomycin dose of ${units} units. ${BLEOMYCIN_REVIEW}`,
    });
  }
  for (const rule of GENOTYPE_REVIEWS) {
    const value = atoms[rule.atom];
    if (typeof value !== "string" || !rule.values.some(v => v === value) || !drugs.includes(rule.drug)) continue;
    alerts.push({
      option, gate: rule.gate, dimension: rule.atom, values: [value], drugs: [rule.drug], severity: "warning" as const,
      kind: "contraindication" as const, deferredToModel: false, basis: rule.basis, detail: `${rule.gene} ${value}. ${rule.basis}`,
    });
  }
  if (atoms.cyp3a4ComedicationConflict === "hold") {
    const found = drugs.filter(sensitive);
    if (found.length) alerts.push({
      option, gate: "comedication-conflict" as const, dimension: "cyp3a4Comedication" as const, values: cypConflictValues(cyp3a4Comedication),
      drugs: found, severity: "hold" as const, kind: "contraindication" as const, deferredToModel: false,
      basis: CYP_CONFLICT_REVIEW, detail: `${found.join(", ")}. ${CYP_CONFLICT_REVIEW}`,
    });
  }
  return alerts;
}

export type SafetyAtomsLite = { readonly [quantity: string]: number | string | undefined };

/**
 * `contraindicationAlertsFor` (patient-safety.ts) for the drug gates above: for every option the person is not ruled out
 * of, each gate whose dimension the person states only values it acts on, that the option's own branches leave open,
 * and that matches the option's drugs. A gate on a dimension other options are written on warns instead of excluding.
 */
export function safetyAlertsLite(
  options: readonly SafetyOptionLite[],
  situation: Lite,
  patient: Patient,
  parents: ReadonlyMap<string, string>,
  atoms?: SafetyAtomsLite,
): SafetyAlertLite[] {
  const allBranches = options.map((o) => o.branches as unknown as Lite[]);
  const measured = measuredSafetyFacts(atoms ?? {}, patient);
  const safetyPatient: Patient = {
    ...patient, ...measured.facts, ...(homozygous28(atoms?.ugt1a1Genotype) ? { ugt1a1Genotype: ["homozygous-28"] } : {}),
  };
  const out: SafetyAlertLite[] = [];
  // Keep the profile toggles separate from gates that screen externally supplied facts.
  const setting = { cancer: patient.cancer ?? situation.cancer, parents };
  const hepaticBand = measuredHepaticBand(patient, atoms);
  const gates: GateLite[] = [
    ...SAFETY_GATES_LITE, ...HEPATIC_FITNESS_GATES, ...SCREEN_GATES_LITE,
    ...STATED_CYP3A4_LITE.map(gate => ({ ...gate, match: (drugs: readonly string[]) => gate.match(drugs, setting) })),
    ...FITNESS_GATES,
  ];
  const active = expandedGates.filter(gate => {
    const values = safetyPatient[gate.dimension];
    return Array.isArray(values) && values.some(v => gate.when.includes(v)) && !values.some(v => gate.unless?.includes(v));
  });
  const pregnant = Array.isArray(patient.pregnancyStatus) && patient.pregnancyStatus.length > 0 && patient.pregnancyStatus.every(v => v === "pregnant");
  const reads = (bs: readonly (readonly Lite[])[], s: Lite | undefined, d: string, value: unknown) => readsDimension(bs, s, d, patient.cancer, parents, String(value));
  for (const o of options) {
    const drugs = optionDrugsLite(o.intervention);
    const fields = radiotherapyItemsLite(o.intervention);
    const branches = o.branches as unknown as Lite[];
    // As evaluateDecision does, an indeterminate assay is no result for an option written on a definite one: it leaves
    // the option open, so its safety screen still speaks (patient-safety.ts `assayResolvedPatient`).
    const open = evaluateEligibilityLite(branches, withoutIndeterminateLite(patient, branches), parents).eligibility !== "ineligible";
    // The assay gates read the option's evidence, not its drugs, and speak for a closed option too (patient-safety.ts).
    out.push(...assayAlertsLite(o, branches, open, patient, (d, v) => reads([branches], undefined, d, v), (d, v) => reads(allBranches, situation, d, v)));
    const regimens = o.coAdministered?.length ? safetyRegimensLite(o) : [drugs];
    if (atoms) out.push(...rechallengeAlerts(o.id, regimens, atoms, DRUG_LISTS_LITE.checkpoint));
    if (!open) continue;
    out.push(...labelSpecificSafetyAlerts(o.id, regimens, atoms, patient, undefined, strategyAlternativesLite(o.intervention)));
    // A preoperative option for disease stated unresectable, where neither the option nor the model reads resectability.
    const resectability = patient.resectability;
    if (allInLite(resectability, UNRESECTABLE_LITE) && !reads(allBranches, situation, "resectability", resectability[0]) && preoperativeOnlyLite(branches)) {
      out.push({ option: o.id, gate: "preoperative-unresectable", severity: "contraindicated", dimension: "resectability", drugs, deferredToModel: false, basis: PREOPERATIVE_BASIS });
    }
    if (!drugs.length && !o.coAdministered?.length && !fields.length) continue;
    const fitness = new Set<string>();
    const screened = new Set<string>();
    for (const gate of gates) {
      // Severe fitness gates take priority over their broader fallback on the same dimension.
      if (gate.kind === "unverified-fitness" && fitness.has(gate.dimension)) continue;
      // As in the engine, the first screen gate of an id to match an option speaks for the id.
      if (SCREEN_GATE_SET.has(gate) && screened.has(gate.id)) continue;
      const reading = atoms && organScreenLite.clearance(gate.id, atoms.creatinineClearanceMlMin);
      const values = reading?.values ?? (hepaticBand && readsMeasuredHepaticBand(gate.id) ? hepaticBand : safetyPatient[gate.dimension]);
      if (!Array.isArray(values) || !values.length || (!reading && !values.every((v) => gate.when.includes(v)))) continue;
      if (readsDimension([branches], undefined, gate.dimension, patient.cancer, parents, String(values[0]))) continue;
      const stated = values.map(String);
      const match = (regimen: readonly string[]) => {
        const read = gate.systemicOnly ? regimen.filter(d => !topicalDrugs(o).includes(d)) : regimen;
        return read.length ? gate.match(read, stated, o.intervention, reading?.n, topicalDrugs(o)) : undefined;
      };
      const own = match(drugs);
      const m = own ?? backboneMatchLite(o, match, gate.kind === "unverified-fitness");
      if (!m) continue;
      if (gate.kind === "unverified-fitness") fitness.add(gate.dimension);
      if (SCREEN_GATE_SET.has(gate)) screened.add(gate.id);
      const deferred = readsDimension(allBranches, situation, gate.dimension, patient.cancer, parents, String(values[0]));
      const activeIld = gate.dimension === "priorIld" && measured?.activeIld;
      const tip = gate.id === "neuropathy" && isPenileTip(situation.cancer, drugs);
      const basis = tip ? TIP_NEUROPATHY_BASIS : activeIld ? ACTIVE_ILD_BASIS : gate.id === "neuropathy" && m.drugs.includes("cabazitaxel") ? CABAZITAXEL_NEUROPATHY_BASIS : gate.basis;
      const severity = deferred ? "warning" : tip || (activeIld && own) ? "hold" : m.severity;
      out.push({ option: o.id, gate: gate.id, severity, dimension: gate.dimension, drugs: m.drugs, deferredToModel: deferred, basis,
        ...(gate.dimension === "cyp3a4Comedication" ? { trigger: { values: stated } } : {}) });
    }
    if (organScreenLite.hasInputs(patient, atoms))
      out.push(...organScreenLite.alerts(o.id, regimens, patient, atoms, out, strategyAlternativesLite(o.intervention)));
    if (hepaticBand) out.splice(0, out.length, ...withoutRepeatedHepatic(out, o.id));
    if (active.length) {
      const expanded = o.coAdministered?.length ? [...new Set(safetyRegimensLite(o).flat())] : drugs;
      for (const gate of active) {
        const found = expanded.filter(d => gate.matches(d, o.id, o.intervention));
        if (found.length) out.push({ option: o.id, gate: gate.id, severity: gate.severity, dimension: gate.dimension, drugs: found, deferredToModel: false, basis: gate.basis });
      }
    }
    if (pregnant && fields.length) {
      const cancer = typeof situation.cancer === "string" ? situation.cancer : undefined;
      out.push({
        option: o.id, gate: "pregnancy-radiotherapy", severity: fields.some((f) => pelvicLite(f, cancer) || abdominalLite(f)) ? "contraindicated" : "hold",
        dimension: "pregnancyStatus", drugs: fields, deferredToModel: false, basis: RADIOTHERAPY_PREGNANCY_BASIS_LITE,
      });
    }
    out.push(...ddiWarnings(o.id, regimens, safetyPatient, undefined, atoms));
    if (atoms) {
      out.push(...atomReviewAlerts(o.id, regimens, atoms, d => STATED_CYP3A4_LITE.some(g => g.match([d], setting)), patient.cyp3a4Comedication));
      out.push(...measuredAlertsLite(o, patient, atoms));
    }
  }
  return out;
}
