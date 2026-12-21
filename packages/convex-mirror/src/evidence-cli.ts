#!/usr/bin/env bun
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { gunzipSync, gzipSync } from "node:zlib";
import { canonical } from "../convex/lib/canonical.js";
import { SCOPES } from "../convex/lib/auth.js";
import { fingerprint } from "../fingerprint.mjs";
import { createRpcClient, DEFAULT_LOCAL_CONFIG, MIRROR_DIR, REPO_ROOT, sha256Hex, type RpcClient } from "./client";
import {
  compareDump,
  cut,
  dumpRows,
  elapsed,
  exportEdition,
  integer,
  materialise,
  materialiseGraph,
  nameOf,
  planAssembled,
  planPool,
  planShadowBound,
  promote,
  publish,
  readEdition,
  recordDiff,
  render,
  resultKey,
  review,
  stage,
  status,
  writeVerified,
  type Edition,
  type EditionSummary,
  type LiveHead,
  type Plan,
  type Row,
  type Tip,
} from "./evidence";
import { contentResultKeys } from "./result-key";

const HELP = `Usage: bun run evidence-cli.ts [--config FILE] [--as stage|promote|export|admin] [--allow-remote] COMMAND
  enable-local                         Verify a token from stdin and save locally
  tokens                               Save scoped tokens and print only their hashes
  plan-pool FILE | plan-assembled TSV.gz | plan-shadow DUMP.tsv.gz
                                       --changeset KEY --out FILE
                                       plan-shadow is whole-kind: it needs --full-snapshot (the dump is the whole corpus,
                                       or it would retire every paper it leaves out) and refuses legacy @N paper keys
                                       unless --historical-restore (restoring an old edition, never a forward import)
  plan-raw --out DIR                   Plan a first copy of each raw result file. The plans are a chain: each names the
                                       sequence the one before it leaves, so promote them in file-name order
  stage FILE [--rows N]                Open, stage and seal a changeset. A plan must name the sequence it was read at
                                       (plan-pool, plan-assembled and plan-shadow do); a plan without one is refused, and so
                                       is one the store has moved past since it was read
  diff KEY [--stat] [--limit N] [--full] [--json]
  promote KEY [--chunk N]
  cut --out DIR [--publish]            Record only after two identical exports
  publish SEQ [--rollback]             Rollback requires admin
  materialise DIR --out FILE           Write paper results (.json or .json.gz)
  materialise-graph DIR --out FILE     Write the graph in registry order
  compare DIR TSV.gz | compare-dump DIR DUMP.tsv.gz
  status | bench FILE... | normal-form TSV.gz
  phase0 --assembled TSV.gz --out DIR [--expect-sha256 HEX]
  phase3 --dump DUMP.tsv.gz --out DIR [--keep]
Phase runs write test revisions to an empty disposable local deployment.
Only loopback deployments are accepted by default.`;

export const DEFAULT_EVIDENCE_CONFIG = join(MIRROR_DIR, ".convex/onco-evidence.json");
export type Config = { site: string; token?: string; tokens?: Record<string, string> };
export const head = () => execFileSync("git", ["rev-parse", "HEAD"], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
export function required(value: string | undefined, label: string) {
  if (!value) throw Error("Missing " + label);
  return value;
}
export function config(path?: string): Config {
  const file = path ?? (existsSync(DEFAULT_EVIDENCE_CONFIG) ? DEFAULT_EVIDENCE_CONFIG : DEFAULT_LOCAL_CONFIG);
  if (path) return JSON.parse(readFileSync(file, "utf8"));
  const saved: Config = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { site: "" };
  return {
    ...saved,
    site: process.env.ONCO_EVIDENCE_SITE || process.env.ONCO_MIRROR_SITE || saved.site,
    token: process.env.ONCO_EVIDENCE_TOKEN || process.env.ONCO_MIRROR_TOKEN || saved.token,
  };
}
export function evidenceClient(saved: Config, scope?: string, allowRemote = false) {
  if (scope !== undefined && !SCOPES.includes(scope)) throw Error("Invalid --as scope");
  const token = scope ? saved.tokens?.[scope] : saved.token;
  if (!token || !/^\S{32,}$/.test(token))
    throw Error(scope ? "No saved token for " + scope : "Set a private evidence token or pass --config FILE");
  const url = new URL(required(saved.site, "deployment site"));
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    throw Error("Invalid deployment site");
  const send = createRpcClient(url.origin, token, "/evidence", { allowRemote });
  const client = Object.assign(
    (op: string, args?: Record<string, unknown>) => {
      client.calls++;
      return send(op, args, 125000);
    },
    { site: send.site, endpoint: send.endpoint, calls: 0 },
  ) as RpcClient & { calls: number };
  return client;
}
function save(file: string, values: Config) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const temp = file + "." + randomBytes(8).toString("hex");
  try {
    writeFileSync(temp, canonical(values), { mode: 0o600, flag: "wx" });
    chmodSync(temp, 0o600);
    renameSync(temp, file);
  } finally {
    rmSync(temp, { force: true });
  }
}
/**
 * `plan-pool` adds results to a paper without rewriting the paper's entity row, which records the field order of every result
 * attached to it. A result added this way has no place in that order, so the whole edition stops reconstructing (`Stale edition
 * field order`) until an edition-aware writer rewrites the owner. Results are added through a pool bundle (`pool-promote.ts`),
 * which rewrites the owner with them. A plan with additions is refused; a value-only correction of an existing result is not.
 */
export function refuseAdditions(rows: readonly Row[]) {
  const added = rows.filter(r => r.expectedHeadRev == null);
  if (!added.length) return;
  throw Error(
    `Refusing plan-pool: ${added.length} row(s) would add a result to a paper (first: ${added[0].key}). A result added here has no place in its paper's ` +
      `recorded field order, so the whole edition would stop reconstructing (Stale edition field order) until an edition-aware writer rewrites ` +
      `the owner. Add results through a pool bundle (npx tsx packages/convex-mirror/src/pool-promote.ts --bundle FILE --apply). ` +
      `Nothing was staged or promoted.`,
  );
}
export function poolRows(file: string, raw = false): Row[] {
  const pool: Record<string, { id?: string }[]> = JSON.parse(readFileSync(file, "utf8"));
  return Object.entries(pool).flatMap(([group, results]) => {
    // Unnamed results are keyed by content, not position (result-key.ts). Raw custody rows keep their position.
    const keys = raw ? [] : contentResultKeys(group, results as Record<string, unknown>[]);
    return results.map((result, ordinal): Row => {
      const id = result?.id;
      return {
        kind: raw ? "raw-result" : "paper-result",
        key: raw ? `${basename(file)}#${group}#${ordinal}` : keys[ordinal],
        op: "put",
        group,
        ordinal,
        json: JSON.stringify(result),
        ...(id && { graphId: id }),
        ...(raw && { expectedHeadRev: null }),
      };
    });
  });
}
const dataDir = join(REPO_ROOT, "src/data");
const poolFile = join(dataDir, "paper-results-fulltext-pool373-w52-2026-12.json");
const resultFiles = () =>
  readdirSync(dataDir)
    .filter((name) => /paper-results.*\.json$/.test(name))
    .sort()
    .map((name) => join(dataDir, name));
// A chain: the first plan is read at `firstSeq` and each one after it names the sequence the one before leaves. They are
// promoted in order, and a plan that finds the store anywhere else conflicts instead of landing.
export function* rawPlans(schemaGitSha: string, firstSeq: number, files = resultFiles()): Generator<Plan> {
  let seq = firstSeq;
  for (const file of files)
    yield {
      expectedSeq: seq++,
      key:
        "cs-raw-" +
        basename(file, ".json")
          .toLowerCase()
          .replace(/[^a-z0-9.-]/g, "-")
          .slice(0, 80),
      author: "phase-0",
      schemaGitSha,
      rows: poolRows(file, true),
    };
}
export function assembled(file: string, allowIndexOnly = false): Row[] {
  const rows = gunzipSync(readFileSync(file))
    .toString()
    .trimEnd()
    .split("\n")
    .map((line) => {
      const [group, index, id, rev, ordered, json] = line.split("\t");
      const ordinal = integer(index);
      const indexOnly = allowIndexOnly && ordered === "-";
      if (!indexOnly && (sha256Hex(json) !== ordered || sha256Hex(canonical(JSON.parse(json))) !== rev))
        throw Error("Assembled revision mismatch: " + group + "#" + index);
      return { group, ordinal, id, rev, json, indexOnly };
    });
  // Keys come from the bodies of a whole paper, in paper order: an unnamed result is keyed by its content, never by its
  // position (result-key.ts). A position key written here would sit beside the content-keyed head the Explorer sync
  // and the edition cutover write, and promote as a duplicate ordinal.
  const byGroup = new Map<string, typeof rows>();
  for (const row of rows) (byGroup.get(row.group) ?? byGroup.set(row.group, []).get(row.group)!).push(row);
  const keys = new Map<(typeof rows)[number], string>();
  for (const [group, list] of byGroup) {
    const ordered = [...list].sort((a, b) => a.ordinal - b.ordinal);
    ordered.forEach((row, place) => {
      if (row.ordinal !== place) throw Error("Assembled ordinals are not contiguous: " + group + "#" + row.ordinal);
    });
    if (ordered.some((row) => row.indexOnly)) {
      // An index-only line has no body to key from. It is read for its revision, never written.
      ordered.forEach((row) => keys.set(row, resultKey(group, row.ordinal, row.id)));
      continue;
    }
    const bodies = ordered.map((row) => JSON.parse(row.json) as Record<string, unknown>);
    ordered.forEach((row, place) => {
      const named = typeof bodies[place].id === "string" && bodies[place].id ? (bodies[place].id as string) : "";
      if ((row.id || "") !== named) throw Error("Assembled id differs from its body: " + group + "#" + row.ordinal);
    });
    contentResultKeys(group, bodies).forEach((key, place) => keys.set(ordered[place], key));
  }
  return rows.map(
    (row): Row => ({
      kind: "paper-result",
      key: keys.get(row)!,
      ordinal: row.ordinal,
      group: row.group,
      op: "put",
      json: row.json,
      rev: row.rev,
      ...(row.id && { graphId: row.id }),
    }),
  );
}
export function compare(edition: Edition, file: string) {
  const tuple = (r: Row) => [r.group, r.ordinal, r.rev];
  const a = assembled(file, true).map(tuple),
    b = edition.rows.filter((r) => r.kind === "paper-result").map(tuple);
  const first = [];
  let differing = Math.abs(a.length - b.length);
  for (let i = 0; i < Math.min(a.length, b.length); i++)
    if (a[i].some((v, k) => v !== b[i][k])) {
      differing++;
      if (first.length < 5) first.push({ assembled: a[i], edition: b[i] });
    }
  return { assembledRows: a.length, editionRows: b.length, differing, first, match: !differing };
}
async function bench(client: RpcClient, paths: string[], sizes: number[]) {
  const all = paths.flatMap((p) => poolRows(p).map((r) => r.json!));
  const results = [];
  for (const size of sizes) {
    const rows = all.slice(0, size),
      bytes = rows.reduce((s, r) => s + Buffer.byteLength(r), 0);
    const start = performance.now();
    try {
      const result = await client<object>("validate", { rows });
      results.push({ ...result, bytes, wallMs: Math.round((performance.now() - start) * 10) / 10 });
    } catch (error) {
      results.push({ rows: rows.length, bytes, refused: String(error).slice(0, 300) });
      break;
    }
    if (size >= all.length) break;
  }
  return results;
}
async function normalForm(client: RpcClient, file: string) {
  const rows = assembled(file);
  const totals = { rows: rows.length, failed: 0, reshaped: [] as string[], changed: [] as string[] };
  for (let i = 0; i < rows.length; i += 4000) {
    const batch = rows.slice(i, i + 4000);
    const result = await client<{ failed: number; reshaped: number[]; changed: number[] }>("validate", {
      rows: batch.map((r) => r.json),
    });
    totals.failed += result.failed;
    for (const key of ["reshaped", "changed"] as const)
      totals[key].push(...result[key].map((j) => batch[j].group + "#" + batch[j].ordinal));
  }
  return totals;
}

const str = { type: "string" } as const,
  flag = { type: "boolean" } as const;
export async function main(args: string[]) {
  const {
    values: v,
    positionals: [action, ...paths],
  } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      help: { ...flag, short: "h" },
      config: str,
      as: str,
      "allow-remote": flag,
      "full-snapshot": flag,
      "historical-restore": flag,
      changeset: str,
      out: str,
      chunk: str,
      rows: str,
      publish: flag,
      rollback: flag,
      stat: flag,
      limit: str,
      json: flag,
      full: flag,
      dump: str,
      assembled: str,
      "expect-sha256": str,
      keep: flag,
    },
  });
  if (v.help || !action) {
    console.log(HELP);
    return v.help ? 0 : 1;
  }
  const show = (result: unknown, ok = true) => {
    console.log(JSON.stringify(result));
    return ok ? 0 : 1;
  };
  const out = () => required(v.out, "--out");
  const input = () => required(paths[0], "file or key");
  if (action === "materialise" || action === "materialise-graph")
    return show((action === "materialise" ? materialise : materialiseGraph)(readEdition(input()), out()));
  if (action === "compare" || action === "compare-dump") {
    const edition = readEdition(input()),
      path = required(paths[1], "comparison file");
    const result = action === "compare" ? compare(edition, path) : compareDump(edition, dumpRows(path));
    return show(result, result.match);
  }
  const file = v.config ?? DEFAULT_EVIDENCE_CONFIG;
  if (action === "tokens" || action === "enable-local") {
    const site = process.env.ONCO_EVIDENCE_SITE || (existsSync(file) ? config(file).site : config().site);
    if (action === "enable-local") {
      const token = (await Bun.stdin.text()).trim();
      await evidenceClient({ site, token }, undefined, v["allow-remote"])("tip");
      save(file, { site, token });
      return 0;
    }
    const tokens = Object.fromEntries(SCOPES.map((s) => [s, randomBytes(32).toString("hex")]));
    const values = { site, token: tokens.admin, tokens };
    evidenceClient(values, undefined, v["allow-remote"]);
    save(file, values);
    return show(Object.fromEntries(SCOPES.map((s) => [s, sha256Hex(tokens[s])])));
  }
  const saved = config(v.config);
  const client = evidenceClient(saved, v.as, v["allow-remote"]);
  switch (action) {
    case "status":
      return show({ ...(await client<Tip>("tip")), published: await client("published") });
    case "plan-raw": {
      // The plans name the sequence they follow, so they are made against a store that is at rest.
      const start = await client<Tip>("tip");
      if (start.inFlight) throw Error(`Refusing the plans: promotion ${start.inFlight} is in flight. Nothing was written.`);
      const plans = [...rawPlans(head(), start.seq)];
      mkdirSync(out(), { recursive: true });
      let rows = 0;
      for (const plan of plans) {
        writeVerified(join(out(), plan.key + ".json"), canonical(plan));
        rows += plan.rows.length;
      }
      return show({ rows, files: plans.length, firstSequence: start.seq });
    }
    case "plan-pool":
    case "plan-assembled":
    case "plan-shadow": {
      const key = required(v.changeset, "--changeset"),
        schemaGitSha = head();
      const shadow = action === "plan-shadow" ? dumpRows(input()) : null;
      // Every plan is read from a store at rest and names the sequence it was read at. Promotion lands it only while the
      // store is still there, so a retried or stale plan conflicts instead of landing over another writer.
      const planned = shadow
        ? await planShadowBound(client, shadow.kinds, shadow.rows, undefined, {
            fullSnapshot: v["full-snapshot"],
            historicalKeys: v["historical-restore"],
          })
        : action === "plan-assembled"
          ? await planAssembled(client, assembled(input()))
          : await planPool(client, poolRows(input()));
      if (action === "plan-pool" && "rows" in planned) refuseAdditions(planned.rows as Row[]);
      const rows = "dirty" in planned ? planned.dirty : planned.rows;
      const counts = "counts" in planned ? planned.counts : undefined;
      writeVerified(
        out(),
        canonical({ key, author: shadow ? "shadow" : "phase-0", schemaGitSha, expectedSeq: planned.expectedSeq, rows }),
      );
      return show({ changeset: key, rows: rows.length, kinds: counts, expectedSeq: planned.expectedSeq });
    }
    case "stage":
    case "promote": {
      const start = performance.now();
      const result =
        action === "stage"
          ? await stage(client, JSON.parse(readFileSync(input(), "utf8")), integer(v.rows ?? "100", 1))
          : await promote(client, input(), integer(v.chunk ?? "2000", 1));
      return show({ ...result, seconds: elapsed(start) }, result.ok);
    }
    case "diff": {
      const found = await review(client, input()),
        limit = v.limit === undefined ? undefined : integer(v.limit);
      if (v.json)
        return show({
          changeset: found.receipt,
          records: found.rows
            .slice(0, limit)
            .map((r) => ({ ...r, status: status(r), diff: recordDiff(r, found.bodies, true) })),
        });
      process.stdout.write(render(found, { limit, stat: v.stat, full: v.full }));
      return 0;
    }
    case "cut": {
      const result = await cut(client, out(), v.publish);
      return show(result, result.publication?.ok ?? true);
    }
    case "publish": {
      const result = await publish(client, integer(input()), v.rollback);
      return show(result, result.ok);
    }
    case "bench":
      for (const result of await bench(client, paths, [9, 100, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000])) show(result);
      return 0;
    case "normal-form":
      return show(await normalForm(client, input()));
    case "phase0":
    case "phase3":
      await measure(
        evidenceClient(saved, v.as),
        saved,
        resolve(out()),
        action === "phase0"
          ? { assembled: required(v.assembled, "--assembled"), expected: v["expect-sha256"] }
          : { dump: required(v.dump, "--dump"), keep: v.keep },
      );
      return 0;
    default:
      throw Error(HELP);
  }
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

// Disposable deployment measurements. Persist each completed step for interrupted runs.
async function timed<T>(run: () => T | Promise<T>): Promise<[T, number]> {
  const start = performance.now(),
    result = await run();
  return [result, elapsed(start)];
}
function storage(out: string, calls: number) {
  const archive = join(out, "convex-export.zip");
  const start = performance.now();
  execFileSync("./node_modules/.bin/convex", ["export", "--path", archive], {
    cwd: MIRROR_DIR,
    env: { ...process.env, CONVEX_AGENT_MODE: "anonymous" },
  });
  const exportSeconds = elapsed(start),
    exportZipBytes = statSync(archive).size;
  const tables: Record<string, { documents: number; bytes: number }> = {};
  for (const file of execFileSync("unzip", ["-Z1", archive], { encoding: "utf8" })
    .split("\n")
    .filter((f) => f.endsWith("/documents.jsonl"))) {
    const data = execFileSync("unzip", ["-p", archive, file], { maxBuffer: 1024 ** 3 });
    let documents = 0;
    for (const b of data) if (b === 10) documents++;
    tables[file.split("/")[0]] = { documents, bytes: data.length };
  }
  rmSync(archive);
  const database = join(MIRROR_DIR, ".convex/local/default/convex_local_backend.sqlite3");
  return {
    tables,
    documents: Object.values(tables).reduce((s, t) => s + t.documents, 0),
    jsonBytes: Object.values(tables).reduce((s, t) => s + t.bytes, 0),
    exportZipBytes,
    exportSeconds,
    sqliteBytes: existsSync(database) ? statSync(database).size : null,
    calls,
  };
}
type Step = <T>(name: string, run: () => T | Promise<T>) => Promise<T>;
/** The sequence a drill's own steps have left, and the proof that nothing else has written. */
export type DrillGuard = ReturnType<typeof drillGuard>;
export function drillGuard(start: number) {
  let seq = start;
  return {
    get seq() {
      return seq;
    },
    /** A plan read at `planned` is this drill's own, or it is refused. */
    at(planned: number) {
      if (planned !== seq)
        throw Error(
          `Refusing the drill step: the deployment is at sequence ${planned}, not ${seq} where this drill left it, so a write arrived ` +
            `from elsewhere. Nothing more was written.`,
        );
      return planned;
    },
    /** Takes what this drill's own promotion produced. A repeated promotion reports an older sequence and never lowers it. */
    landed<T extends { seq?: number }>(result: T) {
      if (result.seq !== undefined) seq = Math.max(seq, result.seq);
      return result;
    },
  };
}
async function measure(
  client: ReturnType<typeof evidenceClient>,
  saved: Config,
  out: string,
  opts: { assembled: string; expected?: string } | { dump: string; keep?: boolean },
) {
  const tip = await client<Tip>("tip");
  if (tip.seq || tip.inFlight || (await client<string[]>("kinds")).length) throw Error("The deployment is not empty");
  const schema = head();
  // The drill owns an empty deployment. Each step plans at the sequence the last one left, and a write that arrives from
  // anywhere else moves the sequence, so the step is refused instead of landing beside it.
  const guard = drillGuard(tip.seq);
  mkdirSync(out, { recursive: true });
  const results: Record<string, unknown> = { commit: schema };
  const step: Step = async (name, run) => {
    console.log(name);
    const result = await run();
    results[name] = result;
    writeVerified(join(out, "results.json"), JSON.stringify(results, null, 1));
    return result;
  };
  if ("assembled" in opts) await phase0(client, schema, out, step, opts.assembled, guard, opts.expected);
  else await phase3(client, schema, out, step, opts.dump, saved, guard);
  await step("storage", () => storage(out, client.calls));
  if ("dump" in opts && !opts.keep)
    for (const name of ["edition-1", "edition-2", "edition-3"])
      for (const copy of ["a", "b"]) {
        const dir = join(out, name, copy);
        for (const entry of readEdition(dir).manifest.files) rmSync(join(dir, entry.name));
      }
}
async function measuredStage(client: RpcClient, plan: Plan) {
  const result = await stage(client, plan, 500, 1024 * 1024);
  if (!result.ok) throw Error("Stage refused: " + JSON.stringify(result.refused.slice(0, 3)));
  return result;
}
async function phase0(client: RpcClient, schemaGitSha: string, out: string, step: Step, file: string, guard: DrillGuard, expected?: string) {
  const largest = resultFiles()
    .sort((a, b) => statSync(b).size - statSync(a).size)
    .slice(0, 12);
  await step("validation", async () => ({
    pool: await bench(client, [poolFile], [9]),
    scale: await bench(client, largest, [100, 500, 1000, 2000, 4000, 8000, 16000]),
  }));
  await step("pool", async () => {
    const planned = await planPool(client, poolRows(poolFile));
    const plan = {
      key: "cs-pool373",
      rows: planned.rows,
      schemaGitSha,
      author: "phase-0",
      expectedSeq: guard.at(planned.expectedSeq),
    };
    writeVerified(join(out, plan.key + ".json"), canonical(plan));
    return {
      rows: plan.rows.length,
      stage: await stage(client, plan),
      retriedStage: await stage(client, plan),
      promote: guard.landed(await promote(client, plan.key)),
      retriedPromote: guard.landed(await promote(client, plan.key)),
      tip: await client("tip"),
    };
  });
  await step("assembledImport", async () => {
    const [{ dirty: rows, unchanged, expectedSeq }, planSeconds] = await timed(() => planAssembled(client, assembled(file)));
    const plan = { key: "cs-import-assembled-" + schemaGitSha.slice(0, 12), rows, schemaGitSha, author: "phase-0", expectedSeq: guard.at(expectedSeq) };
    const [staged, stageSeconds] = await timed(() => measuredStage(client, plan));
    const [retriedStage, retrySeconds] = await timed(() => measuredStage(client, plan));
    const [landed, promoteSeconds] = await timed(async () => guard.landed(await promote(client, plan.key)));
    return {
      rows: rows.length,
      alreadyAtHead: unchanged,
      planSeconds,
      stage: staged,
      stageSeconds,
      retriedStage,
      retrySeconds,
      promote: landed,
      promoteSeconds,
      tip: await client("tip"),
    };
  });
  await step("edition", () => cut(client, join(out, "edition-results"), true));
  await step("parity", () => {
    const edition = readEdition(join(out, "edition-results/a")),
      output = join(out, "paper-results.materialised.json.gz");
    const written = materialise(edition, output);
    return {
      rows: compare(edition, file),
      materialised: written,
      expectedSha256: expected ?? null,
      sameFileAsModalRebuilt: written.sha256 === expected,
      fingerprintOfFileAsParsed: fingerprint(JSON.parse(gunzipSync(readFileSync(output)).toString())),
    };
  });
  await step("rawImport", async () => {
    // A chain: each file is read at the sequence the one before it leaves, so they are staged and promoted one after the
    // other (staging them together would stage plans for a sequence the store has not reached).
    const start = guard.at((await client<Tip>("tip")).seq);
    const plans = [...rawPlans(schemaGitSha, start)];
    const staged: Awaited<ReturnType<typeof measuredStage>>[] = [];
    const landed: Awaited<ReturnType<typeof promote>>[] = [];
    let stageSeconds = 0,
      promoteSeconds = 0;
    for (const plan of plans) {
      const [one, staging] = await timed(() => measuredStage(client, plan));
      const [done, promoting] = await timed(async () => guard.landed(await promote(client, plan.key, 4000)));
      staged.push(one);
      landed.push(done);
      stageSeconds += staging;
      promoteSeconds += promoting;
    }
    return {
      files: plans.length,
      rows: plans.reduce((s, p) => s + p.rows.length, 0),
      largestFile: Math.max(...plans.map((p) => p.rows.length)),
      inserted: staged.reduce((s, r) => s + r.inserted, 0),
      bodies: staged.reduce((s, r) => s + r.bodies, 0),
      failingTheSchema: staged.reduce((s, r) => s + r.reported, 0),
      stageSeconds: Math.round(stageSeconds * 100) / 100,
      promoteSeconds: Math.round(promoteSeconds * 100) / 100,
      promoteCalls: landed.reduce((s, r) => s + r.calls, 0),
      promoted: landed.filter((r) => r.ok).length,
      written: landed.reduce((s, r) => s + (r.written ?? 0), 0),
      tip: await client("tip"),
    };
  });
  await step("editionWithRaw", () => cut(client, join(out, "edition-all"), true));
  await step("interference", async () => {
    const row = poolRows(poolFile)[0],
      { kind, key } = row;
    const heads = async () => (await client<LiveHead[]>("heads", { kind, keys: [key] }))[0];
    const base = await heads(),
      seq = guard.at((await client<Tip>("tip")).seq);
    const before = (await client<EditionSummary>("edition", { seq })).manifestSha256;
    async function revision(name: string) {
      const body = JSON.parse(row.json!);
      body.population += ` [phase 0 test revision ${name}]`;
      // Both are read at the same sequence. The second is meant to find the store moved by the first and conflict: now on
      // the sequence it names, which is what a stale plan meets, as well as on the head it expected.
      const plan = {
        key: "cs-pool373-test-revision-" + name,
        author: "phase-0",
        schemaGitSha,
        expectedSeq: seq,
        rows: [{ ...row, ordinal: base.ordinal, expectedHeadRev: base.rev, json: JSON.stringify(body) }],
      };
      await measuredStage(client, plan);
      return plan.key;
    }
    const a = await revision("a"),
      b = await revision("b");
    let firstRevision, laterManifest;
    const during = await exportEdition(client, seq, join(out, "edition-during"), async () => {
      firstRevision = guard.landed(await promote(client, a));
      laterManifest = (await cut(client, join(out, "edition-after-revision"), true)).manifestSha256;
    });
    const secondRevision = guard.landed(await promote(client, b));
    return {
      history: await client("history", { kind, key }),
      sequence: seq,
      manifestBefore: before,
      manifestExportedWhilePublicationMoved: during.manifestSha256,
      same: before === during.manifestSha256,
      publishedNow: (await client<EditionSummary>("published")).seq,
      laterManifest,
      firstRevision,
      secondRevision,
      headAfter: await heads(),
      base,
    };
  });
}
async function phase3(client: RpcClient, schemaGitSha: string, out: string, step: Step, file: string, saved: Config, guard: DrillGuard) {
  const sync = async (n: number, path = file) => {
    const key = `cs-shadow-${n}-${schemaGitSha.slice(0, 12)}`;
    const [dump, readSeconds] = await timed(() => dumpRows(path));
    // A phase run restores a whole dump into an empty disposable deployment: it is a full snapshot, and may be historical.
    const [{ dirty, counts, expectedSeq }, planSeconds] = await timed(() =>
      planShadowBound(client, dump.kinds, dump.rows, undefined, { fullSnapshot: true, historicalKeys: true }),
    );
    const plan = { key, rows: dirty, author: "shadow", schemaGitSha, expectedSeq: guard.at(expectedSeq) };
    const [staged, stageSeconds] = await timed(() => measuredStage(client, plan));
    const [landed, promoteSeconds] = dirty.length ? await timed(async () => guard.landed(await promote(client, key))) : [null, 0];
    const puts = dirty.filter((r) => r.op === "put").length;
    return {
      plan,
      result: {
        changeset: key,
        rows: dirty.length,
        puts,
        retirements: dirty.length - puts,
        kinds: counts,
        readSeconds,
        planSeconds,
        stage: staged,
        stageSeconds,
        promote: landed,
        promoteSeconds,
        tip: await client("tip"),
      },
    };
  };
  await step("import", async () => {
    const { plan, result } = await sync(1);
    const [retriedStage, retrySeconds] = await timed(() => measuredStage(client, plan));
    return { ...result, retriedStage, retrySeconds };
  });
  const first = await step("edition", () => cut(client, join(out, "edition-1"), true));
  await step("parity", async () => {
    const edition = readEdition(join(out, "edition-1/a"));
    const [compared, compareSeconds] = await timed(() => compareDump(edition, dumpRows(file)));
    const [files, materialiseSeconds] = await timed(() => ({
      paperResults: materialise(edition, join(out, "paper-results.materialised.json.gz")),
      graph: materialiseGraph(edition, join(out, "graph.materialised.json.gz")),
    }));
    return { compare: compared, compareSeconds, ...files, materialiseSeconds };
  });
  await step("resync", async () => (await sync(2)).result);
  await step("retirement", async () => {
    const { kinds, rows } = dumpRows(file);
    const lost = [rows.find((r) => r.kind === "paper-result" && r.graphId)!, rows.find((r) => r.kind === "claim")!];
    const edited = rows.find((r) => r.kind === "defeater")!;
    const body = JSON.parse(edited.json!);
    body.statement += " [phase 3 test revision]";
    edited.json = JSON.stringify(body);
    edited.rev = (await client<string[]>("revs", { rows: [edited.json] }))[0];
    const path = join(out, "dump-with-two-records-removed.tsv.gz");
    const lines = rows
      .filter((r) => !lost.includes(r))
      .map((r) => [r.kind, r.group, r.ordinal, r.key, r.graphId, r.rev, r.json].join("\t"));
    writeVerified(path, gzipSync("#onco-dump-v1\t" + kinds.join(",") + "\n" + lines.join("\n") + "\n"));
    const { plan, result } = await sync(3, path);
    const [diff, reviewSeconds] = await timed(() => review(client, plan.key));
    writeVerified(join(out, "diff-cs-shadow-3.txt"), render(diff));
    const edition = await cut(client, join(out, "edition-2"), true);
    const held = readEdition(join(out, "edition-2/a"));
    const compared = compareDump(held, dumpRows(path));
    rmSync(path);
    const removed = lost.map(nameOf).sort(),
      history: Record<string, unknown> = {};
    for (const { kind, key } of lost) history[kind + " " + key] = await client("history", { kind, key });
    return {
      removed,
      edited: nameOf(edited),
      sync: result,
      reviewSeconds,
      edition,
      stillInEdition: held.rows
        .map(nameOf)
        .filter((id) => removed.includes(id))
        .sort(),
      compare: compared,
      history,
    };
  });
  await step("restore", async () => {
    const { result } = await sync(4),
      edition = await cut(client, join(out, "edition-3"), true);
    // Against the pointer as it stands: what is under test is that an older edition cannot be published, not that the
    // pointer moved.
    const latePublishOfFirstEdition = await client("publish", {
      seq: first.seq,
      manifestSha256: first.manifestSha256,
      expected: (await client<Tip>("tip")).published,
    });
    return {
      sync: result,
      edition,
      sameContentAsFirstEdition: edition.contentSha256 === first.contentSha256,
      sameManifestAsFirstEdition: edition.manifestSha256 === first.manifestSha256,
      compare: compareDump(readEdition(join(out, "edition-3/a")), dumpRows(file)),
      latePublishOfFirstEdition,
      published: (await client<EditionSummary>("published")).seq,
    };
  });
  await step("scopes", async () => {
    if (!saved.tokens) return { skipped: "the deployment has no scoped tokens" };
    const page = { kind: "claim", seq: (await client<Tip>("tip")).seq, paginationOpts: { numItems: 1, cursor: null } };
    const empty = { changeset: "cs-x", rows: [] };
    const found: Record<string, string | number> = {};
    for (const [scope, op, args] of [
      ["stage", "promote", { changeset: "cs-shadow-1-" + schemaGitSha.slice(0, 12) }],
      ["stage", "page", page],
      ["stage", "bodies", { revs: [] }],
      ["export", "stage", empty],
      ["export", "promote", { changeset: "cs-x" }],
      ["promote", "stage", empty],
      ["promote", "page", page],
    ] as const) {
      const label = scope + " token: " + op;
      try {
        await evidenceClient(saved, scope)(op, args);
        found[label] = "allowed";
      } catch (error) {
        found[label] = String(error).slice(0, 120);
      }
    }
    found["export token: page"] = (await evidenceClient(saved, "export")<{ rows: unknown[] }>("page", page)).rows.length;
    return found;
  });
}
