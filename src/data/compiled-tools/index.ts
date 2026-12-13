import type { CompileConfig } from "@/lib/reasoning/decision-compiler";
import { bccLowRiskTreatmentCompiledConfig } from "./bcc-low-risk-treatment";
import { breastSurgeryChoiceCompiledConfig } from "./breast-surgery-choice";
import { colorectalAdjuvantChemotherapyCompiledConfig } from "./colorectal-adjuvant-chemotherapy";
import { gallbladderPolypConfig } from "./gallbladder-polyp";
import { incidentalGallbladderCompiledConfig } from "./incidental-gallbladder-cancer";
import { lungEarlyStageCompiledConfig } from "./lung-early-stage";
import { pancreaticFirstTreatmentCompiledConfig } from "./pancreatic-first-treatment";
import { gtnTreatmentConfig } from "./gtn-treatment";
import { salivaryGlandConfig } from "./salivary-gland";
import { nmibcTreatmentConfig } from "./nmibc-treatment";
import { cupTreatmentConfig } from "./cup-treatment";
import { neuroblastomaTreatmentConfig } from "./neuroblastoma-treatment";
import { extragonadalGermCellConfig } from "./extragonadal-germ-cell";
import { penileCancerConfig } from "./penile-cancer";
import { prostateLocalisedCompiledConfig } from "./prostate-localised";
import { tnbcAfterChemotherapyCompiledConfig } from "./tnbc-after-chemotherapy";

/**
 * Compiled decision aids configured in their own files, keyed by decision-model id, including those that replace a hand-written
 * aid under its id. src/lib/compiled-decision-tools.ts merges them with its own configs; a model configured in both
 * places fails at load. An aid compiled from several models (`CompileConfig.models`) is keyed by its primary model.
 * Every file here decides what a reader sees on an aid, so scripts/change-class.ts holds the folder as product.
 */
export const COMPILED_TOOL_CONFIGS: Record<string, CompileConfig> = {
  "bcc-treatment-decision": bccLowRiskTreatmentCompiledConfig,
  "breast-surgery-decision": breastSurgeryChoiceCompiledConfig,
  "colon-adjuvant-decision": colorectalAdjuvantChemotherapyCompiledConfig,
  "gallbladder-polyp-decision": gallbladderPolypConfig,
  "incidental-gallbladder-decision": incidentalGallbladderCompiledConfig,
  "nsclc-early-local-decision": lungEarlyStageCompiledConfig,
  "pancreatic-first-decision": pancreaticFirstTreatmentCompiledConfig,
  "gtn-treatment-decision": gtnTreatmentConfig,
  "salivary-gland-decision": salivaryGlandConfig,
  "nmibc-treatment-decision": nmibcTreatmentConfig,
  "cup-treatment-decision": cupTreatmentConfig,
  "neuroblastoma-treatment-decision": neuroblastomaTreatmentConfig,
  "extragonadal-germ-cell-decision": extragonadalGermCellConfig,
  "penile-cancer-decision": penileCancerConfig,
  "prostate-localised-decision": prostateLocalisedCompiledConfig,
  "tnbc-residual-adjuvant-decision": tnbcAfterChemotherapyCompiledConfig,
};
