import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { rowsFromGit, type Corpus } from "./edition-cutover";
import { authoredSliceBody, buildCorpusInMemory, buildSliceEvidenceBody } from "./explorer-sync";
import { assertRevisionRuntime, canaryPayloads, isEntryPoint, describeRuntime, fieldOrderDigest, PINNED_FIELD_ORDER_DIGEST, runtimeReproducesPinnedRevisions } from "./revision-runtime";
import { apply as applyPromotion, type Promotion } from "./pool-promote";
import { sha256Hex } from "./client";
import { canonical } from "../convex/lib/canonical.js";
import { loadEdition, readLock } from "../../../src/lib/convex-edition";
import { deflateRawSync } from "node:zlib";
import { spawnSync } from "node:child_process";

// This directory is also discovered by the root Vitest suite (Node), so the same file runs under Bun and under Node.
const runner = process.versions.bun ? "bun:test" : "vitest";
const { expect, test }: typeof import("vitest") = await import(runner);

const REPO_ROOT = join(import.meta.dirname, "..", "..", "..");
const rev = (body: unknown) => sha256Hex(canonical(body));
const project = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** The slice head revision as the edition writer stores it. */
function headRevisions(namedSlices: Array<[string, Record<string, unknown[]>]>) {
  const rows = rowsFromGit({ entities: [], paperResults: {}, cohortProtocols: [], reasoning: { namedSlices } } as unknown as Corpus);
  return new Map(rows.filter(r => r.kind === "slice").map(r => [r.key, r.rev]));
}

// An authored slice can hold a key whose value is explicitly undefined (an optional field set to undefined).
const authoredSlices = (): Array<[string, Record<string, unknown[]>]> => [
  ["alpha", { claims: [{ id: "c1", text: "x", note: undefined, nested: { a: 1, gone: undefined } }], defeaters: [{ id: "d1", target: { claim: "c1" } }] }],
  ["beta", { claims: [{ id: "c2", text: "y" }], defeaters: [] }],
];

test("the Explorer slice revision equals the edition head revision, undefined-valued keys included", () => {
  const authored = authoredSlices();
  const heads = headRevisions(authored);
  const explorer = authored.map(([name], i) => [name, rev(authoredSliceBody(authored, i, name))] as const);
  expect(new Map(explorer)).toEqual(heads);
  // The JSON projection drops the undefined keys, which is what the Explorer sync used to build its revision from.
  expect(rev(buildSliceEvidenceBody(project(authored[0][1])))).not.toBe(heads.get("alpha"));
  // A slice without undefined keys is the same either way, so only the affected slices change.
  expect(rev(buildSliceEvidenceBody(project(authored[1][1])))).toBe(heads.get("beta"));
});

test("authoredSliceBody refuses slices that are out of step with the projection", () => {
  expect(() => authoredSliceBody(authoredSlices(), 0, "beta")).toThrow(/Slice order differs/);
});

// The pinned Edition 42 artifacts are materialised in .convex-edition (bun run convex:materialize); without them this
// is skipped. The same-runtime equality holds on every runtime. The live comparison needs the reproducing runtime.
const lockFile = join(REPO_ROOT, "convex-edition.lock.json");
const lock = existsSync(lockFile) ? readLock(REPO_ROOT) : undefined;
const pinnedDir = lock && join(REPO_ROOT, ".convex-edition", lock.manifestSha256);
const havePinned = Boolean(pinnedDir && existsSync(pinnedDir));

test.skipIf(!havePinned)("pinned edition: every slice's index revision is its head revision; only slices with undefined fields differ from the projection", () => {
  const edition = loadEdition(pinnedDir!, lock!);
  const slices = edition.graph.slices;
  expect(slices.length).toBe(lock!.kinds.slice);
  const heads = headRevisions(slices);
  let undefinedFields = 0, projectedDiffer = 0;
  for (const [i, [name, slice]] of slices.entries()) {
    expect(rev(authoredSliceBody(slices, i, name))).toBe(heads.get(name)!);
    JSON.stringify(slice, (_, v) => { if (v === undefined) undefinedFields++; return v; });
    if (rev(buildSliceEvidenceBody(project(slice))) !== heads.get(name)) projectedDiffer++;
  }
  expect(heads.size).toBe(slices.length);
  if (lock!.seq === 42) {
    // The 21 December 2026 measurement: 71 of the 72 slices carry undefined-valued keys (29,742 fields in all).
    expect(projectedDiffer).toBe(71);
    expect(undefinedFields).toBe(29_742);
  }
});

// ONCO_LIVE_HEADS: a saved dump of the live heads table (jsonl, one row per line), for the offline check only.
const liveHeads = process.env.ONCO_LIVE_HEADS;
test.skipIf(!havePinned || !liveHeads || !runtimeReproducesPinnedRevisions())("pinned edition: the slice revisions equal the live head revisions", () => {
  const live = new Map<string, string>();
  for (const line of readFileSync(liveHeads!, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const r = JSON.parse(line) as { kind: string; key: string; rev: string; status: string };
    if (r.kind === "slice" && r.status === "live") live.set(r.key, r.rev);
  }
  const slices = loadEdition(pinnedDir!, lock!).graph.slices;
  expect(live.size).toBe(slices.length);
  const mismatched = slices.filter(([name], i) => rev(authoredSliceBody(slices, i, name)) !== live.get(name)).map(([name]) => name);
  expect(mismatched).toEqual([]);
});

// -- the runtime guard ------------------------------------------------------------------------------------------------

const PINNED = PINNED_FIELD_ORDER_DIGEST;
// Digests measured on 21 December 2026 for the builds that were available (the canary output is the same on every
// official build). A build that is not listed is checked for consistency only: a version string never decides compatibility.
const MEASURED: Record<string, string> = {
  "Node 1.3.2.1-motley-285e94b": PINNED, // Node 24.22.3
  "Node 1.3.2.1-motley-456ae73": PINNED, // Node 26.13.1
  "Node 1.3.2.1-motley-9f9f52c": PINNED, // Node 26.14.0
  "Node 1.4-02826db": PINNED, // Node 26.15.0 and 26.15.1
  "Node 1.2.12": "8025cb68386d7c74f049517907d724fbf8362fe0e1da3751404c11560854992b", // Homebrew Node 26.15.0, system zlib
  "Bun 12731092979c6d07f42da27da673a9f6c7b13586": "1afb80611f96b46c57e859bf4661168ec0c6e207a3b44c67a459af58d286bf9f", // Bun 1.4.5
};
const runtimeKey = (process.versions.bun ? "Bun " : "Node ") + process.versions.zlib;

test("the canary payloads are the same on every runtime", () => {
  expect(canaryPayloads().map(p => p.length)).toEqual([3052, 116970, 4696516]);
  expect(PINNED).toMatch(/^[0-9a-f]{64}$/);
});

test("a compressor that changes the bytes is refused, naming the command and the fix", () => {
  const other = (input: string) => deflateRawSync(input, { level: 1 });
  expect(fieldOrderDigest(other)).not.toBe(PINNED);
  expect(runtimeReproducesPinnedRevisions(other)).toBe(false);
  expect(() => assertRevisionRuntime("sync", other)).toThrow(/sync refused/);
  expect(() => assertRevisionRuntime("promote-all", other)).toThrow(/official Node\.js build through tsx/);
});

test("this runtime is accepted or refused exactly as its measured digest says", () => {
  const digest = fieldOrderDigest();
  const measured = MEASURED[runtimeKey];
  if (measured) {
    // A measured build must produce its recorded digest, and is accepted exactly when that digest is the pinned one.
    expect(digest).toBe(measured);
    expect(runtimeReproducesPinnedRevisions()).toBe(measured === PINNED);
    if (measured === PINNED) expect(() => assertRevisionRuntime("sync")).not.toThrow();
    else expect(() => assertRevisionRuntime("sync")).toThrow(/sync refused/);
  } else {
    // Not measured: say so, with what to record, instead of asserting the guard against itself.
    console.warn(`Unmeasured runtime ${runtimeKey} (${describeRuntime()}): canary digest ${digest}, guard ${digest === PINNED ? "accepts" : "refuses"}. Compare it with the live heads before adding it to MEASURED.`);
  }
});

// The supported release runtime: the official Node 26.15.1 build must be accepted and reproduce the pinned digest.
test.skipIf(Boolean(process.versions.bun) || process.version !== "v26.15.1" || process.versions.zlib !== "1.4-02826db")(
  "the supported release runtime (official Node 26.15.1) is accepted",
  () => {
    expect(fieldOrderDigest()).toBe(PINNED);
    expect(runtimeReproducesPinnedRevisions()).toBe(true);
    expect(() => assertRevisionRuntime("sync")).not.toThrow();
    expect(() => assertRevisionRuntime("promote-all")).not.toThrow();
  },
);

test.skipIf(!process.versions.bun)("Bun is refused: its zlib compresses the field order differently", () => {
  expect(MEASURED[runtimeKey]).not.toBe(PINNED);
  expect(describeRuntime()).toMatch(/^Bun /);
  expect(() => assertRevisionRuntime("sync")).toThrow(/Bun/);
});

test("the entry check does not depend on import.meta.main (undefined on Node 20)", () => {
  const url = pathToFileURL(join(import.meta.dirname, "explorer-sync.ts")).href;
  const argv = process.argv[1];
  try {
    process.argv[1] = join(import.meta.dirname, "explorer-sync.ts");
    expect(isEntryPoint({ url, main: undefined })).toBe(true);
    expect(isEntryPoint({ url, main: false })).toBe(true);
    process.argv[1] = join(import.meta.dirname, "other.ts");
    expect(isEntryPoint({ url, main: undefined })).toBe(false);
    expect(isEntryPoint({ url, main: true })).toBe(true);
  } finally {
    process.argv[1] = argv;
  }
});

// pool-promote --apply: a plan with an entity or slice row stores `_editionOrder`, so it is guarded before any credential is
// read. Review-only writes (no evidence rows) stay available. The config path does not exist, so nothing is contacted.
const plan = (kinds: string[]): Promotion => ({
  bundles: [], reviews: [], counts: {}, problems: [],
  rows: kinds.map((kind, i) => ({ kind, key: "k" + i, op: "put" as const, ordinal: i, json: "{}" })),
});
test("pool-promote --apply guards plans with entity or slice rows before reading credentials", async () => {
  const outcome = async (kinds: string[]) => applyPromotion(plan(kinds), { config: "/nonexistent/onco-config.json" }).then(() => "", e => String(e));
  const accepted = runtimeReproducesPinnedRevisions();
  for (const kinds of [["entity"], ["slice"], ["claim", "slice"]]) {
    expect(/pool-promote --apply refused/.test(await outcome(kinds))).toBe(!accepted);
  }
  // Rows of other kinds and review-only plans are not guarded, on any runtime.
  for (const kinds of [["claim", "defeater", "paper-result"], []]) {
    expect(await outcome(kinds)).not.toMatch(/refused/);
  }
});

test("the entry check follows symlinks and aliases when import.meta.main is undefined", () => {
  const dir = mkdtempSync(join(tmpdir(), "entry-"));
  const argv = process.argv[1];
  try {
    const real = realpathSync(dir);
    mkdirSync(join(real, "real"));
    const script = join(real, "real", "writer.ts");
    writeFileSync(script, "");
    symlinkSync(script, join(real, "link.ts")); // a file symlink
    symlinkSync(join(real, "real"), join(real, "dir-link")); // a directory symlink
    const url = pathToFileURL(script).href; // the main module URL is the real path
    for (const path of [script, join(real, "link.ts"), join(real, "dir-link", "writer.ts")]) {
      process.argv[1] = path;
      expect(isEntryPoint({ url, main: undefined })).toBe(true);
    }
    process.argv[1] = join(real, "real", "other.ts"); // a path that does not exist is compared as an absolute path
    expect(isEntryPoint({ url, main: undefined })).toBe(false);
  } finally {
    process.argv[1] = argv;
  }
});

// -- the command entry points, run as Node subprocesses ----------------------------------------------------------------
// A writer whose entry check silently fails exits 0 without running the guard or the work (Node 20 has no import.meta.main).
// These start the real entry files through tsx on Node. Nothing here contacts a deployment: the config path does not exist.

const nodeBinary = process.versions.bun ? "node" : process.execPath;
const nodeVersion = spawnSync(nodeBinary, ["--version"], { encoding: "utf8" });
const tsx = join(REPO_ROOT, "node_modules", "tsx", "dist", "cli.mjs");
const haveNode = nodeVersion.status === 0 && existsSync(tsx);
const run = (file: string, ...args: string[]) =>
  spawnSync(nodeBinary, [tsx, join(import.meta.dirname, file), ...args], { encoding: "utf8" });

test.skipIf(!haveNode)("an invalid command exits 2 with the Node usage, so the entry point really runs the command", () => {
  const r = run("explorer-sync.ts", "invalid-command");
  expect(r.stderr).toContain("Usage: npx tsx packages/convex-mirror/src/explorer-sync.ts <sync|status|verify>");
  expect(r.status).toBe(2);
}, 120_000);

test.skipIf(!haveNode)("sync and promote-all reach the guard on Node: they refuse, or go on to the credentials, and never exit silently", () => {
  const supported = nodeVersion.stdout.trim() === "v26.15.1" && spawnSync(nodeBinary, ["-p", "process.versions.zlib"], { encoding: "utf8" }).stdout.trim() === "1.4-02826db";
  for (const [file, command] of [["explorer-sync.ts", "sync"], ["edition-cutover.ts", "promote-all"]] as const) {
    const r = run(file, command, "--config", "/nonexistent/onco-config.json");
    expect(r.status).not.toBe(0);
    const refused = r.stderr.includes(`${command} refused`);
    const reachedCredentials = r.stderr.includes("Missing Convex config");
    expect(refused !== reachedCredentials).toBe(true); // exactly one: the guard decided, then the next step ran or not
    if (supported) expect(reachedCredentials).toBe(true);
  }
}, 240_000);

// The commands refuse before they read credentials or build the corpus. Under Bun that is observable end to end.
test.skipIf(!process.versions.bun)("the write commands refuse to start under Bun", () => {
  for (const [file, args] of [["explorer-sync.ts", ["sync"]], ["edition-cutover.ts", ["promote-all"]]] as const) {
    const r = spawnSync(process.execPath, [join(import.meta.dirname, file), ...args], { env: { ...process.env, HOME: "/nonexistent" }, encoding: "utf8" });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain(`${args[0]} refused`);
  }
}, 60_000);

// -- the production wiring --------------------------------------------------------------------------------------------
// buildCorpusInMemory is what `sync` writes. Its slice evidence bodies and index rows must equal the edition writer's rows
// for the same slices. This runs the whole corpus build (about 30 s), so it needs the pinned edition and its site cache.
const haveCorpus = havePinned && existsSync(join(REPO_ROOT, ".convex-edition", "client", "manifest.json"));

test.skipIf(!haveCorpus)("the corpus the sync writes carries the edition writer's slice rows in both outputs", async () => {
  // Both edition-cutover.ts (gitCorpus) and explorer-sync.ts (buildCorpusInMemory) read reasoning.namedSlices,
  // which applies registered translation waves and revisions on top of the pinned edition's raw slices.
  const { namedSlices } = await import("../../../src/data/reasoning/index");
  const slices = namedSlices as unknown as Array<[string, Record<string, unknown[]>]>;
  const writer = rowsFromGit({ entities: [], paperResults: {}, cohortProtocols: [], reasoning: { namedSlices: slices } } as unknown as Corpus)
    .filter(r => r.kind === "slice");
  expect(writer.length).toBe(slices.length);
  const corpus = await buildCorpusInMemory();
  const bodies = corpus.evidenceRows.filter(r => r.kind === "slice");
  const index = corpus.evidenceIndex.filter(r => r.kind === "slice");
  expect(bodies.length).toBe(writer.length);
  expect(index.length).toBe(writer.length);
  for (const row of writer) {
    const body = bodies.find(r => r.key === row.key)!;
    expect(body.rev).toBe(row.rev);
    expect(body.ordinal).toBe(row.ordinal);
    expect(JSON.parse(body.json!)).toEqual(JSON.parse(row.json));
    expect(index.find(r => r.key === row.key)!.rev).toBe(row.rev);
  }
}, 600_000);
