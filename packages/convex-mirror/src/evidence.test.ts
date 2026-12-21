import { afterEach, beforeEach, expect, test } from "bun:test";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { REPO_ROOT, sha256Hex as sha, type RpcClient } from "./client";
import { compare, evidenceClient, poolRows } from "./evidence-cli";
import {
  batches,
  bodyLines,
  canonicalEditionLine,
  COLLECTIONS,
  compareDump,
  compareEditionRows,
  dumpRows,
  exportEdition,
  focus,
  materialise,
  materialiseGraph,
  planShadow,
  promote,
  publish,
  readEdition,
  render,
  resultKey,
  stage,
  withHeads,
  type LiveHead,
  type ReviewRow,
  type Row,
} from "./evidence";

let dir: string;
const path = (name: string) => join(dir, name);
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "evidence-"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const tricky = JSON.stringify({ key: '"key":', note: 'a\u2028b } ,"rev":', text: "café ≤ 5" });
function row(
  group: string | undefined,
  ordinal: number,
  json: string,
  key = group + "/@" + ordinal,
  kind = "paper-result",
  graphId?: string,
) {
  return { group, ordinal, json, key, kind, graphId, seq: 1, rev: sha(json), bytes: Buffer.byteLength(json) };
}
const fixture = () => [
  row("9", 0, '{"a":1}', undefined, undefined, "x"),
  row("10", 1, tricky),
  row("10", 0, '{"n":1e-7}'),
  row("9", 1, '{"a":1}'),
];
function fake(rows: ReturnType<typeof row>[]) {
  return (async (op: string, args: Record<string, unknown>) => {
    if (op === "kinds") return [...new Set(rows.map((r) => r.kind))].sort();
    if (op === "bodies") return (args.revs as string[]).map((rev) => rows.find((r) => r.rev === rev)!.json);
    if (op === "page" || op === "live") {
      const start = Number((args.paginationOpts as { cursor: string }).cursor);
      const found = rows.filter((r) => r.kind === args.kind);
      return { rows: found.slice(start, start + 2), isDone: start + 2 >= found.length, continueCursor: String(start + 2) };
    }
    throw Error(op);
  }) as RpcClient;
}
test("paginated exports reproduce the Python v1 manifest and content hashes regardless of arrival order", async () => {
  const rows = fixture();
  for (let i = 0; i < 5; i++) {
    rows.push(rows.shift()!);
    const result = await exportEdition(fake(rows), 1, dir);
    expect(result.manifestSha256).toBe("7447f2b7d24ff67c7508dcb29454aea6c1d58a2f5fb91940ef07eac6ac4100cb");
    const edition = readEdition(dir);
    expect(edition.digest).toBe(result.manifestSha256);
    expect(edition.manifest.contentSha256).toBe("3b81cbd35cb028b2729fee7d11d0a0a0c4be6c2a8a2074b95e1f739de5a8eb30");
    expect(edition.rows.map((r) => r.key)).toEqual(["9/@0", "9/@1", "10/@0", "10/@1"]);
  }
});
test("body bytes survive envelope keys, escapes, Unicode and exponents", async () => {
  await exportEdition(fake(fixture()), 1, dir);
  const edition = readEdition(dir);
  expect(edition.rows[3].json).toBe(tricky);
  const result = materialise(edition, path("m.gz"));
  const data = gunzipSync(readFileSync(path("m.gz"))).toString();
  expect(data).toBe('{"9":[{"a":1},{"a":1}],"10":[{"n":1e-7},' + tricky + "]}");
  expect(result.sha256).toBe(sha(data));
});
test("canonical field order, integer ordinal and trailing newline", () => {
  const r = row("9", 6, '{"b":1}', undefined, undefined, "g");
  const line = canonicalEditionLine(r, r.json);
  expect(Object.keys(JSON.parse(line))).toEqual(["body", "graphId", "group", "key", "ordinal", "rev", "seq"]);
  expect(line).toContain('"ordinal":6,');
  expect(line.endsWith("\n")).toBeTrue();
  expect(line).not.toContain(" ");
});
test("numeric group order is total even for leading zeroes and non-ASCII digits", () => {
  const sorted = (groups: string[]) =>
    groups
      .flatMap((g) => [row(g, 1, "{}"), row(g, 0, "{}")])
      .sort(compareEditionRows)
      .map((r) => r.key);
  expect(sorted(["9", "10", "37544479", "100"])).toEqual([
    "9/@0",
    "9/@1",
    "10/@0",
    "10/@1",
    "100/@0",
    "100/@1",
    "37544479/@0",
    "37544479/@1",
  ]);
  expect(sorted(["12", "²", "012"])).toEqual(["012/@0", "012/@1", "12/@0", "12/@1", "²/@0", "²/@1"]);
});
test("bad body, duplicate key, modified file and forged file digest are refused", async () => {
  const bad = fixture();
  bad[0].rev = "0".repeat(64);
  await expect(exportEdition(fake(bad), 1, dir)).rejects.toThrow("SHA-256");
  await expect(exportEdition(fake([...fixture(), fixture()[0]]), 1, dir)).rejects.toThrow("Two live");
  await exportEdition(fake(fixture()), 1, dir);
  const f = path("paper-result.ndjson"),
    m = path("manifest.json");
  const data = readFileSync(f, "utf8").replace('"a":1', '"a":2');
  appendFileSync(f, "\n");
  expect(() => readEdition(dir)).toThrow("manifest");
  writeFileSync(f, data);
  const manifest = JSON.parse(readFileSync(m, "utf8"));
  manifest.files[0].sha256 = sha(data);
  writeFileSync(m, JSON.stringify(manifest));
  expect(() => readEdition(dir)).toThrow("revision");
});
test("compare identifies the first different assembled tuple", async () => {
  await exportEdition(fake(fixture()), 1, dir);
  const edition = readEdition(dir),
    file = path("a.gz");
  const check = () => {
    writeFileSync(file, gzipSync(edition.rows.map((r) => [r.group, r.ordinal, "", r.rev, "-", "{}"].join("\t")).join("\n")));
    return compare(readEdition(dir), file);
  };
  expect(check().match).toBeTrue();
  edition.rows[2].rev = "f".repeat(64);
  expect(check().first[0].assembled).toEqual(["10", 0, "f".repeat(64)]);
});
test("raw custody, pool keys and bounded batches", () => {
  expect(resultKey("123", 4, "os-hr")).toBe("123/os-hr");
  expect(resultKey("123", 4, "")).toBe("123/@4");
  const rows = Array(5).fill({ json: "x".repeat(60) });
  for (const [limit, bytes] of [
    [2, 1000],
    [9, 130],
  ])
    expect([...batches(rows, limit, bytes)].map((b) => b.length)).toEqual([2, 2, 1]);
  const file = path("paper-results-fulltext-pool373-w52-2026-12.json");
  writeFileSync(
    file,
    JSON.stringify({
      "37544479": [
        { id: "37544479-countries-replied", kind: "other", endpoint: "Countries replied" },
        ...Array.from({ length: 8 }, (_, idx) => ({ kind: "other", endpoint: `Row ${idx + 1}` })),
      ],
    }),
  );
  expect(poolRows(file)).toHaveLength(9);
  expect(poolRows(file)[0].key).toBe("37544479/37544479-countries-replied");
  expect(poolRows(file, true)[8].key.endsWith(".json#37544479#8")).toBeTrue();
});
async function pool(held: LiveHead[], input: object, asked: string[] = []) {
  writeFileSync(path("pool"), JSON.stringify(input));
  const client = (async (op: string, args: { keys: string[]; rows: string[]; group: string }) => {
    if (op === "heads") {
      asked.push(...args.keys);
      return args.keys.map((k) => held.find((h) => h.key === k) ?? null);
    }
    if (op === "revs") return args.rows.map(sha);
    if (op === "group") return held.filter((h) => h.group === args.group);
    throw Error(op);
  }) as unknown as RpcClient;
  return withHeads(client, poolRows(path("pool")), true);
}
test("nameless appends use the actual paper tail and named edits keep their position", async () => {
  const asked: string[] = [];
  const rows = await pool(
    [row("7", 0, "{}"), row("7", 2, "{}", "7/g"), row("7", 5, "{}")],
    { 7: [{ a: 1 }, { id: "g", a: 2 }, { a: 3 }], 8: [{ a: 4 }] },
    asked,
  );
  expect(asked).toEqual(["7/g"]);
  expect(rows.map((r) => [r.key, r.ordinal, r.expectedHeadRev, r.expectedTail])).toEqual([
    ["7/@6", 6, null, 5],
    ["7/g", 2, sha("{}"), undefined],
    ["7/@7", 7, null, 5],
    ["8/@0", 0, null, null],
  ]);
  expect(rows.some((r) => "append" in r)).toBeFalse();
});
test("each identical existing body is reused once in order", async () => {
  const rows = await pool(
    [1, 1, 3].map((a, i) => row("7", i, JSON.stringify({ a }))),
    { 7: [1, 1, 1, 3, 9].map((a) => ({ a })) },
  );
  expect(rows.map((r) => [r.key, !!r.expectedHeadRev, r.expectedTail])).toEqual([
    ["7/@0", true, undefined],
    ["7/@1", true, undefined],
    ["7/@3", false, 2],
    ["7/@2", true, undefined],
    ["7/@4", false, 2],
  ]);
});
test("shadow plans puts, moves and retirements while respecting partial group coverage", async () => {
  const live = ["kept", "edited", "moved", "gone", "other"].map((k, i) => row(i === 4 ? "t" : "s", i, String(i), k, "claim"));
  const rows: Row[] = [
    live[0],
    { ...live[1], rev: sha("22") },
    { ...live[2], ordinal: 5 },
    row("s", 6, "6", "new", "claim"),
    live[4],
  ].map((r) => ({ ...r, op: "put" }));
  const client = fake(live),
    result = await planShadow(client, ["claim"], rows);
  expect(result.counts.claim).toEqual({ dump: 5, live: 5, put: 3, retire: 1, unchanged: 2 });
  expect(result.dirty.map((r) => [r.key, r.op, r.expectedHeadRev])).toEqual([
    ["edited", "put", sha("1")],
    ["moved", "put", sha("2")],
    ["new", "put", null],
    ["gone", "retire", sha("3")],
  ]);
  expect(result.dirty[3]).not.toHaveProperty("json");
  expect((await planShadow(client, ["claim"], rows.slice(4), new Set(["t"]))).dirty).toEqual([]);
  await expect(planShadow(client, ["claim"], [...rows, rows[0]])).rejects.toThrow("Duplicate");
  await expect(planShadow(client, ["cohort"], rows)).rejects.toThrow("Undeclared");
});
test("dump comparison checks envelope placement and absence, including empty kinds", async () => {
  const rows = [
    row("s", 1, '{"id":"b"}', "s/b", "claim", "b"),
    row("s", 0, '{"n":1e-7}', "s/a", "claim"),
    row(undefined, 0, '{"collections":["claims"]}', "s", "slice"),
  ];
  await exportEdition(fake(rows), 1, dir);
  const read = () => {
    writeFileSync(
      path("dump"),
      gzipSync(
        "#onco-dump-v1\tclaim,slice,cohort\n" +
          rows.map((r) => [r.kind, r.group, r.ordinal, r.key, r.graphId, r.rev, r.json].join("\t")).join("\n"),
      ),
    );
    return dumpRows(path("dump"));
  };
  expect(read().kinds).toEqual(["claim", "slice", "cohort"]);
  expect(read().rows[2]).not.toHaveProperty("group");
  const check = () => compareDump(readEdition(dir), read());
  expect(check().match).toBeTrue();
  rows[1].ordinal = 7;
  expect(check()).toMatchObject({ match: false, differing: 1, first: ["claim s/a"] });
  rows.shift();
  expect(check().extra).toBe(1);
  rows[0].rev = "0".repeat(64);
  expect(read).toThrow("revision");
});
test("graph materialisation preserves registry and collection order and rejects orphans", async () => {
  expect(COLLECTIONS).toEqual({
    claims: "claim",
    defeaters: "defeater",
    bindings: "binding",
    cohorts: "cohort",
    consumers: "consumer",
    inputs: "model-input",
    decisions: "decision-model",
  });
  const rows = [
    row(undefined, 1, '{"collections":["claims","defeaters"]}', "alpha", "slice"),
    row(undefined, 0, '{"collections":["defeaters","claims"]}', "zeta", "slice"),
    row("alpha", 1, '{"id":"a2"}', undefined, "claim"),
    row("alpha", 0, '{"id":"a1","n":1e-7}', undefined, "claim"),
    row("zeta", 0, '{"id":"z1"}', undefined, "claim"),
    row("zeta", 0, '{"id":"d1"}', undefined, "defeater"),
    row(undefined, 0, '{"trial":"t"}', "t/c", "cohort-protocol"),
  ];
  await exportEdition(fake(rows), 1, dir);
  const graph = () => materialiseGraph(readEdition(dir), path("graph"));
  expect(graph()).toMatchObject({ slices: 2, members: 4, cohortProtocols: 1 });
  expect(readFileSync(path("graph"), "utf8")).toBe(
    '{"cohortProtocols":[{"trial":"t"}],"slices":[["zeta",{"defeaters":[{"id":"d1"}],"claims":[{"id":"z1"}]}],["alpha",{"claims":[{"id":"a1","n":1e-7},{"id":"a2"}],"defeaters":[]}]]}',
  );
  await exportEdition(fake([...rows, row("unlisted", 0, "{}", undefined, "claim")]), 1, dir);
  expect(graph).toThrow("claim unlisted");
});
test("stage omits rev, checks the server, seals by count, and skips empty plans", async () => {
  const sent: unknown[] = [];
  const client = (async (op: string, args: object) => {
    sent.push([op, args]);
    return op === "stage"
      ? { ok: true, revs: [sha("{}")], inserted: 1, existing: 0, bodies: 1, reported: 0, checkMs: 0, cpuMs: 0 }
      : { state: "sealed" };
  }) as RpcClient;
  const r: Row = { kind: "claim", key: "k", op: "put", json: "{}", expectedHeadRev: null, rev: sha("{}") };
  const plan = { key: "cs-x", author: "test", schemaGitSha: "0".repeat(40), rows: [r] };
  expect((await stage(client, plan)).ok).toBeTrue();
  expect(sent[1]).toEqual([
    "stage",
    { changeset: "cs-x", rows: [{ kind: "claim", key: "k", op: "put", json: "{}", expectedHeadRev: null }] },
  ]);
  expect(sent[2]).toEqual(["seal", { changeset: "cs-x", rows: 1 }]);
  r.json = "[]";
  r.rev = sha("[]");
  await expect(stage(client, plan)).rejects.toThrow("the server");
  sent.length = 0;
  r.rev = "other";
  await expect(stage(client, plan)).rejects.toThrow("Plan revision mismatch");
  expect(sent).toEqual([]);
  expect(await stage(client, { ...plan, rows: [] })).toMatchObject({ state: "empty" });
  expect(sent).toEqual([]);
});
test("promote uses cumulative writes and publish uses compare-and-set with explicit rollback", async () => {
  let calls = 0;
  const client = (async (op: string, args: object) => {
    if (op === "promote") {
      expect(args).toEqual({ changeset: "cs", chunk: 1 });
      return { done: ++calls === 2, ok: true, written: calls, ms: 3 - calls };
    }
    if (op === "edition") return { seq: 1, manifestSha256: "a" };
    if (op === "tip") return { published: 2 };
    expect(args).toEqual({ seq: 1, manifestSha256: "a", expected: 2, rollback: true });
    return { ok: true };
  }) as RpcClient;
  expect(await promote(client, "cs", 1)).toMatchObject({ written: 2, calls: 2, slowestMs: 2 });
  expect((await publish(client, 1, true)).ok).toBeTrue();
});
test("receipt and one-line-context diff keep exact numbers, moves, conflicts, limits and stats", () => {
  const old = '{"hr":0.71,"n":1e-7,"population":"All randomised","tags":["a"]}',
    now = old.replace("0.71", "0.68").replace('["a"]', '["a","b"]'),
    added = '{"id":"x"}';
  const before = { rev: sha(old), group: "7", ordinal: 0, changeset: "cs-first", author: "pool", seq: 3 };
  const base: ReviewRow = {
    kind: "paper-result",
    key: "7/a",
    op: "put",
    group: "7",
    ordinal: 0,
    rev: sha(now),
    landedSeq: 9,
    before,
  };
  const rows: ReviewRow[] = [
    base,
    { ...base, key: "7/b", rev: sha(added), before: null },
    { ...base, key: "7/c", op: "retire", rev: undefined, before: { ...before, rev: sha(added) } },
    { ...base, key: "7/d", rev: sha(old), before: { ...before, ordinal: 4 }, ordinal: 5 },
    { ...base, key: "7/e", rev: sha(old), landedSeq: null },
  ];
  const receipt = {
    key: "cs-second",
    author: "reviewer",
    schemaGitSha: "f".repeat(40),
    state: "promoted",
    rows: 5,
    invalid: 0,
    promotedSeq: 9,
    written: 4,
  };
  const found = { receipt, rows, bodies: new Map([old, now, added].map((s) => [sha(s), s])) };
  const text = render(found);
  for (const expected of [
    "state      promoted at sequence 9 (4 of 5 rows written)",
    "rows       5: 1 added, 1 changed, 1 moved, 1 retired, 1 unchanged",
    `change paper-result 7/a  [${sha(old).slice(0, 12)} -> ${sha(now).slice(0, 12)}]  landed at sequence 9`,
    "replaces the revision of cs-first by pool at sequence 3",
    '  - "hr": 0.71,\n  + "hr": 0.68,\n    "n": 1e-7,',
    '  +  "b"',
    "add paper-result 7/b  [nothing -> ",
    '  +{\n  + "id": "x"\n  +}',
    "retire paper-result 7/c",
    "move paper-result 7/d",
    "@ ordinal: 4 -> 5",
  ])
    expect(text).toContain(expected);
  expect(text).not.toContain("7/e");
  expect(text).not.toContain('- "population"');
  expect(bodyLines('{"a":[1.50,{"b":null}],"c":{}}')).toEqual([
    "{",
    ' "a": [',
    "  1.50,",
    "  {",
    '   "b": null',
    "  }",
    " ],",
    ' "c": {}',
    "}",
  ]);
  expect(render(found, { limit: 1 })).toContain("... and 3 more records");
  const stat = render(
    {
      ...found,
      receipt: {
        ...receipt,
        state: "conflicted",
        conflictCount: 1,
        conflicts: [{ kind: "paper-result", key: "7/z", expected: null, actual: null, expectedTail: 4, actualTail: 5 }],
      },
    },
    { stat: true },
  );
  expect(stat).toContain("conflicted (1 conflicts, nothing landed)");
  expect(stat).toContain(
    "conflict   paper-result 7/z: expected nothing, found nothing; expected the group to end at 4, found 5",
  );
  expect(stat).not.toContain("7/a");
});
test("focus shortens only paired long changes", () => {
  const lines = [
    "@@ -1,3 +1,3 @@",
    " {",
    ...["-", "+"].map(
      (sign, i) =>
        sign +
        ' "statement": "' +
        "word ".repeat(80) +
        "ratio " +
        (i ? "0.47" : "0.44") +
        " and a long tail that both share".repeat(5) +
        '",',
    ),
    " }",
  ];
  const cut = focus(lines);
  expect(cut[2]).toMatch(/^- "statement": ….*ratio 0.44 and a long tail.*…$/);
  expect(cut[3]).toContain("ratio 0.47 and a long tail");
  expect(cut[2].length).toBeLessThan(160);
  for (const block of [
    ["- a", "+ b"],
    ["-" + "x".repeat(300), "-" + "y".repeat(300), "+" + "x".repeat(299) + "z"],
  ])
    expect(focus(block)).toEqual(block);
});
test("loopback, token length and explicit scope guardrails", () => {
  const saved = { site: "https://example.convex.site", token: "x".repeat(64) };
  expect(() => evidenceClient(saved)).toThrow("loopback");
  expect(evidenceClient(saved, undefined, true).endpoint).toBe("/evidence");
  expect(() => evidenceClient({ ...saved, token: "short" })).toThrow("token");
  expect(() => evidenceClient(saved, "stage")).toThrow("stage");
});
test("tokens saves private scoped credentials and prints only hashes", () => {
  const file = path("config");
  const result = Bun.spawnSync(
    [process.execPath, "run", join(import.meta.dir, "evidence-cli.ts"), "--config", file, "tokens"],
    { env: { ...process.env, ONCO_EVIDENCE_SITE: "http://127.0.0.1:3211" } },
  );
  expect(result.exitCode).toBe(0);
  expect(statSync(file).mode & 0o777).toBe(0o600);
  const saved = JSON.parse(readFileSync(file, "utf8")),
    hashes = JSON.parse(result.stdout.toString());
  expect(saved.token).toBe(saved.tokens.admin);
  for (const scope of ["stage", "promote", "export", "admin"]) expect(hashes[scope]).toBe(sha(saved.tokens[scope]));
});
