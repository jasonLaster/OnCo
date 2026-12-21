#!/usr/bin/env bun
/** Shadow integration and recovery. Git remains authoritative. */
import { mkdirSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import { canonical } from "../convex/lib/canonical.js";
import { REPO_ROOT, sha256Hex, type RpcClient } from "./client";
import { config, evidenceClient, head, required, type Config } from "./evidence-cli";
import {
  canonicalEditionLine,
  compareDump,
  cut,
  differences,
  dumpRows,
  elapsed,
  integer,
  materialise,
  materialiseGraph,
  nameOf,
  PLACE,
  planShadow,
  promote,
  publishEdition,
  readEdition,
  render,
  review,
  stage,
  status,
  without,
  writeVerified,
  type Edition,
  type Plan,
  type Receipt,
  type Row,
  type Tip,
} from "./evidence";

const HELP = `Usage: bun run shadow-sync.ts [--config FILE] [--allow-remote] COMMAND
  sync DUMP.tsv.gz --out DIR [--previous OLD.tsv.gz] [--git GIT.json]
       [--commit SHA] [--allow-commit-mismatch] [--historical-restore] [--full-snapshot] [--diff-rows N]
  restore EDITION_DIR --config TARGET.json --out DIR [--git GIT.json]
  delta OLD.tsv.gz NEW.tsv.gz
  phase3b --old OLD.tsv.gz --old-git OLD.json --old-commit SHA
          --new NEW.tsv.gz --new-git NEW.json --new-commit SHA --target TARGET.json --out DIR
Options for sync and restore: [--rebuild | --rebuilt FILE] [--keep]
Sync checks the dump stamp and any previous baseline, then stages, promotes, cuts,
publishes and verifies the edition. Restore requires an explicit empty target.
Sync refuses legacy PMID/@N paper keys unless --historical-restore says an old edition is being put back, and a dump
that leaves live papers out (it would retire them) unless --full-snapshot says the dump is the whole corpus.
Writes DIR/receipt.json. --keep retains the export at DIR/edition/a.
Only loopback deployments are accepted by default.`;

type Scoped = Record<"stage" | "promote" | "export", RpcClient & { calls?: number }>;
export function clients(saved: Config, allowRemote = false): Scoped {
  const scoped = (scope: string) => evidenceClient(saved, saved.tokens ? scope : undefined, allowRemote);
  return { stage: scoped("stage"), promote: scoped("promote"), export: scoped("export") };
}
type Options = { schema: string; out: string; git?: string; rebuild?: boolean; rebuilt?: string; keep?: boolean };
type SyncOptions = Options & { commit?: string; previous?: string; diffRows?: number; allowCommitMismatch?: boolean; historicalKeys?: boolean; fullSnapshot?: boolean };
type Action = "add" | "change" | "move" | "retire";
const words = { add: "added", change: "changed", move: "moved", retire: "retired" } as const;
export function what(row: Row): Action {
  return row.op === "retire"
    ? "retire"
    : row.expectedHeadRev == null
      ? "add"
      : row.rev === row.expectedHeadRev
        ? "move"
        : "change";
}
export function tally(delta: Map<string, Action>) {
  const out: Record<string, Record<(typeof words)[Action], number>> = {};
  for (const [id, action] of delta)
    for (const key of [id.split(" ", 1)[0], "all"]) {
      out[key] ??= { added: 0, changed: 0, moved: 0, retired: 0 };
      out[key][words[action]]++;
    }
  return out;
}
export function planKey(prefix: string, rows: Row[]) {
  const said = rows.map((r) => [r.kind, r.key, r.op, r.rev, r.expectedHeadRev, ...PLACE.map((k) => r[k])]);
  return prefix + "-" + sha256Hex(JSON.stringify(said)).slice(0, 12);
}
export function rowDelta(old: Row[], rows: Row[]) {
  const before = new Map(old.map((r) => [nameOf(r), r]));
  const delta = new Map<string, Action>();
  for (const row of rows) {
    const key = nameOf(row),
      prior = before.get(key);
    if (!prior) delta.set(key, "add");
    else if (prior.rev !== row.rev) delta.set(key, "change");
    else if (PLACE.some((k) => row[k] !== prior[k])) delta.set(key, "move");
    before.delete(key);
  }
  for (const key of before.keys()) delta.set(key, "retire");
  return delta;
}
export function dumpDelta(old: string, path: string) {
  return rowDelta(dumpRows(old).rows, dumpRows(path).rows);
}
function metadata(path: string) {
  if (!/(^|\.)dump\.tsv\.gz$/.test(basename(path))) return;
  const sibling = path.replace(/dump\.tsv\.gz$/, "git.json");
  return existsSync(sibling) ? sibling : undefined;
}
function readDump(path: string, git?: string) {
  // Hash and parse the same buffer. No RPC, even a resumed promotion, precedes this check.
  const bytes = readFileSync(path);
  const identity: { sha256: string; commit?: string; dirty?: boolean } = { sha256: sha256Hex(bytes) };
  if (git) {
    const meta = JSON.parse(readFileSync(git, "utf8"));
    if (meta?.dumpSha256 !== identity.sha256) throw Error(git + " was written with another dump");
    if ("commit" in meta || "dirty" in meta) {
      if (typeof meta.commit !== "string" || !/^[a-f0-9]{40}$/.test(meta.commit) || typeof meta.dirty !== "boolean")
        throw Error("Invalid commit or dirty flag in " + git);
      identity.commit = meta.commit;
      identity.dirty = meta.dirty;
    }
  }
  return { identity, ...dumpRows(path, bytes) };
}

type Files = {
  paperResults?: ReturnType<typeof materialise> & { file: string };
  graph?: (ReturnType<typeof materialiseGraph> & { file: string }) | { error: string };
};
function materialised(edition: Edition, out: string, kinds: string[]) {
  const files: Files = {};
  if (kinds.includes("paper-result")) {
    const file = "paper-results.materialised.json.gz";
    files.paperResults = { ...materialise(edition, join(out, file)), file };
  }
  if (kinds.includes("slice")) {
    const file = "graph.materialised.json.gz";
    try {
      files.graph = { ...materialiseGraph(edition, join(out, file)), file };
    } catch (error) {
      if (!(error instanceof Error && error.message.startsWith("Records in a slice"))) throw error;
      files.graph = { error: error.message };
    }
  }
  return files;
}
type Fingerprint = {
  line: string;
  git: string;
  rebuilt: string;
  match: boolean;
  matchKeepingRecordOrder?: boolean;
  matchAsPrinted?: boolean;
};
export function fingerprints({ git, rebuild, rebuilt, out }: Options, files: Files) {
  if (!git || !(rebuild || rebuilt)) return { run: false, reason: git ? "pass --rebuild or --rebuilt" : "no git.json" };
  const { paperResults, graph } = files;
  if (!paperResults || !graph || "error" in graph)
    return { run: false, reason: "the edition does not hold both the results and a whole graph" };
  if (rebuild) {
    rebuilt = resolve(out, "rebuilt.json");
    const temp = mkdtempSync(resolve(out, ".rebuild-"));
    try {
      const result = join(temp, "rebuilt.json");
      const done = Bun.spawnSync(
        [
          process.execPath,
          "run",
          "scripts/convex/phase3-rebuild.ts",
          resolve(out, graph.file),
          resolve(out, paperResults.file),
          "--expect",
          resolve(git),
          "--out",
          result,
        ],
        { cwd: REPO_ROOT },
      );
      if (!existsSync(result))
        throw Error("The rebuild failed: " + (done.stderr.toString() || done.stdout.toString()).slice(-600));
      renameSync(result, rebuilt);
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  }
  const data: { inputs: unknown; lines: Fingerprint[]; counts: unknown } = JSON.parse(readFileSync(rebuilt!, "utf8"));
  if (!isDeepStrictEqual(data.inputs, { graphSha256: graph.sha256, paperResultsSha256: paperResults.sha256 }))
    throw Error(rebuilt + " was rebuilt from other files than this edition's");
  const { normal } = JSON.parse(readFileSync(git, "utf8"));
  const lines = Object.fromEntries(
    data.lines.map((r) => [
      r.line,
      { git: r.git, edition: r.rebuilt, match: r.match === true && r.git === normal?.[r.line] && r.rebuilt === r.git },
    ]),
  );
  if (
    !normal ||
    Object.keys(lines).length !== 8 ||
    data.lines.length !== 8 ||
    !isDeepStrictEqual(Object.keys(normal).sort(), Object.keys(lines).sort())
  )
    throw Error("Expected all eight git fingerprints");
  return {
    run: true,
    lines,
    matched: Object.values(lines).filter((r) => r.match).length,
    of: data.lines.length,
    alsoInGitKeyOrder: data.lines.filter((r) => r.matchKeepingRecordOrder).length,
    alsoAsPrinted: data.lines.filter((r) => r.matchAsPrinted).length,
    counts: data.counts,
  };
}
function envelopes(edition: Edition) {
  const files = new Map<string, { rows: number; sha256: string }>();
  for (const { kind, rows } of edition.manifest.files) {
    const text = edition.rows
      .filter((r) => r.kind === kind)
      .map((r) => canonicalEditionLine({ ...r, rev: r.rev! }, r.json!))
      .join("");
    files.set(kind, { rows, sha256: sha256Hex(text) });
  }
  return files;
}
export function compareEditions(source: Edition, restored: Edition) {
  const a = envelopes(source),
    b = envelopes(restored);
  const kinds = Object.fromEntries(
    [...new Set([...a.keys(), ...b.keys()])].sort().map((k) => [
      k,
      {
        source: a.get(k)?.rows ?? 0,
        restored: b.get(k)?.rows ?? 0,
        sameBytesButSequence: a.get(k)?.sha256 === b.get(k)?.sha256,
      },
    ]),
  );
  const diff = differences(source.rows, restored.rows);
  const sourceContentSha256 = source.manifest.contentSha256,
    restoredContentSha256 = restored.manifest.contentSha256;
  return {
    sourceRows: source.rows.length,
    restoredRows: restored.rows.length,
    ...diff,
    kinds,
    sourceContentSha256,
    restoredContentSha256,
    match:
      diff.match &&
      sourceContentSha256 === restoredContentSha256 &&
      Object.values(kinds).every((k) => k.sameBytesButSequence),
  };
}
type Timer = <T>(name: string, run: () => T | Promise<T>) => Promise<T>;
async function resume(scoped: Scoped, mine?: string) {
  const { inFlight } = await scoped.stage<Tip>("tip");
  if (!inFlight) return null;
  if (mine && inFlight !== mine) throw Error("Another promotion is in flight: " + inFlight);
  if (!(await promote(scoped.promote, inFlight)).ok)
    throw Error("The promotion in flight could not be finished: " + inFlight);
  return inFlight;
}
async function land(scoped: Scoped, plan: Plan, time: Timer) {
  const result = await time("stage", () => stage(scoped.stage, plan, 500, 1024 * 1024));
  if (!result.ok)
    throw Error(`Staging was refused for ${result.refusedCount} rows: ${JSON.stringify(result.refused.slice(0, 3))}`);
  const { inserted, existing, bodies, calls } = result;
  const staged = { inserted, existing, bodies, calls },
    rows = plan.rows.length;
  if (!rows) return { key: null, rows, staged, written: 0 };
  const landed = await time("promote", () => promote(scoped.promote, plan.key));
  if (!landed.ok) throw Error("Promotion did not land: " + JSON.stringify(landed).slice(0, 600));
  return {
    key: plan.key,
    rows,
    staged,
    seq: landed.seq,
    written: landed.written!,
    repeated: !!landed.repeated,
    promoteCalls: landed.calls,
  };
}

type Change = Omit<Awaited<ReturnType<typeof land>>, "key"> & {
  key: string | null;
  resumed: string | null;
  repeat?: boolean;
  puts?: number;
  retirements?: number;
  does?: ReturnType<typeof tally>;
  unchanged?: number;
  diff?: { file?: string; sha256?: string; records?: number; groups?: number; skipped?: string };
};
function shown({ seq, manifestSha256, contentSha256, rows, bytes, recorded, files }: Awaited<ReturnType<typeof cut>>) {
  return {
    seq,
    manifestSha256,
    contentSha256,
    rows,
    bytes,
    recorded,
    kinds: Object.fromEntries(files.map(({ kind, rows, bytes, sha256 }) => [kind, { rows, bytes, sha256 }])),
  };
}
type Check = {
  previousSha256: string;
  deltaRecords: number;
  baselineMatches?: boolean;
  planEqualsDelta?: boolean;
  reviewRows?: number;
  reviewEqualsDelta?: boolean;
  writtenEqualsDelta?: boolean;
};
type Report = {
  format: string;
  schemaGitSha: string;
  ok: boolean;
  stopped?: string;
  commit?: string;
  commitMismatchOverridden?: boolean;
  dump?: { sha256: string; commit?: string; dirty?: boolean; rows: number; kinds: string[] };
  deltaCheck?: Check;
  source?: { seq: number; manifestSha256: string; contentSha256: string; rows: number; kinds: Record<string, number> };
  changeset?: Change;
  edition?: ReturnType<typeof shown>;
  publication?: Awaited<ReturnType<typeof publishEdition>>;
  verify?: ReturnType<typeof differences> & {
    dumpRows?: number;
    editionRows?: number;
    sourceRows?: number;
    restoredRows?: number;
  };
  materialised?: Files;
  fingerprints?: ReturnType<typeof fingerprints>;
  seconds: Record<string, number>;
  calls: number;
};
async function integrate(scoped: Scoped, path: string, opts: SyncOptions, r: Report, time: Timer) {
  const dump = await time("read", () => readDump(path, opts.git));
  const { identity, kinds, rows } = dump;
  r.dump = { ...identity, rows: rows.length, kinds };
  const commit = (r.commit = opts.commit || identity.commit || opts.schema);
  if (!/^[a-f0-9]{40}$/.test(commit)) throw Error("Expected a full SHA for --commit");
  if (identity.commit && commit !== identity.commit) {
    if (!opts.allowCommitMismatch) throw Error(`Dump commit ${identity.commit} differs from --commit ${commit}`);
    r.commitMismatchOverridden = true;
  }
  const prior = opts.previous ? readDump(opts.previous, metadata(opts.previous)) : null;
  const expected = prior ? await time("delta", () => rowDelta(prior.rows, rows)) : null;
  if (prior && expected) r.deltaCheck = { previousSha256: prior.identity.sha256, deltaRecords: expected.size };
  const resumed = await resume(scoped);
  if (prior) {
    const baseline = await time("baseline", () => planShadow(scoped.stage, prior.kinds, prior.rows, undefined, { fullSnapshot: true, historicalKeys: true }));
    r.deltaCheck!.baselineMatches = !baseline.dirty.length;
    if (baseline.dirty.length) throw Error(`The deployment differs from --previous by ${baseline.dirty.length} records`);
  }
  // A plan from a dump retires every live paper the dump omits, so omissions need the word (--full-snapshot), and a legacy
  // key in it is refused unless the run says it is putting an old edition back (--historical-restore).
  const { dirty, counts } = await time("plan", () => planShadow(scoped.stage, kinds, rows, undefined, { fullSnapshot: opts.fullSnapshot, historicalKeys: opts.historicalKeys }));
  const delta = new Map(dirty.map((row) => [nameOf(row), what(row)]));
  if (expected) {
    r.deltaCheck!.planEqualsDelta = isDeepStrictEqual(delta, expected);
    if (!r.deltaCheck!.planEqualsDelta) throw Error("The plan differs from the delta against --previous");
  }
  const key = planKey("cs-shadow-" + commit.slice(0, 12), dirty);
  const result = await land(scoped, { key, rows: dirty, author: "shadow", schemaGitSha: opts.schema }, time);
  const puts = dirty.filter((r) => r.op === "put").length;
  r.changeset = {
    ...result,
    resumed,
    puts,
    retirements: dirty.length - puts,
    does: tally(delta),
    unchanged: Object.values(counts).reduce((n, c) => n + c.unchanged, 0),
  };
  const print = dirty.length <= (opts.diffRows ?? 5000);
  const reviewed = dirty.length && (print || expected) ? await time("review", () => review(scoped.export, key)) : null;
  const staged = reviewed?.rows ?? [];
  const actual = new Map(staged.map((row) => [nameOf(row), status(row)]));
  if (expected) {
    const check = r.deltaCheck!;
    check.reviewRows = staged.length;
    check.reviewEqualsDelta = isDeepStrictEqual(actual, expected);
    check.writtenEqualsDelta = result.written === expected.size;
    if (!check.reviewEqualsDelta || !check.writtenEqualsDelta || staged.length !== expected.size)
      throw Error("The changeset differs from the delta against --previous");
  }
  if (reviewed && (!isDeepStrictEqual(actual, delta) || staged.length !== dirty.length))
    throw Error("The changeset as reviewed is not the plan");
  if (reviewed && print) {
    const file = "diff-" + key + ".txt";
    const sha256 = writeVerified(join(opts.out, file), render(reviewed));
    r.changeset.diff = {
      file,
      sha256,
      records: staged.length,
      groups: new Set(staged.map((row) => row.kind + " " + row.group)).size,
    };
  } else if (dirty.length)
    r.changeset.diff = { skipped: `${dirty.length} rows; bun run evidence-cli.ts diff ${key} --limit N prints them` };
  return dump;
}
async function recover(scoped: Scoped, path: string, opts: Options, r: Report, time: Timer) {
  const edition = await time("read", () => readEdition(path));
  const {
    manifest: { seq, contentSha256, files },
    digest,
    rows,
  } = edition;
  const kinds = files.map((f) => f.kind);
  r.source = {
    seq,
    contentSha256,
    manifestSha256: digest,
    rows: rows.length,
    kinds: Object.fromEntries(files.map((f) => [f.kind, f.rows])),
  };
  const key = "cs-restore-" + contentSha256.slice(0, 16);
  const tip = await scoped.export<Tip>("tip"),
    began = await scoped.export<Receipt | null>("changeset", { key });
  const held = await scoped.export<string[]>("kinds");
  if ((tip.seq || tip.inFlight || held.length || tip.published != null) && (!began || began.author !== "restore"))
    throw Error("The deployment is not empty, and this edition was not restored into it");
  if (
    held.some((k) => !kinds.includes(k)) ||
    (tip.seq && (began?.state !== "promoted" || began.promotedSeq !== tip.seq || tip.seq !== 1))
  )
    throw Error("The deployment holds other records than this edition's");
  const resumed = await resume(scoped, key);
  // A restore puts an old edition back into an empty deployment, legacy keys and all.
  const { dirty } = await time("plan", () => planShadow(scoped.stage, kinds, rows, undefined, { fullSnapshot: true, historicalKeys: true }));
  if (
    (dirty.length && (began?.state === "promoted" || began?.state === "conflicted" || dirty.length !== rows.length)) ||
    dirty.some((row) => what(row) !== "add")
  )
    throw Error(`The deployment holds other records than this edition's: ${dirty.length} differ`);
  r.changeset = {
    ...(await land(scoped, { key, rows: dirty, author: "restore", schemaGitSha: opts.schema }, time)),
    key,
    resumed,
    repeat: !dirty.length,
  };
  return edition;
}

async function run(scoped: Scoped, path: string, opts: SyncOptions, restoring: boolean) {
  const { out } = opts;
  mkdirSync(out, { recursive: true });
  const started = performance.now();
  const calls = () => [...new Set(Object.values(scoped))].reduce((n, c) => n + (c.calls ?? 0), 0);
  const before = calls();
  const r: Report = {
    format: restoring ? "onco-restore-receipt-v1" : "onco-shadow-receipt-v1",
    ok: false,
    schemaGitSha: opts.schema,
    ...(!restoring && { commit: opts.commit || opts.schema }),
    seconds: {},
    calls: 0,
  };
  const time: Timer = async (name, fn) => {
    const t = performance.now();
    try {
      return await fn();
    } finally {
      r.seconds[name] = elapsed(t);
    }
  };
  // Own only this run's scratch files. Never remove a pre-existing edition or the input directory.
  const scratch = mkdtempSync(join(out, ".shadow-"));
  try {
    const source = restoring ? await recover(scoped, path, opts, r, time) : null;
    const dump = source ? null : await integrate(scoped, path, opts, r, time);
    const edition = await time("export", () => cut(scoped.export, scratch, false, true));
    r.edition = shown(edition);
    const directory = join(scratch, "a");
    const exported = readEdition(directory);
    if (exported.digest !== edition.manifestSha256) throw Error("Exported manifest changed");
    // A rival promotion or incomplete restore must not publish an unverified edition.
    r.verify = await time("verify", () => {
      if (source) return compareEditions(source, exported);
      return without(compareDump(exported, dump!), "kinds");
    });
    if (!r.verify.match)
      throw Error(source ? "The restored edition is not the source edition" : "The edition is not the dump");
    const { published } = await scoped.promote<Tip>("tip");
    r.publication = await publishEdition(scoped.promote, edition, published);
    if (!r.publication.ok) throw Error("Publication did not move: " + JSON.stringify(r.publication));
    const kinds = source ? source.manifest.files.map((f) => f.kind) : dump!.kinds;
    const files = await time("materialise", () => {
      const files = materialised(exported, out, kinds);
      r.materialised = files;
      if (source) {
        const dir = join(scratch, "source");
        mkdirSync(dir);
        const was = materialised(source, dir, kinds);
        r.materialised = Object.fromEntries(
          Object.entries(files).map(([name, file]) => [
            name,
            { ...file, sameAsSource: isDeepStrictEqual(file, was[name as keyof Files]) },
          ]),
        );
        if (!isDeepStrictEqual(was, files)) throw Error("A file materialised from the restored edition is not the source's");
      }
      return files;
    });
    r.fingerprints = await time("rebuild", () => fingerprints(opts, files));
    if (r.fingerprints.run && r.fingerprints.matched !== r.fingerprints.of)
      throw Error("The corpus rebuilt from the edition does not have git's fingerprints");
    if (opts.keep) {
      const destination = join(out, "edition", "a");
      mkdirSync(join(out, "edition"), { recursive: true });
      if (!existsSync(destination)) renameSync(directory, destination);
      else if (readEdition(destination).digest !== exported.digest)
        throw Error("Another edition already exists at " + destination);
    }
    r.ok = true;
  } catch (error) {
    r.stopped = error instanceof Error ? error.message : String(error);
  } finally {
    r.calls = calls() - before;
    r.seconds.total = elapsed(started);
    rmSync(scratch, { recursive: true, force: true });
  }
  writeVerified(join(out, "receipt.json"), canonical(r) + "\n");
  return r;
}
export function sync(scoped: Scoped, path: string, opts: SyncOptions) {
  return run(scoped, path, { ...opts, git: opts.git ?? metadata(path) }, false);
}
export function restore(scoped: Scoped, path: string, opts: Options) {
  return run(scoped, path, opts, true);
}

// Phase 3B exercises the same commands as the operator, on two disposable deployments.
async function phase3b(
  source: Scoped,
  target: Scoped,
  older0: SyncOptions & { file: string },
  newer0: SyncOptions & { file: string },
  base: Options,
  scopedTokens: Record<string, boolean>,
) {
  // The drill puts two editions into empty disposable deployments, as a restore does: their legacy keys are expected.
  const older = { ...older0, historicalKeys: true, fullSnapshot: true };
  const newer = { ...newer0, historicalKeys: true, fullSnapshot: true };
  const { schema, out, rebuild } = base;
  const tip = (s: Scoped) => s.export<Tip>("tip");
  for (const s of [source, target]) {
    const state = await tip(s);
    if (state.seq || state.inFlight || (await s.export<string[]>("kinds")).length) throw Error("The deployment is not empty");
  }
  if (source.export.site === target.export.site) throw Error("Choose separate source and target deployments");
  for (const dir of [newer.out, join(out, "restore")]) {
    if (existsSync(join(dir, "edition/a"))) throw Error("Phase 3B requires a fresh output directory");
  }
  mkdirSync(out, { recursive: true });
  const results: Record<string, unknown> = { schemaGitSha: schema, scopedTokens };
  function step(name: string, receipt: Report, facts?: Record<string, boolean>, extra?: object) {
    const failed = Object.keys(facts ?? {}).filter((k) => !facts![k]);
    results[name] = {
      ...receipt,
      ...(facts && { expected: Object.keys(facts).sort(), failed }),
      ...extra,
      ok: receipt.ok && !failed.length,
    };
    writeVerified(join(out, "results.json"), JSON.stringify(results, null, 1));
    if (!receipt.ok || failed.length) throw Error(name + " did not pass: " + (receipt.stopped ?? failed.join(", ")));
    return receipt;
  }
  async function again(name: string, opts: typeof older, before: Report) {
    const seq = (await tip(source)).seq;
    const r = await sync(source, opts.file, { ...opts, out: opts.out + "-again", rebuild: false, keep: false });
    step(name, r, {
      noChangeset: r.changeset?.key === null,
      nothingWritten: r.changeset?.written === 0,
      nothingStaged: r.changeset?.staged.inserted === 0,
      sameSequence: (await tip(source)).seq === seq,
      sameEdition: r.edition?.manifestSha256 === before.edition?.manifestSha256,
      editionNotRecordedAgain: r.edition?.recorded === false,
      publicationStayed: r.publication?.moved === false,
      sameMaterialisedFiles: isDeepStrictEqual(r.materialised, before.materialised),
    });
  }
  const first = step("syncOld", await sync(source, older.file, older));
  await again("syncOldAgain", older, first);
  const delta = dumpDelta(older.file, newer.file);
  const second = await sync(source, newer.file, { ...newer, previous: older.file, keep: true, diffRows: 20000 });
  const rows = second.ok && second.changeset?.key ? (await review(source.export, second.changeset.key)).rows : [];
  step(
    "syncNew",
    second,
    {
      diffIsTheDumpDelta: second.deltaCheck?.reviewEqualsDelta === true,
      oneSequence: second.edition?.seq === first.edition!.seq + 1,
      everyRowLanded: second.changeset?.written === delta.size,
    },
    {
      dumpDelta: {
        records: delta.size,
        does: tally(delta),
        groups: [...new Set(rows.map((r) => r.kind + " " + (r.group || r.key)))].sort(),
      },
    },
  );
  await again("syncNewAgain", newer, second);
  const path = join(newer.out, "edition/a"),
    restoreOut = join(out, "restore");
  const restored = await restore(target, path, { out: restoreOut, schema, git: newer.git, rebuild, keep: true });
  const counts = (r: Report) => Object.entries(r.edition?.kinds ?? {}).map(([k, v]) => [k, v.rows]);
  const hashes = (r: Report) => Object.entries(r.materialised ?? {}).map(([k, v]) => [k, "sha256" in v ? v.sha256 : null]);
  step("restore", restored, {
    sameContent: restored.edition?.contentSha256 === second.edition?.contentSha256,
    sameRows: restored.edition?.rows === second.edition?.rows,
    sameRowsAKind: isDeepStrictEqual(counts(restored), counts(second)),
    sameMaterialisedFiles: isDeepStrictEqual(hashes(restored), hashes(second)),
    sameFingerprints: isDeepStrictEqual(restored.fingerprints?.lines, second.fingerprints?.lines),
  });
  const seq = (await tip(target)).seq;
  const repeat = await restore(target, path, { out: restoreOut + "-again", schema });
  step("restoreAgain", repeat, {
    nothingWritten: repeat.changeset?.written === 0,
    repeat: repeat.changeset?.repeat === true,
    sameSequence: (await tip(target)).seq === seq,
    sameEdition: repeat.edition?.manifestSha256 === restored.edition?.manifestSha256,
  });
  results.published = {
    source: await source.export("published"),
    target: await target.export("published"),
    sourceTip: await tip(source),
    targetTip: await tip(target),
  };
  writeVerified(join(out, "results.json"), JSON.stringify(results, null, 1));
  if (!base.keep) for (const dir of [newer.out, restoreOut]) rmSync(join(dir, "edition/a"), { recursive: true });
}

const str = { type: "string" } as const,
  flag = { type: "boolean" } as const;
export async function main(args: string[]) {
  const {
    values: v,
    positionals: [action, path, next],
  } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      help: { ...flag, short: "h" },
      config: str,
      out: str,
      "allow-remote": flag,
      git: str,
      commit: str,
      "allow-commit-mismatch": flag,
      "historical-restore": flag,
      "full-snapshot": flag,
      previous: str,
      "diff-rows": str,
      rebuild: flag,
      rebuilt: str,
      keep: flag,
      old: str,
      "old-git": str,
      "old-commit": str,
      new: str,
      "new-git": str,
      "new-commit": str,
      target: str,
    },
  });
  if (v.help || !action) {
    console.log(HELP);
    return v.help ? 0 : 1;
  }
  if (action === "delta") {
    const delta = dumpDelta(required(path, "old dump"), required(next, "new dump"));
    console.log(
      JSON.stringify({
        records: delta.size,
        does: tally(delta),
        first: [...delta.keys()]
          .sort()
          .slice(0, 20)
          .map((k) => delta.get(k) + " " + k),
      }),
    );
    return 0;
  }
  if (action === "restore" && !v.config)
    throw Error("restore: name the empty deployment with --config; the package's own is never the target by default");
  if (v.rebuild && v.rebuilt) throw Error("Choose --rebuild or --rebuilt");
  if (!["sync", "restore", "phase3b"].includes(action)) throw Error(HELP);
  const base = {
    schema: head(),
    out: resolve(required(v.out, "--out")),
    git: v.git,
    rebuild: v.rebuild,
    rebuilt: v.rebuilt,
    keep: v.keep,
  };
  const saved = config(v.config);
  if (action === "phase3b") {
    const target = config(required(v.target, "--target"));
    const opts = (which: "old" | "new") => ({
      ...base,
      out: join(base.out, "sync-" + which),
      file: required(v[which], "--" + which),
      git: required(v[`${which}-git`], "--" + which + "-git"),
      commit: required(v[`${which}-commit`], "--" + which + "-commit"),
    });
    const scoped = (s: Config) => s.tokens?.stage !== s.tokens?.export;
    await phase3b(clients(saved), clients(target), opts("old"), opts("new"), base, {
      source: scoped(saved),
      target: scoped(target),
    });
    return 0;
  }
  required(path, "dump or edition");
  const scoped = clients(saved, v["allow-remote"]);
  const result =
    action === "sync"
      ? await sync(scoped, path, {
          ...base,
          previous: v.previous,
          commit: v.commit,
          allowCommitMismatch: v["allow-commit-mismatch"],
          historicalKeys: v["historical-restore"],
          fullSnapshot: v["full-snapshot"],
          diffRows: integer(v["diff-rows"] ?? "5000"),
        })
      : await restore(scoped, path, base);
  console.log(JSON.stringify(result));
  return result.ok ? 0 : 1;
}
if (import.meta.main)
  main(process.argv.slice(2))
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
