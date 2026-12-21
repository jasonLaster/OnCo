import { siteContentData } from "@/lib/convex-site";

/**
 * Published landmark survival estimates for trial arms, so survival can be drawn as a curve rather
 * than a single number. Each point is [months, percent alive or event-free] read from the primary
 * publication named in `sources` (Kaplan-Meier landmark rates quoted in the text or tables, never read
 * off a figure). Medians are in months. Where a trial reports several follow-ups the later ones extend
 * the same arm. Only numbers stated in the sources are included; nothing is interpolated.
 *
 * `trial` is a trial id in the corpus (checked by km-curves.test.ts). `family` classifies the endpoint
 * so TrialOutcomes can pair a curve with the matching outcome pictogram.
 */
export type EndpointFamily = "os" | "pfs" | "efs" | "dfs" | "mfs" | "other";

export type KmArm = { name: string; points: Array<[number, number]>; median?: number };

export type KmCurve = { trial: string; endpoint: string; family: EndpointFamily; arms: KmArm[]; sources: string[]; note?: string };

const _data = siteContentData<{
  KM_CAPTION: string;
  KM_CURVES: KmCurve[];
  KM_TRIAL_IDS: string[];
}>("matrix/km-curves");

/** Shown under every curve: the population is the trial's, not the reader. */
export const KM_CAPTION: string = _data.KM_CAPTION;
export const KM_CURVES: KmCurve[] = _data.KM_CURVES;
export const KM_TRIAL_IDS: string[] = _data.KM_TRIAL_IDS;

/** Classify an endpoint label into a survival family, for pairing curves with outcome rows. */
export function endpointFamily(endpoint: string): EndpointFamily {
  const e = endpoint.toLowerCase();
  if (/metastasis-free|\bmfs\b/.test(e)) return "mfs";
  if (/event-free|\befs\b/.test(e)) return "efs";
  if (/disease-free|invasive disease|\bdfs\b|\bidfs\b|recurrence-free|\brfs\b/.test(e)) return "dfs";
  if (/progression-free|\bpfs\b|\brpfs\b|radiographic progression/.test(e)) return "pfs";
  if (/overall survival|\bos\b/.test(e) && !/progression|recurrence/.test(e)) return "os";
  return "other";
}

export function kmCurvesFor(trialId: string): KmCurve[] { return KM_CURVES.filter((c) => c.trial === trialId); }
