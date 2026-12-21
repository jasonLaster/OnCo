import { siteAuxData } from "@/lib/convex-site";
import type { Spike } from "./index";

export const GALLBLADDER_CANCER_ID = "gallbladder";

export type MolecularLandscapeRow = {
  gene: string;
  targetId: string;
  alteration: string;
  pct: number | string;
  frequency: string;
  contrast?: string;
  sources: Array<{ label: string; url: string }>;
};

type GallbladderMolecularBundle = {
  GALLBLADDER_CANCER_ID: string;
  gallbladderMolecularLandscape: MolecularLandscapeRow[];
  gallbladderRegionalDifferences: Array<{ region: string; finding: string; sources: Array<{ label: string; url: string }> }>;
  gallbladderPremalignantSequence: { summary: string; sources: Array<{ label: string; url: string }> };
  gallbladderPathways: Array<{ pathwayId: string; genes: string; note: string }>;
  gallbladderImmuneMicroenvironment: { summary: string; sources: Array<{ label: string; url: string }> };
  default: Spike;
};

const _data = siteAuxData<GallbladderMolecularBundle>("molecular/gallbladder");

export const gallbladderMolecularLandscape: MolecularLandscapeRow[] = _data.gallbladderMolecularLandscape;
export const gallbladderRegionalDifferences: Array<{ region: string; finding: string; sources: Array<{ label: string; url: string }> }> =
  _data.gallbladderRegionalDifferences;
export const gallbladderPremalignantSequence: { summary: string; sources: Array<{ label: string; url: string }> } =
  _data.gallbladderPremalignantSequence;
export const gallbladderPathways: Array<{ pathwayId: string; genes: string; note: string }> = _data.gallbladderPathways;
export const gallbladderImmuneMicroenvironment: { summary: string; sources: Array<{ label: string; url: string }> } =
  _data.gallbladderImmuneMicroenvironment;

const spike: Spike = _data.default;
export default spike;
