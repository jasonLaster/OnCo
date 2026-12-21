import { siteContentData } from "@/lib/convex-site";

/**
 * US insurance coverage for approved cancer treatments and tests.
 *
 * One record per product: which part of Medicare pays (Part B for drugs a clinician administers,
 * Part D for drugs the patient takes at home), the usual commercial-insurance pattern, a list price
 * only where a real published figure exists, and manufacturer or charity assistance programmes.
 *
 * Rules of the file: nothing is invented. `listPriceUsd` appears only with a source and a year.
 * Medicare notes reflect Original Medicare; Medicare Advantage plans follow the same benefit
 * categories but may add prior authorisation, step therapy and network rules. Commercial patterns
 * describe what large PBMs and insurers typically do; individual plans differ. Not medical or
 * financial advice: verify with the plan.
 */
export type UsCoverage = {
  drugId: string;
  medicare: { part: "B" | "D" | "B or D" | "not covered" | "unknown"; note: string; ncd?: string; url?: string };
  commercial: { typical: "covered on label" | "covered with prior authorisation" | "step therapy common" | "variable" | "unknown"; note: string };
  listPriceUsd?: { value: number; per: string; source: string; url?: string; year: number };
  patientAssistance?: Array<{ program: string; url: string; note?: string }>;
  oopNote?: string;
  sources: Array<{ label: string; url: string }>;
};

const _data = siteContentData<{
  coverageUs: Record<string, UsCoverage>;
  US_SYSTEM: Array<{ id: string; title: string; plain: string; detail: string; links: Array<{ label: string; url: string }> }>;
}>("guideline/coverage-us");

export const coverageUs: Record<string, UsCoverage> = _data.coverageUs;
/** System-level explainers: how paying for cancer care works in the United States. Plain first, detail second. */
export const US_SYSTEM: Array<{ id: string; title: string; plain: string; detail: string; links: Array<{ label: string; url: string }> }> = _data.US_SYSTEM;
