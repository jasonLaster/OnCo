/**
 * Offline unit tests for the 4-arm Formal-Reasoning Ablation runner (`ablation-runner.ts`).
 * Zero LLM calls, zero network calls, zero hosted Convex reads.
 */
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { mockAdapter, type Call, type ToolCall } from "./adapters";
import {
  ARM3_SELF_REVIEW_PROMPT,
  DEFAULT_ABLATION_EFFORT,
  DEFAULT_ABLATION_MODEL,
  interleaveArmsForCase,
  runFormalAblation,
} from "./ablation-runner";
import { FORMAL_ABLATION_ARM_IDS, FORMAL_ABLATION_BUDGET, VERIFIER_TOOL, type FormalAblationArmId } from "./parity";
import type { Case } from "./runner";
import { auditAnswerId, saltedAnswerId } from "./schema";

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
