import { siteContentData } from "@/lib/convex-site";

/**
 * Staging systems and prognostic risk scores per cancer, sourced. Side data; cancer and term ids are validated by
 * /staging/ at build time. Stage groupings are summarised to the level a clinician quotes at a tumour board (the
 * full TNM tables belong to the AJCC and UICC manuals, which are cited). Risk scores carry their inputs, points and
 * the published outcome ranges for each group; outcomes are quoted from the derivation or validation paper named.
 *
 * `settingMatch` lists lower-case fragments that identify the matching standard-of-care setting on the cancer page,
 * so each stage can link to what is done about it.
 */
export type StageGroup = { stage: string; definition: string; settingMatch?: string[]; note?: string };

export type StagingSystem = {
  id: string;
  cancerIds: string[];
  name: string;
  /** Glossary term ids to hover-link. */
  terms?: string[];
  groups: StageGroup[];
  source: { label: string; url: string };
  note?: string;
};

export type ScoreInput = { id: string; label: string; hint?: string; /** Points when ticked (checkbox input). */ points?: number; /** Multi-level input: pick one option. */ options?: Array<{ label: string; points: number }> };

export type RiskGroup = { label: string; min: number; max: number; outcome: string; settingMatch?: string[] };

export type RiskScoreDef = {
  id: string;
  cancerIds: string[];
  name: string;
  aka?: string[];
  terms?: string[];
  inputs: ScoreInput[];
  groups: RiskGroup[];
  /** What the outcome column reports, e.g. "5-year overall survival (derivation cohort)". */
  outcomeLabel: string;
  source: { label: string; url: string };
  note?: string;
};

const _data = siteContentData<{
  stagingSystems: StagingSystem[];
  riskScores: RiskScoreDef[];
}>("clinical-guide/staging");

export const stagingSystems: StagingSystem[] = _data.stagingSystems;
export const riskScores: RiskScoreDef[] = _data.riskScores;
