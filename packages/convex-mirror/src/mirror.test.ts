import { afterEach, beforeEach, expect, test } from "bun:test";
import { randomInt, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { DEFAULT_LOCAL_CONFIG, REPO_ROOT, sha256Hex } from "./client";
import { archive, batches, client, drain, encode, LEDGER, MANIFEST, mirror, parts, Session, type Client } from "./mirror";

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "mirror-")); });
afterEach(() => rmSync(dir, { recursive: true, force: true }));

class Fake implements Client {
  site = "http://127.0.0.1:3511";
  objects = new Map<string, unknown>();
  editions = new Map<string, string>();
  fail = true;
  call: Client["call"] = async (op, args = {}) => {
    switch (op) {
      case "missing": return (args.digests as string[]).filter(d => !this.objects.has(d));
      case "put":
        for (const { body, digest } of args.entries as { body: string; digest: string }[]) {
          const item = JSON.parse(body);
          if (item.kind === "page") {
            if (this.fail) throw Error("offline");
            for (const child of item.data) expect(this.objects.has(child.digest)).toBeTrue();
          }
          expect(sha256Hex("onco-mirror-v1\n" + encode(item))).toBe(digest);
          this.objects.set(digest, item);
        }
        return null;
      case "read": return this.objects.get(args.digest as string);
      case "status": return this.editions.get(args.commit as string) ?? null;
      case "seal":
        expect(this.objects.has(args.root as string)).toBeTrue();
        this.editions.set(args.commit as string, args.root as string);
        return args.root;
      default: throw Error(op);
    }
  };
}
function tree() {
  const oid = execFileSync("git", ["rev-parse", "HEAD:" + LEDGER], { cwd: REPO_ROOT, encoding: "utf8" }).trim();
  return new Map([[LEDGER, oid]]);
}

test("interruption leaves a pending job, retry seals only after children, verification catches corruption", async () => {
  const remote = new Fake(), path = join(dir, "HEAD.pending");
  writeFileSync(path, "");
  expect(await drain(remote, dir, false, tree)).toBe(1);
  expect(existsSync(path)).toBeTrue();
  expect(remote.editions.size).toBe(0);
  const uploaded = [...remote.objects.keys()];
  expect(uploaded.length).toBeGreaterThan(0);
  remote.fail = false;
  expect(await drain(remote, dir, false, tree)).toBe(0);
  expect(existsSync(path)).toBeFalse();
  expect(remote.objects.size).toBeGreaterThan(uploaded.length);
  for (const key of uploaded) expect(remote.objects.has(key)).toBeTrue();
  expect(await mirror(remote, "HEAD", { tree })).toHaveProperty("alreadyPresent", true);
  expect(await mirror(remote, "HEAD", { tree, verify: true })).toHaveProperty("uploaded", 0);
  remote.objects.set(uploaded[0], {});
  await expect(mirror(remote, "HEAD", { tree, verify: true })).rejects.toThrow("Readback mismatch");
});

test("session reuses file refs and counts while verification always reads back", async () => {
  const remote = new Fake(), session = new Session();
  remote.fail = false;
  const first = await mirror(remote, "HEAD~1", { tree, session });
  if (!("ledger" in first)) throw Error("Expected an uncached edition");
  const cached = [...session.files.values()][0];
  const second = await mirror(remote, "HEAD", { tree, session });
  expect([...session.files.values()][0]).toBe(cached);
  expect(second).toMatchObject({ root: first.root, ledger: first.ledger, uploaded: 0 });
  expect((await mirror(remote, "HEAD", { tree, verify: true, session })).root).toBe(second.root);
});

test("preserves duplicates, missing ids, UTF-8 and source PMID order in split files", () => {
  const group = [{ id: "same" }, { id: "same" }, { label: "é" }];
  for (const path of ["src/data/prostate-paper-results.json", "src/data/paper-results-pool.json"]) {
    const raw = Buffer.from('{"11":' + encode(group) + ',"2":[{"2":1.0,"10":1e-5}]}');
    const [kind, data] = [...parts(path, raw)][1];
    if (kind !== "rows") throw Error("Missing rows");
    expect(data.map(r => r.ordinal)).toEqual([0, 1, 2, 0]);
    expect(data.map(r => r.pmid)).toEqual(["11", "11", "11", "2"]);
    expect(data.slice(0, 3).map(r => JSON.parse(r.payload))).toEqual(group);
    expect(data[3].payload).toBe('{"10":1e-05,"2":1.0}');
  }
});

test("raw chunk roundtrip and row byte limits", () => {
  const raw = Buffer.from(encode({ 1: Array(999).fill({ text: "a".repeat(1700) }) }));
  const buffers = [];
  let count = 0;
  for (const chunk of parts("src/data/paper-results.json", raw)) {
    expect(Buffer.byteLength(encode(chunk))).toBeLessThan(400000);
    if (chunk[0] === "raw") buffers.push(Buffer.from(chunk[1], "base64"));
    else count += chunk[1].length;
  }
  expect(Buffer.concat(buffers).equals(raw)).toBeTrue();
  expect(count).toBe(999);
  expect(() => [...batches(["é"], 1, s => Buffer.byteLength(s), 1)]).toThrow("budget");
});

test("portable archive is exactly the tracked manifest and complete archives require loopback", () => {
  const entries: Parameters<typeof archive>[0] = JSON.parse(readFileSync(join(REPO_ROOT, MANIFEST), "utf8"));
  const paths = new Map<string, string>();
  for (const [key, entry] of Object.entries(entries)) {
    for (const [name, meta] of Object.entries(entry.files)) {
      if (meta.tracked) paths.set("research/paper-archive/files/" + key + "/" + name, "tracked");
    }
  }
  const portable = archive(entries, paths, false);
  expect(portable).toHaveLength(paths.size);
  expect(portable.every(f => f.source === "tracked")).toBeTrue();
  expect(archive(entries, paths, true).length).toBeGreaterThan(paths.size);
  paths.set("research/paper-archive/files/extra", "bad");
  expect(() => archive(entries, paths, false)).toThrow();
  for (const site of ["https://demo.convex.site", "http://127.0.0.1:3211.evil", "http://example.org"]) {
    expect(() => client(site, "x".repeat(32), true)).toThrow();
  }
  expect(() => client("https://example.org", "x".repeat(32), false)).toThrow();
  expect(() => client("https://demo.convex.site", "short", false)).toThrow();
});

test("rejects redirects without forwarding credentials or leaking the error body", async () => {
  let requests = 0;
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch() {
    requests++;
    return new Response("do not log", { status: 302, headers: { Location: "/other" } });
  } });
  try {
    const remote = client("http://127.0.0.1:" + server.port, "x".repeat(32), true);
    await expect(remote.call("status")).rejects.toThrow("HTTP 302");
    expect(requests).toBe(1);
  } finally { server.stop(true); }
});

// This mutates the ledger. It must never run on the shared development deployment.
test.if(process.env.ONCO_LEDGER_RACE === "1")("disposable ledger races, idempotence and releases", async () => {
  const config = JSON.parse(readFileSync(DEFAULT_LOCAL_CONFIG, "utf8"));
  expect(config.site).toBe("http://127.0.0.1:3411");
  const { call } = client(config.site, config.token, true);
  const wave = "race-" + randomUUID().replaceAll("-", ""), base = randomInt(1e12, 2e12);
  const line = (pool: string | number, ...ids: number[]) => JSON.stringify({
    event: "assign", wave, pool: wave + "-" + pool, at: "", pmids: ids.map(n => String(base + n)),
  });
  const claim = (...lines: string[]) => call("ledgerClaim", { lines }) as Promise<{ claimed?: number; conflict?: unknown }>;
  const pending = (pool: string) => call("ledgerPending", { pool });
  const results = await Promise.all(Array.from({ length: 20 }, async (_, i) => {
    const proposal = line(i, i % 5, 100 + i);
    return { proposal, reply: await claim(proposal) };
  }));
  const winners = results.filter(r => r.reply.claimed === 2).map(r => r.proposal);
  expect(winners).toHaveLength(5);
  expect(results.filter(r => "conflict" in r.reply)).toHaveLength(15);
  const ids = winners.flatMap(s => JSON.parse(s).pmids);
  expect(new Set(ids).size).toBe(ids.length);
  for (const { proposal } of results) {
    expect(await pending(JSON.parse(proposal).pool)).toBe(winners.includes(proposal) ? proposal : null);
  }
  for (const added of [5, 0]) expect(await call("ledgerAppend", { lines: winners })).toHaveProperty("added", added);
  const { pool, pmids: [a, b] } = JSON.parse(winners[0]);
  expect(await pending(pool)).toBeNull();
  expect(await claim(line("unused", 50), line("retry", 0))).toHaveProperty("conflict");
  expect(await pending(wave + "-unused")).toBeNull();
  await call("ledgerAppend", { lines: [JSON.stringify({ event: "disposition", at: "", pool, pmids: [a], reason: "failed" })] });
  expect(await claim(line("sibling", Number(b) - base))).toHaveProperty("conflict");
  expect(await claim(line("released", Number(a) - base))).toHaveProperty("claimed", 1);
  await call("ledgerAppend", { lines: [JSON.stringify({ event: "merge", at: "", pool, commit: "test", dropped: [b] })] });
  expect(await claim(line("merged", Number(b) - base))).toHaveProperty("claimed", 1);
  expect(await claim(line("still-held", Number(a) - base))).toHaveProperty("conflict");
}, 180_000);

test("blob uploads bind exact bytes and origin, never forward the token or retry signed POSTs", async () => {
  const source = tree().get(LEDGER)!;
  const bytes = execFileSync("git", ["cat-file", "blob", source], { cwd: REPO_ROOT, maxBuffer: 8 << 20 });
  const ref = { kind: "blob", digest: sha256Hex(bytes), bytes: bytes.length };
  let uploadUrl = "https://example.org/api/storage/upload?wrong", uploads = 0;
  const server = Bun.serve({ hostname: "127.0.0.1", port: 0, async fetch(request) {
    if (new URL(request.url).pathname === "/mirror") {
      const { op, args } = await request.json() as { op: string; args: object };
      if (op === "upload") return Response.json(uploadUrl);
      expect(op).toBe("attach");
      expect(args).toEqual({ storage: "abc", digest: ref.digest, bytes: bytes.length });
      return Response.json(null);
    }
    uploads++;
    expect(request.headers.has("authorization")).toBeFalse();
    expect(Buffer.from(await request.arrayBuffer()).equals(bytes)).toBeTrue();
    return uploads === 1 ? new Response(null, { status: 503 }) : Response.json({ storageId: "abc" });
  } });
  try {
    const site = "http://127.0.0.1:" + server.port;
    const upload = client(site, "x".repeat(32), true).blob!;
    await expect(upload({ ref, source, tracked: true })).rejects.toThrow("Unexpected upload destination");
    uploadUrl = site + "/api/storage/upload?signed";
    await expect(upload({ ref, source, tracked: true })).rejects.toThrow("HTTP 503");
    expect(uploads).toBe(1);
    await upload({ ref, source, tracked: true });
    expect(uploads).toBe(2);
  } finally { server.stop(true); }
});
