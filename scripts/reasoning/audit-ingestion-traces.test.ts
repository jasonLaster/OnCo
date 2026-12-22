import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { audit, verifyReceipts } from "./audit-ingestion-traces";
import { spanReceipt, type LedgerEvent } from "./ingestion-ledger";

it("verifies independent replay counts, flags and contents even with a matching filename", () => {
  const dir = mkdtempSync(join(tmpdir(), "onco-receipt-"));
  try {
    const checks = [{ pmid: "10", pmcid: "PMC11", result: "r", status: "matched-body" }];
    const data = { checks, strict: true, supplements: true };
    const expected = { ...spanReceipt(checks, data), papers: 1 };
    const file = join(dir, "audit-" + expected.digest + ".json");
    const missing = (change = {}) => verifyReceipts([{ key: "revision", expected: { ...expected, ...change } }], dir).missing;
    expect(missing()).toEqual(["revision"]);
    writeFileSync(file, JSON.stringify(data));
    expect(missing()).toEqual([]);
    expect(missing({ papers: 2 })).toEqual(["revision"]);
    expect(missing({ strict: false })).toEqual(["revision"]);
    expect(missing({ statuses: { "matched-table": 1 } })).toEqual(["revision"]);
    writeFileSync(file, JSON.stringify({ ...data, checks: [{ ...checks[0], result: "other" }] }));
    expect(missing()).toEqual(["revision"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("shows an exclusion that an audit reopened as reopened, and an exclusion left standing as before", () => {
  const events: LedgerEvent[] = [
    { event: "assign", at: "2026-12-01T00:00:00Z", wave: "w", pool: "1", pmids: ["10", "11"] },
    { event: "merge", at: "2026-12-02T00:00:00Z", pool: "1", commit: "m", dropped: [], noCancerResults: ["10", "11"] },
    { event: "reopen", at: "2026-12-20T00:00:00Z", pool: "1", pmid: "10", exclusion: { event: "merge", commit: "m" },
      reason: "audit found results", audit: "audit/B1.md" },
  ];
  expect(audit(events).byState).toEqual({ reopened: 1, "no-cancer-results": 1 });
});
