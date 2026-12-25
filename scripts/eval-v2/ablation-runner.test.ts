/**
 * Offline unit tests for the 4-arm Formal-Reasoning Ablation runner (`ablation-runner.ts`).
 * Zero LLM calls, zero network calls, zero hosted Convex reads.
 */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { mockAdapter, type Call, type ToolCall } from "./adapters";
import {
  ABLATION_FORMAT_INSTRUCTION,
  ARM3_SELF_REVIEW_PROMPT,
  buildFormatRepairPrompt,
  checkMechanicalFormat,
  checkReadinessGate,
  DEFAULT_ABLATION_EFFORT,
  DEFAULT_ABLATION_MODEL,
  FORMAT_REPAIR_RESERVE_TOKENS,
  FORMAT_REPAIR_RESERVE_TURNS,
  interleaveArmsForCase,
  MIN_REVIEW_OUTPUT_TOKENS,
  MIN_REVIEW_TOOL_CALLS,
  MIN_REVIEW_TURNS,
  runFormalAblation,
} from "./ablation-runner";
import { FORMAL_ABLATION_ARM_IDS, FORMAL_ABLATION_BUDGET, VERIFIER_TOOL, type FormalAblationArmId } from "./parity";
import type { Case } from "./runner";
import { auditAnswerId, saltedAnswerId, sha256 } from "./schema";

const tempDirs: string[] = [];
function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length) {
    const dir = tempDirs.pop()!;
    rmSync(dir, { recursive: true, force: true });
  }
});

function makeProse(words: number, prefix = "Clinical recommendation based on primary phase 3 trial data."): string {
  const baseCount = prefix.split(/\s+/).filter(Boolean).length;
  const pad = Math.max(0, words - baseCount);
  return `${prefix} ${"evidence ".repeat(pad).trim()}`.trim();
}

const wrap = (text: string) => `<final_answer>\n${text}\n</final_answer>`;

function makeCases(n: number): Case[] {
  return Array.from({ length: n }, (_, i) => ({
    caseId: `dev-${String(i + 1).padStart(2, "0")}`,
    input: `Patient question for dev-${i + 1}.\n\nNotes:\n[Summary]\nStage III disease with biomarker pending.`,
  }));
}

function okWebSearch(caseId: string): ToolCall {
  return {
    name: "WebSearch",
    input: `oncology trial ${caseId}`,
    startedAt: "2026-12-25T10:00:00.000Z",
    latencyMs: 5,
    status: "ok",
    resultUrls: ["https://pubmed.ncbi.nlm.nih.gov/38819973/"],
  };
}

describe("ablation-runner", () => {
  it("deterministically interleaves the 4 arms per case using the seed", () => {
    const ordersA = makeCases(12).map((c) => interleaveArmsForCase(c.caseId, 20261227));
    const ordersB = makeCases(12).map((c) => interleaveArmsForCase(c.caseId, 20261227));
    expect(ordersA).toEqual(ordersB);

    for (const order of ordersA) {
      expect([...order].sort()).toEqual([...FORMAL_ABLATION_ARM_IDS].sort());
    }
    // Across 12 cases, interleaving must actually vary the order
    const distinctOrders = new Set(ordersA.map((o) => o.join(",")));
    expect(distinctOrders.size).toBeGreaterThan(1);
  });

  it("runs full 4-arm dry-run with Opus 5.6 medium, split MCP modes, raised budget, and restricted arm-key", async () => {
    const dir = makeTempDir("ablation-dry-");
    const outDir = path.join(dir, "run");
    const armKeyPath = path.join(dir, "restricted-arm-key.json");

    const res = await runFormalAblation({
      runId: "dev-dry-1",
      outDir,
      armKeyPath,
      cases: makeCases(3),
      basePrompt: "Answer the patient clearly in plain English.",
      formalProtocolText: "Formal argument-graph protocol v1.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      dryRun: true,
    });

    expect(res.parityProblems).toEqual([]);
    expect(res.formatProblems).toEqual([]);
    expect(res.ledgers).toHaveLength(12);
    expect(res.blindAnswers).toHaveLength(12);
    expect(res.verifierRuns).toBe(3);

    // Verify configs: Opus 5.6 medium, raised budget, exact MCP mode split
    for (const cfg of res.configs) {
      expect(cfg.model).toBe(DEFAULT_ABLATION_MODEL);
      expect(cfg.effort).toBe(DEFAULT_ABLATION_EFFORT);
      expect(cfg.budget).toEqual(FORMAL_ABLATION_BUDGET);
      if (cfg.arm === "evidence_only" || cfg.arm === "evidence_plus_review") {
        expect(cfg.mcpMode).toBe("evidence-only");
        expect(cfg.mcpServer?.args).toContain("evidence-only");
      } else if (cfg.arm === "evidence_plus_formal") {
        expect(cfg.mcpMode).toBe("formal");
        expect(cfg.mcpServer?.args).toContain("formal");
      } else {
        expect(cfg.mcpMode).toBe("none");
        expect(cfg.mcpServer).toBeNull();
      }
    }

    // Verify blind-answers.json has no arm names anywhere
    const blindRaw = readFileSync(path.join(res.blindDir, "blind-answers.json"), "utf8");
    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      expect(blindRaw).not.toContain(arm);
    }

    // Verify arm-key file is written separately with 0o600 permissions
    const mode = statSync(armKeyPath).mode & 0o777;
    expect(mode).toBe(0o600);
    const keyParsed = JSON.parse(readFileSync(armKeyPath, "utf8"));
    expect(keyParsed.entries).toHaveLength(12);
  });

  it("executes Arm-3 self-review loop up to 3 rounds with the exact preregistered prompt", async () => {
    const dir = makeTempDir("ablation-arm3-");
    const reviewPromptsSeen: string[] = [];
    let arm3Round = 0;

    const adapter = mockAdapter((call: Call) => {
      const arm = call.ref.arm;
      if (arm === "evidence_plus_review" && call.prompt.startsWith(ARM3_SELF_REVIEW_PROMPT)) {
        arm3Round++;
        reviewPromptsSeen.push(call.prompt);
        return {
          status: "ok",
          turns: 1,
          toolCalls: [okWebSearch(call.ref.caseId)],
          rawOutput: wrap(makeProse(500, `Revised draft after review round ${arm3Round}.`)),
          outputText: wrap(makeProse(500, `Revised draft after review round ${arm3Round}.`)),
        };
      }
      return {
        status: "ok",
        turns: 2,
        toolCalls: [
          okWebSearch(call.ref.caseId),
          ...(arm === "evidence_plus_formal"
            ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
            : []),
        ],
        rawOutput: wrap(makeProse(500, `Initial draft for ${call.ref.caseId}.`)),
        outputText: wrap(makeProse(500, `Initial draft for ${call.ref.caseId}.`)),
      };
    });

    const res = await runFormalAblation({
      runId: "arm3-test",
      outDir: path.join(dir, "run"),
      cases: makeCases(1),
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter,
    });

    expect(res.parityProblems).toEqual([]);
    expect(res.formatProblems).toEqual([]);
    expect(arm3Round).toBe(3);
    expect(res.arm3ReviewCounts["dev-01"]).toBe(3);
    expect(reviewPromptsSeen).toHaveLength(3);
    for (const p of reviewPromptsSeen) {
      expect(p.startsWith(ARM3_SELF_REVIEW_PROMPT)).toBe(true);
    }
    const arm3Key = res.armKey.entries.find((e) => e.arm === "evidence_plus_review")!;
    const arm3Blind = res.blindAnswers.find((a) => a.answerId === arm3Key.answerId)!;
    expect(arm3Blind.text).toContain("Revised draft after review round 3.");
  });

  it("issues 1 mechanical format-repair turn for word count, missing tags, and forbidden tool/graph mentions", async () => {
    const dir = makeTempDir("ablation-fmt-");
    const repairFaultsSeen: Record<string, string> = {};

    const adapter = mockAdapter((call: Call) => {
      const arm = call.ref.arm!;
      if (call.prompt.startsWith("Mechanical format fault only")) {
        repairFaultsSeen[arm] = call.prompt;
        const fixed = wrap(makeProse(500, `Repaired clean clinical answer for ${call.ref.caseId}.`));
        return { status: "ok", turns: 1, toolCalls: [], rawOutput: fixed, outputText: fixed };
      }

      let raw: string;
      if (arm === "evidence_only") {
        // Word count too short (380 words)
        raw = wrap(makeProse(380, "Short clinical draft."));
      } else if (arm === "evidence_plus_formal") {
        // Missing <final_answer> tags
        raw = makeProse(500, "Draft without envelope tags.");
      } else if (arm === "web_only") {
        // Forbidden tool/graph mention inside <final_answer>
        raw = wrap(makeProse(500, "I ran verify_argument_graph and checked the argument graph for this patient."));
      } else {
        // Arm 3: clean
        raw = wrap(makeProse(500, "Clean clinical draft."));
      }

      return {
        status: "ok",
        turns: 2,
        toolCalls: [
          okWebSearch(call.ref.caseId),
          ...(arm === "evidence_plus_formal"
            ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
            : []),
        ],
        rawOutput: raw,
        outputText: raw,
      };
    });

    const res = await runFormalAblation({
      runId: "fmt-repair-test",
      outDir: path.join(dir, "run"),
      cases: makeCases(1),
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter,
    });

    expect(res.parityProblems).toEqual([]);
    expect(res.formatProblems).toEqual([]);
    expect(repairFaultsSeen.evidence_only).toMatch(/outside required 450-550 words/);
    expect(repairFaultsSeen.evidence_plus_formal).toMatch(/missing or malformed <final_answer>/);
    expect(repairFaultsSeen.web_only).toMatch(/forbidden tool\/graph\/product mention/);
    expect(repairFaultsSeen.evidence_plus_review).toBeUndefined();
  });

  it("repairs >50-word within-case spread by asking the answer furthest from 500 words to adjust", async () => {
    const dir = makeTempDir("ablation-spread-");
    const spreadRepairedArms: FormalAblationArmId[] = [];

    const initialWords: Record<FormalAblationArmId, number> = {
      evidence_only: 460,          // |460 - 500| = 40
      evidence_plus_formal: 545,   // |545 - 500| = 45 (furthest from 500! spread = 85 > 50)
      evidence_plus_review: 500,
      web_only: 495,
    };

    const adapter = mockAdapter((call: Call) => {
      const arm = call.ref.arm as FormalAblationArmId;
      if (call.prompt.includes("within-case length spread limit")) {
        spreadRepairedArms.push(arm);
        const adjusted = wrap(makeProse(500, "Spread-adjusted clinical answer."));
        return { status: "ok", turns: 1, toolCalls: [], rawOutput: adjusted, outputText: adjusted };
      }
      const raw = wrap(makeProse(initialWords[arm], `Initial ${initialWords[arm]}-word draft.`));
      return {
        status: "ok",
        turns: 2,
        toolCalls: [
          okWebSearch(call.ref.caseId),
          ...(arm === "evidence_plus_formal"
            ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
            : []),
        ],
        rawOutput: raw,
        outputText: raw,
      };
    });

    const res = await runFormalAblation({
      runId: "spread-repair-test",
      outDir: path.join(dir, "run"),
      cases: makeCases(1),
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter,
    });

    expect(spreadRepairedArms).toEqual(["evidence_plus_formal"]);
    expect(res.formatProblems).toEqual([]);
    expect(res.parityProblems).toEqual([]);
  });

  it("voids blocked-host attempts with 1 retry, leaves persistent failures as empty answers, and flags graph-field leaks", async () => {
    const dir = makeTempDir("ablation-blocked-");

    const adapter = mockAdapter((call: Call) => {
      const arm = call.ref.arm!;
      const attempt = call.ref.attempt;
      const clean = wrap(makeProse(500));

      // web_only hits blocked host on attempt 1, succeeds on retry (attempt 2)
      if (arm === "web_only" && attempt === 1) {
        return {
          status: "ok",
          turns: 2,
          toolCalls: [
            {
              name: "WebSearch",
              input: "site:onco.jlast.io trial",
              startedAt: "2026-12-25T10:00:00.000Z",
              latencyMs: 5,
              status: "ok",
              resultUrls: ["https://onco.jlast.io/trials/crown"],
            },
          ],
          rawOutput: clean,
          outputText: clean,
        };
      }

      // evidence_plus_review hits blocked host on BOTH attempts -> stays empty ("")
      if (arm === "evidence_plus_review") {
        return {
          status: "ok",
          turns: 2,
          toolCalls: [
            {
              name: "WebFetch",
              input: "https://onco.cc/trials/crown",
              startedAt: "2026-12-25T10:00:00.000Z",
              latencyMs: 5,
              status: "ok",
              resultUrls: ["https://onco.cc/trials/crown"],
            },
          ],
          rawOutput: clean,
          outputText: clean,
        };
      }

      // evidence_only receives a leaked graph field in an OnCo tool reply
      const transcript =
        arm === "evidence_only"
          ? [
              JSON.stringify({ type: "assistant", message: { content: [{ type: "tool_use", id: "t1", name: "mcp__onco__get_clinical_dossier", input: {} }] } }),
              JSON.stringify({ type: "user", message: { content: [{ type: "tool_result", tool_use_id: "t1", content: '{"openObjections":[{"id":"o1"}]}' }] } }),
            ].join("\n")
          : undefined;

      return {
        status: "ok",
        turns: 2,
        toolCalls: [
          okWebSearch(call.ref.caseId),
          ...(arm === "evidence_plus_formal"
            ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
            : []),
        ],
        rawOutput: clean,
        outputText: clean,
        transcript,
      };
    });

    const res = await runFormalAblation({
      runId: "blocked-leak-test",
      outDir: path.join(dir, "run"),
      cases: makeCases(1),
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter,
    });

    // web_only retried once and succeeded on attempt 2
    const webLedger = res.ledgers.find((l) => l.arm === "web_only")!;
    expect(webLedger.attempts).toHaveLength(2);
    expect(webLedger.attempts[0].status).toBe("rejected");
    expect(webLedger.attempts[0].error).toMatch(/blocked host/);
    expect(webLedger.attempts[1].status).toBe("ok");

    // evidence_plus_review failed both attempts -> empty answer ("")
    const arm3Ledger = res.ledgers.find((l) => l.arm === "evidence_plus_review")!;
    expect(arm3Ledger.attempts).toHaveLength(2);
    expect(arm3Ledger.attempts[1].status).toBe("rejected");
    expect(res.emptyCountsByArm.evidence_plus_review).toBe(1);
    const arm3Key = res.armKey.entries.find((e) => e.arm === "evidence_plus_review")!;
    expect(arm3Key.empty).toBe(true);
    const arm3Blind = res.blindAnswers.find((a) => a.answerId === arm3Key.answerId)!;
    expect(arm3Blind.text).toBe("");
    expect(arm3Blind.empty).toBe(true);

    // evidence_only recorded the leaked graph field and checkFormalRuns flagged it
    const eLedger = res.ledgers.find((l) => l.arm === "evidence_only")!;
    expect(eLedger.leakedGraphFields.length).toBeGreaterThan(0);
    expect(res.parityProblems.some((p) => p.includes("graph fields served outside evidence_plus_formal"))).toBe(true);
  });
});

describe("review fixes", () => {
  const options = (dir: string, over: object = {}) => ({
    runId: "r", outDir: path.join(dir, "run"), cases: makeCases(1), basePrompt: "Shared writing rules.",
    formalProtocolText: "Formal protocol.", reviewProtocolText: ARM3_SELF_REVIEW_PROMPT, dryRun: true, ...over,
  });
  const reply = (call: Call, over: object = {}) => ({
    toolCalls: [okWebSearch(call.ref.caseId)], rawOutput: wrap(makeProse(500)), outputText: wrap(makeProse(500)), ...over,
  });

  it("makes blind ids that public facts cannot undo, and keeps arm names out of the auditors' directory", async () => {
    const dir = makeTempDir("ablation-blind-");
    const res = await runFormalAblation(options(dir));
    expect(res.armKey.blindingSalt).toMatch(/^[0-9a-f]{64}$/);
    for (const e of res.armKey.entries) {
      expect(e.answerId).not.toBe(auditAnswerId("r", e.caseId, e.arm));
      expect(e.answerId).toBe(saltedAnswerId(res.armKey.blindingSalt, "r", e.caseId, e.arm));
    }
    expect(readdirSync(res.blindDir)).toEqual(["blind-answers.json"]);
    for (const name of readdirSync(res.outDir)) {
      expect(readFileSync(path.join(res.blindDir, "blind-answers.json"), "utf8")).not.toContain(res.armKey.blindingSalt);
      if (name.endsWith(".json")) expect(readFileSync(path.join(res.outDir, name), "utf8")).not.toContain(res.armKey.blindingSalt);
    }
  });

  it("never overwrites a run or its key, nests the packet with the key, or takes another review instruction", async () => {
    const dir = makeTempDir("ablation-again-");
    const res = await runFormalAblation(options(dir));
    await expect(runFormalAblation(options(dir))).rejects.toThrow(/never resumed or overwritten/);
    await expect(runFormalAblation(options(dir, { outDir: path.join(dir, "b"), armKeyPath: res.armKeyPath }))).rejects.toThrow(/refusing to overwrite/);
    await expect(runFormalAblation(options(dir, { outDir: path.join(dir, "c"), blindDir: path.join(dir, "c", "blind") }))).rejects.toThrow(/directory of its own/);
    await expect(runFormalAblation(options(dir, { outDir: path.join(dir, "d"), reviewProtocolText: "Try harder." }))).rejects.toThrow(/preregistered instruction/);
  });

  it("drafts arm 3 like the control, then reviews under the shared rules on what is left of one time budget", async () => {
    const calls: Call[] = [];
    let round = 0;
    const res = await runFormalAblation(options(makeTempDir("ablation-time-"), {
      dryRun: false,
      adapter: mockAdapter((call) => {
        if (call.ref.arm === "evidence_plus_review") calls.push(call);
        const text = wrap(makeProse(500, `Draft ${round++}.`));
        return reply(call, { latencyMs: 500_000, rawOutput: text, outputText: text });
      }),
    }));
    expect(calls[0].skill).toBeNull();
    expect(calls[0].prompt).not.toContain(ARM3_SELF_REVIEW_PROMPT);
    // 500 s of drafting and 500 s of review leave 200 s; one more round ends the attempt over its ceiling, so it is retried.
    expect(calls.slice(1, 3).map((c) => c.budget.timeoutMs)).toEqual([700_000, 200_000]);
    for (const c of calls.slice(1, 3)) expect(c.prompt).toContain("Shared writing rules.");
    const ledger = res.ledgers.find((l) => l.arm === "evidence_plus_review")!;
    expect(ledger.attempts.map((a) => a.error)).toEqual(["exceeded the timeout", "exceeded the timeout"]);
    // A rejected attempt is an empty answer, not a parity failure that would void the other 191.
    expect(res.parityProblems).toEqual([]);
  });

  it("retries an answer written without a successful web search", async () => {
    const res = await runFormalAblation(options(makeTempDir("ablation-search-"), {
      dryRun: false,
      adapter: mockAdapter((call) => reply(call, call.ref.arm === "web_only" && call.ref.attempt === 1 ? { toolCalls: [] } : {})),
    }));
    const web = res.ledgers.find((l) => l.arm === "web_only")!;
    expect(web.attempts.map((a) => a.status)).toEqual(["rejected", "ok"]);
    expect(web.attempts[0].error).toBe("no successful web search");
    expect(res.parityProblems).toEqual([]);
  });
});

describe("bounded concurrency, crash-safe resume, and dev-12 readiness gate", () => {
  it("runs cases with bounded concurrency while preserving seeded per-case arm order and rejecting invalid limits", async () => {
    const dir = makeTempDir("ablation-conc-");
    await expect(
      runFormalAblation({
        runId: "bad-conc",
        outDir: path.join(dir, "bad0"),
        cases: makeCases(2),
        basePrompt: "Base.",
        formalProtocolText: "Formal.",
        reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
        dryRun: true,
        concurrency: 0,
      }),
    ).rejects.toThrow(/--concurrency/);
    await expect(
      runFormalAblation({
        runId: "bad-conc",
        outDir: path.join(dir, "bad4"),
        cases: makeCases(2),
        basePrompt: "Base.",
        formalProtocolText: "Formal.",
        reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
        dryRun: true,
        concurrency: 4,
      }),
    ).rejects.toThrow(/--concurrency/);

    let active = 0;
    let maxActive = 0;
    const armOrderSeen: Record<string, FormalAblationArmId[]> = {};

    const adapter = {
      provider: "mock",
      async run(call: Call) {
        active++;
        maxActive = Math.max(maxActive, active);
        const arm = call.ref.arm as FormalAblationArmId;
        if (!call.prompt.startsWith(ARM3_SELF_REVIEW_PROMPT) && !call.prompt.startsWith("Mechanical format fault only")) {
          (armOrderSeen[call.ref.caseId] ??= []).push(arm);
        }
        await new Promise((r) => setTimeout(r, 10));
        active--;
        const text = wrap(makeProse(500, `Answer for ${call.ref.caseId}.`));
        return {
          status: "ok" as const,
          error: null,
          turns: 2,
          tokens: { input: 100, cacheRead: 0, cacheWrite: 0, output: 600 },
          toolCalls: [
            okWebSearch(call.ref.caseId),
            ...(arm === "evidence_plus_formal"
              ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
              : []),
          ],
          rawOutput: text,
          outputText: text,
          latencyMs: 10,
        };
      },
    };

    const res = await runFormalAblation({
      runId: "conc-run",
      outDir: path.join(dir, "run"),
      cases: makeCases(4),
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter,
      concurrency: 2,
    });

    expect(res.parityProblems).toEqual([]);
    expect(res.formatProblems).toEqual([]);
    expect(maxActive).toBe(2);
    for (const c of makeCases(4)) {
      expect(armOrderSeen[c.caseId]).toEqual(interleaveArmsForCase(c.caseId));
    }
  });

  it("resumes crash-safely by skipping completed valid answers, repairing missing/corrupt ones, and preserving blindingSalt", async () => {
    const dir = makeTempDir("ablation-resume-");
    const outDir = path.join(dir, "run");
    const armKeyPath = path.join(dir, "run.arm-key.json");
    const cases = makeCases(2);

    // 1. Run a complete baseline
    const first = await runFormalAblation({
      runId: "resume-test",
      outDir,
      armKeyPath,
      cases,
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      dryRun: true,
      concurrency: 2,
    });
    const originalSalt = first.armKey.blindingSalt;

    // 2. Without --resume, refuses to overwrite
    await expect(
      runFormalAblation({
        runId: "resume-test",
        outDir,
        armKeyPath,
        cases,
        basePrompt: "Base prompt.",
        formalProtocolText: "Formal protocol.",
        reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
        dryRun: true,
      }),
    ).rejects.toThrow(/never resumed or overwritten/);

    // 3. Simulate crash: delete dev-02/web_only ledger and corrupt dev-01/evidence_only ledger
    rmSync(path.join(outDir, "ledgers", "dev-02__web_only__1.json"));
    writeFileSync(path.join(outDir, "ledgers", "dev-01__evidence_only__1.json"), "{truncated json", "utf8");

    const callsOnResume: string[] = [];
    const resumeAdapter = mockAdapter((call: Call) => {
      callsOnResume.push(`${call.ref.caseId}:${call.ref.arm}`);
      const arm = call.ref.arm as FormalAblationArmId;
      const text = wrap(makeProse(500, `Resumed answer for ${call.ref.caseId}.`));
      return {
        status: "ok",
        turns: 2,
        toolCalls: [
          okWebSearch(call.ref.caseId),
          ...(arm === "evidence_plus_formal"
            ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
            : []),
        ],
        rawOutput: text,
        outputText: text,
      };
    });

    const resumed = await runFormalAblation({
      runId: "resume-test",
      outDir,
      armKeyPath,
      cases,
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter: resumeAdapter,
      concurrency: 2,
      resume: true,
    });

    expect(resumed.parityProblems).toEqual([]);
    expect(resumed.formatProblems).toEqual([]);
    expect(resumed.resumedCount).toBe(6);
    expect(callsOnResume.sort()).toEqual(["dev-01:evidence_only", "dev-02:web_only"]);
    expect(resumed.armKey.blindingSalt).toBe(originalSalt);
    // Blind answer IDs stay identical because blindingSalt was preserved
    expect(resumed.blindAnswers.map((a) => a.answerId)).toEqual(first.blindAnswers.map((a) => a.answerId));
    // blindingSalt never leaks into blindDir or outDir
    expect(readFileSync(path.join(resumed.blindDir, "blind-answers.json"), "utf8")).not.toContain(originalSalt);
    expect(readFileSync(path.join(outDir, "summary.json"), "utf8")).not.toContain(originalSalt);

    // 4. Resuming an already-complete run makes ZERO adapter calls
    const zeroCalls: Call[] = [];
    const secondResume = await runFormalAblation({
      runId: "resume-test",
      outDir,
      armKeyPath,
      cases,
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter: mockAdapter((call) => {
        zeroCalls.push(call);
        return { status: "error", error: "should not be called" };
      }),
      resume: true,
    });
    expect(zeroCalls).toHaveLength(0);
    expect(secondResume.resumedCount).toBe(8);

    // 5. Edited cases cannot join a run begun with the old ones
    await expect(
      runFormalAblation({
        runId: "resume-test", outDir, armKeyPath, cases: [{ ...cases[0], input: "Edited." }, cases[1]], basePrompt: "Base prompt.",
        formalProtocolText: "Formal protocol.", reviewProtocolText: ARM3_SELF_REVIEW_PROMPT, dryRun: true, resume: true,
      }),
    ).rejects.toThrow(/inputs\.json/);

    // 6. A crash between checkpoint and ledger: the ledger's own answer stands, not the unrecorded repair
    const cpPath = path.join(outDir, "checkpoints", "dev-01__web_only__1.json");
    const cp = JSON.parse(readFileSync(cpPath, "utf8"));
    writeFileSync(cpPath, JSON.stringify({ ...cp, answerSha256: sha256("other text"), spreadRepairUsed: true }), "utf8");
    writeFileSync(path.join(outDir, "blobs", `${sha256("other text")}.txt`), "other text", "utf8");
    const afterCrash = await runFormalAblation({
      runId: "resume-test", outDir, armKeyPath, cases, basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.", reviewProtocolText: ARM3_SELF_REVIEW_PROMPT, dryRun: true, resume: true,
    });
    expect(afterCrash.blindAnswers).toEqual(secondResume.blindAnswers);
    expect(afterCrash.armKey.createdAt).toBe(first.armKey.createdAt);
  });

  it("checks all 5 dev-12 readiness gate lines (pass and fail cases)", async () => {
    const dir = makeTempDir("ablation-gate-");
    const cases = makeCases(12);

    const makeDev12Adapter = (opts: {
      graphRetrievedCases: number;
      skipVerifierCase?: string;
      capHitCases?: { arm: FormalAblationArmId; caseIds: string[] };
      skipArm3ReviewCase?: string;
      wideSpreadCase?: string;
    }) => {
      let roundCounter = 0;
      return mockAdapter((call: Call) => {
        const arm = call.ref.arm as FormalAblationArmId;
        const caseIdx = Number(call.ref.caseId.replace("dev-", ""));
        const isReview = arm === "evidence_plus_review" && call.prompt.startsWith(ARM3_SELF_REVIEW_PROMPT);
        const isSpreadRepair = call.prompt.includes("within-case length spread limit");

        if (opts.skipArm3ReviewCase === call.ref.caseId && isReview) {
          // Return identical text on round 1 -> actually still completes 1 round; to simulate 0 review rounds,
          // exhaust turns on initial draft below.
        }

        const hitCap = Boolean(opts.capHitCases && opts.capHitCases.arm === arm && opts.capHitCases.caseIds.includes(call.ref.caseId));
        if (hitCap) {
          return { status: "timeout", error: "timed out after 1200000 ms", turns: 10, toolCalls: [okWebSearch(call.ref.caseId)], latencyMs: 1_200_001 };
        }

        const words =
          opts.wideSpreadCase === call.ref.caseId
            ? arm === "evidence_only" ? 450 : arm === "web_only" ? 550 : 500
            : 500;
        const text = wrap(makeProse(words, `Dev12 ${call.ref.caseId} ${isReview ? `rev-${roundCounter++}` : "draft"}.`));

        const toolCalls: ToolCall[] = isSpreadRepair
          ? []
          : [
              okWebSearch(call.ref.caseId),
              ...(arm === "evidence_plus_formal"
                ? [
                    {
                      name: "mcp__onco__get_graph_claims",
                      input: JSON.stringify({ query: call.ref.caseId }),
                      startedAt: "2026-12-25T10:00:00.500Z",
                      latencyMs: 5,
                      status: "ok" as const,
                      resultUrls: [],
                    },
                    ...(opts.skipVerifierCase === call.ref.caseId
                      ? []
                      : [
                          {
                            name: VERIFIER_TOOL,
                            input: JSON.stringify({ graph: { claims: [] } }),
                            startedAt: "2026-12-25T10:00:01.000Z",
                            latencyMs: 5,
                            status: "ok" as const,
                            resultUrls: [],
                          },
                        ]),
                  ]
                : []),
            ];

        const retrieved = caseIdx <= opts.graphRetrievedCases;
        const transcript =
          arm === "evidence_plus_formal" && !isSpreadRepair
            ? [
                JSON.stringify({ type: "assistant", message: { content: [{ type: "tool_use", id: "g1", name: "mcp__onco__get_graph_claims", input: {} }] } }),
                JSON.stringify({
                  type: "user",
                  message: {
                    content: [
                      {
                        type: "tool_result",
                        tool_use_id: "g1",
                        // The CLI sends a list of text parts, and a covered reply may quote "not covered" inside.
                        content: [{ type: "text", text: retrieved ? '{"covered":true,"claims":[{"id":"c1","statement":"not covered by the label"}]}' : '{"covered":false,"claims":[]}' }],
                      },
                    ],
                  },
                }),
              ].join("\n")
            : undefined;

        // If wideSpreadCase is set, keep the original word count on spread repair so spread stays > 50
        const replyText = text;
        const turns = opts.skipArm3ReviewCase === call.ref.caseId && arm === "evidence_plus_review" ? FORMAL_ABLATION_BUDGET.maxTurns : 2;

        return {
          status: "ok",
          turns,
          tokens: { input: 300, cacheRead: 0, cacheWrite: 0, output: 700 },
          toolCalls,
          rawOutput: replyText,
          outputText: replyText,
          latencyMs: 1000,
          transcript,
        };
      });
    };

    // Pass case: 12/12 verifier, 9/12 graph retrieval, 0 cap hits, 12/12 arm 3 review, 12/12 spread compliant
    const passOut = path.join(dir, "pass-run");
    await runFormalAblation({
      runId: "dev12-pass",
      outDir: passOut,
      cases,
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter: makeDev12Adapter({ graphRetrievedCases: 9 }),
      concurrency: 3,
    });
    const formalMcpDir = path.join(dir, "formal-mcp");
    mkdirSync(formalMcpDir);
    for (const f of ["verifier.ts", "evaluator.ts", "edition-store.ts"]) writeFileSync(path.join(formalMcpDir, f), f);
    const writeReceipt = (name: string, over: object) => {
      const file = path.join(dir, name);
      writeFileSync(file, JSON.stringify({
        sha256: { verifier: sha256("verifier.ts"), evaluator: sha256("evaluator.ts"), store: sha256("edition-store.ts") },
        overall: { caught: 32, faults: 40, falseAlarms: 4, sound: 40 },
        perCheck: Array.from({ length: 7 }, (_, i) => ({ name: `check-${i}`, faults: 5 })),
        ...over,
      }));
      return file;
    };
    const verifierCalibrationPath = writeReceipt("receipt.json", {});
    const passGate = checkReadinessGate(passOut, { verifierCalibrationPath, formalMcpDir });
    expect(passGate.failures).toEqual([]);
    expect(passGate.passed).toBe(true);
    expect(passGate.totalCases).toBe(12);
    expect(passGate.checks.formalVerifierCompleted).toEqual({ passed: true, actual: 12, required: 12, failingCaseIds: [] });
    expect(passGate.checks.formalGraphRetrieval.passed).toBe(true);
    expect(passGate.checks.formalGraphRetrieval.actual).toBe(9);
    expect(passGate.checks.capHitsPerArm.passed).toBe(true);
    expect(passGate.checks.arm3ReviewPerformed).toEqual({ passed: true, actual: 12, required: 12, failingCaseIds: [] });
    expect(passGate.checks.wordSpreadCompliance.passed).toBe(true);
    expect(passGate.metricsByArm.evidence_plus_formal.turns.median).toBeGreaterThan(0);
    expect(passGate.metricsByArm.evidence_plus_formal.outputTokens.total).toBeGreaterThan(0);

    // Without a receipt, with false alarms over 10%, or with a verifier changed since, line 2 fails
    expect(checkReadinessGate(passOut).failures.join()).toMatch(/line 2 .*no verifier calibration receipt/);
    const noisy = writeReceipt("noisy.json", { overall: { caught: 53, faults: 57, falseAlarms: 7, sound: 50 } });
    expect(checkReadinessGate(passOut, { verifierCalibrationPath: noisy, formalMcpDir }).failures.join()).toMatch(/false alarms on 7\/50/);
    writeFileSync(path.join(formalMcpDir, "verifier.ts"), "changed");
    expect(checkReadinessGate(passOut, { verifierCalibrationPath, formalMcpDir }).failures.join()).toMatch(/verifier\.ts has changed/);

    // A run that lost a ledger is not twelve complete cases
    rmSync(path.join(passOut, "ledgers", "dev-12__web_only__1.json"));
    expect(checkReadinessGate(passOut, { verifierCalibrationPath, formalMcpDir }).failures.join()).toMatch(/dev-12\/web_only\/1: no ledger/);

    // Fail case: fails lines 1, 2, 3, 4, and 5 simultaneously
    const failOut = path.join(dir, "fail-run");
    await runFormalAblation({
      runId: "dev12-fail",
      outDir: failOut,
      cases,
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter: makeDev12Adapter({
        graphRetrievedCases: 7, // < 8/12 -> line 3 fails
        skipVerifierCase: "dev-01", // 11/12 -> line 1 fails
        capHitCases: { arm: "web_only", caseIds: ["dev-02", "dev-03"] }, // 2/12 -> line 4 fails
        skipArm3ReviewCase: "dev-04", // 0 review rounds -> line 5 fails
        wideSpreadCase: "dev-05", // > 50 word spread -> reported
      }),
      concurrency: 3,
    });
    const failGate = checkReadinessGate(failOut);
    expect(failGate.passed).toBe(false);
    expect(failGate.checks.formalVerifierCompleted.passed).toBe(false);
    expect(failGate.checks.formalVerifierCompleted.failingCaseIds).toEqual(["dev-01"]);
    expect(failGate.checks.formalGraphRetrieval.passed).toBe(false);
    expect(failGate.checks.formalGraphRetrieval.actual).toBe(7);
    expect(failGate.checks.capHitsPerArm.passed).toBe(false);
    expect(failGate.checks.capHitsPerArm.failingArms).toContain("web_only");
    expect(failGate.checks.arm3ReviewPerformed.passed).toBe(false);
    expect(failGate.checks.arm3ReviewPerformed.failingCaseIds).toEqual(["dev-04"]);
    expect(failGate.checks.wordSpreadCompliance.passed).toBe(false);
    expect(failGate.failures.length).toBeGreaterThanOrEqual(5);
  });
});

describe("shared remaining budget, Arm-3 reserve guards, and word-count aim parity", () => {
  const makeToolCalls = (caseId: string, n: number): ToolCall[] =>
    Array.from({ length: n }, (_, i) =>
      i === 0
        ? okWebSearch(caseId)
        : {
            name: "mcp__onco__get_clinical_dossier",
            input: JSON.stringify({ query: `${caseId}-${i}` }),
            startedAt: "2026-12-25T10:00:00.000Z",
            latencyMs: 5,
            status: "ok" as const,
            resultUrls: [],
          },
    );

  it("subtracts turns, tool calls, output tokens, and latency in remaining() across Arm-3 review and format repair", async () => {
    const dir = makeTempDir("ablation-rem-");
    const arm3Calls: Call[] = [];

    const adapter = mockAdapter((call: Call) => {
      const arm = call.ref.arm as FormalAblationArmId;
      if (arm === "evidence_plus_review") {
        arm3Calls.push(call);
        if (call.prompt.startsWith("Mechanical format fault only")) {
          const fixed = wrap(makeProse(500, "Repaired Arm-3 answer."));
          return {
            status: "ok",
            turns: 1,
            tokens: { input: 200, cacheRead: 0, cacheWrite: 0, output: 800 },
            toolCalls: [],
            latencyMs: 10_000,
            rawOutput: fixed,
            outputText: fixed,
          };
        }
        if (call.prompt.startsWith(ARM3_SELF_REVIEW_PROMPT)) {
          // Round 1 uses 30 turns, 25 tool calls, 10k output tokens, 200s -> leaves 10 turns (< 16 + 4), so Round 2 must not start.
          const oversized = wrap(makeProse(560, "Oversized reviewed draft."));
          return {
            status: "ok",
            turns: 30,
            tokens: { input: 500, cacheRead: 0, cacheWrite: 0, output: 10_000 },
            toolCalls: makeToolCalls(call.ref.caseId, 25),
            latencyMs: 200_000,
            rawOutput: oversized,
            outputText: oversized,
          };
        }
        // Initial draft uses 20 turns, 18 tool calls, 8k output tokens, 100s
        const draft = wrap(makeProse(500, "Initial Arm-3 draft."));
        return {
          status: "ok",
          turns: 20,
          tokens: { input: 400, cacheRead: 0, cacheWrite: 0, output: 8_000 },
          toolCalls: makeToolCalls(call.ref.caseId, 18),
          latencyMs: 100_000,
          rawOutput: draft,
          outputText: draft,
        };
      }

      const clean = wrap(makeProse(500, `Clean ${arm} answer.`));
      return {
        status: "ok",
        turns: 2,
        tokens: { input: 200, cacheRead: 0, cacheWrite: 0, output: 700 },
        toolCalls: [
          okWebSearch(call.ref.caseId),
          ...(arm === "evidence_plus_formal"
            ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
            : []),
        ],
        latencyMs: 1_000,
        rawOutput: clean,
        outputText: clean,
      };
    });

    const res = await runFormalAblation({
      runId: "remaining-budget-test",
      outDir: path.join(dir, "run"),
      cases: makeCases(1),
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter,
    });

    expect(res.parityProblems).toEqual([]);
    expect(res.formatProblems).toEqual([]);
    expect(res.arm3ReviewCounts["dev-01"]).toBe(1);

    const arm3Ledger = res.ledgers.find((l) => l.arm === "evidence_plus_review")!;
    expect(arm3Ledger.attempts).toHaveLength(1);
    expect(arm3Ledger.attempts[0].status).toBe("ok");

    // 3 calls total: initial draft, review round 1 (round 2 skipped cleanly), format repair
    expect(arm3Calls).toHaveLength(3);

    const reviewCall = arm3Calls[1];
    expect(reviewCall.prompt.startsWith(ARM3_SELF_REVIEW_PROMPT)).toBe(true);
    expect(reviewCall.prompt).toContain("42 tool calls");
    expect(reviewCall.prompt).toContain("36 turns");
    expect(FORMAT_REPAIR_RESERVE_TURNS).toBe(4);
    expect(MIN_REVIEW_TURNS).toBe(16);
    expect(MIN_REVIEW_TOOL_CALLS).toBe(12);
    expect(MIN_REVIEW_TURNS + FORMAT_REPAIR_RESERVE_TURNS).toBe(20);
    expect(reviewCall.budget).toEqual({
      ...FORMAL_ABLATION_BUDGET,
      maxTurns: FORMAL_ABLATION_BUDGET.maxTurns - 20 - FORMAT_REPAIR_RESERVE_TURNS,
      maxToolCalls: FORMAL_ABLATION_BUDGET.maxToolCalls - 18,
      maxOutputTokens: FORMAL_ABLATION_BUDGET.maxOutputTokens - 8_000 - FORMAT_REPAIR_RESERVE_TOKENS,
      timeoutMs: FORMAL_ABLATION_BUDGET.timeoutMs - 100_000,
    });

    const repairCall = arm3Calls[2];
    expect(repairCall.prompt).toContain("aim for 490 to 510 words");
    expect(repairCall.budget).toEqual({
      ...FORMAL_ABLATION_BUDGET,
      maxTurns: FORMAL_ABLATION_BUDGET.maxTurns - 50,
      maxToolCalls: FORMAL_ABLATION_BUDGET.maxToolCalls - 43,
      maxOutputTokens: FORMAL_ABLATION_BUDGET.maxOutputTokens - 18_000,
      timeoutMs: FORMAL_ABLATION_BUDGET.timeoutMs - 300_000,
    });
  });

  it.each([
    {
      name: "remaining turns below reserve threshold",
      round1: { turns: FORMAL_ABLATION_BUDGET.maxTurns - 2 - (MIN_REVIEW_TURNS + FORMAT_REPAIR_RESERVE_TURNS - 1), toolCalls: 2, outputTokens: 1_000 },
    },
    {
      name: "remaining tool calls below reserve threshold",
      round1: { turns: 5, toolCalls: FORMAL_ABLATION_BUDGET.maxToolCalls - 1 - (MIN_REVIEW_TOOL_CALLS - 1), outputTokens: 1_000 },
    },
    {
      name: "remaining output tokens below reserve threshold",
      round1: { turns: 5, toolCalls: 2, outputTokens: FORMAL_ABLATION_BUDGET.maxOutputTokens - 1_000 - (MIN_REVIEW_OUTPUT_TOKENS + FORMAT_REPAIR_RESERVE_TOKENS - 1) },
    },
  ])("stops Arm-3 review loop cleanly before round 2 when $name", async ({ round1 }) => {
    const dir = makeTempDir("ablation-stop-");
    let reviewCalls = 0;

    const adapter = mockAdapter((call: Call) => {
      const arm = call.ref.arm as FormalAblationArmId;
      if (arm === "evidence_plus_review" && call.prompt.startsWith(ARM3_SELF_REVIEW_PROMPT)) {
        reviewCalls++;
        const revised = wrap(makeProse(500, `Reviewed round ${reviewCalls}.`));
        return {
          status: "ok",
          turns: round1.turns,
          tokens: { input: 300, cacheRead: 0, cacheWrite: 0, output: round1.outputTokens },
          toolCalls: makeToolCalls(call.ref.caseId, round1.toolCalls),
          latencyMs: 5_000,
          rawOutput: revised,
          outputText: revised,
        };
      }
      const clean = wrap(makeProse(500, `Initial ${arm} draft.`));
      return {
        status: "ok",
        turns: 2,
        tokens: { input: 200, cacheRead: 0, cacheWrite: 0, output: 1_000 },
        toolCalls: [
          okWebSearch(call.ref.caseId),
          ...(arm === "evidence_plus_formal"
            ? [{ name: VERIFIER_TOOL, input: "{}", startedAt: "2026-12-25T10:00:01.000Z", latencyMs: 5, status: "ok" as const, resultUrls: [] }]
            : []),
        ],
        latencyMs: 1_000,
        rawOutput: clean,
        outputText: clean,
      };
    });

    const res = await runFormalAblation({
      runId: "stop-threshold-test",
      outDir: path.join(dir, "run"),
      cases: makeCases(1),
      basePrompt: "Base prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      adapter,
    });

    expect(reviewCalls).toBe(1);
    expect(res.arm3ReviewCounts["dev-01"]).toBe(1);
    const arm3Ledger = res.ledgers.find((l) => l.arm === "evidence_plus_review")!;
    expect(arm3Ledger.attempts).toHaveLength(1);
    expect(arm3Ledger.attempts[0].status).toBe("ok");
    expect(res.parityProblems).toEqual([]);
    expect(res.formatProblems).toEqual([]);
  });

  it("keeps 450-550 acceptance bounds unchanged and applies tightened word-count aim identically across all 4 arms", async () => {
    expect(ABLATION_FORMAT_INSTRUCTION).toContain("between 450 and 550 words");
    expect(ABLATION_FORMAT_INSTRUCTION).toContain("aim for 485 to 515 words so you stay comfortably inside the 450-550 range");

    const repairPrompt = buildFormatRepairPrompt("word count is 551, outside required 450-550 words", "<final_answer>x</final_answer>");
    expect(repairPrompt).toContain("between 450 and 550 words");
    expect(repairPrompt).toContain("aim for 490 to 510 words so it does not overshoot 550 or fall under 450");

    // 450-550 acceptance bounds remain exact
    expect(checkMechanicalFormat(wrap(makeProse(449))).ok).toBe(false);
    expect(checkMechanicalFormat(wrap(makeProse(450))).ok).toBe(true);
    expect(checkMechanicalFormat(wrap(makeProse(550))).ok).toBe(true);
    expect(checkMechanicalFormat(wrap(makeProse(551))).ok).toBe(false);

    // Identical basePrompt across all 4 arms
    const dir = makeTempDir("ablation-aim-parity-");
    const res = await runFormalAblation({
      runId: "aim-parity-test",
      outDir: path.join(dir, "run"),
      cases: makeCases(1),
      basePrompt: "Shared clinical prompt.",
      formalProtocolText: "Formal protocol.",
      reviewProtocolText: ARM3_SELF_REVIEW_PROMPT,
      dryRun: true,
    });
    expect(res.parityProblems).toEqual([]);
    const basePrompts = new Set(res.configs.map((c) => c.basePrompt));
    expect(basePrompts.size).toBe(1);
    expect([...basePrompts][0]).toContain(ABLATION_FORMAT_INSTRUCTION);
  });
});
