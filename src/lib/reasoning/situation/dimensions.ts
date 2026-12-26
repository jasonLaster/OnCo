import type { CancerId } from "./hierarchy";
import { core } from "./core";
import { breast } from "./breast";
import { thoracic } from "./thoracic";
import { gi } from "./gi";
import { gu } from "./gu";
import { gynae } from "./gynae";
import { heme } from "./heme";
import { skin } from "./skin";
import { cns } from "./cns";
import { headNeck } from "./head-neck";
import { endocrine } from "./endocrine";
import { sarcoma } from "./sarcoma";
import { other } from "./other";

/**
 * cancers: the corpus cancers the dimension may describe, read through the cancer hierarchy (a situation may use the
 *   dimension when its cancer or one of that cancer's ancestors is listed; never through a descendant). "all" for a
 *   dimension that means the same in any cancer: the stage group, the phase of treatment, performance status.
 * exhaustive: every person in scope has exactly one value, recorded or not, because the values are bands of a quantity
 *   everyone has (an age, a size, a count). Restricting such a dimension to every value is the open dimension. A
 *   dimension whose value a test or a team assigns (CPG, HRD, receptor status, an assay band) is not exhaustive: open
 *   also holds people nobody classified, so listing every value stays narrower than open.
 * reservedReason: why a dimension no situation uses is kept. `dimensionLiveness` reports a dead one without it.
 */
export type DimensionMeta = { cancers: readonly string[] | "all"; exhaustive?: true; reservedReason?: string };

export const dimensionModules = {
  core, breast, thoracic, gi, gu, gynae, heme, skin, cns, headNeck, endocrine, sarcoma, other,
};

type Definition = DimensionMeta & {
  cancers: readonly CancerId[] | "all";
  values: readonly [string, ...string[]];
};

const definitions = {
  ...core,
  ...breast,
  ...thoracic,
  ...gi,
  ...gu,
  ...gynae,
  ...heme,
  ...skin,
  ...cns,
  ...headNeck,
  ...endocrine,
  ...sarcoma,
  ...other,
} as const satisfies Record<string, Definition>;

export type Dimension = keyof typeof definitions;

// Keep parsing, gap reports and display order independent of module layout.
export const DIMENSION_NAMES: Dimension[] = [
  "receptorStatus", "clinicalStage", "phase", "pathologicResponse", "neoadjuvantImmunotherapy",
  "neoadjuvantPlatinum", "neoadjuvantAnthracyclineTaxane", "germlineBrca", "intrinsicSubtype", "residualNodes",
  "ctdna", "adjuvantImmunotherapy", "disease", "hormoneReceptor", "neoadjuvantHer2Therapy", "adjuvantHer2Therapy",
  "driverAlteration", "pdl1TumourCells", "nsclcCrt", "lungStage", "stagingEdition", "adjuvantChemotherapy",
  "axillaryNodes", "ki67", "histologicGrade", "monarchECohort1Risk", "primarySite", "stageIIIRiskGroup", "stageIIRisk", "mismatchRepair",
  "primarySide", "rasStatus", "brafStatus", "her2Status", "priorCrcLines", "crcMountaineerPrior",
  "crcRaiseProgression", "crcTripletFitness", "priorRafMekEgfr", "priorKrasG12c", "crcChemoRefractory",
  "crcSalvage", "rectalRapidoRisk", "rectalProdige23", "rectalProspect", "rectalResponse", "rectalStageIIIPreop",
  "ageBand", "baselineNodalStatus", "postNeoadjuvantClinicalNodes", "postNeoadjuvantPathNodes",
  "axillaryStagingMethod", "breastB51Criteria", "breastSupremoRisk", "breastProcedure", "mastectomyType",
  "tumourToNippleDistance", "nippleMargin", "breastFocality", "contralateralRisk", "conservationWithRt",
  "axillaryFinding", "breastRtOmission", "postMastectomyRisk", "wholeBreastRtWithSystemic", "breastRtField",
  "breastRtSchedule", "breastReconstruction", "concurrentSystemicRt", "bccRisk", "bccSubtype", "bccPresentation",
  "bccSite", "bccExcision", "prostateCpg", "radicalTreatment", "resectability", "performanceStatus",
  "treatmentFitness", "obstructiveJaundice", "polypSizeBand", "polypRiskFactors", "polypGrowth", "polypSymptoms",
  "polypSurgery", "hrdStatus", "tumourBrca", "platinumResponse", "firstLineBevacizumab", "ovarianGrade",
  "ovarianSurgery", "gallbladderT", "cysticDuctMargin", "gallbladderOperation", "gallbladderInvasion",
  "esr1Mutation", "pi3kAktPten", "her2LowStatus", "gallbladderSpill", "pdl1Cps", "checkpointEligibility",
  "her2Expression", "nsclcHistology", "lorlatinibProgression", "mgmtMethylation", "gbmAgeGroup", "gbmSetting",
  "cnsMetastasisStatus", "prostateDiseaseState", "metastaticVolume", "mhspcPresentation", "latitudeRisk",
  "priorArpi", "priorTaxane", "arpiProgression", "psmaPet", "hrrAlteration", "platinumFitness",
  "urothelialPathology", "urothelialNac", "urothelialMargins", "adjuvantCisplatin", "javelinPdL1",
  "urothelialFirstLine", "brafV600", "melanomaNodalPresentation", "melanomaPrimary", "imdcRisk", "rccHistology",
  "rccTCellInflamedGep", "rccAngiogenesisSignature", "dlbclLine", "dlbclIpi", "dlbclRelapseTiming",
  "transplantEligibility", "dlbclCellOfOrigin", "priorCarT", "myelomaSetting", "myelomaTransplant", "myelomaAge",
  "myelomaFrailty", "priorMyelomaLines", "lenalidomideRefractory", "myelomaExposure", "lastRegimenRefractory",
  "priorBcma", "gastricHer2", "gastricCps", "cldn182", "hccSetting", "childPugh", "hccVarices", "hccGiBleeding",
  "menopausalStatus", "fertilityGoal", "endometrialHistory", "cervicalCps", "cervicalFigo2014", "cervicalFigo2008",
  "surveillanceContext", "biliaryProgression", "priorBiliaryLines", "idh1Mutation", "fgfr2Alteration",
  "biliaryHer2", "priorIdhInhibitor", "priorSelectiveFgfrInhibitor", "priorHer2Targeted", "renalFunction",
  "cardiacFunction", "baselineNeuropathy", "priorIld", "specimenSource", "pdl1Assay", "hepaticFunction",
  "varicesBleedingRisk", "dpydStatus", "ugt1a1Genotype", "baselineQtc", "hbvStatus", "immuneHistory",
  "cyp3a4Comedication", "hnsccCps", "hnsccPlatinumStatus", "hnsccPathway", "hnsccCisplatinFitness",
  "hnsccSmokingRisk", "oesophagealHistology", "oesophagealPretreatment", "oesophagealMargins",
  "oesophagealPathology", "oesophagealCps", "oesophagealTap", "cllLine", "cllFitness", "cllTp53Status",
  "cllIghvStatus", "cllPriorTargeted", "amlSetting", "amlOrigin", "flt3Status", "kmt2aNpm1Status",
  "amlTransplantCandidate", "sclcTreatmentPoint", "sclcPriorLines", "folateReceptorAlpha", "ovarianHer2",
  "priorParpInhibitor", "priorBevacizumab", "flSetting", "flRituximab", "flPriorChemoimmunotherapy", "mclLine",
  "mclFrontlineGroup", "mclPriorTargeted", "chlSetting", "chlAge", "chlPetAfterAbvd", "chlPriorCheckpoint",
  "chlPriorBv", "thyroidHistology", "thyroidSurgery", "dtcPathT", "dtcNodes", "raiRefractory", "thyroidPriorTki",
  "mtcRetStatus", "thyroidDiseaseCourse", "netSetting", "netPrimary", "netGrade", "netKi67", "netSstr",
  "netFunctional", "netPriorOctreotide", "netCabinetPrior", "netPriorPrrt", "mesoSetting", "mesoHistology",
  "mesoSurgicalFitness", "mesoBevacizumab", "mesoCheckpointHistory", "allSetting", "allLineage", "allPhStatus",
  "allMrd", "allAge", "cyp2d6Comedication", "pregnancyStatus", "primaryReceptorStatus", "metastaticReceptorStatus",
  "gistGenotype", "gistSetting", "gistResistance", "cmlSetting", "cmlMutation", "cmlTfrHistory", "cmlMonitoring",
  "stsHistology", "stsSetting", "stsHla", "stsMageA4", "stsPriorBackbone", "stsAngiogenesisInhibitor", "mfRisk",
  "mfPlatelets", "mfAnaemia", "mfPriorJak", "pvRisk", "pvHydroxyurea", "pvSpleen", "pvPhlebotomy", "csccSetting",
  "mccSetting", "mccPriorSystemic", "npcSetting", "npcRiskGroup", "npcPriorSystemic", "npcPriorPd1", "analExtent",
  "analPriorPd1", "analHsilPopulation", "tgctSetting", "tgctLvi", "tgctNodeSize", "tgctIgcccg",
  "tgctMarkerDecline", "tgctBleomycin", "tgctFirstLineResponse", "anticoagulation", "bleedingRisk",
  "boneSarcomaSetting", "osteosarcomaResponse", "osteosarcomaMtpGroup", "boneSarcomaAge", "idhgGrade",
  "idhgPriorTherapy", "idhgTumourRemaining", "idhgTreatmentNeed", "idhgRisk", "wmSetting", "wmMyd88", "umSetting",
  "umTumourSize", "umHlaA0201", "umLiverSpread", "umLiverInvolvement", "umPriorTherapy", "lungSurgeryStance",
  "lungFunctionAssessment", "tclSetting", "tclCd30", "tclAge", "tclTransplant", "tclHistology", "tclSkinStage",
  "tclBexarotene", "accSetting", "accResectionMargin", "accKi67", "accStage", "accPriorPlatinum", "pcnslSetting",
  "pcnslAge", "pcnslFitness", "pcnslInduction", "pcnslResponse", "ksType", "ksStage", "ksArt", "ksExtent",
  "ksPriorSystemic", "ksGraft", "acidReducer", "pgpComedication", "cyp2c8Comedication", "cyp1a2Comedication",
  "anc", "platelets", "her2Reflex", "thymicHistology", "thymicSetting", "thymicOctreotideScan",
  "thymicCheckpointHistory", "gtnSetting", "gtnCourse", "gtnInterval", "nmibcRisk", "nmibcBcgStatus",
  "nmibcSurgery", "nmibcInstillation", "cupPattern", "cupCourse", "cupChemotherapy", "cupMarker", "nblSetting",
  "nblPhase", "nblPostAntibodyResponse", "egctCourse", "egctHistology", "egctRisk", "egctBleomycin",
  "salivarySetting", "salivaryAr", "salivaryHer2", "salivaryNtrk", "salivaryPrior", "penileHistology",
  "penileSetting", "penilePrior", "penileMarker", "vulvarHistology", "vulvarSetting", "vulvarEarlyTumour",
  "vulvarSentinelNode", "vulvarPriorDrugTreatment",
];

// Split the co-located definitions into the two original public objects. The tuples
// must retain their literal types so SituationSchema can infer each field separately.
const entries = DIMENSION_NAMES.map(d => {
  const { values, ...meta } = definitions[d];
  return { name: d, values, meta };
});
export const DIMENSIONS = Object.fromEntries(
  entries.map(({ name, values }) => [name, values]),
) as { readonly [D in Dimension]: (typeof definitions)[D]["values"] };

// The original metadata enumerates gallbladderSpill before the three breast markers.
const [spill] = entries.splice(DIMENSION_NAMES.indexOf("gallbladderSpill"), 1);
entries.splice(DIMENSION_NAMES.indexOf("esr1Mutation"), 0, spill);
export const DIMENSION_META = Object.fromEntries(
  entries.map(({ name, meta }) => [name, meta]),
) as { readonly [D in Dimension]: DimensionMeta };
