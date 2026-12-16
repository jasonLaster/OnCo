/**
 * Phase 0 of the move to Convex (docs/convex/PHASE-0.md): write out the results corpus as git assembles it, so
 * that an import into Convex can be compared with it row for row.
 *
 *   npx tsx scripts/convex/phase0-corpus.ts <out-dir> [--edition <paper-results.json.gz>]
 *
 * Writes `summary.json` and `assembled.tsv.gz`, one row a line: PubMed id, ordinal, result id, SHA-256 of the
 * row with sorted keys, SHA-256 of the row as it stands, and the row as it stands. The summary answers what the
 * import depends on: whether the corpus survives JSON, whether sorting keys changes what the schema returns, and
 * which raw rows the assembler kept. With `--edition` it also rebuilds `paperResults` from a file
 * `evidence.py materialise` wrote and exits 1 unless its fingerprint is that of git's corpus parsed by the schema.
 * It evaluates the whole corpus, so run it on Modal.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { paperResults } from "@/data/paper-results";
// Loading the argument graph adds papers to `paperResults`; scripts/reasoning/ingestion-identity.ts sees them too.
import { argumentData } from "@/data/reasoning";
import { PaperResultSchema } from "@/lib/paper-result";
import { canonical } from "../../packages/convex-mirror/convex/lib/canonical.js";
import { fingerprint } from "../../packages/convex-mirror/fingerprint.mjs";
import { Corpus, rebuild, undefinedKeys } from "./phase0-lib";

const out = process.argv[2] ?? "phase0-out";
const edition = process.argv[3] === "--edition" ? process.argv[4] : undefined;
mkdirSync(out, { recursive: true });
const summary: Record<string, unknown> = {};
function section(name: string, run: () => unknown) {
  const started = Date.now();
  try {
    summary[name] = run();
  } catch (error) {
    summary[name] = { error: String(error).slice(0, 2000) };
  }
  summary[name + "Ms"] = Date.now() - started;
  writeFileSync(`${out}/summary.json`, JSON.stringify(summary, null, 1));
}
const sha = (text: string | Buffer) => createHash("sha256").update(text).digest("hex");
const repeated = (items: string[]) => items.length - new Set(items).size;
type Row = { id?: string };
type Papers = Record<string, unknown[]>;

// Everything below works from the corpus as JSON carries it, which is all an import can hold.
const viaJson: Record<string, Row[]> = JSON.parse(JSON.stringify(paperResults));
const assembled = Object.entries(viaJson).flatMap(([pmid, rows]) =>
  rows.map((row, ordinal) => ({ pmid, ordinal, id: row.id, text: canonical(row), ordered: JSON.stringify(row) })));
const revs = assembled.map(row => sha(row.text));
const differing = (a: Papers, b: Papers) => Object.keys(a).filter(pmid => !b[pmid] || fingerprint(a[pmid]) !== fingerprint(b[pmid]));

section("counts", () => {
  const sizes = Object.entries(viaJson).map(([pmid, rows]) => [rows.length, pmid] as const).sort((a, b) => b[0] - a[0]);
  const bytes = assembled.map(row => Buffer.byteLength(row.text));
  const withId = assembled.filter(row => row.id);
  const lost = undefinedKeys(paperResults);
  return {
    papers: sizes.length, rows: assembled.length, rowsWithoutId: assembled.length - withId.length, claims: argumentData.claims.length,
    repeatedPmidAndId: repeated(withId.map(row => row.pmid + "/" + row.id)), repeatedId: repeated(withId.map(row => row.id!)),
    largestPaper: sizes[0], canonicalBytes: bytes.reduce((a, b) => a + b, 0), largestRowBytes: Math.max(...bytes),
    rowsOver256KiB: bytes.filter(n => n > 256 * 1024).length, distinctRevisions: new Set(revs).size,
    keysPresentButUndefined: lost.length, firstUndefined: lost.slice(0, 20),
    rowsNotAsTheSchemaReturnsThem: assembled.filter(row => {
      const parsed = PaperResultSchema.safeParse(JSON.parse(row.ordered));
      return !parsed.success || JSON.stringify(parsed.data) !== row.ordered;
    }).length,
  };
});

const sortedKeys: Papers = JSON.parse(canonical(viaJson));
section("fingerprints", () => ({
  git: fingerprint(paperResults), afterJson: fingerprint(viaJson), sortedKeys: fingerprint(sortedKeys),
}));

// Bodies are stored with sorted keys. The loader parses them with the schema, which is where key order returns.
section("reparse", () => {
  const started = Date.now();
  const again = Corpus.safeParse(sortedKeys);
  const parseMs = Date.now() - started;
  if (!again.success) {
    const failing = assembled.filter(row => !PaperResultSchema.safeParse(JSON.parse(row.text)).success);
    return { ok: false, parseMs, failingRows: failing.length, first: failing.slice(0, 10).map(({ pmid, ordinal, id }) => ({ pmid, ordinal, id })) };
  }
  const papers = differing(viaJson, again.data);
  return {
    ok: true, parseMs, fromSortedKeys: fingerprint(again.data), fromJson: fingerprint(Corpus.parse(viaJson)),
    papersDifferingFromGitAsJson: papers.length, firstDiffering: papers.slice(0, 20),
  };
});

section("rows", () => {
  const lines = assembled.map((row, i) => [row.pmid, row.ordinal, row.id ?? "", revs[i], sha(row.ordered), row.ordered].join("\t"));
  const file = gzipSync(lines.join("\n") + "\n");
  writeFileSync(`${out}/assembled.tsv.gz`, file);
  return { lines: lines.length, gzipBytes: file.length };
});

// The file `evidence.py materialise` must reproduce byte for byte from an edition of this corpus.
section("materialised", () => {
  const result: Record<string, unknown> = {};
  for (const [name, form] of [["sortedKeys", "text"], ["asAssembled", "ordered"]] as const) {
    const papers = new Map<string, string[]>();
    for (const row of assembled) papers.set(row.pmid, [...(papers.get(row.pmid) ?? []), row[form]]);
    const data = "{" + Object.keys(viaJson).map(pmid => JSON.stringify(pmid) + ":[" + papers.get(pmid)!.join(",") + "]").join(",") + "}";
    const file = `${out}/materialised-${name}.json.gz`;
    writeFileSync(file, gzipSync(data));
    let rebuilt: string;
    try {
      rebuilt = fingerprint(rebuild(file));
    } catch (error) {
      rebuilt = "error: " + String(error).slice(0, 500);
    }
    result[name] = { sha256: sha(data), bytes: Buffer.byteLength(data), rebuilt };
  }
  return result;
});

// Which assembled rows are a raw row as the schema returns it, and which did code write or edit on the way.
section("raw", () => {
  const files = readdirSync("src/data").filter(name => /^[^/]*paper-results[^/]*\.json$/.test(name)).sort();
  const outputs = new Map<string, number>(), inputs = new Set<string>();
  const pairs: string[] = [];
  let rows = 0, withoutId = 0, failing = 0;
  for (const file of files) {
    for (const [pmid, group] of Object.entries(JSON.parse(readFileSync("src/data/" + file, "utf8")) as Record<string, Row[]>)) {
      for (const row of group) {
        rows++;
        if (row.id) pairs.push(pmid + "/" + row.id);
        else withoutId++;
        inputs.add(sha(canonical(row)));
        const parsed = PaperResultSchema.safeParse(row);
        if (!parsed.success) failing++;
        else {
          const rev = sha(canonical(parsed.data));
          outputs.set(rev, (outputs.get(rev) ?? 0) + 1);
        }
      }
    }
  }
  const matches = revs.map(rev => outputs.get(rev) ?? 0);
  return {
    files: files.length, rows, withoutId, repeatedPmidAndId: repeated(pairs), failingTheSchemaAlone: failing,
    assembledFromOneRawRow: matches.filter(n => n === 1).length, assembledFromSeveralEqualRawRows: matches.filter(n => n > 1).length,
    assembledWithNoRawRow: matches.filter(n => n === 0).length, assembledEqualToRawInput: revs.filter(rev => inputs.has(rev)).length,
  };
});

// The parity an edition can reach: git's corpus as JSON carries it and as the schema returns it. Git's own
// fingerprint differs from that by the keys counted above, which hold undefined, and by rows added after the
// last schema parse, which keep the key order they were written in.
if (edition) {
  section("edition", () => {
    const rebuilt = rebuild(edition);
    const normalised = Corpus.parse(viaJson);
    const found = fingerprint(rebuilt), expected = fingerprint(normalised);
    if (found !== expected) process.exitCode = 1;
    return {
      fromEdition: found, gitThroughTheSchema: expected, gitAsJson: fingerprint(viaJson), git: fingerprint(paperResults),
      match: found === expected, papers: Object.keys(rebuilt).length,
      rows: Object.values(rebuilt).reduce((n, group) => n + group.length, 0),
      papersDiffering: differing(normalised, rebuilt).slice(0, 20),
    };
  });
}
