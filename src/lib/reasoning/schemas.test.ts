import { build } from "esbuild";
import { expect, it } from "vitest";

it("exports the graph validators without loading the corpus or patient safety", async () => {
  const { metafile } = await build({
    entryPoints: ["src/lib/reasoning/schemas.ts"],
    bundle: true, format: "esm", platform: "neutral", target: "es2022",
    external: ["zod"], write: false, metafile: true,
  });

  // Check inputs before tree shaking. A discarded dependency still costs the importer a corpus load.
  const paths = Object.keys(metafile.inputs);
  expect(paths.filter(path => path.startsWith("src/data/") || path.includes("patient-safety"))).toEqual([]);
  expect(paths.length).toBeLessThan(30);
  expect(Object.values(metafile.inputs).reduce((sum, file) => sum + file.bytes, 0)).toBeLessThan(400_000);
  expect(Object.values(metafile.outputs)[0].exports).toEqual(expect.arrayContaining([
    "PaperResultSchema", "SliceSchema", "ClaimSchema", "CohortSchema", "ConsumerSchema", "DefeaterSchema",
    "EnrolmentEnvelopeSchema", "ModelInputSchema", "ResultBindingSchema", "DecisionModelSchema",
  ]));
});
