// node --test packages/convex-mirror/test/
import assert from "node:assert/strict";
import test from "node:test";
import { canonical, decide, headRev, liveAt, sha256 } from "../convex/lib/canonical.js";

test("canonical JSON sorts keys at every depth and prints numbers as ECMAScript does", () => {
  assert.equal(canonical({b: [{d: 1, c: null}], a: "x"}), '{"a":"x","b":[{"c":null,"d":1}]}');
  assert.equal(canonical(JSON.parse('{"n":1.0,"big":1e21,"small":0.000001,"zero":-0}')), '{"big":1e+21,"n":1,"small":0.000001,"zero":0}');
  assert.equal(canonical(JSON.parse('{"b":1,"a":2}')), canonical(JSON.parse('{"a":2,"b":1}')));
});

test("a quotation keeps its bytes: no Unicode normalisation, no escaping beyond JSON's", async () => {
  const composed = "café ≤ 5  ", decomposed = "café ≤ 5  ";
  assert.equal(canonical({q: composed}), `{"q":"${composed}"}`);
  assert.notEqual(await sha256(canonical({q: composed})), await sha256(canonical({q: decomposed})));
  assert.equal(await sha256("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
});

test("canonical JSON refuses what JSON cannot carry", () => {
  for (const value of [{a: undefined}, [NaN], {a: Infinity}, {a: () => 1}]) assert.throws(() => canonical(value));
});

const head = {status: "live", rev: "r1", group: "1", ordinal: 0, graphId: "x"};

test("a staged row applies only to the head its author saw", () => {
  const put = {op: "put", rev: "r2", expectedHeadRev: "r1", group: "1", ordinal: 0, graphId: "x"};
  assert.equal(decide(put, head).action, "write");
  assert.deepEqual(decide(put, {...head, rev: "r9"}), {action: "conflict", actual: "r9"});
  assert.deepEqual(decide(put, null), {action: "conflict", actual: null});
  assert.equal(decide({...put, expectedHeadRev: null}, null).action, "write");
  assert.equal(decide({...put, expectedHeadRev: null}, {...head, status: "retired", rev: undefined}).action, "write");
});

test("an identical put is skipped, a changed place in the paper is not", () => {
  const same = {op: "put", rev: "r1", expectedHeadRev: "r1", group: "1", ordinal: 0, graphId: "x"};
  assert.equal(decide(same, head).action, "skip");
  assert.equal(decide({...same, ordinal: 3}, head).action, "write");
});

test("an envelope compares field by field: a missing value is not an empty one, and no value aliases two", () => {
  const same = {op: "put", rev: "r1", expectedHeadRev: "r1", group: "1", ordinal: 0, graphId: "x"};
  assert.equal(decide({...same, group: ""}, {...head, group: undefined}).action, "write");
  assert.equal(decide({...same, group: undefined}, {...head, group: ""}).action, "write");
  // Joined with a newline, both of these read "a\n0\n\nx".
  assert.equal(decide({...same, group: "a\n0", ordinal: undefined, graphId: "x"}, {...head, group: "a", ordinal: 0, graphId: "\nx"}).action, "write");
  assert.equal(decide({...same}, {...head}).action, "skip");
  assert.equal(decide({...same, group: undefined, ordinal: undefined, graphId: undefined}, {status: "live", rev: "r1"}).action, "skip");
});

test("a retirement writes once", () => {
  assert.equal(decide({op: "retire", expectedHeadRev: "r1"}, head).action, "write");
  assert.equal(decide({op: "retire", expectedHeadRev: null}, {status: "retired"}).action, "skip");
  assert.equal(headRev({status: "retired", rev: undefined}), null);
});

test("an edition holds the revisions live at its sequence, whatever is promoted later", () => {
  const first = {op: "put", createdSeq: 1, supersededSeq: 3}, second = {op: "put", createdSeq: 3};
  assert.deepEqual([1, 2, 3, 4].map(seq => liveAt(first, seq)), [true, true, false, false]);
  assert.deepEqual([1, 2, 3, 4].map(seq => liveAt(second, seq)), [false, false, true, true]);
  assert.equal(liveAt({op: "retire", createdSeq: 1}, 2), false);
});
