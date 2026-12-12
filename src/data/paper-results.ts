import metastaticTnbc from "./paper-results-metastatic-tnbc-2026-12.json";
import incidentalGallbladder from "./paper-results-incidental-gallbladder-2026-12.json";
import metastaticProstate from "./paper-results-metastatic-prostate-2026-12.json";
import rccTreatment from "./paper-results-rcc-2026-12.json";
import { z } from "zod";
import { PaperResultSchema, type PaperResult } from "@/lib/paper-result";
import reviewed from "./paper-results.json";
import metastaticNsclc from "./paper-results-metastatic-nsclc-2026-12.json";
import lung from "./paper-results-lung.json";
import ovarianMaintenance from "./paper-results-ovarian-maintenance-2026-12.json";
import ovarian from "./paper-results-ovarian-2026-12.json";
import prostate from "./prostate-paper-results.json";
import colorectal from "./paper-results-colorectal.json";
import tnbcResidual from "./paper-results-tnbc-residual-2026-12.json";
import metastaticHer2 from "./paper-results-metastatic-her2-2026-12.json";
import her2Residual from "./paper-results-her2-residual-2026-12.json";
import nsclcResected from "./paper-results-nsclc-resected-2026-12.json";
import metastaticHrpos from "./paper-results-metastatic-hrpos-2026-12.json";
import hrPositiveCdk46 from "./paper-results-hr-positive-cdk46-2026-12.json";
import breastAxillaRt from "./paper-results-breast-axilla-rt-2026-12.json";
import breastSurgery from "./paper-results-breast-surgery-2026-12.json";
import bccTreatment from "./paper-results-bcc-treatment-2026-12.json";
import prostateLocalised from "./paper-results-prostate-localised-2026-12.json";
import pancreaticFirst from "./paper-results-pancreatic-first-2026-12.json";
import gallbladderPolyp from "./paper-results-gallbladder-polyp-2026-12.json";
import rectalNeoadjuvant from "./paper-results-rectal-neoadjuvant-2026-12.json";
import glioblastoma from "./paper-results-glioblastoma-2026-12.json";
import colonAdjuvant from "./paper-results-colon-adjuvant-2026-12.json";
import melanomaIo from "./paper-results-melanoma-io-2026-12.json";
import dlbcl from "./paper-results-dlbcl-2026-12.json";
import gynae from "./paper-results-gynae-endometrial-cervical.json";
import biliaryTract from "./paper-results-biliary-tract.json";
import urothelialTreatment from "./paper-results-urothelial-2026-12.json";
import gastricGej from "./paper-results-gastric-gej.json";
import myelomaTreatment from "./paper-results-myeloma-2026-12.json";
import hccTreatment from "./paper-results-hcc.json";
import ingestionBackfill from "./paper-results-backfill-2026-12.json";
import ingestionBackfillWave8 from "./paper-results-backfill-wave8-2026-12.json";
import mastectomyType from "./paper-results-mastectomy-type-2026-12.json";
import breastRadiotherapy from "./paper-results-breast-radiotherapy-2026-12.json";
import breastSurvivorship from "./paper-results-breast-survivorship-2026-12.json";
import tnbcPerioperative from "./paper-results-tnbc-perioperative-2026-12.json";

/**
 * PubMed-keyed results read from each article. Each result carries the verbatim sentence it came from,
 * and every number in it must appear in that sentence (src/lib/paper-result.test.ts).
 * Later batches keep their own files; when two slices extract distinct results from a shared foundational paper
 * (e.g. a pan-subtype pooled cohort), their arrays are merged here while duplicate result ids remain forbidden.
 */
const batches: Record<string, unknown[]>[] = [dlbcl, reviewed, lung, metastaticNsclc, ovarian, ovarianMaintenance, prostate, colorectal, tnbcResidual, tnbcPerioperative, metastaticTnbc, her2Residual, metastaticHer2, nsclcResected, hrPositiveCdk46, metastaticHrpos, colonAdjuvant, breastSurgery, breastAxillaRt, breastRadiotherapy, breastSurvivorship, bccTreatment, prostateLocalised, metastaticProstate, pancreaticFirst, gallbladderPolyp, rectalNeoadjuvant, incidentalGallbladder, glioblastoma, melanomaIo, rccTreatment, gynae, biliaryTract, urothelialTreatment, myelomaTreatment, gastricGej, hccTreatment, mastectomyType, ingestionBackfill, ingestionBackfillWave8];
const byPmid: Record<string, unknown[]> = {};
for (const batch of batches) {
  for (const [pmid, results] of Object.entries(batch)) {
    byPmid[pmid] = byPmid[pmid] ? [...byPmid[pmid], ...results] : [...results];
  }
}

export const paperResults: Record<string, PaperResult[]> = z.record(z.string().regex(/^\d+$/), z.array(PaperResultSchema).min(1)).parse(byPmid);
