import { afterEach, beforeEach, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { canonical } from "../convex/lib/canonical.js";
import { allowed, needed } from "../convex/lib/auth.js";
import { sha256Hex as sha, type RpcClient } from "./client";
import { nameOf, readEdition, type EditionSummary, type Receipt, type ReviewRow, type Row } from "./evidence";
import { clients, compareEditions, dumpDelta, fingerprints, main, planKey, restore, sync, tally, what } from "./shadow-sync";

// Single-writer deployment with the same wire vocabulary as changesets.js and editions.js.
class Memory {
  heads = new Map<string, ReviewRow & { changeset: string; author: string; seq: number }>();
  bodies = new Map<string, string>();
  plans = new Map<string, Receipt & { staged: Map<string, ReviewRow> }>();
  editions = new Map<number, EditionSummary>();
  seq = 0;
  published: number | null = null;
  asked: string[] = [];
  fail = "";
  corruptReview = false;
  inFlight: string | null = null;
  rpc = Object.assign(async (op: string, args = {}) => this.dispatch(op, args), {
    endpoint: "/evidence",
    site: "memory",
  }) as RpcClient;
  scopes = { stage: this.rpc, promote: this.rpc, export: this.rpc };
  dispatch(op: string, args: Record<string, unknown>) {
    this.asked.push(op);
    if (this.fail === op) {
      this.fail = "";
      throw Error(op + ": HTTP 500 connection dropped");
    }
    const key = (args.changeset ?? args.key) as string;
    const held = this.plans.get(key)!;
    const seq = args.seq as number;
    switch (op) {
      case "tip":
        return { seq: this.seq, published: this.published, inFlight: this.inFlight };
      case "kinds":
        return [...new Set([...this.heads.values()].map((r) => r.kind))].sort();
      case "changeset":
        return held ? { ...held, staged: undefined } : null;
      case "open":
        if (!held) this.plans.set(key, { ...(args as Receipt), state: "open", rows: 0, invalid: 0, staged: new Map() });
        return { state: this.plans.get(key)!.state };
      case "stage": {
        let inserted = 0,
          existing = 0,
          bodies = 0;
        const revs = (args.rows as Row[]).map(({ json, ...r }) => {
          const body = json && canonical(JSON.parse(json));
          const rev = body ? sha(body) : undefined;
          if (held.staged.has(nameOf(r))) {
            existing++;
            return rev ?? null;
          }
          if (held.state !== "open") throw Error("Sealed");
          if (body && rev && !this.bodies.has(rev)) {
            this.bodies.set(rev, body);
            bodies++;
          }
          held.staged.set(nameOf(r), { ...r, rev, bytes: Buffer.byteLength(body ?? ""), before: null, landedSeq: null });
          held.rows++;
          inserted++;
          return rev ?? null;
        });
        return { ok: true, inserted, existing, bodies, reported: 0, revs, checkMs: 0, cpuMs: 0 };
      }
      case "seal":
        expect(held.rows).toBe(args.rows as number);
        if (held.state === "open") held.state = "sealed";
        return { state: held.state };
      case "promote": {
        if (held.state === "promoted")
          return { done: true, ok: true, seq: held.promotedSeq, written: held.written, repeated: true };
        expect(held.state).toBe("sealed");
        for (const [id, r] of held.staged)
          if ((this.heads.get(id)?.rev ?? null) !== r.expectedHeadRev) return { done: true, ok: false, conflictCount: 1 };
        this.seq++;
        this.inFlight = null;
        for (const [id, r] of held.staged) {
          const previous = this.heads.get(id);
          r.before = previous?.rev ? { ...previous, rev: previous.rev } : null;
          r.landedSeq = this.seq;
          this.heads.set(id, { ...r, changeset: key, author: held.author, seq: this.seq });
        }
        Object.assign(held, { promotedSeq: this.seq, state: "promoted", written: held.rows });
        return { ok: true, done: true, seq: this.seq, written: held.rows };
      }
      case "live":
      case "page":
        if (op === "page") expect(seq).toBe(this.seq);
        return { rows: [...this.heads.values()].filter((r) => r.kind === args.kind && r.op === "put"), isDone: true };
      case "review": {
        const rows = [...held.staged.values()];
        if (this.corruptReview) rows[0] = { ...rows[0], key: "other" };
        return { rows, isDone: true };
      }
      case "bodies":
        return (args.revs as string[]).map((rev) => this.bodies.get(rev));
      case "edition":
        return this.editions.get(seq) ?? null;
      case "record":
        expect(this.editions.has(seq)).toBeFalse();
        this.editions.set(seq, args as EditionSummary);
        return { recorded: true };
      case "publish": {
        expect(this.editions.get(seq)?.manifestSha256).toBe(args.manifestSha256 as string);
        const previous = this.published;
        if (args.expected !== previous || seq < (previous ?? 0)) return { ok: false, moved: false };
        this.published = seq;
        return { ok: true, moved: previous !== seq, previous, published: seq };
      }
      case "published":
        return this.editions.get(this.published!) ?? null;
      default:
        throw Error("Unexpected RPC: " + op);
    }
  }
}

function row(group: string, ordinal: number, body: object, id = "", kind = "paper-result") {
  const json = canonical(body);
  return [kind, group, ordinal, group + "/" + (id || "@" + ordinal), id, sha(json), json].join("\t");
}
const first = [
  row("100", 0, { id: "os", n: 1 }, "os"),
  row("100", 1, { n: 2 }),
  row("200", 0, { id: "pfs", n: 3 }, "pfs"),
  row("200", 1, { n: 4 }),
  row("f.json#100#0", 0, { raw: true }, "", "raw-result"),
];
const second = [
  first[0],
  row("100", 1, { n: 22 }),
  first[3].replace("\t1\t", "\t0\t"),
  row("300", 0, { id: "orr", n: 5 }, "orr"),
];
const schema = "5".repeat(40),
  commit = "c".repeat(40);
let root: string, db: Memory, old: string, next: string;
const path = (name: string) => join(root, name);
const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const write = (file: string, obj: object) => writeFileSync(file, JSON.stringify(obj));
function dump(name: string, rows: string[]) {
  const file = path(name + ".tsv.gz");
  writeFileSync(file, gzipSync("#onco-dump-v1\tpaper-result,raw-result\n" + rows.join("\n") + "\n"));
  return file;
}
const run = (input: string, name: string, opts: Partial<Parameters<typeof sync>[2]> = {}, deployment = db) =>
  // The fixtures are legacy-keyed dumps, so they are restores of an old edition unless a test says otherwise.
  sync(deployment.scopes, input, { out: path(name), schema, commit, historicalKeys: true, fullSnapshot: true, ...opts });
const recover = (source: string, name: string, target: Memory) => restore(target.scopes, source, { schema, out: path(name) });
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "shadow-"));
  db = new Memory();
  old = dump("first", first);
  next = dump("second", second);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test("dump stamp and dirty flag are independent of the schema checkout", async () => {
  const file = dump("dump", first);
  write(path("git.json"), { commit, dirty: false, dumpSha256: sha(readFileSync(file)) });
  for (const id of [commit, undefined]) {
    const result = await run(file, "matched", { commit: id });
    expect(result).toMatchObject({ ok: true, commit, schemaGitSha: schema, dump: { commit, dirty: false } });
    expect(result).not.toHaveProperty("commitMismatchOverridden");
  }
});
test("a dump that leaves live papers out needs --full-snapshot; the flag is not implied by `sync`", async () => {
  expect(await run(old, "both")).toMatchObject({ ok: true });
  const seq = db.seq;
  // One canonical-looking paper after a deployment holding two: the omitted paper would be retired and published.
  const partial = dump("partial", [first[0], first[1]]);
  const refused = await run(partial, "partial", { fullSnapshot: false });
  expect(refused.stopped).toMatch(/whole paper-result kind.*no row for 1 live papers \(200\).*--full-snapshot.*Nothing was written/);
  expect(db.seq).toBe(seq);
  // Said out loud, the same dump is a complete corpus: paper 200 is retired and a new edition follows.
  expect(await run(partial, "partial-said", { fullSnapshot: true })).toMatchObject({ ok: true });
  expect(db.seq).toBe(seq + 1);
});
test("a dump with two papers' keys at one position stops before anything is staged", async () => {
  // Two distinct rows at ordinal 0 of one paper: valid keys, an unreadable paper. It used to sync and publish.
  const malformed = dump("malformed", [row("300", 0, { id: "a", n: 1 }, "a"), row("300", 0, { id: "b", n: 2 }, "b")]);
  const seq = db.seq;
  const stopped = (await run(malformed, "malformed")).stopped;
  expect(stopped).toMatch(/do not hold positions 0\.\.n-1 once each \(300\).*Nothing was written/);
  expect(db.seq).toBe(seq);
});
test("wrong commit stops before any RPC unless explicitly overridden", async () => {
  const file = dump("w72-abc.dump", first);
  write(path("w72-abc.git.json"), { commit: "a".repeat(40), dirty: true, dumpSha256: sha(readFileSync(file)) });
  expect((await run(file, "wrong")).stopped).toContain("differs from --commit");
  expect(db.asked).toEqual([]);
  expect(await run(file, "override", { allowCommitMismatch: true })).toMatchObject({
    ok: true,
    commitMismatchOverridden: true,
    commit,
    dump: { commit: "a".repeat(40), dirty: true },
  });
});
test("override cannot bypass hash or malformed stamp and legacy metadata stays unstamped", async () => {
  const git = path("old.json"),
    dumpSha256 = sha(readFileSync(old));
  for (const meta of [
    { dumpSha256: "0".repeat(64) },
    { dumpSha256, dirty: "false", commit },
    { dumpSha256, commit },
    { dumpSha256, commit: "abc", dirty: false },
  ]) {
    write(git, meta);
    expect((await run(old, "wrong", { git, allowCommitMismatch: true })).stopped).toMatch(/another dump|Invalid commit/);
  }
  expect(db.asked).toEqual([]);
  write(git, { dumpSha256 });
  const r = await run(old, "legacy", { git });
  expect(r.ok).toBeTrue();
  expect(r.dump).not.toHaveProperty("commit");
});
test("previous checks the baseline and complete review even when the text diff is skipped", async () => {
  expect((await run(next, "wrong", { previous: old })).deltaCheck?.baselineMatches).toBeFalse();
  expect(db.plans.size).toBe(0);
  await run(old, "one");
  const r = await run(next, "two", { previous: old, diffRows: 0 });
  expect(r.ok).toBeTrue();
  expect(r.changeset?.diff?.skipped).toContain("5 rows");
  expect(r.deltaCheck).toEqual({
    previousSha256: sha(readFileSync(old)),
    deltaRecords: 5,
    reviewRows: 5,
    baselineMatches: true,
    planEqualsDelta: true,
    reviewEqualsDelta: true,
    writtenEqualsDelta: true,
  });
  expect(await run(next, "again", { previous: next })).toMatchObject({
    ok: true,
    deltaCheck: { reviewEqualsDelta: true, reviewRows: 0 },
  });
});
test("right counts but a different reviewed key stop publication", async () => {
  await run(old, "one");
  db.corruptReview = true;
  expect(await run(next, "two", { previous: old })).toMatchObject({ ok: false, deltaCheck: { reviewEqualsDelta: false } });
  expect(db.published).toBe(1);
});
test("receipt, materialised papers, repeat without stage, promotion or record", async () => {
  const r = await run(old, "one");
  expect(r).toEqual(json(path("one/receipt.json")));
  expect(r).toMatchObject({
    ok: true,
    commit,
    dump: { rows: 5, sha256: sha(readFileSync(old)) },
    changeset: {
      rows: 5,
      written: 5,
      seq: 1,
      puts: 5,
      retirements: 0,
      unchanged: 0,
      does: { all: { added: 5, changed: 0, moved: 0, retired: 0 }, "raw-result": { added: 1 } },
    },
    edition: { seq: 1, rows: 5, recorded: true, kinds: { "paper-result": { rows: 4 } } },
    publication: { ok: true, moved: true, previous: null, published: 1 },
    verify: { missing: 0, extra: 0, differing: 0, match: true },
    materialised: { paperResults: { papers: 2, rows: 4 } },
    fingerprints: { run: false, reason: "no git.json" },
  });
  expect(JSON.parse(gunzipSync(readFileSync(path("one/paper-results.materialised.json.gz"))).toString())["100"]).toEqual([
    { id: "os", n: 1 },
    { n: 2 },
  ]);
  expect(existsSync(path("one/edition"))).toBeFalse();
  db.asked = [];
  const again = await run(old, "two");
  expect(again).toMatchObject({
    ok: true,
    changeset: { key: null, rows: 0, written: 0, unchanged: 5 },
    edition: { ...r.edition, recorded: false },
    publication: { moved: false, previous: 1, published: 1 },
    materialised: r.materialised,
  });
  expect(db.asked.filter((op) => ["open", "stage", "seal", "promote", "record"].includes(op))).toEqual([]);
  expect([...db.plans.keys()]).toEqual([r.changeset!.key!]);
});
test("exact add, change, move and retirement delta with readable hashed diff", async () => {
  const firstRun = await run(old, "one");
  const r = await run(next, "two");
  expect(r).toMatchObject({
    ok: true,
    changeset: { written: 5, seq: 2, unchanged: 1, does: { all: { added: 1, changed: 1, moved: 1, retired: 2 } } },
    edition: { rows: 4 },
  });
  expect(Object.fromEntries(dumpDelta(old, next))).toEqual({
    "paper-result 100/@1": "change",
    "paper-result 200/pfs": "retire",
    "paper-result 200/@1": "move",
    "paper-result 300/orr": "add",
    "raw-result f.json#100#0/@0": "retire",
  });
  const diff = r.changeset!.diff!,
    text = readFileSync(path("two/" + diff.file), "utf8");
  expect(diff).toMatchObject({ records: 5, sha256: sha(text) });
  // Golden output from the original two Python syncs, including every hunk and record heading.
  expect(diff.sha256).toBe("e75d0d320a8ea9a2bc0378138781b783159346eb6638670808a48bbe6d08ad8b");
  expect(r.edition!.manifestSha256).toBe("28e5abc4632f7e3d90eacf2f951d9ccfe7c1bd7afcc48a8c640a732041110bc7");
  for (const line of [
    "rows       5: 1 added, 1 changed, 1 moved, 2 retired",
    '  - "n": 2\n  + "n": 22',
    "move paper-result 200/@1",
    "@ ordinal: 1 -> 0",
  ])
    expect(text).toContain(line);
  expect(text).not.toContain("100/os");
  const back = await run(old, "three", { diffRows: 2 });
  expect(back.changeset?.diff?.skipped).toContain("5 rows");
  expect(back.edition?.contentSha256).toBe(firstRun.edition!.contentSha256);
});
for (const step of ["seal", "promote", "record", "publish"])
  test("recovery after failed " + step + " reuses one changeset", async () => {
    db.fail = step;
    expect((await run(old, "died")).stopped).toContain(step);
    const r = await run(old, "finished");
    expect(r).toMatchObject({ ok: true, edition: { rows: 5 } });
    expect([db.plans.size, db.seq, db.published]).toEqual([1, 1, 1]);
    if (["seal", "promote"].includes(step)) expect(r.changeset?.staged).toMatchObject({ inserted: 0, existing: 5 });
  });
test("interrupted promotion is finished before planning", async () => {
  db.fail = "promote";
  await run(old, "fail");
  const resumed = (db.inFlight = [...db.plans.keys()][0]);
  expect(await run(old, "recover")).toMatchObject({ ok: true, changeset: { resumed, written: 0 } });
});
test("plan keys reproduce Python and depend on placement as well as revision", () => {
  const rows: Row[] = [
    { kind: "claim", key: "s/a", op: "put", rev: "1".repeat(64), expectedHeadRev: null, group: "s", ordinal: 0 },
    { kind: "claim", key: "s/b", op: "retire", expectedHeadRev: "2".repeat(64) },
  ];
  expect(planKey("cs-shadow-abc", rows)).toBe("cs-shadow-abc-ee337460c38c");
  expect(planKey("cs-x", structuredClone(rows))).toBe(planKey("cs-x", rows));
  expect(planKey("cs-x", rows)).not.toBe(planKey("cs-x", [{ ...rows[0], ordinal: 1 }, rows[1]]));
  expect([
    ...rows.map(what),
    what({ ...rows[0], expectedHeadRev: rows[0].rev }),
    what({ ...rows[0], expectedHeadRev: "3" }),
  ]).toEqual(["add", "retire", "move", "change"]);
  expect(
    tally(
      new Map([
        ["claim a", "add"],
        ["claim b", "retire"],
        ["cohort c", "add"],
      ]),
    ).all,
  ).toEqual({ added: 2, retired: 1, changed: 0, moved: 0 });
});
test("restore into an empty target preserves records across sequences and can repeat", async () => {
  await run(old, "one");
  const source = await run(next, "two", { keep: true }),
    dir = path("two/edition/a"),
    target = new Memory();
  const r = await recover(dir, "restored", target);
  expect(r).toEqual(json(path("restored/receipt.json")));
  expect(r).toMatchObject({
    ok: true,
    source: { seq: 2, rows: 4, contentSha256: source.edition!.contentSha256 },
    changeset: { written: 4, repeat: false },
    verify: {
      sourceRows: 4,
      restoredRows: 4,
      missing: 0,
      extra: 0,
      differing: 0,
      match: true,
      kinds: { "paper-result": { source: 4, restored: 4, sameBytesButSequence: true } },
    },
    edition: { seq: 1, contentSha256: source.edition!.contentSha256 },
    materialised: { paperResults: { sameAsSource: true, sha256: source.materialised!.paperResults!.sha256 } },
  });
  expect(r.edition!.manifestSha256).not.toBe(source.edition!.manifestSha256);
  expect(target.published).toBe(1);
  expect(await recover(dir, "repeat", target)).toMatchObject({ ok: true, changeset: { written: 0, repeat: true } });
  expect((await run(next, "after", {}, target)).changeset?.written).toBe(0);
  expect(target.seq).toBe(1);
});
test("restore requires --config and refuses nonempty, unrelated or subsequently modified deployments", async () => {
  await expect(main(["restore", "source", "--out", root])).rejects.toThrow("--config");
  await run(old, "one", { keep: true });
  const dir = path("one/edition/a"),
    other = new Memory(),
    target = new Memory();
  await run(next, "other", {}, other);
  other.asked = [];
  expect((await recover(dir, "refused", other)).stopped).toContain("not empty");
  expect(other.asked).toEqual(["tip", "changeset", "kinds"]);
  expect((await recover(dir, "restored", target)).ok).toBeTrue();
  await run(next, "moved", {}, target);
  expect((await recover(dir, "refused-again", target)).stopped).toContain("holds other records");
  expect(target.seq).toBe(2);
});
test("compare editions accounts for missing, extra and differing records", async () => {
  await run(old, "one", { keep: true });
  await run(next, "two", { keep: true }, new Memory());
  const source = readEdition(path("one/edition/a"));
  const found = compareEditions(source, readEdition(path("two/edition/a")));
  expect(found).toMatchObject({
    match: false,
    missing: 2,
    extra: 1,
    differing: 2,
    kinds: { "raw-result": { source: 1, restored: 0, sameBytesButSequence: false } },
  });
  expect(found.first.slice(0, 2)).toEqual(["paper-result 200/pfs", "raw-result f.json#100#0/@0"]);
  expect(source.rows).toHaveLength(5);
  expect(source.digest).toBe(sha(readFileSync(path("one/edition/a/manifest.json"))));
  expect(source.rows[0]).toEqual({
    kind: "paper-result",
    key: "100/os",
    op: "put",
    rev: sha('{"id":"os","n":1}'),
    json: '{"id":"os","n":1}',
    group: "100",
    ordinal: 0,
    graphId: "os",
  });
});
test("known edition hash mismatch stops before publish and preserves prior export", async () => {
  await run(old, "one", { keep: true });
  db.editions.get(1)!.manifestSha256 = "0".repeat(64);
  db.asked = [];
  expect((await run(old, "one")).stopped).toContain("does not match");
  expect(db.asked).not.toContain("publish");
  expect(readEdition(path("one/edition/a")).rows).toHaveLength(5);
});
test("rebuilt results must name this edition's inputs and match git's eight lines", () => {
  const git = path("git"),
    rebuilt = path("rebuilt");
  const files = {
    graph: { file: "g", sha256: "g", slices: 1, members: 1, cohortProtocols: 0, bytes: 1 },
    paperResults: { file: "p", sha256: "p", papers: 2, rows: 2, bytes: 1 },
  };
  const lines = Array.from({ length: 8 }, (_, i) => ({ line: String(i), git: "v", rebuilt: "v", match: true }));
  write(git, { normal: Object.fromEntries(lines.map((l) => [l.line, l.git])) });
  const check = () => fingerprints({ out: root, git, rebuilt, schema }, files);
  write(rebuilt, { lines, inputs: {} });
  expect(check).toThrow("other files");
  const inputs = { graphSha256: "g", paperResultsSha256: "p" };
  write(rebuilt, { lines, inputs });
  expect(check().matched).toBe(8);
  lines[1].rebuilt = "wrong";
  write(rebuilt, { lines, inputs });
  expect(check().matched).toBe(7);
  write(rebuilt, { lines: [], inputs });
  expect(check).toThrow("eight");
});
test("HTTP routing uses the correct bearer scope for each step including review and publication", async () => {
  const tokens = Object.fromEntries(["stage", "promote", "export", "admin"].map((s) => [s, s.repeat(10)]));
  const used = new Map<string, string>();
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const { op, args } = (await request.json()) as { op: string; args: Record<string, unknown> };
      const scope = Object.keys(tokens).find((k) => "Bearer " + tokens[k] === request.headers.get("authorization"));
      if (
        new URL(request.url).pathname !== "/evidence" ||
        !scope ||
        scope === "admin" ||
        !allowed(new Set([scope]), needed(op, args))
      )
        return new Response(null, { status: 403 });
      used.set(op, scope);
      return Response.json(db.dispatch(op, args));
    },
  });
  try {
    const site = server.url.origin;
    const r = await sync(clients({ site, tokens, token: tokens.admin }), old, { out: path("http"), schema, historicalKeys: true, fullSnapshot: true });
    expect(r.ok).toBeTrue();
    expect(r.calls).toBe(db.asked.length);
    for (const [op, scope] of Object.entries({
      live: "stage",
      open: "stage",
      stage: "stage",
      seal: "stage",
      promote: "promote",
      review: "export",
      page: "export",
      bodies: "export",
      record: "export",
      publish: "promote",
    }))
      expect(used.get(op)).toBe(scope);
    expect(() => clients({ site, tokens: { stage: tokens.stage }, token: tokens.admin })).toThrow("promote");
    expect(clients({ site, token: tokens.admin }).export.endpoint).toBe("/evidence");
  } finally {
    server.stop(true);
  }
});

test("phase3b runs both integrations, repeats and the restore drill through explicit HTTP configs", async () => {
  function serve(name: string, memory: Memory) {
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(request) {
        const { op, args } = (await request.json()) as { op: string; args: Record<string, unknown> };
        return Response.json(memory.dispatch(op, args));
      },
    });
    write(path(name), { site: server.url.origin, token: "x".repeat(64) });
    return server;
  }
  const target = new Memory(),
    a = serve("source", db),
    b = serve("target", target);
  try {
    write(path("old.json"), { commit, dirty: false, dumpSha256: sha(readFileSync(old)) });
    write(path("new.json"), { commit: schema, dirty: false, dumpSha256: sha(readFileSync(next)) });
    const args = [
      "phase3b",
      "--config",
      path("source"),
      "--target",
      path("target"),
      "--old",
      old,
      "--old-git",
      path("old.json"),
      "--old-commit",
      commit,
      "--new",
      next,
      "--new-git",
      path("new.json"),
      "--new-commit",
      schema,
      "--out",
      path("drill"),
    ];
    expect(await main(args)).toBe(0);
    const report = json(path("drill/results.json"));
    for (const step of ["syncOld", "syncOldAgain", "syncNew", "syncNewAgain", "restore", "restoreAgain"])
      expect(report[step].ok).toBeTrue();
    expect(report.syncNew.dumpDelta.records).toBe(5);
    expect([db.seq, target.seq]).toEqual([2, 1]);
    expect(report.published.source.contentSha256).toBe(report.published.target.contentSha256);
    expect(existsSync(path("drill/sync-new/edition/a"))).toBeFalse();
  } finally {
    a.stop(true);
    b.stop(true);
  }
});

test("evidence CLI runs a full scoped workflow through the HTTP route", async () => {
  const tokens = Object.fromEntries(["stage", "promote", "export", "admin"].map((scope) => [scope, scope.repeat(10)]));
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const { op, args } = (await request.json()) as { op: string; args: Record<string, unknown> };
      const scope = Object.keys(tokens).find((k) => "Bearer " + tokens[k] === request.headers.get("authorization"));
      if (!scope || !allowed(new Set([scope]), needed(op, args))) return new Response(null, { status: 403 });
      return Response.json(db.dispatch(op, args));
    },
  });
  const file = path("config");
  const cli = async (scope: string, ...args: string[]) => {
    const child = Bun.spawn(
      [process.execPath, "run", join(import.meta.dir, "evidence-cli.ts"), "--config", file, "--as", scope, ...args],
      { stderr: "pipe" },
    );
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    if (code !== 0) throw Error(stderr);
    return JSON.parse(stdout);
  };
  try {
    write(file, { site: server.url.origin, tokens });
    const plan = path("plan"),
      edition = path("edition/a");
    // The fixture dump is a whole, legacy-keyed edition: its keys are refused unless the run says it restores one. The
    // deployment is empty, so there is nothing for a missing --full-snapshot to retire (the unit tests cover that cell).
    await expect(cli("stage", "plan-shadow", old, "--changeset", "cs-test", "--out", plan)).rejects.toThrow(/legacy @N keys/);
    await expect(cli("stage", "plan-shadow", old, "--historical-restore", "--changeset", "cs-test", "--out", plan)).resolves.toBeDefined();
    expect(
      (await cli("stage", "plan-shadow", old, "--full-snapshot", "--historical-restore", "--changeset", "cs-test", "--out", plan)).rows,
    ).toBe(5);
    expect((await cli("stage", "stage", plan, "--rows", "2")).calls).toBe(3);
    await expect(cli("stage", "promote", "cs-test")).rejects.toThrow("403");
    expect((await cli("promote", "promote", "cs-test")).written).toBe(5);
    expect((await cli("export", "diff", "cs-test", "--json", "--limit", "1")).records[0].status).toBe("add");
    expect((await cli("export", "cut", "--out", path("edition"))).recorded).toBeTrue();
    expect((await cli("promote", "publish", "1")).moved).toBeTrue();
    expect((await cli("admin", "status")).published.rows).toBe(5);
    expect((await cli("export", "compare-dump", edition, old)).match).toBeTrue();
    expect((await cli("export", "materialise", edition, "--out", path("paper.json"))).papers).toBe(2);
  } finally {
    server.stop(true);
  }
});
