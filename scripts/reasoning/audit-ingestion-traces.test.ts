import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { verifyReceipts } from "./audit-ingestion-traces";
import { spanReceipt } from "./ingestion-ledger";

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
