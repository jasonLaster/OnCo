import { siteContentData } from "@/lib/convex-site";

/**
 * Symptom-to-test pathways: about 40 presenting symptoms, each mapped to the cancers they can (rarely) signal,
 * the first-line test, and the referral thresholds guidelines actually state.
 *
 * Ids in `cancers`, `tests` and `terms` reference existing corpus entities and are validated at build by
 * src/app/symptoms/page.tsx (graph().must()) and by src/lib/symptom-paths.test.ts.
 *
 * Thresholds are quoted from NICE NG12 "Suspected cancer: recognition and referral" (UK, updated 2023) and from
 * USPSTF or American Cancer Society (ACS) guidance (US). Where a source gives no numeric threshold, none is given
 * here. Most causes of every symptom below are not cancer; the pages say so.
 */
export type SymptomGroup = "general" | "chest" | "digestive" | "urinary" | "gynaecological" | "breast" | "skin" | "head and neck" | "brain and nerves" | "blood" | "bone and soft tissue" | "children";

export type SymptomPath = {
  id: string;
  label: string;
  aka?: string[];
  group: SymptomGroup;
  /** What the symptom is and its common, non-cancer causes. */
  plain: string;
  /** Features that raise concern, from the cited guideline. */
  redFlags: string[];
  /** Cancer ids this symptom can point to (validated). */
  cancers: string[];
  /** Technology ids for the usual first tests (validated). */
  tests: string[];
  /** Glossary term ids worth reading (validated). */
  terms?: string[];
  /** Which test comes first and what it rules in or out. */
  firstTest: string;
  referral: {
    /** UK criteria, quoting NICE NG12. */
    uk: string;
    /** NG12 recommendation number(s). */
    ukRef?: string;
    /** US guidance (USPSTF, ACS, NCCN). */
    us: string;
    sources: Array<{ label: string; url: string }>;
  };
};

const _data = siteContentData<{
  SYMPTOM_PATHS: SymptomPath[];
  SYMPTOM_GROUPS: SymptomGroup[];
}>("clinical-guide/symptom-paths");

export const SYMPTOM_PATHS: SymptomPath[] = _data.SYMPTOM_PATHS;
export const SYMPTOM_GROUPS: SymptomGroup[] = _data.SYMPTOM_GROUPS;
