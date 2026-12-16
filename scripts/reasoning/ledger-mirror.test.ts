import { afterEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canonical, parseLine } from "../../packages/convex-mirror/convex/ledgerFormat.js";
import { LEDGER, expiredAssignments, openAssignments, parity, spanReceipt, type Assign, type Run } from "./ingestion-ledger";
import { appendEvent, credentials, drain, exportLedger, importLedger, mirror, reserve } from "./ledger-mirror";

const config = { site: "http://127.0.0.1:3411", token: "x".repeat(32) };
const assignment: Assign = { event: "assign", at: "", pool: "1", wave: "w", pmids: ["10"] };
const dir = () => {
  const path = mkdtempSync(join(tmpdir(), "ledger-test-"));
  dirs.push(path);
  return path;
};
const dirs: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const path of dirs.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe("Convex ledger", () => {
  it("imports and reads the entire file in sequence, pins the snapshot and compares JSON and exact bytes", async () => {
    const file = readFileSync(LEDGER, "utf8");
    const lines: string[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      const { op, args } = JSON.parse(String(init.body));
      if (op === "ledgerAppend") {
        expect(args.start).toBe(lines.length + 1);
        expect(args.lines.length).toBeLessThanOrEqual(64);
        lines.push(...args.lines);
        return Response.json({ added: args.lines.length });
      }
      expect(op).toBe("ledgerPage");
      if (args.after) expect(args.through).toBe(lines.length);
      return Response.json({ through: lines.length, rows: lines.slice(args.after, args.after + 37).map((json, i) => ({
        json, seq: args.after + i + 1, digest: createHash("sha256").update(canonical(JSON.parse(json))).digest("hex"),
      })) });
    });
    const client = mirror(config);
    const result = await importLedger(client, file);
    expect(result.added).toBe(file.split("\n").length - 1);
    const remote = await exportLedger(client);
    expect(remote).toBe(file);
    expect(parity(file, remote).report).toBe("identical");
    expect(() => parity(file, "")).toThrow("report JSON differs");
    expect(() => parity(file, remote + "\n")).toThrow("event bytes differ");
    expect(canonical({ b: 1, a: { d: 1, c: 2 } })).toBe('{"a":{"c":2,"d":1},"b":1}');
    await expect(importLedger(client, file + lines[0] + "\n")).rejects.toThrow("Duplicate");
  });

  it("lists expired assignments for review without releasing them or listing closed siblings", () => {
    const held = { ...assignment, pmids: ["10", "11"], leaseUntil: "2026-01-02T00:00:00Z" };
    expect(expiredAssignments([held], Date.parse("2026-01-01"))).toEqual([]);
    const events = [held, { event: "disposition" as const, pool: "1", pmids: ["11"], reason: "blocked" as const, at: "" }];
    expect(expiredAssignments(events, Date.parse("2026-01-03"))).toMatchObject([{ pool: "1", pmids: ["10"] }]);
    expect(openAssignments(events).get("10")).toBe("1");
    expect(expiredAssignments([...events, { event: "merge", pool: "1", commit: "x", dropped: [], at: "" }])).toEqual([]);
  });

  it("fails closed on corrupt pages, lost claims and partial claims", async () => {
    const client = mirror(config);
    vi.stubGlobal("fetch", async () => Response.json({ through: 1, rows: [{ seq: 1, digest: "bad", json: JSON.stringify(assignment) }] }));
    await expect(exportLedger(client)).rejects.toThrow("sequence or hash");
    const lines = [JSON.stringify(assignment)];
    vi.stubGlobal("fetch", async () => Response.json({ conflict: "2", pmid: "10" }));
    await expect(reserve(client, lines)).rejects.toThrow("pool 2 for PMID 10");
    vi.stubGlobal("fetch", async () => Response.json({ claimed: 0 }));
    await expect(reserve(client, lines)).rejects.toThrow("Incomplete");
  });

  it("keeps saved credentials on loopback and excludes paths, log payloads and account details", () => {
    const path = dir();
    const site = "https://test.convex.site";
    writeFileSync(join(path, "onco-local.json"), JSON.stringify({ ...config, site }));
    expect(() => credentials(path, { NODE_ENV: "test" })).toThrow();
    for (const url of [site + ".evil", config.site + "@evil", "http://example.org"]) {
      expect(() => credentials(path, { NODE_ENV: "test", ONCO_MIRROR_SITE: url, ONCO_MIRROR_TOKEN: config.token })).toThrow();
    }
    expect(credentials(path, { NODE_ENV: "test", ONCO_MIRROR_SITE: site, ONCO_MIRROR_TOKEN: config.token })?.site).toBe(site);
    for (const bad of [{ pool: "/Users/test/example" }, { pool: "user@example.com" }, { sources: { transcript: "private" } }]) {
      expect(() => parseLine(JSON.stringify({ ...assignment, ...bad }))).toThrow();
    }
  });

  it("appends offline first and retries an interrupted, destination-specific spool without private receipt fields", async () => {
    const root = dir(), file = join(root, "file");
    vi.stubEnv("ONCO_MIRROR_SITE", config.site);
    vi.stubEnv("ONCO_MIRROR_TOKEN", config.token);
    const client = mirror(config, root);
    const launched = vi.fn(() => expect(readFileSync(file, "utf8")).toContain(JSON.stringify(assignment)));
    const checks = [{ pmid: "10", pmcid: "PMC1", result: "r", quoteHash: "b".repeat(64), status: "mismatch", reason: "/tmp/private" }];
    const run: Run = { event: "run", pool: "1", at: "", branch: "b", commit: "a", base: "c", pmids: ["10"],
      resultsAdded: 1, resultsChanged: 0, filesChanged: 1, modalRuns: 0, modalSeconds: 0,
      verification: { checked: 1, byPmid: {}, receipt: spanReceipt(checks) } };
    const offline = vi.fn().mockRejectedValue(Error("offline"));
    vi.stubGlobal("fetch", offline);
    appendEvent(file, assignment, undefined, root, launched);
    appendEvent(file, run, checks, root, launched);
    expect(launched).toHaveBeenCalledTimes(2);
    expect(offline).not.toHaveBeenCalled();
    expect(readFileSync(file, "utf8")).toBe(JSON.stringify(assignment) + "\n" + JSON.stringify(run) + "\n");
    await expect(drain(client)).rejects.toThrow("offline");
    const jobs = readdirSync(client.queue);
    expect(jobs).toHaveLength(2);
    for (const job of jobs) {
      const text = readFileSync(join(client.queue, job), "utf8");
      expect(text).not.toContain(config.token);
      expect(text).not.toContain("private");
    }
    expect(await drain(mirror({ ...config, site: "https://alt.convex.site" }, root))).toBe(0);
    vi.stubGlobal("fetch", async () => Response.json({ missingPrevious: true }));
    await expect(drain(client)).rejects.toThrow("Missing ledger prefix");
    expect(readdirSync(client.queue)).toHaveLength(2);
    const sent: string[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      const { op, args } = JSON.parse(String(init.body));
      expect(init.redirect).toBe("error");
      sent.push(op === "ledgerAppend" ? JSON.parse(args.lines[0]).event : op);
      return Response.json(1);
    });
    expect(await drain(client)).toBe(2);
    expect(sent).toEqual(["assign", "run", "ledgerChecks"]);
    expect(await drain(client)).toBe(0);
  });
});
