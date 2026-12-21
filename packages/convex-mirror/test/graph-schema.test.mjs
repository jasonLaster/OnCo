// node --test packages/convex-mirror/test/
// The graph's schemas are imported from src/lib/reasoning/schemas.ts, TypeScript with extensionless imports, which
// Node does not load as it stands. So this bundles the deployment's modules the way Convex does, with esbuild,
// reads what the bundle was made from, and then runs it.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const top = fileURLToPath(new URL("../../..", import.meta.url));
const { metafile, outputFiles } = await build({
  stdin: {
    contents: 'export { KINDS } from "./kinds.js";\n'
      + 'export { COLLECTIONS, GRAPH_SCHEMAS } from "./graphSchema.js";\n'
      + 'export * as source from "../../../src/lib/reasoning/schemas";\n',
    resolveDir: fileURLToPath(new URL("../convex", import.meta.url)), sourcefile: "entry.js", loader: "js",
  },
  absWorkingDir: top, bundle: true, format: "esm", platform: "neutral", mainFields: ["module", "main"], target: "es2022",
  write: false, metafile: true, logLevel: "silent",
});
const { KINDS, COLLECTIONS, GRAPH_SCHEMAS, source } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
// Every file read to build it, before tree shaking: a dependency the bundler drops still has to be loaded first.
const inputs = Object.keys(metafile.inputs).filter(path => !path.includes("node_modules/"));

test("what the deployment imports is the schema modules and nothing of the corpus", () => {
  assert.deepEqual(inputs.filter(path => /^src\/(data|components)\//.test(path)), []);
  assert.deepEqual(inputs.filter(path => /patient-safety|\/(argument|decision)\.ts$/.test(path)), []);
  const src = inputs.filter(path => path.startsWith("src/"));
  assert.deepEqual(src.filter(path => !path.startsWith("src/lib/")), []);
  // Situation now splits dimension definitions across 13 files. Check the actual schema dependencies
  // instead of counting files, so the Situation barrel cannot bring in comparison code or the cancer hierarchy.
  const expected = [
    ...["effect-time", "kinds", "paper-result", "schema", "scoped-evidence", "year-groups"]
      .map(name => `src/lib/${name}.ts`),
    ...["argument-schema", "decision-schema", "inferences", "intervention", "schemas"]
      .map(name => `src/lib/reasoning/${name}.ts`),
    ...["breast", "cns", "core", "criteria", "dimensions", "endocrine", "gi", "gu", "gynae", "head-neck",
      "heme", "other", "sarcoma", "schema", "skin", "thoracic"].map(name => `src/lib/reasoning/situation/${name}.ts`),
  ];
  assert.deepEqual(src.sort(), expected.sort());
  const bytes = src.reduce((sum, path) => sum + metafile.inputs[path].bytes, 0);
  assert.ok(bytes < 400_000, `Schema inputs total ${bytes} bytes`);
  // No path alias: Convex's own typecheck reads convex/tsconfig.json, which has none.
  assert.deepEqual(Object.entries(metafile.inputs).flatMap(([path, file]) =>
    file.imports.filter(i => i.original?.startsWith("@/")).map(i => path + " imports " + i.original)), []);
});

test("each schema is the one src/lib/reasoning exports, not a copy of it", () => {
  const named = {
    claim: "ClaimSchema", defeater: "DefeaterSchema", binding: "ResultBindingSchema", cohort: "CohortSchema",
    consumer: "ConsumerSchema", "model-input": "ModelInputSchema", "decision-model": "DecisionModelSchema",
  };
  assert.deepEqual(Object.keys(named).sort(), Object.values(COLLECTIONS).sort());
  for (const [kind, name] of Object.entries(named)) assert.equal(GRAPH_SCHEMAS[kind], source[name], kind);
  assert.equal(GRAPH_SCHEMAS["cohort-protocol"].shape.envelope, source.EnrolmentEnvelopeSchema);
});

test("every collection of a slice is stored as a kind with a schema", () => {
  for (const kind of Object.values(COLLECTIONS)) {
    assert.ok(GRAPH_SCHEMAS[kind], kind);
    assert.ok(KINDS[kind].enforce, kind);
    assert.ok(KINDS[kind].check({}), kind + " accepts an empty body");
  }
  assert.deepEqual(Object.keys(KINDS).sort(), ["paper-result", "raw-result", ...Object.keys(GRAPH_SCHEMAS)].sort());
  const defeater = {id: "d", target: {claim: "c"}, kind: "rebutting", statement: "s", basis: {claim: "b"}, status: "open"};
  assert.ok(GRAPH_SCHEMAS.defeater.safeParse(defeater).success);
  assert.equal(KINDS.defeater.check(defeater), null);
  assert.ok(!GRAPH_SCHEMAS.defeater.safeParse({...defeater, status: "resolved"}).success);
  assert.ok(!GRAPH_SCHEMAS.defeater.safeParse({...defeater, note: "unknown key"}).success);
  assert.ok(GRAPH_SCHEMAS.slice.safeParse({collections: ["bindings", "claims"]}).success);
  assert.ok(!GRAPH_SCHEMAS.slice.safeParse({collections: ["claims", "theorems"]}).success);
});
