/** Only pass validated branches and the small parent map needed by this decision. */
type SituationLite = {
  readonly cancer: string;
  readonly [key: string]: string | readonly string[] | undefined;
};

type SubtypeBranch = {
  readonly cancer: string;
  readonly melanomaPrimary?: string | readonly string[];
  readonly chlSetting?: string | readonly string[];
  readonly netGrade?: string | readonly string[];
  readonly allAge?: string | readonly string[];
  readonly allLineage?: string | readonly string[];
  readonly allPhStatus?: string | readonly string[];
};

function disjointValues(values: string | readonly string[] | undefined, allowed: readonly string[]): boolean {
  if (!values) return false;
  return typeof values === "string" ? !allowed.includes(values) : !values.some(v => allowed.includes(v));
}

/**
 * Parent links describe the disease family. A more specific diagnosis can contradict a treatment branch even if its
 * stage or numerical grade fits. Kept dependency-free here so the browser eligibility bundle stays isolated.
 */
export function excludesSubtype(branch: SubtypeBranch, cancer: string, parents?: ReadonlyMap<string, string>,
  analExtent?: string | readonly string[]): boolean {
  // These diagnoses share a navigation parent with glioblastoma, not its treatment branches.
  if (branch.cancer === "glioblastoma" && ["idh-mutant-astrocytoma", "oligodendroglioma", "dipg-dmg", "paediatric-low-grade-glioma"]
    .some(id => cancer === id || hasAncestor(cancer, id, parents))) return true;
  if (branch.cancer === "melanoma" && disjointValues(branch.melanomaPrimary, ["uveal"])
    && (cancer === "uveal-melanoma" || hasAncestor(cancer, "uveal-melanoma", parents))) return true;
  // Newly diagnosed local disease has no analExtent value. Only a stated metastatic contradiction rules it out
  // (a mixed set that still includes a non-metastatic extent is not a contradiction).
  if (branch.cancer === "localised-anal-cancer" && (analExtent === "metastatic" || statedWithin(analExtent, ["metastatic"]))) return true;
  // Bowen's disease is in situ, even if a conflicting invasive treatment setting is supplied.
  if (branch.cancer === "cutaneous-scc" && (branch as SituationLite).csccSetting && cancer === "bowens-disease") return true;
  // DCIS is non-invasive (AJCC 8th ed Stage 0 / Tis N0 M0). Exclude invasive Stage I–IV, systemic/metastatic phases,
  // invasive receptor-subtype branches, axillary nodal management, and invasive PMRT; keep local breast surgery/WBI.
  if (branch.cancer === "breast-cancer" && cancer === "ductal-carcinoma-in-situ") {
    const b = branch as SituationLite;
    if (b.clinicalStage || b.phase || b.receptorStatus || b.axillaryFinding || b.postMastectomyRisk) return true;
  }
  // Classic LCIS is a non-invasive high-risk marker removed from AJCC 8th ed TNM staging; invasive, metastatic,
  // axillary, and local carcinoma surgery/RT branches do not apply.
  if (branch.cancer === "breast-cancer" && cancer === "lobular-carcinoma-in-situ") return true;
  // Lung AIS (Tis, Stage 0) and MIA (T1mi, Stage IA1; AJCC 8th ed) do not inherit Stage IB–IV systemic, CRT, or
  // Stage II–III local branches; keep only Stage IA local surgical, SABR, and pre-treatment assessment options.
  if (branch.cancer === "nsclc" && cancer === "lung-adenocarcinoma-in-situ-and-minimally-invasive") {
    const b = branch as SituationLite;
    if (b.clinicalStage || b.phase || disjointValues(b.lungStage, ["IA"])) return true;
  }
  // Non-invasive IPMN cystic precursors sit under pancreatic for navigation; invasive PDAC pathways
  // (`pancreatic-first-decision`) apply to `ipmn-associated-carcinoma`, not cystic precursors.
  if (branch.cancer === "pancreatic" && cancer === "ipmn-cystic-precursors") return true;
  // Gallbladder carcinoma in situ / dysplasia (Tis, Stage 0) does not inherit unresectable or metastatic biliary
  // systemic regimens, while keeping gallbladder polyp/precursor ultrasound surveillance and cholecystectomy options.
  if ((branch.cancer === "gallbladder" || branch.cancer === "biliary-tract-cancer")
    && cancer === "gallbladder-carcinoma-in-situ-and-dysplasia") {
    const b = branch as SituationLite;
    if (b.phase || b.resectability) return true;
  }
  // CTCL sits under PTCL for navigation. Systemic nodal evidence must never follow that link into skin disease.
  if (branch.cancer === "peripheral-t-cell-lymphoma" && (branch as SituationLite).tclSetting) {
    const histology = (branch as SituationLite).tclHistology;
    if (cancer === "angioimmunoblastic-t-cell-lymphoma") return disjointValues(histology, ["tfh"]);
    if (cancer === "alk-positive-anaplastic-large-cell-lymphoma") return disjointValues(histology, ["alk-positive-alcl"]);
    if (cancer === "alk-negative-anaplastic-large-cell-lymphoma") return disjointValues(histology, ["alk-negative-alcl"]);
    return cancer !== branch.cancer;
  }
  if (branch.cancer === "gist") {
    const { gistGenotype, gistSetting } = branch as SituationLite;
    if (cancer === "gist-pdgfra-d842v") return disjointValues(gistGenotype, ["pdgfra-d842v"]);
    if (cancer === "gist-kit-exon-11") return disjointValues(gistGenotype, ["kit-exon-11"]);
    // Resistance implies prior imatinib, but does not identify the primary mutation.
    if (cancer === "gist-imatinib-resistant") {
      return disjointValues(gistSetting, ["after-imatinib", "after-imatinib-sunitinib", "after-imatinib-sunitinib-regorafenib"]);
    }
  }
  if (branch.cancer === "all-leukemia") {
    if (cancer === "all-infant") return disjointValues(branch.allAge, ["under-1"]);
    if (cancer === "all-paediatric-standard-risk") {
      return disjointValues(branch.allAge, ["1-to-2", "3-to-17"]) || disjointValues(branch.allLineage, ["b-cell"]);
    }
    if (cancer === "all-paediatric-ph-positive") {
      return disjointValues(branch.allAge, ["under-1", "1-to-2", "3-to-17"]) || disjointValues(branch.allPhStatus, ["ph-positive"]);
    }
  }
  const excluded = branch.cancer === "hodgkin-lymphoma" && branch.chlSetting
    ? "nodular-lymphocyte-predominant-hodgkin-lymphoma"
    : branch.cancer === "neuroendocrine" && branch.netGrade && !branch.netGrade.includes("poorly-differentiated")
      ? "extrapulmonary-nec"
      : undefined;
  if (!excluded || cancer === branch.cancer) return false;
  const seen = new Set<string>();
  for (let id: string | undefined = cancer; id && !seen.has(id); id = parents?.get(id)) {
    if (id === excluded) return true;
    seen.add(id);
  }
  return false;
}

const POST_SURGERY_PHASES = ["post-neoadjuvant", "adjuvant-after-primary-surgery", "extended-adjuvant"];
const COMPLETED_BREAST_PROCEDURES = new Set(["conservation", "mastectomy"]);

/**
 * Primary breast surgery choice branches (`mst-nsm`, `mst-ssm`, `mst-bct` in `mastectomy-type-decision`)
 * intentionally omit `phase` and `breastProcedure` so pre-surgery planning vignettes that omit those
 * dimensions remain eligible. When a patient explicitly states a post-surgery `phase` or an already-completed
 * `breastProcedure` (`conservation`, `mastectomy`), primary mastectomy/conservation choice branches are ruled out.
 *
 * `post-neoadjuvant` does not say whether the operation is done. Without surgical pathology or a completed procedure the
 * choice is `open`: it turns on `breastProcedure`, as it does in `breast-surgery-decision`. After conservation with a close
 * margin, `evaluateDecision` reopens the choice, because the margin is a chart measurement this file does not see.
 */
function primaryBreastSurgeryChoice(branch: SituationLite, patient: SituationLite): "past" | "open" | undefined {
  if (branch.cancer !== "breast-cancer" || branch.phase || branch.breastProcedure) return;
  if (!branch.clinicalStage) return;
  if (branch.surveillanceContext || branch.fertilityGoal || branch.contralateralRisk || branch.germlineBrca) return;
  const extraKeys = Object.keys(branch).filter(k => k !== "cancer" && k !== "clinicalStage");
  const isPrimarySurgeryChoice =
    extraKeys.length === 0 ||
    extraKeys.every(k => k === "tumourToNippleDistance" || k === "nippleMargin" || k === "conservationWithRt");
  if (!isPrimarySurgeryChoice) return;
  if (Array.isArray(patient.breastProcedure) && patient.breastProcedure.includes("planning")) return;
  const proc = patient.breastProcedure;
  if (Array.isArray(proc) && proc.length > 0 && proc.every(v => COMPLETED_BREAST_PROCEDURES.has(v))) return "past";
  if (statedOperated(patient)) return "past";
  return !proc && statedWithin(patient.phase, POST_SURGERY_PHASES) ? "open" : undefined;
}

export const excludesPostSurgeryPrimaryBreast = (branch: SituationLite, patient: SituationLite): boolean =>
  primaryBreastSurgeryChoice(branch, patient) === "past";

/** A breast surgery choice that turns on whether the operation is done, which the patient's phase leaves open. */
export const awaitsBreastProcedure = (branch: SituationLite, patient: SituationLite): boolean =>
  primaryBreastSurgeryChoice(branch, patient) === "open";

/** The phase, with surgical pathology where the phase alone does not settle it, says the operation is done. */
const statedOperated = (patient: SituationLite): boolean => statedWithin(patient.phase, RESECTED_PHASES)
  || (statedWithin(patient.phase, POST_SURGERY_PHASES)
    && Boolean(patient.pathologicResponse || patient.residualNodes || patient.postNeoadjuvantPathNodes));

type EligibilityLite = {
  eligibility: "applies" | "ineligible" | "undetermined";
  missingDimensions: string[];
};

// The union of open branches must follow schema order, even for differently ordered
// projections. Mirror only the names here. A parity test guards the ordering.
const dimensions = [
  "receptorStatus", "clinicalStage", "phase", "pathologicResponse", "neoadjuvantImmunotherapy",
  "neoadjuvantPlatinum", "neoadjuvantAnthracyclineTaxane", "germlineBrca", "intrinsicSubtype",
  "residualNodes", "ctdna", "adjuvantImmunotherapy", "disease",
  "hormoneReceptor", "neoadjuvantHer2Therapy", "adjuvantHer2Therapy", "driverAlteration", "pdl1TumourCells",
  "nsclcCrt", "lungStage", "stagingEdition", "adjuvantChemotherapy", "axillaryNodes", "ki67",
  "histologicGrade", "primarySite", "stageIIIRiskGroup", "stageIIRisk", "mismatchRepair",
  "primarySide", "rasStatus", "brafStatus", "her2Status", "priorCrcLines", "crcMountaineerPrior", "crcRaiseProgression", "crcTripletFitness",
  "priorRafMekEgfr", "priorKrasG12c", "crcChemoRefractory", "crcSalvage",
  "rectalRapidoRisk", "rectalProdige23", "rectalProspect", "rectalResponse", "rectalStageIIIPreop",
  "ageBand", "baselineNodalStatus", "postNeoadjuvantClinicalNodes", "postNeoadjuvantPathNodes",
  "axillaryStagingMethod", "breastB51Criteria", "breastSupremoRisk",
  "breastProcedure", "mastectomyType", "tumourToNippleDistance", "nippleMargin",
  "breastFocality", "contralateralRisk", "conservationWithRt", "axillaryFinding", "breastRtOmission",
  "postMastectomyRisk", "wholeBreastRtWithSystemic", "breastRtField", "breastRtSchedule",
  "breastReconstruction", "concurrentSystemicRt", "bccRisk", "bccSubtype", "bccPresentation",
  "bccSite", "bccExcision", "prostateCpg", "radicalTreatment", "resectability",
  "performanceStatus", "treatmentFitness", "obstructiveJaundice", "polypSizeBand", "polypRiskFactors",
  "polypGrowth", "polypSymptoms", "polypSurgery", "hrdStatus", "tumourBrca",
  "platinumResponse", "firstLineBevacizumab", "ovarianGrade", "ovarianSurgery", "gallbladderT",
  "cysticDuctMargin", "gallbladderOperation", "gallbladderInvasion", "esr1Mutation", "pi3kAktPten",
  "her2LowStatus", "gallbladderSpill", "pdl1Cps", "checkpointEligibility", "her2Expression",
  "nsclcHistology", "lorlatinibProgression", "mgmtMethylation", "gbmAgeGroup", "gbmSetting", "cnsMetastasisStatus",
  "prostateDiseaseState", "metastaticVolume", "mhspcPresentation", "latitudeRisk", "priorArpi",
  "priorTaxane", "arpiProgression", "psmaPet", "hrrAlteration",
  "platinumFitness", "urothelialPathology", "urothelialNac", "urothelialMargins",
  "adjuvantCisplatin", "javelinPdL1", "urothelialFirstLine", "brafV600",
  "melanomaNodalPresentation", "melanomaPrimary", "imdcRisk", "rccHistology",
  "rccTCellInflamedGep", "rccAngiogenesisSignature",
  "dlbclLine", "dlbclIpi", "dlbclRelapseTiming", "transplantEligibility", "dlbclCellOfOrigin", "priorCarT",
  "myelomaSetting", "myelomaTransplant", "myelomaAge", "myelomaFrailty", "priorMyelomaLines",
  "lenalidomideRefractory", "myelomaExposure", "lastRegimenRefractory", "priorBcma",
  "gastricHer2", "gastricCps", "cldn182",
  "hccSetting", "childPugh", "hccVarices", "hccGiBleeding",
  "menopausalStatus", "fertilityGoal", "endometrialHistory", "cervicalCps", "cervicalFigo2014", "cervicalFigo2008",
  "surveillanceContext",
  "biliaryProgression", "priorBiliaryLines", "idh1Mutation", "fgfr2Alteration",
  "biliaryHer2", "priorIdhInhibitor", "priorSelectiveFgfrInhibitor", "priorHer2Targeted",
  "renalFunction", "cardiacFunction", "baselineNeuropathy", "priorIld", "specimenSource", "pdl1Assay",
  "hepaticFunction", "varicesBleedingRisk", "dpydStatus", "ugt1a1Genotype", "baselineQtc", "hbvStatus", "immuneHistory", "cyp3a4Comedication",
  "hnsccCps", "hnsccPlatinumStatus", "hnsccPathway", "hnsccCisplatinFitness", "hnsccSmokingRisk",
  "oesophagealHistology", "oesophagealPretreatment", "oesophagealMargins", "oesophagealPathology", "oesophagealCps", "oesophagealTap",
  "cllLine", "cllFitness", "cllTp53Status", "cllIghvStatus", "cllPriorTargeted",
  "amlSetting", "amlOrigin", "flt3Status", "kmt2aNpm1Status", "amlTransplantCandidate",
  "sclcTreatmentPoint", "sclcPriorLines",
  "folateReceptorAlpha", "ovarianHer2", "priorParpInhibitor", "priorBevacizumab",
  "flSetting", "flRituximab", "flPriorChemoimmunotherapy", "mclLine", "mclFrontlineGroup", "mclPriorTargeted",
  "chlSetting", "chlAge", "chlPetAfterAbvd", "chlPriorCheckpoint", "chlPriorBv",
  "thyroidHistology", "thyroidSurgery", "dtcPathT", "dtcNodes", "raiRefractory", "thyroidPriorTki", "mtcRetStatus", "thyroidDiseaseCourse",
  "netSetting", "netPrimary", "netGrade", "netKi67", "netSstr", "netFunctional", "netPriorOctreotide", "netCabinetPrior", "netPriorPrrt",
  "mesoSetting", "mesoHistology", "mesoSurgicalFitness", "mesoBevacizumab", "mesoCheckpointHistory",
  "allSetting", "allLineage", "allPhStatus", "allMrd", "allAge",
  "cyp2d6Comedication", "pregnancyStatus", "primaryReceptorStatus", "metastaticReceptorStatus",
  "gistGenotype", "gistSetting", "gistResistance",
  "cmlSetting", "cmlMutation", "cmlTfrHistory", "cmlMonitoring",
  "stsHistology", "stsSetting", "stsHla", "stsMageA4", "stsPriorBackbone", "stsAngiogenesisInhibitor",
  "mfRisk", "mfPlatelets", "mfAnaemia", "mfPriorJak", "pvRisk", "pvHydroxyurea", "pvSpleen", "pvPhlebotomy",
  "csccSetting", "mccSetting", "mccPriorSystemic",
  "npcSetting", "npcRiskGroup", "npcPriorSystemic", "npcPriorPd1",
  "analExtent", "analPriorPd1", "analHsilPopulation",
  "tgctSetting", "tgctLvi", "tgctNodeSize", "tgctIgcccg", "tgctMarkerDecline", "tgctBleomycin", "tgctFirstLineResponse",
  "anticoagulation", "bleedingRisk",
  "boneSarcomaSetting", "osteosarcomaResponse", "osteosarcomaMtpGroup", "boneSarcomaAge",
  "idhgGrade", "idhgPriorTherapy", "idhgTumourRemaining", "idhgTreatmentNeed", "idhgRisk",
  "wmSetting", "wmMyd88",
  "umSetting", "umTumourSize", "umHlaA0201", "umLiverSpread", "umLiverInvolvement", "umPriorTherapy",
  "lungSurgeryStance", "lungFunctionAssessment",
  "tclSetting", "tclCd30", "tclAge", "tclTransplant", "tclHistology", "tclSkinStage", "tclBexarotene",
  "accSetting", "accResectionMargin", "accKi67", "accStage", "accPriorPlatinum",
  "pcnslSetting", "pcnslAge", "pcnslFitness", "pcnslInduction", "pcnslResponse",
  "ksType", "ksStage", "ksArt", "ksExtent", "ksPriorSystemic", "ksGraft",
  "acidReducer", "pgpComedication", "cyp2c8Comedication", "cyp1a2Comedication", "anc", "platelets", "her2Reflex",
  "thymicHistology", "thymicSetting", "thymicOctreotideScan", "thymicCheckpointHistory",
  "gtnSetting", "gtnCourse", "gtnInterval",
  "nmibcRisk", "nmibcBcgStatus", "nmibcSurgery", "nmibcInstillation",
  "cupPattern", "cupCourse", "cupChemotherapy", "cupMarker",
  "nblSetting", "nblPhase", "nblPostAntibodyResponse",
  "egctCourse", "egctHistology", "egctRisk", "egctBleomycin",
  "salivarySetting", "salivaryAr", "salivaryHer2", "salivaryNtrk", "salivaryPrior",
  "penileHistology", "penileSetting", "penilePrior", "penileMarker",
  "vulvarHistology", "vulvarSetting", "vulvarEarlyTumour", "vulvarSentinelNode", "vulvarPriorDrugTreatment",
];

// Situations are sparse. Visit only stated keys when screening a branch, retaining
// the schema allow-list here and the schema order at each public output below.
const dimensionNames = new Set(dimensions);

/** Exhaustive quantity dimensions whose full-domain restriction equals leaving the dimension open. */
const EXHAUSTIVE_DOMAIN_SIZE: Record<string, number> = {
  axillaryNodes: 3,
  ageBand: 2,
  polypSizeBand: 3,
  gbmAgeGroup: 2,
};

function hasAncestor(id: string, ancestor: string, parents?: ReadonlyMap<string, string>) {
  const seen = new Set([id]);
  for (let p = parents?.get(id); p && !seen.has(p); p = parents?.get(p)) {
    if (p === ancestor) return true;
    seen.add(p);
  }
  return false;
}

/** Mirror normalizeSituation from situation.ts without pulling schema libraries into client bundles. */
function normalizeLite(s: SituationLite, parents?: ReadonlyMap<string, string>): Record<string, readonly string[] | undefined> {
  const out: Record<string, readonly string[] | undefined> = {};
  for (const d of Object.keys(s)) {
    if (!dimensionNames.has(d)) continue;
    const v = s[d];
    if (!Array.isArray(v)) continue;
    if (EXHAUSTIVE_DOMAIN_SIZE[d] && v.length >= EXHAUSTIVE_DOMAIN_SIZE[d]) continue;
    out[d] = v;
  }
  // Declared implications + contrapositives (mirrors situation/comparison.ts DIMENSION_IMPLICATIONS).
  const applySteps = (steps: { from: "resectability" | "clinicalStage" | "gtnSetting"; within: readonly string[]; to: "resectability" | "clinicalStage" | "gtnSetting"; values: readonly string[] }[]) => {
    for (let changed = true; changed;) {
      changed = false;
      for (const step of steps) {
        const from = out[step.from];
        if (!from || !from.every(v => step.within.includes(v))) continue;
        const cur = out[step.to];
        const next = (cur ?? IMPLICATION_DOMAINS[step.to]).filter(v => step.values.includes(v));
        if (!next.length || (cur && next.length === cur.length)) continue;
        out[step.to] = next;
        changed = true;
      }
    }
  };
  if (s.cancer === "pancreatic" || hasAncestor(s.cancer, "pancreatic", parents)) {
    applySteps([
      { from: "resectability", within: ["metastatic"], to: "clinicalStage", values: ["IV"] },
      { from: "clinicalStage", within: ["I", "II", "III"], to: "resectability", values: ["resectable", "borderline", "locally-advanced"] },
      { from: "clinicalStage", within: ["IV"], to: "resectability", values: ["metastatic"] },
      { from: "resectability", within: ["resectable", "borderline", "locally-advanced"], to: "clinicalStage", values: ["I", "II", "III"] },
    ]);
  }
  if (s.cancer === "gestational-trophoblastic" || hasAncestor(s.cancer, "gestational-trophoblastic", parents)) {
    applySteps([
      { from: "clinicalStage", within: ["IV"], to: "gtnSetting", values: ["high", "induction", "pstt-local", "pstt-spread", "other"] },
      { from: "gtnSetting", within: ["low", "upper-low", "adverse"], to: "clinicalStage", values: ["I", "II", "III"] },
    ]);
  }
  return out;
}

/**
 * Assay results that are not results (patient-safety.ts imports this as `INDETERMINATE_ASSAY_VALUES`): the test ran and
 * could not classify the tumour. Kept here, dependency-free, so the browser and the engine read one list.
 */
export const INDETERMINATE_ASSAY_VALUES_LITE = { mgmtMethylation: ["indeterminate"] } as const satisfies { readonly [dimension: string]: readonly string[] };

/**
 * patient-safety.ts `assayResolvedPatient`, for the assays alone: a stated result every value of which is indeterminate
 * is withdrawn, so an option written on a definite result is undetermined on it rather than ruled out, unless one of
 * this option's own branches is written on the indeterminate value (CheckMate 548 enrolled indeterminate MGMT).
 * `evaluateDecision` applies it per option before eligibility, and so does the browser's safety screen; this module's
 * `evaluateEligibilityLite` stays the mirror of the situation-level `eligibilityOf`, which does not.
 */
export function withoutIndeterminateLite<P extends SituationLite>(patient: P, optionBranches: readonly SituationLite[]): P {
  let out = patient;
  for (const [d, values] of Object.entries(INDETERMINATE_ASSAY_VALUES_LITE) as [string, readonly string[]][]) {
    const stated = patient[d];
    if (!Array.isArray(stated) || !stated.length || !stated.every(v => values.includes(v))) continue;
    if (optionBranches.some(b => {
      const written = b[d];
      return Array.isArray(written) ? written.some(v => values.includes(v)) : typeof written === "string" && values.includes(written);
    })) continue;
    const copy: Record<string, unknown> = { ...out };
    delete copy[d];
    out = copy as P;
  }
  return out;
}

const LOCAL_PHASES = ["neoadjuvant", "post-neoadjuvant", "adjuvant-after-primary-surgery", "extended-adjuvant", "primary-prevention"];
const SPREAD_PHASES = ["metastatic-first-line", "metastatic-later-line", "metastatic-maintenance"];
const RESECTED_PHASES = ["adjuvant-after-primary-surgery", "extended-adjuvant"];

/** Families whose local-only care-setting rules check stage/spread. Stage IV means distant spread in all except prostate (AJCC stage IVA prostate is N1 M0 regional nodes). */
const CARE_SETTING_FAMILIES = ["breast-cancer", "nsclc", "sclc", "prostate", "colorectal"];

/** Diagnoses that themselves state spread, or (prostate) that the first local treatment choice is behind the patient. */
const SPREAD_DIAGNOSES = [
  "tnbc-metastatic", "her2-low-metastatic-breast-cancer", "her2-positive-breast-brain-metastases", "hr-positive-metastatic-post-cdk46",
  "prostate-mhspc", "prostate-mcrpc", "prostate-nmcrpc", "prostate-bcr",
];

/** Values that state localised or fully resected disease, in the dimensions whose other values state spread. */
const LOCAL_SETTINGS: Readonly<Record<string, readonly string[]>> = {
  umSetting: ["primary-localised"],
  penileSetting: ["superficial", "invasive-glans", "extensive", "cn0-low", "cn0-intermediate", "cn0-high", "mobile", "bulky-mobile"],
  salivarySetting: ["resectable", "high-risk", "close", "resected-acc"],
  vulvarSetting: ["early-groin-staging", "node-positive-after-groin-surgery"],
  tgctSetting: ["stage-i"],
  mccSetting: ["completely-resected"],
  csccSetting: ["resectable-before-surgery", "high-risk-resected-irradiated"],
  thymicSetting: ["resected-ii-iii"],
  accSetting: ["resected"],
  stsSetting: ["high-risk-limb-trunk", "resectable-retroperitoneal"],
  gistSetting: ["resected-high-risk"],
  hccSetting: ["high-risk-after-resection", "high-risk-after-ablation"],
  npcSetting: ["locoregionally-advanced-untreated", "after-induction-chemoradiotherapy"],
  boneSarcomaSetting: ["localised-at-diagnosis", "localised-after-map-and-surgery", "high-risk-localised-after-vide"],
  mesoSetting: ["resectable-after-induction"],
  gallbladderOperation: ["after-cholecystectomy", "after-definitive-resection"],
  bccRisk: ["low", "high"],
  nmibcRisk: ["low", "intermediate", "high", "very-high"],
};

/** The values among those that are written for the operation still to come. */
const BEFORE_SURGERY_SETTINGS: Readonly<Record<string, readonly string[]>> = {
  penileSetting: ["superficial", "invasive-glans", "extensive"],
  salivarySetting: ["resectable"],
  csccSetting: ["resectable-before-surgery"],
  stsSetting: ["resectable-retroperitoneal"],
};

/** Stage III lung cancer treated without an operation: chemoradiotherapy being given with cure in view, or completed. */
const AFTER_CRT = ["after-concurrent-stable", "after-sequential-stable"];
const DEFINITIVE_CRT = ["planning-concurrent", ...AFTER_CRT];

const statedWithin = (values: string | readonly string[] | undefined, allowed: readonly string[]): values is readonly string[] =>
  Array.isArray(values) && values.length > 0 && values.every(v => allowed.includes(v));

const inFamily = (cancer: string, family: string, parents?: ReadonlyMap<string, string>) =>
  cancer === family || hasAncestor(cancer, family, parents);

const writtenWithin = (b: SituationLite, settings: Readonly<Record<string, readonly string[]>>) =>
  Object.entries(settings).some(([d, values]) => statedWithin(b[d], values));

export type CareSettingConflict = {
  dimension: "phase" | "clinicalStage" | "prostateDiseaseState" | "cancer" | "breastProcedure" | "analExtent";
  /** What the branch is written for, in that dimension's own values. */
  claim: readonly string[];
  result: readonly string[];
};

/**
 * A branch written for one point in care, for a patient stated to be past it. Many local-treatment branches do not write
 * the point: a lobectomy is written on a T/N stage, active surveillance on a prostate risk group, breast surgery on a
 * planned operation. A patient who states metastatic disease, or an operation already done, was then asked for that
 * stage or group (`undetermined`), or offered the option outright when an old stage was still on the chart.
 *
 * Only a stated contradiction rules a branch out. A patient who says nothing about phase or stage keeps every answer,
 * and a set that still includes a compatible value is not a contradiction. A branch that names its own metastatic phase
 * is never touched. `post-neoadjuvant` alone is not an operation done: the axillary branches use it before surgery. It
 * takes stated surgical pathology, and a chart that says the operation is being planned is believed.
 *
 * `localised-anal-cancer` is left to `excludesSubtype`, which reads the stated extent: its aid asks the drug line of
 * everyone, so a phase beside a localised diagnosis there is a leftover answer, not a statement of spread.
 */
export function careSettingConflict(branch: SituationLite, patient: SituationLite, parents?: ReadonlyMap<string, string>): CareSettingConflict | undefined {
  if (branch.phase && !statedWithin(branch.phase, LOCAL_PHASES)) return;
  if (branch.cancer === "localised-anal-cancer" && statedWithin(patient.analExtent, ["metastatic"])) {
    return { dimension: "analExtent", claim: ["inoperable-local-recurrence", "operable-local-recurrence"], result: patient.analExtent };
  }
  if (excludesPostSurgeryPrimaryBreast(branch, patient)) {
    const proc = patient.breastProcedure;
    if (Array.isArray(proc) && proc.length > 0 && proc.every(v => COMPLETED_BREAST_PROCEDURES.has(v))) {
      return { dimension: "breastProcedure", claim: ["planning"], result: proc };
    }
    return { dimension: "phase", claim: ["neoadjuvant"], result: (patient.phase ?? []) as readonly string[] };
  }
  const family = CARE_SETTING_FAMILIES.find(f => inFamily(branch.cancer, f, parents));

  // Written before the first local treatment is chosen, or while it is.
  const beforeSurgery = !branch.phase && (writtenWithin(branch, BEFORE_SURGERY_SETTINGS)
    || (family === "breast-cancer" && statedWithin(branch.breastProcedure, ["planning"]))
    || (family === "nsclc" && !statedWithin(branch.nsclcCrt, DEFINITIVE_CRT) && Boolean(branch.lungStage || statedWithin(branch.clinicalStage, ["III"])))
    || (family === "prostate" && !branch.prostateDiseaseState && Boolean(branch.prostateCpg || branch.radicalTreatment)));

  const localOnly = beforeSurgery || writtenWithin(branch, LOCAL_SETTINGS)
    || branch.cancer === "limited-stage-sclc" || branch.cancer === "locally-advanced-cervical-cancer"
    || (Boolean(family) && (statedWithin(branch.phase, LOCAL_PHASES) || statedWithin(branch.clinicalStage, ["I", "II", "III"])))
    || (family === "breast-cancer" && Boolean(branch.breastProcedure || branch.axillaryFinding));

  // No phase describes stage III disease held stable by definitive chemoradiotherapy, so a chart reader may pick an adjuvant
  // or metastatic one. The stated chemoradiotherapy result outranks it for stage III care. Stage IV still closes the branch.
  const phaseIsLoose = family === "nsclc" && !branch.phase && statedWithin(branch.clinicalStage, ["III"])
    && statedWithin(patient.nsclcCrt, AFTER_CRT);

  if (localOnly) {
    if (!phaseIsLoose && statedWithin(patient.phase, SPREAD_PHASES)) return { dimension: "phase", claim: LOCAL_PHASES, result: patient.phase };
    // AJCC stage IVA prostate is N1 M0 (regional nodes only); metastatic phase, mHSPC and mCRPC still close localised options below.
    if (family && family !== "prostate" && statedWithin(patient.clinicalStage, ["IV"])) return { dimension: "clinicalStage", claim: ["I", "II", "III"], result: patient.clinicalStage };
    // Hormone-sensitive metastatic and castration-resistant disease are both past the choice of a first local treatment.
    if (family === "prostate" && Array.isArray(patient.prostateDiseaseState) && patient.prostateDiseaseState.length) {
      return { dimension: "prostateDiseaseState", claim: [], result: patient.prostateDiseaseState };
    }
    if (family && SPREAD_DIAGNOSES.some(d => inFamily(patient.cancer, d, parents)) && !SPREAD_DIAGNOSES.some(d => inFamily(branch.cancer, d, parents))) {
      return { dimension: "cancer", claim: [branch.cancer], result: [patient.cancer] };
    }
  }
  if (beforeSurgery && !phaseIsLoose && !patient.breastProcedure?.includes("planning")) {
    if (statedOperated(patient)) return { dimension: "phase", claim: ["neoadjuvant"], result: patient.phase as readonly string[] };
  }
}

/**
 * Mirror eligibilityOf. Each branch is a conjunction. One complete branch settles the union. A patient stated at a
 * parent cancer is undetermined, turning on `cancer`, for a branch written on one of its subtypes that nothing else the
 * patient states rules out.
 */
export function evaluateEligibilityLite(
  optionBranches: readonly SituationLite[],
  patient: SituationLite,
  cancerParents?: ReadonlyMap<string, string>,
): EligibilityLite {
  const own = sameCancerEligibilityLite(optionBranches, patient, cancerParents);
  if (own.eligibility === "applies") return own;
  const subtypes = [...new Set(optionBranches.map(b => b.cancer))].filter(c => c !== patient.cancer && hasAncestor(c, patient.cancer, cancerParents));
  const narrowed = subtypes.map(cancer => sameCancerEligibilityLite(optionBranches, { ...patient, cancer }, cancerParents)).filter(r => r.eligibility !== "ineligible");
  if (!narrowed.length) return own;
  const open = new Set([...own.missingDimensions, ...narrowed.flatMap(r => r.missingDimensions)]);
  return { eligibility: "undetermined", missingDimensions: ["cancer", ...dimensions.filter(d => open.has(d))] };
}

function sameCancerEligibilityLite(
  optionBranches: readonly SituationLite[],
  patient: SituationLite,
  cancerParents?: ReadonlyMap<string, string>,
): EligibilityLite {
  const openSets: string[][] = [];
  const raw = branchEligibilityLite(optionBranches, patient, cancerParents, openSets);
  if (raw.missingDimensions.length < 2) return raw;
  // Mirror minimalMissingDimensions: the same candidates, so the shared algorithm keeps the same dimensions.
  const normPatient = normalizeLite(patient, cancerParents);
  const candidates = (d: string): readonly string[] => {
    const own = normPatient[d];
    if (own) return own;
    if (IMPLICATION_DOMAINS[d]) return IMPLICATION_DOMAINS[d];
    const values = new Set<string>();
    for (const b of optionBranches) {
      const written = b[d];
      if (Array.isArray(written)) for (const v of written) values.add(v);
      for (const v of normalizeLite(b, cancerParents)[d] ?? []) values.add(v);
    }
    return [...values, OTHER_VALUE];
  };
  const kept = minimizeMissing({
    missing: raw.missingDimensions,
    candidates,
    decide: fill => branchEligibilityLite(optionBranches, { ...patient, ...Object.fromEntries(Object.entries(fill).map(([k, v]) => [k, [v]])) }, cancerParents).eligibility,
    necessaryByStructure: d => !IMPLICATION_DOMAINS[d] && openSets.every(o => o.includes(d)),
  });
  return { eligibility: raw.eligibility, missingDimensions: dimensions.filter(d => kept.includes(d)) };
}

/** Every value of the dimensions situation.ts's declared implications read or write (`DIMENSION_IMPLICATIONS`). */
const IMPLICATION_DOMAINS: Record<string, readonly string[]> = {
  resectability: ["resectable", "borderline", "locally-advanced", "metastatic"],
  clinicalStage: ["I", "II", "III", "IV"],
  gtnSetting: ["low", "upper-low", "adverse", "high", "induction", "pstt-local", "pstt-spread", "other"],
};

function branchEligibilityLite(
  optionBranches: readonly SituationLite[],
  patient: SituationLite,
  cancerParents: ReadonlyMap<string, string> | undefined,
  openSets?: string[][],
): EligibilityLite {
  const missing = new Set<string>();
  let undetermined = false;
  const normPatient = normalizeLite(patient, cancerParents);
  branch: for (const rule of optionBranches) {
    if (patient.cancer !== rule.cancer && (hasAncestor(rule.cancer, patient.cancer, cancerParents)
      || !hasAncestor(patient.cancer, rule.cancer, cancerParents))) continue;
    if (excludesSubtype(rule, patient.cancer, cancerParents, patient.analExtent)) continue;

    const implied = normalizeLite(rule, cancerParents);
    if (careSettingConflict(rule, patient, cancerParents)) continue;
    const open: string[] = awaitsBreastProcedure(rule, patient) ? ["breastProcedure"] : [];
    for (const d of Object.keys(implied)) {
      const allowed = implied[d];
      if (!allowed) continue;
      const known = normPatient[d];
      if (!known) {
        open.push(d);
        continue;
      }
      if (!known.some(v => allowed.includes(v))) continue branch;
      if (!known.every(v => allowed.includes(v))) open.push(d);
    }
    if (open.length === 0) return { eligibility: "applies", missingDimensions: [] };
    undetermined = true;
    openSets?.push(open);
    const written = open.filter(d => Array.isArray(rule[d]) || d === "breastProcedure");
    for (const d of (written.length ? written : open)) missing.add(d);
  }
  return undetermined
    ? { eligibility: "undetermined", missingDimensions: dimensions.filter(d => missing.has(d)) }
    : { eligibility: "ineligible", missingDimensions: [] };
}

/** Build once per aid. Each key encodes a complete answer tuple in input order.
 * The browser needs only the ordered card ids for each key. */
export function compileLookupTable<Key extends string>(
  answerKeys: readonly Key[],
  decideFn: (key: Key) => readonly string[],
): Record<string, string[]> {
  const table: Record<string, string[]> = Object.create(null);
  for (const key of answerKeys) {
    if (Object.hasOwn(table, key)) throw new Error("Duplicate answer key: " + key);
    table[key] = [...decideFn(key)];
  }
  return table;
}

// ---------------------------------------------------------------------------------------------------------------------

/**
 * THE SMALLEST SET OF TESTS THAT DECIDES AN OPTION.
 *
 * An undetermined option names the dimensions whose values would decide it. Naming every dimension an open branch
 * leaves open is complete, but not always necessary. Metastatic triple-negative SG is eligible at PD-L1 CPS below 10 OR
 * when a checkpoint inhibitor is ruled out, in first line. For a CPS-below-10 patient whose line is not recorded, both
 * branches are open, and the old answer named the line and checkpoint eligibility. The line alone decides it: first
 * line, the CPS branch applies; later line, both branches are contradicted. A tumour board told to establish checkpoint
 * eligibility is sent for an answer that cannot change anything.
 *
 * `minimizeMissing` keeps a named dimension only when the others cannot decide without it: with every combination of
 * single values for the other named dimensions, at least one still leaves the option undetermined. It removes
 * dimensions greedily in the order given. The result is complete (filling it always decides) and 1-minimal (dropping
 * any one of it leaves a filling that does not decide), given that learning more never reverses a decided answer,
 * which the refinement probe checks. Several minimal sets can exist; the order given (schema order) picks one.
 *
 * It lives in this dependency-free file so that the browser mirror and the engine (`decision.ts`, which imports it from
 * here) share the one algorithm and agree exactly. Each supplies its own evaluator and candidate values.
 */

export type Tri = "applies" | "ineligible" | "undetermined";

/**
 * A value no branch names. It stands for every value of a dimension that no branch of the option lists, which all
 * behave alike against those branches. Where the branches list every value of a dimension, it stands for a patient
 * the dimension cannot classify (a failed assay), which the engine also treats as possible.
 */
export const OTHER_VALUE = "\u0000other";

/** Above this many combinations a check is not run and the dimension is kept: naming one test too many is the safe error. */
export const MINIMIZE_CAP = 256;

export type MinimizeInput = {
  /** The named dimensions, in the order removal is tried. */
  missing: readonly string[];
  /** Single values a dimension can be filled with: the patient's own listed values, or one per class of branch values. */
  candidates: (dimension: string) => readonly string[];
  /** Eligibility with these dimensions filled, one value each, and everything else as the patient has it. */
  decide: (fill: Readonly<Record<string, string>>) => Tri;
  /**
   * True when every undetermined branch leaves this dimension open. Then the dimension is necessary without search:
   * fill the others so that one such branch holds on them, and it is still open on this one, and no branch applies.
   */
  necessaryByStructure?: (dimension: string) => boolean;
  cap?: number;
};

/** Whether filling `dims` with single values always decides. False when the product of candidates exceeds the cap. */
function decidesAlways(dims: readonly string[], input: MinimizeInput, candidates: (d: string) => readonly string[]): boolean {
  const cap = input.cap ?? MINIMIZE_CAP;
  const lists: (readonly string[])[] = [];
  let size = 1;
  for (const d of dims) {
    const l = candidates(d);
    size *= Math.max(1, l.length);
    if (size > cap) return false;
    lists.push(l);
  }
  const fill: Record<string, string> = {};
  const walk = (i: number): boolean => {
    if (i === dims.length) return input.decide(fill) !== "undetermined";
    for (const v of lists[i]) {
      fill[dims[i]] = v;
      if (!walk(i + 1)) return false;
    }
    delete fill[dims[i]];
    return true;
  };
  return walk(0);
}

export function minimizeMissing(input: MinimizeInput): string[] {
  let kept = [...input.missing];
  if (kept.length < 2) return kept;
  const memo = new Map<string, readonly string[]>();
  const candidates = (d: string) => memo.get(d) ?? memo.set(d, input.candidates(d)).get(d)!;
  for (const d of input.missing) {
    if (kept.length < 2) break;
    if (input.necessaryByStructure?.(d)) continue;
    const rest = kept.filter(x => x !== d);
    if (decidesAlways(rest, input, candidates)) kept = rest;
  }
  return kept;
}

// ---------------------------------------------------------------------------------------------------------------------

/**
 * Mirror of `readDimensions` and `unreadFactsFor` in patient-safety.ts, for the browser: the dimensions a patient
 * states that no option branch and not the model's own situation restricts, once declared implications are applied
 * (a pancreatic stage is read by a model that reads resectability). A full-domain restriction of an exhaustive dimension
 * states nothing and is not reported. In schema order.
 */
export function unreadDimensionsLite(
  optionBranches: readonly (readonly SituationLite[])[],
  modelSituation: SituationLite | undefined,
  patient: SituationLite,
  cancerParents?: ReadonlyMap<string, string>,
): string[] {
  const read = new Set<string>();
  for (const s of [...(modelSituation ? [modelSituation] : []), ...optionBranches.flat()]) {
    const n = normalizeLite(s, cancerParents);
    for (const d of Object.keys(n)) read.add(d);
  }
  const stated = normalizeLite(patient, cancerParents);
  const unread = Object.keys(stated).filter(d => Array.isArray(patient[d]) && (patient[d] as readonly string[]).length > 0 && !read.has(d));
  return unread.length < 2 ? unread : dimensions.filter(d => unread.includes(d));
}
