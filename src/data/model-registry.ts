import { siteContentData } from "@/lib/convex-site";

/**
 * Model and dataset registry: comparable structured fields for the foundation models (technologies tagged
 * `foundation-model` or `risk-model`) and the training datasets (collections) already in the corpus.
 *
 * Keyed by the existing entity id, so every row links to a page and nothing here duplicates a name or summary.
 * Figures (parameters, training-set size) are those the developers reported in the paper or model card linked from
 * the entity; where a figure is not public the field is left out rather than estimated. `weights` describes how the
 * model can be obtained today: open (download without gating), gated (download after accepting terms or a request
 * form), request (academic access by application), api (hosted access only), proprietary (not available).
 * Licence strings are copied from the model card or repository; blank means we have not verified one.
 *
 * Rendered at /models/ as a faceted table.
 */
export type ModelModality = "histology" | "radiology" | "single-cell" | "DNA" | "protein" | "multimodal" | "clinical-text" | "phenomics" | "EHR";

export type Weights = "open" | "gated" | "request" | "api" | "proprietary";

export type ModelRecord = {
  id: string;
  modality: ModelModality;
  /** Parameter count as reported, in millions. */
  parametersM?: number;
  /** Training data in one line, with the unit the developers used. */
  trainingData: string;
  weights: Weights;
  licence?: string;
  /** Reported benchmark result, quoted from the paper or model card, with what it was measured on. */
  benchmark?: string;
  /** Paper DOI or arXiv id for the primary reference. */
  paper?: string;
  /** Model-card or repository URL. */
  weightsUrl?: string;
  /** Dataset collection ids in the corpus that the model was trained on or benchmarked against. */
  datasets?: string[];
  year: number;
};

export type DatasetRecord = {
  id: string;
  /** Size in the unit the maintainers use. */
  size: string;
  modality: ModelModality | "clinical" | "mixed";
  access: "open" | "registered" | "controlled" | "commercial";
  /** Consent and reuse conditions in one line. */
  consent: string;
  /** Model ids in the corpus that were trained on this dataset. */
  usedBy?: string[];
  year?: number;
};

const _data = siteContentData<{
  models: ModelRecord[];
  datasets: DatasetRecord[];
}>("catalog/model-registry");

export const models: ModelRecord[] = _data.models;
export const datasets: DatasetRecord[] = _data.datasets;

export const modelFor = (id: string): ModelRecord | undefined => models.find((m) => m.id === id);

export const datasetFor = (id: string): DatasetRecord | undefined => datasets.find((d) => d.id === id);
