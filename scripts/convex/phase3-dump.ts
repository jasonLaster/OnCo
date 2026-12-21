/**
 * Phase 3 of the move to Convex (docs/convex/PHASE-3.md): write out everything the ingestion pools build, a line a
 * record, so that a shadow import can be planned against it, and fingerprint it as the identity script does.
 *
 *   npx tsx scripts/convex/phase3-dump.ts <out-dir>
 *
 * Writes `dump.tsv.gz` and `git.json` with the source commit, dirty flag and dump SHA-256.
 * The dump's first line names the kinds it covers; each line after is a
 * record: kind, group, place, key, graph id, SHA-256 of its canonical JSON, and its JSON as it stands. A result's
 * group is its paper and a graph record's is its slice; the place is its position there, because order decides
 * what the assembled graph holds. `git.json` holds the eight lines of scripts/reasoning/ingestion-identity.ts three
 * times: `asPrinted`, as that script prints them; `throughSchemas`, for the corpus as JSON carries it and the
 * schemas return it; and `normal`, the same with every object's keys sorted first, as a stored body has them. An
 * edition is compared with `normal`. The second and third differ only where a schema keeps the key order it is
 * given, and `orderKept` counts the records where it does. It evaluates the whole corpus.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { z } from "zod";
// The argument graph first: loading it writes more papers into `paperResults`.
import { argumentData, argumentGraph, decisionModels, namedSlices } from "@/data/reasoning";
import { paperResults } from "@/data/paper-results";
import { convexEdition } from "@/lib/convex-edition";
import { graph } from "@/lib/graph";
const cohortProtocols = convexEdition()?.graph.cohortProtocols ?? [];
import { cancerParentsFrom } from "@/lib/reasoning/argument";
import { canonical } from "../../packages/convex-mirror/convex/lib/canonical.js";
import { COLLECTIONS } from "../../packages/convex-mirror/convex/lib/collections.js";
import { contentResultKeys } from "../../packages/convex-mirror/src/result-key";
import { Corpus, undefinedKeys } from "./phase0-lib";
import { MEMBER_SCHEMAS, asStored, fingerprints, isCollection, parsedSlices, viaJson, type Collection, type RawGraph } from "./phase3-lib";

// Identify the source checkout even when the caller runs the script from another directory.
const cwd = realpathSync(resolve(__dirname, "../../src"));
const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const commit = git("rev-parse", "HEAD");
const dirty = () => git("status", "--porcelain", "--untracked-files=normal") !== "";
const startedDirty = dirty();
const out = process.argv[2] ?? "phase3-out";
mkdirSync(out, { recursive: true });
const started = Date.now();
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const cancerParents = cancerParentsFrom(graph().kind("cancer"));

// As the identity script prints them. The cached graph is fingerprinted before anything else touches it.
const asPrinted = fingerprints({
  argumentData, decisionModels, paperResults, slices: namedSlices, sortedSlices: namedSlices, cancerParents, graph: argumentGraph(),
});

// As JSON carries the corpus and the schemas return it, in the key order git wrote and in the order a body is
// stored in. The final objects are parsed again, not rebuilt from the slices, so that a rebuild from an edition is
// compared with what git assembled and not with a second copy of itself.
const slices = viaJson(namedSlices) as unknown as RawGraph["slices"];
const final = { ...argumentData, decisions: decisionModels };
const through = (form: <T>(value: T) => T) => {
  const collection = <C extends Collection>(name: C) => z.array(MEMBER_SCHEMAS[name]).parse(form(final[name]));
  return fingerprints({
    argumentData: {
      claims: collection("claims"), defeaters: collection("defeaters"), bindings: collection("bindings"), cohorts: collection("cohorts"),
      consumers: collection("consumers"), inputs: collection("inputs"),
    },
    decisionModels: collection("decisions"),
    paperResults: Corpus.parse(form(paperResults)),
    slices: parsedSlices(slices, form), sortedSlices: slices, cancerParents,
  });
};
const throughSchemas = through(viaJson), normal = through(asStored);
// Where a schema returns a different key order for sorted input than for git's: a record-typed field, whose keys
// no schema orders. Canonical JSON cannot carry that order, so these are what `normal` gives up.
const orderKept: Record<string, { members: number; of: number }> = {};
for (const name of Object.keys(MEMBER_SCHEMAS) as Collection[]) {
  const differing = final[name].filter(member =>
    JSON.stringify(MEMBER_SCHEMAS[name].parse(viaJson(member))) !== JSON.stringify(MEMBER_SCHEMAS[name].parse(asStored(member))));
  orderKept[name] = { members: differing.length, of: final[name].length };
}

type Line = { kind: string; group: string; ordinal: number; key: string; graphId: string; value: unknown };
const lines: Line[] = [];
for (const [pmid, rows] of Object.entries(viaJson(paperResults) as Record<string, { id?: string }[]>)) {
  // The keys the Explorer sync and the edition cutover write: a named row is `<pmid>/<id>`, an unnamed one is keyed by
  // its content. A position key here would be a second, duplicate ordinal beside a content-keyed head.
  const keys = contentResultKeys(pmid, rows as Record<string, unknown>[]);
  rows.forEach((row, ordinal) => lines.push({
    kind: "paper-result", group: pmid, ordinal, key: keys[ordinal], graphId: row.id ?? "", value: row,
  }));
}
// What a member is known by within its slice, and the id other records cite it by, when it has one.
const name: Record<Collection, (member: Record<string, string>) => [key: string, graphId: string]> = {
  claims: m => [m.id, m.id], defeaters: m => [m.id, m.id], cohorts: m => [m.id, m.id], inputs: m => [m.id, m.id], decisions: m => [m.id, m.id],
  bindings: m => [m.result, m.result], consumers: m => [`${m.tool}#${m.card}`, ""],
};
slices.forEach(([slice, collections], ordinal) => {
  lines.push({ kind: "slice", group: "", ordinal, key: slice, graphId: "", value: { collections: Object.keys(collections) } });
  for (const [collectionName, members] of Object.entries(collections)) {
    if (!isCollection(collectionName) || !Array.isArray(members)) throw new Error(`Slice ${slice} holds ${collectionName}, which is not a collection`);
    members.forEach((member, place) => {
      const [key, graphId] = name[collectionName](member as Record<string, string>);
      if (!key || key.includes("undefined")) throw new Error(`A member of ${slice}.${collectionName} has no name at ${place}`);
      lines.push({ kind: COLLECTIONS[collectionName], group: slice, ordinal: place, key: `${slice}/${key}`, graphId, value: member });
    });
  }
});
viaJson(cohortProtocols).forEach((row, ordinal) => lines.push({
  kind: "cohort-protocol", group: "", ordinal, key: `${row.trial}/${row.cohorts[0]}`, graphId: "", value: row,
}));

const kinds = ["paper-result", "slice", ...Object.values(COLLECTIONS), "cohort-protocol"];
const counts: Record<string, { rows: number; bytes: number; largest: number }> = Object.fromEntries(kinds.map(k => [k, { rows: 0, bytes: 0, largest: 0 }]));
const seen = new Set<string>();
const text = lines.map(line => {
  const id = line.kind + " " + line.key;
  if (seen.has(id)) throw new Error("Two records share a key: " + id);
  seen.add(id);
  if (/[\t\n]/.test(line.key + line.group + line.graphId)) throw new Error("A key holds a tab or a line break: " + id);
  const body = canonical(line.value), bytes = Buffer.byteLength(body);
  const count = counts[line.kind];
  count.rows++; count.bytes += bytes; count.largest = Math.max(count.largest, bytes);
  return [line.kind, line.group, line.ordinal, line.key, line.graphId, sha(body), JSON.stringify(line.value)].join("\t");
});
const file = gzipSync("#onco-dump-v1\t" + kinds.join(",") + "\n" + text.join("\n") + "\n");
if (git("rev-parse", "HEAD") !== commit) throw new Error("HEAD changed while dumping the corpus");
const sourceDirty = startedDirty || dirty();
writeFileSync(`${out}/dump.tsv.gz`, file);

writeFileSync(`${out}/git.json`, JSON.stringify({
  commit, dirty: sourceDirty,
  asPrinted, throughSchemas, normal, orderKept, kinds: counts, records: lines.length, dumpGzipBytes: file.length, dumpSha256: createHash("sha256").update(file).digest("hex"),
  papers: Object.keys(paperResults).length, slices: slices.length,
  keysPresentButUndefined: {
    namedSlices: undefinedKeys(namedSlices).length, argumentData: undefinedKeys(argumentData).length,
    decisionModels: undefinedKeys(decisionModels).length, paperResults: undefinedKeys(paperResults).length,
  },
  ms: Date.now() - started, rssMB: Math.round(process.memoryUsage().rss / 1e6),
}, null, 1));
for (const [line, value] of Object.entries(asPrinted)) console.log(`${value}  ${line}`);
console.log(`${lines.length} records in ${kinds.length} kinds, ${file.length} bytes gzipped`);
