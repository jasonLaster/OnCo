import { convexEdition } from "@/lib/convex-edition";
import wave25ThoracicGynaeResults from "./paper-results-fulltext-wave25-thoracic-gynae-2026-12.json";
import wave25GuMelResults from "./paper-results-fulltext-wave25-gu-mel-2026-12.json";
import wave26GuMelResults from "./paper-results-fulltext-wave26-gu-mel-2026-12.json";
import pool04GuMelResults from "./paper-results-fulltext-pool04-gu-mel-2026-12.json";
import pool07GuMelResults from "./paper-results-fulltext-pool07-gu-mel-2026-12.json";
import pool14GuMelResults from "./paper-results-fulltext-pool14-gu-mel-2026-12.json";
import pool22GuMelResults from "./paper-results-fulltext-pool22-gu-mel-2026-12.json";
import wave24TbgResults from "./paper-results-fulltext-wave24-tbg-2026-12.json";
import fulltextBreastGynae from "./paper-results-fulltext-breast-gynae-2026-12.json";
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
import { ovarian } from "./reasoning/ovarian-recurrent/legacy";
import ovarianRecurrent from "./paper-results-ovarian-recurrent-2026-12.json";
import prostate from "./prostate-paper-results.json";
import { colorectal } from "./reasoning/metastatic-colorectal/legacy";
import metastaticColorectal from "./paper-results-metastatic-colorectal-2026-12.json";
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
import wave9hBackfill from "./paper-results-backfill-wave9-gi-gu-2026-12.json";
import mastectomyType from "./paper-results-mastectomy-type-2026-12.json";
import breastRadiotherapy from "./paper-results-breast-radiotherapy-2026-12.json";
import breastSurvivorship from "./paper-results-breast-survivorship-2026-12.json";
import tnbcPerioperative from "./paper-results-tnbc-perioperative-2026-12.json";
import ingestionBackfillWave9HemeGynae from "./paper-results-backfill-wave9-heme-gynae-2026-12.json";
import hnscc from "./paper-results-hnscc.json";
import oesophageal from "./paper-results-oesophageal-2026-12.json";
import wave10hBreastResults from "./paper-results-backfill-wave10-breast-2026-12.json";
import wave11c from "./paper-results-wave11c-2026-12.json";
import wave11iBreastResults from "./paper-results-backfill-wave11-breast-2026-12.json";
import sclc from "./paper-results-sclc-2026-12.json";
import indolentMantleLymphoma from "./paper-results-indolent-mantle-lymphoma-2026-12.json";
import hodgkinLymphoma from "./paper-results-hodgkin-lymphoma-2026-12.json";
import thyroidTreatment from "./paper-results-thyroid-treatment-2026-12.json";
import neuroendocrineTreatment from "./paper-results-neuroendocrine-treatment-2026-12.json";
import pleuralMesothelioma from "./paper-results-pleural-mesothelioma-2026-12.json";
import cll from "./paper-results-cll-2026-12.json";
import stageThree from "./paper-results-nsclc-stage3-2026-12.json";
import { bindLegacyResults } from "./reasoning/nsclc-stage3/inputs";
import wave13b from "./paper-results-wave13b-2026-12.json";
import amlMds from "./paper-results-aml-mds-2026-12.json";
import allTreatment from "./paper-results-all-treatment-2026-12.json";
import gistTreatment from "./paper-results-gist-treatment-2026-12.json";
import mpnTreatment from "./paper-results-mpn-treatment-2026-12.json";
import cmlTreatment from "./paper-results-cml-treatment-2026-12.json";
import softTissueSarcoma from "./paper-results-soft-tissue-sarcoma-2026-12.json";
import cutaneousSccMerkel from "./paper-results-cutaneous-scc-merkel-2026-12.json";
import nasopharyngealCarcinoma from "./paper-results-nasopharyngeal-carcinoma-2026-12.json";
import analScc from "./paper-results-anal-scc-2026-12.json";
import testicularGct from "./paper-results-testicular-gct-2026-12.json";
import boneSarcoma from "./paper-results-bone-sarcoma-2026-12.json";
import idhMutantGlioma from "./paper-results-idh-mutant-glioma-2026-12.json";
import waldenstrom from "./paper-results-waldenstrom-2026-12.json";
import tCellLymphoma from "./paper-results-t-cell-lymphoma-2026-12.json";
import uvealMelanoma from "./paper-results-uveal-melanoma-2026-12.json";
import pcnsl from "./paper-results-pcnsl-2026-12.json";
import adrenocorticalCarcinoma from "./paper-results-adrenocortical-carcinoma-2026-12.json";
import wave24GiResults from "./paper-results-fulltext-wave24-gi-2026-12.json";
import wave25GiResults from "./paper-results-fulltext-wave25-gi-2026-12.json";
import wave26GiResults from "./paper-results-fulltext-wave26-gi-2026-12.json";
import fullTextGi from "./paper-results-fulltext-gi-2026-12.json";
import thoracicFullText from "./paper-results-fulltext-thoracic-2026-12.json";
import wave24GmhResults from "./paper-results-fulltext-wave24-gmh-2026-12.json";
import guMelHnsccResults from "./paper-results-fulltext-gu-mel-hnscc-2026-12.json";
import fullTextMyeloidCnsSarcoma from "./paper-results-fulltext-myeloid-cns-sarcoma-2026-12.json";
import wave24HemeFullText from "./paper-results-fulltext-wave24-heme-2026-12.json";
import wave25HemeLymphoidFullText from "./paper-results-fulltext-wave25-heme-lymphoid-2026-12.json";
import wave26HemeLymphoidFullText from "./paper-results-fulltext-wave26-heme-lymphoid-2026-12.json";
import pool05HemeResults from "./paper-results-fulltext-pool05-heme-2026-12.json";
import pool08HemeResults from "./paper-results-fulltext-pool08-heme-2026-12.json";
import wave25HemeMyeloid from "./paper-results-fulltext-wave25-heme-myeloid-2026-12.json";
import wave26HemeMyeloid from "./paper-results-fulltext-wave26-heme-myeloid-2026-12.json";
import wave24Csr from "./paper-results-fulltext-wave24-csr-2026-12.json";
import wave25BreastResults from "./paper-results-fulltext-wave25-breast-2026-12.json";
import wave25CnsRare from "./paper-results-fulltext-wave25-cns-rare-2026-12.json";
import wave26CnsRare from "./paper-results-fulltext-wave26-cns-rare-2026-12.json";
import pool06CnsRare from "./paper-results-fulltext-pool06-cns-rare-2026-12.json";
import pool11CnsRare from "./paper-results-fulltext-pool11-cns-rare-2026-12.json";
import pool13CnsRare from "./paper-results-fulltext-pool13-cns-rare-2026-12.json";
import pool15HemeResults from "./paper-results-fulltext-pool15-heme-2026-12.json";
import pool20FloorResults from "./paper-results-fulltext-pool20-floor-2026-12.json";
import pool19CnsRare from "./paper-results-fulltext-pool19-cns-rare-2026-12.json";
import pool21UnreadResults from "./paper-results-fulltext-pool21-unread-2026-12.json";
import pool24HemeResults from "./paper-results-fulltext-pool24-heme-2026-12.json";
import wave26BreastResults from "./paper-results-fulltext-wave26-breast-2026-12.json";
import pool01BreastResults from "./paper-results-fulltext-pool01-breast-2026-12.json";
import pool09BreastResults from "./paper-results-fulltext-pool09-breast-2026-12.json";
import pool17BreastResults from "./paper-results-fulltext-pool17-breast-2026-12.json";
import pool25BreastResults from "./paper-results-fulltext-pool25-breast-2026-12.json";
import wave26ThoracicGynaeResults from "./paper-results-fulltext-wave26-thoracic-gynae-2026-12.json";
import hemeLymphoidFullText from "./paper-results-fulltext-heme-lymphoid-2026-12.json";
import pool02ThoracicGynaeResults from "./paper-results-fulltext-pool02-thoracic-gynae-2026-12.json";
import pool12ThoracicGynaeResults from "./paper-results-fulltext-pool12-thoracic-gynae-2026-12.json";
import pool16ThoracicGynaeResults from "./paper-results-fulltext-pool16-thoracic-gynae-2026-12.json";
import pool23ThoracicGynaeResults from "./paper-results-fulltext-pool23-thoracic-gynae-2026-12.json";
import pool03GiResults from "./paper-results-fulltext-pool03-gi-2026-12.json";
import pool10GiResults from "./paper-results-fulltext-pool10-gi-2026-12.json";
import pool18GiResults from "./paper-results-fulltext-pool18-gi-2026-12.json";
import kaposiSarcoma from "./paper-results-kaposi-sarcoma-2026-12.json";
import thymicTumours from "./paper-results-thymic-tumours-2026-12.json";
import gtnTreatment from "./paper-results-gtn-treatment-2026-12.json";
import salivaryGland from "./paper-results-salivary-gland-2026-12.json";
import nmibcTreatment from "./paper-results-nmibc-2026-12.json";
import penileCancer from "./paper-results-penile-cancer-2026-12.json";
import vulvarCancer from "./paper-results-vulvar-cancer-2026-12.json";

/**
 * PubMed-keyed results read from each article. Each result carries the verbatim sentence it came from,
 * and every number in it must appear in that sentence (src/lib/paper-result.test.ts).
 * Later batches keep their own files; when two slices extract distinct results from a shared foundational paper
 * (e.g. a pan-subtype pooled cohort), their arrays are merged here while duplicate result ids remain forbidden.
 */
const batches: Record<string, unknown[]>[] = [dlbcl, reviewed, lung, metastaticNsclc, ovarian, ovarianMaintenance, prostate, colorectal, tnbcResidual, tnbcPerioperative, metastaticTnbc, her2Residual, metastaticHer2, nsclcResected, hrPositiveCdk46, metastaticHrpos, colonAdjuvant, breastSurgery, breastAxillaRt, breastRadiotherapy, breastSurvivorship, bccTreatment, prostateLocalised, metastaticProstate, pancreaticFirst, gallbladderPolyp, rectalNeoadjuvant, incidentalGallbladder, glioblastoma, melanomaIo, rccTreatment, gynae, biliaryTract, urothelialTreatment, myelomaTreatment, gastricGej, hccTreatment, mastectomyType, ingestionBackfill, ingestionBackfillWave8, ingestionBackfillWave9HemeGynae, hnscc, wave10hBreastResults, wave11iBreastResults, oesophageal, cll, wave11c, metastaticColorectal, amlMds, sclc, stageThree, ovarianRecurrent, indolentMantleLymphoma, wave13b, hodgkinLymphoma, thyroidTreatment, neuroendocrineTreatment, pleuralMesothelioma, allTreatment, gistTreatment, mpnTreatment, softTissueSarcoma, cutaneousSccMerkel, cmlTreatment, nasopharyngealCarcinoma, analScc, testicularGct, boneSarcoma, idhMutantGlioma, waldenstrom, uvealMelanoma, tCellLymphoma, adrenocorticalCarcinoma, pcnsl, kaposiSarcoma, thymicTumours,
  fulltextBreastGynae, fullTextGi, thoracicFullText, guMelHnsccResults, fullTextMyeloidCnsSarcoma, hemeLymphoidFullText,
  wave25ThoracicGynaeResults, wave25GuMelResults,
  gtnTreatment,
  salivaryGland,
  nmibcTreatment,
  wave26GuMelResults,
  pool04GuMelResults,
  pool07GuMelResults,
  pool14GuMelResults,
  pool22GuMelResults,
  wave24TbgResults, wave24GiResults, wave24GmhResults, wave24HemeFullText, wave24Csr,
  wave25BreastResults, wave25GiResults, wave25HemeLymphoidFullText, wave25HemeMyeloid, wave25CnsRare, penileCancer, vulvarCancer,
  wave26BreastResults, wave26ThoracicGynaeResults, wave26GiResults, wave26HemeLymphoidFullText, wave26HemeMyeloid, wave26CnsRare,
  pool01BreastResults,
  pool02ThoracicGynaeResults,
  pool03GiResults,
  pool09BreastResults,
  pool10GiResults,
  pool17BreastResults,
  pool18GiResults,
  pool25BreastResults,
  pool05HemeResults,
  pool06CnsRare,
  pool08HemeResults,
  pool11CnsRare,
  pool12ThoracicGynaeResults,
  pool13CnsRare,
  pool15HemeResults,
  pool24HemeResults,
  pool16ThoracicGynaeResults,
  pool20FloorResults,
  pool19CnsRare,
  pool23ThoracicGynaeResults,
  pool21UnreadResults,
];
import pool26FloorResults from "./paper-results-fulltext-pool26-floor-2026-12.json"; batches.push(pool26FloorResults);
import pool28CnsRareResults from "./paper-results-fulltext-pool28-cns-rare-2026-12.json"; batches.push(pool28CnsRareResults);
import pool29GuMelResults from "./paper-results-fulltext-pool29-gu-mel-2026-12.json"; batches.push(pool29GuMelResults);
import pool32HemeResults from "./paper-results-fulltext-pool32-heme-2026-12.json"; batches.push(pool32HemeResults);
import pool27GiResults from "./paper-results-fulltext-pool27-gi-2026-12.json"; batches.push(pool27GiResults);
import pool31UnreadResults from "./paper-results-fulltext-pool31-unread-2026-12.json"; batches.push(pool31UnreadResults);
import pool30ThoracicGynaeResults from "./paper-results-fulltext-pool30-thoracic-gynae-2026-12.json"; batches.push(pool30ThoracicGynaeResults);
import pool33BreastResults from "./paper-results-fulltext-pool33-breast-2026-12.json"; batches.push(pool33BreastResults);
import pool34HemeResults from "./paper-results-fulltext-pool34-heme-2026-12.json"; batches.push(pool34HemeResults);
import pool35GiResults from "./paper-results-fulltext-pool35-gi-2026-12.json"; batches.push(pool35GiResults);
import pool36ThoracicGynaeResults from "./paper-results-fulltext-pool36-thoracic-gynae-2026-12.json"; batches.push(pool36ThoracicGynaeResults);
import pool39FloorResults from "./paper-results-fulltext-pool39-floor-2026-12.json"; batches.push(pool39FloorResults);
import pool41GuMelResults from "./paper-results-fulltext-pool41-gu-mel-2026-12.json"; batches.push(pool41GuMelResults);
import pool40CnsRareResults from "./paper-results-fulltext-pool40-cns-rare-2026-12.json"; batches.push(pool40CnsRareResults);
import pool38BreastResults from "./paper-results-fulltext-pool38-breast-2026-12.json"; batches.push(pool38BreastResults);
import pool37UnreadResults from "./paper-results-fulltext-pool37-unread-2026-12.json"; batches.push(pool37UnreadResults);
import pool42HemeResults from "./paper-results-fulltext-pool42-heme-2026-12.json"; batches.push(pool42HemeResults);
import pool43GiResults from "./paper-results-fulltext-pool43-gi-2026-12.json"; batches.push(pool43GiResults);
import pool44ThoracicGynaeResults from "./paper-results-fulltext-pool44-thoracic-gynae-2026-12.json"; batches.push(pool44ThoracicGynaeResults);
import pool45FloorResults from "./paper-results-fulltext-pool45-floor-2026-12.json"; batches.push(pool45FloorResults);
import pool46BreastResults from "./paper-results-fulltext-pool46-breast-2026-12.json"; batches.push(pool46BreastResults);
import pool47GuMelResults from "./paper-results-fulltext-pool47-gu-mel-2026-12.json"; batches.push(pool47GuMelResults);
import pool48CnsRareResults from "./paper-results-fulltext-pool48-cns-rare-2026-12.json"; batches.push(pool48CnsRareResults);
import pool49UnreadResults from "./paper-results-fulltext-pool49-unread-2026-12.json"; batches.push(pool49UnreadResults);
import pool51HemeResults from "./paper-results-fulltext-pool51-heme-2026-12.json"; batches.push(pool51HemeResults);
import pool52FloorResults from "./paper-results-fulltext-pool52-floor-2026-12.json"; batches.push(pool52FloorResults);
import pool53ThoracicGynaeResults from "./paper-results-fulltext-pool53-thoracic-gynae-2026-12.json"; batches.push(pool53ThoracicGynaeResults);
import pool54GiResults from "./paper-results-fulltext-pool54-gi-2026-12.json"; batches.push(pool54GiResults);
import pool55UnreadResults from "./paper-results-fulltext-pool55-unread-2026-12.json"; batches.push(pool55UnreadResults);
import pool58FloorResults from "./paper-results-fulltext-pool58-floor-2026-12.json"; batches.push(pool58FloorResults);
import pool59GuMelResults from "./paper-results-fulltext-pool59-gu-mel-2026-12.json"; batches.push(pool59GuMelResults);
import pool57UnreadResults from "./paper-results-fulltext-pool57-unread-2026-12.json"; batches.push(pool57UnreadResults);
import pool56BreastResults from "./paper-results-fulltext-pool56-breast-2026-12.json"; batches.push(pool56BreastResults);
import pool62CnsRareResults from "./paper-results-fulltext-pool62-cns-rare-2026-12.json"; batches.push(pool62CnsRareResults);
import pool63HemeResults from "./paper-results-fulltext-pool63-heme-2026-12.json"; batches.push(pool63HemeResults);
import pool61UnreadResults from "./paper-results-fulltext-pool61-unread-2026-12.json"; batches.push(pool61UnreadResults);
import pool60UnreadResults from "./paper-results-fulltext-pool60-unread-2026-12.json"; batches.push(pool60UnreadResults);
import pool64FloorResults from "./paper-results-fulltext-pool64-floor-2026-12.json"; batches.push(pool64FloorResults);
import pool66BreastResults from "./paper-results-fulltext-pool66-breast-2026-12.json"; batches.push(pool66BreastResults);
import cupTreatment from "./paper-results-cup-2026-12.json"; batches.push(cupTreatment);
import neuroblastomaTreatment from "./paper-results-neuroblastoma-2026-12.json"; batches.push(neuroblastomaTreatment);
import extragonadalGct from "./paper-results-extragonadal-gct-2026-12.json"; batches.push(extragonadalGct);
import pool67UnreadResults from "./paper-results-fulltext-pool67-unread-2026-12.json"; batches.push(pool67UnreadResults);
import pool65GuMelResults from "./paper-results-fulltext-pool65-gu-mel-2026-12.json"; batches.push(pool65GuMelResults);
import pool68CnsRareResults from "./paper-results-fulltext-pool68-cns-rare-2026-12.json"; batches.push(pool68CnsRareResults);
import pool71ThoracicGynaeResults from "./paper-results-fulltext-pool71-thoracic-gynae-2026-12.json"; batches.push(pool71ThoracicGynaeResults);
import pool69GiResults from "./paper-results-fulltext-pool69-gi-2026-12.json"; batches.push(pool69GiResults);
import pool70HemeResults from "./paper-results-fulltext-pool70-heme-2026-12.json"; batches.push(pool70HemeResults);
import pool72UnreadResults from "./paper-results-fulltext-pool72-unread-2026-12.json"; batches.push(pool72UnreadResults);
import pool74HemeResults from "./paper-results-fulltext-pool74-heme-2026-12.json"; batches.push(pool74HemeResults);
import pool75GiResults from "./paper-results-fulltext-pool75-gi-2026-12.json"; batches.push(pool75GiResults);
import pool76BreastResults from "./paper-results-fulltext-pool76-breast-2026-12.json"; batches.push(pool76BreastResults);
import pool79CnsRareResults from "./paper-results-fulltext-pool79-cns-rare-2026-12.json"; batches.push(pool79CnsRareResults);
import pool80UnreadResults from "./paper-results-fulltext-pool80-unread-2026-12.json"; batches.push(pool80UnreadResults);
import pool84HemeResults from "./paper-results-fulltext-pool84-heme-2026-12.json"; batches.push(pool84HemeResults);
import pool85FloorResults from "./paper-results-fulltext-pool85-floor-2026-12.json"; batches.push(pool85FloorResults);
import pool86CnsRareResults from "./paper-results-fulltext-pool86-cns-rare-2026-12.json"; batches.push(pool86CnsRareResults);
import pool87UnreadResults from "./paper-results-fulltext-pool87-unread-2026-12.json"; batches.push(pool87UnreadResults);
import pool88BreastResults from "./paper-results-fulltext-pool88-breast-2026-12.json"; batches.push(pool88BreastResults);
import pool81FloorResults from "./paper-results-fulltext-pool81-floor-2026-12.json"; batches.push(pool81FloorResults);
import pool90UnreadResults from "./paper-results-fulltext-pool90-unread-2026-12.json"; batches.push(pool90UnreadResults);
import pool98FloorResults from "./paper-results-fulltext-pool98-floor-2026-12.json"; batches.push(pool98FloorResults);
import pool96CnsRareResults from "./paper-results-fulltext-pool96-cns-rare-2026-12.json"; batches.push(pool96CnsRareResults);
import pool92GiResults from "./paper-results-fulltext-pool92-gi-2026-12.json"; batches.push(pool92GiResults);
import pool93BreastResults from "./paper-results-fulltext-pool93-breast-2026-12.json"; batches.push(pool93BreastResults);
import pool95GuMelResults from "./paper-results-fulltext-pool95-gu-mel-2026-12.json"; batches.push(pool95GuMelResults);
import pool94ThoracicGynaeResults from "./paper-results-fulltext-pool94-thoracic-gynae-2026-12.json"; batches.push(pool94ThoracicGynaeResults);
import pool91HemeResults from "./paper-results-fulltext-pool91-heme-2026-12.json"; batches.push(pool91HemeResults);
import pool97UnreadResults from "./paper-results-fulltext-pool97-unread-2026-12.json"; batches.push(pool97UnreadResults);
import pool99FloorResults from "./paper-results-fulltext-pool99-floor-2026-12.json"; batches.push(pool99FloorResults);
import pool100UnreadResults from "./paper-results-fulltext-pool100-unread-2026-12.json"; batches.push(pool100UnreadResults);
import pool101CnsRareResults from "./paper-results-fulltext-pool101-cns-rare-2026-12.json"; batches.push(pool101CnsRareResults);
import pool102GiResults from "./paper-results-fulltext-pool102-gi-2026-12.json"; batches.push(pool102GiResults);
import pool103BreastResults from "./paper-results-fulltext-pool103-breast-2026-12.json"; batches.push(pool103BreastResults);
import pool105ThoracicGynaeResults from "./paper-results-fulltext-pool105-thoracic-gynae-2026-12.json"; batches.push(pool105ThoracicGynaeResults);
import pool106HemeResults from "./paper-results-fulltext-pool106-heme-2026-12.json"; batches.push(pool106HemeResults);
import pool107UnreadResults from "./paper-results-fulltext-pool107-unread-2026-12.json"; batches.push(pool107UnreadResults);
import pool108FloorResults from "./paper-results-fulltext-pool108-floor-2026-12.json"; batches.push(pool108FloorResults);
import pool109FloorResults from "./paper-results-fulltext-pool109-floor-2026-12.json"; batches.push(pool109FloorResults);
import pool110GiResults from "./paper-results-fulltext-pool110-gi-2026-12.json"; batches.push(pool110GiResults);
import pool111GuMelResults from "./paper-results-fulltext-pool111-gu-mel-2026-12.json"; batches.push(pool111GuMelResults);
import pool112BreastResults from "./paper-results-fulltext-pool112-breast-2026-12.json"; batches.push(pool112BreastResults);
import pool113CnsRareResults from "./paper-results-fulltext-pool113-cns-rare-2026-12.json"; batches.push(pool113CnsRareResults);
import supplementPool127 from "./paper-results-fulltext-pool127-breast-2026-12.json"; batches.push(supplementPool127);
import supplementPool132 from "./paper-results-fulltext-pool132-pre2018-rcts-2026-12.json"; batches.push(supplementPool132);
import supplementPool128 from "./paper-results-fulltext-pool128-gi-2026-12.json"; batches.push(supplementPool128);
import supplementPool126 from "./paper-results-fulltext-pool126-heme-2026-12.json"; batches.push(supplementPool126);
import supplementPool129 from "./paper-results-fulltext-pool129-cns-rare-2026-12.json"; batches.push(supplementPool129);
import supplementPool131 from "./paper-results-fulltext-pool131-unread-rcts-2026-12.json"; batches.push(supplementPool131);
import supplementPool137 from "./paper-results-fulltext-pool137-gi-2026-12.json"; batches.push(supplementPool137);
import supplementPool138 from "./paper-results-fulltext-pool138-pre2018-rcts-2026-12.json"; batches.push(supplementPool138);
import supplementPool139 from "./paper-results-fulltext-pool139-heme-2026-12.json"; batches.push(supplementPool139);
import supplementPool140 from "./paper-results-fulltext-pool140-cns-rare-2026-12.json"; batches.push(supplementPool140);
import supplementPool141 from "./paper-results-fulltext-pool141-unread-rcts-2026-12.json"; batches.push(supplementPool141);
import supplementPool147 from "./paper-results-fulltext-pool147-pre2018-rcts-2026-12.json"; batches.push(supplementPool147);
import supplementPool150 from "./paper-results-fulltext-pool150-floor-2026-12.json"; batches.push(supplementPool150);
import supplementPool152 from "./paper-results-fulltext-pool152-unread-rcts-2026-12.json"; batches.push(supplementPool152);
import supplementPool149 from "./paper-results-fulltext-pool149-heme-2026-12.json"; batches.push(supplementPool149);
import supplementPool142 from "./paper-results-fulltext-pool142-floor-2026-12.json"; batches.push(supplementPool142);
import supplementPool146 from "./paper-results-fulltext-pool146-breast-2026-12.json"; batches.push(supplementPool146);
import supplementPool154 from "./paper-results-fulltext-pool154-gu-mel-hnscc-2026-12.json"; batches.push(supplementPool154);
import supplementPool155 from "./paper-results-fulltext-pool155-breast-2026-12.json"; batches.push(supplementPool155);
import supplementPool158 from "./paper-results-fulltext-pool158-thoracic-gynae-2026-12.json"; batches.push(supplementPool158);
import supplementPool156 from "./paper-results-fulltext-pool156-gi-2026-12.json"; batches.push(supplementPool156);
import supplementPool160 from "./paper-results-fulltext-pool160-unread-rcts-2026-12.json"; batches.push(supplementPool160);
import supplementPool153 from "./paper-results-fulltext-pool153-floor-2026-12.json"; batches.push(supplementPool153);
import pool157Floor from "./paper-results-fulltext-pool157-floor-2026-12.json"; batches.push(pool157Floor);
import supplementPool161 from "./paper-results-fulltext-pool161-heme-2026-12.json"; batches.push(supplementPool161);
import supplementPool159 from "./paper-results-fulltext-pool159-pre2018-rcts-2026-12.json"; batches.push(supplementPool159);
import supplementPool164 from "./paper-results-fulltext-pool164-gu-mel-hnscc-2026-12.json"; batches.push(supplementPool164);
import supplementPool163 from "./paper-results-fulltext-pool163-breast-2026-12.json"; batches.push(supplementPool163);
import supplementPool170 from "./paper-results-fulltext-pool170-cns-rare-2026-12.json"; batches.push(supplementPool170);
import { pool177Results } from "./reasoning/ingestion-backfill-pool177-cns-rare-2026-12"; batches.push(pool177Results());
import supplementPool183 from "./paper-results-fulltext-pool183-gu-2026-12.json"; batches.push(supplementPool183);
import supplementPool184 from "./paper-results-fulltext-pool184-breast-heme-2026-12.json"; batches.push(supplementPool184);
import supplementPool186 from "./paper-results-fulltext-pool186-pre2020-2026-12.json"; batches.push(supplementPool186);
import pool187 from "./paper-results-fulltext-pool187-floor-2026-12.json";
batches.push(pool187);
// Every pool registered in reasoning/ingestion-pools.ts, in its order. Add a pool there, not here.
import { ingestionPools } from "./reasoning/ingestion-pools"; for (const pool of ingestionPools) batches.push(pool.results);
const byPmid: Record<string, unknown[]> = {};
for (const batch of batches) {
  for (const [pmid, results] of Object.entries(batch)) {
    byPmid[pmid] = byPmid[pmid] ? [...byPmid[pmid], ...results] : [...results];
  }
}

// Where Wave 9H cites an already extracted result, attach graph metadata to that row. The full-text
// extraction retains its source and any extra detail that an abstract does not carry.
const wave9hLegacyRows: Readonly<Record<string, { index: number; startsWith: string }>> = {
  "wave9h-pacific-os-hr": { index: 0, startsWith: "Updated OS was consistent" },
  "wave9h-pacific-os-median": { index: 1, startsWith: "Median OS was 47.5" },
  "wave9h-pacific-os-5y": { index: 2, startsWith: "Estimated 5-year rates" },
  "wave9h-pacific-pfs-hr": { index: 3, startsWith: "Updated PFS was consistent" },
  "wave9h-pacific-pfs-median": { index: 4, startsWith: "Median PFS was 16.9" },
  "wave9h-pacific-pfs-5y": { index: 5, startsWith: "Estimated 5-year rates" },
  "wave9h-stellar-dfs-3y": { index: 0, startsWith: "Three-year DFS was" },
  "wave9h-stellar-dfs-hr": { index: 1, startsWith: "The HR for DFS between the two groups" },
  "wave9h-stellar-os-3y": { index: 2, startsWith: "Three-year OS was" },
  "wave9h-stellar-acute-grade3": { index: 8, startsWith: "The prevalence of acute grade III-V toxicities" },
  "wave9h-splash-rpfs-median": { index: 21, startsWith: "The median (95% CI) rPFS was" },
  "wave9h-splash-psa50": { index: 23, startsWith: "A PSA decline of ≥50%" },
  "wave9h-splash-orr": { index: 24, startsWith: "Ten participants had evaluable disease" },
};
for (const [pmid, results] of Object.entries(wave9hBackfill)) {
  const merged = (byPmid[pmid] ??= []);
  for (const result of results) {
    const match = wave9hLegacyRows[result.id];
    if (!match) {
      merged.push(result);
      continue;
    }
    const existing = PaperResultSchema.parse(merged[match.index]);
    if (existing.kind !== result.kind || !("endpoint" in existing) || existing.endpoint !== result.endpoint
        || !existing.source.text.startsWith(match.startsWith) || existing.id) {
      throw new Error(`Wave 9H could not match legacy result ${pmid} for ${result.id}`);
    }
    merged[match.index] = {
      ...existing,
      id: result.id,
      cohort: result.cohort,
      ...("timeOrigin" in result && { timeOrigin: result.timeOrigin }),
      ...("supersedes" in result && { supersedes: result.supersedes }),
    };
  }
}

bindLegacyResults(byPmid);
import pool179 from "./paper-results-fulltext-pool179-floor-2026-12.json";
import { registerPool179 } from "./reasoning/ingestion-backfill-pool179-floor-2026-12";
registerPool179(byPmid, pool179);
// Retain the printed intervals and the differences between Figure 3 and the
// prose. ENZAMET defines deterioration-free survival from random assignment.
for (const [domain, key] of [
  ["physical functioning", "physical"], ["overall health and quality of life", "overall"],
  ["cognitive functioning", "cognitive"], ["fatigue", "fatigue"],
] as const) {
  const rows = byPmid["34928708"];
  const i = rows.findIndex(r => (r as { endpoint?: string }).endpoint === "Deterioration-free survival, " + domain);
  const row = PaperResultSchema.parse(rows[i]);
  if (row.kind !== "landmark-rate" || row.id || !row.source.location?.startsWith("Figure 3")) {
    throw new Error("Check ENZAMET Figure 3, " + domain);
  }
  // This is a composite patient-reported outcome. The safety classifier
  // mistakes "discontinuation" alone for a toxicity endpoint. Keep the full
  // Methods wording in context, including the threshold for later recovery.
  rows[i] = {
    ...row, id: "p187-enza-" + key, cohort: "enzamet-itt", timeOrigin: "randomization",
    endpointDefinition: "Time from randomisation to a fall of at least 10 points from baseline without later improvement of at least 10 points over baseline, clinical progression, stopping study treatment or death from any cause, whichever came first.",
    context: {
      location: "Statistical Considerations",
      text: "It was defined as the time from random assignment until the earliest of the following events: a 10-point or greater deterioration from baseline in the pertinent aspect of HRQL (without a subsequent 10-point or greater improvement compared with baseline), clinical progression, treatment discontinuation, or death from any cause.",
    },
  };
}
// Bind the existing direct cognitive functioning score-difference row so it is citable alongside the 36-month composite.
{
  const rows = byPmid["34928708"];
  const i = rows.findIndex(r => (r as { endpoint?: string }).endpoint === "Mean difference in cognitive functioning until progression");
  const row = PaperResultSchema.parse(rows[i]);
  if (row.kind !== "score-difference" || row.id) {
    throw new Error("Check ENZAMET direct cognitive functioning score row");
  }
  rows[i] = { ...row, id: "p187-enza-cognitive-score", cohort: "p111-enza" };
}
// NCT01772004, dose expansion secondary outcomes. Both survival clocks
// start at first administration. Keep the existing results and their claims.
for (const id of ["acc-avel-mpfs", "acc-avel-mos", "acc-avel-os-year"]) {
  const rows = byPmid["30348224"];
  const i = rows.findIndex(r => (r as { id?: string }).id === id);
  const row = PaperResultSchema.parse(rows[i]);
  if (!("timeOrigin" in row) || row.timeOrigin !== "not-stated") throw new Error("Check JAVELIN clock for " + id);
  rows[i] = { ...row, timeOrigin: "start-of-treatment" };
}
import { appendPool77Results } from "./reasoning/ingestion-backfill-pool77-thoracic-gynae-2026-12"; appendPool77Results(byPmid);
import { appendPool78Results } from "./reasoning/ingestion-backfill-pool78-gu-mel-2026-12"; appendPool78Results(byPmid);
import { supplementPool82 } from "./reasoning/ingestion-backfill-pool82-gi-2026-12"; supplementPool82(byPmid);
import { extendPool83 } from "./reasoning/ingestion-backfill-pool83-gu-mel-2026-12"; extendPool83(byPmid);
import { appendPool89Results } from "./reasoning/ingestion-backfill-pool89-thoracic-gynae-2026-12"; appendPool89Results(byPmid);
import pool104GuMelResults from "./paper-results-fulltext-pool104-gu-mel-2026-12.json"; import { registerPool104 } from "./reasoning/ingestion-backfill-pool104-gu-mel-2026-12"; registerPool104(byPmid, pool104GuMelResults);
import { supplementPool124 } from "./reasoning/ingestion-backfill-pool124-gu-mel-hnscc-2026-12"; supplementPool124(byPmid);
import { supplementPool125 } from "./reasoning/ingestion-backfill-pool125-thoracic-gynae-2026-12"; supplementPool125(byPmid);
import { supplementPool130 } from "./reasoning/ingestion-backfill-pool130-floor-2026-12"; supplementPool130(byPmid);
import { supplementPool133 } from "./reasoning/ingestion-backfill-pool133-floor-2026-12"; supplementPool133(byPmid);
import { supplementPool134 } from "./reasoning/ingestion-backfill-pool134-gu-mel-hnscc-2026-12"; supplementPool134(byPmid);
import { supplementPool135 } from "./reasoning/ingestion-backfill-pool135-thoracic-gynae-2026-12"; supplementPool135(byPmid);
import { supplementPool136 } from "./reasoning/ingestion-backfill-pool136-breast-2026-12"; supplementPool136(byPmid);
import { supplementPool143 } from "./reasoning/ingestion-backfill-pool143-floor-2026-12"; supplementPool143(byPmid);
import { supplementPool145 } from "./reasoning/ingestion-backfill-pool145-thoracic-gynae-2026-12"; supplementPool145(byPmid);
import { supplementPool151 } from "./reasoning/ingestion-backfill-pool151-cns-rare-2026-12"; supplementPool151(byPmid);
import { supplementPool144 } from "./reasoning/ingestion-backfill-pool144-gu-mel-hnscc-2026-12"; supplementPool144(byPmid);
import { supplementPool148 } from "./reasoning/ingestion-backfill-pool148-gi-2026-12"; supplementPool148(byPmid);
import { supplementPool180 } from "./reasoning/ingestion-backfill-pool180-floor-2026-12"; supplementPool180(byPmid);
import pool181 from "./paper-results-fulltext-pool181-thoracic-2026-12.json";
import { registerPool181 } from "./reasoning/ingestion-backfill-pool181-thoracic-2026-12";
registerPool181(byPmid, pool181);
import pool185 from "./paper-results-fulltext-pool185-gi-mel-hnscc-2026-12.json";
import { registerPool185 } from "./reasoning/ingestion-backfill-pool185-gi-mel-hnscc-2026-12";
registerPool185(byPmid, pool185);
// Pool 147 supplies earlier estimates of these same contrasts. Keep the later
// reports as the current readings and preserve the existing SOFT follow-up chain.
for (const [pmid, later, earlier] of [
  ["39259927", "aphinity-idfs-hr-node-positive-2024", "p147-aph-positive"],
  ["36493334", "bsurv-soft-os", "p147-soft-os"],
] as const) {
  const rows = byPmid[pmid];
  const index = rows.findIndex(row => (row as { id?: string }).id === later);
  const cut = PaperResultSchema.parse(rows[index]);
  if (cut.kind !== "relative-effect" || cut.measure !== "hazard-ratio" || cut.supersedes) {
    throw new Error("Check the follow-up for " + later);
  }
  rows[index] = { ...cut, supersedes: earlier };
}

// Pool 149: register primary PubMed records for BRUIN CLL-313 and CANOVA.
import { keyPapers } from "./key-papers";
for (const { pmid, pmcid, doi, nct, ...report } of [
  {
    id: "paper-bruin-cll-313-jurczak-jco-2026",
    name: "BRUIN CLL-313: Pirtobrutinib versus bendamustine plus rituximab in untreated CLL or small lymphocytic lymphoma",
    authors: "Jurczak W, Kwiatek M, Czyz J, et al.", participants: 282,
    pmid: "41363773", pmcid: "PMC12904224", doi: "10.1200/jco-25-02380", nct: "NCT05023980",
    cancers: ["cll"], drugs: ["pirtobrutinib", "bendamustine", "rituximab"],
    tldr: "People taking pirtobrutinib lived longer without their disease worsening than those given bendamustine and rituximab.",
    summary: "This open-label phase 3 trial compared continuous pirtobrutinib with six cycles of bendamustine and rituximab. An independent committee assessed progression. People with a known deletion of chromosome 17p were excluded.",
    findings: ["At 24 months, an estimated 93.4% with pirtobrutinib and 70.7% with bendamustine and rituximab were alive without progression."],
    whatItMeans: "The trial showed better disease control with pirtobrutinib. Whether it helps people live longer remains uncertain.",
    caveats: ["Few deaths had occurred at the interim analysis. Patients could switch to pirtobrutinib after progression."],
  },
  {
    id: "paper-canova-popat-jco-2026",
    name: "CANOVA: Venetoclax versus pomalidomide with dexamethasone for relapsed or refractory myeloma with t(11;14)",
    authors: "Popat R, Beksac M, Dimopoulos MA, et al.", participants: 263,
    pmid: "41370738", pmcid: "PMC12794717", doi: "10.1200/jco-25-00924", nct: "NCT03539744",
    cancers: ["multiple-myeloma"], drugs: ["venetoclax", "pomalidomide", "dexamethasone"],
    tldr: "More people responded to venetoclax, but the trial could not establish that it kept myeloma under control longer than pomalidomide.",
    summary: "This randomised phase 3 trial enrolled people whose myeloma carried the t(11;14) chromosome change and who had received at least two lines of treatment. Both groups also received dexamethasone. Independent review assessed progression.",
    findings: ["Median progression-free survival was 9.9 months with venetoclax and 5.8 months with pomalidomide. The difference was not statistically significant."],
    whatItMeans: "The higher response rate leaves a survival benefit uncertain. Fatal infections occurred in the venetoclax group.",
    caveats: ["More patients on pomalidomide started another treatment before confirmed progression. This complicates the comparison."],
  },
]) {
  if (keyPapers.some(p => p.id === report.id)) continue;
  keyPapers.push({
    ...report, pmid, doi, kind: "paper", paperType: "rct", studyRole: "primary-report", asOf: "2026-12-12",
    journal: "Journal of Clinical Oncology", journals: ["jco"], year: 2026, trials: [nct.toLowerCase()],
    pubmedIndex: {
      pmid, pmcid, doi, registrations: [nct],
      publicationTypes: ["Journal Article", "Clinical Trial, Phase III", "Randomized Controlled Trial", "Multicenter Study", "Comparative Study", "Research Support, Non-U.S. Gov't"],
    },
    links: [
      { label: "Journal of Clinical Oncology", url: `https://doi.org/${doi}` },
      { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
      { label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` },
      { label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` },
    ],
  });
}

// VIM has a PubMed registration but no separate trial page in the corpus.
if (!keyPapers.some(p => p.pmid === "35706488")) {
  keyPapers.push({
    id: "paper-vim-fennell-eclinm-2022", kind: "paper", asOf: "2026-12-12",
    name: "VIM: Oral vinorelbine with active symptom control for relapsed pleural mesothelioma",
    authors: "Fennell DA, Porter C, Lester J, et al.", journal: "EClinicalMedicine", year: 2022,
    pmid: "35706488", doi: "10.1016/j.eclinm.2022.101432", paperType: "rct", studyRole: "primary-report",
    pubmedIndex: {
      pmid: "35706488", pmcid: "PMC9124711", doi: "10.1016/j.eclinm.2022.101432",
      registrations: ["NCT02139904"], publicationTypes: ["Journal Article"],
    },
    cancers: ["pleural-mesothelioma"], drugs: ["vinorelbine"], participants: 154,
    tldr: "Adding oral vinorelbine to symptom care delayed worsening of mesothelioma after platinum chemotherapy. The trial did not show that people lived longer.",
    summary: "This open-label phase 2 trial randomly assigned 98 people to oral vinorelbine with active symptom control and 56 to symptom control alone. The main outcome was time until the cancer grew or the person died.",
    findings: [
      "Median progression-free survival was 4.2 months with vinorelbine and 2.8 months with symptom control alone.",
      "Median overall survival was 9.3 and 9.1 months, respectively.",
      "Severe neutropenia affected 12 of 96 people assessed on vinorelbine and none of 51 assessed on symptom control alone.",
    ],
    whatItMeans: "A delay in progression came with a risk of a severe fall in infection-fighting white blood cells.",
    caveats: ["The investigators knew the treatment assignments. This phase 2 screening trial used a one-sided 80% confidence bound."],
    links: [
      { label: "EClinicalMedicine", url: "https://doi.org/10.1016/j.eclinm.2022.101432" },
      { label: "PubMed", url: "https://pubmed.ncbi.nlm.nih.gov/35706488/" },
      { label: "PubMed Central", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9124711/" },
      { label: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/study/NCT02139904" },
    ],
  });
}
import pool182 from "./paper-results-fulltext-pool182-gynae-rare-2026-12.json";
import { registerPool182 } from "./reasoning/ingestion-backfill-pool182-gynae-rare-2026-12";
registerPool182(byPmid, keyPapers, pool182);

// Pool 183 adds three first readings. Register their primary sources alongside
// the batch so each PMID resolves to a paper and each cohort to its own trial.
import { trials } from "./trials";
const guSources = [
  {
    pmid: "25001888", pmcid: "PMC4410298", doi: "10.1016/j.eururo.2014.06.034",
    id: "paper-mrc-te23-huddart-eur-urol-2015", trial: "mrc-te23",
    name: "MRC TE23: intensive induction chemotherapy versus standard BEP for poor-prognosis germ cell tumours",
    journal: "European Urology", journals: ["european-urology"], year: 2015,
    authors: "Huddart RA, Gabe R, Cafferty FH, et al.", participants: 89,
    cancers: ["non-seminoma"], drugs: ["carboplatin", "bleomycin", "vincristine", "cisplatin", "etoposide"],
    registration: { registry: "ISRCTN", id: "ISRCTN53643604" },
    publicationTypes: ["Clinical Trial, Phase II", "Comparative Study", "Research Support, Non-U.S. Gov't", "Multicenter Study", "Randomized Controlled Trial", "Journal Article"],
    tldr: "The intensive regimen met the response target but caused more severe blood problems.",
    summary: "This randomised phase 2 trial compared intensive induction followed by modified BEP with standard BEP. It included testicular and extragonadal tumours. The main test asked whether the intensive regimen cleared a prespecified response threshold.",
    findings: ["A favourable response occurred in 74.4% with CBOP/BEP and 60.9% with BEP."],
    whatItMeans: "The results supported further study. Whether the intensive regimen helps people live longer remained uncertain.",
    caveats: ["The trial was too small for a definitive survival comparison. The estimates combine several primary sites."],
  },
  {
    pmid: "35013615", pmcid: "PMC9406237", doi: "10.1038/s41591-021-01600-6",
    id: "paper-imbassador250-powles-nat-med-2022", trial: "imbassador250",
    name: "IMbassador250: atezolizumab with enzalutamide versus enzalutamide alone in metastatic castration-resistant prostate cancer",
    journal: "Nature Medicine", journals: ["nature-medicine"], year: 2022,
    authors: "Powles T, Yuen KC, Gillessen S, et al.", participants: 759,
    cancers: ["prostate"], drugs: ["atezolizumab", "enzalutamide"],
    registration: { registry: "ClinicalTrials.gov", id: "NCT03016312" },
    publicationTypes: ["Clinical Trial, Phase III", "Research Support, Non-U.S. Gov't", "Randomized Controlled Trial", "Journal Article"],
    tldr: "Adding atezolizumab to enzalutamide did not show a survival benefit.",
    summary: "This open-label phase 3 trial enrolled men whose prostate cancer had progressed after treatment to block androgen production. The monitoring committee recommended stopping early because a survival benefit was unlikely.",
    findings: ["The hazard ratio for death was 1.12 with atezolizumab plus enzalutamide versus enzalutamide alone."],
    whatItMeans: "The trial left open whether any small subgroup might benefit from adding immunotherapy.",
    caveats: ["The biomarker analyses were exploratory and some subgroups were small."],
  },
  {
    pmid: "39214051", pmcid: "PMC11402049", doi: "10.1016/j.esmoop.2024.103690",
    id: "paper-inducomain-rodriguez-vida-esmo-open-2024", trial: "inducomain",
    name: "INDUCOMAIN: avelumab before, during and after chemotherapy for metastatic urothelial carcinoma",
    journal: "ESMO Open", journals: ["esmo-open"], year: 2024,
    authors: "Rodriguez-Vida A, Valderrama BP, Castellano D, et al.", participants: 85,
    cancers: ["urothelial"], drugs: ["avelumab", "carboplatin", "gemcitabine"],
    registration: { registry: "ClinicalTrials.gov", id: "NCT03390595" },
    publicationTypes: ["Clinical Trial, Phase II", "Multicenter Study", "Randomized Controlled Trial", "Journal Article"],
    tldr: "Starting avelumab before chemotherapy did not significantly improve the response rate.",
    summary: "This randomised phase 2 trial compared an avelumab sequence with carboplatin and gemcitabine alone in people who could not receive cisplatin. The experimental group started avelumab alone and continued it during and after chemotherapy.",
    findings: ["The response rate was 59.5% with the avelumab sequence and 53.5% with chemotherapy alone."],
    whatItMeans: "This trial cannot tell us the effect of starting avelumab only after chemotherapy has controlled the cancer.",
    caveats: ["Some patients progressed or died during induction before chemotherapy could start."],
  },
];

for (const { trial, registration, publicationTypes, pmid, pmcid, doi, ...paper } of guSources) {
  const links = [
    { label: paper.journal, url: `https://doi.org/${doi}` },
    { label: "PubMed", url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/` },
    { label: "PubMed Central", url: `https://pmc.ncbi.nlm.nih.gov/articles/${pmcid}/` },
  ];
  const nct = registration.registry === "ClinicalTrials.gov" ? registration.id : undefined;
  if (nct) links.push({ label: "ClinicalTrials.gov", url: `https://clinicaltrials.gov/study/${nct}` });
  const common = { asOf: "2026-12-12", links, registrations: [registration] };
  keyPapers.push({
    ...paper, ...common, kind: "paper", paperType: "rct", studyRole: "primary-report", pmid, doi, trials: [trial],
    pubmedIndex: { pmid, pmcid, doi, publicationTypes, registrations: nct ? [nct] : [] },
    ...(trial === "imbassador250" && { analysisTiming: { arms: [
      { name: "Atezolizumab plus enzalutamide", medianFollowUpMonths: 15.2, spread: { type: "confidence-interval" as const, lower: 14, upper: 17 } },
      { name: "Enzalutamide", medianFollowUpMonths: 16.6, spread: { type: "confidence-interval" as const, lower: 14.7, upper: 18.4 } },
    ] } }),
  });
  // IMbassador250 already has a trial record in the prostate treatment spike.
  if (trial === "imbassador250") continue;
  trials.push({
    ...common, kind: "trial", id: trial, name: trial === "mrc-te23" ? "MRC TE23" : "INDUCOMAIN",
    phase: "2", yearReported: paper.year, nct, keyPapers: [paper.id], cancers: paper.cancers, drugs: paper.drugs,
    setting: trial === "mrc-te23" ? "First-line treatment for poor-prognosis extracranial germ cell tumours"
      : "First-line treatment for metastatic urothelial carcinoma in people ineligible for cisplatin",
    tldr: paper.tldr, summary: paper.summary, result: paper.findings[0],
  });
}

import { pool114Results } from "./reasoning/ingestion-backfill-pool114-paed-rt-surg-2026-12";
import { pool115Results } from "./reasoning/ingestion-backfill-pool115-thoracic-gynae-2026-12";
import { appendPool116Results } from "./reasoning/ingestion-backfill-pool116-heme-2026-12";
import { pool117Results } from "./reasoning/ingestion-backfill-pool117-prevention-supportive-2026-12";
import { appendPool118Results } from "./reasoning/ingestion-backfill-pool118-floor-lifter-2026-12";
import { appendPool119Results } from "./reasoning/ingestion-backfill-pool119-floor-lifter-2026-12";
import { appendPool120Results } from "./reasoning/ingestion-backfill-pool120-unread-rcts-2026-12";
import { appendPool121Results } from "./reasoning/ingestion-backfill-pool121-breast-2026-12";
import { pool122Results } from "./reasoning/ingestion-backfill-pool122-gi-2026-12";
import { pool123Results } from "./reasoning/ingestion-backfill-pool123-cns-rare-2026-12";

// These legacy pools contribute parsed rows as well as slice records. Finish their
// additions and corrections here so every reader sees the same publication table.
function buildPaperResults(): Record<string, PaperResult[]> {
  const results = z.record(z.string().regex(/^\d+$/), z.array(PaperResultSchema).min(1)).parse(byPmid);
  function addUnread(pool: number, batch: Record<string, PaperResult[]>) {
    for (const [pmid, rows] of Object.entries(batch)) {
      if (results[pmid]) throw new Error(`Pool ${pool} overlaps existing results for PMID ${pmid}`);
      results[pmid] = rows;
    }
  }
  addUnread(114, pool114Results);
  addUnread(115, pool115Results);
  appendPool116Results(results);
  addUnread(117, pool117Results);
  appendPool118Results(results);
  appendPool119Results(results);
  appendPool120Results(results);
  appendPool121Results(results);
  addUnread(122, pool122Results);
  addUnread(123, pool123Results);
  return results;
}

export const paperResults = convexEdition()?.paperResults ?? buildPaperResults();
