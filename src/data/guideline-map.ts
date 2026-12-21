import { siteContentData } from "@/lib/convex-site";

/**
 * Guideline concordance map: for a set of clinically important settings, what each body says.
 * Keyed `cancerId#setting`. Bodies: NCCN (US), ESMO (Europe, with ESMO-MCBS grade where published), NICE (England,
 * technology appraisals which decide NHS funding), ASCO (US society guidelines). CSCO/JSMO slots exist for later.
 *
 * Side data pending promotion into `standardOfCare.guideline` (GAPS notes the schema has no slot for NICE/ASCO).
 * Every `refs` id is validated against the graph by /guidelines/. Stances:
 *   preferred          the body names it the preferred option
 *   recommended        recommended or funded without restriction beyond the licence
 *   restricted         recommended only for a narrower population, or only via a managed fund (e.g. CDF)
 *   not-recommended    appraised and rejected, or recommended against
 *   not-appraised      the body has not published on it (recorded so the gap is visible)
 * NICE entries link to the technology appraisal where the number is verified, otherwise to a NICE search.
 */
export type GuidelineBodyId = "NCCN" | "ESMO" | "NICE" | "ASCO" | "CSCO" | "JSMO";

export type Stance = "preferred" | "recommended" | "restricted" | "not-recommended" | "not-appraised";

export type BodyEntry = {
  body: GuidelineBodyId;
  stance: Stance;
  /** What the body says, one sentence. */
  recommendation: string;
  /** NCCN category, ESMO-MCBS grade, ESMO level/grade, NICE TA number. */
  grade?: string;
  /** YYYY or YYYY-MM. */
  date: string;
  url: string;
  note?: string;
};

export type GuidelineMapEntry = {
  key: string;
  cancerId: string;
  setting: string;
  /** The intervention the bodies are being compared on. */
  intervention: string;
  refs: string[];
  bodies: BodyEntry[];
};

const _data = siteContentData<{
  BODY_META: Record<GuidelineBodyId, { label: string; region: string; url: string; what: string }>;
  guidelineMap: GuidelineMapEntry[];
}>("guideline/guideline-map");

export const BODY_META: Record<GuidelineBodyId, { label: string; region: string; url: string; what: string }> = _data.BODY_META;
export const guidelineMap: GuidelineMapEntry[] = _data.guidelineMap;
