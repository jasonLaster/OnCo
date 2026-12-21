import _raw from "../../.convex-edition/client/content/tumour-tests.json";
import type { CompanyInput } from "@/lib/schema";

/**
 * Tumour sequencing tests side by side: what sample they need, how much of the genome they read, what comes
 * back, and the regulatory status where it is certain. Rendered by /tumour-testing/. A cell is left empty
 * rather than guessed. `drugId` points at the OnCo test record when one exists; `technologies` are the
 * technology pages the row belongs under.
 */
export type SampleType = "tissue" | "blood" | "both";

export type TestScope = "targeted-panel" | "exome" | "exome-transcriptome" | "genome" | "mrd" | "screening";

/** Regulatory statuses a row can be filtered by; each is read from the `regulatory` strings, never guessed. */
export type RegStatus = "fda" | "ldt" | "ce" | "ruo";

export type TumourTest = {
  id: string;
  name: string;
  /** Company record id. */
  companyId: string;
  sample: SampleType;
  scope: TestScope;
  /** What the report contains, in plain words. */
  returns: string;
  /** Regulatory status by region, only where certain. Empty string means not stated. */
  regulatory: { us?: string; eu?: string };
  /** The test's own page, or the company's site when the test has no stable page. */
  url: string;
  /** OnCo test record, when one exists. */
  drugId?: string;
  technologies: string[];
  note?: string;
};

const _data = _raw as unknown as {
  SCOPE_LABEL: Record<TestScope, string>;
  SCOPE_PLAIN: Record<TestScope, string>;
  REG_LABEL: Record<RegStatus, string>;
  REG_ORDER: RegStatus[];
  TUMOUR_TESTS: TumourTest[];
  tumourTestCompanies: CompanyInput[];
};

export const SCOPE_LABEL: Record<TestScope, string> = _data.SCOPE_LABEL;
export const SCOPE_PLAIN: Record<TestScope, string> = _data.SCOPE_PLAIN;
export const REG_LABEL: Record<RegStatus, string> = _data.REG_LABEL;
export const REG_ORDER: RegStatus[] = _data.REG_ORDER;
export const TUMOUR_TESTS: TumourTest[] = _data.TUMOUR_TESTS;
/** Companies named in the table that had no record. */
export const tumourTestCompanies: CompanyInput[] = _data.tumourTestCompanies;

/**
 * Which statuses a test's regulatory strings state. "FDA approved" must appear as the test's own status (a
 * mention of another FDA-approved version, or a Breakthrough Device designation, does not count).
 */
export function regulatoryStatuses(reg: { us?: string; eu?: string }): RegStatus[] {
  const out: RegStatus[] = [];
  const us = reg.us ?? "", eu = reg.eu ?? "";
  if (/\bFDA approved\b/.test(us)) out.push("fda");
  if (/\bCE marked\b/.test(eu)) out.push("ce");
  if (/laboratory-developed test/i.test(us)) out.push("ldt");
  if (/research use only/i.test(us)) out.push("ruo");
  return out;
}
