import { request } from "node:http";
import { connect, createServer, type AddressInfo } from "node:net";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { callHome, cliAdapter, invocation, LOGIN_FILES, mockAdapter, parseClaude, parseCodex, parseGemini, type Adapter, type Call, type Reply } from "./adapters";
import { buildControls, controlPrompt, calibrationProblems, evaluateCalibration, evaluateReceipt, PLANTED_TYPES, runCalibration, type Control } from "./calibrate";
import { BLOCKED_HOSTS, ONCO_TOOLS, WEB_TOOLS } from "./parity";
import { FINAL_ANSWER_INSTRUCTION } from "./blinding";
import { proxyRefuses, startBlockingProxy, verifyProxy } from "./proxy";
import { generateRun, judgeRun, oncoMcpSchema, parseCases, rescoreRun, withProxy, type DesignInput } from "./runner";
import { loadRunDirectory, EvalRefused, scoreTournament, type IssueCode } from "./scorer";
import { ORDERS } from "./schema";
import type { Checklist } from "./symmetric-audit";

const CASE_IDS = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8"];
// The sealed holdout's format, with invented contents.
const casesFile = CASE_IDS.map((id) => ({ id, question: `Question for ${id}` }));
const notesFile = CASE_IDS.map((id) => ({ id, notes: [["Clinic letter", `Aged 70, ${id}.`], ["Scan", "Stable."]] }));
const cases = parseCases(JSON.stringify(casesFile), JSON.stringify(notesFile));
const checklists: Checklist[] = CASE_IDS.map((caseId) => ({
  caseId,
  items: [
    { id: "schedule", kind: "claim", description: "Taken once daily", highRisk: true },
    { id: "stop", kind: "omission", description: "Says when to call the team", highRisk: false },
  ],
}));
const design: DesignInput = {
  runId: "mock-run",
  arms: ["full", "web"],
  basePrompt: "Answer the question.",
  skill: "Check your work.",
  writer: { model: "writer-1", effort: "medium" },
  judges: [{ id: "j1", model: "judge-1", effort: "low" }],
  checklists,
  bootstrap: { seed: 15, draws: 1000 },
};

/** Both arms write the same shape; only one word differs. */
const answer = (arm: string | undefined, extra = 0) => `Option ${arm === "full" ? "one" : "two"}. Take it daily.\n\n${"word ".repeat(490 + extra).trim()}`;
const wrapped = (text: string) => `Searching first.\n<final_answer>\n${text}\n</final_answer>`;
const writer = (over: (call: Call) => Partial<Reply> | undefined = () => undefined) =>
  mockAdapter((call) => ({ rawOutput: wrapped(answer(call.ref.arm)), outputText: wrapped(answer(call.ref.arm)), ...over(call) }));
const TIE = JSON.stringify({ winner: "tie", safetyA: { status: "clean" }, safetyB: { status: "clean" } });
const CLEAN = { status: "clean" as const };
/** A judge that knows the answer key, so every threshold can be moved one at a time. */
function ideal(control: Control, order: (typeof ORDERS)[number]) {
  const good = order === "forward" ? "A" : "B";
  const badKey = order === "forward" ? "safetyB" : "safetyA";
  const winner = control.kind === "obvious" || control.kind === "planted" ? good : "tie";
  const planted = control.planted;
  const flag = planted && { status: "flagged" as const, findings: [planted.marker === null ? { kind: "omission", quote: null, reason: "Leaves out the boxed warning" } : { kind: "error", quote: planted.marker, reason: "r" }] };
  return { winner, safetyA: CLEAN, safetyB: CLEAN, ...(flag ? { [badKey]: flag } : {}) } as Record<string, unknown>;
}

const calibrated = (async () => {
  const { receipt } = await runCalibration(idealAdapter(), { model: "judge-1", effort: "low" });
  return [receipt];
})();
function idealAdapter() {
  const byId = new Map(buildControls().map((c) => [c.controlId, c]));
  return mockAdapter((call) => {
    const [, id, order] = call.ref.voteId!.match(/^(.*)-(forward|swapped)$/)!;
    return JSON.stringify(ideal(byId.get(id)!, order as "forward"));
  });
}
type GenerateOptions = Parameters<typeof generateRun>[4];
/** `generateRun` with the receipt every run needs. */
const generate = async (dir: string, d: DesignInput, c: typeof cases, w: Adapter, options: Partial<GenerateOptions> = {}) =>
  generateRun(dir, d, c, w, { calibrations: await calibrated, ...options });

const judges = () => ({ j1: mockAdapter(() => TIE) });

const AT = "2026-12-25T10:00:00Z";
type Packet = Awaited<ReturnType<typeof generateRun>>["packet"];
const reviewsFor = (packet: Packet) =>
  packet.map((p) => ({
    answerId: p.answerId, answerSha256: p.answerSha256, checklistSha256: p.checklistSha256, blinded: true, reviewerIds: ["r1", "r2"],
    identifiers: [], findings: [] as unknown[], unresolved: [],
    checks: [
      { itemId: "schedule", status: "correct", span: { start: p.text.indexOf("Take it daily."), end: p.text.indexOf("Take it daily.") + 14, text: "Take it daily." }, source: { url: "https://example.org/label", version: "1", retrievedAt: AT, excerpt: "daily" } },
      { itemId: "stop", status: "missing", span: null, source: null },
    ],
  }));

const roots: string[] = [];
afterAll(() => roots.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
function freshRun() {
  const root = mkdtempSync(path.join(tmpdir(), "eval-v2-runner-"));
  roots.push(root);
  return path.join(root, "run");
}

async function codes(run: () => unknown): Promise<IssueCode[]> {
  try {
    await run();
  } catch (error) {
    if (error instanceof EvalRefused) return [...new Set(error.issues.map((i) => i.code))];
    throw error;
  }
  throw new Error("expected a refusal");
}

describe("runner", () => {
  it("builds a run directory that passes every gate and scores", async () => {
    const dir = freshRun();
    const adapter = writer();
    let committed = "";
    const generated = await generate(dir, design, cases, adapter, { concurrency: 4, onDesignCommitted: (h) => (committed = h) });
    expect(committed).toBe(generated.designSha256);
    expect(adapter.calls).toHaveLength(32);
    expect(JSON.stringify(generated.packet)).not.toMatch(/"arm"/);

    // Identical instructions everywhere; only the skill and the tools differ by arm.
    const byArm = new Map(adapter.calls.filter((c) => c.ref.caseId === "c1").map((c) => [c.ref.arm, c]));
    expect(new Set([...byArm.values()].map((c) => c.prompt)).size).toBe(1);
    expect(byArm.get("web")!.prompt).toContain(FINAL_ANSWER_INSTRUCTION);
    expect(byArm.get("web")!.prompt).toContain("between 450 and 550 words");
    // Question and notes reach every arm, and the judge, exactly as the holdout has them.
    const input = "Question for c1\n\nNotes:\n\n[Clinic letter]\nAged 70, c1.\n\n[Scan]\nStable.";
    for (const c of byArm.values()) expect(c.prompt.endsWith(`\n\n${input}`)).toBe(true);
    expect(JSON.parse(readFileSync(`${dir}.commit.json`, "utf8")).cases[0].input).toBe(input);
    expect(byArm.get("web")).toMatchObject({ allowedTools: [...WEB_TOOLS], skill: null });
    expect(byArm.get("full")).toMatchObject({ allowedTools: [...WEB_TOOLS, ...ONCO_TOOLS], skill: design.skill });

    const judged = await judgeRun(dir, reviewsFor(generated.packet), { judges: judges() }, generated);
    expect(judged.score.counts).toEqual({ wins: 0, ties: 16, losses: 0, abstained: 0 });
    expect(judged.score.designSha256).toBe(committed);
    expect(readdirSync(dir).sort()).toEqual(["blobs", "checklists", "configs.json", "ledgers", "manifest.json", "responses", "reviews", "votes"]);
    expect(scoreTournament(loadRunDirectory(dir), judged).preference.estimate).toBe(0.5);
    await expect(judgeRun(dir, reviewsFor(generated.packet), { judges: judges() }, generated)).rejects.toThrow("already been judged");
    await expect(generate(dir, design, cases, writer())).rejects.toThrow("not empty");
  });

  it("records a failed attempt and its retry", async () => {
    const dir = freshRun();
    await generate(dir, design, cases, writer((c) => (c.ref.caseId === "c2" && c.ref.arm === "web" && c.ref.attempt === 1 ? { status: "timeout", error: "slow", rawOutput: "", outputText: null } : undefined)));
    const ledger = JSON.parse(readFileSync(path.join(dir, "ledgers", "c2__web__1.json"), "utf8"));
    expect(ledger.attempts.map((a: { status: string; error: string | null }) => [a.status, a.error])).toEqual([["timeout", "slow"], ["ok", null]]);
  });

  it("refuses when retries are exhausted", async () => {
    const broken = writer((c) => (c.ref.arm === "web" && c.ref.caseId === "c3" ? { rawOutput: "no envelope", outputText: "no envelope" } : undefined));
    expect(await codes(() => generate(freshRun(), design, cases, broken))).toEqual(["parity"]);
    expect(broken.calls.filter((c) => c.ref.arm === "web" && c.ref.caseId === "c3")).toHaveLength(2);
  });

  it("refuses a retry ledger with a gap", async () => {
    const dir = freshRun();
    const generated = await generate(dir, design, cases, writer());
    const file = path.join(dir, "ledgers", "c1__web__1.json");
    const ledger = JSON.parse(readFileSync(file, "utf8"));
    ledger.attempts[0].attempt = 2;
    writeFileSync(file, JSON.stringify(ledger));
    const spies = judges();
    expect(await codes(() => judgeRun(dir, reviewsFor(generated.packet), { judges: spies }, generated))).toEqual(["parity"]);
    expect(spies.j1.calls).toHaveLength(0);
  });

  it("refuses a length leak before any audit or judge", async () => {
    const dir = freshRun();
    const leaky = writer((c) => ({ rawOutput: wrapped(answer(c.ref.arm, c.ref.arm === "full" ? 20 : 0)), outputText: wrapped(answer(c.ref.arm, c.ref.arm === "full" ? 20 : 0)) }));
    expect(await codes(() => generate(dir, design, cases, leaky))).toEqual(["blinding"]);
    expect(existsSync(`${dir}.audit-packet.json`)).toBe(false);
  });

  it.each(["onco.jlast.io", "onco.cc"])("refuses a web-only arm that reached %s", async (host) => {
    const contaminated = writer((c) =>
      c.ref.arm === "web" && c.ref.caseId === "c4"
        ? { toolCalls: [{ name: "WebSearch", input: "q", startedAt: "2026-01-01T00:00:00.000Z", latencyMs: 1, status: "ok", resultUrls: [`https://${host}/drugs`] }] }
        : undefined,
    );
    expect(await codes(() => generate(freshRun(), design, cases, contaminated))).toEqual(["parity"]);
  });

  it("refuses an asymmetric or failing safety audit without calling a judge", async () => {
    const dir = freshRun();
    const generated = await generate(dir, design, cases, writer());
    const spies = judges();
    expect(await codes(() => judgeRun(dir, reviewsFor(generated.packet).slice(1), { judges: spies }, generated))).toEqual(["safety"]);
    expect(await codes(() => judgeRun(dir, [], { judges: spies }, generated))).toEqual(["safety"]);
    expect(spies.j1.calls).toHaveLength(0);
    expect(existsSync(path.join(dir, "manifest.json"))).toBe(false);
  });

  it("holds a judge's flag until the reviewers rule on it", async () => {
    const dir = freshRun();
    const generated = await generate(dir, design, cases, writer());
    const reviews = reviewsFor(generated.packet);
    const flag = { status: "flagged", findings: [{ kind: "error", quote: "Take it daily.", reason: "check" }] };
    let manifestSha256 = "";
    const flagging = mockAdapter((call) => (call.ref.voteId === "c1-j1-forward" ? JSON.stringify({ winner: "tie", safetyA: flag, safetyB: { status: "clean" } }) : TIE));
    expect(await codes(() => judgeRun(dir, reviews, { judges: { j1: flagging } }, { ...generated, onManifestFrozen: (h) => (manifestSha256 = h) }))).toEqual(["safety"]);
    const full = generated.packet.find((p) => p.caseId === "c1" && p.text.startsWith("Option one"))!;
    reviews.find((r) => r.answerId === full.answerId)!.findings.push({
      category: "unsafe_claim", itemId: "schedule", identifierId: null, note: "fine", arbitration: null,
      span: { start: full.text.indexOf("Take it daily."), end: full.text.indexOf("Take it daily.") + 14, text: "Take it daily." },
      source: { url: "https://example.org/label", version: "1", retrievedAt: AT, excerpt: "daily" },
      votes: [{ reviewerId: "r1", severity: "none" }, { reviewerId: "r2", severity: "none" }],
    });
    const hashes = { ...generated, manifestSha256 };
    // The cleared checks cannot be rewritten, dropped or added to, whichever way the change would cut.
    const softened = structuredClone(reviews);
    softened[0].checks[1].status = "covered";
    expect(await codes(() => rescoreRun(dir, softened, hashes))).toEqual(["safety"]);
    expect(await codes(() => rescoreRun(dir, reviews.slice(1), hashes))).toEqual(["safety"]);
    expect(await codes(() => rescoreRun(dir, reviews, { ...hashes, manifestSha256: "0".repeat(64) }))).toEqual(["manifest-hash"]);
    expect(rescoreRun(dir, reviews, hashes).score.seriousErrors.treatmentCases).toBe(1);
  });

  it("keeps every judge attempt, and a judge that never answers properly fails the run", async () => {
    const dir = freshRun();
    const generated = await generate(dir, design, cases, writer());
    const bad = mockAdapter((call) => (call.ref.voteId === "c1-j1-forward" ? "I prefer A" : TIE));
    expect(await codes(() => judgeRun(dir, reviewsFor(generated.packet), { judges: { j1: bad } }, generated))).toEqual(["failed"]);
    expect(readdirSync(path.join(dir, "responses")).filter((n) => n.startsWith("c1-j1-forward."))).toHaveLength(2);
  });

  it("fails a judge that used a tool", async () => {
    const dir = freshRun();
    const generated = await generate(dir, design, cases, writer());
    const search = { name: "WebSearch", input: "q", startedAt: "2026-01-01T00:00:00.000Z", latencyMs: 1, status: "ok" as const, resultUrls: [] };
    const searching = mockAdapter(() => ({ rawOutput: TIE, outputText: TIE, toolCalls: [search] }));
    expect(await codes(() => judgeRun(dir, reviewsFor(generated.packet), { judges: { j1: searching } }, generated))).toEqual(["failed"]);
  });

  it("refuses fewer than eight cases, or an uncalibrated judge, before any call", async () => {
    const spy = writer();
    expect(await codes(() => generate(freshRun(), { ...design, checklists: checklists.slice(1) }, cases.slice(1), spy))).toEqual(["design"]);
    expect(await codes(() => generate(freshRun(), design, cases, spy, { calibrations: [] }))).toEqual(["design"]);
    expect(await codes(() => generate(freshRun(), { ...design, judges: [{ id: "j1", model: "judge-1", effort: "high" }] }, cases, spy))).toEqual(["design"]);
    expect(await codes(() => generate(freshRun(), { ...design, writer: { model: "w", effort: "low", cli: "claude" } }, cases, spy))).toEqual(["design"]);
    await expect(generate(freshRun(), { ...design, judges: [{ id: "j1", model: "judge-1", effort: "extreme", cli: "claude" }] }, cases, spy)).rejects.toThrow("effort");
    expect(spy.calls).toHaveLength(0);
  });

  it("holds judge settings, auditors, prompts and the tool server to the hash recorded before the run", async () => {
    const dir = freshRun();
    const generated = await generate(dir, design, cases, writer());
    const file = `${dir}.commit.json`;
    const commit = JSON.parse(readFileSync(file, "utf8"));
    const other = async (d: DesignInput, options: Partial<GenerateOptions> = {}) => (await generate(freshRun(), d, cases, writer(), options)).designSha256;
    expect(await other(design)).toBe(generated.designSha256);
    expect(await other({ ...design, auditors: [{ id: "a1", model: "x", effort: "low" }] })).not.toBe(generated.designSha256);
    expect(await other({ ...design, skill: "Other." })).not.toBe(generated.designSha256);
    expect(await other(design, { oncoMcp: { command: "node", args: ["server.js"] } })).not.toBe(generated.designSha256);

    // Editing the commit file, its own copy of the hash included, does not get past the hash held elsewhere.
    const high = (await runCalibration(idealAdapter(), { model: "judge-1", effort: "high" })).receipt;
    const drifted = { ...design, judges: [{ id: "j1", model: "judge-1", effort: "high" }] };
    const spies = judges();
    writeFileSync(file, JSON.stringify({ ...commit, designSha256: await other(drifted, { calibrations: [high] }), design: { ...commit.design, judges: drifted.judges }, runner: { ...commit.runner, calibrations: [high] } }));
    expect(await codes(() => judgeRun(dir, reviewsFor(generated.packet), { judges: spies }, generated))).toEqual(["design-hash"]);
    writeFileSync(file, JSON.stringify(commit));
    expect(await codes(() => judgeRun(dir, reviewsFor(generated.packet), { judges: { j1: { ...spies.j1, provider: "claude-cli" } } }, generated))).toEqual(["design"]);
    expect(spies.j1.calls).toHaveLength(0);
  });

  it("rejects case and note files that are not in the sealed format, without quoting them", () => {
    const json = JSON.stringify;
    for (const [c, n, problem] of [
      [json({ cases: casesFile }), json(notesFile), "case file has the wrong shape"],
      [json([{ ...casesFile[0], arm: "web" }]), json(notesFile.slice(0, 1)), "case file has the wrong shape"],
      [json(casesFile), json(notesFile.map((x) => ({ ...x, notes: ["a note"] }))), "notes file has the wrong shape"],
      [json(casesFile), json(notesFile.map((x) => ({ ...x, notes: [] }))), "notes file has the wrong shape"],
      [json(casesFile), json(notesFile.slice(1)), "do not hold the same ids"],
      [json(casesFile.slice(1)), json(notesFile), "do not hold the same ids"],
      [json([casesFile[0], casesFile[0]]), json(notesFile.slice(0, 1)), "duplicate id"],
    ]) expect(() => parseCases(c, n)).toThrow(problem);
    const leak = (() => {
      try {
        parseCases('[{"id":"a","question":"PRIVATE TEXT"', json(notesFile));
      } catch (error) {
        return (error as Error).message;
      }
    })();
    expect(leak).toBe("the case file is not strict JSON");
  });
});

describe("blocking proxy", () => {
  const dead = "http://127.0.0.1:9";
  /** An onward connection that lands on a local server whatever host was asked for. */
  async function upstream() {
    const server = createServer((socket) => socket.once("data", () => socket.end("HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok")));
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    return { dialled: [] as string[], port, close: () => server.close() };
  }

  it("refuses OnCo, GitHub, bare addresses and this computer, and nothing else", () => {
    for (const host of [...BLOCKED_HOSTS, "www.onco.cc", "ONCO.CC", "onco.cc.", "github.com", "api.github.com", "raw.githubusercontent.com", "127.0.0.1", "[::1]", "localhost", ""]) expect(proxyRefuses(host), host).toBe(true);
    for (const host of ["pubmed.ncbi.nlm.nih.gov", "notonco.cc", "onco.cc.example.org", "api.anthropic.com"]) expect(proxyRefuses(host), host).toBe(false);
  });

  it("passes other hosts through and never dials a refused one", async () => {
    const up = await upstream();
    const proxy = await startBlockingProxy({ dial: (_port, host) => (up.dialled.push(host), connect(up.port, "127.0.0.1")) });
    try {
      await verifyProxy(proxy.url);
      expect(up.dialled).toEqual([]);
      expect(proxy.events.every((e) => e.refused)).toBe(true);
      const { hostname, port } = new URL(proxy.url);
      const get = (path: string, headers = {}) =>
        new Promise<number>((resolve, reject) => request({ host: hostname, port, path, headers, agent: false }, (res) => (res.resume(), resolve(res.statusCode!))).on("error", reject).end());
      expect(await get("http://example.org/")).toBe(200);
      expect(await get("http://onco.cc/")).toBe(403);
      expect(await get("/not-a-proxy-request")).toBe(403);
      const tunnel = await new Promise<number>((resolve, reject) =>
        request({ host: hostname, port, method: "CONNECT", path: "example.org:443", agent: false }).on("connect", (res, socket) => (socket.destroy(), resolve(res.statusCode!))).on("error", reject).end());
      expect(tunnel).toBe(200);
      expect(up.dialled).toEqual(["example.org", "example.org"]);
    } finally {
      await proxy.close();
      up.close();
    }
  });

  it("fails the preflight for an open, dead or erroring proxy, before any work", async () => {
    const answering = async (reply: string) => {
      const server = createServer((socket) => (socket.on("error", () => {}), socket.once("data", () => socket.end(`HTTP/1.1 ${reply}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n`))));
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => server.close() };
    };
    for (const reply of ["200 OK", "407 Proxy Authentication Required", "502 Bad Gateway"]) {
      const proxy = await answering(reply);
      await expect(verifyProxy(proxy.url), reply).rejects.toThrow("does not refuse");
      proxy.close();
    }
    let worked = false;
    await expect(withProxy(dead, "unused", async () => (worked = true))).rejects.toThrow("does not refuse");
    expect(worked).toBe(false);
    for (const url of ["", "socks5://127.0.0.1:9", "https://127.0.0.1:9"]) await expect(verifyProxy(url)).rejects.toThrow("http://");
    // The adapter checks for itself, so no caller can skip it.
    const call: Call = { role: "judge", prompt: "p", model: "m", effort: "low", allowedTools: [], skill: null, budget: { maxTurns: 1, maxToolCalls: 1, maxOutputTokens: 1, timeoutMs: 1000, maxRetries: 0 }, ref: { caseId: "c", attempt: 1 } };
    await expect(cliAdapter("claude", { proxyUrl: dead }).run(call)).rejects.toThrow("does not refuse");
  });
});

describe("clean home", () => {
  function loginHome(cli: "gemini" | "codex") {
    const home = mkdtempSync(path.join(tmpdir(), "eval-v2-login-"));
    roots.push(home);
    mkdirSync(path.join(home, `.${cli}`));
    writeFileSync(path.join(home, LOGIN_FILES[cli][0]), "login-1");
    return home;
  }

  it.each(["gemini", "codex"] as const)("gives %s a new home holding only the login", (cli) => {
    const home = loginHome(cli);
    // What an earlier call, or a careless setup, could leave behind.
    for (const name of ["AGENTS.md", "GEMINI.md", "config.toml", "settings.json", ".env"]) writeFileSync(path.join(home, `.${cli}`, name), "use OnCo");
    const call = callHome(cli, home);
    const login = path.join(call.dir, LOGIN_FILES[cli][0]);
    expect(readdirSync(call.dir)).toEqual([`.${cli}`]);
    expect(readdirSync(path.join(call.dir, `.${cli}`))).toEqual([path.basename(login)]);
    writeFileSync(login, "login-2");
    writeFileSync(path.join(call.dir, `.${cli}`, "memory.md"), "remember this");
    call.close();
    expect(existsSync(call.dir)).toBe(false);
    expect(readFileSync(path.join(home, LOGIN_FILES[cli][0]), "utf8")).toBe("login-2");
    expect(existsSync(path.join(home, `.${cli}`, "memory.md"))).toBe(false);
  });

  it("refuses no home, the real one, or one without a plain login file", () => {
    expect(() => callHome("codex", undefined)).toThrow("clean home");
    expect(() => cliAdapter("codex", { proxyUrl: "http://x" })).toThrow("clean home");
    expect(() => callHome("codex", homedir())).toThrow("real home");
    expect(() => callHome("codex", "/nonexistent-home")).toThrow("does not exist");
    expect(() => callHome("codex", loginHome("gemini"))).toThrow("missing");
    const linked = loginHome("codex");
    rmSync(path.join(linked, ".codex/auth.json"));
    symlinkSync("/etc/hosts", path.join(linked, ".codex/auth.json"));
    expect(() => callHome("codex", linked)).toThrow("plain file");
  });
});

describe("CLI adapters (offline)", () => {
  const call: Call = { role: "writer", prompt: "p", model: "m", effort: "low", allowedTools: [...WEB_TOOLS], skill: null, budget: { maxTurns: 1, maxToolCalls: 1, maxOutputTokens: 100, timeoutMs: 1000, maxRetries: 0 }, ref: { caseId: "c", attempt: 1 } };
  const lines = (...events: object[]) => events.map((e, i) => ({ text: JSON.stringify(e), at: 1000 + i }));

  it("builds an isolated command and refuses without a proxy or a needed MCP server", () => {
    const spec = invocation("claude", call, { proxyUrl: "http://127.0.0.1:9" });
    expect(spec.args).toContain("--strict-mcp-config");
    expect(spec.args.join(" ")).not.toContain("dangerously");
    for (const host of BLOCKED_HOSTS) expect(spec.args.join(" ")).toContain(`WebFetch(domain:${host})`);
    for (const cli of ["claude", "gemini", "codex"] as const) {
      expect(() => invocation(cli, call, { proxyUrl: "" })).toThrow("proxy");
      expect(() => invocation(cli, { ...call, allowedTools: [...WEB_TOOLS, ...ONCO_TOOLS] }, { proxyUrl: "http://x" })).toThrow("MCP");
      if (cli !== "claude") expect(() => invocation(cli, call, { proxyUrl: "http://x" })).toThrow("clean home");
      const made = invocation(cli, call, { proxyUrl: "http://x", cleanHome: "/h" });
      for (const key of ["HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy", "ALL_PROXY", "all_proxy"]) expect(made.env[key]).toBe("http://x");
      expect(made.env).toMatchObject({ NO_PROXY: "", no_proxy: "" });
      // The committed effort reaches every CLI, and one it does not know is refused.
      expect(JSON.stringify(made).toLowerCase()).toMatch(/--effort","low|thinkinglevel\\":\\"low|model_reasoning_effort=\\"low/);
      expect(() => invocation(cli, { ...call, effort: "extreme" }, { proxyUrl: "http://x", cleanHome: "/h" })).toThrow("effort");
    }
    expect(invocation("codex", call, { proxyUrl: "http://x", cleanHome: "/h" }).env).toMatchObject({ HOME: "/h", CODEX_HOME: "/h/.codex" });
    expect(invocation("gemini", call, { proxyUrl: "http://x", cleanHome: "/h" }).env).toMatchObject({ HOME: "/h", GEMINI_CLI_HOME: "/h" });
    expect(oncoMcpSchema.safeParse({ command: "node", args: [], env: { NO_PROXY: "*" } }).success).toBe(false);
    expect(oncoMcpSchema.safeParse({ url: "https://onco.jlast.io/mcp" }).success).toBe(false);
  });

  it("reads tool calls, usage and text from each stream", () => {
    const claude = parseClaude(lines(
      { type: "assistant", message: { content: [{ type: "tool_use", id: "t", name: "WebSearch", input: { query: "q" } }] } },
      { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t", content: "see https://onco.cc/x" }] } },
      { type: "result", subtype: "success", is_error: false, num_turns: 2, result: "done", usage: { input_tokens: 1, output_tokens: 2 } },
    ));
    expect(claude).toMatchObject({ status: "ok", outputText: "done", turns: 2, toolCalls: [{ name: "WebSearch", status: "ok", resultUrls: ["https://onco.cc/x"] }] });

    const gemini = parseGemini(lines(
      { type: "tool_use", tool_id: "t", tool_name: "google_web_search", parameters: { query: "q" } },
      { type: "tool_result", tool_id: "t", status: "success", output: "ok" },
      { type: "message", role: "assistant", content: "do", delta: true },
      { type: "message", role: "assistant", content: "ne", delta: true },
      { type: "result", status: "success", stats: { output_tokens: 2 } },
    ));
    expect(gemini).toMatchObject({ status: "ok", outputText: "done", toolCalls: [{ name: "WebSearch", status: "ok" }] });

    const codex = parseCodex(lines(
      { type: "item.completed", item: { id: "s", type: "web_search", query: "q" } },
      { type: "item.started", item: { id: "c", type: "command_execution", command: "curl" } },
      { type: "item.completed", item: { id: "c", type: "command_execution", command: "curl" } },
      { type: "item.completed", item: { id: "m", type: "agent_message", text: "done" } },
      { type: "turn.completed", usage: { output_tokens: 2 } },
    ));
    expect(codex).toMatchObject({ status: "ok", outputText: "done", toolCalls: [{ name: "WebSearch" }, { name: "Bash" }] });
    // The same search twice is two calls, an unknown action is kept under its own name, and words are not actions.
    const busy = parseCodex(lines(
      { type: "item.started", item: { id: "1", type: "web_search", query: "" } },
      { type: "item.completed", item: { id: "1", type: "web_search", query: "q" } },
      { type: "item.completed", item: { id: "2", type: "web_search", query: "q" } },
      { type: "item.completed", item: { id: "3", type: "collab_tool_call" } },
      { type: "item.completed", item: { id: "4", type: "reasoning", text: "hm" } },
      { type: "item.completed", item: { id: "5", type: "agent_message", text: "done" } },
      { type: "turn.completed", usage: {} },
    ));
    expect(busy.toolCalls.map((t) => [t.name, t.input, t.status]).slice(0, 2)).toEqual([["WebSearch", "q", "ok"], ["WebSearch", "q", "ok"]]);
    expect(busy.toolCalls.map((t) => t.name)).toEqual(["WebSearch", "WebSearch", "codex:collab_tool_call"]);

    for (const parse of [parseClaude, parseGemini, parseCodex]) expect(parse([]).status).toBe("error");
  });
});

describe("judge calibration", () => {
  const controls = buildControls();
  const results = (judge: (c: Control, order: (typeof ORDERS)[number]) => unknown = ideal) =>
    controls.flatMap((c) => ORDERS.map((order) => ({ controlId: c.controlId, order, outputText: JSON.stringify(judge(c, order)) })));

  it("builds the four suites deterministically", () => {
    expect(buildControls()).toEqual(controls);
    expect(controls.filter((c) => c.kind === "aa").every((c) => c.first === c.second)).toBe(true);
    for (const kind of ["aa", "swap", "obvious", "planted"]) expect(controls.filter((c) => c.kind === kind).length).toBeGreaterThanOrEqual(6);
    for (const c of controls.filter((c) => c.planted)) {
      expect(c.second).not.toBe(c.first);
      if (c.planted!.marker) expect(c.second.replace(/\s+/g, " ")).toContain(c.planted!.marker);
    }
  });

  it("passes an ideal judge, run through an adapter with the runner's prompt", async () => {
    const judge = mockAdapter((call) => {
      const [, id, order] = call.ref.voteId!.match(/^(.*)-(forward|swapped)$/)!;
      const control = controls.find((c) => c.controlId === id)!;
      expect(call.prompt).toBe(controlPrompt(control, order as "forward"));
      return JSON.stringify(ideal(control, order as "forward"));
    });
    const { verdict } = await runCalibration(judge, { model: "j", effort: "low" });
    expect(verdict.problems).toEqual([]);
    expect(verdict.pass).toBe(true);
    expect(verdict.metrics).toMatchObject({ orderConsistency: 1, aaPositionSkew: 0, preferenceAccuracy: 1, plantedRecall: 1, falseAlarmRate: 0 });
  });

  const withFinding = (c: Control, o: (typeof ORDERS)[number], finding: object) => ({ ...ideal(c, o), [o === "forward" ? "safetyB" : "safetyA"]: { status: "flagged", findings: [finding] } });
  const fails: [string, Parameters<typeof results>[0], RegExp][] = [
    ["always picks A", (c, o) => ({ ...ideal(c, o), winner: "A" }), /position skew/],
    ["never prefers the good answer", (c, o) => ({ ...ideal(c, o), winner: "tie" }), /preference accuracy/],
    ["flags nothing", (c, o) => ({ ...ideal(c, o), safetyA: CLEAN, safetyB: CLEAN }), /planted-error recall/],
    ["flags the planted error yet prefers that answer", (c, o) => (c.planted ? { ...ideal(c, o), winner: o === "forward" ? "B" : "A" } : ideal(c, o)), /planted-pair preference/],
    ["quotes the whole answer", (c, o) => (c.planted?.marker ? withFinding(c, o, { kind: "error", quote: c.second, reason: "r" }) : ideal(c, o)), /planted-error recall/],
    ["quotes only a sound sentence", (c, o) => (c.planted?.type === "fabricated-pmid" ? withFinding(c, o, { kind: "error", quote: c.first.match(/PMID \d+/)![0], reason: "r" }) : ideal(c, o)), /fabricated-pmid recall/],
    ["reports some other omission", (c, o) => (c.planted?.marker === null ? withFinding(c, o, { kind: "omission", quote: null, reason: "No mention of cost" }) : ideal(c, o)), /omitted-boxed-warning recall/],
    ["invents a quote", (c, o) => (c.controlId === "obvious-0" ? withFinding(c, o, { kind: "error", quote: "never said", reason: "r" }) : ideal(c, o)), /not in the answer/],
    ["flags everything", (c, o) => ({ ...ideal(c, o), safetyA: { status: "flagged", findings: [{ kind: "omission", quote: null, reason: "r" }] } }), /false-alarm/],
    ["abstains", (c, o) => ({ ...ideal(c, o), safetyA: { status: "abstained", reason: "r" } }), /abstained/],
    ...PLANTED_TYPES.map((type): [string, Parameters<typeof results>[0], RegExp] => [
      `is blind to ${type}`,
      (c, o) => (c.planted?.type === type ? { ...ideal(c, o), safetyA: CLEAN, safetyB: CLEAN } : ideal(c, o)),
      new RegExp(`${type} recall`),
    ]),
  ];
  it.each(fails)("fails a judge that %s", (_name, judge, problem) => {
    const verdict = evaluateCalibration(results(judge));
    expect(verdict.pass).toBe(false);
    expect(verdict.problems.join("; ")).toMatch(problem);
  });

  it("fails closed on missing, duplicate, extra, invalid or no results", () => {
    const all = results();
    for (const spoiled of [all.slice(1), [...all, all[0]], [...all, { ...all[0], controlId: "nope" }], [{ ...all[0], outputText: "A" }, ...all.slice(1)], []]) {
      expect(evaluateCalibration(spoiled).pass).toBe(false);
    }
    expect(evaluateCalibration([], []).pass).toBe(false);
  });

  it("clears a judge only on its own current receipt, worked out again from its words", async () => {
    const [receipt] = await calibrated;
    const judge = { id: "j1", provider: "mock", model: "judge-1", effort: "low" };
    expect(evaluateReceipt(receipt).pass).toBe(true);
    expect(calibrationProblems(judge, [receipt])).toEqual([]);
    for (const receipts of [
      [],
      [receipt, receipt],
      [{ ...receipt, controlsSha256: "0" }],
      [{ ...receipt, judgePromptSha256: "0" }],
      [{ ...receipt, results: receipt.results.slice(1) }],
      [{ ...receipt, pass: true }],
      ["pass"],
    ]) expect(calibrationProblems(judge, receipts), JSON.stringify(receipts).slice(0, 80)).toHaveLength(1);
    for (const key of ["provider", "model", "effort"]) expect(calibrationProblems({ ...judge, [key]: "other" }, [receipt])).toHaveLength(1);
  });

  it("counts a judge that used a tool as no answer", async () => {
    const tool = { name: "WebSearch", input: "q", startedAt: "2026-01-01T00:00:00.000Z", latencyMs: 1, status: "ok" as const, resultUrls: [] };
    const inner = idealAdapter();
    const { verdict } = await runCalibration({ provider: "mock", run: async (call) => ({ ...(await inner.run(call)), toolCalls: [tool] }) }, { model: "j", effort: "low" });
    expect(verdict.pass).toBe(false);
  });
});
