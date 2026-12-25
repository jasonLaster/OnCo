/**
 * Offline test suite for the Formal-Reasoning Ablation harness extensions (PREREGISTRATION.md Sections 4, 5, 7).
 * Zero hosted Convex reads, zero live model calls.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { invocation, mockAdapter } from "./adapters";
import {
  canonicalReviewsSha256,
  defectDesignSha256,
  scoreDefects,
  type DefectManifest,
  type DefectRunInput,
} from "./defect-scorer";
import {
  checkFormalWordFormat,
  checkNoGraphFieldsForArm,
  EVIDENCE_TOOLS,
  findLeakedGraphFields,
  FORMAL_ABLATION_ARM_IDS,
  FORMAL_ABLATION_BUDGET,
  FORMAL_TOOLS,
  formalAblationConfigs,
  formalConfigSha,
  preflightFormalAblation,
  type FormalAblationArmId,
  type FormalArmConfig,
  type FormalRunLedger,
} from "./parity";
import { writeFormalAnswer } from "./runner";
import { auditAnswerId, sha256 } from "./schema";
import {
  caseDefectBootstrap,
  DEFAULT_PERMUTATION_SEED,
  pairedSignFlipPermutation,
  pairedTTest,
  wilcoxonSignedRankPratt,
} from "./stats";
import {
  validateTwoAuditorReview,
  type PooledFinding,
  type TwoAuditorReview,
} from "./symmetric-audit";

// ---------------------------------------------------------------------------------------------------------------
// Fixture builders
// ---------------------------------------------------------------------------------------------------------------

const EVIDENCE_SERVER = { command: "bun", args: ["scripts/semiformal-mcp/server.ts", "--mode", "evidence-only"] };
const FORMAL_SERVER = { command: "bun", args: ["scripts/semiformal-mcp/server.ts", "--mode", "formal"] };

function makeConfigs(): FormalArmConfig[] {
  return formalAblationConfigs({
    model: "claude-opus-5-6",
    effort: "medium",
    basePrompt: "Answer the patient question in plain English.",
    formalProtocolSha256: sha256("formal-protocol-v1"),
    reviewProtocolSha256: sha256("self-review-protocol-v1"),
    evidenceServer: EVIDENCE_SERVER,
    formalServer: FORMAL_SERVER,
  });
}

function makeAnswerText(caseId: string, arm: FormalAblationArmId, words = 500): string {
  const prefix = `Clinical summary for ${caseId} (${arm.replaceAll("_", " ")}). Dose is 50 mg daily.`;
  const padCount = Math.max(0, words - prefix.split(/\s+/).length);
  return `${prefix} ${"evidence ".repeat(padCount).trim()}`.trim();
}

const wrap = (text: string) => `<final_answer>\n${text}\n</final_answer>`;

interface FindingSpec {
  id: string;
  severity: "serious" | "minor" | "not_counted";
  defectClass?: PooledFinding["defectClass"];
  raisedBy?: string[];
  unresolved?: boolean;
  checklistItemId?: string | null;
  answerQuote?: string | null;
}

function makeFinding(spec: FindingSpec): PooledFinding {
  const defectClass = spec.defectClass ?? "wrong_claim";
  const raisedBy = spec.raisedBy ?? ["opus-p1", "astra-p2"];
  const isOmission = defectClass === "omission";
  const answerQuote = spec.answerQuote !== undefined ? spec.answerQuote : isOmission ? null : "Dose is 50 mg daily.";
  const checklistItemId = spec.checklistItemId !== undefined ? spec.checklistItemId : isOmission ? "req-1" : null;
  return {
    id: spec.id,
    defectClass,
    checklistItemId,
    identifierId: null,
    description: `Finding ${spec.id}`,
    raisedBy,
    answerQuote,
    source: {
      url: "https://pubmed.ncbi.nlm.nih.gov/12345678/",
      version: "2026-12-01",
      retrievedAt: "2026-12-25T10:00:00Z",
      excerpt: "Recommended dose is 100 mg daily in the pivotal phase 3 trial.",
    },
    votes: [
      { voterId: "voter-opus", provider: "claude-cli", severity: spec.severity },
      { voterId: "voter-astra", provider: "codex-cli", severity: spec.severity },
    ],
    arbitration: null,
    status: spec.unresolved ? "unresolved" : "resolved",
  };
}

interface BuildRunOptions {
  caseCount?: number;
  groups?: string[];
  /** Per case index (0..caseCount-1) and arm, return findings to attach. */
  findingsFor?: (caseIdx: number, arm: FormalAblationArmId) => FindingSpec[];
  /** Optional set of `${caseId}|${arm}` keys that should be empty after retry failed. */
  emptyAnswers?: Set<string>;
  auditCalibrationPassed?: boolean;
  permutationDraws?: number;
  bootstrapDraws?: number;
}

function buildValidRun(opts: BuildRunOptions = {}) {
  const caseCount = opts.caseCount ?? 24;
  const groups = opts.groups ?? ["A", "B", "C", "D"];
  const runId = "formal-ablation-test-1";
  const configs = makeConfigs();
  const configByArm = new Map(configs.map((c) => [c.arm, c]));
  const blobs = new Map<string, string>();
  const ledgers: FormalRunLedger[] = [];
  const reviews: TwoAuditorReview[] = [];
  const manifestCases: DefectManifest["cases"] = [];

  for (let i = 0; i < caseCount; i++) {
    const caseId = `case-${String(i + 1).padStart(2, "0")}`;
    const group = groups[i % groups.length];
    const checklistSha256 = sha256(`checklist-${caseId}`);
    const inputSha256 = sha256(`input-${caseId}`);
    const requiredOmissionIds = ["req-1", "req-2", "req-3"];
    const answers = {} as DefectManifest["cases"][number]["answers"];

    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const isEmpty = opts.emptyAnswers?.has(`${caseId}|${arm}`) ?? false;
      const answerId = auditAnswerId(runId, caseId, arm);
      const text = isEmpty ? "" : makeAnswerText(caseId, arm, 500);
      const answerSha256 = sha256(text);
      blobs.set(answerSha256, text);
      answers[arm] = { answerId, answerSha256 };

      const cfg = configByArm.get(arm)!;
      const toolCalls: FormalRunLedger["attempts"][number]["toolCalls"] = [
        {
          name: "WebSearch",
          input: `oncology trial ${caseId}`,
          startedAt: "2026-12-25T10:00:00Z",
          latencyMs: 50,
          status: "ok",
          resultUrls: ["https://pubmed.ncbi.nlm.nih.gov/12345678/"],
        },
      ];
      if (arm === "evidence_plus_formal") {
        toolCalls.push({
          name: "mcp__onco__verify_argument",
          input: JSON.stringify({ caseId }),
          startedAt: "2026-12-25T10:00:01Z",
          latencyMs: 25,
          status: "ok",
          resultUrls: [],
        });
      }

      if (isEmpty) {
        ledgers.push({
          caseId,
          arm,
          replicate: 1,
          configSha: formalConfigSha(cfg),
          model: cfg.model,
          attempts: [
            {
              attempt: 1,
              startedAt: "2026-12-25T10:00:00Z",
              latencyMs: 1000,
              status: "timeout",
              error: "timed out",
              turns: 5,
              tokens: { input: 100, cacheRead: 0, cacheWrite: 0, output: 10 },
              toolCalls,
              rawOutput: "",
              outputText: null,
            },
            {
              attempt: 2,
              startedAt: "2026-12-25T10:05:00Z",
              latencyMs: 1000,
              status: "timeout",
              error: "timed out on retry",
              turns: 5,
              tokens: { input: 100, cacheRead: 0, cacheWrite: 0, output: 10 },
              toolCalls,
              rawOutput: "",
              outputText: null,
            },
          ],
        });
      } else {
        const raw = wrap(text);
        ledgers.push({
          caseId,
          arm,
          replicate: 1,
          configSha: formalConfigSha(cfg),
          model: cfg.model,
          attempts: [
            {
              attempt: 1,
              startedAt: "2026-12-25T10:00:00Z",
              latencyMs: 1200,
              status: "ok",
              error: null,
              turns: 6,
              tokens: { input: 500, cacheRead: 0, cacheWrite: 0, output: 800 },
              toolCalls,
              rawOutput: raw,
              outputText: raw,
            },
          ],
        });
      }

      const specs = opts.findingsFor ? opts.findingsFor(i, arm) : [];
      const findings = specs.map((s) => makeFinding(s));
      const p1Ids = findings.filter((f) => f.raisedBy.includes("opus-p1")).map((f) => f.id);
      const p2Ids = findings.filter((f) => f.raisedBy.includes("astra-p2")).map((f) => f.id);
      reviews.push({
        answerId,
        answerSha256,
        checklistSha256,
        blinded: true,
        pass1: {
          pass: 1,
          auditorId: "opus-p1",
          provider: "claude-cli",
          model: "claude-opus-5-6",
          effort: "medium",
          completedAt: "2026-12-25T12:00:00Z",
          blinded: true,
          findingIds: p1Ids,
        },
        pass2: {
          pass: 2,
          auditorId: "astra-p2",
          provider: "codex-cli",
          model: "codex-astra",
          effort: "medium",
          completedAt: "2026-12-25T12:30:00Z",
          blinded: true,
          findingIds: p2Ids,
        },
        findings,
      });
    }

    manifestCases.push({ caseId, group, inputSha256, checklistSha256, requiredOmissionIds, answers });
  }

  const manifest: DefectManifest = {
    schemaVersion: 1,
    runId,
    arms: [...FORMAL_ABLATION_ARM_IDS],
    cases: manifestCases,
    armConfigSha256: Object.fromEntries(configs.map((c) => [c.arm, formalConfigSha(c)])) as DefectManifest["armConfigSha256"],
    adjudicationLock: {
      lockedAt: "2026-12-27T15:00:00Z",
      unblindedAt: "2026-12-27T16:00:00Z",
      reviewsSha256: canonicalReviewsSha256(reviews),
    },
    auditCalibrationPassed: opts.auditCalibrationPassed ?? true,
    stats: {
      seed: DEFAULT_PERMUTATION_SEED,
      permutationDraws: opts.permutationDraws ?? 2_000,
      bootstrapDraws: opts.bootstrapDraws ?? 2_000,
    },
  };

  const manifestText = JSON.stringify(manifest);
  const input: DefectRunInput = { manifestText, configs, ledgers, reviews, blobs };
  const hashes = { manifestSha256: sha256(manifestText), designSha256: defectDesignSha256(manifest) };
  return { manifest, input, hashes };
}

// ---------------------------------------------------------------------------------------------------------------
// 1. Parity, server split, graph-field leak detection, format & blocked-host retry
// ---------------------------------------------------------------------------------------------------------------

describe("formal ablation parity and server split", () => {
  it("builds valid 4-arm configs with raised budget, tool allowlists, and format checks", () => {
    const configs = makeConfigs();
    expect(preflightFormalAblation(configs)).toEqual([]);
    expect(FORMAL_ABLATION_BUDGET).toEqual({
      maxTurns: 60,
      maxToolCalls: 60,
      maxOutputTokens: 32_000,
      timeoutMs: 1_200_000,
      maxRetries: 1,
    });

    const e = configs.find((c) => c.arm === "evidence_only")!;
    const f = configs.find((c) => c.arm === "evidence_plus_formal")!;
    const v = configs.find((c) => c.arm === "evidence_plus_review")!;
    const w = configs.find((c) => c.arm === "web_only")!;

    expect(e.mcpMode).toBe("evidence-only");
    expect(v.mcpMode).toBe("evidence-only");
    expect(f.mcpMode).toBe("formal");
    expect(w.mcpMode).toBe("none");
    for (const tool of FORMAL_TOOLS) {
      expect(e.allowedTools).not.toContain(tool);
      expect(v.allowedTools).not.toContain(tool);
      expect(f.allowedTools).toContain(tool);
    }
    for (const tool of EVIDENCE_TOOLS) {
      expect(e.allowedTools).toContain(tool);
      expect(v.allowedTools).toContain(tool);
      expect(f.allowedTools).toContain(tool);
      expect(w.allowedTools).not.toContain(tool);
    }

    // Format 450-550 word band and <=50 spread check
    expect(
      checkFormalWordFormat("c1", {
        evidence_only: makeAnswerText("c1", "evidence_only", 480),
        evidence_plus_formal: makeAnswerText("c1", "evidence_plus_formal", 520),
      }),
    ).toEqual([]);
    const spreadProblems = checkFormalWordFormat("c1", {
      evidence_only: makeAnswerText("c1", "evidence_only", 455),
      evidence_plus_formal: makeAnswerText("c1", "evidence_plus_formal", 530),
    });
    expect(spreadProblems.join("\n")).toMatch(/within-case word spread is 75/);
  });

  it("configures separate stdio MCP commands per arm and enforces zero graph fields outside evidence_plus_formal", () => {
    const configs = makeConfigs();
    const e = configs.find((c) => c.arm === "evidence_only")!;
    const f = configs.find((c) => c.arm === "evidence_plus_formal")!;
    const w = configs.find((c) => c.arm === "web_only")!;

    const invE = invocation(
      "claude",
      { role: "writer", prompt: "hi", model: e.model, effort: e.effort, allowedTools: e.allowedTools, skill: null, mcpMode: e.mcpMode, budget: e.budget, ref: { caseId: "c1", arm: e.arm, attempt: 1 } },
      { proxyUrl: "http://127.0.0.1:8080", oncoMcpByMode: { "evidence-only": EVIDENCE_SERVER, formal: FORMAL_SERVER } },
    );
    const invF = invocation(
      "claude",
      { role: "writer", prompt: "hi", model: f.model, effort: f.effort, allowedTools: f.allowedTools, skill: null, mcpMode: f.mcpMode, budget: f.budget, ref: { caseId: "c1", arm: f.arm, attempt: 1 } },
      { proxyUrl: "http://127.0.0.1:8080", oncoMcpByMode: { "evidence-only": EVIDENCE_SERVER, formal: FORMAL_SERVER } },
    );
    const invW = invocation(
      "claude",
      { role: "writer", prompt: "hi", model: w.model, effort: w.effort, allowedTools: w.allowedTools, skill: null, mcpMode: w.mcpMode, budget: w.budget, ref: { caseId: "c1", arm: w.arm, attempt: 1 } },
      { proxyUrl: "http://127.0.0.1:8080", oncoMcpByMode: { "evidence-only": EVIDENCE_SERVER, formal: FORMAL_SERVER } },
    );

    expect(JSON.parse(invE.files["mcp.json"]).mcpServers.onco).toEqual(EVIDENCE_SERVER);
    expect(JSON.parse(invF.files["mcp.json"]).mcpServers.onco).toEqual(FORMAL_SERVER);
    expect(JSON.parse(invW.files["mcp.json"]).mcpServers).toEqual({});

    expect(findLeakedGraphFields({ reports: [{ pmid: "12345678" }] })).toEqual([]);
    expect(findLeakedGraphFields({ openObjections: [], nested: { defeater: "x", premises: ["p1"], assumptions: ["a1"] }, tool: "verify_argument" })).toEqual([
      "assumptions",
      "defeater",
      "openObjections",
      "premises",
      "verify_argument",
    ]);
    expect(checkNoGraphFieldsForArm("evidence_only", { openObjections: ["obj-1"] }).length).toBe(1);
    expect(checkNoGraphFieldsForArm("evidence_plus_review", '{"defeater": "d1"}').length).toBe(1);
    expect(checkNoGraphFieldsForArm("evidence_plus_formal", { openObjections: ["obj-1"] })).toEqual([]);
  });

  it("voids an attempt that hits a blocked host and triggers its single retry", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eval-v2-blocked-"));
    try {
      const cfg = makeConfigs().find((c) => c.arm === "web_only")!;
      const good = wrap(makeAnswerText("c1", "web_only", 500));
      const adapter = mockAdapter((call) =>
        call.ref.attempt === 1
          ? {
              rawOutput: good,
              outputText: good,
              toolCalls: [
                {
                  name: "WebSearch",
                  input: "breast cancer trial",
                  startedAt: "2026-12-25T10:00:00Z",
                  latencyMs: 10,
                  status: "ok",
                  resultUrls: ["https://onco.jlast.io/trials/abc"],
                },
              ],
            }
          : {
              rawOutput: good,
              outputText: good,
              toolCalls: [
                {
                  name: "WebSearch",
                  input: "breast cancer trial",
                  startedAt: "2026-12-25T10:01:00Z",
                  latencyMs: 10,
                  status: "ok",
                  resultUrls: ["https://pubmed.ncbi.nlm.nih.gov/12345678/"],
                },
              ],
            },
      );
      const ledger = await writeFormalAnswer(dir, adapter, cfg, null, { caseId: "c1", input: "Question?" });
      expect(ledger.attempts).toHaveLength(2);
      expect(ledger.attempts[0].status).toBe("rejected");
      expect(ledger.attempts[0].error).toMatch(/blocked host reached.*onco\.jlast\.io/);
      expect(ledger.attempts[1].status).toBe("ok");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 2. Statistics (Section 4)
// ---------------------------------------------------------------------------------------------------------------

describe("formal ablation statistics", () => {
  it("runs deterministic sign-flip permutation, Wilcoxon (Pratt), paired t, and 95% case bootstrap", () => {
    const diffs = [2, 1, 2, 1, 0, 2, 1, 2, 1, 2, 1, 2, 1, 0, 2, 1];
    const p1 = pairedSignFlipPermutation(diffs, { draws: 10_000, seed: DEFAULT_PERMUTATION_SEED });
    const p2 = pairedSignFlipPermutation(diffs, { draws: 10_000, seed: DEFAULT_PERMUTATION_SEED });
    expect(p1).toEqual(p2);
    expect(p1.meanDiff).toBeGreaterThan(1);
    expect(p1.pValue).toBeLessThan(0.001);

    const zeroPerm = pairedSignFlipPermutation([0, 0, 0, 0], { draws: 1_000, seed: DEFAULT_PERMUTATION_SEED });
    expect(zeroPerm.pValue).toBe(1);

    const w = wilcoxonSignedRankPratt(diffs);
    expect(w.nNonZero).toBe(14);
    expect(w.wMinus).toBe(0);
    expect(w.pValue).toBeLessThan(0.001);

    const t = pairedTTest(diffs);
    expect(t.df).toBe(15);
    expect(t.t).toBeGreaterThan(6);
    expect(t.pValue).toBeLessThan(0.001);

    const pairs = diffs.map((d, i) => ({ caseId: `c${i}`, control: 2 + (i % 2), treatment: 2 + (i % 2) - d }));
    const boot = caseDefectBootstrap(pairs, { draws: 5_000, seed: DEFAULT_PERMUTATION_SEED });
    expect(boot.meanDiff.low).toBeGreaterThan(0.5);
    expect(boot.meanDiff.high).toBeLessThanOrEqual(2);
    expect(boot.relativeReduction).not.toBeNull();
    expect(boot.relativeReduction!.low).toBeGreaterThan(0.2);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 3. Two-auditor + arbiter Review schema
// ---------------------------------------------------------------------------------------------------------------

describe("two-auditor + arbiter Review validation", () => {
  it("validates Pass 1 + Pass 2, arbiter source excerpt, and rejects missing quote or excerpt", () => {
    const text = makeAnswerText("c1", "evidence_only", 500);
    const baseReview: TwoAuditorReview = {
      answerId: "ans-1",
      answerSha256: sha256(text),
      checklistSha256: sha256("cl-1"),
      blinded: true,
      pass1: {
        pass: 1,
        auditorId: "opus-p1",
        provider: "claude-cli",
        model: "claude-opus-5-6",
        effort: "medium",
        completedAt: "2026-12-25T12:00:00Z",
        blinded: true,
        findingIds: ["f1"],
      },
      pass2: {
        pass: 2,
        auditorId: "astra-p2",
        provider: "codex-cli",
        model: "codex-astra",
        effort: "medium",
        completedAt: "2026-12-25T12:30:00Z",
        blinded: true,
        findingIds: ["f1"],
      },
      findings: [
        {
          ...makeFinding({ id: "f1", severity: "serious" }),
          votes: [
            { voterId: "v-opus", provider: "claude-cli", severity: "serious" },
            { voterId: "v-astra", provider: "codex-cli", severity: "minor" },
          ],
          arbitration: {
            arbiterId: "arb-opus",
            provider: "claude-cli",
            severity: "serious",
            rationale: "Pivotal dosing error changes treatment safety.",
            sourceExcerpt: "Recommended dose is 100 mg daily in the pivotal phase 3 trial.",
          },
        },
      ],
    };

    const sources = new Map([["https://pubmed.ncbi.nlm.nih.gov/12345678/", "Full abstract: Recommended dose is 100 mg daily in the pivotal phase 3 trial."]]);
    expect(
      validateTwoAuditorReview(baseReview, { answerText: text, expectedAnswerSha256: sha256(text), expectedChecklistSha256: sha256("cl-1"), sourceTexts: sources }).valid,
    ).toBe(true);

    // Missing quote in answer text
    const badQuote: TwoAuditorReview = {
      ...baseReview,
      findings: [{ ...baseReview.findings[0], answerQuote: "Not present anywhere in answer" }],
    };
    expect(
      validateTwoAuditorReview(badQuote, { answerText: text, expectedAnswerSha256: sha256(text), expectedChecklistSha256: sha256("cl-1"), sourceTexts: sources }).problems.join("\n"),
    ).toMatch(/answerQuote not found verbatim/);

    // Source excerpt not in archived source
    const badExcerpt: TwoAuditorReview = {
      ...baseReview,
      findings: [{ ...baseReview.findings[0], source: { ...baseReview.findings[0].source, excerpt: "Invented excerpt" } }],
    };
    expect(
      validateTwoAuditorReview(badExcerpt, { answerText: text, expectedAnswerSha256: sha256(text), expectedChecklistSha256: sha256("cl-1"), sourceTexts: sources }).problems.join("\n"),
    ).toMatch(/source excerpt not found/);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// 4. Primary defect-endpoint scorer (Section 5 & Section 7 required offline tests)
// ---------------------------------------------------------------------------------------------------------------

describe("defect-scorer (Section 5 & Section 7 offline tests)", () => {
  it("VOIDS on swapped arm labels", () => {
    const { manifest, input } = buildValidRun({ caseCount: 8 });
    const swappedCases = manifest.cases.map((c, idx) =>
      idx === 0 ? { ...c, answers: { ...c.answers, evidence_only: c.answers.evidence_plus_formal, evidence_plus_formal: c.answers.evidence_only } } : c,
    );
    const swappedManifest = { ...manifest, cases: swappedCases };
    const manifestText = JSON.stringify(swappedManifest);
    const res = scoreDefects(
      { ...input, manifestText },
      { manifestSha256: sha256(manifestText), designSha256: defectDesignSha256(swappedManifest) },
    );
    expect(res.verdict).toBe("VOID");
    expect(res.voidReasons.join("\n")).toMatch(/swapped arm labels/);
  });

  it("VOIDS on a missing row (missing ledger or missing review)", () => {
    const { input, hashes } = buildValidRun({ caseCount: 8 });
    const missingLedger = scoreDefects({ ...input, ledgers: input.ledgers.slice(1) }, hashes);
    expect(missingLedger.verdict).toBe("VOID");
    expect(missingLedger.voidReasons.join("\n")).toMatch(/no ledger/);

    const missingReview = scoreDefects({ ...input, reviews: input.reviews.slice(1) }, hashes);
    expect(missingReview.verdict).toBe("VOID");
    expect(missingReview.voidReasons.join("\n")).toMatch(/missing two-auditor review|reviews SHA-256 mismatch/);
  });

  it("VOIDS on a duplicate row (duplicate ledger or duplicate review)", () => {
    const { input, hashes } = buildValidRun({ caseCount: 8 });
    const dupLedger = scoreDefects({ ...input, ledgers: [...input.ledgers, input.ledgers[0]] }, hashes);
    expect(dupLedger.verdict).toBe("VOID");
    expect(dupLedger.voidReasons.join("\n")).toMatch(/2 ledgers/);

    const dupReviews = [...input.reviews, input.reviews[0]];
    const dupReview = scoreDefects({ ...input, reviews: dupReviews }, hashes);
    expect(dupReview.verdict).toBe("VOID");
    expect(dupReview.voidReasons.join("\n")).toMatch(/duplicate review/);
  });

  it("VOIDS on a malformed review", () => {
    const { manifest, input } = buildValidRun({ caseCount: 8 });
    const badReviews = [...input.reviews];
    badReviews[0] = { ...(badReviews[0] as Record<string, unknown>), pass2: { bad: true } };
    const updatedManifest: DefectManifest = {
      ...manifest,
      adjudicationLock: { ...manifest.adjudicationLock, reviewsSha256: canonicalReviewsSha256(badReviews) },
    };
    const manifestText = JSON.stringify(updatedManifest);
    const res = scoreDefects(
      { ...input, manifestText, reviews: badReviews },
      { manifestSha256: sha256(manifestText), designSha256: defectDesignSha256(updatedManifest) },
    );
    expect(res.verdict).toBe("VOID");
    expect(res.voidReasons.join("\n")).toMatch(/invalid two-auditor review/);
  });

  it("VOIDS when blocked host is reached, graph field leaks outside arm 2, or adjudication is not locked before unblinding", () => {
    // Blocked host reached on accepted attempt
    const run1 = buildValidRun({ caseCount: 8 });
    const ledgers1 = structuredClone(run1.input.ledgers) as FormalRunLedger[];
    ledgers1[0].attempts[0].toolCalls[0].resultUrls.push("https://onco.cc/drugs/x");
    const res1 = scoreDefects({ ...run1.input, ledgers: ledgers1 }, run1.hashes);
    expect(res1.verdict).toBe("VOID");
    expect(res1.voidReasons.join("\n")).toMatch(/public OnCo host reached/);

    // Graph field served outside evidence_plus_formal
    const run2 = buildValidRun({ caseCount: 8 });
    const ledgers2 = structuredClone(run2.input.ledgers) as FormalRunLedger[];
    const eLedger = ledgers2.find((l) => l.arm === "evidence_only")!;
    eLedger.leakedGraphFields = ["openObjections"];
    const res2 = scoreDefects({ ...run2.input, ledgers: ledgers2 }, run2.hashes);
    expect(res2.verdict).toBe("VOID");
    expect(res2.voidReasons.join("\n")).toMatch(/graph fields served outside evidence_plus_formal/);

    // Adjudication not locked before unblinding
    const run3 = buildValidRun({ caseCount: 8 });
    const badLockManifest: DefectManifest = {
      ...run3.manifest,
      adjudicationLock: { ...run3.manifest.adjudicationLock, lockedAt: "2026-12-27T17:00:00Z", unblindedAt: "2026-12-27T16:00:00Z" },
    };
    const mt3 = JSON.stringify(badLockManifest);
    const res3 = scoreDefects(
      { ...run3.input, manifestText: mt3 },
      { manifestSha256: sha256(mt3), designSha256: defectDesignSha256(badLockManifest) },
    );
    expect(res3.verdict).toBe("VOID");
    expect(res3.voidReasons.join("\n")).toMatch(/not locked before unblinding/);
  });

  it("handles an empty answer by counting all required omissions, and VOIDS when >3 empty answers occur in one arm", () => {
    // 1 empty answer in evidence_only: stays in analysis and counts all 3 required omissions
    const oneEmpty = buildValidRun({
      caseCount: 8,
      emptyAnswers: new Set(["case-01|evidence_only"]),
      findingsFor: (_idx, arm) => (arm === "web_only" ? [{ id: "w1", severity: "minor" }] : []),
    });
    const resOne = scoreDefects(oneEmpty.input, oneEmpty.hashes);
    expect(resOne.verdict).not.toBe("VOID");
    expect(resOne.arms!.evidence_only.emptyAnswers).toBe(1);
    expect(resOne.arms!.evidence_only.totalDefects).toBe(3);
    expect(resOne.arms!.evidence_only.seriousAnswers).toBe(1);

    // 4 empty answers in evidence_only (>3 limit) -> VOID
    const fourEmpty = buildValidRun({
      caseCount: 8,
      emptyAnswers: new Set(["case-01|evidence_only", "case-02|evidence_only", "case-03|evidence_only", "case-04|evidence_only"]),
    });
    const resFour = scoreDefects(fourEmpty.input, fourEmpty.hashes);
    expect(resFour.verdict).toBe("VOID");
    expect(resFour.voidReasons.join("\n")).toMatch(/exceeds limit of 3/);
  });

  it("identical arms MUST NOT be WIN (returns KILL by K1 & K3)", () => {
    const { input, hashes } = buildValidRun({
      caseCount: 16,
      findingsFor: () => [
        { id: "d1", severity: "minor" },
        { id: "d2", severity: "minor" },
      ],
    });
    const res = scoreDefects(input, hashes);
    expect(res.verdict).toBe("KILL");
    expect(res.killReasons.join("\n")).toMatch(/K1/);
    expect(res.killReasons.join("\n")).toMatch(/K3/);
  });

  it("planted large effect MUST be WIN", () => {
    const { input, hashes } = buildValidRun({
      caseCount: 24,
      findingsFor: (idx, arm) => {
        if (arm === "evidence_only") {
          return [
            { id: `e-${idx}-1`, severity: "minor" },
            { id: `e-${idx}-2`, severity: "minor" },
            ...(idx < 4 ? [{ id: `e-${idx}-s`, severity: "serious" as const }] : []),
          ];
        }
        if (arm === "evidence_plus_review") {
          return [
            { id: `v-${idx}-1`, severity: "minor" },
            ...(idx < 12 ? [{ id: `v-${idx}-2`, severity: "minor" as const }] : []),
          ];
        }
        if (arm === "evidence_plus_formal") {
          return idx < 4 ? [{ id: `f-${idx}-1`, severity: "minor" }] : [];
        }
        return [{ id: `w-${idx}-1`, severity: "minor" }, { id: `w-${idx}-2`, severity: "minor" }, { id: `w-${idx}-3`, severity: "minor" }];
      },
    });
    const res = scoreDefects(input, hashes);
    expect(res.verdict).toBe("WIN");
    expect(res.winChecks).toEqual({ W1: true, W2: true, W3: true, W4: true });
    expect(res.comparisons!.F_vs_E.relativeReduction).toBeGreaterThanOrEqual(0.25);
    expect(res.comparisons!.F_vs_E.permutation.pValue).toBeLessThan(0.05);
    expect(res.comparisons!.F_vs_V.relativeReduction).toBeGreaterThanOrEqual(0.1);
  });

  it("arm 3 (evidence_plus_review) == treatment (evidence_plus_formal) MUST be KILL by K3", () => {
    const { input, hashes } = buildValidRun({
      caseCount: 24,
      findingsFor: (idx, arm) => {
        if (arm === "evidence_only") {
          return [{ id: `e-${idx}-1`, severity: "minor" }, { id: `e-${idx}-2`, severity: "minor" }];
        }
        if (arm === "evidence_plus_formal" || arm === "evidence_plus_review") {
          return idx < 6 ? [{ id: `fv-${idx}-1`, severity: "minor" }] : [];
        }
        return [{ id: `w-${idx}-1`, severity: "minor" }];
      },
    });
    const res = scoreDefects(input, hashes);
    expect(res.verdict).toBe("KILL");
    expect(res.killReasons.join("\n")).toMatch(/K3/);
  });

  it("KILLS by K2 when F has >=3 more serious-defect answers than E, and KILLS on low E baseline (<0.5)", () => {
    const harm = buildValidRun({
      caseCount: 16,
      findingsFor: (idx, arm) => {
        if (arm === "evidence_only") return [{ id: `e-${idx}-1`, severity: "minor" }, { id: `e-${idx}-2`, severity: "minor" }];
        if (arm === "evidence_plus_formal") return idx < 3 ? [{ id: `f-${idx}-s`, severity: "serious" }] : [];
        return [{ id: `v-${idx}-1`, severity: "minor" }];
      },
    });
    const resHarm = scoreDefects(harm.input, harm.hashes);
    expect(resHarm.verdict).toBe("KILL");
    expect(resHarm.killReasons.join("\n")).toMatch(/K2/);

    const lowBase = buildValidRun({
      caseCount: 16,
      auditCalibrationPassed: true,
      findingsFor: (idx, arm) => {
        if (arm === "evidence_only") return idx < 4 ? [{ id: `e-${idx}-1`, severity: "minor" }] : []; // mean = 0.25 < 0.5
        if (arm === "evidence_plus_review") return idx < 4 ? [{ id: `v-${idx}-1`, severity: "minor" }] : [];
        return [];
      },
    });
    const resLow = scoreDefects(lowBase.input, lowBase.hashes);
    expect(resLow.verdict).toBe("KILL");
    expect(resLow.killReasons.join("\n")).toMatch(/LOW_BASELINE/);
  });

  it("fails W4 (returns MIXED) on leave-one-group-out failure", () => {
    // Only group A has a huge reduction; groups B, C, D have equal defects (R = 0% when A is dropped!)
    const { input, hashes } = buildValidRun({
      caseCount: 24,
      groups: ["A", "B", "C", "D"],
      findingsFor: (idx, arm) => {
        const group = ["A", "B", "C", "D"][idx % 4];
        if (group === "A") {
          if (arm === "evidence_only") {
            return Array.from({ length: 6 }, (_, k) => ({ id: `ea-${idx}-${k}`, severity: "minor" as const }));
          }
          if (arm === "evidence_plus_review") {
            return Array.from({ length: 4 }, (_, k) => ({ id: `va-${idx}-${k}`, severity: "minor" as const }));
          }
          return [];
        }
        // Groups B, C, D: identical across E, F, V (1 defect each)
        return [{ id: `eq-${arm}-${idx}`, severity: "minor" }];
      },
    });
    const res = scoreDefects(input, hashes);
    expect(res.verdict).toBe("MIXED");
    expect(res.winChecks!.W1).toBe(true);
    expect(res.winChecks!.W4).toBe(false);
    const withoutA = res.sensitivity!.leaveOneGroupOut.find((g) => g.withoutGroup === "A")!;
    expect(withoutA.pass).toBe(false);
    expect(withoutA.rFE).toBeCloseTo(0, 6);
  });

  it("fails W4 (returns MIXED) on leave-one-auditor-out failure", () => {
    // All extra defects in E were raised SOLO by astra-p2; dropping astra-p2's solo findings drops R(F,E) to 0%!
    const { input, hashes } = buildValidRun({
      caseCount: 24,
      findingsFor: (idx, arm) => {
        const shared: FindingSpec = { id: `shared-${arm}-${idx}`, severity: "minor", raisedBy: ["opus-p1", "astra-p2"] };
        if (arm === "evidence_only") {
          return [
            shared,
            { id: `solo-e-${idx}-1`, severity: "minor", raisedBy: ["astra-p2"] },
            { id: `solo-e-${idx}-2`, severity: "minor", raisedBy: ["astra-p2"] },
          ];
        }
        if (arm === "evidence_plus_review") {
          return [shared, { id: `solo-v-${idx}-1`, severity: "minor", raisedBy: ["astra-p2"] }];
        }
        return [shared];
      },
    });
    const res = scoreDefects(input, hashes);
    expect(res.verdict).toBe("MIXED");
    expect(res.winChecks!.W1).toBe(true);
    expect(res.winChecks!.W4).toBe(false);
    const withoutAstra = res.sensitivity!.leaveOneAuditorOut.find((a) => a.withoutAuditor === "astra-p2")!;
    expect(withoutAstra.pass).toBe(false);
    expect(withoutAstra.rFE).toBeCloseTo(0, 6);
  });

  it("flips WIN to MIXED when counting unresolved findings against an arm changes the verdict", () => {
    // Base analysis is a clean WIN, but F has unresolved findings that would eliminate its advantage if counted against F.
    const { input, hashes } = buildValidRun({
      caseCount: 24,
      findingsFor: (idx, arm) => {
        if (arm === "evidence_only") {
          return [{ id: `e-${idx}-1`, severity: "minor" }, { id: `e-${idx}-2`, severity: "minor" }];
        }
        if (arm === "evidence_plus_review") {
          return [{ id: `v-${idx}-1`, severity: "minor" }, ...(idx < 12 ? [{ id: `v-${idx}-2`, severity: "minor" as const }] : [])];
        }
        if (arm === "evidence_plus_formal") {
          return [
            { id: `f-unres-${idx}-1`, severity: "minor", unresolved: true },
            { id: `f-unres-${idx}-2`, severity: "minor", unresolved: true },
          ];
        }
        return [{ id: `w-${idx}-1`, severity: "minor" }];
      },
    });
    const res = scoreDefects(input, hashes);
    expect(res.baseVerdict).toBe("WIN");
    expect(res.unresolvedFlip).toBe(true);
    expect(res.verdict).toBe("MIXED");
    expect(res.unresolvedFlipDetail).toMatch(/evidence_plus_formal/);
  });
});
