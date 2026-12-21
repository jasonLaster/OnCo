/**
 * Checkpoint families: one typed taxonomy for the two unrelated biologies the word "checkpoint" covers.
 *
 *  - Immune checkpoints: receptors and ligands on immune cells, tumour cells and antigen-presenting cells that hold
 *    T cells, NK cells and macrophages back, plus the co-stimulatory receptors agonist drugs press and the metabolic
 *    and soluble brakes of the tumour microenvironment.
 *  - Cell-intrinsic checkpoints: the gates every dividing cell passes (G1/S, G2/M, the DNA-damage response and the
 *    spindle assembly checkpoint), which tumours disable and then depend on.
 *
 * Every member is a target record in the corpus (`id` is the target id; new records are in `checkpointTargets` below,
 * built from the HGNC and UniProt REST APIs). Where a protein is expressed comes from the UniProt tissue-specificity
 * or function comment for the accession named, or from a cited review; drug statuses come from the drug records the
 * member links to (their approvals carry regions and indications) and, for agents that have no record here, from a
 * named ClinicalTrials.gov study. Discontinuations quote the registry's "why stopped" field. Nothing is stated without
 * a source; where none was found the member says so.
 *
 * Rendered at /checkpoints/, /checkpoints/immune/ and /checkpoints/cell-cycle/ (src/lib/checkpoints.ts derives the
 * rows from the graph); the taxonomy is checked by src/data/checkpoint-map.test.ts.
 */
import { siteContentData } from "@/lib/convex-site";
import type { TargetInput, TermInput } from "@/lib/schema";

export type Source = { label: string; url: string };

export type CheckpointRoot = "immune" | "cell-cycle";

export type CheckpointClassId =
  | "inhibitory-receptor" | "ligand" | "innate" | "costimulatory" | "metabolic" | "b7-family" | "soluble"
  | "g1-s" | "g2-m" | "ddr" | "spindle";

/** Colour family of a class in the schematics: inhibitory brakes, stimulatory accelerators, ligands on the other cell, innate "don't eat me" pairs, metabolic and soluble brakes, and the cell-cycle gates. */
export type CheckpointTone = "inhibitory" | "stimulatory" | "ligand" | "innate" | "metabolic" | "soluble" | "gate";

/** Which cell carries the member in the synapse drawing, or where it acts inside a dividing cell. */
export type CheckpointSide = "immune-cell" | "macrophage" | "tumour-or-apc" | "soluble" | "intracellular";

export type DrugClass = "antibody" | "bispecific" | "small-molecule" | "agonist" | "adc" | "fusion-protein" | "cell-therapy" | "vaccine" | "antisense" | "other";

export type Gate = "G1/S" | "G2/M" | "DDR" | "SAC";

export type CheckpointClass = {
  id: CheckpointClassId;
  root: CheckpointRoot;
  name: string;
  tone: CheckpointTone;
  /** One or two plain sentences for a reader with no background. */
  plain: string;
  /** A cited statement the class rests on, when the plain text makes a mechanistic claim. */
  evidence?: { text: string; source: Source };
};

export type MemberDrug = { id: string; drugClass: DrugClass; note?: string };

export type CitedNote = { text: string; source: Source };

export type CheckpointMember = {
  /** Target id in the corpus. */
  id: string;
  classId: CheckpointClassId;
  /** Display label (PD-1, CD155, WEE1). */
  label: string;
  symbol: string;
  hgnc: string;
  side: CheckpointSide;
  /** Where it is expressed (immune members) or where it acts (cell-intrinsic members), with the source. */
  expressedOn: CitedNote;
  /** Member ids this one binds or signals to; every pair is declared on both sides (checked by the test). */
  partners: string[];
  /** Binding partners that are not members of the map, named with their source. */
  partnerNote?: CitedNote;
  /** Drugs in the corpus, by class. The page adds any other drug record that names the target. */
  drugs: MemberDrug[];
  /** Agents with no drug record here, with the ClinicalTrials.gov study that gives their phase. */
  pipelineNotes?: CitedNote[];
  /** Programmes stopped, with the registry's own reason. */
  discontinued?: Array<{ name: string; reason: string; source: Source }>;
  /** Cell-intrinsic members: the gates they guard. */
  gates?: Gate[];
};

const _data = siteContentData<{
  CHECKPOINT_REVIEWS: { readonly wee1p53: Source; readonly novelIci: Source; readonly b7family: Source; readonly adenosine: Source; readonly idoTdo: Source; readonly cd155: Source; readonly sac: Source; readonly ox40: Source; readonly cd40: Source; readonly cd24: Source; readonly lilrb: Source; readonly il10tgfb: Source; };
  CHECKPOINT_CLASSES: CheckpointClass[];
  CHECKPOINT_MEMBERS: CheckpointMember[];
  IMMUNE_CHECKPOINT_TARGET_IDS: string[];
  checkpointTargets: TargetInput[];
  checkpointTerms: TermInput[];
}>("matrix/checkpoint-map");

/** Reviews the class notes and a few expression statements rest on (Europe PMC, read 24 September 2026). */
export const CHECKPOINT_REVIEWS: { readonly wee1p53: Source; readonly novelIci: Source; readonly b7family: Source; readonly adenosine: Source; readonly idoTdo: Source; readonly cd155: Source; readonly sac: Source; readonly ox40: Source; readonly cd40: Source; readonly cd24: Source; readonly lilrb: Source; readonly il10tgfb: Source; } = _data.CHECKPOINT_REVIEWS;
export const CHECKPOINT_CLASSES: CheckpointClass[] = _data.CHECKPOINT_CLASSES;
export const CHECKPOINT_MEMBERS: CheckpointMember[] = _data.CHECKPOINT_MEMBERS;
/** Target ids that are immune checkpoints; src/data/index.ts adds the "immune-checkpoint" role to each record. */
export const IMMUNE_CHECKPOINT_TARGET_IDS: ReadonlySet<string> = new Set(_data.IMMUNE_CHECKPOINT_TARGET_IDS);
export const checkpointTargets: TargetInput[] = _data.checkpointTargets;
export const checkpointTerms: TermInput[] = _data.checkpointTerms;
