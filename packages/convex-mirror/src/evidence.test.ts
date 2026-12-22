import { afterEach, beforeEach, expect, test } from "bun:test";
import { openBodies } from "./body-store";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { sha256Hex as sha, type RpcClient } from "./client";
import { assembled, compare, evidenceClient, poolRows } from "./evidence-cli";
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
  cutAndPublishEdition,
  planAssembled,
  planShadow,
  syncEvidenceRows,
  promote,
  publish,
  readEdition,
  render,
  resultKey,
  stage,
  reconcileSkippedEvidence,
  withHeads,
  type LiveHead,
  type ReviewRow,
  type Row,
} from "./evidence";
import { canonical } from "../convex/lib/canonical.js";
import { contentId, contentResultKeys, resultKeyKind } from "./result-key";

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
    if (op === "tip") return { seq: 0, published: null, inFlight: null };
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
  // Unnamed rows are keyed by content: distinct, and not by their position.
  const keys = poolRows(file).map((r) => r.key);
  expect(keys.slice(1).every((k) => /^37544479\/~[0-9a-f]{12}$/.test(k))).toBeTrue();
  expect(new Set(keys).size).toBe(9);
});
async function pool(held: LiveHead[], input: object, asked: string[] = [], calls: string[] = []) {
  writeFileSync(path("pool"), JSON.stringify(input));
  const client = (async (op: string, args: { keys: string[]; rows: string[]; group: string }) => {
    if (op === "heads") {
      asked.push(...args.keys);
      return args.keys.map((k) => held.find((h) => h.key === k) ?? null);
    }
    if (op === "revs") return args.rows.map(sha);
    if (op === "group") return held.filter((h) => h.group === args.group);
    // A stage-scoped author reads no body: `bodies` is refused as the deployment refuses it (403), `identities` is allowed.
    if (op === "bodies") throw Error("403 bodies");
    if (op === "identities") {
      calls.push(op);
      return held
        .filter((h) => h.group === args.group)
        .sort((a, b) => (a.ordinal ?? 0) - (b.ordinal ?? 0))
        .map((h) => ({
          key: h.key,
          rev: h.rev,
          ordinal: h.ordinal,
          contentId: resultKeyKind(h.key) === "named" ? null : contentId(JSON.parse(h.json)),
        }));
    }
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
  // The fixtures carry no identity fields, so every row shares one content id and siblings are numbered. The two legacy
  // heads (`@0`, `@5`) will take the bare key and `.2` when the paper migrates, so the new rows start after them.
  const id = contentId({});
  expect(rows.map((r) => [r.key, r.ordinal, r.expectedHeadRev, r.expectedTail])).toEqual([
    ["7/" + id + ".3", 6, null, 5],
    ["7/g", 2, sha("{}"), undefined],
    ["7/" + id + ".4", 7, null, 5],
    ["8/" + id, 0, null, null],
  ]);
  expect(rows.some((r) => "append" in r)).toBeFalse();
});
test("each identical existing body is reused once in order", async () => {
  const rows = await pool(
    [1, 1, 3].map((a, i) => row("7", i, JSON.stringify({ a }))),
    { 7: [1, 1, 1, 3, 9].map((a) => ({ a })) },
  );
  // Reused bodies keep the key they were written under, whatever its form. New ones get content keys after the three
  // legacy heads' projected keys (bare, `.2`, `.3`), which the next migration will assign.
  const id = contentId({});
  expect(rows.map((r) => [r.key, !!r.expectedHeadRev, r.expectedTail])).toEqual([
    ["7/@0", true, undefined],
    ["7/@1", true, undefined],
    ["7/" + id + ".4", false, 2],
    ["7/@2", true, undefined],
    ["7/" + id + ".5", false, 2],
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
    if (op === "tip") return { seq: 0, published: null, inFlight: null };
    return op === "stage"
      ? { ok: true, revs: [sha("{}")], inserted: 1, existing: 0, bodies: 1, reported: 0, checkMs: 0, cpuMs: 0 }
      : { state: "sealed" };
  }) as RpcClient;
  const r: Row = { kind: "claim", key: "k", op: "put", json: "{}", expectedHeadRev: null, rev: sha("{}") };
  const plan = { key: "cs-x", author: "test", schemaGitSha: "0".repeat(40), expectedSeq: 0, rows: [r] };
  expect((await stage(client, plan)).ok).toBeTrue();
  expect(sent[1]).toEqual(["open", { key: "cs-x", author: "test", schemaGitSha: "0".repeat(40), expectedSeq: 0 }]);
  expect(sent[2]).toEqual([
    "stage",
    { changeset: "cs-x", rows: [{ kind: "claim", key: "k", op: "put", json: "{}", expectedHeadRev: null }] },
  ]);
  expect(sent[3]).toEqual(["seal", { changeset: "cs-x", rows: 1 }]);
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

// An assembled import (plan-assembled, phase0, normalForm) used to key unnamed results by position. Beside a head the
// Explorer sync or the edition cutover wrote under a content key, that proposed a new `<pmid>/@0` with no expected head:
// a duplicate ordinal if promoted.
test("an assembled import keys unnamed results by content and finds the heads that already exist", async () => {
  const bodies = [
    { kind: "relative-effect", endpoint: "OS", population: "ITT", estimate: 0.7 },
    { id: "pfs-hr", kind: "relative-effect", endpoint: "PFS", estimate: 0.5 },
    { kind: "relative-effect", endpoint: "DFS", population: "ITT", estimate: 0.4 },
  ];
  const keys = contentResultKeys("9", bodies);
  const line = (body: Record<string, unknown>, ordinal: number) => {
    const json = JSON.stringify(body);
    return ["9", ordinal, (body.id as string) ?? "", sha(canonical(body)), sha(json), json].join("\t");
  };
  const file = path("assembled.tsv.gz");
  writeFileSync(file, gzipSync(bodies.map(line).join("\n")));
  const rows = assembled(file);
  expect(rows.map((r) => r.key)).toEqual(keys);
  expect(rows.map((r) => resultKeyKind(r.key!))).toEqual(["content", "named", "content"]);
  expect(rows.some((r) => r.key!.includes("/@"))).toBeFalse();
  expect(rows.map((r) => r.ordinal)).toEqual([0, 1, 2]);
  // Heads written under those keys are found, so the plan updates them in place instead of adding a position key.
  const held = rows.map((r, i) => ({ ...row("9", i, r.json!, r.key!), rev: r.rev }));
  const client = (async (op: string, args: { keys: string[] }) => {
    if (op === "heads") return args.keys.map((k) => held.find((h) => h.key === k) ?? null);
    throw Error(op);
  }) as unknown as RpcClient;
  const planned = await withHeads(client, assembled(file));
  expect(planned.map((r) => [r.key, r.expectedHeadRev])).toEqual(held.map((h) => [h.key, h.rev]));
  // A line whose id column disagrees with its body, or a paper with a gap in its ordinals, is refused.
  writeFileSync(file, gzipSync([line(bodies[0], 0), line(bodies[1], 1).replace("\tpfs-hr\t", "\tother\t")].join("\n")));
  expect(() => assembled(file)).toThrow("differs from its body");
  writeFileSync(file, gzipSync([line(bodies[0], 0), line(bodies[2], 2)].join("\n")));
  expect(() => assembled(file)).toThrow("not contiguous");
});

// ---- The head, index and publication state machine -------------------------------------------------------------------
//
// docs/convex/STORAGE.md "Sync and import paths" holds the table; each cell below has one test. State: the published
// edition (pointer and summary), the committed sequence (tip), the local pin, the live heads, the index, and the key
// scheme of each paper (legacy `@N`, content, mixed).
//
// --skip-evidence (writes only the catalogue and index, never the heads):
//   P1 promotion in flight          -> refuse        P5 published summary differs from the pointer -> refuse
//   P2 nothing published            -> refuse        P6 pin seq differs                           -> refuse
//   P3 committed seq ahead          -> refuse        P7 pin manifest hash differs                 -> refuse
//   P4 published pointer ahead      -> refuse        P8 pin content hash differs                  -> refuse
//   P9 tip or publication moves during the head read -> refuse
//   H1 head at the row's key and revision            -> index under that key
//   H2 unchanged legacy head                         -> index under the head's key (alias)
//   H3 head at the row's key, other revision         -> refuse   H5 row with no head -> refuse
//   H4 changed legacy head                           -> refuse   H6 head with no row -> refuse
//   H7 mixed paper: each row matches its own head    -> alias per row
//   H8 identical legacy heads pair in order          -> alias per row
//   H9 a legacy head and a content head both live    -> refuse
const PIN = { seq: 4, manifestSha256: "m".repeat(64), contentSha256: "c".repeat(64) };
const PUBLISHED = { seq: 4, manifestSha256: PIN.manifestSha256, contentSha256: PIN.contentSha256, rows: 3, bytes: 3 };
type Moment = { tip: object; published: object | null };
const AT_REST: Moment = { tip: { seq: 4, published: 4, inFlight: null }, published: PUBLISHED };
function skipClient(heads: { key: string; rev: string; group: string }[], moments: Moment[] = [AT_REST]) {
  const calls: string[] = [];
  let at = 0;
  const client = (async (op: string) => {
    calls.push(op);
    if (op === "tip") return moments[Math.min(at, moments.length - 1)].tip;
    if (op === "published") return moments[Math.min(at++, moments.length - 1)].published;
    if (op === "live") return { rows: heads, isDone: true, continueCursor: "" };
    throw Error("Unexpected " + op);
  }) as unknown as RpcClient;
  return { client, calls };
}
const indexOf = (rows: Record<string, unknown>[]) => {
  const keys = contentResultKeys("9", rows);
  return rows.map((r, i) => ({ kind: "paper-result", key: keys[i], group: "9", rev: sha(canonical(r)) }));
};
const skipRows = [{ kind: "x", endpoint: "OS" }, { kind: "x", endpoint: "PFS" }, { kind: "x", endpoint: "DFS" }];
const skipIndex = indexOf(skipRows);
const legacyHead = (i: number, rev = skipIndex[i].rev) => ({ key: `9/@${i}`, rev, group: "9" });
const contentHead = (i: number, rev = skipIndex[i].rev) => ({ key: skipIndex[i].key, rev, group: "9" });
const allLegacy = () => [legacyHead(0), legacyHead(1), legacyHead(2)];
const skip = (heads: { key: string; rev: string; group: string }[], moments?: Moment[], pin = PIN) =>
  reconcileSkippedEvidence(skipClient(heads, moments).client, skipIndex, pin);
const moment = (tip: object, published: object | null = PUBLISHED): Moment => ({ tip, published });

test("P1-P8: the committed sequence, publication and pin must name one edition before anything is written", async () => {
  const tip = { seq: 4, published: 4, inFlight: null };
  await expect(skip(allLegacy(), [moment({ ...tip, inFlight: "cs-1" })])).rejects.toThrow(/P?.*in flight/); // P1
  await expect(skip(allLegacy(), [moment({ ...tip, published: null }, null)])).rejects.toThrow(/no edition is published/); // P2
  await expect(skip(allLegacy(), [moment({ ...tip, published: null })])).rejects.toThrow(/no edition is published/); // P2, summary only
  // P3: the heads are ahead of the publication (the reviewer's seq=41, published=40).
  await expect(skip(allLegacy(), [moment({ seq: 41, published: 40, inFlight: null }, { ...PUBLISHED, seq: 40 })])).rejects.toThrow(
    /committed sequence 41 is not the published edition 40.*unpublished changes/,
  );
  // P4: a pointer ahead of the committed sequence is just as inconsistent.
  await expect(skip(allLegacy(), [moment({ seq: 4, published: 5, inFlight: null })])).rejects.toThrow(/not the published edition 5/);
  // P5: the summary is another edition than the pointer.
  await expect(skip(allLegacy(), [moment(tip, { ...PUBLISHED, seq: 3 })])).rejects.toThrow(/published summary is edition 3 but the pointer says 4/);
  // P6-P8: the local pin is another edition, or the same edition with other bytes.
  await expect(skip(allLegacy(), undefined, { ...PIN, seq: 3 })).rejects.toThrow(/local pin is edition 3 and the published edition is 4/);
  await expect(skip(allLegacy(), undefined, { ...PIN, manifestSha256: "x".repeat(64) })).rejects.toThrow(/manifest hash differs/);
  await expect(skip(allLegacy(), undefined, { ...PIN, contentSha256: "x".repeat(64) })).rejects.toThrow(/content hash differs/);
  // Every refusal says nothing was written, and none of them read the heads.
  const refused = skipClient(allLegacy(), [moment({ seq: 41, published: 40, inFlight: null }, { ...PUBLISHED, seq: 40 })]);
  await expect(reconcileSkippedEvidence(refused.client, skipIndex, PIN)).rejects.toThrow(/Nothing was written/);
  expect(refused.calls).not.toContain("live");
});

test("P9: a tip or publication that moves while the heads are read is refused", async () => {
  const tip = { seq: 4, published: 4, inFlight: null };
  await expect(skip(allLegacy(), [AT_REST, moment({ ...tip, seq: 5 })])).rejects.toThrow(/moved while its heads were read/);
  await expect(skip(allLegacy(), [AT_REST, moment({ ...tip, inFlight: "cs-2" })])).rejects.toThrow(/moved while its heads were read/);
  // The same sequence republished with other bytes is also a move.
  await expect(skip(allLegacy(), [AT_REST, moment(tip, { ...PUBLISHED, contentSha256: "d".repeat(64) })])).rejects.toThrow(/moved/);
});

test("H1-H2, H7-H8: heads that match the checkout keep their index rows, under the head's own key", async () => {
  // H2 all legacy and unchanged: each row follows its head's key.
  const ok = await skip(allLegacy());
  expect(ok.index.map((r) => r.key)).toEqual(["9/@0", "9/@1", "9/@2"]);
  expect(ok.aliased).toBe(3);
  // H1 all migrated: nothing moves.
  const migrated = await skip([contentHead(0), contentHead(1), contentHead(2)]);
  expect(migrated.index.map((r) => r.key)).toEqual(skipIndex.map((r) => r.key));
  expect(migrated.aliased).toBe(0);
  // H7 mixed paper: each row matches its own head.
  const mixed = await skip([contentHead(0), legacyHead(1), legacyHead(2)]);
  expect(mixed.index.map((r) => r.key)).toEqual([skipIndex[0].key, "9/@1", "9/@2"]);
  // H8 two identical rows pair with two identical legacy heads in order.
  const same = [{ kind: "x", endpoint: "OS" }, { kind: "x", endpoint: "OS" }];
  const sameIndex = indexOf(same);
  const twin = await reconcileSkippedEvidence(
    skipClient([{ key: "9/@0", rev: sameIndex[0].rev, group: "9" }, { key: "9/@1", rev: sameIndex[1].rev, group: "9" }]).client,
    sameIndex,
    PIN,
  );
  expect(twin.index.map((r) => r.key)).toEqual(["9/@0", "9/@1"]);
  // The published edition and tip are reported back, as read.
  expect(ok.tip).toEqual(AT_REST.tip);
  expect(ok.published).toEqual(PUBLISHED);
});

test("H3-H6, H9: heads and checkout that disagree are refused, with the live index untouched", async () => {
  // H3: a head under the row's own key at another revision.
  await expect(skip([contentHead(0, "old"), contentHead(1), contentHead(2)])).rejects.toThrow(/1 checkout rows have no live head.*1 live heads have no checkout row/);
  // H4: the changed legacy head. The old sync wrote an orphan content key and pruned the live `@1` entry.
  await expect(skip([legacyHead(0), legacyHead(1, "old-revision"), legacyHead(2)])).rejects.toThrow(
    /Refusing --skip-evidence.*1 checkout rows have no live head.*1 live heads have no checkout row: 9\/@1.*Nothing was written/,
  );
  // H5: a row with no head.
  await expect(skip([legacyHead(0), legacyHead(1)])).rejects.toThrow(/1 checkout rows have no live head/);
  // H6: a head with no row.
  await expect(skip([...allLegacy(), { key: "9/@7", rev: "r", group: "9" }])).rejects.toThrow(/no checkout row: 9\/@7/);
  // H9: the same document live under a legacy key and a content key (a duplicate ordinal).
  await expect(skip([...allLegacy(), contentHead(0)])).rejects.toThrow(/no checkout row: 9\/@0/);
});

// ---- Assembled imports (plan-assembled, phase0) and unnamed appends ---------------------------------------------------
//
// A.1 empty paper                          -> puts only            A.4 paper not in the file    -> untouched
// A.2 legacy heads, same bodies            -> put content keys, retire every `@N` (conditional on its revision)
// A.3 identity edited after migration      -> put the new key, retire the old one
// A.5 unchanged                            -> nothing              A.6 named row, new revision  -> put on the head it replaces
// A.7 a legacy head the file no longer holds -> retired            A.8 two papers, one touched  -> only that paper moves
// W3 append (withHeads): new unnamed row beside a content-keyed paper (N.1), beside legacy siblings (N.2, covered by the
// pool tests above), an identical existing body (N.3, above) and a named upsert (N.4, above).
const asm = (group: string, ordinal: number, body: Record<string, unknown>, key?: string): Row => {
  const json = canonical(body);
  return { kind: "paper-result", key: key ?? contentResultKeys(group, [body])[0], op: "put", group, ordinal, json, rev: sha(json) };
};
const heldRow = (group: string, ordinal: number, body: Record<string, unknown>, key: string) => row(group, ordinal, canonical(body), key);
const summary = (result: Awaited<ReturnType<typeof planAssembled>>) =>
  result.dirty.map((r) => [r.op, r.key, r.expectedHeadRev === null ? "new" : r.expectedHeadRev ? "cond" : "-"]);
const OS = { kind: "x", endpoint: "OS" };
const PFS = { kind: "x", endpoint: "PFS" };

test("A.1-A.2: an import into an empty paper puts; over legacy heads it migrates, retiring each `@N` conditionally", async () => {
  const rows = [asm("9", 0, OS), asm("9", 1, PFS)];
  const empty = await planAssembled(fake([]), rows);
  expect(empty.expectedSeq).toBe(0); // the sequence the plan was read at, which promotion will insist on
  expect(summary(empty)).toEqual([["put", rows[0].key, "new"], ["put", rows[1].key, "new"]]);
  // Edition 40's shape: the same bodies live under `@N`. The old import wrote 2 puts and no retirements.
  const legacy = [heldRow("9", 0, OS, "9/@0"), heldRow("9", 1, PFS, "9/@1")];
  const migrated = await planAssembled(fake(legacy), rows);
  expect(summary(migrated).sort()).toEqual(
    [["put", rows[0].key, "new"], ["put", rows[1].key, "new"], ["retire", "9/@0", "cond"], ["retire", "9/@1", "cond"]].sort(),
  );
  expect(migrated.dirty.filter((r) => r.op === "retire").map((r) => r.expectedHeadRev)).toEqual(legacy.map((h) => h.rev));
});

test("A.3, A.7: an edited identity retires the key it leaves behind, and a dropped row retires its head", async () => {
  const before = [asm("9", 0, OS), asm("9", 1, PFS)];
  const live = before.map((r, i) => heldRow("9", i, JSON.parse(r.json!), r.key));
  const edited = { ...OS, endpoint: "Overall survival" };
  const changed = await planAssembled(fake(live), [asm("9", 0, edited), before[1]]);
  expect(summary(changed).sort()).toEqual([["put", asm("9", 0, edited).key, "new"], ["retire", before[0].key, "cond"]].sort());
  // The file drops the second row: its head is retired, the first is untouched.
  const dropped = await planAssembled(fake(live), [before[0]]);
  expect(summary(dropped)).toEqual([["retire", before[1].key, "cond"]]);
});

test("A.4-A.6, A.8: unchanged and unnamed papers stay, and a named row with a new revision is a conditional put", async () => {
  const one = asm("9", 0, OS);
  const other = asm("10", 0, PFS);
  const live = [heldRow("9", 0, OS, one.key), heldRow("10", 0, PFS, other.key), heldRow("11", 0, OS, "11/@0")];
  const same = await planAssembled(fake(live), [one, other]);
  expect(same.dirty).toEqual([]); // A.5; paper 11 is not in the file (A.4)
  expect(same.unchanged).toBe(2);
  const named = { id: "g", kind: "x", endpoint: "OS" };
  const namedLive = [heldRow("9", 0, named, "9/g")];
  const namedChanged = await planAssembled(fake(namedLive), [asm("9", 0, { ...named, endpoint: "OS2" }, "9/g")]);
  expect(summary(namedChanged)).toEqual([["put", "9/g", "cond"]]); // A.6
  // A.8: only the paper that moved is written.
  const moved = await planAssembled(fake(live), [one, asm("10", 0, { ...PFS, endpoint: "PFS2" })]);
  expect(moved.dirty.map((r) => r.group ?? r.key.split("/")[0])).toEqual(["10", "10"]);
});

test("N.1: a new unnamed row beside a content-keyed paper takes its own content key, not a held one", async () => {
  const held = [row("7", 0, JSON.stringify(OS), contentResultKeys("7", [OS])[0])];
  const rows = await pool(held, { 7: [OS, PFS] });
  // OS is reused at its key; PFS is new and its identity differs, so it takes its bare content key.
  expect(rows.map((r) => [r.key, r.expectedHeadRev === null])).toEqual([
    [held[0].key, false],
    [contentResultKeys("7", [PFS])[0], true],
  ]);
  // The same identity appended again numbers a sibling instead of colliding with the held key.
  const twin = await pool(held, { 7: [OS, OS] });
  expect(twin.map((r) => r.key)).toEqual([held[0].key, held[0].key + ".2"]);
});

test("W1: the promotion-mode sync refuses while a promotion is in flight, before it plans or stages anything", async () => {
  const calls: string[] = [];
  const client = (async (op: string) => {
    calls.push(op);
    if (op === "tip") return { seq: 4, published: 4, inFlight: "cs-1" };
    throw Error("Unexpected " + op);
  }) as unknown as RpcClient;
  await expect(syncEvidenceRows(client, [], "abc")).rejects.toThrow(/promotion cs-1 is in flight.*Nothing was written/);
  expect(calls).toEqual(["tip"]);
});

// ---- Whole-kind plans (plan-shadow, shadow sync, phase runs) ----------------------------------------------------------
//
// S.1 legacy `@N` keys against migrated heads -> refuse   S.4 a paper-scoped plan (assembled import) -> not whole-kind
// S.2 a dump that leaves live papers out        -> refuse   S.5 other kinds                           -> unchanged
// S.3 the same dump, said to be the whole corpus -> plan    S.6 deliberate restore of an old edition   -> legacy keys allowed
const migrated = [asm("9", 0, OS), asm("9", 1, PFS)];
const migratedHeads = () => [
  ...migrated.map((r, i) => heldRow("9", i, JSON.parse(r.json!), r.key)),
  heldRow("10", 0, OS, contentResultKeys("10", [OS])[0]),
];
const legacyDump = (): Row[] =>
  [OS, PFS].map((body, i) => ({
    kind: "paper-result",
    key: `9/@${i}`,
    op: "put" as const,
    group: "9",
    ordinal: i,
    json: canonical(body),
    rev: sha(canonical(body)),
  }));

test("S.1: a legacy dump against migrated heads is refused, not turned into puts and retirements", async () => {
  // Before the guard: 2 ordinal puts and 2 content retirements (the reviewer's Yu reversal), and paper 10 retired too.
  await expect(planShadow(fake(migratedHeads()), ["paper-result"], legacyDump(), undefined, { fullSnapshot: true })).rejects.toThrow(
    /2 paper-result rows carry legacy @N keys \(9\/@0, 9\/@1\).*reverse a migrated paper.*--historical-restore.*Nothing was written/,
  );
  // Nor can a paper-scoped plan carry them.
  await expect(planAssembled(fake(migratedHeads()), legacyDump())).rejects.toThrow(/legacy @N keys/);
});

test("S.2-S.3: a dump that leaves live papers out is refused unless it says it is the whole corpus", async () => {
  const oneBook = migrated; // paper 9 only; paper 10 is live and not in the dump
  await expect(planShadow(fake(migratedHeads()), ["paper-result"], oneBook)).rejects.toThrow(
    /whole paper-result kind.*no row for 1 live papers \(10\).*--full-snapshot.*Nothing was written/,
  );
  const whole = await planShadow(fake(migratedHeads()), ["paper-result"], oneBook, undefined, { fullSnapshot: true });
  expect(whole.dirty.map((r) => [r.op, r.key.split("/")[0]])).toEqual([["retire", "10"]]);
});

test("S.4-S.6: paper-scoped plans, other kinds and an explicit restore are not held back", async () => {
  // S.4: an assembled import names its papers, so paper 10 is untouched and nothing is refused.
  expect((await planAssembled(fake(migratedHeads()), migrated)).dirty).toEqual([]);
  // S.5: other kinds keep their whole-kind semantics (the planShadow test above).
  const claim = [row("s", 0, "{}", "a", "claim")];
  expect((await planShadow(fake(claim), ["claim"], [])).dirty.map((r) => r.op)).toEqual(["retire"]);
  // S.6: an old edition put back into an empty deployment keeps its legacy keys.
  const restored = await planShadow(fake([]), ["paper-result"], legacyDump(), undefined, { historicalKeys: true });
  expect(restored.dirty.map((r) => r.key)).toEqual(["9/@0", "9/@1"]);
});

// ---- Promotion-mode sync (--promote-evidence): bound to what it planned on, publishing only what it wrote ------------------
//
// W1.0 starts from unpublished heads          -> refuse before reading   W1.5 at rest, nothing to write -> returns the summary
// W1.1 publication refused or did not take    -> refuse                  W1.6 --skip-evidence with a local overlay -> refuse
// W1.2 a competing promotion, empty diff      -> refuse before the cut   W1.7 a competing promotion, dirty diff -> conflicts, no cut
// W1.3 a promotion in flight                  -> refuse                  W1.8 the changeset is not the only change -> refuse
function syncClient(opts: {
  tips: object[];
  pubs: (object | null)[];
  promote?: object;
  publication?: object;
}) {
  const calls: string[] = [];
  const opened: Record<string, unknown>[] = [];
  let tipAt = 0;
  let pubAt = 0;
  const client = (async (op: string, args: Record<string, unknown>) => {
    calls.push(op);
    if (op === "tip") return opts.tips[Math.min(tipAt++, opts.tips.length - 1)];
    if (op === "published") return opts.pubs[Math.min(pubAt++, opts.pubs.length - 1)];
    if (op === "kinds") return [];
    if (op === "live") return { rows: [], isDone: true, continueCursor: "" };
    if (op === "open") {
      opened.push(args);
      return { created: true, state: "open" };
    }
    if (op === "stage") {
      const rows = args.rows as { op: string; json?: string }[];
      return {
        ok: true, inserted: rows.length, existing: 0, bodies: rows.length, reported: 0, checkMs: 0, cpuMs: 0, calls: 1,
        revs: rows.map((r) => (r.op === "retire" ? null : sha(canonical(JSON.parse(r.json!))))),
      };
    }
    if (op === "seal") return { state: "sealed" };
    if (op === "promote") return opts.promote ?? { done: true, ok: true, seq: 5, written: 1 };
    if (op === "record") return { recorded: true };
    if (op === "publish") return opts.publication ?? { ok: true, moved: true, published: 5 };
    throw Error("Unexpected " + op);
  }) as unknown as RpcClient;
  return { client, calls, opened };
}
const at = (seq: number, published: number | null = seq, inFlight: string | null = null) => ({ seq, published, inFlight });
const published = (seq: number | null) => (seq === null ? null : { ...PUBLISHED, seq });
const wanted = [{ kind: "paper-result" as const, key: "1/os", op: "put" as const, group: "1", ordinal: 0, json: canonical({ a: 1 }), rev: sha(canonical({ a: 1 })) }];
const cutCalls = (calls: string[]) => calls.filter((c) => c === "record" || c === "publish");

test("W1.0, W1.5: it starts only from a published graph, and returns the summary of one it left at rest", async () => {
  // W1.0: 41 committed, 40 published: heads another writer committed would be published under this sync's name.
  const unpublished = syncClient({ tips: [at(41, 40)], pubs: [published(40)] });
  await expect(syncEvidenceRows(unpublished.client, [], "abc")).rejects.toThrow(/committed sequence 41 is not the published edition 40.*unpublished changes this sync did not make/);
  expect(unpublished.calls).toEqual(["tip"]);
  // W1.5: nothing to write, the same state before the cut check and after.
  const ok = await syncEvidenceRows(syncClient({ tips: [at(4)], pubs: [published(4)] }).client, [], "abc");
  expect(ok).toMatchObject({ writtenRows: 0, tip: { seq: 4, published: 4, inFlight: null }, published: { seq: 4 } });
});

test("W1.2-W1.3: another writer during the sync is refused before anything is cut", async () => {
  // W1.2: nothing to write, but a competing promotion landed during planning: sequence 5 is not this sync's to publish.
  // (Before the guard the sync cut and published the competing sequence, then threw.)
  const competing = syncClient({ tips: [at(4), at(5, 4)], pubs: [published(4)] });
  await expect(syncEvidenceRows(competing.client, [], "abc")).rejects.toThrow(
    /Refusing to cut an edition: the committed sequence is 5, not 4, so another promotion landed during the sync.*Nothing was cut or published/,
  );
  expect(cutCalls(competing.calls)).toEqual([]);
  // W1.3: a promotion in flight.
  const running = syncClient({ tips: [at(4), at(4, 4, "cs-9")], pubs: [published(4)] });
  await expect(syncEvidenceRows(running.client, [], "abc")).rejects.toThrow(/promotion cs-9 is in flight.*Nothing was cut or published/);
  expect(cutCalls(running.calls)).toEqual([]);
});

test("W1.1, W1.7-W1.8: its changeset is bound to the planning sequence, and only its own change is published", async () => {
  // The happy path: staged at the sequence it planned on (4), landed at 5, cut and published at 5 against pointer 4.
  const good = syncClient({
    tips: [at(4), at(5, 4), at(5, 4), at(5, 5)],
    pubs: [published(4), published(5), published(5)],
  });
  const done = await syncEvidenceRows(good.client, wanted, "abc");
  expect(good.opened).toHaveLength(1);
  expect(good.opened[0]).toMatchObject({ expectedSeq: 4 });
  expect(done).toMatchObject({ writtenRows: 1, tip: { seq: 5, published: 5 }, published: { seq: 5 } });
  // W1.7: a competing append landed between planning and staging: promotion conflicts on the bound sequence. Nothing is cut.
  const conflicted = syncClient({ tips: [at(4)], pubs: [published(4)], promote: { done: true, ok: false, conflicts: [{}], conflictCount: 1 } });
  await expect(syncEvidenceRows(conflicted.client, wanted, "abc")).rejects.toThrow(/failed to promote: conflicted/);
  expect(cutCalls(conflicted.calls)).toEqual([]);
  // W1.8: the changeset landed at 6, so something else moved the sequence too: refuse before cutting.
  const jumped = syncClient({ tips: [at(4)], pubs: [published(4)], promote: { done: true, ok: true, seq: 6, written: 1 } });
  await expect(syncEvidenceRows(jumped.client, wanted, "abc")).rejects.toThrow(/landed at sequence 6, not 5/);
  expect(cutCalls(jumped.calls)).toEqual([]);
  // W1.1: publication refused (or not taken) after a clean promotion: the catalogue is not written.
  const refused = syncClient({
    tips: [at(4), at(5, 4), at(5, 4), at(5, 4)],
    pubs: [published(4), published(4), published(4)],
    publication: { ok: false, moved: false, published: 4, reason: "no" },
  });
  await expect(syncEvidenceRows(refused.client, wanted, "abc")).rejects.toThrow(/publication of edition 5 was refused.*catalogue was not written/);
  const untaken = syncClient({
    tips: [at(4), at(5, 4), at(5, 4), at(5, 4)],
    pubs: [published(4), published(4), published(4)],
  });
  await expect(syncEvidenceRows(untaken.client, wanted, "abc")).rejects.toThrow(/committed sequence 5 is not the published edition/);
});

test("W1.6: a skipped sync refuses a local pool overlay before it reads anything", async () => {
  const { client, calls } = skipClient(allLegacy());
  await expect(reconcileSkippedEvidence(client, skipIndex, PIN, { ONCO_POOL_OVERLAY: "/tmp/overlay" })).rejects.toThrow(
    /ONCO_POOL_OVERLAY is set.*Nothing was written/,
  );
  expect(calls).toEqual([]);
});

test("W1.9: a cut bound to a verified sequence refuses to cut another, before it exports or records anything", async () => {
  const calls: string[] = [];
  const moved = (async (op: string) => {
    calls.push(op);
    if (op === "tip") return at(5, 4);
    throw Error("Unexpected " + op);
  }) as unknown as RpcClient;
  await expect(cutAndPublishEdition(moved, true, { seq: 4, published: 4 })).rejects.toThrow(
    /Refusing to cut: the evidence graph is at sequence 5 \(published 4\), not the sequence 4 \(published 4\) that was verified/,
  );
  expect(calls).toEqual(["tip"]);
  const unexpectedPointer = (async () => at(4, 3)) as unknown as RpcClient;
  await expect(cutAndPublishEdition(unexpectedPointer, true, { seq: 4, published: 4 })).rejects.toThrow(/Refusing to cut/);
});

// W1.10 an administrator rolls the publication pointer back while the sync runs -> the sync does not republish over it
test("W1.10: a publication pointer that moved during the sync is not republished over", async () => {
  // Committed and published 2; an admin rolls publication back to 1 during an empty diff. The summary now names edition 1.
  const rolledBack = syncClient({ tips: [at(2), at(2, 1)], pubs: [published(1)] });
  await expect(syncEvidenceRows(rolledBack.client, [], "abc")).rejects.toThrow(
    /publication pointer moved from 2 to 1 during the sync.*Nothing was cut or published/,
  );
  expect(cutCalls(rolledBack.calls)).toEqual([]);
  // After this sync's own promotion the pointer must still be the one it saw, and the compare-and-set uses that one.
  const moved = syncClient({ tips: [at(4), at(5, 3)], pubs: [published(3)] });
  await expect(syncEvidenceRows(moved.client, wanted, "abc")).rejects.toThrow(/pointer moved from 4 to 3/);
  expect(cutCalls(moved.calls)).toEqual([]);
  const seen: Record<string, unknown>[] = [];
  const ok = syncClient({ tips: [at(4), at(5, 4), at(5, 4), at(5, 5)], pubs: [published(4), published(5), published(5)] });
  const watching = (async (op: string, args: Record<string, unknown>) => {
    if (op === "publish") seen.push(args);
    return ok.client(op, args);
  }) as unknown as RpcClient;
  await syncEvidenceRows(watching, wanted, "abc");
  expect(seen).toHaveLength(1);
  expect(seen[0]).toMatchObject({ seq: 5, expected: 4 });
});

// ---- A paper's positions in a whole-kind plan -------------------------------------------------------------------------
// O.1 two keys at one position -> refuse   O.2 a gap -> refuse   O.3 positions 0..n-1 once each, any order -> plan
const at0 = (body: Record<string, unknown>, ordinal: number): Row => ({ ...asm("9", ordinal, body) });
test("O.1-O.3: a plan with a paper's positions duplicated or missing is refused before anything is staged", async () => {
  const twoAtZero = [at0(OS, 0), at0(PFS, 0)];
  await expect(planShadow(fake([]), ["paper-result"], twoAtZero, undefined, { fullSnapshot: true })).rejects.toThrow(
    /1 papers do not hold positions 0\.\.n-1 once each \(9\).*Nothing was written/,
  );
  const gap = [at0(OS, 0), at0(PFS, 2)];
  await expect(planShadow(fake([]), ["paper-result"], gap, undefined, { fullSnapshot: true })).rejects.toThrow(/do not hold positions/);
  await expect(planAssembled(fake([]), twoAtZero)).rejects.toThrow(/do not hold positions/);
  const fine = await planShadow(fake([]), ["paper-result"], [at0(PFS, 1), at0(OS, 0)], undefined, { fullSnapshot: true });
  expect(fine.dirty.map((r) => r.ordinal).sort()).toEqual([0, 1]);
});
test("an export with a body store asks only for bodies it does not hold, and writes the same edition", async () => {
  const file = path("store.gz");
  const rows = fixture();
  let asked = 0;
  const counting = (() => {
    const inner = fake(rows);
    return (async (op: string, args: Record<string, unknown>) => {
      if (op === "bodies") asked += (args.revs as string[]).length;
      return inner(op, args);
    }) as RpcClient;
  })();
  const first = openBodies(file);
  const a = await exportEdition(counting, 1, path("a"), undefined, first);
  expect(asked).toBeGreaterThan(0);
  asked = 0;
  // The second export of a cut: same store, nothing fetched, same manifest.
  expect((await exportEdition(counting, 1, path("b"), undefined, first)).manifestSha256).toBe(a.manifestSha256);
  first.save();
  // The next cut, another process.
  expect((await exportEdition(counting, 1, path("c"), undefined, openBodies(file))).manifestSha256).toBe(a.manifestSha256);
  expect(asked).toBe(0);
  expect(a.manifestSha256).toBe((await exportEdition(fake(rows), 1, path("d"))).manifestSha256);
});
