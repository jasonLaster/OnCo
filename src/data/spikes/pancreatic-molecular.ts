import { siteAuxData } from "@/lib/convex-site";
import type { Spike } from "./index";

export const PANCREATIC_CANCER_ID = "pancreatic";

export type PancreaticLandscapeRow = {
  gene: string;
  targetId?: string;
  alteration: string;
  pct: number | string;
  frequency: string;
  contrast?: string;
  sources: Array<{ label: string; url: string }>;
};

type PancreaticMolecularBundle = {
  PANCREATIC_CANCER_ID: string;
  pancreaticMolecularLandscape: PancreaticLandscapeRow[];
  pancreaticSubtypes: Array<{ scheme: string; subtype: string; share: string; biology: string; therapy: string; sources: Array<{ label: string; url: string }> }>;
  pancreaticPrecursors: Array<{ lesion: string; drivers: string; sequence: string; sources: Array<{ label: string; url: string }> }>;
  pancreaticMicroenvironment: Array<{ feature: string; finding: string; implication: string; sources: Array<{ label: string; url: string }> }>;
  pancreaticMonitoringMarkers: Array<{ marker: string; use: string; limits: string; sources: Array<{ label: string; url: string }> }>;
  pancreaticEarlyDetection: Array<{ programme: string; status: string; finding: string; sources: Array<{ label: string; url: string }> }>;
  pancreaticPathways: Array<{ pathwayId: string; genes: string; note: string }>;
  default: Spike;
};

const _data = siteAuxData<PancreaticMolecularBundle>("molecular/pancreatic");

export const pancreaticMolecularLandscape: PancreaticLandscapeRow[] = _data.pancreaticMolecularLandscape;
export const pancreaticSubtypes: PancreaticMolecularBundle["pancreaticSubtypes"] = _data.pancreaticSubtypes;
export const pancreaticPrecursors: PancreaticMolecularBundle["pancreaticPrecursors"] = _data.pancreaticPrecursors;
export const pancreaticMicroenvironment: PancreaticMolecularBundle["pancreaticMicroenvironment"] = _data.pancreaticMicroenvironment;
export const pancreaticMonitoringMarkers: PancreaticMolecularBundle["pancreaticMonitoringMarkers"] = _data.pancreaticMonitoringMarkers;
export const pancreaticEarlyDetection: PancreaticMolecularBundle["pancreaticEarlyDetection"] = _data.pancreaticEarlyDetection;
export const pancreaticPathways: PancreaticMolecularBundle["pancreaticPathways"] = _data.pancreaticPathways;

const spike: Spike = _data.default;
export default spike;
