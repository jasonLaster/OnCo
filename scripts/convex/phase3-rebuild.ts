/**
 * Phase 3 of the move to Convex (docs/convex/PHASE-3.md): rebuild everything the ingestion pools build from two
 * files materialised from an edition, and print the eight lines of scripts/reasoning/ingestion-identity.ts for it.
 *
 *   npx tsx scripts/convex/phase3-rebuild.ts <graph.json.gz> <paper-results.json.gz> [--expect git.json] [--out rebuilt.json]
 *
 * `evidence.py materialise-graph` and `evidence.py materialise` write the two files. With `--expect`, each line is
 * compared with the `normal` lines `phase3-dump.ts` wrote from git, and the exit code is 1 unless all eight match.
 * This script never imports src/data/reasoning or src/data/paper-results: the slices and the results come from
 * the files. It does read the entity corpus, for the cancer hierarchy the graph compares cancers through.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { gunzipSync } from "node:zlib";
import { graph } from "@/lib/graph";
import { cancerParentsFrom } from "@/lib/reasoning/argument";
import { rebuild } from "./phase0-lib";
import { LINES, assemble, fingerprints, parsedSlices, readGraph, type Fingerprints } from "./phase3-lib";

const [graphFile, resultsFile] = process.argv.slice(2);
const option = (name: string) => process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined;
const started = Date.now();
const raw = readGraph(graphFile);
const paperResults = rebuild(resultsFile);
const { argumentData, decisionModels } = assemble(raw);
const rebuilt = fingerprints({
  argumentData, decisionModels, paperResults, slices: parsedSlices(raw.slices), sortedSlices: raw.slices,
  cancerParents: cancerParentsFrom(graph().kind("cancer")),
});
const git: { normal: Fingerprints; throughSchemas: Fingerprints; asPrinted: Fingerprints } | undefined =
  option("--expect") && JSON.parse(readFileSync(option("--expect")!, "utf8"));
const expected = git?.normal;
const lines = LINES.map(line => ({
  line, rebuilt: rebuilt[line], git: expected?.[line], match: expected ? expected[line] === rebuilt[line] : undefined,
  // Whether the rebuild also equals git in the key order git wrote, and the line the identity script prints today.
  matchKeepingRecordOrder: git ? git.throughSchemas[line] === rebuilt[line] : undefined,
  matchAsPrinted: git ? git.asPrinted[line] === rebuilt[line] : undefined,
}));
for (const { line, rebuilt: value, match } of lines) console.log(`${value}  ${match === undefined ? "" : match ? "= " : "≠ "}${line}`);
const counts = {
  claims: argumentData.claims.length, bindings: argumentData.bindings.length, defeaters: argumentData.defeaters.length,
  cohorts: argumentData.cohorts.length, consumers: argumentData.consumers.length, inputs: argumentData.inputs.length,
  decisionModels: decisionModels.length, slices: raw.slices.length, papers: Object.keys(paperResults).length,
  results: Object.values(paperResults).reduce((n, rows) => n + rows.length, 0),
};
console.log("counts: " + Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(", "));
const matched = lines.filter(l => l.match).length;
if (expected) console.log(`${matched} of ${lines.length} lines match git's corpus as the schemas return it`);
const out = option("--out");
if (out) {
  mkdirSync(dirname(out), { recursive: true });
  // The hash of what each file holds, as `evidence.py materialise` reports it: a receipt checks that the lines
  // it records were rebuilt from its own edition's files.
  const held = (file: string) => createHash("sha256").update(file.endsWith(".gz") ? gunzipSync(readFileSync(file)) : readFileSync(file)).digest("hex");
  const inputs = { graphSha256: held(graphFile), paperResultsSha256: held(resultsFile) };
  writeFileSync(out, JSON.stringify({ lines, counts, matched, inputs, ms: Date.now() - started, rssMB: Math.round(process.memoryUsage().rss / 1e6) }, null, 1));
}
if (expected && matched !== lines.length) process.exitCode = 1;
