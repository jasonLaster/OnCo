import { convexEdition } from "@/lib/convex-edition";
import { wave25ThoracicGynaeBackfill } from "./ingestion-backfill-wave25-thoracic-gynae-2026-12";
import { wave25GuMelBackfill } from "./ingestion-backfill-wave25-gu-mel-2026-12";
import { wave26GuMelBackfill } from "./ingestion-backfill-wave26-gu-mel-2026-12";
import { pool04GuMelBackfill } from "./ingestion-backfill-pool04-gu-mel-2026-12";
import { pool07GuMelBackfill } from "./ingestion-backfill-pool07-gu-mel-2026-12";
import { pool14GuMelBackfill } from "./ingestion-backfill-pool14-gu-mel-2026-12";
import { pool22GuMelBackfill } from "./ingestion-backfill-pool22-gu-mel-2026-12";
import { REGULATORY_CLAIMS } from "./regulatory";
import { cohortProtocols } from "./enrolment-envelopes-pool-closure-2026-12";
import { incidentalGallbladder } from "./incidental-gallbladder";
import { rccTreatment } from "./rcc-treatment";
import { z } from "zod";
import { paperResults } from "@/data/paper-results";
import { paperResultIdsV2 } from "@/data/paper-result-ids-v2";
import { isContentId } from "@/lib/paper-result-v2";
import { ALL_INPUTS } from "@/data";
import { graph } from "@/lib/graph";
import {
  ArgumentGraph, cancerParentsFrom, ClaimSchema, CohortSchema, ConsumerSchema, DefeaterSchema, EnrolmentEnvelopeSchema, ModelInputSchema, ResultBindingSchema, type CitedResult,
} from "@/lib/reasoning/argument";
import { DecisionModelSchema, type DecisionModel, type DecisionModelInput } from "@/lib/reasoning/decision";
import { breastAxillaNodalRt } from "./breast-axilla-nodal-rt";
import { breastSurgery } from "./breast-surgery";
import { mastectomyType } from "./mastectomy-type";
import { breastRadiotherapy } from "./breast-radiotherapy";
import { breastSurvivorship } from "./breast-survivorship";
import { hnsccTreatment } from "./hnscc-treatment";
import { oesophagealTreatment } from "./oesophageal-treatment";
import { metastaticColorectal } from "./metastatic-colorectal";
import { sclcTreatment } from "./sclc-treatment";
import { ovarianRecurrent } from "./ovarian-recurrent";
import { indolentMantleLymphoma } from "./indolent-mantle-lymphoma";
import { hodgkinLymphoma } from "./hodgkin-lymphoma";
import { thyroidTreatment } from "./thyroid-treatment";
import { neuroendocrineTreatment } from "./neuroendocrine-treatment";
import { pleuralMesothelioma } from "./pleural-mesothelioma";
import { allTreatment } from "./all-treatment";
import { gistTreatment } from "./gist-treatment";
import { mpnTreatment } from "./mpn-treatment";
import { cmlTreatment } from "./cml-treatment";
import { softTissueSarcoma } from "./soft-tissue-sarcoma";
import { cutaneousSccMerkel } from "./cutaneous-scc-merkel";
import { nasopharyngealCarcinoma } from "./nasopharyngeal-carcinoma";
import { analScc } from "./anal-scc";
import { testicularGct } from "./testicular-gct";
import { boneSarcoma } from "./bone-sarcoma";
import { idhMutantGlioma } from "./idh-mutant-glioma";
import { waldenstromTreatment } from "./waldenstrom-treatment";
import { tCellLymphoma } from "./t-cell-lymphoma";
import { uvealMelanoma } from "./uveal-melanoma";
import { pcnslTreatment } from "./pcnsl-treatment";
import { adrenocorticalCarcinoma } from "./adrenocortical-carcinoma";
import { kaposiSarcoma } from "./kaposi-sarcoma-treatment";
import { thymicTumours } from "./thymic-tumours";
import { gtnTreatment } from "./gtn-treatment";
import { salivaryGland } from "./salivary-gland";
import { nmibcTreatment } from "./nmibc-treatment";
import { penileCancer } from "./penile-cancer";
import { vulvarCancer } from "./vulvar-cancer";
import { cupTreatment } from "./cup-treatment";
import { neuroblastomaTreatment } from "./neuroblastoma-treatment";
import { extragonadalGermCell } from "./extragonadal-germ-cell";
import { cllTreatment } from "./cll-treatment";
import { amlMdsTreatment } from "./aml-mds-treatment";
import { metastaticHer2 } from "./metastatic-her2";
import { her2Residual } from "./her2-residual";
import { metastaticNsclc } from "./metastatic-nsclc";
import { nsclcEarlyLocal } from "./nsclc-early-local";
import { nsclcStage3 } from "./nsclc-stage3";
import { nsclcResected } from "./nsclc-resected";
import { metastaticHrpos } from "./metastatic-hrpos";
import { hrPositiveCdk46 } from "./hr-positive-cdk46";
import { metastaticTnbc } from "./metastatic-tnbc";
import { tnbcResidual } from "./tnbc-residual";
import { bccTreatment } from "./bcc-treatment";
import { prostateLocalised } from "./prostate-localised";
import { pancreaticFirst } from "./pancreatic-first";
import { gallbladderPolyp } from "./gallbladder-polyp";
import { rectalNeoadjuvant, resolveRectalCard } from "./rectal-neoadjuvant";
import { metastaticProstate } from "./metastatic-prostate";
import { ovarianMaintenance } from "./ovarian-maintenance";
import { glioblastomaMgmt } from "./glioblastoma-mgmt";
import { colonAdjuvant } from "./colon-adjuvant";
import { melanomaIo } from "./melanoma-io";
import { dlbclTreatment } from "./dlbcl-treatment";
import { gynaeEndometrialCervical } from "./gynae-endometrial-cervical";
import { biliaryTractTreatment } from "./biliary-tract-treatment";
import { urothelialTreatment } from "./urothelial-treatment";
import { gastricGejTreatment } from "./gastric-gej-treatment";
import { myelomaTreatment } from "./myeloma-treatment";
import { hccTreatment } from "./hcc-treatment";
import { surrogateClosureBackfill } from "./surrogate-closure-backfill-2026-12";
import { wave24TbgBackfill } from "./ingestion-backfill-wave24-tbg-2026-12";
import { breastGynaeBackfill } from "./ingestion-backfill-breast-gynae-2026-12";
import { wave24GmhBackfill } from "./ingestion-backfill-wave24-gmh-2026-12";
import { guMelHnsccBackfill } from "./ingestion-backfill-gu-mel-hnscc-2026-12";
import { wave24HemeBackfill } from "./ingestion-backfill-wave24-heme-2026-12";
import { wave25HemeLymphoidBackfill } from "./ingestion-backfill-wave25-heme-lymphoid-2026-12";
import { wave26HemeLymphoidBackfill } from "./ingestion-backfill-wave26-heme-lymphoid-2026-12";
import { pool05HemeBackfill } from "./ingestion-backfill-pool05-heme-2026-12";
import { pool08HemeBackfill } from "./ingestion-backfill-pool08-heme-2026-12";
import { wave25HemeMyeloidBackfill } from "./ingestion-backfill-wave25-heme-myeloid-2026-12";
import { wave26HemeMyeloidBackfill } from "./ingestion-backfill-wave26-heme-myeloid-2026-12";
import { hemeLymphoidBackfill } from "./ingestion-backfill-heme-lymphoid-2026-12";
import { ingestionBackfill, type SliceAddition } from "./ingestion-backfill-2026-12";
import { ingestionBackfillThoracic } from "./ingestion-backfill-thoracic-2026-12";
import { ingestionBackfillWave8 } from "./ingestion-backfill-wave8-2026-12";
import { wave24GiBackfill } from "./ingestion-backfill-wave24-gi-2026-12";
import { wave25GiBackfill } from "./ingestion-backfill-wave25-gi-2026-12";
import { wave26GiBackfill } from "./ingestion-backfill-wave26-gi-2026-12";
import { pool03GiBackfill } from "./ingestion-backfill-pool03-gi-2026-12";
import { pool10GiBackfill } from "./ingestion-backfill-pool10-gi-2026-12";
import { pool18GiBackfill } from "./ingestion-backfill-pool18-gi-2026-12";
import { giBackfill } from "./ingestion-backfill-gi-2026-12";
import { wave9hBackfill } from "./ingestion-backfill-wave9-gi-gu-2026-12";
import { wave10hBreastBackfill } from "./ingestion-backfill-wave10-breast-2026-12";
import { wave11iBreastBackfill } from "./ingestion-backfill-wave11-breast-2026-12";
import { wave24CsrBackfill } from "./ingestion-backfill-wave24-csr-2026-12";
import { wave25BreastBackfill } from "./ingestion-backfill-wave25-breast-2026-12";
import { wave25CnsRareBackfill } from "./ingestion-backfill-wave25-cns-rare-2026-12";
import { wave26CnsRareBackfill } from "./ingestion-backfill-wave26-cns-rare-2026-12";
import { pool06CnsRareBackfill } from "./ingestion-backfill-pool06-cns-rare-2026-12";
import { pool11CnsRareBackfill } from "./ingestion-backfill-pool11-cns-rare-2026-12";
import { pool13CnsRareBackfill } from "./ingestion-backfill-pool13-cns-rare-2026-12";
import { pool15HemeBackfill } from "./ingestion-backfill-pool15-heme-2026-12";
import { pool20FloorBackfill } from "./ingestion-backfill-pool20-floor-2026-12";
import { pool19CnsRareBackfill } from "./ingestion-backfill-pool19-cns-rare-2026-12";
import { pool21UnreadBackfill } from "./ingestion-backfill-pool21-unread-2026-12";
import { pool24HemeBackfill } from "./ingestion-backfill-pool24-heme-2026-12";
import { wave26BreastBackfill } from "./ingestion-backfill-wave26-breast-2026-12";
import { wave26ThoracicGynaeBackfill } from "./ingestion-backfill-wave26-thoracic-gynae-2026-12";
import { pool02ThoracicGynaeBackfill } from "./ingestion-backfill-pool02-thoracic-gynae-2026-12";
import { pool12ThoracicGynaeBackfill } from "./ingestion-backfill-pool12-thoracic-gynae-2026-12";
import { pool16ThoracicGynaeBackfill } from "./ingestion-backfill-pool16-thoracic-gynae-2026-12";
import { pool23ThoracicGynaeBackfill } from "./ingestion-backfill-pool23-thoracic-gynae-2026-12";
import { wave26UnboundBackfill } from "./ingestion-backfill-wave26-unbound-2026-12";
import { pool01BreastBackfill } from "./ingestion-backfill-pool01-breast-2026-12";
import { pool01 } from "./unbound-wiring-pool01-2026-12";
import { pool09BreastBackfill } from "./ingestion-backfill-pool09-breast-2026-12";
import { pool02Unbound } from "./unbound-wiring-pool02-2026-12";
import { pool17BreastBackfill } from "./ingestion-backfill-pool17-breast-2026-12";
import { pool25BreastBackfill } from "./ingestion-backfill-pool25-breast-2026-12";
import { myeloidCnsSarcomaBackfill } from "./ingestion-backfill-myeloid-cns-sarcoma-2026-12";
import { ingestionBackfillWave9HemeGynae } from "./ingestion-backfill-wave9-heme-gynae-2026-12";
import { registerPool26 } from "./ingestion-backfill-pool26-floor-2026-12"; registerPool26(ingestionBackfill);
import { registerPool29 } from "./ingestion-backfill-pool29-gu-mel-2026-12"; registerPool29(ingestionBackfill);

/**
 * Argument graphs over the corpus's publication results, one folder per pilot slice. Each slice exports its claims,
 * defeaters, typed result bindings, cohorts and the page cards that rest on its claims; src/lib/reasoning/gates.test.ts
 * holds them to the rules.
 */
const rawSlices = [
  ["tnbc-residual", tnbcResidual],
  ["metastatic-tnbc", metastaticTnbc],
  ["her2-residual", her2Residual],
  ["metastatic-her2", metastaticHer2],
  ["nsclc-early-local", nsclcEarlyLocal],
  ["nsclc-resected", nsclcResected],
  ["metastatic-nsclc", metastaticNsclc],
  ["hr-positive-cdk46", hrPositiveCdk46],
  ["metastatic-hrpos", metastaticHrpos],
  ["colon-adjuvant", { ...colonAdjuvant, inputs: colonAdjuvant.inputs.map(resolveRectalCard) }],
  ["rectal-neoadjuvant", rectalNeoadjuvant],
  ["breast-surgery", breastSurgery],
  ["breast-axilla-nodal-rt", breastAxillaNodalRt],
  ["bcc-treatment", bccTreatment],
  ["prostate-localised", prostateLocalised],
  ["metastatic-prostate", metastaticProstate],
  ["pancreatic-first", pancreaticFirst],
  ["gallbladder-polyp", gallbladderPolyp],
  ["ovarian-maintenance", ovarianMaintenance],
  ["incidental-gallbladder", incidentalGallbladder],
  ["glioblastoma-mgmt", glioblastomaMgmt],
  ["melanoma-io", melanomaIo],
  ["rcc-treatment", rccTreatment],
  ["dlbcl-treatment", dlbclTreatment],
  ["gynae-endometrial-cervical", gynaeEndometrialCervical],
  ["biliary-tract-treatment", biliaryTractTreatment],
  ["urothelial-treatment", urothelialTreatment],
  ["myeloma-treatment", myelomaTreatment],
  ["hcc-treatment", hccTreatment],
  ["mastectomy-type", mastectomyType],
  ["breast-radiotherapy", breastRadiotherapy],
  ["breast-survivorship", breastSurvivorship],
  ["gastric-gej-treatment", gastricGejTreatment],
  ["hnscc-treatment", hnsccTreatment],
  ["oesophageal-treatment", oesophagealTreatment],
  ["cll-treatment", cllTreatment],
  ["metastatic-colorectal", metastaticColorectal],
  ["aml-mds-treatment", amlMdsTreatment],
  ["sclc-treatment", sclcTreatment],
  ["nsclc-stage3", nsclcStage3],
  ["ovarian-recurrent", ovarianRecurrent],
  ["indolent-mantle-lymphoma", indolentMantleLymphoma],
  ["hodgkin-lymphoma", hodgkinLymphoma],
  ["thyroid-treatment", thyroidTreatment],
  ["neuroendocrine-treatment", neuroendocrineTreatment],
  ["pleural-mesothelioma", pleuralMesothelioma],
  ["all-treatment", allTreatment],
  ["gist-treatment", gistTreatment],
  ["mpn-treatment", mpnTreatment],
  ["soft-tissue-sarcoma", softTissueSarcoma],
  ["cutaneous-scc-merkel", cutaneousSccMerkel],
  ["cml-treatment", cmlTreatment],
  ["nasopharyngeal-carcinoma", nasopharyngealCarcinoma],
  ["anal-scc", analScc],
  ["testicular-gct", testicularGct],
  ["bone-sarcoma", boneSarcoma],
  ["idh-mutant-glioma", idhMutantGlioma],
  ["waldenstrom-treatment", waldenstromTreatment],
  ["uveal-melanoma", uvealMelanoma],
  ["t-cell-lymphoma", tCellLymphoma],
  ["adrenocortical-carcinoma", adrenocorticalCarcinoma],
  ["pcnsl-treatment", pcnslTreatment],
  ["kaposi-sarcoma-treatment", kaposiSarcoma],
  ["thymic-tumours", thymicTumours],
  ["gtn-treatment", gtnTreatment],
  ["salivary-gland", salivaryGland],
  ["nmibc-treatment", nmibcTreatment],
  ["penile-cancer", penileCancer],
  ["vulvar-cancer", vulvarCancer],
  ["cup-treatment", cupTreatment],
  ["neuroblastoma-treatment", neuroblastomaTreatment],
  ["extragonadal-germ-cell", extragonadalGermCell],
] as const;

/**
 * A slice with what the article-ingestion rounds added to it (docs/INGESTION-WORKFLOW.md): the additions live in their
 * own files so that a backfill never rewrites a slice's hand-built claims.
 */
function extend<S extends { claims: Readonly<SliceAddition["claims"]>; defeaters: Readonly<SliceAddition["defeaters"]>; bindings: readonly unknown[]; cohorts: readonly unknown[] }>(name: string, slice: S): S {
  const adds = [
    ingestionBackfill[name], ingestionBackfillWave8[name], wave9hBackfill[name], ingestionBackfillWave9HemeGynae[name], wave10hBreastBackfill[name], wave11iBreastBackfill[name],
    breastGynaeBackfill[name], giBackfill[name], ingestionBackfillThoracic[name], guMelHnsccBackfill[name], myeloidCnsSarcomaBackfill[name], hemeLymphoidBackfill[name],
    wave25ThoracicGynaeBackfill[name], wave25GuMelBackfill[name],
    wave26GuMelBackfill[name],
    pool04GuMelBackfill[name],
    pool07GuMelBackfill[name],
    pool14GuMelBackfill[name],
    pool22GuMelBackfill[name],
    wave24TbgBackfill[name], wave24GiBackfill[name], wave24GmhBackfill[name], wave24HemeBackfill[name], wave24CsrBackfill[name],
    wave25BreastBackfill[name], wave25GiBackfill[name], wave25HemeLymphoidBackfill[name], wave25HemeMyeloidBackfill[name], wave25CnsRareBackfill[name],
    wave26BreastBackfill[name], wave26ThoracicGynaeBackfill[name], wave26GiBackfill[name], wave26HemeLymphoidBackfill[name], wave26HemeMyeloidBackfill[name], wave26CnsRareBackfill[name], wave26UnboundBackfill[name],
    pool01BreastBackfill[name],
    pool02ThoracicGynaeBackfill[name],
    pool03GiBackfill[name],
    pool09BreastBackfill[name],
    pool10GiBackfill[name],
    pool17BreastBackfill[name],
    pool18GiBackfill[name],
    pool25BreastBackfill[name],
    require("./ingestion-backfill-pool33-breast-2026-12.ts").pool33BreastBackfill(name, paperResults) as SliceAddition | undefined, // eslint-disable-line @typescript-eslint/no-require-imports
    pool05HemeBackfill[name],
    pool06CnsRareBackfill[name],
    pool08HemeBackfill[name],
    pool01[name],
    pool11CnsRareBackfill[name],
    pool12ThoracicGynaeBackfill[name],
    pool13CnsRareBackfill[name],
    pool20FloorBackfill[name],
    pool21UnreadBackfill[name],
    pool02Unbound[name],
    pool15HemeBackfill[name],
    pool24HemeBackfill[name],
    pool16ThoracicGynaeBackfill[name],
    pool19CnsRareBackfill[name],
    pool23ThoracicGynaeBackfill[name],
  ].filter((a): a is NonNullable<typeof a> => Boolean(a));
  const claims = [...slice.claims, ...adds.flatMap(a => a.claims)];
  const closure = surrogateClosureBackfill(name, claims, slice.defeaters);
  if (closure) adds.push(closure);
  const regulatory = REGULATORY_CLAIMS[name] ?? [];
  if (!adds.length && !regulatory.length) return slice;
  return {
    ...slice,
    claims: [...claims, ...regulatory],
    defeaters: [...slice.defeaters, ...adds.flatMap(a => a.defeaters)],
    bindings: [...slice.bindings, ...adds.flatMap(a => a.bindings)],
    cohorts: [...slice.cohorts, ...adds.flatMap(a => a.cohorts)],
  };
}

import { registerPool30 } from "./ingestion-backfill-pool30-thoracic-gynae-2026-12"; registerPool30(ingestionBackfill);
// A pinned slice already includes every pool. Keep the registration passes off
// the restored objects and share the schema checks and graph assembly below.
const edition = convexEdition();
const namedSlices = (edition ? [] : rawSlices.map(([name, slice]) => [name, extend(name, slice)] as const)) as unknown as typeof rawSlices;
import { appendPool28 } from "./ingestion-backfill-pool28-cns-rare-2026-12"; namedSlices.forEach(appendPool28);
import { appendPool32Heme } from "./ingestion-backfill-pool32-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool32Heme(name, slice));
import { addPool27Gi } from "./ingestion-backfill-pool27-gi-2026-12"; if (!edition) addPool27Gi(namedSlices);
import { registerPool31 } from "./ingestion-backfill-pool31-unread-2026-12"; namedSlices.forEach(registerPool31);
import { appendPool34Heme } from "./ingestion-backfill-pool34-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool34Heme(name, slice));
import { appendPool35Gi } from "./ingestion-backfill-pool35-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool35Gi(name, slice));
import { registerPool36 } from "./ingestion-backfill-pool36-thoracic-gynae-2026-12"; namedSlices.forEach(registerPool36);
import { appendPool39 } from "./ingestion-backfill-pool39-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool39(name, slice));
import { registerPool41 } from "./ingestion-backfill-pool41-gu-mel-2026-12"; namedSlices.forEach(registerPool41);
import { appendPool40 } from "./ingestion-backfill-pool40-cns-rare-2026-12"; namedSlices.forEach(appendPool40);
import { registerPool38 } from "./ingestion-backfill-pool38-breast-2026-12"; namedSlices.forEach(registerPool38);
import { registerPool37 } from "./ingestion-backfill-pool37-unread-2026-12"; namedSlices.forEach(registerPool37);
import { appendPool42Heme } from "./ingestion-backfill-pool42-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool42Heme(name, slice));
import { appendPool43Gi } from "./ingestion-backfill-pool43-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool43Gi(name, slice));
import { registerPool44 } from "./ingestion-backfill-pool44-thoracic-gynae-2026-12"; namedSlices.forEach(registerPool44);
import { appendPool45 } from "./ingestion-backfill-pool45-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool45(name, slice));
import { appendPool46 } from "./ingestion-backfill-pool46-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool46(name, slice));
import { appendPool47 } from "./ingestion-backfill-pool47-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool47(name, slice));
import { appendPool48 } from "./ingestion-backfill-pool48-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool48(name, slice));
import { appendPool49 } from "./ingestion-backfill-pool49-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool49(name, slice));
import { appendPool51 } from "./ingestion-backfill-pool51-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool51(name, slice));
import { appendPool52 } from "./ingestion-backfill-pool52-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool52(name, slice));
import { appendPool53 } from "./ingestion-backfill-pool53-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool53(name, slice));
import { appendPool54 } from "./ingestion-backfill-pool54-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool54(name, slice));
import { appendPool55 } from "./ingestion-backfill-pool55-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool55(name, slice));
import { appendPool58 } from "./ingestion-backfill-pool58-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool58(name, slice));
import { appendPool59 } from "./ingestion-backfill-pool59-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool59(name, slice));
import { appendPool57 } from "./ingestion-backfill-pool57-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool57(name, slice));
import { appendPool56 } from "./ingestion-backfill-pool56-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool56(name, slice));
import { appendPool62 } from "./ingestion-backfill-pool62-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool62(name, slice));
import { appendPool63 } from "./ingestion-backfill-pool63-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool63(name, slice));
import { appendPool61 } from "./ingestion-backfill-pool61-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool61(name, slice));
import { appendPool60 } from "./ingestion-backfill-pool60-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool60(name, slice));
import { appendPool64 } from "./ingestion-backfill-pool64-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool64(name, slice));
import { appendPool66 } from "./ingestion-backfill-pool66-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool66(name, slice));
import { appendPool67 } from "./ingestion-backfill-pool67-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool67(name, slice));
import { appendPool65 } from "./ingestion-backfill-pool65-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool65(name, slice));
import { appendPool68 } from "./ingestion-backfill-pool68-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool68(name, slice));
import { appendPool71 } from "./ingestion-backfill-pool71-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool71(name, slice));
import { appendPool69 } from "./ingestion-backfill-pool69-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool69(name, slice));
import { appendPool70 } from "./ingestion-backfill-pool70-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool70(name, slice));
import { appendPool72 } from "./ingestion-backfill-pool72-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool72(name, slice));
import { appendPool74 } from "./ingestion-backfill-pool74-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool74(name, slice));
import { appendPool75 } from "./ingestion-backfill-pool75-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool75(name, slice));
import { appendPool76 } from "./ingestion-backfill-pool76-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool76(name, slice));
import { appendPool77 } from "./ingestion-backfill-pool77-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool77(name, slice));
import { appendPool78 } from "./ingestion-backfill-pool78-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool78(name, slice));
import { appendPool79 } from "./ingestion-backfill-pool79-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool79(name, slice));
import { appendPool80 } from "./ingestion-backfill-pool80-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool80(name, slice));
import { appendPool82 } from "./ingestion-backfill-pool82-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool82(name, slice));
import { appendPool83 } from "./ingestion-backfill-pool83-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool83(name, slice));
import { appendPool84 } from "./ingestion-backfill-pool84-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool84(name, slice));
import { appendPool85 } from "./ingestion-backfill-pool85-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool85(name, slice));
import { appendPool86 } from "./ingestion-backfill-pool86-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool86(name, slice));
import { appendPool87 } from "./ingestion-backfill-pool87-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool87(name, slice));
import { appendPool88 } from "./ingestion-backfill-pool88-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool88(name, slice));
import { appendPool89 } from "./ingestion-backfill-pool89-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool89(name, slice));
import { appendPool81 } from "./ingestion-backfill-pool81-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool81(name, slice));
import { appendPool90 } from "./ingestion-backfill-pool90-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool90(name, slice));
import { appendPool98 } from "./ingestion-backfill-pool98-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool98(name, slice));
import { appendPool96 } from "./ingestion-backfill-pool96-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool96(name, slice));
import { appendPool92 } from "./ingestion-backfill-pool92-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool92(name, slice));
import { appendPool93 } from "./ingestion-backfill-pool93-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool93(name, slice));
import { appendPool95 } from "./ingestion-backfill-pool95-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool95(name, slice));
import { appendPool94 } from "./ingestion-backfill-pool94-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool94(name, slice));
import { appendPool91 } from "./ingestion-backfill-pool91-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool91(name, slice));
import { appendPool97 } from "./ingestion-backfill-pool97-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool97(name, slice));
import { appendPool99 } from "./ingestion-backfill-pool99-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool99(name, slice));
import { appendPool100 } from "./ingestion-backfill-pool100-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool100(name, slice));
import { appendPool101 } from "./ingestion-backfill-pool101-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool101(name, slice));
import { appendPool102 } from "./ingestion-backfill-pool102-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool102(name, slice));
import { appendPool103 } from "./ingestion-backfill-pool103-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool103(name, slice));
import { appendPool104 } from "./ingestion-backfill-pool104-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool104(name, slice));
import { appendPool105 } from "./ingestion-backfill-pool105-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool105(name, slice));
import { appendPool106 } from "./ingestion-backfill-pool106-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool106(name, slice));
import { appendPool107 } from "./ingestion-backfill-pool107-unread-2026-12"; namedSlices.forEach(([name, slice]) => appendPool107(name, slice));
import { appendPool108 } from "./ingestion-backfill-pool108-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool108(name, slice));
import { appendPool109 } from "./ingestion-backfill-pool109-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool109(name, slice));
import { appendPool110 } from "./ingestion-backfill-pool110-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool110(name, slice));
import { appendPool111 } from "./ingestion-backfill-pool111-gu-mel-2026-12"; namedSlices.forEach(([name, slice]) => appendPool111(name, slice));
import { appendPool112 } from "./ingestion-backfill-pool112-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool112(name, slice));
import { appendPool113 } from "./ingestion-backfill-pool113-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool113(name, slice));
import { appendPool115, pool115Results } from "./ingestion-backfill-pool115-thoracic-gynae-2026-12";
if (!edition) for (const [pmid, rows] of Object.entries(pool115Results)) {
  const paper = ALL_INPUTS.find(p => p.kind === "paper" && p.pmid === pmid);
  if (paper?.kind !== "paper" || paper.reportedResults !== rows) {
    throw new Error(`Pool 115 expected the registered results for PMID ${pmid}`);
  }
}
namedSlices.forEach(([name, slice]) => appendPool115(name, slice));
import { appendPool143, registerPool143Reports } from "./ingestion-backfill-pool143-floor-2026-12";
if (!edition) registerPool143Reports(ALL_INPUTS);
import { appendPool187, registerPool187Reports } from "./ingestion-backfill-pool187-floor-2026-12";
if (!edition) registerPool187Reports(ALL_INPUTS);
import { appendPool114, assertPool114Reports } from "./ingestion-backfill-pool114-paed-rt-surg-2026-12";
if (!edition) assertPool114Reports(ALL_INPUTS);
namedSlices.forEach(([name, slice]) => appendPool114(name, slice));
import { appendPool116 } from "./ingestion-backfill-pool116-heme-2026-12";
namedSlices.forEach(([name, slice]) => appendPool116(name, slice));
import { appendPool117 } from "./ingestion-backfill-pool117-prevention-supportive-2026-12";
namedSlices.forEach(appendPool117);
import { appendPool118 } from "./ingestion-backfill-pool118-floor-lifter-2026-12";
namedSlices.forEach(([name, slice]) => appendPool118(name, slice));
import { appendPool119 } from "./ingestion-backfill-pool119-floor-lifter-2026-12"; namedSlices.forEach(([name, slice]) => appendPool119(name, slice));
import { appendPool120 } from "./ingestion-backfill-pool120-unread-rcts-2026-12";
namedSlices.forEach(([name, slice]) => appendPool120(name, slice));
import { appendPool121 } from "./ingestion-backfill-pool121-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool121(name, slice));
import { appendPool122 } from "./ingestion-backfill-pool122-gi-2026-12";
namedSlices.forEach(([name, slice]) => appendPool122(name, slice));
import { appendPool123 } from "./ingestion-backfill-pool123-cns-rare-2026-12";
namedSlices.forEach(([name, slice]) => appendPool123(name, slice));
import { appendPool124 } from "./ingestion-backfill-pool124-gu-mel-hnscc-2026-12"; namedSlices.forEach(([name, slice]) => appendPool124(name, slice));
import { appendPool125 } from "./ingestion-backfill-pool125-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool125(name, slice));
import { appendPool127 } from "./ingestion-backfill-pool127-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool127(name, slice));
import { appendPool132 } from "./ingestion-backfill-pool132-pre2018-rcts-2026-12"; namedSlices.forEach(([name, slice]) => appendPool132(name, slice));
import { appendPool128 } from "./ingestion-backfill-pool128-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool128(name, slice));
import { pool126 } from "./ingestion-backfill-pool126-heme-2026-12"; namedSlices.forEach(([name, slice]) => pool126.append(name, slice, paperResults));
import { appendPool129 } from "./ingestion-backfill-pool129-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool129(name, slice));
import { appendPool131 } from "./ingestion-backfill-pool131-unread-rcts-2026-12"; namedSlices.forEach(([name, slice]) => appendPool131(name, slice));
import { appendPool130 } from "./ingestion-backfill-pool130-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool130(name, slice));
import { appendPool133 } from "./ingestion-backfill-pool133-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool133(name, slice));
import { appendPool134 } from "./ingestion-backfill-pool134-gu-mel-hnscc-2026-12"; namedSlices.forEach(([name, slice]) => appendPool134(name, slice));
import { appendPool135 } from "./ingestion-backfill-pool135-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool135(name, slice));
import { appendPool136 } from "./ingestion-backfill-pool136-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool136(name, slice));
import { appendPool137 } from "./ingestion-backfill-pool137-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool137(name, slice));
import { pool138 } from "./ingestion-backfill-pool138-pre2018-rcts-2026-12"; namedSlices.forEach(([name, slice]) => pool138.append(name, slice, paperResults));
import { pool139 } from "./ingestion-backfill-pool139-heme-2026-12"; namedSlices.forEach(([name, slice]) => pool139.append(name, slice, paperResults));
import { appendPool140 } from "./ingestion-backfill-pool140-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool140(name, slice));
import { appendPool141 } from "./ingestion-backfill-pool141-unread-rcts-2026-12"; namedSlices.forEach(([name, slice]) => appendPool141(name, slice));
namedSlices.forEach(([name, slice]) => appendPool143(name, slice));
import { appendPool147 } from "./ingestion-backfill-pool147-pre2018-rcts-2026-12"; namedSlices.forEach(([name, slice]) => appendPool147(name, slice));
import { pool150 } from "./ingestion-backfill-pool150-floor-2026-12"; namedSlices.forEach(([name, slice]) => pool150.append(name, slice, paperResults));
import { appendPool152 } from "./ingestion-backfill-pool152-unread-rcts-2026-12"; namedSlices.forEach(([name, slice]) => appendPool152(name, slice));
import { appendPool149 } from "./ingestion-backfill-pool149-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool149(name, slice));
import { appendPool142 } from "./ingestion-backfill-pool142-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool142(name, slice));
import { appendPool145 } from "./ingestion-backfill-pool145-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool145(name, slice));
import { appendPool151 } from "./ingestion-backfill-pool151-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool151(name, slice));
import { appendPool144 } from "./ingestion-backfill-pool144-gu-mel-hnscc-2026-12"; namedSlices.forEach(([name, slice]) => appendPool144(name, slice));
import { pool146 } from "./ingestion-backfill-pool146-breast-2026-12"; namedSlices.forEach(([name, slice]) => pool146.append(name, slice, paperResults));
import { appendPool148 } from "./ingestion-backfill-pool148-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool148(name, slice));
import { appendPool154 } from "./ingestion-backfill-pool154-gu-mel-hnscc-2026-12"; namedSlices.forEach(([name, slice]) => appendPool154(name, slice));
import { appendPool155 } from "./ingestion-backfill-pool155-breast-2026-12"; namedSlices.forEach(([name, slice]) => appendPool155(name, slice));
import { appendPool158 } from "./ingestion-backfill-pool158-thoracic-gynae-2026-12"; namedSlices.forEach(([name, slice]) => appendPool158(name, slice));
import { appendPool156 } from "./ingestion-backfill-pool156-gi-2026-12"; namedSlices.forEach(([name, slice]) => appendPool156(name, slice));
import { appendPool160 } from "./ingestion-backfill-pool160-unread-rcts-2026-12"; namedSlices.forEach(([name, slice]) => appendPool160(name, slice));
import { appendPool153 } from "./ingestion-backfill-pool153-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool153(name, slice));
import { appendPool157 } from "./ingestion-backfill-pool157-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool157(name, slice));
import { pool161 } from "./ingestion-backfill-pool161-heme-2026-12"; namedSlices.forEach(([name, slice]) => pool161.append(name, slice, paperResults));
import { appendPool159 } from "./ingestion-backfill-pool159-pre2018-rcts-2026-12"; namedSlices.forEach(([name, slice]) => appendPool159(name, slice));
import { appendPool164 } from "./ingestion-backfill-pool164-gu-mel-hnscc-2026-12"; namedSlices.forEach(([name, slice]) => appendPool164(name, slice));
import { pool163 } from "./ingestion-backfill-pool163-breast-2026-12"; namedSlices.forEach(([name, slice]) => pool163.append(name, slice, paperResults));
import { appendPool170 } from "./ingestion-backfill-pool170-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool170(name, slice));
import { appendPool177 } from "./ingestion-backfill-pool177-cns-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool177(name, slice));
import { appendPool179 } from "./ingestion-backfill-pool179-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool179(name, slice));
import { appendPool180 } from "./ingestion-backfill-pool180-floor-2026-12"; namedSlices.forEach(([name, slice]) => appendPool180(name, slice));
import { appendPool181 } from "./ingestion-backfill-pool181-thoracic-2026-12"; namedSlices.forEach(([name, slice]) => appendPool181(name, slice));
import { appendPool182 } from "./ingestion-backfill-pool182-gynae-rare-2026-12"; namedSlices.forEach(([name, slice]) => appendPool182(name, slice, paperResults));
import { appendPool183 } from "./ingestion-backfill-pool183-gu-2026-12"; namedSlices.forEach(([name, slice]) => appendPool183(name, slice));
import { appendPool184 } from "./ingestion-backfill-pool184-breast-heme-2026-12"; namedSlices.forEach(([name, slice]) => appendPool184(name, slice));
import { appendPool185 } from "./ingestion-backfill-pool185-gi-mel-hnscc-2026-12"; namedSlices.forEach(([name, slice]) => appendPool185(name, slice));
import { appendPool186 } from "./ingestion-backfill-pool186-pre2020-2026-12"; namedSlices.forEach(([name, slice]) => appendPool186(name, slice));
namedSlices.forEach(([name, slice]) => appendPool187(name, slice));
// Every pool registered in ingestion-pools.ts, in its order. Add a pool there, not here.
import { ingestionPools } from "./ingestion-pools";
export type { SliceAdditions } from "./ingestion-pool";
for (const pool of ingestionPools) namedSlices.forEach(([name, slice]) => pool.append(name, slice, paperResults));
// Overall-survival and safety slots that existing treatment groups owed, filled from results already in the corpus.
// Hand-wired after every pool because a fill anchors to a claim that a pool may have added.
import { appendOsSafetyClosure, assertOsSafetyClosurePlaced } from "./os-safety-closure-2026-12";
namedSlices.forEach(([name, slice]) => appendOsSafetyClosure(name, slice)); if (!edition) assertOsSafetyClosurePlaced();
import { appendNullStrata } from "./null-strata-2026-12";
if (!edition) appendNullStrata(namedSlices);

const selectedSlices = (edition?.graph.slices ?? namedSlices) as unknown as typeof rawSlices;
export { selectedSlices as namedSlices };
const slices = selectedSlices.map(([, slice]) => slice);

const decisionsOf = (s: (typeof slices)[number]): DecisionModelInput[] =>
  "decisions" in s && Array.isArray(s.decisions) ? (s.decisions as DecisionModelInput[]) : [];

/**
 * Each slice by its folder name, with the decision models it holds, in registry order. The eval enumerates its
 * per-slice probes from this and `decisionModels`, so a new slice is probed by being registered here.
 */
export const reasoningSlices: readonly { slice: string; decisionIds: readonly string[] }[] =
  selectedSlices.map(([slice, s]) => ({ slice, decisionIds: decisionsOf(s).map(d => d.id) }));

/**
 * Every publication result that carries a name, by that name. Ids come from the version 2 layer
 * (src/data/paper-result-ids-v2.ts), where a name is a result's id for good and an unnamed result has a content id,
 * which no claim can cite. The result handed to the graph is still the version 1 result at the same place, which every
 * reader of the graph reads; src/data/paper-results-v2.test.ts proves each binding reaches the same paper, and that
 * the version 2 result with its id carries the same values.
 */
export function citableResults(): Map<string, CitedResult> {
  const out = new Map<string, CitedResult>();
  const ids = paperResultIdsV2();
  for (const [pmid, results] of Object.entries(paperResults)) {
    const rids = ids[pmid];
    if (rids?.length !== results.length) throw new Error(`Version 2 ids of ${pmid} do not match its results`);
    results.forEach((result, i) => {
      const rid = rids[i];
      if (isContentId(rid)) return;
      if (out.has(rid)) throw new Error(`Result id ${rid} is used by ${out.get(rid)!.pmid} and ${pmid}`);
      out.set(rid, { pmid, result });
    });
  }
  return out;
}

function protocolCohorts() {
  const cohorts = z.array(CohortSchema).parse(slices.flatMap(s => s.cohorts));
  const byId = new Map(cohorts.map(c => [c.id, c]));
  for (const row of edition?.graph.cohortProtocols ?? cohortProtocols) for (const id of row.cohorts) {
    const cohort = byId.get(id);
    if (!cohort || cohort.trial !== row.trial || cohort.envelope) {
      throw new Error(`Missing, mismatched or already covered cohort: ${row.trial}/${id}`);
    }
    cohort.envelope = EnrolmentEnvelopeSchema.parse(row.envelope);
  }
  return cohorts;
}

export const argumentData = {
  claims: z.array(ClaimSchema).parse(slices.flatMap(s => s.claims)),
  defeaters: z.array(DefeaterSchema).parse(slices.flatMap(s => s.defeaters)),
  // The schema checks each binding. Read them as unknown so the inferred union of slice types cannot narrow them first.
  bindings: z.array(ResultBindingSchema).parse(slices.flatMap((s): readonly unknown[] => s.bindings)),
  cohorts: protocolCohorts(),
  consumers: z.array(ConsumerSchema).parse(slices.flatMap(s => s.consumers)),
  inputs: z.array(ModelInputSchema).parse(slices.flatMap(s => s.inputs ?? [])),
};

export const decisionModels: DecisionModel[] = z.array(DecisionModelSchema).parse(slices.flatMap(decisionsOf));

let cached: ArgumentGraph | undefined;
/**
 * The argument graph over every slice, comparing cancers through the corpus hierarchy (`parent` links of the cancer
 * records), so that a colorectal trial cited for a colon claim is broader, not different, for every caller.
 */
export function argumentGraph(): ArgumentGraph {
  return (cached ??= new ArgumentGraph(argumentData, citableResults(), { cancerParents: cancerParentsFrom(graph().kind("cancer")) }));
}
