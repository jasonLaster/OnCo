import assert from "node:assert/strict";
import test from "node:test";
import { joinFacets } from "../convex/lib/facets.js";

const pick = doc => (doc.endpointCodeFrom ? { endpointCodeFrom: doc.endpointCodeFrom, endpointCode: doc.endpointCode } : {});

test("facets attach only to the revision they were built from", () => {
  const docs = [{ key: "1/~a", rev: "old", endpointCode: "OS", endpointCodeFrom: "review" }];
  const [current] = joinFacets([{ key: "1/~a", rev: "old" }], docs, pick);
  assert.deepEqual(current.facets, { endpointCodeFrom: "review", endpointCode: "OS" });
  // The head moved to a new revision and the index has not caught up: no inherited "reviewed" badge.
  const [moved] = joinFacets([{ key: "1/~a", rev: "new" }], docs, pick);
  assert.equal(moved.facets, undefined);
});

test("a row without an index entry, or an entry without facets, is returned unchanged", () => {
  const rows = [{ key: "1/a", rev: "r1" }, { key: "1/b", rev: "r2" }];
  const out = joinFacets(rows, [{ key: "1/b", rev: "r2" }], pick);
  assert.deepEqual(out, rows);
});

import { describesLiveHead } from "../convex/lib/facets.js";

test("a search row is current only while its head is live at the row's revision", () => {
  const doc = { kind: "paper-result", key: "1/~a", rev: "r1" };
  assert.equal(describesLiveHead({ status: "live", rev: "r1" }, doc), true);
  // The head advanced: the previous body and its badge must not be shown as the current result.
  assert.equal(describesLiveHead({ status: "live", rev: "r2" }, doc), false);
  assert.equal(describesLiveHead({ status: "retired", rev: "r1" }, doc), false);
  assert.equal(describesLiveHead(null, doc), false);
  assert.equal(describesLiveHead(undefined, doc), false);
});
