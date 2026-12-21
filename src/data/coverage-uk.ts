import { siteContentData } from "@/lib/convex-site";

/**
 * What the NHS offers for cancer: NICE technology appraisal (TA) outcomes, Cancer Drugs Fund (CDF) managed
 * access, and Scottish Medicines Consortium (SMC) advice for approved oncology products, plus a plain-English
 * explainer of how NHS cancer care and drug funding are organised.
 *
 * Rules: a TA number and year are recorded only where the appraisal is well known and the number could be
 * stated with confidence; the row links to the guidance page so it can be checked in one click. Where the
 * outcome is known but the TA number was not verified, no number is recorded and the row links to a NICE
 * search. Where nothing could be stated confidently the status is "unknown" with a NICE search link, which
 * means "not yet researched", not "not funded". Many products have several TAs (one per indication); the row
 * records one flagship appraisal and names others in the note. SMC status is "accepted" if SMC has accepted
 * the medicine for at least one cancer indication (often restricted); it is omitted where not checked.
 * Long-established generics (platinums, taxanes, anthracyclines, hormones) were never appraised as TAs and
 * are funded routinely through local formularies and NHS England chemotherapy protocols; they are marked
 * "not appraised" with that note. Verify at nice.org.uk and with the treating team before relying on a row.
 */
export type NiceStatus = "recommended" | "optimised" | "cdf" | "not recommended" | "in development" | "terminated" | "not appraised" | "unknown";

export type UkCoverage = {
  drugId: string;
  nice: { status: NiceStatus; ta?: string; year?: number; indication?: string; url?: string; note?: string };
  smc?: { status: string; id?: string; url?: string };
  awmsg?: string;
  nhsEnglandCommissioned?: boolean;
  cdfNote?: string;
  sources: Array<{ label: string; url: string }>;
};

const _data = siteContentData<{
  NICE_STATUS_ORDER: NiceStatus[];
  NICE_STATUS_LABEL: Record<NiceStatus, string>;
  NICE_STATUS_TIP: Record<NiceStatus, string>;
  CDF_LIST_URL: string;
  coverageUk: Record<string, UkCoverage>;
  NHS_SYSTEM: Array<{ id: string; title: string; plain: string; detail: string; links: Array<{ label: string; url: string }> }>;
}>("guideline/coverage-uk");

/** Display order: what the NHS funds first, then pending, then refusals, then gaps in our research. */
export const NICE_STATUS_ORDER: NiceStatus[] = _data.NICE_STATUS_ORDER;
export const NICE_STATUS_LABEL: Record<NiceStatus, string> = _data.NICE_STATUS_LABEL;
export const NICE_STATUS_TIP: Record<NiceStatus, string> = _data.NICE_STATUS_TIP;
export const CDF_LIST_URL: string = _data.CDF_LIST_URL;
export const coverageUk: Record<string, UkCoverage> = _data.coverageUk;
/** Plain-English explainer of how NHS cancer care and drug funding work across the four nations. */
export const NHS_SYSTEM: Array<{ id: string; title: string; plain: string; detail: string; links: Array<{ label: string; url: string }> }> = _data.NHS_SYSTEM;

export const NICE_SEARCH = (q: string) => `https://www.nice.org.uk/search?q=${encodeURIComponent(q)}`;

export const SMC_SEARCH = (q: string) => `https://scottishmedicines.org.uk/medicines-advice/?keywords=${encodeURIComponent(q)}`;

const ta = (n: number) => `https://www.nice.org.uk/guidance/ta${n}`;
