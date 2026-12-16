// node --test packages/convex-mirror/test/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { recorded, stale } from "../../../scripts/convex/build-graph-schema.mjs";
import { COLLECTIONS, GRAPH_SCHEMAS } from "../convex/graphSchema.js";

test("the graph schema bundle was built from the sources as they stand", () => {
  assert.deepEqual(stale(), [], "run node scripts/convex/build-graph-schema.mjs");
  assert.ok(Object.keys(recorded()).includes("src/lib/reasoning/argument.ts"));
});

test("the bundle holds the schemas and nothing of the corpus", () => {
  const sources = Object.keys(recorded());
  assert.deepEqual(sources.filter(path => /^src\/(data|components)\//.test(path)), []);
  assert.ok(!sources.includes("src/lib/reasoning/patient-safety.ts"));
  assert.ok(readFileSync(new URL("../convex/lib/graphSchemaBundle.js", import.meta.url)).length < 400_000);
});

test("every collection of a slice is stored as a kind with a schema", () => {
  for (const kind of Object.values(COLLECTIONS)) assert.ok(GRAPH_SCHEMAS[kind], kind);
  const defeater = {id: "d", target: {claim: "c"}, kind: "rebutting", statement: "s", basis: {claim: "b"}, status: "open"};
  assert.ok(GRAPH_SCHEMAS.defeater.safeParse(defeater).success);
  assert.ok(!GRAPH_SCHEMAS.defeater.safeParse({...defeater, status: "resolved"}).success);
  assert.ok(!GRAPH_SCHEMAS.defeater.safeParse({...defeater, note: "unknown key"}).success);
  assert.ok(GRAPH_SCHEMAS.slice.safeParse({collections: ["bindings", "claims"]}).success);
  assert.ok(!GRAPH_SCHEMAS.slice.safeParse({collections: ["claims", "theorems"]}).success);
});
