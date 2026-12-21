// 4C: the pieces every evidence writer shares to carry the sequence it planned on. The writers themselves are tested against
// the deployment's handlers in promotion-guard.test.ts and against the shadow fake in shadow-sync.test.ts.
import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { drillGuard, rawPlans } from "./evidence-cli";
import { planKey } from "./shadow-sync";
import type { Row } from "./evidence";

test("a drill owns the sequence its own steps leave, and refuses a plan read anywhere else", () => {
  const guard = drillGuard(0);
  expect(guard.at(0)).toBe(0);
  expect(() => guard.at(1)).toThrow(/at sequence 1, not 0 where this drill left it.*a write arrived from elsewhere/);
  // Its own promotion moves it. A repeated promotion reports the older sequence and never lowers it.
  expect(guard.landed({ seq: 1, written: 4 })).toMatchObject({ seq: 1 });
  expect(guard.seq).toBe(1);
  guard.landed({ seq: 1 });
  guard.landed({ seq: 0 });
  guard.landed({});
  expect(guard.seq).toBe(1);
  expect(guard.at(1)).toBe(1);
  expect(() => guard.at(2)).toThrow(/not 1/);
});

test("raw plans are a chain: each names the sequence the one before it leaves, in file-name order", () => {
  const dir = mkdtempSync(join(tmpdir(), "raw-"));
  const files = ["paper-results-b.json", "paper-results-a.json", "paper-results-c.json"].map((name) => {
    writeFileSync(join(dir, name), JSON.stringify({ "1": [{ kind: "x" }] }));
    return join(dir, name);
  });
  const plans = [...rawPlans("0".repeat(40), 5, files.sort())];
  expect(plans).toHaveLength(3);
  expect(plans.map((p) => p.expectedSeq)).toEqual(plans.map((_, i) => 5 + i));
  expect(plans.map((p) => p.key)).toEqual([...plans.map((p) => p.key)].sort());
});

test("a plan key carries the sequence only when asked to, so a stale plan's dead changeset is not reopened", () => {
  const rows: Row[] = [{ kind: "claim", key: "s/a", op: "put", rev: "1".repeat(64), expectedHeadRev: null, group: "s", ordinal: 0 }];
  expect(planKey("cs-x", rows, 3)).not.toBe(planKey("cs-x", rows));
  expect(planKey("cs-x", rows, 3)).not.toBe(planKey("cs-x", rows, 4));
  expect(planKey("cs-x", rows, 3)).toBe(planKey("cs-x", structuredClone(rows), 3));
});
