import { FITNESS_GATES, HEPATIC_FITNESS_GATES, REGIMEN_COMPONENTS as REGIMEN_COMPONENTS_LITE, topicalDrugs } from "@/lib/reasoning/safety-fitness";
import { organScreenLite, type OrganGate } from "./ReasoningWorkbenchSafetyOrgan";
import { ddiWarnings, STATED_CYP3A4_LITE, type DdiGate } from "./ReasoningWorkbenchSafetyDdi";
import { evaluateEligibilityLite, unreadDimensionsLite, withoutIndeterminateLite } from "@/lib/reasoning/eligibility";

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
  | OrganGate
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
  | "dpyd-deficiency" | "ugt1a1-homozygous" | "qt-prolongation" | "platinum-free-interval";

export { REGIMEN_COMPONENTS_LITE };

/** intervention.ts `STRATEGY_COMPONENTS`: the drugs a strategy that names them gives, by its id. */
export const STRATEGY_COMPONENTS_LITE: { readonly [strategy: string]: readonly string[] } = {
  "physician-choice-cabozantinib-or-vandetanib": ["cabozantinib", "vandetanib"],
  "pet-guided-brecadd": ["brentuximab-vedotin", "etoposide", "cyclophosphamide", "doxorubicin", "dacarbazine", "dexamethasone"],
  "pet-guided-escalated-beacopp": ["bleomycin", "etoposide", "doxorubicin", "cyclophosphamide", "vincristine", "procarbazine", "prednisone"],
  "switch-to-escalated-beacopp": ["bleomycin", "etoposide", "doxorubicin", "cyclophosphamide", "vincristine", "procarbazine", "prednisone"],
  "two-cycles-abvd": ["doxorubicin", "bleomycin", "vinblastine", "dacarbazine"],
  "four-cycles-abvd": ["doxorubicin", "bleomycin", "vinblastine", "dacarbazine"],
};

/** patient-safety.ts `CHECKPOINT_INHIBITORS`, `ANTHRACYCLINES`, `HER2_DIRECTED`, `LVEF_LABELLED`, `NEUROTOXIC`, `ILD_HIGH_RISK_ADCS`, `ILD_LABELLED`. */
export const DRUG_LISTS_LITE = {
  checkpoint: ["pembrolizumab", "nivolumab", "atezolizumab", "durvalumab", "avelumab", "cemiplimab", "dostarlimab", "ipilimumab", "tremelimumab", "relatlimab", "tislelizumab", "sugemalimab", "retifanlimab", "camrelizumab", "toripalimab", "sintilimab"],
  anthracyclines: ["doxorubicin", "epirubicin", "daunorubicin", "idarubicin"],
  her2Directed: ["trastuzumab", "pertuzumab", "trastuzumab-emtansine", "trastuzumab-deruxtecan", "zanidatamab"],
  lvefLabelled: ["trametinib", "ripretinib", "ponatinib"],
  neurotoxic: ["oxaliplatin", "paclitaxel", "nab-paclitaxel", "docetaxel", "enfortumab-vedotin", "bortezomib", "cisplatin", "vincristine", "brentuximab-vedotin", "polatuzumab-vedotin"],
  ildAdcs: ["trastuzumab-deruxtecan", "datopotamab-deruxtecan"],
  ildLabelled: ["osimertinib", "gefitinib", "erlotinib", "afatinib", "lazertinib", "palbociclib", "ribociclib", "abemaciclib", "alpelisib", "gemcitabine", "bleomycin"],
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

export const SAFETY_GATES_LITE: readonly GateLite[] = [
  ...organScreenLite.bandGates,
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
    id: "cardiac-lvef", dimension: "cardiacFunction", when: ["lvef-reduced"], match: hit([...DRUG_LISTS_LITE.anthracyclines, ...DRUG_LISTS_LITE.her2Directed], "hold"),
    basis: "Anthracyclines and HER2-directed drugs can reduce the left ventricular ejection fraction. With the fraction already reduced, they are not started without a cardiac review.",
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
    basis: "Interstitial lung disease or pneumonitis is a labelled warning of EGFR tyrosine kinase inhibitors, the CDK4/6 inhibitors, alpelisib, gemcitabine and bleomycin, sometimes fatal. A history of ILD or pneumonitis needs a pulmonary review and a plan for monitoring before one is started.",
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
  qtStartLimitMs: { ribociclib: 450, vandetanib: 450, quizartinib: 450, pacritinib: 480 } as { readonly [drug: string]: number },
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
    basis: "Ribociclib, vandetanib, quizartinib and pacritinib prolong the QT interval, and their US labels do not start treatment above a baseline corrected QT (DailyMed, read 2026-12-12). Kisqali: \"Initiate treatment with KISQALI only in patients with QTcF values less than 450 ms\"; Caprelsa: \"Do not start CAPRELSA treatment in patients whose QTcF interval is greater than 450 ms\"; Vanflyta: \"Do not initiate treatment with VANFLYTA or escalate the VANFLYTA dose if the QT interval corrected by Fridericia's formula (QTcF) is greater than 450 ms\"; Vonjo: \"Avoid use of VONJO in patients with a baseline QTc of >480 msec.\" A QTc above 480 ms is above every one of these limits, so it bars starting any of them. Electrolytes and other QT-prolonging medicines are reviewed and the ECG repeated before one is considered.",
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
];
const SCREEN_GATE_SET = new Set<GateLite>(SCREEN_GATES_LITE);

/** patient-safety.ts `QTC_PLAUSIBLE_MS`, `QT_MEASURED_BASIS` and the platinum-free interval's basis, word for word. */
export const QTC_PLAUSIBLE_MS_LITE = { min: 200, max: 900 } as const;
const QT_MEASURED_BASIS_LITE = "Ribociclib, vandetanib and quizartinib are not started when the baseline QTcF is above 450 ms, and pacritinib is avoided above 480 ms (the US labels of Kisqali, Caprelsa, Vanflyta and Vonjo; DailyMed, read 2026-12-12); Kisqali starts treatment only below 450 ms. Other drugs that prolong the QT interval (the interaction table, src/data/interactions.ts) need review above 480 ms, and nilotinib, which the Tasigna label withholds above 480 ms and contraindicates in long QT syndrome, is held there.";
const PLATINUM_FREE_BASIS_LITE = "Recurrence within six months of the last platinum dose is the conventional threshold of platinum resistance; evidence for a platinum regimen gathered in platinum-naive or platinum-sensitive people may not transfer.";
/** patient-safety.ts `num`: a number, or a numeric string, from the atoms. */
function numLite(atoms: SafetyAtomsLite | undefined, key: string): number | undefined {
  const v = atoms?.[key];
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : undefined;
}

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

export const SAFETY_SEVERITY_LABEL: Record<SafetySeverityLite, string> = {
  contraindicated: "Ruled out by a stated fact",
  hold: "On hold until reviewed",
  warning: "Caution",
};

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

/**
 * patient-safety.ts `backboneMatch`: a gate the option's own drugs leave silent, read against each declared backbone.
 * Always a warning; the drugs are those any backbone trips, in backbone order.
 */
function backboneMatchLite(o: SafetyOptionLite, match: GateLite["match"]): { drugs: string[]; severity: SafetySeverityLite } | undefined {
  if (!o.coAdministered?.length) return undefined;
  const found = [...new Set(safetyRegimensLite(o).flatMap((r) => match(r)?.drugs ?? []))];
  return found.length ? { drugs: found, severity: "warning" } : undefined;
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

export type SafetyAlertLite = { option: string; gate: SafetyGateLiteId; severity: SafetySeverityLite; dimension: string; drugs: string[]; deferredToModel: boolean; basis: string };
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
  const out: SafetyAlertLite[] = [];
  // Keep the profile toggles separate from gates that screen externally supplied facts.
  const setting = { cancer: patient.cancer ?? situation.cancer, parents };
  const gates: GateLite[] = [
    ...SAFETY_GATES_LITE, ...HEPATIC_FITNESS_GATES, ...SCREEN_GATES_LITE,
    ...STATED_CYP3A4_LITE.map(gate => ({ ...gate, match: (drugs: readonly string[]) => gate.match(drugs, setting) })),
    ...FITNESS_GATES,
  ];
  const active = expandedGates.filter(gate => {
    const values = patient[gate.dimension];
    return Array.isArray(values) && values.some(v => gate.when.includes(v)) && !values.some(v => gate.unless?.includes(v));
  });
  const pregnant = Array.isArray(patient.pregnancyStatus) && patient.pregnancyStatus.length > 0 && patient.pregnancyStatus.every(v => v === "pregnant");
  for (const o of options) {
    const drugs = optionDrugsLite(o.intervention);
    const fields = radiotherapyItemsLite(o.intervention);
    if (!drugs.length && !o.coAdministered?.length && !fields.length) continue;
    const branches = o.branches as unknown as Lite[];
    // As evaluateDecision does, an indeterminate assay is no result for an option written on a definite one: it leaves
    // the option open, so its safety screen still speaks (patient-safety.ts `assayResolvedPatient`).
    if (evaluateEligibilityLite(branches, withoutIndeterminateLite(patient, branches), parents).eligibility === "ineligible") continue;
    const fitness = new Set<string>();
    const screened = new Set<string>();
    for (const gate of gates) {
      // Severe fitness gates take priority over their broader fallback on the same dimension.
      if (gate.kind === "unverified-fitness" && fitness.has(gate.dimension)) continue;
      // As in the engine, the first screen gate of an id to match an option speaks for the id.
      if (SCREEN_GATE_SET.has(gate) && screened.has(gate.id)) continue;
      const reading = atoms && organScreenLite.clearance(gate.id, atoms.creatinineClearanceMlMin);
      const values = reading?.values ?? patient[gate.dimension];
      if (!Array.isArray(values) || !values.length || (!reading && !values.every((v) => gate.when.includes(v)))) continue;
      if (readsDimension([branches], undefined, gate.dimension, patient.cancer, parents, String(values[0]))) continue;
      const stated = values.map(String);
      const match = (regimen: readonly string[]) => {
        const read = gate.systemicOnly ? regimen.filter(d => !topicalDrugs(o).includes(d)) : regimen;
        return read.length ? gate.match(read, stated, o.intervention, reading?.n, topicalDrugs(o)) : undefined;
      };
      const m = match(drugs) ?? backboneMatchLite(o, match);
      if (!m) continue;
      if (gate.kind === "unverified-fitness") fitness.add(gate.dimension);
      if (SCREEN_GATE_SET.has(gate)) screened.add(gate.id);
      const deferred = readsDimension(allBranches, situation, gate.dimension, patient.cancer, parents, String(values[0]));
      out.push({ option: o.id, gate: gate.id, severity: deferred ? "warning" : m.severity, dimension: gate.dimension, drugs: m.drugs, deferredToModel: deferred, basis: gate.basis });
    }
    if (organScreenLite.hasInputs(patient, atoms))
      out.push(...organScreenLite.alerts(o.id, safetyRegimensLite(o), patient, atoms, out));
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
    out.push(...ddiWarnings(o.id, o.coAdministered?.length ? safetyRegimensLite(o) : [drugs], patient));
    if (atoms) out.push(...measuredAlertsLite(o, patient, atoms));
  }
  return out;
}
