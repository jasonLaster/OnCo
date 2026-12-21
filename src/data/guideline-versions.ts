import { siteContentData } from "@/lib/convex-site";

/**
 * Guideline version history: per cancer, dated entries from NCCN and ESMO listing what changed (rows added,
 * removed or recategorised). Side data; every `refs` id must resolve in the graph and is validated by /guidelines/.
 *
 * Sourcing rule: each change is anchored to a dated, public event (a regulatory approval, a trial publication or a
 * guideline publication) and the entry links to the guideline body's page for the disease. NCCN version numbers
 * are not reproduced unless verified; entries are dated to the month the change entered practice and the `version`
 * field says so. NCCN "Summary of changes" pages require a free login, so they are cited by guideline id.
 */
export type GuidelineBody = "NCCN" | "ESMO";

export type ChangeKind = "added" | "removed" | "recategorised";

export type GuidelineChange = {
  kind: ChangeKind;
  /** Setting the change applies to, in the words of the standard-of-care rows. */
  setting: string;
  /** What changed, one sentence. */
  text: string;
  /** For recategorisations: the before and after category or position. */
  from?: string;
  to?: string;
  /** Entity ids (drugs, trials) behind the change. */
  refs: string[];
};

export type GuidelineVersion = {
  id: string;
  cancerId: string;
  body: GuidelineBody;
  /** Version label as the body names it, or "<year> update" where the number is not verified. */
  version: string;
  /** YYYY-MM. */
  date: string;
  /** Guideline landing page or the publication the version corresponds to. */
  url: string;
  /** The dated event the changes are anchored to. */
  anchor: string;
  changes: GuidelineChange[];
};

const _data = siteContentData<{
  guidelineVersions: GuidelineVersion[];
}>("guideline/guideline-versions");

export const guidelineVersions: GuidelineVersion[] = _data.guidelineVersions;
