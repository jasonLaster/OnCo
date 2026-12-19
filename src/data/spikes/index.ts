/**
 * Cancer "spikes": deep dives that add entities and patch a cancer record without editing
 * the shared cancers.ts file. Each spike lives in its own file so several people (or agents)
 * can work in parallel.
 *
 * A spike exports:
 *   entities: EntityInput[]              new drugs, trials, technologies, targets, ideas, institutions…
 *   patch:    CancerPatch                fields merged into the existing cancer record
 *
 * Merge rules (see mergeSpikes, applied to cancers.ts and the NCI coverage lists): scalar fields override; array fields are appended and
 * de-duplicated (history is sorted by year after merge).
 */
import indolentMantleLymphomaPapers from "./indolent-mantle-lymphoma-papers";
import hodgkinLymphomaPapers from "./hodgkin-lymphoma-papers";
import neuroendocrineTreatmentPapers from "./neuroendocrine-treatment-papers";
import pleuralMesotheliomaPapers from "./pleural-mesothelioma-papers";
import allTreatmentPapers from "./all-treatment-papers";
import gistTreatmentPapers, { gistReadouts } from "./gist-treatment-papers";
import mpnTreatmentPapers from "./mpn-treatment-papers";
import softTissueSarcomaPapers, { sarcomaReadouts } from "./soft-tissue-sarcoma-papers";
import cmlTreatmentPapers from "./cml-treatment-papers";
import cutaneousSccMerkelPapers from "./cutaneous-scc-merkel-papers";
import nasopharyngealCarcinomaPapers from "./nasopharyngeal-carcinoma-papers";
import analSccPapers from "./anal-scc-papers";
import testicularGctPapers from "./testicular-gct-papers";
import boneSarcomaPapers from "./bone-sarcoma-papers";
import idhMutantGliomaPapers from "./idh-mutant-glioma-papers";
import waldenstromTreatmentPapers from "./waldenstrom-treatment-papers";
import tCellLymphomaPapers from "./t-cell-lymphoma-papers";
import uvealMelanomaPapers, { uvealReadouts } from "./uveal-melanoma-papers";
import pcnslTreatmentPapers from "./pcnsl-treatment-papers";
import adrenocorticalCarcinomaPapers from "./adrenocortical-carcinoma-papers";
import kaposiSarcomaPapers from "./kaposi-sarcoma-papers";
import thymicTumoursPapers from "./thymic-tumours-papers";
import gtnTreatmentPapers from "./gtn-treatment-papers";
import salivaryGlandPapers from "./salivary-gland-papers";
import nmibcPapers from "./nmibc-papers";
import cupPapers from "./cup-papers";
import neuroblastomaPapers from "./neuroblastoma-papers";
import extragonadalGctPapers from "./extragonadal-gct-papers";
import penileCancerPapers from "./penile-cancer-papers";
import vulvarCancerPapers from "./vulvar-cancer-papers";
import type { CancerInput, EntityInput } from "@/lib/schema";
import { TRIAL_OUTCOMES } from "../trial-outcomes";

export type CancerPatch = Partial<Omit<CancerInput, "id" | "kind">>;
/**
 * A partial record merged onto an entity another file owns (a target in targets.ts, a biomarker readout, a drug):
 * relation arrays, notes, links and prevalence rows are appended and de-duplicated; a scalar is taken only where the
 * owner left it empty. Applied to every input by applySpikeSupplements (src/data/index.ts), which fails the build if a
 * supplement names an id that does not exist. Use it to attach a cancer to records written elsewhere without
 * duplicating them (a duplicate id is an error; see graph.ts).
 */
export type SpikeSupplement = { id: string } & Record<string, unknown>;
export type Spike = { cancerId: string; entities: EntityInput[]; patch: CancerPatch; supplements?: SpikeSupplement[] };

// Register spikes here. Each file default-exports a Spike.
import { trialLinks509 } from "../papers-trials-pool509-2026-12-18";
import { trialLinks496 } from "../papers-trials-pool496-2026-12-18";
import nsclc from "./nsclc";
import prostate from "./prostate";
import pancreatic from "./pancreatic";
import pancreaticCore from "./pancreatic-core";
import glioblastoma from "./glioblastoma";
import redTeamIntegrityPapers from "./red-team-integrity-papers";
import glioblastomaReasoningPapers from "./glioblastoma-reasoning-papers";
import breastHr from "./breast-hr-positive";
import breastHer2 from "./breast-her2-positive";
import hcc from "./hcc";
import cholangiocarcinoma from "./cholangiocarcinoma";
import neuroendocrine from "./neuroendocrine";
import melanoma from "./melanoma";
import headAndNeck from "./head-and-neck";
import thyroid from "./thyroid";
import colorectal from "./colorectal";
import colorectalCore from "./colorectal-core";
import colorectalFulltextPapers from "./colorectal-fulltext-papers";
import gastric from "./gastric";
import esophageal from "./esophageal";
import sclc from "./sclc";
import mesothelioma from "./mesothelioma";
import urothelial from "./urothelial";
import rcc from "./rcc";
import ovarian from "./ovarian";
import endometrial from "./endometrial";
import cervical from "./cervical";
import aml from "./aml";
import allLeukemia from "./all-leukemia";
import cll from "./cll";
import dlbcl from "./dlbcl";
import multipleMyeloma from "./multiple-myeloma";
import hodgkin from "./hodgkin-lymphoma";
import sarcoma from "./sarcoma";
import neuroblastoma from "./neuroblastoma";
import gallbladderLiving from "./gallbladder-living";
import gallbladderMolecular from "./gallbladder-molecular";
import gallbladderCore from "./gallbladder-core";
import gallbladderUk from "./gallbladder-uk";
import tnbcUk from "./tnbc-uk";
import pancreaticUk from "./pancreatic-uk";
import colorectalUk from "./colorectal-uk";
import lungUk from "./lung-uk";
import prostateEvidence from "./prostate-evidence";
import prostateUk from "./prostate-uk";
import breastUk from "./breast-uk";
import skinUk from "./skin-uk";
import prostateMolecular from "./prostate-molecular";
import incidentalGallbladderPapers from "./incidental-gallbladder-papers";
import rccReasoningPapers from "./rcc-reasoning-papers";
import dlbclReasoningPapers from "./dlbcl-reasoning-papers";
import gallbladderEvidence from "./gallbladder-evidence";
import gallbladderPolypPapers from "./gallbladder-polyp-papers";
import gallbladderTreatment from "./gallbladder-treatment";
import gallbladderGeography from "./gallbladder-geography";
import tnbcEvidence from "./tnbc-evidence";
import bccTreatmentPapers from "./bcc-treatment-papers";
import ovarianMaintenancePapers from "./ovarian-maintenance-papers";
import ovarianRecurrentPapers from "./ovarian-recurrent-papers";
import thyroidTreatmentPapers from "./thyroid-treatment-papers";
import metastaticHrposPapers from "./metastatic-hrpos-papers";
import gynaePapers from "./gynae-endometrial-cervical-papers";
import gastricGejPapers from "./gastric-gej-papers";
import biliaryTractPapers from "./biliary-tract-papers";
import urothelialTreatmentPapers from "./urothelial-treatment-papers";
import breastRadiotherapyPapers from "./breast-radiotherapy-papers";
import myelomaTreatmentPapers from "./myeloma-treatment-papers";
import hccPapers from "./hcc-papers";
import breastSurvivorshipPapers from "./breast-survivorship-papers";
import ingestionBackfillWave9HemePapers from "./ingestion-backfill-wave9-heme-gynae-papers";
import melanomaIoPapers from "./melanoma-io-papers";
import hrPositiveCdk46Adjuvant from "./hr-positive-cdk46-adjuvant-papers";
import tnbcFulltextPapers from "./tnbc-fulltext-papers";
import prostateFulltextPapers from "./prostate-fulltext-papers";
import ovarianFulltextPapers from "./ovarian-fulltext-papers";
import tnbcCore from "./tnbc-core";
import tnbcLiving from "./tnbc-living";
import tnbcMolecular from "./tnbc-molecular";
import tnbcTreatment from "./tnbc-treatment";
import pancreaticTreatment from "./pancreatic-treatment";
import pancreaticLiving from "./pancreatic-living";
import pancreaticEvidence from "./pancreatic-evidence";
import pancreaticMolecular from "./pancreatic-molecular";
import colorectalTreatment from "./colorectal-treatment";
import colorectalLiving from "./colorectal-living";
import colorectalMolecular from "./colorectal-molecular";
import colorectalEvidence from "./colorectal-evidence";
import lungCore, { nsclcCoreSpike, sclcTaxonomySpike } from "./lung-core";
import lungLiving, { nsclcLivingSpike, sclcLivingSpike } from "./lung-living";
import lungEvidence from "./lung-evidence";
import lungMolecular from "./lung-molecular";
import lungTreatment from "./lung-treatment";
import prostateCore, { prostateLowRiskSpike, prostateIntermediateRiskSpike, prostateHighRiskSpike, prostateBcrSpike, prostateMhspcSpike, prostateNmcrpcSpike, prostateMcrpcSpike, prostateNepcSpike } from "./prostate-core";
import prostateLiving from "./prostate-living";
import prostateTreatment from "./prostate-treatment";
import breastCore, { breastCoreHrPositiveSpike, breastCoreHer2PositiveSpike, breastCoreTnbcSpike, breastCoreDcisSpike, breastCoreLcisSpike, breastCoreNstSpike } from "./breast-core";
import prostateGlossary, { prostateGlossaryLowRiskSpike, prostateGlossaryIntermediateRiskSpike, prostateGlossaryHighRiskSpike, prostateGlossaryBcrSpike, prostateGlossaryMhspcSpike, prostateGlossaryNmcrpcSpike, prostateGlossaryMcrpcSpike, prostateGlossaryNepcSpike } from "./prostate-glossary";
import breastAxillaRtPapers from "./breast-axilla-rt-papers";
import mastectomyTypePapers from "./mastectomy-type-papers";
import breastSurgeryPapers from "./breast-surgery-papers";
import breastTreatment from "./breast-treatment";
import breastLiving from "./breast-living";
import skinLiving, { bccLivingSpike, csccLivingSpike } from "./skin-living";
import skinCore, { skinCoreBccSpike, skinCoreCsccSpike, skinCoreMerkelSpike } from "./skin-core";
import lymphomaLiving, { dlbclLivingSpike, follicularLivingSpike, hodgkinLivingSpike, hodgkinAdvancedLivingSpike, hodgkinEarlyLivingSpike, hodgkinRelapsedLivingSpike, mantleCellLivingSpike, marginalZoneLivingSpike, waldenstromLivingSpike, ptclLivingSpike } from "./lymphoma-living";
import dipgMolecular from "./dipg-molecular";
import dipgLiving from "./dipg-living";
import lymphomaMolecular, { dlbclMolecularSpike, flMolecularSpike, mclMolecularSpike, hodgkinMolecularSpike, pmbclMolecularSpike, burkittMolecularSpike, pcnslMolecularSpike, wmMolecularSpike, maltMolecularSpike, mzlMolecularSpike, ptclMolecularSpike, aitlMolecularSpike, ctclMolecularSpike, sezaryMolecularSpike, richterMolecularSpike } from "./lymphoma-molecular";
import lymphomaCore, { ctclHubSpike, hodgkinTaxonomySpike, waldenstromTaxonomySpike } from "./lymphoma-core";
import lymphomaCoreBcell from "./lymphoma-core-bcell";
import lymphomaCoreTcell from "./lymphoma-core-tcell";
import dipgCore from "./dipg-core";
import lymphomaEvidence, { lymphomaEvidenceHodgkinSpike, lymphomaEvidenceHodgkinEarlySpike, lymphomaEvidenceHodgkinAdvancedSpike, lymphomaEvidenceDlbclSpike, lymphomaEvidenceFollicularSpike, lymphomaEvidenceMantleSpike, lymphomaEvidenceMarginalZoneSpike, lymphomaEvidenceTcellSpike, lymphomaEvidencePcnslSpike } from "./lymphoma-evidence";
import lymphomaGeography from "./lymphoma-geography";
import lymphomaEvidenceEntities, { atllEvidenceSpike, alclPositiveEvidenceSpike, alclNegativeEvidenceSpike, hgblEvidenceSpike, mycosisFungoidesEvidenceSpike } from "./lymphoma-evidence-entities";
import dipgEvidence from "./dipg-evidence";
import lymphomaUk from "./lymphoma-uk";
import dipgGeography from "./dipg-geography";
import dipgWiring from "./dipg-wiring";
import metastaticHer2Papers from "./metastatic-her2-papers";
import her2ResidualAdjuvantPapers from "./her2-residual-adjuvant-papers";
import lymphomaTreatment, { lymphomaNonHodgkinSpike } from "./lymphoma-treatment";
import lymphomaTreatmentBcell, { pmbclTreatmentSpike, burkittTreatmentSpike, pcnslTreatmentSpike, mzlTreatmentSpike, maltTreatmentSpike, smzlTreatmentSpike, nmzlTreatmentSpike, mclTreatmentSpike, wmTreatmentSpike } from "./lymphoma-treatment-bcell";
import lymphomaTreatmentHodgkin, { hodgkinEarlyTreatmentSpike, hodgkinAdvancedTreatmentSpike, hodgkinRelapsedTreatmentSpike, nlphlTreatmentSpike } from "./lymphoma-treatment-hodgkin";
import lymphomaTreatmentTcell, { aitlTreatmentSpike, atllTreatmentSpike, enktlTreatmentSpike, mycosisFungoidesTreatmentSpike, sezaryTreatmentSpike } from "./lymphoma-treatment-tcell";
import skinTreatment, { bccTreatmentSpike, csccTreatmentSpike, merkelTreatmentSpike, laBccTreatmentSpike, advCsccTreatmentSpike } from "./skin-treatment";
import breastResidualSubclones from "./breast-residual-subclones";
import rnaTests from "./rna-tests";
import dipgTreatment from "./dipg-treatment";
import wave9hPapers from "./ingestion-backfill-wave9-gi-gu-papers";
import hnsccPapers from "./hnscc-papers";
import wave10hBreastPapers from "./ingestion-backfill-wave10-breast-papers";
import orphanLinksWave10 from "./orphan-links-wave10";
import oesophagealPapers, { oesophagealReadouts } from "./oesophageal-papers";
import metastaticColorectalPapers from "../metastatic-colorectal-papers";
import cllPapers from "./cll-papers";
import nsclcStage3Papers from "./nsclc-stage3-papers";
import amlMdsPapers from "./aml-mds-papers";

const spikes: Spike[] = [nsclc, prostate, pancreatic, pancreaticCore, pancreaticUk, glioblastoma, breastHr, breastHer2, hcc, cholangiocarcinoma, neuroendocrine, melanoma, headAndNeck, thyroid, colorectal, gastric, esophageal, sclc, mesothelioma, urothelial, rcc, ovarian, endometrial, cervical, aml, allLeukemia, cll, dlbcl, multipleMyeloma, hodgkin, sarcoma, neuroblastoma, tnbcCore, tnbcEvidence, tnbcFulltextPapers, prostateFulltextPapers, ovarianFulltextPapers, tnbcUk, tnbcLiving, tnbcMolecular, tnbcTreatment, pancreaticLiving, pancreaticEvidence, pancreaticTreatment, pancreaticMolecular, colorectalLiving, colorectalUk, colorectalMolecular, colorectalEvidence, colorectalTreatment, colorectalCore, colorectalFulltextPapers, gallbladderCore, gallbladderLiving, gallbladderMolecular, gallbladderUk, gallbladderTreatment, gallbladderGeography, gallbladderEvidence, gallbladderPolypPapers, lungCore, nsclcCoreSpike, sclcTaxonomySpike, lungLiving, nsclcLivingSpike, sclcLivingSpike, lungEvidence, lungMolecular, lungTreatment, lungUk, prostateCore, prostateLowRiskSpike, prostateIntermediateRiskSpike, prostateHighRiskSpike, prostateBcrSpike, prostateMhspcSpike, prostateNmcrpcSpike, prostateMcrpcSpike, prostateNepcSpike, prostateLiving, prostateEvidence, prostateTreatment, prostateUk, prostateGlossary, prostateGlossaryLowRiskSpike, prostateGlossaryIntermediateRiskSpike, prostateGlossaryHighRiskSpike, prostateGlossaryBcrSpike, prostateGlossaryMhspcSpike, prostateGlossaryNmcrpcSpike, prostateGlossaryMcrpcSpike, prostateGlossaryNepcSpike, prostateMolecular, breastCore, breastCoreHrPositiveSpike, breastCoreHer2PositiveSpike, breastCoreTnbcSpike, breastCoreDcisSpike, breastCoreLcisSpike, breastCoreNstSpike, breastTreatment, breastSurgeryPapers, breastAxillaRtPapers, breastLiving, breastUk, skinLiving, bccLivingSpike, csccLivingSpike, skinCore, skinCoreBccSpike, skinCoreCsccSpike, skinCoreMerkelSpike, skinTreatment, bccTreatmentSpike, csccTreatmentSpike, merkelTreatmentSpike, laBccTreatmentSpike, advCsccTreatmentSpike, skinUk, lymphomaTreatment, lymphomaNonHodgkinSpike, lymphomaTreatmentBcell, pmbclTreatmentSpike, burkittTreatmentSpike, pcnslTreatmentSpike, mzlTreatmentSpike, maltTreatmentSpike, smzlTreatmentSpike, nmzlTreatmentSpike, mclTreatmentSpike, wmTreatmentSpike, lymphomaTreatmentTcell, aitlTreatmentSpike, sezaryTreatmentSpike, lymphomaTreatmentHodgkin, hodgkinEarlyTreatmentSpike, hodgkinAdvancedTreatmentSpike, hodgkinRelapsedTreatmentSpike, nlphlTreatmentSpike, lymphomaLiving, dlbclLivingSpike, follicularLivingSpike, hodgkinLivingSpike, hodgkinAdvancedLivingSpike, hodgkinEarlyLivingSpike, hodgkinRelapsedLivingSpike, mantleCellLivingSpike, marginalZoneLivingSpike, waldenstromLivingSpike, ptclLivingSpike, lymphomaMolecular, dlbclMolecularSpike, flMolecularSpike, mclMolecularSpike, hodgkinMolecularSpike, pmbclMolecularSpike, burkittMolecularSpike, pcnslMolecularSpike, wmMolecularSpike, maltMolecularSpike, mzlMolecularSpike, ptclMolecularSpike, aitlMolecularSpike, ctclMolecularSpike, sezaryMolecularSpike, richterMolecularSpike, lymphomaCore, lymphomaCoreBcell, lymphomaCoreTcell, waldenstromTaxonomySpike, hodgkinTaxonomySpike, ctclHubSpike, mycosisFungoidesTreatmentSpike, enktlTreatmentSpike, atllTreatmentSpike, lymphomaEvidence, lymphomaEvidenceHodgkinSpike, lymphomaEvidenceHodgkinEarlySpike, lymphomaEvidenceHodgkinAdvancedSpike, lymphomaEvidenceDlbclSpike, lymphomaEvidenceFollicularSpike, lymphomaEvidenceMantleSpike, lymphomaEvidenceMarginalZoneSpike, lymphomaEvidenceTcellSpike, lymphomaEvidencePcnslSpike, lymphomaUk, lymphomaGeography, lymphomaEvidenceEntities, atllEvidenceSpike, alclPositiveEvidenceSpike, alclNegativeEvidenceSpike, hgblEvidenceSpike, mycosisFungoidesEvidenceSpike, breastResidualSubclones, rnaTests, dipgCore, dipgTreatment, dipgEvidence, dipgMolecular, dipgLiving, dipgGeography, dipgWiring, her2ResidualAdjuvantPapers, hrPositiveCdk46Adjuvant, bccTreatmentPapers, ovarianMaintenancePapers, metastaticHrposPapers, incidentalGallbladderPapers, glioblastomaReasoningPapers, redTeamIntegrityPapers, metastaticHer2Papers, melanomaIoPapers, rccReasoningPapers, dlbclReasoningPapers, gynaePapers, urothelialTreatmentPapers, myelomaTreatmentPapers, mastectomyTypePapers, breastRadiotherapyPapers, breastSurvivorshipPapers, gastricGejPapers, hccPapers, biliaryTractPapers, wave9hPapers, ingestionBackfillWave9HemePapers, hnsccPapers, wave10hBreastPapers, orphanLinksWave10, oesophagealPapers, cllPapers, metastaticColorectalPapers, amlMdsPapers, nsclcStage3Papers, ovarianRecurrentPapers, indolentMantleLymphomaPapers, hodgkinLymphomaPapers, thyroidTreatmentPapers, neuroendocrineTreatmentPapers, pleuralMesotheliomaPapers, allTreatmentPapers, gistTreatmentPapers, mpnTreatmentPapers, softTissueSarcomaPapers, cutaneousSccMerkelPapers, cmlTreatmentPapers, nasopharyngealCarcinomaPapers, analSccPapers, testicularGctPapers, boneSarcomaPapers, idhMutantGliomaPapers, waldenstromTreatmentPapers, uvealMelanomaPapers, tCellLymphomaPapers, adrenocorticalCarcinomaPapers, pcnslTreatmentPapers, kaposiSarcomaPapers, thymicTumoursPapers, penileCancerPapers, vulvarCancerPapers, gtnTreatmentPapers,
  salivaryGlandPapers,
  nmibcPapers,
  cupPapers,
  neuroblastomaPapers,
  extragonadalGctPapers,
  ...trialLinks496,
  ...trialLinks509,
];

/**
 * Spikes may overlap (two cancers adding the same drug). Duplicates are merged: the first full record's
 * scalars win, array fields are appended and de-duplicated. A supplement (see ./supplement.ts) has no
 * `name`; it never becomes the base, whichever spike is registered first.
 */
function mergeDuplicates(list: EntityInput[]): EntityInput[] {
  const byId = new Map<string, Record<string, unknown>>();
  for (const e of list) {
    const prev = byId.get(e.id);
    if (!prev) { byId.set(e.id, { ...e }); continue; }
    if (prev.kind !== e.kind) throw new Error(`Spike duplicate "${e.id}" has conflicting kinds ${String(prev.kind)} vs ${e.kind}`);
    const [base, extra]: [Record<string, unknown>, Record<string, unknown>] = prev.name === undefined && "name" in e ? [{ ...e }, prev] : [prev, e];
    for (const [k, v] of Object.entries(extra)) {
      if (Array.isArray(v) && Array.isArray(base[k])) base[k] = dedupe([...(base[k] as unknown[]), ...v]);
      else if (base[k] === undefined) base[k] = v;
    }
    byId.set(e.id, base);
  }
  return [...byId.values()] as EntityInput[];
}

export const spikeEntities: EntityInput[] = mergeDuplicates(spikes.flatMap((s) => s.entities.map((e) => (e.kind === "trial" && TRIAL_OUTCOMES[e.id] ? { ...e, ...TRIAL_OUTCOMES[e.id] } : e))));
// Apply updated result sentences to the merged copies, leaving the original trial records intact.
for (const e of spikeEntities) {
  if (e.kind === "trial" && oesophagealReadouts[e.id]) e.result = oesophagealReadouts[e.id];
  if (e.kind === "trial" && gistReadouts[e.id]) e.result = gistReadouts[e.id];
  if (e.kind === "trial" && uvealReadouts[e.id]) e.result = uvealReadouts[e.id];
}

const ARRAY_FIELDS = ["aka", "links", "tags", "related", "cancers", "sections", "technologies", "targets", "drugs", "companies", "institutions", "pathways", "terms", "trials", "people", "bottlenecks", "keyPapers", "journals", "notes", "subtypes", "biomarkers", "standardOfCare", "stateOfArt", "history", "pipeline", "openProblems"] as const;

function dedupe<T>(arr: T[]): T[] {
  const seen = new Set<string>();
  return arr.filter((x) => { const k = typeof x === "string" ? x : JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; });
}

const patchedCancerIds = new Set<string>();

/** Merge every spike patch for one cancer record, whichever file it lives in (cancers.ts, the NCI lists, subtype waves). */
export function mergeSpikeInto(c: CancerInput): CancerInput {
  const patches = spikes.filter((s) => s.cancerId === c.id).map((s) => s.patch);
  if (!patches.length) return c;
  patchedCancerIds.add(c.id);
  const out: Record<string, unknown> = { ...c };
  for (const p of patches) {
    for (const [k, v] of Object.entries(p)) {
      if (v === undefined) continue;
      if ((ARRAY_FIELDS as readonly string[]).includes(k) && Array.isArray(v)) out[k] = dedupe([...((out[k] as unknown[]) ?? []), ...v]);
      else out[k] = v;
    }
  }
  if (Array.isArray(out.history)) (out.history as Array<{ year: number | string }>).sort((a, b) => Number(a.year) - Number(b.year));
  return out as CancerInput;
}

export function mergeSpikes(cancers: CancerInput[]): CancerInput[] {
  return cancers.map(mergeSpikeInto);
}

/** Spike cancer ids no cancer record matched; the build fails on them (src/data/index.ts). A patch that lands nowhere is a silent loss. */
export function unpatchedSpikeCancers(): string[] {
  return [...new Set(spikes.map((s) => s.cancerId))].filter((id) => !patchedCancerIds.has(id));
}

// ---- Supplements onto records other files own ----
const supplementsById = new Map<string, SpikeSupplement[]>();
for (const s of spikes) for (const sup of s.supplements ?? []) supplementsById.set(sup.id, [...(supplementsById.get(sup.id) ?? []), sup]);
const supplementsApplied = new Set<string>();

/** Merge every spike supplement for this entity: arrays append and de-duplicate, scalars fill gaps only. */
export function applySpikeSupplements(e: EntityInput): EntityInput {
  const list = supplementsById.get(e.id);
  if (!list) return e;
  supplementsApplied.add(e.id);
  const out: Record<string, unknown> = { ...e };
  if (e.kind === "trial" && sarcomaReadouts[e.id]) Object.assign(out, sarcomaReadouts[e.id]);
  for (const sup of list) {
    for (const [k, v] of Object.entries(sup)) {
      if (k === "id" || v === undefined) continue;
      if (Array.isArray(v)) out[k] = dedupe([...((out[k] as unknown[] | undefined) ?? []), ...v]);
      else if (out[k] === undefined) out[k] = v;
    }
  }
  return out as EntityInput;
}

/** Supplement ids that matched no input record; the build fails on them (src/data/index.ts). */
export function unappliedSpikeSupplements(): string[] {
  return [...supplementsById.keys()].filter((id) => !supplementsApplied.has(id));
}
