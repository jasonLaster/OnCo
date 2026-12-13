/**
 * The cancer spikes as separate modules, before `mergeDuplicates` folds overlapping records together.
 *
 * `src/data/spikes/index.ts` keeps its list private, so the audit imports each spike here to compare
 * the pre-merge copies of any record two spikes both define. `scripts/audit.test.ts` checks that this
 * list matches the files on disk, so a new spike cannot be missed silently.
 */
import indolentMantleLymphomaPapers from "../src/data/spikes/indolent-mantle-lymphoma-papers";
import hodgkinLymphomaPapers from "../src/data/spikes/hodgkin-lymphoma-papers";
import neuroendocrineTreatmentPapers from "../src/data/spikes/neuroendocrine-treatment-papers";
import pleuralMesotheliomaPapers from "../src/data/spikes/pleural-mesothelioma-papers";
import allTreatmentPapers from "../src/data/spikes/all-treatment-papers";
import gistTreatmentPapers from "../src/data/spikes/gist-treatment-papers";
import mpnTreatmentPapers from "../src/data/spikes/mpn-treatment-papers";
import cmlTreatmentPapers from "../src/data/spikes/cml-treatment-papers";
import softTissueSarcomaPapers from "../src/data/spikes/soft-tissue-sarcoma-papers";
import cutaneousSccMerkelPapers from "../src/data/spikes/cutaneous-scc-merkel-papers";
import nasopharyngealCarcinomaPapers from "../src/data/spikes/nasopharyngeal-carcinoma-papers";
import analSccPapers from "../src/data/spikes/anal-scc-papers";
import testicularGctPapers from "../src/data/spikes/testicular-gct-papers";
import boneSarcomaPapers from "../src/data/spikes/bone-sarcoma-papers";
import idhMutantGliomaPapers from "../src/data/spikes/idh-mutant-glioma-papers";
import waldenstromTreatmentPapers from "../src/data/spikes/waldenstrom-treatment-papers";
import tCellLymphomaPapers from "../src/data/spikes/t-cell-lymphoma-papers";
import uvealMelanomaPapers from "../src/data/spikes/uveal-melanoma-papers";
import pcnslTreatmentPapers from "../src/data/spikes/pcnsl-treatment-papers";
import adrenocorticalCarcinomaPapers from "../src/data/spikes/adrenocortical-carcinoma-papers";
import kaposiSarcomaPapers from "../src/data/spikes/kaposi-sarcoma-papers";
import thymicTumoursPapers from "../src/data/spikes/thymic-tumours-papers";
import gtnTreatmentPapers from "../src/data/spikes/gtn-treatment-papers";
import salivaryGlandPapers from "../src/data/spikes/salivary-gland-papers";
import nmibcPapers from "../src/data/spikes/nmibc-papers";
import cupPapers from "../src/data/spikes/cup-papers";
import neuroblastomaPapers from "../src/data/spikes/neuroblastoma-papers";
import extragonadalGctPapers from "../src/data/spikes/extragonadal-gct-papers";
import penileCancerPapers from "../src/data/spikes/penile-cancer-papers";
import vulvarCancerPapers from "../src/data/spikes/vulvar-cancer-papers";
import type { Spike } from "../src/data/spikes";
import nsclc from "../src/data/spikes/nsclc";
import prostate from "../src/data/spikes/prostate";
import pancreatic from "../src/data/spikes/pancreatic";
import glioblastoma from "../src/data/spikes/glioblastoma";
import redTeamIntegrityPapers from "../src/data/spikes/red-team-integrity-papers";
import glioblastomaReasoningPapers from "../src/data/spikes/glioblastoma-reasoning-papers";
import breastHr from "../src/data/spikes/breast-hr-positive";
import breastHer2 from "../src/data/spikes/breast-her2-positive";
import hcc from "../src/data/spikes/hcc";
import cholangiocarcinoma from "../src/data/spikes/cholangiocarcinoma";
import neuroendocrine from "../src/data/spikes/neuroendocrine";
import melanoma from "../src/data/spikes/melanoma";
import headAndNeck from "../src/data/spikes/head-and-neck";
import thyroid from "../src/data/spikes/thyroid";
import colorectal from "../src/data/spikes/colorectal";
import colorectalCore from "../src/data/spikes/colorectal-core";
import colorectalFulltextPapers from "../src/data/spikes/colorectal-fulltext-papers";
import gastric from "../src/data/spikes/gastric";
import esophageal from "../src/data/spikes/esophageal";
import sclc from "../src/data/spikes/sclc";
import mesothelioma from "../src/data/spikes/mesothelioma";
import urothelial from "../src/data/spikes/urothelial";
import rcc from "../src/data/spikes/rcc";
import ovarian from "../src/data/spikes/ovarian";
import endometrial from "../src/data/spikes/endometrial";
import cervical from "../src/data/spikes/cervical";
import aml from "../src/data/spikes/aml";
import allLeukemia from "../src/data/spikes/all-leukemia";
import cll from "../src/data/spikes/cll";
import dlbcl from "../src/data/spikes/dlbcl";
import multipleMyeloma from "../src/data/spikes/multiple-myeloma";
import hodgkin from "../src/data/spikes/hodgkin-lymphoma";
import sarcoma from "../src/data/spikes/sarcoma";
import neuroblastoma from "../src/data/spikes/neuroblastoma";
import gallbladderLiving from "../src/data/spikes/gallbladder-living";
import gallbladderMolecular from "../src/data/spikes/gallbladder-molecular";
import gallbladderCore from "../src/data/spikes/gallbladder-core";
import gallbladderUk from "../src/data/spikes/gallbladder-uk";
import incidentalGallbladderPapers from "../src/data/spikes/incidental-gallbladder-papers";
import rccReasoningPapers from "../src/data/spikes/rcc-reasoning-papers";
import dlbclReasoningPapers from "../src/data/spikes/dlbcl-reasoning-papers";
import gallbladderEvidence from "../src/data/spikes/gallbladder-evidence";
import gallbladderPolypPapers from "../src/data/spikes/gallbladder-polyp-papers";
import gallbladderTreatment from "../src/data/spikes/gallbladder-treatment";
import gallbladderGeography from "../src/data/spikes/gallbladder-geography";
import tnbcCore from "../src/data/spikes/tnbc-core";
import tnbcEvidence from "../src/data/spikes/tnbc-evidence";
import bccTreatmentPapers from "../src/data/spikes/bcc-treatment-papers";
import ovarianMaintenancePapers from "../src/data/spikes/ovarian-maintenance-papers";
import ovarianRecurrentPapers from "../src/data/spikes/ovarian-recurrent-papers";
import thyroidTreatmentPapers from "../src/data/spikes/thyroid-treatment-papers";
import metastaticHrposPapers from "../src/data/spikes/metastatic-hrpos-papers";
import gynaePapers from "../src/data/spikes/gynae-endometrial-cervical-papers";
import gastricGejPapers from "../src/data/spikes/gastric-gej-papers";
import biliaryTractPapers from "../src/data/spikes/biliary-tract-papers";
import urothelialTreatmentPapers from "../src/data/spikes/urothelial-treatment-papers";
import breastRadiotherapyPapers from "../src/data/spikes/breast-radiotherapy-papers";
import myelomaTreatmentPapers from "../src/data/spikes/myeloma-treatment-papers";
import hccPapers from "../src/data/spikes/hcc-papers";
import breastSurvivorshipPapers from "../src/data/spikes/breast-survivorship-papers";
import ingestionBackfillWave9HemePapers from "../src/data/spikes/ingestion-backfill-wave9-heme-gynae-papers";
import melanomaIoPapers from "../src/data/spikes/melanoma-io-papers";
import hrPositiveCdk46Adjuvant from "../src/data/spikes/hr-positive-cdk46-adjuvant-papers";
import tnbcFulltextPapers from "../src/data/spikes/tnbc-fulltext-papers";
import prostateFulltextPapers from "../src/data/spikes/prostate-fulltext-papers";
import ovarianFulltextPapers from "../src/data/spikes/ovarian-fulltext-papers";
import pancreaticEvidence from "../src/data/spikes/pancreatic-evidence";
import tnbcUk from "../src/data/spikes/tnbc-uk";
import pancreaticUk from "../src/data/spikes/pancreatic-uk";
import colorectalUk from "../src/data/spikes/colorectal-uk";
import lungUk from "../src/data/spikes/lung-uk";
import prostateEvidence from "../src/data/spikes/prostate-evidence";
import prostateUk from "../src/data/spikes/prostate-uk";
import breastUk from "../src/data/spikes/breast-uk";
import skinUk from "../src/data/spikes/skin-uk";
import tnbcLiving from "../src/data/spikes/tnbc-living";
import tnbcMolecular from "../src/data/spikes/tnbc-molecular";
import tnbcTreatment from "../src/data/spikes/tnbc-treatment";
import pancreaticTreatment from "../src/data/spikes/pancreatic-treatment";
import pancreaticLiving from "../src/data/spikes/pancreatic-living";
import pancreaticCore from "../src/data/spikes/pancreatic-core";
import pancreaticMolecular from "../src/data/spikes/pancreatic-molecular";
import colorectalLiving from "../src/data/spikes/colorectal-living";
import colorectalMolecular from "../src/data/spikes/colorectal-molecular";
import colorectalEvidence from "../src/data/spikes/colorectal-evidence";
import lungEvidence from "../src/data/spikes/lung-evidence";
import colorectalTreatment from "../src/data/spikes/colorectal-treatment";
import lungCore from "../src/data/spikes/lung-core";
import lungLiving from "../src/data/spikes/lung-living";
import prostateLiving from "../src/data/spikes/prostate-living";
import breastLiving from "../src/data/spikes/breast-living";
import skinLiving from "../src/data/spikes/skin-living";
import skinCore from "../src/data/spikes/skin-core";
import lungMolecular from "../src/data/spikes/lung-molecular";
import prostateMolecular from "../src/data/spikes/prostate-molecular";
import lungTreatment from "../src/data/spikes/lung-treatment";
import prostateCore from "../src/data/spikes/prostate-core";
import prostateTreatment from "../src/data/spikes/prostate-treatment";
import prostateGlossary from "../src/data/spikes/prostate-glossary";
import breastCore from "../src/data/spikes/breast-core";
import mastectomyTypePapers from "../src/data/spikes/mastectomy-type-papers";
import breastAxillaRtPapers from "../src/data/spikes/breast-axilla-rt-papers";
import breastSurgeryPapers from "../src/data/spikes/breast-surgery-papers";
import breastTreatment from "../src/data/spikes/breast-treatment";
import skinTreatment from "../src/data/spikes/skin-treatment";
import lymphomaLiving from "../src/data/spikes/lymphoma-living";
import dipgLiving from "../src/data/spikes/dipg-living";
import lymphomaEvidence from "../src/data/spikes/lymphoma-evidence";
import dipgMolecular from "../src/data/spikes/dipg-molecular";
import lymphomaMolecular from "../src/data/spikes/lymphoma-molecular";
import lymphomaCore from "../src/data/spikes/lymphoma-core";
import lymphomaCoreBcell from "../src/data/spikes/lymphoma-core-bcell";
import lymphomaCoreTcell from "../src/data/spikes/lymphoma-core-tcell";
import dipgCore from "../src/data/spikes/dipg-core";
import lymphomaGeography from "../src/data/spikes/lymphoma-geography";
import lymphomaUk from "../src/data/spikes/lymphoma-uk";
import dipgGeography from "../src/data/spikes/dipg-geography";
import dipgWiring from "../src/data/spikes/dipg-wiring";
import lymphomaEvidenceEntities from "../src/data/spikes/lymphoma-evidence-entities";
import dipgEvidence from "../src/data/spikes/dipg-evidence";
import lymphomaTreatment from "../src/data/spikes/lymphoma-treatment";
import lymphomaTreatmentBcell from "../src/data/spikes/lymphoma-treatment-bcell";
import lymphomaTreatmentHodgkin from "../src/data/spikes/lymphoma-treatment-hodgkin";
import lymphomaTreatmentTcell from "../src/data/spikes/lymphoma-treatment-tcell";
import breastResidualSubclones from "../src/data/spikes/breast-residual-subclones";
import rnaTests from "../src/data/spikes/rna-tests";
import dipgTreatment from "../src/data/spikes/dipg-treatment";
import metastaticHer2Papers from "../src/data/spikes/metastatic-her2-papers";
import her2ResidualAdjuvantPapers from "../src/data/spikes/her2-residual-adjuvant-papers";
import wave9hPapers from "../src/data/spikes/ingestion-backfill-wave9-gi-gu-papers";
import hnsccPapers from "../src/data/spikes/hnscc-papers";
import orphanLinksWave10 from "../src/data/spikes/orphan-links-wave10";
import wave10hBreastPapers from "../src/data/spikes/ingestion-backfill-wave10-breast-papers";
import oesophagealPapers from "../src/data/spikes/oesophageal-papers";
import cllPapers from "../src/data/spikes/cll-papers";
import nsclcStage3Papers from "../src/data/spikes/nsclc-stage3-papers";
import amlMdsPapers from "../src/data/spikes/aml-mds-papers";

/** File stem -> spike, so the test can compare against `readdirSync("src/data/spikes")`. */
export const SPIKE_FILES: Record<string, Spike> = {
  "ingestion-backfill-wave10-breast-papers": wave10hBreastPapers,
  "ingestion-backfill-wave9-gi-gu-papers": wave9hPapers,
  "dipg-evidence": dipgEvidence,
  "dipg-molecular": dipgMolecular,
  "lymphoma-uk": lymphomaUk, "dipg-geography": dipgGeography, "dipg-wiring": dipgWiring, "lymphoma-geography": lymphomaGeography, "lymphoma-evidence-entities": lymphomaEvidenceEntities,
  "breast-residual-subclones": breastResidualSubclones, "rna-tests": rnaTests,
  "dipg-treatment": dipgTreatment,
  "metastatic-her2-papers": metastaticHer2Papers,
  "her2-residual-adjuvant-papers": her2ResidualAdjuvantPapers,
  "gynae-endometrial-cervical-papers": gynaePapers,
  "gastric-gej-papers": gastricGejPapers,
  "biliary-tract-papers": biliaryTractPapers,
  "urothelial-treatment-papers": urothelialTreatmentPapers,
  "breast-radiotherapy-papers": breastRadiotherapyPapers,
  "myeloma-treatment-papers": myelomaTreatmentPapers,
  "indolent-mantle-lymphoma-papers": indolentMantleLymphomaPapers,
  "hodgkin-lymphoma-papers": hodgkinLymphomaPapers,
  "thyroid-treatment-papers": thyroidTreatmentPapers,
  "neuroendocrine-treatment-papers": neuroendocrineTreatmentPapers,
  "pleural-mesothelioma-papers": pleuralMesotheliomaPapers,
  "all-treatment-papers": allTreatmentPapers,
  "gist-treatment-papers": gistTreatmentPapers,
  "mpn-treatment-papers": mpnTreatmentPapers,
  "cml-treatment-papers": cmlTreatmentPapers,
  "soft-tissue-sarcoma-papers": softTissueSarcomaPapers,
  "cutaneous-scc-merkel-papers": cutaneousSccMerkelPapers,
  "nasopharyngeal-carcinoma-papers": nasopharyngealCarcinomaPapers,
  "anal-scc-papers": analSccPapers,
  "testicular-gct-papers": testicularGctPapers,
  "bone-sarcoma-papers": boneSarcomaPapers,
  "idh-mutant-glioma-papers": idhMutantGliomaPapers,
  "waldenstrom-treatment-papers": waldenstromTreatmentPapers,
  "t-cell-lymphoma-papers": tCellLymphomaPapers,
  "uveal-melanoma-papers": uvealMelanomaPapers,
  "pcnsl-treatment-papers": pcnslTreatmentPapers,
  "adrenocortical-carcinoma-papers": adrenocorticalCarcinomaPapers,
  "kaposi-sarcoma-papers": kaposiSarcomaPapers,
  "thymic-tumours-papers": thymicTumoursPapers,
  "gtn-treatment-papers": gtnTreatmentPapers,
  "salivary-gland-papers": salivaryGlandPapers,
  "nmibc-papers": nmibcPapers,
  "cup-papers": cupPapers,
  "neuroblastoma-papers": neuroblastomaPapers,
  "extragonadal-gct-papers": extragonadalGctPapers,
  "penile-cancer-papers": penileCancerPapers,
  "vulvar-cancer-papers": vulvarCancerPapers,
  "hcc-papers": hccPapers,
  "breast-survivorship-papers": breastSurvivorshipPapers,
  "ingestion-backfill-wave9-heme-gynae-papers": ingestionBackfillWave9HemePapers,
  "melanoma-io-papers": melanomaIoPapers,
  nsclc, prostate, pancreatic, "pancreatic-core": pancreaticCore, "pancreatic-uk": pancreaticUk, "colorectal-uk": colorectalUk, "lung-uk": lungUk, "prostate-evidence": prostateEvidence, glioblastoma, "glioblastoma-reasoning-papers": glioblastomaReasoningPapers, "red-team-integrity-papers": redTeamIntegrityPapers, "breast-hr-positive": breastHr, "breast-her2-positive": breastHer2, hcc, cholangiocarcinoma, neuroendocrine, melanoma, "prostate-uk": prostateUk, "breast-uk": breastUk, "skin-uk": skinUk,
  "head-and-neck": headAndNeck, thyroid, colorectal, "colorectal-core": colorectalCore, "colorectal-fulltext-papers": colorectalFulltextPapers, gastric, esophageal, sclc, mesothelioma, urothelial, rcc, ovarian, endometrial, cervical, aml, "all-leukemia": allLeukemia,
  cll, dlbcl, "multiple-myeloma": multipleMyeloma, "hodgkin-lymphoma": hodgkin, sarcoma, neuroblastoma, "gallbladder-living": gallbladderLiving, "gallbladder-molecular": gallbladderMolecular, "gallbladder-core": gallbladderCore, "gallbladder-uk": gallbladderUk, "gallbladder-evidence": gallbladderEvidence, "gallbladder-polyp-papers": gallbladderPolypPapers, "incidental-gallbladder-papers": incidentalGallbladderPapers, "rcc-reasoning-papers": rccReasoningPapers, "dlbcl-reasoning-papers": dlbclReasoningPapers, "gallbladder-treatment": gallbladderTreatment, "gallbladder-geography": gallbladderGeography, "tnbc-core": tnbcCore, "tnbc-evidence": tnbcEvidence, "bcc-treatment-papers": bccTreatmentPapers, "ovarian-maintenance-papers": ovarianMaintenancePapers, "ovarian-recurrent-papers": ovarianRecurrentPapers, "metastatic-hrpos-papers": metastaticHrposPapers, "hr-positive-cdk46-adjuvant-papers": hrPositiveCdk46Adjuvant, "tnbc-fulltext-papers": tnbcFulltextPapers, "prostate-fulltext-papers": prostateFulltextPapers, "ovarian-fulltext-papers": ovarianFulltextPapers, "tnbc-uk": tnbcUk, "tnbc-living": tnbcLiving, "tnbc-molecular": tnbcMolecular, "tnbc-treatment": tnbcTreatment, "pancreatic-living": pancreaticLiving, "pancreatic-evidence": pancreaticEvidence, "pancreatic-treatment": pancreaticTreatment, "pancreatic-molecular": pancreaticMolecular, "colorectal-living": colorectalLiving, "colorectal-molecular": colorectalMolecular, "colorectal-evidence": colorectalEvidence, "colorectal-treatment": colorectalTreatment, "lung-core": lungCore, "lung-living": lungLiving, "lung-evidence": lungEvidence, "lung-molecular": lungMolecular, "lung-treatment": lungTreatment, "prostate-core": prostateCore, "prostate-living": prostateLiving, "prostate-treatment": prostateTreatment, "prostate-glossary": prostateGlossary, "prostate-molecular": prostateMolecular, "breast-core": breastCore, "breast-treatment": breastTreatment, "breast-surgery-papers": breastSurgeryPapers, "mastectomy-type-papers": mastectomyTypePapers, "breast-axilla-rt-papers": breastAxillaRtPapers, "breast-living": breastLiving, "skin-living": skinLiving, "skin-core": skinCore, "skin-treatment": skinTreatment, "lymphoma-living": lymphomaLiving, "lymphoma-treatment": lymphomaTreatment, "lymphoma-treatment-bcell": lymphomaTreatmentBcell, "lymphoma-treatment-hodgkin": lymphomaTreatmentHodgkin, "lymphoma-treatment-tcell": lymphomaTreatmentTcell, "lymphoma-evidence": lymphomaEvidence, "lymphoma-molecular": lymphomaMolecular, "lymphoma-core": lymphomaCore, "lymphoma-core-bcell": lymphomaCoreBcell, "lymphoma-core-tcell": lymphomaCoreTcell, "dipg-core": dipgCore, "dipg-living": dipgLiving,
  "hnscc-papers": hnsccPapers,
  "orphan-links-wave10": orphanLinksWave10,
  "oesophageal-papers": oesophagealPapers,
  "cll-papers": cllPapers,
  "nsclc-stage3-papers": nsclcStage3Papers,
  "aml-mds-papers": amlMdsPapers,
};

/** Spike files that are not spikes (the registry itself, and gap-cancers which exports plain entities). */
// The gallbladder-evidence-* files are helpers of the gallbladder-evidence spike (shared constants, paper lists, roadmap and ideas), not spikes.
export const NON_SPIKE_FILES = ["index", "gap-cancers",
  // Helpers of the dipg-evidence deep dive: shared constants, hand-written and registry trial lists, paper files and the roadmap.
  "dipg-evidence-shared", "dipg-evidence-trials", "dipg-evidence-registry-trials", "dipg-evidence-papers", "dipg-evidence-papers-foundations", "dipg-evidence-papers-trials-a", "dipg-evidence-papers-trials-b", "dipg-evidence-roadmap",
  // Not a cancer spike: the recovery and rejuvenation front's biological-ageing and frontier records, spread into src/data/index.ts.
  "rejuvenation-frontier", "rejuvenation-transplant", "nci-paediatric", "nci-rare-solid", "nci-rare-other", "gallbladder-evidence-shared", "gallbladder-evidence-papers-surgery", "gallbladder-evidence-papers-epidemiology", "gallbladder-evidence-roadmap", "gallbladder-registry-trials", "tnbc-registry-trials", "tnbc-evidence-shared", "tnbc-evidence-papers-foundations", "tnbc-evidence-papers-treatment", "tnbc-evidence-roadmap", "pancreatic-evidence-shared", "pancreatic-evidence-papers-foundations", "pancreatic-evidence-papers-treatment", "pancreatic-first-papers", "pancreatic-evidence-roadmap", "pancreatic-registry-trials", "pancreatic-treatment-shared", "pancreatic-treatment-trials", "pancreatic-treatment-trials-advanced", "pancreatic-treatment-trials-targeted", "pancreatic-treatment-supplements", "colorectal-evidence-shared", "colorectal-evidence-papers-foundations", "colorectal-evidence-papers-treatment", "colon-adjuvant-papers", "rectal-neoadjuvant-papers", "colorectal-evidence-roadmap", "colorectal-registry-trials", "colorectal-treatment-shared", "colorectal-treatment-trials", "colorectal-treatment-trials-advanced", "colorectal-treatment-trials-history", "colorectal-treatment-trials-rechallenge", "trial-sponsor-companies", "lung-evidence-shared", "lung-evidence-papers-epidemiology", "lung-evidence-papers-treatment", "lung-evidence-papers-immunotherapy", "lung-evidence-roadmap", "prostate-evidence-shared", "prostate-evidence-papers-hormonal", "prostate-evidence-papers-screening", "prostate-localised-papers", "metastatic-prostate-papers", "prostate-evidence-papers-genomics", "prostate-evidence-roadmap",
  // Helpers of the lung-treatment spike: shared constants, the hand-written trial lists, the registry snapshot and the sponsor backfill.
  "lung-treatment-shared", "lung-treatment-trials", "lung-treatment-trials-advanced", "lung-treatment-trials-sclc", "lung-registry-trials", "lung-trial-sponsors",
  // Helpers of the prostate-treatment spike: shared constants and the hand-written trial lists.
  "prostate-treatment-shared", "prostate-treatment-trials-localised", "prostate-treatment-trials-hormone", "prostate-treatment-trials-crpc", "prostate-treatment-trials-failed",
  // Helpers of the breast-treatment spike: shared constants and the hand-written trial lists.
  "breast-treatment-shared", "breast-treatment-trials-surgery", "breast-treatment-trials-radiotherapy", "breast-treatment-trials-reconstruction",
  // Helpers of the skin-treatment spike: shared constants and the hand-written trial lists.
  "skin-treatment-shared", "skin-treatment-trials-local", "skin-treatment-trials-advanced",
  // Paper helpers spread into the tnbc-evidence spike.
  "tnbc-residual-adjuvant-papers", "tnbc-perioperative-papers", "metastatic-tnbc-papers",
  // Helper of the dipg-treatment spike: shared constants, the new drug records and the supplements.
  "dipg-treatment-drugs",
  // Helper of the lymphoma-treatment spikes: shared constants, source DOIs and the cancer-id map.
  "lymphoma-treatment-shared",
  // Helpers of the lymphoma-evidence spike: shared constants, the landmark and recruiting trial lists, the two
  // paper files and the roadmap.
  "lymphoma-evidence-shared", "lymphoma-evidence-trials", "lymphoma-evidence-trials-recruiting",
  "lymphoma-evidence-papers-foundations", "lymphoma-evidence-papers-trials", "lymphoma-evidence-roadmap",
  // The Recovery & Rejuvenation front: entity modules, not cancer deep dives. They export entity arrays that
  // src/data/index.ts adds to RAW_INPUTS directly, so they have no cancerId and no patch.
  "rejuvenation-body", "rejuvenation-paediatric", "rejuvenation-second-cancers", "rejuvenation-mind", "rejuvenation-rehab", "rejuvenation-agenda", "rejuvenation-measurement",
  // The Precision and protocol-upgrades run (20 October 2026): entity modules, same shape as the rejuvenation ones.
  "precision-molecular", "precision-radiation", "precision-surgery", "precision-dosing", "precision-roadmap", "protocol-upgrades-rt-surgery", "protocol-upgrades-care",
  // The care protocol fill rounds (11 November 2026): protocol-upgrade ideas, entity modules of the same shape.
  "protocol-upgrades-administration", "protocol-upgrades-pharmacy-access", "protocol-upgrades-fill-gi", "protocol-upgrades-fill-skin", "protocol-upgrades-fill-body",
  // Helpers of the lung-evidence spike, including the resected-NSCLC argument pilot papers.
  "nsclc-resected-adjuvant-papers", "metastatic-nsclc-papers",
  // Closing the census gaps (16 November 2026): protocol-upgrade ideas, same shape.
  "protocol-upgrades-census-b", "protocol-upgrades-census-d", "protocol-upgrades-census-e", "protocol-upgrades-census-g", "protocol-upgrades-census-h",
  // Reasoning-only supplement to existing breast papers. No new cancer spike.
  "ingestion-backfill-pool121-breast-2026-12"];

export const spikeSources: Spike[] = Object.values(SPIKE_FILES);

// Reasoning backfills supplement existing papers and have no cancer spike of their own.
import { pool114Sources } from "../src/data/reasoning/ingestion-backfill-pool114-paed-rt-surg-2026-12";
import { pool115Sources } from "../src/data/reasoning/ingestion-backfill-pool115-thoracic-gynae-2026-12";
import { pool123Results } from "../src/data/reasoning/ingestion-backfill-pool123-cns-rare-2026-12";

export const REASONING_SOURCES = {
  "ingestion-backfill-pool114-paed-rt-surg-2026-12": pool114Sources,
  "ingestion-backfill-pool115-thoracic-gynae-2026-12": pool115Sources,
  "ingestion-backfill-pool120-unread-rcts-2026-12": {
    "34600602": "PMC9377412",
    "37080223": "PMC11075114",
    "33592176": "PMC8687736",
    "27979383": "PMC6886121",
  },
  "ingestion-backfill-pool123-cns-rare-2026-12": pool123Results,
} as const;

export const REASONING_SOURCE_PMIDS = {
  "ingestion-backfill-pool116-heme-2026-12": ["28885612", "32055000", "34310745", "40353795"],
} as const;

export const FULLTEXT_SOURCES = {
  "ingestion-backfill-pool117-prevention-supportive-2026-12": {
    "30415629": "PMC6425757",
    "30221595": "PMC6433466",
    "36477032": "PMC9870590",
    "39085400": "PMC11291882",
  },
} as const;

export const reasoningSources = {
  "ingestion-backfill-pool118-floor-lifter-2026-12": {
    "33729863": "paper-igcccg-update-seminoma-beyer-jco-2021",
    "33822655": "paper-igcccg-update-gillessen-jco-2021",
    "34862247": "paper-ramaswami-pomalidomide-kaposi-clin-cancer-res-2022",
    "42229584": "paper-soft-text-final",
  },
};

export const REASONING_BACKFILL_SOURCES = {
  "ingestion-backfill-pool119-floor-lifter-2026-12": {
    "36657089": "PMC10022855",
    "38755585": "PMC11100112",
    "39972124": "PMC11946889",
    "41037308": "PMC12581501",
  },
} as const;

export const backfillSpikeSources = {
  "ingestion-backfill-pool122-gi-2026-12": {
    "29449673": "rna-tests",
    "33535552": "gallbladder-evidence",
    "33918309": "gallbladder-molecular",
    "35704792": "pancreatic-evidence",
  },
} as const;
