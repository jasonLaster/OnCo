import { siteAuxData } from "@/lib/convex-site";
import type { Spike } from "./index";

export const TNBC_CANCER_ID = "tnbc";

export type TnbcLandscapeRow = {
  gene: string;
  targetId?: string;
  alteration: string;
  pct: number | string;
  frequency: string;
  contrast?: string;
  sources: Array<{ label: string; url: string }>;
};

type TnbcMolecularBundle = {
  TNBC_CANCER_ID: string;
  tnbcMolecularLandscape: TnbcLandscapeRow[];
  tnbcSubtypes: Array<{ scheme: string; subtype: string; share: string; biology: string; therapy: string; sources: Array<{ label: string; url: string }> }>;
  tnbcRegionalDifferences: Array<{ region: string; finding: string; sources: Array<{ label: string; url: string }> }>;
  tnbcCtdnaStudies: Array<{ study: string; design: string; finding: string; sources: Array<{ label: string; url: string }> }>;
  tnbcPathways: Array<{ pathwayId: string; genes: string; note: string }>;
  default: Spike;
};

const _data = siteAuxData<TnbcMolecularBundle>("molecular/tnbc");

export const tnbcMolecularLandscape: TnbcLandscapeRow[] = _data.tnbcMolecularLandscape;
export const tnbcSubtypes: TnbcMolecularBundle["tnbcSubtypes"] = _data.tnbcSubtypes;
export const tnbcRegionalDifferences: TnbcMolecularBundle["tnbcRegionalDifferences"] = _data.tnbcRegionalDifferences;
export const tnbcCtdnaStudies: TnbcMolecularBundle["tnbcCtdnaStudies"] = _data.tnbcCtdnaStudies;
export const tnbcPathways: TnbcMolecularBundle["tnbcPathways"] = _data.tnbcPathways;

const spike: Spike = _data.default;
export default spike;
