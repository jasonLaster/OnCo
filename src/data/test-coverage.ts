import { siteContentData } from "@/lib/convex-site";

/**
 * Who pays for a test, per country: one row per (test record, country, payer document).
 *
 * The census of 11 November 2026 (docs/proposals/cross-links-census-2026-11.md, section 8) found 183 product records
 * that `productClass()` classes as a test and only 41 with any coverage fact. This file is the structured home for
 * those facts. A row is written only from the payer's or guidance body's own page, read as raw text on the day in
 * `readOn`; nothing here is inferred from a test's class alone.
 *
 * What was read, and how:
 *
 * - **US Medicare national coverage determinations (NCDs).** api.coverage.cms.gov/v1/data/ncd/?ncdid=<id>&ncdver=<ver>
 *   serves the full text without a key. NCD 90.2 (next generation sequencing), 210.2.1 (HPV screening) and 210.3
 *   (colorectal screening tests) name no brand: each covers a class of test on stated terms. A row under one of them
 *   says so, and says where the test's FDA status was checked: the FDA's list of authorised companion diagnostics
 *   (content current as of 3 November 2026) and the openFDA premarket approval records (api.fda.gov/device/pma.json).
 * - **US Medicare local coverage (LCDs and billing articles, including MolDX).** The lists of documents are open
 *   (api.coverage.cms.gov/v1/reports/local-coverage-final-lcds and local-coverage-articles: 935 LCDs and 2,107
 *   articles on the day read), but every endpoint that serves an LCD's or article's text answers HTTP 401 until the
 *   reader accepts the AMA CPT, ADA CDT and AHA licence agreements. That acceptance was not ours to give, so no local
 *   document was read. Where a document is named for a test, the row below is a named gap that points at it: the
 *   title proves the document exists, not what it decides.
 * - **UK: NICE.** nice.org.uk/guidance/<id>/chapter/1-Recommendations, read with a full browser header set
 *   (docs/DATA-SOURCES.md). NICE moved its diagnostics guidance to HealthTech guidance numbers: DG58 is now HTG719,
 *   DG9 is HTG316 and DG56 is HTG690, each page stating that the recommendations are unchanged. DG17 was replaced by
 *   the prostate cancer guideline NG131. A NICE recommendation says what the NHS should use; it is not a statement
 *   that a given hospital has the test.
 *
 * No other country had an equally primary machine-readable source within reach, so none is recorded.
 */
export type TestCoverageStatus =
  /** A payer document names the test, or its terms apply to it, and pays without further conditions. */
  | "covered"
  /** Paid for only for the people and uses the document sets out. */
  | "covered with conditions"
  | "not covered"
  /** A guidance body (NICE) recommends the test, on the conditions in the note. */
  | "recommended with conditions"
  /** A guidance body says the test should not be used for the purpose in the note. */
  | "not recommended"
  | "research only"
  /** Looked for and not established. A named gap, never a guess. */
  | "not confirmed";

export type TestCoverageDocument = { id: string; title: string; url: string };

export type TestCoverageRow = {
  /** A `drug`-kind record that `productClass()` classes as a test. */
  testId: string;
  /** ISO 3166-1 alpha-2. */
  country: "US" | "GB";
  payer: string;
  status: TestCoverageStatus;
  /** The payer document the row rests on. A gap row carries one only where a document on the subject exists. */
  document?: TestCoverageDocument;
  /** The date the document, or this version of it, took effect or was published, as the source states it. */
  effective?: string;
  /** The day the source was fetched and read. */
  readOn: string;
  /** Plain language: what is covered for whom, in the source's own terms. */
  note: string;
  /** Gap rows only: what was searched. */
  searched?: string;
  /** Gap rows only: where the search can be repeated. */
  searchUrl?: string;
};

const _data = siteContentData<{
  TEST_COVERAGE: TestCoverageRow[];
  TEST_COVERAGE_GAPS: TestCoverageRow[];
}>("matrix/test-coverage");

/** Facts read from the payer's or guidance body's own document. */
export const TEST_COVERAGE: TestCoverageRow[] = _data.TEST_COVERAGE;
/**
 * Named gaps: tests that were looked for and could not be confirmed, with what was searched. Every row here is
 * `not confirmed`. A test is listed only if it was actually looked up.
 */
export const TEST_COVERAGE_GAPS: TestCoverageRow[] = _data.TEST_COVERAGE_GAPS;

const BY_TEST = new Map<string, TestCoverageRow[]>();
for (const row of [...TEST_COVERAGE, ...TEST_COVERAGE_GAPS]) {
  const rows = BY_TEST.get(row.testId);
  if (rows) rows.push(row);
  else BY_TEST.set(row.testId, [row]);
}

/** Every row for one test, confirmed facts first, then named gaps. Empty when nothing was looked up. */
export function testCoverageFor(testId: string): TestCoverageRow[] {
  return BY_TEST.get(testId) ?? [];
}
