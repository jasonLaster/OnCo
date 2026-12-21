import { siteContentData } from "@/lib/convex-site";

/**
 * Immune-related adverse event (irAE) management by organ system and CTCAE grade: hold or continue the checkpoint
 * inhibitor, steroid dose, escalation if refractory, and whether to rechallenge. Distilled from the three guidelines
 * cited below; where they differ the entry says so. Side data; `drugs` and `terms` ids are validated by /irae/.
 *
 *  ASCO: Schneider BJ et al. Management of Immune-Related Adverse Events in Patients Treated With Immune Checkpoint
 *        Inhibitor Therapy: ASCO Guideline Update. J Clin Oncol 2021;39:4073-4126. doi:10.1200/JCO.21.01440
 *  NCCN: Management of Immunotherapy-Related Toxicities (Clinical Practice Guidelines in Oncology).
 *  ESMO: Haanen J et al. Management of toxicities from immunotherapy: ESMO Clinical Practice Guideline for diagnosis,
 *        treatment and follow-up. Ann Oncol 2022;33:1217-1238. doi:10.1016/j.annonc.2022.10.001
 */
export type Grade = 1 | 2 | 3 | 4;

export type Hold = "continue" | "hold" | "hold-consider-permanent" | "discontinue";

export type GradeGuidance = {
  grade: Grade;
  /** CTCAE definition in a phrase. */
  defines: string;
  hold: Hold;
  /** Steroid dose, or "none". */
  steroid: string;
  /** What to do if no improvement in 48-72 hours, or additional measures. */
  escalation?: string;
  /** Can the checkpoint inhibitor be resumed once the event has settled? */
  rechallenge: string;
  note?: string;
};

export type IraeEntry = {
  id: string;
  organ: string;
  event: string;
  /** Approximate incidence with anti-PD-1 monotherapy and with anti-PD-1 plus anti-CTLA-4, in words. */
  incidence: string;
  /** Baseline and monitoring investigations. */
  workup: string;
  grades: GradeGuidance[];
  /** Glossary term ids. */
  terms?: string[];
  /** Products this guidance applies to (all checkpoint inhibitors; listed for cross-linking). */
  drugs?: string[];
  /** Where ASCO, NCCN and ESMO differ. */
  differences?: string;
  sources: Array<{ label: string; url: string }>;
};

const _data = siteContentData<{
  IRAE_SOURCES: { asco: { label: string; url: string; }; nccn: { label: string; url: string; }; esmo: { label: string; url: string; }; };
  ICI_DRUGS: string[];
  irae: IraeEntry[];
  HOLD_LABEL: Record<Hold, string>;
  HOLD_CLASS: Record<Hold, string>;
}>("clinical-guide/irae");

export const IRAE_SOURCES: { asco: { label: string; url: string; }; nccn: { label: string; url: string; }; esmo: { label: string; url: string; }; } = _data.IRAE_SOURCES;
export const ICI_DRUGS: string[] = _data.ICI_DRUGS;
export const irae: IraeEntry[] = _data.irae;
export const HOLD_LABEL: Record<Hold, string> = _data.HOLD_LABEL;
export const HOLD_CLASS: Record<Hold, string> = _data.HOLD_CLASS;
