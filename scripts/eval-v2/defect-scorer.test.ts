/**
 * Offline test suite for the Formal-Reasoning Ablation harness extensions (PREREGISTRATION.md Sections 4, 5, 7).
 * Zero hosted Convex reads, zero live model calls.
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createFormalMcpHandler } from "../formal-mcp/server";
import { invocation, mockAdapter } from "./adapters";
import {
  canonicalReviewsSha256,
  defectDesignSha256,
  scoreDefects,
  type DefectManifest,
  type DefectRunInput,
} from "./defect-scorer";
import {
  checkFormalLedger,
  checkFormalWordFormat,
  checkNoGraphFieldsForArm,
  EVIDENCE_TOOLS,
  findLeakedGraphFields,
  FORMAL_ABLATION_ARM_IDS,
  FORMAL_ABLATION_BUDGET,
  FORMAL_TOOLS,
  formalAblationConfigs,
  formalConfigSha,
  formalMcpServer,
  oncoRepliesIn,
  preflightFormalAblation,
  type FormalAblationArmId,
  type FormalArmConfig,
  type FormalRunLedger,
  VERIFIER_TOOL,
} from "./parity";
import { writeFormalAnswer } from "./runner";
import { saltedAnswerId, sha256 } from "./schema";
import {
  caseDefectBootstrap,
  DEFAULT_DEFECT_BOOTSTRAP_DRAWS,
  DEFAULT_PERMUTATION_DRAWS,
  DEFAULT_PERMUTATION_SEED,
  mcNemarExact,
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

const EVIDENCE_SERVER = formalMcpServer(process.cwd(), "evidence-only");
const FORMAL_SERVER = formalMcpServer(process.cwd(), "formal");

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
  /** Optional word count override per case index and arm (default 500). */
  wordsFor?: (caseIdx: number, arm: FormalAblationArmId) => number;
  /** Optional set of `${caseId}|${arm}` keys that should be empty after retry failed. */
  emptyAnswers?: Set<string>;
  auditCalibrationPassed?: boolean;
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
    const requiredOmissions: DefectManifest["cases"][number]["requiredOmissions"] = [
      { id: "req-1", severity: "serious" },
      { id: "req-2", severity: "minor" },
      { id: "req-3", severity: "minor" },
    ];
    const answers = {} as DefectManifest["cases"][number]["answers"];

    for (const arm of FORMAL_ABLATION_ARM_IDS) {
      const isEmpty = opts.emptyAnswers?.has(`${caseId}|${arm}`) ?? false;
      const answerId = saltedAnswerId("5a".repeat(32), runId, caseId, arm);
      const text = isEmpty ? "" : makeAnswerText(caseId, arm, opts.wordsFor ? opts.wordsFor(i, arm) : 500);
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
          name: VERIFIER_TOOL,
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
          leakedGraphFields: [],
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
          leakedGraphFields: [],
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

    manifestCases.push({ caseId, group, inputSha256, checklistSha256, requiredOmissions, answers });
  }

  const manifest: DefectManifest = {
    schemaVersion: 1,
    runId,
    blindingSalt: "5a".repeat(32),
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
      permutationDraws: DEFAULT_PERMUTATION_DRAWS,
      bootstrapDraws: DEFAULT_DEFECT_BOOTSTRAP_DRAWS,
    },
  };

  const manifestText = JSON.stringify(manifest);
  const input: DefectRunInput = { manifestText, configs, ledgers, reviews, blobs };
  const hashes = { manifestSha256: sha256(manifestText), designSha256: defectDesignSha256(manifest), expectedCases: caseCount };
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
      { manifestSha256: sha256(manifestText), designSha256: defectDesignSha256(swappedManifest), expectedCases: 8 },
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
      { manifestSha256: sha256(manifestText), designSha256: defectDesignSha256(updatedManifest), expectedCases: 8 },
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
      { manifestSha256: sha256(mt3), designSha256: defectDesignSha256(badLockManifest), expectedCases: 8 },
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

// ---------------------------------------------------------------------------------------------------------------
// 5. Review additions: server wiring, reference statistics, exact thresholds, and how defects are counted
// ---------------------------------------------------------------------------------------------------------------

describe("wiring between the harness and scripts/formal-mcp", () => {
  const listed = async (mode: "evidence-only" | "formal") => {
    const handler = createFormalMcpHandler({ mode, getStore: () => { throw new Error("listing tools must not open the edition"); } });
    const reply = (await handler.handleMessage({ jsonrpc: "2.0", id: 1, method: "tools/list" })) as { result: { tools: { name: string }[] } };
    return reply.result.tools.map((t) => `mcp__onco__${t.name}`);
  };

  it("allows each arm exactly the tools its server serves", async () => {
    const onco = (arm: FormalAblationArmId) => makeConfigs().find((c) => c.arm === arm)!.allowedTools.filter((t) => t.startsWith("mcp__"));
    expect(onco("evidence_only")).toEqual(await listed("evidence-only"));
    expect(onco("evidence_plus_review")).toEqual(await listed("evidence-only"));
    expect(onco("evidence_plus_formal")).toEqual(await listed("formal"));
    expect(onco("web_only")).toEqual([]);
    expect(onco("evidence_plus_formal").slice(5)).toEqual(
      ["get_graph_claims", "get_supersession", "build_argument_graph", "evaluate_argument_graph", "verify_argument_graph"].map((t) => `mcp__onco__${t}`),
    );
  });

  it("refuses an arm wired to the other mode or to no server", () => {
    const configs = makeConfigs();
    const rewire = (arm: FormalAblationArmId, mcpServer: FormalArmConfig["mcpServer"]) => preflightFormalAblation(configs.map((c) => (c.arm === arm ? { ...c, mcpServer } : c))).join();
    expect(rewire("evidence_only", FORMAL_SERVER)).toMatch(/evidence_only: MCP server runs formal, expected evidence-only/);
    expect(rewire("evidence_plus_formal", null)).toMatch(/MCP server runs none, expected formal/);
    expect(rewire("evidence_plus_review", { command: "bun", args: ["server.ts"] })).toMatch(/MCP server runs no --mode/);
  });

  it("searches only OnCo replies for graph fields, and only for fields", () => {
    const event = (type: string, content: unknown[]) => JSON.stringify({ type, message: { content } });
    const transcript = (reply: string) => [
      event("assistant", [{ type: "text", text: 'My premises and assumptions: a "defeater" is an objection.' }, { type: "tool_use", id: "w", name: "WebFetch" }, { type: "tool_use", id: "o", name: "mcp__onco__get_paper_results" }]),
      event("user", [{ type: "tool_result", tool_use_id: "w", content: '{"assumptions": "a web page"}' }]),
      event("user", [{ type: "tool_result", tool_use_id: "o", content: [{ type: "text", text: reply }] }]),
    ].join("\n");
    const leaks = (reply: string) => oncoRepliesIn(transcript(reply)).flatMap((r) => findLeakedGraphFields(r));
    // Real edition text: PMID 27149842 says the proportionality assumptions for the Cox model were met.
    expect(leaks('{"rows":[{"context":{"text":"We verified that the proportionality assumptions were met."}}]}')).toEqual([]);
    expect(leaks('{"rows":[{"premises":["x"]}]}')).toEqual(["premises"]);
    expect(leaks('…cut by paging, "defeaters": [{"id"')).toEqual(["defeater"]);
    expect(leaks('{"openObjections":[]}')).toEqual(["openObjections"]);
  });

  it("records a leak on the ledger, and keeps an answer empty when both attempts reach a blocked host", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eval-v2-wiring-"));
    try {
      const configs = makeConfigs();
      const cfg = configs.find((c) => c.arm === "evidence_only")!;
      const good = wrap(makeAnswerText("c1", "evidence_only", 500));
      const leaky = await writeFormalAnswer(dir, mockAdapter(() => ({ rawOutput: good, outputText: good, transcript: '{"openObjections":[]}' })), cfg, null, { caseId: "c1", input: "Q" });
      expect(checkFormalLedger(leaky, configs).join()).toMatch(/graph fields served outside/);

      const hit = { name: "WebFetch", input: "https://onco.cc/x", startedAt: "2026-12-25T10:00:00Z", latencyMs: 1, status: "ok" as const, resultUrls: [] };
      const blocked = await writeFormalAnswer(dir, mockAdapter(() => ({ rawOutput: good, outputText: good, toolCalls: [hit] })), cfg, null, { caseId: "c1", input: "Q" });
      expect(blocked.attempts.map((a) => [a.status, a.outputText])).toEqual([["rejected", null], ["rejected", null]]);

      const formal = configs.find((c) => c.arm === "evidence_plus_formal")!;
      await expect(writeFormalAnswer(dir, mockAdapter(() => good), formal, "another protocol", { caseId: "c1", input: "Q" })).rejects.toThrow(/not the one its config was frozen with/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("statistics against reference values", () => {
  it("matches scipy and an exact enumeration", () => {
    const d = [2, 1, 2, 1, 0, 2, -1, 2, 1, 2, -3, 2, 1, 0, 2, 1, 0, -1, 3, 1];
    // scipy.stats.wilcoxon(d, zero_method="pratt", correction=False, method="approx") and ttest_1samp(d, 0)
    expect(wilcoxonSignedRankPratt(d).statistic).toBe(34.5);
    expect(wilcoxonSignedRankPratt(d).pValue).toBeCloseTo(0.01053088, 6);
    expect(pairedTTest(d).t).toBeCloseTo(2.85356919, 7);
    expect(pairedTTest(d).pValue).toBeCloseTo(0.01016257, 7);
    // All 2^20 sign flips give p = 0.0175018. With 100,000 draws the standard error is 0.0004.
    const p = pairedSignFlipPermutation(d);
    expect([p.draws, p.seed]).toEqual([100_000, 20261227]);
    expect(Math.abs(p.pValue - 0.0175018)).toBeLessThan(0.0015);
    expect(pairedSignFlipPermutation(d.map((x) => -x)).pValue).toBeCloseTo(p.pValue, 2);
    // Section 4.1: five one-way cases give p = .06, six are needed.
    expect(mcNemarExact(0, 5)).toBeCloseTo(0.0625, 10);
    expect(mcNemarExact(0, 6)).toBeCloseTo(0.03125, 10);
    // numpy's percentile bootstrap of the mean, 1,000,000 draws: [0.25, 1.45], skewed, in steps of 0.05.
    // The interval must also be the same for any order of cases.
    const pairs = d.map((x, i) => ({ caseId: `c${i}`, control: 4 + x, treatment: 4 }));
    const boot = caseDefectBootstrap(pairs);
    expect(boot.draws).toBe(50_000);
    expect(boot.meanDiff.low).toBeCloseTo(0.25, 10);
    expect(boot.meanDiff.high).toBeCloseTo(1.45, 10);
    expect(caseDefectBootstrap([...pairs].reverse())).toEqual(boot);
  });
});

describe("exact thresholds and defect counting", () => {
  /** Minor defects per answer, by arm, the same in every case unless a function is given. */
  const run = (per: Record<"E" | "F" | "V", number | ((i: number) => number)>, caseCount = 20, more: Partial<BuildRunOptions> = {}) => {
    const n = (v: number | ((i: number) => number), i: number) => (typeof v === "function" ? v(i) : v);
    const built = buildValidRun({
      caseCount,
      findingsFor: (i, arm) => {
        const k = arm === "evidence_only" ? n(per.E, i) : arm === "evidence_plus_formal" ? n(per.F, i) : arm === "evidence_plus_review" ? n(per.V, i) : 0;
        return Array.from({ length: k }, (_, j) => ({ id: `${arm}-${i}-${j}`, severity: "minor" as const }));
      },
      ...more,
    });
    return scoreDefects(built.input, built.hashes);
  };

  it("does not KILL at exactly 10%, and does below it", () => {
    const at = run({ E: 10, F: 9, V: 10 });
    expect(at.killReasons).toEqual([]);
    expect(at.winChecks!.W3).toBe(true);
    expect(at.winChecks!.W4).toBe(false); // W4 asks for more than 10%
    expect(at.verdict).toBe("MIXED");
    expect(run({ E: 10, F: (i) => (i === 0 ? 10 : 9), V: 20 }).killReasons.join()).toMatch(/K1/);
  });

  it("meets W1 at exactly 25%, and not just below it", () => {
    expect(run({ E: 4, F: 3, V: 4 }).verdict).toBe("WIN");
    const below = run({ E: 4, F: (i) => (i === 0 ? 4 : 3), V: 5 });
    expect(below.winChecks!.W1).toBe(false);
    expect(below.verdict).toBe("MIXED");
  });

  it("applies K3 at a tie, and the low baseline only below 0.5 and only after a passed calibration", () => {
    expect(run({ E: 4, F: 2, V: 2 }).killReasons.join()).toMatch(/K3/);
    const half = (i: number) => (i % 8 < 4 ? 1 : 0);
    expect(run({ E: half, F: 0, V: half }, 16).killReasons).toEqual([]);
    const less = (i: number) => (i < 7 ? 1 : 0);
    expect(run({ E: less, F: 0, V: less }, 16).killReasons.join()).toMatch(/LOW_BASELINE/);
    expect(run({ E: less, F: 0, V: less }, 16, { auditCalibrationPassed: false }).killReasons).toEqual([]);
  });

  it("applies K2 at three more serious answers, and W2 at one", () => {
    const serious = (count: number) => {
      const built = buildValidRun({
        caseCount: 20,
        findingsFor: (i, arm) =>
          arm === "evidence_plus_formal" ? (i < count ? [{ id: `f-${i}`, severity: "serious" }] : [])
          : Array.from({ length: 4 }, (_, j) => ({ id: `${arm}-${i}-${j}`, severity: "minor" as const })),
      });
      return scoreDefects(built.input, built.hashes);
    };
    expect(serious(0).verdict).toBe("WIN");
    expect(serious(1).winChecks!.W2).toBe(false);
    expect(serious(2).verdict).toBe("MIXED");
    expect(serious(3).killReasons.join()).toMatch(/K2/);
  });

  it("counts an omission once, at the checklist's severity, only if required, and not beside a wrong claim on the same point", () => {
    const counted = (findings: FindingSpec[]) => {
      const built = buildValidRun({ caseCount: 4, findingsFor: (i, arm) => (i === 0 && arm === "evidence_only" ? findings : []) });
      const { seriousDefects, minorDefects } = scoreDefects(built.input, built.hashes).arms!.evidence_only;
      return [seriousDefects, minorDefects];
    };
    const omission = (id: string, item: string, severity: FindingSpec["severity"] = "minor"): FindingSpec => ({ id, severity, defectClass: "omission", checklistItemId: item });
    expect(counted([omission("a", "req-1")])).toEqual([1, 0]);
    expect(counted([omission("a", "req-2", "serious")])).toEqual([0, 1]);
    expect(counted([omission("a", "req-2"), omission("b", "req-2")])).toEqual([0, 1]);
    expect(counted([omission("a", "nice-to-have")])).toEqual([0, 0]);
    expect(counted([omission("a", "req-1", "not_counted")])).toEqual([0, 0]);
    expect(counted([omission("a", "req-1"), { id: "b", severity: "minor", checklistItemId: "req-1" }])).toEqual([0, 1]);
  });

  it("VOIDS on a short benchmark, other statistics, changing auditors, or a ledger with no leak check", () => {
    const { manifest, input, hashes } = buildValidRun({ caseCount: 8 });
    expect(scoreDefects(input, { ...hashes, expectedCases: undefined }).voidReasons.join()).toMatch(/has 48 cases, the manifest has 8/);

    const again = (m: DefectManifest, over: Partial<DefectRunInput> = {}) => {
      const manifestText = JSON.stringify(m);
      return scoreDefects({ ...input, ...over, manifestText }, { manifestSha256: sha256(manifestText), designSha256: defectDesignSha256(m), expectedCases: 8 });
    };
    expect(again({ ...manifest, stats: { ...manifest.stats, seed: 1 as never } }).voidReasons.join()).toMatch(/manifest invalid at stats\.seed/);

    const reviews = structuredClone(input.reviews) as TwoAuditorReview[];
    reviews[0].pass2.auditorId = "astra-p2-second-session";
    expect(again({ ...manifest, adjudicationLock: { ...manifest.adjudicationLock, reviewsSha256: canonicalReviewsSha256(reviews) } }, { reviews }).voidReasons.join()).toMatch(/same two auditors/);

    const unchecked = input.ledgers.map((l, i) => (i === 0 ? { ...(l as FormalRunLedger), leakedGraphFields: undefined } : l));
    expect(scoreDefects({ ...input, ledgers: unchecked }, hashes).voidReasons.join()).toMatch(/leakedGraphFields/);
  });

  it("counts verifier runs under the tool's real name and flags a treatment that skipped it", () => {
    const { input, hashes } = buildValidRun({ caseCount: 48, findingsFor: (_i, arm) => (arm === "evidence_only" ? [{ id: "e", severity: "minor" }] : []) });
    expect(scoreDefects(input, hashes)).toMatchObject({ verifierRuns: 48, workflowUnreliable: false });
    let dropped = 0;
    const ledgers = (structuredClone(input.ledgers) as FormalRunLedger[]).map((l) => {
      if (l.arm === "evidence_plus_formal" && dropped++ < 5) l.attempts[0].toolCalls = l.attempts[0].toolCalls.filter((t) => t.name !== VERIFIER_TOOL);
      return l;
    });
    expect(scoreDefects({ ...input, ledgers }, hashes)).toMatchObject({ verifierRuns: 43, workflowUnreliable: true });
  });

  it("enforces <=50-word within-case spread across non-empty arms (50 passes, 51 voids, empty excluded)", () => {
    // Spread of exactly 50 words (475 vs 525) passes validity
    const atLimit = buildValidRun({
      caseCount: 4,
      wordsFor: (i, arm) => (i === 0 && arm === "evidence_only" ? 475 : i === 0 && arm === "evidence_plus_formal" ? 525 : 500),
    });
    expect(scoreDefects(atLimit.input, atLimit.hashes).verdict).not.toBe("VOID");

    // Spread of 51 words (474 vs 525) voids validity
    const overLimit = buildValidRun({
      caseCount: 4,
      wordsFor: (i, arm) => (i === 0 && arm === "evidence_only" ? 474 : i === 0 && arm === "evidence_plus_formal" ? 525 : 500),
    });
    const overRes = scoreDefects(overLimit.input, overLimit.hashes);
    expect(overRes.verdict).toBe("VOID");
    expect(overRes.voidReasons.some((r) => r.includes("within-case word spread is 51"))).toBe(true);

    // Empty missing answer after retry is excluded from spread calculation
    const withEmpty = buildValidRun({
      caseCount: 4,
      emptyAnswers: new Set(["case-01|web_only"]),
      wordsFor: (i, arm) => (i === 0 && arm === "evidence_only" ? 480 : i === 0 && arm === "evidence_plus_formal" ? 520 : 500),
    });
    expect(scoreDefects(withEmpty.input, withEmpty.hashes).verdict).not.toBe("VOID");
  });
});
