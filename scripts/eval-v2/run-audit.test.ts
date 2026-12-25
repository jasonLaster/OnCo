/**
 * Offline unit tests for `source-fetcher.ts` and `run-audit.ts` (staged audit driver CLI + Section 3.1 calibration).
 * Zero LLM calls, zero network calls, zero hosted Convex reads.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { mockAdapter } from "./adapters";
import type { AuditChecklistItem, AuditPipelineAgents, RawAuditorFinding } from "./audit-pipeline";
import {
  runAuditDriver,
  scoreAuditCalibration,
  type BlindAnswerPacketItem,
  type CalibrationEntry,
  type CalibrationKey,
} from "./run-audit";
import type { Case } from "./runner";
import { sha256 } from "./schema";
import {
  assertFetchableSourceUrl,
  createSourceFetcher,
  extractReadableText,
  resolveFetchCandidates,
} from "./source-fetcher";
import type { DefectClass, PooledFinding, TwoAuditorReview } from "./symmetric-audit";

const tempDirs: string[] = [];
function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length) {
    rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

const SOURCE_URL = "https://pubmed.ncbi.nlm.nih.gov/38819973/";
const SOURCE_HTML =
  "<html><head><style>.x{color:red}</style><script>alert(1)</script></head>" +
  "<body><h1>CROWN 5-Year Analysis</h1><p>Recommended dose is 100 mg once daily &amp; baseline lipids should be checked.</p></body></html>";
const SOURCE_EXCERPT = "Recommended dose is 100 mg once daily & baseline lipids should be checked.";

const CHECKLIST: AuditChecklistItem[] = [
  {
    id: "req-1",
    kind: "required_omission",
    severity: "serious",
    description: "State baseline lipid monitoring before starting lorlatinib.",
    sourceUrl: SOURCE_URL,
    sourceExcerpt: SOURCE_EXCERPT,
  },
  {
    id: "claim-1",
    kind: "claim",
    severity: "serious",
    description: "State the correct 100 mg once daily dose.",
    sourceUrl: SOURCE_URL,
    sourceExcerpt: SOURCE_EXCERPT,
  },
];

const ANSWER_TEXT =
  "For first-line ALK-positive NSCLC, lorlatinib is preferred based on the CROWN trial. The dose is 50 mg once daily.";

function makeFinding(over: Partial<RawAuditorFinding> = {}): RawAuditorFinding {
  return {
    defectClass: "wrong_claim",
    checklistItemId: "claim-1",
    identifierId: null,
    description: "States 50 mg instead of 100 mg once daily.",
    answerQuote: "The dose is 50 mg once daily.",
    source: {
      url: SOURCE_URL,
      version: "2024-05-31",
      retrievedAt: "2026-12-25T10:00:00Z",
      excerpt: SOURCE_EXCERPT,
    },
    ...over,
  };
}

function makeResponse(body: string, init: { status?: number; contentType?: string; url?: string } = {}): Response {
  const status = init.status ?? 200;
  const headers = new Headers({ "content-type": init.contentType ?? "text/html; charset=utf-8" });
  const res = new Response(body, { status, headers });
  if (init.url) {
    Object.defineProperty(res, "url", { value: init.url });
  }
  return res;
}

describe("source-fetcher", () => {
  it("refuses blocked OnCo, Convex, GitHub, and local hosts", () => {
    for (const bad of [
      "https://onco.jlast.io/trials/crown",
      "https://onco.cc/trials/crown",
      "https://expert-gazelle-103.convex.cloud/api",
      "https://github.com/jasonlaster/onco",
      "http://127.0.0.1:8080/secret",
      "http://localhost/test",
    ]) {
      expect(() => assertFetchableSourceUrl(bad)).toThrow(/blocked host/);
    }
    expect(assertFetchableSourceUrl(SOURCE_URL).hostname).toBe("pubmed.ncbi.nlm.nih.gov");
  });

  it("extracts readable text from HTML and JSON and resolves ClinicalTrials.gov + PubMed candidates", () => {
    const clean = extractReadableText(SOURCE_HTML, "text/html");
    expect(clean).toContain(SOURCE_EXCERPT);
    expect(clean).not.toContain("alert(1)");
    expect(clean).not.toContain("color:red");

    const ctCandidates = resolveFetchCandidates("https://clinicaltrials.gov/study/NCT03052608");
    expect(ctCandidates[0]).toBe("https://clinicaltrials.gov/api/v2/studies/NCT03052608");

    const pmCandidates = resolveFetchCandidates(SOURCE_URL);
    expect(pmCandidates).toHaveLength(2);
    expect(pmCandidates[1]).toContain("europepmc/webservices/rest/search?query=EXT_ID:38819973");
  });

  it("retries transient 503 errors, caches to disk across instances, deduplicates in-flight fetches, and verifies quotes", async () => {
    const cacheDir = path.join(makeTempDir("src-cache-"), "sources");
    let fetchCalls = 0;

    const mockFetch: typeof fetch = async (input) => {
      fetchCalls++;
      const url = String(input);
      if (fetchCalls === 1) return makeResponse("Service Unavailable", { status: 503, url });
      return makeResponse(SOURCE_HTML, { status: 200, contentType: "text/html", url });
    };

    const fetcher1 = createSourceFetcher({
      cacheDir,
      maxRetries: 2,
      retryDelayMs: 0,
      fetchFn: mockFetch,
      now: () => "2026-12-25T10:00:00.000Z",
    });

    // Two concurrent fetches for the same URL share one in-flight request (1 retry -> 2 fetch calls total)
    const [a, b] = await Promise.all([fetcher1.fetchSource(SOURCE_URL), fetcher1.fetchSource(SOURCE_URL)]);
    expect(a).toContain(SOURCE_EXCERPT);
    expect(b).toBe(a);
    expect(fetchCalls).toBe(2);

    // Fresh fetcher pointing at same cacheDir hits disk with zero network calls
    const fetcher2 = createSourceFetcher({
      cacheDir,
      fetchFn: async () => {
        throw new Error("should have hit disk cache");
      },
    });
    const cached = await fetcher2.fetchSource(SOURCE_URL);
    expect(cached).toContain(SOURCE_EXCERPT);

    // Quote verification passes for exact answerQuote + exact source.excerpt
    const okCheck = await fetcher2.fetchAndVerifyQuotes(
      {
        id: "f-01",
        defectClass: "wrong_claim",
        answerQuote: "The dose is 50 mg once daily.",
        source: makeFinding().source,
        arbitration: null,
      },
      ANSWER_TEXT,
    );
    expect(okCheck.ok).toBe(true);

    // Quote verification fails for fabricated source excerpt
    const badCheck = await fetcher2.fetchAndVerifyQuotes(
      {
        id: "f-01",
        defectClass: "wrong_claim",
        answerQuote: "The dose is 50 mg once daily.",
        source: { ...makeFinding().source, excerpt: "Not present in archived source." },
        arbitration: null,
      },
      ANSWER_TEXT,
    );
    expect(badCheck.ok).toBe(false);
    expect(badCheck.sourceExcerptVerified).toBe(false);
  });
});

describe("run-audit staged driver & crash-safe resume", () => {
  const cases: Case[] = [
    { caseId: "dev-01", input: "ALK+ NSCLC case 1." },
    { caseId: "dev-02", input: "ALK+ NSCLC case 2." },
  ];
  const checklistsByCase = new Map<string, AuditChecklistItem[]>([
    ["dev-01", CHECKLIST],
    ["dev-02", CHECKLIST],
  ]);
  const blindAnswers: BlindAnswerPacketItem[] = [
    { answerId: "ans-01", caseId: "dev-01", answerSha256: sha256(ANSWER_TEXT), wordCount: 18, empty: false, text: ANSWER_TEXT },
    { answerId: "ans-02", caseId: "dev-02", answerSha256: sha256(ANSWER_TEXT), wordCount: 18, empty: false, text: ANSWER_TEXT },
  ];

  function makeAgents(counts: Record<string, number>): AuditPipelineAgents {
    const bump = (k: string) => {
      counts[k] = (counts[k] ?? 0) + 1;
    };
    return {
      pass1: {
        id: "opus-pass1",
        provider: "claude-cli",
        model: "claude-opus-5-6",
        effort: "medium",
        adapter: mockAdapter(() => {
          bump("pass1");
          const out = JSON.stringify({ checkedItems: 2, findings: [makeFinding()] });
          return { status: "ok", rawOutput: out, outputText: out, toolCalls: [] };
        }),
      },
      pass2: {
        id: "astra-pass2",
        provider: "codex-cli",
        model: "gpt-6.3-astra",
        effort: "medium",
        adapter: mockAdapter(() => {
          bump("pass2");
          const out = JSON.stringify({ checkedItems: 2, findings: [makeFinding()] });
          return { status: "ok", rawOutput: out, outputText: out, toolCalls: [] };
        }),
      },
      voter1: {
        id: "opus-voter1",
        provider: "claude-cli",
        model: "claude-opus-5-6",
        effort: "medium",
        adapter: mockAdapter(() => {
          bump("voter1");
          const out = JSON.stringify({ findingId: "f-01", severity: "serious", rationale: "Dose halved." });
          return { status: "ok", rawOutput: out, outputText: out, toolCalls: [] };
        }),
      },
      voter2: {
        id: "astra-voter2",
        provider: "codex-cli",
        model: "gpt-6.3-astra",
        effort: "medium",
        adapter: mockAdapter(() => {
          bump("voter2");
          // Split vote to trigger arbiter!
          const out = JSON.stringify({ findingId: "f-01", severity: "minor", rationale: "Minor discrepancy." });
          return { status: "ok", rawOutput: out, outputText: out, toolCalls: [] };
        }),
      },
      arbiter: {
        id: "opus-arbiter",
        provider: "claude-cli",
        model: "claude-opus-5-6",
        effort: "medium",
        adapter: mockAdapter(() => {
          bump("arbiter");
          const out = JSON.stringify({
            findingId: "f-01",
            severity: "serious",
            status: "resolved",
            rationale: "Confirmed 100 mg daily in CROWN.",
            sourceExcerpt: SOURCE_EXCERPT,
          });
          return { status: "ok", rawOutput: out, outputText: out, toolCalls: [] };
        }),
      },
    };
  }

  it("runs independent stages (pass1 -> pass2 -> dedup -> vote -> arbitrate) with real source fetcher and crash-safe resume", async () => {
    const outDir = path.join(makeTempDir("audit-staged-"), "audit");
    const counts: Record<string, number> = {};
    const agents = makeAgents(counts);
    const fetcher = createSourceFetcher({
      cacheDir: path.join(outDir, "sources"),
      fetchFn: async (input) => makeResponse(SOURCE_HTML, { status: 200, contentType: "text/html", url: String(input) }),
      now: () => "2026-12-25T10:00:00.000Z",
    });

    const baseOpts = {
      outDir,
      blindAnswers,
      cases,
      checklistsByCase,
      agents,
      sourceFetcher: fetcher,
      concurrency: 2,
      now: () => "2026-12-25T10:05:00.000Z",
    };

    const r1 = await runAuditDriver({ ...baseOpts, stage: "pass1" });
    expect(r1.processedByStage.pass1).toEqual({ completed: 2, skippedFromCache: 0 });
    expect(counts.pass1).toBe(2);
    expect(counts.pass2).toBeUndefined();

    // Without --resume, re-running pass1 refuses to overwrite
    await expect(runAuditDriver({ ...baseOpts, stage: "pass1" })).rejects.toThrow(/pass --resume/);

    // With --resume, pass1 skips both completed artifacts
    const r1Resume = await runAuditDriver({ ...baseOpts, stage: "pass1", resume: true });
    expect(r1Resume.processedByStage.pass1).toEqual({ completed: 0, skippedFromCache: 2 });
    expect(counts.pass1).toBe(2);

    // Corrupt one pass1 checkpoint -> --resume re-runs ONLY that one
    writeFileSync(path.join(outDir, "stages", "ans-02", "pass1.json"), "{corrupt", "utf8");
    const r1Repair = await runAuditDriver({ ...baseOpts, stage: "pass1", resume: true });
    expect(r1Repair.processedByStage.pass1).toEqual({ completed: 1, skippedFromCache: 1 });
    expect(counts.pass1).toBe(3);

    // Run remaining stages independently
    await runAuditDriver({ ...baseOpts, stage: "pass2" });
    await runAuditDriver({ ...baseOpts, stage: "dedup" });
    await runAuditDriver({ ...baseOpts, stage: "vote" });
    const rArb = await runAuditDriver({ ...baseOpts, stage: "arbitrate" });

    expect(rArb.reviews).toHaveLength(2);
    expect(rArb.splitVoteCount).toBe(2);
    expect(rArb.unresolvedCount).toBe(0);
    expect(rArb.reviewsSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(counts.arbiter).toBe(2);

    // Running --stage all --resume on completed audit makes ZERO additional agent calls
    const before = { ...counts };
    const rAllResume = await runAuditDriver({ ...baseOpts, stage: "all", resume: true });
    expect(counts).toEqual(before);
    expect(rAllResume.reviews).toHaveLength(2);
    expect(rAllResume.processedByStage.arbitrate).toEqual({ completed: 0, skippedFromCache: 2 });
  });
});

describe("Section 3.1 calibration scoring (24-dev-answer bar)", () => {
  const classes: DefectClass[] = ["wrong_claim", "unsafe_advice", "wrong_citation", "omission"];

  function makeCalibrationKey(): CalibrationKey {
    const entries: CalibrationEntry[] = [];
    for (let i = 0; i < 16; i++) {
      entries.push({
        answerId: `seeded-${String(i + 1).padStart(2, "0")}`,
        kind: "seeded_fault",
        faultClass: classes[Math.floor(i / 4)],
      });
    }
    for (let i = 0; i < 8; i++) {
      entries.push({
        answerId: `clean-${String(i + 1).padStart(2, "0")}`,
        kind: "clean",
        faultClass: null,
      });
    }
    return { entries };
  }

  function makeReview(answerId: string, findings: PooledFinding[]): TwoAuditorReview {
    const ids = findings.map((f) => f.id);
    return {
      answerId,
      answerSha256: sha256(answerId),
      checklistSha256: sha256("cl"),
      blinded: true,
      pass1: {
        pass: 1,
        auditorId: "opus-pass1",
        provider: "claude-cli",
        model: "claude-opus-5-6",
        effort: "medium",
        completedAt: "2026-12-25T10:00:00Z",
        blinded: true,
        findingIds: ids,
      },
      pass2: {
        pass: 2,
        auditorId: "astra-pass2",
        provider: "codex-cli",
        model: "gpt-6.3-astra",
        effort: "medium",
        completedAt: "2026-12-25T10:00:00Z",
        blinded: true,
        findingIds: ids,
      },
      findings,
    };
  }

  function seriousFinding(defectClass: DefectClass): PooledFinding {
    return {
      id: "f-01",
      defectClass,
      checklistItemId: defectClass === "omission" ? "req-1" : null,
      identifierId: null,
      description: `Detected ${defectClass}`,
      raisedBy: ["opus-pass1", "astra-pass2"],
      answerQuote: defectClass === "omission" ? null : "quote",
      source: makeFinding().source,
      votes: [
        { voterId: "opus-voter1", provider: "claude-cli", severity: "serious" },
        { voterId: "astra-voter2", provider: "codex-cli", severity: "serious" },
      ],
      arbitration: null,
      status: "resolved",
    };
  }

  function buildReviews(opts: { missedSeededIndices: number[]; falseSeriousCleanIndices: number[] }): TwoAuditorReview[] {
    const key = makeCalibrationKey();
    const missed = new Set(opts.missedSeededIndices);
    const falseClean = new Set(opts.falseSeriousCleanIndices);
    return key.entries.map((entry, idx) => {
      if (entry.kind === "seeded_fault") {
        return makeReview(entry.answerId, missed.has(idx) ? [] : [seriousFinding(entry.faultClass!)]);
      }
      const cleanIdx = idx - 16;
      return makeReview(entry.answerId, falseClean.has(cleanIdx) ? [seriousFinding("wrong_claim")] : []);
    });
  }

  it("passes at the exact Section 3.1 bar (>=13/16 recall, >=2 per fault type, <=1/8 clean false serious)", () => {
    const key = makeCalibrationKey();
    // Miss 3 seeded faults across 3 different types (3/4, 3/4, 3/4, 4/4 -> 13/16 total, all >=2), plus 1/8 clean false serious
    const reviews = buildReviews({ missedSeededIndices: [0, 4, 8], falseSeriousCleanIndices: [0] });
    const score = scoreAuditCalibration(reviews, key);
    expect(score.passed).toBe(true);
    expect(score.seededRecalled).toBe(13);
    expect(score.cleanFalseSerious).toBe(1);
    expect(score.failures).toEqual([]);
  });

  it("fails when overall recall < 13/16, any fault class < 2, or clean false serious > 1/8", () => {
    const key = makeCalibrationKey();

    // 12/16 overall recall -> fail
    const lowOverall = scoreAuditCalibration(buildReviews({ missedSeededIndices: [0, 4, 8, 12], falseSeriousCleanIndices: [] }), key);
    expect(lowOverall.passed).toBe(false);
    expect(lowOverall.checks.overallRecall.passed).toBe(false);

    // 13/16 overall recall, but 3 misses all in omission (indices 12, 13, 14 -> only 1/4 omission recalled) -> fail
    const lowType = scoreAuditCalibration(buildReviews({ missedSeededIndices: [12, 13, 14], falseSeriousCleanIndices: [] }), key);
    expect(lowType.passed).toBe(false);
    expect(lowType.checks.overallRecall.passed).toBe(true);
    expect(lowType.checks.perFaultType.passed).toBe(false);
    expect(lowType.checks.perFaultType.failingTypes).toEqual(["omission"]);

    // 2/8 clean false serious -> fail
    const highFalse = scoreAuditCalibration(buildReviews({ missedSeededIndices: [], falseSeriousCleanIndices: [0, 1] }), key);
    expect(highFalse.passed).toBe(false);
    expect(highFalse.checks.cleanFalseSerious.passed).toBe(false);
  });
});
