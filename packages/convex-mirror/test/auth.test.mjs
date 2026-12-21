// node --test packages/convex-mirror/test/
import assert from "node:assert/strict";
import test from "node:test";
import { allowed, granted, needed, OPERATIONS, parseTokens, SCOPES } from "../convex/lib/auth.js";
import { sha256 } from "../convex/lib/canonical.js";

const token = name => name.repeat(64).slice(0, 64);
const bearer = name => "Bearer " + token(name);
const hashes = async names => Object.fromEntries(await Promise.all(names.map(async n => [n, await sha256(token(n))])));

test("without scoped tokens the mirror token is the administrator, as before", async () => {
  const env = {ONCO_MIRROR_TOKEN: token("m")};
  assert.deepEqual([...await granted(bearer("m"), env)], ["admin"]);
  assert.equal(await granted(bearer("x"), env), null);
  assert.equal(await granted(null, env), null);
  assert.equal(await granted("Bearer short", {ONCO_MIRROR_TOKEN: "short"}), null);
  assert.equal(await granted(bearer("m"), {}), null);
  assert.deepEqual([...await granted(bearer("m"), {...env, ONCO_EVIDENCE_TOKENS: ""})], ["admin"]);
});

test("with scoped tokens each token holds its scopes and the mirror token opens nothing", async () => {
  const h = await hashes(["s", "p", "e", "a", "b"]);
  const env = {ONCO_MIRROR_TOKEN: token("m"), ONCO_EVIDENCE_TOKENS: JSON.stringify({stage: [h.s, h.b], promote: [h.p, h.b], export: h.e, admin: h.a})};
  assert.deepEqual([...await granted(bearer("s"), env)], ["stage"]);
  assert.deepEqual([...await granted(bearer("e"), env)], ["export"]);
  assert.deepEqual([...await granted(bearer("b"), env)], ["stage", "promote"]);
  assert.deepEqual([...await granted(bearer("a"), env)], ["admin"]);
  assert.equal(await granted(bearer("m"), env), null);
  assert.equal(await granted(bearer("x"), env), null);
  // The header is the token, not its hash: knowing what the deployment stores opens nothing.
  assert.equal(await granted("Bearer " + h.s, env), null);
});

test("a token map that is not exactly scopes and hashes grants nothing", async () => {
  const h = await hashes(["s"]);
  for (const raw of ["{", "null", "[]", '"x"', JSON.stringify({stage: token("s")}), JSON.stringify({stage: h.s, root: h.s}),
    JSON.stringify({stage: []}), JSON.stringify({stage: [h.s, 7]}), JSON.stringify({stage: h.s.toUpperCase()})]) {
    assert.equal(parseTokens(raw), null, raw);
    assert.equal(await granted(bearer("s"), {ONCO_MIRROR_TOKEN: token("s"), ONCO_EVIDENCE_TOKENS: raw}), null, raw);
  }
  assert.deepEqual(parseTokens(JSON.stringify({stage: h.s})), {stage: [h.s]});
});

test("an operation opens to its scope and to an administrator, and to no one else", () => {
  const can = (scope, op, args) => allowed(new Set([scope]), needed(op, args));
  assert.equal(needed("everything"), null);
  for (const op of Object.keys(OPERATIONS)) assert.ok(can("admin", op), op);
  for (const op of ["open", "stage", "seal", "heads", "group", "identities", "revs", "live", "tip", "changeset"]) assert.ok(can("stage", op), op);
  for (const op of ["promote", "publish", "page", "kinds", "bodies", "record", "validate"]) assert.ok(!can("stage", op), op);
  for (const op of ["page", "kinds", "bodies", "record", "review", "history", "live", "tip"]) assert.ok(can("export", op), op);
  for (const op of ["open", "stage", "seal", "promote", "publish", "validate", "group", "identities", "revs"]) assert.ok(!can("export", op), op);
  for (const op of ["promote", "publish", "tip", "changeset", "review"]) assert.ok(can("promote", op), op);
  for (const op of ["open", "stage", "seal", "page", "bodies", "record", "validate"]) assert.ok(!can("promote", op), op);
  // Moving publication back is an administrator's, whoever may move it forward.
  assert.ok(!can("promote", "publish", {rollback: true}));
  assert.ok(can("admin", "publish", {rollback: true}));
  assert.ok(Object.values(OPERATIONS).every(scopes => scopes.every(scope => SCOPES.includes(scope))));
});
