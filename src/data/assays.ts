import { siteContentData } from "@/lib/convex-site";
import type { RegulatoryClaim } from "@/lib/scoped-evidence";

/**
 * Companion diagnostic and key assay registry: the tests whose cut-offs gate biomarker-selected drugs.
 *
 * Rows are FDA-approved companion diagnostics (from the FDA list of cleared or approved companion diagnostic
 * devices), CE-marked or laboratory-developed assays that trials and guidelines rely on, and the multi-gene panels
 * that carry many companion claims at once. `drugs` and `cancers` are corpus ids; `biomarkers` are ids from
 * src/data/biomarkers.ts so the row can point back to the tumour-board matrix. `approved` is the year of the first
 * FDA companion-diagnostic approval for the assay, recorded only where it could be read from the FDA list or the
 * approval letter; blank does not mean unapproved. Cut-offs are quoted from the label or the trial that set them.
 *
 * Rendered at /assays/ and on target dossiers.
 */
export type AssayPlatform = "IHC" | "FISH/ISH" | "PCR" | "NGS tissue" | "NGS plasma" | "Gene expression" | "Germline NGS" | "Imaging";

export type AssayRegulatory = "FDA CDx" | "FDA cleared" | "CE-IVD" | "LDT" | "Breakthrough device";

export type Assay = {
  id: string;
  name: string;
  vendor: string;
  platform: AssayPlatform;
  /** What is measured: protein, gene, alteration class or signature. */
  analyte: string;
  /** The threshold or positivity rule that gates therapy. */
  cutoff: string;
  regulatory: AssayRegulatory;
  /** Coexisting claims with separate subject, intended-use scope, authority and dated source. */
  regulatoryClaims?: RegulatoryClaim[];
  approved?: number;
  /** Target ids the analyte maps to. */
  targets: string[];
  drugs: string[];
  cancers: string[];
  biomarkers: string[];
  /** The OnCo test record for this assay, when one exists (a family record such as therascreen-cdx counts). */
  drugId?: string;
  /** Company record ids of the vendors, in the order `vendor` names them. */
  vendorIds?: string[];
  /** Biomarker readout ids (src/data/biomarker-readouts*.ts) the assay measures; `biomarkers` holds tumour-board matrix ids. */
  readouts?: string[];
  note?: string;
  source: { label: string; url: string };
};

const _data = siteContentData<{
  assays: Assay[];
}>("catalog/assays");

export const assays: Assay[] = _data.assays;

export const assaysForTarget = (targetId: string): Assay[] => assays.filter((a) => a.targets.includes(targetId));

export const assaysForDrug = (drugId: string): Assay[] => assays.filter((a) => a.drugs.includes(drugId));
