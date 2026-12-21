import type { DecisionReportNarrative } from "@/lib/reasoning/decision-report-schema";
import { report as adrenocorticalCarcinomaDecisionReport } from "./adrenocortical-carcinoma/report";
import { report as allTreatmentDecisionReport } from "./all-treatment/report";
import { report as amlMdsTreatmentDecisionReport } from "./aml-mds-treatment/report";
import { report as analSccDecisionReport } from "./anal-scc/report";
import { report as bccTreatmentDecisionReport } from "./bcc-treatment/report";
import { report as biliaryTractTreatmentDecisionReport } from "./biliary-tract-treatment/report";
import { report as boneSarcomaDecisionReport } from "./bone-sarcoma/report";
import { report as breastAxillaNodalRtDecisionReport } from "./breast-axilla-nodal-rt/report";
import { report as breastRadiotherapyDecisionReport } from "./breast-radiotherapy/report";
import { report as breastSurgeryDecisionReport } from "./breast-surgery/report";
import { report as breastSurvivorshipDecisionReport } from "./breast-survivorship/report";
import { report as cllTreatmentDecisionReport } from "./cll-treatment/report";
import { report as cmlTreatmentDecisionReport } from "./cml-treatment/report";
import { report as colonAdjuvantDecisionReport } from "./colon-adjuvant/report";
import { report as cupTreatmentDecisionReport } from "./cup-treatment/report";
import { cutaneousSccReport as cutaneousSccDecisionReport, merkelCellReport as merkelCellDecisionReport } from "./cutaneous-scc-merkel/report";
import { report as dlbclTreatmentDecisionReport } from "./dlbcl-treatment/report";
import { report as extragonadalGermCellDecisionReport } from "./extragonadal-germ-cell/report";
import { report as gallbladderPolypDecisionReport } from "./gallbladder-polyp/report";
import { report as gastricGejTreatmentDecisionReport } from "./gastric-gej-treatment/report";
import { report as gistTreatmentDecisionReport } from "./gist-treatment/report";
import { report as glioblastoma1lDecisionReport } from "./glioblastoma-mgmt/report";
import { report as gtnTreatmentDecisionReport } from "./gtn-treatment/report";
import { gynCervicalReport as gynCervicalDecisionReport, gynEndometrialReport as gynEndometrialDecisionReport } from "./gynae-endometrial-cervical/report";
import { report as hccTreatmentDecisionReport } from "./hcc-treatment/report";
import { report as her2ResidualAdjuvantDecisionReport } from "./her2-residual/report";
import { report as hnsccTreatmentDecisionReport } from "./hnscc-treatment/report";
import { report as hodgkinLymphomaDecisionReport } from "./hodgkin-lymphoma/report";
import { report as hrPositiveCdk46AdjuvantDecisionReport } from "./hr-positive-cdk46/report";
import { report as idhMutantGliomaDecisionReport } from "./idh-mutant-glioma/report";
import { report as incidentalGallbladderDecisionReport } from "./incidental-gallbladder/report";
import { follicularLymphomaReport as follicularLymphomaDecisionReport, mantleCellLymphomaReport as mantleCellLymphomaDecisionReport } from "./indolent-mantle-lymphoma/report";
import { report as kaposiSarcomaDecisionReport } from "./kaposi-sarcoma-treatment/report";
import { report as mastectomyTypeDecisionReport } from "./mastectomy-type/report";
import { melanomaIoReport as melanomaIoDecisionReport, melanomaStageIiiPerioperativeReport as melanomaStageIiiPerioperativeDecisionReport } from "./melanoma-io/report";
import { report as metastaticColorectalDecisionReport } from "./metastatic-colorectal/report";
import { report as metastaticHer2DecisionReport } from "./metastatic-her2/report";
import { report as metastaticHrposSequencingDecisionReport } from "./metastatic-hrpos/report";
import { report as metastaticNsclc1lDecisionReport } from "./metastatic-nsclc/report";
import { report as metastaticProstateDecisionReport } from "./metastatic-prostate/report";
import { report as metastaticTnbcSequencingDecisionReport } from "./metastatic-tnbc/report";
import { report as mpnTreatmentDecisionReport } from "./mpn-treatment/report";
import { report as myelomaTreatmentDecisionReport } from "./myeloma-treatment/report";
import { report as nasopharyngealCarcinomaDecisionReport } from "./nasopharyngeal-carcinoma/report";
import { report as neuroblastomaTreatmentDecisionReport } from "./neuroblastoma-treatment/report";
import { report as neuroendocrineTreatmentDecisionReport } from "./neuroendocrine-treatment/report";
import { report as nmibcTreatmentDecisionReport } from "./nmibc-treatment/report";
import { report as nsclcEarlyLocalDecisionReport } from "./nsclc-early-local/report";
import { report as nsclcResectedAdjuvantDecisionReport } from "./nsclc-resected/report";
import { report as nsclcStage3DecisionReport } from "./nsclc-stage3/report";
import { report as oesophagealTreatmentDecisionReport } from "./oesophageal-treatment/report";
import { report as ovarianMaintenanceDecisionReport } from "./ovarian-maintenance/report";
import { report as ovarianRecurrentDecisionReport } from "./ovarian-recurrent/report";
import { report as pancreaticFirstDecisionReport } from "./pancreatic-first/report";
import { report as pcnslTreatmentDecisionReport } from "./pcnsl-treatment/report";
import { report as penileCancerDecisionReport } from "./penile-cancer/report";
import { report as pleuralMesotheliomaDecisionReport } from "./pleural-mesothelioma/report";
import { report as prostateLocalisedDecisionReport } from "./prostate-localised/report";
import { report as rccTreatmentDecisionReport } from "./rcc-treatment/report";
import { report as rectalNeoadjuvantDecisionReport } from "./rectal-neoadjuvant/report";
import { report as salivaryGlandDecisionReport } from "./salivary-gland/report";
import { report as sclcTreatmentDecisionReport } from "./sclc-treatment/report";
import { report as softTissueSarcomaDecisionReport } from "./soft-tissue-sarcoma/report";
import { report as tCellLymphomaDecisionReport } from "./t-cell-lymphoma/report";
import { report as testicularGctDecisionReport } from "./testicular-gct/report";
import { report as thymicTumoursDecisionReport } from "./thymic-tumours/report";
import { report as thyroidTreatmentDecisionReport } from "./thyroid-treatment/report";
import { neoadjuvantBackboneReport as tnbcNeoadjuvantBackboneDecisionReport, report as tnbcResidualAdjuvantDecisionReport } from "./tnbc-residual/report";
import { report as urothelialTreatmentDecisionReport } from "./urothelial-treatment/report";
import { report as uvealMelanomaDecisionReport } from "./uveal-melanoma/report";
import { report as vulvarCancerDecisionReport } from "./vulvar-cancer/report";
import { report as waldenstromTreatmentDecisionReport } from "./waldenstrom-treatment/report";

/**
 * Authored, citation-verified Decision Report narratives (77 models), keyed by decision-model id.
 * Every entry is verified by `verifyDecisionNarrative` against the live argument graph.
 */
export const DECISION_REPORT_NARRATIVES: Record<string, DecisionReportNarrative> = {
  "adrenocortical-carcinoma-decision": adrenocorticalCarcinomaDecisionReport,
  "all-treatment-decision": allTreatmentDecisionReport,
  "aml-mds-treatment-decision": amlMdsTreatmentDecisionReport,
  "anal-scc-decision": analSccDecisionReport,
  "bcc-treatment-decision": bccTreatmentDecisionReport,
  "biliary-tract-treatment-decision": biliaryTractTreatmentDecisionReport,
  "bone-sarcoma-decision": boneSarcomaDecisionReport,
  "breast-axilla-nodal-rt-decision": breastAxillaNodalRtDecisionReport,
  "breast-radiotherapy-decision": breastRadiotherapyDecisionReport,
  "breast-surgery-decision": breastSurgeryDecisionReport,
  "breast-survivorship-decision": breastSurvivorshipDecisionReport,
  "cll-treatment-decision": cllTreatmentDecisionReport,
  "cml-treatment-decision": cmlTreatmentDecisionReport,
  "colon-adjuvant-decision": colonAdjuvantDecisionReport,
  "cup-treatment-decision": cupTreatmentDecisionReport,
  "cutaneous-scc-decision": cutaneousSccDecisionReport,
  "merkel-cell-decision": merkelCellDecisionReport,
  "dlbcl-treatment-decision": dlbclTreatmentDecisionReport,
  "extragonadal-germ-cell-decision": extragonadalGermCellDecisionReport,
  "gallbladder-polyp-decision": gallbladderPolypDecisionReport,
  "gastric-gej-treatment-decision": gastricGejTreatmentDecisionReport,
  "gist-treatment-decision": gistTreatmentDecisionReport,
  "glioblastoma-1l-decision": glioblastoma1lDecisionReport,
  "gtn-treatment-decision": gtnTreatmentDecisionReport,
  "gyn-cervical-decision": gynCervicalDecisionReport,
  "gyn-endometrial-decision": gynEndometrialDecisionReport,
  "hcc-treatment-decision": hccTreatmentDecisionReport,
  "her2-residual-adjuvant-decision": her2ResidualAdjuvantDecisionReport,
  "hnscc-treatment-decision": hnsccTreatmentDecisionReport,
  "hodgkin-lymphoma-decision": hodgkinLymphomaDecisionReport,
  "hr-positive-cdk46-adjuvant-decision": hrPositiveCdk46AdjuvantDecisionReport,
  "idh-mutant-glioma-decision": idhMutantGliomaDecisionReport,
  "incidental-gallbladder-decision": incidentalGallbladderDecisionReport,
  "follicular-lymphoma-decision": follicularLymphomaDecisionReport,
  "mantle-cell-lymphoma-decision": mantleCellLymphomaDecisionReport,
  "kaposi-sarcoma-decision": kaposiSarcomaDecisionReport,
  "mastectomy-type-decision": mastectomyTypeDecisionReport,
  "melanoma-io-decision": melanomaIoDecisionReport,
  "melanoma-stage-iii-perioperative-decision": melanomaStageIiiPerioperativeDecisionReport,
  "metastatic-colorectal-decision": metastaticColorectalDecisionReport,
  "metastatic-her2-decision": metastaticHer2DecisionReport,
  "metastatic-hrpos-sequencing-decision": metastaticHrposSequencingDecisionReport,
  "metastatic-nsclc-1l-decision": metastaticNsclc1lDecisionReport,
  "metastatic-prostate-decision": metastaticProstateDecisionReport,
  "metastatic-tnbc-sequencing-decision": metastaticTnbcSequencingDecisionReport,
  "mpn-treatment-decision": mpnTreatmentDecisionReport,
  "myeloma-treatment-decision": myelomaTreatmentDecisionReport,
  "nasopharyngeal-carcinoma-decision": nasopharyngealCarcinomaDecisionReport,
  "neuroblastoma-treatment-decision": neuroblastomaTreatmentDecisionReport,
  "neuroendocrine-treatment-decision": neuroendocrineTreatmentDecisionReport,
  "nmibc-treatment-decision": nmibcTreatmentDecisionReport,
  "nsclc-early-local-decision": nsclcEarlyLocalDecisionReport,
  "nsclc-resected-adjuvant-decision": nsclcResectedAdjuvantDecisionReport,
  "nsclc-stage3-decision": nsclcStage3DecisionReport,
  "oesophageal-treatment-decision": oesophagealTreatmentDecisionReport,
  "ovarian-maintenance-decision": ovarianMaintenanceDecisionReport,
  "ovarian-recurrent-decision": ovarianRecurrentDecisionReport,
  "pancreatic-first-decision": pancreaticFirstDecisionReport,
  "pcnsl-treatment-decision": pcnslTreatmentDecisionReport,
  "penile-cancer-decision": penileCancerDecisionReport,
  "pleural-mesothelioma-decision": pleuralMesotheliomaDecisionReport,
  "prostate-localised-decision": prostateLocalisedDecisionReport,
  "rcc-treatment-decision": rccTreatmentDecisionReport,
  "rectal-neoadjuvant-decision": rectalNeoadjuvantDecisionReport,
  "salivary-gland-decision": salivaryGlandDecisionReport,
  "sclc-treatment-decision": sclcTreatmentDecisionReport,
  "soft-tissue-sarcoma-decision": softTissueSarcomaDecisionReport,
  "t-cell-lymphoma-decision": tCellLymphomaDecisionReport,
  "testicular-gct-decision": testicularGctDecisionReport,
  "thymic-tumours-decision": thymicTumoursDecisionReport,
  "thyroid-treatment-decision": thyroidTreatmentDecisionReport,
  "tnbc-neoadjuvant-backbone-decision": tnbcNeoadjuvantBackboneDecisionReport,
  "tnbc-residual-adjuvant-decision": tnbcResidualAdjuvantDecisionReport,
  "urothelial-treatment-decision": urothelialTreatmentDecisionReport,
  "uveal-melanoma-decision": uvealMelanomaDecisionReport,
  "vulvar-cancer-decision": vulvarCancerDecisionReport,
  "waldenstrom-treatment-decision": waldenstromTreatmentDecisionReport,
};
