import { siteAuxData } from "@/lib/convex-site";
import type { Spike } from "./index";

export const LUNG_CANCER_ID = "nsclc";

export type LungLandscapeRow = {
  gene: string;
  targetId?: string;
  alteration: string;
  pct: number | string;
  frequency: string;
  contrast?: string;
  sources: Array<{ label: string; url: string }>;
};

type LungMolecularBundle = {
  LUNG_CANCER_ID: string;
  lungAdenocarcinomaLandscape: LungLandscapeRow[];
  lungSquamousLandscape: LungLandscapeRow[];
  lungSmallCellLandscape: LungLandscapeRow[];
  lungPdl1Assays: Array<{ assay: string; scoring: string; thresholds: string; discordance: string; sources: Array<{ label: string; url: string }> }>;
  lungTmb: Array<{ question: string; evidence: string; limit: string; sources: Array<{ label: string; url: string }> }>;
  lungNeverSmoker: Array<{ feature: string; finding: string; implication: string; sources: Array<{ label: string; url: string }> }>;
  lungResistance: Array<{ setting: string; mechanism: string; frequency: string; nextTreatment: string; sources: Array<{ label: string; url: string }> }>;
  lungLiquidBiopsy: Array<{ question: string; evidence: string; limit: string; sources: Array<{ label: string; url: string }> }>;
  lungSclcSubtypes: Array<{ subtype: string; share: string; biology: string; vulnerability: string; sources: Array<{ label: string; url: string }> }>;
  lungPathways: Array<{ pathwayId: string; genes: string; note: string }>;
  default: Spike;
};

const _data = siteAuxData<LungMolecularBundle>("molecular/lung");

export const lungAdenocarcinomaLandscape: LungLandscapeRow[] = _data.lungAdenocarcinomaLandscape;
export const lungSquamousLandscape: LungLandscapeRow[] = _data.lungSquamousLandscape;
export const lungSmallCellLandscape: LungLandscapeRow[] = _data.lungSmallCellLandscape;
export const lungMolecularLandscape: LungLandscapeRow[] = [
  ...lungAdenocarcinomaLandscape,
  ...lungSquamousLandscape,
  ...lungSmallCellLandscape,
];
export const lungPdl1Assays: LungMolecularBundle["lungPdl1Assays"] = _data.lungPdl1Assays;
export const lungTmb: LungMolecularBundle["lungTmb"] = _data.lungTmb;
export const lungNeverSmoker: LungMolecularBundle["lungNeverSmoker"] = _data.lungNeverSmoker;
export const lungResistance: LungMolecularBundle["lungResistance"] = _data.lungResistance;
export const lungLiquidBiopsy: LungMolecularBundle["lungLiquidBiopsy"] = _data.lungLiquidBiopsy;
export const lungSclcSubtypes: LungMolecularBundle["lungSclcSubtypes"] = _data.lungSclcSubtypes;
export const lungPathways: LungMolecularBundle["lungPathways"] = _data.lungPathways;

const spike: Spike = _data.default;
export default spike;
